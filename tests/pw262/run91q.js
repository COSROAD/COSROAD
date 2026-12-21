/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-Q(v411) 실제 크롬 — 사장님 12-21 21:20 다섯 가지 · 업종 넷 × 360·390
   ① 🏢 회사(최종 도착) 고정 줄 — 순서 목록·카드 끝 · 남은/완료 수 그대로 · 카드 수 그대로 · 끄기↔켜기(같은 화면) ·
      🔀 최적화 끝점 = 회사(경유 = 남은 곳 모두) · 끔이면 종전(가장 먼 곳) · 위 「도착」·「회사 도착 예정」 · 마지막 곳 완료 뒤 T맵 = 회사 ·
      등원(공공 픽업) = 업체 주소 끝점(91-N) · 회사 줄 0
   ② 요일 탭 — 360 에서 일요일(맨 오른쪽)을 골라도 보임 · 화면 위아래 0
   ③ 달력 넷(근태·수납·세무·거래명세서) — 12-25 성탄·12-27 일 = 빨강 · 12-26 토 = 파랑 · 12-24 = 기본
   ④ 운행 화면 입력 중 — 누르지 않은 다시 그리기는 미룸(카드 그대로) · 포커스 빠지면 한 번 · 누른 뒤(1초)는 바로
   ⑤ 입력창 포커스 동안만 overscroll contain · 빠지면 되돌림
   ★ 바깥 요청 전부 차단 · 가짜 rc-quick · 가짜 T맵 열기 · 실서버·발송·티맵 0 */
const { chromium } = require('playwright');
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(66) + (got == null ? '' : String(got).slice(0, 160))); };
const CO = [37.44, 126.65], GAR = [37.43, 126.62];   /* 업체 주소 · 최종 도착지(차고) */
async function boot(b, biz, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof retRowHtml === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, CO, GAR }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: CO[0], destLon: CO[1], destName: '본사', name: '시험', finalName: '차고', finalLat: GAR[0], finalLon: GAR[1] });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = (biz === 'academy') ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3].map((i) => ({ id: i, name: '곳' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(retOffKey()); localStorage.removeItem(etaPlanKey()); } catch (e) {}
    window.__toasts = []; window.showToast = function (t) { window.__toasts.push(String(t)); }; window.alert = function () {};
    window.saveCarState = function () { return Promise.resolve(true); };
    window.__tm = []; window.tmapLaunch = function (u) { window.__tm.push(String(u)); return 'app'; };
    window.__rq = [];
    const rf = window.fetch;
    window.fetch = async function (u, opt) {
      if (/rc-quick/.test(String(u))) {
        const q = JSON.parse(opt.body); window.__rq.push(q);
        if (q.action === 'route') return { ok: true, json: async () => ({ ok: true, timeSec: 900, distanceM: 5000 }) };   /* ★ 91-R ⓑ 회사 구간 */
        const n = (q.vias || []).length;
        const d = { ok: true, order: q.action === 'optimize' ? q.vias.map((_, i) => i) : undefined, stops: q.vias.map((_, i) => ({ i: i, sec: 600 * (i + 1) })), endSec: 600 * (n + 1) };
        return { ok: true, json: async () => d };
      }
      return rf(u, opt);
    };
    document.getElementById('drive-screen').style.display = 'flex';
    renderDrive();
  }, { biz, CO, GAR });
  return { ctx, p };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  try {
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) for (const w of [390, 360]) {
      const tag = (w === 390 ? '★ ' : '  ') + w + ' ' + biz.slice(0, 5) + ' ';
      const ret = biz !== 'public';   /* 공공 픽업(등원) = 업체 주소 끝점 · 회사 줄 0 */
      const { ctx, p } = await boot(b, biz, w);
      const r0 = await p.evaluate(() => ({ rows: document.querySelectorAll('.route-preview .ret-row').length, cardRow: document.querySelectorAll('.section .ret-row').length, cards: document.querySelectorAll('.student-card').length,
        sum: [...document.querySelectorAll('.summary-num')].slice(0, 2).map((e) => e.textContent).join('/'), txt: (document.querySelector('.route-preview .ret-row') || {}).textContent || '',
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
      say(ret ? (r0.rows === 1 && r0.cardRow === 1 && /🏢 차고/.test(r0.txt) && /최종 도착/.test(r0.txt) && r0.cards === 3 && r0.over <= 0) : (r0.rows === 0 && r0.cardRow === 0 && r0.cards === 3),
        tag + (ret ? '① 회사 줄(목록·카드 끝) · 카드 3 그대로 · 넘침 0' : '① 등원 — 회사 줄 0(업체 도착 줄 종전)'), JSON.stringify(r0));
      /* 🔀 최적화 — 끝점 */
      await p.evaluate(() => { window.__rq.length = 0; if (isLogiBiz()) _departAt = Date.now();   /* 물류·택배 도착 예정 기준 = 출발 알림 누른 때(종전) */ return optimizeRoute(); }); await wait(150);
      const q1 = await p.evaluate(() => window.__rq.filter((x) => x.action !== 'route').pop() || null);
      say(!!q1 && (ret ? (Number(q1.ey) === GAR[0] && Number(q1.ex) === GAR[1] && q1.vias.length === 3) : (Number(q1.sx) === CO[1] && q1.vias.length === 2)), tag + (ret ? '① 최적화 끝점 = 최종 도착지(차고) · 경유 = 남은 곳 셋' : '① 등원 — 업체 출발 최적화 종전(출발 = 도착이면 티맵 거부 → 끝 = 가장 먼 곳)'), q1 && JSON.stringify({ sx: q1.sx, ex: q1.ex, ey: q1.ey, v: q1.vias.length }));
      const r1 = await p.evaluate(() => ({ top: [...document.querySelectorAll('.summary-num')][3].textContent, row: (document.querySelector('.route-preview .ret-row') || {}).textContent || '', cards: document.querySelectorAll('.student-card').length, sum: [...document.querySelectorAll('.summary-num')].slice(0, 2).map((e) => e.textContent).join('/') }));
      say(/^\d\d:\d\d$/.test(r1.top) && (!ret || /⏱\d\d:\d\d 도착 예정/.test(r1.row)) && r1.cards === 3 && r1.sum === r0.sum, tag + '① 위 「도착」 = 끝점 도착 예정' + (ret ? ' · 회사 줄 「회사 도착 예정」' : '') + ' · 수·카드 그대로', JSON.stringify(r1));
      if (ret) {
        /* 끄기 → 꺼짐·켜기 → 최적화 = 종전(가장 먼 곳) → 켜기 */
        await p.click('.route-preview .ret-row button'); await wait(80);
        const r2 = await p.evaluate(() => ({ off: retOffToday(), txt: (document.querySelector('.route-preview .ret-row') || {}).textContent || '', btn: ((document.querySelector('.route-preview .ret-row button') || {}).textContent || '') }));
        say(r2.off && /회사로 돌아가기 꺼짐/.test(r2.txt) && r2.btn === '켜기', tag + '① 끄기 → 「꺼짐 · 켜기」(같은 자리)', JSON.stringify(r2));
        await p.evaluate(() => { window.__rq.length = 0; return optimizeRoute(); }); await wait(150);
        const q2 = await p.evaluate(() => window.__rq.filter((x) => x.action !== 'route').pop() || null);
        say(!!q2 && !(Number(q2.ex) === CO[1] && Number(q2.ey) === CO[0]) && q2.vias.length === 2, tag + '① 끔 — 최적화 종전(끝 = 가장 먼 곳 · 경유 둘)', q2 && JSON.stringify({ ex: q2.ex, v: q2.vias.length }));
        await p.click('.route-preview .ret-row button'); await wait(80);
        say(await p.evaluate(() => !retOffToday() && /최종 도착/.test((document.querySelector('.route-preview .ret-row') || {}).textContent || '')), tag + '① 켜기 → 회사 줄 다시', '');
        /* 마지막 곳 완료 뒤 T맵 = 회사 */
        await p.evaluate(() => { members.forEach((m) => { if (isDropLeg()) markDropoffDone(m.id); else markDeliveryDone(m.id); }); window.__tm.length = 0; openTmap({ auto: true }); });
        const tm = await p.evaluate(() => window.__tm.slice());
        say(tm.length === 1 && tm[0].indexOf('goalx=' + GAR[1]) >= 0 && tm[0].indexOf('goaly=' + GAR[0]) >= 0, tag + '① 모든 곳 완료 뒤 T맵 = 회사(차고)', tm.join(' '));
        /* 회사 = 업체 주소(최종 도착지 비움) — 업체 출발 최적화는 종전(출발 = 도착 → 티맵 022004 거부를 피함) · 회사 줄·T맵은 그대로 */
        const q3 = await p.evaluate(async () => { [dropoffDoneKey(), deliveryDoneKey()].forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} }); orgSettings.finalLat = ''; orgSettings.finalLon = ''; orgSettings.finalName = ''; window.__rq.length = 0; await optimizeRoute(); const q = window.__rq.filter((x) => x.action !== 'route').pop(); const row = (document.querySelector('.route-preview .ret-row') || {}).textContent || ''; orgSettings.finalLat = 37.43; orgSettings.finalLon = 126.62; orgSettings.finalName = '차고'; return { ex: q && q.ex, sx: q && q.sx, v: q && q.vias.length, row: row }; });
        say(q3.v === 2 && Number(q3.ex) !== CO[1] && /🏢 본사/.test(q3.row), tag + '① 회사 = 업체 주소 — 업체 출발 최적화 종전(티맵 출발=도착 거부 피함) · 회사 줄 「본사」', JSON.stringify(q3));
      }
      if (biz === 'academy') {
        /* ② 요일 탭 — 일요일(맨 오른쪽) */
        const d2 = await p.evaluate(() => { const te = document.getElementById('day-tabs'); te.innerHTML = ''; te.style.display = 'flex'; DAYS.forEach((d, i) => { const bt = document.createElement('button'); bt.className = 'day-tab' + (d === currentDay ? ' active' : ''); bt.textContent = DAY_NAMES[i]; te.appendChild(bt); });   /* initApp 이 만드는 꼴 그대로 */
          const y0 = window.scrollY; currentDay = '일'; updateTabs(); const row = document.getElementById('day-tabs'), a = row.querySelector('.day-tab.active'); const rr = row.getBoundingClientRect(), ar = a.getBoundingClientRect();
          return { vis: ar.left >= rr.left - 1 && ar.right <= rr.right + 1, sl: row.scrollLeft, over: row.scrollWidth > row.clientWidth, dy: window.scrollY - y0 }; });
        say(d2.vis && d2.dy === 0 && (!d2.over || d2.sl > 0), tag + '② 요일 탭 — 일요일을 골라도 보임 · 화면 위아래 0', JSON.stringify(d2));
        await p.evaluate(() => { currentDay = todayDay(); updateTabs(); renderDrive(); });
        /* ③ 달력 넷 */
        const cal = await p.evaluate(() => {
          const col = (h, d) => { const m = new RegExp('color:(#[0-9A-Fa-f]{6});flex-shrink:0;">' + d + '<').exec(h); return m ? m[1] : '?'; };
          const hs = [renderAttCalendar(2026, 12), renderLogiCalendar(2026, 12, {}, {}), renderTaxCalendar(2026, 12, {}), renderInvListCalendar(2026, 12, {})];
          return hs.map((h) => [24, 25, 26, 27].map((d) => col(h, d)).join(','));
        });
        say(cal.every((x) => x === '#344054,#F04438,#1570EF,#F04438'), tag + '③ 달력 넷 — 24 기본 · 25 성탄 빨강 · 26 토 파랑 · 27 일 빨강', cal.join(' | '));
        /* ④ 입력 중 다시 그리기 미룸 */
        const d4 = await p.evaluate(async () => {
          [dropoffDoneKey(), deliveryDoneKey()].forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} }); _rdTapAt = Date.now(); renderDrive();   /* 위 T맵 장면에서 끝낸 곳을 되돌림 */
          const i = document.createElement('input'); i.type = 'text'; i.id = '__t91q'; document.getElementById('drive-screen').appendChild(i); i.focus();
          const c0 = document.querySelector('.student-card'); _rdTapAt = 0; renderDrive();
          const same = c0.isConnected && document.querySelector('.student-card') === c0;
          i.blur(); await new Promise((r) => setTimeout(r, 60));
          const redrawn = !c0.isConnected;
          i.focus(); const c1 = document.querySelector('.student-card'); _rdTapAt = Date.now(); renderDrive();
          const tapNow = !c1.isConnected; i.blur(); i.remove();
          return { same, redrawn, tapNow };
        });
        say(d4.same && d4.redrawn && d4.tapNow, tag + '④ 입력 중 — 누르지 않은 다시 그리기 미룸 · 포커스 빠지면 한 번 · 누른 뒤는 바로', JSON.stringify(d4));
        /* ⑤ overscroll */
        const d5 = await p.evaluate(async () => { const i = document.createElement('input'); i.type = 'tel'; document.body.appendChild(i); i.focus(); const a = document.documentElement.style.overscrollBehaviorY; i.blur(); await new Promise((r) => setTimeout(r, 20)); const z = document.documentElement.style.overscrollBehaviorY; i.remove(); return a + '|' + z; });
        say(d5 === 'contain|', tag + '⑤ 입력창 포커스 동안만 overscroll contain · 빠지면 되돌림', d5);
      }
      say(!p.__errs.length, tag + '오류 0', p.__errs.join(' | '));
      if (process.env.COS_SHOT && w === 390) { await p.evaluate(() => { try { localStorage.removeItem(retOffKey()); } catch (e) {} members.forEach((m) => { try { if (isDropLeg()) { const k = dropoffDoneKey(); const o = JSON.parse(localStorage.getItem(k) || '{}'); delete o[m.id]; localStorage.setItem(k, JSON.stringify(o)); } else { const k = deliveryDoneKey(); const o = JSON.parse(localStorage.getItem(k) || '{}'); delete o[m.id]; localStorage.setItem(k, JSON.stringify(o)); } } catch (e) {} }); renderDrive(); window.scrollTo(0, 0); }); await p.screenshot({ path: require('path').join(process.env.COS_SHOT, biz + '_91q_route.png'), fullPage: false }); }
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log(bad ? 'X 실패 ' + bad + ' / ' + n : '✔ 전부 통과 ' + n);
  console.log('※ 바깥 요청 차단 · 가짜 rc-quick · 가짜 T맵 열기 — 실서버·발송·티맵 0');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
