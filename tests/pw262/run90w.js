/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-W(v398) 실제 크롬 — 다시 열면 이어 가기 · 끝 타이머 · ⚙ 「아직 동의 전」 · 약관 화면
   ① 들어온 뒤 resume check → 열려 있으면 창 「오늘 위치 공유를 이어 갈까요?」(390·360 넘침 0) ·
      [이어 가기] = resume go → 같은 runId·새 열쇠로 _live · watchPosition · 토스트 · [그만] = 로그인 stop(열쇠 없음) · 뒤로가기 = 그만 ·
      닫혀 있으면 창 0 · 위치 꺼진 업체는 묻지도 않음(요청 0) · 한 페이지 한 번 · go 가 consent 면 처음 출발처럼 동의 창
   ② 끝 타이머 — push 응답 expiresAt 이 늘면 다시 건다(옛 시각에 안 끝남) · 줄면 그대로
   ③ ⚙ 동의 상태 — none = 「아직 동의 전」(철회 단추·다시 동의 단추 0) · 철회 = 종전 · 도움말 「기사(기기)가 바뀌면…」
   ④ 약관 화면 — terms(이용권·부칙·종전 링크) · 보관본(안내 띠) · location-terms(10시간·4조 3항) · 오류 0 · 넘침 0
   ★ 바깥 요청 전부 차단 · liveApi·geolocation 가짜 · 실서버 0 */
const { chromium } = require('playwright');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 160))); };
async function boot(b, w, opt) {
  const ctx = await b.newContext({ viewport: { width: w || 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.clock.install({ time: new Date('2026-12-24T09:00:00+09:00') });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof liveResumeCheck === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate((o) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'academy'; window._firstSyncOk = true; window.LIVE_APP_ON = o.on !== false;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'academy', destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = [{ id: 'c1', name: 'A반', depart: '08:50', arrive: '10:00' }];
    members = [1, 2].map((i) => ({ id: i, name: 'm' + i, days: [todayDay()], courseId: 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 }));
    document.getElementById('drive-screen').style.display = 'flex';
    window.__calls = []; window.__toasts = []; window.__watch = 0; window.__confirm = [];
    window.showToast = function (t) { window.__toasts.push(String(t)); };
    window.confirm = function (t) { window.__confirm.push(String(t).slice(0, 12)); return false; };
    try { Object.defineProperty(navigator, 'geolocation', { value: { watchPosition: function () { window.__watch++; return 7; }, clearWatch: function () {} }, configurable: true }); } catch (e) {}
    window.__reply = o.reply || {};
    window.liveApi = async function (body, auth) {
      window.__calls.push(body.action + (body.op ? ':' + body.op : '') + (auth ? '+tok' : '') + (body.key ? '+key' : ''));
      const r = window.__reply[body.action + (body.op ? ':' + body.op : '')];
      return { code: 200, body: r || { ok: true } };
    };
  }, opt || {});
  return { ctx, p };
}
const modal = (p) => p.evaluate(() => { const m = document.getElementById('live-resume-modal'); return m ? { txt: m.textContent, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, btns: [...m.querySelectorAll('button')].map((x) => x.textContent.trim()).join('|') } : null; });
const OPEN = { ok: true, open: true, carId: 'car1', leg: 'pick', startedAt: Date.parse('2026-12-24T08:12:00+09:00') };
const GO = { ok: true, open: true, carId: 'car1', leg: 'pick', runId: 'RUN0', key: 'K'.repeat(32), expiresAt: Date.parse('2026-12-24T09:30:00+09:00'), every: 5000 };

(async () => {
  const b = await chromium.launch();
  console.log('════ ① 다시 열면 이어 가기');
  for (const w of [390, 360]) {
    const { ctx, p } = await boot(b, w, { reply: { 'resume:check': OPEN, 'resume:go': GO } });
    await p.evaluate(() => liveResumeCheck());
    const m = await modal(p);
    say(!!m && /오늘 위치 공유를 이어 갈까요\?/.test(m.txt) && /08:12에 시작한/.test(m.txt) && m.btns === '▶ 이어 가기|그만' && m.over <= 0, '★ ' + w + ' 열려 있으면 창 — 제목·시작 시각·단추 둘 · 넘침 0', m && m.btns);
    await p.evaluate(() => liveResumeGo()); await p.waitForTimeout(50);
    const r = await p.evaluate(() => ({ live: !!_live && _live.key === 'K'.repeat(32) && _live.runId === 'RUN0' && _live.leg === 'pick', calls: window.__calls.join(','), watch: window.__watch, toast: window.__toasts.join('|'), modal: !!document.getElementById('live-resume-modal') }));
    say(r.live && r.calls === 'resume:check+tok,resume:go+tok' && r.watch === 1 && /이어 가요/.test(r.toast) && !r.modal, '★ 이어 가기 → 같은 runId·새 열쇠로 위치 다시(동의 창 0)', JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 390, { reply: { 'resume:check': OPEN } });
    await p.evaluate(() => liveResumeCheck());
    await p.evaluate(() => closeLiveResume());
    const r = await p.evaluate(() => ({ calls: window.__calls.join(','), live: !!_live, modal: !!document.getElementById('live-resume-modal') }));
    say(r.calls === 'resume:check+tok,stop+tok' && !r.live && !r.modal, '★ 그만 → 로그인 stop(열쇠 없음) · 위치 0', r.calls);
    await p.evaluate(() => { _liveResume.asked = false; liveResumeCheck(); });
    await p.waitForTimeout(50);
    await p.evaluate(() => history.back()); await p.waitForTimeout(300);
    const bk = await p.evaluate(() => ({ modal: !!document.getElementById('live-resume-modal'), last: window.__calls[window.__calls.length - 1] }));
    say(!bk.modal && bk.last === 'stop+tok', '  뒤로가기 = 그만(창 닫힘 · stop)', JSON.stringify(bk));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 390, { reply: { 'resume:check': { ok: true, open: false } } });
    await p.evaluate(() => liveResumeCheck()); await p.evaluate(() => liveResumeCheck());
    const r = await p.evaluate(() => ({ calls: window.__calls.join(','), modal: !!document.getElementById('live-resume-modal') }));
    say(r.calls === 'resume:check+tok' && !r.modal, '  닫혀 있으면 창 0 · 한 페이지 한 번만 묻기', r.calls);
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 390, { on: false, reply: { 'resume:check': OPEN } });
    await p.evaluate(() => liveResumeCheck());
    const r = await p.evaluate(() => window.__calls.length);
    say(r === 0, '  위치 꺼진 업체 → 요청 0', r);
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 390, { reply: { 'resume:check': OPEN, 'resume:go': { ok: false, why: 'consent' }, start: { ok: false, why: 'consent' } } });
    await p.evaluate(() => liveResumeCheck());
    await p.evaluate(() => liveResumeGo()); await p.waitForTimeout(80);
    const r = await p.evaluate(() => ({ calls: window.__calls.join(','), confirm: window.__confirm.join('|') }));
    say(/resume:go\+tok,start\+tok/.test(r.calls) && /위치 공유 동의/.test(r.confirm), '★ 기기가 바뀌어 동의가 비면 → 처음 출발처럼 동의 창', JSON.stringify(r));
    await ctx.close();
  }
  console.log('════ ② 끝 타이머 다시 걸기');
  {
    const { ctx, p } = await boot(b, 390, { reply: { 'resume:check': OPEN, 'resume:go': GO } });
    await p.evaluate(() => { liveResumeCheck(); });
    await p.evaluate(() => liveResumeGo()); await p.waitForTimeout(50);
    await p.evaluate(() => { window.__stopped = []; const s0 = stopLive; window.stopLive = function (w) { window.__stopped.push(w); s0(w); }; });
    await p.evaluate(() => liveExpTake(_live, Date.parse('2026-12-24T10:30:00+09:00')));
    await p.evaluate(() => liveExpTake(_live, Date.parse('2026-12-24T09:10:00+09:00')));
    await p.clock.runFor(45 * 60 * 1000);
    const a = await p.evaluate(() => ({ live: !!_live, st: window.__stopped.join(',') }));
    say(a.live && a.st === '', '★ 09:45 — 늘린 끝(10:30) 전이라 그대로(옛 끝 09:30 에 안 끝남 · 줄인 값 무시)', JSON.stringify(a));
    await p.clock.runFor(50 * 60 * 1000);
    const c = await p.evaluate(() => ({ live: !!_live, st: window.__stopped.join(',') }));
    say(!c.live && c.st === 'time', '  10:35 — 늘린 끝에 끝남(time)', JSON.stringify(c));
    say(!p.__errs.length, '  페이지 오류 0', p.__errs.join('|'));
    await ctx.close();
  }
  console.log('════ ③ ⚙ 동의 상태');
  for (const [lab, rep, want] of [['처음(none)', { ok: true, consent: false, none: true }, 'none'], ['철회', { ok: true, consent: false, none: false }, 'off'], ['동의함', { ok: true, consent: true, none: false }, 'on']]) {
    const { ctx, p } = await boot(b, 390, { reply: { 'consent:get': rep } });
    await p.evaluate(() => openDrvSet()); await p.waitForTimeout(80);
    const r = await p.evaluate(() => { const m = document.getElementById('drv-set-body'); return { t: m.textContent, btns: [...m.querySelectorAll('button')].map((x) => x.textContent.trim()).join('|') }; });
    const ok = want === 'none' ? (/아직 동의 전 — 다음 출발 알림 때 여쭤요/.test(r.t) && !/철회함/.test(r.t) && !/동의/.test(r.btns))
      : want === 'off' ? (/철회함/.test(r.t) && /위치 공유에 다시 동의/.test(r.btns)) : (/동의함/.test(r.t) && /위치 동의 철회/.test(r.btns));
    say(ok && /기사\(기기\)가 바뀌면 다음 운행 때 위치 동의를 다시 받아요/.test(r.t), (want === 'none' ? '★ ' : '  ') + lab + ' — 글·단추 · 도움말 한 줄', r.btns || '(단추 0)');
    await ctx.close();
  }
  console.log('════ ④ 약관 화면');
  for (const [f, re] of [['terms.html', /제6조 \(이용권 및 요금\)[\s\S]*자동 결제\(정기 결제\)는 없습니다[\s\S]*2027년 1월 16일부터 시행/], ['terms_20261104.html', /종전 이용약관[\s\S]*30일간 체험 기간/],
    ['location-terms.html', /위치가 30분 넘게 오지 않을 때 · 시작 후 10시간[\s\S]*운행하는 기사\(기기\)가 바뀌면 다시 동의를 받습니다[\s\S]*시행일: 2026년 12월 24일/], ['location-terms_20261215.html', /종전 위치기반서비스 이용약관[\s\S]*시작 후 2시간/],
    ['privacy.html', /위치가 30분 넘게 오지 않을 때[\s\S]*시행일: 2026년 12월 24일/]]) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 800 } }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(String(e.message)));
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto('file:///' + COS_ROOT + '/' + f, { waitUntil: 'load' });
    const r = await p.evaluate(() => ({ t: document.body.innerText, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, ni: !!document.querySelector('meta[name="robots"][content="noindex"]') }));
    say(re.test(r.t) && r.over <= 0 && !errs.length && (/_2026/.test(f) ? r.ni : !r.ni), '  ' + f.padEnd(30) + ' 글 · 넘침 0 · 오류 0' + (/_2026/.test(f) ? ' · noindex' : ''), r.over);
    await ctx.close();
  }
  await b.close();
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
