/* 코스로드90-T — **측정 도구**(묶음 아님 · 돌림판에 안 적는다 · real80b 와 같은 준비: Firestore 에뮬레이터 8988 · Auth 에뮬레이터 9099 · gstatic 인터넷)
   90-T 확인 — t0 도구 그대로(진짜 Firebase SDK · Auth 9099 · Firestore 8988 · 진짜 send-alimtalk) · 앱 = REF(비면 작업트리)
   장면: TA(가 두 탭 새로고침 없음) · TB(나 유지+새로고침) · D1(기사 한 탭) · OW(업주 한 탭 · 주소 없음) · MS(마스터 두 탭 같은 계정) · TA2(테스트 출입) · KS(출석 기기) · LO(스스로 로그아웃)
   실서버 0 · 알리고 0(가짜) · 저장소 파일 0. 쓰는 법: REF=<커밋|''> node t1.mjs <장면> */
import { createRequire, registerHooks } from 'module';
import { pathToFileURL } from 'url';
import http from 'http';
import fs from 'fs';
import cp from 'child_process';
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const ROOT = _cosR(_cosD(_cosF(import.meta.url)), '../..').replace(/\\/g, '/'), PROJECT = 'cosroad-9a49c';
const REF = process.env.REF == null ? '' : process.env.REF;
const SCEN = process.argv[2] || 'TA';
const req = createRequire(ROOT + '/tests/rulestest/package.json');
const reqPw = createRequire(ROOT + '/tests/pw262/package.json');
const { initializeTestEnvironment } = req('@firebase/rules-unit-testing');
const { chromium } = reqPw('playwright');
const T0 = Date.now(); const ts = () => String(Date.now() - T0).padStart(6) + 'ms';
const LOG = []; const log = (...a) => { const l = ts() + ' ' + a.join(' '); LOG.push(l); console.log(l); };
let bad = 0, n = 0; const say = (ok, label, got) => { n++; if (!ok) bad++; log((ok ? 'o ' : 'X ') + label + (got == null ? '' : ' — ' + String(got).slice(0, 170))); };

const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={}; export const Timestamp={fromDate:(d)=>d};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}'; process.env.OTP_SECRET = 's';
process.env.ALIGO_KEY = 'k'; process.env.ALIGO_USER_ID = 'u'; process.env.ALIGO_SENDER = '0212345678'; process.env.ALIGO_SENDER_KEY = 'sk';
FB.auth = { verifyIdToken: async (t) => { const p = JSON.parse(Buffer.from(String(t).split('.')[1], 'base64url').toString()); return Object.assign({}, p, { uid: p.user_id || p.sub }); } };
const SENT = [];
const nodeFetch = globalThis.fetch;
globalThis.fetch = async (url, opt) => {
  const u = String(url), body = String((opt && opt.body) || '');
  if (/^http:\/\/127\.0\.0\.1/.test(u)) return nodeFetch(url, opt);
  const rcv = decodeURIComponent((/receiver_1=([^&]+)/.exec(body) || /receiver=([^&]+)/.exec(body) || [])[1] || '');
  if (/alimtalk/.test(u)) { const tpl = (/tpl_code=([^&]+)/.exec(body) || [])[1] || ''; SENT.push({ kind: '알림톡', tpl, rcv }); log('   ↳ [가짜 알리고] 알림톡', tpl, rcv); return new Response('{"code":0}'); }
  if (/aligo/.test(u)) { SENT.push({ kind: '문자', rcv }); log('   ↳ [가짜 알리고] 문자', rcv); return new Response('{"result_code":1}'); }
  throw new Error('blocked ' + u);
};
await nodeFetch('http://127.0.0.1:8988/emulator/v1/projects/' + PROJECT + '/databases/(default)/documents', { method: 'DELETE' });
await nodeFetch('http://127.0.0.1:9099/emulator/v1/projects/' + PROJECT + '/accounts', { method: 'DELETE' });
async function mkUser(email) {
  const r = await nodeFetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'pw123456', returnSecureToken: true }) });
  return (await r.json()).localId;
}
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function customToken(uid, claims) { const now = Math.floor(Date.now() / 1000);
  return b64u({ alg: 'none', typ: 'JWT' }) + '.' + b64u({ iss: 'x@x', sub: 'x@x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', uid, claims, iat: now, exp: now + 3600 }) + '.'; }

const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8988 } });
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  const rt = db.runTransaction.bind(db);
  db.runTransaction = (fn) => rt((tx) => { if (!tx.getAll) tx.getAll = (...rs) => Promise.all(rs.map((r) => tx.get(r))); return fn(tx); });
  FB.db = db;
  const MASTER = await mkUser('master@x.com'), OWNER = await mkUser('owner@x.com'), TESTER = await mkUser('tester@x.com');
  await db.collection('admins').doc(MASTER).set({ name: 'master' });
  const far = Date.now() + 30 * 864e5;
  await db.collection('users').doc(OWNER).set({ orgId: 'logistics_acme', bizType: 'logistics', approved: true, withdrawn: false, paidUntil: far, orgName: '에이크미 물류', role: 'owner' });
  await db.collection('users').doc(TESTER).set({ orgId: 'academy_zzz', bizType: 'academy', approved: true, withdrawn: false, paidUntil: far, orgName: '지지 학원', testAccess: true, role: 'owner' });
  const DAYS = ['일','월','화','수','목','금','토'];
  const ORGS = {
    logistics_test: { code: '752975', biz: 'logistics', name: '물류 시험 ((주) 프리존)', owner: MASTER, mem: [{ id: 1, name: '거래처가', phone: '010-2222-0001', carId: 'car1', days: DAYS.slice(), lat: 37.45, lon: 126.7, location: '인천 물류' }] },
    academy_test: { code: '752001', biz: 'academy', name: '학원 시험', owner: MASTER, mem: [{ id: 1, name: '학생가', phone: '010-1111-0001', carId: 'car1', courseId: 'c1', days: DAYS.slice(), lat: 37.46, lon: 126.71, location: '인천 학원' }] },
    logistics_acme: { code: '700001', biz: 'logistics', name: '에이크미 물류', owner: OWNER, mem: [{ id: 1, name: '거래처나', phone: '010-3333-0001', carId: 'car1', days: DAYS.slice(), lat: 37.45, lon: 126.7, location: '인천' }] }
  };
  for (const [O, v] of Object.entries(ORGS)) {
    const uid = 'drv_' + O + '_car1';
    await db.collection('users').doc(uid).set({ role: 'driver', driverOrg: O, ownerUid: v.owner, carId: 'car1' });
    await db.collection('orgs').doc(O).collection('drivers').doc(uid).set({ carId: 'car1', ownerUid: v.owner });
    const od = { name: v.name, icon: '🚐', bizType: v.biz, destName: '본사', destLat: 37.44, destLon: 126.65, tel: '0212345678' };
    for (const [k, val] of [['orgDriver', od], ['org', od], ['members', v.mem], ['cars', [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]], ['courses', [{ id: 'c1', name: 'A반' }]]])
      await db.collection('orgs').doc(O).collection('data').doc(k).set({ value: JSON.stringify(val) });
    await db.collection('orgs').doc(O).collection('carData').doc('car1').set({ value: JSON.stringify({ members: v.mem, car: { id: 'car1', name: '1호차' }, courses: [{ id: 'c1', name: 'A반' }] }) });
    await db.collection('orgs').doc(O).collection('carState').doc('car1').set({ value: JSON.stringify({ ride: {}, rideOff: {}, carlog: { records: [], plans: {} }, delivDone: {}, dropDone: {}, att: {} }) });
  }
  const delivOf = async (O) => { const d = await db.collection('orgs').doc(O).collection('carState').doc('car1').get(); return JSON.stringify((JSON.parse((d.data() || {}).value || '{}')).delivDone || {}); };
  const H = { 'send-alimtalk': (await import(pathToFileURL(ROOT + '/api/send-alimtalk.js').href)).default, 'send-sms': (await import(pathToFileURL(ROOT + '/api/send-sms.js').href)).default };
  let SRC = REF ? cp.execSync('git -C ' + ROOT + ' show ' + REF + ':index.html', { maxBuffer: 1 << 26 }).toString() : fs.readFileSync(ROOT + '/index.html', 'utf8');
  SRC = SRC.replace('import { getFirestore, doc,', 'import { connectFirestoreEmulator, getFirestore, doc,')
    .replace('import { getAuth, signInWithEmailAndPassword,', 'import { connectAuthEmulator, getAuth, signInWithEmailAndPassword,')
    .replace('const auth = getAuth(app);', 'const auth = getAuth(app); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); connectFirestoreEmulator(db, "127.0.0.1", 8988);');
  if (SRC.indexOf('connectAuthEmulator(auth') < 0) throw new Error('주입 실패');
  const srv = http.createServer((q, s) => { const u = q.url.split('?')[0];
    if (u === '/' || u === '/index.html') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return s.end(SRC); }
    const p = ROOT + u; if (fs.existsSync(p) && fs.statSync(p).isFile()) { s.writeHead(200, { 'Content-Type': /\.js$/.test(p) ? 'text/javascript' : /\.json$/.test(p) ? 'application/json' : 'application/octet-stream' }); return s.end(fs.readFileSync(p)); }
    s.writeHead(404); s.end(); });
  await new Promise((r) => srv.listen(8766, '127.0.0.1', r));
  const b = await chromium.launch({ channel: 'chrome' });
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  await ctx2.addInitScript(() => { window.__opens = []; window.open = function (u) { window.__opens.push(String(u)); return null; }; });
  const API_SEEN = [];
  await ctx2.route('**', async (r) => {
    const url = r.request().url();
    if (url.indexOf('cosroad.vercel.app/api/driver-auth') >= 0) {
      const body = JSON.parse(r.request().postData() || '{}');
      const O = Object.keys(ORGS).find((k) => ORGS[k].code === body.orgCode);
      const J = (o) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
      if (body.action === 'login' && O) return J({ ok: true, token: customToken('drv_' + O + '_car1', { driver: true, org: O, carId: 'car1' }), org: O, carId: 'car1' });
      if (body.action === 'kioskLogin' && O) return J({ ok: true, token: customToken('ksk_' + O, { kiosk: true, org: O }), org: O, orgName: ORGS[O].name, bizType: ORGS[O].biz });
      return J({ ok: false });
    }
    const m = /cosroad\.vercel\.app\/api\/(send-alimtalk|send-sms)/.exec(url);
    if (m) {
      const hd = r.request().headers(); const body = JSON.parse(r.request().postData() || '{}');
      let who = '-'; try { const p = JSON.parse(Buffer.from(String(hd.authorization || '').slice(7).split('.')[1], 'base64url').toString()); who = (p.user_id || p.sub); } catch (e) {}
      API_SEEN.push(m[1]); log('→ 보냄 /api/' + m[1], '본문 org=' + body.org, 'biz=' + (body.biz || ''), '받는 이=' + (body.receiver || ''), '토큰=' + who);
      const out = { code: 200, body: '' };
      const res = { setHeader() {}, status(c) { out.code = c; return this; }, json(o) { out.body = JSON.stringify(o); return this; }, send(o) { out.body = String(o); return this; }, end(o) { if (o) out.body = String(o); return this; } };
      await H[m[1]]({ method: 'POST', headers: Object.assign({}, hd, { origin: 'https://cosroad.com' }), body }, res);
      log('← 서버 답', out.code, out.body.slice(0, 120));
      return r.fulfill({ status: out.code, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: out.body || '{}' });
    }
    if (url.indexOf('cosroad.vercel.app/api/') >= 0) { if (url.indexOf('/api/weather') < 0) API_SEEN.push(url.replace(/.*\/api\//, '')); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":false}' }); }
    if (url.startsWith('http://127.0.0.1') || url.indexOf('gstatic.com/firebasejs') >= 0) return r.continue();
    return r.abort();
  });
  const look = (p) => p.evaluate(() => ({
    org: (function(){ try{ return getFbOrgId(); }catch(e){ return '?'; } })(), biz: (function(){ try{ return getBizType(); }catch(e){ return '?'; } })(),
    uid: (window._auth && window._auth.currentUser) ? window._auth.currentUser.uid : null, mode: (typeof currentMode !== 'undefined') ? currentMode : '?',
    frozen: !!document.getElementById('tab-switch-block'), login: !!(document.getElementById('login-screen') && !document.getElementById('login-screen').classList.contains('hide')),
    app: (document.getElementById('main-app') || {style:{}}).style.display || '', kiosk: !!document.getElementById('kiosk-screen'), master: !!document.getElementById('master-root'),
    err: [((document.getElementById('login-err')||{}).textContent||''), ((document.getElementById('drv-login-err')||{}).textContent||'')].join(' | '),
    members: (typeof members !== 'undefined') ? members.map((m) => m.name).join(',') : ''
  }));
  const ready = async (p) => { await p.waitForFunction(() => window._fbReady === true, {}, { timeout: 40000 }); await p.waitForTimeout(1500); };
  async function driverLogin(p, code, keep) { await ready(p); await p.evaluate(() => loginPick('driver')); await p.fill('#drv-orgcode', code); await p.fill('#drv-pin', '1111'); if (keep) await p.check('#keep-login-drv'); await p.click('#drv-login-btn'); await p.waitForTimeout(5000); }
  async function adminLogin(p, email, keep) { await ready(p); await p.evaluate(() => loginPick('admin')); await p.fill('#admin-email', email); await p.fill('#admin-pw', 'pw123456'); if (keep) await p.check('#keep-login'); await p.evaluate(() => loginAdmin()); await p.waitForTimeout(6000); }
  async function kioskLogin(p, code) { await ready(p); await p.evaluate(() => { try { loginPick('kiosk'); } catch (e) {} }); await p.fill('#ksk-orgcode', code); await p.fill('#ksk-code', '123456'); await p.evaluate(() => loginKiosk()); await p.waitForTimeout(4000); }
  const deliver = (p) => p.evaluate(() => { const m = (members || [])[0]; if (!m) return '명단 없음'; currentDay = todayDay(); try { sendDeliveryDone(m.id); } catch (e) { return '던짐 ' + e.message; } return '누름 ' + m.name; });
  const page = async () => { const p = await ctx2.newPage(); p.on('dialog', (d) => d.accept()); return p; };
  const U = 'http://127.0.0.1:8766/index.html';

  log('════ ' + SCEN + ' · 앱 ' + (REF || '작업트리'));
  if (SCEN === 'TA' || SCEN === 'TB') {
    const A = await page(); await A.goto(U + '?org=logistics_test'); await driverLogin(A, '752975', SCEN === 'TB');
    log('탭A 로그인 뒤', JSON.stringify(await look(A)));
    const B = await page(); await B.goto(U + '?org=academy_test'); await driverLogin(B, '752001', SCEN === 'TB');
    await A.waitForTimeout(2500);
    const a1 = await look(A); log('탭A (탭B 로그인 뒤)', JSON.stringify(a1));
    const b1 = await look(B); log('탭B', JSON.stringify(b1));
    if (SCEN === 'TA') {
      say(a1.frozen, '★ 탭A 멈춤 화면(다른 탭이 다른 계정으로 로그인)');
      say(b1.mode === 'driver' && !b1.frozen && b1.org === 'academy_test', '  탭B 는 정상(학원 기사)', JSON.stringify(b1));
      const r = await deliver(A); await A.waitForTimeout(4500);
      const opens = await A.evaluate(() => window.__opens.slice());
      say(SENT.length === 0 && API_SEEN.length === 0 && opens.length === 0, '★ 탭A 납품완료 → 창구 요청 0 · 발송 0 · 문자 창 0', r + ' · api ' + API_SEEN.join(',') + ' · opens ' + opens.length);
      say((await delivOf('logistics_test')) === '{}' && (await delivOf('academy_test')) === '{}', '★ 서버 쓰기 0(두 업체 carState 그대로)');
    } else {
      await A.reload(); await ready(A); await A.waitForTimeout(6000);
      const a2 = await look(A); log('탭A 새로고침 뒤', JSON.stringify(a2));
      say(a2.login && a2.app !== 'block' && a2.mode === '' , '★ 나) 탭A 새로고침 + 로그인 유지 → 들어가지 않고 로그인 화면', JSON.stringify(a2));
      say(/주소\(logistics_test\)와 로그인된 계정의 업체\(academy_test\)가 달라/.test(a2.err), '  까닭 글', a2.err);
      const keep = await A.evaluate(() => localStorage.getItem('tkd_keeplogin_logistics_test'));
      say(keep === null, '  물류 주소 유지 키 지움(다음에도 안 들어감)', keep);
      const r = await deliver(A); await A.waitForTimeout(4000);
      say(SENT.length === 0 && (await delivOf('academy_test')) === '{}' && (await delivOf('logistics_test')) === '{}', '★ 발송 0 · 쓰기 0', r + ' · api ' + API_SEEN.join(','));
      const b2 = await look(B); say(!b2.frozen && b2.mode === 'driver', '  탭B 그대로(같은 계정이라 멈춤 0)', JSON.stringify(b2));
    }
  }
  if (SCEN === 'D1') {
    const A = await page(); await A.goto(U + '?org=logistics_test'); await driverLogin(A, '752975', true);
    const a1 = await look(A); say(a1.mode === 'driver' && !a1.frozen && a1.org === 'logistics_test' && a1.biz === 'logistics', '★ 기사 한 탭 로그인 정상', JSON.stringify(a1));
    await deliver(A); await A.waitForTimeout(4000);
    say(SENT.length === 1 && SENT[0].tpl === 'UI_7550' && SENT[0].rcv === '01022220001', '★ 납품완료 알림톡 1건(물류 → 물류 거래처)', JSON.stringify(SENT));
    say((await delivOf('logistics_test')) !== '{}', '  서버 기록 들어감', await delivOf('logistics_test'));
    await A.reload(); await ready(A); await A.waitForTimeout(6000);
    const a2 = await look(A); say(a2.mode === 'driver' && !a2.frozen && a2.org === 'logistics_test', '★ 새로고침 + 유지 → 그대로 들어감', JSON.stringify(a2));
    const pin = await A.evaluate(() => { try { return padDriverPinApi === undefined ? 'x' : 'ok'; } catch (e) { return 'x'; } });
    /* 납품완료 대체 문자 글 — 알림톡을 일부러 실패시켜(서버 403 흉내) 물류 글을 본다 */
    await A.evaluate(() => { window.sendMsgApi = async function () { return { ok: false, message: '시험 실패' }; }; const m = members[0]; sendKakaoAlimtalk(m, '10:00'); });
    await A.waitForTimeout(2500);
    const op = await A.evaluate(() => window.__opens.map((u) => decodeURIComponent(u)).join(' || '));
    say(/납품 완료 알림/.test(op) && /주문 상품이 정상적으로 납품 완료되었습니다/.test(op) && !/학원/.test(op), '★ 물류 알림톡 실패 → 문자 글 「납품 완료」(학원 글 0)', op.replace(/\n/g, ' / '));
  }
  if (SCEN === 'OW') {
    const A = await page(); await A.goto(U); await adminLogin(A, 'owner@x.com', true);
    const a1 = await look(A); say(a1.mode === 'admin' && !a1.frozen && a1.org === 'logistics_acme', '★ 업주 한 탭(주소 없음) 로그인 정상', JSON.stringify(a1));
    await A.reload(); await ready(A); await A.waitForTimeout(6000);
    const a2 = await look(A); log('i (참고 · 734a079 도 같음) 업주 주소 없이 새로고침 + 유지 →', JSON.stringify({ mode: a2.mode, login: a2.login, frozen: a2.frozen })); say(!a2.frozen, '  새로고침 뒤 멈춤 0');
    const B = await page(); await B.goto(U + '?org=logistics_acme'); await B.waitForTimeout(500); await ready(B); await B.waitForTimeout(5000);
    const b1 = await look(B); say(b1.mode === 'admin' && !b1.frozen && b1.org === 'logistics_acme', '  같은 업체 주소(?org=logistics_acme) 둘째 탭 — 유지 키 없으면 로그인 화면/있으면 들어감(멈춤 0)', JSON.stringify(b1));
    const a3 = await look(A); say(!a3.frozen, '  첫 탭 멈춤 0(같은 계정)', JSON.stringify(a3));
  }
  if (SCEN === 'MS') {
    const A = await page(); await A.goto(U + '?org=logistics_test'); await adminLogin(A, 'master@x.com', true);
    const a1 = await look(A); say(a1.mode === 'admin' && !a1.frozen && a1.org === 'logistics_test', '★ 마스터 ?org=logistics_test 정상', JSON.stringify(a1));
    const B = await page(); await B.goto(U + '?org=academy_test'); await adminLogin(B, 'master@x.com', true);
    const b1 = await look(B); const a2 = await look(A);
    say(b1.mode === 'admin' && b1.org === 'academy_test' && !b1.frozen && !a2.frozen, '★ 마스터 같은 계정 두 탭(물류·학원 시험) — 둘 다 멈춤 0', JSON.stringify({ a: a2, b: b1 }));
    await A.reload(); await ready(A); await A.waitForTimeout(6000);
    const a3 = await look(A); say(a3.mode === 'admin' && a3.org === 'logistics_test' && !a3.frozen, '★ 마스터 새로고침 + 유지 → 시험 업체 그대로', JSON.stringify(a3));
    const C = await page(); await C.goto(U + '?org=admin'); await ready(C); await C.waitForTimeout(5000);
    const c1 = await look(C); say(c1.master && !c1.frozen, '  ?org=admin 마스터 화면(이미 로그인) · 멈춤 0', JSON.stringify(c1));
    const C2 = await page(); await C2.goto(U + '?org=logistics_acme'); await ready(C2); await C2.waitForTimeout(6000);
    const c2 = await look(C2); log('   (참고) 마스터가 정식 업체 주소 ?org=logistics_acme 를 여는 길 — 유지 키가 그 주소에 없어 로그인 화면이 정상', JSON.stringify(c2));
  }
  if (SCEN === 'TA2') {
    const A = await page(); await A.goto(U + '?org=academy_test'); await adminLogin(A, 'tester@x.com', true);
    const a1 = await look(A); say(a1.mode === 'admin' && !a1.frozen && a1.org === 'academy_test', '★ 테스트 출입 계정 ?org=academy_test 정상', JSON.stringify(a1));
    await A.reload(); await ready(A); await A.waitForTimeout(6000);
    const a2 = await look(A); say(a2.mode === 'admin' && a2.org === 'academy_test' && !a2.frozen, '★ 새로고침 + 유지 → 시험 업체 그대로(테스트 출입은 막지 않음)', JSON.stringify(a2));
    const B = await page(); await B.goto(U + '?org=logistics_test'); await adminLogin(B, 'tester@x.com', true);
    const b1 = await look(B); const a3 = await look(A);
    say(b1.mode === 'admin' && b1.org === 'logistics_test' && !a3.frozen, '  같은 테스트 계정으로 다른 시험 업체 탭 — 둘 다 정상', JSON.stringify({ a: a3, b: b1 }));
  }
  if (SCEN === 'KS') {
    const A = await page(); await A.goto(U); await kioskLogin(A, '752001');
    const a1 = await look(A); say(a1.kiosk && !a1.frozen, '★ 출석 기기(주소 없음) 정상', JSON.stringify(a1));
    const A2 = await page(); await A2.goto(U + '?org=logistics_test'); await ready(A2); await A2.waitForTimeout(500);
    log('   (출석 기기와 같은 브라우저에서 둘째 탭 로그인)'); await driverLogin(A2, '752975', false);
    const a2 = await look(A); say(a2.frozen, '★ 같은 브라우저 다른 탭 기사 로그인 → 출석 기기 탭 멈춤', JSON.stringify(a2));
  }
  if (SCEN === 'LO') {
    const A = await page(); await A.goto(U + '?org=logistics_test'); await driverLogin(A, '752975', false);
    await A.evaluate(() => { try { logout(); } catch (e) {} }); await A.waitForTimeout(5000);
    const a1 = await look(A); say(!a1.frozen && a1.login, '★ 스스로 로그아웃 → 멈춤 0 · 로그인 화면', JSON.stringify(a1));
  }
  await b.close(); srv.close();
});
await env.cleanup();
log(bad ? 'X 실패 ' + bad + ' / ' + n : '✔ ' + n + '/' + n + ' 통과');
process.exit(bad ? 1 : 0);
