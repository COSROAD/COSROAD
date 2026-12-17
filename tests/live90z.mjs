/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드90-Z(v399) — 기사 위치 동의 「로그인 때 한 번」 · 한 페이지 모달 · 폰 권한 한 번에 · 관리자 차량 카드 동의 줄 (스텁 · 실서버 0 · 발송 0)
   ① driverInfo consentAt·consentOff ② 동의 서버 길 그대로(grant · 그 뒤 출발 알림 창 0) ③ 글(위치 약관 4조 1항·처리방침·동의 글 바이트 같음) ④ 앱·안드로이드 소스 약속
   틀은 live90o 그대로 — 코스로드90-O(v380) — 위치 화면 도로 선을 차 위치에서 다시 받기 (스텁 · 실서버 0 · 티맵 0 · 발송 0)
   ① 한 벌(칸 고르기·남은 선·거리) ② 가: 출발 알림 때 reroute(위치 없으면 첫 위치 때 · 차 GPS 출발 · 끝난 곳 뺌 · 10분 안 0 · 보기 새 길)
   ③ GPS 없음·티맵 실패·멈춤 → 종전 선 ④ 나: 300m 연속 2번 · 3분 · 하루 10번 · 날 바뀜 · 멈춤
   ⑤ 선 없음·차례 다름·다른 차량·그 사이 칸 바뀜·eta 로 선 심기 ⑥ 티맵 호출 수 표 ⑦ 앱 ⑧ 소스 약속
   ★ 90-O2: 다시 받은 길은 운행 문서(carLive.rgeo)에만 — 차량 기록 routeLast.geo 바이트 그대로 · 보기는 rgeo 먼저 · 운행이 닫히면 0 */
import fs from 'fs';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(62) + String(got).slice(0, 80) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const { thisRef } = await import(U('tests/thisref.js')).then((m) => m.default || m);
const THIS_REF = thisRef(399);
const READ = (f) => (THIS_REF ? gshow(THIS_REF, f) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
const APP = READ('index.html');
const BASE = '11e5603', BASE2 = thisRef(398);   /* BASE2 = 90-Z 바로 앞(90-W · v398) */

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
const LV = await import(U('lib/live-core.js'));
const LIVE_API = (await import(U('api/live.js'))).default;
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
const RR = await import(U('lib/live-reroute.js'));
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


const ADM = (await import(U('api/admin-account.js'))).default;
FB.auth.revokeRefreshTokens = async () => {};
process.env.OTP_SECRET = 'SEKRIT-TEST';
const DRV = 'drv_' + ORG + '_car1', HLP = 'hlp_' + ORG + '_st1';
const W = (f) => (THIS_REF ? gshow(THIS_REF, f) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));   /* 90-Z 회차 약속 — 그 커밋의 글(90-W 덧붙임 2 부터 동의 글·api/live 가 바뀐다) */
const info = async () => (await call(ADM, { action: 'driverInfo', org: ORG }, 'MST')).body;
function seedZ() {
  seed(null); T = NOW;
  S.tokens.MST = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  S.docs['orgs/' + ORG + '/drivers/' + HLP] = { role: 'helper', staffId: 'st1', carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 5 };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car2'] = { carId: 'car2', ownerUid: 'OWNER', liveConsentAt: 0, liveConsentOffAt: NOW - 9 };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car3'] = { carId: 'car3', ownerUid: 'OWNER' };
}

console.log('════ ① 관리자 차량 카드 — 기사 위치 동의 여부·시각(driverInfo)');
{
  seedZ();
  const r = await info();
  const i = r.info || {};
  ck('★ 동의한 기사 = consentAt(그 시각) · consentOff false', [i.car1 && i.car1.consentAt === NOW - 1000, i.car1 && i.car1.consentOff].join(','), 'true,false');
  ck('★ 철회한 기사 = consentAt null · consentOff true', [i.car2 && i.car2.consentAt, i.car2 && i.car2.consentOff].join(','), ',true');
  ck('  아직 안 한 기사 = 둘 다 비어 있음', [i.car3 && i.car3.consentAt, i.car3 && i.car3.consentOff].join(','), ',false');
  ck('  도우미 문서(hlp_)는 차량 카드에 안 섞음(car1 동의 시각은 기사 것)', i.car1.consentAt === NOW - 1000, true);
  ck('  돌려주는 칸 = 두 칸만 더함(동의 문서의 다른 칸 0)', Object.keys(i.car3).sort().join(','), 'consentAt,consentOff');
  delete S.tokens.MST;
  S.tokens.OTHER = { uid: 'NOBODY', firebase: { sign_in_provider: 'password' } };
  const no = (await call(ADM, { action: 'driverInfo', org: ORG }, 'OTHER'));
  ck('  권한 없는 사람 403 그대로', no.code, 403);
}

console.log(NL + '════ ② 동의 서버 길 — 로그인 때 grant 는 종전 길(새 칸 0)');
{
  seedZ(); drvDoc0().liveConsentAt = 0;
  const g0 = (await call(LIVE_API, { action: 'consent', op: 'get' }, 'DRV')).body;
  ck('  처음 = none', g0.consent + ' ' + g0.none, 'false true');
  const g1 = (await call(LIVE_API, { action: 'consent', op: 'grant' }, 'DRV')).body;
  const lg = Object.keys(S.docs).filter((k) => k.indexOf('liveConsentLog/') === 0).map((k) => S.docs[k]);
  ck('★ grant → liveConsentAt · liveConsentLog grant 한 줄(종전 칸 그대로)', [g1.consent, drvDoc0().liveConsentAt === T, lg.length, lg[0] && lg[0].kind].join(','), 'true,true,1,grant');
  const st = (await call(LIVE_API, { action: 'start', leg: 'pick' }, 'DRV')).body;
  ck('★ 로그인 때 동의한 기사의 출발 알림 = 동의 창 0(start 바로 열림)', st.ok + ' ' + !!st.key, 'true true');
}
function drvDoc0() { return S.docs['orgs/' + ORG + '/drivers/' + DRV]; }

console.log(NL + '════ ③ 글 — 위치 약관 4조 1항 · 처리방침 · 동의 글 그대로(다시 동의 0)');
{
  const LT = W('location-terms.html'), MD = W('tests/fixtures/location77g3.md'), PV = W('privacy.html'), AP = W('index.html');
  ck('★ 위치 약관 4조 1항 「처음 로그인할 때 한 번(근무 시작 때 서면·구두로 미리 알림)」 · 거절했으면 공유 시작 때 다시', /기사가 <b>처음 로그인할 때 한 번<\/b>\(근무를 시작할 때 회사가 서면·구두로 미리 알립니다\)/.test(LT) && /그때 동의하지 않았으면 처음 위치 공유를 시작할 때 다시 묻습니다/.test(LT) && !/운행 화면에서 처음 위치 공유를 시작할 때/.test(LT), true);
  ck('  원문 사본도 같은 뜻 · 공고·시행은 90-W 와 같은 판(12-17 · 12-24)', /처음 로그인할 때 한 번\*\*\(근무를 시작할 때/.test(MD) && /그때 동의하지 않았으면/.test(MD) && /공고일: 2026년 12월 17일 \/ 시행일: 2026년 12월 24일/.test(LT), true);
  ck('  처리방침 9-1 「기사는 처음 로그인할 때 한 번 동의」 · 시행 12-24 그대로', /기사는 처음 로그인할 때 한 번 동의\(근무 시작 때 회사가 서면·구두로 미리 알림\)/.test(PV) && /시행일: 2026년 12월 24일/.test(PV), true);
  const msg = (s) => s.slice(s.indexOf('var LIVE_CONSENT_MSG'), s.indexOf("위치 공유에 동의할까요?';"));
  ck('★ 동의 글(LIVE_CONSENT_MSG) 90-W 와 바이트 같음 · 동의 판 번호 0(이미 동의한 기사 창 0)', msg(AP) === msg(gshow(BASE2, 'index.html')) && !/consentVer|consentRev|CONSENT_VER/.test(AP), true);
}

console.log(NL + '════ ④ 앱·안드로이드 소스 약속');
{
  const AP = W('index.html'), MA = W('android/app/src/main/java/com/cosroad/app/MainActivity.kt');
  ck('★ confirm(LIVE_CONSENT_MSG) 0 — 출발 알림 받침·⚙ 다시 동의 둘 다 같은 모달', (AP.match(/confirm\(LIVE_CONSENT_MSG\)/g) || []).length + ' ' + (AP.match(/await liveConsentModal\(\)/g) || []).length, '0 2');
  ck('★ 로그인 직후 동의(liveConsentLogin) → 그다음 이어 가기(liveResumeCheck)', /setTimeout\(liveConsentLogin, 1500\)/.test(AP) && /if\(_lcm\.st==='none'\) await liveConsentAsk\(\);[\s\S]{0,80}liveResumeCheck\(\);/.test(AP), true);
  ck('  철회한 사람(off)은 로그인 때 안 묻는다(77-G3) · 「동의하기」 줄은 none·off', /_lcm\.st==='none'\) await liveConsentAsk/.test(AP) && /\(_lcm\.st==='none' \|\| _lcm\.st==='off'\)/.test(AP), true);
  ck('  창 BACK_PANEL_IDS 등록 · 뒤로 = 나중에', /'live-consent-modal'/.test(AP.split('var BACK_PANEL_IDS = [')[1].split('];')[0]) && /function closeLiveConsent\(\)\{ liveConsentDone\(false\); \}/.test(AP), true);
  ck('★ 90-R — 답한 때·권한 답한 때부터 20초(_liveAskEnd 두 번)', /await liveConsentModal\(\); _liveAskEnd = Date\.now\(\);/.test(AP) && /await livePermsAsk\(\); _liveAskEnd = Date\.now\(\);/.test(AP), true);
  ck('★ 안드로이드 askLivePerms — 시스템 권한 창만(위치·13+ 알림 · 이미 있으면 ok) · 공개 창(AlertDialog)은 종전 길에만', /fun askLivePerms\(\): String/.test(MA) && /private fun askLivePermsNow\(\)/.test(MA) && !/askLivePermsNow\(\) \{[\s\S]{0,600}AlertDialog/.test(MA) && /POST_NOTIFICATIONS\)\) ps\.add/.test(MA), true);
  ck('  웹 허락 창 — getCurrentPosition 한 번(값 버림 · 올리기 0)', (AP.match(/getCurrentPosition\(/g) || []).length === 1 && /getCurrentPosition\(function\(\)\{ fin\(true\); \}/.test(AP), true);
  ck('  규칙 0줄 · 새 env 0 · api/live.js 0줄', W('firestore.rules') === gshow(BASE2, 'firestore.rules') && W('api/live.js') === gshow(BASE2, 'api/live.js'), true);
}

globalThis.fetch = realFetch;
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
