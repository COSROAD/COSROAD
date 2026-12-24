/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드77-G2 — 위치 켜기 다시 시작(_test) · 잠시 멈춤·동의 철회·5초/30초·노선·보존 6개월 (77-G 묶음 틀을 그대로 씀)
   아래 ①~⑤ 는 77-G 의 머리 쪽지 — 이 묶음이 재는 것은 본문 ①~⑨
   ① 깃발 = 기관 목록 — 서버 `LIVE_ORGS` = 앱 `LIVE_APP_ORGS` = ['_test'] · 목록 밖 기관은 다섯 동작 off(본문 기관은 읽기 0)
   ② 위치 화면 경유 번호 — view 에 stops[{n,lat,lon,done,me}]·myN·total·ahead · 이름·주소·아이디 0 · 최적화(도착 예정) 차례 · 끝나면 ahead 줄어듦
   ③ 이용·제공사실 확인자료(위치정보법 제16조②) — 좌표 0 · 받는 번호 끝 4자리 · 보존 끝(6개월) · 지난 것은 청소 ·
      기사에게 알림(제19조③) `provided` — 기사·도우미만 · 자기 차량 · 오늘
   ④ 로그인·출퇴근 좌표 없앰 — 서버가 좌표를 받지도 적지도 않음(소스) · 관리자 「최근 로그인」에 좌표 0
   ⑤ 옛 좌표 지우기 `purgeLoginLoc` — 마스터만 · 기본 세기만(바뀜 0) · run 이면 lat·lng·acc 칸만 지움 (★ 77-G3 에 동작째 지움 → live77g ⑤)
   ★ 가짜 firebase-admin · 실서비스 Firestore 0 · 바깥 통신 0 · 발송 0. */
import fs from 'fs';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 70)
    + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);

const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({
  resolve(spec, ctx, next) {
    if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true };
    return next(spec, ctx);
  }
});
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
let NOW = Date.UTC(2026, 11, 2, 6, 0, 0);            /* 2026-12-02 15:00 KST · 수 */
Date.now = () => NOW;
const KDATE = '2026-12-02', DAY = '수';

const S = { docs: {}, reads: 0, writes: 0, deletes: 0, tokens: {}, seq: 0 };
function reset() { S.docs = {}; S.reads = 0; S.writes = 0; S.deletes = 0; }
function snap(path) {
  const id = path.slice(path.lastIndexOf('/') + 1);
  const has = Object.prototype.hasOwnProperty.call(S.docs, path);
  return { exists: has, id: id, data: () => (has ? JSON.parse(JSON.stringify(S.docs[path])) : undefined),
           get: (k) => (has ? S.docs[path][k] : undefined), ref: ref(path) };
}
function ref(path) {
  return {
    _p: path, id: path.slice(path.lastIndexOf('/') + 1),
    get: async () => { S.reads++; return snap(path); },
    set: async (d, opt) => { S.writes++; S.docs[path] = (opt && opt.merge) ? Object.assign({}, S.docs[path] || {}, d) : JSON.parse(JSON.stringify(d)); },
    update: async (d) => { S.writes++; S.docs[path] = Object.assign({}, S.docs[path] || {}, d); },
    delete: async () => { S.deletes++; delete S.docs[path]; },
    collection: (c) => col(path + '/' + c)
  };
}
function col(prefix) {
  const rowsOf = (pred) => Object.keys(S.docs).filter((p) => p.indexOf(prefix + '/') === 0
    && p.slice(prefix.length + 1).indexOf('/') < 0 && pred(S.docs[p]));
  const q = (pred, ord, lim, after) => ({
    where: (f, op, v) => q((d) => pred(d) && d && d[f] === v, ord, lim, after),
    orderBy: (f) => q(pred, f, lim, after),
    limit: (n) => q(pred, ord, n, after),
    startAfter: (d) => q(pred, ord, lim, d),
    get: async () => {
      let rows = rowsOf(pred);
      if (ord) rows.sort((a, b) => (S.docs[a][ord] > S.docs[b][ord] ? 1 : S.docs[a][ord] < S.docs[b][ord] ? -1 : (a < b ? -1 : 1)));
      if (after) { const i = rows.indexOf(after.ref ? after.ref._p : after._p); if (i >= 0) rows = rows.slice(i + 1); }
      if (lim) rows = rows.slice(0, lim);
      S.reads += Math.max(1, rows.length);
      const docs = rows.map((p) => snap(p));
      return { forEach: (f) => docs.forEach(f), docs: docs, size: docs.length, empty: !docs.length };
    }
  });
  const base = q(() => true);
  base.doc = (id) => ref(prefix + '/' + id);
  base.add = async (d) => { S.writes++; const id = 'auto' + (++S.seq); S.docs[prefix + '/' + id] = JSON.parse(JSON.stringify(d)); return ref(prefix + '/' + id); };
  return base;
}
FB.db = {
  collection: (c) => col(c),
  runTransaction: async (fn) => {
    const w = [];
    const tx = { get: async (r) => { S.reads++; return snap(r._p); }, set: (r, d) => { w.push([r._p, d]); } };
    const out = await fn(tx);
    w.forEach(([p, d]) => { S.writes++; S.docs[p] = JSON.parse(JSON.stringify(d)); });
    return out;
  }
};
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; } };

const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const LV = await import(U('lib/live-core.js'));
const LIVE_API = (await import(U('api/live.js'))).default;
const ADM_API = (await import(U('api/admin-account.js'))).default;

function mkRes() {
  const r = { code: 200, body: null, headers: {} };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.end = () => r; r.setHeader = (k, v) => { r.headers[k] = v; };
  return r;
}
async function call(api, body, tok, origin) {
  const res = mkRes();
  const req = { method: 'POST', headers: { origin: origin === undefined ? 'https://cosroad.com' : origin }, body: body };
  if (tok) req.headers.authorization = 'Bearer ' + tok;
  await api(req, res);
  return res;
}

const ORG = '_test', OFF = 'academy_other';
const M = [
  { id: 1, name: '가하은', carId: 'car1', days: [DAY], phone: '010-1111-0001', location: '정문', lat: 37.451, lon: 126.701 },
  { id: 2, name: '나도윤', carId: 'car1', days: [DAY], phone: '010-1111-0002', location: '후문', lat: 37.452, lon: 126.702 },
  { id: 3, name: '다가을', carId: 'car1', days: [DAY], phone: '010-1111-0003', location: '놀이터', lat: 37.453, lon: 126.703 },
  { id: 4, name: '라라라', carId: 'car2', days: [DAY], phone: '010-1111-0004', location: '먼곳', lat: 37.46, lon: 126.71 },
  { id: 5, name: '마마마', carId: 'car1', days: ['월'], phone: '010-1111-0005', location: '쉬는날', lat: 37.47, lon: 126.72 }
];
function seed(org) {
  reset();
  S.docs['users/OWNER'] = { orgId: org, bizType: 'academy', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['orgs/' + org + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + org + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }, { id: 'car2', name: '2호차', phone: '010-8888-0000' }]) };
  S.docs['orgs/' + org + '/data/orgDriver'] = { value: JSON.stringify({ name: '코스로드학원', bizType: 'academy', tel: '032-111-2222' }) };
  S.docs['orgs/' + org + '/drivers/drv_' + org + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/drv_' + org + '_car1'] = { role: 'driver', driverOrg: org, ownerUid: 'OWNER', carId: 'car1' };
  S.tokens.DRV = { uid: 'drv_' + org + '_car1', driver: true, org: org, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
}


const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const CORE = LF(fs.readFileSync(COS_ROOT + '/lib/live-core.js', 'utf8'));
const LIVESRC = LF(fs.readFileSync(COS_ROOT + '/api/live.js', 'utf8'));
const VIEW = LF(fs.readFileSync(COS_ROOT + '/share/view.js', 'utf8'));
const SVC = LF(fs.readFileSync(COS_ROOT + '/android/app/src/main/java/com/cosroad/app/LiveLocationService.kt', 'utf8'));
const MAIN = LF(fs.readFileSync(COS_ROOT + '/android/app/src/main/java/com/cosroad/app/MainActivity.kt', 'utf8'));
const STR = LF(fs.readFileSync(COS_ROOT + '/android/app/src/main/res/values/strings.xml', 'utf8'));
const PRIV = LF(fs.readFileSync(COS_ROOT + '/privacy.html', 'utf8'));
async function startRun(tok) {
  const r = await call(LIVE_API, { action: 'start', leg: 'drop' }, tok || 'DRV');
  return r.body;
}

/* ═══ ① 켜는 범위 — _test 만 ═══ */
console.log(NL + '════ ① 켜는 범위 — _test 만 · 다른 기관은 새 동작도 off');
{
  ck('서버 LIVE_ORGS = ["_test"]', JSON.stringify(LV.LIVE_ORGS), '["_test"]');
  ck('앱 LIVE_APP_ORGS = [\'_test\']', /^var LIVE_APP_ORGS = \['_test'\];$/m.test(APP), true);
  seed(OFF);
  const r0 = S.reads + S.writes;
  const p = await call(LIVE_API, { action: 'pause', org: OFF, carId: 'car1', key: 'k'.repeat(32), paused: true });
  ck('★ [목록 밖 pause] → off · 읽기·쓰기 0', p.body.why + '/' + (S.reads + S.writes - r0), 'off/0');
  const c = await call(LIVE_API, { action: 'consent', op: 'revoke' }, 'DRV');
  ck('  [목록 밖 consent(기사 토큰)] → off · 동의 칸 그대로', c.body.why + '/' + (S.docs['orgs/' + OFF + '/drivers/drv_' + OFF + '_car1'].liveConsentAt > 0), 'off/true');
  /* 앱: 다른 기관 머리줄 바이트 그대로 — ⚙ 는 LIVE_APP_ON 일 때만(템플릿 안 조건이 빈 글을 낸다) */
  ck('★ 앱 머리줄 ⚙ 는 위치 켜진 업체만(조건 안 · 꺼지면 빈 글)', /\$\{LIVE_APP_ON&&!\(typeof isDemoMode==='function'&&isDemoMode\(\)\)\?'[^']*id="tab-drvset"[^']*':''\}/.test(APP), true);
}

/* ═══ ② 잠시 멈춤 (제24조②) ═══ */
console.log(NL + '════ ② 잠시 멈춤 — 위치 0 · 보호자 화면 paused · 다시 켜기');
{
  seed(ORG);
  const st = await startRun();
  ck('운행 시작(동의 있음)', !!(st.ok && st.key), true);
  ck('★ 올리기 주기 알려 줌 = 5초', st.every, 5000);
  const key = st.key;
  const iv = await LV.issueView(FB, ORG, M[1], 'drop', { now: NOW });
  NOW += 6000;
  await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key, lat: 37.455, lon: 126.705, acc: 12 }, null, '');
  let v = (await call(LIVE_API, { action: 'view', t: iv.token })).body;
  ck('멈추기 전 — live · 차 위치 있음', v.state + '/' + !!v.car, 'live/true');
  const ps = await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key, paused: true }, null, '');
  ck('★ pause(앱 — Origin 없이) → ok · paused', ps.code + '/' + ps.body.ok + '/' + ps.body.paused, '200/true/true');
  const cl = S.docs['carLive/' + ORG + '_car1'];
  ck('★ 멈추면 서버 좌표를 지운다(lat·lon·acc·at)', [cl.lat, cl.lon, cl.acc, cl.at, cl.paused].join(','), ',,,0,true');
  v = (await call(LIVE_API, { action: 'view', t: iv.token })).body;
  ck('★ 보호자 view — paused · 차 위치 0', v.state + '/' + v.car, 'paused/null');
  ck('  paused 에도 번호·전화는 있다(번호만 · 위치 0)', [Array.isArray(v.stops), v.myN, typeof v.driverTel].join(','), 'true,2,string');
  NOW += 6000;
  const w0 = S.writes;
  const pu = await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key, lat: 37.456, lon: 126.706 }, null, '');
  ck('★ 멈춘 동안 push → 받되 적지 않음(쓰기 0 · 좌표 0)', pu.body.paused + '/' + (S.writes - w0) + '/' + S.docs['carLive/' + ORG + '_car1'].lat, 'true/0/null');
  const pr = await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key, paused: false }, null, '');
  ck('다시 켜기 → paused false', pr.body.paused, false);
  NOW += 6000;
  await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key, lat: 37.457, lon: 126.707, acc: 9 }, null, '');
  v = (await call(LIVE_API, { action: 'view', t: iv.token })).body;
  ck('다시 켠 뒤 다음 점부터 live', v.state + '/' + (v.car && v.car.lat), 'live/37.457');
  ck('  틀린 열쇠 pause → 403', (await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: 'x'.repeat(32), paused: true }, null, '')).code, 403);
  ck('  열쇠 꼴이 아니면 400', (await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: 'short', paused: true }, null, '')).code, 400);
  ck('  다른 출처(바깥 웹) → 403', (await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key, paused: true }, null, 'https://evil.example')).code, 403);
}

/* ═══ ③ 주기 — 5초 · 멈춰 있으면 30초 · 서버 문지기 4초 ═══ */
console.log(NL + '════ ③ 주기 5초 · 30초 · 문지기 4초');
{
  seed(ORG);
  const st = await startRun();
  const key = st.key;
  NOW += 5000;
  const a = await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key, lat: 37.4, lon: 126.6 }, null, '');
  NOW += 3000;
  const b = await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key, lat: 37.4001, lon: 126.6 }, null, '');
  NOW += 1500;
  const c = await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key, lat: 37.4002, lon: 126.6 }, null, '');
  ck('★ 첫 점 200 · 3초 뒤 429(4초 미만) · 4.5초 뒤 200(5초 주기 ±1초 받음)', [a.code, b.code, c.code].join(','), '200,429,200');
  ck('서버 숫자 — PUSH_MIN_MS 4000 · PUSH_EVERY 5000 · PUSH_STILL_MS 30000', [LV.PUSH_MIN_MS, LV.PUSH_EVERY, LV.PUSH_STILL_MS].join(','), '4000,5000,30000');
  ck('★ 앱 = 서버(5초 · 20m · 30초)', /^var LIVE_PUSH_MS = 5000, LIVE_STILL_M = 20, LIVE_FORCE_MS = 30000;$/m.test(APP), true);
  ck('★ 안드로이드 = 서버(PUSH_MS 5초 · FORCE_MS 30초 · STILL 20m)', /const val PUSH_MS = 5_000L/.test(SVC) && /const val FORCE_MS = 30_000L/.test(SVC) && /const val STILL_M = 20f/.test(SVC), true);
  /* 앱 livePos 셈을 그대로 돌린다 */
  const body = APP.slice(APP.indexOf('function livePos(pos){'), APP.indexOf('function liveEta(){'));
  const run = new Function('LIVE_PUSH_MS', 'LIVE_STILL_M', 'LIVE_FORCE_MS', 'liveDistM', 'liveApi', 'stopLive', 'state',
    'var _live = state.L; var Date = { now: function(){ return state.t; } };' + body + '; return livePos;');
  const dist = (p, q) => Math.hypot((q.lat - p.lat) * 111000, (q.lon - p.lon) * 88000);
  const state = { L: { org: ORG, carId: 'car1', key: 'k', last: null, paused: false }, t: 0, sent: [] };
  const api = (b) => { state.sent.push(state.t); return Promise.resolve({ code: 200 }); };
  const lp = run(5000, 20, 30000, dist, api, () => {}, state);
  const fix = (lat) => ({ coords: { latitude: lat, longitude: 126.6, accuracy: 10 } });
  /* 움직임: 1초마다 30m 씩 — 5초마다 올라감 */
  for (let i = 0; i <= 12; i++) { state.t = i * 1000; lp(fix(37.4 + i * 0.00027)); }
  ck('★ 움직일 때 5초마다(0·5·10초)', state.sent.join(','), '0,5000,10000');
  /* 멈춤: 같은 자리 — 30초에 한 번 */
  state.sent = []; state.L.last = null;
  for (let i = 0; i <= 65; i++) { state.t = 100000 + i * 1000; lp(fix(37.5)); }
  ck('★ 20m 안에 멈춰 있으면 30초마다(0·30·60초)', state.sent.map((x) => (x - 100000) / 1000).join(','), '0,30,60');
  state.sent = []; state.L.paused = true;
  for (let i = 0; i <= 10; i++) { state.t = 300000 + i * 1000; lp(fix(37.6 + i * 0.001)); }
  ck('★ 잠시 멈춤이면 0건', state.sent.length, 0);
  ck('★ 보호자 화면 — 차가 보일 때 5초 · 아니면 15초', /const TRACK_LIVE_EVERY = 5000;/.test(VIEW) && /_tk\.last\.state === 'live'\) \? TRACK_LIVE_EVERY : TRACK_EVERY/.test(VIEW) && /const TRACK_EVERY = 15000;/.test(VIEW), true);
}

/* ═══ ④ 동의 철회 · 다시 동의 (제24조①) ═══ */
console.log(NL + '════ ④ 동의 철회 · 다시 동의 · 기록');
{
  seed(ORG);
  const st = await startRun();
  const g = await call(LIVE_API, { action: 'consent', op: 'get' }, 'DRV');
  ck('get → 동의함', g.body.ok + '/' + g.body.consent, 'true/true');
  ck('  로그인 없으면 401', (await call(LIVE_API, { action: 'consent', op: 'get' })).code, 401);
  ck('  관리자(기사 아님) 토큰 → 401', (S.tokens.OWN = { uid: 'OWNER', org: ORG, firebase: { sign_in_provider: 'password' } }, (await call(LIVE_API, { action: 'consent', op: 'revoke' }, 'OWN')).code), 401);
  const rv = await call(LIVE_API, { action: 'consent', op: 'revoke' }, 'DRV');
  const dd = S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'];
  ck('★ 철회 → 동의 칸 0 · 철회 시각 · 응답 consent false', [dd.liveConsentAt, dd.liveConsentOffAt === NOW, rv.body.consent].join(','), '0,true,false');
  const cl = S.docs['carLive/' + ORG + '_car1'];
  ck('★ 철회하면 지금 운행이 닫힌다(좌표·열쇠 지움)', [cl.ended, cl.lat, cl.keyHash].join(','), 'true,,');
  const logs = Object.keys(S.docs).filter((p) => p.indexOf('liveConsentLog/') === 0).map((p) => S.docs[p]);
  ck('★ 기록 — grant(아님: 이미 있던 동의) 없이 revoke 1건 · 좌표 0 · 6개월', logs.map((x) => x.kind).join(',') + '/' + Object.keys(logs[0]).sort().join(',') + '/' + Math.round((logs[0].expireAt - logs[0].at) / 864e5), 'revoke/at,day,expireAt,kind,org,uid/183');
  const iv = await LV.issueView(FB, ORG, M[1], 'drop', { now: NOW });
  ck('★ 철회 뒤 그 차량 발급 → consent(위치 없는 판으로 떨어진다)', iv.ok + '/' + iv.why, 'false/consent');
  const s2 = await call(LIVE_API, { action: 'start', leg: 'drop' }, 'DRV');
  /* ★ 77-G3 이 바꿨다(77-G2 판단 ④ · 사장님 12-06 21:36): 철회한 사람은 **다시 묻지 않는다** → `revoked`(77-G2 판은 consent) */
  ck('  철회 뒤 운행 시작 → 다시 안 물음(revoked · 77-G3)', s2.body.why, 'revoked');
  const gr = await call(LIVE_API, { action: 'consent', op: 'grant' }, 'DRV');
  ck('★ 다시 동의 → consent true · 기록 grant', gr.body.consent + '/' + Object.keys(S.docs).filter((p) => p.indexOf('liveConsentLog/') === 0).map((p) => S.docs[p].kind).join(','), 'true/revoke,grant');
  ck('  다시 동의하면 발급 됨', (await LV.issueView(FB, ORG, M[1], 'drop', { now: NOW })).ok, true);
  ck('  알 수 없는 op → 400', (await call(LIVE_API, { action: 'consent', op: 'x' }, 'DRV')).code, 400);
  /* 처음 동의(start consent:true)도 기록 */
  seed(ORG);
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'].liveConsentAt = 0;
  await call(LIVE_API, { action: 'start', leg: 'drop', consent: true }, 'DRV');
  ck('  처음 동의(start)도 기록 grant', Object.keys(S.docs).filter((p) => p.indexOf('liveConsentLog/') === 0).map((p) => S.docs[p].kind).join(','), 'grant');
}

/* ═══ ⑤ 보존 6개월 · 지나면 청소 ═══ */
console.log(NL + '════ ⑤ 보존 — 확인자료·동의 기록 6개월 · 지난 것 청소(그 업체만)');
{
  seed(ORG);
  S.docs['liveProvideLog/old1'] = { org: ORG, expireAt: NOW - 1 };
  S.docs['liveProvideLog/new1'] = { org: ORG, expireAt: NOW + 864e5 };
  S.docs['liveConsentLog/old2'] = { org: ORG, expireAt: NOW - 1 };
  S.docs['liveConsentLog/new2'] = { org: ORG, expireAt: NOW + 864e5 };
  S.docs['liveConsentLog/other'] = { org: OFF, expireAt: NOW - 1 };
  await LV.cleanOrg(FB, ORG, NOW);
  ck('★ 지난 둘 지움 · 남은 것 그대로 · 남의 업체 안 건드림', ['liveProvideLog/old1', 'liveProvideLog/new1', 'liveConsentLog/old2', 'liveConsentLog/new2', 'liveConsentLog/other'].map((p) => !!S.docs[p]).join(','), 'false,true,false,true,true');
  ck('  보존 = 183일(6개월)', Math.round(LV.PROVIDE_KEEP_MS / 864e5), 183);
  /* ★ 90-O(v380): push 가 `const nx = Object.assign({}, r.c, { lat… })` → `tx.set(ref, nx)` 꼴이 됐다(다시 받기 셈 칸을 더하려고) — 여전히 덮어쓰기 한 문서 */
  ck('★ 위치 이력 0 — carLive 는 덮어쓰기 한 문서(set) · 운행 문서에 점 목록 칸 없음', (/tx\.set\(ref, Object\.assign\(\{\}, r\.c, \{ lat: Number\(b\.lat\)/.test(LIVESRC)
    || (/const nx = Object\.assign\(\{\}, r\.c, \{ lat: Number\(b\.lat\)/.test(LIVESRC) && /tx\.set\(ref, nx\);/.test(LIVESRC))) && !/arrayUnion|points|history/.test(LIVESRC + CORE), true);
}

/* ═══ ⑥ 빈 차량 — 마지막 완료 뒤 공유 끝 ═══ */
console.log(NL + '════ ⑥ 마지막 지점 완료 = 공유 끝(「🎉 모든 지점 완료」와 같은 판정)');
{
  const i = APP.indexOf("if(_live) setTimeout(function(){ stopLive('done'); }, 0);");
  const near = APP.slice(i, i + 400);
  ck('★ 모든 지점 완료 칸에서 stopLive(\'done\') — 같은 자리 한 벌', i > 0 && /🎉 모든 지점 완료!/.test(near), true);
  ck('  보호자 쪽 — 그 아이 완료면 done(위치 0)', /if \(v\.leg === 'drop' && String\(\(st\.dropDone \|\| \{\}\)\[mid\] \|\| ''\) === date\) \{ base\.state = 'done'/.test(CORE), true);
}

/* ═══ ⑦ 노선 선 · 번호만 · 부드러운 이동 ═══ */
console.log(NL + '════ ⑦ 보호자 화면 — 전체 노선 선 · 번호만 · 미끄러짐 · 방향');
{
  ck('★ 91-I 정정 2: 노선 점선 그리기 0 · 선 받기 전 「길을 불러오는 중」', !/strokeStyle: 'shortdash'/.test(VIEW) && /tk-roadnote/.test(VIEW), true);   /* 77-G2 약속(번호 차례 점선)을 사장님 12-18 12:15 결정으로 바꿈 */
  ck('  stops 칸은 그대로 n·lat·lon·done·me(이름·주소 0 — 77-G 묶음이 잰다)', /out\.push\(\{ n: n, lat: Number\(x\.lat\), lon: Number\(x\.lon\), done: done, me: x\.id === String\(mid\) \}\)/.test(CORE), true);
  ck('★ 미끄러짐 — 500m 넘으면 바로 · 동작 줄이기면 바로 · rAF', /const SNAP_M = 500;/.test(VIEW) && /prefers-reduced-motion: reduce/.test(VIEW) && /requestAnimationFrame\(step\)/.test(VIEW), true);
  ck('★ 방향 — 위아래 안 뒤집힘(동쪽이면 좌우 뒤집기)', /scaleX\(-1\) rotate\(/.test(VIEW), true);
  ck('  paused 상태 글 「잠시 위치를 볼 수 없어요」', /⏸ 잠시 위치를 볼 수 없어요/.test(VIEW), true);
}

/* ═══ ⑧ 앱·안드로이드·약관 ═══ */
console.log(NL + '════ ⑧ 앱 ⚙ 설정 · 안드로이드 알림줄 · 약관 칸');
{
  ck('★ 앱 ⚙ 설정 창 — 잠시 멈춤·다시 켜기·철회·다시 동의', /function openDrvSet\(\)/.test(APP) && /⏸ 위치 잠시 멈춤/.test(APP) && /▶ 위치 다시 켜기/.test(APP) && /위치 동의 철회/.test(APP) && /위치 공유에 다시 동의/.test(APP), true);
  ck('  창은 뒤로가기로 닫힌다(BACK_PANEL_IDS)', /'drv-set-modal'/.test(APP.slice(APP.indexOf('var BACK_PANEL_IDS'), APP.indexOf('var BACK_PANEL_SKIP'))), true);
  ck('★ 운행 화면(renderDrive)에 새 단추 0 — 멈춤·철회 단추는 renderDrive 밖', (() => { const a = APP.indexOf('function renderDrive(){'), b = APP.indexOf('\nfunction ', a + 20); const rd = APP.slice(a, b); return /livePause|liveConsentOp|openDrvSet/.test(rd); })(), false);
  ck('  머리줄 글(단추 아님) — 멈춤 중 「⏸ 위치 공유 잠시 멈춤」', /⏸ 위치 공유 잠시 멈춤 — (보호자|'\+escapeMasterHtml\(T\('학부모'\)\)\+') 화면에 위치가 안 보여요/.test(APP)   /* ★ 90-N: 「보호자」 → 업종 말(T('학부모')) */, true);
  ck('  머리줄은 운행 화면 맨 위(날씨 카드보다 앞)', APP.indexOf("html+=liveHeadHtml();") > 0 && APP.indexOf("html+=liveHeadHtml();") < APP.indexOf("html+=wxDrvCardHtml();"), true);
  ck('★ 안드로이드 알림줄 「📍 위치 공유 중 — 코스로드」 · 멈춤 글', /<string name="live_notice">📍 위치 공유 중 — 코스로드<\/string>/.test(STR) && /<string name="live_paused">⏸ 위치 공유 잠시 멈춤 — 코스로드<\/string>/.test(STR), true);
  ck('★ 알림줄 작업 단추(잠시 멈춤 / 다시 켜기) · 서비스가 위치 요청을 뗀다', /\.addAction\(Notification\.Action\.Builder/.test(SVC) && /ACT_PAUSE ->/.test(SVC) && /fused\.removeLocationUpdates\(callback\)/.test(SVC), true);
  ck('  알림줄로 멈추면 앱이 서버에 pause(웹이 부른 것은 웹이 이미 알림)', /if \(!fromWeb\) net\.execute/.test(SVC) && /put\("action", "pause"\)/.test(SVC), true);
  ck('  웹 다리 pauseLive · 웹에 paused/resumed 알림', /fun pauseLive\(on: Boolean\)/.test(MAIN) && /"paused", "resumed"/.test(MAIN) && /ev==='paused' \|\| ev==='resumed'/.test(APP), true);
  ck('★ 동의 문구(웹=앱 같은 뜻) — 잠시 멈춤·철회 자리·책임자', ['잠시 멈춤', '위치 동의 철회', '문준식 · 010-3660-3911'].every((w) => APP.slice(APP.indexOf('var LIVE_CONSENT_MSG'), APP.indexOf('var _live = null')).indexOf(w) >= 0 && STR.indexOf(w) >= 0), true);
  ck('★ 처리방침 8번 — 위치정보 관리책임자 문준식 · 010-3660-3911', /위치정보 관리책임자\(위치정보법\): 문준식 · 010-3660-3911/.test(PRIV), true);
  ck('  안드로이드 판 0.3', /versionCode = 3/.test(LF(String(cp.execSync('git -C ' + COS_ROOT + ' show ' + String(cp.execSync('git -C ' + COS_ROOT + ' log --format=%H -n 1 --grep="(v355)$"')).trim() + ':android/app/build.gradle.kts')))), true);   // 그 회차(v355)의 약속 — 90-Y2 가 0.35 로 올렸다
}

/* ═══ ⑨ 물류·택배 카드 — 켜진 기관만 완료만 ═══ */
console.log(NL + '════ ⑨ 물류·택배 카드 — 위치 켜진 기관은 납품·배송완료만');
{
  const a = APP.indexOf('function renderDrive(){'), b = APP.indexOf('\nfunction ', a + 20);
  const rd = APP.slice(a, b);
  ck('★ 📞·📞² — 학원·공공이거나 위치 꺼짐일 때만(`_acadPub||!LIVE_APP_ON`)', /s\.phone&&\(_acadPub\|\|!LIVE_APP_ON\)/.test(rd) && /s\.phone2&&\(_acadPub\|\|!LIVE_APP_ON\)/.test(rd), true);
  ck('  곧도착 — 물류·택배도 위치 켜지면 0(`!LIVE_APP_ON`)', /s\.phone&&!_done&&!_acadPub&&!LIVE_APP_ON\?/.test(rd), true);
  /* ★ 92-G: 💬 는 위치 꺼짐 + 연락처 있음일 때만 — `(LIVE_APP_ON||!memberHasContact(s))?` 도 같은 뜻으로 받는다 */
  ck('  💬(납품·배송 완료 알림톡) — 위치 켜지면 0', /\$\{\(?LIVE_APP_ON(\|\|!memberHasContact\(s\)\))?\?'':`<span onclick="event\.stopPropagation\(\);sendDeliveryDone/.test(rd), true);
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 firebase-admin — 실서비스 Firestore 0 · 바깥 통신 0 · 발송 0');
process.exit(fail ? 1 : 0);
