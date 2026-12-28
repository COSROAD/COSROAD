/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-F(v423) — 등원(학원·공공): 학원 앞에서 셈해도 「학원 도착 예정」 (크롬 · 가짜 시계 · 가짜 rc-quick · 실제 티맵 0)
   ① 학원·공공 등원 × (학원 100m 안 / 멀리) × (자동 순서 / 정한 순서 / 앞끝 고정 / 남은 집 1곳)
      100m 안 = route 1번 · 끝 좌표 = 업체 주소 · 「도착」 = 마지막 집 + 머묾 60초 + 구간 300초 / 멀리 = route 0번 · 끝점 = 업체 주소(종전)
   ② 최종 도착지를 다른 곳으로 둔 학원: 등원 route 끝 = 업체 주소 / 하원 본 요청 끝 = 최종 도착지
   ③ route 실패: 집 예정 그대로 · 위 「도착」 「–」 · 순서 목록 「예정 못 셈」 / 셈 전 = 코스 도착(종전)
   ④ 92-B: 30분 지나면 학원 도착도 같이 밀림 · 계획 칸(tkd_eta_plan)에 남음 · 관리자 기기(차량 기록) 같은 값
   ⑤ 하원 「끄기」 뒤 등원으로 바꿔도 등원 도착 나옴
   ⑥ 대조 5ec07e2 — 100m 안 = route 0번 · 「도착」 = 코스 시각(재현)
   ⑦ 하원·물류·택배 요청 본문·부름 수 = 5ec07e2 와 같음
   캡처: 학원 등원 390 두 장(셈 됨 / 예정 못 셈) */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process'), path = require('path');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 150) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92F_OLD || '5ec07e2';
const SHOTS = process.env.COS_SHOT_DIR || '';
const ORG = [37.4205124958959, 126.6788953669], FAR = [37.47, 126.74], FINAL = [37.39, 126.60];
const T0 = new Date('2026-12-23T08:00:00+09:00').getTime();
const fileNew = COS_ROOT + '/_run92f_new.html', fileOld = COS_ROOT + '/_run92f_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));
const HM = (ms) => { const d = new Date(ms + 9 * 3600e3); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };

async function openPage(b, file, o) {
  const at = o.at || ORG;
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul', permissions: ['geolocation'], geolocation: { latitude: at[0], longitude: at[1] } }));
  const p = await ctx.newPage(); const st = { calls: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.clock.install({ time: T0 });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    let body = { ok: true };
    if (/rc-quick/.test(u)) {
      st.calls.push({ action: q.action, raw: r.request().postData() || '', ex: q.ex, ey: q.ey, n: (q.vias || []).length });
      const n = (q.vias || []).length;
      if (q.action === 'route') body = st.routeFail ? { ok: false, message: 'T맵 오류 (500) 1005' } : { ok: true, timeSec: 300, distanceM: 2000 };
      else body = { ok: true, order: (q.vias || []).map((_, i) => i), stops: (q.vias || []).map((_, i) => ({ i, sec: 600 * (i + 1) })), endSec: 600 * (n + 1), timeSec: 900 };
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof optimizeRoute === 'function' && typeof etaRecalc === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ o, ORG, FINAL }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    const biz = o.biz, lg = biz === 'logistics' || biz === 'delivery';
    window._userBizType = biz; window._firstSyncOk = true;
    if (o.mode === 'driver') { window._driverOrg = biz + '_t92f'; window._isDriverAcct = true; window._driverCarId = 'car1'; window._auth = { currentUser: { uid: 'drv_x', isAnonymous: false, getIdToken: async () => 'DRV' } }; }
    else window._userOrgId = biz + '_t92f';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: ORG[0], destLon: ORG[1], destName: '본사', name: '시험' }   /* ★ 95-E: 「학원」은 물류·택배에서 옛 처음 값으로 읽혀 「회사」·「터미널」이 된다 — 옛 처음 값이 아닌 이름으로 견줌 */, o.final ? { finalName: '차고', finalLat: FINAL[0], finalLon: FINAL[1] } : {});
    currentMode = o.mode; currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = o.leg || 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = lg ? [] : [{ id: 'c1', name: '1코스', depart: '08:00', arrive: '08:50' }];
    const D = todayDay(), n = o.n || 3;
    members = [['가', 37.4561, 126.7021], ['나', 37.4312, 126.6598], ['다', 37.4012, 126.7333]].slice(0, n).map((s, i) => ({ id: i + 1, name: s[0], days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + (i + 1), on: true, offOn: true, location: 'L', lat: s[1], lon: s[2] }));
    const g = getFbOrgId(); localStorage.setItem('tkd_members__' + g, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + g, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + g, JSON.stringify(courses));
    const slot = routeOrderSlot();
    if (o.order === 'fixed') { const m = {}; m[slot] = members.map((x) => String(x.id)); localStorage.setItem(routeOrderKey(), JSON.stringify(m)); }
    if (o.order === 'pin') { const m = {}; m[slot] = { first: '1', last: '' }; localStorage.setItem(routeFixKey(), JSON.stringify(m)); }
    window.alert = () => {}; window.saveCarState = () => Promise.resolve(true);
    switchTab('drive');
  }, { o, ORG, FINAL });
  return { ctx, p, st };
}
async function calc(D) {
  await D.p.click('#optimize-btn'); await D.p.clock.runFor(1500);
  await D.p.waitForFunction(() => Object.keys(etaMap || {}).length > 0, {}, { timeout: 15000 }).catch(() => {});
  await D.p.clock.runFor(500);
  return D.p.evaluate(() => {
    const arrCell = [...document.querySelectorAll('#drive-screen .summary-item')].filter((it) => (it.querySelector('.summary-label') || {}).textContent === '도착').map((it) => it.querySelector('.summary-num').textContent)[0] || '';
    const destRow = [...document.querySelectorAll('#drive-screen .route-stop')].filter((r) => r.querySelector('.stop-dot.dest') && !r.classList.contains('ret-row') && /도착/.test((r.querySelector('.stop-name') || {}).textContent || '')).map((r) => (r.querySelector('.stop-name + div') || {}).textContent || '')[0] || '';
    return { eta: Object.assign({}, etaMap), sec: Object.assign({}, (_etaPlan && _etaPlan.sec) || {}), cf: !!(_etaPlan && _etaPlan.coFail), arrCell, destRow, now: Date.now() };
  });
}
const routeCalls = (st) => st.calls.filter((c) => c.action === 'route');

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 등원 × 100m 안/멀리 × 순서 넷');
    for (const biz of ['academy', 'public']) {
      for (const order of ['auto', 'fixed', 'pin', 'one']) {
        const D = await openPage(b, fileNew, { biz, mode: 'driver', order: order === 'one' ? '' : order, n: order === 'one' ? 1 : 3, at: ORG });
        const r = await calc(D);
        const rc = routeCalls(D.st), lastSec = Math.max(...Object.keys(r.sec).filter((k) => k !== '__org').map((k) => r.sec[k]));
        ck('★ ' + biz + ' ' + order + ' · 학원 100m 안 — route 1번 · 끝 = 업체 주소', [rc.length, rc[0] && Math.abs(rc[0].ex - ORG[1]) < 1e-6, rc[0] && Math.abs(rc[0].ey - ORG[0]) < 1e-6].join(' '), '1 true true');
        ck('  ' + biz + ' ' + order + ' 「도착」 = 마지막 집 + 60초 + 300초 · 위 칸 = 그 값', [r.sec.__org === lastSec + 60 + 300, r.arrCell === r.eta.__org, r.destRow === r.eta.__org].join(' '), 'true true true');
        ck('  ' + biz + ' ' + order + ' 페이지 오류 0', D.st.errs.join(' | '), '');
        if (SHOTS && biz === 'academy' && order === 'auto') { fs.mkdirSync(SHOTS, { recursive: true }); await D.p.evaluate(() => { const r = [...document.querySelectorAll('#drive-screen .route-stop')].find((x) => x.querySelector('.stop-dot.dest') && /도착/.test((x.querySelector('.stop-name') || {}).textContent || '')); if (r) r.scrollIntoView({ block: 'center' }); }); await D.p.screenshot({ path: path.join(SHOTS, 'academy_390_등원_셈됨.png') }); }
        await D.ctx.close();
      }
      {
        const D = await openPage(b, fileNew, { biz, mode: 'driver', at: FAR });
        const r = await calc(D); const main = D.st.calls.find((c) => c.action !== 'route');
        ck('★ ' + biz + ' 멀리 — route 0번 · 본 요청 끝 = 업체 주소 · 도착 = endSec 칸', [routeCalls(D.st).length, main && Math.abs(main.ex - ORG[1]) < 1e-6, !!r.eta.__org, r.arrCell === r.eta.__org].join(' '), '0 true true true');
        await D.ctx.close();
      }
    }

    console.log('\n════ ② 최종 도착지 다른 곳');
    {
      const D = await openPage(b, fileNew, { biz: 'academy', mode: 'driver', at: ORG, final: true });
      await calc(D); const rc = routeCalls(D.st);
      ck('★ 등원 — route 끝 = 업체 주소(최종 도착지 아님)', rc[0] && Math.abs(rc[0].ex - ORG[1]) < 1e-6 && Math.abs(rc[0].ex - FINAL[1]) > 1e-3, true);
      await D.ctx.close();
      const E = await openPage(b, fileNew, { biz: 'academy', mode: 'driver', at: ORG, final: true, leg: 'dropoff' });
      await calc(E); const main = E.st.calls.find((c) => c.action !== 'route');
      ck('  하원 — 본 요청 끝 = 최종 도착지 · route 0번', [main && Math.abs(main.ex - FINAL[1]) < 1e-6, routeCalls(E.st).length].join(' '), 'true 0');
      await E.ctx.close();
    }

    console.log('\n════ ③ route 실패 · 셈 전');
    {
      const D = await openPage(b, fileNew, { biz: 'academy', mode: 'driver', at: ORG });
      const pre = await D.p.evaluate(() => [...document.querySelectorAll('#drive-screen .summary-item')].filter((it) => (it.querySelector('.summary-label') || {}).textContent === '도착').map((it) => it.querySelector('.summary-num').textContent)[0]);
      ck('  셈 전 — 「도착」 = 코스 시각(종전)', pre, '08:50');
      D.st.routeFail = true;
      const r = await calc(D);
      ck('★ route 실패 — 집 예정 셋 그대로 · 위 「도착」 「–」 · 목록 「예정 못 셈」 · coFail', [['1', '2', '3'].every((k) => /^\d\d:\d\d$/.test(r.eta[k] || '')), r.arrCell, r.destRow, r.cf].join(' | '), 'true | – | 예정 못 셈 | true');
      if (SHOTS) { await D.p.evaluate(() => { const r = [...document.querySelectorAll('#drive-screen .route-stop')].find((x) => x.querySelector('.stop-dot.dest') && /도착/.test((x.querySelector('.stop-name') || {}).textContent || '')); if (r) r.scrollIntoView({ block: 'center' }); }); await D.p.screenshot({ path: path.join(SHOTS, 'academy_390_등원_예정못셈.png') }); }
      await D.ctx.close();
    }

    console.log('\n════ ④ 92-B 밀기 · 남음 · 관리자');
    {
      const D = await openPage(b, fileNew, { biz: 'academy', mode: 'driver', at: ORG });
      const r = await calc(D);
      await D.p.clock.runFor(30 * 60 * 1000);
      const r2 = await D.p.evaluate(() => ({ org: etaMap.__org, now: Date.now(), plan: JSON.parse(localStorage.getItem(etaPlanKey()) || '{}'), rec: localStorage.getItem(etaCalcKey()) }));
      const want = HM(r2.now + r.sec.__org * 1000);
      ck('★ 30분 뒤 — 학원 도착도 지금 + 그 초(손셈)', r2.org, want);
      ck('  계획 칸(tkd_eta_plan)에 __org 초가 남음(새로 받기 뒤 되살림 재료)', Object.values(r2.plan).some((v) => v && v.sec && Number(v.sec.__org) === r.sec.__org), true);
      const A = await openPage(b, fileNew, { biz: 'academy', mode: 'admin', at: FAR });
      await A.p.clock.setFixedTime(r2.now);
      const eA = await A.p.evaluate((rec) => { localStorage.setItem(etaCalcKey(), rec); _etaPlan = null; optimizedOrder = null; etaRecalc(); return etaMap.__org; }, r2.rec);
      ck('★ 관리자 기기(차량 기록) — 학원 도착 같은 값 · 차 좌표 받음 0', [eA === r2.org, A.st.calls.length].join(' '), 'true 0');
      await A.ctx.close(); await D.ctx.close();
    }

    console.log('\n════ ⑤ 하원 끄기 뒤 등원');
    {
      const D = await openPage(b, fileNew, { biz: 'academy', mode: 'driver', at: ORG, leg: 'dropoff' });
      await D.p.evaluate(() => { retToggle(false); driveLeg = 'pickup'; optimizedOrder = null; _etaPlan = null; renderDrive(); });
      const r = await calc(D);
      ck('★ 하원 「끄기」 뒤 등원 — route 1번 · 학원 도착 나옴', [routeCalls(D.st).length, !!r.eta.__org, r.arrCell === r.eta.__org].join(' '), '1 true true');
      await D.ctx.close();
    }

    console.log('\n════ ⑥ 대조 ' + OLD);
    {
      const O = await openPage(b, fileOld, { biz: 'academy', mode: 'driver', at: ORG });
      const r = await calc(O);
      ck('★ 옛 판 100m 안 — route 0번 · 학원 도착 없음 · 「도착」 = 코스 시각', [routeCalls(O.st).length, !!r.eta.__org, r.arrCell].join(' '), '0 false 08:50');
      await O.ctx.close();
    }

    console.log('\n════ ⑦ 하원·물류·택배 요청 = ' + OLD);
    for (const [biz, leg, at] of [['academy', 'dropoff', ORG], ['public', 'dropoff', ORG], ['logistics', 'pickup', ORG], ['delivery', 'pickup', ORG], ['logistics', 'pickup', FAR], ['academy', 'dropoff', FAR]]) {
      const N = await openPage(b, fileNew, { biz, mode: 'driver', at, leg }); await calc(N);
      const O = await openPage(b, fileOld, { biz, mode: 'driver', at, leg }); await calc(O);
      const pick = (st) => st.calls.map((c) => c.action + ':' + c.raw).join('\n');
      ck('  ' + biz + ' ' + leg + (at === FAR ? ' 멀리' : ' 100m 안') + ' — 부름 수·본문 바이트 같음', [N.st.calls.length === O.st.calls.length, pick(N.st) === pick(O.st)].join(' '), 'true true');
      await N.ctx.close(); await O.ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('────────────────────────────────────────');
  console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
