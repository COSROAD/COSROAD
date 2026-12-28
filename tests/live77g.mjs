/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드77-G — 실시간 위치 켜기(`_test` 먼저) · 서버 쪽
   ① 깃발 = 기관 목록 — 서버 `LIVE_ORGS` = 앱 `LIVE_APP_ORGS` = ['_test'] · 목록 밖 기관은 다섯 동작 off(본문 기관은 읽기 0)
   ② 위치 화면 경유 번호 — view 에 stops[{n,lat,lon,done,me}]·myN·total·ahead · 이름·주소·아이디 0 · 최적화(도착 예정) 차례 · 끝나면 ahead 줄어듦
   ③ 이용·제공사실 확인자료(위치정보법 제16조②) — 좌표 0 · 받는 번호 끝 4자리 · 보존 끝(6개월) · 지난 것은 청소 ·
      기사에게 알림(제19조③) `provided` — 기사·도우미만 · 자기 차량 · 오늘
   ④ 로그인·출퇴근 좌표 없앰 — 서버가 좌표를 받지도 적지도 않음(소스) · 관리자 「최근 로그인」에 좌표 0
   ⑤ 옛 좌표 지우기 `purgeLoginLoc` — **77-G3 에 동작째 지웠다**(사장님 12-06 22:22 한 번 실행 · cleared 153 → found 0)
      → 지금 약속: 그 이름은 **400 「알 수 없는 요청이에요」** · 마스터가 run 을 줘도 문서 바뀜 0
   ★ 가짜 firebase-admin · 실서비스 Firestore 0 · 바깥 통신 0 · 발송 0. */
import fs from 'fs';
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

/* ═══ ① 깃발 = 기관 목록 ═══ */
console.log(NL + '════ ① 깃발 = 기관 목록');
{
  const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
  const appOrgs = JSON.parse(((/^var LIVE_APP_ORGS = (\[[^\]]*\]);$/m.exec(APP) || [])[1] || 'null').replace(/'/g, '"'));
  ck('서버 LIVE_ORGS = ["_test"] (1단계)', JSON.stringify(LV.LIVE_ORGS), '["_test"]');
  ck('★ 앱 LIVE_APP_ORGS 와 같은 값', JSON.stringify(appOrgs) === JSON.stringify(LV.LIVE_ORGS), true);
  ck('liveOnFor — _test 켜짐 · 다른 기관 꺼짐 · 빈 값 꺼짐', [LV.liveOnFor('_test'), LV.liveOnFor(OFF), LV.liveOnFor('')].join(','), 'true,false,false');
  ck('앱 — 지금 업체로 판정하는 한 벌(liveAppOn · getFbOrgId)', /function liveAppOn\(\)\{[\s\S]{0,200}getFbOrgId\(\)/.test(APP), true);
  seed(OFF);
  const r0 = S.reads + S.writes;
  for (const a of ['push', 'eta', 'stop']) {
    const r = await call(LIVE_API, { action: a, org: OFF, carId: 'car1', key: 'k'.repeat(32), lat: 37.4, lon: 126.6 });
    ck('[목록 밖 ' + a + '] → off', r.body && r.body.why, 'off');
  }
  ck('  그 셋 — Firestore 읽기·쓰기 0', S.reads + S.writes - r0, 0);
  const rs = await call(LIVE_API, { action: 'start', leg: 'drop' }, 'DRV');
  ck('[목록 밖 start(기사 토큰)] → off', rs.body && rs.body.why, 'off');
  ck('[목록 밖 issueView] → off', (await LV.issueView(FB, OFF, M[0], 'drop')).why, 'off');
  seed(ORG);
  const r1 = await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: 'k'.repeat(32), lat: 37.4, lon: 126.6 });
  ck('[_test push 엉터리 열쇠] → off 아님(열쇠가 문지기)', r1.body && r1.body.why !== 'off', true);
}

/* ═══ ② 경유 번호 ═══ */
console.log(NL + '════ ② 위치 화면 경유 번호');
{
  seed(ORG);
  const iv = await LV.issueView(FB, ORG, M[1], 'drop', { now: NOW });
  ck('발급 _test · 나도윤 하원', iv.ok, true);
  const tdoc = S.docs['liveView/' + iv.token];
  ck('토큰 문서 지점 = 오늘 그 차 세 명(쉬는 날·다른 차 빼고) · 아이디·좌표만',
    JSON.stringify(tdoc.stops.map((x) => x.id)) + ' / ' + Object.keys(tdoc.stops[0]).sort().join(','), '["1","2","3"] / id,lat,lon');
  let v = (await call(LIVE_API, { action: 'view', t: iv.token }, null)).body;
  ck('view — stops·myN·total·ahead', [Array.isArray(v.stops), v.myN, v.total, v.ahead].join(','), 'true,2,3,1');
  ck('  지점 칸 = n·lat·lon·done·me 만', Object.keys(v.stops[0]).sort().join(','), 'done,lat,lon,me,n');
  const txt = JSON.stringify(v);
  ck('★ 다른 아이 이름·주소 0 · 아이디 칸 0', [/가하은|다가을|라라라|정문|놀이터/.test(txt), /"id"/.test(txt)].join(','), 'false,false');
  ck('  우리 지점 표시 me = 2번만', v.stops.filter((x) => x.me).map((x) => x.n).join(','), '2');
  /* 운행 문서(도착 예정) — 최적화 차례가 바뀌면 번호도 바뀐다 */
  S.docs['carLive/' + ORG + '_car1'] = { org: ORG, carId: 'car1', day: KDATE, leg: 'drop', ended: false, expiresAt: NOW + 3600e3,
    lat: 37.45, lon: 126.7, at: NOW - 5000, acc: 12, eta: { 3: '15:10', 2: '15:20', 1: '15:30' } };
  v = (await call(LIVE_API, { action: 'view', t: iv.token }, null)).body;
  ck('최적화 차례(도착 예정 15:10→15:20→15:30) → 우리 2번째 · 앞에 1곳', v.myN + '/' + v.ahead + '/' + v.state, '2/1/live');
  ck('  car 에 정확도 칸', v.car && v.car.acc, 12);
  S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify({ dropDone: { 3: KDATE } }) };
  v = (await call(LIVE_API, { action: 'view', t: iv.token }, null)).body;
  ck('앞 지점이 하차 완료 → 앞에 0곳 · 그 지점 done', v.ahead + '/' + v.stops.find((x) => x.n === 1).done, '0/true');
  /* 목록에서 기관이 빠지면 보기도 off — 사본 없이 확인: 다른 기관 토큰 문서를 직접 둔다 */
  S.docs['liveView/BBBBBBBBBBBBBBBBBBBBBB'] = Object.assign({}, tdoc, { org: OFF });
  v = (await call(LIVE_API, { action: 'view', t: 'BBBBBBBBBBBBBBBBBBBBBB' }, null)).body;
  ck('목록 밖 기관의 토큰 → off', v.why, 'off');
}

/* ═══ ③ 제공사실 확인자료 · 기사 알림 ═══ */
console.log(NL + '════ ③ 이용·제공사실 확인자료 · 기사 알림');
{
  seed(ORG);
  ck('logProvide', await LV.logProvide(FB, { org: ORG, carId: 'car1', leg: 'drop', memberId: '2', rcv: ['01011110002', '010-2222-3333'], via: 'leave' }, NOW), true);
  const k = Object.keys(S.docs).filter((p) => p.indexOf('liveProvideLog/') === 0);
  const d = S.docs[k[0]];
  /* 77-H(v364)가 더한 대상·서비스 칸(subject·service)은 빼고 센다 — 그 회차 묶음(live77h)이 잰다 */
  ck('한 건 · 칸 전수', k.length + ' / ' + Object.keys(d).filter((x) => x !== 'subject' && x !== 'service').sort().join(','), '1 / at,carId,day,expireAt,leg,memberId,method,org,purpose,rcvTail,source,via');
  ck('★ 좌표 0 · 받는 번호는 끝 4자리만', [('lat' in d) || ('lon' in d), JSON.stringify(d.rcvTail)].join(' / '), 'false / ["0002","3333"]');
  ck('보존 끝 = 6개월(183일)', Math.round((d.expireAt - d.at) / 864e5), 183);
  ck('목적 글', d.purpose, '귀가 차량 위치·도착 예정 안내');
  const r = await call(LIVE_API, { action: 'provided' }, 'DRV');
  ck('기사 provided — 오늘 1건 · 시각·목적·끝 4자리', r.body.ok + '/' + r.body.count + '/' + r.body.items[0].hm + '/' + r.body.items[0].rcv.join(','), 'true/1/15:00/…0002,…3333');
  ck('  응답에 좌표·전체 번호 0', /lat|lon|01011110002/.test(JSON.stringify(r.body)), false);
  S.tokens.ADM = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  const ra = await call(LIVE_API, { action: 'provided' }, 'ADM');
  ck('관리자 토큰 → 401(기사·도우미만)', ra.code, 401);
  /* 보존 끝난 것 청소 */
  S.docs['liveProvideLog/old1'] = Object.assign({}, d, { expireAt: NOW - 1 });
  await LV.cleanOrg(FB, ORG, NOW);
  ck('cleanOrg — 보존 끝난 기록만 지움', [!!S.docs['liveProvideLog/old1'], !!S.docs[k[0]]].join(','), 'false,true');
  /* ★ 90-P(v381): 일괄 발송 고리가 `lib/depart-core.js` 로 옮겼다 — 둘을 합쳐 본다 */
  const SA = LF(fs.readFileSync(COS_ROOT + '/api/send-alimtalk.js', 'utf8')) + (fs.existsSync(COS_ROOT + '/lib/depart-core.js') ? LF(fs.readFileSync(COS_ROOT + '/lib/depart-core.js', 'utf8')) : '');
  const DA = LF(fs.readFileSync(COS_ROOT + '/api/driver-auth.js', 'utf8'));
  ck('보내는 두 길이 기록을 남긴다(일괄 발송 · 하원 PIN)', [/LV\.logProvide\(A, \{ org: org, carId: carId, leg: leg/.test(SA), /LV\.logProvide\(A, \{ org: org, carId: iv\.carId/.test(DA)].join(','), 'true,true');
  ck('  위치 링크가 **나간** 번호만(liveRcv)', [/if \(ok\) \{ liveAny = true; liveRcv\.push\(rcv\); \}/.test(SA), /if \(okSent\) liveRcv\.push\(rcv\);/.test(DA)].join(','), 'true,true');
}

/* ═══ ④ 로그인·출퇴근 좌표 없앰 ═══ */
console.log(NL + '════ ④ 로그인·출퇴근 좌표 없앰');
{
  const DA = LF(fs.readFileSync(COS_ROOT + '/api/driver-auth.js', 'utf8'));
  const AA = LF(fs.readFileSync(COS_ROOT + '/api/admin-account.js', 'utf8'));
  const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
  const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/mg, '');
  ck('writeLogin 이 좌표를 받지 않는다(인자 다섯)', /async function writeLogin\(org, carId, ok, why, deviceId\) \{/.test(DA), true);
  ck('서버 — rec.lat·b.loc·loc 인자 0', [/rec\.lat|rec\.lng|rec\.acc/.test(code(DA)), /b\.loc/.test(code(DA)), /deviceId, loc\)/.test(code(DA))].join(','), 'false,false,false');
  ck('관리자 「최근 로그인」 응답에 좌표 0', /lat: \(v\.lat|lng: \(v\.lng|acc: \(v\.acc/.test(code(AA)), false);
  /* ★ 90-Z: 로그인 때 위치 허락 창 한 번(`livePermsAsk` · 값 버림 · 올리기 0)만 getCurrentPosition 을 쓴다 — 그 함수 밖에서는 0 */
  const APPX = code(APP).replace(/function livePermsAsk\(\)\{[\s\S]*?\n\}\n/, '').replace(/function etaPosOnce\(\)\{[\s\S]*?\n\}\n/, '')   /* ★ 91-O 보정: 공유 없을 때 「도착 예정 셈」 한 번(지시문 4절 · 값은 T맵 셈 출발에만) */
    .replace(/function accPosGet\(\)\{[\s\S]*?\n\}\n/, '')
    .replace(/function accAddrPos\(\)\{[\s\S]*?\n\}\n/, '');   /* ★ 95-B: 사고 장소 찾기 위치 한 번(꺼진 채 · 서버는 주소만 돌려줌 · 좌표 저장 0) · ★ 92-Q: 「🚨 사고」 화면에서 기사 문자에 넣을 위치 한 번(서버·로그·기록 0 · 문자 글에만) */
  ck('앱 — driverGetLoc·getCurrentPosition(90-Z 허락 창 밖)·loc:loc 0', [/driverGetLoc\(/.test(code(APP)), /getCurrentPosition/.test(APPX), /loc:loc/.test(code(APP))].join(','), 'false,false,false');
  ck('앱 — 「📍 위치 보기」 칸 0', /📍 위치 보기/.test(code(APP)), false);
  const AND = fs.readFileSync(COS_ROOT + '/android/app/src/main/res/values/strings.xml', 'utf8');
  ck('안드로이드 공개 창 — 「출근·퇴근 때 위치」 줄 0 · 제공받는 분·보유·확인자료 있음',
    [/출근·퇴근을 누를 때/.test(AND), /제공받는 분/.test(AND), /6개월/.test(AND)].join(','), 'false,true,true');
  ck('웹 동의 문구도 같은 뜻(목적·제공받는 분·보유·6개월·철회)',
    ['목적', '제공받는 분', '보유', '6개월', '거둘 수'].every((w) => APP.indexOf("var LIVE_CONSENT_MSG") >= 0 && APP.slice(APP.indexOf("var LIVE_CONSENT_MSG"), APP.indexOf("var LIVE_CONSENT_MSG") + 900).indexOf(w) >= 0), true);
}

/* ═══ ⑤ 옛 좌표 지우기 — 77-G3 에 동작째 지움 ═══ */
console.log(NL + '════ ⑤ purgeLoginLoc — 없음(400 알 수 없는 요청)');
{
  reset();
  S.docs['admins/MASTER'] = { role: 'master' };
  S.tokens.MST = { uid: 'MASTER', firebase: { sign_in_provider: 'password' } };
  S.tokens.OWN = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  for (let i = 0; i < 3; i++) S.docs['driverLogins/L' + i] = { org: 'o', carId: 'car1', ok: true, why: '', at: NOW - i * 1000, lat: 37.1 + i, lng: 126.1, acc: 20 };
  const before = JSON.stringify(S.docs);
  const rd = await call(ADM_API, { action: 'purgeLoginLoc' }, 'MST');
  ck('마스터 · 세기 → 400 알 수 없는 요청', rd.code + '/' + (rd.body && rd.body.message), '400/알 수 없는 요청이에요.');
  const rr = await call(ADM_API, { action: 'purgeLoginLoc', run: true }, 'MST');
  ck('마스터 · run → 400 알 수 없는 요청', rr.code + '/' + (rr.body && rr.body.message), '400/알 수 없는 요청이에요.');
  const rn = await call(ADM_API, { action: 'purgeLoginLoc', run: true }, 'OWN');
  ck('소유자 · run → 400', rn.code, 400);
  ck('  문서 바뀜 0 · 지움 0', (JSON.stringify(S.docs) === before) + ',' + S.deletes, 'true,0');
  const ADM_SRC = LF(fs.readFileSync(COS_ROOT + '/api/admin-account.js', 'utf8'));
  ck('  소스에 그 동작 갈래 0', /action === 'purgeLoginLoc'/.test(ADM_SRC), false);
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 firebase-admin — 실서비스 Firestore 0 · 바깥 통신 0 · 발송 0');
process.exit(fail ? 1 : 0);
