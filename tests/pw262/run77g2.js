/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드77-G2(v355) 실제 크롬 390·360 — 위치 켜기 다시 시작(_test) 화면 쪽
   ① 보호자 위치 화면 — 노선 선(번호 차례 · 점선) · 번호만(다른 아이 이름 0) · 5초 묻기(차 보일 때) · 미끄러지는 🚐 · 방향(동쪽 = 좌우 뒤집기)
      · 500m 넘게 뛰면 바로 옮김 · 잠시 멈춤(paused) 글·위치 0·15초 묻기 · 업종 넷 낱말 · 넘침·오류 0
   ② 기사 ⚙ 설정 — 위치 켜진 업체(_test)만 머리줄 ⚙ · 다른 업체 머리줄 그대로 · 잠시 멈춤 → 서버 pause · 머리줄 「⏸」 · 다시 켜기 ·
      동의 철회 → 서버 consent revoke · 운행 끝 · 다시 동의 · 운행 화면 단추 늘지 않음 · 업종 넷 × 390·360 · 뒤로가기로 닫힘
   ③ 물류·택배 카드 — 위치 켜진 업체: 납품·배송완료만(📞·📞²·💬·곧도착 0) · 꺼진 업체: 그대로
   ★ 바깥 요청 전부 차단 · 가짜 api · 가짜 카카오 SDK · 실서버·발송·티맵·카카오 0 */
const { chromium } = require('playwright');
const path = require('path');
const http = require('http');
const fs = require('fs');

const APP = COS_ROOT + '/index.html';
const D7 = ['월', '화', '수', '목', '금', '토', '일'];
let n = 0, bad = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(56) + (got == null ? '' : String(got).slice(0, 90))); };

function seed(org, biz) {
  const MEM = [1, 2].map((i) => ({ id: i, name: '곳' + i, carId: 'car1', courseId: 'c1', days: D7, location: '인천 ' + i, lat: 37.4 + i / 1000, lon: 126.6, phone: '0101111100' + i, phone2: '0102222200' + i, on: true, offOn: true }));
  const CARS = [{ id: 'car1', name: '1호차', driver: '문기사', phone: '01099998888', plate: '' }];
  const COURSES = [{ id: 'c1', name: 'A반', depart: '15:00', arrive: '15:40' }];
  const ORGSET = { name: 'A업체', bizType: biz, destName: 'A업체', destLat: 37.4467, destLon: 126.6516, tel: '0321112222' };
  return `(function(){
  var CS={ ride:{}, rideOff:{}, carlog:{records:[],plans:{}}, delivDone:{}, dropDone:{}, att:{} };
  window.__srv={}; window.__srv['${org}']={
    'data/members': ${JSON.stringify(MEM)}, 'data/cars': ${JSON.stringify(CARS)},
    'data/courses': ${JSON.stringify(COURSES)}, 'data/org': ${JSON.stringify(ORGSET)},
    'data/orgDriver': ${JSON.stringify(ORGSET)}, 'data/migration': { carState:true, at:1 },
    'data/staff': [], 'data/staffAtt': {}, 'data/notices': [], 'data/payments': {},
    'carState/car1': CS,
    'carData/car1': { members: ${JSON.stringify(MEM)}, car: ${JSON.stringify(CARS[0])}, courses: ${JSON.stringify(COURSES)} } };
  window._db={}; window._fbReady=true;
  function boxOf(o){ window.__srv[o]=window.__srv[o]||{}; return window.__srv[o]; }
  function pathOf(a){ return Array.prototype.slice.call(a,1); }
  function dec(d){ return (d && d.value!==undefined)? JSON.parse(d.value) : d; }
  function snapOf(b,k){ var h=Object.prototype.hasOwnProperty.call(b,k);
    return { exists:function(){return h;}, id:k.split('/').pop(), data:function(){return {value:JSON.stringify(b[k])};} }; }
  window._firestore={
    doc:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/')}; },
    collection:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/'), col:true}; },
    getDoc:async function(ref){ return snapOf(boxOf(ref.org), ref.key); },
    getDocs:async function(ref){ var b=boxOf(ref.org), pre=ref.key+'/';
      var ks=Object.keys(b).filter(function(k){ return k.indexOf(pre)===0; });
      return { forEach:function(cb){ ks.forEach(function(k){ cb(snapOf(b,k)); }); }, docs:[], size:ks.length, empty:!ks.length }; },
    setDoc:async function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); },
    updateDoc:async function(){}, deleteDoc:async function(){},
    deleteField:function(){}, serverTimestamp:function(){ return Date.now(); },
    runTransaction:async function(db,fn){ return await fn({
      get:async function(ref){ return snapOf(boxOf(ref.org), ref.key); },
      set:function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); }, update:function(){}, delete:function(){} }); },
    onSnapshot:function(){ return function(){}; },
    query:function(){ return arguments[0]; }, where:function(){ return {}; }, orderBy:function(){ return {}; }, limit:function(){ return {}; }
  };
  window.alert=function(m){ (window.__a=window.__a||[]).push(String(m)); }; window.confirm=function(){return true;};
  window.prompt=function(){return '';}; window.open=function(){return null;};
})();`;
}
async function boot(b, org, biz, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  await p.addInitScript(seed(org, biz));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + APP, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderAdminTab === 'function', {}, { timeout: 25000 });
  await p.evaluate(async ({ org, biz }) => {
    window.__toast = []; window.showToast = function (m) { window.__toast.push(String(m)); };
    window.sendKakaoAlimtalk = function () {}; window.loadAligoSettings = function () {};
    window.__api = [];
    window.liveApi = async function (body) {
      window.__api.push(JSON.parse(JSON.stringify(body)));
      if (body.action === 'consent') return { code: 200, body: { ok: true, consent: body.op === 'get' ? true : body.op === 'grant' } };
      if (body.action === 'pause') return { code: 200, body: { ok: true, paused: !!body.paused } };
      return { code: 200, body: { ok: true } };
    };
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    window._userBizType = biz;
    window._isDriverAcct = true; window._isHelperAcct = false; window._driverOrg = org; window._driverCarId = 'car1';
    window._userOrgId = null; window._userUid = 'drv_' + org + '_car1';
    try { onDriverLoggedIn(); } catch (e) {}
    for (let i = 0; i < 80 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 300));
  }, { org, biz });
  p.__ctx = ctx;
  return p;
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
function serve() {
  const srv = http.createServer((req, res) => {
    let q = String(req.url || '/').split('?')[0]; if (q === '/') q = '/index.html';
    let f = path.join(COS_ROOT, q);
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f = f + '.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port })));
}
const TOK = 'AbCdEfGhIjKlMnOpQrStUv';
const KAKAO_FAKE = "(function(){ window.__kk={maps:0,moves:0,ovs:[],lines:[]};"
  + "function LatLng(a,b){ this.a=a; this.b=b; this.lat=a; this.lon=b; }"
  + "function Map(el,o){ window.__kk.maps++; this.el=el; } Map.prototype.setBounds=function(){};"
  + "function Marker(o){ this.pos=o.position; this.on=!!o.map; } Marker.prototype.setPosition=function(p){ this.pos=p; }; Marker.prototype.setMap=function(m){ this.on=!!m; };"
  + "function CustomOverlay(o){ this.el=o.content; this.pos=o.position; this.on=!!o.map; this.moves=0; window.__kk.ovs.push(this); } CustomOverlay.prototype.setPosition=function(p){ window.__kk.moves++; this.moves++; this.pos=p; }; CustomOverlay.prototype.setMap=function(m){ this.on=!!m; };"
  + "function Polyline(o){ this.path=o.path; this.on=!!o.map; this.style=o.strokeStyle||''; window.__kk.lines.push(this); } Polyline.prototype.setPath=function(p){ this.path=p; };"
  + "function LatLngBounds(){ } LatLngBounds.prototype.extend=function(){};"
  + "window.kakao={ maps:{ load:function(cb){ cb(); }, LatLng:LatLng, Map:Map, Marker:Marker, CustomOverlay:CustomOverlay, Polyline:Polyline, LatLngBounds:LatLngBounds } };})();";
const STOPS = [{ n: 2, lat: 37.452, lon: 126.702, done: false, me: true }, { n: 1, lat: 37.451, lon: 126.701, done: true, me: false }, { n: 3, lat: 37.453, lon: 126.703, done: false, me: false }];
async function openTrack(b, port, w, replyFn, reduce) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(); p.__errs = []; p.__hits = 0;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message)));
  await p.clock.install();
  await p.route('**', (r) => (r.request().url().indexOf('http://127.0.0.1:') === 0 ? r.continue() : r.abort()));
  await p.route('**/firebasejs/**/firebase-app.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function initializeApp(){ return {}; }' }));
  await p.route('**/firebasejs/**/firebase-firestore.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function getFirestore(){ return {}; } export function doc(){ return {}; } export async function getDoc(){ return { exists:()=>false }; }' }));
  await p.route('https://dapi.kakao.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: KAKAO_FAKE }));
  await p.route('https://cosroad.vercel.app/api/live', (r) => { p.__hits++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(replyFn(p.__hits)) }); });
  await p.goto('http://127.0.0.1:' + port + '/track?t=' + TOK, { waitUntil: 'load' });
  for (let i = 0; i < 40; i++) { await p.clock.runFor(300); await p.waitForTimeout(30); if (await p.evaluate(() => !!(window.__kk && window.__kk.maps))) break; }
  p.__ctx = ctx;
  return p;
}
const live = (biz, leg, car) => ({ ok: true, state: 'live', biz: biz, orgName: '가온', carName: '1호차', name: '가하은', leg: leg,
  place: { label: '정문', lat: 37.452, lon: 126.702 }, car: car, eta: '15:42', doneAt: '', driverTel: '010-1234-5678', stops: STOPS, myN: 2, total: 3, ahead: 0 });

(async () => {
  const b = await chromium.launch();
  const S0 = await serve();

  console.log('════ ① 보호자 위치 화면 — 노선 선 · 5초 · 미끄러짐 · 방향 · 잠시 멈춤');
  for (const w of [390, 360]) {
    /* 동쪽으로 100m 씩 · 셋째는 1km(크게 뜀) */
    const cars = [{ lat: 37.45, lon: 126.70, at: 1, acc: 10 }, { lat: 37.45, lon: 126.7011, at: 2, acc: 10 }, { lat: 37.45, lon: 126.7124, at: 3, acc: 10 }];
    const p = await openTrack(b, S0.port, w, (h) => live('academy', 'drop', cars[Math.min(h - 1, cars.length - 1)]));
    const route = await p.evaluate(() => window.__kk.lines.filter((l) => l.style === 'shortdash').map((l) => l.path.map((q) => q.b.toFixed(3)).join('>')));
    const note = await p.evaluate(() => { const e = document.getElementById('tk-roadnote'); return !!e && getComputedStyle(e).display !== 'none' ? e.textContent : ''; });
    say(route.length === 0 && /길을 불러오는 중이에요/.test(note), w + ' ★ 91-I 정정 2: 점선 0 · 선 받기 전 「🛣 길을 불러오는 중이에요」', JSON.stringify(route) + ' ' + note);   /* 77-G2 노선 점선은 사장님 12-18 12:15 결정으로 없앰 */
    const tx = await p.evaluate(() => document.getElementById('root').innerText);
    say(!/곳1|곳2|가나다/.test(tx) && /3곳 중 2번째/.test(tx), w + '   번호만 · 다른 아이 이름 0 · 순서 한 줄', (tx.match(/우리[^\n]*/) || [''])[0]);
    const h0 = p.__hits;
    await p.clock.runFor(5100); await p.waitForTimeout(60);
    const h1 = p.__hits;
    say(h1 - h0 === 1, w + ' ★ 차가 보일 때 5초마다 묻는다', (h1 - h0) + '번');
    /* 둘째 점(동쪽 100m) — 미끄러짐: 여러 번 옮김 · 끝은 새 점 · 동쪽 = 좌우 뒤집기 */
    const car = await p.evaluate(() => window.__kk.ovs.find((o) => o.el && o.el.className === 'tk-car'));
    let mv0 = await p.evaluate(() => window.__kk.ovs.find((o) => o.el.className === 'tk-car').moves);
    /* 미끄러짐은 4.4초(다음 묻기 0.6초 전에 끝남) — 4초 시점엔 아직 가는 중 · 4.5초엔 새 점 */
    for (let i = 0; i < 10; i++) { await p.clock.runFor(400); await p.waitForTimeout(20); }
    const gm = await p.evaluate(() => { const o = window.__kk.ovs.find((x) => x.el.className === 'tk-car'); return { moves: o.moves, lon: o.pos.b }; });
    await p.clock.runFor(500); await p.waitForTimeout(30);
    const g = await p.evaluate(() => { const o = window.__kk.ovs.find((x) => x.el.className === 'tk-car'); return { moves: o.moves, lon: o.pos.b, tf: o.el.firstChild.style.transform }; });
    say(gm.moves - mv0 >= 5 && gm.lon > 126.70 && gm.lon < 126.7011 && Math.abs(g.lon - 126.7011) < 1e-7, w + ' ★ 미끄러지듯 옮긴다(가는 중 · 끝은 새 점)', JSON.stringify({ moves: gm.moves - mv0, mid: gm.lon.toFixed(6), end: g.lon }));
    /* ★ 77-G3 이 바꿨다: 업종을 아는 토큰은 업종 아이콘(위쪽 = 진행 방향) → rotate(90deg) · 🚐 좌우 뒤집기는 업종 모를 때만(run77g3 이 잰다) */
    say(g.tf === 'rotate(90deg)', w + ' ★ 동쪽으로 가면 진행 방향으로 돈다(77-G3 업종 아이콘)', g.tf);
    /* 셋째 점 1km — 바로 옮김 */
    const m2 = await p.evaluate(() => window.__kk.ovs.find((x) => x.el.className === 'tk-car').moves);
    await p.clock.runFor(5000); await p.waitForTimeout(60);
    const m3 = await p.evaluate(() => { const o = window.__kk.ovs.find((x) => x.el.className === 'tk-car'); return { moves: o.moves, lon: o.pos.b }; });
    say(m3.moves - m2 === 1 && Math.abs(m3.lon - 126.7124) < 1e-7, w + '   500m 넘게 뛰면 바로 옮김(한 번)', JSON.stringify({ moves: m3.moves - m2, lon: m3.lon }));
    say((await p.evaluate(() => window.__kk.maps)) === 1, w + '   지도 다시 만들기 0', '');
    say((await overflow(p)) <= 0 && p.__errs.length === 0, w + '   넘침 0 · 오류 0', p.__errs.join('|'));
    await p.__ctx.close();
  }
  {
    /* 동작 줄이기 — 미끄러지지 않고 바로 */
    const cars = [{ lat: 37.45, lon: 126.70, at: 1 }, { lat: 37.45, lon: 126.7011, at: 2 }];
    const p = await openTrack(b, S0.port, 390, (h) => live('academy', 'drop', cars[Math.min(h - 1, 1)]), true);
    const m0 = await p.evaluate(() => window.__kk.ovs.find((x) => x.el.className === 'tk-car').moves);
    await p.clock.runFor(5100); await p.waitForTimeout(60);
    for (let i = 0; i < 6; i++) { await p.clock.runFor(400); await p.waitForTimeout(20); }
    const m1 = await p.evaluate(() => window.__kk.ovs.find((x) => x.el.className === 'tk-car').moves);
    say(m1 - m0 === 1, '  동작 줄이기면 바로 옮김(한 번)', m1 - m0);
    await p.__ctx.close();
  }
  const BW = { academy: ['drop', '귀가'], public: ['pick', '픽업'], logistics: ['depart', '납품'], delivery: ['depart', '배송'] };
  for (const biz of Object.keys(BW)) {
    for (const w of [390, 360]) {
      const paused = () => Object.assign(live(biz, BW[biz][0], null), { state: 'paused' });
      const p = await openTrack(b, S0.port, w, paused);
      const tx = await p.evaluate(() => document.getElementById('root').innerText);
      const carOn = await p.evaluate(() => window.__kk.ovs.filter((o) => o.el.className === 'tk-car' && o.on).length);
      say(/⏸ 잠시 위치를 볼 수 없어요/.test(tx) && /기사님이 위치 공유를 잠시 멈췄어요/.test(tx) && carOn === 0 && new RegExp(BW[biz][1]).test(tx),
        w + ' ' + biz + ' ★ 잠시 멈춤 — 글 · 🚐 0 · 업종 낱말(' + BW[biz][1] + ')', (tx.match(/⏸[^\n]*/) || [''])[0]);
      const h0 = p.__hits;
      await p.clock.runFor(6000); await p.waitForTimeout(40);
      const h1 = p.__hits;
      await p.clock.runFor(9500); await p.waitForTimeout(40);
      say(h1 - h0 === 0 && p.__hits - h0 === 1, w + ' ' + biz + '   멈춤 중엔 15초마다(5초 아님)', (h1 - h0) + '/' + (p.__hits - h0));
      say((await overflow(p)) <= 0 && p.__errs.length === 0, w + ' ' + biz + '   넘침 0 · 오류 0', p.__errs.join('|'));
      await p.__ctx.close();
    }
  }

  console.log('\n════ ② 기사 ⚙ 설정 — 잠시 멈춤 · 동의 철회 · 다시 동의');
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    for (const w of [390, 360]) {
      const off = await boot(b, 'biz_acme', biz, w);
      const hOff = await off.evaluate(() => document.getElementById('header-btns').innerHTML.replace(/\s+/g, ' '));
      say(!/tab-drvset/.test(hOff) && /tab-member/.test(hOff), w + ' ' + biz + ' ★ 꺼진 업체 머리줄 — ⚙ 없음', '');
      await off.__ctx.close();
      const p = await boot(b, '_test', biz, w);
      const hOn = await p.evaluate(() => document.getElementById('header-btns').innerHTML.replace(/\s+/g, ' '));
      say(/id="tab-drvset"[^>]*>⚙</.test(hOn) && hOn.replace(/<button class="hbtn" id="tab-drvset"[^<]*<\/button>/, '').replace(/\s+/g, ' ') === hOff.replace(/\s+/g, ' '), w + ' ' + biz + ' ★ _test 머리줄 — ⚙ 하나만 더(나머지 바이트 같음)', '');
      /* 운행 중 흉내 — 서버 열쇠 없이 _live 를 세운다(웹 위치 보기는 안 건다) */
      const btn0 = await p.evaluate(() => document.querySelectorAll('#app-content button').length);
      await p.evaluate(() => { _live = { org: '_test', carId: 'car1', leg: 'depart', key: 'k'.repeat(32), startedAt: Date.now(), watch: null, timer: null, last: null, native: false, paused: false };
        window.__stopped = []; var s0 = stopLive; window.stopLive = function (why) { window.__stopped.push(why); _live = null; };
        renderDrive(); });
      const head = await p.evaluate(() => { const c = document.getElementById('app-content'); const e = document.getElementById('live-head'); return { first: e ? (c.innerHTML.indexOf('id="live-head"') < c.innerHTML.indexOf('<button')) : false, txt: e ? e.innerText : '' }; });
      say(head.first && /📍 위치 공유 중/.test(head.txt), w + ' ' + biz + '   운행 화면 맨 위 「📍 위치 공유 중」(단추 아님)', head.txt.split('\n')[0]);
      const btn1 = await p.evaluate(() => document.querySelectorAll('#app-content button').length);
      say(btn1 === btn0, w + ' ' + biz + ' ★ 운행 화면 단추 수 그대로', btn0 + '→' + btn1);
      await p.click('#tab-drvset');
      await p.waitForTimeout(80);
      const m1 = await p.evaluate(() => document.getElementById('drv-set-modal') ? document.getElementById('drv-set-modal').innerText : '');
      say(/⏸ 위치 잠시 멈춤/.test(m1) && /동의함/.test(m1) && /위치 동의 철회/.test(m1) && /문준식 · 010-3660-3911/.test(m1), w + ' ' + biz + ' ★ ⚙ 창 — 잠시 멈춤 · 동의함 · 철회 · 책임자', m1.split('\n').slice(0, 2).join(' / '));
      await p.click('#drv-set-modal button:has-text("위치 잠시 멈춤")');
      await p.waitForTimeout(120);
      const ps = await p.evaluate(() => ({ api: window.__api.filter((a) => a.action === 'pause').map((a) => a.paused), head: (document.getElementById('live-head') || {}).innerText || '', modal: document.getElementById('drv-set-modal').innerText, paused: _live && _live.paused }));
      say(ps.api.join(',') === 'true' && ps.paused === true && /⏸ 위치 공유 잠시 멈춤/.test(ps.head) && /위치 다시 켜기/.test(ps.modal), w + ' ' + biz + ' ★ 잠시 멈춤 → 서버 pause · 머리줄 ⏸ · 다시 켜기 단추', ps.head.split('\n')[0]);
      await p.click('#drv-set-modal button:has-text("위치 다시 켜기")');
      await p.waitForTimeout(120);
      const rs = await p.evaluate(() => ({ api: window.__api.filter((a) => a.action === 'pause').map((a) => a.paused), head: (document.getElementById('live-head') || {}).innerText || '' }));
      say(rs.api.join(',') === 'true,false' && /📍 위치 공유 중/.test(rs.head), w + ' ' + biz + '   다시 켜기 → 서버 pause false · 머리줄 📍', '');
      await p.click('#drv-set-modal button:has-text("위치 동의 철회")');
      await p.waitForTimeout(120);
      const rv = await p.evaluate(() => ({ api: window.__api.filter((a) => a.action === 'consent').map((a) => a.op), stopped: window.__stopped, modal: document.getElementById('drv-set-modal').innerText }));
      say(rv.api.join(',') === 'get,revoke' && rv.stopped.join(',') === 'server' && /철회함/.test(rv.modal) && /위치 공유에 다시 동의/.test(rv.modal), w + ' ' + biz + ' ★ 철회 → 서버 revoke · 운행 끝 · 「철회함」·다시 동의', rv.api.join(','));
      await p.click('#drv-set-modal button:has-text("위치 공유에 다시 동의")');
      await p.waitForTimeout(120);
      /* ★ 90-Z: 다시 동의는 ⚙ 창을 닫고 한 페이지 동의 모달(live-consent-modal) → 「동의하고 시작」 → grant → 다시 ⚙ 를 열어 「동의함」을 본다 */
      const cm = await p.evaluate(() => !!document.getElementById('live-consent-modal') && !document.getElementById('drv-set-modal'));
      await p.evaluate(() => liveConsentAgree()); await p.waitForTimeout(250);
      await p.evaluate(() => openDrvSet()); await p.waitForTimeout(150);
      const gr = await p.evaluate(() => ({ api: window.__api.filter((a) => a.action === 'consent').map((a) => a.op).filter((x, i, arr) => !(x === 'get' && i > 0)), modal: document.getElementById('drv-set-modal').innerText }));
      gr.cm = cm;
      say(gr.cm && gr.api.join(',') === 'get,revoke,grant' && /동의함/.test(gr.modal), w + ' ' + biz + '   다시 동의 → 서버 grant · 「동의함」', '');
      say((await overflow(p)) <= 0, w + ' ' + biz + '   ⚙ 창 넘침 0', '');
      await p.evaluate(() => history.back());
      await p.waitForTimeout(250);
      say(!(await p.evaluate(() => !!document.getElementById('drv-set-modal'))), w + ' ' + biz + '   뒤로가기로 닫힘', '');
      say(p.__errs.length === 0, w + ' ' + biz + '   오류 0', p.__errs.join('|'));
      await p.__ctx.close();
    }
  }

  console.log('\n════ ③ 물류·택배 카드 — 위치 켜진 업체는 납품·배송완료만');
  for (const biz of ['logistics', 'delivery']) {
    for (const [org, on] of [['_test', true], ['biz_acme', false]]) {
      const p = await boot(b, org, biz, 390);
      const c = await p.evaluate(() => { renderDrive(); const card = document.querySelector('#app-content .student-card, #app-content [data-sid]') || document.querySelector('#app-content');
        const h = document.getElementById('app-content').innerHTML;
        return { tel: (h.match(/href="tel:/g) || []).length, chat: (h.match(/sendDeliveryDone\(\d+\)" style="[^"]*">💬/g) || []).length, soon: (h.match(/sendArrivalSoon\(/g) || []).length, done: (h.match(/(납품|배송)완료/g) || []).length }; });
      if (on) say(c.tel === 0 && c.chat === 0 && c.soon === 0 && c.done >= 2, biz + ' ★ _test(위치 켜짐) — 📞·📞²·💬·곧도착 0 · 완료만', JSON.stringify(c));
      else say(c.tel >= 2 && c.soon >= 2, biz + '   다른 업체(꺼짐) — 📞·곧도착 그대로', JSON.stringify(c));
      await p.__ctx.close();
    }
  }

  S0.srv.close();
  await b.close();
  console.log('\n' + (bad ? '실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('ERR', (e && e.stack) || e); process.exit(1); });
