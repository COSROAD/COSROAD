/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-J(v405) — 차량 「🛣 경로 차종」 → 티맵 searchOption·carType·화물 제원 (스텁 · 실서버 0 · 실제 티맵 0 · 발송 0)
   ① 서버 표(lib/route-veh.js) ↔ 앱 표(index.html ROUTE_VEH·TRUCK_RANGE) 같음 · 범위 = T맵 문서 범위
   ② 티맵 본문 — 값 없음 = 1133391 판과 **바이트 같음**(로드잡 공용 rc-quick) · 승합/1톤/2.5톤/5톤 본문 · 범위 밖 제원 → 표준값
   ③ rc-quick — 화면이 보낸 veh 그대로 · 안 보내면 종전
   ④ 위치 서버 — 운행을 열 때 차량 값 한 번 담기(data/cars 읽기 1) · 다시 받기 본문 = 그 차 값 · push 30번 읽기 0 · 값 없는 차는 칸 0
   ⑤ 앱 — 기사 사본(차 한 칸)에 경로 차종(없으면 칸 0 · 옛 사본 바이트 그대로) · 티맵 네 자리 veh · 저장 범위 막음 · HELP_QA ⑥ 규칙 0줄 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
/* ★ 91-N(v408): 승용 carType 1 · 5톤 carType 3 으로 표가 바뀌었다 → 이 묶음은 **91-J 회차(v405 · 4a68528)의 약속**이라 그 커밋의 api·lib·index.html 로 돈다
   (지금 판은 tests/veh91n.mjs 가 잰다 · CLAUDE.md 검사 묶음 규칙) */
const PIN = (() => { const d = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91jp-').replace(/\\/g, '/'); cp.execSync('git -C ' + COS_ROOT + ' archive ' + (process.env.COS91J_REF || '4a68528') + ' api lib index.html | tar -x -C "' + d + '"'); return d; })();
const U = (p) => pathToFileURL(PIN + '/' + p).href;
const APP = LF(fs.readFileSync(PIN + '/index.html', 'utf8'));
const BASE = '1133391';

/* ── 가짜 firebase-admin ── */
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
const NOW = Date.UTC(2026, 11, 2, 6, 0, 0); let T = NOW; Date.now = () => T;
const DAY = '수';
const S = { docs: {}, tokens: {}, seq: 0, reads: {} };
const snap = (path) => { const has = Object.prototype.hasOwnProperty.call(S.docs, path); return { exists: has, id: path.slice(path.lastIndexOf('/') + 1), data: () => (has ? JSON.parse(JSON.stringify(S.docs[path])) : undefined), ref: ref(path) }; };
function ref(path) {
  return { _p: path, id: path.slice(path.lastIndexOf('/') + 1), get: async () => { S.reads[path] = (S.reads[path] || 0) + 1; return snap(path); },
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
/* 가짜 티맵 — 받은 본문을 적고 공식 꼴로 답 · 진짜 호출 0 */
const CALLS = [];
const SEG = (a, b, k) => { const o = []; for (let i = 0; i <= k; i++) o.push([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k]); return o; };
globalThis.fetch = async (url, opt) => {
  const raw = String(opt.body); const q = JSON.parse(raw); CALLS.push({ url: String(url), raw: raw, q: q });
  const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: '' } }];
  for (let i = 1; i < pts.length; i++) {
    const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
    F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: '' } });
    F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(pts[i - 1], pts[i], 6).map((p) => [p[1], p[0]]) }, properties: { index: String(i), viaPointId: id, pointType: pt, distance: '100' } });
  }
  const j = { type: 'FeatureCollection', properties: { totalDistance: '1000', totalTime: '300' }, features: F };
  return { ok: true, status: 200, text: async () => JSON.stringify(j), json: async () => j };
};
process.env.RC_TMAP_KEY = 'test-key-x'; process.env.TMAP_KEY = 'test-key-x';
const VEH = await import(U('lib/route-veh.js'));
const TR = await import(U('lib/tmap-route.js'));
/* 옛 판(1133391) tmap-route — 임시 폴더에 풀어 같은 본문을 바이트로 맞댄다 */
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91j-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive ' + BASE + ' lib | tar -x -C "' + OLDR + '"');
const TR0 = await import(pathToFileURL(OLDR + '/lib/tmap-route.js').href);
const Q = { sx: 126.70, sy: 37.45, sname: '본사', ex: 126.703, ey: 37.453, ename: 'C', vias: [{ name: 'A', lat: 37.451, lon: 126.701 }, { name: 'B', lat: 37.452, lon: 126.702 }] };
const bodyOf = async (mod, veh) => { CALLS.length = 0; await mod.tmapRouteFetch('k', true, Object.assign({}, Q, veh === undefined ? {} : { veh: veh }), '202612021500'); return CALLS[0]; };

console.log('════ ① 서버 표 ↔ 앱 표 · 범위');
{
  const s = APP.indexOf('var ROUTE_VEH = {'), e = APP.indexOf('function routeVehOf(', s);
  const app = new Function(APP.slice(s, e) + '; return { V: ROUTE_VEH, R: TRUCK_RANGE };')();
  const pick = (o) => JSON.stringify(Object.keys(o).map((k) => [k, o[k].label, o[k].truck || null]));
  ck('★ 고르기 넷 이름·글·표준 제원 — 앱 = 서버', pick(app.V) === pick(VEH.ROUTE_VEH), true);
  ck('  범위 — 앱 = 서버 = T맵 문서(폭100~300·높이100~600·적재/총중량500~40000·길이200~4000)', JSON.stringify(app.R) === JSON.stringify(VEH.TRUCK_RANGE) && JSON.stringify(VEH.TRUCK_RANGE) === '{"w":[100,300],"h":[100,600],"load":[500,40000],"total":[500,40000],"len":[200,4000]}', true);
  const inR = Object.keys(VEH.ROUTE_VEH).filter((k) => VEH.ROUTE_VEH[k].truck).every((k) => Object.keys(VEH.TRUCK_RANGE).every((f) => { const v = VEH.ROUTE_VEH[k].truck[f], r = VEH.TRUCK_RANGE[f]; return v >= r[0] && v <= r[1]; }));
  ck('  표준 제원이 모두 범위 안', inR, true);
  ck('  화물은 searchOption 17 · 승합은 0', Object.keys(VEH.ROUTE_VEH).map((k) => k + ':' + VEH.ROUTE_VEH[k].so + '/' + VEH.ROUTE_VEH[k].ct).join(' '), 'van:0/1 t1:17/1 t25:17/2 t5:17/2');
}

console.log('\n════ ② 티맵 본문');
{
  const a = await bodyOf(TR0), b = await bodyOf(TR), c = await bodyOf(TR, null), d = await bodyOf(TR, { k: '' }), e = await bodyOf(TR, { k: 'zz' });
  ck('★ 값 없음 — 1133391 판과 본문 바이트 같음(로드잡 공용)', a.raw === b.raw && a.raw === c.raw && a.raw === d.raw && a.raw === e.raw, true);
  ck('  종전 값 그대로 searchOption 0 · carType 4 · truck 칸 0', b.q.searchOption + ' ' + b.q.carType + ' ' + Object.keys(b.q).filter((k) => /^truck/.test(k)).length, '0 4 0');
  const v = await bodyOf(TR, { k: 'van' });
  ck('★ 승합 — searchOption 0 · carType 1 · truck 칸 0', v.q.searchOption + ' ' + v.q.carType + ' ' + Object.keys(v.q).filter((k) => /^truck/.test(k)).length, '0 1 0');
  for (const k of ['t1', 't25', 't5']) {
    const t = await bodyOf(TR, { k: k, w: VEH.ROUTE_VEH[k].truck.w, h: VEH.ROUTE_VEH[k].truck.h, load: VEH.ROUTE_VEH[k].truck.load, total: VEH.ROUTE_VEH[k].truck.total, len: VEH.ROUTE_VEH[k].truck.len });
    const d0 = VEH.ROUTE_VEH[k].truck;
    ck('★ ' + VEH.ROUTE_VEH[k].label + ' — 17 · carType · truckType 1 · 제원 다섯(숫자)', [t.q.searchOption, t.q.carType, t.q.truckType, t.q.truckWidth, t.q.truckHeight, t.q.truckWeight, t.q.truckTotalWeight, t.q.truckLength].join(','),
      ['17', VEH.ROUTE_VEH[k].ct, 1, d0.w, d0.h, d0.load, d0.total, d0.len].join(','));
  }
  const t1 = await bodyOf(TR, { k: 't1', w: 260, h: 9999, load: '1,200', total: 3100, len: 'x' });
  ck('  범위 밖·글자 제원 → 그 칸만 표준값(높이·적재·길이) · 맞는 칸은 그대로(폭·총중량)', [t1.q.truckWidth, t1.q.truckHeight, t1.q.truckWeight, t1.q.truckTotalWeight, t1.q.truckLength].join(','), '260,197,1000,3100,518');
  ck('  본문 칸 차례 — searchOption·carType 자리 그대로 · truck 은 그 뒤 · viaPoints 앞', Object.keys(t1.q).join(',').indexOf('endPoiId,searchOption,carType,truckType,truckWidth,truckHeight,truckWeight,truckTotalWeight,truckLength,viaPoints') >= 0, true);
}

console.log('\n════ ③ rc-quick — 화면이 보낸 veh');
{
  const RC = (await import(U('api/rc-quick.js'))).default;
  const call = async (body) => { const r = { code: 200, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
    await RC({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '9.9.9.' + (++S.seq % 200) }, body: body }, r); return r; };
  CALLS.length = 0;
  await call(Object.assign({ action: 'optimize' }, Q));
  const r0 = CALLS[0];
  await call(Object.assign({ action: 'optimize', veh: { k: 't25', w: 203, h: 226, load: 2500, total: 5750, len: 638 } }, Q));
  const r1 = CALLS[1];
  ck('★ 안 보내면 종전(0·4) · 2.5톤 보내면 17·2·제원', (r0 && r0.q.searchOption + '/' + r0.q.carType) + ' ' + (r1 && [r1.q.searchOption, r1.q.carType, r1.q.truckHeight].join('/')), '0/4 17/2/226');
}

console.log('\n════ ④ 위치 서버 — 운행을 열 때 한 번 담기 · 다시 받기 본문');
{
  const LV = await import(U('lib/live-core.js'));
  const LIVE = (await import(U('api/live.js'))).default;
  const call = async (body, tok) => { const r = { code: 200, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
    const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.4', 'user-agent': 'Mozilla/5.0 (X11)' }, body }; if (tok) req.headers.authorization = 'Bearer ' + tok; await LIVE(req, r); return r.body; };
  const ORG = '_test';
  const M = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-1111-000' + i, location: 'L' + i, lat: 37.45 + i / 1000, lon: 126.70 + i / 1000 }));
  const seed = (veh) => {
    S.docs = {}; S.reads = {};
    S.docs['users/OWNER'] = { orgId: ORG, bizType: 'logistics', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
    S.docs['admins/OWNER'] = { role: 'master' };
    S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(M) };
    S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([Object.assign({ id: 'car1', name: '1호차', phone: '010-9999-0000' }, veh ? { routeVeh: veh } : {})]) };
    S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: 'logistics' }) };
    S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
    S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
    S.tokens.DRV = { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
    S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify({ ride: {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {} }) };
  };
  const run = () => S.docs['carLive/' + ORG + '_car1'];
  /* 5톤 · 높이를 고친 차 */
  seed({ k: 't5', w: 249, h: 300, load: 5000, total: 11500, len: 870 }); T = NOW; CALLS.length = 0;
  const s0 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV');
  const carsRead = S.reads['orgs/' + ORG + '/data/cars'] || 0;
  ck('★ 운행 문서에 그 차 값 담음(고친 높이 300 그대로)', JSON.stringify(run().veh), '{"k":"t5","w":249,"h":300,"load":5000,"total":11500,"len":870}');
  await call({ action: 'reroute', org: ORG, carId: 'car1', key: s0.key });
  T += 5000; await call({ action: 'push', org: ORG, carId: 'car1', key: s0.key, lat: 37.4505, lon: 126.7005, acc: 10 });
  const rr = CALLS.find((c) => /routeSequential/.test(c.url));
  ck('★ 출발 알림 다시 받기 본문 — 17 · carType 2 · 높이 300 · 길이 870', rr && [rr.q.searchOption, rr.q.carType, rr.q.truckHeight, rr.q.truckLength].join(','), '17,2,300,870');
  const before = S.reads['orgs/' + ORG + '/data/cars'] || 0;
  for (let i = 0; i < 30; i++) { T += 5000; await call({ action: 'push', org: ORG, carId: 'car1', key: s0.key, lat: 37.4505, lon: 126.7005, acc: 10 }); }
  ck('★ push 30번 — 차량 목록 읽기 0(열 때 한 번)', (S.reads['orgs/' + ORG + '/data/cars'] || 0) - before, 0);
  ck('  열 때 차량 목록 읽기 1번 이상(값 담기)', carsRead >= 1, true);
  const rs = await call({ action: 'resume', op: 'go' }, 'DRV');
  ck('  다시 열기(resume) — 같은 값 그대로', (rs.runId === s0.runId) + ' ' + run().veh.k, 'true t5');
  /* 값 없는 차 — 칸 0 · 본문 종전 */
  seed(null); T = NOW; CALLS.length = 0;
  const s1 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV');
  T += 5000; await call({ action: 'push', org: ORG, carId: 'car1', key: s1.key, lat: 37.4505, lon: 126.7005, acc: 10 });
  const r2 = CALLS.find((c) => /routeSequential/.test(c.url));
  ck('★ 값 없는 차 — 운행 문서 veh 칸 0 · 본문 종전(0·4 · truck 0)', ('veh' in run()) + ' ' + (r2 && r2.q.searchOption + '/' + r2.q.carType + '/' + Object.keys(r2.q).filter((k) => /^truck/.test(k)).length), 'false 0/4/0');
}

console.log('\n════ ⑤ 앱');
{
  const cd = APP.slice(APP.indexOf('function carDataDocFor(carId){'), APP.indexOf('/* ══ 차량 사본 기준본'));
  const f = new Function('members', 'cars', 'courses', 'inCarEitherLeg', 'CAR_DATA_MEMBER_KEYS', cd + '; return carDataDocFor;');
  const run = (car) => JSON.stringify(f([], [car], [], () => false, [])('car1').car);
  ck('★ 기사 사본 — 경로 차종 없으면 칸 0(옛 사본 글자 그대로)', run({ id: 'car1', name: '1호차', plate: '', driver: '', phone: '' }), '{"id":"car1","name":"1호차","plate":"","driver":"","phone":""}');
  ck('★ 기사 사본 — 있으면 그 칸', /"routeVeh":\{"k":"t1"/.test(run({ id: 'car1', name: '1호차', routeVeh: { k: 't1', w: 174 } })), true);
  const sites = (APP.match(/action:'(optimize|sequential)', veh: routeVehNow\(\)/g) || []).length;
  ck('★ 티맵 부르는 네 자리 모두 veh: routeVehNow()', sites, 4);
  ck('  저장 — carVehBad 막음 · 화물 기사 안내 줄 · 차량 카드 한 칸', /var _vb = carVehBad\(\); if\(_vb\)/.test(APP) && /id="truck-hint"/.test(APP) && /html\+=carVehHtml\(car, i\);/.test(APP), true);
  const s = APP.indexOf('var ROUTE_VEH = {'), e = APP.indexOf('function liveRunOrder(){', s);
  const env = new Function('fmtNum', 'vs', 'renderAdminTab', 'var cars; ' + APP.slice(s, e) + '; return { setCars: function(c){ cars = c; }, carVehBad: carVehBad, setCarVeh: setCarVeh, cars: function(){ return cars; } };')((n) => String(n), (x) => String(x || ''), () => {});
  env.setCars([{ id: 'a', name: '1호차' }]); env.setCarVeh(0, 't1');
  ck('★ 1톤 고르면 표준 제원으로 채움', JSON.stringify(env.cars()[0].routeVeh), '{"k":"t1","w":174,"h":197,"load":1000,"total":2885,"len":518}');
  env.cars()[0].routeVeh.h = 700;
  ck('★ 높이 700(범위 밖) — 저장 막음 · 어느 칸인지', /높이\(cm\).*100~600/.test((env.carVehBad() || {}).msg), true);
  env.setCarVeh(0, '');
  ck('  승용으로 되돌리면 칸 지움', 'routeVeh' in env.cars()[0], false);
  const qa = (APP.match(/t:'🛣 경로 차종 \(화물차 길\)'/g) || []).length;
  ck('  HELP_QA 「🛣 경로 차종」 한 항목', qa, 1);
}

console.log('\n════ ⑥ 규칙');
ck('  firestore.rules 0줄 바뀜(차량 칸은 data/cars 안 · 운행 문서는 서버 전용)', cp.execSync('git -C ' + COS_ROOT + ' diff ' + BASE + ' 4a68528 -- firestore.rules').toString().length, 0);

console.log(NL + '────────────────────────────────────────' + NL + '  ' + (fail ? '✘ ' : '✔ ') + pass + '/' + (pass + fail) + (fail ? ' 실패 ' + fail : ' 전부 통과'));
process.exit(fail ? 1 : 0);
