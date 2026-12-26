/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-V(v387) + ★ 90-V3(v388) 실제 크롬 — 도착 예정: 기준 = 마지막 사건(완료 시각 → 출발 알림 → 계획 출발) · 다음 곳이 지났을 때만 밀기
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
/* ★ 91-L(v407): 「늦으면 민다」(90-V·90-V3)를 지우고 운행 중 예정은 서버 한 벌이 됐다 → 이 묶음은 **그 셈이 살아 있던 마지막 판(v406)** 에 고정한다
   (CLAUDE.md 검사 묶음 규칙 — 그 회차의 약속은 그 커밋 글로 잰다 · 지금 판은 tests/eta91l.mjs·pw262/day91m.js 가 잰다). */
const PIN_REF = require('../thisref.js').thisRef(406) || 'HEAD';
const PIN_APP = require('path').join(require('os').tmpdir(), 'cos90v_v406_index.html');
require('fs').writeFileSync(PIN_APP, require('child_process').execSync('git show ' + PIN_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SEC = [22, 57, 84, 110, 130, 160].map((m) => m * 60);   /* 계획: 10:00 + 22·57·84·110·130·160분 */
async function boot(b, biz, clockISO) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.clock.install({ time: new Date(clockISO) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + PIN_APP.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof etaRecalc === 'function' && typeof etaTick === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, SEC }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    window._userBizType = biz; window._firstSyncOk = true;
    window.invMissMuted = () => true;   /* ★ 92-T: 택배 「송장번호가 없어요」 확인 창 = 「오늘은 다시 묻지 않기」 켬과 같게(이 묶음은 종전 완료 흐름을 잰다) */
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
  console.log('════ ① 계획 10:00 · 지금 16:23 · 완료 3 (학원 등원) — ★ 90-V3: 기준 = 마지막 완료 시각 · 다음 곳이 지났을 때만 밀기');
  {
    const { ctx, p } = await boot(b, 'academy', '2026-12-15T16:23:00+09:00');
    const e0 = await etas(p);
    say(e0 === JSON.stringify({ 1: '16:23', 2: '16:58', 3: '17:25', 4: '17:51', 5: '18:11', 6: '18:41' }), '  완료 0 · 출발 알림 없음 · 16:23 → 1번(10:22)이 지났으니 밀림 → 1 → 16:23 …', e0);
    await p.evaluate(() => { [1, 2, 3].forEach((i) => sendPickupDone(i)); });
    const e1 = await etas(p);
    say(e1 === JSON.stringify({ 4: '16:49', 5: '17:09', 6: '17:39' }), '★ 16:23 에 3번 완료 → 4 → 16:49 · 5 → 17:09 · 6 → 17:39 · 끝난 곳 0', e1);
    const past = await p.evaluate(() => Object.values(etaMap).filter((v) => v < '16:23').length);
    say(past === 0, '★ 화면에 지난 시각 0', past);
    await p.clock.runFor(17 * 60 * 1000);   /* 16:40 — 5분 다시 셈 세 번(16:28·16:33·16:38) */
    const e2 = await etas(p);
    say(e2 === e1, '★ 16:40 다시 셈 → 4 → 16:49 그대로(제때 운행은 밀리지 않음)', e2);
    await p.clock.runFor(4 * 60 * 1000);    /* 16:44 */
    const e3 = await etas(p), sent = await p.evaluate(() => window.__eta[window.__eta.length - 1]);
    say(e3 === e1 && JSON.parse(sent)['4'] === '16:49', '★ 16:44 — 서버로 보낸 값 4 → 16:49 그대로(90-P autoDue 가 4를 「곧」으로 셈 · 보고서 표)', sent);
    await p.clock.runFor(11 * 60 * 1000);   /* 16:55 · 4 미완료 — 마지막 5분 다시 셈은 16:53(페이지 연 16:23 부터 5분마다) */
    const e53 = await etas(p);
    say(e53 === JSON.stringify({ 4: '16:55', 5: '17:15', 6: '17:45' }), '  16:55 다시 셈(★ 91-B: 1분마다) → 4번이 지난 만큼 밀림(4 → 16:55 = 지금)', e53);
    const e4 = await p.evaluate(() => { etaRecalc(); return JSON.stringify(etaMap); });
    say(e4 === JSON.stringify({ 4: '16:55', 5: '17:15', 6: '17:45' }), '★ 16:55 · 4 미완료 → 다음 곳이 지났으니 6분 밀림(4 → 16:55 · 5 → 17:15 · 6 → 17:45)', e4);
    await ctx.close();
  }
  console.log('════ ② 늦은 운행(10:30 · 완료 0) · ③ 운행 전(09:30) · ④ 다른 요일 보기 · ⑤ 출발 알림 16:00');
  {
    const { ctx, p } = await boot(b, 'academy', '2026-12-15T10:30:00+09:00');
    const e = await etas(p);
    say(e === JSON.stringify({ 1: '10:30', 2: '11:05', 3: '11:32', 4: '11:58', 5: '12:18', 6: '12:48' }), '★ 10:30 · 1번(10:22)이 지났으니 8분 밀림', e);
    const arr = await p.evaluate(() => etaSummaryArr(courses[0]));
    say(arr === '13:08', '  위 「도착」(학원 코스 도착 13:00) + 밀린 8분', arr);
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
  {
    const { ctx, p } = await boot(b, 'academy', '2026-12-15T16:00:00+09:00');
    await p.evaluate(() => { _departAt = Date.now(); etaRecalc(); });
    await p.clock.runFor(10 * 60 * 1000);   /* 16:10 */
    const e = await etas(p);
    say(e === JSON.stringify({ 1: '16:22', 2: '16:57', 3: '17:24', 4: '17:50', 5: '18:10', 6: '18:40' }), '★ 16:00 출발 알림 · 완료 0 · 16:10 → 1 → 16:22 …(지금 기준 아님)', e);
    await ctx.close();
  }
  console.log('════ ⑥ 물류 — 11:00 출발 · 11:22 에 1 완료 · 11:05~11:30 다시 셈 여러 번 · ⑦ 서버로 보내는 값 · ⑧ 위 칸');
  {
    const { ctx, p } = await boot(b, 'logistics', '2026-12-15T11:00:00+09:00');
    await p.evaluate(() => { _departAt = Date.now(); etaRecalc(); });
    const before = await etas(p);
    await p.clock.runFor(22 * 60 * 1000);   /* 11:05·11:10·11:15·11:20 다시 셈 → 11:22 */
    const mid = await etas(p);
    say(mid === before && JSON.parse(mid)['1'] === '11:22', '  11:22 까지 다시 셈 네 번 — 값 그대로(1 → 11:22)', mid);
    await p.evaluate(() => sendDeliveryDone(1));
    const e1 = await etas(p);
    say(e1 === JSON.stringify({ 2: '11:57', 3: '12:24', 4: '12:50', 5: '13:10', 6: '13:40' }), '★ 11:22 에 1 완료 → 기준 = 완료 시각 · 남은 곳 유지(순서가 풀려도 같은 칸 계획)', e1);
    const n0 = await p.evaluate(() => window.__eta.length);
    await p.clock.runFor(8 * 60 * 1000);    /* 11:25·11:30 다시 셈 */
    const e2 = await etas(p), n1 = await p.evaluate(() => window.__eta.length);
    say(e2 === e1 && n1 === n0, '★ 11:23~11:30 다시 셈 → 남은 곳 값 바뀌지 않음 · ★ 91-B: 값이 같으면 서버로 안 보냄(+0)', e2 + ' · eta 보냄 +' + (n1 - n0));
    const dep = await p.evaluate(() => etaSummaryDep(courses[0]) + ' · ' + logiLastEta());
    say(dep === '11:00 · 13:40', '  위 「출발」 = 출발 알림 누른 때 · 「도착」 = 마지막 곳 예정', dep);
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
