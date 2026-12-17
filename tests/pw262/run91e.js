/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-E 실제 크롬 — 받는 분 위치 보기 「🚐 차량 따라가기」 · 「⌖ 전체 보기」 (가짜 카카오 SDK · 진짜 카카오·실서버 0)
   ① 단추 보이기 — live + 차 + 지점 = 둘 · 지점 좌표 없음 = 따라가기만 · 출발 전(차 없음) = 전체 보기만 · 360·390 넘침 0 · 단추가 지도 칸 밖·위(누르면 단추가 받음)
   ② 따라가기 — 누르면 레벨 3 + 차 가운데 · 켜짐 표시 · 다음 위치(5초)에 panTo · 손 끌기(dragstart)·확대(zoom_start) → 꺼짐 · 우리 움직임은 안 셈
   ③ 전체 보기 — relayout → setBounds(지점·차·남은 선) · 따라가기 끔 · 같은 화면이면 깜빡 · 처음 열 때 맞춤 한 번(종전)
   ★ 진짜 카카오 지도로 잰 재현은 결과_91E(저장소 밖 도구) */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 160))); };
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
function serve() {
  const srv = http.createServer((req, res) => {
    let q = String(req.url || '/').split('?')[0]; if (q === '/') q = '/index.html';
    let f = path.join(COS_ROOT, q); if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f = f + '.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port })));
}
const KAKAO_FAKE = "(function(){ window.__kk={log:[],ev:{}}; var L=function(f){ window.__kk.log.push(f); };"
  + "function LatLng(a,b){ this.a=a; this.b=b; } LatLng.prototype.getLat=function(){return this.a;}; LatLng.prototype.getLng=function(){return this.b;};"
  + "function Map(el,o){ this.lv=o.level||5; this.c=o.center||new LatLng(37,127); window.__kk.map=this; }"
  + "Map.prototype.setBounds=function(b){ L('setBounds'); this.lv=7; this.c=new LatLng(37.419,126.704); }; Map.prototype.setCenter=function(c){ L('setCenter'); this.c=c; };"
  + "Map.prototype.setLevel=function(v){ L('setLevel'); this.lv=v; }; Map.prototype.panTo=function(c){ L('panTo'); this.c=c; }; Map.prototype.relayout=function(){ L('relayout'); };"
  + "Map.prototype.getLevel=function(){ return this.lv; }; Map.prototype.getCenter=function(){ return this.c; };"
  + "function Marker(o){} Marker.prototype.setPosition=function(){}; Marker.prototype.setMap=function(){};"
  + "function CustomOverlay(o){ this.el=o.content; } CustomOverlay.prototype.setPosition=function(){}; CustomOverlay.prototype.setMap=function(){}; CustomOverlay.prototype.setContent=function(c){ this.el=c; };"
  + "function Polyline(){} Polyline.prototype.setPath=function(){}; Polyline.prototype.setMap=function(){}; Polyline.prototype.setOptions=function(){};"
  + "function LatLngBounds(){} LatLngBounds.prototype.extend=function(){};"
  + "var event={ addListener:function(t,name,fn){ window.__kk.ev[name]=fn; } };"
  + "window.kakao={ maps:{ load:function(cb){ cb(); }, LatLng:LatLng, Map:Map, Marker:Marker, CustomOverlay:CustomOverlay, Polyline:Polyline, LatLngBounds:LatLngBounds, event:event } };})();";
async function openTrack(b, port, w, body) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); p.__errs = []; p.__body = body;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message)));
  await p.route('**', (r) => (r.request().url().indexOf('http://127.0.0.1:') === 0 ? r.continue() : r.abort()));
  await p.route('**/firebasejs/**/firebase-app.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function initializeApp(){ return {}; }' }));
  await p.route('**/firebasejs/**/firebase-firestore.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function getFirestore(){ return {}; } export function doc(){ return {}; } export async function getDoc(){ return { exists:()=>false }; }' }));
  await p.route('https://dapi.kakao.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: KAKAO_FAKE }));
  await p.route('https://cosroad.vercel.app/api/live', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(p.__body) }));
  await p.goto('http://127.0.0.1:' + port + '/track?t=AbCdEfGhIjKlMnOpQrStUv', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__kk && window.__kk.map, {}, { timeout: 20000 });
  await p.waitForTimeout(300);
  return { ctx, p };
}
const btn = (p) => p.evaluate(() => {
  const f = document.getElementById('tk-fit'), w = document.getElementById('tk-follow'), m = document.getElementById('tk-map');
  const sv = (e) => !!e && getComputedStyle(e).display !== 'none';
  const top = (e) => { if (!sv(e)) return ''; const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t === e ? 'self' : (t && t.id) || (t && t.tagName); };
  const mr = m.getBoundingClientRect(), fr = f.getBoundingClientRect();
  return { fit: sv(f), fol: sv(w), on: w.classList.contains('on'), fitTop: top(f), folTop: top(w), inMap: fr.bottom <= mr.bottom + 1 && fr.right <= mr.right + 1, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
(async () => {
  const S0 = await serve();
  const b = await chromium.launch();
  const BASE = { ok: true, state: 'live', biz: 'logistics', orgName: '(주)프리존', carName: '1호차', name: '쿠팡 인천센터', leg: 'depart',
    place: { label: '쿠팡 인천센터', lat: 37.401, lon: 126.680 }, car: { lat: 37.438, lon: 126.728, at: Date.now(), acc: 10 }, eta: '16:06', doneAt: '', driverTel: '010-1234-5678', stops: [], myN: 3, total: 8, ahead: 2, minLeft: 59, startLabel: '', route: '' };
  console.log('════ ① 단추 보이기');
  for (const w of [360, 390]) {
    const { ctx, p } = await openTrack(b, S0.port, w, BASE);
    const r = await btn(p);
    say(r.fit && r.fol && !r.on && r.fitTop === 'self' && r.folTop === 'self' && r.inMap && r.over <= 0 && !p.__errs.length, '★ ' + w + ' 운행 중 — 단추 둘 · 누르면 단추가 받음(지도 아래 깔림 0) · 넘침 0', JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await openTrack(b, S0.port, 390, Object.assign({}, BASE, { place: null }));
    const r = await btn(p);
    say(!r.fit && r.fol, '★ 지점 좌표 없음 → 「전체 보기」 숨김 · 따라가기만', JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await openTrack(b, S0.port, 390, Object.assign({}, BASE, { state: 'wait', car: null }));
    const r = await btn(p);
    say(r.fit && !r.fol, '  출발 전(차 위치 없음) → 따라가기 숨김 · 전체 보기만', JSON.stringify(r));
    await ctx.close();
  }
  console.log('════ ② 따라가기 · ③ 전체 보기');
  {
    const { ctx, p } = await openTrack(b, S0.port, 390, BASE);
    const first = await p.evaluate(() => window.__kk.log.slice());
    say(first.indexOf('setBounds') >= 0, '  처음 열 때 맞춤 한 번(종전)', first.join(','));
    await p.evaluate(() => { window.__kk.log.length = 0; });
    await p.tap('#tk-follow'); await p.waitForTimeout(100);
    const f1 = await p.evaluate(() => ({ log: window.__kk.log.slice(), lv: window.__kk.map.getLevel(), lat: window.__kk.map.getCenter().getLat() }));
    const v1 = await btn(p);
    say(v1.on && f1.lv === 3 && f1.lat === 37.438 && f1.log.indexOf('setLevel') >= 0, '★ 따라가기 — 레벨 3 · 차 가운데 · 단추 켜짐', JSON.stringify(f1));
    await p.evaluate(() => { window.__kk.log.length = 0; });
    p.__body = Object.assign({}, BASE, { car: { lat: 37.430, lon: 126.720, at: Date.now(), acc: 10 } });
    await p.waitForTimeout(6000);
    const f2 = await p.evaluate(() => ({ log: window.__kk.log.slice(), lat: window.__kk.map.getCenter().getLat() }));
    say(f2.log.indexOf('panTo') >= 0 && f2.lat === 37.43, '★ 다음 위치(5초) → 지도도 따라감(panTo)', JSON.stringify(f2));
    await p.waitForTimeout(700);
    await p.evaluate(() => window.__kk.ev.dragstart && window.__kk.ev.dragstart());
    say(!(await btn(p)).on, '★ 손으로 끌면 따라가기 꺼짐(사용자 조작 우선)', '');
    await p.tap('#tk-follow'); await p.waitForTimeout(100);
    await p.evaluate(() => window.__kk.ev.zoom_start && window.__kk.ev.zoom_start());
    say((await btn(p)).on, '  우리 확대(누른 뒤 0.6초 안)는 손 조작으로 안 셈', '');
    await p.waitForTimeout(700);
    await p.evaluate(() => window.__kk.ev.zoom_start && window.__kk.ev.zoom_start());
    say(!(await btn(p)).on, '  손으로 확대하면 꺼짐', '');
    await p.tap('#tk-follow'); await p.waitForTimeout(100);
    await p.evaluate(() => { window.__kk.log.length = 0; window.__kk.map.lv = 2; });
    await p.tap('#tk-fit'); await p.waitForTimeout(100);
    const g = await p.evaluate(() => ({ log: window.__kk.log.join(','), lv: window.__kk.map.getLevel() }));
    say(/relayout,setBounds/.test(g.log) && g.lv === 7 && !(await btn(p)).on, '★ 확대한 뒤 전체 보기 → relayout → setBounds(돌아옴) · 따라가기 꺼짐', JSON.stringify(g));
    await p.evaluate(() => { window.__fl = 0; const w = document.getElementById('tk-mapwrap'); new MutationObserver(() => { if (w.classList.contains('tk-flash')) window.__fl++; }).observe(w, { attributes: true }); });
    await p.tap('#tk-fit'); await p.waitForTimeout(150);
    say((await p.evaluate(() => window.__fl)) >= 1, '★ 같은 화면에서 또 누르면 살짝 깜빡', '');
    say(!p.__errs.length, '  페이지 오류 0', p.__errs.join('|'));
    await ctx.close();
  }
  await b.close(); S0.srv.close();
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
