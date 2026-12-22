/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-U(v414) 실제 크롬 — 「경로 차종」 화물이면 서버가 승용으로 한 번 다시 셈 → 앱 「(승용 기준 셈)」 · 업종 넷 × 390·360
   가짜 rc-quick = 고친 서버 꼴: 화물(veh.k t1·t25·t5)이면 vehFallback:'car' 를 붙인 성공 답 · 승용이면 칸 0
   ⓪ 재현(f21f8cc 판을 그대로 띄움): 같은 답을 받아도 꼬리·알림 0
   ① 고친 판: 길 넷(🔀 최적화 · 정한 순서 셈 · 앞끝 고정 · 지금 기준 셈) — 꼬리 「(승용 기준 셈)」 · 알림 한 번 · 다시 열기(계획 칸)에도 남음 · 승용 차는 꼬리 0
   ★ 바깥 요청 전부 차단 · 가짜 rc-quick · 실서버·티맵 0 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(70) + (got == null ? '' : String(got).slice(0, 170))); };
const REF = process.env.COS_REF91U || 'f21f8cc';
const OLD = COS_ROOT + '/_ref91u_' + REF + '.html';
async function boot(b, biz, w, veh, page) {
  const ctx = await b.newContext({ viewport: { width: w, height: 760 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__req = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/rc-quick', (r) => {
    const q = JSON.parse(r.request().postData() || '{}'); p.__req.push(q);
    if (q.action === 'route') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, timeSec: 900 }) });
    const v = q.vias || []; const body = { ok: true, order: q.action === 'optimize' ? v.map((_, i) => i) : undefined, stops: v.map((_, i) => ({ i, sec: 600 * (i + 1) })), endSec: 600 * (v.length + 1) };
    if (q.veh && /^t(1|25|5)$/.test(String(q.veh.k))) body.vehFallback = 'car';
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + (page || (process.env.COS_RUN91U_ALL_OLD ? OLD : (COS_ROOT + '/index.html'))), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof optimizeRoute === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, veh }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = biz === 'academy' ? 'dropoff' : 'pickup';
    cars = [Object.assign({ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }, veh ? { routeVeh: veh } : {})];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3, 4].map((i) => ({ id: i, name: '곳' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(etaPlanKey()); localStorage.removeItem(routeOrderKey()); localStorage.removeItem(routeFixKey()); } catch (e) {}
    window.__toasts = []; const st = window.showToast; window.showToast = function (m, o2) { window.__toasts.push(String(m)); try { return st.apply(this, arguments); } catch (e) {} };
    window.alert = () => {}; window.saveCarState = () => Promise.resolve(true); window.tmapLaunch = () => 'app';
    try { Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (ok) => ok({ coords: { latitude: 37.47, longitude: 126.60, accuracy: 10 } }), watchPosition: () => 1, clearWatch: () => {} }, configurable: true }); } catch (e) {}
    window._departAt = lg ? Date.now() - 60000 : 0;
    document.getElementById('drive-screen').style.display = 'flex'; renderDrive();
  }, { biz, veh });
  return { ctx, p };
}
async function path1(p, kind) {
  await p.evaluate((kind) => {
    const ro = loadRouteOrder(), fx = loadRouteFix(); delete ro[routeOrderSlot()]; delete fx[routeOrderSlot()];
    if (kind === 'seq') ro[routeOrderSlot()] = ['3', '1', '2', '4']; if (kind === 'fix') fx[routeOrderSlot()] = { first: '', last: '1' };
    saveRouteOrderLocal(ro); saveRouteFixLocal(fx); optimizedOrder = null; _etaPlan = null; etaPlanForget(); etaMap = {}; window.__toasts.length = 0;
    if (kind === 'calc') _departAt = Date.now() - 600000; else if (!isLogiBiz()) _departAt = 0;
  }, kind);
  await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(400);
  return p.evaluate(() => ({ tag: etaTagText(), badge: [...document.querySelectorAll('.route-preview .stop-eta-badge, .card-eta')].map((e) => e.textContent.replace(/\s+/g, ' ')).join('|').slice(0, 120), toast: window.__toasts.filter((t) => /승용 기준/.test(t)).length, veh: (window.__lastVeh = null) }));
}
(async () => {
  fs.writeFileSync(OLD, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 }));
  const b = await chromium.launch();
  try {
    console.log('════ ⓪ 재현 — ' + REF + ' 판 · 1톤 차 · 서버가 승용으로 다시 셈한 답');
    {
      const { ctx, p } = await boot(b, 'logistics', 390, { k: 't1', w: 174, h: 197, load: 1000, total: 2885, len: 518 }, OLD);
      const r = await path1(p, 'opt');
      say(!/승용 기준/.test(r.tag + r.badge) && r.toast === 0, '★ 옛 판 — 꼬리·알림 0(승용으로 셈한 줄 모름)', JSON.stringify(r));
      await ctx.close();
    }
    const KIND = { opt: '🔀 최적화', seq: '정한 순서 셈', fix: '앞끝 고정', calc: '지금 기준 셈' };
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) for (const w of [390, 360]) {
      const { ctx, p } = await boot(b, biz, w, { k: 't1', w: 174, h: 197, load: 1000, total: 2885, len: 518 });
      for (const kind of ['opt', 'seq', 'fix', 'calc']) {
        const tag = (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' ' + KIND[kind] + ' ';
        const r = await path1(p, kind);
        const sent = await p.evaluate(() => null);
        const req = p.__req.filter((x) => x.action !== 'route').pop() || {};
        say(req.veh && req.veh.k === 't1' && /\(승용 기준 셈\)$/.test(r.tag) && /승용 기준 셈/.test(r.badge) && r.toast === 1, tag + '— 꼬리 「(승용 기준 셈)」 · 알림 한 번(보낸 veh t1)', JSON.stringify(r));
      }
      /* 다시 열기 — 계획 칸에서 되살려도 꼬리 남음 */
      const re = await p.evaluate(() => { const keep = optimizedOrder; _etaPlan = null; optimizedOrder = null; etaPlanRestore(); renderDrive(); return etaTagText(); });
      say(/\(승용 기준 셈\)$/.test(re), (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' 다시 열기(계획 칸 vf)에도 꼬리 남음', re);
      say(!p.__errs.length, (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' 오류 0', p.__errs.join(' | '));
      if (w === 390 && process.env.COS_SHOT) { await path1(p, 'seq'); await p.evaluate(() => { const e = document.querySelector('.route-preview'); if (e) e.scrollIntoView({ block: 'start' }); }); await p.screenshot({ path: path.join(process.env.COS_SHOT, biz + '_91u_truck.png') }); }
      await ctx.close();
      /* 승용 차 — 꼬리 0 */
      const c2 = await boot(b, biz, w, null);
      const r2 = await path1(c2.p, 'opt');
      say(!/승용 기준/.test(r2.tag + r2.badge) && r2.toast === 0, (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' 승용 차 — 꼬리·알림 0', JSON.stringify(r2));
      await c2.ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(OLD); } catch (e) {} }
  console.log(bad ? 'X 실패 ' + bad + ' / ' + n : '✔ 전부 통과 ' + n);
  console.log('※ 바깥 요청 차단 · 가짜 rc-quick — 실서버·티맵 0');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); try { fs.unlinkSync(OLD); } catch (x) {} process.exit(1); });
