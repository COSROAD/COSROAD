/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR, join } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드77-C — 실시간 위치 **서버 쪽 더한 것**(꺼진 채)
   보는 것
     ① view B-2 + `driverTel` — 칸 전수 밖 0 · 상태 다섯(wait·live·done·ended·expired)별로 번호 칸 있음/없음
     ② 번호 출처 한 벌 — 차량 연락처 → 업체 전화 → 없음(단추 없음) · 다른 아이·다른 차량 번호 0
     ③ 등원 「끔」 판정 = 앱 `rideRollover` 와 같은 뜻(`lib/day-plan.js rideOffToday`) — offDay 오늘/어제 ·
        날짜 없는 옛 꺼짐(기준일 당일/다음 날) · 앱 소스의 상수·함수와 **맞댄다**
     ④ `rc-quick` optimize — 지점별 `stops`·`endSec`(공식 응답 꼴 흉내) · **로드잡이 받는 칸 그대로**
        (d5868d4 판과 같은 가짜 티맵 응답으로 `order·timeSec·distanceM` 바이트 같음 · 더한 칸만 다름)
     ⑤ 깃발 두 개가 같다 — 서버 `LIVE_ON` = 앱 `LIVE_APP_ON` = 거짓
   ★ 가짜 firebase-admin · 가짜 티맵(fetch) · 실서비스 Firestore 0 · 바깥 통신 0. */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 60)
    + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);

/* ── 가짜 firebase-admin ─────────────────────────────────────────────── */
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db;'
};
registerHooks({
  resolve(spec, ctx, next) {
    if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true };
    return next(spec, ctx);
  }
});
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';

let NOW = Date.UTC(2026, 10, 30, 6, 0, 0);          /* 2026-11-30 15:00 KST · 월요일 */
Date.now = () => NOW;

/* 가짜 Firestore — 경로 글자로 문서를 둔다 · 읽기·쓰기·지우기를 센다 */
const S = { docs: {}, reads: 0, writes: 0, deletes: 0, tokens: {}, logs: [] };
function reset() { S.docs = {}; S.reads = 0; S.writes = 0; S.deletes = 0; }
function snap(path) {
  const id = path.slice(path.lastIndexOf('/') + 1);
  const has = Object.prototype.hasOwnProperty.call(S.docs, path);
  return { exists: has, id: id, data: () => (has ? JSON.parse(JSON.stringify(S.docs[path])) : undefined), ref: ref(path) };
}
function ref(path) {
  return {
    _p: path, id: path.slice(path.lastIndexOf('/') + 1),
    get: async () => { S.reads++; return snap(path); },
    set: async (d, opt) => { S.writes++; S.docs[path] = (opt && opt.merge) ? Object.assign({}, S.docs[path] || {}, d) : JSON.parse(JSON.stringify(d)); },
    delete: async () => { S.deletes++; delete S.docs[path]; },
    collection: (c) => col(path + '/' + c)
  };
}
function col(prefix) {
  const list = (pred) => ({
    get: async () => {
      const rows = Object.keys(S.docs).filter((p) => p.indexOf(prefix + '/') === 0
        && p.slice(prefix.length + 1).indexOf('/') < 0 && pred(S.docs[p]));
      S.reads += Math.max(1, rows.length);
      return { forEach: (f) => rows.forEach((p) => f(snap(p))), size: rows.length };
    }
  });
  return {
    doc: (id) => ref(prefix + '/' + id),
    where: (f, op, v) => list((d) => d && d[f] === v),
    limit: () => list(() => true)
  };
}
FB.db = {
  collection: (c) => col(c),
  runTransaction: async (fn) => {
    const w = [];
    const tx = { get: async (r) => { S.reads++; return snap(r._p); },
                 set: (r, d) => { w.push([r._p, d]); } };
    const out = await fn(tx);
    w.forEach(([p, d]) => { S.writes++; S.docs[p] = JSON.parse(JSON.stringify(d)); });
    return out;
  }
};
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; } };
const realLog = console.log;

/* ── 깃발을 켠 사본 만들기(임시 폴더 · 저장소는 안 건드린다) ───────────── */
const TMP = fs.mkdtempSync(join(os.tmpdir(), 'live77c-'));
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const CORE_SRC = LF(fs.readFileSync(COS_ROOT + '/lib/live-core.js', 'utf8'));
const API_SRC = LF(fs.readFileSync(COS_ROOT + '/api/live.js', 'utf8'));
const coreOn = CORE_SRC.replace('export const LIVE_ON = false;', 'export const LIVE_ON = true;').replace("export const LIVE_ORGS = ['_test'];", "export const LIVE_ORGS = ['*'];")   /* ★ 77-G: 기관 목록 — 켠 판 = 전체 */
  .replace("from './period.js'", "from '" + U('lib/period.js') + "'")
  .replace("from './day-plan.js'", "from '" + U('lib/day-plan.js') + "'");
fs.writeFileSync(join(TMP, 'core.mjs'), coreOn);
const apiOn = API_SRC.replace("from '../lib/live-core.js'", "from '" + pathToFileURL(join(TMP, 'core.mjs')).href + "'")
  .replace("from '../lib/send-guard.js'", "from '" + U('lib/send-guard.js') + "'")
  .replace("from '../lib/rate-limit.js'", "from '" + U('lib/rate-limit.js') + "'")
  .replace("from '../lib/live-reroute.js'", "from '" + U('lib/live-reroute.js') + "'")   /* ★ 90-O: 도로 선 다시 받기 한 벌(없는 판에서는 바꿀 글이 없다) */
  .replace("from '../lib/depart-core.js'", "from '" + U('lib/depart-core.js') + "'");   /* ★ 90-P: 출발 알림 보내기 한 벌 */
fs.writeFileSync(join(TMP, 'api.mjs'), apiOn);

const OFF_API = (await import(U('api/live.js'))).default;
const OFF_CORE = await import(U('lib/live-core.js'));
const LV = await import(pathToFileURL(join(TMP, 'core.mjs')).href);
const API = (await import(pathToFileURL(join(TMP, 'api.mjs')).href)).default;

/* 요청·응답 */
function rq(body, tok, origin) {
  return { method: 'POST', body: body,
    headers: Object.assign(origin === null ? {} : { origin: origin || 'https://cosroad.com' },
      tok ? { authorization: 'Bearer ' + tok } : {}, { 'x-forwarded-for': '1.2.3.4' }),
    socket: {} };
}
function rs() {
  const r = { code: 0, body: null, h: {} };
  r.setHeader = (k, v) => { r.h[k.toLowerCase()] = v; };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.end = () => r;
  return r;
}
async function call(body, tok, origin, fn) {
  const r = rs();
  const logs = [];
  console.log = (...a) => logs.push(a.map(String).join(' '));
  try { await (fn || API)(rq(body, tok, origin), r); } finally { console.log = realLog; }
  S.logs.push(...logs);
  return r;
}

/* ── 씨앗 — 업체 A(학원) · 업체 B · 기간 끝 업체 C ────────────────────── */
const ORG = 'academy_acme', ORG_B = 'academy_beta', ORG_X = 'academy_dead';
const DAY = 86400000;
const M = [
  { id: 1, name: '가하은', carId: 'car1', phone: '01011112222', lat: 37.45, lon: 126.70, location: '인천 1' },
  { id: 2, name: '나도윤', carId: 'car1', phone: '01033334444', lat: 37.46, lon: 126.71, location: '인천 2' },
  /* 월요일만 하원차 car2 · 하차 장소 다름 */
  { id: 3, name: '다가을', carId: 'car1', phone: '01055556666', lat: 37.47, lon: 126.72, location: '인천 3',
    byDay: { '월': { carIdDrop: 'car2', dropLoc: '피아노학원', dropLat: 37.48, dropLon: 126.73 } } },
  { id: 4, name: '라좌표', carId: 'car1', phone: '01077778888', location: '좌표 없음' }
];
function seed() {
  reset();
  const put = (p, d) => { S.docs[p] = d; };
  put('users/OWNER', { orgId: ORG, bizType: 'academy', approved: true, withdrawn: false, paidUntil: NOW + 30 * DAY });
  put('users/OWNER_B', { orgId: ORG_B, bizType: 'academy', approved: true, withdrawn: false, paidUntil: NOW + 30 * DAY });
  put('users/OWNER_X', { orgId: ORG_X, bizType: 'academy', approved: true, withdrawn: false, paidUntil: NOW - DAY });
  put('users/drv_' + ORG + '_car1', { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' });
  put('users/drv_' + ORG + '_car2', { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car2' });
  put('users/drv_' + ORG_X + '_car1', { role: 'driver', driverOrg: ORG_X, ownerUid: 'OWNER_X', carId: 'car1' });
  put('users/hlp_' + ORG + '_st1', { role: 'helper', driverOrg: ORG, ownerUid: 'OWNER', staffId: 'st1' });
  put('users/hlp_' + ORG + '_st2', { role: 'helper', driverOrg: ORG, ownerUid: 'OWNER', staffId: 'st2' });
  put('orgs/' + ORG + '/drivers/drv_' + ORG + '_car1', { carId: 'car1', ownerUid: 'OWNER' });
  put('orgs/' + ORG + '/drivers/drv_' + ORG + '_car2', { carId: 'car2', ownerUid: 'OWNER' });
  put('orgs/' + ORG + '/drivers/hlp_' + ORG + '_st1', { role: 'helper', staffId: 'st1', carId: 'car2', ownerUid: 'OWNER' });
  put('orgs/' + ORG + '/drivers/hlp_' + ORG + '_st2', { role: 'helper', staffId: 'st2', carId: '', ownerUid: 'OWNER' });
  put('orgs/' + ORG_X + '/drivers/drv_' + ORG_X + '_car1', { carId: 'car1', ownerUid: 'OWNER_X' });
  put('orgs/' + ORG + '/data/members', { value: JSON.stringify(M) });
  put('orgs/' + ORG + '/data/cars', { value: JSON.stringify([{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }]) });
  put('orgs/' + ORG + '/data/orgDriver', { value: JSON.stringify({ name: '코스로드학원', bizType: 'academy' }) });
  S.tokens = {
    DRV1: { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } },
    DRV2: { uid: 'drv_' + ORG + '_car2', driver: true, org: ORG, carId: 'car2', firebase: { sign_in_provider: 'custom' } },
    DRVX: { uid: 'drv_' + ORG_X + '_car1', driver: true, org: ORG_X, carId: 'car1', firebase: { sign_in_provider: 'custom' } },
    HLP1: { uid: 'hlp_' + ORG + '_st1', helper: true, org: ORG, staffId: 'st1', firebase: { sign_in_provider: 'custom' } },
    HLP2: { uid: 'hlp_' + ORG + '_st2', helper: true, org: ORG, staffId: 'st2', firebase: { sign_in_provider: 'custom' } },
    OWN: { uid: 'OWNER', firebase: { sign_in_provider: 'password' } },
    OWNB: { uid: 'OWNER_B', firebase: { sign_in_provider: 'password' } },
    ANON: { uid: 'anon1', firebase: { sign_in_provider: 'anonymous' } }
  };
}
const consent = (uid) => { S.docs['orgs/' + ORG + '/drivers/' + uid].liveConsentAt = NOW; };
const runDoc = (org, car) => S.docs['carLive/' + org + '_' + car];

/* ════════════════════════════════════════════════════════════════════ */
import vm from 'vm';
const KEYS_BASE = 'car,doneAt,eta,leg,name,ok,orgName,carName,place,state';
/* ★ 90-L(v377): view 에 minLeft·route·startLabel 세 칸을 더했다(안심공유 꼴) — 이 묶음은 77-C 의 B-2 칸 약속이라 그 셋은 빼고 센다 */
const keysOf = (o) => Object.keys(o || {}).filter((k) => ['minLeft', 'route', 'startLabel'].indexOf(k) < 0).sort().join(',');
/* ★ 77-C2: B-2 에 `biz` 한 칸 — wait·live·done·ended 에 있고 **expired 에는 없다** */
/* ★ 77-G: wait·live 에는 경유 지점 칸 넷(stops·myN·total·ahead)이 더 붙는다 — 이름·주소·아이디 0 은 live77g 가 잰다 */
const withTel = KEYS_BASE.split(',').concat(['driverTel', 'biz', 'stops', 'myN', 'total', 'ahead']).sort().join(',');
const noTel = KEYS_BASE.split(',').concat(['biz']).sort().join(',');
const expKeys = KEYS_BASE.split(',').sort().join(',');
function seedTel(carPhone, orgTel) {
  seed();
  S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: carPhone }, { id: 'car2', name: '2호차', phone: '010-9999-0000' }]) };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '코스로드학원', bizType: 'academy', tel: orgTel }) };
}
const csPut = (car, st) => { S.docs['orgs/' + ORG + '/carState/' + car] = { value: JSON.stringify(st) }; };
const TD = () => LV.kstDateStr(NOW);

console.log(NL + '════ ① view — B-2 + driverTel · 상태 다섯별 번호 칸');
{
  seedTel('010-1234-5678', '032-111-2222'); consent('drv_' + ORG + '_car1');
  const iv = await LV.issueView(FB, ORG, M[0], 'drop');
  ck('발급 — 토큰 문서에 번호 한 칸(차량 연락처)', S.docs['liveView/' + iv.token].driverTel, '010-1234-5678');
  let v = await call({ action: 'view', t: iv.token });
  ck('wait — 칸 = B-2 + driverTel', keysOf(v.body), withTel);
  ck('  wait — 번호 = 그 차량 기사', v.body.state + '/' + v.body.driverTel, 'wait/010-1234-5678');
  const st = (await call({ action: 'start', leg: 'drop', eta: { 1: '15:20' } }, 'DRV1')).body;
  NOW += 10000;
  await call({ action: 'push', org: ORG, carId: 'car1', key: st.key, lat: 37.455, lon: 126.705 });
  v = await call({ action: 'view', t: iv.token });
  ck('live — 칸 = B-2 + driverTel', keysOf(Object.fromEntries(Object.entries(v.body).filter(([k]) => k !== 'kmLeft' && k !== 'kmRoad'))), withTel);   /* ★ 90-V2: live 에 「약 ○km」 두 칸(kmLeft·kmRoad)이 더해졌다 — 그 둘 빼고 같은 칸 */
  ck('  live — 번호', v.body.state + '/' + v.body.driverTel, 'live/010-1234-5678');
  ck('★★ 다른 차량(car2) 번호 0', /9999/.test(JSON.stringify(v.body)), false);
  /* done */
  csPut('car1', { dropDone: { 1: TD() } });
  v = await call({ action: 'view', t: iv.token });
  ck('★ done — 번호 칸 **없음**(칸 = B-2)', v.body.state + ' ' + keysOf(v.body), 'done ' + noTel);
  /* ended — 운행 닫음 */
  csPut('car1', {});
  await call({ action: 'stop', org: ORG, carId: 'car1', key: st.key });
  v = await call({ action: 'view', t: iv.token });
  ck('★ ended — 번호 칸 없음', v.body.state + ' ' + keysOf(v.body), 'ended ' + noTel);
  /* expired */
  v = await call({ action: 'view', t: 'A'.repeat(22) });
  ck('★ expired — 번호 칸·biz 칸 없음(있는지 새지 않게)', v.body.state + ' ' + keysOf(v.body), 'expired ' + expKeys);
  NOW = Date.UTC(2026, 10, 30, 6, 0, 0);
}

console.log(NL + '════ ①-2 (77-C2) biz 칸 — 발급 때 토큰 문서에 · 업종 넷');
{
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    seedTel('010-1234-5678', '');
    S.docs['users/OWNER'].bizType = biz;
    S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '코스로드', bizType: biz }) };
    consent('drv_' + ORG + '_car1');
    const leg = (biz === 'logistics' || biz === 'delivery') ? 'depart' : 'drop';
    const iv = await LV.issueView(FB, ORG, M[0], leg);
    const r0 = S.reads;
    const v = await call({ action: 'view', t: iv.token });
    ck('[' + biz + '] 토큰 문서 biz · 응답 biz · 다리', S.docs['liveView/' + iv.token].biz + '/' + v.body.biz + '/' + v.body.leg, biz + '/' + biz + '/' + leg);
    ck('  보기 한 번 읽기 수 그대로(biz 때문에 더 읽지 않음)', S.reads - r0 <= 4, true);
  }
  /* 옛 토큰(77-C 발급 · biz 칸 없음) → 빈 글자 */
  seedTel('010-1234-5678', ''); consent('drv_' + ORG + '_car1');
  const iv = await LV.issueView(FB, ORG, M[0], 'drop');
  delete S.docs['liveView/' + iv.token].biz;
  const v = await call({ action: 'view', t: iv.token });
  ck('옛 토큰(biz 없음) → 빈 글자 · 칸은 있다', JSON.stringify(v.body.biz), '""');
  /* 카카오 키 — index.html 과 share/view.js 가 같은 값(값은 출력하지 않는다) */
  const APPS = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
  const VIEW = LF(fs.readFileSync(COS_ROOT + '/share/view.js', 'utf8'));
  const ka = (APPS.match(/^var KAKAO_JS_KEY\s*=\s*'([0-9a-f]{32})'/m) || [])[1] || '';
  const kv = (VIEW.match(/^const KAKAO_MAP_KEY = '([0-9a-f]{32})'/m) || [])[1] || '';
  ck('★ 카카오 JS 키 — index.html = share/view.js (같은 값 · 값 출력 0)', !!ka && ka === kv, true);
  const others = ['s.html', 'notice.html', 'invoice.html', 'payslip.html', 'track.html', 'home.html'].filter((f) => ka && LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')).indexOf(ka) >= 0);
  ck('  그 밖의 파일(입구 넷·위치 화면·홈페이지)에는 키 0', others.join(',') || '없음', '없음');
  const apiHas = fs.readdirSync(COS_ROOT + '/api').concat(fs.readdirSync(COS_ROOT + '/lib').map((x) => '../lib/' + x)).filter((f) => /\.js$/.test(f) && ka && fs.readFileSync(COS_ROOT + '/api/' + f, 'utf8').indexOf(ka) >= 0);
  ck('  서버(api·lib)에도 키 0', apiHas.join(',') || '없음', '없음');
}

console.log(NL + '════ ② 번호 출처 한 벌 — 차량 연락처 → 업체 전화 → 없음');
{
  ck('telOf 차량 있음', LV.telOf('010-1234-5678', '032-111-2222'), '010-1234-5678');
  ck('telOf 차량 없음 → 업체 전화', LV.telOf('', '032-111-2222'), '032-111-2222');
  ck('telOf 둘 다 없음 → 빈 값', LV.telOf('', ''), '');
  ck('telOf 숫자 아닌 글자 버림', LV.telOf('010 1234 5678<script>', ''), '01012345678');
  ck('telOf 너무 짧으면 번호 아님', LV.telOf('1234', '12'), '');
  seedTel('', '032-111-2222'); consent('drv_' + ORG + '_car1');
  let iv = await LV.issueView(FB, ORG, M[1], 'drop');
  let v = await call({ action: 'view', t: iv.token });
  ck('차량 연락처 비면 → 업체 전화', v.body.driverTel, '032-111-2222');
  seedTel('', ''); consent('drv_' + ORG + '_car1');
  iv = await LV.issueView(FB, ORG, M[1], 'drop');
  v = await call({ action: 'view', t: iv.token });
  ck('둘 다 없으면 → 빈 값(화면 단추 없음) · 칸은 있다', JSON.stringify(v.body.driverTel) + ' ' + keysOf(v.body), '"" ' + withTel);
}

console.log(NL + '════ ③ 등원 「끔」 = 앱 rideRollover 와 같은 뜻');
{
  const DP = await import(U('lib/day-plan.js'));
  const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
  const sinceApp = (APP.match(/^const ROLLOVER_SINCE = '(\d{4}-\d{2}-\d{2})';$/m) || [])[1];
  ck('★ 기준일 상수 — 앱 = 서버', sinceApp + ' = ' + DP.ROLLOVER_SINCE, DP.ROLLOVER_SINCE + ' = ' + DP.ROLLOVER_SINCE);
  /* 앱의 rideRollover 를 떠서 같은 표로 돌린다 */
  const a = APP.indexOf('function rideRollover(list){');
  const b = APP.indexOf('\n}\n', a);
  const fnSrc = APP.slice(a, b + 2);
  const cases = [];
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    for (const today of ['2026-12-01', '2026-12-02']) {
      for (const cell of [{ on: true }, { on: false }, { on: false, offDay: today }, { on: false, offDay: '2026-11-30' },
                          { offOn: false }, { offOn: false, offOnDay: today }, { offOn: false, offOnDay: '2026-11-30' }]) {
        cases.push({ biz, today, cell });
      }
    }
  }
  let same = 0, diff = [];
  for (const c of cases) {
    const ctx = { ROLLOVER_SINCE: sinceApp, todayStr: () => c.today, getBizType: () => c.biz };
    vm.createContext(ctx);
    vm.runInContext('const ROLLOVER_SINCE=' + JSON.stringify(sinceApp) + ';' + fnSrc, ctx);
    const m = Object.assign({ on: true, offOn: true }, JSON.parse(JSON.stringify(c.cell)));
    ctx.__m = [m]; vm.runInContext('rideRollover(__m)', ctx);
    const appOffOn = m.on === false, appOffOff = m.offOn === false;
    const srvOn = DP.rideOffToday(Object.assign({ on: true }, c.cell), 'on', c.today, c.biz);
    const srvOff = DP.rideOffToday(Object.assign({ offOn: true }, c.cell), 'offOn', c.today, c.biz);
    if (appOffOn === srvOn && appOffOff === srvOff) same++; else diff.push(JSON.stringify(c) + ' app ' + appOffOn + '/' + appOffOff + ' srv ' + srvOn + '/' + srvOff);
  }
  ck('★★ 앱 rideRollover ↔ 서버 rideOffToday — ' + cases.length + '칸 같음', diff.join(' | ') || same, cases.length);
  /* view — 어제 끈 것은 ended 아님 · 오늘 끈 것은 ended */
  NOW = Date.UTC(2026, 11, 2, 1, 0, 0);                              /* 2026-12-02 10:00 KST · 수 */
  seedTel('010-1234-5678', ''); consent('drv_' + ORG + '_car1');
  const iv = await LV.issueView(FB, ORG, M[1], 'pick');
  const d = TD(), y = '2026-12-01';
  const look = async (cell) => { csPut('car1', { ride: { 2: cell } }); return (await call({ action: 'view', t: iv.token })).body.state; };
  ck('오늘 끈 것(offDay 오늘) → ended', await look({ on: false, offDay: d }), 'ended');
  ck('★ 어제 끈 것(offDay 어제) → wait(풀림)', await look({ on: false, offDay: y }), 'wait');
  ck('★ 날짜 없는 옛 꺼짐 · 기준일 다음 날 → wait(풀림)', await look({ on: false }), 'wait');
  ck('켜짐 → wait', await look({ on: true }), 'wait');
  NOW = Date.UTC(2026, 11, 1, 1, 0, 0);                              /* 기준일 당일 */
  const iv2 = await LV.issueView(FB, ORG, M[1], 'pick');
  csPut('car1', { ride: { 2: { on: false } } });
  ck('★ 날짜 없는 옛 꺼짐 · 기준일 당일 → ended(그대로)', (await call({ action: 'view', t: iv2.token })).body.state, 'ended');
  NOW = Date.UTC(2026, 10, 30, 6, 0, 0);
}

console.log(NL + '════ ④ rc-quick optimize — 지점별 시간 · 로드잡 칸 그대로');
{
  process.env.RC_TMAP_KEY = 'x';
  const NEW_RQ = (await import(U('api/rc-quick.js') + '?v=new')).default;
  const OLD_SRC = LF(cp.execSync('git -C ' + COS_ROOT + ' show d5868d4:api/rc-quick.js', { maxBuffer: 1 << 26 }).toString())
    .replace("from '../lib/rate-limit.js'", "from '" + U('lib/rate-limit.js') + "'");
  fs.writeFileSync(join(TMP, 'rq_old.mjs'), OLD_SRC);
  const OLD_RQ = (await import(pathToFileURL(join(TMP, 'rq_old.mjs')).href)).default;
  /* 서버가 만드는 startTime(KST yyyyMMddHHmm) — 그 + 초 로 가짜 도착 시각을 만든다 */
  const k = new Date(NOW + 9 * 3600 * 1000);
  const p2 = (n) => (n < 10 ? '0' : '') + n;
  const st = '' + k.getUTCFullYear() + p2(k.getUTCMonth() + 1) + p2(k.getUTCDate()) + p2(k.getUTCHours()) + p2(k.getUTCMinutes());
  const t0 = Date.UTC(+st.slice(0, 4), +st.slice(4, 6) - 1, +st.slice(6, 8), +st.slice(8, 10), +st.slice(10, 12), 0);
  const at = (sec) => { const d = new Date(t0 + sec * 1000); return '' + d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + p2(d.getUTCSeconds()); };
  /* 공식 응답 꼴(속성 이름·값 꼴 그대로) — 방문 순서 3 → 1 → 2 → 도착 · 지점마다 600초 머묾(우리가 보낸 viaTime) */
  const pt = (idx, id, type, sec, dl) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [126.7, 37.4] },
    properties: { index: String(idx), viaPointId: id, viaPointName: '[0] x', arriveTime: at(sec), completeTime: at(sec + (dl || 0)),
      distance: '100', deliveryTime: String(dl || 0), waitTime: '0', pointType: type } });
  const TMAP_REPLY = { type: 'FeatureCollection', properties: { totalDistance: '6230', totalTime: '1140', totalFare: '0' },
    features: [pt(0, '', 'S', 0), pt(1, '3', 'B1', 300, 600), { type: 'Feature', geometry: { type: 'LineString', coordinates: [] }, properties: { index: 2 } },
               pt(3, '1', 'B2', 1140, 600), pt(4, '2', 'B3', 1920, 600), pt(5, '', 'E', 2940)] };
  const realFetch = globalThis.fetch;
  let hits = 0;
  globalThis.fetch = async (u) => { hits++; return { ok: true, status: 200, text: async () => JSON.stringify(TMAP_REPLY), json: async () => TMAP_REPLY }; };
  const body = { action: 'optimize', sx: 126.65, sy: 37.44, sname: 'A', ex: 126.8, ey: 37.5, ename: 'far',
                 vias: [{ name: 'v1', lat: 37.41, lon: 126.66 }, { name: 'v2', lat: 37.42, lon: 126.67 }, { name: 'v3', lat: 37.43, lon: 126.68 }] };
  seed();
  const rn = await call(body, null, 'https://cosroad.com', NEW_RQ);
  const ro = await call(body, null, 'https://cosroad.com', OLD_RQ);
  globalThis.fetch = realFetch;
  ck('티맵 흉내 응답 두 번(새·옛) — 진짜 호출 0', hits, 2);
  ck('★ stops — 방문 순서 · 앞 지점 머문 시간 뺀 주행 초', JSON.stringify(rn.body.stops), '[{"i":2,"sec":300},{"i":0,"sec":540},{"i":1,"sec":720}]');
  ck('★ endSec — 도착지까지 주행 초', rn.body.endSec, 1140);
  const pick = (b) => JSON.stringify({ ok: b.ok, order: b.order, timeSec: b.timeSec, distanceM: b.distanceM });
  ck('★★ 로드잡이 받는 칸(ok·order·timeSec·distanceM) — 옛 판과 바이트 같음', pick(rn.body) === pick(ro.body), true);
  ck('  옛 판 칸 전부가 새 판에 그대로', Object.keys(ro.body).every((x) => JSON.stringify(ro.body[x]) === JSON.stringify(rn.body[x])), true);
  ck('  더한 칸은 둘뿐(stops·endSec)', Object.keys(rn.body).filter((x) => !(x in ro.body)).sort().join(','), 'endSec,stops');
  /* 도착 시각을 못 읽으면 그 지점은 안 넣는다 */
  const bad = JSON.parse(JSON.stringify(TMAP_REPLY)); bad.features.forEach((f) => { if (f.properties) f.properties.arriveTime = ''; });
  globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => JSON.stringify(bad) });
  const rb = await call(body, null, 'https://cosroad.com', NEW_RQ);
  globalThis.fetch = realFetch;
  ck('시각 없는 응답 → stops [] · endSec null (앱은 「도착 예정 정보 없음」)', JSON.stringify(rb.body.stops) + ' ' + rb.body.endSec + ' / order ' + JSON.stringify(rb.body.order), '[] null / order [2,0,1]');
}

console.log(NL + '════ ⑤ 깃발 두 개가 같다(꺼짐)');
{
  const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
  /* ★ 77-G: 깃발이 **기관 목록**이 되었다 — 저장소 판은 `['_test']`(1단계) · 둘이 같은지는 글자 그대로 맞댄다 */
  ck('서버 LIVE_ORGS', JSON.stringify(OFF_CORE.LIVE_ORGS), '["_test"]');
  ck('앱 LIVE_APP_ORGS (소스 글자 그대로)', /^var LIVE_APP_ORGS = \['_test'\];$/m.test(APP), true);
  ck('★ 둘이 같다', JSON.stringify(OFF_CORE.LIVE_ORGS) === JSON.stringify(((APP.match(/^var LIVE_APP_ORGS = (\[[^\]]*\]);$/m) || [])[1] || '').replace(/'/g, '"') ? JSON.parse(((APP.match(/^var LIVE_APP_ORGS = (\[[^\]]*\]);$/m) || [])[1] || '[]').replace(/'/g, '"')) : null), true);
  /* ★ 77-G: 기관 목록 — view 는 보기 문서를 읽어야 기관을 안다 · 없는 토큰은 「만료」(있는데 그 기관이 꺼졌으면 off — live77g) */
  ck('저장소 api/live.js — 없는 토큰 view 는 만료', (await call({ action: 'view', t: 'A'.repeat(22) }, null, undefined, OFF_API)).body.state, 'expired');
  const files = fs.readdirSync(COS_ROOT + '/api').filter((f) => /\.js$/.test(f) && f !== 'weather.js' && f !== 'client-log.js'); /* 90-B(v363)가 더한 오류 모으기 창구도 뺀다 — 그 회차 묶음(clog90b)이 14를 잰다 */ /* 86-C(v352)가 더한 날씨 창구는 뺀다 — 그 회차 묶음(weather86c)이 13을 잰다 */
  ck('api/ 함수 수 12 그대로', files.length, 12);
  const rules = LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8'));
  ck('규칙에 carLive·liveView·departSent 글자 0', /carLive|liveView|departSent/.test(rules), false);
  /* ★ 77-C 회차 약속 — 그 회차 커밋(제목이 「(v337)」로 끝남)까지 규칙 0줄. 작업트리로 재면 뒷 회차(88-A sysHealth)에 거짓으로 깨진다 */
  const ref337 = ((cp.execSync('git -C ' + COS_ROOT + ' log --format=%H%x09%s').toString().split(NL).find((l) => /\(v337\)$/.test(l)) || '').split(String.fromCharCode(9))[0]) || 'HEAD';
  const range = cp.execSync('git -C ' + COS_ROOT + ' diff --name-only d5868d4 ' + ref337 + ' -- firestore.rules storage.rules').toString().trim();
  ck('★ 규칙 0줄(d5868d4 와 차이 0)', range, '');
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 firebase-admin·가짜 티맵 — 실서비스 Firestore 0 · 바깥 통신 0 · 깃발 켠 판은 임시 사본');
process.exit(fail ? 1 : 0);
