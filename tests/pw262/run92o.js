/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-O(v433) — 내려받기 엑셀 숫자 맞춤 (크롬 · 진짜 SheetJS 0.18.5 + ExcelJS 4.4.0(앱과 같은 판 · tests/fixtures/vendor) · 시계 2026-12-26 · 실제 api 0)
   두 길 모두 잰다: ExcelJS 길(만든 파일을 SheetJS 로 다시 읽음) · SheetJS 길(ExcelJS 를 못 받을 때)
   ① 월말 정산: 10월 미수 거래처가 12월에 빠짐(779b250 재현) → 들어감 · 누적 합계 390,000 · 머리글 「(현재)」
   ② 소수 서식: 급유량 35.47 · 연비 8.3(0.0) · 요율 4.75 → 소수로 · 정수는 #,##0
   ③ 빈 글자 칸 0 · 수식이 글자 칸을 감싸지 않고 곱하거나 나누는 곳 0(엑셀 규칙 검사) · 급여(시급 없음·식대 없음·심야 시급 없음) · 주유 빈 입력 줄
   ④ 출결: 달 고르기(11월) · 출석률 분모 = 오늘까지 · 보강 표시
   ⑤ 세무내역 결제수단(새 줄·옛 줄) · 세무요약 합계 ⑥ 수납 엑셀: 청구 없음 · 납부액 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92O_OLD || '779b250';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const EXCELJS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/exceljs-4.4.0.min.js');
const fileNew = COS_ROOT + '/_run92o_new.html', fileOld = COS_ROOT + '/_run92o_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, biz, withExcelJS) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul', acceptDownloads: false }));
  const p = await ctx.newPage(); const st = { errs: [] };
  await p.clock.install({ time: new Date('2026-12-26T10:00:00+09:00') });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  if (withExcelJS) await p.route('https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: EXCELJS }));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof exportSettlement === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((biz) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92o';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '시험', bizNo: '1234567890' });
    currentMode = 'admin'; cars = [{ id: 'car1', name: '1호차', driver: '김기사' }]; courses = [{ id: 'c1', name: '반' }];
    window.alert = () => {}; window.showToast = () => {};
    window.__out = null;
    const w = XLSX.writeFile; XLSX.writeFile = function (wb, name) { window.__out = { kind: 'sheetjs', wb, name }; };
    const cu = URL.createObjectURL; URL.createObjectURL = function (blob) { window.__blob = blob; return 'blob:x'; };
    window.__get = async function () {
      for (let t = 0; t < 200; t++) { await new Promise((r) => setTimeout(r, 25)); if (window.__out || window.__blob) break; }
      if (window.__blob) { const buf = await window.__blob.arrayBuffer(); window.__blob = null; return { kind: 'exceljs', wb: XLSX.read(new Uint8Array(buf), { type: 'array', cellFormula: true, cellNF: true }) }; }
      const o = window.__out; window.__out = null; return o;
    };
    /* 엑셀 규칙 검사 — 빈 글자 칸 · 글자 칸을 그대로 곱하거나 나누는 수식 */
    window.__scan = function (wb) {
      let blank = 0, bad = [];
      wb.SheetNames.forEach((sn) => {
        const ws = wb.Sheets[sn];
        Object.keys(ws).forEach((k) => {
          if (k[0] === '!') return; const c = ws[k];
          if (c.t === 's' && c.v === '' && !c.f) blank++;
          if (!c.f) return;
          const refs = c.f.replace(/"[^"]*"/g, '').match(/(?<![A-Z!])\$?[A-Z]{1,3}\$?\d+/g) || [];
          refs.forEach((rf) => {
            const t = ws[rf.replace(/\$/g, '')];
            if (!t || t.t !== 's' || t.f) return;   /* 빈 셀·숫자·수식 결과는 통과 */
            const f = c.f;
            if (f.indexOf('N(' + rf) >= 0 || f.indexOf('ISNUMBER(' + rf) >= 0 || f.indexOf(rf + '=""') >= 0 || /SUM\(/.test(f)) return;
            bad.push(sn + '!' + k + ':' + f + '→' + rf + '="' + t.v + '"');
          });
        });
      });
      return { blank, bad };
    };
    window.__cell = function (wb, sn, a1) { const c = wb.Sheets[sn][a1]; return c ? (c.t + ':' + c.v + (c.z ? ':' + c.z : '')) : '∅'; };
  }, biz);
  return { ctx, p, st };
}

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 월말 정산 (OLD ' + OLD + ' / NEW · SheetJS 길)');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file, 'logistics', false);
      const r = await X.p.evaluate(async () => {
        members = [{ id: 1, name: '가거래처' }, { id: 2, name: '나거래처' }];
        localStorage.setItem('tkd_invoices', JSON.stringify([
          { id: 'i1', kind: 'sale', memberId: 1, memberName: '가거래처', date: '2026-10-05', supply: 300000, vat: 30000, total: 330000, payments: [] },
          { id: 'i2', kind: 'sale', memberId: 2, memberName: '나거래처', date: '2026-12-03', supply: 90909, vat: 9091, total: 100000, payments: [{ date: '2026-12-10', amount: 40000 }] }]));
        const d = buildSettlementData('2026-12');
        exportSettlement('2026-12'); const o = await __get(); const a = XLSX.utils.sheet_to_json(o.wb.Sheets['정산요약'], { header: 1, defval: '' });
        return [d.rows.map((x) => x.name + ':' + x.cumUnpaid).join(','), d.totals.cumUnpaid, a[3][4], a.slice(-1)[0][4]].join(' | ');
      });
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' 12월 정산 줄 · 누적 합계 · 머리글 · 엑셀 합계', r, tag === 'NEW' ? '가거래처:330000,나거래처:60000 | 390000 | 누적 미수금(현재) | 390000' : '나거래처:60000 | 60000 | 누적 미수금 | 60000');
      await X.ctx.close();
    }

    const DLOG = () => {
      const days = Array.from({ length: 31 }, (_, i) => new Date(2026, 11, i + 1).getDay());
      const body = Array.from({ length: 31 }, (_, i) => [String(i + 1), '', '', '', '', '', '', '', '']);
      body[1] = ['2', '', '김기사', 10000, 10100, 100, 20, 80, ''];
      return { org: { name: '시험', bizNo: '' }, lastDay: 31, body, dayDows: days, dayHol: [], driveDays: [{ day: 2, drive: 100, bizKm: 80 }], totalKm: 100, totalBiz: 80, fuelRecs: [], repRecs: [],
        totalL: 35.47, fuelAmt: 60000, repAmt: 0, eff: 8.3, avg: 1692, pct: '80%', manual: {},
        expenseRows: [{ row: ['2026-12-02', 10100, 35.47, 1692, 60000, '', ''] }] };
    };
    const PAY = () => {
      const rowNames = ['기본', '잔업', '심야', '주휴수당', '명절휴가비', '특근'];
      const mk = (v) => Object.fromEntries(rowNames.map((n) => [n, v]));
      const hours = mk(null); rowNames.forEach((n) => { hours[n] = Array.from({ length: 31 }, () => ''); }); hours['기본'][1] = 8; hours['심야'][1] = 2;
      const P = { no: 1, wages: mk(''), meal: '', car: { driver: '김기사' }, mode: 'tax33', hours, hsum: Object.assign(mk(''), { 기본: 8, 심야: 2 }), pay: mk(''), total: 0, ded: 0, after: 0, net: 0 };
      return { lastDay: 31, mon: 12, rates: { np: 4.75, hi: 3.595, ltc: 13.14, ei: 0.9 }, dayCols: Array.from({ length: 31 }, (_, i) => (i + 1) + '일'), dayDows: Array.from({ length: 31 }, (_, i) => new Date(2026, 11, i + 1).getDay()), dayHol: [], dedName: '3.3%', holidays: [], rowNames, cars: [P] };
    };
    for (const withEJ of [true, false]) {
      const path = withEJ ? 'ExcelJS 길' : 'SheetJS 길';
      console.log('\n════ ②③ 서식·빈 칸 — ' + path + ' (OLD / NEW)');
      const res = {};
      for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
        const X = await openPage(b, file, 'logistics', withEJ);
        res[tag] = await X.p.evaluate(async ({ DL, PY }) => {
          window.buildDriveLogData = () => JSON.parse(JSON.stringify(DL)); window.buildPayrollData = () => JSON.parse(JSON.stringify(PY));
          exportDriveLogbook('car1', '2026-12'); const d = await __get();
          exportPayrollDetail('2026-12'); const p = await __get();
          const ds = __scan(d.wb), ps = __scan(p.wb);
          const ws2 = d.wb.Sheets['주유지출내역'];
          const fuelCell = Object.keys(ws2).find((k) => ws2[k].v === 35.47 && /^C/.test(k));
          const rateCell = Object.keys(p.wb.Sheets['급여상세']).find((k) => p.wb.Sheets['급여상세'][k].v === 4.75);
          return { kind: d.kind, fuel: __cell(d.wb, '주유지출내역', fuelCell), eff: __cell(d.wb, '운행기록부', 'E6'), rate: __cell(p.wb, '급여상세', rateCell), km: __cell(d.wb, '운행기록부', 'D6'),
            blank: ds.blank + '/' + ps.blank, bad: ds.bad.concat(ps.bad).slice(0, 3).join(' ; '), nbad: ds.bad.length + ps.bad.length,
            wage: (p.wb.Sheets['급여상세']['B6'] || {}).f || '', net: (p.wb.Sheets['급여상세'][Object.keys(p.wb.Sheets['급여상세']).find((k) => /실급여|AN|AO/.test(k) && false) || 'A1'] || {}).f };
        }, { DL: DLOG(), PY: PAY() });
        await X.ctx.close();
      }
      const N = res.NEW, O = res.OLD;
      if (withEJ) {
        ck('  ' + path + ' 파일이 ExcelJS 로 만들어짐', N.kind + '/' + O.kind, 'exceljs/exceljs');
        ck('★ ' + path + ' 급여유량 35.47 서식(OLD → NEW)', O.fuel.split(':').pop() + ' → ' + N.fuel.split(':').pop(), '#,##0 → #,##0.##');
        ck('★ ' + path + ' 연비 8.3 서식', O.eff.split(':').pop() + ' → ' + N.eff.split(':').pop(), '#,##0 → 0.0');
        ck('  ' + path + ' 요율 4.75 서식', O.rate.split(':').pop() + ' → ' + N.rate.split(':').pop(), '#,##0 → #,##0.##');
        ck('  ' + path + ' 정수(운행 100km)는 #,##0 그대로', N.km.split(':').pop(), '#,##0');
      } else {
        ck('  ' + path + ' ExcelJS 없으면 SheetJS 로', N.kind + '/' + O.kind, 'sheetjs/sheetjs');
        ck('  ' + path + ' 급유량·요율 값과 서식(xlsxNumFmt 한 벌)', [N.fuel, N.rate].join(' '), O.fuel + ' ' + O.rate);
      }
      ck('★ ' + path + ' 빈 글자 칸(운행기록부/급여) OLD → NEW', O.blank + ' → ' + N.blank, O.blank + ' → 0/0');
      ck('★ ' + path + ' 글자 칸을 그대로 셈하는 수식 OLD → NEW', (O.nbad > 0) + ' → ' + N.nbad + (N.bad ? ' ' + N.bad : ''), 'true → 0');
      ck('  ' + path + ' 잔업 시급 수식 = 시급 없으면 빈칸', N.wage, 'IF(ISNUMBER(B5),ROUND(B5*1.5,0),"")');
    }

    console.log('\n════ ④ 출결 (NEW · 12-26)');
    {
      const X = await openPage(b, fileNew, 'academy', false);
      const r = await X.p.evaluate(async () => {
        members = [{ id: 1, name: '가', courseId: 'c1', days: ['월', '수'] }];
        const att = {}; att['2026-11-02'] = { 1: 'present' }; att['2026-11-04'] = { 1: 'absent' }; att['2026-11-07'] = { 1: 'present' }; att['2026-12-02'] = { 1: 'present' }; att['2026-12-07'] = { 1: 'present' };
        localStorage.setItem('tkd_attendance', JSON.stringify(att)); localStorage.setItem('tkd_attendance_time', '{}');
        const dec = attMonthCalc(2026, 12), nov = attMonthCalc(2026, 11);
        attSumPick('2026-11'); exportAttendanceExcel(); const o = await __get(); const a = XLSX.utils.sheet_to_json(o.wb.Sheets[o.wb.SheetNames[0]], { header: 1, defval: '' });
        const box = document.createElement('div'); box.innerHTML = renderAttSummary(); const head = box.textContent.slice(0, 40);
        return { dec: dec.tot.scheduled + '/' + dec.upto, nov: nov.tot.scheduled + '/' + nov.tot.present + '/' + nov.tot.makeup, sheet: o.wb.SheetNames[0], day7: a[1][2 + 6], rate: a[1][a[0].indexOf('출석률')],   /* ★ 92-S: 맨 끝에 「보강」 칸이 붙어 출석률은 머리글로 찾는다 */ name: o.name, head };
      });
      ck('★ 12월 분모 = 오늘(26일)까지의 월·수 · 11월 = 끝까지', r.dec + ' | ' + r.nov, '7/26 | 9/1/1');
      ck('★ 11월 골라 엑셀 — 시트·파일 이름 · 7일(토) 보강 표시 · 출석률', [r.sheet, r.name, r.day7, r.rate].join(' | '), '11월 출결 | 2026년_11월_출결현황.xlsx | ✅ (보강) | 11%');
      ck('  화면 통계 머리도 고른 달', /11월 출결 통계/.test(r.head), true);
      await X.ctx.close();
    }

    console.log('\n════ ⑤ 세무 · ⑥ 수납 (NEW)');
    {
      const X = await openPage(b, fileNew, 'academy', false);
      const r = await X.p.evaluate(async () => {
        taxViewYear2 = 2026; taxViewMonth2 = 12;
        localStorage.setItem('tkd_tax', JSON.stringify({ '2026_12': { income: [{ name: '옛줄 수강료(카드)', amount: 110000, category: '수강료', taxType: '과세', date: '2026-12-01' }, { name: '새줄', amount: 50000, category: '기타', taxType: '과세', method: '현금', date: '2026-12-02' }], expense: [{ name: '임대료(계좌이체)', amount: 30000, category: '임대료', date: '2026-12-03' }] }, '2026_11': { income: [{ name: 'x', amount: 1000, category: 'c', taxType: '과세', date: '2026-11-01' }], expense: [] } }));
        exportTaxExcel(); const t = await __get(); const ta = XLSX.utils.sheet_to_json(t.wb.Sheets[t.wb.SheetNames[0]], { header: 1, defval: '' });
        exportTaxSummary(); const s = await __get(); const sa = XLSX.utils.sheet_to_json(s.wb.Sheets[s.wb.SheetNames[0]], { header: 1, defval: '' });
        members = [{ id: 1, name: '있음', courseId: 'c1', monthly: 100000, days: ['월'] }, { id: 2, name: '영원', courseId: 'c1', monthly: 0, days: ['월'] }];
        payViewYear = 2026; payViewMonth = 12;
        const pd = {}; pd[getPaymentKey(1, 2026, 12)] = { paid: true, method: '카드', date: '2026-12-05', fee: 100000 }; localStorage.setItem('tkd_payments', JSON.stringify(pd));
        exportPaymentExcel(); const p = await __get(); const pa = XLSX.utils.sheet_to_json(p.wb.Sheets[p.wb.SheetNames[0]], { header: 1, defval: '' });
        return { tax: ta.slice(1).map((x) => x[4]).join(','), sum: sa.slice(-1)[0].join(','), pay: pa.map((x) => x.join('/')).join(' ; ') };
      });
      ck('★ 세무내역 결제수단 — 옛 줄(이름 괄호)·새 줄(method)·지출', r.tax, '카드,현금,계좌이체');
      ck('★ 세무요약 맨 아래 합계', r.sum, '합계,161000,30000,131000,14636');
      ck('★ 수납 엑셀 — 청구 없음 · 납부액 칸', r.pay, '이름/코스/월정액/등록비/납부여부/납부방법/납부일/납부액 ; 있음/반/100000/0/납부/카드/2026-12-05/100000 ; 영원/반/0/0/청구 없음///0');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS·ExcelJS(앱과 같은 판) · 바깥 요청 차단 — 실제 api 0 · 실제 엑셀 프로그램 재계산은 못 함(엑셀 규칙 검사로 대신)');
  process.exit(fail ? 1 : 0);
})();
