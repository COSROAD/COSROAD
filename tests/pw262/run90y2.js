/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-Y2(v391) 실제 크롬 — T맵 열기 한 벌 `tmapLaunch`
   ① 앱(다리 CosroadNative.openTmap) → 다리로 tmap:// · 주소 이동 0 · 확인 창 0 · 「안 열림」 띠 0
   ② 웹 → 그 누름 안에서 주소 이동(안드로이드 = intent://…;package=com.skt.tmap.ku · 아이폰·PC = tmap://) · iframe 0 · 확인 창 0
      1.5초 뒤에도 화면 그대로 → 「🧭 T맵이 열리지 않았어요 — 눌러서 T맵 설치」 띠(누르면 플레이/앱스토어) · 화면이 숨겨지면 띠 0(이미 떴으면 걷음)
   ③ 같은 주소 2초 안 여러 번 → 한 번 · 2초 뒤 → 다시
   ④ 완료 뒤 자동(90-U)·웹+위치 공유 띠(90-U2)·출발 알림 창 「T맵으로 경로 확인」(업체 도착지)도 같은 길
   ⑤ 죽은 tmap.co.kr 주소 0곳 · 문답 3-2 · 판 391 — 실제 T맵·서버·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 160))); };
const UA_AND = 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const UA_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
async function boot(b, ua) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }, ua ? { userAgent: ua } : {}));
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof tmapLaunch === 'function' && typeof openTmap === 'function', {}, { timeout: 25000 });
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'logistics', destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = [];
    const D = todayDay();
    members = [1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: i, name: '곳' + i, days: [D], courseId: '', carId: 'car1', phone: '010-1111-00' + String(i).padStart(2, '0'), on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 1000, lon: 126.70 + i / 1000 }));
    window.__nav = []; window.__open = []; window.__confirms = 0; window.__alerts = [];
    window.tmapNavigate = function (h) { window.__nav.push(h); };
    window.open = function (u) { window.__open.push(String(u)); return null; };
    window.confirm = function () { window.__confirms++; return false; };
    window.alert = function (t) { window.__alerts.push(String(t)); };
    window.saveCarState = function () { return Promise.resolve(true); };
    window.sendMsgApi = async function () { return { ok: true, code: 0, sent: 1 }; };
  });
  return { ctx, p };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const SRC = fs.readFileSync(COS_ROOT + '/index.html', 'utf8').split('\r\n').join(NL);
  console.log('════ ① 소스 — 죽은 주소 0 · iframe 0 · 판');
  say(SRC.indexOf('https://www.tmap.co.kr') < 0 && !/(open|href)[^\n]*tmap\.co\.kr/.test(SRC), '★ tmap.co.kr(404) 주소로 여는 곳 0 (주석 언급만)', (SRC.match(/tmap\.co\.kr/g) || []).length + '곳 언급');
  const ot = SRC.slice(SRC.indexOf('function openTmap('), SRC.indexOf('function tmapGoDest('));
  say(ot.length > 100 && !/createElement\('iframe'\)/.test(ot) && !/confirm\(/.test(ot), '★ openTmap·tmapLaunch 에 숨은 iframe 0 · confirm 0', ot.length);
  { const TR = require('../thisref.js'), R = TR.thisRef(391);   /* 그 회차(v391)의 약속 — 커밋 글로 잰다 */
    say(/const APP_VERSION = 391;/.test(String(TR.srcAt(R) || '')) && /"version"\s*:\s*391/.test(String(TR.srcAt(R, 'version.json') || '')), '  판 391 (APP_VERSION = version.json · v391 커밋)'); }
  say(/3-2\. <b>T맵이 폰에 없으면<\/b>/.test(SRC), '  문답 「T맵 5곳씩 이어가기」 3-2 (T맵 없으면 설치)');

  console.log('════ ② 웹(안드로이드 크롬) — 누름 안 주소 이동 · 두 번 막기 · 안 열림 띠');
  {
    const { ctx, p } = await boot(b, UA_AND);
    const r = await p.evaluate(() => { openTmap(); openTmap(); openTmap(); return { nav: window.__nav.slice(), iframes: document.querySelectorAll('iframe').length, info: (document.getElementById('tmap-info') || {}).textContent || '' }; });
    say(r.nav.length === 1 && /^intent:\/\/route\?goalname=/.test(r.nav[0]) && /#Intent;scheme=tmap;package=com\.skt\.tmap\.ku;end$/.test(r.nav[0]), '★ 안드로이드 = intent://…;scheme=tmap;package=com.skt.tmap.ku · 세 번 눌러 한 번', r.nav.map((x) => x.slice(0, 30) + '…' + x.slice(-40)).join(' | '));
    say(r.nav[0] && decodeURIComponent(r.nav[0]).indexOf('goalname=곳5') > 0 && decodeURIComponent(r.nav[0]).indexOf('via1name=곳1') > 0, '  남은 앞 5곳(곳1~곳4 경유 · 곳5 도착) 그대로', decodeURIComponent(r.nav[0] || '').slice(0, 70));
    say(r.iframes === 0, '  iframe 0');
    say(/T맵 안내 — 남은 7곳 중 5곳 \(완료 0곳\) · 끝나면 다시 누르면 다음 5곳/.test(r.info), '  확인 창 대신 토스트 한 줄(5곳 안내)', r.info);
    await wait(1700);
    const m = await p.evaluate(() => ({ info: (document.getElementById('tmap-info') || {}).textContent || '', confirms: window.__confirms }));
    say(m.info === '🧭 T맵이 열리지 않았어요 — 눌러서 T맵 설치' && m.confirms === 0, '★ 1.5초 뒤 화면 그대로 → 「안 열림」 띠(확인 창 0)', JSON.stringify(m));
    const o = await p.evaluate(() => { document.querySelector('#tmap-info button').click(); return { open: window.__open.slice(), gone: !document.getElementById('tmap-info') }; });
    say(o.open.length === 1 && o.open[0] === 'https://play.google.com/store/apps/details?id=com.skt.tmap.ku' && o.gone, '★ 띠를 누르면 플레이 스토어(T맵)', JSON.stringify(o));
    const again = await p.evaluate(async () => { await new Promise((res) => setTimeout(res, 2100)); openTmap(); return window.__nav.length; });
    say(again === 2, '  2초 지나면 같은 곳도 다시 연다', again);
    await wait(1700);
    const hid = await p.evaluate(async () => { window.dispatchEvent(new Event('pagehide')); return (document.getElementById('tmap-info') || {}).textContent || ''; });
    say(hid === '', '★ 띠가 뜬 뒤 화면이 숨겨지면(T맵이 늦게 열림) 띠를 걷는다', hid);
    say(p.__errs.length === 0, '  페이지 오류 0', p.__errs.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, UA_AND);
    const r = await p.evaluate(async () => { openTmap(); window.dispatchEvent(new Event('pagehide')); await new Promise((res) => setTimeout(res, 1700)); return (document.getElementById('tmap-info') || {}).textContent || ''; });
    say(!/열리지 않았어요/.test(r), '★ 1.5초 안에 화면이 숨겨지면(T맵 열림) 「안 열림」 띠 0', r);
    await ctx.close();
  }
  console.log('════ ③ 웹(아이폰) — tmap:// 그대로 · 띠 → 앱스토어');
  {
    const { ctx, p } = await boot(b, UA_IOS);
    const r = await p.evaluate(async () => { openTmap(); await new Promise((res) => setTimeout(res, 1700)); const t = document.querySelector('#tmap-info button'); if (t) t.click(); return { nav: window.__nav.slice(), open: window.__open.slice() }; });
    say(r.nav.length === 1 && /^tmap:\/\/route\?goalname=/.test(r.nav[0]), '★ 아이폰 = tmap://route 그대로', (r.nav[0] || '').slice(0, 40));
    say(r.open[0] === 'https://apps.apple.com/kr/app/id431589174', '★ 띠 → 앱스토어(티맵 id431589174)', r.open.join());
    await ctx.close();
  }
  console.log('════ ④ 앱(다리) — 다리로 · 주소 이동 0 · 띠 0 · 확인 창 0');
  {
    const { ctx, p } = await boot(b, UA_AND);
    const r = await p.evaluate(async () => {
      window.__br = []; window.CosroadNative = { startLive() {}, stopLive() {}, liveStatus() { return '{}'; }, openTmap(u) { window.__br.push(u); return 'pending'; } };
      openTmap(); openTmap();
      await new Promise((res) => setTimeout(res, 1700));
      return { br: window.__br.slice(), nav: window.__nav.length, info: (document.getElementById('tmap-info') || {}).textContent || '', confirms: window.__confirms };
    });
    say(r.br.length === 1 && /^tmap:\/\/route\?goalname=/.test(r.br[0]) && r.nav === 0, '★ 다리 openTmap(tmap://) 한 번(두 번 눌러도) · 주소 이동 0', JSON.stringify({ br: r.br.length, nav: r.nav }));
    say(!/열리지 않았어요/.test(r.info) && r.confirms === 0, '★ 앱은 확인 창 0 · 「안 열림」 띠 0', JSON.stringify(r).slice(0, 120));
    const auto = await p.evaluate(async () => { window.__br.length = 0; _live = { org: 'x', carId: 'car1', key: 'k', leg: 'pick' }; members[0].on = false; markDeliveryDone && 0; tmapAfterDone(); const out = window.__br.slice(); _live = null; return out; });
    say(auto.length === 1, '  90-U 완료 뒤 자동(앱 · 위치 공유 중) → 다리로 바로', auto.length);
    const dst = await p.evaluate(() => { window.__br.length = 0; tmapGoDest(); return window.__br.slice(); });
    say(dst.length === 1 && /goalname=%EB%B3%B8%EC%82%AC&goalx=126\.65&goaly=37\.44&coordType=WGS84GEO$/.test(dst[0]), '★ 출발 알림 창 「T맵으로 경로 확인」 → 업체 도착지(본사)', (dst[0] || '').slice(0, 90));
    const bad1 = await p.evaluate(() => [tmapLaunch('https://www.tmap.co.kr/x'), tmapLaunch('javascript:alert(1)'), tmapLaunch('')].join());
    say(bad1 === 'bad,bad,bad', '  tmap:// 아닌 주소는 받지 않음', bad1);
    await ctx.close();
  }
  console.log('════ ⑤ 웹 + 위치 공유 중(90-U2 띠) · 출발 알림 창 단추 · 도착지 없음');
  {
    const { ctx, p } = await boot(b, UA_AND);
    const r = await p.evaluate(async () => {
      _live = { org: 'x', carId: 'car1', key: 'k', leg: 'pick' };
      tmapAfterDone();
      const ask = document.getElementById('tmap-ask'); const n0 = window.__nav.length;
      if (ask) ask.querySelector('button').click();
      _live = null;
      return { ask: !!ask, before: n0, after: window.__nav.length };
    });
    say(r.ask && r.before === 0 && r.after === 1, '★ 웹+위치 공유 → 띠 · 누르면 같은 길(tmapLaunch)', JSON.stringify(r));
    const sh = await p.evaluate(() => { showSharePanel(); const bt = [...document.querySelectorAll('#share-modal button')].find((x) => /T맵으로 경로 확인/.test(x.textContent)); const oc = bt ? bt.getAttribute('onclick') : ''; window.__nav.length = 0; _tmapLastUrl = ''; if (bt) bt.click(); return { oc, nav: window.__nav.slice(), open: window.__open.slice() }; });
    say(sh.oc === 'tmapGoDest()' && sh.nav.length === 1 && /^intent:\/\/route\?goalname=%EB%B3%B8%EC%82%AC/.test(sh.nav[0]) && sh.open.length === 0, '★ 창 단추 = tmapGoDest() → intent(본사) · 새 창(404) 0', JSON.stringify(sh).slice(0, 150));
    const nd = await p.evaluate(() => { window.__nav.length = 0; _tmapLastUrl = ''; const sv = orgSettings.destLat; orgSettings.destLat = ''; tmapGoDest(); orgSettings.destLat = sv; return { nav: window.__nav.length, toast: [...document.querySelectorAll('div')].map((d) => d.textContent).filter((t) => /도착지 (좌표|주소)가 없어요/.test(t)).length }; });
    say(nd.nav === 0 && nd.toast >= 1, '  도착지 좌표 없음 → 열지 않고 안내 한 줄', JSON.stringify(nd));
    say(p.__errs.length === 0, '  페이지 오류 0', p.__errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
