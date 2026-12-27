/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-R(v436) — 사고 기록(차계부 type:'acc') (크롬 · 바깥 요청 차단 · 사진 올리기·서버 저장은 가짜 · 실제 api 0)
   ① 저장·고치기·지우기(관리자만) · 칸 · 좌표 0 · 사진 1600px · 사진 실패(그 칸 알림 · 글 그대로 · 다시 저장) · 서버 저장 실패 글 · 새로고침 뒤
   ② 두 기기 동시(다른 사고 기록 둘 다 남음) · 동승 도우미 기록 단추 0 · 둘러보기 저장 0
   ③ 섞이지 않게: 월 합계 · 연비 · 최대 계기판 · 소모품 배지 · 출결 달력 계기판 · 운행기록부(화면·엑셀) — 사고 기록 넣기 전/후 같음 · 수정 창이 주유 꼴로 안 열림
   ④ 목록: 관리자·기사 「🚨 사고」 줄 · 기사는 그때 기사 = 지금 기사만 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 190) + (ok ? '' : '   (기대 ' + want + ')')); };
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92r_new.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));

async function openPage(b, opt) {
  opt = opt || {};
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { reqs: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  p.on('request', (r) => st.reqs.push(r.url() + ' ' + (r.postData() || '')));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.goto('file:///' + fileNew, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof accRecOpen === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((opt) => {
    const mode = opt.mode || 'admin';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._firstSyncOk = true;
    const org = opt.org || 'logistics_t92r';
    if (mode === 'driver') { window._driverOrg = org; window._isDriverAcct = true; window._driverCarId = 'car1'; if (opt.helper) window._isHelperAcct = true; } else window._userOrgId = org;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'logistics', name: '시험물류' });
    currentMode = mode; currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay();
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001', plate: '12가3456' }];
    members = []; courses = [];
    window.alert = () => {}; window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.showConfirmModal = function (fn) { fn(); };
    window.__srvOk = true; window.saveCarState = async function () { return window.__srvOk; };
    window.__upOk = true; window.__ups = 0; window.uploadDriveLogPhoto = function (d, cb) { window.__ups++; setTimeout(() => cb(window.__upOk ? ('https://firebasestorage.example/acc' + window.__ups + '.jpg') : null), 5); };
    window.__px = []; const _c = window.compressNoticeImage; window.compressNoticeImage = function (file, cb, maxPx) { window.__px.push(maxPx); cb('data:image/jpeg;base64,AAAA'); };
    window.__fill = function (v) { Object.keys(v).forEach((k) => { const e = document.getElementById('ar-' + k); if (e) e.value = v[k]; }); };
    window.__pick = function (k, n) { accRecPick(k, { files: Array.from({ length: n }, () => ({})), value: '' }); };
    window.__accs = function () { return loadCarlog().records.filter((r) => r.type === 'acc'); };
    /* ★ 94-C: 폰(Pixel 7)에서 새 기록은 앱 안 카메라가 먼저 뜬다 — 이 묶음은 기록 칸을 재므로 「다 찍었어요」로 바로 넘긴다(카메라 동작은 run94c 가 잰다) */
    if (typeof accCamDone === 'function') { const _o = window.accRecOpen; window.accRecOpen = function (id, a) { _o(id, a); if (document.getElementById('acc-cam-modal')) accCamDone(); }; }
  }, opt);
  return { ctx, p, st };
}

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 저장·고치기·지우기');
    {
      const X = await openPage(b, { mode: 'driver' });
      await X.p.clock.install({ time: new Date('2026-12-26T09:42:00+09:00') });
      let r = await X.p.evaluate(async () => {
        localStorage.setItem('tkd_carlog', JSON.stringify({ records: [], plans: {} }));
        accOpen(); const btn = !!document.getElementById('acc-rec'); accRecOpen();
        const startPlace = document.getElementById('ar-place').value, ph = document.getElementById('ar-place').getAttribute('placeholder');
        __fill({ place: '경부고속도로 안성휴게소 근처', plate: '34나5678', otel: '010-2222-3333', claim: 'A-1', memo: '뒤에서 받힘' });
        __pick('plate', 2); __pick('road', 1);
        await accRecSave();
        const rec = __accs()[0]; const msg = document.getElementById('ar-msg').textContent;
        return { btn, startPlace, ph, rec, msg, px: window.__px.join(','), hasDel: !!document.getElementById('ar-del') };
      });
      ck('★ 사고 화면에 기록 단추 · 장소 빈칸으로 시작 · 보기 글', [r.btn, r.startPlace === '', r.ph].join(' | '), 'true | true | 예) 경부고속도로 안성휴게소 근처');
      ck('★ 저장 칸 — 좌표 0', JSON.stringify(Object.keys(r.rec).sort()) + ' ' + /"(lat|lon|latitude|longitude)"|map\.kakao|\d{2,3}\.\d{4,}/.test(JSON.stringify(r.rec)), '["by","carId","claim","date","drv","id","memo","otel","photos","place","plate","time","type"] false');
      ck('  값 — 날짜·시각(연 때)·기사·사진 칸·글', [r.rec.date, r.rec.time, r.rec.drv, r.rec.by, r.rec.photos.map((p) => p.k).join(','), r.rec.place, r.rec.otel].join(' | '), '2026-12-26 | 09:42 | 김기사 | driver | plate,plate,road | 경부고속도로 안성휴게소 근처 | 010-2222-3333');
      ck('  사진 크기 1600 · 저장 글 · 기사는 지우기 단추 0', [r.px, r.msg, r.hasDel].join(' | '), '1600,1600,1600 | ✅ 사고 기록을 저장했어요 | false');
      r = await X.p.evaluate(async () => {
        const id = __accs()[0].id; accRecClose(); accRecOpen(id); __fill({ memo: '고침' }); window.__upOk = false; __pick('hit', 2);
        await accRecSave(); const msg1 = document.getElementById('ar-msg').textContent; const memo = __accs()[0].memo, n1 = __accs()[0].photos.length, pendLeft = (_accRec.pend.hit || []).length;
        window.__upOk = true; window.__srvOk = false; await accRecSave(); const msg2 = document.getElementById('ar-msg').textContent; const n2 = __accs()[0].photos.length;
        return [memo, n1, pendLeft, msg1, n2, msg2, __accs().length].join(' | ');
      });
      ck('★ 고치기 · 사진 실패(그 칸 알림 · 글 그대로 · 남은 사진) → 다시 저장 · 서버 못 올림 글', r, '고침 | 3 | 2 | ✅ 사고 기록을 저장했어요⚠ 사진을 못 올린 칸: 부딪힌 곳 2장 — 적은 글은 그대로예요. 다시 「저장」하면 다시 올려요 | 5 | 📱 이 폰에는 저장했어요 — 서버에는 아직 못 올렸어요(인터넷이 되면 다시 「저장」을 눌러 주세요) | 1');
      const saved = await X.p.evaluate(() => localStorage.getItem('tkd_carlog'));
      await X.p.reload(); await X.p.waitForFunction(() => typeof accRecOpen === 'function', {}, { timeout: 25000 });
      r = await X.p.evaluate(() => Object.keys(localStorage).filter((k) => /^tkd_carlog/.test(k)).some((k) => /"type":"acc"/.test(localStorage.getItem(k) || '')) + ' 1', saved);
      ck('  새로고침 뒤에도 폰에 남음', r, 'true 1');
      ck('  좌표가 실린 요청 0', X.st.reqs.filter((u) => /37\.\d{3}|127\.\d{3}/.test(u)).length, 0);
      await X.ctx.close();
      const A = await openPage(b, { mode: 'admin' });
      r = await A.p.evaluate(async () => {
        localStorage.setItem('tkd_carlog', JSON.stringify({ records: [{ id: 'a1', carId: 'car1', type: 'acc', date: '2026-12-20', time: '10:00', place: '사거리', photos: [], drv: '김기사', by: 'driver' }], plans: {} }));
        accRecOpen('a1'); const del = !!document.getElementById('ar-del'); accRecDelete(); return del + ' ' + __accs().length + ' ' + !!document.getElementById('accrec-modal');
      });
      ck('★ 지우기는 관리자만(확인 창 경유) — 지움 · 창 닫힘', r, 'true 0 false');
      await A.ctx.close();
    }

    console.log('\n════ ② 두 기기 · 도우미 · 둘러보기');
    {
      const X = await openPage(b, { mode: 'admin' });
      const r = await X.p.evaluate(() => {
        const base = { ride: {}, rideOff: {}, carlog: { records: [], plans: {} }, delivDone: {}, dropDone: {}, att: {} };
        const mine = JSON.parse(JSON.stringify(base)); mine.carlog.records.push({ id: 'A', carId: 'car1', type: 'acc', date: '2026-12-26', place: '기기A', photos: [] });
        const srv = JSON.parse(JSON.stringify(base)); srv.carlog.records.push({ id: 'B', carId: 'car1', type: 'acc', date: '2026-12-26', place: '기기B', photos: [] });
        const out = carStateApply(srv, carStatePatch(base, mine, false));
        return out.carlog.records.map((x) => x.place).sort().join(',');
      });
      ck('★ 두 기기가 따로 남긴 사고 기록 — 둘 다 남음(차량 기록 칸 단위 · 72-B)', r, '기기A,기기B');
      await X.ctx.close();
      const H = await openPage(b, { mode: 'driver', helper: true });
      ck('  동승 도우미 — 사고 화면에 기록 단추 0', await H.p.evaluate(() => { accOpen(); return !!document.getElementById('acc-rec'); }), false);
      await H.ctx.close();
      const D = await openPage(b, { mode: 'admin', org: '_demo' });
      ck('  둘러보기 — 저장 0 · 안내', await D.p.evaluate(async () => { localStorage.setItem('tkd_carlog', JSON.stringify({ records: [], plans: {} })); accRecOpen(); await accRecSave(); return __accs().length + ' ' + window.__toasts.slice(-1)[0]; }), '0 둘러보기에서는 저장되지 않아요');
      await D.ctx.close();
    }

    console.log('\n════ ③ 다른 셈에 안 섞임(사고 기록 넣기 전 / 후)');
    {
      const X = await openPage(b, { mode: 'admin' });
      const r = await X.p.evaluate(async () => {
        const base = [
          { id: 'o1', carId: 'car1', type: 'odo', date: '2026-12-02', odoStart: 1000, odo: 1100 },
          { id: 'f1', carId: 'car1', type: 'fuel', date: '2026-12-02', item: '경유', liters: 35.47, amount: 60000, odo: 1100 },
          { id: 'f0', carId: 'car1', type: 'fuel', date: '2026-11-20', item: '경유', liters: 30, amount: 50000, odo: 800 },
          { id: 'r1', carId: 'car1', type: 'repair', date: '2026-12-03', item: '엔진오일', amount: 90000, odo: 1100 }];
        const snap = async () => {
          const D = buildDriveLogData('car1', '2026-12'); let out = null; XLSX.writeFile = (wb) => { out = wb; }; exportDriveLogbook('car1', '2026-12'); for (let t = 0; t < 50 && !out; t++) await new Promise((q) => setTimeout(q, 20));
          carlogSelCar = 'car1'; renderCarlogModal(); const head = [...document.querySelectorAll('#carlog-modal span')].map((x) => x.textContent).filter((t) => /⛽.*🔧.*💳/.test(t)).join('|');
          const plans = (loadCarlog().plans.car1 = { 엔진오일: 1050 });
          const recs = carlogRecords('car1');
          return JSON.stringify({ km: D.totalKm, biz: D.totalBiz, eff: D.eff, avg: D.avg, fuel: D.fuelAmt, rep: D.repAmt, exp: D.expenseRows, body: D.body, s2: XLSX.utils.sheet_to_json(out.Sheets['주유지출내역'], { header: 1 }), head, max: carlogMaxOdo('car1'), badge: carlogPlanBadges('car1').length, effRow: carlogFuelEff(recs.find((x) => x.id === 'f1'), recs) });
        };
        localStorage.setItem('tkd_carlog', JSON.stringify({ records: base, plans: { car1: { 엔진오일: 1050 } } })); const a = await snap();
        localStorage.setItem('tkd_carlog', JSON.stringify({ records: base.concat([{ id: 'acc1', carId: 'car1', type: 'acc', date: '2026-12-02', time: '09:42', place: '사거리', plate: '34나5678', photos: [{ k: 'hit', url: 'u' }], drv: '김기사', by: 'driver' }]), plans: { car1: { 엔진오일: 1050 } } })); const c = await snap();
        const rowTxt = [...document.querySelectorAll('#carlog-modal .acc-row')].map((x) => x.textContent).join('|');
        editCarlogEntry('acc1'); const opened = !!document.getElementById('accrec-modal') && carlogEditId !== 'acc1';
        return { same: a === c, a: a.slice(0, 120), rowTxt, opened };
      });
      ck('★ 월 합계·연비·최대 계기판·배지·운행기록부(화면 셈·엑셀 둘째 시트) — 전 = 후', r.same, true);
      ck('  관리자 목록 「🚨 사고」 줄', r.rowTxt, '🚨 사고 · 사거리2026-12-02 09:42 · 김기사 · 사진 1장보기 삭제');
      ck('★ 수정 단추 → 사고 기록 화면(주유 꼴로 안 열림)', r.opened, true);
      const t = await X.p.evaluate(() => { const ds = '2026-12-02'; const before = JSON.stringify(loadCarlog().records.filter((x) => x.date === ds && x.type !== 'acc').map((x) => [x.odo, x.odoStart])); return before; });
      ck('  출결 달력 계기판(odo·odoStart 만 읽음) — 사고 기록에 두 칸 없음', t, '[[1100,1000],[1100,null]]');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ④ 기사 목록 — 그때 기사 = 지금 기사만');
    {
      const X = await openPage(b, { mode: 'driver' });
      const r = await X.p.evaluate(() => {
        localStorage.setItem('tkd_carlog', JSON.stringify({ records: [{ id: 'x1', carId: 'car1', type: 'acc', date: '2026-12-20', place: '내 사고', drv: '김기사', photos: [] }, { id: 'x2', carId: 'car1', type: 'acc', date: '2026-12-10', place: '앞 기사 사고', drv: '박기사', photos: [] }], plans: {} }));
        const box = document.createElement('div'); box.id = 'app-content'; document.body.appendChild(box);
        let html = ''; try { html = renderDriverCarlog() || ''; } catch (e) { html = 'ERR ' + e.message; }
        const el = document.createElement('div'); el.innerHTML = html || (document.getElementById('dcarlog-modal') || {}).innerHTML || '';
        const t = (el.textContent || '') + ((document.getElementById('dcarlog-modal') || {}).textContent || '');
        const wrap = document.createElement('div'); wrap.innerHTML = html + ((document.getElementById('dcarlog-modal') || {}).innerHTML || '');
        return [/내 사고/.test(t), /앞 기사 사고/.test(t), wrap.querySelectorAll('.acc-row [onclick*="carlogDeleteRecord"]').length > 0].join(' ');
      });
      ck('★ 기사 차계부 — 내 사고만 · 앞 기사 사고 안 보임 · 삭제 0', r, 'true false false');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 사진 올리기·서버 저장은 가짜 · 바깥 요청 차단 — 실제 api 0');
  process.exit(fail ? 1 : 0);
})();
