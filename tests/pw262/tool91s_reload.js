/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-S 덧붙임 — **측정 도구**(돌림판 밖): 「도착 예정 셈」·「출발 알림」을 누르면 새로고침되는가(웹 · 크롬 안드로이드 흉내)
   8eacbf3 앱을 그대로 띄우고(T맵 열기·위치 요청 진짜 길 그대로 · 바깥 요청만 가짜) 누를 때마다 페이지 이동(framenavigated)·새 문서(load)·주소를 센다
   ★ 실제 티맵·발송 0 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
const REF = process.env.COS_REF || '8eacbf3';
const ORG = [37.4205124958959, 126.6788953669];
const STOPS = [['(주) 트라고', 37.4561, 126.7021], ['컬리 평택센터', 37.0123, 127.0567], ['컬리 김포물류센터', 37.6312, 126.6098], ['새마유통', ORG[0], ORG[1]], ['스마트상사', 37.4012, 126.7333], ['끝 곳', 37.4396186745083, 126.61695212921977]];
(async () => {
  const file = COS_ROOT + '/_tool91s_r_' + REF + '.html';
  fs.writeFileSync(file, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 }));
  const b = await chromium.launch();
  const out = [];
  try {
    for (const tmapOk of [true, false]) for (const tmFail of [true, false]) {
      const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul', permissions: ['geolocation'], geolocation: { latitude: ORG[0], longitude: ORG[1] } }));
      const p = await ctx.newPage(); const nav = []; let loads = 0; const errs = [];
      p.on('framenavigated', (f) => { if (f === p.mainFrame()) nav.push(f.url().slice(0, 90)); });
      p.on('load', () => { loads++; });
      p.on('pageerror', (e) => errs.push(String(e && e.message).slice(0, 100)));
      await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
      await p.route('https://cosroad.vercel.app/api/**', (r) => {
        const u = r.request().url(); const q = JSON.parse(r.request().postData() || '{}');
        let body = { ok: true };
        if (/rc-quick/.test(u)) body = tmFail ? { ok: false, message: 'T맵 오류 (400) 1100' } : { ok: true, order: (q.vias || []).map((_, i) => i), stops: (q.vias || []).map((_, i) => ({ i, sec: 600 * (i + 1) })), endSec: 600 * ((q.vias || []).length + 1), timeSec: 900 };
        if (/api\/live/.test(u)) body = q.action === 'start' ? { ok: true, key: 'k'.repeat(32), runId: 'r1', expiresAt: Date.now() + 1800000, every: 5000 } : (q.action === 'consent' ? { ok: true, state: 'on' } : { ok: true });
        if (/send-alimtalk/.test(u)) body = { ok: true, sent: (q.ids || []).length, live: (q.ids || []).length };
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      });
      await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => typeof optimizeRoute === 'function', {}, { timeout: 25000 });
      await p.evaluate(({ ORG, STOPS, tmapOk }) => {
        const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
        document.getElementById('main-app').style.display = 'block';
        window._userBizType = 'logistics'; window._firstSyncOk = true; window._driverOrg = 'logistics_test';
        orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'logistics', destLat: ORG[0], destLon: ORG[1], destName: '프리존', name: '시험' });
        currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
        window._auth = { currentUser: { uid: 'drv_logistics_test_car1', isAnonymous: false, getIdToken: async () => 'DRV' } };
        currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay(); driveLeg = 'pickup';
        cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = [];
        const D = todayDay();
        members = STOPS.map((s, i) => ({ id: i + 1, name: s[0], days: [D], courseId: '', carId: 'car1', phone: '010-1111-00' + String(i + 1).padStart(2, '0'), on: true, offOn: true, location: 'L' + (i + 1), lat: s[1], lon: s[2] }));
        const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, '[]');
        window.alert = () => {}; window.saveCarState = () => Promise.resolve(true);
        /* T맵이 깔린 폰 흉내: intent 주소로 가면 페이지가 숨겨졌다 돌아온 것처럼(실제 이동은 막음) · 안 깔림: 브라우저가 플레이 스토어로 이동하는 것처럼 주소만 남김 */
        window.__tm = []; const real = window.tmapNavigate; window.tmapNavigate = function (h) { window.__tm.push(String(h).slice(0, 60)); if (!tmapOk) { try { real(h); } catch (e) {} } };
        document.getElementById('drive-screen').style.display = 'flex'; document.getElementById('bottom-action').style.display = 'flex'; renderDrive();
      }, { ORG, STOPS, tmapOk });
      const n0 = nav.length, l0 = loads;
      await p.click('#optimize-btn').catch(() => {}); await p.waitForTimeout(2500);
      const afterOpt = { nav: nav.slice(n0), loads: loads - l0, url: p.url().slice(0, 60) };
      const n1 = nav.length, l1 = loads;
      await p.evaluate(() => { _departAt = 0; });
      await p.click('#share-btn').catch(() => {}); await p.waitForTimeout(300);
      const btn = await p.$('#share-modal button[onclick*="sendDepartNotify"]'); if (btn) { await btn.click().catch(() => {}); await p.waitForTimeout(300); const ok = await p.$('#confirm-ok-btn'); if (ok && await ok.isVisible()) await ok.click().catch(() => {}); }
      await p.waitForTimeout(3500);
      const tm = await p.evaluate(() => (window.__tm || []).slice()).catch(() => ['(페이지가 바뀜)']);
      out.push('━━ T맵 ' + (tmapOk ? '깔림' : '안 깔림(인텐트 → 브라우저가 처리)') + ' · 셈 ' + (tmFail ? '거절(1100)' : '성공'));
      out.push('   🔀 누름  → 페이지 이동 ' + afterOpt.nav.length + ' · 새 문서 ' + afterOpt.loads + ' ' + JSON.stringify(afterOpt.nav));
      out.push('   출발 알림 → 페이지 이동 ' + (nav.length - n1) + ' · 새 문서 ' + (loads - l1) + ' ' + JSON.stringify(nav.slice(n1)) + ' · T맵 열기 ' + JSON.stringify(tm) + ' · 지금 주소 ' + p.url().slice(0, 70));
      if (errs.length) out.push('   페이지 오류: ' + errs.join(' | '));
      await ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(file); } catch (e) {} }
  console.log(out.join('\n'));
})().catch((e) => { console.error(e); process.exit(1); });
