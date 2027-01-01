/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드100-A3 ㉢(v472) 실제 크롬 — 「🧾 신고 자료」 (개인화물 · 360px · 가짜 자료 · 바깥 차단 · 실서버·국세청·홈택스·발송 0)
   ① 1년치 가상 기록 → 부가세 자료(2기·1기)·간편장부 합계를 손셈과 원 단위로 · 장부 합계 줄·장부에 이어진 수금·지운 건은 안 셈 · 12월 작성/1월 계산서 · 6/30 싣고 7/1 내림
   ② 빠진 것 점검 일곱 · 누르면 그 기록으로 ③ 장부를 다 못 읽으면 안 만듦 ④ 세무일정 줄에서 바로 ⑤ 인쇄(모든 쪽 아래 한 줄)·엑셀 세 시트 셀 값
   ⑥ 간이과세 = 1년 · 칸 번호 없음 ⑦ 두 기기 ⑧ 물류·학원·공공 = v471 · 개인화물 앞 네 탭도 탭 줄 말고 같음 ⑨ 360px 가로 넘침 0 · 그림 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 190) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN100E_OLD || require('../thisref.js').thisRef(471) || 'aab360e';
const NEW_REF = process.env.COS_RUN100E_NEW || require('../thisref.js').thisRef(472) || '';
const fileNew = COS_ROOT + '/_run100e_new.html', fileOld = COS_ROOT + '/_run100e_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const SHOT = process.env.COS_SHOT_DIR || '';
async function page(b, file, when, vp) {
  const ctx = await b.newContext({ viewport: vp || { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); d.accept(); });
  if (when) await p.clock.install({ time: new Date(when) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderTax === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
/* biz: 'cargo' | 'logistics' | 'academy' | 'public' */
async function asBiz(p, biz) {
  await p.evaluate((biz) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz === 'cargo' ? 'logistics' : biz; window._userBizSub = biz === 'cargo' ? 'cargo' : ''; window._userOrgId = biz + '_t100e'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); orgSettings.name = '김차주화물'; cars = [{ id: 'car1', name: '1호차', number: '12가3456' }]; courses = [];
    localStorage.setItem('tkd_cars__' + getFbOrgId(), JSON.stringify(cars));
    window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: function () { return { key: arguments[arguments.length - 1] }; },
      getDoc: async function () { return { exists: () => false, data: () => null }; },
      runTransaction: async function (db, fn) { const tx = { get: async () => ({ exists: () => false, data: () => null }), set: () => {} }; return fn(tx); }
    });
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.showToast = function () {};
    members = [{ id: 3, name: '바른로지스', location: '인천 서구', lat: 37.5, lon: 126.6, on: true, days: ['월', '화', '수', '목', '금', '토', '일'], carId: 'car1' }];
    localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members));
    switchTab('admin'); if (typeof _lgLoaded !== 'undefined') { _lgLoaded = true; _lgRows = {}; }
  }, biz);
}
/* 1년치 가상 기록(손셈 표는 결과_100A3 ㉢) */
async function seed(p) {
  await p.evaluate(() => {
    _lgRows = {
      L1: { id: 'L1', date: '2026-02-03', client: '바른로지스', memberId: 3, from: '인천', to: '대전', fare: 200000, vat: 'add', bill: { st: 'done', date: '2026-02-03' }, fee: 20000, ins: 1000, toll: 11000, park: 3000, costEv: { toll: { k: 'card', sup: 11000, vat: 0 } }, at: 1 },
      L2: { id: 'L2', date: '2026-06-30', ddate: '2026-07-01', client: '새마유통', from: '평택', to: '수원', fare: 110000, vat: 'inc', bill: { st: 'skip' }, etc: 5500, wht: 3300, costEv: { etc: { k: 'cash', sup: 5000, vat: 500 } }, at: 2 },
      L3: { id: 'L3', date: '2026-08-10', client: '바른로지스', memberId: 3, from: '김포', to: '부천', fare: 50000, vat: 'free', at: 3 },
      L4: { id: 'L4', date: '2026-12-27', client: '바른로지스', memberId: 3, from: '인천', to: '천안', fare: 100000, vat: 'add', bill: { st: 'done', date: '2027-01-05' }, toll: 2200, costEv: { toll: { k: 'card', sup: 2000, vat: 200, vy: 'y' } }, at: 4 },
      L5: { id: 'L5', date: '2026-09-09', client: '지운건', fare: 999999, vat: 'add', del: true, at: 5 }
    };
    localStorage.setItem('tkd_carlog', JSON.stringify({ plans: {}, records: [
      { id: 'c1', carId: 'car1', type: 'fuel', date: '2026-03-05', amount: 88000, liters: 55, ev: { k: 'card', sup: 80000, vat: 8000 } },
      { id: 'c2', carId: 'car1', type: 'fuel', date: '2026-09-10', amount: 66000, ev: { k: 'tax', sup: 60000, vat: 6000 } },
      { id: 'c3', carId: 'car1', type: 'repair', date: '2026-10-01', amount: 33000, item: '타이어', ev: { k: 'simple', sup: 33000, vat: 0 } },
      { id: 'c4', carId: 'car1', type: 'etc', date: '2026-07-01', amount: 5500, item: '세차' },
      { id: 'c5', carId: 'car1', type: 'odo', date: '2026-07-02', odo: 12345 },
      { id: 'c6', carId: 'car1', type: 'acc', date: '2026-07-03', amount: 700000 }
    ] }));
    localStorage.setItem('tkd_tax', JSON.stringify({
      '2026_03': { income: [], expense: [{ name: '통행료(카드)', category: '통행료', amount: 4400, date: '2026-03-02', ev: { k: 'card', sup: 4400, vat: 0 } }] },
      '2026_08': { income: [{ name: '용달 운임(카드)', category: '용달 운임', amount: 33000, date: '2026-08-20', taxType: '과세', method: '카드' }], expense: [] },
      '2026_09': { income: [], expense: [{ name: '차·장비 산 것(계좌이체)', category: '차·장비 산 것', amount: 22000000, date: '2026-09-20', ev: { k: 'tax', sup: 20000000, vat: 2000000 }, asset: { sellDate: '2026-12-01', sellAmt: 5000000 } }] },
      '2026_10': { income: [{ name: '유가보조금(계좌이체)', category: '유가보조금', amount: 300000, date: '2026-10-25', taxType: '보조금' }], expense: [] },
      '2026_11': { income: [{ name: '운행 장부 운임(2026-11)', category: '운송 수입', amount: 999, date: '2026-11-30', source: 'ledger', ledgerYm: '2026-11', ledgerPart: 'tax', taxType: '과세' }],
        expense: [{ name: '보험료(계좌이체)', category: '보험료', amount: 600000, date: '2026-11-15', ev: { k: 'none', sup: 600000, vat: 0 } }, { name: '통신비(카드)', category: '통신비', amount: 55000, date: '2026-12-05', ev: { k: 'card', sup: 50000, vat: 5000 } }] }
    }));
  });
}
const vatOf = (p) => p.evaluate(() => { const D = rpData(), g = D.vat.g, f = (k) => [g(k).n, g(k).sup, g(k).vat].join('/'); return ['s1', 's34', 'free', 'p10', 'p11', 'p14', 'p14a'].map(f).join(' ') + ' | ' + D.vat.salesVat + ' ' + D.vat.buyVat; });
const outOf = (p) => p.evaluate(() => { const g = rpData().vat.g; return ['simple', 'noev', 'unset', 'zero', 'taken', 'sale', 'subsidy'].map((k) => k + ':' + g(k).n + '/' + g(k).amt).join(' '); });
(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 1년치 손셈 — 부가세 자료 · 간편장부');
    const X = await page(b, fileNew, '2027-01-20T10:00:00+09:00'); await asBiz(X.p, 'cargo'); await seed(X.p);
    ck('처음 기간 = 2026년 2기(1월에 연 일반과세)', await X.p.evaluate(() => JSON.stringify(rpViewNow())), '{"y":2026,"p":"h2"}');
    /* 2기 손셈: s34 = L2(100,000/10,000) + 세무 수입 33,000(30,000/3,000) · free = L3 50,000 · p10 = 주유 9/10 · p11 = 차 산 것 · p14 = L2 기타 5,000/500 + L4 민자 통행료 2,000/200 + 통신비 50,000/5,000 */
    ck('2기 칸 (1)(3/4)면세(10)(11)(14)(14고정) | 받은·낸 부가세', await vatOf(X.p), '0/0/0 2/130000/13000 1/50000/0 1/60000/6000 1/20000000/2000000 3/57000/5700 0/0/0 | 13000 2011700');
    ck('2기 안 들어간 것', await outOf(X.p), 'simple:1/33000 noev:1/600000 unset:1/5500 zero:0/0 taken:0/0 sale:1/5000000 subsidy:1/300000');
    await X.p.evaluate(() => { _rpView = { y: 2026, p: 'h1' }; });
    ck('1기 칸 · 통행료 카드 11,000·세무 통행료 4,400 = 부가세 0(zero) · 뗀 돈 21,000', await vatOf(X.p) + ' ‖ ' + await outOf(X.p), '1/200000/20000 0/0/0 0/0/0 0/0/0 0/0/0 1/80000/8000 0/0/0 | 20000 8000 ‖ simple:0/0 noev:0/0 unset:1/3000 zero:2/15400 taken:2/21000 sale:0/0 subsidy:0/0');
    /* 간편장부 2026: ⑤ 200,000+100,000+50,000+30,000+300,000 · ⑥ 열셋 합 874,900 / 부가세 19,700 · ⑦ 20,000,000 − 5,000,000 */
    ck('간편장부 ⑤ ⑥ ⑦ 합계 · 줄 수 · 이미 낸 세금', await X.p.evaluate(() => { const B = rpData().book, t = B.tot; return [t.in5, t.in5v, t.out6, t.out6v, t.as7, t.as7v, B.rows.length, B.paid.length + '/' + B.paid[0].amt].join(' '); }), '680000 33000 874900 19700 15000000 2000000 20 1/3300');
    ck('계정과목 합계 몇 · 유가보조금 = 기타 수입(확인) · 산재 = 확인 · 운임 합', await X.p.evaluate(() => { const A = rpData().book.acc, f = (n) => { const a = A.find((x) => x.name === n); return a ? a.amt + (a.chk ? '확인' : '') : '-'; }; return [f('매출(운송 수입)'), f('기타 수입(유가보조금)'), f('보험료(산재)'), f('차량유지비 — 유류비'), f('차량유지비 — 통행료'), f('사업용 자산(차·장비) 판 것')].join(' '); }), '350000 300000확인 1000확인 140000 17400확인 -5000000확인');
    ck('장부 합계 줄(999)·지운 건(999,999)·L4(계산서 2027-01-05) = 2026 에 없음 · 차계부 사고·계기판 줄 없음', await X.p.evaluate(() => { const I = rpData().items; return [I.some((x) => x.amt === 999 || x.amt === 999999), I.some((x) => x.k === 'fare' && x.id === 'L4'), I.some((x) => x.id === 'c5' || x.id === 'c6'), I.filter((x) => x.k === 'fare').map((x) => x.id + '@' + x.date).join(',')].join(' '); }), 'false false false L1@2026-02-03,L2@2026-07-01,L3@2026-08-10');
    ck('2027년 보기 = L4 운임 1/5 (1)', await X.p.evaluate(() => { _rpView = { y: 2027, p: 'h1' }; const g = rpData().vat.g('s1'); _rpView = { y: 2026, p: 'h2' }; return g.n + '/' + g.sup + '/' + g.vat; }), '1/100000/10000');

    console.log('\n════ ② 빠진 것 점검 · 누르면 그 기록으로');
    ck('2기 점검 개수 bill·ev·biz·fuel·dup·kind·mis', await X.p.evaluate(() => rpData().checks.map((c) => c.key + ':' + c.list.length).join(' ')), 'bill:1 ev:1 biz:2 fuel:2 dup:2 kind:1 mis:1');
    await X.p.evaluate(() => { switchAdminTab('tax'); taxTab = 'report'; renderTax(); });
    const scr = await X.p.evaluate(() => { const b = document.getElementById('rp-box'); return [!!b, document.querySelectorAll('#rp-vat .rp-vrow').length, document.querySelectorAll('.rp-chk').length, document.querySelectorAll('.rp-go').length, (document.getElementById('rp-side') || {}).textContent, !!document.getElementById('tax-tab-report')].join(' | '); });
    ck('화면 칸 7줄 · 점검 7 · 누를 줄 10 · 받은/낸 부가세 · 탭', scr, 'true | 7 | 7 | 10 | 받은 부가세(매출)13,000원낸 부가세(매입 · 위 칸)2,011,700원 | true');
    const go = async (key, idx) => X.p.evaluate(([key, idx]) => { switchAdminTab('tax'); taxTab = 'report'; renderTax(); const el = document.querySelectorAll('.rp-chk[data-k="' + key + '"] .rp-go')[idx || 0]; el.click();
      const lg = document.getElementById('ledger-modal'), cl = document.getElementById('carlog-modal');
      return [taxTab, lg ? 'lg' : '', cl && cl.style.display !== 'none' ? 'cl:' + carlogEditId : '', document.querySelector('#member-modal.show') ? 'mem:' + document.getElementById('edit-id').value : '', taxViewMonth2].join(','); }, [key, idx]);
    ck('계산서 안 끊은 운임 → 장부 건 창', (await go('bill')).indexOf('lg') >= 0, true);
    await X.p.evaluate(() => { const lm = document.getElementById('ledger-modal'); if (lm) lm.remove(); });
    ck('증빙 안 고른 지출 → 차계부 그 기록', (await go('ev')).indexOf('cl:c4') >= 0, true);
    await X.p.evaluate(() => { const m = document.getElementById('carlog-modal'); if (m) m.style.display = 'none'; });
    ck('달과 날짜가 다른 옛 줄 → 세무 수입/지출 11월', await go('mis'), 'records,,,,11');
    ck('과세 종류 안 고름 → 세무일정', (await go('kind')).split(',')[0], 'sched');
    { const gb = await go('biz', 1); ck('사업자번호 없는 거래처 → 거래처 수정 창(바른로지스) ' + gb, gb.indexOf('mem:3') >= 0, true); }

    console.log('\n════ ③ 장부를 다 못 읽으면 만들지 않음');
    ck('_lgPartial → 안내·다시 읽기 · 표 0 · 인쇄 창 0', await X.p.evaluate(() => { _lgPartial = true; let opened = 0; const wo = window.open; window.open = () => { opened++; return null; }; window.lgPull = () => Promise.resolve(false); switchAdminTab('tax'); taxTab = 'report'; renderTax(); rpPrint(); rpExcel(); window.open = wo; const r = [!!document.getElementById('rp-wait'), !!document.getElementById('rp-vat'), opened].join(' '); _lgPartial = false; return r; }), 'true false 0');

    console.log('\n════ ④ 세무일정 줄에서 바로');
    const sc = await X.p.evaluate(() => { taxTab = 'sched'; renderTax(); const bs = [...document.querySelectorAll('.tax-sched-row')].filter((r) => r.querySelector('.rp-sched')).map((r) => r.getAttribute('data-id').split('_')[0]); const vg = document.querySelector('.tax-sched-row[data-id^="vatG7_"] .rp-sched'); vg.click(); return bs.join(',') + ' → ' + taxTab + ' ' + JSON.stringify(_rpView); });
    ck('부가세 1기·2기·종합소득세 줄에 단추 · 1기 줄 → 2027 1기', sc, 'vatG1,inc,vatG7,vatG1 → report {"y":2027,"p":"h1"}');
    await X.p.evaluate(() => { _rpView = { y: 2026, p: 'h2' }; });

    console.log('\n════ ⑤ 인쇄 · 엑셀');
    const [pop] = await Promise.all([X.ctx.waitForEvent('page'), X.p.evaluate(() => { switchAdminTab('tax'); taxTab = 'report'; renderTax(); document.getElementById('rp-print').click(); })]);
    await pop.waitForLoadState('domcontentloaded');
    await pop.setViewportSize({ width: 794, height: 1123 });
    const pr = await pop.evaluate(() => [document.querySelectorAll('.pg').length, document.querySelectorAll('.foot').length, getComputedStyle(document.querySelector('.foot')).position, /신고를 돕는 정리 자료예요\. 신고서가 아니에요/.test(document.body.innerText), /두 번 들어가요/.test(document.body.innerText), /13,000원/.test(document.body.innerText), /2,011,700원/.test(document.body.innerText)].join(' '));
    ck('인쇄: 쪽 셋 · 아래 줄 · 받은/낸 부가세 · 두 번 안내', pr, '3 1 static true true true true');
    await pop.emulateMedia({ media: 'print' });
    ck('인쇄 때 아래 줄 = fixed(모든 쪽) · 단추 숨김', await pop.evaluate(() => getComputedStyle(document.querySelector('.foot')).position + ' ' + getComputedStyle(document.querySelector('.no-print')).display), 'fixed none');
    if (SHOT) { await pop.emulateMedia({ media: 'screen' }); await pop.screenshot({ path: SHOT + '/100e_print.png', fullPage: true }); const pdf = await pop.pdf({ format: 'A4' }).catch(() => null); if (pdf) fs.writeFileSync(SHOT + '/100e_print.pdf', pdf); }
    await pop.close();
    const xl = await X.p.evaluate(() => { let out = null; const w = XLSX.writeFile; XLSX.writeFile = (wb, name) => { out = { wb, name }; }; rpExcel(); XLSX.writeFile = w;
      const cell = (sh, a) => { const c = out.wb.Sheets[sh][a]; return c ? c.v : ''; }; const rows = (sh) => XLSX.utils.sheet_to_json(out.wb.Sheets[sh], { header: 1 });
      const v = rows('부가세'), s34 = v.find((r) => r[0] === '(3) 또는 (4)'), bk = rows('간편장부'), t5 = bk.find((r) => r[0] === '⑤ 수입 합계'), t6 = bk.find((r) => r[0] === '⑥ 비용 합계');
      return [out.name, out.wb.SheetNames.join('/'), s34 && s34.slice(2).join('/'), typeof (s34 && s34[3]), t5 && t5.slice(2).join('/'), t6 && t6.slice(2).join('/'), out.wb.Sheets['부가세']['D5'] && out.wb.Sheets['부가세']['D5'].z].join(' | '); });
    ck('엑셀 이름 · 시트 셋 · (3)/(4) 셀 · 숫자 · ⑤⑥ 합계 · 천단위', xl, '2026년_2기_신고자료.xlsx | 부가세/간편장부/빠진 것 | 2/130000/13000 | number | 680000/33000 | 874900/19700 | #,##0');

    console.log('\n════ ⑥ 간이과세 = 1년 · 칸 번호 없음');
    ck('간이 → 처음 1년 · 칸 번호 0 · 1년 매입 (14) 합', await X.p.evaluate(() => { orgSettings.taxBizKind = 'simple'; orgSettings.taxKindOk = true; _rpView = null; const v = rpViewNow(), D = rpData(), rows = rpVatRows(D); const r = [JSON.stringify(v), rows.filter((x) => x.no).length, D.vat.g('p14').sup + '/' + D.vat.g('p14').vat, D.checks.find((c) => c.key === 'kind').list.length].join(' '); delete orgSettings.taxBizKind; delete orgSettings.taxKindOk; _rpView = { y: 2026, p: 'h2' }; return r; }), '{"y":2026,"p":"yr"} 0 137000/13700 0');
    if (SHOT) { await X.p.evaluate(() => { const mm = document.getElementById('member-modal'); if (mm) { mm.classList.remove('show'); mm.style.display = 'none'; } switchAdminTab('tax'); taxTab = 'report'; renderTax(); document.querySelectorAll('#rp-box details').forEach((d) => { if (!/줄 .*개 보기/.test(d.querySelector('summary').textContent)) d.open = true; }); }); await X.p.screenshot({ path: SHOT + '/100e_360.png', fullPage: false }); const sc2 = await X.p.$('#admin-content'); if (sc2) { await X.p.evaluate(() => { const c = document.getElementById('admin-content'); c.style.height = 'auto'; c.style.overflow = 'visible'; document.body.style.height = 'auto'; }); await X.p.screenshot({ path: SHOT + '/100e_360_full.png', fullPage: true }); const bx = await X.p.$('#rp-box'); if (bx) await bx.screenshot({ path: SHOT + '/100e_360_box.png' }); } }
    ck('360px 가로 넘침 0(표는 제 상자 안에서만)', await X.p.evaluate(() => { switchAdminTab('tax'); taxTab = 'report'; renderTax(); document.querySelectorAll('#rp-box details').forEach((d) => d.open = true); return document.documentElement.scrollWidth <= 360 && document.getElementById('rp-box').scrollWidth <= 360; }), true);
    ck('탭 다섯 한 줄(360) · 쪽 오류 0', await X.p.evaluate(() => { const bs = [...document.querySelectorAll('#tax-tab-report')].concat([...document.getElementById('tax-tab-report').parentNode.children]); const tops = new Set([...document.getElementById('tax-tab-report').parentNode.children].map((x) => Math.round(x.getBoundingClientRect().height))); return document.getElementById('tax-tab-report').parentNode.children.length + ' ' + ([...tops].every((x) => x <= 44) ? '한 줄' : [...tops].join(',')); }) + ' ' + X.p.__errs.length, '5 한 줄 0');

    console.log('\n════ ⑦ 두 기기 — 같은 자료면 같은 값 · 한 기기에서 더하면 다른 기기도 그만큼');
    const Y = await page(b, fileNew, '2027-01-20T10:00:00+09:00'); await asBiz(Y.p, 'cargo'); await seed(Y.p);
    ck('두 기기 rpData 같음', (await X.p.evaluate(() => JSON.stringify(rpData().vat.g('p14')) + JSON.stringify(rpData().book.tot))) === (await Y.p.evaluate(() => JSON.stringify(rpData().vat.g('p14')) + JSON.stringify(rpData().book.tot))), true);
    const addTax = await Y.p.evaluate(() => { switchAdminTab('tax'); taxTab = 'records'; taxViewYear2 = 2026; taxViewMonth2 = 12; taxSelDate = '2026-12-10'; taxInputOpen = true; renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); taxCargoItem('통신비'); document.getElementById('tax-amount').value = '22,000'; evPick('tx', 'card'); addTaxRecordUnified(); return localStorage.getItem('tkd_tax'); });
    await X.p.evaluate((t) => { localStorage.setItem('tkd_tax', t); }, addTax);
    ck('기기 B 가 통신비 22,000 카드 → 기기 A (14) +2,000 부가세 · ⑥ +20,000', await X.p.evaluate(() => { const D = rpData(); return D.vat.g('p14').n + '/' + D.vat.g('p14').sup + '/' + D.vat.g('p14').vat + ' ' + D.book.tot.out6; }), '4/77000/7700 894900');
    await Y.ctx.close();

    console.log('\n════ ⑧ 다른 업종 = v471 · 개인화물 앞 네 탭');
    for (const biz of ['logistics', 'academy', 'public', 'cargo']) {
      const got = {};
      for (const side of ['old', 'new']) {
        const Z = await page(b, side === 'old' ? fileOld : fileNew, '2027-01-20T10:00:00+09:00'); await asBiz(Z.p, biz); if (biz === 'cargo') await seed(Z.p);
        got[side] = await Z.p.evaluate((biz) => ['monthly', 'records', 'tax', 'sched'].map((t) => { switchAdminTab('tax'); taxTab = t; taxViewYear2 = 2026; taxViewMonth2 = 11; renderTax(); let h = document.getElementById('admin-content').innerHTML; if (biz === 'cargo') h = h.replace(/<style>\.tax-tabs5[^<]*<\/style>/, '').replace(' class="tax-tabs5"', '').replace(/<button id="tax-tab-report"[^]*?<\/button>/, '').replace(/<button type="button" class="rp-sched"[^]*?<\/button>/g, ''); return h; }).join('\n#####\n'), biz);
        await Z.ctx.close();
      }
      ck(biz + ' 세무 네 탭 ' + (biz === 'cargo' ? '(새 탭·단추 빼고) ' : '') + '= v471 바이트', got.old === got.new ? 'same ' + got.new.length : 'diff', 'same ' + got.old.length);
    }
    ck('물류·학원·공공 문답 지식 = v471(lib/helper-kb.js 에서 cargo 줄만 바뀜)', (() => { const o = execSync('git show ' + OLD_REF + ':lib/helper-kb.js', { cwd: COS_ROOT }).toString().split(/\r?\n/), n = ((NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':lib/helper-kb.js', { cwd: COS_ROOT }).toString() : fs.readFileSync(COS_ROOT + '/lib/helper-kb.js', 'utf8')).split(/\r?\n/); const d = n.map((l, i) => l === o[i] ? '' : l.trim().split(':')[0]).filter(Boolean); return d.join(','); })(), 'cargo');
    ck('쪽 오류 0(기기 A)', X.p.__errs.join(' / '), '');
    await X.ctx.close();
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 700) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
