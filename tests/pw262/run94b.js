/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드94-B(v447) 실제 크롬 — 자정 넘긴 퇴근(앱 쪽) · 서버 답은 가짜(route) · 운영 api 0
   ① 기사 화면 2027-01-01 00:30 · 어제(12-31) 08:51 출근만 → 「🌆 어제(12/31) 퇴근」 단추 켜짐(옛 판 v446 = 꺼짐 · 대조) · 안내 글
   ② 누름 → checkout 요청 · 답 {out, date 12-31, prev} → 폰 기록 12-31 퇴근 · 토스트 「어제(12/31) 퇴근」 · 계기판 칸 저장 = 12-31 계기판
   ③ 자동 퇴근 날도 단추 · 진짜 퇴근이 outAuto 지움 · 16시간 넘으면 단추 꺼짐 · 오늘 출근 있으면 종전
   ④ 409 noin 글 · already 토스트 ⑤ PIN 판 기사·직원 「어제(12/31) 퇴근」 · 계기판 날짜 ⑥ 출석 기기(물류) 「어제(12/31) 퇴근」 */
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const { execSync } = require('child_process');
const ORG = 'biz_acme';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const OLD_REF = process.env.COS_RUN94B_OLD || require('../thisref.js').thisRef(446) || 'e2a3f64';   /* 바로 앞 커밋(94-D v446) */
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(66) + (got == null ? '' : String(got).slice(0, 140))); };
const NEW_FILE = COS_ROOT + '/index.html';
const OLD_FILE = (() => { const f = require('path').join(COS_ROOT, 'tests', 'pw262', '_old94b.html'); fs.writeFileSync(f, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 })); return f.replace(/\\/g, '/'); })();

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

/* 기사 화면으로 바꾼다(같은 페이지) · 서버 답은 __reply(차례대로) · 보낸 본문은 __sent */
async function asDriver(p, att) {
  await p.evaluate((att) => {
    localStorage.setItem('tkd_driver_att', JSON.stringify(att));
    window._isDriverAcct = true; window._driverOrg = 'biz_acme'; window._driverCarId = 'car1'; window._userOrgId = null;
    window._auth = { currentUser: { uid: 'drv_biz_acme_car1', isAnonymous: false, getIdToken: async () => 'tok' } };
    window.tabAuthOk = function () { return true; };
    window.dropPendGate = function (c, fn) { fn(); };
    currentMode = 'driver'; currentCarId = 'car1';
    try { switchTab('drive'); } catch (e) {}
    renderDrive();
  }, att);
}
async function serve(p, replies) {
  p.__sent = []; p.__replies = replies.slice();
  await p.route('https://cosroad.vercel.app/api/driver-auth', (r) => {
    try { p.__sent.push(JSON.parse(r.request().postData() || '{}')); } catch (e) { p.__sent.push({}); }
    const rp = p.__replies.shift() || { status: 200, body: { ok: true, kind: 'done' } };
    r.fulfill({ status: rp.status || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(rp.body) });
  });
}
const btns = (p) => p.evaluate(() => [...document.querySelectorAll('#app-content button')].filter((b) => /출근|퇴근/.test(b.textContent)).slice(0, 2).map((b) => b.textContent.trim() + (b.disabled ? '(꺼짐)' : '(켜짐)')).join(' | '));
const msg = (p) => p.evaluate(() => { const e = document.getElementById('drv-punch-msg'); return e ? e.textContent.trim() : ''; });
const localAtt = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('tkd_driver_att') || '{}'));
const NOW0 = '2027-01-01T00:30:00+09:00';

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 기사 화면 단추 — 2027-01-01 00:30 · 어제 08:51 출근만');
    for (const [tag, old] of [['옛 판', true], ['새 판', false]]) {
      const p = await boot(b, 'logistics', { now: NOW0, old: old });
      await asDriver(p, { 'car1_2026-12-31': { in: '08:51' } });
      const t = await btns(p);
      if (old) say(/^🌅 출근\(켜짐\) \| 🌆 퇴근\(꺼짐\)$/.test(t), '  (재현) 옛 판 — 퇴근 단추 꺼짐(어제 퇴근할 길 0)', t);
      else {
        say(t === '🌅 출근(켜짐) | 🌆 어제(12/31) 퇴근(켜짐)', '★ 새 판 — 「🌆 어제(12/31) 퇴근」 켜짐 · 출근도 켜짐', t);
        say(/어제\(12\/31\) 퇴근을 안 눌렀어요/.test(await msg(p)), '★ 안내 글', await msg(p));
      }
      say(p.__errs.length === 0, '  ' + tag + ' 페이지 오류 0', p.__errs.join(' | '));
      await p.__ctx.close();
    }

    console.log('\n════ ② 누름 → 답의 날짜로 기록 · 계기판도 그날');
    {
      const p = await boot(b, 'logistics', { now: NOW0 });
      await asDriver(p, { 'car1_2026-12-31': { in: '08:51' } });
      await serve(p, [{ body: { ok: true, kind: 'out', time: '00:30', date: '2026-12-31', prev: true } }]);
      await p.evaluate(() => driverPunch('checkout'));
      await p.waitForTimeout(500);
      const sent = p.__sent.map((x) => x.action).join(',');
      const la = await localAtt(p);
      const toast = await p.evaluate(() => (window.__toasts || []).join(' | '));
      say(sent === 'checkout', '★ 보낸 동작 checkout', sent);
      say(JSON.stringify(la['car1_2026-12-31']) === '{"in":"08:51","out":"00:30"}' && !la['car1_2027-01-01'], '★ 폰 기록 12-31 = 08:51~00:30 · 01-01 없음', JSON.stringify(la));
      say(/🏁 어제\(12\/31\) 퇴근 00:30 기록했어요/.test(toast), '★ 토스트 「어제(12/31) 퇴근」', toast);
      const t = await btns(p);
      say(t === '🌅 출근(켜짐) | 🌆 퇴근(꺼짐)', '★ 다시 그린 단추 — 출근 켜짐 · 퇴근 꺼짐(오늘 출근 전)', t);
      const odo = await p.evaluate(() => { const e = document.getElementById('drv-odo'); return e ? e.placeholder : ''; });
      say(/퇴근 계기판/.test(odo), '  계기판 칸(퇴근) 뜸', odo);
      const r = await p.evaluate(async () => {
        document.getElementById('drv-odo').value = '12,345';
        let got = null; const o1 = window.carlogSetDailyOdo; window.carlogSetDailyOdo = function (c, d, v) { got = [c, d, v].join(' '); };
        saveDriverOdo('car1', 'end'); window.carlogSetDailyOdo = o1; return got;
      });
      say(r === 'car1 2026-12-31 12345', '★ 계기판 저장 = 어제(12-31) 날짜', r);
      say(p.__errs.length === 0, '  페이지 오류 0', p.__errs.join(' | '));
      await p.__ctx.close();
    }

    console.log('\n════ ③ 자동 퇴근 · 16시간 · 오늘 출근 있음');
    {
      const p = await boot(b, 'logistics', { now: NOW0 });
      await asDriver(p, { 'car1_2026-12-31': { in: '09:10', out: '18:00', outAuto: true } });
      say(await btns(p) === '🌅 출근(켜짐) | 🌆 어제(12/31) 퇴근(켜짐)', '★ 자동 퇴근 날도 「어제 퇴근」 켜짐', await btns(p));
      await serve(p, [{ body: { ok: true, kind: 'out', time: '00:30', date: '2026-12-31', prev: true } }]);
      await p.evaluate(() => driverPunch('checkout')); await p.waitForTimeout(400);
      say(JSON.stringify((await localAtt(p))['car1_2026-12-31']) === '{"in":"09:10","out":"00:30"}', '★ 진짜 퇴근이 자동 퇴근 바꿈(outAuto 지움)', JSON.stringify((await localAtt(p))['car1_2026-12-31']));
      await p.__ctx.close();
    }
    for (const [lab, now, att, want] of [
      ['16시간 넘음(어제 08:00 출근 · 00:30)', NOW0, { 'car1_2026-12-31': { in: '08:00' } }, '🌅 출근(켜짐) | 🌆 퇴근(꺼짐)'],
      ['어제 진짜 퇴근 있음', NOW0, { 'car1_2026-12-31': { in: '08:51', out: '23:50' } }, '🌅 출근(켜짐) | 🌆 퇴근(꺼짐)'],
      ['오늘 출근 있음(종전)', '2027-01-01T09:30:00+09:00', { 'car1_2027-01-01': { in: '08:50' }, 'car1_2026-12-31': { in: '08:51' } }, '🌅 출근 08:50 ✓(꺼짐) | 🌆 퇴근(켜짐)']]) {
      const p = await boot(b, 'logistics', { now: now });
      await asDriver(p, att);
      say(await btns(p) === want, '★ ' + lab, await btns(p));
      await p.__ctx.close();
    }

    console.log('\n════ ④ 서버 답 noin · already');
    {
      const p = await boot(b, 'logistics', { now: '2027-01-01T09:30:00+09:00' });
      await asDriver(p, { 'car1_2027-01-01': { in: '08:50' } });
      await serve(p, [{ status: 409, body: { ok: false, why: 'noin', message: '오늘 출근 기록이 없어요. 「출근」을 먼저 눌러 주세요.' } }, { body: { ok: true, kind: 'already', time: '08:50', date: '2027-01-01' } }]);
      await p.evaluate(() => driverPunch('checkout')); await p.waitForTimeout(400);
      say(/오늘 출근 기록이 없어요/.test(await msg(p)), '★ 409 noin → 글', await msg(p));
      await p.evaluate(() => driverPunch('checkin')); await p.waitForTimeout(400);
      const toast = await p.evaluate(() => (window.__toasts || []).join(' | '));
      say(/오늘 출근은 이미 08:50 에 기록돼 있어요/.test(toast), '★ already → 토스트', toast);
      await p.__ctx.close();
    }

    console.log('\n════ ⑤ 관리자 PIN 판 — 기사·직원');
    {
      const p = await boot(b, 'logistics', { now: '2027-01-01T02:00:00+09:00' });
      const r = await p.evaluate(() => {
        let got = null;
        const pa = driverAttLocalSet('car1', '2026-12-31', 'out', '02:00');
        renderDriverPunchResult({ id: 'car1', driver: '문기사' }, 'out', '02:00', { in: '15:00' }, '2026-12-31', true);
        const t = (document.getElementById('pin-result') || {}).textContent || '';
        const btn = document.querySelector('#pin-result button'); const oc = btn ? btn.getAttribute('onclick') : '';
        const o1 = window.carlogSetDailyOdo; window.carlogSetDailyOdo = function (c, d, v) { got = [c, d, v].join(' '); };
        const inp = document.getElementById('pin-odo'); if (inp) inp.value = '9,000';
        if (btn) btn.click(); window.carlogSetDailyOdo = o1;
        return [t.replace(/\s+/g, ' ').trim(), oc, got].join(' # ');
      });
      say(/문기사 기사님 어제\(12\/31\) 퇴근 \(02:00\)/.test(r) && /'2026-12-31'\)$/.test(r.split(' # ')[1]) && /car1 2026-12-31 9000$/.test(r), '★ 기사 판 「어제(12/31) 퇴근」 · 계기판 = 12-31', r);
      const r2 = await p.evaluate(() => {
        handleStaffPinCheckin({ id: 'st1', name: '김직원', baseIn: '09:00', baseOut: '18:00' }, { ok: true, kind: 'staff', staffId: 'st1', punch: 'out', time: '02:00', date: '2026-12-31', prev: true });
        return ((document.getElementById('pin-result') || {}).textContent || '').replace(/\s+/g, ' ').trim() + ' # ' + JSON.stringify(loadDriverAtt()['st1_2026-12-31'] || null);
      });
      say(/김직원님 어제\(12\/31\) 퇴근 \(02:00\)/.test(r2) && /"out":"02:00"/.test(r2), '★ 직원 판 「어제(12/31) 퇴근」 · 12-31 칸', r2);
      say(p.__errs.length === 0, '  페이지 오류 0', p.__errs.join(' | '));
      await p.__ctx.close();
    }

    console.log('\n════ ⑥ 출석 기기(물류)');
    {
      const p = await boot(b, 'logistics', { now: '2027-01-01T02:00:00+09:00' });
      await serve(p, [{ body: { ok: true, kind: 'out', carId: 'car1', time: '02:00', date: '2026-12-31', prev: true, name: '문기사', sent: 0 } }]);
      const r = await p.evaluate(async () => {
        window._kioskOrg = 'biz_acme'; window._auth = { currentUser: { uid: 'ksk_biz_acme', isAnonymous: false, getIdToken: async () => 'tok' } }; window.tabAuthOk = function () { return true; };
        if (!document.getElementById('pin-result')) { const d = document.createElement('div'); d.id = 'pin-result'; document.body.appendChild(d); }
        pinInput = '1234'; await checkPin(); await new Promise((r) => setTimeout(r, 300));
        return ((document.getElementById('pin-result') || {}).textContent || '').replace(/\s+/g, ' ').trim();
      });
      say(/문기사 기사님 어제\(12\/31\) 퇴근/.test(r), '★ 기기 「문기사 기사님 어제(12/31) 퇴근」', r);
      await p.__ctx.close();
    }
  } catch (e) { bad++; console.log('  X 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(OLD_FILE); } catch (e) {} }
  console.log('\n' + (bad ? 'X 실패 ' + bad + ' / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  console.log('※ 가짜 Firestore · 서버 답 가짜(route) · 바깥 요청 차단 — 운영 api 0');
})();
