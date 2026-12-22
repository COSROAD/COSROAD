/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-V(v415) 실제 크롬 — 「도착 예정 셈」: 셈 시각 꼬리 빼기 · 가장 나중 셈이 이김 · 빨리 · 업종 넷 × 390
   ⓪ 재현(624ed6a 판을 그대로 띄움): 지금 기준 셈(차량 기록 at) → 앞끝 고정 🔀 성공(새 값) → 화면 = 옛 기록 값(새 셈이 덮임) · 「(HH:MM 셈)」 꼬리
   ① 고친 판:
      · 새 셈 값이 보임 — 카드 예정 = 기준 시각 + T맵 초(+ 앞 곳 머묾 ETA_STOP_SEC 규칙) 손셈과 분까지 같음 · 「도착」 칸·순서 줄·카드 같은 값
      · 「(HH:MM 셈)」 글 0 · 운행 전 계획(학원·공공)은 「(계획)」 그대로
      · 위치 2분 안(_posMem) = 위치 기다림 0(GPS 안 물음) · 없음 = 3.5초 안에 끝(GPS 가 답 없어도)
      · 관리자 — 기사가 보낸 차량 문서 그대로 받으면 같은 값
   ★ 바깥 요청 전부 차단 · 가짜 rc-quick · 실서버·티맵 0 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(72) + (got == null ? '' : String(got).slice(0, 180))); };
const REF = process.env.COS_REF91V || '624ed6a';
const OLD = COS_ROOT + '/_ref91v_' + REF + '.html';
async function boot(b, biz, page, role) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__sec = 600;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/rc-quick', (r) => {
    const q = JSON.parse(r.request().postData() || '{}');
    if (q.action === 'route') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, timeSec: 900 }) });
    const v = q.vias || [], S = p.__sec;
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, order: q.action === 'optimize' ? v.map((_, i) => i) : undefined, stops: v.map((_, i) => ({ i, sec: S * (i + 1) })), endSec: S * (v.length + 1) }) });
  });
  await p.goto('file:///' + (page || (process.env.COS_RUN91V_ALL_OLD ? OLD : (COS_ROOT + '/index.html'))), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof optimizeRoute === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, role }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = role === 'admin' ? 'admin' : 'driver'; if (role !== 'admin') { window._isDriverAcct = true; window._driverCarId = 'car1'; }
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = biz === 'academy' ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '23:00', arrive: '23:50' }];
    const D = todayDay();
    members = [1, 2, 3, 4].map((i) => ({ id: i, name: '곳' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    ['tkd_eta_plan_', 'tkd_eta_calc_', 'tkd_route_order_', 'tkd_route_fix_', 'tkd_etanow_', 'tkd_ret_off_'].forEach((k) => { try { localStorage.removeItem(k + o); } catch (e) {} });
    window.alert = () => {}; window.showToast = () => {}; window.showStatus = () => {}; window.saveCarState = () => Promise.resolve(true); window.tmapLaunch = () => 'app';
    window.__geoCalls = 0; window.__geoMode = 'ok';
    try { Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (ok) => { window.__geoCalls++; if (window.__geoMode === 'ok') ok({ coords: { latitude: 37.47, longitude: 126.60, accuracy: 10 } }); /* 'never' = 답 없음 */ }, watchPosition: () => 1, clearWatch: () => {} }, configurable: true }); } catch (e) {}
    try { const ro = loadRetOff(); ro[routeOrderSlot()] = { day: todayStr() }; saveRetOffLocal(ro); } catch (e) {}   /* 회사로 끔 — 셈 값만 본다 */
    document.getElementById('drive-screen').style.display = 'flex'; renderDrive();
  }, { biz, role });
  return { ctx, p };
}
const look = (p) => p.evaluate(() => ({ cards: [...document.querySelectorAll('.card-eta')].map((e) => (e.textContent.match(/(\d\d:\d\d)/) || [])[1]).join(','), order: [...document.querySelectorAll('.route-preview .route-stop .stop-eta-badge')].map((e) => (e.textContent.match(/(\d\d:\d\d)/) || [])[1]).join(','), text: document.getElementById('drive-screen').innerText, tag: etaTagText() }));
(async () => {
  fs.writeFileSync(OLD, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 }));
  const b = await chromium.launch();
  try {
    console.log('════ ⓪ 재현 — ' + REF + ' 판(물류 · 지금 기준 셈 → 앞끝 고정 🔀)');
    {
      const { ctx, p } = await boot(b, 'logistics', OLD);
      await p.evaluate(() => { _departAt = Date.now() - 600000; markDeliveryDone(4); }); p.__sec = 600;
      await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(400);
      const a = await look(p);
      await p.evaluate(() => { const fx = loadRouteFix(); fx[routeOrderSlot()] = { first: '', last: '1' }; saveRouteFixLocal(fx); }); p.__sec = 1200;
      await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(400);
      const c = await look(p);
      const srt = (x) => x.split(',').sort().join(',');   /* 앞끝 고정이 카드 차례는 바꾼다 — 값 모음으로 맞댄다 */
      say(srt(c.cards) === srt(a.cards) && /\(\d\d:\d\d 셈\)/.test(c.text), '★ 옛 판 — 새 셈(초 두 배) 뒤에도 화면 = 옛 기록 값(차례만 바뀜) · 「(HH:MM 셈)」 꼬리', JSON.stringify({ old: a.cards, now: c.cards }));
      await ctx.close();
    }
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
      const tag = '★ 390 ' + biz.slice(0, 5) + ' ';
      const { ctx, p } = await boot(b, biz);
      /* 운행 전(학원·공공) — ★ 91-Y: 기사 폰 위치가 있으면 운행 전도 지금 위치에서 셈 → 꼬리 0(「(계획)」은 업체 주소로 셈했을 때만) · 셈 꼬리 0 */
      if (biz === 'academy' || biz === 'public') {
        await p.evaluate(() => { _departAt = 0; return optimizeRoute(); }); await p.waitForTimeout(400);
        const L0 = await look(p);
        say(!/\(계획\)/.test(L0.text) && !/\(\d\d:\d\d 셈\)/.test(L0.text), tag + '운행 전 — 지금 위치 셈(91-Y) · 「(계획)」 0 · 「(HH:MM 셈)」 0', L0.tag);
      }
      /* 지금 기준 셈 → 기록 · 그다음 앞끝 고정 🔀(초 두 배) → 새 값 */
      await p.evaluate(() => { optimizedOrder = null; _etaPlan = null; etaPlanForget(); etaMap = {}; _departAt = Date.now() - 600000; markDeliveryDone && (isDropLeg() ? markDropoffDone(4) : (isLogiBiz() ? markDeliveryDone(4) : toggleStudent(members.findIndex((m) => m.id === 4)))); _posMem = null; });
      p.__sec = 600; await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(400);
      const A = await look(p);
      await p.evaluate(() => { const fx = loadRouteFix(); fx[routeOrderSlot()] = { first: '', last: '1' }; saveRouteFixLocal(fx); }); p.__sec = 1200;
      await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(400);
      const B = await look(p);
      /* 손셈 — 기준(계획 base 없으면 출발 알림 때) + T맵 초(앞 곳마다 머묾 ETA_STOP_SEC) */
      const want = await p.evaluate(() => { const b0 = etaBaseMs(); const ids = Object.keys(_etaPlan.sec).filter((id) => id !== ETA_DEST_ID && !isStopCompleted(Number(id))); const ord = (optimizedOrder || []).map((s) => String(s.id)).filter((id) => ids.indexOf(id) >= 0);
        let k = 0; return ord.map((id) => { const sec = 1200 * (k + 1) + k * ETA_STOP_SEC; k++; return etaHM(b0 + sec * 1000); }).join(','); });
      say(B.cards !== A.cards && B.cards === want && B.order.indexOf(B.cards.split(',')[0]) >= 0, tag + '가장 나중 셈이 이김 — 카드 = 손셈(기준 + T맵 초 + 머묾) · 순서 줄 같은 값', JSON.stringify({ old: A.cards, now: B.cards, want }));
      say(!/\(\d\d:\d\d 셈\)/.test(B.text) && !/\(\d\d:\d\d 셈\)/.test(A.text), tag + '「(HH:MM 셈)」 글 0(지금 기준 셈·앞끝 고정 둘 다)', B.tag);
      /* 관리자 같은 값 */
      const doc = await p.evaluate(() => driverCarStateLocal('car1'));
      const ad = await boot(b, biz, null, 'admin');
      await ad.p.evaluate((d) => { csAtSetLocal(mergeCarState({ car1: d }, {})); renderDrive(); }, doc); await ad.p.waitForTimeout(80);
      const AD = await look(ad.p);
      say(AD.cards === B.cards && !/\(\d\d:\d\d 셈\)/.test(AD.text), tag + '관리자 — 기사 차량 문서 그대로 받으면 같은 값', JSON.stringify({ drv: B.cards, adm: AD.cards }));
      await ad.ctx.close();
      /* 빨리 — 2분 안 위치 = 기다림 0 · 없음 = 3.5초 안 */
      await p.evaluate(() => { const fx = loadRouteFix(); delete fx[routeOrderSlot()]; saveRouteFixLocal(fx); _posMem = { lat: 37.47, lon: 126.60, t: Date.now() - 60000 }; window.__geoCalls = 0; });
      const t1 = await p.evaluate(async () => { const t = Date.now(); const r = await etaPosOnce(); return { ms: Date.now() - t, geo: window.__geoCalls, ok: !!r }; });
      say(t1.ok && t1.geo === 0 && t1.ms < 100, tag + '위치 2분 안 — 기다림 0 · GPS 안 물음', JSON.stringify(t1));
      const t2 = await p.evaluate(async () => { _posMem = null; window.__geoMode = 'never'; window.__geoCalls = 0; const t = Date.now(); const r = await etaPosOnce(); window.__geoMode = 'ok'; return { ms: Date.now() - t, geo: window.__geoCalls, ok: !!r }; });
      say(!t2.ok && t2.geo === 1 && t2.ms >= 3000 && t2.ms <= 3800, tag + '위치 없음 · GPS 답 없음 — 3.5초 안에 끝(종전 8초)', JSON.stringify(t2));
      say(!p.__errs.length, tag + '오류 0', p.__errs.join(' | '));
      await ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(OLD); } catch (e) {} }
  console.log(bad ? 'X 실패 ' + bad + ' / ' + n : '✔ 전부 통과 ' + n);
  console.log('※ 바깥 요청 차단 · 가짜 rc-quick — 실서버·티맵 0');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); try { fs.unlinkSync(OLD); } catch (x) {} process.exit(1); });
