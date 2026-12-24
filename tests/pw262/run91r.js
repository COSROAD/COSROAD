/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-R(v412) 실제 크롬 — 91-Q 마무리 · 학원·공공 하원 · 물류 · 택배(+ 공공 등원 종전) × 390·360
   ⓪ 재현(4dfb39f 판 그대로 띄움): 회사 = 업체 주소 · 처음 최적화 → 회사 줄 예정 0 · 위 「도착」 = 마지막 곳 시각(물류·택배) / 코스 도착(하원)
   ① 회사 = 업체 주소 · 처음 최적화 → 「마지막 곳 → 회사」 경로 셈 +1 → 회사 줄 「⏱HH:MM 도착 예정 (계획)」 · 위 「도착」 = 같은 값 · 결과 차례·카드·수 그대로
   ② 다시 그리기·1분 다시 셈 → 경로 셈 다시 0 ③ 회사 줄 끄기 → 최적화 → 경로 셈 0
   ④ 경로 셈 실패 → 회사 줄 「예정 못 셈」 · 다른 곳 예정 그대로 · 「도착」 = 「—/–」(마지막 곳 시각 아님)
   ⑤ 차고(최종 도착지 다른 곳) → 최적화 끝점 = 차고 · 경로 셈 0 · 회사 줄 ⏱ = 「도착」
   ⑥ 「(HH:MM 셈)」 — 공유 없을 때 완료 1곳 뒤 🔀(폰이 회사 자리) → 회사 구간 1번 · 회사 줄 ⏱ … 셈 · 「도착」 같은 값
   ⑦ 공유 중 서버 값(reta.__org) → 회사 줄 ⏱(꼬리 0) · 「도착」 같은 값
   ★ 바깥 요청 전부 차단 · 가짜 rc-quick · 실서버·발송·티맵 0 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(70) + (got == null ? '' : String(got).slice(0, 170))); };
const CO = [37.44, 126.65], GAR = [37.43, 126.62];
const REF = process.env.COS_REF91R || '4dfb39f';
const OLD = COS_ROOT + '/_ref91r_' + REF + '.html';   /* 옛 판은 같은 폴더에 잠깐 두고(상대 경로 파일 그대로) 끝나면 지운다 */
async function boot(b, biz, w, page) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + (page || (process.env.COS_RUN91R_ALL_OLD ? OLD : (COS_ROOT + '/index.html'))), { waitUntil: 'domcontentloaded' });   /* 대조: COS_RUN91R_ALL_OLD=1 이면 새 장면도 옛 판으로 */
  await p.waitForFunction(() => typeof retRowHtml === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, CO }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: CO[0], destLon: CO[1], destName: '본사', name: '시험', finalName: '', finalLat: '', finalLon: '' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = (biz === 'public') ? 'pickup' : (biz === 'academy' ? 'dropoff' : 'pickup');
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3].map((i) => ({ id: i, name: '곳' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(retOffKey()); localStorage.removeItem(etaPlanKey()); } catch (e) {}
    window.showToast = function () {}; window.alert = function () {}; window.saveCarState = function () { return Promise.resolve(true); };
    window.tmapLaunch = function () { return 'app'; };
    window.__rq = []; window.__routeFail = false;
    try { Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: function (ok) { ok({ coords: { latitude: CO[0], longitude: CO[1] } }); }, watchPosition: function () { return 1; }, clearWatch: function () {} }, configurable: true }); } catch (e) {}
    const rf = window.fetch;
    window.fetch = async function (u, opt) {
      if (/rc-quick/.test(String(u))) {
        const q = JSON.parse(opt.body); window.__rq.push(q);
        if (q.action === 'route') return { ok: true, json: async () => (window.__routeFail ? { ok: false, message: '경로를 찾지 못했습니다.' } : { ok: true, timeSec: 900, distanceM: 5000 }) };
        const n = (q.vias || []).length;
        const d = { ok: true, order: q.action === 'optimize' ? q.vias.map((_, i) => i) : undefined, stops: q.vias.map((_, i) => ({ i: i, sec: 600 * (i + 1) })), endSec: 600 * (n + 1) };
        return { ok: true, json: async () => d };
      }
      return rf(u, opt);
    };
    window.__look = () => { const sn = [...document.querySelectorAll('.summary-num')]; const row = document.querySelector('.route-preview .ret-row');
      return { top: sn[3] ? sn[3].textContent : '', sum: sn.slice(0, 2).map((e) => e.textContent).join('/'), row: row ? row.textContent.replace(/\s+/g, ' ') : '', cards: document.querySelectorAll('.student-card').length,
        stopEta: [...document.querySelectorAll('.route-preview .route-stop:not(.ret-row) .stop-eta-badge')].map((e) => e.textContent.replace(/\s+/g, ' ')), routeN: window.__rq.filter((x) => x.action === 'route').length }; };
    document.getElementById('drive-screen').style.display = 'flex';
    renderDrive();
  }, { biz, CO });
  return { ctx, p };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hm = (s) => (String(s).match(/(\d\d:\d\d)/) || [])[1] || '';
(async () => {
  fs.writeFileSync(OLD, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 }));
  const b = await chromium.launch();
  try {
    console.log('════ ⓪ 재현 — ' + REF + ' 판(회사 = 업체 주소 · 처음 최적화)');
    for (const biz of ['academy', 'logistics', 'delivery']) {
      const { ctx, p } = await boot(b, biz, 390, OLD);
      await p.evaluate(() => { if (isLogiBiz()) _departAt = Date.now(); return optimizeRoute(); }); await wait(200);
      const L = await p.evaluate(() => window.__look());
      const lastStop = L.stopEta.map(hm).sort().pop() || '';
      say(!/⏱|\d\d:\d\d/.test(L.row) && (biz === 'academy' ? L.top === '17:00' : L.top === lastStop), '★ ' + biz + ' — 옛 판: 회사 줄 예정 0 · 「도착」 = ' + (biz === 'academy' ? '코스 도착(17:00)' : '마지막 곳 시각'), JSON.stringify({ row: L.row, top: L.top, last: lastStop }));
      await ctx.close();
    }
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) for (const w of [390, 360]) {
      const tag = (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' ';
      const { ctx, p } = await boot(b, biz, w);
      if (biz === 'public') {
        await p.evaluate(() => optimizeRoute()); await wait(200);
        const L = await p.evaluate(() => window.__look());
        /* ★ 92-F(사장님 12-24 13:15): 등원도 「마지막 집 → 학원(업체 주소)」 경로 셈 1번 → 위 「도착」 = 그 값 · 회사 줄은 그대로 0(91-N 종전은 셈 0) */
        say(L.row === '' && L.routeN === 1 && /^\d\d:\d\d$/.test(L.top), tag + '등원 — 회사 줄 0 · 학원 도착 경로 셈 1번 · 「도착」 셈 값(92-F)', JSON.stringify(L));
        say(!p.__errs.length, tag + '오류 0', p.__errs.join(' | ')); await ctx.close(); continue;
      }
      /* ① 회사 = 업체 주소 · 처음 최적화 */
      const sum0 = (await p.evaluate(() => window.__look())).sum;
      await p.evaluate(() => { if (isLogiBiz()) _departAt = Date.now(); return optimizeRoute(); }); await wait(250);
      let L = await p.evaluate(() => window.__look());
      const rq = await p.evaluate(() => window.__rq.map((x) => x.action));
      const rr = await p.evaluate(() => window.__rq.find((x) => x.action === 'route') || null);
      say(L.routeN === 1 && rq.filter((x) => x !== 'route').length === 1 && !!rr && Number(rr.ex) === CO[1] && Number(rr.ey) === CO[0], tag + '① 처음 최적화 뒤 「마지막 곳 → 회사」 경로 셈 +1(끝 = 회사)', JSON.stringify({ rq, ex: rr && rr.ex }));
      /* 물류·택배는 도착 예정 기준이 출발 알림이라(_departAt) 🔀 = 지금 기준 셈 「(HH:MM 셈)」 · 하원은 「(계획)」 */
      say(/⏱\d\d:\d\d 도착 예정/.test(L.row) && !/셈\)/.test(L.row) && hm(L.row) === L.top && L.cards === 3 && L.sum === sum0, tag + '① 회사 줄 ⏱HH:MM (계획/셈) · 「도착」 = 같은 값 · 카드·수 그대로', JSON.stringify(L));
      /* ★ 91-Y: 예정 기준이 「지금」이라 자정 앞뒤로 갈릴 수 있다 — 글자 비교 대신 지금부터 몇 분 뒤인지로 견준다 */
      const _nowM = (() => { const d = new Date(Date.now() + 9 * 3600000); return d.getUTCHours() * 60 + d.getUTCMinutes(); })();
      const rel = (x) => { const m = /(\d\d):(\d\d)/.exec(String(x || '')); return m ? ((+m[1] * 60 + +m[2]) - _nowM + 1440 + 60) % 1440 : -1; };
      const mx = L.stopEta.map(hm).sort((a, b) => rel(a) - rel(b)).pop();
      say(rel(hm(L.row)) > rel(mx), tag + '① 회사 도착 > 마지막 곳 예정(마지막 곳 + 머묾 + 경로 초)', hm(L.row) + ' > ' + mx);
      if (w === 390 && process.env.COS_SHOT) { await p.evaluate(() => { const e = document.querySelector('.route-preview'); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -220); }); await p.screenshot({ path: path.join(process.env.COS_SHOT, biz + '_91r_route.png') }); }
      /* ② 다시 그리기 · 1분 다시 셈 */
      await p.evaluate(() => { renderDrive(); etaRecalc(); renderDrive(); etaPlanRestore(); renderDrive(); }); await wait(80);
      say((await p.evaluate(() => window.__look())).routeN === 1, tag + '② 다시 그리기·다시 셈 — 경로 셈 다시 0(그날 계획 칸에 남음)', '');
      /* ③ 끄기 → 최적화 → 경로 셈 0 */
      await p.evaluate(() => { retToggle(false); window.__rq.length = 0; return optimizeRoute(); }); await wait(200);
      L = await p.evaluate(() => window.__look());
      say(L.routeN === 0 && /꺼짐/.test(L.row), tag + '③ 회사로 끔 → 경로 셈 0', JSON.stringify({ n: L.routeN, row: L.row }));
      await p.evaluate(() => retToggle(true));
      /* ④ 실패 */
      await p.evaluate(() => { window.__routeFail = true; window.__rq.length = 0; return optimizeRoute(); }); await wait(250);
      L = await p.evaluate(() => window.__look());
      say(L.routeN === 1 && /예정 못 셈/.test(L.row) && L.stopEta.length === 3 && /^[—–]$/.test(L.top), tag + '④ 경로 셈 실패 → 「예정 못 셈」 · 다른 곳 예정 그대로 · 「도착」 —(마지막 곳 시각 아님)', JSON.stringify(L));
      await p.evaluate(() => { window.__routeFail = false; });
      /* ⑤ 차고 */
      await p.evaluate((GAR) => { orgSettings.finalName = '차고'; orgSettings.finalLat = GAR[0]; orgSettings.finalLon = GAR[1]; window.__rq.length = 0; return optimizeRoute(); }, GAR); await wait(250);
      L = await p.evaluate(() => window.__look());
      const oq = await p.evaluate(() => window.__rq.filter((x) => x.action !== 'route').pop());
      say(L.routeN === 0 && Number(oq.ex) === GAR[1] && /차고/.test(L.row) && /⏱\d\d:\d\d/.test(L.row) && hm(L.row) === L.top, tag + '⑤ 차고 — 끝점 = 차고 · 경로 셈 0 · 회사 줄 ⏱ = 「도착」', JSON.stringify({ n: L.routeN, ex: oq.ex, row: L.row, top: L.top }));
      if (w === 390 && process.env.COS_SHOT) { await p.evaluate(() => { const e = document.querySelector('.route-preview'); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -220); }); await p.screenshot({ path: path.join(process.env.COS_SHOT, biz + '_91r_route_garage.png') }); }
      /* ⑥ 「(HH:MM 셈)」 — 회사 = 업체 주소 · 완료 1곳 · 폰이 회사 자리 */
      await p.evaluate(async () => { orgSettings.finalName = ''; orgSettings.finalLat = ''; orgSettings.finalLon = ''; optimizedOrder = null; _etaPlan = null; etaPlanForget(); etaMap = {};
        if (isDropLeg()) markDropoffDone(1); else markDeliveryDone(1); _departAt = Date.now() - 600000; window.__rq.length = 0; await optimizeRoute(); }); await wait(300);
      L = await p.evaluate(() => window.__look());
      say(L.routeN === 1 && /⏱\d\d:\d\d 도착 예정/.test(L.row) && !/계획|셈\)/.test(L.row) && hm(L.row) === L.top, tag + '⑥ 공유 없을 때 지금 기준 셈 — 회사 구간 1번 · 회사 줄 ⏱(91-V 꼬리 0) · 「도착」 같은 값', JSON.stringify(L));
      /* ⑦ 공유 중 서버 값 */
      const sv = await p.evaluate(() => { const t = Date.now() + 25 * 60000; _srvEta = { car: String(currentCarId), at: Date.now(), reta: { 2: Date.now() + 5 * 60000, 3: Date.now() + 12 * 60000, __org: t } }; etaRecalc(); renderDrive(); return etaHM(t); });
      L = await p.evaluate(() => window.__look());
      say(hm(L.row) === sv && !/계획|셈\)/.test(L.row) && L.top === sv, tag + '⑦ 공유 중 서버 값 — 회사 줄 ⏱' + sv + '(꼬리 0) · 「도착」 같은 값', JSON.stringify({ row: L.row, top: L.top }));
      say(!p.__errs.length, tag + '오류 0', p.__errs.join(' | '));
      await ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(OLD); } catch (e) {} }
  console.log(bad ? 'X 실패 ' + bad + ' / ' + n : '✔ 전부 통과 ' + n);
  console.log('※ 바깥 요청 차단 · 가짜 rc-quick — 실서버·발송·티맵 0');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); try { fs.unlinkSync(OLD); } catch (x) {} process.exit(1); });
