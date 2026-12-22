/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-Y(v418) 실제 크롬 — 도착 예정 셈의 출발점 = 언제나 「그 차의 지금 위치」
   업종 넷 × 셈 넷(🔀 최적화 · 정한 순서 · 앞끝 고정 · 운행 중 지금 기준):
     기사 폰 위치 있음 → 티맵에 보낸 출발점(sx·sy) = 그 폰 위치 · sname 「지금 위치」 · 예정 기준 = 위치를 받은 때 · 첫 곳 예정 = 손셈(기준 + 600초) 분까지 · 꼬리 0
   업종 넷 × 출발점 못 받음:
     위치 거절 + 끝낸 곳 있음 → 출발점 = 끝낸 곳 · 까닭 글 「마지막으로 끝낸 곳(…) 기준」
     위치 거절 + 끝낸 곳 없음 → 업체 주소 · 꼬리 「(계획)」 · 까닭 「위치를 못 받아 업체 주소 기준」 · 예정 기준 = 지금(코스 출발 23:00 아님)
     관리자 화면 · 그 차 공유 없음 → 업체 주소 · 관리자 기기 GPS 물음 0 · 까닭 「차 위치가 없어 업체 주소 기준」
     관리자 화면 · 그 차 공유 중(서버 값) → 티맵 0 · 화면 = 서버 값
   대조: COS_RUN91Y_ALL_OLD=1 → 14af78d 판(출발 전 셈 = 업체 출발)에서 실패
   ★ 바깥 요청 전부 차단 · 가짜 rc-quick · 실서버·티맵 0 */
const { chromium } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(74) + (got == null ? '' : String(got).slice(0, 170))); };
const REF = '14af78d', OLD = COS_ROOT + '/_ref91y_old.html';
const GPS = [37.47, 126.60], ORG = [37.44, 126.65];
async function boot(b, page, biz, role) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__rq = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/rc-quick', (r) => {
    const q = JSON.parse(r.request().postData() || '{}'); p.__rq.push(q);
    if (q.action === 'route') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, timeSec: 900 }) });
    const v = q.vias || [];
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, order: q.action === 'optimize' ? v.map((_, i) => i) : undefined, stops: v.map((_, i) => ({ i, sec: 600 * (i + 1) })), endSec: 600 * (v.length + 1) }) });
  });
  await p.goto('file:///' + page, { waitUntil: 'domcontentloaded' });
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
    window.alert = () => {}; window.showToast = () => {}; window.__status = ''; window.showStatus = (t) => { window.__status = String(t); }; window.saveCarState = () => Promise.resolve(true); window.tmapLaunch = () => 'app';
    window.__geoCalls = 0; window.__geoMode = 'ok';
    try { Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (ok, no) => { window.__geoCalls++; if (window.__geoMode === 'ok') ok({ coords: { latitude: 37.47, longitude: 126.60, accuracy: 10 } }); else if (no) no({ code: 1 }); }, watchPosition: () => 1, clearWatch: () => {} }, configurable: true }); } catch (e) {}
    try { const ro = loadRetOff(); ro[routeOrderSlot()] = { day: todayStr() }; saveRetOffLocal(ro); } catch (e) {}   /* 회사로 끔 — 출발점·예정만 본다 */
    document.getElementById('drive-screen').style.display = 'flex'; renderDrive();
  }, { biz, role });
  return { ctx, p };
}
/* 한 번 누르고 — 보낸 출발점 · 첫 곳 예정 · 손셈 · 꼬리 · 까닭 글 */
async function press(p, prep) {
  p.__rq.length = 0;
  await p.evaluate((prep) => {
    _posMem = null; optimizedOrder = null; _etaPlan = null; etaPlanForget(); etaMap = {}; _srvEta = null;
    const sl = routeOrderSlot();
    const ro = loadRouteOrder(); delete ro[sl]; saveRouteOrderLocal(ro);
    const fx = loadRouteFix(); delete fx[sl]; saveRouteFixLocal(fx);
    if (prep.kind === 'order') { ro[sl] = ['4', '3', '2', '1']; saveRouteOrderLocal(ro); }
    if (prep.kind === 'fix') { fx[sl] = { first: '', last: '1' }; saveRouteFixLocal(fx); }
    window.__geoMode = prep.geo || 'ok'; window.__geoCalls = 0;
    if (prep.run) { _departAt = Date.now() - 600000; } else { _departAt = 0; }
    if (prep.done && !isStopCompleted(4)) { if (isDropLeg()) markDropoffDone(4); else if (isLogiBiz()) markDeliveryDone(4); else toggleStudent(members.findIndex((m) => m.id === 4)); }
    if (prep.srv) { _srvEta = { car: 'car1', at: Date.now(), reta: { 1: Date.now() + 7 * 60000, 2: Date.now() + 14 * 60000, 3: Date.now() + 21 * 60000 } }; }
    window.__t0 = Date.now();
  }, prep);
  await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(500);
  const rq = p.__rq.filter((q) => q.action !== 'route');
  const r = await p.evaluate(() => {
    const ord = (optimizedOrder || []).map((s) => String(s.id));
    const first = ord.find((id) => etaMap && etaMap[id]) || '';
    return { base: Number(_etaPlan && _etaPlan.base) || 0, t0: window.__t0, now: Date.now(), first, eta: (etaMap && etaMap[first]) || '', etaMap: JSON.stringify(etaMap || {}), tag: etaTagText(), fw: (_etaPlan && _etaPlan.fw) || '', head: (document.querySelector('.eta-from') || {}).textContent || '', geo: window.__geoCalls, firstSec: (_etaPlan && _etaPlan.sec && _etaPlan.sec[ord.find((id) => _etaPlan.sec[id] !== undefined)]) || 0, status: window.__status,
      hand: (function () { var o = (optimizedOrder || []).map((s) => String(s.id)).find((id) => _etaPlan && _etaPlan.sec && _etaPlan.sec[id] !== undefined); if (!o) return ''; var b = Number(_etaPlan.base) > 0 ? Number(_etaPlan.base) : Date.now(); return { id: o, hm: etaHM(b + _etaPlan.sec[o] * 1000) }; })() };
  });
  return { rq, r };
}
const near = (q, ll) => q && Math.abs(Number(q.sy) - ll[0]) < 1e-6 && Math.abs(Number(q.sx) - ll[1]) < 1e-6;
(async () => {
  let page = COS_ROOT + '/index.html';
  if (process.env.COS_RUN91Y_ALL_OLD) { fs.writeFileSync(OLD, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 })); page = OLD; console.log('대조: ' + REF + ' 판'); }
  const b = await chromium.launch();
  try {
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
      console.log('════ ' + biz);
      const t = biz.slice(0, 5) + ' ';
      {
        const { ctx, p } = await boot(b, page, biz, 'driver');
        /* 위치 거절 + 끝낸 곳 없음 → 업체 주소 · (계획) · 까닭 · 기준 = 지금 */
        {
          const { rq, r } = await press(p, { kind: 'opt', run: false, geo: 'deny' });
          say(near(rq[0], ORG) && r.tag === '(계획)', t + '★ 위치 거절 + 끝낸 곳 없음 → 업체 주소 · 「(계획)」', JSON.stringify(rq[0] && { sx: rq[0].sx, sy: rq[0].sy }) + ' ' + r.tag);
          say(/위치를 못 받아 업체 주소 기준/.test(r.fw) && /위치를 못 받아 업체 주소 기준/.test(r.head), t + '  까닭 글 「위치를 못 받아 업체 주소 기준」(머리줄 작게)', r.head);
          say(!!r.hand && r.hand.hm === (JSON.parse(r.etaMap)[r.hand.id] || '') && !/^23:(0|1)/.test(r.eta), t + '  예정 기준 = 지금(코스 출발 23:00 아님) · 손셈 같음', JSON.stringify(r.hand));
        }
        for (const [kind, run, label] of [['opt', false, '🔀 최적화(출발 전)'], ['order', false, '정한 순서(출발 전)'], ['fix', false, '앞끝 고정(출발 전)'], ['opt', true, '지금 기준(운행 중)']]) {
          const { rq, r } = await press(p, { kind, run, done: run });
          const q = rq[0];
          say(rq.length >= 1 && near(q, GPS) && q.sname === '지금 위치', t + '★ ' + label + ' — 출발점 = 기사 폰 위치 · 「지금 위치」', JSON.stringify(q && { a: q.action, sx: q.sx, sy: q.sy, sname: q.sname, n: rq.length }));
          say(r.base >= r.t0 && r.base <= r.now && r.tag === '', t + '  예정 기준 = 위치 받은 때 · 꼬리 0', JSON.stringify({ base: r.base - r.t0, tag: r.tag }));
          say(!!r.hand && r.hand.hm === (JSON.parse(r.etaMap)[r.hand.id] || ''), t + '  손셈(기준 + T맵 초) = 화면 예정 분까지', JSON.stringify(r.hand) + ' 화면 ' + (JSON.parse(r.etaMap)[r.hand && r.hand.id] || ''));
        }
        /* 위치 거절 + 끝낸 곳 있음 */
        {
          const { rq, r } = await press(p, { kind: 'opt', run: true, done: true, geo: 'deny' });
          const lastLL = [37.45 + 4 / 100, 126.70 + 4 / 100];
          say(near(rq[0], lastLL) && /마지막으로 끝낸 곳|곳4/.test(r.status + r.fw), t + '★ 위치 거절 + 끝낸 곳 → 출발점 = 끝낸 곳(곳4)', JSON.stringify(rq[0] && { sx: rq[0].sx, sy: rq[0].sy, sname: rq[0].sname }) + ' ' + r.status.slice(0, 40));
        }
        say(!p.__errs.length, t + '  오류 0', p.__errs.join('|'));
        await ctx.close();
      }
      {
        const { ctx, p } = await boot(b, page, biz, 'admin');
        const a1 = await press(p, { kind: 'opt', run: false });
        say(near(a1.rq[0], ORG) && a1.r.geo === 0 && /차 위치가 없어 업체 주소 기준/.test(a1.r.fw), t + '★ 관리자 · 공유 없음 → 업체 주소 · 관리자 GPS 0 · 「차 위치가 없어…」', JSON.stringify({ sx: a1.rq[0] && a1.rq[0].sx, geo: a1.r.geo, fw: a1.r.fw }));
        const a2 = await press(p, { kind: 'opt', run: true, srv: true });
        await p.evaluate(() => etaRecalc());
        const m2 = await p.evaluate(() => JSON.stringify(etaMap || {}));
        say(a2.rq.length === 0 && a2.r.geo === 0 && /"1":"\d\d:\d\d"/.test(m2), t + '★ 관리자 · 그 차 공유 중 → 티맵 0 · 서버 값(차 위치 기준)', JSON.stringify({ rq: a2.rq.length, geo: a2.r.geo, m: m2 }));
        say(!p.__errs.length, t + '  관리자 오류 0', p.__errs.join('|'));
        await ctx.close();
      }
    }
  } finally { await b.close(); try { fs.unlinkSync(OLD); } catch (e) {} }
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { try { fs.unlinkSync(OLD); } catch (e2) {} console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
