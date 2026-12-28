/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { createRequire, registerHooks } from 'module';
const require = createRequire(import.meta.url);
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드94-B(v447) — 탈퇴하면 열린 위치 공유를 바로 닫는다 · 다음 올리기(push·leg)도 업체가 살아 있지 않으면 받지 않음 (스텁 · 실서버 0 · 티맵 0)
   ⓞ 옛 판(94-D 커밋 · api = v445) 재현 — 탈퇴 뒤에도 push 200 · 운행 열림
   ① 탈퇴 → 그 업체 운행 모두 닫힘(endWhy withdraw) · 다른 업체 그대로 · push·leg 404
   ② 닫기가 실패해도 탈퇴 성공 · 다음 push 가 닫음 ③ 기간 끝 업체도 같음(5분 기억 뒤) */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 120) + (ok ? '' : '   (기대 ' + want + ')')); };
const U = (root, p) => pathToFileURL(root + '/' + p).href;
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
process.env.OTP_SECRET = 'SEKRIT-TEST';
const S = { docs: {}, tokens: {}, seq: 0 };
const snap = (path) => { const has = Object.prototype.hasOwnProperty.call(S.docs, path); return { exists: has, id: path.slice(path.lastIndexOf('/') + 1), data: () => (has ? JSON.parse(JSON.stringify(S.docs[path])) : undefined), ref: ref(path) }; };
function ref(path) {
  return { _p: path, id: path.slice(path.lastIndexOf('/') + 1), get: async () => snap(path),
    set: async (d, opt) => { S.docs[path] = (opt && opt.merge) ? Object.assign({}, S.docs[path] || {}, d) : JSON.parse(JSON.stringify(d)); },
    update: async (d) => { S.docs[path] = Object.assign({}, S.docs[path] || {}, d); }, delete: async () => { delete S.docs[path]; }, collection: (c) => col(path + '/' + c) };
}
function col(prefix) {
  const rowsOf = (pred) => Object.keys(S.docs).filter((p) => p.indexOf(prefix + '/') === 0 && p.slice(prefix.length + 1).indexOf('/') < 0 && pred(S.docs[p]));
  const q = (pred, lim) => ({ where: (f, op, v) => q((d) => pred(d) && d && (op === '<' ? d[f] < v : op === '<=' ? d[f] <= v : d[f] === v), lim), orderBy: () => q(pred, lim), limit: (n) => q(pred, n),
    get: async () => { let rows = rowsOf(pred); if (lim) rows = rows.slice(0, lim); const docs = rows.map(snap); return { forEach: (f) => docs.forEach(f), docs, size: docs.length, empty: !docs.length }; } });
  const base = q(() => true); base.doc = (id) => ref(prefix + '/' + id);
  base.add = async (d) => { const id = 'auto' + (++S.seq); S.docs[prefix + '/' + id] = JSON.parse(JSON.stringify(d)); return ref(prefix + '/' + id); };
  return base;
}
FB.db = { collection: (c) => col(c), runTransaction: async (fn) => { const w = []; const tx = { get: async (r) => snap(r._p), set: (r, d) => { w.push([r._p, d]); }, update: (r, d) => { w.push([r._p, Object.assign({}, S.docs[r._p] || {}, d)]); } }; const out = await fn(tx); w.forEach(([p, d]) => { S.docs[p] = JSON.parse(JSON.stringify(d)); }); return out; } };
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; }, revokeRefreshTokens: async () => {} };
globalThis.fetch = async () => { throw new Error('바깥 요청 0'); };
const BASE = process.env.COS_LIVE94B_OLD || require('./thisref.js').thisRef(446) || 'e2a3f64';   /* 바로 앞 커밋(94-D · api 는 v445 와 같음) */
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c94b-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive ' + BASE + ' api lib | tar -x -C "' + OLDR + '"');
const LV = await import(U(COS_ROOT, 'lib/live-core.js'));
const LIVE = (await import(U(COS_ROOT, 'api/live.js'))).default;
const ADM = (await import(U(COS_ROOT, 'api/admin-account.js'))).default;
const LIVE0 = (await import(U(OLDR, 'api/live.js'))).default;
const ADM0 = (await import(U(OLDR, 'api/admin-account.js'))).default;
const mkCall = (H) => async (body, tok) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.' + ((++S.seq) % 250), 'user-agent': 'Mozilla/5.0 (X11)' }, body }; if (tok) req.headers.authorization = 'Bearer ' + tok; await H(req, r); r.b = r.body; return r; };
const NOW = Date.UTC(2026, 11, 28, 1, 0, 0);    /* 2026-12-28 10:00 KST */
let T = NOW; Date.now = () => T;
const ORG = 'logistics_test', ORG2 = 'delivery_test';   /* 위치는 아이디가 _test 로 끝나는 시험 업체만 켜짐(90-G) */
function seed() {
  S.docs = {};
  S.docs['users/OWNER'] = { orgId: ORG, bizType: 'logistics', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['users/OWNER2'] = { orgId: ORG2, bizType: 'logistics', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  for (const [o, c] of [[ORG, 'car1'], [ORG, 'car2'], [ORG2, 'car1']]) {
    S.docs['orgs/' + o + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }, { id: 'car2', name: '2호차', phone: '010-9999-0001' }]) };
    S.docs['orgs/' + o + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: 'logistics', tel: '032-000-0000' }) };
    S.docs['orgs/' + o + '/drivers/drv_' + o + '_' + c] = { carId: c, ownerUid: o === ORG ? 'OWNER' : 'OWNER2', liveConsentAt: NOW - 1000 };
    S.docs['users/drv_' + o + '_' + c] = { role: 'driver', driverOrg: o, ownerUid: o === ORG ? 'OWNER' : 'OWNER2', carId: c };
    S.docs['orgs/' + o + '/carState/' + c] = { value: JSON.stringify({ ride: {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {} }) };
    S.tokens['D_' + o + '_' + c] = { uid: 'drv_' + o + '_' + c, driver: true, org: o, carId: c, firebase: { sign_in_provider: 'custom' } };
  }
  S.tokens.OWN = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
}
const run = (o, c) => S.docs['carLive/' + o + '_' + c] || {};
async function openRuns(callL) {
  const keys = {};
  for (const [o, c] of [[ORG, 'car1'], [ORG, 'car2'], [ORG2, 'car1']]) { const s = await callL({ action: 'start', leg: 'depart' }, 'D_' + o + '_' + c); keys[o + c] = s.b && s.b.key; }
  return keys;
}
const push = (callL, o, c, key, dt) => { T += (dt || 6000); return callL({ action: 'push', org: o, carId: c, key: key, lat: 37.45, lon: 126.70, acc: 10 }); };

console.log('════ ⓞ 옛 판(' + BASE + ') — 탈퇴해도 열린 공유가 그대로');
{
  seed(); T = NOW;
  const L0 = mkCall(LIVE0), A0 = mkCall(ADM0);
  const K = await openRuns(L0);
  await push(L0, ORG, 'car1', K[ORG + 'car1']);
  const w = await A0({ action: 'withdrawSelf', confirm: '탈퇴' }, 'OWN');
  const p = await push(L0, ORG, 'car1', K[ORG + 'car1']);
  ck('  (재현) 옛 판 — 탈퇴 200 · 그 뒤 push 200 · 운행 열림', [w.code, p.code, !!run(ORG, 'car1').ended].join(' '), '200 200 false');
}

console.log('\n════ ① 탈퇴 → 그 업체 열린 공유 바로 닫힘');
{
  seed(); T = NOW;
  const L = mkCall(LIVE), A = mkCall(ADM);
  const K = await openRuns(L);
  ck('  세 운행 열림(두 업체)', [run(ORG, 'car1').ended, run(ORG, 'car2').ended, run(ORG2, 'car1').ended].map(Boolean).join(','), 'false,false,false');
  await push(L, ORG, 'car1', K[ORG + 'car1']);
  const w = await A({ action: 'withdrawSelf', confirm: '탈퇴' }, 'OWN');
  const r1 = run(ORG, 'car1'), r2 = run(ORG, 'car2'), r3 = run(ORG2, 'car1');
  ck('★ 탈퇴 200 · 그 업체 두 운행 닫힘(endWhy withdraw · 좌표·열쇠 0) · 다른 업체 그대로', [w.code, r1.ended, r1.endWhy, r1.lat === null ? 'null' : r1.lat, r1.keyHash === '', r2.ended, !!r3.ended].join(' '), '200 true withdraw null true true false');
  const p = await push(L, ORG, 'car1', K[ORG + 'car1']);
  ck('★ 탈퇴 뒤 push → 404 ended(앱·안드로이드 = 공유 끝)', p.code + ' ' + p.b.why, '404 ended');
  const lg = await L({ action: 'leg', org: ORG, carId: 'car2', key: K[ORG + 'car2'] });
  ck('★ 탈퇴 뒤 leg(완료 때 다시 열기) → 404 · 닫힌 그대로', lg.code + ' ' + !!run(ORG, 'car2').ended, '404 true');
  const p3 = await push(L, ORG2, 'car1', K[ORG2 + 'car1']);
  ck('★ 다른 업체 push 200 그대로', p3.code, 200);
  const w2 = await A({ action: 'withdrawSelf', confirm: '탈퇴' }, 'OWN');
  ck('  두 번 탈퇴 — 200 already', w2.code + ' ' + w2.b.already, '200 true');
}

console.log('\n════ ② 닫기가 실패해도 탈퇴는 성공');
{
  seed(); T = NOW;
  const L = mkCall(LIVE), A = mkCall(ADM);
  const K = await openRuns(L);
  const orig = FB.db.collection; FB.db.collection = (c) => { if (c === 'carLive') { const x = orig(c); x.where = () => ({ get: async () => { throw new Error('읽기 실패'); } }); return x; } return orig(c); };
  const w = await A({ action: 'withdrawSelf', confirm: '탈퇴' }, 'OWN');
  FB.db.collection = orig;
  ck('★ carLive 읽기 실패 → 탈퇴 200 · users withdrawn', w.code + ' ' + S.docs['users/OWNER'].withdrawn, '200 true');
  T += 6 * 60000;   /* 5분 기억이 지난 뒤 */
  const s = await L({ action: 'push', org: ORG, carId: 'car1', key: K[ORG + 'car1'], lat: 37.45, lon: 126.7, acc: 10 });
  ck('★ 그 뒤 push(업체 살아 있지 않음) → 404 · 그때 닫음', s.code + ' ' + !!run(ORG, 'car1').ended + ' ' + run(ORG, 'car1').endWhy, '404 true org');
}

console.log('\n════ ③ 기간이 끝난 업체도 같다');
{
  seed(); T = NOW;
  const L = mkCall(LIVE);
  const K = await openRuns(L);
  await push(L, ORG, 'car1', K[ORG + 'car1']);
  S.docs['users/OWNER'].paidUntil = NOW - 1000;   /* 운행 중 기간 끝 */
  const p1 = await push(L, ORG, 'car1', K[ORG + 'car1']);
  ck('  5분 안 — 인스턴스 기억이라 아직 받음(push 200)', p1.code, 200);
  const p2 = await push(L, ORG, 'car1', K[ORG + 'car1'], 5 * 60000 + 1000);
  ck('★ 5분 지나 push → 404 · 그 업체 운행 닫힘(endWhy org)', p2.code + ' ' + run(ORG, 'car1').endWhy + ' ' + run(ORG, 'car2').endWhy, '404 org org');
  const s2 = await L({ action: 'start', leg: 'depart' }, 'D_' + ORG + '_car1');
  ck('  새 운행 열기도 막힘(종전 start 의 기간 판정)', s2.code + ' ' + (s2.b && s2.b.why), '403 denied');   /* 종전 start 의 판정 그대로(업체가 살아 있지 않은 기사) */
}

console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패');
console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
try { fs.rmSync(OLDR, { recursive: true, force: true }); } catch (e) {}
process.exit(fail ? 1 : 0);
