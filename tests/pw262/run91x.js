/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-X(v417) 실제 크롬 — 출발 알림 창 글의 「HH:MM 출발」 = 실제로 누른 때(누르기 전엔 창 연 때) · 도착 예정도 같은 기준
   업종 넷 × 시계 17:18(코스 출발 10:00 과 다르게):
   ⓐ 창을 열면 「17:18 출발」(10:00 아님) · 물류·택배 마지막 곳 = 17:18 + 계획 초 · 학원·공공 업체 도착 = 17:18 + 업체 칸 초
   ⓑ 17:20 에 「보내기」 → 서버로 departAt = 누른 때 · 창 글도 「17:20 출발」로 다시 맞춤
   ⓒ 17:30 에 다시 열기 → 처음 누른 17:20 그대로(「이미 갔어요」 뒤도 같음) · 도착 예정 17:20 기준
   ⓓ 코스에 정해 둔 출발(10:00)은 코스 자료에 그대로
   대조: COS_RUN91X_ALL_OLD=1 → 28e861d 판(창 글 = 10:00)에서 ⓐⓑⓒ 실패
   ★ 바깥 요청 0 · sendMsgApi·liveStart 가짜 · 시계는 page.clock.setFixedTime(Date 만 · 타이머는 그대로) */
const fs = require('fs'), cp = require('child_process');
const { chromium } = require('playwright');
const REF = '28e861d', OLD = COS_ROOT + '/_ref91x_old.html';
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(66) + (got == null ? '' : String(got).replace(/\n/g, ' ⏎ ').slice(0, 170))); };
const KST = (h, m) => { const d = new Date(); const y = d.getFullYear(), mo = d.getMonth(), da = d.getDate(); return new Date(Date.UTC(y, mo, da, h - 9, m, 0)).getTime(); };
async function boot(b, page, biz) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.clock.setFixedTime(KST(17, 18));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + page, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof showSharePanel === 'function' && typeof sendDepartNotify === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window.LIVE_APP_ON = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = (biz === 'delivery') ? '' : 'c1'; currentDay = todayDay(); driveLeg = (biz === 'academy') ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = (biz === 'delivery') ? [] : [{ id: 'c1', name: 'A반', depart: '10:00', arrive: '10:30' }];
    const D = todayDay();
    members = [1, 2, 3].map((i) => ({ id: i, name: 'm' + i, days: [D], courseId: (biz === 'delivery') ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(departChainKey()); } catch (e) {}
    window.__sent = []; window.__pre = [];
    window.alert = function () {}; window.showToast = function () {}; window.openTmap = function () {};
    window.sendMsgApi = async function (api, body) { const sp = document.getElementById('share-pre'); window.__pre.push(sp ? sp.textContent : ''); window.__sent.push(JSON.parse(JSON.stringify(body))); return { ok: true, sent: (body.ids || []).length, already: 0, nophone: 0, failed: 0, skipped: 0, live: 0 }; };
    window.liveStart = function () { return Promise.resolve(true); }; window.liveCan = function () { return false; };
    window.liveReroute = function () {}; window.liveAutoDep = function () {};
    window.saveCarState = function () { return Promise.resolve(true); };
    document.getElementById('drive-screen').style.display = 'flex';
    optimizedOrder = [1, 2, 3].map((id) => legView(members.find((m) => m.id === id)));
    /* 계획 — 출발부터 초(10분·20분·30분 · 업체 도착 40분) · 출발 시각 셈은 아직 0(_departAt 없음) */
    const sec = { 1: 600, 2: 1200, 3: 1800 }; sec[ETA_DEST_ID] = 2400;
    _etaPlan = { order: optimizedOrder, sec: sec, slot: etaSlotNow(), day: todayStr() };
    _departAt = 0; etaRecalc();
  }, { biz });
  return { ctx, p };
}
const preText = (p) => p.evaluate(() => { const el = document.getElementById('share-pre') || document.querySelector('#share-content > div'); return el ? el.textContent : ''; });
(async () => {
  let page = COS_ROOT + '/index.html';
  if (process.env.COS_RUN91X_ALL_OLD) { fs.writeFileSync(OLD, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 })); page = OLD; console.log('대조: ' + REF + ' 판'); }
  const b = await chromium.launch();
  try {
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
      console.log('════ ' + biz);
      const tag = biz.slice(0, 5);
      const lg = biz === 'logistics' || biz === 'delivery';
      const { ctx, p } = await boot(b, page, biz);
      /* ⓐ 창 열기 17:18 */
      await p.evaluate(() => showSharePanel());
      const t1 = await preText(p);
      say(/17:18 출발/.test(t1) && !/10:00 출발/.test(t1), tag + ' ⓐ 창 글 출발 = 창 연 때 17:18(코스 10:00 아님)', t1);
      if (lg) say(/마지막 곳 도착 예정: 17:48/.test(t1), tag + '   마지막 곳 도착 예정 = 17:18 + 30분 = 17:48', t1);
      else say(/도착예정: 17:58/.test(t1), tag + '   업체 도착 예정 = 17:18 + 40분 = 17:58(코스 10:30 아님)', t1);
      /* ⓑ 17:20 보내기 */
      await p.clock.setFixedTime(KST(17, 20));
      await p.evaluate(() => { sendDepartNotify(true); });
      await p.waitForFunction(() => window.__sent.length > 0, {}, { timeout: 8000 }).catch(() => {});
      const s = await p.evaluate(() => ({ sent: window.__sent[0] || null, pre: window.__pre[0] || '', dep: _departAt }));
      say(!!s.sent && Number(s.sent.departAt) === s.dep && s.dep === (await p.evaluate(() => Date.now())), tag + ' ⓑ 서버로 departAt = 누른 때(17:20)', JSON.stringify(s.sent && { departAt: s.sent.departAt, mode: s.sent.mode }));
      say(/17:20 출발/.test(s.pre), tag + '   보낼 때 창 글도 17:20 으로 다시 맞춤', s.pre);
      /* ⓒ 17:30 다시 열기 → 처음 누른 17:20 · 「이미 갔어요」 */
      await p.clock.setFixedTime(KST(17, 30));
      await p.evaluate(() => showSharePanel());
      const t3 = await preText(p);
      say(/17:20 출발/.test(t3), tag + ' ⓒ 다시 열기 17:30 → 처음 누른 17:20 그대로', t3);
      if (lg) say(/마지막 곳 도착 예정: 17:50/.test(t3), tag + '   마지막 곳 = 17:20 + 30분', t3);
      else say(/도착예정: 18:00/.test(t3), tag + '   업체 도착 = 17:20 + 40분', t3);
      await p.evaluate(() => { window.__sent.length = 0; sendDepartNotify(true); });
      await new Promise((r) => setTimeout(r, 400));
      const again = await p.evaluate(() => ({ n: window.__sent.length, dep: _departAt }));
      await p.evaluate(() => showSharePanel());
      const t4 = await preText(p);
      say(again.n === 0 && /17:20 출발/.test(t4), tag + '   「이미 갔어요」 뒤도 17:20 · 새로 보냄 0', 'n=' + again.n + ' ' + t4);
      /* ⓓ 코스 자료 그대로 */
      const cd = await p.evaluate(() => (courses[0] && courses[0].depart) || '');
      say(lg && biz === 'delivery' ? cd === '' : cd === '10:00', tag + ' ⓓ 코스에 정해 둔 출발은 그대로', cd);
      say(!p.__errs.length, tag + '   오류 0', p.__errs.join('|'));
      await ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(OLD); } catch (e) {} }
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { try { fs.unlinkSync(OLD); } catch (e2) {} console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
