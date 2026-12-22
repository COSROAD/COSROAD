/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-W(v416) 실제 크롬 — 「이미 출발 알림이 갔어요」·「오늘 보낼 곳 없어요」 [확인] 뒤 출발 알림 창(share-modal)도 닫힌다
   업종 넷 × (이미 갔어요 · 보낼 곳 없음 · 보낸 길) × (앱 · 웹) : 창 안 보임 · 차례 = 알림 → 창 닫기 → T맵(91-G 그대로) · 오류 0
   대조: COS_RUN91W_ALL_OLD=1 → 91-V 커밋(64e7afb) 판으로 돌리면 「이미 갔어요」·「보낼 곳 없음」 창이 남아 실패
   ★ 바깥 요청 0 · sendMsgApi·liveStart 가짜 · openTmap 은 차례만 적음
   ★ 「보낼 곳 없음」은 departFirstOpen 을 null 로 바꿔 끼운다(남은 곳은 그대로 — 91-G 「보낼 곳 0 이어도 남은 곳 있으면 T맵」 길) */
const fs = require('fs'), cp = require('child_process');
const { chromium } = require('playwright');
const REF = '64e7afb', OLD = COS_ROOT + '/_ref91w_old.html';
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 160))); };
async function boot(b, page, biz, mode) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + page, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof tmapAfterDepart === 'function' && typeof sendDepartNotify === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, mode }) => {
    const lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window.LIVE_APP_ON = true;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.44, destLon: 126.65, destName: '본사', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = (biz === 'academy') ? 'dropoff' : 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3].map((i) => ({ id: i, name: 'm' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    try { localStorage.removeItem(departChainKey()); } catch (e) {}
    window.__seq = []; window.__toast = [];
    const mOpen = () => { const el = document.getElementById('share-modal'); return !!el && getComputedStyle(el).display !== 'none'; };
    window.__mOpen = mOpen;
    window.openTmap = function (o2) { if (o2 && o2.auto) window.__seq.push('tmap' + (mOpen() ? '(창 열림)' : '')); };
    window.showToast = function (t, opts) { window.__toast.push(String(t)); if (opts && opts.action) window.__seq.push('tmap띠' + (mOpen() ? '(창 열림)' : '')); };
    window.alert = function (t) { window.__seq.push('alert:' + String(t).slice(0, 20)); };
    const _cm = window.closeModal; window.closeModal = function (id) { if (id === 'share-modal') window.__seq.push('close'); return _cm(id); };
    window.sendMsgApi = async function (api, body) { return { ok: true, sent: (body.ids || []).length, already: 0, nophone: 0, failed: 0, skipped: 0, live: 0 }; };
    window.liveStart = function () { return Promise.resolve(true); }; window.liveCan = function () { return false; };
    window.liveReroute = function () {}; window.liveAutoDep = function () {};
    window.saveCarState = function () { return Promise.resolve(true); };
    if (mode === 'app') window.CosroadNative = { startLive: function () { return 'pending'; }, stopLive: function () { return 'ok'; }, openTmap: function () { return 'ok'; } };
    document.getElementById('drive-screen').style.display = 'flex';
    optimizedOrder = [1, 2, 3].map((id) => legView(members.find((m) => m.id === id)));
  }, { biz, mode });
  return { ctx, p };
}
/* 출발 알림 창을 연 상태에서 누름 → 차례·창 */
async function press(p, prep) {
  await p.evaluate((prep) => {
    window.__seq.length = 0; try { _tmapAfterDepAt = 0; } catch (e) {}
    if (prep === 'none') window.departFirstOpen = function () { return null; };
    const el = document.getElementById('share-modal'); el.classList.add('show'); el.style.display = 'flex';
    sendDepartNotify(true);
  }, prep);
  await new Promise((r) => setTimeout(r, 400));
  return p.evaluate(() => ({ open: window.__mOpen(), seq: window.__seq.slice() }));
}
const W = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let page = COS_ROOT + '/index.html';
  if (process.env.COS_RUN91W_ALL_OLD) { fs.writeFileSync(OLD, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 })); page = OLD; console.log('대조: ' + REF + ' 판'); }
  const b = await chromium.launch();
  try {
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
      console.log('════ ' + biz);
      for (const mode of ['app', 'web']) {
        const tag = biz.slice(0, 5) + ' ' + mode.padEnd(4);
        const { ctx, p } = await boot(b, page, biz, mode);
        const want = (seq, re) => seq.length >= 3 && re.test(seq[0]) && seq[1] === 'close' && /^tmap/.test(seq[2]) && !/창 열림/.test(seq[2]);
        /* ① 보낸 길(종전에도 닫힘 — 같은 차례인지) */
        const r1 = await press(p, 'sent');
        say(!r1.open && want(r1.seq, /^alert:📩 출발 알림/), tag + ' 보낸 길 — 알림 → 창 닫기 → T맵', JSON.stringify(r1.seq));
        await W(2100);
        /* ② 다시 누름 「이미 갔어요」 */
        const r2 = await press(p, 'already');
        say(!r2.open, tag + ' ★ 「이미 갔어요」 [확인] 뒤 출발 알림 창 안 보임', JSON.stringify(r2));
        say(want(r2.seq, /^alert:📩 m1에 이미 출발 알림/), tag + '   차례 = 알림 → 창 닫기 → T맵(91-G 그대로)', JSON.stringify(r2.seq));
        await W(2100);
        /* ③ 오늘 보낼 곳 없음 */
        const r3 = await press(p, 'none');
        say(!r3.open, tag + ' ★ 「오늘 보낼 곳 없어요」 [확인] 뒤 창 안 보임', JSON.stringify(r3));
        say(want(r3.seq, /^alert:오늘 보낼/), tag + '   차례 = 알림 → 창 닫기 → T맵(남은 곳 있음)', JSON.stringify(r3.seq));
        say(!p.__errs.length, tag + '   오류 0', p.__errs.join('|'));
        await ctx.close();
      }
    }
  } finally { await b.close(); try { fs.unlinkSync(OLD); } catch (e) {} }
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { try { fs.unlinkSync(OLD); } catch (e2) {} console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
