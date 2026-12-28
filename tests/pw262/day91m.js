/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_REPO = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* ★ 91-N 대조: COS_DAY_REF=<커밋> 이면 그 커밋의 화면·서버로 같은 하루를 돌린다(새 규칙이 옛 판에서 ✗ 로 잡히는지) · 없으면 작업트리 */
const COS_ROOT = (() => { const ref = process.env.COS_DAY_REF; if (!ref) return COS_REPO; const fs0 = require('fs'), os0 = require('os'), cp0 = require('child_process');
  const d = fs0.mkdtempSync(os0.tmpdir().replace(/\\/g, '/') + '/c91m-').replace(/\\/g, '/'); cp0.execSync('git -C ' + COS_REPO + ' archive ' + ref + ' | tar -x -C "' + d + '"'); try { fs0.symlinkSync(COS_REPO + '/node_modules', d + '/node_modules', 'junction'); } catch (e) {} return d; })();
/* 코스로드91-M 실제 크롬 — 「하루 운행」 세 화면(기사 · 관리자 · 받는 분)이 **진짜 서버 코드**(api/live.js · 같은 프로세스 · 가짜 Firestore · 가짜 티맵)와 이어져 같은 값을 보이는지
   4업종 × 장면(운행 전 · 출발 · 이동 · 정체 · 위치 공유 끔) × 화면 — 상식 규칙:
     W1 운행 중 카드 「⏱ HH:MM 도착예정」 ≥ 지금 · 「(계획)」 꼬리 0 · W2 기사 카드 = 관리자 카드 = 서버 reta(HH:MM)
     W3 받는 분 화면 「N분 이내」 = ceil((reta − 지금)/1분) · W4 정체면 예정이 늦어지거나 같음 · W5 공유 끝나면 서버 값 안 씀(지난 값으로 「지금」 0)
   ★★ 91-N 넓힘(91-M 제안 1·3·4 · 91-N 4번): 학원 **하원** 줄 더함 · W6 학원·공공 등원 위 「도착」 = 서버 업체 도착(T맵 · reta.__org) ·
     완료 단추를 **실제로 누름**(알림톡 창구 스텁 — 본문·받는 번호 · 픽업은 0) → 「↩ 완료 취소(5분)」 → 확인 창 → 남은 곳 · 다시 완료해도 재발송 0 · 5분 지나면 단추 0 ·
     운행 중 「오늘 빼기·↩ 다시 넣기」(실제 단추) → 서버 운행 차례(order)에서 빠졌다 들어옴 · 계획(🔀 최적화 — 진짜 api/rc-quick) 있는 판에서 공유 끔 → 「(계획)」 글
   ★★ 91-O 보정 넓힘: ① 출발 → 30분 넘김 → 운행 화면 띠 「위치 공유가 끝났어요(30분)」·[지금 다시 켜기] · 서버 구간 끝(leg) ② 받는 분 「공유 끝 · 도착 예정」
     ③ 완료 → 같은 runId 다시 · 끝 = 지금 + 30분 · 다음 곳 출발 알림(학원·공공은 90-P 자동이 끊겨도 이 길) · 받는 분 다시 live
     ④ 끄기 → 띠 「껐어요」 · 공유 없을 때 「🔀」 = 폰 지금 위치 기준(꼬리 「(HH:MM 셈)」 · 1분 다시 셈에도 그대로 · 캡처 장면: 남은 1곳)
   ★ 바깥 요청 전부 차단 · 실서버·티맵·발송 0 */
const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const fs = require('fs'), path = require('path'), http = require('http');
const { registerHooks } = require('module');
let bad = 0, n = 0; const ROWS = [];
const say = (biz, scene, rule, ok, got) => { n++; if (!ok) bad++; ROWS.push([biz, scene, rule, ok ? '✓' : '✗', String(got == null ? '' : got).slice(0, 70)]); console.log('  ' + (ok ? 'o' : 'X') + ' ' + (biz + ' · ' + scene + ' · ' + rule).padEnd(70) + (ok ? '' : String(got).slice(0, 140))); };

/* ── 가짜 firebase-admin · Firestore · 티맵 ── */
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={}; export const Timestamp={ fromDate:(d)=>({ toDate:()=>d }) };'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
Object.assign(process.env, { FIREBASE_SERVICE_ACCOUNT: '{"project_id":"x"}', RC_TMAP_KEY: 'test-key-x', OTP_SECRET: 'x'.repeat(32) });
const S = { docs: {}, tokens: {}, seq: 0 };
const snap = (p) => { const has = Object.prototype.hasOwnProperty.call(S.docs, p); return { exists: has, id: p.slice(p.lastIndexOf('/') + 1), data: () => (has ? JSON.parse(JSON.stringify(S.docs[p])) : undefined), ref: ref(p) }; };
function ref(p) { return { _p: p, id: p.slice(p.lastIndexOf('/') + 1), get: async () => snap(p), set: async (d, o) => { S.docs[p] = (o && o.merge) ? Object.assign({}, S.docs[p] || {}, d) : JSON.parse(JSON.stringify(d)); }, update: async (d) => { S.docs[p] = Object.assign({}, S.docs[p] || {}, d); }, delete: async () => { delete S.docs[p]; }, collection: (c) => col(p + '/' + c) }; }
function col(prefix) {
  const rowsOf = (pred) => Object.keys(S.docs).filter((p) => p.indexOf(prefix + '/') === 0 && p.slice(prefix.length + 1).indexOf('/') < 0 && pred(S.docs[p]));
  const q = (pred, lim) => ({ where: (f, op, v) => q((d) => pred(d) && d && (op === '<' ? d[f] < v : op === '<=' ? d[f] <= v : op === '>=' ? d[f] >= v : d[f] === v), lim), orderBy: () => q(pred, lim), limit: (k) => q(pred, k),
    get: async () => { let rows = rowsOf(pred); if (lim) rows = rows.slice(0, lim); const docs = rows.map(snap); return { forEach: (f) => docs.forEach(f), docs, size: docs.length, empty: !docs.length }; } });
  const base = q(() => true); base.doc = (id) => ref(prefix + '/' + id); base.add = async (d) => { const id = 'a' + (++S.seq); S.docs[prefix + '/' + id] = d; return ref(prefix + '/' + id); }; return base;
}
FB.db = { collection: (c) => col(c), runTransaction: async (fn) => { const w = []; const tx = { get: async (r) => snap(r._p), set: (r, d, o) => { w.push([r._p, (o && o.merge) ? Object.assign({}, S.docs[r._p] || {}, d) : d]); }, update: (r, d) => { w.push([r._p, Object.assign({}, S.docs[r._p] || {}, d)]); } }; const out = await fn(tx); w.forEach(([p, d]) => { S.docs[p] = JSON.parse(JSON.stringify(d)); }); return out; } };
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; } };
let T = Date.UTC(2026, 11, 2, 23, 0, 0); const realNow = Date.now; const fakeNow = () => T; Date.now = fakeNow;
const withReal = async (fn) => { Date.now = realNow; try { return await fn(); } finally { Date.now = fakeNow; } };   /* 그 사이 서버 요청이 와도 아래 callLive 가 가짜 시계로 다시 잡는다 */    /* 2026-12-03 08:00 KST · 목 */
const DAY = '목';
const SEG = (a, b, k) => { const o = []; for (let i = 0; i <= k; i++) o.push([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k]); return o; };
const ymd = (ms) => { const d = new Date(ms); const p = (x) => String(x).padStart(2, '0'); return '' + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()); };
const distM = (a, b) => Math.hypot((b[0] - a[0]) * 111320, (b[1] - a[1]) * 88000);
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt) => {
  const u = String(url);
  if (!/apis\.openapi\.sk\.com/.test(u)) return realFetch(url, opt);
  const q = JSON.parse(String(opt.body));
  const st = String(q.startTime) + '00', t0 = Date.UTC(+st.slice(0, 4), +st.slice(4, 6) - 1, +st.slice(6, 8), +st.slice(8, 10), +st.slice(10, 12), 0);
  const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: ymd(t0) } }];
  let cum = 0;
  for (let i = 1; i < pts.length; i++) {
    cum += Math.round(distM(pts[i - 1], pts[i]) / 8);
    const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
    F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: ymd(t0 + cum * 1000), deliveryTime: '0', waitTime: '0' } });
    F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(pts[i - 1], pts[i], 20).map((p) => [p[1], p[0]]) }, properties: { index: String(i), viaPointId: id, pointType: pt, distance: String(Math.round(distM(pts[i - 1], pts[i]))) } });
  }
  const j = { type: 'FeatureCollection', properties: { totalDistance: '3000', totalTime: String(cum) }, features: F };
  return { ok: true, status: 200, text: async () => JSON.stringify(j), json: async () => j };
};
const P0 = [37.4400, 126.6500], PTS = [[37.4500, 126.6600], [37.4600, 126.6700], [37.4700, 126.6800]];
const BIZ = [['academy', 'pick', 'pickup'], ['academy', 'drop', 'dropoff'], ['public', 'pick', 'pickup'], ['logistics', 'depart', 'go'], ['delivery', 'depart', 'go']];   /* ★ 91-N: 학원 하원 더함 */
const SENT = [];   /* ★ 91-N: 알림톡·문자 창구로 간 요청(스텁 · 진짜 발송 0) */
function seed(biz) {
  const org = biz + '_test';
  S.docs = {};
  const M = PTS.map((p, i) => ({ id: i + 1, name: '곳' + (i + 1), carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-2000-000' + (i + 1), location: 'L' + (i + 1), lat: p[0], lon: p[1], on: true, offOn: true }));
  S.docs['users/OWNER'] = { orgId: org, bizType: biz, approved: true, withdrawn: false, paidUntil: T + 30 * 864e5, plan: 'paid' };
  S.docs['orgs/' + org + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + org + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]) };
  S.docs['orgs/' + org + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: biz, destLat: P0[0], destLon: P0[1], destName: '본사', tel: '032-000-0000' }) };
  S.docs['orgs/' + org + '/drivers/drv_' + org + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: T - 1000 };
  S.docs['users/drv_' + org + '_car1'] = { role: 'driver', driverOrg: org, ownerUid: 'OWNER', carId: 'car1' };
  S.docs['orgs/' + org + '/carState/car1'] = { value: JSON.stringify({ ride: {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {} }) };
  S.tokens.DRV = { uid: 'drv_' + org + '_car1', driver: true, org: org, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  S.tokens.OWN = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  S.docs['admins/OWNER'] = { role: 'master' };   /* _test 업체 관리자 = 마스터(시험 업체 규칙) */
  return { org, M };
}
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
function serve() {
  const srv = http.createServer((req, res) => {
    let q = String(req.url || '/').split('?')[0]; if (q === '/') q = '/index.html';
    let f = path.join(COS_ROOT, decodeURIComponent(q)); if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port })));
}
const hm = (ms) => { const d = new Date(ms + 9 * 3600e3); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };

(async () => {
  const LV = await import(pathToFileURL(COS_ROOT + '/lib/live-core.js').href);
  const LIVE = (await import(pathToFileURL(COS_ROOT + '/api/live.js').href)).default;
  const RCQ = (await import(pathToFileURL(COS_ROOT + '/api/rc-quick.js').href)).default;   /* ★ 91-N: 🔀 최적화 = 진짜 rc-quick(가짜 티맵) */
  const callRcq = async (body) => { Date.now = fakeNow; const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {}; r.send = (x) => { r.body = x; return r; };
    await RCQ({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '10.2.' + ((++S.seq) % 250) + '.1' }, body: body }, r); return r; };
  const callLive = async (body, auth) => { Date.now = fakeNow; const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
    await LIVE({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '10.1.' + ((++S.seq) % 250) + '.1', 'user-agent': 'Mozilla/5.0', authorization: auth || '' }, body: body }, r); return r; };
  const S0 = await serve();
  const b = await chromium.launch();
  const open = async (role, org) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
    const p = await ctx.newPage(); p.__errs = [];
    p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
    await withReal(() => p.clock.install({ time: new Date(T) }));   /* Playwright 시계는 진짜 Date.now 로 셈한다 — 그 동안만 되돌림 */
    await p.route('**', (r) => { const u = r.request().url(); return (u.startsWith('http://127.0.0.1:') ? r.continue() : r.abort()); });
    await p.route('https://cosroad.vercel.app/api/live', async (r) => {   /* 진짜 서버 코드(같은 프로세스) */
      const res = await callLive(JSON.parse(r.request().postData() || '{}'), r.request().headers()['authorization']);
      if (process.env.DBG) { const bb = JSON.parse(r.request().postData() || '{}'); console.log('REQ', role, bb.action, bb.op || '', JSON.stringify(bb.order || ''), res.code, JSON.stringify(res.body).slice(0, 120)); }
      return r.fulfill({ status: res.code, contentType: 'application/json', body: JSON.stringify(res.body || {}) });
    });
    await p.route('https://cosroad.vercel.app/api/rc-quick', async (r) => { const res = await callRcq(JSON.parse(r.request().postData() || '{}')); return r.fulfill({ status: res.code, contentType: 'application/json', body: typeof res.body === 'string' ? res.body : JSON.stringify(res.body || {}) }); });
    await p.route(/https:\/\/cosroad\.vercel\.app\/api\/send-(alimtalk|sms)/, async (r) => { SENT.push({ role: role, url: r.request().url(), body: JSON.parse(r.request().postData() || '{}') }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, code: 0, result_code: 1, message: 'ok' }) }); });   /* ★ 91-N: 알림톡·문자 스텁 */
    await p.goto('http://127.0.0.1:' + S0.port + '/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof srvEtaPoll === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
    await p.evaluate((o) => {
      const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide'); document.getElementById('main-app').style.display = 'block';
      window.dlvPhotoOn = function () { return false; };   /* ★ 95-A: 이 묶음은 사진 끔(종전 완료 길) — 사진 켬 길은 run95a */ window._firstSyncOk = true; window._userBizType = o.biz;
      if (o.role === 'driver') { window._driverOrg = o.org; window._isDriverAcct = true; window._driverCarId = 'car1'; currentMode = 'driver'; window._auth = { currentUser: { uid: 'drv_' + o.org + '_car1', isAnonymous: false, getIdToken: async () => 'DRV' } }; }
      else { window._userOrgId = o.org; currentMode = 'admin'; window._auth = { currentUser: { uid: 'OWNER', isAnonymous: false, getIdToken: async () => 'OWN' } }; }
      orgSettings = Object.assign({}, orgSettings || {}, { bizType: o.biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
      cars = [{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]; courses = [{ id: 'c1', name: 'A반', depart: '08:00', arrive: '09:00' }];
      members = o.M; const og = getFbOrgId();
      localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars)); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_courses__' + og, JSON.stringify(courses));
      currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = todayDay(); driveLeg = o.dl;
      try { Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: function (ok) { ok({ coords: { latitude: 37.44, longitude: 126.65 } }); }, watchPosition: function () { return 1; }, clearWatch: function () {} }, configurable: true }); } catch (e) {}
      window.confirm = function () { return true; }; window.showToast = function () {};
      document.getElementById('drive-screen').style.display = 'flex'; renderDrive();
    }, Object.assign({ role: role, org: org }, open.o));
    return { ctx, p };
  };
  const cards = (p) => p.evaluate(() => [...document.querySelectorAll('.card-eta')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  const nowHM = (p) => p.evaluate(() => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); });
  const advance = async (pages, ms) => { T += ms; for (const p of pages) { await withReal(() => p.clock.runFor(ms)); } };

  for (const [biz, leg, dl] of BIZ) {
    const { org, M } = seed(biz);
    open.o = { biz: biz, M: M, dl: dl };
    const D = await open('driver', org);
    const A = await open('admin', org);
    let c = await cards(D.p);
    const nh0 = await nowHM(D.p);
    say(biz, '운행 전', 'W5 서버 값 없음 · 「도착 = 지금」 0', c.every((x) => x.indexOf('⏱ ' + nh0) < 0), c.join(' | '));
    /* 출발 — 기사 화면이 위치 공유를 연다(진짜 start) · 출발 알림 때 길 받기(reroute) */
    if (process.env.DBG) console.log('PRE', T, JSON.stringify(await D.p.evaluate(() => ({ pnow: Date.now(), ord: liveRunOrder(), leg: liveLeg(), dl: driveLeg, day: currentDay, td: todayDay(), act: getActiveStudents().map((s) => s.id + ':' + cardGroup(s)), can: liveCan() }))));
    const ok = await D.p.evaluate(async (lg) => { const r = await liveStart(lg); return !!r && !!_live; }, leg);
    say(biz, '출발', '위치 공유 열림(진짜 start)', ok, '');
    const key = await D.p.evaluate(() => _live && _live.key);
    await callLive({ action: 'reroute', org: org, carId: 'car1', key: key });
    let pos = P0;
    const push = async (to) => { pos = to; return callLive({ action: 'push', org: org, carId: 'car1', key: key, lat: to[0], lon: to[1], acc: 10 }); };
    await advance([D.p, A.p], 15000); await push(P0);
    for (let i = 1; i <= 3; i++) { await advance([D.p, A.p], 15000); await push([P0[0] + (PTS[0][0] - P0[0]) * i / 6, P0[1] + (PTS[0][1] - P0[1]) * i / 6]); }
    const run = () => S.docs['carLive/' + org + '_car1'] || {};
    if (process.env.DBG) console.log('DBG', JSON.stringify(Object.keys(run())), JSON.stringify(run().order), !!run().rgeo, JSON.stringify(run().reta), JSON.stringify(S.docs['liveReroute/' + org + '_car1']||null));
    await D.p.evaluate(() => srvEtaPoll()); await A.p.evaluate(() => srvEtaPoll()); await D.p.waitForTimeout(80); await A.p.waitForTimeout(80);
    const want = Object.keys(run().reta || {}).filter((k) => k !== '__org').sort().map((k) => hm(run().reta[k]));   /* ★ 91-N: 업체 도착 칸은 카드가 아니라 위 「도착」 */
    c = await cards(D.p); const ca = await cards(A.p), nh = await nowHM(D.p);
    say(biz, '이동', 'W1 기사 카드 예정 ≥ 지금 · (계획) 0', c.length > 0 && c.every((x) => { const m = x.match(/⏱ (\d\d:\d\d)/); return m && m[1] >= nh && !/계획/.test(x); }), c.join(' | '));
    say(biz, '이동', 'W2 기사 = 서버 reta', c.map((x) => x.match(/⏱ (\d\d:\d\d)/)[1]).join(',') === want.join(','), c.join(' | ') + ' / ' + want.join(','));
    say(biz, '이동', 'W2 관리자 카드 = 기사 카드', ca.join('|') === c.join('|'), ca.join(' | '));
    /* ★ 91-N W6: 학원·공공 등원 = 위 「도착」이 서버가 T맵으로 셈한 업체 도착 · 하원·물류·택배 = 칸 0(종전) */
    { const arr = await D.p.evaluate(() => { const it = [...document.querySelectorAll('.summary-item')].find((e) => /도착/.test(e.textContent)); return it ? it.querySelector('.summary-num').textContent.trim() : ''; });
      const ro = run().reta || {};
      if (leg === 'pick') say(biz, '이동', 'W6 위 「도착」 = 서버 업체 도착(T맵 · 계획 09:00 아님)', !!ro.__org && arr === hm(ro.__org) && arr !== '09:00', arr + ' vs ' + (ro.__org ? hm(ro.__org) : '-'));
      else say(biz, '이동', 'W6 업체 도착 칸 0(하원·물류·택배 종전)', !('__org' in ro), Object.keys(ro).join(',')); }
    /* 받는 분 화면 */
    const tok = (await LV.issueView(FB, org, M[1], leg, { now: T })).token;
    const v = (await callLive({ action: 'view', t: tok })).body;
    say(biz, '이동', 'W3 받는 분 N분 = ceil(reta − 지금)', v.minLeft === Math.ceil((run().reta['2'] - T) / 60000), v.minLeft + ' vs ' + Math.ceil((run().reta['2'] - T) / 60000));
    /* 정체 2분 */
    const before = c.map((x) => x.match(/⏱ (\d\d:\d\d)/)[1]);
    for (let i = 0; i < 8; i++) { await advance([D.p, A.p], 15000); await push(pos); }
    await D.p.evaluate(() => srvEtaPoll()); await D.p.waitForTimeout(80);
    c = await cards(D.p);
    const after = c.map((x) => x.match(/⏱ (\d\d:\d\d)/)[1]);
    say(biz, '정체 2분', 'W4 예정이 늦어지거나 같음', after.every((x, i) => x >= before[i]) && after.some((x, i) => x > before[i]), before.join(',') + ' → ' + after.join(','));
    /* ★★ 91-N 운행 중 빼기·넣기 — 실제 단추(셋째 곳) → 서버 운행 차례에서 빠졌다 들어옴 */
    const ordHas = (id) => (run().order || []).map(String).indexOf(String(id)) >= 0;
    await D.p.evaluate(() => { const i = members.findIndex((m) => m.id === 3); toggleStudent(i); }); await D.p.waitForTimeout(150);
    const g3 = await D.p.evaluate(() => cardGroup(legView(_mById(3))));
    say(biz, '빼기', '카드 「⏸ 오늘 뺀 곳」 · 서버 차례에서 빠짐', g3 === 'off' && !ordHas(3), g3 + ' / order ' + JSON.stringify(run().order));
    await D.p.evaluate(() => { _cardFold.off = true; renderDrive(); }); await D.p.click('.card-back'); await D.p.waitForTimeout(150);
    const g3b = await D.p.evaluate(() => cardGroup(legView(_mById(3))));
    say(biz, '넣기', '「↩ 다시 넣기」(실제 단추) → 남은 곳 · 서버 차례에 다시', g3b === 'rem' && ordHas(3), g3b + ' / order ' + JSON.stringify(run().order));
    /* ★★ 91-N 완료 단추 실제 누름 → 알림 스텁 · 「↩ 완료 취소(5분)」 · 다시 완료 재발송 0 · 5분 뒤 단추 0 */
    const fn = leg === 'pick' ? 'sendPickupDone(1)' : leg === 'drop' ? 'sendDropoffDone(1)' : 'sendDeliveryDone(1)';
    const kind = leg === 'pick' ? 'pick' : leg === 'drop' ? 'drop' : 'deliv';
    SENT.length = 0;
    await D.p.click('.student-card [onclick$="' + fn + '"]'); await D.p.waitForTimeout(200);
    /* ★ 92-T: 택배 송장번호가 빈 곳은 「송장번호가 없어요」를 한 번 묻는다 → 「그대로 완료」(종전 흐름 그대로 이어 간다) */
    if (await D.p.$('#inv-miss-go')) { await D.p.click('#inv-miss-go'); await D.p.waitForTimeout(200); }
    const doneMsgs = SENT.filter((x) => /send-alimtalk/.test(x.url) && x.body && x.body.mode !== 'depart');
    if (leg === 'pick') say(biz, '완료', '✅ 픽업완료(실제 누름) — 완료 알림톡 0(픽업은 알림 없음)', doneMsgs.length === 0, SENT.length);
    else say(biz, '완료', (leg === 'drop' ? '🏠 하차완료' : '완료') + '(실제 누름) — 알림톡 1건 · 받는 번호 = 곳1 · 본문에 이름', doneMsgs.length === 1 && String(doneMsgs[0].body.receiver || '').replace(/\D/g, '') === '01020000001' && JSON.stringify(doneMsgs[0].body).indexOf('곳1') >= 0, JSON.stringify(doneMsgs.map((x) => x.body)).slice(0, 160));
    const undoN = () => D.p.evaluate(() => document.querySelectorAll('.done-undo').length);
    say(biz, '완료 직후', '「↩ 완료 취소(5분)」 한 줄', (await undoN()) === 1, await undoN());
    await D.p.click('.done-undo button'); await D.p.waitForTimeout(60);
    const cm = await D.p.evaluate(() => { const m = document.getElementById('confirm-modal'); return (m && m.style.display !== 'none') ? m.textContent.replace(/\s+/g, ' ') : ''; });
    say(biz, '완료 취소', '확인 창 「…이미 나갔어요. 완료만 되돌립니다.」', /이미 나갔어요\. 완료만 되돌립니다\./.test(cm) && (leg === 'pick' || /완료 알림/.test(cm)), cm.slice(0, 80));
    await D.p.click('#confirm-ok-btn'); await D.p.waitForTimeout(150);
    const st1 = await D.p.evaluate((k) => ({ g: cardGroup(legView(_mById(1))), mark: doneWasUndone(k, 1), undo: document.querySelectorAll('.done-undo').length }), kind);
    say(biz, '완료 취소', '카드 남은 곳으로 · 되돌림 표시 · 단추 0', st1.g === 'rem' && st1.mark === true && st1.undo === 0, JSON.stringify(st1));
    SENT.length = 0;
    await D.p.click('.student-card [onclick$="' + fn + '"]'); await D.p.waitForTimeout(200);
    /* ★ 92-T: 택배 송장번호가 빈 곳은 「송장번호가 없어요」를 한 번 묻는다 → 「그대로 완료」(종전 흐름 그대로 이어 간다) */
    if (await D.p.$('#inv-miss-go')) { await D.p.click('#inv-miss-go'); await D.p.waitForTimeout(200); }
    const again = SENT.filter((x) => /send-(alimtalk|sms)/.test(x.url));
    const g1 = await D.p.evaluate(() => cardGroup(legView(_mById(1))));
    say(biz, '다시 완료', '완료로 · 알림톡·문자·출발 알림 재발송 0', g1 === 'done' && again.length === 0, g1 + ' / ' + again.length);
    await advance([D.p], 5 * 60 * 1000 + 61000); await D.p.waitForTimeout(80);
    say(biz, '5분 뒤', '「↩ 완료 취소」 단추 사라짐', (await undoN()) === 0, await undoN());
    /* ★★★ 91-O 보정 ① 30분 넘김 → 기사 띠 · 서버 구간 끝 · 받는 분 「공유 끝 · 도착 예정」 */
    const runId0 = run().runId;
    const legStart = Number(run().legAt) || 0;
    await advance([D.p, A.p], Math.max(0, legStart + 30 * 60000 - T) + 20000); await D.p.waitForTimeout(150);
    const band1 = await D.p.evaluate(() => { const e = document.getElementById('live-head'); return { live: !!_live, txt: e ? e.textContent.replace(/\s+/g, ' ').trim() : '', btn: !!(e && e.querySelector('button')) }; });
    if (process.env.COS_DAY_SHOT) { await D.p.evaluate(() => { const h = document.getElementById('live-head'); if (h) h.scrollIntoView({ block: 'start' }); }); await D.p.screenshot({ path: require('path').join(process.env.COS_DAY_SHOT, biz + '_91o_band30.png') }); }   /* 보고문 그림(선택) */
    say(biz, '30분 넘김', '띠 「위치 공유가 끝났어요(30분)」·[지금 다시 켜기] · 공유 꺼짐', !band1.live && /위치 공유가 끝났어요\(30분\)/.test(band1.txt) && band1.btn, JSON.stringify(band1));
    say(biz, '30분 넘김', '서버 — 구간 끝(endWhy leg · 같은 runId · 좌표 0)', run().ended === true && run().endWhy === 'leg' && run().runId === runId0 && run().lat === null, JSON.stringify({ e: run().ended, w: run().endWhy, lat: run().lat }));
    const tok3 = (await LV.issueView(FB, org, M[2], leg, { now: T })).token;
    const vOff = (await callLive({ action: 'view', t: tok3 })).body;
    say(biz, '받는 분 30분 뒤', '「공유 끝 · 도착 예정 HH:MM」(shareoff · 차 0 · 빈 화면·오류 0)', vOff.state === 'shareoff' && !vOff.car && (vOff.eta === '' || /^\d\d:\d\d$/.test(vOff.eta)), JSON.stringify({ s: vOff.state, eta: vOff.eta }));
    /* ② 완료 → 같은 runId 다시 · 끝 = 지금 + 30분 · 다음 곳 출발 알림 */
    await D.p.evaluate((lg) => { const m = _mById(1); const all = loadDepartChain(); all[departSlotOf(m, lg)] = { day: todayStr(), ord: ['1', '2', '3'], sent: ['1', '2'] }; saveDepartChainLocal(all); }, leg);
    SENT.length = 0;
    const fn2 = leg === 'pick' ? 'sendPickupDone(2)' : leg === 'drop' ? 'sendDropoffDone(2)' : 'sendDeliveryDone(2)';
    await D.p.click('.student-card [onclick$="' + fn2 + '"]'); await D.p.waitForTimeout(400);
    if (await D.p.$('#inv-miss-go')) { await D.p.click('#inv-miss-go'); await D.p.waitForTimeout(400); }   /* ★ 92-T: 송장번호 없음 → 그대로 완료 */
    const lv2 = await D.p.evaluate(() => ({ live: !!_live, exp: _live && _live.expiresAt, now: Date.now(), head: (document.getElementById('live-head') || {}).textContent || '' }));
    say(biz, '완료 → 다시 켜짐', '같은 runId 다시 · 서버 끝 = 지금 + 30분 · 화면 「…HH:MM까지」', lv2.live && run().runId === runId0 && !run().ended && Math.round((run().expiresAt - T) / 60000) === 30 && /까지/.test(lv2.head), JSON.stringify({ live: lv2.live, same: run().runId === runId0, ended: run().ended, min: Math.round((run().expiresAt - T) / 60000), head: lv2.head.replace(/\s+/g, ' ').slice(0, 60) }));
    const dep = SENT.filter((x) => /send-alimtalk/.test(x.url) && x.body && x.body.mode === 'depart');
    say(biz, '완료 → 다음 곳', '다음 곳(3) 출발 알림 — 공유가 끊긴 동안에도 완료 때 감(90-P 대체 길)', dep.length === 1 && JSON.stringify(dep[0].body.ids || dep[0].body).indexOf('3') >= 0, JSON.stringify(dep.map((x) => x.body.ids)));
    const key2 = await D.p.evaluate(() => _live && _live.key);
    await callLive({ action: 'push', org: org, carId: 'car1', key: key2, lat: PTS[1][0], lon: PTS[1][1], acc: 10 });
    say(biz, '받는 분 다시', '같은 링크 — 다시 live', (await callLive({ action: 'view', t: tok3 })).body.state === 'live', '');
    /* ③ 끄기 → 띠 · 공유 없을 때 「🔀」 = 지금 기준(남은 1곳 — 캡처 장면) */
    await D.p.evaluate(() => stopLive('user')); await D.p.waitForTimeout(80);
    const band2 = await D.p.evaluate(() => { const e = document.getElementById('live-head'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; });
    say(biz, '끄기', '띠 「위치 공유를 껐어요 — 다음 완료 때 다시 켜져요」', /위치 공유를 껐어요/.test(band2), band2);
    await advance([D.p], 100000); await D.p.evaluate(() => { srvEtaPoll(); etaRecalc(); renderDrive(); }); await D.p.waitForTimeout(80);
    c = await cards(D.p);
    say(biz, '공유 끔', 'W5 서버 값 안 씀 · 지난 값·「지금」 0', c.every((x) => /계획|셈/.test(x)) || c.length === 0, c.join(' | ') || '(예정 칸 없음 — 계획 없음)');
    await D.p.evaluate(() => { optimizeRoute(); }); await D.p.waitForTimeout(500);
    await D.p.evaluate(() => { etaRecalc(); renderDrive(); }); await D.p.waitForTimeout(80);
    c = await cards(D.p); const nh3 = await nowHM(D.p);
    const pl = await D.p.evaluate(() => { const b = etaBaseMs(); return { base: b, now: Date.now(), list: (_etaPlan && _etaPlan.sec) ? Object.keys(_etaPlan.sec).filter((id) => !isStopCompleted(Number(id))).map((id) => etaHM(b + _etaPlan.sec[id] * 1000)).sort() : [] }; });
    say(biz, '공유 없을 때 셈', '남은 1곳 · 꼬리 0(91-V · 셈 시각은 기록만) · 셈 시각 = 지금 · 예정 = 지금 + 구간 시간(≥ 지금)', c.length === 1 && !/셈\)/.test(c[0]) && Math.abs(pl.base - pl.now) < 5000 && c[0].match(/⏱ (\d\d:\d\d)/)[1] === pl.list[0] && pl.list[0] >= nh3, c.join(' | ') + ' / ' + JSON.stringify(pl));
    await advance([D.p], 61000); await D.p.waitForTimeout(80);
    const c4 = await cards(D.p);
    if (process.env.COS_DAY_SHOT) { await D.p.evaluate(() => { const h = document.getElementById('live-head'); if (h) h.scrollIntoView({ block: 'start' }); }); await D.p.screenshot({ path: require('path').join(process.env.COS_DAY_SHOT, biz + '_91o_calc.png') }); }   /* 보고문 그림(선택) */
    say(biz, '공유 없을 때 셈', '1분 다시 셈 뒤에도 셈 값 그대로 · 「(계획)」으로 안 되돌림(91-V 꼬리 0)', c4.length === 1 && !/계획|셈\)/.test(c4[0]) && c4[0].match(/⏱ (\d\d:\d\d)/)[1] === c[0].match(/⏱ (\d\d:\d\d)/)[1], c4.join(' | '));
    /* ★★ 91-P: 그 셈 값을 차량 기록으로 → 관리자 화면도 같은 값·같은 꼬리 — 기사 폰이 서버로 보내는 차량 문서(driverCarStateLocal) 그대로를
       관리자 페이지의 진짜 합치기 길(mergeCarState → csAtSetLocal = 리스너가 하는 일)에 넣는다 */
    const docD = await D.p.evaluate(() => driverCarStateLocal('car1'));
    say(biz, '91-P 셈 공유', '기사 차량 문서에 etaCalc 한 칸(그날 · 셈 시각 · 곳별 HH:MM)', !!(docD.etaCalc && Object.keys(docD.etaCalc).length === 1 && Object.values(docD.etaCalc)[0].at > 0), JSON.stringify(docD.etaCalc || null).slice(0, 120));
    await A.p.evaluate((doc) => { csAtSetLocal(mergeCarState({ car1: doc }, {})); renderDrive(); }, docD); await A.p.waitForTimeout(80);
    const ca5 = await cards(A.p);
    say(biz, '91-P 셈 공유', '관리자 카드 = 기사와 같은 값·같은 글(91-V 꼬리 0)', ca5.length >= 1 && ca5.indexOf(c4[0]) >= 0, 'D:' + c4.join(' | ') + ' / A:' + ca5.join(' | '));
    const tagA = await A.p.evaluate(() => { const e = document.querySelector('.eta-plan'); return e ? e.textContent : ''; });
    say(biz, '91-P 셈 공유', '관리자 순서 목록 — 셈 꼬리 0 · 「(계획)」 아님(91-V)', tagA === '', tagA);
    if (process.env.COS_DAY_SHOT) { await A.p.screenshot({ path: require('path').join(process.env.COS_DAY_SHOT, biz + '_91p_admin_calc.png') }); }   /* 보고문 그림(선택) */
    say(biz, '하루', '페이지 오류 0', !D.p.__errs.length && !A.p.__errs.length, D.p.__errs.concat(A.p.__errs).join('|'));
    await D.ctx.close(); await A.ctx.close();
  }
  await b.close(); S0.srv.close(); Date.now = realNow;
  console.log('\n| 업종 | 장면 | 규칙 | 결과 | 값 |\n|---|---|---|---|---|'); ROWS.forEach((r) => console.log('| ' + r.join(' | ') + ' |'));
  console.log('\n' + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X ' + (e && e.stack || e)); process.exit(1); });
