/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-B(v393) 실제 크롬 — 작은 보완 넷(화면만)
   ① 도착 예정 다시 셈 1분(ETA_TICK_MS) · 값이 안 바뀌면 서버로 0 — 1시간(60번) 셈에 보낸 횟수
   ② 출발 알림 결과 창 「오늘 받은 곳: ○·○」(4업종 · 「이미 갔어요」 창에도)
   ③ 오늘 뺀 곳 카드(펼침) — 완료·💬·곧도착 단추 숨김 · 「↩ 다시 넣기」만 · 남은 곳 카드는 그대로
   ④ 웹 기사 운행 화면 위 「📲 앱 사용 권장」 띠 — 닫으면 그날 0 · 앱(?app=android·다리)·관리자·둘러보기 0 · 운행 글(#app-content) 밖 · 실발송·실서버 0 */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 150))); };
const NM = { 1: 'T', 2: 'P', 3: 'K', 4: 'S', 5: 'U', 6: 'C', 7: 'N' };
async function boot(b, biz, opt) {
  opt = opt || {};
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html' + (opt.app ? '?app=android' : ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof sendDepartNotify === 'function' && typeof appHintSync === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, NM, mode }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window.dlvPhotoOn = function () { return false; };   /* ★ 95-A: 이 묶음은 사진 끔(종전 완료 길) — 사진 켬 길은 run95a */ window._firstSyncOk = true; window.LIVE_APP_ON = true;
    window.invMissMuted = () => true;   /* ★ 92-T: 택배 「송장번호가 없어요」 확인 창 = 「오늘은 다시 묻지 않기」 켬과 같게(이 묶음은 종전 완료 흐름을 잰다) */
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = mode || 'driver'; window._isDriverAcct = (currentMode === 'driver'); window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = (biz === 'academy') ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: i, name: NM[i], days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-00' + String(i).padStart(2, '0'), on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(departChainKey()); localStorage.removeItem(routeOrderKey()); localStorage.removeItem('cosroad_app_hint_off'); } catch (e) {}
    window.__calls = []; window.__alerts = []; window.__live = [];
    window.sendMsgApi = async function (api, body) { window.__calls.push((body.ids || []).map((x) => NM[x] || x).join('+')); return { ok: true, sent: (body.ids || []).length, already: 0, nophone: 0, failed: 0, skipped: 0, live: 0 }; };
    window.showToast = function () {}; window.alert = function (t) { window.__alerts.push(String(t)); };
    window.liveStart = function () { return Promise.resolve(false); }; window.liveCan = function () { return false; };
    window.liveApi = function (b) { window.__live.push(b.action); return Promise.resolve({ ok: true }); };
    window.saveCarState = function () { return Promise.resolve(true); };
    window.sendKakaoAlimtalk = function () { return Promise.resolve(); }; window.sendDropoffNotify = function () {}; window.tmapAfterDone = function () {};
    document.getElementById('drive-screen').style.display = 'flex';
    window.__done = async (id) => { if (biz === 'academy') sendDropoffDone(id); else if (lg) sendDeliveryDone(id); else sendPickupDone(id); await new Promise((r) => setTimeout(r, 60)); };
    optimizedOrder = [1, 2, 3, 4, 5, 6, 7].map((id) => legView(members.find((m) => m.id === id)));
  }, { biz, NM, mode: opt.mode });
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch();
  console.log('════ ① 다시 셈 1분 · 서버로는 바뀐 때만');
  {
    const { ctx, p } = await boot(b, 'logistics');
    const r = await p.evaluate(() => {
      const sec = { 1: 600, 2: 1200, 3: 1800, 4: 2400, 5: 3000, 6: 3600, 7: 4200 };
      _etaPlan = { order: optimizedOrder, slot: etaSlotNow(), day: todayStr(), sec: sec }; _departAt = Date.now();
      _live = { org: 'x', carId: 'car1', key: 'k', leg: 'depart' };
      window.__live.length = 0;
      for (let i = 0; i < 60; i++) etaTick();   /* 1시간 = 60번 · 시계는 그대로(제때 가는 중) */
      const quiet = window.__live.filter((a) => a === 'eta').length;
      const map0 = JSON.stringify(etaMap);
      _departAt -= 60 * 60 * 1000; etaTick();   /* 출발이 1시간 전 → 첫 곳 예정이 지남 → 밀림(값이 바뀜) */
      const late = window.__live.filter((a) => a === 'eta').length - quiet;
      _live = null;
      return { tick: ETA_TICK_MS, quiet, late, changed: JSON.stringify(etaMap) !== map0 };
    });
    say(r.tick === 60000, '★ ETA_TICK_MS = 60,000(1분)', r.tick);
    say(r.quiet <= 1, '★ 값이 그대로면 1시간(60번) 셈에 서버 eta 보냄 ≤ 1(첫 한 번)', r.quiet);
    say(r.late === 1, '  늦어져 값이 바뀌면 그때 한 번 보냄', JSON.stringify(r));
    say(p.__errs.length === 0, '  페이지 오류 0', p.__errs.join(' | '));
    await ctx.close();
  }
  for (const biz of ['logistics', 'delivery', 'academy', 'public']) {
    const lg = biz === 'logistics' || biz === 'delivery';
    const tag = biz.slice(0, 5) + ' ';
    console.log('════ ' + biz);
    const { ctx, p } = await boot(b, biz);
    /* ② 오늘 받은 곳 */
    await p.evaluate(async () => { sendDepartNotify(true); await new Promise((r) => setTimeout(r, 150)); await window.__done(1); await window.__done(2); });
    await p.evaluate(() => window.__alerts.length = 0);
    await p.evaluate(async () => { sendDepartNotify(true); await new Promise((r) => setTimeout(r, 150)); });
    let a = await p.evaluate(() => window.__alerts.slice(-1)[0] || '');
    say(/이미 출발 알림이 갔어요/.test(a) && /\n오늘 받은 곳: T·P·K$/.test(a), tag + '★ 「이미 갔어요」 창 끝 「오늘 받은 곳: T·P·K」', a.split(NL).pop());
    const { ctx: c2, p: p2 } = await boot(b, biz);
    await p2.evaluate(async () => { sendDepartNotify(true); await new Promise((r) => setTimeout(r, 200)); });
    a = await p2.evaluate(() => window.__alerts.slice(-1)[0] || '');
    say(/^📩 출발 알림\n/.test(a) && /\n오늘 받은 곳: T(\n|$)/.test(a), tag + '★ 결과 창에 「오늘 받은 곳: T」', a.split(NL).filter((x) => /받은 곳/.test(x)).join(''));
    await c2.close();
    /* ③ 오늘 뺀 곳 카드 — 완료 단추 숨김 */
    const r3 = await p.evaluate(() => {
      toggleStudent(members.findIndex((m) => m.id === 5));
      _cardFold.off = true; renderDrive();
      const vis = (el) => !!(el && el.offsetParent !== null && getComputedStyle(el).display !== 'none');
      const card = (id) => document.querySelector('.student-card[data-mid="' + id + '"]');
      const btns = (c) => [...c.querySelectorAll('[onclick]')].filter((x) => /Done\(|Soon/.test(x.getAttribute('onclick'))).filter(vis).length;
      const off = card(5), rem = card(4);
      const back = off && off.nextElementSibling && off.nextElementSibling.querySelector('.card-back');
      const o = { offCls: off ? off.className : '', offBtns: off ? btns(off) : -1, remBtns: rem ? btns(rem) : -1, back: !!(back && vis(back)) };
      _cardFold.off = false; return o;
    });
    say(/card-off/.test(r3.offCls) && r3.offBtns === 0 && r3.back, tag + '★ 뺀 곳 카드: 완료·💬·곧도착 0 · 「↩ 다시 넣기」만', JSON.stringify(r3));
    say(r3.remBtns >= 1, tag + '  남은 곳 카드 완료 단추는 그대로', r3.remBtns);
    /* ④ 앱 권장 띠 */
    const r4 = await p.evaluate(() => {
      renderDrive();
      const el = document.getElementById('app-hint'); const ac = document.getElementById('app-content');
      const o = { has: !!el, outside: !!(el && !ac.contains(el) && el.nextElementSibling === ac), txt: el ? el.innerText.replace(/\s+/g, ' ') : '' };
      if (el) el.querySelector('button').click();
      renderDrive(); o.afterClose = !!document.getElementById('app-hint'); o.key = localStorage.getItem('cosroad_app_hint_off') === todayStr();
      localStorage.setItem('cosroad_app_hint_off', '2000-01-01'); renderDrive(); o.nextDay = !!document.getElementById('app-hint');
      return o;
    });
    say(r4.has && r4.outside && /코스로드 앱을 쓰면 T맵을 열어도 위치 공유가 계속되고, T맵 열기 확인 창도 없어요/.test(r4.txt) && /관리자에게 문의/.test(r4.txt), tag + '★ 웹 기사 운행 화면 위 「앱 사용 권장」 띠(운행 글 밖)', r4.txt.slice(0, 60));
    say(!r4.afterClose && r4.key && r4.nextDay, tag + '★ ✕ 닫으면 그날 0 · 다른 날이면 다시', JSON.stringify(r4).slice(0, 120));
    say(p.__errs.length === 0, tag + '  페이지 오류 0', p.__errs.join(' | '));
    await ctx.close();
  }
  console.log('════ ④ 띠 없음 — 앱 · 관리자 · 둘러보기');
  {
    const { ctx, p } = await boot(b, 'logistics', { app: true });
    const h = await p.evaluate(() => { renderDrive(); return !!document.getElementById('app-hint'); });
    say(h === false, '★ 코스로드 앱(?app=android) — 띠 0', h);
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 'logistics', { mode: 'admin' });
    const h = await p.evaluate(() => { renderDrive(); return !!document.getElementById('app-hint'); });
    say(h === false, '★ 관리자 화면 — 띠 0', h);
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 'logistics');
    const h = await p.evaluate(() => { window.isDemoMode = () => true; renderDrive(); return !!document.getElementById('app-hint'); });
    say(h === false, '  둘러보기 — 띠 0', h);
    await ctx.close();
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
