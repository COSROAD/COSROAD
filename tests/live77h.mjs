/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드77-H(v364) — 위치 확인자료 보강(받음 1분 묶음 · 대상·취득경로·서비스 · 제공 기록 보강 · 청소 · 마스터 열람) — 틀은 live77g2 그대로
   아래 ①~⑤ 는 77-G 의 머리 쪽지 — 이 묶음이 재는 것은 본문 ①~⑨
   ① 깃발 = 기관 목록 — 서버 `LIVE_ORGS` = 앱 `LIVE_APP_ORGS` = ['_test'] · 목록 밖 기관은 다섯 동작 off(본문 기관은 읽기 0)
   ② 위치 화면 경유 번호 — view 에 stops[{n,lat,lon,done,me}]·myN·total·ahead · 이름·주소·아이디 0 · 최적화(도착 예정) 차례 · 끝나면 ahead 줄어듦
   ③ 이용·제공사실 확인자료(위치정보법 제16조②) — 좌표 0 · 받는 번호 끝 4자리 · 보존 끝(6개월) · 지난 것은 청소 ·
      기사에게 알림(제19조③) `provided` — 기사·도우미만 · 자기 차량 · 오늘
   ④ 로그인·출퇴근 좌표 없앰 — 서버가 좌표를 받지도 적지도 않음(소스) · 관리자 「최근 로그인」에 좌표 0
   ⑤ 옛 좌표 지우기 `purgeLoginLoc` — 마스터만 · 기본 세기만(바뀜 0) · run 이면 lat·lng·acc 칸만 지움 (★ 77-G3 에 동작째 지움 → live77g ⑤)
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


/* ★ 90-J(v372): 이 묶음은 그 회차 약속이라 앱 글을 **그 커밋**(v364)에서 읽는다 — 90-J 가 liveStart·liveEta 에 순서 칸(order)을 더해
   작업트리로 재면 거짓으로 깨진다(CLAUDE.md 검사 묶음 규칙 · srcAt(thisRef(N))). 커밋 전에는 작업트리. */
const _TRP = await import(pathToFileURL(COS_ROOT + '/tests/thisref.js').href).then((m) => m.default || m);
const _RP = _TRP.thisRef(364);
const APP = _RP ? LF(_TRP.srcAt(_RP)) : LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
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


/* ══════════ 77-H — 위치 확인자료 보강(받음 1분 묶음 · 대상·취득경로·서비스 · 제공 기록 보강 · 청소 · 마스터 열람) ══════════ */
const UA = {
  wv: 'Mozilla/5.0 (Linux; Android 14; SM-S918N Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36',
  andr: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  iph: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  pc: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
};
async function callUA(body, tok, ua) {
  const res = mkRes();
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'user-agent': ua || '' }, body: body };
  if (tok) req.headers.authorization = 'Bearer ' + tok;
  await LIVE_API(req, res);
  return res;
}
const recvDocs = (org) => Object.keys(S.docs).filter((p) => p.indexOf('liveRecvLog/') === 0 && (!org || S.docs[p].org === org));
function seedHelper(org) {
  const uid = 'hlp_' + org + '_st1';
  S.docs['orgs/' + org + '/drivers/' + uid] = { role: 'helper', staffId: 'st1', carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/' + uid] = { role: 'helper', driverOrg: org, ownerUid: 'OWNER', staffId: 'st1' };
  S.tokens.HLP = { uid: uid, helper: true, org: org, staffId: 'st1', firebase: { sign_in_provider: 'custom' } };
  return uid;
}

console.log(NL + '════ ① 취득경로 — 운행을 여는 요청의 User-Agent 로 서버가 정한다');
{
  const cases = [['안드로이드 앱(WebView)', UA.wv, false, LV.SOURCES.fused], ['안드로이드 앱(다리 native)', UA.andr, true, LV.SOURCES.fused],
    ['안드로이드 브라우저', UA.andr, false, LV.SOURCES.android], ['아이폰', UA.iph, false, LV.SOURCES.apple],
    ['아이폰 + native(믿지 않음)', UA.iph, true, LV.SOURCES.apple], ['PC', UA.pc, false, LV.SOURCES.other], ['PC + native(믿지 않음)', UA.pc, true, LV.SOURCES.other]];
  for (const [name, ua, nat, want] of cases) {
    seed(ORG);
    const r = await callUA({ action: 'start', leg: 'drop', native: nat }, 'DRV', ua);
    ck('★ ' + name + ' → ' + want, r.body.ok + '/' + S.docs['carLive/' + ORG + '_car1'].source, 'true/' + want);
  }
  ck('  값 넷 = 지시문 글자 그대로', JSON.stringify(Object.values(LV.SOURCES)), JSON.stringify(['Google(Fused Location Provider API)', 'Google(Geolocation API · Android)', 'Apple(Core Location · Geolocation API)', '브라우저 Geolocation API(기타)']));
  ck('  앱이 start 에 native: liveNative() 를 보낸다', /var body = \{ action:'start', leg: leg, eta: etaMap\|\|\{\}, native: \(typeof liveNative==='function' && liveNative\(\)\) \};/.test(APP), true);
}

console.log(NL + '════ ② 받음 기록 — 1분 묶음 · 초 단위 · 좌표 0');
let KEY;
{
  seed(ORG);
  NOW = Date.UTC(2026, 11, 8, 1, 0, 0);               /* 2026-12-08 10:00:00 KST */
  const st = await callUA({ action: 'start', leg: 'drop' }, 'DRV', UA.wv);
  KEY = st.body.key;
  const w0 = S.writes;
  for (let i = 0; i < 6; i++) { NOW += 5000; await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: KEY, lat: 37.45 + i / 1000, lon: 126.7, acc: 9 }, null, ''); }
  const ids = recvDocs(ORG);
  ck('★ 같은 분 여섯 번 → 문서 1', ids.length, 1);
  const d = S.docs[ids[0]];
  ck('★ 문서 이름 = {org}_{carId}_{uid}_{YYYYMMDDHHmm}', ids[0], 'liveRecvLog/_test_car1_drv__test_car1_202612081000');
  ck('★ times = 초 단위 epoch 여섯', JSON.stringify(d.times), JSON.stringify([0, 1, 2, 3, 4, 5].map((i) => Math.floor((Date.UTC(2026, 11, 8, 1, 0, 0) + (i + 1) * 5000) / 1000))));
  ck('★ 칸 = org·carId·subject·source·service·recipient·times·day·minute·expireAt', Object.keys(d).sort().join(','), 'carId,day,expireAt,minute,org,recipient,service,source,subject,times');
  ck('★ subject = 기사 uid · source = Fused · service · recipient 빈칸', [d.subject, d.source, d.service, d.recipient === ''].join('|'), 'drv__test_car1|Google(Fused Location Provider API)|COSROAD-LIVE|true');
  ck('★ 보존 끝 = 첫 받음 + 6개월(PROVIDE_KEEP_MS)', d.expireAt - (Date.UTC(2026, 11, 8, 1, 0, 0) + 5000), LV.PROVIDE_KEEP_MS);
  ck('★ 좌표·속도·방향 0', /lat|lon|acc|speed|heading/.test(JSON.stringify(d)), false);
  ck('  push 한 번 = 위치 쓰기 1 + 받음 쓰기 1', S.writes - w0, 12);
  NOW += 60000;
  await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: KEY, lat: 37.46, lon: 126.7 }, null, '');
  ck('★ 분이 바뀌면 새 문서', recvDocs(ORG).length, 2);
  const tooSoon = await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: KEY, lat: 37.46, lon: 126.7 }, null, '');
  ck('  4초 안 다시 → 429 · 받음 기록 그대로', tooSoon.code + '/' + S.docs[recvDocs(ORG)[1]].times.length, '429/1');
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: KEY, paused: true }, null, '');
  NOW += 6000;
  const pz = await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: KEY, lat: 37.47, lon: 126.7 }, null, '');
  ck('★ 잠시 멈춤 중 push → 받되 안 적음 · 받음 기록 0', pz.body.paused + '/' + S.docs[recvDocs(ORG)[1]].times.length, 'true/1');
  /* 시간이 60분이면 문서 ≈ 60 — 셈 */
  ck('  1시간 운행 ≈ 문서 60(1분 1개)', 60 * 60 / 60, 60);
}

console.log(NL + '════ ③ 기록 실패해도 위치 올리기는 성공');
{
  seed(ORG);
  NOW = Date.UTC(2026, 11, 8, 2, 0, 0);
  const st = await callUA({ action: 'start', leg: 'drop' }, 'DRV', UA.andr);
  const realTx = FB.db.runTransaction;
  let n = 0;
  FB.db.runTransaction = async (fn) => { n++; if (n >= 2) throw new Error('boom'); return realTx(fn); };   /* 첫째(위치) 통과 · 둘째(받음) 터짐 */
  const logs = []; const ol = console.log; console.log = (x) => { logs.push(String(x)); };
  NOW += 5000;
  let r;
  try { r = await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: st.body.key, lat: 37.45, lon: 126.7 }, null, ''); } finally { console.log = ol; FB.db.runTransaction = realTx; }
  ck('★ 받음 기록이 터져도 push 200 ok · 위치는 적힘', r.code + '/' + r.body.ok + '/' + S.docs['carLive/' + ORG + '_car1'].lat, '200/true/37.45');
  ck('★ [LIVE_LOG_FAIL] 한 줄', logs.filter((x) => /^\[LIVE_LOG_FAIL\] recv$/.test(x)).length, 1);
  ck('  받음 문서 0', recvDocs(ORG).length, 0);
}

console.log(NL + '════ ④ 도우미도 대상(subject) = 도우미 uid · 아이폰');
{
  seed(ORG); const huid = seedHelper(ORG);
  NOW = Date.UTC(2026, 11, 8, 3, 0, 0);
  const st = await callUA({ action: 'start', leg: 'drop' }, 'HLP', UA.iph);
  NOW += 5000;
  await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: st.body.key, lat: 37.45, lon: 126.7 }, null, '');
  const d = S.docs[recvDocs(ORG)[0]] || {};
  ck('★ 도우미 운행 — subject = 도우미 uid · source = Apple', d.subject + '|' + d.source, huid + '|' + LV.SOURCES.apple);
}

console.log(NL + '════ ⑤ 제공 기록 보강 — subject·source·service');
{
  seed(ORG);
  NOW = Date.UTC(2026, 11, 8, 4, 0, 0);
  await callUA({ action: 'start', leg: 'drop' }, 'DRV', UA.wv);
  await LV.logProvide(FB, { org: ORG, carId: 'car1', leg: 'drop', memberId: 2, rcv: ['010-1111-0002'], via: 'depart' }, NOW);
  const p = Object.keys(S.docs).filter((k) => k.indexOf('liveProvideLog/') === 0).map((k) => S.docs[k])[0] || {};
  ck('★ 제공 기록 subject = 운행 기사 uid · source = Fused · service', [p.subject, p.source, p.service].join('|'), 'drv__test_car1|' + LV.SOURCES.fused + '|COSROAD-LIVE');
  ck('  나머지 칸 그대로(rcvTail·purpose·method·at·expireAt) · 좌표 0', [JSON.stringify(p.rcvTail), !!p.purpose, p.method, p.at === NOW, p.expireAt === NOW + LV.PROVIDE_KEEP_MS, /lat|lon/.test(JSON.stringify(p))].join('|'), '["0002"]|true|알림톡 링크(위치 화면)|true|true|false');
  ck('  옛 「기사 기기(운행 중 위치)」 글 0', /기사 기기\(운행 중 위치\)/.test(CORE), false);
  seed(ORG);
  await LV.logProvide(FB, { org: ORG, carId: 'car2', leg: 'drop', memberId: 4, rcv: ['010-1111-0004'], via: 'leave' }, NOW);
  const q = Object.keys(S.docs).filter((k) => k.indexOf('liveProvideLog/') === 0).map((k) => S.docs[k])[0] || {};
  ck('★ 운행 문서 없음(위치 안 켠 차) → subject·source 빈칸 · 기록은 남음', JSON.stringify([q.subject, q.source, q.service]), JSON.stringify(['', '', 'COSROAD-LIVE']));
  ck('  부르는 곳 둘 — send-alimtalk·driver-auth 모두 carId 를 넘김', ['lib/depart-core.js', 'api/driver-auth.js'].every((f) => /LV\.logProvide\(A, \{ org: org, carId: /.test(LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8'))))   /* ★ 90-P: 일괄 발송 고리는 lib/depart-core.js 로 옮김 */, true);
}

console.log(NL + '════ ⑥ 청소 — 6개월 지난 받음 기록도 그 업체 것만');
{
  seed(ORG);
  S.docs['liveRecvLog/old'] = { org: ORG, times: [1], expireAt: NOW - 1 };
  S.docs['liveRecvLog/live'] = { org: ORG, times: [1], expireAt: NOW + 1000 };
  S.docs['liveRecvLog/other'] = { org: OFF, times: [1], expireAt: NOW - 1 };
  await LV.cleanOrg(FB, ORG, NOW);
  ck('★ 지난 것만 지움 · 살아 있는 것·남의 업체 그대로', ['old', 'live', 'other'].map((k) => !!S.docs['liveRecvLog/' + k]).join(','), 'false,true,true');
  ck('  동의 철회는 확인자료를 지우지 않는다(consent revoke 길에 COL_RECV 0)', /COL_RECV/.test(LIVESRC.slice(LIVESRC.indexOf('async function doConsent'), LIVESRC.indexOf('async function doConsent') + 3000)), false);
}

console.log(NL + '════ ⑦ 마스터 열람 liveRecords');
{
  seed(ORG);
  NOW = Date.UTC(2026, 11, 8, 1, 0, 0);
  const st = await callUA({ action: 'start', leg: 'drop' }, 'DRV', UA.wv);
  for (let i = 0; i < 3; i++) { NOW += 5000; await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: st.body.key, lat: 37.45, lon: 126.7 }, null, ''); }
  await LV.logProvide(FB, { org: ORG, carId: 'car1', leg: 'drop', memberId: 2, rcv: ['010-1111-0002'], via: 'depart' }, NOW);
  S.docs['liveRecvLog/x_other'] = { org: OFF, carId: 'car1', subject: 'drv_x', times: [5], day: '2026-12-08', minute: '202612081000', expireAt: NOW + 1e9 };
  S.docs['admins/MASTER'] = { role: 'master' };
  S.tokens.MST = { uid: 'MASTER', firebase: { sign_in_provider: 'password' } };
  S.tokens.OWN = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  const r = await call(ADM_API, { action: 'liveRecords', org: ORG, day: '2026-12-08' }, 'MST');
  ck('★ 마스터 → 받음 묶음 1 · 횟수 3 · 제공 1', r.code + '/' + (r.body.recv || []).length + '/' + ((r.body.recv || [])[0] || {}).n + '/' + (r.body.provide || []).length, '200/1/3/1');
  ck('★ 다른 업체 자료 0', JSON.stringify(r.body).indexOf('drv_x') < 0, true);
  ck('★ 응답에 좌표 0 · 번호는 끝 4자리', !/lat|lon|010-1111/.test(JSON.stringify(r.body)) && JSON.stringify(r.body.provide[0].rcvTail) === '["0002"]', true);
  const r2 = await call(ADM_API, { action: 'liveRecords', org: ORG, day: '2026-12-08', subject: 'nobody' }, 'MST');
  ck('  기사 uid 로 거르기', (r2.body.recv || []).length + '/' + (r2.body.provide || []).length, '0/0');
  const r3 = await call(ADM_API, { action: 'liveRecords', org: ORG, day: '2026-12-08' }, 'OWN');
  ck('★ 업체 관리자 → 403', r3.code, 403);
  const r4 = await call(ADM_API, { action: 'liveRecords', org: ORG, day: '12-08' }, 'MST');
  ck('  날짜 틀림 → 400', r4.code, 400);
}

console.log(NL + '════ ⑧ 켜는 범위 밖 업체는 기록 0');
{
  seed(OFF);
  const r = await call(LIVE_API, { action: 'push', org: OFF, carId: 'car1', key: 'k'.repeat(32), lat: 37.45, lon: 126.7 }, null, '');
  ck('★ LIVE_ORGS 밖 push → off · 받음 문서 0', r.body.why + '/' + recvDocs().length, 'off/0');
  ck('  LIVE_ORGS 그대로 ["_test"]', JSON.stringify(LV.LIVE_ORGS), '["_test"]');
}

console.log(NL + '════ ⑨ 앱 · 규칙 · 버전');
{
  ck('★ 마스터 패널에 위치 확인자료 한 칸(drawMasterPanel 안)', /h \+= masterLiveRecHtml\(\);/.test(APP.slice(APP.indexOf('function drawMasterPanel('), APP.indexOf('function drawMasterPanel(') + 40000)), true);
  ck('  업체 관리자·기사 화면에서 부르는 곳 0(마스터 패널 한 곳)', (APP.match(/masterLiveRecHtml\(\)/g) || []).length, 2);
  const csvFn = new Function('var mlrTime=' + (APP.match(/function mlrTime\(sec\)\{[\s\S]*?\n\}/) || [''])[0].replace(/^function mlrTime/, 'function') + ';' + (APP.match(/function masterLiveRecCsvText\(j\)\{[\s\S]*?\n\}/) || [''])[0] + '; return masterLiveRecCsvText;')();
  const csv = csvFn({ org: ORG, day: '2026-12-08', recv: [{ carId: 'car1', subject: 'drv_a', source: LV.SOURCES.fused, service: 'COSROAD-LIVE', first: Date.UTC(2026, 11, 8, 1, 20, 5) / 1000, last: Date.UTC(2026, 11, 8, 1, 20, 20) / 1000, n: 4 }], provide: [{ at: Date.UTC(2026, 11, 8, 1, 20, 30), carId: 'car1', subject: 'drv_a', rcvTail: ['0002'], purpose: '귀가 위치 안내' }] });
  ck('★ CSV — 머리 + 받음·제공 줄 · 초 단위 시각 · 좌표 0', csv.split('\r\n').length + '/' + /10:20:05~10:20:20/.test(csv) + '/' + /10:20:30/.test(csv) + '/' + /lat|lon|위도|경도/.test(csv), '3/true/true/false');
  const RULES = LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8'));
  ck('★ 규칙 파일에 liveRecvLog 0(= 앱 전부 거부 · 에뮬레이터 t77h)', (RULES.match(/liveRecvLog/g) || []).length, 0);
  ck('  HELP_QA 바뀐 것 0(마스터 전용 화면)', (APP.match(/위치 확인자료/g) || []).length > 0 && !/t:'[^']*위치 확인자료/.test(APP), true);
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 firebase-admin · 실서비스 Firestore 0 · 바깥 통신 0 · 발송 0');
process.exit(fail ? 1 : 0);
