/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-P(v434) — 운행기록부: 출퇴근도 업무용 · 「개인 사용(km)」 칸 (크롬 · 진짜 SheetJS 0.18.5 · 실제 api 0)
   ① 셈: 개인 0 = 100% · 개인 30/주행 100/출퇴근 20 → 출퇴근 20·일반 50·70% · 개인 > 주행 · 개인 빼면 출퇴근보다 적게 남음 · 출퇴근 거리 없음 · 주행 빈 날에 개인만
   ② 화면 = 인쇄 = 엑셀(값·수식 재계산) · 31일·28일 달 · 개인 넣고 지우기 · 방문지·부서·사진 그대로 · 숫자 아닌 값
   ③ 옛 수기 자료로 열기 · v433(7ad2068) 대비 다른 칸 같음 · 엑셀 수식 엑셀 규칙 검사 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92P_OLD || '7ad2068';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92p_new.html', fileOld = COS_ROOT + '/_run92p_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [] };
  await p.clock.install({ time: new Date('2026-12-26T10:00:00+09:00') });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof buildDriveLogData === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'academy'; window._firstSyncOk = true; window._userOrgId = 'academy_t92p';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'academy', name: '시험학원', bizNo: '1234567890' });
    currentMode = 'admin'; window.alert = () => {}; window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.__out = null; XLSX.writeFile = function (wb) { window.__out = wb; };
    window.__setup = function (commute, recs, manual) {
      cars = [{ id: 'car1', name: '1호차', driver: '김기사', plate: '12가3456', commuteKm: commute }];
      localStorage.setItem('tkd_driver_pay', JSON.stringify({ car1: { commuteKm: commute } }));
      localStorage.setItem('tkd_carlog', JSON.stringify({ records: recs, plans: {} }));
      localStorage.setItem('tkd_drivelog_manual', JSON.stringify(manual || {}));
      dlvCarId = 'car1';
    };
    window.REC = (date, s, e) => ({ id: 'r' + date, carId: 'car1', date, type: 'odo', odoStart: s, odo: e });
    window.__day = function (ym, d) { const D = buildDriveLogData('car1', ym); const r = D.body[d - 1]; return { r: r, D: D }; };
    window.__xls = async function (ym) { window.__out = null; exportDriveLogbook('car1', ym); for (let t = 0; t < 100; t++) { await new Promise((r) => setTimeout(r, 20)); if (window.__out) break; } return window.__out; };
  });
  return { ctx, p, st };
}
const REC = (date, s, e) => ({ id: 'r' + date, carId: 'car1', date, type: 'odo', odoStart: s, odo: e });

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 셈');
    const X = await openPage(b, fileNew);
    const C = async (commute, personal, drive) => X.p.evaluate(({ commute, personal, drive }) => {
      __setup(commute, [REC('2026-12-02', 1000, 1000 + drive)], personal == null ? {} : { car1: { '2026-12': { personal: { 2: personal } } } });
      const { r, D } = __day('2026-12', 2);
      return [r[5], r[6], r[7], r[8], D.totalBiz, D.totalPersonal, D.pct, JSON.stringify(D.clipped)].join(' | ');
    }, { commute, personal, drive });
    ck('★ 개인 0(없음) · 출퇴근 20 · 주행 100 → 업무용 100%', await C(20, null, 100), '100 | 20 | 80 |  | 100 | 0 | 100% | []');
    ck('★ 개인 30 · 주행 100 · 출퇴근 20 → 출퇴근 20 · 일반 50 · 70%', await C(20, 30, 100), '100 | 20 | 50 | 30 | 70 | 30 | 70% | []');
    ck('  개인이 주행보다 큼(150) → 100 으로 자름 · 알림 목록', await C(20, 150, 100), '100 | 0 | 0 | 100 | 0 | 100 | 0% | [2]');
    ck('  개인을 빼면 출퇴근보다 적게 남음(개인 90) → 출퇴근 10 · 일반 0', await C(20, 90, 100), '100 | 10 | 0 | 90 | 10 | 90 | 10% | []');
    ck('  출퇴근 거리 없음 · 개인 30 → 출퇴근 빈칸 · 일반 70', await C(0, 30, 100), '100 |  | 70 | 30 | 70 | 30 | 70% | []');
    ck('  소수 개인 12.5', await C(20, 12.5, 100), '100 | 20 | 67.5 | 12.5 | 87.5 | 12.5 | 88% | []');
    let r = await X.p.evaluate(() => { __setup(20, [REC('2026-12-02', 1000, 1100)], { car1: { '2026-12': { personal: { 5: 40 } } } }); const { r, D } = __day('2026-12', 5); return [r[5], r[6], r[7], r[8], D.totalPersonal].join(' | '); });
    ck('  주행 빈 날에 개인만 적음 → 모두 빈칸 · 합계에 안 들어감', r, ' |  |  |  | 0');

    console.log('\n════ ② 화면 = 인쇄 = 엑셀 · 넣고 지우기 · 수기 칸');
    r = await X.p.evaluate(async () => {
      __setup(20, [REC('2026-12-02', 1000, 1100), REC('2026-12-03', 1100, 1150)], { car1: { '2026-12': { personal: { 2: 30 }, visit: { 2: '거래처A' }, dept: '운영팀', odoPhoto: 'https://x/p.jpg' } } });
      dlvYm = '2026-12'; const D = buildDriveLogData('car1', '2026-12');
      const box = document.createElement('div'); box.innerHTML = dlvFormHtml(D, 'screen', '', 'page1');
      const trs = [...box.querySelectorAll('tr')]; const row2 = trs.find((t) => /2026-12-02/.test(t.textContent)); const cells = [...row2.children].map((c) => c.textContent.trim());
      const hdr = [...trs.find((t) => /주행 전 계기판/.test(t.textContent)).children].map((c) => c.textContent.trim()).join(' ');
      const sumTxt = [...trs[trs.length - 1].children].map((c) => c.textContent.trim()).filter(Boolean).join(' ');
      const note = (box.querySelector('#dlv-personal-note') || {}).textContent || '';
      const pbox = document.createElement('div'); pbox.innerHTML = dlvFormHtml(D, 'print', '', 'page1');
      const prow = [...pbox.querySelectorAll('tr')].find((t) => /2026-12-02/.test(t.textContent)); const pcells = [...prow.children].map((c) => c.textContent.trim());
      const wb = await __xls('2026-12'); const ws = wb.Sheets['운행기록부']; const a = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      const xrow = a.find((x) => /2026-12-02/.test(x[0])); const bot = a.find((x) => x[0] === '과세기간 총주행거리(km)');
      const fH = ws['H11'] && ws['H11'].f, fG = ws['G11'] && ws['G11'].f, fBot = (ws[XLSX.utils.encode_cell({ r: a.indexOf(bot), c: 3 })] || {}).f;
      return { cells: cells.join('/'), pcells: pcells.join('/'), x: xrow.join('/'), bot: bot.join('/'), hdr, sumTxt, note, fH, fG, fBot, cols: a[8].length };
    });
    ck('★ 화면 줄(2일)', r.cells, '2026-12-02 (수)/운영팀/김기사/1,000/1,100/100/20/50/30/거래처A');
    ck('★ 인쇄 줄 = 화면 줄', r.pcells, '2026-12-02 (수)/운영팀/김기사/1,000/1,100/100/20/50/30/거래처A');
    ck('★ 엑셀 줄 · 아래 합계', r.x + ' # ' + r.bot, '2026-12-02 (수)/운영팀/김기사/1000/1100/100/20/50/30/거래처A # 과세기간 총주행거리(km)/150/업무용 사용거리(km)/120/업무용 사용비율/80%/개인 사용(km)/30//');
    ck('  머리글 · 화면 합계 줄 · 안내 한 줄', [r.hdr, r.sumTxt, r.note].join(' | '), '부서 성명 주행 전 계기판(km) 주행 후 계기판(km) 주행거리(km) 출·퇴근용(km) 일반 업무용(km) 개인 사용(km) | 과세기간 총주행거리(km) 150 업무용 사용거리(km) 120 업무용 사용비율 80% 개인 사용(km) 30 | 개인적으로 탄 거리가 있으면 그날 칸에 적어 주세요 — 안 적으면 모두 업무용으로 셈해요');
    ck('★ 엑셀 수식 — 출퇴근·일반 업무용·업무용 합계', [r.fG, r.fH, r.fBot].join(' | '), 'MIN(20,F11-N(I11)) | F11-N(G11)-N(I11) | SUM(G10:G40)+SUM(H10:H40)');
    r = await X.p.evaluate(async () => {
      dlvYm = '2026-12'; window.renderDriveLogView = function () {};
      dlvSaveCell('personal', 3, '7.5'); const a = JSON.stringify(driveLogManualGet('car1', '2026-12'));
      dlvSaveCell('personal', 3, ''); const b2 = JSON.stringify(driveLogManualGet('car1', '2026-12'));
      dlvSaveCell('personal', 3, 'abc'); const t = __toasts.slice(-1)[0];
      return [a, b2, t].join(' | ');
    });
    ck('★ 개인 넣고 지우기 · 방문지·부서·사진 그대로 · 숫자 아님 알림', r, '{"visit":{"2":"거래처A"},"dept":"운영팀","odoPhoto":"https://x/p.jpg","personal":{"2":30,"3":7.5}} | {"visit":{"2":"거래처A"},"dept":"운영팀","odoPhoto":"https://x/p.jpg","personal":{"2":30}} | ⚠ 개인 사용은 숫자(km)로 적어 주세요');
    r = await X.p.evaluate(async () => { const out = []; for (const ym of ['2026-12', '2027-02']) { __setup(20, [REC(ym + '-01', 1, 11)], {}); const D = buildDriveLogData('car1', ym); const wb = await __xls(ym); const a = XLSX.utils.sheet_to_json(wb.Sheets['운행기록부'], { header: 1, defval: '' }); out.push(D.lastDay + ':' + a.filter((x) => /^\d{4}-\d{2}-\d{2} \(/.test(x[0])).length); } return out.join(' '); });
    ck('  31일·28일 달', r, '31:31 28:28');
    r = await X.p.evaluate(async () => {
      __setup(20, [REC('2026-12-02', 1000, 1100)], { car1: { '2026-12': { personal: { 2: 30 } } } });
      const wb = await __xls('2026-12'); let bad = 0, blank = 0;
      Object.keys(wb.Sheets).forEach((sn) => { const ws = wb.Sheets[sn]; Object.keys(ws).forEach((k) => { if (k[0] === '!') return; const c = ws[k]; if (c.t === 's' && c.v === '' && !c.f) blank++; if (c.f) (c.f.replace(/"[^"]*"/g, '').match(/(?<![A-Z!])[A-Z]{1,3}\d+/g) || []).forEach((rf) => { const t = ws[rf]; if (t && t.t === 's' && !t.f && c.f.indexOf('N(' + rf) < 0 && !/SUM\(/.test(c.f)) bad++; }); }); });
      return blank + ' ' + bad;
    });
    ck('  엑셀 규칙 검사 — 빈 글자 칸 0 · 글자 칸 셈 0', r, '0 0');
    ck('  페이지 오류 0', X.st.errs.join(' | '), '');
    await X.ctx.close();

    console.log('\n════ ③ 옛 자료 · ' + OLD + ' 대비');
    const job = (P) => P.p.evaluate(async () => {
      __setup(20, [REC('2026-12-02', 1000, 1100), REC('2026-12-03', 1100, 1150), { id: 'f1', carId: 'car1', date: '2026-12-03', type: 'fuel', liters: 35.47, amount: 60000, odo: 1150 }], { car1: { '2026-12': { visit: { 2: '거래처A' }, dept: '운영팀' } } });
      const D = buildDriveLogData('car1', '2026-12'); const wb = await __xls('2026-12');
      const s2 = JSON.stringify(XLSX.utils.sheet_to_json(wb.Sheets['주유지출내역'], { header: 1, defval: '' }));
      const s1 = XLSX.utils.sheet_to_json(wb.Sheets['운행기록부'], { header: 1, defval: '' });
      return { keep: [D.totalKm, D.eff, D.avg, D.fuelAmt, JSON.stringify(D.expenseRows), s2, JSON.stringify(s1.slice(0, 6).map((x) => { const y = x.slice(); while (y.length && y[y.length - 1] === '') y.pop(); return y; }))].join('#'), drive: s1.filter((x) => /^2026-12-0[23]/.test(x[0])).map((x) => x.slice(0, 7).join('/')).join(' ; '), pct: D.pct, biz: D.totalBiz };
    });
    const N = await openPage(b, fileNew), O = await openPage(b, fileOld);
    const n = await job(N), o = await job(O);
    ck('★ 옛 수기 자료(개인 칸 없음)로 열기 — 주행·주유·위 칸·둘째 시트 = ' + OLD, n.keep === o.keep, true);
    ck('  날짜·주행 전후·주행거리·출퇴근 칸 = ' + OLD, n.drive === o.drive ? '같음' : n.drive + ' ≠ ' + o.drive, '같음');
    ck('★ 비율 — ' + OLD + ' 는 출퇴근을 빼서 낮음 → 지금 100%', o.pct + ' → ' + n.pct + ' (업무용 ' + o.biz + ' → ' + n.biz + ')', '73% → 100% (업무용 110 → 150)');
    await N.ctx.close(); await O.ctx.close();
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS · 바깥 요청 차단 — 실제 api 0');
  process.exit(fail ? 1 : 0);
})();
