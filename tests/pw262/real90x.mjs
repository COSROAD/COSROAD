/* 코스로드90-X — **측정 도구**(묶음 아님 · 돌림판에 안 적는다 · real90t 와 같은 준비) · 장면 XT(테스트 출입 넷·유지·내 업체) · XA(?app=android·유지 안 켬) · XM(마스터) · XO(업주·기사 카드 0)
   (아래는 90-T 도구의 머리 쪽지) 90-T 확인 — t0 도구 그대로(진짜 Firebase SDK · Auth 9099 · Firestore 8988 · 진짜 send-alimtalk) · 앱 = REF(비면 작업트리)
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
    if (url.indexOf('cosroad.vercel.app/api/') >= 0) { const nm = url.split('/api/').pop().split('?')[0]; if (nm !== 'weather') API_SEEN.push(nm); const okk = /^(signup|otp|admin-account)$/.test(nm); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: okk ? '{"ok":true}' : '{"ok":false}' }); }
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
  const card = (p) => p.evaluate(() => { try { switchAdminTab('settings'); } catch (e) { try { renderAdminTab('settings'); } catch (e2) {} }
    const c = document.getElementById('test-switch-card'); return c ? [...c.querySelectorAll('button')].map((b) => b.textContent.trim()).join(' | ') : ''; });
  const go = async (p, id) => { await Promise.all([p.waitForNavigation({ timeout: 30000 }).catch(() => null), p.evaluate((x) => testSwitchGo(x), id)]); await ready(p); await p.waitForTimeout(6000); };
  const here = (p) => p.evaluate(() => ({ url: location.search, org: (function(){ try{ return getFbOrgId(); }catch(e){ return '?'; } })(), biz: (function(){ try{ return getBizType(); }catch(e){ return '?'; } })(), mode: (typeof currentMode !== 'undefined') ? currentMode : '?', login: !!(document.getElementById('login-screen') && !document.getElementById('login-screen').classList.contains('hide')),
    frozen: !!document.getElementById('tab-switch-block'), blocked: !!document.getElementById('testorg-blocked'), master: !!document.getElementById('master-root'),
    keep: Object.keys(localStorage).filter((k) => /keeplogin/.test(k)).map((k) => k.replace('tkd_keeplogin_', '') + '=' + localStorage.getItem(k)).join(','), temp: sessionStorage.getItem('cos_sw_temp') }));
  if (SCEN === 'XT') {
    /* 테스트 출입 계정 · 주소 없이 로그인(유지 켬) → 넷 차례로 → 새로고침 → 내 업체 */
    const A = await page(); await A.goto(U); await adminLogin(A, 'tester@x.com', true);
    let h = await here(A); log('로그인 뒤', JSON.stringify(h));
    const c0 = await card(A); say(/학원 시험/.test(c0) && /택배 시험/.test(c0) && /내 업체로 돌아가기/.test(c0), '★ 테스트 출입 계정 → ⚙ 설정 맨 위 「🧪 시험 업체 바꾸기」(넷 + 내 업체)', c0);
    for (const [id, biz] of [['academy_test', 'academy'], ['public_test', 'public'], ['logistics_test', 'logistics'], ['delivery_test', 'delivery']]) {
      await go(A, id); h = await here(A);
      say(h.url === '?org=' + id && h.org === id && h.biz === biz && h.mode === 'admin' && !h.login && !h.frozen && !h.blocked, '★ → ' + id + ' 같은 창 · 다시 로그인 없이 들어감(출입 판정 그대로 통과)', JSON.stringify(h));
      const c = await card(A); say(new RegExp('✓ ' + ({ academy_test: '학원', public_test: '공공', logistics_test: '물류', delivery_test: '택배' })[id]).test(c), '  지금 업체에 ✓', c.split(' | ').filter((x) => /✓/.test(x)).join(''));
    }
    await A.reload(); await ready(A); await A.waitForTimeout(6000); h = await here(A);
    say(h.org === 'delivery_test' && h.mode === 'admin' && !h.login, '★ 「로그인 유지」 새로고침 → 그 시험 업체 그대로', JSON.stringify(h));
    await go(A, ''); h = await here(A);
    say(h.url === '' && h.org === 'academy_zzz' && h.mode === 'admin' && !h.login, '★ 「🏠 내 업체로 돌아가기」 → 주소 없음 · 내 업체(academy_zzz)', JSON.stringify(h));
  }
  if (SCEN === 'XA') {
    /* 앱 주소 ?app=android 유지 · 유지 안 켬(한 번만 들어가고 다음 새로고침은 로그인 화면) */
    const A = await page(); await A.goto(U + '?app=android'); await adminLogin(A, 'tester@x.com', false);
    await card(A); await go(A, 'logistics_test'); let h = await here(A);
    say(h.url === '?org=logistics_test&app=android' && h.org === 'logistics_test' && h.mode === 'admin' && !h.login, '★ 앱(?app=android) → 물류 시험 · &app=android 유지 · 들어감', JSON.stringify(h));
    say(!/logistics_test=/.test(h.keep) && !h.temp, '  유지 안 켠 사람 — 임시 유지 키는 들어가자마자 지움', h.keep + ' · temp ' + h.temp);
    await A.reload(); await ready(A); await A.waitForTimeout(6000); h = await here(A);
    say(h.login && h.mode === '', '  새로고침 → 로그인 화면(유지 안 켰으니 종전대로)', JSON.stringify(h));
    await adminLogin(A, 'tester@x.com', false); await card(A); await go(A, ''); h = await here(A);
    say(h.url === '?app=android', '  「내 업체로」도 ?app=android 유지', h.url);
  }
  if (SCEN === 'XM') {
    /* 마스터 — 시험 업체에서 카드 · 「🔐 마스터 화면」 */
    const A = await page(); await A.goto(U + '?org=logistics_test'); await adminLogin(A, 'master@x.com', true);
    await A.waitForTimeout(1500);
    const c = await card(A); say(/학원 시험/.test(c) && /🔐 마스터 화면/.test(c) && /✓ 물류/.test(c), '★ 마스터 → 카드 보임 · 지금 물류에 ✓ · 「🔐 마스터 화면」', c);
    await go(A, 'academy_test'); let h = await here(A);
    say(h.org === 'academy_test' && h.mode === 'admin' && !h.login, '  마스터 → 학원 시험 들어감', JSON.stringify(h));
    await go(A, ''); h = await here(A);
    say(h.url === '?org=admin' && h.master, '★ 「🔐 마스터 화면」 → ?org=admin 마스터 화면', JSON.stringify(h));
  }
  if (SCEN === 'XO') {
    /* 일반 업주 · 기사 → 카드 0 */
    const A = await page(); await A.goto(U); await adminLogin(A, 'owner@x.com', false);
    const c = await card(A); say(c === '', '★ 일반 업주(테스트 출입 아님) → 카드 0', c);
    const B = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    await B.context().route('**', async (rr) => { const url = rr.request().url();
      if (url.indexOf('cosroad.vercel.app/api/driver-auth') >= 0) return rr.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, token: customToken('drv_logistics_test_car1', { driver: true, org: 'logistics_test', carId: 'car1' }), org: 'logistics_test', carId: 'car1' }) });
      if (url.startsWith('http://127.0.0.1') || url.indexOf('gstatic.com/firebasejs') >= 0) return rr.continue(); return rr.abort(); });
    await B.goto(U); await ready(B); await B.evaluate(() => loginPick('driver')); await B.fill('#drv-orgcode', '752975'); await B.fill('#drv-pin', '1111'); await B.click('#drv-login-btn'); await B.waitForTimeout(6000);
    const d = await B.evaluate(() => ({ mode: currentMode, allowed: testSwitchAllowed(), html: testSwitchHtml() }));
    say(d.mode === 'driver' && !d.allowed && d.html === '', '★ 기사 → 카드 0', JSON.stringify(d));
    const x = await A.evaluate(() => { const before = renderSettings(); return before.indexOf('test-switch-card') < 0; });
    say(x, '  업주 설정 화면에 카드 글자 0(바이트 그대로)', x);
  }
  await b.close(); srv.close();
});
await env.cleanup();
log(bad ? 'X 실패 ' + bad + ' / ' + n : '✔ ' + n + '/' + n + ' 통과');
process.exit(bad ? 1 : 0);
