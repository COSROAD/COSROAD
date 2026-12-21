/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-H(v403) 실제 크롬 — 올리기 전 마무리
   ① 홈 공고 띠 — 12-17: 위치·이용약관 둘 · 펼침 · ✕ 그날만 · 12-24: 이용약관만 · 01-16: 0 · 360·390·1280 넘침 0 · 홈 글 = 앱 글(한 벌)
   ② 앱 — 관리자 현황 맨 위 한 줄(둘) · 기사 운행 화면 한 줄(위치만) · 누르면 창(BACK) · 시행일 지나면 0 · 둘러보기 0
   ③ 이용약관 부칙 ①②③ · 신청 화면 동의 링크 = terms.html
   ④ 출발 알림 차례 늘 — 순서를 안 정해도 start·eta 에 카드 차례(오늘 뺀 곳 빼고) · 정했으면 그 차례
   ⑤ 「나중에」 하루 한 번 — 그날 다시 로그인하면 창 0 · 다음 날 다시 · 로그아웃이 칸을 지움
   ★ 바깥 요청 0 · COS_SHOT 이 있으면 캡처 */
const { chromium } = require('playwright');
const fs = require('fs');
const SHOT = process.env.COS_SHOT || '';
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 160))); };
async function home(b, w, iso) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 } }); const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e.message)));
  await p.clock.install({ time: new Date(iso) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/home.html', { waitUntil: 'load' });
  return { ctx, p };
}
const band = (p) => p.evaluate(() => { const b = document.getElementById('legal-band'); return { vis: !!b && !b.hidden, head: (document.getElementById('legal-band-more') || {}).textContent || '', body: (document.getElementById('legal-band-body') || {}).textContent || '', over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
async function app(b, iso, opt) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e.message).slice(0, 160)));
  await p.clock.install({ time: new Date(iso) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof legalNoticeLine === 'function' && typeof liveRunOrder === 'function', {}, { timeout: 25000 });
  await p.evaluate((o) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = o.biz || 'logistics'; window._firstSyncOk = true; window.LIVE_APP_ON = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: o.biz || 'logistics', destLat: 37.44, destLon: 126.65, name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1'; currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = [];
    members = [1, 2, 3].map((i) => ({ id: i, name: 'm' + i, days: [todayDay()], courseId: '', carId: 'car1', phone: '010-1111-000' + i, on: i !== 2, offOn: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 }));
    const og = getFbOrgId(); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + og, '[]');
    document.getElementById('drive-screen').style.display = 'flex';
  }, opt || {});
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch();
  const H = fs.readFileSync(COS_ROOT + '/home.html', 'utf8'), A = fs.readFileSync(COS_ROOT + '/index.html', 'utf8');
  const lit = (s) => { const i = s.indexOf('var LEGAL_NOTICES = ['); return s.slice(i, s.indexOf('];', i) + 2).replace(/\s+/g, ' '); };
  console.log('════ ① 홈 공고 띠');
  say(lit(H) === lit(A) && lit(A).length > 500, '★ 홈 글 = 앱 글(LEGAL_NOTICES 한 벌 · 바이트)', lit(A).length);
  for (const w of [360, 390, 1280]) {
    const { ctx, p } = await home(b, w, '2026-12-17T16:00:00+09:00');
    const r = await band(p);
    say(r.vis && /위치기반서비스 이용약관 (?:2026년 12월 24일|____년 __월 __일|2026년 12월 28일|2026년 12월 29일) 시행 · 이용약관 2027년 1월 16일 시행/.test(r.head) && r.over <= 0 && !p.__errs.length, '★ ' + w + ' 12-17 — 띠 둘(위치·이용약관) · 넘침 0', r.head);
    if (SHOT) await p.screenshot({ path: SHOT + '/h_home_' + w + '.png', clip: { x: 0, y: 0, width: w, height: 260 } });
    if (w === 390) {
      await p.click('#legal-band-more');
      const r2 = await band(p);
      say(/그날 첫 거래처 출발부터 마지막 거래처 완료|그 구간 30분 동안/.test(r2.body) && /2026년 12월 17일 이후 새로 이용 신청하는 업체/.test(r2.body) && /저절로 이어집니다/.test(r2.body) && /처음 로그인할 때 한 번/.test(r2.body), '  펼침 — 덧붙임 2 기준 글 · 새 신청 한 줄', '');
      if (SHOT) await p.screenshot({ path: SHOT + '/h_home_390_open.png', fullPage: false });
      await p.click('#legal-band-x');
      await p.reload({ waitUntil: 'load' });
      say(!(await band(p)).vis, '  ✕ → 그날 다시 안 뜸(새로고침)', '');
    }
    await ctx.close();
  }
  {
    const { ctx, p } = await home(b, 390, '2026-12-29T09:00:00+09:00'); const r = await band(p);
    say(r.vis && !/위치기반서비스/.test(r.head) && /이용약관/.test(r.head), '★ 12-29(91-R 시행일) — 위치 공고 내림 · 이용약관만', r.head); await ctx.close();
  }
  {
    const { ctx, p } = await home(b, 390, '2027-01-16T09:00:00+09:00'); const r = await band(p);
    say(!r.vis, '★ 01-16 — 띠 0', ''); await ctx.close();
  }
  console.log('════ ② 앱 공고 한 줄');
  {
    const { ctx, p } = await app(b, '2026-12-17T16:00:00+09:00');
    const r = await p.evaluate(() => ({ adm: legalNoticeLine('admin'), drv: legalNoticeLine('driver') }));
    say(/위치기반서비스 이용약관 (?:2026년 12월 24일|____년 __월 __일|2026년 12월 28일|2026년 12월 29일) 시행 · 이용약관 2027년 1월 16일 시행/.test(r.adm) && /위치기반서비스 이용약관/.test(r.drv) && !/이용약관 2027/.test(r.drv.replace(/<[^>]+>/g, '')), '★ 관리자 둘 · 기사는 위치만', r.drv.replace(/<[^>]+>/g, ''));
    await p.evaluate(() => { renderDrive(); });
    const line = await p.evaluate(() => !!document.getElementById('legal-line'));
    say(line, '  기사 운행 화면 맨 위에 한 줄', '');
    if (SHOT) await p.screenshot({ path: SHOT + '/h_app_driver_390.png', clip: { x: 0, y: 0, width: 390, height: 300 } });
    await p.evaluate(() => openLegalNotice('admin')); await p.waitForTimeout(400);   /* 창이 history 에 한 칸 넣을 시간(뒤로가기 시험 · 동시 부하 때 흔들림) */
    const m = await p.evaluate(() => (document.getElementById('legal-notice-modal') || {}).textContent || '');
    say(/위치기반서비스 이용약관 변경 안내/.test(m) && /이용약관 변경 안내\] 2027년 1월 16일/.test(m) && /약관 전문 보기/.test(m), '  누르면 창 — 둘 다 전문', '');
    if (SHOT) await p.screenshot({ path: SHOT + '/h_app_modal_390.png' });
    await p.evaluate(() => history.back()); await p.waitForTimeout(300);
    say(!(await p.evaluate(() => !!document.getElementById('legal-notice-modal'))), '  뒤로가기 = 닫기(BACK_PANEL_IDS)', '');
    say(!p.__errs.length, '  오류 0', p.__errs.join('|'));
    await ctx.close();
  }
  {
    const { ctx, p } = await app(b, '2026-12-29T09:00:00+09:00');
    const r = await p.evaluate(() => ({ adm: legalNoticeLine('admin'), drv: legalNoticeLine('driver') }));
    say(r.drv === '' && /이용약관/.test(r.adm), '★ 12-29(91-R 시행일) — 기사 0 · 관리자 이용약관만', ''); await ctx.close();
  }
  console.log('════ ③ 이용약관 부칙');
  {
    const T = fs.readFileSync(COS_ROOT + '/terms.html', 'utf8');
    say(/1\. 이 약관은 2027년 1월 16일부터 시행합니다/.test(T) && /2\. 다만 <b>2026년 12월 17일 이후 새로 이용 신청하는 이용기관<\/b>에는 신청할 때부터 이 약관을 적용합니다/.test(T) && /3\. 2026년 12월 17일 전에 승인된 이용기관은 시행일 전까지 <a href="terms_20261104\.html">종전 약관/.test(T), '★ 부칙 ①②③', '');
    say(/<a href="terms\.html" target="_blank"[^>]*>이용약관<\/a> 및 <a href="privacy\.html"/.test(A), '  이용 신청 화면 동의 줄 = terms.html(새 약관)', '');
  }
  console.log('════ ④ 출발 알림 차례 늘');
  {
    const { ctx, p } = await app(b, '2026-12-17T16:00:00+09:00');
    const r = await p.evaluate(async () => {
      optimizedOrder = null; const calls = []; window.liveApi = async function (body) { calls.push(body); return { code: 200, body: { ok: false, why: 'off' } }; };
      const a = liveOrderIds(); await liveStart('depart'); return { routeIds: a, start: calls[0] && calls[0].order };
    });
    say(r.routeIds.length === 0 && JSON.stringify(r.start) === '["1","3"]', '★ 순서 안 정함 → start order = 카드 차례(오늘 뺀 2 빼고)', JSON.stringify(r));
    const r2 = await p.evaluate(() => { optimizedOrder = [3, 1].map((id) => legView(members.find((m) => m.id === id))); return liveRunOrder(); });
    say(JSON.stringify(r2) === '["3","1"]', '  정한(최적화) 차례가 있으면 그 차례', JSON.stringify(r2));
    await ctx.close();
  }
  console.log('════ ⑤ 「나중에」 하루 한 번');
  {
    const { ctx, p } = await app(b, '2026-12-17T16:00:00+09:00');
    const r = await p.evaluate(async () => {
      window.liveApi = async function (body) { return { code: 200, body: body.action === 'consent' ? { ok: true, consent: false, none: true } : { ok: true, open: false } }; };
      const seen = [];
      const run = async () => { _lcm.asked = false; _lcm.st = null; const pr = liveConsentLogin(); await new Promise((x) => setTimeout(x, 80)); seen.push(!!document.getElementById('live-consent-modal')); closeLiveConsent(); await pr; };
      await run(); await run();
      const k = localStorage.getItem('cos_lcm_later_' + getFbOrgId());
      localStorage.setItem('cos_lcm_later_' + getFbOrgId(), '2026-12-16'); await run();
      return { seen: seen, k: k };
    });
    say(r.seen.join(',') === 'true,false,true' && r.k === '2026-12-17', '★ 나중에 → 그날 두 번째 로그인 창 0 · 다른 날이면 다시', JSON.stringify(r));
    const lo = await p.evaluate(() => { localStorage.setItem('cos_lcm_later_' + getFbOrgId(), '2026-12-17'); try { logout(); } catch (e) {} return localStorage.getItem('cos_lcm_later_' + getFbOrgId()); });
    say(lo === null, '  로그아웃이 그 칸을 지움', String(lo));
    await ctx.close();
  }
  await b.close();
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
