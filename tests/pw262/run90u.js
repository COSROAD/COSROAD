/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-U(v386) 실제 크롬 — 학원·공공 「✅ 픽업완료」 · 완료하면 T맵이 남은 앞 5곳으로 바로(4업종)
   업종 넷(학원 등원·하원 · 공공 등원 · 물류 납품 · 택배 배송) × 기사 화면: 완료 → tmap://route(방금 완료한 곳 빠짐 · 앞 5곳) · 긴 안내 창 0 · 토스트 한 줄 ·
   마지막 곳 → 「🎉 모든 지점 완료」 · T맵 0 · 픽업완료 = 토글 끔과 같은 상태(m.on=false·offDay·departChainNext 1번) · 카드 단추·「픽업 완료 HH:MM」 ·
   토글로 끄면(결석) T맵 0 · 관리자 화면·다른 요일 보기 → T맵 0 · 서버·발송 0(sendMsgApi 가짜) */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 150))); };
const CASES = [
  { biz: 'academy', drive: 'pickup', done: 'sendPickupDone' },
  { biz: 'academy', drive: 'dropoff', done: 'sendDropoffDone' },
  { biz: 'public', drive: 'pickup', done: 'sendPickupDone' },
  { biz: 'logistics', drive: 'pickup', done: 'sendDeliveryDone' },
  { biz: 'delivery', drive: 'pickup', done: 'sendDeliveryDone' }
];
async function boot(b, c, mode) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof sendPickupDone === 'function' && typeof openTmap === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ c, mode }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window.dlvPhotoOn = function () { return false; };   /* ★ 95-A: 이 묶음은 사진 끔(종전 완료 길) — 사진 켬 길은 run95a */ window._userBizType = c.biz; window._firstSyncOk = true;
    window.invMissMuted = () => true;   /* ★ 92-T: 택배 「송장번호가 없어요」 확인 창 = 「오늘은 다시 묻지 않기」 켬과 같게(이 묶음은 종전 완료 흐름을 잰다) */
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: c.biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = mode; window._isDriverAcct = (mode === 'driver'); window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = todayDay(); driveLeg = c.drive;
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = [{ id: 'c1', name: 'A반', depart: '08:00', arrive: '09:00' }];
    const D = todayDay(), co = (c.biz === 'logistics' || c.biz === 'delivery') ? '' : 'c1';
    members = [1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: i, name: 'm' + i, days: [D], courseId: co, carId: 'car1', phone: '010-1111-00' + String(i).padStart(2, '0'), on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 1000, lon: 126.70 + i / 1000, dropLocation: 'L' + i, dropLat: 37.45 + i / 1000, dropLon: 126.70 + i / 1000 }));
    window.__tmap = []; window.__toasts = []; window.__alerts = []; window.__confirms = 0; window.__chain = [];
    window.tmapNavigate = function (h) { if (/^tmap:/.test(h)) window.__tmap.push(h); };   /* ★ 90-Y2: iframe 대신 주소 이동 한 자리(tmapLaunch) */
    window.sendMsgApi = async function () { return { ok: true, code: 0, sent: 1 }; };
    window.__realToast = window.showToast; window.showToast = function (t) { window.__toasts.push(String(t)); };
    window.alert = function (t) { window.__alerts.push(String(t)); };
    window.confirm = function () { window.__confirms++; return false; };
    const dcn = window.departChainNext; window.departChainNext = function (id, leg) { window.__chain.push(id + ':' + leg); };
    window.saveCarState = function () { return Promise.resolve(true); };
    if (typeof _cardFold === 'object') { _cardFold.done = true; _cardFold.off = true; } /* 91-A: 완료·뺀 카드는 접힘 — 펼쳐서 잰다 */ window.__rd = window.renderDrive; window.renderDrive = function () {};   /* 운행 화면 다시 그리기는 카드 검사에서만 진짜로 */
    try { ['tkd_delivery_done_', 'tkd_dropoff_done_', 'tkd_pick_at_'].forEach((k) => localStorage.removeItem(k + getFbOrgId())); } catch (e) {}
  }, { c, mode });
  return { ctx, p };
}
const ids = (u) => { const q = decodeURIComponent(u); const out = []; const g = /goalname=m(\d)/.exec(q); for (let i = 1; i <= 4; i++) { const v = new RegExp('via' + i + 'name=m(\\d)').exec(q); if (v) out.push(v[1]); } if (g) out.push(g[1]); return out.join(','); };

(async () => {
  const b = await chromium.launch();
  for (const c of CASES) {
    const tag = (c.biz + '·' + c.drive).padEnd(17) + ' ';
    console.log('════ ' + c.biz + ' · ' + c.drive + ' · ' + c.done);
    {
      const { ctx, p } = await boot(b, c, 'driver');
      await p.evaluate((fn) => window[fn](1), c.done);
      await p.waitForTimeout(200);
      let st = await p.evaluate(() => ({ tmap: window.__tmap.slice(), toast: window.__toasts.filter((t) => /T맵/.test(t)).pop() || '', confirms: window.__confirms, chain: window.__chain.slice(), m1: { on: members[0].on, offDay: members[0].offDay || '' } }));
      say(st.tmap.length === 1 && ids(st.tmap[0]) === '2,3,4,5,6', tag + '★ 1 완료 → T맵 남은 앞 5곳(2~6 · 1 빠짐)', st.tmap.map(ids).join(' | '));
      say(st.confirms === 0 && st.toast === '🧭 다음 곳 T맵 안내 — m2', tag + '  긴 안내 창 0 · 토스트 「🧭 다음 곳 T맵 안내 — m2」', st.toast + ' · confirm ' + st.confirms);
      const legWant = c.drive === 'dropoff' ? 'drop' : (c.biz === 'logistics' || c.biz === 'delivery') ? 'depart' : 'pick';
      say(st.chain.join(',') === '1:' + legWant, tag + '  다음 곳 출발 알림(departChainNext) 1번', st.chain.join(','));
      if (c.done === 'sendPickupDone') {
        say(st.m1.on === false && st.m1.offDay === await p.evaluate(() => todayStr()), tag + '★ 픽업완료 = 토글 끔과 같은 상태(on=false · offDay 오늘)', JSON.stringify(st.m1));
        const comp = await p.evaluate(() => isStopCompleted(1));
        say(comp === true, tag + '  완료 판정(isStopCompleted) 참', comp);
        const again = await p.evaluate(() => { const n0 = window.__tmap.length; sendPickupDone(1); return window.__tmap.length - n0; });
        say(again === 0, tag + '  이미 완료를 다시 눌러도 T맵 0', again);
      }
      /* 나머지 차례로 완료 → 마지막에 모든 지점 완료 */
      await p.evaluate((fn) => { for (let i = 2; i <= 7; i++) window[fn](i); }, c.done);
      await p.waitForTimeout(200);
      st = await p.evaluate(() => ({ tmap: window.__tmap.map((u) => u), alerts: window.__alerts.slice() }));
      /* ★ 91-Q ①(v411): 하원(학원·공공)·물류·택배는 마지막 곳 완료 뒤 T맵이 **회사로** 한 번 더 열린다(회사 = 업체 주소 · 「🎉」 창 대신) · 등원은 종전 */
      const _co = c.drive === 'dropoff' || c.biz === 'logistics' || c.biz === 'delivery';
      say(st.tmap.length === (_co ? 7 : 6) && ids(st.tmap[5]) === '7', tag + '  마지막 직전(6 완료) → T맵 = 7 하나', ids(st.tmap[5] || ''));
      if (_co) say(st.tmap.length === 7 && /goalname=[^&]*&goalx=126\.65&goaly=37\.44/.test(st.tmap[6]) && !st.alerts.some((a) => /🎉 모든 지점 완료/.test(a)), tag + '★ 마지막 곳(7) 완료 → T맵 = 회사(91-Q) · 「🎉」 창 0', String(st.tmap[6] || '').slice(0, 90));
      else say(st.tmap.length === 6 && st.alerts.some((a) => /🎉 모든 지점 완료/.test(a)), tag + '★ 마지막 곳(7) 완료 → 「🎉 모든 지점 완료」 · T맵 안 엶', st.alerts.join(' | ').slice(0, 80));
      say(p.__errs.length === 0, tag + '  페이지 오류 0', p.__errs.join(' | '));
      await ctx.close();
    }
    {
      const { ctx, p } = await boot(b, c, 'admin');
      await p.evaluate((fn) => window[fn](1), c.done); await p.waitForTimeout(150);
      const t = await p.evaluate(() => window.__tmap.length);
      say(t === 0, tag + '  관리자 화면에서 완료 → T맵 0', t);
      await ctx.close();
    }
    {
      const { ctx, p } = await boot(b, c, 'driver');
      const t = await p.evaluate((fn) => { currentDay = ['일','월','화','수','목','금','토'][(new Date().getDay() + 1) % 7]; window[fn](1); return window.__tmap.length; }, c.done);
      say(t === 0, tag + '  다른 요일 보기 → 막힘 · T맵 0', t);
      await ctx.close();
    }
  }
  /* ★ 90-U2(v387): 앱(liveNative) → 바로 · 웹 + 위치 공유 중 → 띠 단추(누르면 연다) · 웹 + 위치 없음 → 바로 — 업종 넷 */
  console.log('════ 90-U2 — 앱 · 웹+위치 공유 중 · 웹+위치 없음 × 4업종');
  for (const c of [CASES[0], CASES[2], CASES[3], CASES[4]]) {
    const tag = (c.biz + '·' + c.drive).padEnd(17) + ' ';
    for (const mode of ['app', 'webLive', 'web']) {
      const { ctx, p } = await boot(b, c, 'driver');
      const r = await p.evaluate(async ({ fn, mode }) => {
        window.showToast = window.__realToast;   /* ★ 90-U2: 띠는 showToast(action) 한 벌로 그린다 — 진짜를 쓴다 */
        if (mode === 'app') { window.CosroadNative = { startLive() {}, stopLive() {}, liveStatus() { return '{}'; } }; }
        if (mode !== 'web') { _live = { org: 'x', carId: 'car1', key: 'k', leg: 'pick' }; }
        window[fn](1);
        await new Promise((res) => setTimeout(res, 120));
        const ask = document.getElementById('tmap-ask');
        const out = { tmap: window.__tmap.length, ask: ask ? ask.textContent : '' };
        if (ask) { ask.querySelector('button').click(); await new Promise((res) => setTimeout(res, 120)); out.afterTap = window.__tmap.length; out.askGone = !document.getElementById('tmap-ask'); }
        return out;
      }, { fn: c.done, mode });
      if (mode === 'web') say(r.tmap === 1 && !r.ask, tag + '  웹 + 위치 없음 → 종전대로 바로 T맵', JSON.stringify(r));
      if (mode === 'app') say(r.tmap === 1 && !r.ask, tag + '★ 앱(liveNative) + 위치 공유 중 → 바로 T맵', JSON.stringify(r));
      if (mode === 'webLive') say(r.tmap === 0 && r.ask === '🧭 T맵 열기 — 여는 동안 위치 공유가 멈춰요(코스로드 앱에서는 계속돼요)' && r.afterTap === 1 && r.askGone, tag + '★ 웹 + 위치 공유 중 → 저절로 0 · 띠 단추 · 누르면 T맵', JSON.stringify(r));
      await ctx.close();
    }
  }
  console.log('════ 학원 등원 카드 — 단추 · 토글(결석) · 360 (기사 화면 · renderDrive 가 명단을 기기 칸에서 다시 읽으므로 먼저 적어 둔다)');
  {
    const { ctx, p } = await boot(b, CASES[0], 'driver');
    await p.evaluate(() => { const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
      document.getElementById('drive-screen').style.display = 'flex';
      try { window.__rd(); } catch (e) { window.__rdErr = String(e.message); } });
    const btn = await p.evaluate(() => { const c = document.querySelector('.student-card[data-mid="1"]'); if (!c) return { err: window.__rdErr || '카드 없음' };
      const sp = [...c.querySelectorAll('span')].find((s) => /✅ 픽업완료/.test(s.textContent)); const tg = c.querySelector('.toggle-btn');
      const r = sp ? sp.getBoundingClientRect() : null, rc = c.getBoundingClientRect();
      return { has: !!sp, onclick: sp ? sp.getAttribute('onclick') : '', toggle: !!tg, inside: !!(r && r.right <= rc.right + 0.5 && r.left >= rc.left - 0.5), h: Math.round(rc.height) }; });
    say(btn.has && /sendPickupDone\(1\)/.test(btn.onclick) && btn.toggle, '★ 등원 카드에 「✅ 픽업완료」(sendPickupDone) + 토글 그대로', JSON.stringify(btn));
    say(btn.inside && btn.h > 0 && btn.h <= 110, '  360 폭에서 카드 안에 들어감 · 한 줄 카드 높이(종전 92px 꼴)', JSON.stringify(btn));
    await p.evaluate(() => sendPickupDone(1)); await p.evaluate(() => { try { window.__rd(); } catch (e) {} });
    const lab = await p.evaluate(() => { const c = document.querySelector('.student-card[data-mid="1"]'); const sp = c && [...c.querySelectorAll('span')].find((s) => /픽업 완료/.test(s.textContent)); return sp ? sp.textContent.trim() : ''; });
    say(/^픽업 완료 \d\d:\d\d$/.test(lab), '★ 완료 뒤 단추 대신 「픽업 완료 HH:MM」', lab);
    const tg = await p.evaluate(() => { const n0 = window.__tmap.length, c0 = window.__chain.length; toggleStudent(members.findIndex((m) => m.id === 2)); return { t: window.__tmap.length - n0, on: members[1].on, chain: window.__chain.length - c0 }; });
    say(tg.t === 0 && tg.on === false && tg.chain === 1, '  토글로 끔(결석 등) → T맵 0 · 완료로 셈(종전 그대로 · 다음 곳 알림 1)', JSON.stringify(tg));
    const lab2 = await p.evaluate(() => { window.__rd(); const c = document.querySelector('.student-card[data-mid="2"]'); const sp = c && [...c.querySelectorAll('span')].find((s) => /픽업 완료/.test(s.textContent)); return sp ? sp.textContent.trim() : ''; });
    say(lab2 === '픽업 완료', '  토글로 끈 카드는 시각 없이 「픽업 완료」', lab2);
    await ctx.close();
  }
  console.log('════ 물류 카드 — 단추 그대로(등원 픽업완료 0)');
  {
    const { ctx, p } = await boot(b, CASES[3], 'driver');
    const has = await p.evaluate(() => { const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses)); window.__rd(); const ac = document.getElementById('app-content'); return { btn: /✅ 픽업완료/.test(ac.innerHTML), cards: ac.querySelectorAll('.student-card').length }; });
    say(!has.btn && has.cards === 7, '  물류 운행 화면(카드 7)에 픽업완료 단추 0', JSON.stringify(has));
    await ctx.close();
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
