/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드95-E(v451) — 위치 서버의 업체 도착지(lib/live-core.js orgInfo) · 앱 한 벌과 같은 뜻 (스텁 · 실서버 0 · 티맵 0)
   ① 옛 처음 좌표(37.4467·126.6516) = 없음 · destSet:true 면 있음 · 다른 좌표 = 있음
   ② 출발지 이름(startName) — 업종별 처음 이름 · 다른 업종의 옛 처음 값은 그 업종 이름 · 사람이 넣은 이름 그대로
   ③ 앱 index.html destNameFix·orgDestSet 과 서버 destNameFix·destSetOf 가 같은 표로 같은 답(맞댐)
   ④ 바르게 넣은 업체 orgInfo 답은 옛 판(95-C)과 바이트 같음 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import vm from 'vm';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 140) + (ok ? '' : '   (기대 ' + want + ')')); };
const U = (root, p) => pathToFileURL(root + '/' + p).href;
const BASE = process.env.COS_LIVE95E_OLD || (() => { try { return cp.execSync('git -C ' + COS_ROOT + ' log --format=%H%x09%s -60', { encoding: 'utf8' }).split('\n').find((l) => / \(v450\)$/.test(l)).split('\t')[0]; } catch (e) { return '00c66e0'; } })();
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c95e-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive ' + BASE + ' lib | tar -x -C "' + OLDR + '"');
const LV = await import(U(COS_ROOT, 'lib/live-core.js'));
const LV0 = await import(U(OLDR, 'lib/live-core.js'));
const docs = {};
const snap = (p) => ({ exists: !!docs[p], id: p.split('/').pop(), data: () => docs[p] && JSON.parse(JSON.stringify(docs[p])) });
const col = (pre) => ({ where: () => ({ get: async () => { const rows = Object.keys(docs).filter((k) => k.indexOf(pre + '/') === 0 && k.slice(pre.length + 1).indexOf('/') < 0).map(snap); return { forEach: (f) => rows.forEach(f), docs: rows }; } }), limit: () => ({ get: async () => ({ forEach: () => {} }) }), doc: (id) => ({ get: async () => snap(pre + '/' + id), collection: (c) => col(pre + '/' + id + '/' + c) }) });
const A = { db: { collection: (c) => col(c) } };
const NOW = Date.UTC(2026, 11, 28, 3);
const seed = (biz, od) => { for (const k of Object.keys(docs)) delete docs[k]; docs['users/O'] = { orgId: 'o1', bizType: biz, approved: true, withdrawn: false, paidUntil: NOW + 864e6 }; docs['orgs/o1/data/orgDriver'] = { value: JSON.stringify(Object.assign({ name: '시험', bizType: biz }, od)) }; };

console.log('════ ① 도착 좌표');
for (const [label, od, want] of [['옛 처음 좌표(안 넣음)', { destLat: 37.4467, destLon: 126.6516 }, 'undefined'], ['옛 처음 좌표 + destSet', { destLat: 37.4467, destLon: 126.6516, destSet: true }, '37.4467'], ['다른 좌표', { destLat: 37.44, destLon: 126.65 }, '37.44'], ['좌표 없음', {}, 'undefined']]) {
  seed('delivery', od); const i = await LV.orgInfo(A, 'o1', NOW);
  ck('★ ' + label + ' → destLat ' + want, String(i.destLat), want);
}
{
  seed('delivery', { destLat: 37.4467, destLon: 126.6516 }); const i0 = await LV0.orgInfo(A, 'o1', NOW);
  ck('  (재현) 옛 판 — 옛 처음 좌표를 업체 도착지로 씀', i0.destLat, 37.4467);
}
console.log('\n════ ② 출발지 이름');
const NM = [['delivery', '학원', '터미널'], ['logistics', '학원', '회사'], ['public', '학원', '센터'], ['academy', '학원', '학원'], ['logistics', '센터', '회사'], ['delivery', '센터', '터미널'], ['academy', '센터', '센터'], ['public', '', '센터'], ['delivery', '', '터미널'], ['logistics', '○○유통 창고', '○○유통 창고'], ['delivery', '○○학원', '○○학원']];
for (const [biz, raw, want] of NM) { seed(biz, { destName: raw, destLat: 37.44, destLon: 126.65 }); const i = await LV.orgInfo(A, 'o1', NOW); ck('★ ' + biz + ' 「' + raw + '」 → 「' + want + '」', i.startName, want); }
{
  seed('delivery', { destName: '학원', destLat: 37.44, destLon: 126.65 }); const i0 = await LV0.orgInfo(A, 'o1', NOW);
  ck('  (재현) 옛 판 — 택배 「학원」 그대로', i0.startName, '학원');
}
console.log('\n════ ③ 앱 한 벌과 맞댐');
{
  const src = fs.readFileSync(COS_ROOT + '/index.html', 'utf8');
  const grab = (name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } return ''; };
  const ctx = { isDemoMode: () => false, getBizType: () => 'academy' };
  vm.createContext(ctx);
  vm.runInContext('var ORG_DEF_LAT = 37.4467, ORG_DEF_LON = 126.6516; var DEST_NAME_DEF = ' + JSON.stringify(LV.DEST_NAME_DEF) + ';\n' + ['destIsOldDefault', 'orgDestSet', 'destNameFix'].map(grab).join('\n'), ctx);
  let same = 0, all = 0;
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) for (const raw of ['', '학원', '센터', '회사', '터미널', '○○학원', ' 학원 ', 'undefined']) { all++; if (ctx.destNameFix(raw, biz) === LV.destNameFix(raw, biz)) same++; }
  for (const o of [{}, { destLat: 37.4467, destLon: 126.6516 }, { destLat: 37.4467, destLon: 126.6516, destSet: true }, { destLat: 37.44, destLon: 126.65 }, { destLat: 0, destLon: 0 }, { destLat: 'x', destLon: 1 }]) { all++; if (ctx.orgDestSet(o) === LV.destSetOf(o)) same++; }
  ck('★ 앱·서버 같은 답(이름 32칸 + 좌표 6칸)', same + '/' + all, '38/38');
}
console.log('\n════ ④ 바르게 넣은 업체 — 옛 판과 같은 답');
for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
  seed(biz, { destName: '본사', destLat: 37.44, destLon: 126.65, finalLat: 37.43, finalLon: 126.62 });
  const a = JSON.stringify(await LV.orgInfo(A, 'o1', NOW)), b = JSON.stringify(await LV0.orgInfo(A, 'o1', NOW));
  ck('  ' + biz + ' orgInfo 같음', a === b, true);
}
try { fs.rmSync(OLDR, { recursive: true, force: true }); } catch (e) {}
console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패');
console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
