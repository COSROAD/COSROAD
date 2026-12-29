/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드90-V2(v397) — 다시 받은 길의 실제 도로 시간·남은 거리 (스텁 · 실서버 0 · 티맵 0 · 발송 0)
   ① 한 벌(구간 거리·runEtaOf·minLeftReta·lineLenM) ② 운행 문서 reta·rdist·rtot · 응답 rv · 위치 화면 N분·약 ○km · 지난 예정 · 차례 바뀜·닫힘
   ③ 길 벗어남 push 응답 rv · 거리 없음 → 직선 · 멈춤·운행 없음 0 ④ 90-P 자동 시점 ⑤ 받는 칸 그대로(rc-quick·규칙)·앱·화면
   틀은 live90o 그대로 — 코스로드90-O(v380) — 위치 화면 도로 선을 차 위치에서 다시 받기 (스텁 · 실서버 0 · 티맵 0 · 발송 0)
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
const THIS_REF = thisRef(397);
/* ★ 91-I: 다시 받기·선 지우기 규칙이 바뀌었다(받은 선 유지 · 칸 없어도 받음 · 비면 채움) — 이 묶음은 **그 회차 커밋의 api·lib** 로 돈다(약속 고정) · 지금 규칙은 live91i.mjs */
const API_ROOT = (() => { if (!THIS_REF) return COS_ROOT; const d = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c397-').replace(/\\/g, '/'); cp.execSync('git -C ' + COS_ROOT + ' archive ' + THIS_REF + ' api lib | tar -x -C "' + d + '"'); return d; })();
const UA = (p) => pathToFileURL(API_ROOT + '/' + p).href;
const READ = (f) => (THIS_REF ? gshow(THIS_REF, f) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
const APP = READ('index.html');
const BASE = '11e5603', BASE2 = '1e8c736';   /* BASE2 = 90-V2 바로 앞(v396) */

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


/* ── 90-V2: 가짜 티맵에 도착 시각·구간 거리를 넣는다(공식 꼴 — Point arriveTime·deliveryTime · LineString properties.distance) ── */
const p2 = (n) => (n < 10 ? '0' : '') + n;
const ymd14 = (ms) => { const d = new Date(ms); return '' + d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + p2(d.getUTCSeconds()); };
const SEG_SEC = 120, SEG_M = 500;      /* i 번째 구간: 주행 120초 × i · 거리 500m × i */
let NO_DIST = false;
globalThis.fetch = async (url, opt) => {
  const q = JSON.parse(opt.body); CALLS.push({ url: String(url), q: q, key: (opt.headers || {}).appKey });
  if (TMAP_MODE === 'fail') return { ok: false, status: 500, text: async () => '{"error":{"id":"500","code":"X"}}' };
  const st = String(q.startTime); const t0 = Date.UTC(+st.slice(0, 4), +st.slice(4, 6) - 1, +st.slice(6, 8), +st.slice(8, 10), +st.slice(10, 12), 0);
  const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: ymd14(t0) } }];
  let drive = 0, stay = 0, tot = 0;
  for (let i = 1; i < pts.length; i++) {
    const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
    drive += SEG_SEC * i;
    F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: ymd14(t0 + (drive + stay) * 1000), deliveryTime: last ? '0' : '600' } });
    const lp = { index: String(i), viaPointId: id, pointType: pt }; if (!NO_DIST) lp.distance = String(SEG_M * i);
    F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(...pts[i - 1], ...pts[i], 10).map((p) => [p[1], p[0]]) }, properties: lp });
    if (!last) stay += 600; tot += SEG_M * i;
  }
  const j = { type: 'FeatureCollection', properties: { totalDistance: String(tot), totalTime: String(drive + stay) }, features: F };
  return { ok: true, status: 200, text: async () => JSON.stringify(j) };
};
const TR = await import(UA('lib/tmap-route.js'));
const DC = await import(UA('lib/depart-core.js'));
const view = async (tok) => (await call(LIVE_API, { action: 'view', t: tok })).body;

console.log('════ ① 한 벌 — 티맵 구간 거리 · 남은 곳 예정');
{
  const j = { features: [
    { type: 'Feature', geometry: { type: 'Point', coordinates: [126.7, 37.45] }, properties: { index: '0', pointType: 'S', viaPointId: '', arriveTime: '20261202150000' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [126.701, 37.451] }, properties: { index: '1', pointType: 'B1', viaPointId: '1', arriveTime: '20261202150200', deliveryTime: '600' } },
    { type: 'Feature', geometry: { type: 'LineString', coordinates: [[126.7, 37.45], [126.701, 37.451]] }, properties: { index: '1', pointType: 'B1', viaPointId: '1', distance: '700' } },
    { type: 'Feature', geometry: { type: 'LineString', coordinates: [[126.701, 37.451], [126.7012, 37.4512]] }, properties: { index: '1', pointType: 'B1', viaPointId: '1', distance: '50' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [126.702, 37.452] }, properties: { index: '2', pointType: 'E', viaPointId: '', arriveTime: '20261202151600' } },
    { type: 'Feature', geometry: { type: 'LineString', coordinates: [[126.701, 37.451], [126.702, 37.452]] }, properties: { index: '2', pointType: 'E', viaPointId: '', distance: '1200' } }
  ] };
  const p = TR.tmapParse(j, 1, '202612021500');
  ck('★ 구간 거리 = LineString distance 합(같은 구간 두 줄 → 750) · 도착지 -1', JSON.stringify(p.dist), '[{"i":0,"m":750},{"i":-1,"m":1200}]');
  ck('  stops·endSec 그대로(머문 600초 뺌)', JSON.stringify(p.stops) + ' ' + p.endSec, '[{"i":0,"sec":120}] 360');
  const noD = TR.tmapParse({ features: j.features.map((f) => (f.geometry.type === 'LineString' ? { type: f.type, geometry: f.geometry, properties: Object.assign({}, f.properties, { distance: undefined }) } : f)) }, 1, '202612021500');
  ck('  distance 칸이 없으면 0(지어내지 않음)', JSON.stringify(noD.dist), '[{"i":0,"m":0},{"i":-1,"m":0}]');
  const rv = RR.runEtaOf(p, ['2'], '3', NOW);
  ck('★ runEtaOf — 예정 = 지금 + 주행 초 + 앞 곳마다 60초', [(rv.reta['2'] - NOW) / 1000, (rv.reta['3'] - NOW) / 1000].join(','), '120,420');
  ck('★ 거리 = 차에서 그 곳까지 누적(m)', JSON.stringify(rv.rdist), '{"2":750,"3":1950}');
  ck('  STOP_SEC = 앱 ETA_STOP_SEC(60)', RR.STOP_SEC + ' ' + /ETA_STOP_SEC\s*=\s*60\b/.test(LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'))), '60 true');
  const rv2 = RR.runEtaOf({ stops: [], endSec: null, dist: [] }, ['2'], '3', NOW);
  ck('  시각·거리를 못 읽으면 넣지 않음', JSON.stringify(rv2), '{"reta":{},"rdist":{}}');
  ck('★ minLeftReta — 올림 · 1분 넘게 지난 값은 null · 없음 null', [LV.minLeftReta(NOW + 61000, NOW), LV.minLeftReta(NOW - 30000, NOW), LV.minLeftReta(NOW - 61000, NOW), LV.minLeftReta(0, NOW), LV.minLeftReta(undefined, NOW)].join(','), '2,0,,,');
  const L1 = LV.lineEncode([[37.45, 126.70], [37.46, 126.70]]);
  ck('  lineLenM — 위도 0.01° ≈ 1,112m · 빈 선 0', Math.round(LV.lineLenM(L1)) + ' ' + LV.lineLenM(''), '1112 0');
}

console.log(NL + '════ ② 다시 받기 → 운행 문서 reta·rdist·rtot · 응답 rv');
{
  seed(CS(G, { 1: { on: false, offDay: KDATE } })); T = NOW; CALLS.length = 0;
  const CS0 = S.docs['orgs/' + ORG + '/carState/car1'].value;
  const st0 = await start();
  const pb = await push(st0.key, ...ON);
  ck('  위치만 올림(벗어남 아님) → 티맵 0 · push 응답에 rv 없음', CALLS.length + ' ' + ('rv' in pb), '0 false');
  const r1 = await reroute(st0.key);
  ck('★ 출발 알림 때 다시 받기 → 티맵 1 · 응답 rv', CALLS.length + ' ' + r1.done + ' ' + !!(r1.rv && r1.rv.reta), '1 true true');
  const rd = runDoc();
  /* 남은 곳 2(경유 1) · 3(도착) — 2: 120초 · 3: 120+240=360초 + 앞 곳 1 × 60 */
  ck('★ 운행 문서 reta — 2 = 지금+120초 · 3 = 지금+420초', [(rd.reta['2'] - T) / 1000, (rd.reta['3'] - T) / 1000].join(','), '120,420');
  ck('★ 운행 문서 rdist — 2 = 500m · 3 = 500+1000m · 끝난 1 없음', JSON.stringify(rd.rdist), '{"2":500,"3":1500}');
  ck('  rtot = 티맵 total(초·m) + 시각', [rd.rtot.t, rd.rtot.d, rd.rtot.at === T].join(','), '960,1500,true');
  ck('  응답 rv = 운행 문서와 같은 값 · at', JSON.stringify(r1.rv.reta) === JSON.stringify(rd.reta) && JSON.stringify(r1.rv.rdist) === JSON.stringify(rd.rdist) && r1.rv.at === T, true);
  ck('★ 차량 기록(7일 보관 칸) 바이트 그대로 — 예정·거리는 운행 문서에만', S.docs['orgs/' + ORG + '/carState/car1'].value === CS0, true);
  /* 보호자 보기 — 우리 = 3 */
  const iv = await LV.issueView(FB, ORG, M[2], 'pick', { now: T });
  const v = await view(iv.token);
  ck('★ 위치 화면 「N분 이내」 = 다시 받은 예정(420초 → 7분)', v.state + ' ' + v.minLeft, 'live 7');
  const lenRoad = Math.round(LV.lineLenM(v.route) / 100) / 10;
  ck('★ 「약 ○km 남음」 = 차 → 우리 도로 선 길이 · road', [v.kmLeft, v.kmRoad, v.kmLeft === lenRoad && v.kmLeft > 0].join(','), lenRoad + ',true,true');
  /* 예정이 1분 넘게 지나면 앱 예정으로 */
  await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key: st0.key, eta: { '3': '15:30' } });
  T += 9 * 60 * 1000; await push(st0.key, ...ON);
  const v2 = await view(iv.token);
  ck('★ 다시 받은 예정이 1분 넘게 지나면 → 앱 예정(15:30 → 21분)', v2.minLeft, 21);
  /* 차례가 바뀌면 옛 예정·거리 버림 */
  await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key: st0.key, eta: {}, order: ['1', '3', '2'] });
  ck('★ eta 로 차례가 바뀌면 reta·rdist·rtot 버림', [runDoc().reta, runDoc().rdist, runDoc().rtot].join('|'), '||');
  await call(LIVE_API, { action: 'stop', org: ORG, carId: 'car1', key: st0.key });
  ck('★ 운행 닫힘 → reta·rdist·rtot 칸 0', ['reta', 'rdist', 'rtot'].some((k) => k in runDoc()), false);
}

console.log(NL + '════ ③ 길 벗어남 다시 받기 → push 응답 rv · 거리 없는 응답');
{
  seed(CS(G)); T = NOW; CALLS.length = 0;
  const s = await start();
  await push(s.key, ...ON); await push(s.key, ...OFF);
  const pb = await push(s.key, ...OFF);
  ck('★ 벗어남 2번 → 티맵 1 · push 응답 rv(남은 셋)', CALLS.length + ' ' + Object.keys((pb.rv || {}).reta || {}).join(','), '1 1,2,3');
  ck('  rdist 누적 500·1500·3000', JSON.stringify(pb.rv.rdist), '{"1":500,"2":1500,"3":3000}');
  /* 티맵이 distance 를 안 주면 거리 칸 0 → 보기는 직선 */
  NO_DIST = true; seed(CS(null)); T = NOW; CALLS.length = 0;
  const s2 = await start(); await push(s2.key, ...ON);
  const iv = await LV.issueView(FB, ORG, M[2], 'pick', { now: T });
  const v = await view(iv.token);
  const straight = Math.round(LV.lineLenM(LV.lineEncode([[v.car.lat, v.car.lon], [v.place.lat, v.place.lon]])) / 100) / 10;
  ck('★ 도로 선이 없으면 「약 ○km」 = 직선 · kmRoad false', [v.state, v.kmLeft === straight, v.kmRoad].join(','), 'live,true,false');
  NO_DIST = false;
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: s2.key, paused: true });
  const vp = await view(iv.token);
  ck('★ 잠시 멈춤 → kmLeft 칸 0', vp.state + ' ' + ('kmLeft' in vp), 'paused false');
  /* 출발 전(wait) 칸 0 */
  await call(LIVE_API, { action: 'stop', org: ORG, carId: 'car1', key: s2.key });
  const vw = await view(iv.token);
  ck('  운행이 없으면 kmLeft 칸 0', 'kmLeft' in vw, false);
}

console.log(NL + '════ ④ 90-P 자동 출발 알림 시점 — 다시 받은 예정 우선');
{
  const day = LV.kstDateStr(NOW), adep = { day: day, ids: ['2', '3'] };
  const etaApp = { '2': '15:30', '3': '15:40' };            /* 앱 예정은 30·40분 뒤 */
  ck('  reta 없으면 종전(앱 예정 · 5분 밖 → 0)', DC.autoDue(adep, [], etaApp, NOW).join(','), '');
  ck('★ reta 가 4분 뒤면 지금 보냄(앱 예정은 30분 뒤여도)', DC.autoDue(adep, [], etaApp, NOW, { '2': NOW + 4 * 60e3, '3': NOW + 12 * 60e3 }).join(','), '2');
  ck('★ reta 가 늦어졌으면(앱은 3분 · 실제 20분) 아직 0', DC.autoDue(adep, [], { '2': '15:03' }, NOW, { '2': NOW + 20 * 60e3 }).join(','), '');
  ck('★ 지난 reta(1분 넘게)는 버리고 앱 예정으로', DC.autoDue(adep, [], { '2': '15:04' }, NOW, { '2': NOW - 5 * 60e3 }).join(','), '2');
  ck('  이미 보낸 곳 0', DC.autoDue(adep, ['2'], etaApp, NOW, { '2': NOW + 60e3 }).join(','), '');
  ck('  DEPART_AUTO_MIN 그대로 5', DC.DEPART_AUTO_MIN, 5);
  ck('  api/live push 가 운행 문서 reta 를 넘긴다(v397 커밋 글 · 91-L 부터 방금 셈한 nx.reta)', /autoDue\(r\.c\.adep, r\.c\.asent, r\.c\.eta, now, r\.c\.reta\)/.test(READ('api/live.js')), true);
}

console.log(NL + '════ ⑤ 받는 칸 그대로 — rc-quick 응답 · 규칙 0줄 · 앱·화면 한 줄');
{
  const RC = READ('api/rc-quick.js');   /* ★ 91-J: rc-quick 이 veh 를 넘기게 바뀌었다 — 이 약속은 그 회차(v397) 글로 잰다 */
  ck('★ rc-quick 응답에 dist 0(골라 담음 · 로드잡 받는 칸 그대로)', RC === gshow(BASE2, 'api/rc-quick.js') && /const \{ order, stops, endSec, geo \} = tmapParse/.test(RC) && !/\bdist\b/.test(RC.split('tmapParse(j')[1].slice(0, 2000)), true);
  ck('  규칙 0줄', LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8')).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === gshow(BASE2, 'firestore.rules'), true);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
  const APPW = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
  ck('★ 앱 — 다음 곳 한 줄(도로 3분 안 · 그 뒤 직선 「약」) · 첫 남은 카드 · 위치 켤 때만', /function driveNextLineHtml\(s\)/.test(APPW) && /LIVE_RV_FRESH_MS = 3 \* 60 \* 1000/.test(APPW) && /\(order===1&&_live\)\?driveNextLineHtml\(s\)/.test(APPW), true);
  ck('  앱 — reroute·push 응답에서 rv 받기(운행 객체에만 · 기기 칸 0)', (APPW.match(/liveRvTake\(L, r && r\.body && r\.body\.rv\)/g) || []).length + ' ' + /L\.rv = \{/.test(APPW) + ' ' + /localStorage[^\n]*rv/.test(APPW.split('function liveRvTake')[1].slice(0, 800)), '2 true false');
  const VJ = LF(fs.readFileSync(COS_ROOT + '/share/view.js', 'utf8'));
  ck('★ 위치 화면 — 「약 ○km 남음」 live 일 때만', /tk-km/.test(VJ) && /kmLeft/.test(VJ), true);
}

globalThis.fetch = realFetch;
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
