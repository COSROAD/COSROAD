/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드77-G(v342) 실제 크롬 — 실시간 위치 켜기(`_test` 먼저) 앱·위치 화면 쪽
   ① 앱 깃발 = 기관 목록 — 업종 넷 × 기사·관리자: 다른 업체 꺼짐 / `_test` 켜짐(출발 알림 단추)
   ② 차량 기사 휴대폰 필수 — 칸 이름 · 카드·호차 ⚠ · 저장 멈춤·초점 · 대시보드 할 일 · 운행 화면(관리자) · 빈 차량은 안 막음
   ③ 기사 머리줄 위치 제공 알림 — 시각·누구·번호 끝·목적 · 60초 타이머를 stopLive 가 거둠
   ④ 위치 화면 — 「N곳 중 K번째 · 앞에 M곳」 · 번호 원 · 우리 · ✓ · 🚐 · 선(정확도 나쁜 점 뺌) · 지도 하나 · 기기 저장 0
   ★ 바깥 요청 전부 차단 · 가짜 api · 가짜 카카오 SDK · 실서버·발송 0 */
const { chromium } = require('playwright');
const cp = require('child_process');
const path = require('path');
const T = require('../thisref.js');
const http = require('http');
const fs = require('fs');

const THIS_REF = ('COS_SRC_NEW_REF' in process.env) ? process.env.COS_SRC_NEW_REF : T.thisRef(355);   /* 77-G 는 77-G2 회차(v355)에 main 으로 들어왔다 — main 의 (v342) 는 82-A 다 */
const APP = THIS_REF ? path.join(__dirname, 'pin_run77g.html') : COS_ROOT + '/index.html';
const ORG = 'biz_acme';
const D7 = ['월', '화', '수', '목', '금', '토', '일'];

function seed(biz, extra) {
  const MEM = [1, 2].map((i) => ({ id: i, name: '곳' + i, carId: 'car1', courseId: 'c1', days: D7, location: '인천 ' + i, lat: 37.4 + i / 1000, lon: 126.6, phone: '0101111100' + i, on: true, offOn: true }));   /* 앱이 만드는 «회원» 은 on·offOn 을 가진다 */
  const CARS = [{ id: 'car1', name: '1호차', driver: '문기사', phone: '01099998888', plate: '' }];
  const COURSES = [{ id: 'c1', name: 'A반', depart: '15:00', arrive: '15:40' }];
  const ORGSET = { name: 'A업체', bizType: biz, destName: 'A업체', destLat: 37.44, destLon: 126.65, tel: '0321112222' };
  return `(function(){
  var EX=${JSON.stringify(extra || {})};
  var Y=(function(){ var d=new Date(Date.now()-864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); })();
  var TD=(function(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); })();
  function fill(o){ return JSON.parse(JSON.stringify(o||{}).split('"@Y"').join('"'+Y+'"').split('"@T"').join('"'+TD+'"')); }
  var CS={ ride: fill(EX.ride), rideOff: fill(EX.rideOff), carlog:{records:[],plans:{}}, delivDone: fill(EX.delivDone), dropDone: fill(EX.dropDone), att:{} };
  window.__srv={}; window.__srv['${ORG}']={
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

async function boot(b, file, biz, role, extra, vp, now) {
  const ctx = await b.newContext({ viewport: vp || { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  /* ★ 80-E2: 시계를 **배포 기준일(2026-12-01 KST)** 에 못 박는다 — 이 묶음은 v335 의 약속(날짜 없는 학원 꺼짐 = 그대로)을
     재므로, 기준일 다음 날 돌리면 v336 이 그것을 켜서 거짓으로 깨진다. 기준일 뒤의 동작은 run80e2.js 가 잰다. */
  if (now) await p.clock.setFixedTime(new Date(now));
  p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  await p.addInitScript(seed(biz, extra));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderAdminTab === 'function', {}, { timeout: 25000 });
  await p.evaluate(async ({ role, ORG, biz }) => {
    window.showToast = function () {};
    window.sendKakaoAlimtalk = function () {}; window.loadAligoSettings = function () {};
    window.sendDropoffAlimtalk = function () {};
    window.driverAcctApi = async () => ({ ok: true });
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    window._userBizType = biz;
    if (role === 'driver') {
      window._isDriverAcct = true; window._isHelperAcct = false; window._driverOrg = ORG; window._driverCarId = 'car1';
      window._userOrgId = null; window._userUid = 'drv_' + ORG + '_car1';
      try { onDriverLoggedIn(); } catch (e) {}
    } else {
      currentMode = 'admin';
      window._userPaidUntil = Date.now() + 9e9; window._userUid = 'OWNER'; window._userOrgId = ORG;
      window._isDriverAcct = false; window._isHelperAcct = false;
      try { initApp(); } catch (e) {}
    }
    for (let i = 0; i < 80 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 400));
  }, { role, ORG, biz });
  p.__ctx = ctx;
  return p;
}
const wait = (p, ms) => p.evaluate((ms) => new Promise((r) => setTimeout(r, ms)), ms);
/* 운행 화면 요약 두 칸 — 「수 이름」 */
const summary = (p, leg) => p.evaluate((leg) => {
  if (leg) { driveLeg = leg; }
  optimizedOrder = null; renderDrive();
  const it = Array.from(document.querySelectorAll('#app-content .summary-item')).slice(0, 2);
  return it.map((e) => e.querySelector('.summary-num').textContent.trim() + ' ' + e.querySelector('.summary-label').textContent.trim()).join(' · ');
}, leg || null);

const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
function serve() {
  const hits = [];
  const srv = http.createServer((req, res) => {
    const u = String(req.url || '/'); hits.push(u);
    let q = u.split('?')[0]; if (q === '/') q = '/index.html';
    let f = path.join(COS_ROOT, q);
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f = f + '.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, hits, port: srv.address().port })));
}
const TOK = 'AbCdEfGhIjKlMnOpQrStUv';
const KAKAO_FAKE = "(function(){ window.__kk={maps:0,markers:0,moves:0,hide:0,bounds:0,loads:0};function LatLng(a,b){ this.a=a; this.b=b; }function Map(el,o){ window.__kk.maps++; this.el=el; el.setAttribute('data-kk','map'); }Map.prototype.setBounds=function(){ window.__kk.bounds++; };function Marker(o){ window.__kk.markers++; this.pos=o.position; this.title=o.title; this.on=!!o.map; }Marker.prototype.setPosition=function(p){ window.__kk.moves++; this.pos=p; };Marker.prototype.setMap=function(m){ if(!m) window.__kk.hide++; this.on=!!m; };function LatLngBounds(){ } LatLngBounds.prototype.extend=function(){};window.kakao={ maps:{ load:function(cb){ window.__kk.loads++; cb(); }, LatLng:LatLng, Map:Map, Marker:Marker, LatLngBounds:LatLngBounds } };})();";                 /* 22자 */
function viewBody(state, leg, opt) {
  const o = opt || {};
  const b = { ok: true, state: state, biz: (state === 'expired' || o.biz === null) ? undefined : (o.biz || 'academy'), orgName: o.orgName || '가온학원', carName: '1호차', name: state === 'expired' ? '' : '가하은', leg: state === 'expired' ? '' : leg,
    place: state === 'expired' ? null : { label: '행복아파트 정문', lat: 37.45, lon: 126.70 },
    car: state === 'live' ? { lat: 37.46, lon: 126.71, at: Date.now() - 120000 } : null,
    eta: (state === 'wait' || state === 'live') ? '15:42' : '', doneAt: state === 'done' ? '15:44' : '',
    others: ['나도윤', '다가을'] };                            /* ★ 화면이 모르는 칸 — 그려지면 안 된다 */
  if (state === 'wait' || state === 'live') b.driverTel = (o.tel === undefined) ? '010-1234-5678' : o.tel;
  return b;
}
async function openTrack(b, port, size, reply, opt) {
  const o = opt || {};
  const ctx = await b.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1, colorScheme: o.dark ? 'dark' : 'light' });
  const p = await ctx.newPage();
  p.__errs = []; p.__calls = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message)));
  if (o.clock) await p.clock.install();
  await p.route('**', (r) => {
    const u = r.request().url();
    if (u.indexOf('http://127.0.0.1:') === 0) return r.continue();
    return r.abort();
  });
  await p.route('**/firebasejs/**/firebase-app.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function initializeApp(){ return {}; }' }));
  await p.route('**/firebasejs/**/firebase-firestore.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript',
    body: 'export function getFirestore(){ return {}; } export function doc(){ return {}; } export async function getDoc(){ window.__fs=(window.__fs||0)+1; return { exists:()=>false }; }' }));
  p.__kakaoHits = 0;
  await p.route('https://dapi.kakao.com/**', (r) => {
    p.__kakaoHits++;
    if (o.sdkFail) return r.abort();
    return r.fulfill({ status: 200, contentType: 'text/javascript', body: KAKAO_FAKE });
  });
  await p.route('https://cosroad.vercel.app/api/live', (r) => {
    const req = r.request();
    p.__calls.push({ url: req.url(), method: req.method(), body: req.postData() || '' });
    const out = reply(p.__calls.length);
    if (out === 'net') return r.abort();
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) });
  });
  if (o.big) await p.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '150%'; }); });
  await p.goto('http://127.0.0.1:' + port + '/track?t=' + (o.token || TOK), { waitUntil: 'load' });
  await p.waitForTimeout(250);
  p.__ctx = ctx;
  return p;
}
const txt = (p) => p.evaluate(() => document.getElementById('root').innerText);
const hasCall = (p) => p.evaluate(() => { const a = document.querySelector('a.tk-call'); return a ? a.getAttribute('href') : ''; });
const KAKAO_FAKE2 = "(function(){ window.__kk={maps:0,markers:0,moves:0,hide:0,bounds:0,loads:0,ovs:[],lines:[]};"
  + "function LatLng(a,b){ this.a=a; this.b=b; }"
  + "function Map(el,o){ window.__kk.maps++; this.el=el; el.setAttribute('data-kk','map'); } Map.prototype.setBounds=function(){ window.__kk.bounds++; };"
  + "function Marker(o){ window.__kk.markers++; this.pos=o.position; this.title=o.title; this.on=!!o.map; } Marker.prototype.setPosition=function(p){ window.__kk.moves++; this.pos=p; }; Marker.prototype.setMap=function(m){ if(!m) window.__kk.hide++; this.on=!!m; };"
  + "function CustomOverlay(o){ this.el=o.content; this.pos=o.position; this.on=!!o.map; window.__kk.ovs.push(this); } CustomOverlay.prototype.setPosition=function(p){ window.__kk.moves++; this.pos=p; }; CustomOverlay.prototype.setMap=function(m){ this.on=!!m; };"
  + "function Polyline(o){ this.path=o.path; this.on=!!o.map; this.style=o.strokeStyle||''; window.__kk.lines.push(this); } Polyline.prototype.setPath=function(p){ this.path=p; };"
  + "function LatLngBounds(){ } LatLngBounds.prototype.extend=function(){};"
  + "window.kakao={ maps:{ load:function(cb){ window.__kk.loads++; cb(); }, LatLng:LatLng, Map:Map, Marker:Marker, CustomOverlay:CustomOverlay, Polyline:Polyline, LatLngBounds:LatLngBounds } };})();";

(async () => {
  if (THIS_REF) cp.execSync('git -C ' + COS_ROOT + ' show ' + THIS_REF + ':index.html > "' + APP + '"', { shell: 'bash' });
  const b = await chromium.launch({ channel: 'chrome' });
  let bad = 0, n = 0;
  const say = (ok, line) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + line); };
  console.log('    (이 회차 판: ' + (THIS_REF || '작업트리') + ')');

  /* ═══ ① 기관 목록 — _test 만 켜짐 ═══ */
  console.log('\n① 앱 깃발 = 기관 목록 (지금 업체로 판정)');
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    for (const role of ['driver', 'admin']) {
      const p = await boot(b, APP, biz, role);
      const r = await p.evaluate((role) => {
        const btn = () => { showSharePanel(); const has = Array.from(document.querySelectorAll('#share-content button')).some((x) => /출발 알림 보내기/.test(x.textContent)); closeModal('share-modal'); return has; };
        const off = { on: LIVE_APP_ON, btn: btn() };
        if (role === 'driver') window._driverOrg = '_test'; else window._userOrgId = '_test';
        const on = { on: LIVE_APP_ON, btn: btn(), org: getFbOrgId() };
        return { off, on };
      }, role);
      say(r.off.on === false && r.off.btn === false && r.on.on === true && r.on.btn === true && r.on.org === '_test',
        ('[' + biz + ' · ' + role + '] 다른 업체 꺼짐 · _test 켜짐(출발 알림 단추)').padEnd(52) + JSON.stringify(r));
      await p.__ctx.close();
    }
  }

  /* ═══ ② 기사 휴대폰 필수 ═══ */
  console.log('\n② 차량 기사 휴대폰 필수 (업종 넷)');
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    const p = await boot(b, APP, biz, 'admin');
    const r = await p.evaluate(async () => {
      /* 옛 차량 — 번호 없이 저장돼 있던 것(옮기지 않는다 · 표시만) */
      cars[0].phone = ''; saveCars(cars);
      currentAdminTab = 'cars'; currentCarTab = 0; switchTab('admin');
      const card = document.getElementById('admin-content').innerText;
      const chip = Array.from(document.querySelectorAll('#admin-content button')).some((x) => /1호차/.test(x.textContent) && /⚠/.test(x.textContent));
      const inp = document.getElementById('car-phone-0');
      window.__a = [];
      const srvBefore = ((window.__srv['biz_acme']['data/cars'] || [])[0] || {}).phone;
      saveCarsAndMembers();
      const saved = (window.__srv['biz_acme']['data/cars'] || [])[0] || {};
      await new Promise((x) => setTimeout(x, 120));
      const blocked = { alert: window.__a[0] || '', focus: document.activeElement && document.activeElement.id, same: saved.phone === srvBefore };
      currentAdminTab = 'dashboard'; switchTab('admin');
      const dash = /기사 휴대폰 없는 차량 1대/.test(document.getElementById('admin-content').innerText);
      currentMode = 'admin'; switchTab('drive');
      const drive = /기사 휴대폰 없음/.test(document.body.innerText);
      currentAdminTab = 'cars'; switchTab('admin');
      const el = document.getElementById('car-phone-0'); el.value = '010-1234-5678'; el.dispatchEvent(new Event('input', { bubbles: true }));
      window.__a = [];
      saveCarsAndMembers();
      await new Promise((x) => setTimeout(x, 300));
      const saved2 = (window.__srv['biz_acme']['data/cars'] || [])[0] || {};
      /* 쓰지 않는 빈 차량(기사·차량번호·배정 없음)은 번호 없어도 저장된다 */
      cars.push({ id: 'car9', name: '9호차', driver: '', phone: '', plate: '' }); window.__a = [];
      saveCarsAndMembers();
      return { label: inp ? inp.getAttribute('placeholder') : '', card: /⚠ 기사 휴대폰 없음/.test(card), chip, blocked, dash, drive,
               ok2: window.__a.length === 0 && /1234/.test(String(saved2.phone || '')), unused: window.__a.length === 0 };
    });
    say(/^기사 휴대폰/.test(r.label) && r.card && r.chip, ('[' + biz + '] 칸 이름 「기사 휴대폰」 · 카드·호차 ⚠').padEnd(52) + r.label);
    say(/기사 휴대폰 번호를 넣어 주세요/.test(r.blocked.alert) && r.blocked.focus === 'car-phone-0' && r.blocked.same,
      ('  번호 없으면 저장 멈춤 · 그 칸에 초점 · 서버 그대로').padEnd(52) + JSON.stringify(r.blocked).slice(0, 90));
    say(r.dash && r.drive, ('  대시보드 할 일 · 운행 화면(관리자) 한 줄').padEnd(52) + r.dash + '/' + r.drive);
    say(r.ok2 && r.unused, ('  번호 넣으면 저장 · 쓰지 않는 빈 차량은 안 막음').padEnd(52) + r.ok2 + '/' + r.unused);
    await p.__ctx.close();
  }

  /* ═══ ③ 기사 머리줄 — 위치 제공 알림 ═══ */
  console.log('\n③ 기사 머리줄 — 위치 제공 알림(위치정보법 19조③)');
  {
    const p = await boot(b, APP, 'academy', 'driver');
    const r = await p.evaluate(async () => {
      LIVE_APP_ORGS = ['biz_acme'];                        /* 이 업체를 켠 흉내(업체를 바꾸면 기기 칸이 갈린다) */
      window._auth = { currentUser: { isAnonymous: false, getIdToken: async () => 'tok' } };
      window.__api = [];
      window.fetch = async (u, init) => {
        const bd = JSON.parse(init.body); window.__api.push(bd.action);
        if (bd.action === 'start') return { status: 200, json: async () => ({ ok: true, key: 'k'.repeat(32), runId: 'r', expiresAt: Date.now() + 7200e3 }) };
        if (bd.action === 'provided') return { status: 200, json: async () => ({ ok: true, count: 2, items: [{ hm: '15:00', memberId: '1', rcv: ['…0001'], purpose: '귀가 차량 위치·도착 예정 안내' }] }) };
        return { status: 200, json: async () => ({ ok: true }) };
      };
      try { Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition: () => 1, clearWatch: () => {} } }); } catch (e) {}
      window.confirm = () => true;
      const ok = await liveStart(liveLeg());
      renderDrive();
      const before = (document.getElementById('live-prov') || {}).textContent || '';
      await liveProvided(_live);
      const after = (document.getElementById('live-prov') || {}).textContent || '';
      const timer = !!_live.provTimer;
      stopLive('done');
      return { ok, before, after, timer, api: window.__api.join(','), gone: !_live };
    });
    say(r.ok && /제공 내역은 곧/.test(r.before), ('운행 시작 → 머리줄 자리').padEnd(52) + r.before);
    /* ★ 90-N(v379): 「보호자」 → 업종 말(학원 학부모 · 공공 보호자 · 물류 담당자 · 택배 받는분) — 이 묶음은 그 업종 말로 잰다 */
    say(/(보호자|학부모|담당자|받는분) 2건에 위치 제공 · 최근 15:00 곳1 (보호자|학부모|담당자|받는분)\(…0001\) · 귀가 차량 위치·도착 예정 안내/.test(r.after), ('provided → 시각·누구·번호 끝·목적').padEnd(52) + r.after);
    say(r.timer && r.gone && /stop/.test(r.api), ('  60초 타이머 · stopLive 가 거둠(로그아웃 짝)').padEnd(52) + r.api);
    await p.__ctx.close();
  }

  /* ═══ ④ 위치 화면 — 순서·번호·🚐·선 ═══ */
  console.log('\n④ 위치 화면 — 「N곳 중 K번째」 · 번호 원 · 우리 · ✓ · 🚐 · 열려 있는 동안만 선');
  {
    const S0 = await serve();
    const base = Date.now();
    const pt = (i, acc) => ({ lat: 37.45 + i * 0.001, lon: 126.70 + i * 0.001, at: base + i * 15000, acc: acc });
    let k = 0;
    const seq = [pt(0, 10), pt(1, 12), pt(2, 500), pt(3, 15)];
    const reply = () => {
      const c = seq[Math.min(k, seq.length - 1)]; k++;
      return { ok: true, state: 'live', biz: 'academy', orgName: '가온학원', carName: '1호차', name: '가하은', leg: 'drop',
        place: { label: '정문', lat: 37.452, lon: 126.702 }, car: c, eta: '15:42', doneAt: '', driverTel: '010-1234-5678',
        stops: [{ n: 1, lat: 37.451, lon: 126.701, done: true, me: false }, { n: 2, lat: 37.452, lon: 126.702, done: false, me: true }, { n: 3, lat: 37.453, lon: 126.703, done: false, me: false }],
        myN: 2, total: 3, ahead: 0 };
    };
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.__errs = [];
    p.on('pageerror', (e) => p.__errs.push(String(e && e.message)));
    await p.clock.install();
    await p.route('**', (r) => (r.request().url().indexOf('http://127.0.0.1:') === 0 ? r.continue() : r.abort()));
    await p.route('**/firebasejs/**/firebase-app.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function initializeApp(){ return {}; }' }));
    await p.route('**/firebasejs/**/firebase-firestore.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function getFirestore(){ return {}; } export function doc(){ return {}; } export async function getDoc(){ return { exists:()=>false }; }' }));
    await p.route('https://dapi.kakao.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: KAKAO_FAKE2 }));
    await p.route('https://cosroad.vercel.app/api/live', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply()) }));
    await p.goto('http://127.0.0.1:' + S0.port + '/track?t=' + TOK, { waitUntil: 'load' });
    /* 흉내 SDK 를 받고 그릴 때까지(바쁜 컴퓨터에서는 1.5초로 모자랐다) — 최대 20초 */
    for (let i = 0; i < 40; i++) { await p.clock.runFor(500); await p.waitForTimeout(30); if (await p.evaluate(() => !!(window.__kk && window.__kk.ovs.length))) break; }
    const t1 = await p.evaluate(() => document.getElementById('root').innerText);
    say(/우리 가하은 님 귀가 순서: 3곳 중 2번째 · 앞에 0곳 남음/.test(t1), ('순서 한 줄(업종 낱말 · 앞에 남은 곳)').padEnd(52) + (t1.match(/우리[^\n]*/) || [''])[0]);
    const ov = await p.evaluate(() => window.__kk.ovs.filter((o) => o.on).map((o) => o.el.className + ':' + o.el.textContent));
    say(ov.some((x) => /tk-stop tk-stop-done:① ✓/.test(x)) && ov.some((x) => /tk-stop tk-stop-me:② 우리/.test(x)) && ov.some((x) => /^tk-stop:③$/.test(x)) && ov.some((x) => /^tk-car:(🚐)?$/.test(x)),   /* ★ 77-G3: 업종을 알면 차는 그림(글자 0) · 모르면 🚐 */
      ('번호 원 · 우리(색 다름) · 끝난 곳 ✓ · 🚐').padEnd(52) + ov.join(' | '));
    say(!/나도윤|다가을|정문 101/.test(t1) && !/나도윤|다가을/.test(ov.join('')), ('  다른 집 이름·주소 글 0').padEnd(52));
    for (let i = 0; i < 8 && k < 4; i++) { await p.clock.runFor(15100); await p.waitForTimeout(50); }
    /* ★ 77-G2: 노선 선(점선 · 번호 차례)이 하나 더 생겼다 — 지나간 선(실선)만 센다 */
    const ln = await p.evaluate(() => { const L = window.__kk.lines.filter((x) => x.style !== 'shortdash'); return { lines: L.length, pts: L.length ? L[0].path.length : 0 }; });
    say(ln.lines === 0, ('★ 91-I 정정 2: 지나간 길 얇은 선 0(점선 대신 생기는 선 없음)').padEnd(52) + JSON.stringify(ln));   /* 77-G 「지나간 선」은 사장님 12-18 12:15 결정으로 없앰 */
    const maps = await p.evaluate(() => window.__kk.maps);
    say(maps === 1, ('지도 다시 만들기 0(지도 1)').padEnd(52) + maps);
    const store = await p.evaluate(() => { let n = 0; try { n = localStorage.length + sessionStorage.length; } catch (e) {} return n; });
    say(store === 0, ('기기 저장 0(선은 이 화면에만)').padEnd(52) + store);
    say(p.__errs.length === 0, ('페이지 오류 0').padEnd(52) + p.__errs.join(' | '));
    await ctx.close();
    S0.srv.close();
  }

  await b.close();
  console.log('\n' + (bad ? '실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('ERR', (e && e.stack) || e); process.exit(1); });
