/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-I(v404) — 받는 분 화면이 도로 실선 대신 점선 · 「실선이 나온 운행은 점선으로 안 돌아감」(정정 12-18 11:54) (스텁 · 실서버 0 · 티맵 0 · 발송 0)
   ⓪ 원인 재현(COS91I_OLD=1 이면 eade8d3 의 api·lib 로 같은 장면) — 첫 곳 완료 뒤 앱이 카드 차례를 보내 서버가 선을 버리고(eta) 그 차례에 맞는 칸이 없어 다시 받지도 못함
   ① 운행 길 유지 — 같은 차례 다시 보냄·push 30번·완료 2곳·다시 열기: 티맵 0 · 선 그대로
   ② 차례 바뀜 — 새 선 받기 전 응답도 실선 · 3분 뒤 push 가 새 길(티맵 1)
   ③ 300m 벗어남 → 새 노선(바뀌는 것이 정상) · 벗어난 동안 받아 둔 선 그대로
   ④ 직접 차례(최적화 칸 없음) — 출발 알림 때 받음(전에는 noslot 으로 늘 점선) ⑤ 멈춤 = 선 0(위치 감춤) · 다시 켜면 그대로
   ⑥ 앱 liveRunOrder — 완료 뒤에도 오늘 결과 차례(routeLast) ⑦ 티맵 호출 수 표 · searchOption·carType 값 ⑧ 소스 약속 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';

const OLD = process.env.COS91I_OLD === '1';
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 90) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
/* 옛 판(eade8d3)으로 돌릴 때는 api·lib 를 임시 폴더에 풀어 그쪽을 부른다 */
let ROOT = COS_ROOT;
if (OLD) {
  ROOT = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91i-').replace(/\\/g, '/');
  cp.execSync('git -C ' + COS_ROOT + ' archive eade8d3 api lib | tar -x -C "' + ROOT + '"');
}
const U = (p) => pathToFileURL(ROOT + '/' + p).href;

/* ── 가짜 firebase-admin (live90o 와 같은 틀) ── */
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
const NOW = Date.UTC(2026, 11, 2, 6, 0, 0);    /* 2026-12-02 15:00 KST · 수 */
let T = NOW; Date.now = () => T;
const KDATE = '2026-12-02', DAY = '수';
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
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; } };
const LV = await import(U('lib/live-core.js'));
const LIVE_API = (await import(U('api/live.js'))).default;
async function call(api, body, tok) {
  const r = { code: 200, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.end = () => r; r.setHeader = (k, v) => { r.headers[k] = v; };
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.4', 'user-agent': 'Mozilla/5.0 (X11)' }, body };
  if (tok) req.headers.authorization = 'Bearer ' + tok;
  await api(req, r); return r;
}
const ORG = '_test';
const M = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-1111-000' + i, location: 'L' + i, lat: 37.45 + i / 1000, lon: 126.70 + i / 1000 }));
function seed(cs1) {
  S.docs = {};
  S.docs['users/OWNER'] = { orgId: ORG, bizType: 'academy', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['admins/OWNER'] = { role: 'master' };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]) };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: 'academy', tel: '032-111-2222' }) };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
  S.tokens.DRV = { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  if (cs1) S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify(cs1) };
}
const SEG = (lat0, lon0, lat1, lon1, k) => { const o = []; for (let i = 0; i <= (k || 20); i++) o.push([lat0 + (lat1 - lat0) * i / (k || 20), lon0 + (lon1 - lon0) * i / (k || 20)]); return o; };
const P0 = [37.4500, 126.7000], P1 = [37.451, 126.701], P2 = [37.452, 126.702], P3 = [37.453, 126.703];
const PT = { 1: P1, 2: P2, 3: P3 };
const SLOT = 'c1|수|pickup';
/* 최적화 결과 차례(routeLast) — 출발지 P0 → ids 차례로 들어가는 선 */
const geoFor = (ids) => { let prev = P0; return ids.map((id) => { const g = LV.lineEncode(SEG(...prev, ...PT[id])); prev = PT[id]; return g; }); };
const CS = (ids, withGeo, ride) => ({ ride: ride || {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {},
  routeLast: ids ? { [SLOT]: Object.assign({ ids: ids, at: NOW - 3600e3 }, withGeo ? { geo: geoFor(ids) } : {}) } : {} });
const setCs = (st) => { S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify(st) }; };
const csOf = () => JSON.parse(S.docs['orgs/' + ORG + '/carState/car1'].value);
const runDoc = () => S.docs['carLive/' + ORG + '_car1'];
/* 가짜 티맵(live90o 와 같은 꼴) · 진짜 호출 0 */
const CALLS = [];
let TMAP_MODE = 'ok';
globalThis.fetch = async (url, opt) => {
  const q = JSON.parse(opt.body); CALLS.push({ url: String(url), q: q });
  if (TMAP_MODE === 'fail') return { ok: false, status: 500, text: async () => '{"error":{"id":"500","code":"X"}}' };
  const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: '' } }];
  for (let i = 1; i < pts.length; i++) {
    const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
    F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: '' } });
    F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(...pts[i - 1], ...pts[i], 10).map((p) => [p[1], p[0]]) }, properties: { index: String(i), viaPointId: id, pointType: pt, distance: '100' } });
  }
  const j = { type: 'FeatureCollection', properties: { totalDistance: '1000', totalTime: '300' }, features: F };
  return { ok: true, status: 200, text: async () => JSON.stringify(j) };
};
process.env.RC_TMAP_KEY = 'test-key-x';
const start = async (order) => (await call(LIVE_API, { action: 'start', leg: 'pick', order: order }, 'DRV')).body;
const push = async (key, lat, lon, dt) => { T += (dt || 5000); return (await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: key, lat: lat, lon: lon, acc: 10 })).body; };
const reroute = async (key) => (await call(LIVE_API, { action: 'reroute', org: ORG, carId: 'car1', key: key })).body;
const eta = async (key, order) => (await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key: key, eta: {}, order: order })).body;
let VIEW = null;
const view = async () => (await call(LIVE_API, { action: 'view', t: VIEW })).body;
const done = (id) => { const st = csOf(); st.ride[id] = { on: false, offDay: KDATE }; setCs(st); };
const near = (a, b, m) => !!a && !!b && Math.abs(a[0] - b[0]) * 111320 < m && Math.abs(a[1] - b[1]) * 88000 < m;
const firstPt = (r) => LV.lineDecode(r || '')[0];
const ON1 = [37.4505, 126.7005];         /* 출발지 → 1 사이 */
const OFF = [37.4600, 126.7005];         /* 북쪽 약 1km */

console.log((OLD ? '【옛 판 eade8d3】' : '【고친 판】') + ' api·lib');

console.log(NL + '════ ⓪ 사장님 장면 재현 — 최적화 차례 3·1·2 · 우리 = 2 · 첫 곳(3) 완료 뒤 앱이 카드 차례 1·2·3 을 보냄(91-H)');
{
  seed(CS(['3', '1', '2'], true)); T = NOW; CALLS.length = 0;
  const s0 = await start(['3', '1', '2']);
  VIEW = (await LV.issueView(FB, ORG, M[1], 'pick', { now: T })).token;
  await reroute(s0.key);                                  /* 출발 알림(위치 아직 없음 → 첫 push 때) */
  await push(s0.key, ...ON1);
  const v1 = await view();
  ck('★ 출발 알림 뒤 — 받는 분 화면 도로 실선', !!v1.route && v1.kmRoad === true, true);
  ck('  티맵 1번(출발 알림 다시 받기)', CALLS.length, 1);
  done('3'); await eta(s0.key, ['1', '2', '3']);        /* 옛 앱: 완료 → optimizedOrder=null → 카드 차례 */
  for (let i = 0; i < 3; i++) await push(s0.key, ...ON1);
  const v2 = await view();
  ck((OLD ? '★ 재현 — ' : '★ 고침 — ') + '첫 곳 완료 + 카드 차례 뒤 받는 분 화면', v2.route ? '실선' : '점선', OLD ? '점선' : '실선');
  ck('  운행 길(rgeo) 남음', Array.isArray(runDoc().rgeo), OLD ? false : true);
  T += 3 * 60 * 1000; await push(s0.key, ...ON1);
  const v3 = await view();
  ck((OLD ? '★ 재현 — 3분 뒤에도 다시 못 받음(칸 없음)' : '★ 고침 — 3분 뒤 push 가 새 차례 길을 받음'), (v3.route ? '실선' : '점선') + ' 티맵' + CALLS.length, OLD ? '점선 티맵1' : '실선 티맵2');
  if (!OLD) ck('  새 길 ids = 지금 차례 1·2·3', JSON.stringify(runDoc().rgeoIds), '["1","2","3"]');
}

if (OLD) { console.log(NL + '────────────────────────────────────────' + NL + '  ' + (fail ? '✘ ' : '✔ ') + pass + '/' + (pass + fail) + (fail ? ' 실패 ' + fail : ' 전부 통과') + ' (옛 판 재현)'); process.exit(fail ? 1 : 0); }

console.log(NL + '════ ① 같은 차례 다시 보냄 · push 30번 · 완료 2곳 · 다시 열기 — 선 유지 · 티맵 0');
{
  seed(CS(['3', '1', '2'], true)); T = NOW; CALLS.length = 0;
  const s0 = await start(['3', '1', '2']);
  VIEW = (await LV.issueView(FB, ORG, M[1], 'pick', { now: T })).token;
  await reroute(s0.key); await push(s0.key, ...ON1);
  const g0 = JSON.stringify(runDoc().rgeo), c0 = CALLS.length;
  for (let i = 0; i < 30; i++) { await push(s0.key, ...ON1); if (i % 5 === 0) await eta(s0.key, ['3', '1', '2']); }
  ck('★ push 30번 + 같은 차례 eta 6번 — 운행 길 그대로 · 티맵 0', (JSON.stringify(runDoc().rgeo) === g0) + ' ' + (CALLS.length - c0), 'true 0');
  done('3'); done('1');
  for (let i = 0; i < 5; i++) await push(s0.key, ...ON1);
  const v = await view();
  ck('★ 완료 2곳(3·1) — 운행 길 그대로 · 화면 실선(남은 구간만) · 티맵 0', (JSON.stringify(runDoc().rgeo) === g0) + ' ' + !!v.route + ' ' + (CALLS.length - c0), 'true true 0');
  const rs = (await call(LIVE_API, { action: 'resume', op: 'go' }, 'DRV')).body;
  for (let i = 0; i < 3; i++) await push(rs.key, ...ON1);
  ck('★ 다시 열기(resume go · 같은 runId) — 운행 길 그대로 · 티맵 0', (rs.runId === s0.runId) + ' ' + (JSON.stringify(runDoc().rgeo) === g0) + ' ' + (CALLS.length - c0), 'true true 0');
}

console.log(NL + '════ ② 실제로 차례를 바꿈 — 새 선을 받기 전에도 실선 · 3분 뒤 새 길');
{
  seed(CS(['1', '2', '3'], true)); T = NOW; CALLS.length = 0;
  const s0 = await start(['1', '2', '3']);
  VIEW = (await LV.issueView(FB, ORG, M[2], 'pick', { now: T })).token;
  await reroute(s0.key); await push(s0.key, ...ON1);
  const c0 = CALLS.length;
  await eta(s0.key, ['2', '1', '3']);
  const a = await view(); await push(s0.key, ...ON1); const b = await view();
  ck('★ 바꾼 뒤 1·2번째 응답 — 앞 선 그대로(실선 · 점선 0)', (!!a.route) + ' ' + (!!b.route), 'true true');
  ck('  그 사이 티맵 0(마지막 다시 받기에서 3분 전)', CALLS.length - c0, 0);
  T += 3 * 60 * 1000; await push(s0.key, ...ON1);
  const c = await view();
  ck('★ 3분 뒤 push — 새 차례 길(티맵 1) · ids 2·1·3 · 화면 실선', (CALLS.length - c0) + ' ' + JSON.stringify(runDoc().rgeoIds) + ' ' + !!c.route, '1 ["2","1","3"] true');
  for (let i = 0; i < 10; i++) await push(s0.key, ...ON1);
  ck('  그 뒤 같은 차례면 더 안 받음', CALLS.length - c0, 1);
}

console.log(NL + '════ ③ 300m 벗어남 — 새 노선으로 바뀜(정상) · 바뀌기 전에도 실선');
{
  seed(CS(['1', '2', '3'], true)); T = NOW; CALLS.length = 0;
  const s0 = await start(['1', '2', '3']);
  VIEW = (await LV.issueView(FB, ORG, M[2], 'pick', { now: T })).token;
  await reroute(s0.key); await push(s0.key, ...ON1);
  const c0 = CALLS.length, g0 = JSON.stringify(runDoc().rgeo);
  T += 3 * 60 * 1000; await push(s0.key, ...OFF);
  const a = await view();
  ck('★ 벗어난 첫 위치 — 받는 분 화면 실선 그대로(전에는 300m 넘으면 선 0 → 점선)', !!a.route, true);
  await push(s0.key, ...OFF);
  const b = await view();
  ck('★ 연속 2번 → 새 노선(티맵 1) · 길이 바뀜 · 새 선은 차 위치에서', (CALLS.length - c0) + ' ' + (JSON.stringify(runDoc().rgeo) !== g0) + ' ' + near(firstPt(b.route), OFF, 3), '1 true true');
}

console.log(NL + '════ ④ 직접 차례(최적화 칸 없음) — 출발 알림 때 도로 선을 받는다');
{
  seed(CS(null, false)); T = NOW; CALLS.length = 0;
  const s0 = await start(['1', '2', '3']);
  VIEW = (await LV.issueView(FB, ORG, M[2], 'pick', { now: T })).token;
  await reroute(s0.key); await push(s0.key, ...ON1);
  const v = await view();
  ck('★ 칸 없음 → 운행 차례 그대로 받음 · 티맵 1 · 실선(전: noslot · 티맵 0 · 점선)', CALLS.length + ' ' + !!v.route + ' ' + JSON.stringify(runDoc().rgeoIds), '1 true ["1","2","3"]');
  ck('  하루 셈 칸 이름 = run|pick', JSON.stringify(Object.keys((S.docs['liveReroute/' + ORG + '_car1'] || {}).dep || {})), '["run|pick"]');
  /* 출발 알림을 안 눌렀어도(rpend 없음) 선이 없으면 push 가 한 번 채운다 */
  seed(CS(null, false)); T = NOW; CALLS.length = 0;
  const s1 = await start(['1', '2', '3']);
  await push(s1.key, ...ON1);
  ck('★ 출발 알림 없이 운행만 — 첫 push 가 한 번 채움(티맵 1)', CALLS.length + ' ' + Array.isArray(runDoc().rgeo), '1 true');
  for (let i = 0; i < 20; i++) await push(s1.key, ...ON1);
  ck('  그 뒤 같은 차례 — 더 안 받음', CALLS.length, 1);
  /* 티맵 실패 — 채우기끼리 10분 · 하루 10번 */
  seed(CS(null, false)); T = NOW; CALLS.length = 0; TMAP_MODE = 'fail';
  const s2 = await start(['1', '2', '3']);
  for (let i = 0; i < 12 * 12; i++) await push(s2.key, ...ON1, 5000);   /* 12분 */
  ck('★ 티맵 실패 — 12분 동안 채우기 2번(10분 간격) · 화면은 점선(한 번도 못 받음)', CALLS.length + ' ' + !!(await (async () => { VIEW = (await LV.issueView(FB, ORG, M[2], 'pick', { now: T })).token; return (await view()).route; })()), '2 false');
  TMAP_MODE = 'ok';
}

console.log(NL + '════ ⑤ 잠시 멈춤 — 선 0(위치 감춤 · 종전) · 다시 켜면 받아 둔 선 그대로');
{
  seed(CS(['1', '2', '3'], true)); T = NOW; CALLS.length = 0;
  const s0 = await start(['1', '2', '3']);
  VIEW = (await LV.issueView(FB, ORG, M[2], 'pick', { now: T })).token;
  await reroute(s0.key); await push(s0.key, ...ON1);
  const g0 = JSON.stringify(runDoc().rgeo);
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: s0.key, paused: true });
  const a = await view();
  ck('  멈춤 — state paused · 선 0', a.state + ' ' + JSON.stringify(a.route), 'paused ""');
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: s0.key, paused: false });
  await push(s0.key, ...ON1);
  const b = await view();
  ck('★ 다시 켬 — 받아 둔 운행 길 그대로 · 실선', (JSON.stringify(runDoc().rgeo) === g0) + ' ' + !!b.route, 'true true');
}

console.log(NL + '════ ⑥ 앱 liveRunOrder — 완료로 optimizedOrder 가 비어도 오늘 결과 차례(routeLast)');
{
  const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
  const src = APP.slice(APP.indexOf('function liveRunOrder(){'), APP.indexOf(NL + '}' + NL, APP.indexOf('function liveRunOrder(){')) + 3);
  const mk = (rl, ordIds) => new Function('liveOrderIds', 'loadRouteLast', 'routeOrderSlot', 'localDateStr', 'todayStr', 'isLogiBiz', 'members', 'currentDay', 'currentCourseId', 'currentCarId', 'legView', 'cardGroup', 'isDropLeg', '_mById', 'ridesDropToday', 'todayDay', 'dayCourseOf', 'legCarOf', 'onDay',
    src + '; return liveRunOrder();')(() => ordIds, () => rl, () => 'car1|c1|수|pickup', (d) => d.toISOString().slice(0, 10), () => '2026-12-02', () => false,
    [{ id: 1, days: ['수'] }, { id: 2, days: ['수'] }, { id: 3, days: ['수'] }], '수', 'c1', 'car1', (m) => m, () => 'open', () => false, () => null, () => true, () => '수', () => 'c1', () => 'car1', (m, d) => m.days.includes(d));   /* ★ 92-T: 명단 고르기 한 벌 onDay(택배 하루 배송 밖 = 옛 days 그대로) */
  const TODAY = Date.UTC(2026, 11, 2, 3, 0, 0), YDAY = TODAY - 864e5;
  ck('★ 정한 차례 있으면 그것', JSON.stringify(mk({}, ['3', '1', '2'])), '["3","1","2"]');
  ck('★ 완료 뒤(정한 차례 빔) · 오늘 결과 차례 → 그 차례 그대로', JSON.stringify(mk({ 'car1|c1|수|pickup': { ids: ['3', '1', '2'], at: TODAY } }, [])), '["3","1","2"]');
  ck('  오늘 것이 아니면(지난주) → 카드 차례(종전)', JSON.stringify(mk({ 'car1|c1|수|pickup': { ids: ['3', '1', '2'], at: YDAY } }, [])), '["1","2","3"]');
  ck('  결과 차례 없음 → 카드 차례(종전)', JSON.stringify(mk({}, [])), '["1","2","3"]');
}

console.log(NL + '════ ⑦ 티맵 호출 · searchOption · carType');
{
  /* ★ 91-J: 이 약속(91-I 때 값)은 그 회차 커밋(1133391) 글로 잰다 — 91-J 부터 값은 lib/route-veh.js 한 벌(차량 값 없으면 같은 0·4) */
  const TR = LF(cp.execSync('git -C ' + COS_ROOT + ' show 1133391:lib/tmap-route.js').toString());
  const so = (TR.match(/searchOption:\s*'(\d+)'/) || [])[1], ct = (TR.match(/carType:\s*'(\d+)'/) || [])[1];
  ck('  다시 받기·최적화·순서 셈 모두 lib/tmap-route.js 한 벌 — searchOption · carType', so + ' · ' + ct, '0 · 4');
}

console.log(NL + '════ ⑧ 소스 약속');
{
  const LIVE = LF(fs.readFileSync(COS_ROOT + '/api/live.js', 'utf8')), VJ = LF(fs.readFileSync(COS_ROOT + '/share/view.js', 'utf8'));
  ck('  eta 가 rgeo·rgeoIds 를 null 로 지우는 줄 0', /upd\.rgeo\s*=\s*null|upd\.rgeoIds\s*=\s*null/.test(LIVE), false);
  ck('  view.js — 받은 실선 기억(roadKeep) · 끝이면 지움', /_tk\.roadKeep = roadPts/.test(VJ) && /_tk\.roadKeep = null/.test(VJ), true);
  ck('  규칙 파일 0줄 바뀜', (fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8').split(String.fromCharCode(13) + String.fromCharCode(10)).join(String.fromCharCode(10)).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === cp.execSync('git -C ' + COS_ROOT + ' show ' + 'eade8d3' + ':firestore.rules').toString()) ? 0 : 1, 0);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
}

console.log(NL + '────────────────────────────────────────' + NL + '  ' + (fail ? '✘ ' : '✔ ') + pass + '/' + (pass + fail) + (fail ? ' 실패 ' + fail : ' 전부 통과'));
process.exit(fail ? 1 : 0);
