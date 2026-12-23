/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-B(v421) — 셈한 뒤 출발하지 않고 시간이 지나면 도착 예정도 함께 밀리게 (크롬 · 가짜 시계 · 바깥 요청 모두 가짜 · 실제 티맵 0)
   4업종 × 기사 폰(🔀 = 지금 위치 셈 · 09:00) → 시계 09:30
   ⓪ 92-A 판(6a198ad) 재현 — 30분 지나도 값 그대로 · 첫 곳 예정이 지난 시각
   ① 안 떠남 — 모든 곳 = 09:30 + 그곳 초(손셈과 분 단위 같음) · 티맵 다시 부름 0 · 1분 틱에 renderDrive 0번 · 화면 글자(카드·목록·「도착」) = 새 값
      관리자 기기(차량 기록만) = 기사 폰과 같은 값 · 대조: 92-A 판 관리자 = 09:00 기준 그대로
   ② 떠난 뒤(출발 알림 누름)·공유 꺼짐 — 지난 시각 0 · 첫 곳 = 지금 · 뒤 곳 같은 만큼 밀림
   ③ 공유 중(서버 값) — 서버 값 그대로 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 150) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92B_OLD || '6a198ad';
const ORG = [37.4205124958959, 126.6788953669];
const BIZ = ['academy', 'public', 'logistics', 'delivery'];
const T0 = new Date('2026-12-23T09:00:00+09:00').getTime();
const fileNew = COS_ROOT + '/_run92b_new.html', fileOld = COS_ROOT + '/_run92b_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));
const HM = (ms) => { const d = new Date(ms + 9 * 3600e3); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
const hmMs = (hm) => { const [h, m] = String(hm).split(':').map(Number); return new Date('2026-12-23T' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':00+09:00').getTime(); };

async function openPage(b, file, st) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul', permissions: ['geolocation'], geolocation: { latitude: ORG[0] + 0.01, longitude: ORG[1] + 0.01 } }));
  const p = await ctx.newPage(); st = st || { rc: 0, errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.clock.install({ time: T0 });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    let body = { ok: true };
    if (/rc-quick/.test(u)) { st.rc++; const n = (q.vias || []).length; body = q.action === 'route' ? { ok: true, timeSec: 300 } : { ok: true, order: (q.vias || []).map((_, i) => i), stops: (q.vias || []).map((_, i) => ({ i, sec: 600 * (i + 1) })), endSec: 600 * (n + 1), timeSec: 900 }; }
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof optimizeRoute === 'function' && typeof etaRecalc === 'function', {}, { timeout: 25000 });
  return { ctx, p, st };
}
async function setup(p, biz, mode) {
  await p.evaluate(({ biz, ORG, mode }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    const lg = biz === 'logistics' || biz === 'delivery';
    window._userBizType = biz; window._firstSyncOk = true;
    if (mode === 'driver') { window._driverOrg = biz + '_t92b'; window._isDriverAcct = true; window._driverCarId = 'car1'; window._auth = { currentUser: { uid: 'drv_x', isAnonymous: false, getIdToken: async () => 'DRV' } }; }
    else { window._userOrgId = biz + '_t92b'; }
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: ORG[0], destLon: ORG[1], destName: '프리존', name: '시험' });
    currentMode = mode; currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = lg ? [] : [{ id: 'c1', name: '1코스', depart: '09:00', arrive: '09:50' }];
    const D = todayDay();
    members = [['가', 37.4561, 126.7021], ['나', 37.4312, 126.6598], ['다', 37.4012, 126.7333]].map((s, i) => ({ id: i + 1, name: s[0], days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + (i + 1), on: true, offOn: true, location: 'L', lat: s[1], lon: s[2] }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    window.alert = () => {}; window.saveCarState = () => Promise.resolve(true);
    document.getElementById('drive-screen').style.display = 'flex'; document.getElementById('bottom-action').style.display = 'flex'; renderDrive();
  }, { biz, ORG, mode });
}
const etaOf = (p) => p.evaluate(() => JSON.stringify(etaMap || {}));
async function calcAt9(D) {
  await D.p.click('#optimize-btn'); await D.p.clock.runFor(800);
  await D.p.waitForFunction(() => Object.keys(etaMap || {}).length > 0, {}, { timeout: 15000 }).catch(() => {});
  return D.p.evaluate(() => ({ eta: Object.assign({}, etaMap), sec: Object.assign({}, (_etaPlan && _etaPlan.sec) || {}), now: Date.now() }));
}

(async () => {
  const b = await chromium.launch();
  try {
    for (const biz of BIZ) {
      console.log('════ ' + biz);
      /* ⓪ 92-A 판 */
      {
        const O = await openPage(b, fileOld); await setup(O.p, biz, 'driver');
        const a = await calcAt9(O);
        await O.p.clock.runFor(30 * 60 * 1000);
        const e2 = JSON.parse(await etaOf(O.p)), now = await O.p.evaluate(() => Date.now());
        const first = Object.keys(a.eta).filter((k) => k !== '__org').map((k) => hmMs(e2[k])).sort((x, y) => x - y)[0];
        ck('★ ⓪ ' + OLD + ' 판 — 30분 지나도 값 그대로 · 첫 곳 예정 < 지금', [JSON.stringify(a.eta) === JSON.stringify(e2), first < now].join(' '), 'true true');
        await O.ctx.close();
      }
      /* ① 안 떠남 */
      const D = await openPage(b, fileNew); await setup(D.p, biz, 'driver');
      const a = await calcAt9(D);
      ck('  셈 됨(09:00) · 곳 수', Object.keys(a.eta).length >= 3, true);
      const rc0 = D.st.rc;
      await D.p.evaluate(() => { window.__rd = 0; const r = window.renderDrive; window.renderDrive = function () { window.__rd++; return r.apply(this, arguments); }; });
      await D.p.clock.runFor(30 * 60 * 1000);
      const s = await D.p.evaluate(() => ({ eta: Object.assign({}, etaMap), now: Date.now(), rd: window.__rd,
        cards: [...document.querySelectorAll('.card-eta')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()),
        arr: [...document.querySelectorAll('#drive-screen .summary-item')].filter((it) => (it.querySelector('.summary-label') || {}).textContent === '도착').map((it) => it.querySelector('.summary-num').textContent)[0] || '' }));
      const want = {}; Object.keys(a.sec).forEach((k) => { want[k] = HM(s.now + a.sec[k] * 1000); });
      const wantNoOrg = Object.assign({}, want);
      ck('★ ① 안 떠남 — 모든 곳 = 09:30 + 그곳 초(손셈과 분 단위 같음)', JSON.stringify(Object.keys(want).sort().map((k) => s.eta[k])), JSON.stringify(Object.keys(want).sort().map((k) => want[k])));
      ck('  첫 곳 > 지금(지난 시각 0)', Object.keys(s.eta).every((k) => hmMs(s.eta[k]) >= s.now - 60000), true);
      ck('  티맵 다시 부름 0 · 1분 틱 renderDrive 0번', (D.st.rc - rc0) + ' ' + s.rd, '0 0');
      const shownIds = Object.keys(s.eta).filter((k) => k !== '__org');
      ck('  카드 ⏱ 글자 = 새 값(바뀐 글자만)', shownIds.every((k) => s.cards.some((c) => c.indexOf(s.eta[k]) >= 0)) && s.cards.length > 0, true);
      const arrWant = await D.p.evaluate(() => etaArrText());
      ck('  위 「도착」 칸 = 새 값', s.arr, arrWant);
      /* 관리자 기기 — 차량 기록만 */
      const rec = await D.p.evaluate(() => localStorage.getItem(etaCalcKey()));
      const A = await openPage(b, fileNew); await A.p.clock.setFixedTime(s.now); await setup(A.p, biz, 'admin');
      const eA = await A.p.evaluate((rec) => { localStorage.setItem(etaCalcKey(), rec); _etaPlan = null; optimizedOrder = null; etaRecalc(); return Object.assign({}, etaMap); }, rec);
      ck('★ ① 관리자 기기(차량 기록 b·s) = 기사 폰과 같은 값', JSON.stringify(Object.keys(want).sort().map((k) => eA[k])), JSON.stringify(Object.keys(want).sort().map((k) => s.eta[k])));
      await A.ctx.close();
      const A0 = await openPage(b, fileOld); await A0.p.clock.setFixedTime(s.now); await setup(A0.p, biz, 'admin');
      const recOld = JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(rec)).map(([k, v]) => [k, { day: v.day, at: v.at, eta: v.eta }])));
      const eA0 = await A0.p.evaluate((rec) => { localStorage.setItem(etaCalcKey(), rec); _etaPlan = null; optimizedOrder = null; etaRecalc(); return Object.assign({}, etaMap); }, recOld);
      ck('  대조 ' + OLD + ' 판 관리자(옛 기록 꼴) — 셈 때 글자 그대로', JSON.stringify(eA0) === JSON.stringify(JSON.parse(recOld)[Object.keys(JSON.parse(recOld))[0]].eta), true);
      await A0.ctx.close();
      /* ② 떠난 뒤 · 공유 꺼짐 — 09:30 에 다시 셈(09:30) → 출발 알림 누름 → 30분 지남(10:00) */
      {
        const a2 = await calcAt9(D);
        await D.p.evaluate(() => { _departAt = Date.now(); etaPlanStore(); etaRecalc(); });
        const before = await D.p.evaluate(() => Object.assign({}, etaMap));
        await D.p.clock.runFor(30 * 60 * 1000);
        const s2 = await D.p.evaluate(() => ({ eta: Object.assign({}, etaMap), now: Date.now() }));
        const ks = Object.keys(before);
        const firstOld = Math.min(...ks.map((k) => hmMs(before[k])));
        const sh = Math.max(0, s2.now - firstOld);
        const want2 = ks.map((k) => HM(hmMs(before[k]) + sh));
        ck('★ ② 떠난 뒤·공유 꺼짐 — 지난 시각 0 · 첫 곳 = 지금 · 뒤 곳 같은 만큼', JSON.stringify(ks.map((k) => s2.eta[k])), JSON.stringify(want2));
        ck('  첫 곳 = 지금(분)', HM(Math.min(...ks.map((k) => hmMs(s2.eta[k])))), HM(s2.now));
        void a2;
      }
      /* ③ 공유 중 — 서버 값 */
      {
        const s3 = await D.p.evaluate(() => { const now = Date.now(); _srvEta = { car: String(currentCarId), at: now, reta: { '1': now + 7 * 60e3, '2': now + 19 * 60e3, '3': now + 33 * 60e3 } }; etaRecalc(); const o = Object.assign({}, etaMap); _srvEta = null; return { o, now }; });
        ck('★ ③ 공유 중 — 서버 값 그대로', [s3.o['1'], s3.o['2'], s3.o['3']].join(' '), [HM(s3.now + 7 * 60e3), HM(s3.now + 19 * 60e3), HM(s3.now + 33 * 60e3)].join(' '));
      }
      ck('  페이지 오류 0', D.st.errs.join(' | '), '');
      await D.ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('────────────────────────────────────────');
  console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
