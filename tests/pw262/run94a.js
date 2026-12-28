/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드94-A(v443) 실제 크롬 — 근태·급여 고침 여섯
   ① 4대보험 요율을 급여 달마다(11월분 금액 그대로 · 12월분 장기요양 13.14 · 2027-01 · 저장 「그 달 급여부터」 · 손으로 바꾼 업체 · 3.3% · 화면=엑셀=카톡)
   ② 지난 날·앞날 출퇴근 단추(지금 시각 안 적음 · 시각 창 · 앞날 막음 · 지울 때 확인 · 취소)
   ③ 지난 날 「퇴근 미체크」·오늘 「근무중」 ④ 월 집계 퇴근 미체크 N일 · 급여상세·엑셀·카톡 줄
   ⑤ 날짜 내역 퇴근 km = 계기판 기록만 ⑥ 자동 퇴근(채움·안 채움 까닭·밤샘·끊김·두 기기·지움·고침·계기판 넣기·기사 한 줄)
   ⓞ 옛 판(29acd7e)으로 같은 장면 재현(대조)
   ★ 바깥 요청 차단 · 실서버 0 · 시계는 2026-12-27 KST 로 못 박는다 */
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const { execSync } = require('child_process');
const ORG = 'biz_acme';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const OLD_REF = process.env.COS_RUN94A_OLD || require('../thisref.js').thisRef(442) || '29acd7e';   /* 92-V 커밋 — 제목 (v442) 로 찾는다 */
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(66) + (got == null ? '' : String(got).slice(0, 110))); };
/* ★ 94-D: 이 묶음은 94-A 회차 기록 — 새 쪽도 그 커밋(94-D 가 「공식 값과 같은 손값은 그해까지만」으로 바꿈) */
const NEW_REF = process.env.COS_RUN94A_NEW || require('../thisref.js').thisRef(443) || '8469c78';
const NEW_FILE = (() => { const f = require('path').join(COS_ROOT, 'tests', 'pw262', '_new94a.html'); fs.writeFileSync(f, execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 })); return f.replace(/\\/g, '/'); })();
const OLD_FILE = (() => { const f = require('path').join(COS_ROOT, 'tests', 'pw262', '_old94a.html'); fs.writeFileSync(f, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 })); return f.replace(/\\/g, '/'); })();

function seed(biz, opt) {
  opt = opt || {};
  const STAFF = [
    { id: 'st1', name: '김직원', phone: '', hourlyWage: 10000, mealAllow: 0, taxMode: 'insure4', breakAuto: false, baseIn: '09:00', baseOut: '18:00' },
    { id: 'st2', name: '박직원', phone: '', hourlyWage: 10000, mealAllow: 0, taxMode: 'free33', breakAuto: false, baseIn: '', baseOut: '' },
    { id: 'st3', name: '최야간', phone: '', hourlyWage: 10000, mealAllow: 0, taxMode: 'free33', breakAuto: false, baseIn: '22:00', baseOut: '06:00' }
  ];
  const CARS = [{ id: 'car1', name: '1호차', driver: '문기사' }];
  const PAY = { car1: { hourlyWage: 12000, mealAllow: 0, taxMode: 'free33', baseIn: '09:00', baseOut: '18:00' } };
  const ATT1 = Object.assign({ '2026-11-12': { in: '09:00', out: '18:00' }, '2026-12-24': { in: '18:05' }, '2026-12-25': { in: '08:50' },
    '2026-12-23': { in: '08:55', out: '18:10' } }, opt.att1 || {});
  const SATT = Object.assign({ 'st1_2026-11-10': { in: '09:00', out: '18:00' }, 'st1_2026-11-28': { in: '09:00' }, 'st1_2026-12-10': { in: '09:00', out: '18:00' },
    'st1_2026-12-26': { in: '08:51' }, 'st2_2026-12-26': { in: '09:00' }, 'st3_2026-12-26': { in: '22:10' }, 'st1_2026-12-27': { in: '08:40' } }, opt.satt || {});
  const CL = { records: [ { id: 'f1', carId: 'car1', type: 'fuel', date: '2026-12-23', odo: 287909, liters: 30, amount: 50000, item: '주유' } ], plans: {} };
  const ORGSET = Object.assign({ name: 'A업체', bizType: biz, destName: 'A업체', destLat: 37.44, destLon: 126.65 }, opt.org || {});
  return `(function(){
  window.__srv={}; window.__srv['${ORG}']={ 'data/members': [], 'data/cars': ${JSON.stringify(CARS)}, 'data/courses': [],
    'data/org': ${JSON.stringify(ORGSET)}, 'data/orgDriver': ${JSON.stringify(ORGSET)}, 'data/migration': { carState:true, at:1 },
    'data/staff': ${JSON.stringify(STAFF)}, 'data/staffAtt': ${JSON.stringify(SATT)}, 'data/notices': [], 'data/payments': {},
    'data/driverPay': ${JSON.stringify(PAY)}, 'data/payrollManual': { holidays:{}, cars:{} },
    'carState/car1': { ride:{}, rideOff:{}, carlog:${JSON.stringify(CL)}, delivDone:{}, dropDone:{}, att: ${JSON.stringify(ATT1)} } };
  ${opt.offline ? "try{ Object.defineProperty(navigator, 'onLine', { get:function(){ return false; } }); }catch(e){}" : ''}
  window.__tx=0;
  window._db={}; window._fbReady=true;
  function boxOf(o){ window.__srv[o]=window.__srv[o]||{}; return window.__srv[o]; }
  function pathOf(a){ return Array.prototype.slice.call(a,1); }
  function dec(d){ return (d && d.value!==undefined)? JSON.parse(d.value) : d; }
  function snapOf(b,k){ var h=Object.prototype.hasOwnProperty.call(b,k); return { exists:function(){return h;}, id:k.split('/').pop(), data:function(){return {value:JSON.stringify(b[k])};} }; }
  window._firestore={ doc:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/')}; },
    collection:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/'), col:true}; },
    getDoc:async function(ref){ return snapOf(boxOf(ref.org), ref.key); },
    getDocs:async function(ref){ var b=boxOf(ref.org), pre=ref.key+'/'; var ks=Object.keys(b).filter(function(k){ return k.indexOf(pre)===0; });
      return { forEach:function(cb){ ks.forEach(function(k){ cb(snapOf(b,k)); }); }, docs:[], size:ks.length, empty:!ks.length }; },
    setDoc:async function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); }, updateDoc:async function(){}, deleteDoc:async function(ref){ delete boxOf(ref.org)[ref.key]; },
    deleteField:function(){}, serverTimestamp:function(){ return Date.now(); },
    runTransaction:async function(db,fn){ window.__tx++; if(window.__beforeTx) window.__beforeTx(); return await fn({ get:async function(ref){ return snapOf(boxOf(ref.org), ref.key); }, set:function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); }, update:function(){}, delete:function(ref){ delete boxOf(ref.org)[ref.key]; } }); },
    onSnapshot:function(){ return function(){}; }, query:function(){ return arguments[0]; }, where:function(){ return {}; }, orderBy:function(){ return {}; }, limit:function(){ return {}; } };
  window.alert=function(m){ (window.__a=window.__a||[]).push(String(m)); }; window.confirm=function(){return true;}; window.open=function(){return null;};
})();`;
}
async function boot(b, biz, opt) {
  opt = opt || {};
  const ctx = await b.newContext({ viewport: { width: opt.w || 360, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage();
  p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  await p.clock.setFixedTime(new Date(opt.now || '2026-12-27T10:00:00+09:00'));
  await p.addInitScript(seed(biz, opt));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.goto('file:///' + (opt.old ? OLD_FILE : NEW_FILE), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderAdminTab === 'function', {}, { timeout: 25000 });
  if (!opt.old) await p.waitForFunction(() => !!window.XLSX, {}, { timeout: 25000 }).catch(() => {});
  await p.evaluate(async ({ ORG, biz, ro }) => {
    window.__toasts = []; window.showToast = function (m) { window.__toasts.push(String(m)); };
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    window._userBizType = biz; currentMode = 'admin';
    window._userPaidUntil = Date.now() + 9e9; window._userUid = 'OWNER'; window._userOrgId = ORG;
    window._isDriverAcct = false; window._isHelperAcct = false;
    if (ro) _readOnlyMode = true;
    try { initApp(); } catch (e) {}
    for (let i = 0; i < 80 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 400));
  }, { ORG, biz, ro: !!opt.ro });
  p.__ctx = ctx;
  return p;
}
const srvAtt = (p) => p.evaluate((ORG) => { const b = window.__srv[ORG]; return { s: b['data/staffAtt'], c: (b['carState/car1'] || {}).att }; }, ORG);
const openAtt = (p, ds) => p.evaluate(async (ds) => { switchAdminTab(otHostTab()); await new Promise((r) => setTimeout(r, 150)); setAttDate(ds); await new Promise((r) => setTimeout(r, 150)); }, ds);
const hostText = (p) => p.evaluate(() => { const h = document.getElementById('driver-att-host') || document.getElementById('admin-content'); return h ? h.innerText.replace(/\s+/g, ' ') : ''; });
const rowOf = (p, name) => p.evaluate((name) => { const h = document.getElementById('driver-att-host') || document.getElementById('admin-content'); const el = Array.from(h.querySelectorAll('div')).filter((d) => d.innerText && d.innerText.indexOf(name) === 0 && d.querySelector('button')).pop(); return el ? el.closest('[style*="border-radius:10px"]').innerText.replace(/\s+/g, ' ') : ''; }, name);

(async () => {
  const b = await chromium.launch();

  console.log('════ ⓞ 옛 판(' + OLD_REF + ') 재현');
  {
    const p = await boot(b, 'logistics', { old: true });
    const r = await p.evaluate(() => {
      const a = buildPayrollData('2026-11').rates, c = buildPayrollData('2027-01').rates;
      return { a: a.ltc, c: c.ltc, cnp: c.np };
    });
    say(r.a === 12.95 && r.c === 12.95 && r.cnp === 4.75, '옛 판: 요율 한 벌 — 2026-11·2027-01 모두 장기요양 12.95 · 국민연금 4.75', JSON.stringify(r));
    await openAtt(p, '2026-12-26');
    const t1 = await hostText(p);
    say(/김직원.*출근 08:51 · 근무중/.test(t1), '옛 판: 지난 날(12-26) 퇴근 없음이 「근무중」', (t1.match(/김직원[^]{0,40}/) || [''])[0]);
    const w = await p.evaluate(async () => { toggleDriverAtt('st1', 'out'); await new Promise((r) => setTimeout(r, 200)); return (loadDriverAtt()['st1_2026-12-26'] || {}).out || ''; });
    say(w === '10:00', '옛 판: 12-26 을 보며 「퇴근」 → 지금 시각 10:00 이 12-26 에 적힘', w);
    const del = await p.evaluate(async () => { toggleDriverAtt('st1', 'in'); await new Promise((r) => setTimeout(r, 200)); return JSON.stringify(loadDriverAtt()['st1_2026-12-26'] || null); });
    say(del === '{"out":"10:00"}', '옛 판: 찍힌 출근을 한 번 누르면 묻지 않고 지워짐', del);
    const det = await p.evaluate(() => attCalDetailHtml('2026-12-23').replace(/<[^>]+>/g, ''));
    say(/📏 287,909km/.test(det), '옛 판: 12-23 주유 km 가 날짜 내역 계기판 자리에(퇴근으로 읽힘)', (det.match(/📏[^·]*/) || [''])[0]);
    await p.__ctx.close();
  }

  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    console.log('\n════ ' + biz);
    const p = await boot(b, biz);
    /* ① 요율 */
    const R = await p.evaluate(() => {
      const f = (ym) => { const D = buildPayrollData(ym); const P = D.cars.find((x) => x.car.id === 'st1'); return { r: D.rates, ded: P.ded, dd: P.dedDetail, total: P.total }; };
      return { nov: f('2026-11'), dec: f('2026-12'), jan: f('2027-01') };
    });
    say(R.nov.r.ltc === 12.95 && R.dec.r.ltc === 13.14 && R.jan.r.ltc === 13.9 && R.jan.r.np === 5 && R.jan.r.ei === 0.9, '① 11월분 12.95 · 12월분 13.14 · 2027-01 국민연금 5.0·장기요양 13.90·고용 0.9', JSON.stringify([R.nov.r, R.dec.r.ltc, R.jan.r]));
    if (biz === 'academy') {
      const o = await boot(b, biz, { old: true });
      const O = await o.evaluate(() => JSON.stringify(buildPayrollData('2026-11').cars.map((P) => [P.car.id, P.total, P.ded, P.net, P.dedDetail])));
      const N2 = await p.evaluate(() => JSON.stringify(buildPayrollData('2026-11').cars.map((P) => [P.car.id, P.total, P.ded, P.net, P.dedDetail])));
      say(O === N2, '① 2026년 11월분 금액 = 옛 판과 같음(사람마다 합계·공제·실급여)', N2.slice(0, 90));
      await o.__ctx.close();
    }
    /* 패널 · 저장 「그 달 급여부터」 */
    await openAtt(p, '2026-12-27');
    const pan = await p.evaluate(async () => { payYmPick('2027-01'); await new Promise((r) => setTimeout(r, 120));
      return { note: (document.getElementById('ins-ym-note') || {}).innerText, ei: !!document.getElementById('ins-ei-note'), btn: Array.from(document.querySelectorAll('button')).map((x) => x.innerText).find((t) => /급여부터 저장/.test(t)), ym: document.getElementById('pay-export-ym').value, ltc: document.getElementById('ins-ltc').value }; });
    say(pan.note === '2027년 1월 급여에 쓰는 요율' && pan.btn === '2027년 1월 급여부터 저장' && pan.ym === '2027-01' && pan.ltc === '13.9' && pan.ei, '① 달을 바꾸면 칸·글·단추가 그 달로 · 고용보험 안내', JSON.stringify(pan));
    const sv = await p.evaluate(async () => { document.getElementById('ins-ei').value = '1.0'; saveInsRates(); await new Promise((r) => setTimeout(r, 150));
      return { by: orgSettings.insRatesBy, dec: buildPayrollData('2026-12').cars.find((x) => x.car.id === 'st1').ded, jan: buildPayrollData('2027-01').rates, feb: buildPayrollData('2027-02').rates.ei, toast: window.__toasts.slice(-1)[0] }; });
    say(sv.dec === R.dec.ded && sv.jan.ei === 1 && sv.feb === 1 && sv.by && sv.by['2027-01'] && sv.by['2027-01'].ltc === 13.9, '① 2027-01 부터 고용 1.0 저장 → 12월분 공제 그대로 · 1·2월분 1.0', JSON.stringify([sv.dec, R.dec.ded, sv.jan.ei, sv.feb]));
    say(/2027년 1월 급여부터/.test(sv.toast || ''), '① 저장 알림 「○○○○년 ○월 급여부터」', sv.toast);
    /* saveOrgInfo 가 달별 요율을 지우지 않는다 */
    const keep = await p.evaluate(async () => { switchAdminTab('settings'); await new Promise((r) => setTimeout(r, 200)); try { saveOrgInfo(); } catch (e) { return 'err ' + e.message; } return JSON.stringify(orgSettings.insRatesBy); });
    say(/2027-01/.test(keep), '① 사용자 정보 저장(saveOrgInfo) 뒤에도 달별 요율 그대로', keep.slice(0, 60));
    /* 3.3% 사람 · 화면 = 엑셀 = 카톡 */
    const same = await p.evaluate(async () => {
      const D = buildPayrollData('2026-12'); const P = D.cars.find((x) => x.car.id === 'st1'), Q = D.cars.find((x) => x.car.id === 'st2');
      let aoa = null; const X = window.XLSX; if (X) { const o = X.utils.aoa_to_sheet; X.utils.aoa_to_sheet = function (a) { aoa = a; return o.apply(this, arguments); }; X.writeFile = function () {}; exportPayrollDetail('2026-12'); X.utils.aoa_to_sheet = o; }
      const rr = aoa ? aoa.find((r) => r[0] === '국민연금(%)') : null;
      const ps = buildPayslipData('2026-12', 'st1');
      openPayrollView('2026-12'); await new Promise((r) => setTimeout(r, 150));
      const pv = (document.getElementById('pv-modal') || {}).innerText || '';
      const old = !!document.getElementById('pv-ins-old'); const note = Array.from(document.querySelectorAll('#pv-modal .pv-att-note')).map((e) => e.innerText).join(' | ');
      closePayrollView();
      return { ded: P.ded, q: Q.ded === Math.round(Q.total * 0.033), xls: rr ? rr[5] : (X ? 'x' : 'noxlsx'), ps: ps ? (ps.ded !== undefined ? ps.ded : ps.net) : null, net: P.net, pv: pv.indexOf((P.ded || 0).toLocaleString()) >= 0, old, note, aoaNote: aoa ? aoa.filter((r) => typeof r[4] === 'string' && /퇴근 미체크|자동 퇴근/.test(r[4])).map((r) => r[4]).join(' | ') : '' };
    });
    say(same.q && same.xls === 13.14 && same.pv && same.old, '① 3.3% 공제 그대로 · 엑셀 요율표 13.14 · 화면 금액 · 「11월분까지는 12.95%」', JSON.stringify([same.q, same.xls, same.pv, same.old]));
    /* ⑥ 자동 퇴근 */
    const A = await srvAtt(p);
    say(A.s['st1_2026-12-26'].out === '18:00' && A.s['st1_2026-12-26'].outAuto === true, '⑥ 직원 12-26(토) 출근만 → 서버에 퇴근 18:00 · outAuto', JSON.stringify(A.s['st1_2026-12-26']));
    say(A.c['2026-12-25'].out === '18:00' && A.c['2026-12-25'].outAuto === true, '⑥ 기사 12-25 출근만 → 서버 carState 퇴근 18:00 · 자동', JSON.stringify(A.c['2026-12-25']));
    say(!A.c['2026-12-24'].out, '⑥ 기사 12-24 출근 18:05(기본 퇴근보다 늦음) → 안 채움', JSON.stringify(A.c['2026-12-24']));
    say(!A.s['st2_2026-12-26'].out, '⑥ 기본 퇴근 없는 직원 → 안 채움', JSON.stringify(A.s['st2_2026-12-26']));
    say(A.s['st3_2026-12-26'].out === '06:00' && A.s['st3_2026-12-26'].outAuto, '⑥ 밤샘 기본(22~06) 12-26 22:10 → 다음 날 06:00 지나 채움', JSON.stringify(A.s['st3_2026-12-26']));
    say(!A.s['st1_2026-11-28'].out && !A.s['st1_2026-12-27'].out, '⑥ 11-28(12-01 앞)·오늘 12-27 → 안 채움', JSON.stringify([A.s['st1_2026-11-28'], A.s['st1_2026-12-27']]));
    say(A.c['2026-12-23'].out === '18:10' && !A.c['2026-12-23'].outAuto, '⑥ 이미 찍은 퇴근은 그대로', JSON.stringify(A.c['2026-12-23']));
    /* ③·⑥ 보이기 */
    await openAtt(p, '2026-12-26');
    const t = await hostText(p);
    say(/김직원.*퇴근 18:00 자동/.test(t), '⑥ 목록 「퇴근 18:00 자동」', (t.match(/김직원[^]{0,50}/) || [''])[0]);
    say(/박직원.*퇴근 미체크 기본 퇴근 시각을 넣어 주세요/.test(t), '③ 지난 날 퇴근 없음 = 「퇴근 미체크」 + 까닭(기본 퇴근 없음)', (t.match(/박직원[^]{0,60}/) || [''])[0]);
    say(/퇴근 미체크 1일\(시간에 안 들어감\) 12\/26/.test(t) && /자동 퇴근 \d+일/.test(t), '④ 월 집계 「퇴근 미체크 1일(시간에 안 들어감) 12/26」 · 「자동 퇴근 N일」', (t.match(/박직원 직원:[^]{0,70}/) || [''])[0]);
    const red = await p.evaluate(() => { const e = document.querySelector('#driver-att-host .att-miss, #admin-content .att-miss'); return e ? getComputedStyle(e).color : ''; });
    say(red === 'rgb(240, 68, 56)', '③ 퇴근 미체크 글 빨강', red);
    await openAtt(p, '2026-12-27');
    const t2 = await hostText(p);
    say(/김직원.*출근 08:40 · 근무중/.test(t2), '③ 오늘은 「근무중」', (t2.match(/김직원[^]{0,40}/) || [''])[0]);
    const cal = await p.evaluate(() => { const s = attCalStats(2026, 12); return { d26: s['2026-12-26'], d27: s['2026-12-27'] }; });
    say(cal.d26.auto === true && cal.d26.warn === true && cal.d27.warn === false, '③ 달력: 12-26 「자동」+⚠(박직원 미체크) · 오늘 ⚠ 없음', JSON.stringify(cal));
    const det = await p.evaluate(() => attCalDetailHtml('2026-12-25').replace(/<[^>]+>/g, '') + ' || ' + attCalDetailHtml('2026-12-23').replace(/<[^>]+>/g, ''));
    say(/퇴근 18:00 자동/.test(det) && /📏 퇴근 계기판 미입력/.test(det), '⑥ 날짜 내역 자동 · 기사 퇴근 계기판 미입력 + 넣기', det.slice(0, 90));
    say(/마지막 기록 287,909km\(주유\)/.test(det) && !/퇴근 287,909/.test(det), '⑤ 12-23 주유 km = 「마지막 기록 287,909km(주유)」(퇴근 아님)', (det.match(/📏[^|]*/g) || []).join(' / '));
    say(/퇴근 미체크/.test(same.note) && /자동 퇴근/.test(same.note) && /퇴근 미체크/.test(same.aoaNote) && /자동 퇴근/.test(same.aoaNote), '④⑥ 급여상세·엑셀 줄 「⚠ 퇴근 미체크」·「⏱ 자동 퇴근」', same.note.slice(0, 90));
    const ks = await p.evaluate(async () => { pvYm = '2026-12'; openPayslipShare('st1'); await new Promise((r) => setTimeout(r, 200)); const t = (document.getElementById('invShareSheet') || {}).innerText || ''; try { document.getElementById('invShareSheet').remove(); } catch (e) {} return t.replace(/\s+/g, ' '); });
    say(/자동 퇴근 12\/26/.test(ks), '⑥ 카톡 확인창 「자동 퇴근 12/26」', (ks.match(/자동 퇴근[^)]*\)/) || [''])[0]);
    const ot = await p.evaluate(() => payOtPendingList().filter((r) => /2026-12-2[56]/.test(r.ds)).length);
    say(ot === 0, '⑥ 자동 퇴근 날은 「초과 인정 대기」에 안 들어감', ot);
    /* 기본 시간을 바꿔도 이미 채운 날 그대로 */
    const bc = await p.evaluate(async () => { const l = loadStaff(); l[0].baseOut = '19:00'; saveStaff(l); attAutoFill(); await new Promise((r) => setTimeout(r, 200)); return loadDriverAtt()['st1_2026-12-26'].out; });
    say(bc === '18:00', '⑥ 기본 퇴근을 19:00 으로 바꿔도 채운 날 18:00 그대로', bc);
    /* 넣기 → 그날 날짜 · 표시 사라짐 */
    const of = await p.evaluate(async () => { openOdoFillAdmin('car1', '2026-12-25'); const el = document.getElementById('odo-fill-v'); el.value = '288,100'; saveOdoFillAdmin('car1', '2026-12-25'); await new Promise((r) => setTimeout(r, 200));
      const r = loadCarlog().records.find((x) => x.type === 'odo' && x.carId === 'car1'); return { r: r && [r.date, r.odo], miss: /퇴근 계기판 미입력/.test(attCalDetailHtml('2026-12-25')), modal: !!document.getElementById('odo-fill-modal') }; });
    say(of.r && of.r[0] === '2026-12-25' && of.r[1] === 288100 && !of.miss && !of.modal, '⑥ 「넣기」 → 12-25 날짜 계기판 288,100 · 표시 사라짐', JSON.stringify(of));
    /* ✏ 시각으로 고치면 자동 표시 빠짐 */
    const ed = await p.evaluate(async () => { openAttTimeEdit('st3', '2026-12-26'); document.getElementById('att-t-out').value = '06:30'; saveAttTimeEdit('st3', '2026-12-26'); await new Promise((r) => setTimeout(r, 200)); return JSON.stringify(loadDriverAtt()['st3_2026-12-26']); });
    say(ed === '{"in":"22:10","out":"06:30"}', '⑥ 「✏ 시각」으로 고치면 outAuto 빠짐', ed);
    /* 지운 뒤 다시 열어도 안 채움 */
    const dl = await p.evaluate(async () => { setAttDate('2026-12-26'); toggleDriverAtt('st1', 'out'); const shown = document.getElementById('confirm-modal').style.display; const msg = document.querySelector('#confirm-modal div div:nth-child(2)').textContent;
      const cb = _confirmCallback; closeConfirmModal(); const kept = !!loadDriverAtt()['st1_2026-12-26'].out;
      toggleDriverAtt('st1', 'out'); _confirmCallback(); closeConfirmModal(); await new Promise((r) => setTimeout(r, 200)); attAutoFill(); await new Promise((r) => setTimeout(r, 200));
      return { shown, msg, kept, after: loadDriverAtt()['st1_2026-12-26'] }; });
    say(dl.shown === 'flex' && dl.msg === '김직원 12-26 퇴근 18:00 을 지울까요?' && dl.kept, '② 찍힌 퇴근을 누르면 확인 창 · 취소면 그대로', JSON.stringify([dl.shown, dl.msg, dl.kept]));
    say(dl.after && !dl.after.out && dl.after.noAuto === true, '⑥ 자동 퇴근을 지우면 noAuto · 다시 열어도 안 채움', JSON.stringify(dl.after));
    /* ② 지난 날 빈 단추 → 시각 창 · 앞날 막음 · 오늘 지금 시각 */
    const tg = await p.evaluate(async () => {
      setAttDate('2026-12-24'); toggleDriverAtt('st2', 'in'); const m1 = !!document.getElementById('att-time-modal'); const w1 = loadDriverAtt()['st2_2026-12-24'] || null; closeAttTimeEdit();
      setAttDate('2026-12-30'); toggleDriverAtt('st2', 'in'); const w2 = loadDriverAtt()['st2_2026-12-30'] || null; const m2 = !!document.getElementById('att-time-modal');
      setAttDate('2026-12-27'); toggleDriverAtt('st2', 'in'); const w3 = (loadDriverAtt()['st2_2026-12-27'] || {}).in || '';
      return { m1, w1, w2, m2, w3, toast: window.__toasts.slice(-1)[0] };
    });
    say(tg.m1 && !tg.w1, '② 지난 날 빈 「출근」 → 시각 창(지금 시각 안 적음)', JSON.stringify([tg.m1, tg.w1]));
    say(!tg.w2 && !tg.m2, '② 앞날 「출근」 → 막음(기록 0 · 창 0)', JSON.stringify([tg.w2, tg.toast]));
    say(tg.w3 === '10:00', '② 오늘 새로 찍기는 지금대로 한 번에(10:00)', tg.w3);
    const fu = await p.evaluate(() => { openAttTimeEdit('st2', '2026-12-29'); document.getElementById('att-t-in').value = '09:00'; window.__a = []; saveAttTimeEdit('st2', '2026-12-29'); closeAttTimeEdit(); return [window.__a[0] || '', !!loadDriverAtt()['st2_2026-12-29']]; });
    say(/앞날/.test(fu[0]) && !fu[1], '② 시각 창도 앞날은 막음', JSON.stringify(fu));
    /* 기사 화면 한 줄 · 도우미 0 */
    const dr = await p.evaluate(() => { const a = loadDriverAtt(); a['car1_2026-12-22'] = { in: '09:00', out: '18:00', outAuto: true }; localStorage.setItem('tkd_driver_att', JSON.stringify(a));
      window._driverCarId = 'car1'; const h1 = driverPunchBarHtml(); window._isHelperAcct = true; window._driverStaffId = 'st1'; const h2 = driverPunchBarHtml(); window._isHelperAcct = false; window._driverCarId = null;
      return [h1.replace(/<[^>]+>/g, ''), /drv-odo-miss/.test(h2)]; });
    say(/12\/22 퇴근 계기판을 안 넣었어요 · 넣기/.test(dr[0]) && !dr[1], '⑥ 기사 화면 「12/22 퇴근 계기판을 안 넣었어요 · 넣기」 · 도우미 0', dr[0].slice(-40));
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    say(ov <= 0, '360 넘침 0', ov);
    say(p.__errs.length === 0, '페이지 오류 0', JSON.stringify(p.__errs));
    await p.__ctx.close();
  }

  console.log('\n════ ⑥ 막는 때 · 두 기기 · 손으로 바꾼 요율');
  {
    const p = await boot(b, 'logistics', { offline: true });
    const A = await srvAtt(p);
    say(!A.s['st1_2026-12-26'].out && !A.c['2026-12-25'].out, '⑥ 끊긴 상태로 열기 → 안 채움', JSON.stringify([A.s['st1_2026-12-26'], A.c['2026-12-25']]));
    await p.__ctx.close();
    const q = await boot(b, 'logistics', { ro: true });
    const B = await srvAtt(q);
    say(!B.s['st1_2026-12-26'].out, '⑥ 이용 기간 끝(읽기 전용) → 안 채움', JSON.stringify(B.s['st1_2026-12-26']));
    await q.__ctx.close();
    const w = await boot(b, 'logistics', { now: '2026-12-27T04:00:00+09:00' });
    const C = await srvAtt(w);
    say(!C.s['st3_2026-12-26'].out && C.s['st1_2026-12-26'].out === '18:00', '⑥ 04:00 에 열면 밤샘(06:00 전)은 아직 · 낮 근무는 채움', JSON.stringify([C.s['st3_2026-12-26'], C.s['st1_2026-12-26']]));
    const wt = await w.evaluate(async () => { switchAdminTab(otHostTab()); await new Promise((r) => setTimeout(r, 100)); setAttDate('2026-12-26'); await new Promise((r) => setTimeout(r, 100)); return (document.getElementById('driver-att-host') || document.getElementById('admin-content')).innerText.replace(/\s+/g, ' '); });
    say(/최야간.*출근 22:10 · 근무중 \(밤샘/.test(wt), '③ 밤샘 아직 = 「근무중(밤샘 …)」', (wt.match(/최야간[^]{0,50}/) || [''])[0]);
    await w.__ctx.close();
    /* 두 기기 — 쓰기 직전에 다른 기기가 퇴근을 찍었으면 그만둔다 */
    const d = await boot(b, 'logistics', { satt: { 'st1_2026-12-26': { in: '08:51' } } });
    const D2 = await d.evaluate(async (ORG) => {
      const s = window.__srv[ORG]; s['data/staffAtt']['st1_2026-12-20'] = { in: '09:00' };
      const a = loadDriverAtt(); a['st1_2026-12-20'] = { in: '09:00' }; localStorage.setItem('tkd_driver_att', JSON.stringify(a)); _saSetBase(JSON.parse(JSON.stringify(s['data/staffAtt'])));
      window.__beforeTx = function () { s['data/staffAtt']['st1_2026-12-20'] = { in: '09:00', out: '18:40' }; window.__beforeTx = null; };
      attAutoFill(); await new Promise((r) => setTimeout(r, 300));
      return s['data/staffAtt']['st1_2026-12-20'];
    }, ORG);
    say(D2.out === '18:40' && !D2.outAuto, '⑥ 두 기기 — 그 사이 다른 기기가 찍은 퇴근 18:40 을 자동이 덮지 않음', JSON.stringify(D2));
    const D3 = await d.evaluate(() => { const p = { put: { '2026-12-20': { out: '18:00', outAuto: true, _auto: 1 } }, drop: [] };
      const a = _csAttApply({ '2026-12-20': { in: '09:00' } }, JSON.parse(JSON.stringify(p))), b2 = _csAttApply({ '2026-12-20': { in: '09:00', noAuto: true } }, JSON.parse(JSON.stringify(p)));
      const df = _csAttDiff({ x: { in: '1' } }, { x: { in: '1', out: '18:00', outAuto: true } }); return JSON.stringify([a, b2, df]); });
    say(D3 === '[{"2026-12-20":{"in":"09:00","out":"18:00","outAuto":true}},{"2026-12-20":{"in":"09:00","noAuto":true}},{"put":{"x":{"out":"18:00","outAuto":true,"_auto":1}},"drop":[]}]', '⑥ 조건부 얹기 표(출근만 → 채움 · noAuto → 안 채움 · 차이표 _auto)', D3.slice(0, 100));
    await d.__ctx.close();
    /* 둘째 기기로 다시 열어도 결과 같음 */
    const e1 = await boot(b, 'public');
    const s1 = JSON.stringify(await srvAtt(e1));
    const n2 = await e1.evaluate(() => attAutoFill());
    const s2 = JSON.stringify(await srvAtt(e1));
    say(n2 === 0 && s1 === s2, '⑥ 다시 돌려도(두 번째 기기) 바뀐 것 0', n2);
    await e1.__ctx.close();
    /* 손으로 바꾼 옛 요율은 덮지 않는다 · 12.95 는 옛 기본값 */
    const h = await boot(b, 'academy', { org: { insRates: { np: 4.5, hi: 3.595, ltc: 13.14, ei: 0.9 } } });
    const H = await h.evaluate(() => [buildPayrollData('2026-11').rates, buildPayrollData('2027-01').rates]);
    say(H[0].np === 4.5 && H[0].ltc === 13.14 && H[1].np === 4.5 && H[1].ltc === 13.14, '① 손으로 바꾼 옛 값(국민연금 4.5·장기요양 13.14) → 모든 달 그대로', JSON.stringify(H));
    await h.__ctx.close();
    const g = await boot(b, 'academy', { org: { insRates: { np: 4.75, hi: 3.595, ltc: 12.95, ei: 0.9 } } });
    const G = await g.evaluate(() => [buildPayrollData('2026-11').rates.ltc, buildPayrollData('2026-12').rates.ltc]);
    say(G[0] === 12.95 && G[1] === 13.14, '① 저장된 장기요양이 정확히 12.95 → 옛 기본값(12월분부터 13.14)', JSON.stringify(G));
    await g.__ctx.close();
  }
  await b.close();
  try { fs.unlinkSync(OLD_FILE); } catch (e) {}
  try { fs.unlinkSync(NEW_FILE); } catch (e) {}
  console.log('\n' + (bad ? '✘ 실패 ' + bad + ' / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})();
