/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드90-O(v380) — 위치 화면 도로 선을 차 위치에서 다시 받기 (스텁 · 실서버 0 · 티맵 0 · 발송 0)
   ① 한 벌(칸 고르기·남은 선·거리) ② 가: 출발 알림 때 reroute(위치 없으면 첫 위치 때 · 차 GPS 출발 · 끝난 곳 뺌 · 10분 안 0 · 보기 새 길)
   ③ GPS 없음·티맵 실패·멈춤 → 종전 선 ④ 나: 300m 연속 2번 · 3분 · 하루 10번 · 날 바뀜 · 멈춤
   ⑤ 선 없음·차례 다름·다른 차량·그 사이 칸 바뀜·eta 로 선 심기 ⑥ 티맵 호출 수 표 ⑦ 앱 ⑧ 소스 약속
   ★ 90-O2: 다시 받은 길은 운행 문서(carLive.rgeo)에만 — 차량 기록 routeLast.geo 바이트 그대로 · 보기는 rgeo 먼저 · 운행이 닫히면 0 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(62) + String(got).slice(0, 80) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const { thisRef } = await import(U('tests/thisref.js')).then((m) => m.default || m);
const THIS_REF = thisRef(380);
/* ★ 91-I: 다시 받기·선 지우기 규칙이 바뀌었다(받은 선 유지 · 칸 없어도 받음 · 비면 채움) — 이 묶음은 **그 회차 커밋의 api·lib** 로 돈다(약속 고정) · 지금 규칙은 live91i.mjs */
const API_ROOT = (() => { if (!THIS_REF) return COS_ROOT; const d = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c380-').replace(/\\/g, '/'); cp.execSync('git -C ' + COS_ROOT + ' archive ' + THIS_REF + ' api lib | tar -x -C "' + d + '"'); return d; })();
const UA = (p) => pathToFileURL(API_ROOT + '/' + p).href;
const READ = (f) => (THIS_REF ? gshow(THIS_REF, f) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
const APP = READ('index.html');
const BASE = '11e5603';

/* ── 가짜 firebase-admin (route90j 와 같은 틀) ── */
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
const NOW = Date.UTC(2026, 11, 2, 6, 0, 0); Date.now = () => NOW;    /* 2026-12-02 15:00 KST · 수 */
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
const LV = await import(UA('lib/live-core.js'));
const LIVE_API = (await import(UA('api/live.js'))).default;
async function call(api, body, tok) {
  const r = { code: 200, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.end = () => r; r.setHeader = (k, v) => { r.headers[k] = v; };
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.4', 'user-agent': 'Mozilla/5.0 (X11)' }, body };
  if (tok) req.headers.authorization = 'Bearer ' + tok;
  await api(req, r); return r;
}
const ORG = '_test';
const M = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-1111-000' + i, location: 'L' + i, lat: 37.45 + i / 1000, lon: 126.70 + i / 1000 }));
function seed(cs1, cs2) {
  S.docs = {};
  S.docs['users/OWNER'] = { orgId: ORG, bizType: 'academy', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['admins/OWNER'] = { role: 'master' };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }, { id: 'car2', name: '2호차' }]) };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: 'academy', tel: '032-111-2222' }) };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
  S.tokens.DRV = { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  if (cs1) S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify(cs1) };
  if (cs2) S.docs['orgs/' + ORG + '/carState/car2'] = { value: JSON.stringify(cs2) };
}



/* ── 90-O 틀 ── */
let T = NOW; Date.now = () => T;
const RR = await import(UA('lib/live-reroute.js'));
const SEG = (lat0, lon0, lat1, lon1, k) => { const o = []; for (let i = 0; i <= (k || 20); i++) o.push([lat0 + (lat1 - lat0) * i / (k || 20), lon0 + (lon1 - lon0) * i / (k || 20)]); return o; };
const P0 = [37.4500, 126.7000], P1 = [37.451, 126.701], P2 = [37.452, 126.702], P3 = [37.453, 126.703];   /* M 좌표(37.45+i/1000) 와 같다 */
const G = [SEG(...P0, ...P1), SEG(...P1, ...P2), SEG(...P2, ...P3)].map((g) => LV.lineEncode(g));
const near = (a, b, m) => Math.abs(a[0] - b[0]) * 111320 < m && Math.abs(a[1] - b[1]) * 88000 < m;
const SLOT = 'c1|수|pickup';
const CS = (geo, ride, extra) => Object.assign({ ride: ride || {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {},
  routeLast: { [SLOT]: Object.assign({ ids: ['1', '2', '3'], at: NOW - 3600e3 }, geo ? { geo: geo } : {}) } }, extra || {});
const csOf = (car) => JSON.parse(S.docs['orgs/' + ORG + '/carState/' + (car || 'car1')].value);
const runDoc = () => S.docs['carLive/' + ORG + '_car1'];
const quota = () => S.docs['liveReroute/' + ORG + '_car1'] || null;
/* 가짜 티맵 — 받은 요청으로 응답을 만든다(공식 꼴: Point 뒤 그 지점으로 들어가는 LineString) · 진짜 호출 0 */
const CALLS = [];
let TMAP_MODE = 'ok', onCall = null;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt) => {
  const q = JSON.parse(opt.body); CALLS.push({ url: String(url), q: q, key: (opt.headers || {}).appKey });
  if (onCall) onCall();
  if (TMAP_MODE === 'fail') return { ok: false, status: 500, text: async () => '{"error":{"id":"500","code":"X"}}' };
  const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: '' } }];
  for (let i = 1; i < pts.length; i++) {
    const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
    F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: '' } });
    F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(...pts[i - 1], ...pts[i], 10).map((p) => [p[1], p[0]]) }, properties: { index: String(i), viaPointId: id, pointType: pt } });
  }
  const j = { type: 'FeatureCollection', properties: { totalDistance: '1000', totalTime: '300' }, features: F };
  return { ok: true, status: 200, text: async () => JSON.stringify(j) };
};
process.env.RC_TMAP_KEY = 'test-key-x';
const start = async (order, extra) => (await call(LIVE_API, Object.assign({ action: 'start', leg: 'pick', order: order || ['1', '2', '3'] }, extra || {}), 'DRV')).body;
const push = async (key, lat, lon) => { T += 5000; return (await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: key, lat: lat, lon: lon, acc: 10 })).body; };
const reroute = async (key) => (await call(LIVE_API, { action: 'reroute', org: ORG, carId: 'car1', key: key })).body;
const ON = [37.4505, 126.7005], OFF = [37.4600, 126.7005];   /* 선 위(1번째 구간 가운데) · 북쪽 약 1km */

console.log('════ ① 한 벌 — 칸 고르기 · 남은 선 · 거리');
{
  const st = CS(G, { 1: { on: false, offDay: KDATE } });
  const sl = RR.slotOfRun(st, ['1', '2', '3'], 'pick', DAY, NOW);
  ck('★ 운행 차례와 같은 ids 의 칸만', sl && sl.key, SLOT);
  ck('  차례가 다르면 칸 없음', RR.slotOfRun(st, ['2', '1', '3'], 'pick', DAY, NOW), null);
  ck('  다른 요일·다른 구간이면 없음', [RR.slotOfRun(st, ['1', '2', '3'], 'pick', '목', NOW), RR.slotOfRun(st, ['1', '2', '3'], 'drop', DAY, NOW)].join(','), ',');
  const rl = LV.lineDecode(RR.remainLine(sl, st, 'pick', KDATE));
  ck('★ 남은 선 = 끝난 1번째 구간 빼고(2·3번째) · 시작 P1', near(rl[0], P1, 2) && near(rl[rl.length - 1], P3, 2), true);
  ck('  거리 — 선 위 0m 근처 · 1km 북쪽은 300m 넘음', [RR.lineOffM(LV.lineEncode(SEG(...P0, ...P3)), 37.4515, 126.7015) < 20, RR.lineOffM(LV.lineEncode(SEG(...P0, ...P3)), 37.4615, 126.7015) > 300, RR.lineOffM('', 37.45, 126.7)].join(','), 'true,true,Infinity');
}

console.log(NL + '════ ② 가 — 출발 알림 때(reroute) · 차 위치에서 · 끝난 곳 빼고 · 차례 그대로');
{
  seed(CS(G, { 1: { on: false, offDay: KDATE } })); T = NOW; CALLS.length = 0;
  const CS0 = S.docs['orgs/' + ORG + '/carState/car1'].value;
  const st0 = await start();
  ck('  운행 열림 · 비교용 선(rline) 심음', !!(st0.ok && runDoc().rline && runDoc().rkey === SLOT), true);
  const r1 = await reroute(st0.key);
  ck('★ 위치가 아직 없으면 표시만(pending) · 티맵 0', r1.pending + ' ' + CALLS.length, 'true 0');
  await push(st0.key, ...ON);
  ck('★ 첫 위치에서 다시 받기 — 티맵 1번 · 다중 경유지(routeSequential30)', CALLS.length + ' ' + /routeSequential30\?version=1$/.test(CALLS[0] && CALLS[0].url), '1 true');
  const q = CALLS[0].q;
  ck('★ 출발 = 차 GPS · 경유 = 2 · 도착 = 3(끝난 1 뺌 · 차례 그대로)', [q.startY, q.startX, q.viaPoints.length, q.viaPoints[0].viaY, q.endY].join(','), '37.450500,126.700500,1,37.452000,37.453000');
  ck('  키는 머리말로 · 서버 env 그 값', CALLS[0].key, 'test-key-x');
  const rd = runDoc();
  const g1 = LV.lineDecode(rd.rgeo[1]), g2 = LV.lineDecode(rd.rgeo[2]);
  ck('★ 다시 받은 길 = 운행 문서 rgeo — ids 그대로 · 끝난 곳 빈 칸 · 2번째 = 차→2 · 3번째 = 2→3', JSON.stringify(rd.rgeoIds) + ' "' + rd.rgeo[0] + '" ' + (near(g1[0], ON, 2) && near(g1[g1.length - 1], P2, 2)) + ' ' + (near(g2[0], P2, 2) && near(g2[g2.length - 1], P3, 2)), '["1","2","3"] "" true true');
  ck('★ 90-O2 — 차량 기록(7일 보관 칸) 바이트 그대로 · 차 위치 0', S.docs['orgs/' + ORG + '/carState/car1'].value === CS0, true);
  ck('  하루 셈 = 1 · 칸 시각 적음', quota().n + ' ' + (quota().dep[SLOT] === T), '1 true');
  ck('  운행 문서 비교용 선 = 새 선(차 위치에서 시작)', near(LV.lineDecode(runDoc().rline)[0], ON, 2), true);
  const r2 = await reroute(st0.key);
  ck('★ 같은 칸 10분 안 다시 누름 → 티맵 0', CALLS.length + ' ' + r2.done + ' ' + r2.why, '1 false again');
  T += 10 * 60 * 1000; await push(st0.key, ...ON);
  const r3 = await reroute(st0.key);
  ck('  10분 지나면 다시 받음(셈 2)', CALLS.length + ' ' + r3.done + ' ' + quota().n, '2 true 2');
  /* 보기 — 새 선이 그대로 나간다(보기 화면 0줄) */
  const iv = await LV.issueView(FB, ORG, M[2], 'pick', { now: T });
  const v = (await call(LIVE_API, { action: 'view', t: iv.token })).body;
  const vr = LV.lineDecode(v.route);
  ck('★ 보호자 보기 — 차 자리부터 · 우리(3) 까지 · 새 길(rgeo)', v.state + ' ' + (vr.length > 2 && near(vr[0], ON, 3) && near(vr[vr.length - 1], P3, 2)), 'live true');
  /* 운행 닫힘 → 다시 받은 길도 같이 사라짐 · 다음 운행 보기는 차량 기록 길(출발지 기준) */
  await call(LIVE_API, { action: 'stop', org: ORG, carId: 'car1', key: st0.key });
  ck('★ 운행 닫힘 → 운행 문서에 rgeo·rgeoIds·rline 0', ['rgeo', 'rgeoIds', 'rline'].some((k) => k in runDoc()), false);
  const st1 = await start();
  ck('  다음 운행 문서에도 rgeo 0', 'rgeo' in runDoc(), false);
  await push(st1.key, 37.4512, 126.7012);
  const v2 = (await call(LIVE_API, { action: 'view', t: iv.token })).body, v2r = LV.lineDecode(v2.route);
  ck('★ 다음 운행 보기 = 차량 기록 길(2→3 구간 · 출발지 기준 · 차 위치 시작 아님)', v2.state + ' ' + (v2r.length > 2 && near(v2r[v2r.length - 1], P3, 2) && near(v2r[0], [37.4512, 126.7012], 3) && !near(v2r[0], ON, 30)), 'live true');
  ck('  그동안 차량 기록 바이트 그대로', S.docs['orgs/' + ORG + '/carState/car1'].value === CS0, true);
}

console.log(NL + '════ ③ 가 — GPS 없음·실패·멈춤 → 종전 선');
{
  seed(CS(G)); T = NOW; CALLS.length = 0;
  const s1 = await start();
  await reroute(s1.key);
  T += 4 * 60 * 1000;                                   /* 3분 넘게 위치가 안 옴 */
  await push(s1.key, ...ON);
  ck('★ 위치가 3분 안에 안 오면 다시 받기 없음 · 선 그대로', CALLS.length + ' ' + (csOf().routeLast[SLOT].geo[0] === G[0]) + ' ' + ('rgeo' in runDoc()), '0 true false');
  ck('  표시(rpend)는 지워짐', Number(runDoc().rpend) || 0, 0);
  T += 11 * 60 * 1000; await push(s1.key, ...ON);
  TMAP_MODE = 'fail';
  const r = await reroute(s1.key);
  TMAP_MODE = 'ok';
  ck('★ 티맵 실패 → 선 그대로 · 응답 ok(알림 막지 않음) · 셈은 1(부른 것은 셈)', [r.ok, r.done, r.why, csOf().routeLast[SLOT].geo[1] === G[1] && !('rgeo' in runDoc()), quota().n].join(','), 'true,false,tmap,true,1');
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: s1.key, paused: true });
  const rp = await reroute(s1.key);
  ck('★ 잠시 멈춤이면 아무것도 안 함', rp.paused + ' ' + CALLS.length, 'true 1');
}

console.log(NL + '════ ④ 나 — 길 벗어남(300m · 연속 2번 · 3분 · 하루 10번)');
{
  seed(CS(G)); T = NOW; CALLS.length = 0;
  const s = await start();
  await push(s.key, ...ON);
  ck('  선 위 → 0', CALLS.length + ' ' + (runDoc().roff || 0), '0 0');
  await push(s.key, ...OFF);
  ck('★ 벗어남 1번 → 0(셈 1)', CALLS.length + ' ' + runDoc().roff, '0 1');
  await push(s.key, ...ON);
  ck('  다시 선 위면 셈 0으로', runDoc().roff, 0);
  await push(s.key, ...OFF); await push(s.key, ...OFF);
  ck('★ 연속 2번 → 티맵 1 · 출발 = 차 자리 · 남은 곳 셋', CALLS.length + ' ' + CALLS[0].q.startY + ' ' + (CALLS[0].q.viaPoints.length + 1), '1 37.460000 3');
  ck('  새 비교용 선은 차 자리에서 → 그 자리는 이제 선 위', (RR.lineOffM(runDoc().rline, ...OFF) < 50) + ' ' + runDoc().roff, 'true 0');
  const FAR = [37.4700, 126.7005];
  await push(s.key, ...FAR); await push(s.key, ...FAR); await push(s.key, ...FAR);
  ck('★ 3분 안 → 더 벗어나도 0', CALLS.length, 1);
  T += 3 * 60 * 1000; await push(s.key, ...FAR);
  ck('  3분 지나고 벗어난 채 다음 위치 → 다시 1(셈 이어짐)', CALLS.length, 2);
  /* 하루 10번 */
  S.docs['liveReroute/' + ORG + '_car1'] = { org: ORG, carId: 'car1', day: KDATE, n: 10, at: T, dep: {} };
  T += 4 * 60 * 1000; const FAR2 = [37.4900, 126.7005];
  await push(s.key, ...FAR2); await push(s.key, ...FAR2);
  ck('★ 하루 10번 뒤 → 0', CALLS.length + ' ' + quota().n, '2 10');
  /* 날 바뀜 — 어제 셈 10 이면 오늘은 0부터 */
  S.docs['liveReroute/' + ORG + '_car1'] = { org: ORG, carId: 'car1', day: '2026-12-01', n: 10, at: T, dep: {} };
  T += 4 * 60 * 1000; const FAR3 = [37.5100, 126.7005];
  await push(s.key, ...FAR3); await push(s.key, ...FAR3);
  ck('★ 날 바뀜 → 다시 받음(셈 1)', CALLS.length + ' ' + quota().day + ' ' + quota().n, '3 2026-12-02 1');
  /* 멈춤 */
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: s.key, paused: true });
  T += 4 * 60 * 1000; await push(s.key, 37.53, 126.7); await push(s.key, 37.53, 126.7);
  ck('★ 잠시 멈춤 → 0(위치도 안 적음)', CALLS.length, 3);
}

console.log(NL + '════ ⑤ 나 — 선 없음 · 차례 다름 · 다른 차량 · 그 사이 칸 바뀜');
{
  seed(CS(null)); T = NOW; CALLS.length = 0;
  const s = await start();
  ck('  geo 없는 칸 → 비교용 선 0', (runDoc().rline || '') === '', true);
  await push(s.key, ...OFF); await push(s.key, ...OFF); await push(s.key, ...OFF);
  ck('★ geo 없음 → 벗어나도 0 · 셈 칸 안 생김', CALLS.length + ' ' + (runDoc().roff === undefined) + ' ' + quota(), '0 true null');
  seed(CS(G)); T = NOW;
  const s2 = await start(['2', '1', '3']);
  await push(s2.key, ...OFF); await push(s2.key, ...OFF); await reroute(s2.key);
  ck('★ 운행 차례가 칸 ids 와 다르면 → 0(선도 안 심음)', CALLS.length + ' ' + (runDoc().rline || '-'), '0 -');
  seed(CS(G), CS(G)); T = NOW;
  const s3 = await start();
  await push(s3.key, ...OFF); await push(s3.key, ...OFF);
  ck('★ 다른 차량(car2) 문서 섞임 0 · 셈 칸은 그 차량 것만', (csOf('car2').routeLast[SLOT].geo[0] === G[0]) + ' ' + !!quota() + ' ' + !S.docs['liveReroute/' + ORG + '_car2'] + ' ' + !S.docs['carLive/' + ORG + '_car2'], 'true true true true');
  seed(CS(G)); T = NOW; CALLS.length = 0;
  const s4 = await start();
  onCall = () => { const st = csOf(); st.routeLast[SLOT] = { ids: ['3', '2', '1'], at: T }; S.docs['orgs/' + ORG + '/carState/car1'].value = JSON.stringify(st); };
  await push(s4.key, ...OFF); await push(s4.key, ...OFF);
  onCall = null;
  ck('★ 부르는 사이 그 칸이 다시 최적화돼도 차량 기록은 안 건드림(새 칸 그대로)', CALLS.length + ' ' + JSON.stringify(csOf().routeLast[SLOT].ids) + ' ' + ('geo' in csOf().routeLast[SLOT]), '1 ["3","2","1"] false');
  /* 그 뒤 차례가 바뀌어 eta 가 오면 다시 받은 길(옛 차례)은 버린다 */
  await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key: s4.key, eta: {}, order: ['3', '2', '1'] });
  ck('★ 차례가 바뀌면(eta) 다시 받은 길 버림', runDoc().rgeo + ' ' + runDoc().rgeoIds, 'null null');
  /* eta 로 차례가 바뀌면 비교용 선도 그 칸으로 */
  seed(CS(G)); T = NOW;
  const s5 = await start(['2', '1', '3']);
  const e = (await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key: s5.key, eta: {}, order: ['1', '2', '3'] })).body;
  ck('  eta 로 차례가 칸과 같아지면 비교용 선 심음', e.ok + ' ' + !!runDoc().rline + ' ' + runDoc().rkey, 'true true ' + SLOT);
}

console.log(NL + '════ ⑥ 티맵 호출 수 표(한 운행 · 차량당 하루)');
{
  /* 출발 알림 1 + 벗어남 n — 하루 합 10 이면 끝 */
  seed(CS(G)); T = NOW; CALLS.length = 0;
  const s = await start();
  await reroute(s.key); await push(s.key, ...ON);
  let lat = 37.47;
  for (let k = 0; k < 15; k++) { T += 3 * 60 * 1000 + 1000; lat += 0.01; await push(s.key, lat, 126.7005); await push(s.key, lat, 126.7005); }
  ck('★ 출발 1 + 벗어남 15번 시도 → 하루 상한 10(차량당 최대 10)', CALLS.length + ' ' + quota().n, '10 10');
  console.log('    표: 출발 알림 1 · 벗어남 9 · 합 ' + CALLS.length + ' (상한 ' + RR.REROUTE_MAX + ')');
}

console.log(NL + '════ ⑦ 앱 — 출발 알림 때 한 번 · 화면 글 0');
{
  const fn = (name) => { const re = new RegExp('^(?:async )?function ' + name + '\\(', 'm'); const m = re.exec(APP); if (!m) throw new Error('no ' + name); return APP.slice(m.index, APP.indexOf(NL + '}', m.index) + 2); };
  const sent = []; const run = (L) => new Function('_live', 'liveApi', fn('liveReroute') + '; liveReroute();')(L, (b) => sent.push(b));
  run({ org: 'o', carId: 'c', key: 'k', paused: false }); run(null); run({ org: 'o', carId: 'c', key: 'k', paused: true });
  ck('★ liveReroute — 열쇠로 reroute 한 번 · 운행 없음·멈춤이면 0', JSON.stringify(sent), '[{"action":"reroute","org":"o","carId":"c","key":"k"}]');
  const sd = fn('sendDepartNotify');
  ck('★ 출발 알림 = 위치 열고(liveStart) 그 뒤 liveReroute · 실패해도 알림은 그대로', /Promise\.resolve\(liveStart\(liveLeg\(\)\)\)\.then\(function\(ok\)\{ if\(ok\) liveReroute\(\); \}\)\.catch/.test(sd), true);
  ck('  liveReroute 를 부르는 자리는 그 하나', (APP.match(/liveReroute\(\)/g) || []).length, 2);
  ck('  화면 글(토스트) 0 — liveReroute 안에 showToast 없음', /showToast/.test(fn('liveReroute')), false);
}

console.log(NL + '════ ⑧ 소스 약속');
{
  const LIVE = READ('api/live.js'), RQ = READ('api/rc-quick.js'), TR = READ('lib/tmap-route.js'), RRS = READ('lib/live-reroute.js');
  ck('★ 티맵 보내기·읽기 한 벌 — rc-quick·위치 서버가 lib/tmap-route.js 를 같이 씀', /from '\.\.\/lib\/tmap-route\.js'/.test(RQ) && /from '\.\/tmap-route\.js'/.test(RRS) && !/routeSequential/.test(RQ.replace(/\/\*[\s\S]*?\*\//g, '')) && (TR.match(/apis\.openapi\.sk\.com\/tmap\/routes\/'/g) || []).length === 1, true);
  const envs = (s) => Array.from(new Set(s.match(/process\.env\.[A-Z_]+/g) || [])).sort().join(',');
  ck('  새 env 0(위치 서버도 RC_TMAP_KEY·TMAP_KEY)', envs(RRS + TR) === 'process.env.RC_TMAP_KEY,process.env.TMAP_KEY' && envs(gshow(BASE, 'api/rc-quick.js')).indexOf('RC_TMAP_KEY') >= 0, true);
  ck('★ 규칙 0줄 · 새 칸 liveReroute 는 규칙 글자 0(= 앱 거부)', READ('firestore.rules') === gshow(BASE, 'firestore.rules') && READ('firestore.rules').indexOf('liveReroute') < 0, true);
  ck('  보기 화면 share/view.js·view.css 0줄', READ('share/view.js') === gshow(BASE, 'share/view.js') && READ('share/view.css') === gshow(BASE, 'share/view.css'), true);
  /* ★ 90-O2: live-core 는 보기(view)에서 다시 받은 길을 고르는 세 줄만 — 그 회차 커밋으로 잰다(★ 90-V2 부터 live-core 에 줄이 더해져 작업트리로 재면 거짓 실패) */
  const LCN = READ('lib/live-core.js'), LCO = gshow(BASE, 'lib/live-core.js');
  const addL = LCN.split(NL).filter((x) => LCO.split(NL).indexOf(x) < 0);
  ck('  lib/live-core.js — 바뀐 줄은 보기 다시 받은 길 고르기뿐(runGeo)', addL.length + ' ' + addL.every((x) => /runGeo|90-O2|routeCut\(rg, /.test(x)), '5 true');
  const RRN = LF(fs.readFileSync(COS_ROOT + '/lib/live-reroute.js', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ck('★ 90-O2 — 다시 받기 본체에 차량 기록 쓰기 0(carState 는 읽기만)', /collection\('carState'\)[^;]*\.get\(\)/.test(RRN) && !/carState[^;]*tx\.set|tx\.set\(ref,\s*\{\s*value/.test(RRN), true);
  ck('  api 함수 14', fs.readdirSync(COS_ROOT + '/api').filter((f) => /\.js$/.test(f)).length, 14);
  ck('  push 판단에 읽기 0 — 운행 문서 rline 으로만(본체만 읽는다)', /RR\.lineOffM\(r\.c\.rline/.test(LIVE) && !/seedLine/.test(LIVE.slice(LIVE.indexOf('async function doPush'), LIVE.indexOf('async function doReroute'))), true);
  ck('  APP_VERSION = version.json = 380', ((/const APP_VERSION = (\d+);/.exec(APP) || [])[1]) + '/' + JSON.parse(READ('version.json')).version, '380/380');
}
console.log(NL + '════ ⑨ 덧붙임 — 동의 문구에 티맵 한 줄 · 다시 묻지 않음');
{
  const LINE = '· 경로 계산: 도로 경로와 도착 예정을 계산하려고 운행 중 이 차의 위치를 티맵모빌리티(주) 길찾기에 보내요(계산에만 쓰고, 코스로드는 그 경로만 운행 동안 둬요)';
  const a = APP.indexOf('var LIVE_CONSENT_MSG'), MSG = APP.slice(a, APP.indexOf(';', APP.indexOf('위치 공유에 동의할까요?', a)));
  ck('★ 앱 동의 창 글에 티맵 줄 · 관리책임자 줄 바로 앞', MSG.indexOf(LINE) > 0 && MSG.indexOf(LINE) < MSG.indexOf('위치정보 관리책임자'), true);
  const XML = READ('android/app/src/main/res/values/strings.xml');
  ck('★ 안드로이드 공개 창(disclosure_body)에 같은 글 · 관리책임자 줄 바로 앞', XML.indexOf(LINE + String.fromCharCode(92) + 'n· 위치정보 관리책임자') > 0, true);
  ck('  HELP_QA 「위치 공유 잠시 멈춤 · 동의 철회」 에 같은 뜻 한 줄', /6\. 도로 경로·도착 예정을 계산하려고 운행 중 이 차의 위치를 <b>티맵모빌리티\(주\) 길찾기<\/b>에 보내요/.test(APP), true);
  /* 다시 묻지 않음 — 동의 판 번호·재동의 장치 0 · 서버 동의 판정 0줄 */
  const LIVE = READ('api/live.js'), OLD = gshow(BASE, 'api/live.js');
  const cut = (s) => s.slice(s.indexOf('  if (staffSide) {'), s.indexOf('  await LV.cleanOrg(A, org, now);'));
  ck('★ 서버 동의 판정(start) 0줄 · 동의 판 번호 칸 0', cut(LIVE) === cut(OLD) && !/consentVer|consentRev|CONSENT_VER/.test(LIVE + APP), true);
  seed(CS(G)); T = NOW;
  const r1 = await start();
  ck('★ 이미 동의한 차량 → 창 0(바로 운행)', r1.ok + ' ' + (r1.why || ''), 'true ');
  seed(CS(G)); T = NOW; delete S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'].liveConsentAt;
  const r2 = await start();
  ck('★ 처음 차량만 → 동의 물음 1(consent)', r2.ok + ' ' + r2.why, 'false consent');
}
globalThis.fetch = realFetch;
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
