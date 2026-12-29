/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-N(v408) — 작은 보완 묶음 + 완료 되돌리기 (스텁 · 실서버 0 · 실제 티맵 0 · 발송 0)
   ① 경로 차종 — 코스로드 승용 {k:'car'} → carType 1 · 5톤 → 3 · 로드잡(veh 없음) = e4bdadc 판과 본문 **바이트 같음** · 운행 서버 값 없는 차 = 승용 · 앱 기본 · 등록증 안내
   ② 학원·공공 등원 — 다시 받을 때 도착지 = 업체 주소(경유 = 남은 곳 전부 · 티맵 호출 1 그대로) · reta.__org = 지금 + 남은 시간 · 하원·물류·업체 좌표 없음 = 종전
   ③ 완료 되돌리기 — 완료 기록 「그날~u」 = 안 끝난 곳(위치 서버 stopDone·view·하원 PIN 판정 전수) · 앱 다시 완료 재발송 0 · 5분 창 · 확인 창 · 4업종 표
   ④ 날씨 「다시 보기」 · 대시보드 「↩」(같은 함수) ⑤ 규칙 0줄 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const APP = LF(require('child_process').execSync('git -C ' + COS_ROOT + ' show f0ddd67:index.html', { encoding: 'utf8', maxBuffer: 64 << 20 }));   /* ★ 회차 기록 — 이 회차 커밋(f0ddd67)의 앱 글(뒤 회차가 같은 줄을 고쳐도 안 깨진다) */
const BASE = 'e4bdadc';

const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
process.env.RC_TMAP_KEY = 'test-key-x'; process.env.TMAP_KEY = 'test-key-x';
const NOW = Date.UTC(2026, 11, 2, 23, 0, 0);    /* 2026-12-03 08:00 KST · 목 */
let T = NOW; Date.now = () => T;
const DAY = '목';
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
/* 가짜 티맵 — 구간마다 600초 · 받은 본문을 적는다 · 진짜 호출 0 */
const CALLS = [];
const SEG = (a, b, k) => { const o = []; for (let i = 0; i <= k; i++) o.push([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k]); return o; };
const ymd = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return '' + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()); };
globalThis.fetch = async (url, opt) => {
  const raw = String(opt.body), q = JSON.parse(raw); CALLS.push({ url: String(url), raw: raw, q: q });
  const st = String(q.startTime || '202612030800') + '00', t0 = Date.UTC(+st.slice(0, 4), +st.slice(4, 6) - 1, +st.slice(6, 8), +st.slice(8, 10), +st.slice(10, 12), 0);
  const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: ymd(t0) } }];
  let cum = 0;
  for (let i = 1; i < pts.length; i++) {
    cum += 600;
    const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
    F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: ymd(t0 + cum * 1000), deliveryTime: '0', waitTime: '0' } });
    F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(pts[i - 1], pts[i], 20).map((p) => [p[1], p[0]]) }, properties: { index: String(i), viaPointId: id, pointType: pt, distance: '1000' } });
  }
  const j = { type: 'FeatureCollection', properties: { totalDistance: '3000', totalTime: String(cum) }, features: F };
  return { ok: true, status: 200, text: async () => JSON.stringify(j), json: async () => j };
};
const VEH = await import(U('lib/route-veh.js'));
const TR = await import(U('lib/tmap-route.js'));
const LV = await import(U('lib/live-core.js'));
const RR = await import(U('lib/live-reroute.js'));
const LIVE = (await import(U('api/live.js'))).default;
const RCQ = (await import(U('api/rc-quick.js'))).default;
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91n-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive ' + BASE + ' lib | tar -x -C "' + OLDR + '"');
const TR0 = await import(pathToFileURL(OLDR + '/lib/tmap-route.js').href);
const call = async (body, tok) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.' + ((++S.seq) % 250), 'user-agent': 'Mozilla/5.0 (X11)' }, body }; if (tok) req.headers.authorization = 'Bearer ' + tok; await LIVE(req, r); return r.body; };
const callRcq = async (body) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {}; r.send = (x) => { r.body = x; return r; };
  await RCQ({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '9.9.' + ((++S.seq) % 250) + '.1' }, body: body }, r); return r; };

console.log('════ ① 경로 차종 — 승용 1 · 5톤 3 · 로드잡 종전 바이트');
const Q = { sx: 126.70, sy: 37.45, sname: '본사', ex: 126.703, ey: 37.453, ename: 'C', vias: [{ name: 'A', lat: 37.451, lon: 126.701 }, { name: 'B', lat: 37.452, lon: 126.702 }] };
const bodyOf = async (mod, veh) => { CALLS.length = 0; await mod.tmapRouteFetch('k', true, Object.assign({}, Q, veh === undefined ? {} : { veh: veh }), '202612030800'); return CALLS[0]; };
{
  const b0 = await bodyOf(TR, undefined), b0old = await bodyOf(TR0, undefined);
  ck('★ veh 없음(로드잡·옛 화면) — e4bdadc 판과 본문 바이트 같음', b0.raw === b0old.raw, true);
  ck('  그 본문 searchOption 0 · carType 4', b0.q.searchOption + ' ' + b0.q.carType, '0 4');
  const bc = await bodyOf(TR, { k: 'car' });
  ck('★ 코스로드 승용 {k:car} — searchOption 0 · carType 1 · truck 칸 0', bc.q.searchOption + ' ' + bc.q.carType + ' ' + Object.keys(bc.q).filter((k) => /^truck/.test(k)).length, '0 1 0');
  ck('  승용 본문 = 종전 본문에서 carType 글자 하나만 다름', bc.raw === b0.raw.replace('"carType":"4"', '"carType":"1"'), true);
  const d5 = VEH.ROUTE_VEH.t5.truck;
  const b5 = await bodyOf(TR, Object.assign({ k: 't5' }, d5));
  ck('★ 5톤 — searchOption 17 · carType 3(대형) · 제원 다섯', [b5.q.searchOption, b5.q.carType, b5.q.truckType, b5.q.truckTotalWeight].join(','), '17,3,1,' + d5.total);
  const b25 = await bodyOf(TR, Object.assign({ k: 't25' }, VEH.ROUTE_VEH.t25.truck));
  ck('  2.5톤 carType 2 · 1톤 1 · 승합 1 그대로', b25.q.carType + ' ' + VEH.ROUTE_VEH.t1.ct + ' ' + VEH.ROUTE_VEH.van.ct, '2 1 1');
  ck('  vehClean({k:car}) = {k:car}(제원 0)', JSON.stringify(VEH.vehClean({ k: 'car' })), '{"k":"car"}');
  /* rc-quick — 로드잡처럼 veh 안 보내면 4 · 코스로드 화면이 {k:car} 보내면 1 */
  S.docs = {};
  CALLS.length = 0; await callRcq({ action: 'optimize', sx: Q.sx, sy: Q.sy, sname: '본사', ex: Q.ex, ey: Q.ey, ename: 'C', vias: Q.vias });
  const r0 = CALLS[0]; CALLS.length = 0;
  await callRcq({ action: 'optimize', veh: { k: 'car' }, sx: Q.sx, sy: Q.sy, sname: '본사', ex: Q.ex, ey: Q.ey, ename: 'C', vias: Q.vias });
  const r1 = CALLS[0];
  ck('★ rc-quick — veh 없음 carType 4(로드잡 종전) · {k:car} carType 1', (r0 && r0.q.carType) + ' ' + (r1 && r1.q.carType), '4 1');
  /* 운행 서버 — 고른 값 없는 코스로드 차량 = 승용 */
  S.docs['orgs/o1/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차', routeVeh: Object.assign({ k: 't5' }, d5) }]) };
  ck('★ carVeh — 값 없는 차 {k:car} · 5톤 차 t5 · 없는 차 null', JSON.stringify(await RR.carVeh(FB, 'o1', 'car1')) + ' ' + (await RR.carVeh(FB, 'o1', 'car2')).k + ' ' + JSON.stringify(await RR.carVeh(FB, 'o1', 'carX')), '{"k":"car"} t5 null');
  /* 앱 — 기본 {k:car} · 등록증 안내는 2.5톤·5톤만 */
  const s = APP.indexOf('var ROUTE_VEH = {'), e = APP.indexOf('function setCarVeh(', s);
  const A = new Function('cars', 'currentCarId', APP.slice(s, e) + '; return { now: routeVehNow };');
  ck('★ 앱 routeVehNow — 고른 값 없음 {k:car} · 고른 차는 그 값', JSON.stringify(A([{ id: 'car1' }], 'car1').now()) + ' ' + A([{ id: 'car1', routeVeh: { k: 't1' } }], 'car1').now().k, '{"k":"car"} t1');
  const vh = APP.slice(APP.indexOf('function carVehHtml('), APP.indexOf('function truckHintSync('));
  ck('  차량 카드 — 2.5톤·5톤 「자동차등록증 차량총중량으로 고쳐 주세요」', /\(k === 't25' \|\| k === 't5'\) \? '<div[^']*>⚠ 총중량은 추정값이에요 — 자동차등록증 「차량총중량」으로 고쳐 주세요/.test(vh), true);
}

console.log('\n════ ② 학원·공공 등원 — 도착지 = 업체 주소(T맵 시간)');
const P0 = [37.4400, 126.6500], PTS = { 1: [37.4500, 126.6600], 2: [37.4600, 126.6700], 3: [37.4700, 126.6800] };
function seed(biz, withDest) {
  const org = biz + '_test';
  S.docs = {};
  const M = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-1111-000' + i, location: 'L' + i, lat: PTS[i][0], lon: PTS[i][1] }));
  S.docs['users/OWNER'] = { orgId: org, bizType: biz, approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['admins/OWNER'] = { role: 'master' };
  S.docs['orgs/' + org + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + org + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]) };
  S.docs['orgs/' + org + '/data/orgDriver'] = { value: JSON.stringify(Object.assign({ name: '시험', bizType: biz, destName: '본사' }, withDest ? { destLat: 37.4300, destLon: 126.6400 } : {})) };
  S.docs['orgs/' + org + '/drivers/drv_' + org + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/drv_' + org + '_car1'] = { role: 'driver', driverOrg: org, ownerUid: 'OWNER', carId: 'car1' };
  S.docs['orgs/' + org + '/carState/car1'] = { value: JSON.stringify({ ride: {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {} }) };
  S.tokens.DRV = { uid: 'drv_' + org + '_car1', driver: true, org: org, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  return { org, M };
}
const runOf = (org) => S.docs['carLive/' + org + '_car1'] || {};
async function dayRun(biz, leg, withDest) {
  const { org, M } = seed(biz, withDest); T = NOW;
  const s0 = await call({ action: 'start', leg: leg, order: ['1', '2', '3'] }, 'DRV');
  CALLS.length = 0;
  await call({ action: 'reroute', org: org, carId: 'car1', key: s0.key });
  T += 15000; await call({ action: 'push', org: org, carId: 'car1', key: s0.key, lat: P0[0], lon: P0[1], acc: 10 });
  T += 15000; await call({ action: 'push', org: org, carId: 'car1', key: s0.key, lat: P0[0], lon: P0[1], acc: 10 });
  return { org, M, key: s0.key, tm: CALLS.slice() };
}
{
  for (const biz of ['academy', 'public']) {
    const d = await dayRun(biz, 'pick', true), r = runOf(d.org), q = d.tm[0] && d.tm[0].q;
    ck('★ ' + biz + ' 등원 — 티맵 1번 · 도착 = 업체 주소 · 경유 = 남은 곳 셋', d.tm.length + ' · ' + (q && Number(q.endY) + ',' + Number(q.endX)) + ' · ' + (q && q.viaPoints.length), '1 · 37.43,126.64 · 3');
    ck('  reta.__org = 지금 + 남은 시간(셋째 곳 뒤 머묾 1분 + 10분)', r.reta && Math.round((r.reta.__org - r.reta['3']) / 1000), 660);
    ck('  카드 칸(1·2·3)은 그대로 · rdest 선 · rgeoIds 에 __org 없음', r.reta && ['1', '2', '3'].every((k) => r.reta[k] > 0) && !!r.rdest && (r.rgeoIds || []).indexOf('__org') < 0, true);
    const was = r.reta.__org;
    T += 60000; await call({ action: 'push', org: d.org, carId: 'car1', key: d.key, lat: P0[0], lon: P0[1], acc: 10 });
    ck('  1분 그대로 서 있음 → 업체 도착도 1분 뒤로', Math.round((runOf(d.org).reta.__org - was) / 1000), 60);
    const re = await call({ action: 'runeta' }, 'DRV');
    ck('  runeta 가 __org 를 함께 준다(화면 위 「도착」)', re.reta && re.reta.__org === runOf(d.org).reta.__org, true);
  }
  const dd = await dayRun('academy', 'drop', true), rd = runOf(dd.org), qd = dd.tm[0] && dd.tm[0].q;
  ck('★ 학원 하원 — 종전(도착 = 마지막 곳 · 경유 둘 · __org 0)', (qd && Number(qd.endY) + ',' + qd.viaPoints.length) + ' · ' + ('__org' in (rd.reta || {})) + ' · ' + ('rdest' in rd), PTS[3][0] + ',2 · false · false');
  const dl = await dayRun('logistics', 'depart', true), rl = runOf(dl.org);
  ck('★ 물류 — 종전(__org 0 · rdest 칸 0)', ('__org' in (rl.reta || {})) + ' · ' + ('rdest' in rl), 'false · false');
  const dn = await dayRun('academy', 'pick', false), rn = runOf(dn.org), qn = dn.tm[0] && dn.tm[0].q;
  ck('★ 업체 좌표 없음 — 종전(도착 = 마지막 곳 · __org 0)', (qn && Number(qn.endY) + ',' + qn.viaPoints.length) + ' · ' + ('__org' in (rn.reta || {})), PTS[3][0] + ',2 · false');
  /* 앱 — 위 「도착」 = 서버 __org(등원·운행 중) · 아니면 코스 도착 */
  const s = APP.indexOf('var _srvEta = null'), e = APP.indexOf('/* 15초마다(보일 때)', s);
  const a2 = APP.indexOf('function etaSummaryArr(course){'), a2e = APP.indexOf(NL + '}', a2) + 2;
  const env = new Function('members', 'isStopCompleted', 'viewingToday', 'todayStr', 'etaBaseMs', 'liveEta', 'isLogiBiz',
    'var currentCarId="car1", currentCourseId="c1", currentDay="목", driveLeg="pickup", optimizedOrder=null, _etaPlan=null, etaMap={}; ' + APP.slice(s, e) + NL + APP.slice(a2, a2e)
    + NL + 'return { set: function(o, dl){ _srvEta = o; driveLeg = dl; }, arr: function(c){ return etaSummaryArr(c); }, rec: function(){ etaRecalc(); return etaMap; } };');
  const NOWL = new Date(2026, 11, 3, 8, 0, 0).getTime(); const realNow = Date.now; Date.now = () => NOWL;
  const E = env([{ id: 1 }, { id: 2 }], () => false, () => true, () => '2026-12-03', () => 0, () => {}, () => false);
  const crs = { arrive: '09:00' };
  E.set({ car: 'car1', at: NOWL - 5000, reta: { 1: NOWL + 10 * 60000, 2: NOWL + 21 * 60000, __org: NOWL + 32 * 60000 } }, 'pickup');
  ck('★ 앱 위 「도착」 — 등원 운행 중 = 서버 업체 도착(08:32 · 계획 09:00 아님)', E.arr(crs), '08:32');
  ck('  카드 예정에는 __org 없음(1·2만)', JSON.stringify(Object.keys(E.rec())), '["1","2"]');
  E.set({ car: 'car1', at: NOWL - 5000, reta: { 1: NOWL + 10 * 60000, __org: NOWL + 32 * 60000 } }, 'dropoff');
  ck('  하원 = 코스 도착(계획) 그대로', E.arr(crs), '09:00');
  E.set(null, 'pickup');
  ck('  위치 공유 없음 = 코스 도착(계획) 그대로', E.arr(crs), '09:00');
  Date.now = realNow; Date.now = () => T;
  ck('  운행 순서 목록 「🏫 도착」 줄도 같은 함수(etaSummaryArr)', APP.indexOf("${_drop?'하차 완료 후 복귀':etaSummaryArr(course)}") > 0, true);
}

console.log('\n════ ③ 완료 되돌리기 — 「그날~u」 = 안 끝난 곳(서버·위치 화면) · 앱 다시 완료 재발송 0');
{
  const date = LV.kstDateStr(T);
  const st = { dropDone: { 1: date + '~u', 2: date }, delivDone: { 1: date + '~u', 2: date }, ride: {} };
  ck('★ LV.stopDone 하원 — ~u 는 안 끝남 · 날짜는 끝남', LV.stopDone(st, 'drop', '1', date) + ' ' + LV.stopDone(st, 'drop', '2', date), 'false true');
  ck('★ LV.stopDone 물류·택배 — ~u 는 안 끝남 · 날짜는 끝남', LV.stopDone(st, 'depart', '1', date) + ' ' + LV.stopDone(st, 'depart', '2', date), 'false true');
  ck('  allStopsDone — ~u 가 섞이면 운행 안 닫음', LV.allStopsDone(st, 'drop', ['1', '2'], date), false);
  /* 받는 분 화면 — 하원 운행 중 되돌린 아이 = live(위치 다시) · 끝난 아이 = done */
  const d = await dayRun('academy', 'drop', true);
  const csv = (o) => { S.docs['orgs/' + d.org + '/carState/car1'] = { value: JSON.stringify(Object.assign({ ride: {}, rideOff: {}, delivDone: {}, carlog: { records: [], plans: {} }, att: {} }, o)) }; };
  const tok = (await LV.issueView(FB, d.org, d.M[0], 'drop', { now: T })).token;
  csv({ dropDone: { 1: date }, dropAt: { 1: '08:01' } });
  const v1 = await call({ action: 'view', t: tok });
  csv({ dropDone: { 1: date + '~u' }, dropAt: {} });
  const v2 = await call({ action: 'view', t: tok });
  ck('★ 받는 분 링크 — 하차완료 done → 완료 취소 뒤 live(차 위치 다시)', v1.state + ' → ' + v2.state + ' · 차 ' + !!(v2.car && v2.car.lat), 'done → live · 차 true');
  /* 서버 하원 PIN 판정(driver-auth dropDoneToday)·위치 판정 모두 「=== 오늘」 — 글로 전수 */
  const DA = LF(fs.readFileSync(COS_ROOT + '/api/driver-auth.js', 'utf8')), LC = LF(fs.readFileSync(COS_ROOT + '/lib/live-core.js', 'utf8'));
  ck('  driver-auth dropDoneToday — 「=== 오늘」 비교(~u = 안 함)', /return String\(dd\[String\(memberId\)\] \|\| ''\) === kstDateStr\(\);/.test(DA), true);
  ck('  live-core 완료 판정 넷 모두 「=== date」', (LC.match(/(dropDone|delivDone) \|\| \{\}\)\[(id|mid)\] \|\| ''\) === date/g) || []).length, 4);
  /* 앱 — 완료 기록을 읽는 곳 전수: 모두 「=== todayStr()」(isDropoffDoneToday·isDeliveryDoneToday 한 벌) 이거나 그 함수를 부른다 */
  const reads = (APP.match(/loadDropoffDone\(\)\[|loadDeliveryDone\(\)\[|done\[x\.id\]===t/g) || []).length;
  ck('  앱 완료 기록 직접 읽기 — 하원 판정 한 벌 + 대시보드 한 줄(=== 오늘) + 되돌림 표시 둘(물류는 isDeliveryDoneToday 안 변수)', reads, 4);
  ck('  앱 isDropoffDoneToday·isDeliveryDoneToday = 「=== todayStr()」', /function isDropoffDoneToday\(memberId\)\{ return loadDropoffDone\(\)\[memberId\]===todayStr\(\); \}/.test(APP) && /return d\[memberId\]===todayStr\(\);/.test(APP), true);
  /* 앱 — 되돌린 뒤 다시 완료하면 완료 알림·다음 곳 출발 알림 0 */
  const fn = (n) => APP.slice(APP.indexOf('function ' + n + '('), APP.indexOf(NL + '}', APP.indexOf('function ' + n + '(')) + 2);
  ck('★ 하차완료 — 되돌림 표시면 출발 알림·하차 알림톡 0', /var _re = doneWasUndone\('drop', memberId\);/.test(fn('sendDropoffDone')) && /if\(!_re\) departChainNext\(memberId, 'drop'\);/.test(fn('sendDropoffDone')) && /if\(!_re\)\{ loadAligoSettings\(\); sendDropoffNotify\(m, timeStr\); \}/.test(fn('sendDropoffDone')), true);
  ck('★ 납품·배송완료 — 되돌림 표시면 출발 알림·완료 알림톡 0', /if\(!_re\) departChainNext\(memberId, 'depart'\);/.test(fn('sendDeliveryDone')) && /if\(!_re\)\{ loadAligoSettings\(\); sendKakaoAlimtalk\(m, timeStr\); \}/.test(fn('sendDeliveryDone')), true);
  ck('★ 픽업완료 — 되돌림 표시면 다음 곳 출발 알림 0(toggleStudent 두 번째 인자)', /toggleStudent\(idx, _re\);/.test(fn('sendPickupDone')) && /if\(_boarded && !_noChain\) departChainNext\(_m\.id, 'pick'\);/.test(fn('toggleStudent')), true);
  /* 앱 되돌림 함수들 — 실제로 돌려 본다(4업종 × 알림 상태) */
  const s = APP.indexOf('var DONE_UNDO_MS'), e = APP.indexOf('var TMAP_ASK_MSG', s);
  const LS = {}, TOAST = [], CONF = [];
  const mk = (biz, leg) => {
    for (const k of Object.keys(LS)) delete LS[k];
    const members = [{ id: 1, name: 'n1', on: true }, { id: 2, name: 'n2', on: true }];
    const ctx = { members, biz, leg, saved: 0, rerender: 0 };
    const today = '2026-12-03';
    const lib = new Function('ctx', 'localStorage', 'TOAST', 'CONF', 'Date', [
      'var members = ctx.members; var driveLeg = ctx.leg; var _live = null; var _departAt = 0; var currentMode = "driver"; var optimizedOrder = null; var etaMap = {};',
      'function todayStr(){ return "' + today + '"; } function getBizType(){ return ctx.biz; } function isLogiBiz(){ return ctx.biz==="logistics"||ctx.biz==="delivery"; }',
      'function isDropLeg(){ return driveLeg==="dropoff" && !isLogiBiz(); } function viewingToday(){ return true; } function isDemoMode(){ return false; } function isReadOnlyMode(){ return false; }',
      'function notTodayBlocked(){ return false; } function readOnlyBlocked(){} function showToast(t){ TOAST.push(t); } function showConfirmModal(cb, t, ok){ CONF.push(t); cb(); }',
      'function escapeMasterHtml(x){ return String(x==null?"":x); } function jsArg(v){ return JSON.stringify(String(v)); } function renderDrive(){ ctx.rerender++; } function etaRecalc(){}',
      'function saveCarState(){ ctx.saved++; } function saveRideStateFromMembers(){ ctx.saved++; } function liveEta(){} function liveCan(){ return false; } function liveStart(){} function liveLeg(){ return ""; } function localDateStr(){ return ""; }',
      'function _mById(id){ return members.find(function(m){ return String(m.id)===String(id); }) || null; }',
      'function rideOffApply(_m){ if(isDropLeg()){ _m.offOn=(_m.offOn===false); } else { _m.on=!_m.on; } return (!isDropLeg() && !isLogiBiz() && !_m.on); }',
      'function nowHM(){ return ctx.hm; }',
      'function deliveryDoneKey(){ return "dd"; } function loadDeliveryDone(){ return JSON.parse(localStorage.getItem("dd")||"{}"); } function isDeliveryDoneToday(id){ return loadDeliveryDone()[id]===todayStr(); }',
      'function deliveryAtKey(){ return "da"; } function loadDeliveryAt(){ return JSON.parse(localStorage.getItem("da")||"{}"); }',
      'function dropoffDoneKey(){ return "pd"; } function loadDropoffDone(){ return JSON.parse(localStorage.getItem("pd")||"{}"); } function isDropoffDoneToday(id){ return loadDropoffDone()[id]===todayStr(); }',
      'function dropoffAtKey(){ return "pa"; } function loadDropoffAt(){ return JSON.parse(localStorage.getItem("pa")||"{}"); }',
      'function pickAtKey(){ return "pk"; } function loadPickAt(){ return JSON.parse(localStorage.getItem("pk")||"{}"); } function pickAtToday(id){ var v=String(loadPickAt()[id]||""); return (v.slice(0,10)===todayStr()) ? v.slice(11,16) : ""; }',
      APP.slice(s, e),
      'return { left: doneUndoLeft, html: doneUndoHtml, ask: doneUndoAsk, undone: doneWasUndone, kind: doneKindNow };'].join(NL));
    const ls = { getItem: (k) => (k in LS ? LS[k] : null), setItem: (k, v) => { LS[k] = String(v); }, removeItem: (k) => { delete LS[k]; } };
    return { ctx, L: lib(ctx, ls, TOAST, CONF, FDate), ls };
  };
  const NOWL = new Date(2026, 11, 3, 8, 3, 30).getTime(); const save = Date.now; Date.now = () => NOWL;
  /* 되돌림 함수는 new Date()(인자 없음)로 오늘을 본다 — Date.now 를 바꿔도 안 따라오므로 가짜 Date 를 넘긴다 */
  const RD = Date; class FDate extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now()); } static now() { return RD.now(); } }
  const rows = [];
  for (const [biz, leg, label] of [['academy', 'pickup', '학원 등원 픽업완료'], ['academy', 'dropoff', '학원 하원 하차완료'], ['public', 'dropoff', '공공 귀가 하차완료'], ['logistics', 'go', '물류 납품완료'], ['delivery', 'go', '택배 배송완료']]) {
    const { ctx, L, ls } = mk(biz, leg);
    const k = L.kind();
    if (k === 'deliv') { ls.setItem('dd', JSON.stringify({ 1: '2026-12-03' })); ls.setItem('da', JSON.stringify({ 1: '08:01' })); }
    else if (k === 'drop') { ls.setItem('pd', JSON.stringify({ 1: '2026-12-03' })); ls.setItem('pa', JSON.stringify({ 1: '08:01' })); }
    else { ctx.members[0].on = false; ls.setItem('pk', JSON.stringify({ 1: '2026-12-03 08:01' })); }
    const h = L.html([{ id: 1, name: 'n1' }]);
    const leftMin = Math.round(L.left(k, 1) / 1000);
    CONF.length = 0; L.ask(1);
    const conf = CONF[0] || '';
    const after = k === 'deliv' ? JSON.parse(LS.dd)['1'] + '/' + ('1' in JSON.parse(LS.da)) : k === 'drop' ? JSON.parse(LS.pd)['1'] + '/' + ('1' in JSON.parse(LS.pa)) : ctx.members[0].on + '/' + JSON.parse(LS.pk)['1'];
    const ok = /↩ 완료 취소\(5분\)/.test(h) && leftMin === 150 && /이미 나갔어요\. 완료만 되돌립니다\./.test(conf) && L.undone(k, 1) && ctx.saved === 1;
    rows.push(label + ': 단추 ' + /↩ 완료 취소/.test(h) + ' · 남은 ' + leftMin + '초 · 확인 「' + conf.slice(0, 14) + '…」 · 기록 ' + after + ' · 다시 완료 = 알림 0(' + L.undone(k, 1) + ')');
    ck('★ ' + label + ' — 단추 · 남은 창(08:01 + 5분 − 08:03:30) · 확인 창 · 되돌림 표시 · 저장 1', ok, true);
    Date.now = () => NOWL + 4 * 60000;
    ck('  ' + label + ' — 5분 지나면 단추 0 · 되돌리기 막힘', L.html([{ id: 1, name: 'n1' }]) === '' && L.left(k, 1) === 0, true);
    Date.now = () => NOWL;
  }
  Date.now = save;
  console.log('  ── 완료 취소 표(4업종 × 알림 상태)'); rows.forEach((r) => console.log('     ' + r));
}

console.log('\n════ ④ 날씨 「다시 보기」 · 대시보드 「↩」 · ⑤ 규칙 0줄');
{
  ck('★ 날씨 카드 닫은 날 = 같은 자리 「🌤 날씨 다시 보기」', /if\(wxDrvClosedToday\(\)\) return wxDrvReopenHtml\(\);/.test(APP) && /function wxDrvReopen\(\)\{\n  try\{ localStorage\.removeItem\('tkd_wxcard_off'\); \}catch\(e\)\{\}/.test(APP), true);
  ck('★ 대시보드 「❌ 미탑승」 「↩」 = 카드와 같은 함수(rideOffApply)', /function dashRideIn\(id, type\)\{[\s\S]*?rideOffApply\(m\);/.test(APP) && (APP.match(/h\+=dashOffRowHtml\(m, /g) || []).length === 2, true);
  ck('  「↩」은 학원·공공 · 오늘 뺀 «회원»(픽업완료 시각 없음)만', /if\(!isLogiBiz\(\) && m\.on === false && !pickAtToday\(m\.id\)\) back = /.test(APP), true);
  ck('  firestore.rules — e4bdadc 와 0줄 다름', (fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8').split(String.fromCharCode(13) + String.fromCharCode(10)).join(String.fromCharCode(10)).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === cp.execSync('git -C ' + COS_ROOT + ' show ' + BASE + ':firestore.rules').toString()) ? 0 : 1, 0);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
}

console.log('\n────────────────────────────────────────');
console.log(fail ? '  ✘ 실패 ' + fail + '건 / ' + (pass + fail) : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
