/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-I(v404) 실제 크롬 — 받는 분 위치 화면: 점선 0 · 한 번 나온 실선은 운행 끝까지 (정정 12-18 11:54 · 정정 2 12:15)
   ① 업종 넷 — 선 받기 전(live · route 없음): 도로 실선 0 · 보라 점선 0 · 지나간 길 얇은 선 0 · 「🛣 길을 불러오는 중이에요」 · 🚐·번호·「도착」
   ② 받은 뒤: 진한 실선 · 안내 글 숨김  ③ 노선 바뀜: 새 선으로 바꿔 그림  ④ 서버가 route 를 비워 보냄: 그려 둔 실선 그대로(점선 0)
   ⑤ 멈춤: 선 0(위치 감춤) → 다시 운행(route 비어 옴): 받아 둔 실선 그대로  ⑥ 끝(ended): 지도 숨김
   ★ 바깥 요청 전부 차단 · 가짜 api/live · 가짜 카카오 SDK · 실서버·티맵 0 · 캡처는 COS_SHOT 이 있으면 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const { pathToFileURL } = require('url');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 140))); };
const SHOT = process.env.COS_SHOT || '';
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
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
const KAKAO_FAKE = "(function(){ window.__kk={maps:0,bounds:0,ovs:[],lines:[]};"
  + "function LatLng(a,b){ this.a=a; this.b=b; this.lat=a; this.lon=b; }"
  + "function Map(el,o){ window.__kk.maps++; this.el=el; } Map.prototype.setBounds=function(){ window.__kk.bounds++; }; Map.prototype.setCenter=function(){}; Map.prototype.relayout=function(){}; Map.prototype.setLevel=function(){}; Map.prototype.panTo=function(){}; Map.prototype.getCenter=function(){ return new LatLng(0,0); }; Map.prototype.getLevel=function(){ return 5; };"
  + "function Marker(o){ this.pos=o.position; this.on=!!o.map; } Marker.prototype.setPosition=function(p){ this.pos=p; }; Marker.prototype.setMap=function(m){ this.on=!!m; };"
  + "function CustomOverlay(o){ this.el=o.content; this.pos=o.position; this.on=!!o.map; window.__kk.ovs.push(this); } CustomOverlay.prototype.setPosition=function(p){ this.pos=p; }; CustomOverlay.prototype.setMap=function(m){ this.on=!!m; };"
  + "function Polyline(o){ this.path=o.path; this.on=!!o.map; this.style=o.strokeStyle||''; this.w=o.strokeWeight; window.__kk.lines.push(this); } Polyline.prototype.setPath=function(p){ this.path=p; }; Polyline.prototype.setMap=function(m){ this.on=!!m; };"
  + "function LatLngBounds(){ } LatLngBounds.prototype.extend=function(){};"
  + "window.kakao={ maps:{ load:function(cb){ cb(); }, LatLng:LatLng, Map:Map, Marker:Marker, CustomOverlay:CustomOverlay, Polyline:Polyline, LatLngBounds:LatLngBounds, event:{ addListener:function(){} } } };})();";
const STOPS = [{ n: 1, lat: 37.451, lon: 126.701, done: true, me: false }, { n: 2, lat: 37.452, lon: 126.702, done: false, me: true }, { n: 3, lat: 37.453, lon: 126.703, done: false, me: false }];
const BW = { academy: 'drop', public: 'pick', logistics: 'depart', delivery: 'depart' };
async function openTrack(b, port, w, replyFn) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = []; p.__hits = 0;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message)));
  await p.clock.install();
  await p.route('**', (r) => (r.request().url().indexOf('http://127.0.0.1:') === 0 ? r.continue() : r.abort()));
  await p.route('**/firebasejs/**/firebase-app.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function initializeApp(){ return {}; }' }));
  await p.route('**/firebasejs/**/firebase-firestore.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'export function getFirestore(){ return {}; } export function doc(){ return {}; } export async function getDoc(){ return { exists:()=>false }; }' }));
  await p.route('https://dapi.kakao.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: KAKAO_FAKE }));
  await p.route('https://cosroad.vercel.app/api/live', (r) => { p.__hits++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(replyFn(p.__hits)) }); });
  await p.goto('http://127.0.0.1:' + port + '/track?t=' + TOK, { waitUntil: 'load' });
  for (let i = 0; i < 40; i++) { await p.clock.runFor(300); await p.waitForTimeout(30); if (await p.evaluate(() => !!document.querySelector('.tk-card, .msg'))) break; }
  await p.clock.runFor(600); await p.waitForTimeout(60);
  p.__ctx = ctx; return p;
}
const probe = (p) => p.evaluate(() => {
  const kk = window.__kk || { lines: [], ovs: [] };
  const road = kk.lines.filter((l) => l.on && l.style === 'solid' && l.w === 7);
  const note = document.getElementById('tk-roadnote');
  const wrap = document.getElementById('tk-mapwrap');
  return { road: road.length ? road[0].path.map((q) => q.a.toFixed(5)).join('>') : '', roadN: road.length ? road[0].path.length : 0,
    dash: kk.lines.filter((l) => l.on && l.style === 'shortdash').length, thin: kk.lines.filter((l) => l.on && l.w === 5).length, all: kk.lines.length,
    note: (note && getComputedStyle(note).display !== 'none') ? note.textContent : '', car: kk.ovs.filter((o) => o.on && /tk-car/.test(o.el.className)).length,
    stops: kk.ovs.filter((o) => o.on && /tk-stop/.test(o.el.className)).length, pin: kk.ovs.filter((o) => o.on && /tk-pin-e/.test(o.el.className)).length,
    mapVis: !!(wrap && wrap.offsetParent !== null && getComputedStyle(wrap).display !== 'none'), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const next = async (p) => { const h = p.__hits; for (let i = 0; i < 12 && p.__hits === h; i++) { await p.clock.runFor(5100); await p.waitForTimeout(60); } await p.waitForTimeout(60); };

(async () => {
  const LC = await import(pathToFileURL(COS_ROOT + '/lib/live-core.js').href);
  const mk = (lat0, k) => { const o = []; for (let i = 0; i <= 30; i++) o.push([lat0 + i * 0.00005, 126.7000 + i * 0.00005 * k]); return o; };
  const RT1 = LC.lineEncode(mk(37.4500, 1)), RT2 = LC.lineEncode(mk(37.4505, 2));
  const A1 = mk(37.4500, 1).map((q) => q[0].toFixed(5)).join('>'), A2 = mk(37.4505, 2).map((q) => q[0].toFixed(5)).join('>');
  const live = (biz, h, route, st) => ({ ok: true, state: st || 'live', biz: biz, orgName: '(주)프리존', carName: '1호차', name: '가하은', leg: BW[biz],
    place: { label: '컬리 평택센터', lat: 37.452, lon: 126.702 }, car: (st && st !== 'live') ? null : { lat: 37.4508 + h * 0.00001, lon: 126.7008, at: Date.now() - 1000, acc: 10 },
    eta: '11:37', doneAt: '', driverTel: '010-1234-5678', stops: STOPS, myN: 2, total: 3, ahead: 0, minLeft: 7, startLabel: '본사', route: route, kmLeft: 0.6, kmRoad: !!route });
  const S0 = await serve();
  const b = await chromium.launch();
  const shot = async (p, name) => { if (SHOT) await p.screenshot({ path: SHOT + '/' + name + '.png' }); };

  console.log('════ ① 업종 넷 — 선 받기 전: 점선 0 · 얇은 선 0 · 「🛣 길을 불러오는 중이에요」 · 🚐·번호·도착');
  for (const biz of Object.keys(BW)) {
    const p = await openTrack(b, S0.port, 390, (h) => live(biz, h, ''));
    await next(p);
    const r = await probe(p);
    if(process.env.DBG) console.log('DBG', p.__hits, JSON.stringify((await p.innerText('body')).slice(0,150)), p.__errs.join('|'));
    say(r.roadN === 0 && r.dash === 0 && r.thin === 0 && r.all === 0 && /🛣 길을 불러오는 중이에요/.test(r.note) && r.car === 1 && r.stops === 3 && r.pin === 1 && r.over <= 0 && !p.__errs.length,
      biz.padEnd(10) + ' ★ 선 0 · 안내 글 · 🚐 1 · 번호 3 · 「도착」', JSON.stringify(r) + p.__errs.join('|'));
    if (biz === 'logistics') await shot(p, 'i1_선받기전');
    await p.__ctx.close();
  }

  console.log(NL + '════ ② 받은 뒤 · ③ 노선 바뀜 · ④ 서버가 route 를 비워 보냄');
  {
    const seq = ['', RT1, RT1, RT2, '', '', RT2];
    const p = await openTrack(b, S0.port, 390, (h) => live('logistics', h, seq[Math.min(h - 1, seq.length - 1)]));
    let r = await probe(p);
    say(r.roadN === 0 && !!r.note, '  처음 응답(선 없음) — 안내 글', r.note);
    await next(p); r = await probe(p);
    say(r.road === A1 && !r.note && r.dash === 0 && r.thin === 0, '★ 받은 뒤 — 진한 실선 · 안내 글 숨김 · 점선 0', r.roadN + ' ' + JSON.stringify(r.note));
    await shot(p, 'i2_받은뒤');
    await next(p); await next(p); r = await probe(p);
    say(r.road === A2, '★ 노선 바뀜 — 새 선으로 바꿔 그림', r.road === A1 ? '옛 선' : r.roadN);
    await shot(p, 'i3_노선바뀜');
    await next(p); r = await probe(p);
    say(r.road === A2 && !r.note && r.dash === 0 && r.thin === 0, '★ 서버가 route 비워 보냄(1번째) — 그려 둔 실선 그대로 · 점선 0', r.roadN + ' ' + JSON.stringify(r.note));
    await next(p); r = await probe(p);
    say(r.road === A2 && r.dash === 0, '★ 서버가 route 비워 보냄(2번째) — 그대로', r.roadN);
    await shot(p, 'i4_서버가비워보냄');
    await next(p); r = await probe(p);
    say(r.road === A2 && !p.__errs.length, '  다시 선이 옴 — 그대로 이어 감 · 오류 0', p.__errs.join('|'));
    await p.__ctx.close();
  }

  console.log(NL + '════ ⑤ 멈춤 → 다시 운행 · ⑥ 끝');
  {
    const seq = [[RT1, 'live'], ['', 'paused'], ['', 'live'], ['', 'ended']];
    const p = await openTrack(b, S0.port, 390, (h) => { const [rt, st] = seq[Math.min(h - 1, seq.length - 1)]; return st === 'ended' ? { ok: true, state: 'ended', biz: 'delivery', orgName: '(주)프리존', carName: '1호차', name: '가하은', leg: 'depart', place: null, car: null, eta: '', doneAt: '' } : live('delivery', h, rt, st); });
    let r = await probe(p);
    say(r.road === A1, '  운행 — 실선', r.roadN);
    await p.clock.runFor(15100); await p.waitForTimeout(80); r = await probe(p);
    say(r.roadN === 0 && !r.note && r.dash === 0, '★ 멈춤 — 선 0(위치 감춤 · 종전) · 안내 글 0 · 점선 0', JSON.stringify(r));
    await p.clock.runFor(15100); await p.waitForTimeout(80); r = await probe(p);
    say(r.road === A1 && !r.note, '★ 다시 운행(route 비어 옴) — 받아 둔 실선 그대로', r.roadN + ' ' + JSON.stringify(r.note));
    await next(p); r = await probe(p);
    say(!r.mapVis, '  끝(ended) — 지도 숨김', JSON.stringify({ mapVis: r.mapVis }));
    await p.__ctx.close();
  }

  console.log(NL + '════ ⑦ 소스 — 점선·지나간 선 그리기 0');
  {
    const V = fs.readFileSync(COS_ROOT + '/share/view.js', 'utf8');
    say(!/shortdash/.test(V) && !/_tk\.line\b/.test(V) && !/_tk\.path\b/.test(V) && !/function pathOk/.test(V), '  share/view.js — shortdash·_tk.line·_tk.path·pathOk 0', '');
  }
  await b.close(); S0.srv.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X ' + (e && e.stack || e)); process.exit(1); });
