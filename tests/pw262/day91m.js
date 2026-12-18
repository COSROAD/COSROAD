/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-M 실제 크롬 — 「하루 운행」 세 화면(기사 · 관리자 · 받는 분)이 **진짜 서버 코드**(api/live.js · 같은 프로세스 · 가짜 Firestore · 가짜 티맵)와 이어져 같은 값을 보이는지
   4업종 × 장면(운행 전 · 출발 · 이동 · 정체 · 위치 공유 끔) × 화면 — 상식 규칙:
     W1 운행 중 카드 「⏱ HH:MM 도착예정」 ≥ 지금 · 「(계획)」 꼬리 0 · W2 기사 카드 = 관리자 카드 = 서버 reta(HH:MM)
     W3 받는 분 화면 「N분 이내」 = ceil((reta − 지금)/1분) · W4 정체면 예정이 늦어지거나 같음 · W5 공유 끝나면 서버 값 안 씀(지난 값으로 「지금」 0)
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
const BIZ = [['academy', 'pick', 'pickup'], ['public', 'pick', 'pickup'], ['logistics', 'depart', 'go'], ['delivery', 'depart', 'go']];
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
    await p.goto('http://127.0.0.1:' + S0.port + '/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof srvEtaPoll === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
    await p.evaluate((o) => {
      const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide'); document.getElementById('main-app').style.display = 'block';
      window._firstSyncOk = true; window._userBizType = o.biz;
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
    const want = Object.keys(run().reta || {}).sort().map((k) => hm(run().reta[k]));
    c = await cards(D.p); const ca = await cards(A.p), nh = await nowHM(D.p);
    say(biz, '이동', 'W1 기사 카드 예정 ≥ 지금 · (계획) 0', c.length > 0 && c.every((x) => { const m = x.match(/⏱ (\d\d:\d\d)/); return m && m[1] >= nh && !/계획/.test(x); }), c.join(' | '));
    say(biz, '이동', 'W2 기사 = 서버 reta', c.map((x) => x.match(/⏱ (\d\d:\d\d)/)[1]).join(',') === want.join(','), c.join(' | ') + ' / ' + want.join(','));
    say(biz, '이동', 'W2 관리자 카드 = 기사 카드', ca.join('|') === c.join('|'), ca.join(' | '));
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
    /* 위치 공유 끔 */
    await D.p.evaluate(() => stopLive('user')); await advance([D.p], 100000); await D.p.evaluate(() => { srvEtaPoll(); etaRecalc(); renderDrive(); }); await D.p.waitForTimeout(80);
    c = await cards(D.p); const nh2 = await nowHM(D.p);
    say(biz, '공유 끔', 'W5 서버 값 안 씀 · 지난 값·「지금」 0', c.every((x) => /계획/.test(x)) || c.length === 0, c.join(' | ') || '(예정 칸 없음 — 계획 없음)');
    say(biz, '하루', '페이지 오류 0', !D.p.__errs.length && !A.p.__errs.length, D.p.__errs.concat(A.p.__errs).join('|'));
    await D.ctx.close(); await A.ctx.close();
  }
  await b.close(); S0.srv.close(); Date.now = realNow;
  console.log('\n| 업종 | 장면 | 규칙 | 결과 | 값 |\n|---|---|---|---|---|'); ROWS.forEach((r) => console.log('| ' + r.join(' | ') + ' |'));
  console.log('\n' + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X ' + (e && e.stack || e)); process.exit(1); });
