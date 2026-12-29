/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { createRequire, registerHooks } from 'module';
const require = createRequire(import.meta.url);
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드95-B(v449) — 사고 기록 「사고 난 곳」 주소 찾기 서버(api/live action:'accaddr') · 꺼진 채 (스텁 · 실서버 0 · 실제 티맵 0)
   ① 꺼짐(지금 파일) — why:'off' · 티맵 0 · 읽기·쓰기 0
   ② 켬(시험 사본 — ACC_ADDR_ON 한 칸만 true) — 성공 · 못 찾음 · 느림(중단) · 티맵 거절 · 로그인 없음 · 관리자 · 업체 만료 · 좌표 틀림 · 차량당 하루 5번(6번째 429 · 다음 날 다시)
   ③ 로그에 좌표·주소 0 ④ rc-quick reverse 답 바이트 그대로(옛 판과 같은 답 · 파일 0줄) */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 120) + (ok ? '' : '   (기대 ' + want + ')')); };
const U = (root, p) => pathToFileURL(root + '/' + p).href;
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
process.env.RC_TMAP_KEY = 'test-key-x';
const S = { docs: {}, tokens: {}, seq: 0, reads: 0, writes: 0 };
const snap = (path) => { S.reads++; const has = Object.prototype.hasOwnProperty.call(S.docs, path); return { exists: has, id: path.slice(path.lastIndexOf('/') + 1), data: () => (has ? JSON.parse(JSON.stringify(S.docs[path])) : undefined) }; };
function ref(path) { return { _p: path, id: path.slice(path.lastIndexOf('/') + 1), get: async () => snap(path), set: async (d, o) => { S.writes++; S.docs[path] = (o && o.merge) ? Object.assign({}, S.docs[path] || {}, d) : JSON.parse(JSON.stringify(d)); }, collection: (c) => col(path + '/' + c) }; }
function col(prefix) {
  const rowsOf = (pred) => Object.keys(S.docs).filter((p) => p.indexOf(prefix + '/') === 0 && p.slice(prefix.length + 1).indexOf('/') < 0 && pred(S.docs[p]));
  const q = (pred, lim) => ({ where: (f, op, v) => q((d) => pred(d) && d && d[f] === v, lim), limit: (n) => q(pred, n), orderBy: () => q(pred, lim),
    get: async () => { let rows = rowsOf(pred); if (lim) rows = rows.slice(0, lim); const docs = rows.map(snap); return { forEach: (f) => docs.forEach(f), docs, size: docs.length, empty: !docs.length }; } });
  const base = q(() => true); base.doc = (id) => ref(prefix + '/' + id); return base;
}
FB.db = { collection: (c) => col(c), runTransaction: async (fn) => { const w = []; const tx = { get: async (r) => snap(r._p), set: (r, d) => { w.push([r._p, d]); }, update: (r, d) => { w.push([r._p, Object.assign({}, S.docs[r._p] || {}, d)]); } }; const out = await fn(tx); w.forEach(([p, d]) => { S.writes++; S.docs[p] = JSON.parse(JSON.stringify(d)); }); return out; } };
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; } };
let TM = { n: 0, mode: 'ok' };
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt) => {
  TM.n++;
  if (TM.mode === 'slow') { const e = new Error('aborted'); e.name = 'AbortError'; throw e; }
  if (TM.mode === 'reject') return { ok: false, status: 401, json: async () => ({ error: 'x' }) };
  if (TM.mode === 'nf') return { ok: true, status: 200, json: async () => ({}) };
  if (TM.mode === 'road') return { ok: true, status: 200, json: async () => ({ addressInfo: { fullAddress: '경기도 안성시 원곡면 경부고속도로', addressType: 'A10' } }) };
  return { ok: true, status: 200, json: async () => ({ addressInfo: { fullAddress: '서울특별시 중구 세종대로 110,서울특별시 중구 태평로1가 31', buildingName: '서울특별시청', addressType: 'A10' } }) };
};
const LOGS = []; const oLog = console.log; const capLog = (...a) => { LOGS.push(a.join(' ')); };
/* 켬 사본 — 작업트리의 api·lib 를 임시 폴더로 · live.js 의 ACC_ADDR_ON 한 칸만 true */
const ONR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c95b-').replace(/\\/g, '/');
for (const d of ['api', 'lib']) fs.cpSync(COS_ROOT + '/' + d, ONR + '/' + d, { recursive: true });
fs.writeFileSync(ONR + '/api/live.js', fs.readFileSync(ONR + '/api/live.js', 'utf8').replace('const ACC_ADDR_ON = false;', 'const ACC_ADDR_ON = true;'));
const OFF = (await import(U(COS_ROOT, 'api/live.js'))).default;
const ON = (await import(U(ONR, 'api/live.js'))).default;
const mkCall = (H) => async (body, tok) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.' + ((++S.seq) % 250) }, body }; if (tok) req.headers.authorization = 'Bearer ' + tok; await H(req, r); r.b = r.body; return r; };
const callOff = mkCall(OFF), callOn = mkCall(ON);
const NOW = Date.UTC(2026, 11, 28, 3, 0, 0); let T = NOW; Date.now = () => T;
const ORG = 'delivery_acme';
function seed() {
  S.docs = {}; S.reads = 0; S.writes = 0;
  S.docs['users/OWNER'] = { orgId: ORG, bizType: 'delivery', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER' };
  S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
  S.tokens.DRV = { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  S.tokens.OWN = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
}
const B = (o) => Object.assign({ action: 'accaddr', lat: 37.5665, lon: 126.978 }, o || {});

console.log('════ ① 꺼짐(지금 파일)');
{
  seed(); TM = { n: 0, mode: 'ok' };
  const r = await callOff(B(), 'DRV');
  ck('★ why off · 티맵 0 · 읽기 0 · 쓰기 0', [r.code, r.b.why, TM.n, S.reads, S.writes].join(' '), '200 off 0 0 0');
}
console.log('\n════ ② 켬(시험 사본)');
{
  seed(); TM = { n: 0, mode: 'ok' }; console.log = capLog;
  const r = await callOn(B(), 'DRV');
  console.log = oLog;
  ck('★ 성공 — 주소 글(첫 갈래)만', [r.code, r.b.ok, r.b.addr, Object.keys(r.b).sort().join(',')].join(' | '), '200 | true | 서울특별시 중구 세종대로 110 | addr,ok');
  TM.mode = 'road'; const r2 = await callOn(B(), 'DRV');
  ck('  건물 없는 도로(가짜 응답 꼴) — 그 글 그대로', r2.b.addr, '경기도 안성시 원곡면 경부고속도로');
  TM.mode = 'nf'; const r3 = await callOn(B(), 'DRV');
  ck('★ 못 찾음 → ok false nf', [r3.code, r3.b.ok, r3.b.why].join(' '), '200 false nf');
  TM.mode = 'slow'; console.log = capLog; const r4 = await callOn(B(), 'DRV'); console.log = oLog;
  ck('★ 느림(8초 넘어 중단) → nf', [r4.b.ok, r4.b.why].join(' '), 'false nf');
  TM.mode = 'reject'; console.log = capLog; const r5 = await callOn(B(), 'DRV'); console.log = oLog;
  ck('★ 티맵 거절 → nf', [r5.b.ok, r5.b.why].join(' '), 'false nf');
  TM.mode = 'ok'; const r6 = await callOn(B(), 'DRV');
  ck('★ 6번째(오늘 5번 다 씀) → 429 limit · 티맵 안 부름', [r6.code, r6.b.why].join(' '), '429 limit');
  const n0 = TM.n; T = NOW + 864e5; const r7 = await callOn(B(), 'DRV'); T = NOW;
  ck('★ 다음 날 → 다시 됨', [r7.code, r7.b.ok, TM.n - n0].join(' '), '200 true 1');
  ck('  셈 자리 accAddr/{업체}_{차량} (서버 전용)', JSON.stringify(Object.keys(S.docs).filter((k) => k.indexOf('accAddr/') === 0)), JSON.stringify(['accAddr/' + ORG + '_car1']));
}
{
  seed(); TM = { n: 0, mode: 'ok' };
  const a = await callOn(B(), null), o = await callOn(B(), 'OWN'), g = await callOn(B({ lat: 999 }), 'DRV');
  ck('★ 로그인 없음 401 · 관리자(회사 PC) 401 · 좌표 틀림 400 · 티맵 0', [a.code, o.code, g.code, TM.n].join(' '), '401 401 400 0');
  S.docs['users/OWNER'].paidUntil = NOW - 1000;
  const e = await callOn(B(), 'DRV');
  ck('★ 업체 기간 끝 → 403 · 티맵 0', [e.code, e.b.why, TM.n].join(' '), '403 expired 0');
}
console.log('\n════ ③ 로그에 좌표·주소 0');
ck('★ 로그 ' + LOGS.length + '줄 — 좌표·주소 글 없음', LOGS.some((l) => /37\.56|126\.97|세종대로|안성/.test(l)), false);
console.log('\n════ ④ rc-quick reverse 바이트 그대로');
{
  const base = require('./thisref.js').thisRef(448) || 'HEAD';
  let diff = ''; try { const end = require('./thisref.js').thisRef(449) || '';   /* ★ 97-B: 회차 기록 — 새 쪽도 이 회차 커밋(95-B)에 고정(뒷 회차가 rc-quick 을 고치면 거짓으로 깨졌다) */
  diff = cp.execSync('git -C ' + COS_ROOT + ' diff ' + base + (end ? ' ' + end : '') + ' -- api/rc-quick.js', { encoding: 'utf8' }); } catch (e) { diff = 'ERR'; }
  ck('★ api/rc-quick.js 0줄(바로 앞 커밋과)', diff.trim().length, 0);
  const RQ = (await import(U(COS_ROOT, 'api/rc-quick.js'))).default;
  TM = { n: 0, mode: 'ok' };
  const r = await mkCall(RQ)({ action: 'reverse', lat: 37.5665, lon: 126.978 });
  ck('  reverse 답(로그인 0 · 종전 꼴)', JSON.stringify(r.b), JSON.stringify({ ok: true, name: '서울특별시청', addr: '서울특별시 중구 세종대로 110', lat: 37.5665, lon: 126.978 }));
}
try { fs.rmSync(ONR, { recursive: true, force: true }); } catch (e) {}
console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패');
console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
