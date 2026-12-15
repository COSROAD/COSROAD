/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-V(v387) 실제 크롬 — 도착 예정을 「지금」 기준으로
   계획 10:00 출발 · 곳 여섯(10:22·10:57·11:24·11:50·12:10·12:40 꼴) · 시계를 못 박아 잰다:
   ① 지금 16:23 · 완료 3 → 남은 곳 = 16:23 + (그 곳 − 3번째 곳) · 지난 시각 0 · 끝난 곳 예정 0
   ② 30분 늦은 운행(10:30 · 완료 0) → 계획 + 30분 · ③ 운행 전(09:30) → 계획 그대로 · ④ 다른 요일 보기 → 계획 그대로
   ⑤ 완료 뒤에도 예정 유지(순서가 풀려도 같은 칸 계획) · ⑥ 5분마다 다시 셈(멈춰 있으면 밀림) · ⑦ 서버로 보내는 값(liveEta)에 지난 시각 0
   ⑧ 위 숫자 칸 — 출발 = 출발 알림 누른 때 · 도착(학원) = 코스 도착 + 밀린 만큼 · 물류 = 마지막 곳 예정
   ★ 바깥 호출 0 · sendMsgApi·liveApi 가짜 */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 160))); };
const SEC = [22, 57, 84, 110, 130, 160].map((m) => m * 60);   /* 계획: 10:00 + 22·57·84·110·130·160분 */
async function boot(b, biz, clockISO) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.clock.install({ time: new Date(clockISO) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof etaRecalc === 'function' && typeof etaTick === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, SEC }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    window._userBizType = biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = [{ id: 'c1', name: 'A반', depart: '10:00', arrive: '13:00' }];
    const D = todayDay(), co = (biz === 'logistics' || biz === 'delivery') ? '' : 'c1';
    members = [1, 2, 3, 4, 5, 6].map((i) => ({ id: i, name: 'm' + i, days: [D], courseId: co, carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 1000, lon: 126.70 + i / 1000 }));
    window.__eta = []; window.__toasts = [];
    window.liveApi = async function (body) { if (body.action === 'eta') window.__eta.push(JSON.stringify(body.eta)); return { code: 200, body: { ok: true } }; };
    window._live = { org: 'x', carId: 'car1', key: 'k' };
    window.sendMsgApi = async function () { return { ok: true, code: 0 }; };
    window.showToast = function (t) { window.__toasts.push(String(t)); }; window.alert = function () {}; window.confirm = function () { return false; };
    window.departChainNext = function () {}; window.saveCarState = function () { return Promise.resolve(true); };
    window.__rd = window.renderDrive; window.renderDrive = function () {}; window.openTmap = function () {};
    try { ['tkd_delivery_done_', 'tkd_dropoff_done_', 'tkd_pick_at_'].forEach((k) => localStorage.removeItem(k + getFbOrgId())); } catch (e) {}
    /* 계획 — 최적화 응답 꼴 그대로 넣는다(etaPlanFromOptimize · 앞 곳마다 승하차 60초가 더해진다 → 그만큼 뺀 초로 넣음) */
    const mids = members.slice(0, 5).map(legView), far = legView(members[5]);
    optimizedOrder = mids.concat([far]);
    etaPlanFromOptimize({ stops: mids.map((s, i) => ({ i, sec: SEC[i] - i * 60 })), endSec: SEC[5] - 5 * 60 }, mids, far);
    etaRecalc();
  }, { biz, SEC });
  return { ctx, p };
}
const etas = (p) => p.evaluate(() => JSON.stringify(etaMap));

(async () => {
  const b = await chromium.launch();
  console.log('════ ① 계획 10:00 · 지금 16:23 · 완료 3 (학원 등원)');
  {
    const { ctx, p } = await boot(b, 'academy', '2026-12-15T16:23:00+09:00');
    const e0 = await etas(p);
    say(e0 === JSON.stringify({ 1: '16:45', 2: '17:20', 3: '17:47', 4: '18:13', 5: '18:33', 6: '19:03' }), '  완료 0 · 지금 16:23 → 지금 + 계획 초(지난 시각 0)', e0);
    await p.evaluate(() => { [1, 2, 3].forEach((i) => sendPickupDone(i)); });
    const e1 = await etas(p);
    say(e1 === JSON.stringify({ 4: '16:49', 5: '17:09', 6: '17:39' }), '★ 완료 3 → 남은 곳 = 16:23 + (그 곳 − 3번째 곳) · 끝난 곳 0', e1);
    const past = await p.evaluate(() => Object.values(etaMap).filter((v) => v < '16:23').length);
    say(past === 0, '★ 화면에 지난 시각 0', past);
    await ctx.close();
  }
  console.log('════ ② 30분 늦은 운행(10:30 · 완료 0) · ③ 운행 전(09:30) · ④ 다른 요일 보기');
  {
    const { ctx, p } = await boot(b, 'academy', '2026-12-15T10:30:00+09:00');
    const e = await etas(p);
    say(e === JSON.stringify({ 1: '10:52', 2: '11:27', 3: '11:54', 4: '12:20', 5: '12:40', 6: '13:10' }), '★ 30분 늦음 → 계획 + 30분으로 밀림', e);
    const arr = await p.evaluate(() => etaSummaryArr(courses[0]));
    say(arr === '13:30', '  위 「도착」(학원 코스 도착 13:00) + 밀린 30분', arr);
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 'academy', '2026-12-15T09:30:00+09:00');
    const e = await etas(p);
    say(e === JSON.stringify({ 1: '10:22', 2: '10:57', 3: '11:24', 4: '11:50', 5: '12:10', 6: '12:40' }), '★ 운행 전(지금 < 계획) → 계획 그대로(종전)', e);
    const dep = await p.evaluate(() => etaSummaryDep(courses[0]) + '/' + etaSummaryArr(courses[0]));
    say(dep === '10:00/13:00', '  위 숫자 칸 = 코스 출발·도착 그대로', dep);
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 'academy', '2026-12-15T16:23:00+09:00');
    const e = await p.evaluate(() => { currentDay = ['일','월','화','수','목','금','토'][(new Date().getDay() + 1) % 7]; _etaPlan.slot = etaSlotNow(); etaRecalc(); return JSON.stringify(etaMap); });
    say(e === JSON.stringify({ 1: '10:22', 2: '10:57', 3: '11:24', 4: '11:50', 5: '12:10', 6: '12:40' }), '★ 다른 요일 보기 → 계획 그대로(종전)', e);
    await ctx.close();
  }
  console.log('════ ⑤ 완료 뒤 유지 · ⑥ 5분마다 · ⑦ 서버로 보내는 값 · ⑧ 출발 칸 (물류)');
  {
    const { ctx, p } = await boot(b, 'logistics', '2026-12-15T11:00:00+09:00');
    await p.evaluate(() => { _departAt = Date.now(); etaRecalc(); sendDeliveryDone(1); });
    const e1 = await etas(p);
    say(e1 === JSON.stringify({ 2: '11:35', 3: '12:02', 4: '12:28', 5: '12:48', 6: '13:18' }), '★ 완료 뒤에도 남은 곳 예정 유지(순서가 풀려도 같은 칸 계획)', e1);
    const dep = await p.evaluate(() => etaSummaryDep(courses[0]) + ' · ' + logiLastEta());
    say(dep === '11:00 · 13:18', '  위 「출발」 = 출발 알림 누른 때 · 「도착」 = 마지막 곳 예정', dep);
    const n0 = await p.evaluate(() => window.__eta.length);
    await p.clock.runFor(6 * 60 * 1000);
    const e2 = await etas(p), n1 = await p.evaluate(() => window.__eta.length);
    say(e2 === JSON.stringify({ 2: '11:40', 3: '12:07', 4: '12:33', 5: '12:53', 6: '13:23' }) && n1 > n0, '★ 5분마다 다시 셈 — 6분 동안 멈춰 있으면 5분 때 한 번 다시 셈(11:05 기준으로 밀림) · 서버에도 보냄', e2 + ' · eta 보냄 +' + (n1 - n0));
    /* ⑦ 지난 값이 섞여도 보내지 않는다(받침) */
    const sent = await p.evaluate(() => { etaMap = { 2: '10:00', 3: '12:30' }; liveEta(); return window.__eta[window.__eta.length - 1]; });
    say(sent === JSON.stringify({ 3: '12:30' }), '★ liveEta — 지난 시각(10:00)은 빼고 보냄', sent);
    const all = await p.evaluate(() => window.__eta.slice(0, -1).map((x) => JSON.parse(x)).every((o) => Object.values(o).every((v) => v >= '11:00')));
    say(all, '  그 앞에 보낸 값 전부 지난 시각 0', all);
    say(p.__errs.length === 0, '  페이지 오류 0', p.__errs.join(' | '));
    await ctx.close();
  }
  console.log('════ 카드 「⏱ 도착예정」(진짜 renderDrive · 학원 하원 · 16:23 · 완료 2)');
  {
    const { ctx, p } = await boot(b, 'academy', '2026-12-15T16:23:00+09:00');
    const r = await p.evaluate(() => {
      driveLeg = 'dropoff'; members.forEach((m) => { m.dropLocation = m.location; m.dropLat = m.lat; m.dropLon = m.lon; });
      const mids = members.slice(0, 5).map(legView), far = legView(members[5]);
      optimizedOrder = mids.concat([far]);
      etaPlanFromOptimize({ stops: mids.map((s, i) => ({ i, sec: [22, 57, 84, 110, 130][i] * 60 - i * 60 })), endSec: 160 * 60 - 300 }, mids, far);
      sendDropoffDone(1); sendDropoffDone(2);
      const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
      document.getElementById('drive-screen').style.display = 'flex'; window.__rd();
      return [...document.querySelectorAll('.student-card')].map((c) => c.getAttribute('data-mid') + ':' + ((c.querySelector('.card-eta') || {}).textContent || '')).join(' | ');
    });
    say(/3:⏱ 16:50 도착예정/.test(r) && /6:⏱ 18:06 도착예정/.test(r) && !/1:⏱|2:⏱/.test(r), '★ 카드 — 남은 곳만 지금 기준(3 → 16:50 …) · 끝난 곳 0', r);
    await ctx.close();
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
