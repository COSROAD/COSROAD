/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드90-W(v398) — 위치 동의는 사람마다 · 운행 끝 시각(시행일 전 2시간 · 뒤 위치가 오는 동안 30분씩 · 최대 10시간) · 다시 열면 이어 가기 · 약관 글 (스텁 · 실서버 0 · 티맵 0 · 발송 0)
   ① 끝 시각 한 벌 ② 시행일 전 2시간 ③ 시행일 뒤 이어 감·30분 끊김·10시간·멈춤 ④ resume check·go·다른 사람·그만·날 바뀜·동의 빔·꺼진 업체
   ⑤ 기기를 푸는 다섯 곳 → 동의 비움·reset 기록 · 철회했던 계정도 새 사람은 처음 · 문서 안 만듦 · 출석 기기 무관 · ⚙ none
   ⑥ 글(위치 약관·처리방침·동의 글·안드로이드·이용약관 이용권·홈 챗봇) ⑦ 앱·안드로이드 소스 약속
   틀은 live90o 그대로 — 코스로드90-O(v380) — 위치 화면 도로 선을 차 위치에서 다시 받기 (스텁 · 실서버 0 · 티맵 0 · 발송 0)
   ① 한 벌(칸 고르기·남은 선·거리) ② 가: 출발 알림 때 reroute(위치 없으면 첫 위치 때 · 차 GPS 출발 · 끝난 곳 뺌 · 10분 안 0 · 보기 새 길)
   ③ GPS 없음·티맵 실패·멈춤 → 종전 선 ④ 나: 300m 연속 2번 · 3분 · 하루 10번 · 날 바뀜 · 멈춤
   ⑤ 선 없음·차례 다름·다른 차량·그 사이 칸 바뀜·eta 로 선 심기 ⑥ 티맵 호출 수 표 ⑦ 앱 ⑧ 소스 약속
   ★ 90-O2: 다시 받은 길은 운행 문서(carLive.rgeo)에만 — 차량 기록 routeLast.geo 바이트 그대로 · 보기는 rgeo 먼저 · 운행이 닫히면 0 */
import fs from 'fs';
import cp from 'child_process';
import { registerHooks, createRequire } from 'module';
const require0 = createRequire(import.meta.url);

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(62) + String(got).slice(0, 80) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const { thisRef } = await import(U('tests/thisref.js')).then((m) => m.default || m);
const THIS_REF = thisRef(398);
const READ = (f) => (THIS_REF ? gshow(THIS_REF, f) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
const APP = READ('index.html');
const BASE = '11e5603', BASE2 = thisRef(397);   /* BASE2 = 90-W 바로 앞(90-V2 · v397) */
/* ★ 91-O 보정(v409): 구간 30분으로 바뀌어 RUN_EXT_FROM·자정 상한·push 가 미는 끝이 없어졌다 → 이 묶음은 **90-W(+덧붙임 2) 회차의 약속**이라
   서버 모듈을 91-O 바로 앞(f0ddd67) 판으로 돌린다(지금 판은 tests/live91o.mjs 가 잰다 · CLAUDE.md 검사 묶음 규칙) */
const API_ROOT = (() => { const os0 = require0('os'); const d = fs.mkdtempSync(os0.tmpdir().replace(/\\/g, '/') + '/c90w-').replace(/\\/g, '/'); cp.execSync('git -C ' + COS_ROOT + ' archive ' + (process.env.COS90W_API_REF || 'f0ddd67') + ' api lib | tar -x -C "' + d + '"'); return d; })();
const UA = (p) => pathToFileURL(API_ROOT + '/' + p).href;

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


const ADM = (await import(UA('api/admin-account.js'))).default;
FB.auth.revokeRefreshTokens = async () => {};
process.env.OTP_SECRET = 'SEKRIT-TEST';
const KST = (y, mo, d, h, mi) => Date.UTC(y, mo - 1, d, h - 9, mi || 0, 0);
const DRV = 'drv_' + ORG + '_car1', HLP = 'hlp_' + ORG + '_st1';
const drvDoc = (uid) => S.docs['orgs/' + ORG + '/drivers/' + (uid || DRV)];
const logs = () => Object.keys(S.docs).filter((k) => k.indexOf('liveConsentLog/') === 0).map((k) => S.docs[k]);
const adm = async (body) => (await call(ADM, Object.assign({ org: ORG }, body), 'MST')).body;
function seedW(t) {
  seed(null); T = t;
  S.tokens.MST = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  S.tokens.HLP = { uid: HLP, helper: true, org: ORG, staffId: 'st1', firebase: { sign_in_provider: 'custom' } };
  S.docs['orgs/' + ORG + '/drivers/' + HLP] = { role: 'helper', staffId: 'st1', carId: 'car1', ownerUid: 'OWNER', liveConsentAt: t - 1000 };
  S.docs['users/' + HLP] = { role: 'helper', driverOrg: ORG, ownerUid: 'OWNER', staffId: 'st1' };
  drvDoc().liveConsentAt = t - 1000;
}
const startW = async (tok) => (await call(LIVE_API, { action: 'start', leg: 'pick' }, tok || 'DRV')).body;
const pushW = async (key, dt) => { T += dt; return await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: key, lat: 37.4505, lon: 126.7005, acc: 10 }); };
const resume = async (op, tok) => (await call(LIVE_API, { action: 'resume', op: op }, tok || 'DRV')).body;

console.log('════ ① 한 벌 — 운행 끝 시각(★ 90-W 덧붙임 2: 시행일 전 2시간 · 뒤 그날 자정 · 시간 상한 0)');
{
  ck('  시행일 상수 = 약관 시행일 2026-12-24 · 남은 곳 확인 1분', LV.RUN_EXT_FROM + ' ' + LV.REMAIN_CHECK_MS / 60000 + '분', '2026-12-24 1분');
  ck('★ 시행일 판정 — 12-23 23:59 KST 아님 · 12-24 00:00 KST 부터', LV.runExtOn(KST(2026, 12, 23, 23, 59)) + ',' + LV.runExtOn(KST(2026, 12, 24, 0, 0)), 'false,true');
  const s0 = KST(2026, 12, 23, 9), s1 = KST(2026, 12, 24, 9);
  ck('★ 시행일 전 — 시작 + 2시간(지금과 무관)', (LV.runExpireAt(s0, s0 + 90 * 60e3) - s0) / 60e3, 120);
  ck('★ 시행일 뒤 — 그날 자정(시작한 날 · 지금과 무관)', [LV.runExpireAt(s1, s1 + 5 * 3600e3) === LV.kstDayEnd(s1), LV.runExpireAt(s1, s1 + 14 * 3600e3) === LV.kstDayEnd(s1)].join(','), 'true,true');
  ck('  남은 곳 판정 — 차례 모두 끝 = 참 · 하나 남음 = 거짓 · 차례 없음 = 거짓(모름 = 안 닫음)', [LV.allStopsDone({ delivDone: { 1: '2026-12-24', 2: '2026-12-24' } }, 'depart', ['1', '2'], '2026-12-24'), LV.allStopsDone({ delivDone: { 1: '2026-12-24' } }, 'depart', ['1', '2'], '2026-12-24'), LV.allStopsDone({}, 'depart', [], '2026-12-24')].join(','), 'true,false,false');
}

console.log(NL + '════ ② 시행일 전 — 종전 2시간 그대로');
{
  seedW(KST(2026, 12, 23, 9));
  const st = await startW();
  ck('★ start expiresAt = 시작 + 2시간', (st.expiresAt - T) / 60e3, 120);
  let r = await pushW(st.key, 30 * 60e3);
  ck('  push 응답 expiresAt — 늘지 않음(2시간 그대로)', (r.body.expiresAt - (T - 30 * 60e3)) / 60e3, 120);
  for (let i = 0; i < 9; i++) r = await pushW(st.key, 10 * 60e3);
  ck('★ 2시간 지나면 push 410 expired(위치가 와도)', r.code + ' ' + r.body.why, '410 expired');
}

console.log(NL + '════ ③ 시행일 뒤 — ★ 90-W 덧붙임 2: 첫 출발부터 마지막 완료까지 · 시간 상한 0 · 자정 · 남은 곳 0 이면 닫힘');
{
  seedW(KST(2026, 12, 24, 7)); const t0 = T;
  const st = await startW();
  ck('★ start expiresAt = 그날 자정', st.expiresAt === LV.kstDayEnd(t0), true);
  let r, ok = 0;
  for (let i = 0; i < 18; i++) { r = await pushW(st.key, 10 * 60e3); if (r.code === 200 && r.body.ok) ok++; }
  ck('★ 10분마다 위치 3시간 → 18번 모두 받음 · 응답 expiresAt = 자정', ok + ' ' + (r.body.expiresAt === LV.kstDayEnd(t0)), '18 true');
  r = await pushW(st.key, 45 * 60e3);
  ck('★ 위치가 45분 안 와도 끝 아님(30분 규칙 없앰) — push 200', r.code, 200);
  const rr = await call(LIVE_API, { action: 'reroute', org: ORG, carId: 'car1', key: st.key });
  ck('  다시 받기(reroute)·열쇠 동작 그대로', rr.code + ' ' + rr.body.ok, '200 true');
  T = KST(2026, 12, 24, 23, 59); r = await pushW(st.key, 0);
  ck('  밤 23:59 에도 이어 감(10시간 상한 없음)', r.code, 200);
  T = KST(2026, 12, 25, 0, 1); r = await pushW(st.key, 0);
  ck('★ 자정 넘으면 끝 — push 410', r.code + ' ' + r.body.why, '410 expired');
  /* 남은 곳 0 → 서버가 닫음(1분에 한 번 차량 기록 읽기) */
  seedW(KST(2026, 12, 24, 9));
  const s2 = (await call(LIVE_API, { action: 'start', leg: 'pick', order: ['1', '2'] }, 'DRV')).body;
  r = await pushW(s2.key, 61e3);
  ck('  남은 곳 있음 → 이어 감(ended 0)', r.code + ' ' + ('ended' in r.body), '200 false');
  S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify({ ride: { 1: { on: false, offDay: '2026-12-24' }, 2: { on: false, offDay: '2026-12-24' } } }) };
  r = await pushW(s2.key, 61e3);
  ck('★ 마지막 곳 완료(남은 곳 0) → 다음 push 에서 서버가 닫음 · 응답 ended', r.code + ' ' + r.body.ended + ' ' + runDoc().ended + ' ' + runDoc().endWhy, '200 done true done');
  r = await pushW(s2.key, 10e3);
  ck('  닫힌 뒤 push → 404(앱·안드로이드 끝)', r.code, 404);
  /* 1분 안에는 다시 안 읽음 */
  seedW(KST(2026, 12, 24, 10)); const s3 = (await call(LIVE_API, { action: 'start', leg: 'pick', order: ['1'] }, 'DRV')).body;
  let reads = 0; const g0 = S.docs; const cref = 'orgs/' + ORG + '/carState/car1';
  await pushW(s3.key, 61e3);
  S.docs[cref] = { value: JSON.stringify({ ride: { 1: { on: false, offDay: '2026-12-24' } } }) };
  r = await pushW(s3.key, 10e3);
  ck('  1분 안 두 번째 push 는 확인 안 함(읽기 1분 1번) → 아직 열림', ('ended' in r.body) + ' ' + !runDoc().ended, 'false true');
  /* 잠시 멈춤 — 받되 적지 않음 · 끝 시각 그대로 */
  seedW(KST(2026, 12, 24, 9));
  const s4 = await startW(); await pushW(s4.key, 60e3);
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: s4.key, paused: true });
  const e0 = runDoc().expiresAt; r = await pushW(s4.key, 20 * 60e3);
  ck('  잠시 멈춤 동안 push 는 적지 않음 · 끝 시각 그대로', r.body.paused + ' ' + (runDoc().expiresAt === e0), 'true true');
  /* 보기 링크 — 시행일부터 자정 상한만 */
  seedW(KST(2026, 12, 24, 9)); const iv = await LV.issueView(FB, ORG, M[0], 'pick', { now: T });
  ck('★ 받는 분 링크 = 그날 자정까지(2시간 상한 없앰 · 완료되면 done 은 77-C 그대로)', S.docs['liveView/' + iv.token].expiresAt === LV.kstDayEnd(T), true);
  seedW(KST(2026, 12, 23, 9)); const iv0 = await LV.issueView(FB, ORG, M[0], 'pick', { now: T });
  ck('  시행일 전 링크는 종전 2시간', (S.docs['liveView/' + iv0.token].expiresAt - T) / 60e3, 120);
}

console.log(NL + '════ ④ 다시 열면 이어 가기(resume)');
{
  seedW(KST(2026, 12, 24, 9));
  const st = await startW(); await pushW(st.key, 60e3);
  const run0 = runDoc().runId;
  const c = await resume('check');
  ck('★ check — 오늘·같은 차·연 사람 = 나 → 열려 있음 · 단계', c.ok + ' ' + c.open + ' ' + c.leg + ' ' + c.carId, 'true true pick car1');
  ck('  check 는 쓰기 0 · 열쇠 0', !('key' in c) && runDoc().keyHash === LV.sha256(st.key), true);
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: st.key, paused: true });   /* 앱 닫기 = 잠시 멈춤(안드로이드) */
  const g = await resume('go');
  ck('★ go — 같은 runId · 새 열쇠 · 잠시 멈춤 풂', [g.ok, g.open, g.runId === run0, !!g.key && g.key !== st.key, runDoc().paused].join(','), 'true,true,true,true,false');
  const old = await pushW(st.key, 10e3), neu = await pushW(g.key, 10e3);
  ck('★ 옛 열쇠 push 403 · 새 열쇠 push 200', old.code + ' ' + neu.code, '403 200');
  const hc = await resume('check', 'HLP');
  ck('  다른 사람(같은 차 도우미)에게는 안 열림', hc.open, false);
  /* 그만 = 로그인 stop */
  const sp = await call(LIVE_API, { action: 'stop', org: ORG, carId: 'car1' }, 'DRV');
  ck('★ 그만 — 열쇠 없이 로그인으로 닫힘 · 다시 check 는 닫힘', sp.body.had + ' ' + (await resume('check')).open, 'true false');
  /* 다른 날 */
  seedW(KST(2026, 12, 24, 22)); const s4 = await startW(); await pushW(s4.key, 60e3);
  T = KST(2026, 12, 25, 0, 5);
  ck('  날이 바뀌면 안 열림', (await resume('check')).open, false);
  /* 기기가 바뀌어 동의가 비면 go 는 consent */
  seedW(KST(2026, 12, 24, 9)); const s5 = await startW(); await pushW(s5.key, 60e3);
  await adm({ action: 'unbindDevice', carId: 'car1' });
  const g2 = await resume('go');
  ck('★ 기기 풀기로 동의가 비면 go → consent(앱이 처음 출발처럼 묻는다) · 열쇠 그대로', g2.ok + ' ' + g2.why + ' ' + (runDoc().keyHash === LV.sha256(s5.key)), 'false consent true');
  /* 위치 꺼진 업체 */
  const OFFORG = 'academy_x';
  S.tokens.DRVX = { uid: 'drv_' + OFFORG + '_car1', driver: true, org: OFFORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  const off = (await call(LIVE_API, { action: 'resume', op: 'check' }, 'DRVX')).body;
  ck('  위치 꺼진 업체 → off(읽기 0)', off.why, 'off');
}

console.log(NL + '════ ⑤ 동의는 사람마다 — 기기를 푸는 다섯 곳');
{
  const cases = [
    ['setDriverPin', { carId: 'car1', pin: '2468' }, DRV, 'pin', true],
    ['unbindDevice(기사)', { carId: 'car1' }, DRV, 'unbind', true],
    ['removeDriverPin', { carId: 'car1' }, DRV, 'pinoff', false],
    ['setStaffPin', { staffId: 'st1', pin: '1357' }, HLP, 'pin', true],
    ['unbindDevice(도우미)', { staffId: 'st1' }, HLP, 'unbind', true],
    ['removeStaffPin', { staffId: 'st1' }, HLP, 'pinoff', false]
  ];
  for (const [name, body, uid, why, keep] of cases) {
    seedW(KST(2026, 12, 24, 9));
    drvDoc(uid).liveConsentOffAt = 0;
    const r = await adm(Object.assign({ action: name.replace(/\(.*$/, '') }, body));
    const d = drvDoc(uid), lg = logs();
    ck('★ ' + name.padEnd(18) + ' → 동의 비움 · reset 기록(' + why + ')',
      [r.ok, keep ? (d && d.liveConsentAt === 0 && d.liveConsentOffAt === 0) : !d, lg.length, lg[0] && lg[0].kind, lg[0] && lg[0].why, lg[0] && lg[0].uid === uid, !!(lg[0] && lg[0].expireAt)].join(','),
      'true,true,1,reset,' + why + ',true,true');
  }
  /* 철회했던 기사도 새 사람은 「처음」 → start 가 consent(revoked 아님) */
  seedW(KST(2026, 12, 24, 9)); drvDoc().liveConsentAt = 0; drvDoc().liveConsentOffAt = T - 5000;
  ck('  (대조) 철회한 계정 → start revoked', (await startW()).why, 'revoked');
  await adm({ action: 'setDriverPin', carId: 'car1', pin: '2468' });
  const s = await startW();
  ck('★ PIN 바꾼 뒤(새 사람) → start consent(동의 창) · 동의하면 열림', s.why + ' ' + (await call(LIVE_API, { action: 'start', leg: 'pick', consent: true }, 'DRV')).body.ok, 'consent true');
  ck('  동의·철회가 없던 계정은 기록 0(헛 reset 0)', (seedW(T), delete drvDoc().liveConsentAt, await adm({ action: 'unbindDevice', carId: 'car1' }), logs().length), 0);
  seedW(T); delete S.docs['orgs/' + ORG + '/drivers/' + DRV];
  await adm({ action: 'unbindDevice', carId: 'car1' });
  ck('★ 배정 문서가 없으면 만들지 않음(규칙 isActiveDriver 가 열리지 않게)', 'orgs/' + ORG + '/drivers/' + DRV in S.docs, false);
  seedW(T); await adm({ action: 'unbindDevice', kiosk: true });
  ck('  출석 기기 풀기는 동의와 무관(그대로)', drvDoc().liveConsentAt > 0 && logs().length === 0, true);
  seedW(T); drvDoc().liveConsentAt = 0;
  const g = (await call(LIVE_API, { action: 'consent', op: 'get' }, 'DRV')).body;
  ck('★ ⚙ 동의 상태 — 처음(동의·철회 없음) = none(「아직 동의 전」 · 「철회함」 아님)', g.consent + ' ' + g.none, 'false true');
  drvDoc().liveConsentOffAt = T;
  ck('  철회한 사람은 none 아님', (await call(LIVE_API, { action: 'consent', op: 'get' }, 'DRV')).body.none, false);
}

console.log(NL + '════ ⑥ 글 — 위치 약관·처리방침·동의 글·안드로이드 · 이용약관(이용권) · 홈 챗봇');
{
  const W = (f) => (THIS_REF ? gshow(THIS_REF, f) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));   /* 90-W 회차 약속 — 그 커밋의 글(90-Z 부터 글이 더 바뀐다) */
  const LT = W('location-terms.html'), PV = W('privacy.html'), TM = W('terms.html'), HM = W('home.html'), AP = W('index.html');
  const SX = W('android/app/src/main/res/values/strings.xml'), MD = W('tests/fixtures/location77g3.md');
  const END = '퇴근 · 모든 지점 완료 · 위치가 30분 넘게 오지 않을 때 · 시작 후 10시간';
  ck('★ 위치 약관 3조 2항 · 원문 사본 같은 줄', LT.indexOf('운행이 끝나면(' + END + ') 자동으로 멈춥니다.') > 0 && MD.indexOf('운행이 끝나면(' + END + ') 자동으로 멈춥니다.') > 0 && !/2시간/.test(LT + MD), true);
  ck('★ 위치 약관 4조 3항 「기사(기기)가 바뀌면 다시 동의」 · 사본도', /3\. 운행하는 기사\(기기\)가 바뀌면 다시 동의를 받습니다\./.test(LT) && /3\. 운행하는 기사\(기기\)가 바뀌면 다시 동의를 받습니다\./.test(MD), true);
  ck('  위치 약관 공고 12-17 · 시행 12-24 = RUN_EXT_FROM · 종전 약관 링크', /공고일: 2026년 12월 17일 \/ 시행일: 2026년 12월 24일 \(최초 시행 2026년 12월 15일\)/.test(LT) && /location-terms_20261215\.html/.test(LT) && LV.RUN_EXT_FROM === '2026-12-24', true);
  ck('  처리방침 9-1 같은 뜻 · 구독 0 · 시행 12-24(7일 전 고지)', PV.indexOf('운행 종료(' + END + ') 즉시 파기') > 0 && !/구독/.test(PV) && /공고일: 2026년 12월 17일 \/ 시행일: 2026년 12월 24일/.test(PV), true);
  const BS = String.fromCharCode(92);
  ck('★ 앱 동의 글 — 「2시간」 줄만 같은 뜻 · 동의 판 번호 0(다시 동의 0)', AP.indexOf("운행이 끝나면(퇴근·모든 곳 완료·위치가 30분 넘게 오지 않을 때·시작 후 10시간) 바로 지워요") > 0 && !/consentVer|consentRev|CONSENT_VER/.test(AP) && !/퇴근·모든 곳 완료·2시간/.test(AP), true);
  ck('  안드로이드 공개 창 같은 뜻 · MAX_MS 10시간', SX.indexOf('운행이 끝나면(퇴근 · 모든 곳 완료 · 위치가 30분 넘게 오지 않을 때 · 시작 후 10시간)') > 0 && /MAX_MS = 10 \* 3600 \* 1000L/.test(W('android/app/src/main/java/com/cosroad/app/LiveLocationService.kt')), true);
  const body = TM.split('<h2>부칙</h2>')[0];
  ck('★ 이용약관 본문 — 체험(「따로 체험 기간은 없음」 두 곳만)·구독·월간 0 · 이용권·자동 결제 없음', (body.match(/체험/g) || []).length === 2 && (body.match(/따로 체험 기간은 (두지 않습니다|없습니다)/g) || []).length === 2 && !/구독|월간/.test(body) && /자동 결제\(정기 결제\)는 없습니다/.test(TM) && /<h2>제6조 \(이용권 및 요금\)<\/h2>/.test(TM), true);
  ck('★ 불리한 변경 → 제3조 30일 전 — 공고 12-17 · 시행 2027-01-16 · 종전 약관 적용 · 보관본', /이 약관은 2027년 1월 16일부터 시행합니다\. \(공고일 2026년 12월 17일/.test(TM) && /공고일: 2026년 12월 17일 \/ 시행일: 2027년 1월 16일/.test(TM) && /terms_20261104\.html/.test(TM) && fs.existsSync(COS_ROOT + '/terms_20261104.html'), true);
  const OLDT = gshow(BASE2, 'terms.html'), ARC = W('terms_20261104.html');
  ck('  보관본 = 종전 약관 바이트 + 머리 안내 한 줄 + noindex', ARC.replace(/<div style="background:#FFF7ED[^\n]*\n/, '').replace('<meta name="robots" content="noindex">' + NL, '') === OLDT, true);
  const qa = HM.slice(HM.indexOf("t:'환불·해지'"), HM.indexOf("t:'약관·개인정보'"));
  ck('★ 홈 챗봇 환불 문답 — 체험·월간 구독 0 · 1개월 이용권 · 자동 결제 없음', !/체험|구독/.test(qa) && /1개월 이용권 정상 요금/.test(qa) && /자동 결제가 없어/.test(qa), true);
  ck('  문답 지식 사본 다시 만듦(lib/helper-kb.js · 홈 바이트 같음)', W('lib/helper-kb.js').indexOf('1개월 이용권 정상 요금으로 계산해') > 0, true);
}

console.log(NL + '════ ⑦ 앱·안드로이드 — 이어 가기 창 · 끝 타이머 · 닫으면 잠시 멈춤');
{
  const W = (f) => (THIS_REF ? gshow(THIS_REF, f) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));   /* 90-W 회차 약속 — 그 커밋의 글 */
  const AP = W('index.html'), MA = W('android/app/src/main/java/com/cosroad/app/MainActivity.kt'), LS = W('android/app/src/main/java/com/cosroad/app/LiveLocationService.kt');
  ck('★ 들어온 뒤 한 번 resume check · 창 BACK_PANEL_IDS 등록', /setTimeout\(liveResumeCheck, 1500\)/.test(AP) && /'live-resume-modal'/.test(AP.split('var BACK_PANEL_IDS = [')[1].split('];')[0]), true);
  ck('  이어 가기 = liveAdopt 한 벌(처음 시작과 같은 길) · 그만 = 로그인 stop', /function liveAdopt\(org, carId, leg, rb\)/.test(AP) && (AP.match(/liveAdopt\(/g) || []).length === 3 && /action:'stop', org: getFbOrgId\(\), carId: driverLockedCarId\(\) \}, true\)/.test(AP), true);
  ck('★ 웹 끝 타이머 — push 응답 expiresAt 으로 다시 걸기 · 안드로이드면 웹 타이머 0', /liveExpTake\(L, r && r\.body && r\.body\.expiresAt\)/.test(AP) && /L\.timer = null; if\(L\.native\) return;/.test(AP), true);
  ck('★ 안드로이드 — 새로 받기·앱 닫기·최근 앱 밀기 = 잠시 멈춤(끝 아님) · 응답으로 끝 시각 늘림', /onPageStarted[\s\S]{0,300}stopLiveNow\(send = "pause"\)/.test(MA) && /isFinishing\) stopLiveNow\(send = "pause"\)/.test(MA) && /endBy\("closed"\)/.test(LS) && /optLong\("expiresAt", 0L\)/.test(LS), true);
  ck('  서버 — pause 는 Origin 없이(안드로이드) 그대로 · resume 은 Origin 필요', /action !== 'push' && action !== 'stop' && action !== 'pause'\)/.test(W('api/live.js')), true);
  ck('  규칙 0줄 · 새 env 0', W('firestore.rules') === gshow(BASE2, 'firestore.rules') && !/process\.env\.[A-Z_]+/.test(W('api/live.js').replace(gshow(BASE2, 'api/live.js'), '')), true);
}

globalThis.fetch = realFetch;
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
