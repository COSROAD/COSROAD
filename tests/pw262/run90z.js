/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-Z(v399) 실제 크롬 — 기사 위치 동의 「로그인 때 한 번」 · 한 페이지 모달
   ① 새 기사 로그인(none) → 모달(제목·업체·차량 · 본문 = 동의 글 줄 그대로 · 약관 전문 펼침 · 단추 둘) — 360×640·390×844 × 글자 100·130% :
      한 화면 안(단추 보임) · 넘치면 본문만 스크롤 · 가로 넘침 0
   ② [동의하고 시작] → consent grant → 위치 허락 1회(값 버림) → 닫힘 → 이어 가기 확인(resume check) · 같은 기사 다시 = 창 0
   ③ [나중에]·뒤로 → 운행 화면 맨 위 「📍 위치 공유 동의 안 함 — [동의하기]」 → 누르면 같은 모달 → 동의 → 줄 사라짐
   ④ 철회한 사람(off) → 로그인 때 창 0 · 줄은 보임 ⑤ 출발 알림 받침(start consent) → 같은 모달 → 동의 → start consent:true
   ⑥ ⚙ 「위치 공유에 다시 동의」 → 같은 모달 ⑦ 관리자 차량 카드 「📍 위치 동의」 줄(동의 시각·철회함·아직 안 함) · 위치 꺼진 업체 줄 0
   ★ 바깥 요청 전부 차단 · liveApi·geolocation 가짜 · 실서버 0 · COS_SHOT 이 있으면 캡처 */
const { chromium } = require('playwright');
const SHOT = process.env.COS_SHOT || '';
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 160))); };
async function boot(b, w, h, opt) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.clock.install({ time: new Date('2026-12-24T09:00:00+09:00') });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof liveConsentLogin === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate((o) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = o.biz || 'academy'; window._firstSyncOk = true; window.LIVE_APP_ON = o.on !== false;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: o.biz || 'academy', destLat: 37.44, destLon: 126.65, destName: '본사', name: '가온학원' });
    currentMode = o.admin ? 'admin' : 'driver'; window._isDriverAcct = !o.admin; window._driverCarId = o.admin ? '' : 'car1';
    currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001' }];
    courses = [{ id: 'c1', name: 'A반', depart: '08:50', arrive: '10:00' }];
    members = [1, 2].map((i) => ({ id: i, name: 'm' + i, days: [todayDay()], courseId: 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 }));
    { const og = getFbOrgId(); localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars)); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_courses__' + og, JSON.stringify(courses)); }
    if (!o.admin) document.getElementById('drive-screen').style.display = 'flex';
    window.__calls = []; window.__toasts = []; window.__geo = 0; window.__watch = 0;
    window.showToast = function (t) { window.__toasts.push(String(t)); };
    window.confirm = function () { window.__calls.push('CONFIRM'); return true; };
    try { Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: function (ok) { window.__geo++; setTimeout(function () { ok({ coords: { latitude: 37.5, longitude: 127 } }); }, 10); }, watchPosition: function () { window.__watch++; return 7; }, clearWatch: function () {} }, configurable: true }); } catch (e) {}
    window.__reply = o.reply || {};
    window.liveApi = async function (body, auth) {
      window.__calls.push(body.action + (body.op ? ':' + body.op : '') + (body.consent ? '+consent' : ''));
      const k = body.action + (body.op ? ':' + body.op : '');
      let r = (body.consent && window.__reply[k + '+consent']) || window.__reply[k];
      return { code: 200, body: r || { ok: true } };
    };
    if (!o.admin) try { renderDrive(); } catch (e) {}
  }, opt || {});
  return { ctx, p };
}
const NONE = { ok: true, consent: false, none: true }, OFF = { ok: true, consent: false, none: false }, ON = { ok: true, consent: true, none: false };
const GRANT = { ok: true, consent: true };
const wait = (p, ms) => p.waitForTimeout(ms || 80);
const box = (p) => p.evaluate(() => {
  const m = document.getElementById('live-consent-modal'); if (!m) return null;
  const card = m.firstElementChild, body = document.getElementById('lcm-body');
  const btn = [...m.querySelectorAll('button')].filter((x) => /동의하고 시작|나중에/.test(x.textContent));
  const rc = card.getBoundingClientRect(), last = btn[btn.length - 1].getBoundingClientRect();
  return { t: m.textContent, vh: innerHeight, cardBottom: Math.round(rc.bottom), btnBottom: Math.round(last.bottom), bodyScroll: body.scrollHeight > body.clientHeight + 1,
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth, btns: btn.map((x) => x.textContent.trim()).join('|') };
});

(async () => {
  const b = await chromium.launch();
  console.log('════ ① 새 기사 로그인 → 한 페이지 모달(360×640 · 390×844 × 글자 100·130%)');
  for (const [w, h] of [[360, 640], [390, 844]]) {
    for (const zoom of [1, 1.3]) {
      const { ctx, p } = await boot(b, w, h, { reply: { 'consent:get': NONE, 'consent:grant': GRANT, 'resume:check': { ok: true, open: false } } });
      await p.evaluate(() => { liveConsentLogin(); });
      await wait(p, 150);
      if (zoom !== 1) await p.evaluate((z) => { const m = document.getElementById('live-consent-modal'); m.querySelectorAll('*').forEach((e) => { const fs = parseFloat(getComputedStyle(e).fontSize); e.style.fontSize = (fs * z) + 'px'; }); }, zoom);
      await wait(p, 50);
      const r = await box(p);
      const ok = !!r && /📍 위치 정보 수집·이용 동의/.test(r.t) && /가온학원 · 1호차 · 김기사/.test(r.t) && /목적: 운행 중 이 차의 위치/.test(r.t) && /그날 첫 거래처 출발부터 마지막 거래처 완료|그 구간 30분 동안/.test(r.t)   /* ★ 90-W 덧붙임 2 글(동의 글 한 벌을 그대로 보인다) · 91-O 보정 「그 구간 30분」 */
        && /약관 전문 보기/.test(r.t) && r.btns === '동의하고 시작|나중에' && r.btnBottom <= r.vh && r.cardBottom <= r.vh && r.over <= 0 && !/\[위치 공유 동의\]|동의할까요\?/.test(r.t);
      say(ok, (zoom === 1 ? '★ ' : '  ') + w + '×' + h + ' 글자 ' + Math.round(zoom * 100) + '% — 한 화면 · 단추 보임 · 본문만 스크롤(' + (r && r.bodyScroll ? '스크롤' : '안 넘침') + ')', r && JSON.stringify({ btnBottom: r.btnBottom, vh: r.vh, over: r.over }));
      if (SHOT && zoom === 1) await p.screenshot({ path: SHOT + '/z_modal_' + w + '.png' });
      if (w === 360 && zoom === 1) {
        await p.evaluate(() => liveConsentTerms()); await wait(p, 80);
        const tf = await p.evaluate(() => { const f = document.querySelector('#lcm-terms iframe'); return f ? f.getAttribute('src') : ''; });
        say(tf === 'location-terms.html', '  약관 전문 — 모달 안에서 펼침(새 창 0)', tf);
        await p.evaluate(() => liveConsentTerms());
        await p.evaluate(() => liveConsentAgree()); await wait(p, 200);
        const a = await p.evaluate(() => ({ calls: window.__calls.join(','), geo: window.__geo, modal: !!document.getElementById('live-consent-modal'), st: _lcm.st, head: (document.getElementById('live-head') || {}).textContent || '' }));
        say(a.calls === 'consent:get,consent:grant,resume:check' && a.geo === 1 && !a.modal && a.st === 'on' && !/동의 안 함/.test(a.head), '★ 동의하고 시작 → grant → 위치 허락 1회 → 닫힘 → 이어 가기 확인', JSON.stringify(a));
        await p.evaluate(() => { window.__reply['consent:get'] = { ok: true, consent: true, none: false }; _lcm.asked = false; liveConsentLogin(); }); await wait(p, 120);
        const a2 = await p.evaluate(() => ({ modal: !!document.getElementById('live-consent-modal'), calls: window.__calls.slice(3).join(',') }));
        say(!a2.modal, '  (서버가 동의함이라 하면) 다시 로그인해도 창 0', a2.calls);
      }
      await ctx.close();
    }
  }
  console.log('════ ② 같은 기사 다시 로그인 · ③ 나중에 → 「동의하기」');
  {
    const { ctx, p } = await boot(b, 390, 844, { reply: { 'consent:get': ON, 'resume:check': { ok: true, open: false } } });
    await p.evaluate(() => { liveConsentLogin(); }); await wait(p, 120);
    const r = await p.evaluate(() => ({ modal: !!document.getElementById('live-consent-modal'), calls: window.__calls.join(','), head: (document.getElementById('live-head') || {}).textContent || '' }));
    say(!r.modal && r.calls === 'consent:get,resume:check' && !/동의 안 함/.test(r.head), '★ 이미 동의한 기사 — 창 0 · 줄 0 · 이어 가기 확인만', r.calls);
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 360, 640, { reply: { 'consent:get': NONE, 'consent:grant': GRANT, 'resume:check': { ok: true, open: false } } });
    await p.evaluate(() => { liveConsentLogin(); }); await wait(p, 120);
    await p.evaluate(() => history.back()); await wait(p, 300);
    const r = await p.evaluate(() => ({ modal: !!document.getElementById('live-consent-modal'), head: (document.getElementById('live-head') || {}).textContent || '', calls: window.__calls.join(','), over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    say(!r.modal && /📍 위치 공유 동의 안 함/.test(r.head) && /동의하기/.test(r.head) && r.calls === 'consent:get,resume:check' && r.over <= 0, '★ 뒤로 = 나중에 → 로그인 그대로 · 맨 위 「동의 안 함 — 동의하기」', JSON.stringify(r));
    if (SHOT) await p.screenshot({ path: SHOT + '/z_head_360.png' });
    await p.evaluate(() => document.querySelector('#live-head button').click()); await wait(p, 120);
    const m = await p.evaluate(() => !!document.getElementById('live-consent-modal'));
    await p.evaluate(() => liveConsentAgree()); await wait(p, 200);
    const r2 = await p.evaluate(() => ({ head: (document.getElementById('live-head') || {}).textContent || '', calls: window.__calls.join(',') }));
    say(m && !/동의 안 함/.test(r2.head) && /consent:grant/.test(r2.calls), '  「동의하기」 → 같은 모달 → 동의 → 줄 사라짐', JSON.stringify(r2));
    await ctx.close();
  }
  console.log('════ ④ 철회한 사람 · ⑤ 출발 알림 받침 · ⑥ ⚙ 다시 동의');
  {
    const { ctx, p } = await boot(b, 390, 844, { reply: { 'consent:get': OFF, 'resume:check': { ok: true, open: false } } });
    await p.evaluate(() => { liveConsentLogin(); }); await wait(p, 120);
    const r = await p.evaluate(() => ({ modal: !!document.getElementById('live-consent-modal'), head: (document.getElementById('live-head') || {}).textContent || '' }));
    say(!r.modal && /동의 안 함/.test(r.head), '★ 철회한 사람 — 로그인 때 창 0(77-G3) · 「동의하기」 줄은 보임', JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 390, 844, { reply: { start: { ok: false, why: 'consent' }, 'start+consent': { ok: true, key: 'K'.repeat(32), runId: 'R1', expiresAt: Date.parse('2026-12-24T09:30:00+09:00') } } });
    const ok = await p.evaluate(async () => { const pr = liveStart('pick'); await new Promise((r) => setTimeout(r, 60)); const m = !!document.getElementById('live-consent-modal'); liveConsentAgree(); const v = await pr; return { m: m, v: v, calls: window.__calls.join(','), geo: window.__geo, live: !!_live }; });
    say(ok.m && ok.v === true && ok.calls === 'start,start+consent' && ok.geo === 1 && ok.live && !/CONFIRM/.test(ok.calls), '★ 출발 알림 받침 — confirm 아닌 같은 모달 → 위치 허락 → start consent:true', JSON.stringify(ok));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 390, 844, { reply: { 'consent:get': OFF, 'consent:grant': GRANT } });
    await p.evaluate(() => openDrvSet()); await wait(p, 120);
    await p.evaluate(() => { const bt = [...document.querySelectorAll('#drv-set-body button')].find((x) => /다시 동의/.test(x.textContent)); bt.click(); }); await wait(p, 120);
    const r = await p.evaluate(() => ({ m: !!document.getElementById('live-consent-modal'), set: !!document.getElementById('drv-set-modal'), confirm: window.__calls.indexOf('CONFIRM') >= 0 }));
    await p.evaluate(() => liveConsentAgree()); await wait(p, 200);
    const r2 = await p.evaluate(() => window.__calls.join(','));
    say(r.m && !r.set && !r.confirm && /consent:grant/.test(r2), '★ ⚙ 「위치 공유에 다시 동의」 → 같은 모달(confirm 0) → grant', r2);
    say(!p.__errs.length, '  페이지 오류 0', p.__errs.join('|'));
    await ctx.close();
  }
  console.log('════ ⑦ 관리자 차량 카드 — 위치 동의 줄');
  for (const [lab, d, re] of [['동의', { hasPin: true, consentAt: Date.parse('2026-12-24T08:12:00+09:00'), consentOff: false }, /📍 위치 동의: 동의 /], ['철회', { hasPin: true, consentAt: null, consentOff: true }, /📍 위치 동의: 철회함/], ['아직', { hasPin: true, consentAt: null, consentOff: false }, /📍 위치 동의: 아직 안 함/]]) {
    const { ctx, p } = await boot(b, 390, 844, { admin: true });
    const t = await p.evaluate((dd) => { _drvInfo = { car1: dd }; _drvInfoLoaded = true; _drvInfoErr = false; const c = cars[0]; try { return (typeof driverPinCardHtml === 'function') ? driverPinCardHtml(c) : ''; } catch (e) { return 'ERR ' + e.message; } }, d);
    const fn = await p.evaluate(() => { const s = document.documentElement.outerHTML; return !!s; });
    say(re.test(t.replace(/<[^>]+>/g, '')), '  ' + lab + ' — ' + (t ? '카드 글에 한 줄' : '(카드 함수 없음)'), t.replace(/<[^>]+>/g, '').match(/📍 위치 동의:[^—]{0,30}/) && t.replace(/<[^>]+>/g, '').match(/📍 위치 동의:[^—]{0,30}/)[0]);
    await ctx.close();
  }
  await b.close();
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
