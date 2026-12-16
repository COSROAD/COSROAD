/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-C(v395) 실제 크롬 — 도착 예정 계획을 오늘 것만 기기에 · 다시 열면 되살림 · 머리 날짜 안 잘림
   ① 4업종: 셈(etaPlanFromOptimize) → 기기 칸 → 새로고침 → 예정·「✅」 그대로 · 1분 다시 셈 돌아감 ② 다른 날 칸 → 버림(「도착 예정 정보 없음」)
   ③ 순서 저장(일부러 버림) → 칸 지움 ④ 로그아웃 → 칸 지움 ⑤ 위치·주소·이름 0 ⑥ 머리 날짜 360·390 × 100·115% 잘림 0 — 실발송·실서버 0 */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 150))); };
const NM = { 1: 'T', 2: 'P', 3: 'K', 4: 'S', 5: 'U' };
const URL = 'file:///' + COS_ROOT + '/index.html';
async function setup(p, biz) {
  await p.waitForFunction(() => typeof etaPlanRestore === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, NM }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = (biz === 'academy') ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '09:00', arrive: '23:50' }];
    const D = todayDay();
    members = [1, 2, 3, 4, 5].map((i) => ({ id: i, name: NM[i], days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-00' + String(i).padStart(2, '0'), on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    window.liveApi = function () { return Promise.resolve({ ok: true }); }; window.saveCarState = function () { return Promise.resolve(true); };
    document.getElementById('drive-screen').style.display = 'flex';
  }, { biz, NM });
}
const read = (p) => p.evaluate(() => { renderDrive(); const h = document.querySelector('.route-header'); return { eta: Object.keys(etaMap || {}).length, head: h ? h.innerText.replace(/\s+/g, ' ') : '', ok: etaPlanOk(), cards: [...document.querySelectorAll('.card-eta')].length }; });
(async () => {
  const b = await chromium.launch();
  for (const biz of ['logistics', 'delivery', 'academy', 'public']) {
    const tag = biz.slice(0, 5) + ' ';
    console.log('════ ' + biz);
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(String(e && e.message).slice(0, 160)));
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto(URL, { waitUntil: 'domcontentloaded' });
    await setup(p, biz);
    /* 셈 — 최적화 응답 꼴(stops·endSec)로 계획을 만든다(실제 T맵 0) */
    const st = await p.evaluate(() => {
      try { localStorage.removeItem(etaPlanKey()); } catch (e) {}
      const act = getActiveStudents(); optimizedOrder = act.slice(); const mids = act.slice(0, -1), far = act[act.length - 1];
      _departAt = Date.now();
      etaPlanFromOptimize({ stops: mids.map((s, i) => ({ i: i, sec: 600 * (i + 1) })), endSec: 600 * act.length }, mids, far); etaRecalc();
      return { raw: localStorage.getItem(etaPlanKey()) || '', key: etaPlanKey() };
    });
    const saved = JSON.parse(st.raw || '{}'), slot = Object.keys(saved)[0] || '';
    say(slot && saved[slot].day && Object.keys(saved[slot].sec).length === 5 && saved[slot].ids.join() === '1,2,3,4,5', tag + '★ 셈 → 기기 칸(오늘·칸·초·차례)', st.key + ' ' + slot);
    say(!/lat|lon|L1|"name"|T"/.test(st.raw), tag + '  칸에 위치·주소·이름 0', st.raw.slice(0, 80));
    const before = await read(p);
    /* 새로고침(= 앱 다시 열기) — 메모리 전부 사라짐 */
    await p.reload({ waitUntil: 'domcontentloaded' }); await setup(p, biz);
    const after = await read(p);
    say(before.eta === 5 && after.eta === 5 && after.ok && !/도착 예정 정보 없음/.test(after.head) && /✅/.test(after.head), tag + '★ 다시 열기 → 예정 5 · 「✅」 그대로 · 「정보 없음」 0', after.head.slice(0, 50));
    say(after.cards >= 4, tag + '  카드 「⏱ 도착예정」 그대로', after.cards);
    const tick = await p.evaluate(() => { const b0 = JSON.stringify(etaMap); etaTick(); return etaPlanOk() && JSON.stringify(etaMap) === b0; });
    say(tick, tag + '  1분 다시 셈이 되살린 계획으로 돈다', tick);
    /* 다른 날 칸 → 버림 */
    await p.evaluate(() => { const a = JSON.parse(localStorage.getItem(etaPlanKey())); Object.keys(a).forEach((k) => { a[k].day = '2000-01-01'; }); localStorage.setItem(etaPlanKey(), JSON.stringify(a)); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await setup(p, biz);
    const old = await read(p);
    say(old.eta === 0 && /도착 예정 정보 없음/.test(old.head), tag + '★ 다른 날 칸 → 되살리지 않음(「도착 예정 정보 없음」)', old.head.slice(0, 50));
    /* 일부러 버림 → 칸 지움 · 로그아웃 → 칸 지움 */
    const fg = await p.evaluate(() => {
      const act = getActiveStudents(); optimizedOrder = act.slice(); const mids = act.slice(0, -1), far = act[act.length - 1];
      etaPlanFromOptimize({ stops: mids.map((s, i) => ({ i: i, sec: 600 * (i + 1) })), endSec: 600 * act.length }, mids, far);
      const had = !!etaPlanLoadAll()[etaSlotNow()];
      _roEdit = ['2', '1', '3', '4', '5']; _roMode = 'order'; routeEditSave();
      const gone = !etaPlanLoadAll()[etaSlotNow()];
      etaPlanFromOptimize({ stops: mids.map((s, i) => ({ i: i, sec: 600 * (i + 1) })), endSec: 600 * act.length }, mids, far);
      const again = !!localStorage.getItem(etaPlanKey());
      window._logoutReload = function () {}; try { logout(); } catch (e) {}
      return { had, gone, again, out: localStorage.getItem(etaPlanKey()) };
    });
    say(fg.had && fg.gone, tag + '★ 순서 저장(일부러 버림) → 칸 지움', JSON.stringify(fg));
    say(fg.again && fg.out === null, tag + '★ 로그아웃 → 칸 지움(로그아웃 짝)', String(fg.out));
    say(errs.length === 0, tag + '  페이지 오류 0', errs.join(' | '));
    await ctx.close();
  }
  console.log('════ 머리 날짜 — 360·390 × 글자 100·115%');
  for (const w of [360, 390]) for (const z of [1, 1.15]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
    const p = await ctx.newPage();
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto(URL, { waitUntil: 'domcontentloaded' });
    await setup(p, 'logistics');
    const r = await p.evaluate((z) => {
      document.documentElement.style.fontSize = (16 * z) + 'px'; if (z !== 1) document.body.style.zoom = z;
      document.getElementById('org-name-display').textContent = '(주) 프리존 물류센터 시험';
      document.getElementById('mode-badge').textContent = '기사';
      const h = document.getElementById('today-date'); h.innerHTML = todayHeadHtml();
      const vis = h.innerText.replace(/\s+/g, ' ').trim();
      return { vis, cut: h.scrollWidth > h.clientWidth + 1, full: h.textContent, hh: Math.round(h.getBoundingClientRect().height) };
    }, z);
    say(/^\d{1,2}\/\d{1,2}\([일월화수목금토]\)$/.test(r.vis) && !r.cut, '★ ' + w + ' × ' + z + ' — 「M/D(요)」 한 줄 · 잘림 0', r.vis + ' · 높이 ' + r.hh);
    say(/\d{1,2}월 \d{1,2}일 \([일월화수목금토]\)/.test(r.full), '  글(textContent)에 긴 꼴 그대로(다른 자리·묶음이 읽음)', r.full.slice(0, 30));
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
    const p = await ctx.newPage();
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto(URL, { waitUntil: 'domcontentloaded' }); await setup(p, 'logistics');
    const v = await p.evaluate(() => { const h = document.getElementById('today-date'); h.innerHTML = todayHeadHtml(); return h.innerText.replace(/\s+/g, ' ').trim(); });
    say(/^\d{4}년 \d{1,2}월 \d{1,2}일 \([일월화수목금토]\)$/.test(v), '  넓은 화면(1280)은 종전 긴 꼴', v);
    await ctx.close();
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
