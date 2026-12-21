/* 91-O 보정 — 받는 분 위치 화면 「공유 끝(shareoff)」 · 실제 크롬 (v409)
   ① 업종 넷 × 390·360 — 「📍 위치 공유가 끝났어요 · 도착 예정 HH:MM」 · 「기사님이 앞 곳을 마치면…」 · 차 0 · 전화 단추 · 넘침 0 · 오류 0
   ② 계속 묻는다(멈추지 않음) → 다음 구간이 열려 live 가 오면 같은 화면이 차를 다시 보인다
   ③ 도착 예정 칸이 비면 「· 도착 예정」 줄 0(빈 칸·undefined 0)
   ④ 91-P(v410): 예정을 셈한 때(etaAt)가 5분 넘게 지나면 「(N분 전 예정)」 · 5분 안이면 꼬리 0 · 계속 묻는 동안 저절로 붙음
   ★ 바깥 요청 전부 차단 · 가짜 api/live · 가짜 카카오 SDK · 진짜 카카오·티맵·실서버 0 · 캡처는 COS_SHOT 이 있으면 */
const COS_ROOT = require('path').resolve(__dirname, '../..');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 120))); };
const SHOT = process.env.COS_SHOT || '';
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
const TOK = 'AbCdEfGhIjKlMnOpQrStUv';
const KAKAO_FAKE = "(function(){ window.__kk={maps:0,ovs:[]};"
  + "function LatLng(a,b){ this.a=a; this.b=b; this.lat=a; this.lon=b; }"
  + "function Map(el,o){ window.__kk.maps++; this.el=el; } Map.prototype.setBounds=function(){}; Map.prototype.setCenter=function(){}; Map.prototype.relayout=function(){}; Map.prototype.setLevel=function(){}; Map.prototype.panTo=function(){};"
  + "function Marker(o){ this.on=!!o.map; } Marker.prototype.setPosition=function(){}; Marker.prototype.setMap=function(m){ this.on=!!m; };"
  + "function CustomOverlay(o){ this.el=o.content; this.on=!!o.map; window.__kk.ovs.push(this); } CustomOverlay.prototype.setPosition=function(){}; CustomOverlay.prototype.setMap=function(m){ this.on=!!m; };"
  + "function Polyline(o){ this.on=!!o.map; } Polyline.prototype.setPath=function(){}; Polyline.prototype.setMap=function(m){ this.on=!!m; };"
  + "function LatLngBounds(){ } LatLngBounds.prototype.extend=function(){};"
  + "window.kakao={ maps:{ load:function(cb){ cb(); }, LatLng:LatLng, Map:Map, Marker:Marker, CustomOverlay:CustomOverlay, Polyline:Polyline, LatLngBounds:LatLngBounds, event:{ addListener:function(){} } } };})();";
const BW = { academy: 'drop', public: 'pick', logistics: 'depart', delivery: 'depart' };
const base = (biz) => ({ ok: true, orgName: '가온', carName: '1호차', name: '가하은', leg: BW[biz], biz: biz });
const OFF = (biz, eta) => Object.assign(base(biz), { state: 'shareoff', eta: eta, driverTel: '010-1234-5678' });
const LIVE = (biz) => Object.assign(base(biz), { state: 'live', eta: '08:40', driverTel: '010-1234-5678', car: { lat: 37.452, lon: 126.702, at: Date.now(), acc: 10 },
  stops: [{ n: 1, lat: 37.451, lon: 126.701, done: true, me: false }, { n: 2, lat: 37.453, lon: 126.703, done: false, me: true }], myN: 2, total: 2, ahead: 0 });

async function openTrack(b, port, w, replyFn) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = []; p.__hits = 0;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message)));
  p.on('console', (m) => { if (m.type() === 'error') p.__errs.push(m.text()); });
  await p.clock.install();
  await p.route('**', (r) => (r.request().url().indexOf('http://127.0.0.1:') === 0 ? r.continue() : r.abort()));
  await p.route('**/firebasejs/**/firebase-app.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function initializeApp(){ return {}; }' }));
  await p.route('**/firebasejs/**/firebase-firestore.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function getFirestore(){ return {}; } export function doc(){ return {}; } export async function getDoc(){ return { exists:()=>false }; }' }));
  await p.route('https://dapi.kakao.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: KAKAO_FAKE }));
  await p.route('https://cosroad.vercel.app/api/live', (r) => { p.__hits++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(replyFn(p.__hits)) }); });
  await p.goto('http://127.0.0.1:' + port + '/track?t=' + TOK, { waitUntil: 'load' });
  for (let i = 0; i < 40; i++) { await p.clock.runFor(300); await p.waitForTimeout(30); if (await p.evaluate(() => !!document.querySelector('.tk-card, .msg, .tk-big'))) break; }
  await p.clock.runFor(600); await p.waitForTimeout(60);
  p.__ctx = ctx; return p;
}
const probe = (p) => p.evaluate(() => {
  const big = document.querySelector('.tk-big'), kk = window.__kk || { ovs: [] };
  const carOn = kk.ovs.some((o) => o.on && o.el && /tk-car/.test(String(o.el.innerHTML || o.el.className || '') + String(o.el.outerHTML || '')));
  const tel = [...document.querySelectorAll('a[href^="tel:"]')].filter((a) => a.offsetParent !== null).length;
  return { big: big ? big.textContent.replace(/\s+/g, ' ').trim() : '', body: document.body.innerText, carOn, tel,
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});

(async () => {
  const { srv, port } = await serve();
  const b = await chromium.launch();
  try {
    console.log('════ ① 공유 끝(shareoff) — 업종 넷 × 390·360');
    for (const biz of Object.keys(BW)) for (const w of [390, 360]) {
      const p = await openTrack(b, port, w, () => OFF(biz, '08:40'));
      const r = await probe(p);
      say(r.big === '📍 위치 공유가 끝났어요 · 도착 예정 08:40' && /기사님이 앞 곳을 마치면 위치가 다시 보여요/.test(r.body) && !r.carOn && r.tel >= 1 && r.over <= 0 && !p.__errs.length && !/undefined|null|NaN/.test(r.body),
        (w === 390 ? '★ ' : '  ') + w + ' ' + biz + ' — 글 · 도착 예정 · 차 0 · 전화 · 넘침 0 · 오류 0', JSON.stringify({ big: r.big, car: r.carOn, tel: r.tel, over: r.over, err: p.__errs.slice(0, 2) }));
      if (SHOT && w === 390) await p.screenshot({ path: path.join(SHOT, biz + '_91o_shareoff.png') });
      await p.__ctx.close();
    }
    console.log('════ ② 계속 묻는다 → 다음 구간 live 면 같은 화면이 차를 다시 보인다');
    {
      let mode = 'off';
      const p = await openTrack(b, port, 390, () => (mode === 'off' ? OFF('academy', '08:40') : LIVE('academy')));
      const h0 = p.__hits;
      await p.clock.runFor(20000); await p.waitForTimeout(80);
      say(p.__hits > h0, '★ 공유 끝에서도 계속 묻는다(멈추지 않음)', (p.__hits - h0) + '번');
      mode = 'live';
      await p.clock.runFor(20000); await p.waitForTimeout(120);
      const r = await probe(p);
      say(!/위치 공유가 끝났어요/.test(r.body) && r.carOn && !p.__errs.length, '★ 다음 구간 live → 「공유 끝」 글 사라짐 · 차 다시 보임 · 오류 0', JSON.stringify({ big: r.big, car: r.carOn }));
      await p.__ctx.close();
    }
    console.log('════ ③ 도착 예정 칸이 비면');
    {
      const p = await openTrack(b, port, 360, () => OFF('logistics', ''));
      const r = await probe(p);
      say(r.big === '📍 위치 공유가 끝났어요' && !/undefined|null|NaN/.test(r.body) && r.over <= 0 && !p.__errs.length, '  도착 예정 없음 → 「· 도착 예정」 줄 0 · 빈 칸 0', r.big);
      await p.__ctx.close();
    }
    console.log('════ ④ 91-P — 예정을 셈한 지 5분이 넘으면 「(N분 전 예정)」 · 업종 넷 × 390·360');
    for (const biz of Object.keys(BW)) for (const w of [390, 360]) {
      const p = await openTrack(b, port, w, () => Object.assign(OFF(biz, '08:40'), { etaAt: Date.now() - 12 * 60000 }));
      const r = await probe(p);
      say(/^📍 위치 공유가 끝났어요 · 도착 예정 08:40 \(1[23]분 전 예정\)$/.test(r.big) && r.over <= 0 && !p.__errs.length,
        (w === 390 ? '★ ' : '  ') + w + ' ' + biz + ' — 12분 전 셈 → 꼬리 · 넘침 0 · 오류 0', JSON.stringify({ big: r.big, over: r.over }));
      if (SHOT && w === 390) await p.screenshot({ path: path.join(SHOT, biz + '_91p_shareoff_ago.png') });
      await p.__ctx.close();
    }
    {
      const p = await openTrack(b, port, 360, () => Object.assign(OFF('academy', '08:40'), { etaAt: Date.now() - 3 * 60000 }));
      const r = await probe(p);
      say(r.big === '📍 위치 공유가 끝났어요 · 도착 예정 08:40', '  3분 전 셈(5분 안) → 꼬리 0', r.big);
      await p.__ctx.close();
    }
    {
      let at = Date.now() - 4 * 60000;
      const p = await openTrack(b, port, 390, () => Object.assign(OFF('logistics', '08:40'), { etaAt: at }));
      const r0 = await probe(p);
      await p.clock.runFor(2 * 60000); await p.waitForTimeout(120);
      const r1 = await probe(p);
      say(!/분 전 예정/.test(r0.big) && /\((5|6)분 전 예정\)/.test(r1.big), '  계속 묻는 동안 시간이 지나면 꼬리가 저절로 붙는다(4분 → 6분)', r0.big + ' → ' + r1.big);
      await p.__ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(bad ? 'X 실패 ' + bad + ' / ' + n : '✔ 전부 통과 ' + n);
  console.log('※ 바깥 요청 차단 · 가짜 api/live · 가짜 카카오 — 실서버 0 · 발송 0');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
