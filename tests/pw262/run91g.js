/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-G(v401) 실제 크롬 — 출발 알림 뒤 첫 미완료 곳으로 T맵
   업종 넷 × (앱 = 다리 있음 · 웹 공유 중 · 웹 공유 없음) × (첫 출발 알림 · 다시 누름 「이미 갔어요」) :
   앱 = 결과 창 뒤 openTmap({auto}) 바로 · 웹 = 누르는 띠(공유 중 = 90-U2 글 · 아니면 「첫 곳 안내」) → 누르면 openTmap · 두 번 열림 2초 막기 · 남은 곳 0 이면 열지 않음
   ★ 바깥 요청 0 · sendMsgApi·liveStart 가짜 · openTmap 은 세기만 */
const { chromium } = require('playwright');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 160))); };
async function boot(b, biz, mode) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof tmapAfterDepart === 'function' && typeof sendDepartNotify === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, mode }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window.LIVE_APP_ON = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = (biz === 'academy') ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3].map((i) => ({ id: i, name: 'm' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(departChainKey()); } catch (e) {}
    window.__tmap = 0; window.__toast = []; window.__alerts = [];
    window.openTmap = function (o2) { if (o2 && o2.auto) window.__tmap++; };
    window.showToast = function (t, opts) { window.__toast.push({ t: String(t), act: !!(opts && opts.action), fn: opts && opts.action }); };
    window.alert = function (t) { window.__alerts.push(String(t)); };
    window.sendMsgApi = async function (api, body) { return { ok: true, sent: (body.ids || []).length, already: 0, nophone: 0, failed: 0, skipped: 0, live: 0 }; };
    window.liveStart = function () { return Promise.resolve(true); }; window.liveCan = function () { return false; };
    window.liveReroute = function () {}; window.liveAutoDep = function () {};
    window.saveCarState = function () { return Promise.resolve(true); };
    if (mode === 'app') window.CosroadNative = { startLive: function () { return 'pending'; }, stopLive: function () { return 'ok'; }, openTmap: function () { return 'ok'; } };
    if (mode === 'webLive') window._live = { org: 'x', carId: 'car1', key: 'k', leg: 'pick' };
    document.getElementById('drive-screen').style.display = 'flex';
    optimizedOrder = [1, 2, 3].map((id) => legView(members.find((m) => m.id === id)));
  }, { biz, mode });
  return { ctx, p };
}
const W = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    console.log('════ ' + biz);
    for (const mode of ['app', 'webLive', 'web']) {
      const { ctx, p } = await boot(b, biz, mode);
      await p.evaluate(() => { sendDepartNotify(true); }); await W(300);
      const r1 = await p.evaluate(() => ({ tmap: window.__tmap, toast: window.__toast.filter((x) => x.act).map((x) => x.t), alerts: window.__alerts.length }));
      const want1 = mode === 'app' ? (r1.tmap === 1 && r1.toast.length === 0) : (r1.tmap === 0 && r1.toast.length === 1 && (mode === 'webLive' ? /여는 동안 위치 공유가 멈춰요/.test(r1.toast[0]) : /첫 곳 안내/.test(r1.toast[0])));
      say(want1 && r1.alerts === 1, biz.slice(0, 5) + ' ' + mode.padEnd(7) + ' ★ 첫 출발 알림 → ' + (mode === 'app' ? 'T맵 바로' : '누르는 띠'), JSON.stringify(r1));
      if (mode !== 'app') {
        await p.evaluate(() => { const t = window.__toast.filter((x) => x.act).pop(); t.fn(); });
        say((await p.evaluate(() => window.__tmap)) === 1, biz.slice(0, 5) + ' ' + mode.padEnd(7) + '   띠를 누르면 T맵', '');
      }
      await p.evaluate(() => { window.__tmap = 0; window.__toast.length = 0; });
      await p.evaluate(() => { sendDepartNotify(true); }); await W(300);
      const r2 = await p.evaluate(() => ({ tmap: window.__tmap, act: window.__toast.filter((x) => x.act).length, alert: window.__alerts[window.__alerts.length - 1] || '' }));
      say(/이미 출발 알림이 갔어요/.test(r2.alert) && r2.tmap === 0 && r2.act === 0, biz.slice(0, 5) + ' ' + mode.padEnd(7) + '   2초 안 다시 누름 → 두 번 열림 0', JSON.stringify(r2).slice(0, 90));
      await W(2100);
      await p.evaluate(() => { window.__tmap = 0; window.__toast.length = 0; sendDepartNotify(true); }); await W(300);
      const r3 = await p.evaluate(() => ({ tmap: window.__tmap, act: window.__toast.filter((x) => x.act).length, alert: window.__alerts[window.__alerts.length - 1] || '' }));
      say(/이미 출발 알림이 갔어요/.test(r3.alert) && (mode === 'app' ? r3.tmap === 1 : r3.act === 1), biz.slice(0, 5) + ' ' + mode.padEnd(7) + ' ★ 「이미 갔어요」여도 T맵(2초 뒤)', JSON.stringify(r3).slice(0, 90));
      say(!p.__errs.length, biz.slice(0, 5) + ' ' + mode.padEnd(7) + '   오류 0', p.__errs.join('|'));
      await ctx.close();
    }
  }
  console.log('════ 남은 곳 0');
  {
    const { ctx, p } = await boot(b, 'logistics', 'app');
    const r = await p.evaluate(() => { window.isStopCompleted = function () { return true; }; tmapAfterDepart(); return window.__tmap; });
    say(r === 0, '  모든 곳 완료면 열지 않음', r);
    await ctx.close();
  }
  await b.close();
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
