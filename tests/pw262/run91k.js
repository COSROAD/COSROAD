/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-K(v406) 실제 크롬 — 「들어오는 게 있음 나가는 게 기본」(사장님 12-18 14:50)
   ① 4업종 × 순서 정하기 — 줄마다 「⏸ 빼기」 → 아래 「⏸ 오늘 뺀 곳」 → 「↩ 넣기」(남은 곳 맨 끝) · 취소면 그대로 · 저장하면 카드 토글과 같은 값(on/offOn + 그날 날짜)
   ② 학원 하원(drop) — offOn·offOnDay · ③ 앞·끝 고정 모드 — 빼기·넣기 · 뺀 곳은 고정에서 풀림
   ④ 이미 오늘 뺀 곳(카드 토글) → 순서 정하기 아래에 보이고 「↩ 넣기」+저장 = 카드 「↩ 다시 넣기」와 같은 값
   ⑤ 다른 요일 — 빼기·넣기 막음(오늘만) ⑥ 차량관리 「등원 해제」 → 「↩ 등원 다시 넣기」 → 둘 다 이 차량
   ★ 바깥 요청 전부 차단 · 실서버·티맵 0 · 캡처는 COS_SHOT 이 있으면 */
const { chromium } = require('playwright');
const SHOT = process.env.COS_SHOT || '';
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 170))); };
async function boot(b, opt) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.clock.install({ time: new Date('2026-12-18T09:00:00+09:00') });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof routeEditOut === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate((o) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = o.biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: o.biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험업체' });
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001' }];
    courses = [{ id: 'c1', name: 'A반', depart: '08:50', arrive: '10:00' }];
    members = [1, 2, 3, 4].map((i) => Object.assign({ id: i, name: '곳' + i, days: [todayDay()], courseId: 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 200 }, (o.offIds || []).indexOf(i) >= 0 ? (o.leg === 'dropoff' ? { offOn: false, offOnDay: todayStr() } : { on: false, offDay: todayStr() }) : {}));
    const og = getFbOrgId(); localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars)); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_courses__' + og, JSON.stringify(courses));
    window.showToast = function () {}; window.__alerts = []; window.alert = function (m) { window.__alerts.push(String(m)); };
    currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = o.day ? o.day : todayDay(); driveLeg = o.leg || 'pickup';
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    document.getElementById('drive-screen').style.display = 'flex';
    renderDrive();
  }, opt);
  await p.waitForTimeout(100);
  return { ctx, p };
}
const ed = (p) => p.evaluate(() => {
  const rows = [...document.querySelectorAll('.route-stop')].map((r) => r.textContent.replace(/\s+/g, ' ').trim());
  return { edit: _roEdit ? _roEdit.join(',') : null, out: _roOut.join(','), in: _roIn.join(','), rows: rows.join(' | '),
    /* 순서 정하기 안 「뺀 곳」만(카드 칸 「⏸ 오늘 뺀 곳」과 가름) — 「↩ 넣기」 단추가 든 상자 */
    off: (() => { const bs = [...document.querySelectorAll('button[aria-label="넣기"]')]; if (!bs.length) return ''; const box = bs[0].closest('.route-stop').parentElement; return (box.textContent.match(/⏸ 오늘 뺀 곳 \d+곳/) || [''])[0]; })() };
});
const st = (p, leg) => p.evaluate((leg) => members.map((m) => m.id + ':' + (leg === 'dropoff' ? (m.offOn === false ? 'off@' + (m.offOnDay || '') : 'on') : (m.on === false ? 'off@' + (m.offDay || '') : 'on'))).join(' '), leg);
const click = (p, fn) => p.evaluate(fn);

(async () => {
  const b = await chromium.launch();
  console.log('════ ① 4업종 — 빼기 → 뺀 곳 → 넣기 · 취소 · 저장');
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    const { ctx, p } = await boot(b, { biz: biz });
    await click(p, () => routeEditStart()); await p.waitForTimeout(60);
    let r = await ed(p);
    say(r.edit === '1,2,3,4' && (r.rows.match(/⏸ 빼기/g) || []).length === 4 && !r.off, biz.padEnd(9) + ' ★ 편집 — 줄마다 「⏸ 빼기」 · 뺀 곳 칸 0', r.rows.slice(0, 120));
    await click(p, () => routeEditOut('2')); await p.waitForTimeout(60);
    r = await ed(p);
    say(r.edit === '1,3,4' && r.out === '2' && r.off === '⏸ 오늘 뺀 곳 1곳' && /곳2s*↩ 넣기/.test(r.rows), biz.padEnd(9) + ' ★ 빼기 → 남은 줄에서 빠지고 「⏸ 오늘 뺀 곳 1곳 · ↩ 넣기」', r.edit + ' / ' + r.off);
    if (SHOT) { await p.evaluate(() => { const e = [...document.querySelectorAll('.route-stop')].pop(); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(60); await p.screenshot({ path: SHOT + '/k_' + biz + '_뺀곳.png' }); }
    await click(p, () => routeEditCancel()); await p.waitForTimeout(60);
    say((await st(p)) === '1:on 2:on 3:on 4:on' && (await ed(p)).edit === null, biz.padEnd(9) + '   취소 — 아무것도 안 바뀜', await st(p));
    await click(p, () => routeEditStart()); await click(p, () => routeEditOut('2')); await click(p, () => routeEditSave()); await p.waitForTimeout(80);
    say((await st(p)) === '1:on 2:off@2026-12-18 3:on 4:on', biz.padEnd(9) + ' ★ 저장 — 카드 토글과 같은 값(on:false · offDay 오늘)', await st(p));
    const card = await p.evaluate(() => (document.body.innerText.match(/남은 \d+ · 완료 \d+ · 뺀 \d+/) || [''])[0]);
    say(card === '남은 3 · 완료 0 · 뺀 1', biz.padEnd(9) + '   카드 머리 「남은 3 · 완료 0 · 뺀 1」(같은 기준)', card);
    await click(p, () => routeEditStart()); await p.waitForTimeout(60);
    r = await ed(p);
    say(r.off === '⏸ 오늘 뺀 곳 1곳' && r.edit === '1,3,4', biz.padEnd(9) + '   다시 열면 뺀 곳이 아래에', r.off);
    await click(p, () => routeEditIn('2')); await p.waitForTimeout(60);
    r = await ed(p);
    say(r.edit === '1,3,4,2' && !r.off && /4\. 곳2/.test(r.rows), biz.padEnd(9) + ' ★ 넣기 → 남은 곳 맨 끝(4번째) · 뺀 곳 칸 0', r.edit);
    if (SHOT && biz === 'logistics') { await p.screenshot({ path: SHOT + '/k_logistics_넣기뒤.png' }); }
    await click(p, () => routeEditMove(3, -1)); await click(p, () => routeEditSave()); await p.waitForTimeout(80);
    const ord = await p.evaluate(() => JSON.stringify(loadRouteOrder()[routeOrderSlot()]));
    say((await st(p)) === '1:on 2:on 3:on 4:on' && ord === '["1","3","2","4"]', biz.padEnd(9) + ' ★ ▲ 로 옮겨 저장 — 다시 넣음(on) · 차례 1·3·2·4', (await st(p)) + ' ' + ord);
    say(!p.__errs.length, biz.padEnd(9) + '   오류 0', p.__errs.join('|'));
    await ctx.close();
  }

  console.log('\n════ ② 학원 하원(drop) — offOn · offOnDay');
  {
    const { ctx, p } = await boot(b, { biz: 'academy', leg: 'dropoff' });
    await click(p, () => routeEditStart()); await click(p, () => routeEditOut('3')); await click(p, () => routeEditSave()); await p.waitForTimeout(80);
    say((await st(p, 'dropoff')) === '1:on 2:on 3:off@2026-12-18 4:on', '★ 하원 빼기 저장 — offOn:false · offOnDay 오늘', await st(p, 'dropoff'));
    await ctx.close();
  }

  console.log('\n════ ③ 앞·끝 고정 모드');
  {
    const { ctx, p } = await boot(b, { biz: 'logistics' });
    await click(p, () => { routeEditStart(); routeEditMode('fix'); routeFixPick('first', '1'); routeFixPick('last', '4'); });
    await p.waitForTimeout(60);
    let r = await ed(p);
    say((r.rows.match(/⏸ 빼기/g) || []).length === 4, '★ 고정 모드에도 줄마다 「⏸ 빼기」', '');
    await click(p, () => routeEditOut('4')); await p.waitForTimeout(60);
    const fx = await p.evaluate(() => JSON.stringify(_roFix));
    r = await ed(p);
    say(fx === '{"first":"1","last":""}' && r.off === '⏸ 오늘 뺀 곳 1곳', '★ 맨 끝(4) 빼기 → 고정에서 풀림 · 뺀 곳 1', fx);
    if (SHOT) { await p.evaluate(() => { const e = [...document.querySelectorAll('.route-stop')].pop(); if (e) e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(60); await p.screenshot({ path: SHOT + '/k_고정모드_빼기.png' }).catch(() => {}); }
    await click(p, () => routeEditSave()); await p.waitForTimeout(80);
    say((await st(p)) === '1:on 2:on 3:on 4:off@2026-12-18', '  저장 — 4 오늘 뺌', await st(p));
    await ctx.close();
  }

  console.log('\n════ ④ 카드에서 이미 뺀 곳 → 순서 정하기에서 넣기');
  {
    const { ctx, p } = await boot(b, { biz: 'delivery', offIds: [3] });
    await click(p, () => routeEditStart()); await p.waitForTimeout(60);
    let r = await ed(p);
    say(r.edit === '1,2,4' && r.off === '⏸ 오늘 뺀 곳 1곳', '★ 카드로 뺀 곳(3)이 아래에 보임', r.edit + ' / ' + r.off);
    await click(p, () => routeEditIn('3')); await click(p, () => routeEditSave()); await p.waitForTimeout(80);
    say((await st(p)) === '1:on 2:on 3:on 4:on', '★ 넣기 + 저장 = 카드 「↩ 다시 넣기」와 같은 값(on · offDay 지움)', await st(p));
    const left = await p.evaluate(() => members.find((m) => m.id === 3).offDay);
    say(left === undefined, '  offDay 칸 지움', String(left));
    await ctx.close();
  }

  console.log('\n════ ⑤ 다른 요일 — 빼기·넣기 막음');
  {
    const { ctx, p } = await boot(b, { biz: 'logistics' });
    await p.evaluate(() => { const d = DAYS.find((x) => x !== todayDay()); members.forEach((m) => m.days.push(d)); localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members)); currentDay = d; renderDrive(); routeEditStart(); routeEditOut('2'); });
    await p.waitForTimeout(60);
    const r = await ed(p);
    say(r.out === '' && r.edit === '1,2,3,4', '★ 오늘 아닌 요일 — 빼기 안 됨(오늘만 · notTodayBlocked)', r.edit);
    await ctx.close();
  }

  console.log('\n════ ⑥ 차량관리 「등원 해제」 → 「↩ 등원 다시 넣기」');
  {
    const { ctx, p } = await boot(b, { biz: 'academy' });
    await p.evaluate(() => { currentMode = 'admin'; document.getElementById('drive-screen').style.display = 'none'; document.getElementById('admin-screen').style.display = 'flex'; currentCarTab = 0; switchAdminTab('cars'); window.showConfirmModal = function (fn) { fn(); }; window.confirm = function () { return true; }; });
    await p.waitForTimeout(100);
    await p.evaluate(() => removeMemberFromCar(1, 'pickup')); await p.waitForTimeout(100);
    const m1 = await p.evaluate(() => { const m = members.find((x) => x.id === 1); return (m.carId || '') + '/' + (m.carIdDrop || ''); });
    const has = await p.evaluate(() => [...document.querySelectorAll('#admin-content button')].some((x) => /↩ 등원 다시 넣기/.test(x.textContent)));
    say(m1 === '/car1' && has, '★ 등원 해제 뒤 — 「↩ 등원 다시 넣기」 단추', m1 + ' ' + has);
    if (SHOT) { await p.evaluate(() => { const x = [...document.querySelectorAll('#admin-content button')].find((y) => /↩ 등원 다시 넣기/.test(y.textContent)); if (x) x.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(80); await p.screenshot({ path: SHOT + '/k_차량관리_등원다시넣기.png' }); }
    await p.evaluate(() => [...document.querySelectorAll('#admin-content button')].find((x) => /↩ 등원 다시 넣기/.test(x.textContent)).click()); await p.waitForTimeout(100);
    const m2 = await p.evaluate(() => { const m = members.find((x) => x.id === 1); return (m.carId || '') + '/' + (m.carIdDrop || ''); });
    const has2 = await p.evaluate(() => [...document.querySelectorAll('#admin-content button')].some((x) => /↩ 등원 다시 넣기/.test(x.textContent)));
    say(m2 === 'car1/' && !has2, '★ 누르면 둘 다 이 차량(carId car1 · carIdDrop 빈 값) · 단추 사라짐', m2);
    say(!p.__errs.length, '  오류 0', p.__errs.join('|'));
    await ctx.close();
  }
  await b.close();
  console.log('\n' + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X ' + (e && e.stack || e)); process.exit(1); });
