/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-S(v437) — 엑셀 새 사람은 이번 달부터 청구 · 보강 따로 · 코스·세무 줄은 고른 것만 지움
   (크롬 · 진짜 SheetJS 0.18.5 · 시계 2026-12-15 KST 고정 · 바깥 요청 가짜 · 실제 api·문자 0)
   ① 엑셀 새 사람 둘(월정액 있음·없음) + 고친 사람 하나 → 이력 · 지난달 정산·미납 문자·수납 엑셀에 안 나옴 / 이번 달엔 나옴 ·
      미리보기 한 줄 · 내려받은 파일을 다시 올리면 바뀐 사람 0 · 물류 새 사람 이력 0 · OLD(8eb96ed) 대조
   ② 보강 없음·1회·여러 번 · 다니는 날 출석과 섞임 · 지난달 · 출석 수·결석·출석률 그대로 · 엑셀 앞 칸 = OLD
   ③ 확인 창이 떠 있는 동안 앞줄 더해짐·앞줄 지워짐·그 줄 지워짐·그 줄 금액 바뀜 × 코스·세무 수입·세무 지출 · 거래명세서 수금 줄 ·
      OLD = 틀린 줄(대조) / NEW = 고른 줄만 · 다른 사람 납부 그대로 · 확인 창 글 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 190) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92S_OLD || '8eb96ed';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92s_new.html', fileOld = COS_ROOT + '/_run92s_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, biz) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [], reqs: [] };
  await p.clock.install({ time: new Date('2026-12-15T10:00:00+09:00') });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); st.reqs.push(u.split('/api/')[1].split('?')[0]);
    let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    let body = { ok: true, code: 0 };
    if (/kakao-search/.test(u)) body = { documents: [{ x: '126.80', y: '37.50', address_type: 'ROAD_ADDR' }] };
    if (q.action === 'checkPinDup') body = { ok: true, dup: false };
    if (q.action === 'migrateMemberPins') body = { ok: true, dup: 0, bad: 0 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof handleExcelFile === 'function' && typeof deleteTaxRecord === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((biz) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92s';
    window._auth = { currentUser: { uid: 'own_x', isAnonymous: false, getIdToken: async () => 'TOK' } };
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.42, destLon: 126.67, name: '시험' });
    currentMode = 'admin'; currentAdminTab = 'members';
    cars = [{ id: 'car1', name: '1호차' }]; courses = [{ id: 'c1', name: '반' }];
    window.alert = (m) => { (window.__alerts = window.__alerts || []).push(String(m)); };
    window.confirm = () => true;
    window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.saveCarState = () => Promise.resolve(true);
    window.saveMembers = function () { localStorage.setItem('tkd_members', JSON.stringify(members)); return Promise.resolve(true); };
    window.saveCourses = function () {};
    window.__sms = []; window.smsOpen = function (ph, msg) { window.__sms.push(ph.join(',') + '|' + msg); };
    window.__xw = null; XLSX.writeFile = function (wb) { window.__xw = wb; };
    ['upload-result', 'admin-content'].forEach((id) => { if (!document.getElementById(id)) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); } });
    window.__seed = function (list) { members = JSON.parse(JSON.stringify(list)); localStorage.setItem('tkd_members', JSON.stringify(members)); _lsBase = { members: JSON.parse(JSON.stringify(list)) }; nextId = 50; localStorage.setItem('tkd_payments', '{}'); localStorage.setItem('tkd_tax', '{}'); };
    window.__m = function (name) { return members.find((x) => x.name === name); };
    window.__run = async function (aoa, opt) {
      opt = opt || {};
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 's'); const bin = XLSX.write(wb, { type: 'binary', bookType: 'xlsx' });
      return window.__runBin(bin, opt);
    };
    window.__runBin = async function (bin, opt) {
      opt = opt || {};
      const el = document.getElementById('upload-result'); el.textContent = '';
      const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
      handleExcelFile({ name: 'm.xlsx' });
      for (let t = 0; t < 400; t++) { await new Promise((r) => setTimeout(r, 20)); if (document.getElementById('xp-save')) break; }
      window.FileReader = Orig;
      const head = (document.getElementById('xp-head') || {}).textContent || '';
      const nb = (document.getElementById('xp-newbill') || {}).textContent || '';
      if (opt.cancel) { xlPreviewClose(); return { head, nb }; }
      document.getElementById('xp-save').click();
      for (let t = 0; t < 2000; t++) { await new Promise((r) => setTimeout(r, 20)); if (/업로드 완료/.test(el.textContent)) break; }
      await new Promise((r) => setTimeout(r, 40));
      return { head, nb, out: el.textContent };
    };
    window.__rep = function (ym, name) { const d = buildPayReportData(ym); const r = d.rows.find((x) => x.name === name); return r ? r.charge + '/' + r.paid + '/' + r.unpaid : '없음'; };
    window.__unpaidAll = function (y, mo) { payViewYear = y; payViewMonth = mo; window.__sms = []; sendUnpaidAll(); return window.__sms.length ? window.__sms[0].split('|')[0] : '(없음)'; };
    window.__payXls = function (y, mo, name) { payViewYear = y; payViewMonth = mo; window.__xw = null; exportPaymentExcel(); const ws = window.__xw.Sheets[window.__xw.SheetNames[0]]; const a = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }); const r = a.find((x) => x[0] === name); return r ? r.slice(2, 5).join('/') : '없음'; };
  }, biz);
  return { ctx, p, st };
}
const MEM = (id, extra) => Object.assign({ id, name: '사람' + id, courseId: 'c1', carId: 'car1', location: '주소' + id, lat: 37.4, lon: 126.6, dropLocation: '주소' + id, dropLat: 37.4, dropLon: 126.6, phone: '010-1000-000' + id, phone2: '', days: ['월'], regfee: 0, monthly: 100000, note: '', on: true, carIdDrop: '', aloneDrop: false, byDay: {} }, extra || {});
const H = ['이름', '픽업장소', '연락처', '월정액', '번호(고치지 마세요)'];

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 엑셀 새 사람 = 이번 달(12월)부터 청구');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file, 'academy');
      const r = await X.p.evaluate(async ({ H, M }) => {
        __seed(M);
        const u = await __run([H, ['사람1', '바뀐주소1', '010-1000-0001', 100000, 1], ['새A', '주소A', '010-2000-0001', 150000, ''], ['새B', '주소B', '010-2000-0002', 0, '']]);
        const A = __m('새A'), B = __m('새B'), P1 = __m('사람1');
        return {
          hist: [JSON.stringify(A.monthlyHist || null), JSON.stringify(B.monthlyHist || null), JSON.stringify(P1.monthlyHist || null), P1.location].join(' | '),
          rep: [__rep('2026-11', '새A'), __rep('2026-12', '새A'), __rep('2026-11', '사람1')].join(' | '),
          sms: [__unpaidAll(2026, 11), __unpaidAll(2026, 12)].join(' | '),
          xls: [__payXls(2026, 11, '새A'), __payXls(2026, 12, '새A')].join(' | '),
          nb: u.nb, head: u.head,
        };
      }, { H, M: [MEM(1)] });
      const N = tag === 'NEW';
      ck((N ? '★ ' : '  ') + tag + ' 새A 이력 · 새B · 사람1 · 사람1 주소', r.hist, N ? '[{"from":"2026-12","v":150000}] | null | null | 바뀐주소1' : 'null | null | null | 바뀐주소1');
      ck((N ? '★ ' : '  ') + tag + ' 정산 11월 새A · 12월 새A · 11월 사람1', r.rep, N ? '없음 | 150000/0/150000 | 100000/0/100000' : '150000/0/150000 | 150000/0/150000 | 100000/0/100000');
      ck((N ? '★ ' : '  ') + tag + ' 미납 문자 받는 번호 11월 · 12월', r.sms, N ? '010-1000-0001 | 010-1000-0001,010-2000-0001' : '010-1000-0001,010-2000-0001 | 010-1000-0001,010-2000-0001');
      ck((N ? '★ ' : '  ') + tag + ' 수납 엑셀 새A 11월 · 12월 (월정액/등록비/납부여부)', r.xls, N ? '0/0/청구 없음 | 150000/0/미납' : '150000/0/미납 | 150000/0/미납');
      ck('  ' + tag + ' 미리보기 한 줄', r.nb, N ? '새 사람은 이번 달(12월)부터 청구해요 — 전부터 다닌 사람은 등록 창의 「청구 시작 달」에서 바꿀 수 있어요' : '');
      if (N) {
        ck('  미리보기 머리', r.head, '새로 2명 · 바뀐 사람 1명 · 그대로 0명 · 못 올린 줄 0');
        /* 내려받은 파일을 그대로 다시 올리면 바뀐 사람 0 */
        const r2 = await X.p.evaluate(async () => {
          window.__xw = null; downloadMembersExcel(); const bin = XLSX.write(window.__xw, { type: 'binary', bookType: 'xlsx' });
          const u = await __runBin(bin, { cancel: true }); return u.head + ' | ' + u.nb;
        });
        ck('★ 내려받은 파일 다시 올림 — 바뀐 사람 0 · 새 사람 0(한 줄 없음)', r2, '새로 0명 · 바뀐 사람 0명 · 그대로 3명 · 못 올린 줄 0 | ');
        /* 새 사람 월정액이 하나도 없으면 한 줄 없음 */
        const r3 = await X.p.evaluate(async ({ H, M }) => { __seed(M); const u = await __run([H, ['새C', '주소C', '010-3000-0001', 0, '']], { cancel: true }); return u.head + ' | ' + u.nb; }, { H, M: [MEM(1)] });
        ck('  새 사람 월정액 0뿐 — 한 줄 없음', r3, '새로 1명 · 바뀐 사람 0명 · 그대로 0명 · 못 올린 줄 0 | ');
      }
      ck('  ' + tag + ' 페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, fileNew, 'logistics');
      const r = await X.p.evaluate(async () => {
        __seed([]);
        await __run([['거래처명', '거래처주소', '거래처전화', '월정액'], ['새물류', '주소L', '010-4000-0001', 300000]]);
        const m = __m('새물류'); return (m ? JSON.stringify(m.monthlyHist || null) + ' ' + m.monthly : '없음');
      });
      ck('  물류 새 거래처 — 이력 0(종전 그대로 · 물류 양식엔 월정액 칸 없음)', r, 'null 0');
      await X.ctx.close();
    }

    console.log('\n════ ② 보강은 따로 (출석 수·출석률 그대로)');
    const attJob = (P, ym) => P.p.evaluate(async ({ ym, M }) => {
      /* 12월: 1일 화 · 월요일 = 7·14 · 다니는 날 월 */
      __seed(M);
      const att = { '2026-12-07': { 1: 'present', 2: 'present', 3: 'present' }, '2026-12-14': { 1: 'absent', 2: 'present', 3: 'absent' },
        '2026-12-02': { 2: 'present', 3: 'present' }, '2026-12-03': { 3: 'present' }, '2026-12-05': { 3: 'present' },
        '2026-11-04': { 3: 'present' }, '2026-11-09': { 3: 'present' } };
      localStorage.setItem('tkd_attendance', JSON.stringify(att)); localStorage.setItem('tkd_attendance_time', '{}');
      attSumYm = ym || '';
      const box = document.createElement('div'); box.innerHTML = renderAttSummary();
      const mk = box.querySelector('#att-makeup'); const big = [...box.querySelectorAll('div[style*="font-size:20px"]')].map((d) => d.textContent).join('/');
      window.__xw = null; exportAttendanceExcel(); const ws = window.__xw.Sheets[window.__xw.SheetNames[0]]; const a = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      let blank = 0; Object.keys(ws).forEach((k) => { if (k[0] !== '!' && ws[k].t === 's' && ws[k].v === '') blank++; });
      return { mk: mk ? mk.textContent : '(없음)', big, hdrTail: a[0].slice(-4).join('/'), rows: a.slice(1).map((x) => x[0] + ':' + x.slice(-4).join('/')).join(' ; '), front: JSON.stringify(a.map((x) => x.slice(0, x.length))), blank, n: a[0].length, sheet: window.__xw.SheetNames[0] };
    }, { ym, M: [MEM(1, { name: '없음' }), MEM(2, { name: '한번' }), MEM(3, { name: '여럿' })] });
    {
      const N = await openPage(b, fileNew, 'academy'), O = await openPage(b, fileOld, 'academy');
      const n = await attJob(N, ''), o = await attJob(O, '');
      ck('★ 화면 — 보강 있는 사람만', n.mk, '보강 · 한번 보강 1회 · 여럿 보강 3회');
      ck('  (대조) OLD 화면엔 보강 줄 없음', o.mk, '(없음)');
      ck('  출석 수 · 결석 · 출석률 = OLD', n.big + ' = ' + o.big, '4/2/67% = 4/2/67%');
      ck('★ 엑셀 맨 끝 「보강」 · 줄마다 (출석/결석/출석률/보강)', n.hdrTail + ' # ' + n.rows, '출석/결석/출석률/보강 # 없음:1/1/50%/ ; 한번:2/0/100%/1 ; 여럿:1/1/50%/3');
      const strip = (s) => JSON.stringify(JSON.parse(s).map((x, i) => { const y = x.slice(0, o.n); while (y.length && y[y.length - 1] === '') y.pop(); return y; }));
      ck('  엑셀 앞 칸 = OLD(보강 칸 앞까지 바이트 같음)', strip(n.front) === strip(o.front) && n.n === o.n + 1, true);
      ck('  엑셀 빈 글자 칸 — 「보강」 칸이 더하지 않음(= OLD · 출결 칸의 빈 날은 원래 있던 것)', n.blank + ' = ' + o.blank, o.blank + ' = ' + o.blank);
      const n2 = await attJob(N, '2026-11'), o2 = await attJob(O, '2026-11');
      ck('★ 지난달(11월 · 월요일 다섯) — 여럿 보강 1회(4일 수) · 9일 월 출석 1/5', n2.mk + ' # ' + n2.rows, '보강 · 여럿 보강 1회 # 없음:0/0/0%/ ; 한번:0/0/0%/ ; 여럿:1/0/20%/1');
      ck('  11월 출석 수 · 출석률 = OLD', n2.big + ' = ' + o2.big, o2.big + ' = ' + o2.big);
      ck('  공공 — 낱말 「추가 이용」(92-S 판은 「보강」 · 92-S2 사장님 결정)', await N.p.evaluate(() => { window._userBizType = 'public'; return T('보강'); }), '추가 이용');
      await N.ctx.close(); await O.ctx.close();
    }

    console.log('\n════ ③ 지울 때는 고른 것만 — 확인 창이 떠 있는 동안 목록이 바뀜');
    const delJob = (P, kind, scen) => P.p.evaluate(async ({ kind, scen, M }) => {
      let cb = null, title = ''; window.__toasts = []; window.__alerts = [];
      window.showConfirmModal = function (fn, t) { cb = fn; title = t || ''; };
      __seed(M);
      if (kind === 'course') {
        courses = [{ id: 'c1', name: '1반' }, { id: 'c2', name: '2반' }, { id: 'c3', name: '3반' }];
        members.forEach((m) => { m.courseId = 'c1'; });
        deleteCourse(1);   /* 2반 */
        if (scen === 'addFront') courses.unshift({ id: 'c0', name: '0반' });
        if (scen === 'delFront') courses.splice(0, 1);
        if (scen === 'delSelf') courses.splice(1, 1);
        if (scen === 'link') members[0].courseId = 'c2';
        if (cb) cb();
        return title + ' # ' + courses.map((c) => c.name).join(',') + ' # ' + (window.__toasts.slice(-1)[0] || '') + (window.__alerts && window.__alerts.length ? ' # alert' : '');
      }
      /* 세무: 12월 수입 셋(수강료 둘 · 수금 하나) · 지출 둘 · 납부 김민준·이서연 */
      const pays = {}; pays[getPaymentKey(1, 2026, 12)] = { paid: true, method: '카드', date: '2026-12-03', fee: 100000 }; pays[getPaymentKey(2, 2026, 12)] = { paid: true, method: '현금', date: '2026-12-04', fee: 100000 };
      localStorage.setItem('tkd_payments', JSON.stringify(pays));
      localStorage.setItem('tkd_invoices', JSON.stringify([{ id: 'inv1', memberId: 9, date: '2026-12-01', items: [], payments: [{ amount: 50000, date: '2026-12-05', method: '계좌' }, { amount: 30000, date: '2026-12-06', method: '계좌' }] }]));
      const inc = [
        { id: 't1', name: '김민준 12월 수강료', amount: 100000, category: '수강료', date: '2026-12-03', source: 'payment', linkMemberId: 1, linkYear: 2026, linkMonth: 12 },
        { id: 't2', name: '이서연 12월 수강료', amount: 100000, category: '수강료', date: '2026-12-04', source: 'payment', linkMemberId: 2, linkYear: 2026, linkMonth: 12 },
        { id: 't3', name: '가거래처 수금', amount: 30000, category: '수금', date: '2026-12-06', source: 'payment', linkInvId: 'inv1', linkPayIdx: 1 },
      ];
      const exp = [{ id: 'e1', name: '주유', amount: 50000, category: '차량유지비', date: '2026-12-02' }, { id: 'e2', name: '보험', amount: 70000, category: '보험료', date: '2026-12-02' }];
      localStorage.setItem('tkd_tax', JSON.stringify({ '2026_12': { income: inc, expense: exp } }));
      taxViewYear2 = 2026; taxViewMonth2 = 12;
      const type = kind === 'exp' ? 'expense' : 'income', idx = kind === 'inv' ? 2 : 1;   /* 수입 = 이서연(1) · 수금 = 가거래처(2) · 지출 = 보험(1) */
      deleteTaxRecord(type, idx);
      const D = loadTaxData(); const L = D['2026_12'][type];
      if (scen === 'addFront') L.unshift({ id: 't0', name: '앞에 더한 줄', amount: 1, category: '기타', date: '2026-12-01' });
      if (scen === 'delFront') L.splice(0, 1);
      if (scen === 'delSelf') L.splice(idx, 1);
      if (scen === 'amount') L[idx].amount = 999;
      if (scen) localStorage.setItem('tkd_tax', JSON.stringify(D));
      if (cb) cb();
      const A = loadTaxData()['2026_12'][type].map((r) => r.name + (r.amount === 999 ? '(999)' : '')).join(',');
      const P2 = loadPayments(); const pd = (id) => (P2[getPaymentKey(id, 2026, 12)] && P2[getPaymentKey(id, 2026, 12)].paid) ? '납부' : '미납';
      const iv = JSON.parse(localStorage.getItem('tkd_invoices'))[0].payments.map((x) => x.amount).join(',');
      return title + ' # ' + A + ' # 김민준 ' + pd(1) + ' · 이서연 ' + pd(2) + ' # 수금 ' + iv + ' # ' + (window.__toasts.slice(-1)[0] || '');
    }, { kind, scen, M: [MEM(1, { name: '김민준' }), MEM(2, { name: '이서연' }), MEM(3, { name: '박도윤' })] });
    {
      const N = await openPage(b, fileNew, 'academy'), O = await openPage(b, fileOld, 'academy');
      /* 코스 */
      for (const [scen, want, wantOld] of [
        ['', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 1반,3반 # ', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 1반,3반 # '],
        ['addFront', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 0반,1반,3반 # ', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 0반,2반,3반 # '],
        ['delFront', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 3반 # ', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 2반 # '],
        ['delSelf', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 1반,3반 # 이미 지워졌어요', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 1반 # '],
        ['link', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 1반,2반,3반 #  # alert', '「2반」 코스를 삭제할까요?\n아래 「저장」을 눌러야 서버에 반영돼요. # 1반,3반 # ']]) {
        const n = await delJob(N, 'course', scen), o = await delJob(O, 'course', scen);
        ck((scen ? '★ ' : '  ') + '코스 ' + (scen || '그대로') + ' — NEW', n, want);
        ck('    (대조) OLD', o, wantOld);
      }
      /* 세무 수입(이서연) */
      const T1 = '「이서연 12월 수강료」 100,000원을 삭제할까요? · 이서연 12월 납부도 미납으로 돌아가요';
      for (const [scen, want, wantOld] of [
        ['', T1 + ' # 김민준 12월 수강료,가거래처 수금 # 김민준 납부 · 이서연 미납 # 수금 50000,30000 # ', ' # 김민준 12월 수강료,가거래처 수금 # 김민준 납부 · 이서연 미납 # 수금 50000,30000 # '],
        ['addFront', T1 + ' # 앞에 더한 줄,김민준 12월 수강료,가거래처 수금 # 김민준 납부 · 이서연 미납 # 수금 50000,30000 # ', ' # 앞에 더한 줄,이서연 12월 수강료,가거래처 수금 # 김민준 미납 · 이서연 납부 # 수금 50000,30000 # '],
        ['delFront', T1 + ' # 가거래처 수금 # 김민준 납부 · 이서연 미납 # 수금 50000,30000 # ', ' # 이서연 12월 수강료 # 김민준 납부 · 이서연 납부 # 수금 50000 # '],
        ['delSelf', T1 + ' # 김민준 12월 수강료,가거래처 수금 # 김민준 납부 · 이서연 납부 # 수금 50000,30000 # 목록이 바뀌었어요 — 다시 확인해 주세요', ' # 김민준 12월 수강료 # 김민준 납부 · 이서연 납부 # 수금 50000 # '],
        ['amount', T1 + ' # 김민준 12월 수강료,이서연 12월 수강료(999),가거래처 수금 # 김민준 납부 · 이서연 납부 # 수금 50000,30000 # 목록이 바뀌었어요 — 다시 확인해 주세요', ' # 김민준 12월 수강료,가거래처 수금 # 김민준 납부 · 이서연 미납 # 수금 50000,30000 # ']]) {
        const n = await delJob(N, 'inc', scen), o = await delJob(O, 'inc', scen);
        ck((scen ? '★ ' : '  ') + '세무 수입 ' + (scen || '그대로') + ' — NEW', n, want);
        ck('    (대조) OLD', o, wantOld);
      }
      /* 세무 지출(보험) */
      const T2 = '「보험」 70,000원을 삭제할까요?';
      for (const [scen, want] of [['', T2 + ' # 주유 # 김민준 납부 · 이서연 납부 # 수금 50000,30000 # '], ['addFront', T2 + ' # 앞에 더한 줄,주유 # 김민준 납부 · 이서연 납부 # 수금 50000,30000 # '], ['delFront', T2 + ' #  # 김민준 납부 · 이서연 납부 # 수금 50000,30000 # '], ['delSelf', T2 + ' # 주유 # 김민준 납부 · 이서연 납부 # 수금 50000,30000 # 목록이 바뀌었어요 — 다시 확인해 주세요'], ['amount', T2 + ' # 주유,보험(999) # 김민준 납부 · 이서연 납부 # 수금 50000,30000 # 목록이 바뀌었어요 — 다시 확인해 주세요']]) {
        ck((scen ? '★ ' : '  ') + '세무 지출 ' + (scen || '그대로'), await delJob(N, 'exp', scen), want);
      }
      ck('  (대조) OLD 지출 앞줄 더해짐 — 주유가 지워짐', (await delJob(O, 'exp', 'addFront')).split(' # ')[1], '앞에 더한 줄,보험');
      /* 거래명세서 수금 줄 */
      const T3 = '「가거래처 수금」 30,000원을 삭제할까요? · 거래명세서 수금도 함께 지워져 미수로 돌아가요';
      ck('★ 수금 줄 그대로 — 그 수금만 지움', await delJob(N, 'inv', ''), T3 + ' # 김민준 12월 수강료,이서연 12월 수강료 # 김민준 납부 · 이서연 납부 # 수금 50000 # ');
      ck('★ 수금 줄 · 앞줄 지워짐 — 그 수금만', await delJob(N, 'inv', 'delFront'), T3 + ' # 이서연 12월 수강료 # 김민준 납부 · 이서연 납부 # 수금 50000 # ');
      ck('    (대조) OLD 수금 줄 · 앞줄 지워짐 — 지울 줄 없음(idx 넘침)', (await delJob(O, 'inv', 'delFront')).split(' # ').slice(1, 4).join(' # '), '이서연 12월 수강료,가거래처 수금 # 김민준 납부 · 이서연 납부 # 수금 50000,30000');
      /* 내용이 똑같은 줄 둘(옛 줄 · id 없음) — 어느 것을 지워도 같다 */
      const r = await N.p.evaluate(() => {
        let cb = null; window.showConfirmModal = function (fn) { cb = fn; };
        const row = { name: '현금 매출', amount: 5000, category: '기타', date: '2026-12-09' };
        localStorage.setItem('tkd_tax', JSON.stringify({ '2026_12': { income: [Object.assign({}, row), Object.assign({}, row), { name: '다른', amount: 1, category: '기타', date: '2026-12-09' }], expense: [] } }));
        taxViewYear2 = 2026; taxViewMonth2 = 12; deleteTaxRecord('income', 1); cb();
        return loadTaxData()['2026_12'].income.map((x) => x.name).join(',');
      });
      ck('  똑같은 옛 줄 둘 — 하나만 지움', r, '현금 매출,다른');
      ck('  NEW 페이지 오류 0', N.st.errs.join(' | '), '');
      await N.ctx.close(); await O.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS · 바깥 요청 가짜 · 실제 api·문자 0');
})();
