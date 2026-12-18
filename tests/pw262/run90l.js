/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-L(v377) 실제 크롬 — 위치 화면 카카오T 「안심공유」 꼴
   ① 업종 넷 × 출발 전(wait)·운행 중(live)·멈춤(paused)·끝남(done)·끝남(ended) × 폰 390·PC 1440 —
      위 큰 지도(화면 높이 50~62%) + 아래 카드 · 꼬리표(업종 낱말) · 「N분 이내에 도착해요」 · 「업체 · 1호차」(기사 이름·차량번호 0) ·
      ● 출발(출발지 이름 · 없으면 줄 0) / ● 도착(우리 장소) · 순서 줄 · 📞 · 넘침 0 · 오류 0
   ② 지도(흉내 SDK) — 도로 선 = 진한 실선(점 수 = 서버 route 그대로) · 선이 있으면 직선 점선·지나간 선 안 그림 · 「도착」 말풍선 ·
      출발 전에만 「출발」 꼬리표 · 선 없으면 종전 점선 · 멈춤·끝남은 선 0
   ③ 남은 분 글 넷(36 → 「36분 이내에 도착해요」 · 1 → 「곧」 · 지남 → 「잠시 후」 · 없음 → 「정보가 아직 없어요」)
   ④ 맞춤 — 처음 한 번 · 15초 뒤 다시 받아도 다시 안 맞춤 · 「⌖ 전체 보기」 누르면 다시
   ★ 바깥 요청 전부 차단 · 가짜 api/live · 가짜 카카오 SDK(지도 칸은 빈 칸으로 찍힌다) · 진짜 카카오·티맵·실서버 0 · 캡처는 COS_SHOT 이 있으면 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const { pathToFileURL } = require('url');
const NL = String.fromCharCode(10);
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
const KAKAO_FAKE = "(function(){ window.__kk={maps:0,bounds:0,ovs:[],lines:[]};"
  + "function LatLng(a,b){ this.a=a; this.b=b; this.lat=a; this.lon=b; }"
  + "function Map(el,o){ window.__kk.maps++; this.el=el; } Map.prototype.setBounds=function(){ window.__kk.bounds++; }; Map.prototype.setCenter=function(){};"
  + "function Marker(o){ this.pos=o.position; this.on=!!o.map; } Marker.prototype.setPosition=function(p){ this.pos=p; }; Marker.prototype.setMap=function(m){ this.on=!!m; };"
  + "function CustomOverlay(o){ this.el=o.content; this.pos=o.position; this.on=!!o.map; window.__kk.ovs.push(this); } CustomOverlay.prototype.setPosition=function(p){ this.pos=p; }; CustomOverlay.prototype.setMap=function(m){ this.on=!!m; };"
  + "function Polyline(o){ this.path=o.path; this.on=!!o.map; this.style=o.strokeStyle||''; this.w=o.strokeWeight; window.__kk.lines.push(this); } Polyline.prototype.setPath=function(p){ this.path=p; }; Polyline.prototype.setMap=function(m){ this.on=!!m; };"
  + "function LatLngBounds(){ } LatLngBounds.prototype.extend=function(){};"
  + "window.kakao={ maps:{ load:function(cb){ cb(); }, LatLng:LatLng, Map:Map, Marker:Marker, CustomOverlay:CustomOverlay, Polyline:Polyline, LatLngBounds:LatLngBounds } };})();";
const STOPS = [{ n: 1, lat: 37.451, lon: 126.701, done: true, me: false }, { n: 2, lat: 37.452, lon: 126.702, done: false, me: true }, { n: 3, lat: 37.453, lon: 126.703, done: false, me: false }];
const BW = { academy: ['drop', '귀가'], public: ['pick', '픽업'], logistics: ['depart', '납품'], delivery: ['depart', '배송'] };
async function openTrack(b, port, w, replyFn) {
  const ctx = await b.newContext({ viewport: { width: w, height: w > 800 ? 900 : 844 }, deviceScaleFactor: SHOT ? 2 : 1 });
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
  const wrap = document.getElementById('tk-mapwrap'), card = document.querySelector('.tk-card'), map = document.getElementById('tk-map');
  const vis = (e) => !!(e && e.offsetParent !== null && getComputedStyle(e).display !== 'none');
  const kk = window.__kk || { lines: [], ovs: [] };
  const road = kk.lines.filter((l) => l.on && l.style === 'solid' && l.w === 7);
  const dash = kk.lines.filter((l) => l.on && l.style === 'shortdash');
  const pins = kk.ovs.filter((o) => o.on && o.el && /tk-pin/.test(o.el.className)).map((o) => o.el.textContent);
  return { mapVis: vis(wrap) && vis(map), mapTop: wrap ? wrap.getBoundingClientRect().top : -1, mapH: map ? map.getBoundingClientRect().height : 0, vh: innerHeight,
    cardTop: card ? card.getBoundingClientRect().top : -1, tag: (document.querySelector('.tk-tag') || {}).textContent || '', big: (document.querySelector('.tk-min') || document.querySelector('.tk-big') || {}).textContent || '',
    sub: (document.querySelector('.tk-sub') || {}).textContent || '', org: (document.querySelector('.tk-card .org') || {}).textContent || '',
    rows: Array.from(document.querySelectorAll('.tk-row')).map((r) => r.querySelector('.tk-rk').textContent + ' ' + r.querySelector('.tk-rv').textContent), order: (document.querySelector('.tk-order') || {}).textContent || '',
    call: !!document.querySelector('.tk-call'), text: (document.querySelector('.tk') || document.body).textContent,
    roadN: road.length ? road[0].path.length : 0, dash: dash.length, solidOld: kk.lines.filter((l) => l.on && l.style === 'solid' && l.w === 5).length, pins: pins.sort().join(','),
    bounds: kk.bounds, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, fit: !!document.getElementById('tk-fit') };
});

(async () => {
  const LC = await import(pathToFileURL(COS_ROOT + '/lib/live-core.js').href);
  const ROAD = []; for (let i = 0; i <= 40; i++) ROAD.push([37.4500 + i * 0.00005, 126.7000 + i * 0.00005]);
  const RT = LC.lineEncode(ROAD);
  const base = (biz, st, extra) => Object.assign({ ok: true, state: st, biz: biz, orgName: '(주)프리존', carName: '1호차', name: '가하은', leg: BW[biz][0],
    place: { label: '정문', lat: 37.452, lon: 126.702 }, car: null, eta: '15:42', doneAt: st === 'done' ? '15:40' : '', driverTel: '010-1234-5678',
    stops: STOPS, myN: 2, total: 3, ahead: 0, minLeft: 36, startLabel: '가온학원', route: RT }, extra || {});
  const S0 = await serve();
  const b = await chromium.launch();
  console.log('════ ① 업종 넷 × 다섯 상태 × 폰·PC');
  for (const biz of Object.keys(BW)) {
    for (const w of [390, 1440]) {
      for (const st of ['wait', 'live', 'paused', 'done', 'ended']) {
        const car = st === 'live' ? { lat: 37.4508, lon: 126.7008, at: Date.now() - 120000, acc: 10 } : null;
        const body = st === 'paused' ? base(biz, st, { route: '' }) : (st === 'done' || st === 'ended') ? { ok: true, state: st, biz: biz, orgName: '(주)프리존', carName: '1호차', name: '가하은', leg: BW[biz][0], place: null, car: null, eta: '', doneAt: st === 'done' ? '15:40' : '' } : base(biz, st, { car: car });
        const p = await openTrack(b, S0.port, w, () => body);
        const r = await probe(p);
        const tag = biz.slice(0, 5) + ' ' + String(w).padEnd(4) + ' ' + st.padEnd(6);
        if (st === 'wait' || st === 'live') {
          const ok = r.mapVis && r.mapTop < r.cardTop && r.mapH >= r.vh * 0.5 && r.mapH <= r.vh * 0.62 && r.tag === BW[biz][1] && r.big === '36분 이내에 도착해요'
            && r.org === '(주)프리존 · 1호차' && r.rows.length === 2 && /출발 가온학원/.test(r.rows[0]) && /도착 정문/.test(r.rows[1]) && /3곳 중 2번째/.test(r.order) && r.call
            && /15:42 도착 예정/.test(r.sub) && (st === 'live' ? /마지막 위치 2분 전/.test(r.sub) : /아직 위치를 보내지/.test(r.sub))
            && r.roadN === ROAD.length && r.dash === 0 && r.solidOld === 0 && r.pins === (st === 'wait' ? '도착,출발' : '도착') && r.fit && r.over <= 0 && !p.__errs.length;
          say(ok, tag + ' ★ 위 지도 + 카드 · 「36분 이내에 도착해요」 · 도로 실선 · 말풍선', ok ? '' : JSON.stringify(Object.assign({}, r, { text: '' })) + p.__errs.join('|'));
        } else if (st === 'paused') {
          const ok = r.mapVis && r.roadN === 0 && /잠시 위치를 볼 수 없어요/.test(r.text) && r.org === '(주)프리존 · 1호차' && r.over <= 0 && !p.__errs.length;
          say(ok, tag + '   멈춤 — 종전 글 · 도로 선 0 · 카드 꼴', ok ? '' : JSON.stringify(Object.assign({}, r, { text: r.text.slice(0, 80) })));
        } else {
          const ok = !r.mapVis && (st === 'done' ? /마쳤|내렸|내리셨/.test(r.text) : /위치 보기가 끝났어요/.test(r.text)) && r.rows.length === 0 && r.over <= 0 && !p.__errs.length;
          say(ok, tag + '   끝남 — 지도 숨김 · 종전 글', ok ? '' : JSON.stringify(Object.assign({}, r, { text: r.text.slice(0, 80) })));
        }
        say(!/김기사|12가3456|기사님 이름/.test(r.text), tag + '   기사 이름·차량번호 0(「업체 · 1호차」만)', '');
        if (SHOT && st !== 'ended') await p.screenshot({ path: SHOT + '/track_' + biz + '_' + st + '_' + (w > 800 ? 'pc' : 'phone') + '.png', fullPage: true });
        await p.__ctx.close();
      }
    }
  }

  console.log(NL + '════ ② 선 없음 · 출발지 없음');
  {
    const p = await openTrack(b, S0.port, 390, () => base('academy', 'live', { route: '', startLabel: '', car: { lat: 37.4508, lon: 126.7008, at: Date.now() - 60000, acc: 10 } }));
    const r = await probe(p);
    say(r.roadN === 0 && r.dash === 0 && r.solidOld === 0 && r.pins === '도착', '★ 선 없음 → 점선 0(91-I 정정 2) · 「도착」 말풍선', JSON.stringify({ roadN: r.roadN, dash: r.dash, pins: r.pins }));
    say(r.rows.length === 1 && /도착 정문/.test(r.rows[0]), '  출발지 이름 없음 → 「● 출발」 줄 0', r.rows.join(' | '));
    await p.__ctx.close();
  }

  console.log(NL + '════ ③ 남은 분 글 넷');
  for (const [m, want] of [[36, '36분 이내에 도착해요'], [1, '곧 도착해요'], [-3, '잠시 후 도착해요'], [null, '도착 예정 정보가 아직 없어요']]) {
    const p = await openTrack(b, S0.port, 390, () => base('logistics', 'wait', { minLeft: m, eta: m === null ? '' : '15:42' }));
    const r = await probe(p);
    say(r.big === want, '★ minLeft ' + String(m).padEnd(4) + ' → 「' + want + '」', r.big);
    await p.__ctx.close();
  }

  console.log(NL + '════ ④ 맞춤 — 처음 한 번 · 다시 받아도 그대로 · 전체 보기');
  {
    const p = await openTrack(b, S0.port, 390, (h) => base('delivery', 'live', { car: { lat: 37.4508 + h * 0.0001, lon: 126.7008, at: Date.now(), acc: 10 } }));
    const b1 = (await probe(p)).bounds;
    await p.clock.runFor(16000); await p.waitForTimeout(80);
    const b2 = (await probe(p)).bounds, hits = p.__hits;
    await p.click('#tk-fit'); await p.waitForTimeout(60);
    const b3 = (await probe(p)).bounds;
    say(b1 === 1 && b2 === 1 && hits >= 2, '★ 처음 한 번 맞춤 · 15초 뒤 다시 받아도 그대로', 'bounds ' + b1 + '→' + b2 + ' · 받기 ' + hits);
    say(b3 === 2, '★ 「⌖ 전체 보기」 → 다시 맞춤', 'bounds ' + b3);
    await p.__ctx.close();
  }
  await b.close(); S0.srv.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
