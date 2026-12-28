/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-A(v392) 실제 크롬 — 운행 중 순서를 다시 정한 뒤 출발 알림(사장님 12-16 13:43 APK · 물류 (주)프리존 1호차)
   7곳 T·P·K·S·U·C·N × 업종 넷(물류 납품 · 택배 배송 · 학원 하원 · 공공 등원)
   ① 처음 순서로 출발 알림 → 첫 곳 ② 완료 둘 → 다음 곳 둘(90-M) ③ U 토글 끔(물류·택배 = 오늘 뺌) ④ 순서 다시(K S U C N)
   ⑤ 단추 다시 → **새 순서 첫 미완료 곳**(이미 받았으면 0 · 「이미 갔어요」 한 줄 · 2번 곳으로 넘어가지 않음)
   ⑥ 그 곳 완료 → 새 순서의 다음 곳 · 오늘 뺀 곳(U) 0 · 이미 받은 곳 다시 0
   ⑦ 받기 전에 순서를 바꾸면 → 새 1번이 받는다 ⑧ 카드 번호 1부터 빈틈 0(목록에만 있는 곳이 끼어도) — 발송은 가짜 sendMsgApi(실발송·실서버 0) */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 150))); };
const NM = { 1: 'T', 2: 'P', 3: 'K', 4: 'S', 5: 'U', 6: 'C', 7: 'N' };
async function boot(b, biz) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof sendDepartNotify === 'function' && typeof departChainNext === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, NM }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window.dlvPhotoOn = function () { return false; };   /* ★ 95-A: 이 묶음은 사진 끔(종전 완료 길) — 사진 켬 길은 run95a */ window._firstSyncOk = true; window.LIVE_APP_ON = true;
    window.invMissMuted = () => true;   /* ★ 92-T: 택배 「송장번호가 없어요」 확인 창 = 「오늘은 다시 묻지 않기」 켬과 같게(이 묶음은 종전 완료 흐름을 잰다) */
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = (biz === 'academy') ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }, { id: 'car2', name: '2호차', driver: '박', phone: '010-9000-0002' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: i, name: NM[i], days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-00' + String(i).padStart(2, '0'), on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(departChainKey()); localStorage.removeItem(routeOrderKey()); } catch (e) {}
    window.__calls = []; window.__alerts = []; window.__toasts = [];
    window.sendMsgApi = async function (api, body) { window.__calls.push((body.ids || []).map((x) => NM[x] || x).join('+')); return { ok: true, sent: (body.ids || []).length, already: 0, nophone: 0, failed: 0, skipped: 0, live: 0 }; };
    window.showToast = function (t) { window.__toasts.push(String(t)); };
    window.alert = function (t) { window.__alerts.push(String(t)); };
    window.__auto = []; window.liveStart = function () { return Promise.resolve(true); }; window.liveCan = function () { return false; };
    window.liveReroute = function () {}; window.liveAutoDep = function (ord, sent) { window.__auto.push((sent || []).length); };
    window.saveCarState = function () { return Promise.resolve(true); };
    window.sendKakaoAlimtalk = function () { return Promise.resolve(); }; window.sendDropoffNotify = function () {};
    window.tmapAfterDone = function () {};
    document.getElementById('drive-screen').style.display = 'flex';
    window.__done = async (id) => { if (biz === 'academy') sendDropoffDone(id); else if (lg) sendDeliveryDone(id); else toggleStudent(members.findIndex((m) => m.id === id)); await new Promise((r) => setTimeout(r, 80)); };
    window.__nums = () => { renderDrive(); return [...document.querySelectorAll('.student-card')].map((c) => (c.querySelector('.card-order') || {}).textContent + (c.querySelector('.card-name') || {}).textContent).join(' '); };
    window.__reorder = (ids) => { const ro = loadRouteOrder(); ro[routeOrderSlot()] = ids; saveRouteOrderLocal(ro); optimizedOrder = null; routeLastSet(); };
    optimizedOrder = [1, 2, 3, 4, 5, 6, 7].map((id) => legView(members.find((m) => m.id === id)));
  }, { biz, NM });
  return { ctx, p };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  for (const biz of ['logistics', 'delivery', 'academy', 'public']) {
    const lg = biz === 'logistics' || biz === 'delivery';
    const tag = biz.slice(0, 5) + ' ';
    console.log('════ ' + biz);
    {
      const { ctx, p } = await boot(b, biz);
      await p.evaluate(async () => { sendDepartNotify(true); await new Promise((r) => setTimeout(r, 150)); await window.__done(1); await window.__done(2); });
      let c = await p.evaluate(() => window.__calls.slice());
      /* 공공 등원은 토글 끔 = 태움(완료)이라 U 를 끄면 다음 곳이 한 번 더 간다(90-M 그대로) — 물류·택배만 「오늘 뺌」 */
      say(c.join(' | ') === 'T | P | K', tag + '  처음 순서: 출발 T → 완료 둘 → P·K (90-M 그대로)', c.join(' | '));
      if (lg) await p.evaluate(() => { const i = members.findIndex((m) => m.id === 5); toggleStudent(i); });
      await p.evaluate(() => window.__reorder(['3', '4', '5', '6', '7', '1', '2']));
      const n0 = (await p.evaluate(() => window.__calls.length));
      await p.evaluate(async () => { sendDepartNotify(true); await new Promise((r) => setTimeout(r, 150)); });
      const r = await p.evaluate(() => ({ calls: window.__calls.slice(), alert: window.__alerts.slice(-1)[0] || '', auto: window.__auto.length }));
      say(r.calls.length === n0, tag + '★ 순서 바꾼 뒤 단추 → 새 1번(K)이 이미 받음 → **새로 보냄 0**(2번 S 로 안 넘어감)', r.calls.slice(n0).join(' | ') || '(0)');
      say(/^📩 K에 이미 출발 알림이 갔어요\n/.test(r.alert), tag + '★ 「K에 이미 출발 알림이 갔어요」 한 줄', r.alert.split(NL)[0]);
      say(r.auto >= 1, tag + '  위치·자동(90-P) 이어 감(liveAutoDep 부름)', r.auto);
      await p.evaluate(() => window.__done(3));
      c = await p.evaluate(() => window.__calls.slice());
      say(c.slice(n0).join(' | ') === 'S', tag + '★ K 완료 → 새 순서의 다음 곳 S', c.slice(n0).join(' | '));
      await p.evaluate(() => window.__done(4));
      c = await p.evaluate(() => window.__calls.slice());
      const want = lg ? 'S | C' : 'S | U';
      say(c.slice(n0).join(' | ') === want, tag + (lg ? '★ S 완료 → 오늘 뺀 U 건너뛰고 C' : '  S 완료 → U(오늘 뺌 아님 · 그대로)'), c.slice(n0).join(' | '));
      const uniq = new Set(c); say(uniq.size === c.length, tag + '  한 곳에 두 번 0', c.join(' | '));
      const nums = await p.evaluate(() => window.__nums());
      const got = (nums.match(/\d+/g) || []).map(Number);
      say(got.every((v, i) => v === i + 1), tag + '★ 카드 번호 1부터 빈틈 0', nums);
      say(p.__errs.length === 0, tag + '  페이지 오류 0', p.__errs.join(' | '));
      await ctx.close();
    }
    {
      /* ⑦ 받기 전에 순서를 바꾸면 → 새 1번이 받는다 */
      const { ctx, p } = await boot(b, biz);
      await p.evaluate(async () => { sendDepartNotify(true); await new Promise((r) => setTimeout(r, 150)); });
      await p.evaluate(() => window.__reorder(['6', '1', '2', '3', '4', '5', '7']));
      await p.evaluate(async () => { sendDepartNotify(true); await new Promise((r) => setTimeout(r, 150)); });
      const c = await p.evaluate(() => window.__calls.slice());
      say(c.join(' | ') === 'T | C', tag + '★ 아직 안 받은 새 1번(C) → 단추로 C 에게(T 는 이미 받음 · 미완료라도 새 순서 1번이 C)', c.join(' | '));
      await ctx.close();
    }
    {
      /* ⑧ 카드 번호 빈틈 — 목록(optimizedOrder)에만 있고 이 차 카드가 아닌 곳이 끼어도 1부터 빈틈 0 */
      const { ctx, p } = await boot(b, biz);
      const nums = await p.evaluate(() => {
        const D = todayDay(); members.push({ id: 8, name: 'X', days: [D], courseId: currentCourseId, carId: 'car2', phone: '010-1111-0008', on: true, offOn: true, location: 'L8', lat: 37.6, lon: 126.9, dropLocation: 'L8', dropLat: 37.6, dropLon: 126.9 });
        localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members));   /* renderDrive 가 기기 칸에서 명단을 다시 읽는다 */
        const x = Object.assign({}, members[7], { carId: 'car1' });
        optimizedOrder = [members[0], members[1], x, members[2], members[3]].map((m) => (m === x ? x : legView(m)));
        return window.__nums();
      });
      const got = (nums.match(/\d+/g) || []).map(Number);
      say(got.length >= 4 && got.every((v, i) => v === i + 1), tag + '★ 목록에만 있는 곳(X · 2호차)이 끼어도 카드 번호 1·2·3·4…', nums);
      await ctx.close();
    }
    {
      /* ⑨ 91-A 덧붙임 — 카드·순서 목록 셋 구분(남은 / ✅ 완료 접힘 / ⏸ 오늘 뺀 곳 접힘 · 머리 「남은·완료·뺀」) */
      const { ctx, p } = await boot(b, biz);
      const r = await p.evaluate(async (biz) => {
        const lg = biz === 'logistics' || biz === 'delivery';
        window.sendPickupDone && (window.__pd = 1);
        for (const id of [1, 2, 3]) { if (biz === 'academy') sendDropoffDone(id); else if (lg) sendDeliveryDone(id); else sendPickupDone(id); await new Promise((r) => setTimeout(r, 40)); }
        toggleStudent(members.findIndex((m) => m.id === 5));   /* 오늘 뺌(하원 단계면 하원 토글) */
        window.__reorder(['4', '6', '7', '5', '1', '2', '3']);
        const read = () => { renderDrive(); return {
          chip: (document.querySelector('#drive-tabs') || {}).innerText.replace(/\s+/g, ' '),
          grp: [...document.querySelectorAll('.route-grp')].map((x) => x.getAttribute('data-grp') + ':' + x.innerText.replace(/\s+/g, ' ')).join(' | '),
          cards: [...document.querySelectorAll('.student-card')].map((c) => (c.querySelector('.card-order') || {}).textContent + (c.querySelector('.card-name') || {}).textContent).join(' '),
          folds: [...document.querySelectorAll('.card-fold')].map((x) => x.getAttribute('data-fold')).join(','), back: document.querySelectorAll('.card-back').length }; };
        const a = read(); _cardFold.done = true; _cardFold.off = true; const o = read();
        document.querySelector('.card-back').click(); const c = read(); _cardFold.done = false; _cardFold.off = false;
        return { a, o, c };
      }, biz);
      say(/남은 3 · 완료 3 · 뺀 1/.test(r.a.chip), tag + '★ 차량 머리 「남은 3 · 완료 3 · 뺀 1」', r.a.chip.trim());
      say(r.a.cards === '1S 2C 3N' && r.a.folds === 'done,off', tag + '★ 접힘: 남은 곳만 카드(1부터 · 새 순서) · 완료·뺀 머리 둘', r.a.cards + ' / ' + r.a.folds);
      say(/^done:✅ 완료 3곳 — T \d\d:\d\d · P \d\d:\d\d · K \d\d:\d\d \| off:⏸ 오늘 뺀 곳 1곳 — U$/.test(r.a.grp), tag + '★ 순서 목록 끝 두 줄(완료 시각 · 뺀 곳)', r.a.grp);
      say(r.o.cards === '1S 2C 3N –T –P –K –U' && r.o.back === 1, tag + '  펼침: 완료 셋 · 뺀 하나 + 「↩ 다시 넣기」 1', r.o.cards + ' / ' + r.o.back);
      say(r.c.cards.indexOf('4U') >= 0 && /남은 4 · 완료 3 · 뺀 0/.test(r.c.chip), tag + '★ 다시 넣기 → 남은 곳 4번 · 머리 「남은 4 · 뺀 0」', r.c.cards + ' / ' + r.c.chip.trim());
      say(p.__errs.length === 0, tag + '  페이지 오류 0', p.__errs.join(' | '));
      await ctx.close();
    }
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
