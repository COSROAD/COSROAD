/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-M — 「하루 운행」 전수 점검(서버 · 받는 분 · 알림톡 · 90-P) (스텁 · 가짜 시계 · 실서버 0 · 실제 티맵 0 · 발송 0)
   사장님 12-18 16:35 「매번 내가 찾아 지적하면 앱은 언제 완성할까요?」 → 우리가 먼저 찾는다 · 이후 모든 회차 돌림판에서 자동.
   4업종(학원 등원·하원 · 공공 등원 · 물류 · 택배) × 하루: 출발 알림 → 이동(15초) → 완료 → 정체 → 길 벗어남 → 차례 바꿈 → 멈춤/다시 → 다시 열기 → 마지막 완료 → 닫힘
   장면마다 「보이는 값」을 상식 규칙으로 맞댄다(규칙 이름 R1~R12 · 표로 낸다):
     R1 도착 예정 ≥ 지금(1분 너그러움) · R2 이동하면 남은 분 줄거나 같음 · R3 정체면 늘거나 같음 · R4 순서 번호 빈틈 0(1..total) · R5 앞에 남은 곳 = 내 번호 앞 안 끝난 곳 수
     R6 끝난 곳 링크 = 위치 0(done · 차 0 · 선 0) · R7 운행 중 도로 실선(한 번 나온 뒤 빈 값 0) · R8 출발 알림 한 분 하루 1번(중복 0) · R9 90-P 자동은 끝난 곳·받은 곳에 0
     R10 멈춤 = 차·선 0 · R11 다시 열기 = 같은 운행·선 그대로 · R12 마지막 완료 뒤 운행 닫힘(runeta live 0 · 링크 끝) */
import { registerHooks } from 'module';

let pass = 0, fail = 0; const ROWS = [];
const ck = (biz, scene, rule, ok, got) => { if (ok) pass++; else fail++; ROWS.push([biz, scene, rule, ok ? '✓' : '✗', String(got == null ? '' : got).slice(0, 80)]); if (!ok) console.log('  ✗ ' + biz + ' · ' + scene + ' · ' + rule + ' — ' + String(got).slice(0, 140)); };
const NL = String.fromCharCode(10);
/* 대조: COS91M_REF=<커밋> 이면 그 커밋의 api·lib 로 같은 하루를 돈다(규칙이 실제로 잡는지 — 「0건」은 대조 뒤에만) */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
let ROOT = COS_ROOT;
if (process.env.COS91M_REF) { ROOT = fs.mkdtempSync(os.tmpdir().split(String.fromCharCode(92)).join('/') + '/c91m-').split(String.fromCharCode(92)).join('/'); cp.execSync('git -C ' + COS_ROOT + ' archive ' + process.env.COS91M_REF + ' api lib | tar -x -C "' + ROOT + '"'); }
const U = (p) => pathToFileURL(ROOT + '/' + p).href;

const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={}; export const Timestamp={ fromDate:(d)=>({ toDate:()=>d }) };'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
Object.assign(process.env, { FIREBASE_SERVICE_ACCOUNT: '{"project_id":"x"}', RC_TMAP_KEY: 'test-key-x', ALIGO_KEY: 'KEY', ALIGO_USER_ID: 'UID', ALIGO_SENDER: '01036603911', ALIGO_SENDER_KEY: 'SKEY', OTP_SECRET: 'x'.repeat(32) });
const S = { docs: {}, tokens: {}, seq: 0 };
const snap = (path) => { const has = Object.prototype.hasOwnProperty.call(S.docs, path); return { exists: has, id: path.slice(path.lastIndexOf('/') + 1), data: () => (has ? JSON.parse(JSON.stringify(S.docs[path])) : undefined), ref: ref(path) }; };
function ref(path) {
  return { _p: path, id: path.slice(path.lastIndexOf('/') + 1), get: async () => snap(path),
    set: async (d, opt) => { S.docs[path] = (opt && opt.merge) ? Object.assign({}, S.docs[path] || {}, d) : JSON.parse(JSON.stringify(d)); },
    update: async (d) => { S.docs[path] = Object.assign({}, S.docs[path] || {}, d); }, delete: async () => { delete S.docs[path]; }, collection: (c) => col(path + '/' + c) };
}
function col(prefix) {
  const rowsOf = (pred) => Object.keys(S.docs).filter((p) => p.indexOf(prefix + '/') === 0 && p.slice(prefix.length + 1).indexOf('/') < 0 && pred(S.docs[p]));
  const q = (pred, lim) => ({ where: (f, op, v) => q((d) => pred(d) && d && (op === '<' ? d[f] < v : op === '<=' ? d[f] <= v : op === '>=' ? d[f] >= v : d[f] === v), lim), orderBy: () => q(pred, lim), limit: (n) => q(pred, n),
    get: async () => { let rows = rowsOf(pred); if (lim) rows = rows.slice(0, lim); const docs = rows.map(snap); return { forEach: (f) => docs.forEach(f), docs, size: docs.length, empty: !docs.length }; } });
  const base = q(() => true); base.doc = (id) => ref(prefix + '/' + id);
  base.add = async (d) => { const id = 'auto' + (++S.seq); S.docs[prefix + '/' + id] = JSON.parse(JSON.stringify(d)); return ref(prefix + '/' + id); };
  return base;
}
FB.db = { collection: (c) => col(c), runTransaction: async (fn) => { const w = []; const tx = { get: async (r) => snap(r._p), set: (r, d, o) => { w.push([r._p, (o && o.merge) ? Object.assign({}, S.docs[r._p] || {}, d) : d]); }, update: (r, d) => { w.push([r._p, Object.assign({}, S.docs[r._p] || {}, d)]); } }; const out = await fn(tx); w.forEach(([p, d]) => { S.docs[p] = JSON.parse(JSON.stringify(d)); }); return out; } };
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; } };

/* 가짜 시계 · 가짜 티맵(구간 초 = 거리 비례 · 공식 꼴) · 가짜 알리고(받은 번호 기록 · 성공) */
const BASE = Date.UTC(2026, 11, 2, 23, 0, 0);    /* 2026-12-03 08:00 KST · 목 */
let T = BASE; Date.now = () => T;
const DAY = '목';
const TCALL = [], MSG = [];
const SEG = (a, b, k) => { const o = []; for (let i = 0; i <= k; i++) o.push([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k]); return o; };
const ymd = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return '' + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()); };
const distM = (a, b) => Math.hypot((b[0] - a[0]) * 111320, (b[1] - a[1]) * 88000);
globalThis.fetch = async (url, opt) => {
  const u = String(url);
  if (/apis\.openapi\.sk\.com/.test(u)) {
    const q = JSON.parse(String(opt.body)); TCALL.push(q);
    const st = String(q.startTime) + '00', t0 = Date.UTC(+st.slice(0, 4), +st.slice(4, 6) - 1, +st.slice(6, 8), +st.slice(8, 10), +st.slice(10, 12), 0);
    const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
    const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: ymd(t0) } }];
    let cum = 0;
    for (let i = 1; i < pts.length; i++) {
      const sec = Math.round(distM(pts[i - 1], pts[i]) / 8); cum += sec;   /* 시속 약 29km */
      const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
      F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: ymd(t0 + cum * 1000), deliveryTime: '0', waitTime: '0' } });
      F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(pts[i - 1], pts[i], 20).map((p) => [p[1], p[0]]) }, properties: { index: String(i), viaPointId: id, pointType: pt, distance: String(Math.round(distM(pts[i - 1], pts[i]))) } });
    }
    const j = { type: 'FeatureCollection', properties: { totalDistance: '3000', totalTime: String(cum) }, features: F };
    return { ok: true, status: 200, text: async () => JSON.stringify(j), json: async () => j };
  }
  if (/aligo|relay/.test(u)) {
    const p = new URLSearchParams(String(opt.body || '')); MSG.push({ kind: /alimtalk/.test(u) ? 'at' : 'sms', to: p.get('receiver_1') || p.get('receiver') || '', tpl: p.get('tpl_code') || '', t: T });
    const body = /alimtalk/.test(u) ? { code: 0, message: '성공적으로 전송요청 하였습니다.', info: { type: 'AT', mid: 1, current: 1, unit: 1, total: 1, scnt: 1, fcnt: 0 } } : { result_code: 1, message: 'success', msg_id: 1, success_cnt: 1, error_cnt: 0, msg_type: 'SMS' };
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  }
  throw new Error('바깥 요청 막음: ' + u);
};
const LV = await import(U('lib/live-core.js'));
const LIVE = (await import(U('api/live.js'))).default;
const ALIM = (await import(U('api/send-alimtalk.js'))).default;
const call = async (api, body, tok) => { const r = { code: 200, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '10.0.' + ((++S.seq) % 250) + '.1', 'user-agent': 'Mozilla/5.0 (Linux; Android 14; wv)' }, body }; if (tok) req.headers.authorization = 'Bearer ' + tok; await api(req, r); r.body = r.body || {}; r.body.__code = r.code; return r.body; };

/* 업종 네 줄 */
const P0 = [37.4400, 126.6500];
const PTS = [[37.4500, 126.6600], [37.4600, 126.6700], [37.4700, 126.6800], [37.4800, 126.6900]];
const BIZ = [
  { biz: 'academy', org: 'academy_test', legs: ['pick', 'drop'] },
  { biz: 'public', org: 'public_test', legs: ['pick'] },
  { biz: 'logistics', org: 'logistics_test', legs: ['depart'] },
  { biz: 'delivery', org: 'delivery_test', legs: ['depart'] }
];
function seedOrg(o) {
  S.docs = {}; T = BASE; TCALL.length = 0; MSG.length = 0;
  const M = PTS.map((p, i) => ({ id: i + 1, name: '곳' + (i + 1), carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-2000-000' + (i + 1), location: 'L' + (i + 1), lat: p[0], lon: p[1], invoice: 'INV' + (i + 1), courier: '시험택배' }));
  S.docs['users/OWNER'] = { orgId: o.org, bizType: o.biz, approved: true, withdrawn: false, paidUntil: BASE + 30 * 864e5, plan: 'paid', phone: '010-3660-3911' };
  S.docs['orgs/' + o.org + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + o.org + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]) };
  S.docs['orgs/' + o.org + '/data/courses'] = { value: JSON.stringify([{ id: 'c1', name: 'A반', depart: '08:00', arrive: '09:00' }]) };
  S.docs['orgs/' + o.org + '/data/org'] = { value: JSON.stringify({ name: '시험' + o.biz, bizType: o.biz, destLat: P0[0], destLon: P0[1], destName: '본사' }) };
  S.docs['orgs/' + o.org + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험' + o.biz, bizType: o.biz, destLat: P0[0], destLon: P0[1], destName: '본사', tel: '032-000-0000' }) };
  S.docs['orgs/' + o.org + '/drivers/drv_' + o.org + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: BASE - 1000 };
  S.docs['users/drv_' + o.org + '_car1'] = { role: 'driver', driverOrg: o.org, ownerUid: 'OWNER', carId: 'car1' };
  S.docs['orgs/' + o.org + '/carState/car1'] = { value: JSON.stringify({ ride: {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {} }) };
  S.tokens.DRV = { uid: 'drv_' + o.org + '_car1', driver: true, org: o.org, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  S.tokens.OWN = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  return M;
}
const runOf = (o) => S.docs['carLive/' + o.org + '_car1'];
/* 완료 — 앱이 쓰는 칸 그대로(물류·택배 delivDone · 하원 dropDone · 등원 ride.on false) */
function complete(o, leg, id) {
  const p = 'orgs/' + o.org + '/carState/car1'; const st = JSON.parse(S.docs[p].value); const d = LV.kstDateStr(T);
  const hm = (() => { const k = new Date(T + 9 * 3600e3); return String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'); })();
  if (leg === 'depart') { st.delivDone = st.delivDone || {}; st.delivDone[id] = d; st.delivAt = st.delivAt || {}; st.delivAt[id] = hm; }
  else if (leg === 'drop') { st.dropDone = st.dropDone || {}; st.dropDone[id] = d; st.dropAt = st.dropAt || {}; st.dropAt[id] = hm; }
  else { st.ride = st.ride || {}; st.ride[id] = { on: false, offDay: d }; }
  S.docs[p] = { value: JSON.stringify(st) };
}
const mid = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

for (const o of BIZ) for (const leg of o.legs) {
  const tag = o.biz + (o.legs.length > 1 ? '·' + leg : '');
  const M = seedOrg(o);
  const ids = M.map((m) => String(m.id));
  const views = {};
  const look = async () => { const out = {}; for (const id of ids) out[id] = await call(LIVE, { action: 'view', t: views[id] }); return out; };
  /* 받는 분 화면 규칙 묶음 — 장면마다 */
  const checkViews = async (scene, done, prev) => {
    const v = await look(); const order = runOf(o) && runOf(o).order ? runOf(o).order.map(String) : ids;
    for (const id of ids) {
      const x = v[id];
      if (done.indexOf(id) >= 0) { ck(tag, scene, 'R6 끝난 곳 링크 위치 0', (x.state === 'done' || (leg === 'pick' && x.state === 'ended')) && !x.car && !x.route, x.state + ' car=' + !!x.car);   /* 등원은 끔 = ended(중립 글 · 77-C) */ continue; }
      if (x.state !== 'live') continue;
      ck(tag, scene, 'R1 남은 분 ≥ 0(도착 예정 ≥ 지금)', x.minLeft === null || x.minLeft >= -1, x.minLeft);
      const myN = x.myN, total = x.total, nums = (x.stops || []).map((s) => s.n).sort((a, b) => a - b);
      ck(tag, scene, 'R4 순서 번호 빈틈 0', nums.join(',') === Array.from({ length: total }, (_, i) => i + 1).join(','), nums.join(','));
      const before = order.slice(0, order.indexOf(id)).filter((k) => done.indexOf(k) < 0).length;
      ck(tag, scene, 'R5 앞에 남은 곳', x.ahead === before, x.ahead + ' vs ' + before);
      ck(tag, scene, 'R7 운행 중 도로 실선', !!x.route, 'route ' + (x.route ? 'ok' : '없음'));
      if (prev && prev[id] && prev[id].minLeft != null && x.minLeft != null && scene.indexOf('정체') < 0) ck(tag, scene, 'R2 이동 중 남은 분 줄거나 같음', x.minLeft <= prev[id].minLeft, prev[id].minLeft + '→' + x.minLeft);
      if (prev && prev[id] && prev[id].minLeft != null && x.minLeft != null && scene.indexOf('정체') >= 0) ck(tag, scene, 'R3 정체면 늘거나 같음', x.minLeft >= prev[id].minLeft, prev[id].minLeft + '→' + x.minLeft);
    }
    return v;
  };
  /* 출근·출발 */
  const s0 = await call(LIVE, { action: 'start', leg: leg, order: ids, native: true }, 'DRV');
  ck(tag, '출발', '운행 열림', !!(s0.ok && s0.key), s0.message || '');
  let KEY = s0.key;
  for (const id of ids) views[id] = (await LV.issueView(FB, o.org, M.find((m) => String(m.id) === id), leg, { now: T })).token;
  const r0 = await call(ALIM, { mode: 'depart', org: o.org, leg: leg, ids: [ids[0]] }, 'DRV');
  ck(tag, '출발 알림(첫 곳)', 'R8 첫 곳 1명에게만', r0.sent === 1 && MSG.filter((m) => m.kind === 'at').length === 1, 'sent ' + r0.sent + ' · 알림톡 ' + MSG.filter((m) => m.kind === 'at').length);
  if (o.biz === 'academy' || o.biz === 'public') await call(LIVE, { action: 'autodep', org: o.org, carId: 'car1', key: KEY, ids: ids.slice(1) });
  await call(LIVE, { action: 'reroute', org: o.org, carId: 'car1', key: KEY });
  /* 이동 — 15초마다 */
  let pos = P0, prev = null;
  const go = async (to, steps) => { for (let i = 1; i <= steps; i++) { T += 15000; pos = mid(pos, to, 1 / (steps - i + 1)); await call(LIVE, { action: 'push', org: o.org, carId: 'car1', key: KEY, lat: pos[0], lon: pos[1], acc: 10 }); } };
  await go(mid(P0, PTS[0], 0.3), 4);
  prev = await checkViews('이동(첫 곳 가는 중)', [], null);
  const re = await call(LIVE, { action: 'runeta' }, 'DRV');
  ck(tag, '이동', 'runeta = 운행 중 · 남은 곳 예정 ≥ 지금', re.live && Object.values(re.reta || {}).every((v) => v >= T - 60000), JSON.stringify(Object.keys(re.reta || {})));
  await go(PTS[0], 4);
  complete(o, leg, ids[0]);
  T += 15000; await call(LIVE, { action: 'push', org: o.org, carId: 'car1', key: KEY, lat: pos[0], lon: pos[1], acc: 10 });
  prev = await checkViews('첫 곳 완료', [ids[0]], null);
  /* 정체 — 3분 그대로 */
  const st0 = prev;
  for (let i = 0; i < 12; i++) { T += 15000; await call(LIVE, { action: 'push', org: o.org, carId: 'car1', key: KEY, lat: pos[0], lon: pos[1], acc: 10 }); }
  prev = await checkViews('정체 3분', [ids[0]], st0);
  /* 이동 — 둘째 곳 쪽 · 학원·공공 90-P 자동 */
  const m0 = MSG.length;
  await go(mid(PTS[0], PTS[1], 0.5), 6);
  prev = await checkViews('이동(둘째 곳 가는 중)', [ids[0]], prev);
  if (o.biz === 'academy' || o.biz === 'public') {
    const auto = MSG.slice(m0).filter((m) => m.kind === 'at');
    ck(tag, '90-P 자동', 'R9 자동 출발 알림 — 끝난 곳 0 · 같은 번호 두 번 0', auto.every((m) => m.to !== M[0].phone.replace(/-/g, '')) && new Set(MSG.filter((m) => m.kind === 'at').map((m) => m.to)).size === MSG.filter((m) => m.kind === 'at').length, auto.map((m) => m.to.slice(-4)).join(','));
  }
  /* 길 벗어남 */
  const tc = TCALL.length; const off = [pos[0], pos[1] + 0.02];
  T += 200000; await call(LIVE, { action: 'push', org: o.org, carId: 'car1', key: KEY, lat: off[0], lon: off[1], acc: 10 });
  T += 15000; await call(LIVE, { action: 'push', org: o.org, carId: 'car1', key: KEY, lat: off[0], lon: off[1], acc: 10 });
  pos = off;
  ck(tag, '길 벗어남', '새 길(티맵 +1)', TCALL.length - tc === 1, '+' + (TCALL.length - tc));
  prev = await checkViews('벗어남 뒤', [ids[0]], null);
  /* 차례 바꿈 — 셋째·둘째 */
  const nord = [ids[0], ids[2], ids[1], ids[3]];
  await call(LIVE, { action: 'eta', org: o.org, carId: 'car1', key: KEY, eta: {}, order: nord });
  const vv = await look();
  ck(tag, '차례 바꿈 직후', 'R7 실선 유지(새 선 받기 전)', ids.slice(1).every((id) => vv[id].state !== 'live' || !!vv[id].route), ids.slice(1).map((id) => vv[id].route ? 'ok' : '없음').join(','));
  T += 200000; await call(LIVE, { action: 'push', org: o.org, carId: 'car1', key: KEY, lat: pos[0], lon: pos[1], acc: 10 });
  prev = await checkViews('차례 바꾼 뒤(새 길)', [ids[0]], null);
  /* 멈춤 · 다시 */
  await call(LIVE, { action: 'pause', org: o.org, carId: 'car1', key: KEY, paused: true });
  const pv = await call(LIVE, { action: 'view', t: views[ids[1]] });
  ck(tag, '잠시 멈춤', 'R10 차·선 0', pv.state === 'paused' && !pv.car && !pv.route, pv.state);
  await call(LIVE, { action: 'pause', org: o.org, carId: 'car1', key: KEY, paused: false });
  /* 앱 닫음 → 다시 열기 */
  const g0 = JSON.stringify(runOf(o).rgeo), rid = runOf(o).runId;
  const rs = await call(LIVE, { action: 'resume', op: 'go' }, 'DRV');
  KEY = rs.key || KEY;
  ck(tag, '다시 열기', 'R11 같은 운행 · 선 그대로', rs.runId === rid && JSON.stringify(runOf(o).rgeo) === g0, rs.runId === rid);
  /* 나머지 완료 */
  const doneL = [ids[0]];
  for (const id of nord.slice(1)) {
    const p = PTS[ids.indexOf(id)];
    await go(p, 4); complete(o, leg, id); doneL.push(id);
    T += 15000; await call(LIVE, { action: 'push', org: o.org, carId: 'car1', key: KEY, lat: pos[0], lon: pos[1], acc: 10 });
    if (doneL.length < 4) await checkViews(doneL.length + '곳 완료', doneL.slice(), null);
  }
  /* 마지막 완료 → 1분 안 push 가 닫는다 */
  T += 61000; const last = await call(LIVE, { action: 'push', org: o.org, carId: 'car1', key: KEY, lat: pos[0], lon: pos[1], acc: 10 });
  const re2 = await call(LIVE, { action: 'runeta' }, 'DRV');
  ck(tag, '마지막 완료', 'R12 운행 닫힘 · runeta live 0', (last.ended === 'done' || !!(runOf(o) && runOf(o).ended)) && re2.live === false, 'ended=' + last.ended + ' live=' + re2.live);
  const vEnd = await look();
  ck(tag, '마지막 완료', 'R6 모든 링크 위치 0', ids.every((id) => !vEnd[id].car && !vEnd[id].route), ids.map((id) => vEnd[id].state).join(','));
  const atTo = MSG.filter((m) => m.kind === 'at').map((m) => m.to);
  ck(tag, '하루 끝', 'R8 출발 알림 한 분 하루 1번', new Set(atTo).size === atTo.length, atTo.length + '건');
}

/* 표 */
console.log(NL + '| 업종 | 장면 | 규칙 | 결과 | 값 |' + NL + '|---|---|---|---|---|');
const seen = {};
ROWS.forEach((r) => { const k = r.slice(0, 3).join('|'); if (seen[k] && r[3] === '✓') return; seen[k] = 1; console.log('| ' + r.join(' | ') + ' |'); });
console.log(NL + '────────────────────────────────────────' + NL + '  ' + (fail ? '✘ ' : '✔ ') + pass + '/' + (pass + fail) + (fail ? ' 실패 ' + fail : ' 전부 통과'));
process.exit(fail ? 1 : 0);
