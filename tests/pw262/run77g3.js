/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드77-G3(v357) 실제 크롬 390·360 — 위치 화면 업종 아이콘 · 철회한 기사는 다시 묻지 않음
   ① 보호자 위치 화면 차 표시 = 업종 아이콘 — 업종 넷 × 390·360 × 보이는 중(live)·아직 안 보냄(wait)·잠시 멈춤(paused)
      · 지도 위 그림 = 그 업종 SVG(바이트 같음 · 실제로 그려짐 96×96 · 44px) · 글 줄 작은 그림(18px) · 잠시 멈춤 = 차 0
      · 진행 방향 회전 rotate(deg)(동 90 · 북 0 · 남 180 · 서 270) · 미끄러짐 그대로 · 넘침·오류 0
      · 업종 모름(옛 토큰) → 🚐 글자 · 77-G2 좌우 뒤집기 그대로
   ② 앱 — 철회한 기사(revoked): 출발 알림 때 동의 창 0 · 위치 안 올림 · 처음 기사(consent)는 종전대로 한 번 물음
   ③ 다른 업체(위치 꺼짐) 기사 화면 — 앞 판(v356)과 바이트 같음 · 업종 넷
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
async function boot(b, org, biz, w, appPath) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  await p.addInitScript(seed(org, biz));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + (appPath || APP), { waitUntil: 'domcontentloaded' });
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


const BIZ = ['academy', 'public', 'logistics', 'delivery'];
const VIEWSRC = fs.readFileSync(COS_ROOT + '/share/view.js', 'utf8').split(String.fromCharCode(13)).join('');
const CAR = new Function('return ' + VIEWSRC.slice(VIEWSRC.indexOf('const CAR_SVG = {') + 'const CAR_SVG = '.length, VIEWSRC.indexOf(String.fromCharCode(10) + '};', VIEWSRC.indexOf('const CAR_SVG = {')) + 2))();
const BW = { academy: ['drop', '귀가'], public: ['pick', '픽업'], logistics: ['depart', '납품'], delivery: ['depart', '배송'] };
/* 지도 위 차 그림을 문서에 붙여 실제로 그려지는지 잰다(가짜 지도는 그림을 문서에 안 붙인다) */
const carProbe = (p) => p.evaluate(async () => {
  const o = window.__kk.ovs.find((x) => x.el && x.el.className === 'tk-car'); if (!o) return null;
  if (!o.el.isConnected) document.body.appendChild(o.el);
  const im = o.el.querySelector('img'); if (im && !im.complete) await new Promise((r) => { im.onload = r; im.onerror = r; setTimeout(r, 1500); });
  const r = im ? im.getBoundingClientRect() : null;
  return { on: o.on, img: !!im, src: im ? decodeURIComponent(im.src.replace(/^data:image\/svg\+xml;charset=utf-8,/, '')) : '', nw: im ? im.naturalWidth : 0,
    w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, txt: o.el.textContent, tf: o.el.firstChild.style.transform, moves: o.moves, lon: o.pos.b, lat: o.pos.a };
});
const miniProbe = (p) => p.evaluate(async () => {
  const ims = Array.from(document.querySelectorAll('#root img.tk-car-mini'));
  for (const im of ims) if (!im.complete) await new Promise((r) => { im.onload = r; im.onerror = r; setTimeout(r, 1500); });
  return ims.map((im) => { const r = im.getBoundingClientRect(); return { nw: im.naturalWidth, w: Math.round(r.width), h: Math.round(r.height), line: im.parentElement.innerText.trim(),
    src: decodeURIComponent(im.src.replace(/^data:image\/svg\+xml;charset=utf-8,/, '')) }; });
});

(async () => {
  const b = await chromium.launch();
  const S0 = await serve();

  console.log('════ ① 위치 화면 차 표시 = 업종 아이콘');
  for (const biz of BIZ) {
    for (const w of [390, 360]) {
      /* live — 동쪽으로 100m → 북쪽 100m(미끄러짐 · 방향) */
      const cars = [{ lat: 37.45, lon: 126.70, at: 1 }, { lat: 37.45, lon: 126.7011, at: 2 }, { lat: 37.4509, lon: 126.7011, at: 3 }];
      const p = await openTrack(b, S0.port, w, (h) => live(biz, BW[biz][0], cars[Math.min(h - 1, cars.length - 1)]));
      const c0 = await carProbe(p);
      say(c0 && c0.img && c0.src === CAR[biz] && c0.txt === '', w + ' ' + biz + ' ★ live 지도 차 = 그 업종 SVG(바이트 같음) · 🚐 글자 0', c0 && (c0.src.length + 'B'));
      say(c0 && c0.nw === 96 && c0.w === 44 && c0.h === 44, w + ' ' + biz + '   실제로 그려짐(96×96 그림 → 44px)', c0 && (c0.nw + ' → ' + c0.w + '×' + c0.h));
      const m0 = await miniProbe(p);
      say(m0.length === 1 && m0[0].src === CAR[biz] && m0[0].nw === 96 && m0[0].w === 18 && /마지막 위치/.test(m0[0].line), w + ' ' + biz + '   글 줄 「마지막 위치」 작은 그림 18px', m0.map((x) => x.w + 'px ' + x.line).join('|'));
      const mv0 = c0.moves;
      await p.clock.runFor(5100); await p.waitForTimeout(60);
      for (let i = 0; i < 10; i++) { await p.clock.runFor(400); await p.waitForTimeout(20); }
      const g1 = await carProbe(p);
      await p.clock.runFor(500); await p.waitForTimeout(30);
      const g2 = await carProbe(p);
      say(g1.moves - mv0 >= 5 && g1.lon > 126.70 && g1.lon < 126.7011 && Math.abs(g2.lon - 126.7011) < 1e-7, w + ' ' + biz + ' ★ 미끄러짐 그대로(가는 중 · 끝은 새 점)', (g1.moves - mv0) + '번');
      say(g2.tf === 'rotate(90deg)', w + ' ' + biz + ' ★ 동쪽으로 가면 rotate(90deg)(뒤집기 0)', g2.tf);
      await p.clock.runFor(5000); await p.waitForTimeout(40);
      for (let i = 0; i < 13; i++) { await p.clock.runFor(400); await p.waitForTimeout(20); }
      const g3 = await carProbe(p);
      say(g3.tf === 'rotate(0deg)', w + ' ' + biz + '   북쪽으로 가면 rotate(0deg)', g3.tf);
      say((await p.evaluate(() => window.__kk.maps)) === 1 && (await overflow(p)) <= 0 && p.__errs.length === 0, w + ' ' + biz + '   지도 하나 · 넘침 0 · 오류 0', p.__errs.join('|'));
      await p.__ctx.close();
      /* wait — 차 점 없음 · 글 줄 작은 그림 */
      const pw = await openTrack(b, S0.port, w, () => Object.assign(live(biz, BW[biz][0], null), { state: 'wait' }));
      const cw = await carProbe(pw), mw = await miniProbe(pw);
      say(!cw && mw.length === 1 && mw[0].src === CAR[biz] && mw[0].w === 18 && /차량이 아직 위치를 보내지 않았어요/.test(mw[0].line), w + ' ' + biz + ' ★ wait — 지도 차 0 · 「아직 안 보냄」 줄 작은 그림', mw.map((x) => x.line).join('|'));
      say((await overflow(pw)) <= 0 && pw.__errs.length === 0, w + ' ' + biz + '   wait 넘침 0 · 오류 0', pw.__errs.join('|'));
      await pw.__ctx.close();
      /* paused — 차 0 · 아이콘 0 */
      const pp = await openTrack(b, S0.port, w, () => Object.assign(live(biz, BW[biz][0], null), { state: 'paused' }));
      const cp = await carProbe(pp), mp = await miniProbe(pp);
      const tp = await pp.evaluate(() => document.getElementById('root').innerText);
      say(!cp && mp.length === 0 && /⏸ 잠시 위치를 볼 수 없어요/.test(tp) && !/🚐/.test(tp), w + ' ' + biz + ' ★ paused — 지도 차 0 · 작은 그림 0 · 🚐 0', (tp.match(/⏸[^\n]*/) || [''])[0]);
      say((await overflow(pp)) <= 0 && pp.__errs.length === 0, w + ' ' + biz + '   paused 넘침 0 · 오류 0', pp.__errs.join('|'));
      await pp.__ctx.close();
    }
  }
  /* 업종 모름(옛 토큰) → 🚐 · 77-G2 뒤집기 그대로 */
  for (const w of [390, 360]) {
    const cars = [{ lat: 37.45, lon: 126.70, at: 1 }, { lat: 37.45, lon: 126.7011, at: 2 }];
    const p = await openTrack(b, S0.port, w, (h) => { const j = live('academy', 'drop', cars[Math.min(h - 1, 1)]); delete j.biz; return j; });
    const c = await carProbe(p), m = await miniProbe(p);
    const tx = await p.evaluate(() => document.getElementById('root').innerText);
    say(c && !c.img && c.txt === '🚐' && m.length === 0 && /🚐 마지막 위치/.test(tx), w + ' ★ 업종 모름 → 지도·글 줄 모두 🚐(옛 그대로)', c && c.txt);
    await p.clock.runFor(5100); await p.waitForTimeout(60);
    for (let i = 0; i < 11; i++) { await p.clock.runFor(400); await p.waitForTimeout(20); }
    const g = await carProbe(p);
    say(/^scaleX\(-1\) rotate\(-?[0-9.e-]+deg\)$/.test(g.tf), w + '   🚐 은 동쪽이면 좌우 뒤집기(77-G2 그대로)', g.tf);
    say(p.__errs.length === 0, w + '   오류 0', p.__errs.join('|'));
    await p.__ctx.close();
  }

  console.log('\n════ ② 앱 — 철회한 기사는 다시 묻지 않음');
  for (const biz of BIZ) {
    for (const w of [390, 360]) {
      const p = await boot(b, '_test', biz, w);
      const r = await p.evaluate(async (leg) => {
        let conf = 0; window.confirm = function () { conf++; return true; };
        /* ★ 90-Z: 동의는 confirm 이 아니라 한 페이지 모달 — 뜨면 세고 「동의하고 시작」 · 폰 권한 묻기는 가짜(웹 허락 창 0) */
        window.livePermsAsk = async function () { return true; };
        const _mt = setInterval(function () { if (document.getElementById('live-consent-modal')) { conf++; liveConsentAgree(); } }, 20);
        const calls = []; window.liveApi = async function (body) { calls.push(JSON.parse(JSON.stringify(body))); return { code: 200, body: { ok: false, why: window.__why, message: 'x' } }; };
        window.__why = 'revoked'; _live = null;
        const a = await liveStart(leg); const out = { a: a, conf: conf, calls: calls.length, live: !!_live, consent: calls.some((x) => x.consent === true) };
        conf = 0; calls.length = 0; window.__why = 'consent';
        const b2 = await liveStart(leg); out.b = b2; out.conf2 = conf; out.calls2 = calls.length; out.consent2 = calls.length === 2 && calls[1].consent === true;
        clearInterval(_mt);
        return out;
      }, BW[biz][0] === 'depart' ? 'depart' : BW[biz][0]);
      say(r.a === false && r.conf === 0 && r.calls === 1 && !r.live && !r.consent, w + ' ' + biz + ' ★ revoked — 동의 창 0 · 요청 1 · 위치 안 올림', JSON.stringify({ conf: r.conf, calls: r.calls }));
      say(r.conf2 === 1 && r.consent2, w + ' ' + biz + '   처음(consent) — 동의 창 1 · 다시 보낼 때 consent:true', JSON.stringify({ conf: r.conf2, calls: r.calls2 }));
      say(p.__errs.length === 0, w + ' ' + biz + '   오류 0', p.__errs.join('|'));
      await p.__ctx.close();
    }
  }

  console.log('\n════ ③ 다른 업체(위치 꺼짐) 기사 화면 — 앞 판과 바이트 같음');
  /* ★ 90-U: 이 칸은 **77-G3 회차의 약속**(그 판이 위치 꺼진 업체 기사 화면을 안 바꿨다)이라 양쪽을 커밋에 고정한다 —
     전에는 작업트리 ↔ HEAD 를 견줘, 뒷 회차가 학원·공공 기사 카드를 바꾸는 동안(커밋 전) 거짓으로 깨지고 커밋 뒤엔 늘 같았다(CLAUDE.md 검사 묶음 규칙). */
  const R357 = require('../thisref.js').thisRef(357) || 'HEAD';
  const OLD = path.join(require('os').tmpdir(), 'cos77g3_old_index.html'), NEW = path.join(require('os').tmpdir(), 'cos77g3_new_index.html');
  fs.writeFileSync(OLD, require('child_process').execSync('git show ' + R357 + '^:index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
  fs.writeFileSync(NEW, require('child_process').execSync('git show ' + R357 + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
  const grab = (p) => p.evaluate(() => { renderDrive(); return document.getElementById('header-btns').innerHTML + '||' + document.getElementById('app-content').innerHTML; });
  for (const biz of BIZ) {
    const pn = await boot(b, 'biz_acme', biz, 390, NEW), po = await boot(b, 'biz_acme', biz, 390, OLD);
    const a = await grab(pn), o = await grab(po);
    say(a === o && a.length > 500, biz + ' ★ biz_acme 머리줄 + 운행 화면 바이트 같음', a.length + 'B');
    await pn.__ctx.close(); await po.__ctx.close();
  }
  try { fs.unlinkSync(OLD); fs.unlinkSync(NEW); } catch (e) {}

  S0.srv.close();
  await b.close();
  console.log('\n' + (bad ? '실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('ERR', (e && e.stack) || e); process.exit(1); });
