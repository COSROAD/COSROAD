/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드90-D(v365) — 확인자료 TTL 칸 expireTs · 안 쓰는 알림톡 템플릿 빼기 · 자정 넘김(소스) — 서버 틀은 live77g2 그대로
   아래 ①~⑤ 는 77-G 의 머리 쪽지 — 이 묶음이 재는 것은 본문 ①~⑨
   ① 깃발 = 기관 목록 — 서버 `LIVE_ORGS` = 앱 `LIVE_APP_ORGS` = ['_test'] · 목록 밖 기관은 다섯 동작 off(본문 기관은 읽기 0)
   ② 위치 화면 경유 번호 — view 에 stops[{n,lat,lon,done,me}]·myN·total·ahead · 이름·주소·아이디 0 · 최적화(도착 예정) 차례 · 끝나면 ahead 줄어듦
   ③ 이용·제공사실 확인자료(위치정보법 제16조②) — 좌표 0 · 받는 번호 끝 4자리 · 보존 끝(6개월) · 지난 것은 청소 ·
      기사에게 알림(제19조③) `provided` — 기사·도우미만 · 자기 차량 · 오늘
   ④ 로그인·출퇴근 좌표 없앰 — 서버가 좌표를 받지도 적지도 않음(소스) · 관리자 「최근 로그인」에 좌표 0
   ⑤ 옛 좌표 지우기 `purgeLoginLoc` — 마스터만 · 기본 세기만(바뀜 0) · run 이면 lat·lng·acc 칸만 지움 (★ 77-G3 에 동작째 지움 → live77g ⑤)
   ★ 가짜 firebase-admin · 실서비스 Firestore 0 · 바깥 통신 0 · 발송 0. */
import fs from 'fs';
import { execSync } from 'child_process';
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
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={}; export const Timestamp={fromDate:(d)=>({__ts:true,ms:d.getTime()})};'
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


/* ══════════ 90-D — ② 확인자료 TTL 칸(expireTs) · ③ 안 쓰는 알림톡 템플릿 빼기 ══════════ */
const SG = await import(U('lib/send-guard.js'));
const AL_API = (await import(U('api/send-alimtalk.js'))).default;
const isTs = (v, ms) => !!v && v.__ts === true && v.ms === ms;

console.log(NL + '════ ② 세 기록에 expireTs(Timestamp) = expireAt 같은 시각');
{
  seed(ORG);
  NOW = Date.UTC(2026, 11, 8, 1, 0, 0);
  /* 받음 */
  const st = await call(LIVE_API, { action: 'start', leg: 'drop' }, 'DRV');
  NOW += 5000;
  await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: st.body.key, lat: 37.45, lon: 126.7 }, null, '');
  const rv = S.docs[Object.keys(S.docs).find((p) => p.indexOf('liveRecvLog/') === 0)] || {};
  ck('★ 받음(liveRecvLog) expireTs = Timestamp · expireAt 과 같은 시각', isTs(rv.expireTs, rv.expireAt) && rv.expireAt === NOW + LV.PROVIDE_KEEP_MS, true);
  NOW += 5000;
  await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: st.body.key, lat: 37.46, lon: 126.7 }, null, '');
  const rv2 = S.docs[Object.keys(S.docs).find((p) => p.indexOf('liveRecvLog/') === 0)] || {};
  ck('  같은 분 둘째 받음 — 첫 보존 시각 그대로(times 만 늚)', rv2.times.length + '/' + isTs(rv2.expireTs, rv.expireAt), '2/true');
  /* 제공 */
  await LV.logProvide(FB, { org: ORG, carId: 'car1', leg: 'drop', memberId: 2, rcv: ['010-1111-0002'], via: 'depart' }, NOW);
  const pv = Object.keys(S.docs).filter((k) => k.indexOf('liveProvideLog/') === 0).map((k) => S.docs[k])[0] || {};
  ck('★ 제공(liveProvideLog) expireTs = expireAt', isTs(pv.expireTs, pv.expireAt) && pv.expireAt === NOW + LV.PROVIDE_KEEP_MS, true);
  /* 동의 */
  await LV.logConsent(FB, ORG, 'drv__test_car1', 'revoke', NOW);
  const cv = Object.keys(S.docs).filter((k) => k.indexOf('liveConsentLog/') === 0).map((k) => S.docs[k]).pop() || {};
  ck('★ 동의(liveConsentLog) expireTs = expireAt', isTs(cv.expireTs, cv.expireAt) && cv.expireAt === NOW + LV.PROVIDE_KEEP_MS, true);
  ck('  좌표 0(셋 모두)', /lat|lon|acc/.test(JSON.stringify([rv2, pv, cv])), false);
  ck('★ 값은 공식 예시와 같은 Timestamp.fromDate', /_tsMod\.fromDate\(new Date\(ms\)\)/.test(CORE), true);
  ck('  expireAt(숫자)·cleanOrg 는 그대로(옛 문서용)', /for \(const col of \[COL_PROVIDE, COL_CONSENT, COL_RECV\]\)/.test(CORE) && /!\(Number\(v\.expireAt\) > t\)/.test(CORE), true);
  ck('  firebase-admin 은 그 자리에서만(맨 위 import 0)', /^import .*firebase-admin/m.test(CORE), false);
}

console.log(NL + '════ ③ 안 쓰는 알림톡 템플릿 UI_7310·UJ_4933 빼기');
{
  ck('★ TPL_ALLOWED = 여섯(옛 둘 없음)', JSON.stringify(SG.TPL_ALLOWED), JSON.stringify(['UI_7550', 'UI_7542', 'UI_7257', 'UJ_4932', 'UO_4685', 'UO_4686']));
  seed(OFF);   /* _test 는 마스터 전용 공간이라 보통 업체로 */
  S.tokens.OWN = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  let fetched = 0; const of = globalThis.fetch; globalThis.fetch = async () => { fetched++; return { ok: true, json: async () => ({ code: 0 }), text: async () => '{"code":0}' }; };
  try {
    for (const t of ['UI_7310', 'UJ_4933']) {
      const r = await call(AL_API, { org: OFF, tpl_code: t, receiver: '010-1111-0001', name: '가하은', message: '시험', biz: 'academy' }, 'OWN');
      ck('★ ' + t + ' 로 보내기 → 400 「알 수 없는 알림톡 템플릿」 · 알리고 0', r.code + '/' + (r.body && r.body.message) + '/' + fetched, '400/알 수 없는 알림톡 템플릿이에요./0');
    }
  } finally { globalThis.fetch = of; }
  const AL = LF(fs.readFileSync(COS_ROOT + '/api/send-alimtalk.js', 'utf8'));
  ck('  하차 판정 목록에서도 옛 학원 하차 뺌(같은 원인)', /const DROPOFF_TPLS = \['UJ_4932', 'UO_4686'\];/.test(AL), true);
  const all = ['api', 'lib'].flatMap((d) => fs.readdirSync(COS_ROOT + '/' + d).filter((f) => /\.js$/.test(f)).map((f) => LF(fs.readFileSync(COS_ROOT + '/' + d + '/' + f, 'utf8')))).join(NL) + APP;
  ck('★ 서버·앱 코드에 옛 두 코드 글자 0(주석 포함)', (all.match(/UI_7310|UJ_4933/g) || []).length, 0);
  ck('  앱 코드 표 그대로(학원 출석 UO_4685 · 하차 UO_4686)', /academy: *'UO_4685'/.test(APP) && /academy: *'UO_4686'/.test(APP), true);
  ck('  나머지 허용 여섯의 200 길은 y_api266 ⑨ 가 잰다(그 묶음 보기 코드도 새 코드로)', /for \(const t of \['UO_4685', 'UI_7550', 'UI_7542', 'UI_7257', 'UO_4686', 'UJ_4932'\]\)/.test(LF(fs.readFileSync(COS_ROOT + '/tests/y_api266.js', 'utf8'))), true);
}

console.log(NL + '════ ① 자정 넘김 — 소스(크롬은 pw262/run90d.js)');
{
  ck('★ 90-B 확인 길에 얹음 — 보일 때 · 30분 · 누른 뒤', /if\(document\.visibilityState === 'visible'\)\{ try\{ dayRollCheck\(\); \}catch\(e\)\{\} \}/.test(APP) && /verCheck\('timer'\); \} \}, VER_CHECK_MS\)/.test(APP) && /setTimeout\(function\(\)\{ try\{ dayRollCheck\(\); \}catch\(e\)\{\} \}, 400\)/.test(APP), true);
  /* ★ 90-U2: 「90-D 가 새 타이머를 안 만들었다」는 **그 회차 약속**이라 90-D 커밋(v365) 글로 잰다 — 작업트리로 재면 뒷 회차 타이머(90-U2 도착 예정 5분)에 거짓으로 깨진다 */
  const _r365 = (execSync('git -C ' + COS_ROOT + ' log --format=%H%x09%s -400').toString().split(NL).find((x) => /\(v365\)\s*$/.test(x)) || '').split('\t')[0];
  const _app365 = _r365 ? LF(execSync('git show ' + _r365 + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 * 1024 * 1024 }).toString()) : APP;
  ck('  새 타이머 0(setInterval 수 = 90-B 와 같음 · v365 커밋)', (_app365.match(/setInterval\(/g) || []).length, (LF(execSync('git show 0a27d91:index.html', { cwd: COS_ROOT, maxBuffer: 64 * 1024 * 1024 }).toString()).match(/setInterval\(/g) || []).length);   /* v364(77-H) 커밋 글과 맞댐 */
  const roll = APP.slice(APP.indexOf('function dayRollApply('), APP.indexOf('function dayRollCheck('));
  ck('★ 옮기는 자리 = 요일·날짜 넷·연월 넷·탑승 토글·머리줄', ['currentDay', 'driverAttViewDate', 'deliverySelDate', 'attViewDate', 'invoiceDate', 'attCalYear', 'payViewYear', 'logiPayYear', 'invListYear', 'rideRollover(members)'].every((k) => roll.indexOf(k) >= 0) && (roll.indexOf('todayHeadText()') >= 0 || roll.indexOf('todayHeadHtml()') >= 0), true);   // 90-Y: 머리줄은 todayHeadHtml(연도 감쌈)도 같은 뜻
  ck('  미루는 때 넷(입력·창·저장·운행)', /liveEditing\(\)/.test(APP.slice(APP.indexOf('function dayRollOk('), APP.indexOf('function dayRollApply('))) && /verDriving\(\)/.test(APP.slice(APP.indexOf('function dayRollOk('), APP.indexOf('function dayRollApply('))), true);
  ck('  머리줄 날짜 한 벌(todayHeadText)', /getElementById\('today-date'\)\.(textContent=todayHeadText|innerHTML=todayHeadHtml)\(\);/.test(APP), true);
  const A365 = LF(execSync('git show 6d7dfe4:index.html', { cwd: COS_ROOT, maxBuffer: 64 * 1024 * 1024 }).toString()); /* 그 회차 커밋 글(뒷 회차가 판을 올려도 안 깨지게) */
  ck('  APP_VERSION = version.json = 365 (그 회차 커밋)', ((/const APP_VERSION = (\d+);/.exec(A365) || [])[1]) + '/' + JSON.parse(execSync('git show 6d7dfe4:version.json', { cwd: COS_ROOT }).toString()).version, '365/365');
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 firebase-admin(Timestamp 흉내) · 실서비스 Firestore 0 · 바깥 통신 0 · 발송 0');
process.exit(fail ? 1 : 0);
