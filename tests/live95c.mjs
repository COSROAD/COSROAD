/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { createRequire, registerHooks } from 'module';
const require = createRequire(import.meta.url);
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드95-C(v450) — 위치 공유: 「못 읽음」과 「죽음」을 가른다 · false 는 기억하지 않는다 (스텁 · 실서버 0 · 티맵 0)
   ⓞ 옛 판(95-B 커밋 · api 는 13efa5d 와 같음) 재현 — users 읽기 한 번 실패 → 열린 운행 0 · 1분 뒤에도 false · 연장 뒤 새 운행도 닫힘
   ① users·admins·orgDriver 읽기를 하나씩 실패 → 닫힘 0 · 기억 0 ② 연장 뒤 바로 받음 ③ 죽음은 한 번 더 새로 읽어 같을 때만 ④ 진짜 탈퇴·기간 끝은 닫힘 ⑤ orgInfo 다른 자리 답 바이트 그대로 */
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
const S = { docs: {}, tokens: {}, seq: 0, fail: {}, reads: { users: 0 }, onUsers: null };
const failNow = (k) => { if (S.fail[k] > 0) { S.fail[k]--; throw new Error('읽기 실패 ' + k); } };
const snap = (path) => { const has = Object.prototype.hasOwnProperty.call(S.docs, path); return { exists: has, id: path.slice(path.lastIndexOf('/') + 1), data: () => (has ? JSON.parse(JSON.stringify(S.docs[path])) : undefined), ref: ref(path) }; };
function ref(path) {
  return { _p: path, id: path.slice(path.lastIndexOf('/') + 1), get: async () => { if (path.indexOf('admins/') === 0) failNow('admins'); if (/\/data\/orgDriver$/.test(path)) failNow('orgDriver'); return snap(path); },
    set: async (d, opt) => { S.docs[path] = (opt && opt.merge) ? Object.assign({}, S.docs[path] || {}, d) : JSON.parse(JSON.stringify(d)); },
    update: async (d) => { S.docs[path] = Object.assign({}, S.docs[path] || {}, d); }, delete: async () => { delete S.docs[path]; }, collection: (c) => col(path + '/' + c) };
}
function col(prefix) {
  const rowsOf = (pred) => Object.keys(S.docs).filter((p) => p.indexOf(prefix + '/') === 0 && p.slice(prefix.length + 1).indexOf('/') < 0 && pred(S.docs[p]));
  const q = (pred, lim) => ({ where: (f, op, v) => q((d) => pred(d) && d && (op === '<' ? d[f] < v : op === '<=' ? d[f] <= v : d[f] === v), lim), orderBy: () => q(pred, lim), limit: (n) => q(pred, n),
    get: async () => { if (prefix === 'users') { failNow('users'); S.reads.users++; if (S.onUsers) S.onUsers(S.reads.users); } if (prefix === 'admins') failNow('admins'); let rows = rowsOf(pred); if (lim) rows = rows.slice(0, lim); const docs = rows.map(snap); return { forEach: (f) => docs.forEach(f), docs, size: docs.length, empty: !docs.length }; } });
  const base = q(() => true); base.doc = (id) => ref(prefix + '/' + id);
  base.add = async (d) => { const id = 'auto' + (++S.seq); S.docs[prefix + '/' + id] = JSON.parse(JSON.stringify(d)); return ref(prefix + '/' + id); };
  return base;
}
FB.db = { collection: (c) => col(c), runTransaction: async (fn) => { const w = []; const tx = { get: async (r) => snap(r._p), set: (r, d) => { w.push([r._p, d]); }, update: (r, d) => { w.push([r._p, Object.assign({}, S.docs[r._p] || {}, d)]); } }; const out = await fn(tx); w.forEach(([p, d]) => { S.docs[p] = JSON.parse(JSON.stringify(d)); }); return out; } };
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; }, revokeRefreshTokens: async () => {} };
globalThis.fetch = async () => { throw new Error('바깥 요청 0'); };
const BASE = process.env.COS_LIVE95C_OLD || require('./thisref.js').thisRef(449) || '061a482';   /* 95-B 커밋(api = 13efa5d 와 같음) */
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c95c-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive ' + BASE + ' api lib | tar -x -C "' + OLDR + '"');
/* ★ 회차 기록 — 새 쪽도 95-C 커밋(v450)에 고정(뒷 회차 95-E 가 orgInfo 이름 칸을 고쳐 ⑤ 「옛 판과 바이트 같음」이 거짓으로 깨진다 · CLAUDE.md 검사 묶음 규칙) */
const NEW_REF = process.env.COS_LIVE95C_NEW || require('./thisref.js').thisRef(450) || '';
let NEWROOT = COS_ROOT;
if (NEW_REF) { NEWROOT = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c95cn-').replace(/\\/g, '/'); cp.execSync('git -C ' + COS_ROOT + ' archive ' + NEW_REF + ' api lib | tar -x -C "' + NEWROOT + '"'); }
const LV = await import(U(NEWROOT, 'lib/live-core.js'));
const LIVE = (await import(U(NEWROOT, 'api/live.js'))).default;
const LIVE0 = (await import(U(OLDR, 'api/live.js'))).default;
const LV0 = await import(U(OLDR, 'lib/live-core.js'));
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

const open2 = () => [run(ORG, 'car1').ended, run(ORG, 'car2').ended].filter((x) => !x).length;
const MIN = 60000;

console.log('════ ⓞ 옛 판(' + BASE + ') 재현');
{
  seed(); T = NOW; S.fail = {};
  const L0 = mkCall(LIVE0);
  const K = await openRuns(L0);
  T += 6 * MIN;                                   /* 5분 기억이 지난 뒤 */
  S.fail.users = 1;                               /* users 읽기 한 번 실패 */
  const p1 = await push(L0, ORG, 'car1', K[ORG + 'car1']);
  ck('  (재현) users 한 번 실패 → push 404 · 열린 운행 0', p1.code + ' ' + open2(), '404 0');
  /* 1분 뒤 — 읽기는 되지만 기억 때문에 false : 새 운행을 열어 다음 push 로 본다 */
  T += MIN;
  const s = await L0({ action: 'start', leg: 'depart' }, 'D_' + ORG + '_car1');
  const p2 = await L0({ action: 'push', org: ORG, carId: 'car1', key: s.b && s.b.key, lat: 37.45, lon: 126.7, acc: 10 });
  ck('  (재현) 1분 뒤 읽기 됨 — 새 운행 열림 → push 또 404(기억 false)', [s.code, p2.code].join(' '), '200 404');
}
{
  seed(); T = NOW + 60 * MIN; S.fail = {};
  const L0 = mkCall(LIVE0);
  const K = await openRuns(L0);
  S.docs['users/OWNER'].paidUntil = T - 1000;    /* 기간 끝 */
  T += 6 * MIN;
  const p1 = await push(L0, ORG, 'car1', K[ORG + 'car1']);
  S.docs['users/OWNER'].paidUntil = T + 30 * 864e5;   /* 1분 안에 연장 */
  T += MIN;
  const info = await LV0.orgInfo(FB.db ? { db: FB.db } : null, ORG, T);
  const s = await L0({ action: 'start', leg: 'depart' }, 'D_' + ORG + '_car1');
  const p2 = await L0({ action: 'push', org: ORG, carId: 'car1', key: s.b && s.b.key, lat: 37.45, lon: 126.7, acc: 10 });
  ck('  (재현) 기간 끝 404 → 연장(orgInfo true) → 새 운행 200 → push 또 404', [p1.code, info.alive, s.code, p2.code].join(' '), '404 true 200 404');
}

console.log('\n════ ① 읽기를 하나씩 실패 → 닫힘 0 · 기억 0');
for (const k of ['users', 'admins', 'orgDriver']) {
  seed(); T = NOW + 200 * MIN; S.fail = {};
  const L = mkCall(LIVE);
  const K = await openRuns(L);
  T += 6 * MIN;
  S.fail[k] = 2;                                  /* 처음 읽기 + 한 번 더 읽기 둘 다 실패해도 */
  const p1 = await push(L, ORG, 'car1', K[ORG + 'car1']);
  ck('★ ' + k + ' 읽기 실패 → push 200 · 열린 운행 2', p1.code + ' ' + open2(), '200 2');
  S.fail = {};
  const u0 = S.reads.users;
  const p2 = await push(L, ORG, 'car1', K[ORG + 'car1'], MIN);
  ck(k === 'users' ? '  1분 뒤 — 다시 읽음(못 읽은 답은 기억 안 함) · 200' : '  1분 뒤 — 200 · ' + k + ' 실패는 살아 있음 판정에 영향 없음(소유자 기간으로 살아 있음 → 기억)', [p2.code, S.reads.users > u0].join(' '), '200 ' + (k === 'users'));
}
{
  seed(); T = NOW + 400 * MIN; S.fail = {};
  const L = mkCall(LIVE);
  const K = await openRuns(L);
  const lg0 = S.reads.users;
  S.fail.users = 2;
  const lg = await L({ action: 'leg', org: ORG, carId: 'car2', key: K[ORG + 'car2'] });
  ck('★ leg(늘 새로 읽음) 중 users 실패 → 닫힘 0', [lg.code !== 404, open2()].join(' '), 'true 2');
}

console.log('\n════ ② false 는 기억하지 않는다 — 연장 뒤 바로');
{
  seed(); T = NOW + 600 * MIN; S.fail = {};
  const L = mkCall(LIVE);
  const K = await openRuns(L);
  S.docs['users/OWNER'].paidUntil = T - 1000;
  T += 6 * MIN;
  const p1 = await push(L, ORG, 'car1', K[ORG + 'car1']);
  ck('★ 기간 끝 → 404 · 그 업체 운행 닫힘', p1.code + ' ' + open2(), '404 0');
  S.docs['users/OWNER'].paidUntil = T + 30 * 864e5;
  T += MIN;
  const s = await L({ action: 'start', leg: 'depart' }, 'D_' + ORG + '_car1');
  const p2 = await L({ action: 'push', org: ORG, carId: 'car1', key: s.b && s.b.key, lat: 37.45, lon: 126.7, acc: 10 });
  ck('★ 1분 뒤 연장 → 새 운행 200 → push 200(기억 false 0)', [s.code, p2.code, !!run(ORG, 'car1').ended].join(' '), '200 200 false');
}

console.log('\n════ ③ 「죽음」은 한 번 더 새로 읽어 같을 때만 닫는다');
{
  seed(); T = NOW + 800 * MIN; S.fail = {};
  const L = mkCall(LIVE);
  const K = await openRuns(L);
  T += 6 * MIN;
  /* 첫 읽기만 기간 끝으로 보이고 두 번째는 살아 있음(바로 연장된 꼴) */
  const keep = S.docs['users/OWNER'].paidUntil, base = S.reads.users;
  S.docs['users/OWNER'].paidUntil = T - 1000;
  S.onUsers = (n) => { if (n === base + 2) S.docs['users/OWNER'].paidUntil = keep; };
  const p1 = await push(L, ORG, 'car1', K[ORG + 'car1']);
  S.onUsers = null;
  ck('★ 첫 읽기 죽음 · 다시 읽기 살아 있음 → 닫지 않음(200 · 운행 2) · 읽기 2번', [p1.code, open2(), S.reads.users - base].join(' '), '200 2 2');
}

console.log('\n════ ④ 진짜 탈퇴·기간 끝은 닫힘');
{
  seed(); T = NOW + 1000 * MIN; S.fail = {};
  const L = mkCall(LIVE);
  const K = await openRuns(L);
  S.docs['users/OWNER'].withdrawn = true;
  T += 6 * MIN;
  const p1 = await push(L, ORG, 'car1', K[ORG + 'car1']);
  ck('★ 탈퇴(withdrawn) → push 404 · 운행 0 · endWhy org', [p1.code, open2(), run(ORG, 'car2').endWhy].join(' '), '404 0 org');
  const p3 = await push(L, ORG2, 'car1', K[ORG2 + 'car1']);
  ck('  다른 업체 200 그대로', p3.code, 200);
}
{
  seed(); T = NOW + 1200 * MIN; S.fail = {};
  const L = mkCall(LIVE);
  const K = await openRuns(L);
  S.docs['users/OWNER'].paidUntil = T - 1000;
  const lg = await L({ action: 'leg', org: ORG, carId: 'car2', key: K[ORG + 'car2'] });
  ck('★ 기간 끝 · leg → 404 · 운행 0', lg.code + ' ' + open2(), '404 0');
}

console.log('\n════ ⑤ orgInfo 다른 자리의 답 — 칸을 더하기만(읽기 정상이면 바이트 그대로)');
{
  seed(); T = NOW; S.fail = {};
  const A = { db: FB.db };
  const a = JSON.stringify(await LV.orgInfo(A, ORG, T)), b = JSON.stringify(await LV0.orgInfo(A, ORG, T));
  ck('★ 정상 읽기 — 새 판·옛 판 같은 글', a === b, true);
  S.fail.users = 1; const c = await LV.orgInfo(A, ORG, T);
  S.fail.users = 1; const d = await LV0.orgInfo(A, ORG, T);
  const cc = Object.assign({}, c); delete cc.readErr;
  ck('★ users 실패 — readErr 한 칸만 더함 · 나머지 옛 판과 같음', [c.readErr === true, JSON.stringify(cc) === JSON.stringify(d)].join(' '), 'true true');
}

console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패');
console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
try { fs.rmSync(OLDR, { recursive: true, force: true }); if (NEWROOT !== COS_ROOT) fs.rmSync(NEWROOT, { recursive: true, force: true }); } catch (e) {}
process.exit(fail ? 1 : 0);
