/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-J(v405) 실제 크롬 — 차량 관리 「🛣 경로 차종」 · 화물 제원 · 저장 막음 · 기사 「T맵 앱 차종을 화물차로」 한 줄
   ① 4업종 차량 카드 — 고르기(승용 기본 · 승합 · 1톤 · 2.5톤 · 5톤) · 「차종」 글 칸 그대로 · 넘침 0 (390·360)
   ② 1톤 고르면 제원 다섯 칸(표준값 · 천단위) · 고치면 값 · 범위 밖이면 「저장」 막음(어느 칸) · 승용으로 되돌리면 칸 0
   ③ 🔀 최적화 — 화면이 보내는 본문에 veh(1톤) · 승용 차는 veh 칸 0
   ④ 기사 — 화물 차: 「🚚 T맵 앱 설정 → 차종을 화물차로 맞춰 주세요」 · ✕ = 그날 0 · 다음 날 다시 · 승용 차: 0
   ★ 바깥 요청 전부 차단 · 실서버·티맵 0 · 캡처는 COS_SHOT 이 있으면 */
const { chromium } = require('playwright');
/* ★ 91-N(v408): 승용도 {k:'car'} 를 보내게 바뀌었다 → 이 묶음은 **91-J 회차(v405 · 4a68528)의 약속**이라 그 커밋의 index.html 로 돈다
   (지금 판은 tests/n91n.mjs 가 잰다 · CLAUDE.md 검사 묶음 규칙) */
const PIN_REF = require('../thisref.js').thisRef(405) || '4a68528';
const PIN_APP = require('path').join(require('os').tmpdir(), 'cos91j_v405_index.html');
require('fs').writeFileSync(PIN_APP, require('child_process').execSync('git show ' + PIN_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_SHOT || '';
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 160))); };
async function boot(b, w, opt) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = []; p.__posts = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.clock.install({ time: new Date(opt.time || '2026-12-18T09:00:00+09:00') });
  await p.route('**', (r) => {
    const u = r.request().url();
    if (u.startsWith('file://')) return r.continue();
    if (/api\/rc-quick/.test(u)) { p.__posts.push(r.request().postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, order: [0], timeSec: 600, distanceM: 1000, stops: [{ i: 0, sec: 300 }], endSec: 600 }) }); }
    return r.abort();
  });
  await p.goto('file:///' + PIN_APP.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof carVehHtml === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate((o) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = o.biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: o.biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험업체' });
    cars = [Object.assign({ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001', plate: '12가3456', model: '포터2' }, o.veh ? { routeVeh: o.veh } : {})];
    courses = [{ id: 'c1', name: 'A반', depart: '08:50', arrive: '10:00' }];
    members = [1, 2, 3].map((i) => ({ id: i, name: '곳' + i, days: [todayDay()], courseId: 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 200 }));
    window.showToast = function () {}; window.__alerts = []; window.alert = function (m) { window.__alerts.push(String(m)); };
    { const og = getFbOrgId(); localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars)); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_courses__' + og, JSON.stringify(courses)); }
    currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = todayDay(); driveLeg = 'pickup';
    if (o.driver) {
      currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
      document.getElementById('drive-screen').style.display = 'flex'; document.getElementById('bottom-action').style.display = 'flex';
      renderDrive();
    } else {
      currentMode = 'admin'; currentCarTab = 0; document.getElementById('drive-screen').style.display = 'none'; document.getElementById('admin-screen').style.display = 'flex'; switchAdminTab('cars');
    }
  }, opt);
  await p.waitForTimeout(120);
  return { ctx, p };
}
const card = (p) => p.evaluate(() => {
  const sel = [...document.querySelectorAll('#admin-content select')].find((s) => /승용 \(기본\)/.test(s.textContent));
  const box = sel ? sel.closest('div').parentElement : null;
  const ins = box ? [...box.querySelectorAll('input')].map((x) => x.placeholder + '=' + x.value) : [];
  const model = [...document.querySelectorAll('#admin-content input')].find((x) => x.value === '포터2');
  return { has: !!sel, opts: sel ? [...sel.options].map((o) => o.textContent).join('|') : '', val: sel ? sel.value : '', ins: ins.join(' · '), model: !!model,
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const pick = (p, v) => p.evaluate((v) => { const sel = [...document.querySelectorAll('#admin-content select')].find((s) => /승용 \(기본\)/.test(s.textContent)); sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); }, v);

(async () => {
  const b = await chromium.launch();
  console.log('════ ① 4업종 차량 카드 — 고르기 한 칸 · 「차종」 글 칸 그대로');
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) for (const w of [390, 360]) {
    const { ctx, p } = await boot(b, w, { biz: biz });
    const r = await card(p);
    say(r.has && r.opts === '승용 (기본)|승합(12~15인승)|1톤 화물|2.5톤 화물|5톤 화물' && r.val === '' && r.model && r.over <= 0 && !p.__errs.length, biz.padEnd(9) + ' ' + w + ' ★ 고르기 · 기본 승용 · 차종 글 칸 그대로 · 넘침 0', JSON.stringify(r) + p.__errs.join('|'));
    await ctx.close();
  }

  console.log('\n════ ② 1톤 → 제원 다섯 · 고침 · 범위 밖 막음 · 승용 되돌림');
  {
    const { ctx, p } = await boot(b, 390, { biz: 'logistics' });
    await pick(p, 't1'); await p.waitForTimeout(80);
    let r = await card(p);
    say(/폭\(cm\)=174/.test(r.ins) && /높이\(cm\)=197/.test(r.ins) && /적재중량\(kg\)=1,000/.test(r.ins) && /총중량\(kg\)=2,885/.test(r.ins) && /길이\(cm\)=518/.test(r.ins), '★ 1톤 — 표준값 다섯 칸(천단위)', r.ins);
    if (SHOT) { await p.evaluate(() => { const sel = [...document.querySelectorAll('#admin-content select')].find((x) => x.textContent.indexOf('승용 (기본)') >= 0); if (sel) sel.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(80); await p.screenshot({ path: SHOT + '/j_차량관리_1톤.png' }); }
    await p.evaluate(() => { const e = [...document.querySelectorAll('#admin-content input[placeholder="높이(cm)"]')].pop(); e.value = '250'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.evaluate(() => saveCarsAndMembers());
    const saved = await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('tkd_cars__' + getFbOrgId()) || '[]')[0].routeVeh || null));
    say(/"h":250/.test(saved) && /"k":"t1"/.test(saved), '★ 높이 250 으로 고쳐 저장 — 저장 값', saved);
    await p.evaluate(() => { const e = [...document.querySelectorAll('#admin-content input[placeholder="높이(cm)"]')].pop(); e.value = '700'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.evaluate(() => { window.__alerts = []; saveCarsAndMembers(); });
    const al = await p.evaluate(() => window.__alerts.join('|'));
    const after = await p.evaluate(() => JSON.parse(localStorage.getItem('tkd_cars__' + getFbOrgId()) || '[]')[0].routeVeh.h);
    say(/높이\(cm\).*100~600/.test(al) && after === 250, '★ 높이 700 — 「저장」 막음 · 어느 칸 · 저장 값 그대로', al + ' / ' + after);
    await pick(p, ''); await p.waitForTimeout(80);
    r = await card(p);
    say(!/폭\(cm\)/.test(r.ins) && r.val === '', '  승용으로 되돌리면 제원 칸 0', r.ins);
    await ctx.close();
  }

  console.log('\n════ ③ 🔀 최적화 — 화면이 보내는 본문');
  for (const [veh, want] of [[{ k: 't1', w: 174, h: 197, load: 1000, total: 2885, len: 518 }, /"veh":\{"k":"t1"/], [null, null]]) {
    const { ctx, p } = await boot(b, 390, { biz: 'logistics', driver: true, veh: veh });
    await p.evaluate(() => optimizeRoute()); await p.waitForTimeout(300);
    const body = p.__posts[0] || '';
    say(want ? want.test(body) : (!!body && !/"veh"/.test(body)), (veh ? '★ 1톤 차 — 본문에 veh' : '  승용 차 — 본문에 veh 칸 0(종전)'), body.slice(0, 90));
    await ctx.close();
  }

  console.log('\n════ ④ 기사 — 화물 차 안내 한 줄');
  {
    const { ctx, p } = await boot(b, 390, { biz: 'logistics', driver: true, veh: { k: 't25', w: 203, h: 226, load: 2500, total: 5750, len: 638 } });
    const vis = () => p.evaluate(() => { const e = document.getElementById('truck-hint'); return !!e && getComputedStyle(e).display !== 'none' ? e.textContent.replace('✕', '').trim() : ''; });
    let t = await vis();
    say(/T맵 앱 설정 → 차종을 화물차로 맞춰 주세요/.test(t), '★ 2.5톤 차 기사 — 「T맵 출발」 위 한 줄', t);
    if (SHOT) await p.screenshot({ path: SHOT + '/j_기사안내.png', clip: { x: 0, y: 844 - 170, width: 390, height: 170 } });
    await p.evaluate(() => document.querySelector('#truck-hint button').click()); await p.waitForTimeout(60);
    say(!(await vis()), '  ✕ — 그날 숨김', '');
    await p.evaluate(() => renderDrive()); await p.waitForTimeout(60);
    say(!(await vis()), '  다시 그려도 그날은 0', '');
    await p.clock.setFixedTime(new Date('2026-12-19T09:00:00+09:00'));
    await p.evaluate(() => renderDrive()); await p.waitForTimeout(60);
    say(!!(await vis()), '★ 다음 날 — 다시 한 번', '');
    say(!p.__errs.length, '  오류 0', p.__errs.join('|'));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 390, { biz: 'logistics', driver: true, veh: { k: 'van' } });
    const t = await p.evaluate(() => { const e = document.getElementById('truck-hint'); return !!e && getComputedStyle(e).display !== 'none'; });
    say(!t, '  승합 차 기사 — 안내 0', '');
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, 390, { biz: 'logistics', veh: { k: 't5', w: 249, h: 268, load: 5000, total: 11500, len: 870 } });
    const t = await p.evaluate(() => { const e = document.getElementById('truck-hint'); return !!e && getComputedStyle(e).display !== 'none'; });
    say(!t, '  관리자 화면 — 안내 0', '');
    await ctx.close();
  }
  await b.close();
  console.log('\n' + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X ' + (e && e.stack || e)); process.exit(1); });
