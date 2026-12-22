/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-T(v413) 실제 크롬 — 셈 실패 때 「새로고침처럼」 보이던 것 · 업종 넷 × 390·360
   ⓪ 재현(57f2d32 판을 그대로 띄움): 계획이 있는 채 아래로 내려 보다가 셈 실패(티맵 1100) → 차례·도착 예정 지워지고 화면 다시 그려짐 · 안내는 맨 위(안 보임)
   ① 고친 판: 길 넷(🔀 최적화 · 정한 순서 셈 · 앞끝 고정 · 지금 기준 셈) — 실패해도 차례·계획·도착 예정 그대로 · 카드 다시 그리기 0 ·
      안내 토스트가 화면 안에 「⚠️ … — T맵이 요청을 거절했어요(1100) · …」 · 계획이 없던 🔀 만 종전 직선 정렬(그려짐 · 같은 토스트)
   ★ 바깥 요청 전부 차단 · 가짜 rc-quick(성공 ↔ 운영과 같은 거절) · 실서버·티맵 0 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(72) + (got == null ? '' : String(got).slice(0, 180))); };
const ORG = [37.44, 126.65];
const REF = process.env.COS_REF91T || '57f2d32';
const OLD = COS_ROOT + '/_ref91t_' + REF + '.html';
async function boot(b, biz, w, page) {
  const ctx = await b.newContext({ viewport: { width: w, height: 700 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/rc-quick', (r) => {
    const q = JSON.parse(r.request().postData() || '{}');
    if (p.__fail) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, message: 'T맵 오류 (400) 1100', 상세: { code: '1100', message: '요청 데이터 오류입니다. (지정된 데이터 양식이 틀립니다.)' } }) });
    if (q.action === 'route') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, timeSec: 900 }) });
    const v = q.vias || []; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, order: q.action === 'optimize' ? v.map((_, i) => i) : undefined, stops: v.map((_, i) => ({ i, sec: 600 * (i + 1) })), endSec: 600 * (v.length + 1) }) });
  });
  await p.goto('file:///' + (page || (process.env.COS_RUN91T_ALL_OLD ? OLD : (COS_ROOT + '/index.html'))), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof optimizeRoute === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, ORG }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: ORG[0], destLon: ORG[1], destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = biz === 'academy' ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3, 4, 5, 6].map((i) => ({ id: i, name: '곳' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(etaPlanKey()); localStorage.removeItem(routeOrderKey()); localStorage.removeItem(routeFixKey()); } catch (e) {}
    window.alert = () => {}; window.saveCarState = () => Promise.resolve(true); window.tmapLaunch = () => 'app';
    try { Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (ok) => ok({ coords: { latitude: 37.47, longitude: 126.60, accuracy: 10 } }), watchPosition: () => 1, clearWatch: () => {} }, configurable: true }); } catch (e) {}
    if (lg) window._departAt = Date.now() - 60000;   /* 물류·택배 도착 예정 기준(출발 알림 누른 때 · 종전) */
    document.getElementById('drive-screen').style.display = 'flex'; renderDrive();
  }, { biz, ORG });
  return { ctx, p };
}
const snap = (p) => p.evaluate(() => ({ ord: (optimizedOrder || []).map((s) => s.id).join(','), plan: !!_etaPlan, eta: JSON.stringify(etaMap || {}), cards: [...document.querySelectorAll('.card-eta')].map((e) => e.textContent.replace(/\s+/g, ' ')).join('|') }));
async function scene(p, kind) {
  /* 계획 세우기(성공) */
  await p.evaluate((kind) => {
    const ro = loadRouteOrder(), fx = loadRouteFix(); delete ro[routeOrderSlot()]; delete fx[routeOrderSlot()];
    if (kind === 'seq') ro[routeOrderSlot()] = ['3', '1', '2', '6', '5', '4'];
    if (kind === 'fix') fx[routeOrderSlot()] = { first: '', last: '1' };
    saveRouteOrderLocal(ro); saveRouteFixLocal(fx);
    optimizedOrder = null; _etaPlan = null; etaPlanForget(); etaMap = {};
    if (kind === 'calc') { _departAt = Date.now() - 600000; } else if (!isLogiBiz()) { _departAt = 0; }
  }, kind);
  p.__fail = false;
  await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(400);
  const before = await snap(p);
  /* 아래로 내려 보는 중 */
  await p.evaluate(() => { const ac = document.getElementById('app-content'); if (ac) ac.scrollTop = ac.scrollHeight; window.scrollTo(0, document.body.scrollHeight); const c = [...document.querySelectorAll('.student-card')].pop(); if (c) c.scrollIntoView({ block: 'end' }); window.__card0 = document.querySelector('.student-card'); document.querySelectorAll('#route-fail,.status-box').forEach((e) => e.remove()); });
  p.__fail = true;
  await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(500);
  const after = await snap(p);
  const ui = await p.evaluate(() => {
    const t = document.getElementById('route-fail'), sb = document.querySelector('.status-box');
    const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
    return { same: !!(window.__card0 && window.__card0.isConnected), toast: t ? t.textContent : '', toastVis: vis(t), status: sb ? sb.textContent : '', statusVis: vis(sb) };
  });
  return { before, after, ui };
}
(async () => {
  fs.writeFileSync(OLD, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 }));
  const b = await chromium.launch();
  try {
    console.log('════ ⓪ 재현 — ' + REF + ' 판(학원 하원 · 정한 순서 셈 · 아래로 내려 본 채 실패)');
    {
      const { ctx, p } = await boot(b, 'academy', 390, OLD);
      const r = await scene(p, 'seq');
      say(r.before.plan && !r.after.plan && r.after.eta === '{}' && !r.ui.same && !r.ui.statusVis, '★ 옛 판 — 실패 → 도착 예정 지워짐 · 카드 다시 그려짐 · 안내는 맨 위(화면 밖) = 「새로고침처럼」',
        JSON.stringify({ planB: r.before.plan, planA: r.after.plan, eta: r.after.eta.slice(0, 40), same: r.ui.same, status: r.ui.status.slice(0, 40), statusVis: r.ui.statusVis }));
      await ctx.close();
    }
    const KIND = { opt: '🔀 최적화', seq: '정한 순서 셈', fix: '앞끝 고정', calc: '지금 기준 셈' };
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) for (const w of [390, 360]) {
      const { ctx, p } = await boot(b, biz, w);
      for (const kind of ['opt', 'seq', 'fix', 'calc']) {
        const tag = (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' ' + KIND[kind] + ' ';
        const r = await scene(p, kind);
        const keep = r.before.ord === r.after.ord && r.before.eta === r.after.eta && r.before.plan === r.after.plan && r.before.cards === r.after.cards;
        say(r.before.plan && keep && r.ui.same, tag + '— 실패해도 차례·계획·도착 예정 그대로 · 다시 그리기 0', JSON.stringify({ planB: r.before.plan, keep, same: r.ui.same, ord: r.after.ord }));
        say(r.ui.toastVis && /^⚠️ (순서를|도착 예정을) 셈하지 못했어요 — T맵이 요청을 거절했어요\(1100\) · /.test(r.ui.toast) && !r.ui.status, tag + '— 토스트가 화면 안에 · 까닭 한 줄', r.ui.toast);
      }
      /* 계획이 없던 🔀 — 종전 직선 정렬 + 같은 토스트 */
      const r0 = await p.evaluate(async () => { const ro = loadRouteOrder(), fx = loadRouteFix(); delete ro[routeOrderSlot()]; delete fx[routeOrderSlot()]; saveRouteOrderLocal(ro); saveRouteFixLocal(fx);
        optimizedOrder = null; _etaPlan = null; etaPlanForget(); etaMap = {}; _departAt = 0;   /* 출발 알림 전 = 업체 출발 🔀 */ document.querySelectorAll('#route-fail').forEach((e) => e.remove()); return true; });
      p.__fail = true; await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(400);
      const r1 = await p.evaluate(() => ({ ord: (optimizedOrder || []).length, toast: (document.getElementById('route-fail') || {}).textContent || '' }));
      say(r0 && r1.ord === 6 && /직선거리로 임시 정렬/.test(r1.toast), (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' 계획 없던 🔀 실패 — 종전 직선 정렬 · 같은 토스트', JSON.stringify(r1));
      say(!p.__errs.length, (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' 오류 0', p.__errs.join(' | '));
      if (w === 390 && process.env.COS_SHOT) { const r2 = await scene(p, 'seq'); await p.screenshot({ path: path.join(process.env.COS_SHOT, biz + '_91t_fail.png') }); }
      await ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(OLD); } catch (e) {} }
  console.log(bad ? 'X 실패 ' + bad + ' / ' + n : '✔ 전부 통과 ' + n);
  console.log('※ 바깥 요청 차단 · 가짜 rc-quick — 실서버·티맵 0');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); try { fs.unlinkSync(OLD); } catch (x) {} process.exit(1); });
