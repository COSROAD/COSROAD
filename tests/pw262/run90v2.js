/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-V2(v397) 실제 크롬 — 다시 받은 길의 실제 도로 시간·남은 거리를 화면에
   ① 위치 화면(track) — live + kmLeft → 「약 ○km 남음」(소수 한 자리) · kmLeft 없음·wait·paused → 줄 0 · 폰 360·390 넘침 0 · 오류 0
   ② 기사 화면 — 첫 남은 카드에만 「🧭 다음 곳까지 ○.○km · HH:MM 도착 예정」:
      받은 지 3분 안 = 도로 거리 · 3분 넘으면 이 폰 위치에서 직선 「약」 · 예정은 받은 값 → 지났으면 화면 예정 · 위치 공유 꺼짐이면 줄 0 ·
      liveRvTake 가 운행 객체(_live.rv)에만 담음 · 다른 운행 객체면 안 담음 · 기기 칸 0
   ★ 바깥 요청 전부 차단 · 가짜 api/live · 가짜 카카오 SDK · 진짜 카카오·티맵·실서버 0 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 160))); };
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
function serve() {
  const srv = http.createServer((req, res) => {
    let q = String(req.url || '/').split('?')[0]; if (q === '/') q = '/index.html';
    let f = path.join(COS_ROOT, q);
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f = f + '.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port })));
}
const KAKAO_FAKE = "(function(){ function LatLng(a,b){ this.lat=a; this.lon=b; } function Map(){} Map.prototype.setBounds=function(){}; Map.prototype.setCenter=function(){};"
  + "function Marker(){} Marker.prototype.setPosition=function(){}; Marker.prototype.setMap=function(){};"
  + "function CustomOverlay(o){ this.el=o.content; } CustomOverlay.prototype.setPosition=function(){}; CustomOverlay.prototype.setMap=function(){}; CustomOverlay.prototype.setContent=function(c){ this.el=c; };"
  + "function Polyline(){} Polyline.prototype.setPath=function(){}; Polyline.prototype.setMap=function(){}; Polyline.prototype.setOptions=function(){};"
  + "function LatLngBounds(){} LatLngBounds.prototype.extend=function(){};"
  + "window.kakao={ maps:{ load:function(cb){ cb(); }, LatLng:LatLng, Map:Map, Marker:Marker, CustomOverlay:CustomOverlay, Polyline:Polyline, LatLngBounds:LatLngBounds } };})();";
async function openTrack(b, port, w, body) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message)));
  await p.clock.install();
  await p.route('**', (r) => (r.request().url().indexOf('http://127.0.0.1:') === 0 ? r.continue() : r.abort()));
  await p.route('**/firebasejs/**/firebase-app.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function initializeApp(){ return {}; }' }));
  await p.route('**/firebasejs/**/firebase-firestore.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function getFirestore(){ return {}; } export function doc(){ return {}; } export async function getDoc(){ return { exists:()=>false }; }' }));
  await p.route('https://dapi.kakao.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: KAKAO_FAKE }));
  await p.route('https://cosroad.vercel.app/api/live', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }));
  await p.goto('http://127.0.0.1:' + port + '/track?t=AbCdEfGhIjKlMnOpQrStUv', { waitUntil: 'load' });
  for (let i = 0; i < 40; i++) { await p.clock.runFor(300); await p.waitForTimeout(30); if (await p.evaluate(() => !!document.querySelector('.tk-card, .msg'))) break; }
  await p.clock.runFor(600); await p.waitForTimeout(60);
  const r = await p.evaluate(() => ({ km: (document.querySelector('.tk-km') || {}).textContent || '', big: (document.querySelector('.tk-min') || document.querySelector('.tk-big') || {}).textContent || '',
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  r.errs = p.__errs.join('|'); await ctx.close(); return r;
}
async function bootApp(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.clock.install({ time: new Date('2026-12-16T15:00:00+09:00') });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof driveNextLineHtml === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    window._userBizType = 'academy'; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'academy', destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = [{ id: 'c1', name: 'A반', depart: '14:50', arrive: '16:00' }];
    const D = todayDay();
    members = [1, 2, 3].map((i) => ({ id: i, name: 'm' + i, days: [D], courseId: 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 }));
    window.liveApi = async function () { return { code: 200, body: { ok: true } }; };
    window.saveCarState = function () { return Promise.resolve(true); };
    window.showToast = function () {}; window.alert = function () {}; window.confirm = function () { return false; };
    document.getElementById('main-app').style.display = 'block'; document.getElementById('drive-screen').style.display = 'flex';
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    etaMap = { 1: '15:20', 2: '15:30', 3: '15:40' };
  });
  return { ctx, p };
}
const cardLines = (p) => p.evaluate(() => { renderDrive(); return Array.from(document.querySelectorAll('.student-card')).map((c) => (c.querySelector('.card-next') || {}).textContent || ''); });

(async () => {
  const S0 = await serve();
  const b = await chromium.launch();
  console.log('════ ① 위치 화면 — 「약 ○km 남음」');
  {
    const live = { ok: true, state: 'live', biz: 'academy', orgName: '(주)프리존', carName: '1호차', name: '가하은', leg: 'pick', place: { label: '정문', lat: 37.452, lon: 126.702 },
      car: { lat: 37.4508, lon: 126.7008, at: Date.now(), acc: 10 }, eta: '15:42', doneAt: '', driverTel: '010-1234-5678', stops: [], myN: 2, total: 3, ahead: 0, minLeft: 7, startLabel: '가온학원', route: '' };
    for (const w of [360, 390]) {
      const r = await openTrack(b, S0.port, w, Object.assign({}, live, { kmLeft: 2.34, kmRoad: true }));
      say(r.km === '약 2.3km 남음' && r.big === '7분 이내에 도착해요' && r.over <= 0 && !r.errs, '★ ' + w + ' live · kmLeft 2.34 → 「약 2.3km 남음」(분 글 아래) · 넘침 0', JSON.stringify(r));
    }
    const r0 = await openTrack(b, S0.port, 390, live);
    say(r0.km === '' && r0.big === '7분 이내에 도착해요' && !r0.errs, '  kmLeft 칸 없음(옛 서버) → 줄 0 · 종전 그대로', JSON.stringify(r0));
    const rw = await openTrack(b, S0.port, 390, Object.assign({}, live, { state: 'wait', car: null, kmLeft: 1.2 }));
    say(rw.km === '' && !rw.errs, '  출발 전(wait) → 줄 0', JSON.stringify(rw));
    const rp = await openTrack(b, S0.port, 390, Object.assign({}, live, { state: 'paused', car: null, kmLeft: 1.2 }));
    say(rp.km === '' && !rp.errs, '  잠시 멈춤 → 줄 0', JSON.stringify(rp));
  }
  console.log('════ ② 기사 화면 — 다음 곳 한 줄');
  {
    const { ctx, p } = await bootApp(b);
    const off = await cardLines(p);
    say(off.length === 3 && off.every((x) => x === ''), '  위치 공유 꺼짐(_live 없음) → 줄 0', JSON.stringify(off));
    await p.evaluate(() => { _live = { org: 'x', carId: 'car1', key: 'k', leg: 'pick', last: { lat: 37.45, lon: 126.70 } }; });
    const noRv = await cardLines(p);
    say(/^🧭 다음 곳까지 약 1\.1km · 15:20 도착 예정$/.test(noRv[0]) && noRv[1] === '' && noRv[2] === '', '★ 받은 값 없음 → 이 폰 위치에서 직선 「약」 + 화면 예정 · 첫 카드에만', JSON.stringify(noRv));
    const taken = await p.evaluate(() => { const L = _live; liveRvTake(L, { reta: { 1: Date.now() + 7 * 60e3 }, rdist: { 1: 2345 }, at: Date.now() });
      liveRvTake({ other: 1 }, { reta: { 1: 1 }, rdist: { 1: 9 }, at: 1 }); return JSON.stringify(L.rv && L.rv.rdist); });
    say(taken === '{"1":2345}', '  liveRvTake — 지금 운행 객체에만 담음(다른 객체는 무시)', taken);
    const road = await cardLines(p);
    say(road[0] === '🧭 다음 곳까지 2.3km · 15:07 도착 예정' && road[1] === '', '★ 받은 지 3분 안 → 도로 거리 2.3km · 받은 예정 15:07', road[0]);
    await p.clock.runFor(4 * 60 * 1000);
    const stale = await cardLines(p);
    say(/^🧭 다음 곳까지 약 1\.1km · 15:07 도착 예정$/.test(stale[0]), '★ 3분 넘으면 도로 거리 대신 직선 「약」 · 예정은 아직 안 지나 그대로', stale[0]);
    await p.clock.runFor(10 * 60 * 1000);
    const past = await cardLines(p);
    say(/· 15:20 도착 예정$/.test(past[0]), '  받은 예정이 1분 넘게 지나면 화면 예정(15:20)', past[0]);
    const ls = await p.evaluate(() => { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/rv|reta|rdist/i.test(k)) o.push(k); } return o.join(','); });
    say(ls === '', '  기기 칸 0(운행 객체에만)', ls);
    say(!p.__errs.length, '  페이지 오류 0', p.__errs.join('|'));
    await ctx.close();
  }
  await b.close(); S0.srv.close();
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
