/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드99-D(v465) 실제 크롬 — 세무로 가져오기 = 세금계산서 작성일자의 달 (360px · 가짜 Firestore · 바깥 차단 · 실서버·발송 0)
   ① 12/31 상차·1/1 하차·1/31 작성·2/10 입금 → 장부 2월 들어온 돈 · 1월 일한 금액 · 세무 1월
   ② 12월 일·1/10 발급·12/31 작성 → 세무 12월 · ③ 월합계 5건 한 번에(작성일자 처음 값) · 맡긴 곳 섞임은 물음
   ④ 아직 2건 → 먼저 물음(이번엔 빼기 / 내리는 날로 넣기) · ⑤ 카드 건(안 끊는 거래) · ⑥ 면세 = 「계산서」
   ⑦ 작성일자 고침 → 앞 달에서 빠지고 새 달로 한 번만 · ⑧ 옛 건 · ⑨ 두 기기 · 띠 · 엑셀 두 열 · 다른 업종 = v464 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN99D_OLD || require('../thisref.js').thisRef(464) || 'a103463';
const NEW_REF = process.env.COS_RUN99D_NEW || require('../thisref.js').thisRef(465) || '';
const fileNew = COS_ROOT + '/_run99d_new.html', fileOld = COS_ROOT + '/_run99d_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const SERVER = {}; let VER = {};
function resetSrv() { for (const k in SERVER) delete SERVER[k]; VER = {}; }
async function page(b, file, q) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = []; p.__dlgAns = true;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); if (p.__dlgAns) d.accept(); else d.dismiss(); });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.exposeFunction('__srvGet', (k) => (SERVER[k] ? JSON.stringify({ d: SERVER[k], v: VER[k] || 0 }) : JSON.stringify({ d: null, v: VER[k] || 0 })));
  await p.exposeFunction('__srvCommit', (sets, seen) => { for (const k in seen) if ((VER[k] || 0) !== seen[k]) return false; for (const k in sets) { SERVER[k] = sets[k]; VER[k] = (VER[k] || 0) + 1; } return true; });
  await p.goto('file:///' + file + (q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function asCargo(p) {
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t99d'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); cars = loadCars(); courses = [];
    window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: function () { return { key: arguments[arguments.length - 1] }; },
      getDoc: async function (ref) { const r = JSON.parse(await window.__srvGet(ref.key)); return { exists: () => !!r.d, data: () => r.d }; },
      runTransaction: async function (db, fn) {
        for (let i = 0; i < 6; i++) {
          const sets = {}, seen = {};
          const tx = { get: async (ref) => { const r = JSON.parse(await window.__srvGet(ref.key)); seen[ref.key] = r.v; return { exists: () => !!r.d, data: () => r.d }; }, set: (ref, v) => { sets[ref.key] = v; } };
          const out = await fn(tx);
          if (await window.__srvCommit(sets, seen)) return out;
        }
        throw new Error('contention');
      }
    });
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.showToast = function () {};
    switchTab('admin'); _lgLoaded = true; switchAdminTab('ledger');
    members = [{ id: 1, name: '미래식품', phone: '032-555-3000', on: true }, { id: 2, name: '바른로지스', phone: '032-555-1000', on: true }];
    localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members));
    window.XLSX && (XLSX.writeFile = function (wb) { window.__xw = wb; });
  });
}
const put = (p, r) => p.evaluate(async (r) => { await lgPut(r); }, r);
const okConfirm = (p) => p.evaluate(() => { const m = document.getElementById('confirm-modal'); const shown = m && m.style.display === 'flex'; if (shown) confirmOk(); return shown; });
const confirmText = (p) => p.evaluate(() => { const m = document.getElementById('confirm-modal'); return m && m.style.display === 'flex' ? m.textContent : ''; });
const taxAmt = (p, ym) => p.evaluate((ym) => { const d = loadTaxData()[ym.replace('-', '_')] || {}; return (d.income || []).filter((x) => x.source === 'ledger').map((x) => x.ledgerPart + ':' + x.amount).sort().join(',') || '-'; }, ym);
const rowsAmt = (p, ym, w) => p.evaluate(([ym, w]) => lgTaxRows(ym, w).filter((x) => x.kind === 'income').map((x) => x.part + ':' + x.amount).sort().join(',') || '-', [ym, w]);

(async () => {
  const b = await chromium.launch();
  try {
    resetSrv(); const A = await page(b, fileNew); await asCargo(A.p);
    console.log('════ ① 12/31 상차 · 1/1 하차 · 1/31 작성 · 2/10 입금');
    await put(A.p, { id: 'a', date: '2026-12-31', ddate: '2027-01-01', client: '바른로지스', fare: 100000, vat: 'add', recv: { st: 'all', date: '2027-02-10' }, pays: [{ id: 'pa', date: '2027-02-10', amt: 110000, at: 1 }], bill: { st: 'done', date: '2027-01-31', at: 1 } });
    ck('장부 2월 들어온 돈 110,000 · 1월 일한 금액에 있음 · 12월 일한 것엔 없음', await A.p.evaluate(() => [lgPaysSum(lgPaysIn(lgLive(lgAll()), '2027-02-01', '2027-02-31')), lgMonthList('2027-01').length, lgMonthList('2026-12').length].join(' ')), '110000 1 0');
    ck('세무 = 1월(작성일자) · 12월·2월 없음 · lgTaxDate = 2027-01-31', [await rowsAmt(A.p, '2027-01'), await rowsAmt(A.p, '2026-12'), await rowsAmt(A.p, '2027-02'), await A.p.evaluate(() => lgTaxDate(lgAll().a))].join(' | '), 'tax:110000 | - | - | 2027-01-31');
    console.log('\n════ ② 12월 일 · 1/10 발급 · 12/31 작성 → 세무 12월');
    await put(A.p, { id: 'b', date: '2026-12-20', client: '미래식품', fare: 200000, vat: 'add', recv: { st: 'none' }, pays: [], bill: { st: 'done', date: '2026-12-31', at: 1 } });
    ck('12월 세무 220,000 · 1월은 그대로 110,000', [await rowsAmt(A.p, '2026-12'), await rowsAmt(A.p, '2027-01')].join(' | '), 'tax:220000 | tax:110000');
    await A.p.evaluate(() => lgOpen('b'));
    ck('창: 「세금계산서」 끊음 · 작성일자 12/31 · 안내 「계산서에 적힌 작성일자예요 (끊은 날이 아니에요)」', await A.p.evaluate(() => [document.getElementById('lg-bill-lbl').textContent, document.getElementById('lg-bst').value, document.getElementById('lg-bdate').value, /계산서에 적힌 작성일자예요 \(끊은 날이 아니에요\)/.test(document.getElementById('lg-bill-note').textContent)].join('|')), '세금계산서|done|2026-12-31|true');
    await A.p.evaluate(() => { const v = document.getElementById('lg-vat'); v.value = 'free'; v.dispatchEvent(new Event('change')); });
    ck('면세로 바꾸면 칸 이름 「계산서」', await A.p.evaluate(() => document.getElementById('lg-bill-lbl').textContent), '계산서');
    await A.p.evaluate(() => closeLedgerModal());
    await A.p.evaluate(() => { lgOpen(); document.getElementById('lg-fare').value = '10,000'; });
    ck('새 건 = 아직 · 작성일자 칸 숨김 · 끊음 고르면 작성일자 처음 값 = 내리는 날', await A.p.evaluate(() => { const a = [document.getElementById('lg-bst').value, document.getElementById('lg-bdate-box').style.visibility]; const s = document.getElementById('lg-bst'); s.value = 'done'; s.dispatchEvent(new Event('change')); a.push(document.getElementById('lg-bdate').value === document.getElementById('lg-ddate').value); closeLedgerModal(); return a.join('|'); }), 'none|hidden|true');
    console.log('\n════ ③ 월합계 5건 한 번에');
    for (const d of ['03', '08', '12', '20', '25']) await put(A.p, { id: 'm' + d, date: '2027-01-' + d, client: '바른로지스', fare: 50000, vat: 'add', recv: { st: 'none' }, pays: [] });
    await A.p.evaluate(() => { _lgView.ym = '2027-01'; _lgView.by = 'date'; _lgView.pick = { m03: 1, m08: 1, m12: 1, m20: 1, m25: 1 }; renderLedger(); lgBillOpen(); });
    ck('고른 5건 체크 · 작성일자 처음 값 = 그 달 말일 1/31', await A.p.evaluate(() => [document.querySelectorAll('#lg-bill-modal .lg-bill-ck:checked').length, document.getElementById('lg-bill-date').value].join(' ')), '5 2027-01-31');
    await A.p.evaluate(() => { document.querySelectorAll('#lg-bill-modal .lg-bill-ck').forEach((x) => { x.checked = x.getAttribute('data-id') === 'm08'; }); lgBillDateAuto(); });
    ck('한 건만 고르면 처음 값 = 그 건 내린 날 1/8', await A.p.evaluate(() => document.getElementById('lg-bill-date').value), '2027-01-08');
    await A.p.evaluate(() => { document.querySelectorAll('#lg-bill-modal .lg-bill-ck').forEach((x) => { x.checked = /^m/.test(x.getAttribute('data-id')); }); lgBillDateAuto(); });
    await A.p.evaluate(() => lgBillSave()); await A.p.waitForTimeout(400);
    ck('저장 → 5건 끊음 · 작성일자 1/31 · 목록 「🧾 계산서 01/31」', await A.p.evaluate(() => [['m03', 'm08', 'm12', 'm20', 'm25'].every((k) => lgBillSt(lgAll()[k]) === 'done' && lgAll()[k].bill.date === '2027-01-31'), (document.getElementById('ledger-wrap').textContent.match(/🧾 계산서 01\/31/g) || []).length].join(' ')), 'true 6');
    await put(A.p, { id: 'x1', date: '2027-01-14', client: '미래식품', fare: 30000, vat: 'add', recv: { st: 'none' }, pays: [] });
    await A.p.evaluate(() => { _lgView.pick = { x1: 1, m03: 1 }; lgBillOpen(); });
    A.p.__dlg.length = 0; A.p.__dlgAns = false; await A.p.evaluate(() => lgBillSave()); A.p.__dlgAns = true; await A.p.waitForTimeout(200);
    ck('맡긴 곳이 다르면 막지 않고 물음 → 「아니오」 → 바뀜 0', [A.p.__dlg.some((d) => /맡긴 곳이 다른 건이 섞여 있어요/.test(d)), await A.p.evaluate(() => lgBillSt(lgAll().x1))].join(' '), 'true none');
    await A.p.evaluate(() => closeLgBill());
    await A.p.evaluate(() => { _lgView.pick = { m25: 1 }; lgBillOpen(); document.querySelector('#lg-bill-modal input[name="lg-bill-st"][value="none"]').checked = true; lgBillStSync(); });
    await A.p.evaluate(() => lgBillSave()); await A.p.waitForTimeout(300);
    ck('취소 = 「아직으로 되돌리기」 → 아직(칸은 {st:none} 으로 남음)', await A.p.evaluate(() => [lgBillSt(lgAll().m25), lgAll().m25.bill && lgAll().m25.bill.st].join(' ')), 'none none');
    await A.p.evaluate(async () => { const t = Object.assign({}, lgAll().m25); t.bill = lgBillMake('done', '2027-01-31', t.bill); await lgPut(t); });
    console.log('\n════ ④ 아직 2건 → 먼저 물음 · ⑤ 카드 건 · ⑥ 면세');
    await put(A.p, { id: 'c1', date: '2027-01-16', client: '미래식품', fare: 60000, vat: 'add', recv: { st: 'none' }, pays: [] });
    await put(A.p, { id: 'c2', date: '2027-01-17', client: '미래식품', fare: 40000, vat: 'free', recv: { st: 'none' }, pays: [] });
    await put(A.p, { id: 'd1', date: '2027-01-18', client: '미래식품', fare: 20000, vat: 'add', recv: { st: 'none' }, pays: [], bill: { st: 'skip', at: 1 } });
    await A.p.evaluate(() => { const t = Object.assign({}, lgAll().x1, { del: 1 }); return lgPut(t); });
    ck('안 끊은 건 = c1·c2 둘(카드 건 d1·끊은 건 제외)', await A.p.evaluate(() => lgBillNone('2027-01').map((r) => r.id).sort().join(',')), 'c1,c2');
    await A.p.evaluate(() => { _lgView.ym = '2027-01'; lgTaxImport(); });
    ck('먼저 「계산서 안 끊은 건 2건 · 106,000원」 창 · 아직 세무 0', [await A.p.evaluate(() => { const m = document.getElementById('lg-billask-modal'); return !!m && /계산서 안 끊은 건 2건 · 106,000원/.test(m.textContent) && /신고에서 빠지면 안 돼요/.test(m.textContent); }), await taxAmt(A.p, '2027-01')].join(' '), 'true -');
    await A.p.evaluate(() => document.getElementById('lg-ask-out').click());
    ck('「이번엔 빼기」 → 확인 창에 「2건은 이번엔 뺐어요」', /계산서 안 끊은 2건은 이번엔 뺐어요/.test(await confirmText(A.p)), true);
    await okConfirm(A.p);
    const outW = await rowsAmt(A.p, '2027-01', false);
    ck('세무 1월 = 안 끊은 건 뺀 합계(과세 a 110,000 + 5건 275,000 + 카드 22,000) · 면세 없음', [await taxAmt(A.p, '2027-01'), outW].join(' | '), 'tax:407000 | tax:407000');
    await A.p.evaluate(() => lgTaxImport()); await A.p.evaluate(() => document.getElementById('lg-ask-in').click());
    ck('다시 → 「내리는 날로 넣기」 → 달라진 점(새로 면세 40,000) 물음', /운행 장부 운임 면세\(2027-01\) 40,000원\(새로\)/.test(await confirmText(A.p)), true);
    await okConfirm(A.p);
    ck('세무 1월 = 과세 473,000(+c1 66,000) · 면세 40,000 · lgTaxRows 와 같음', [await taxAmt(A.p, '2027-01'), await rowsAmt(A.p, '2027-01', true)].join(' | '), 'free:40000,tax:473000 | free:40000,tax:473000');
    console.log('\n════ ⑦ 작성일자 고침 → 앞 달에서 빠지고 새 달로 한 번만');
    await A.p.evaluate(() => { _lgView.ym = '2026-12'; lgTaxImport(); }); await okConfirm(A.p);
    ck('12월 넣음 = 220,000', await taxAmt(A.p, '2026-12'), 'tax:220000');
    await A.p.evaluate(async () => { const t = Object.assign({}, lgAll().b); t.bill = lgBillMake('done', '2027-01-05', t.bill); await lgPut(t); });
    await A.p.evaluate(() => { _lgView.ym = '2027-01'; lgTaxImport(); });
    await A.p.evaluate(() => { const m = document.getElementById('lg-billask-modal'); if (m) document.getElementById('lg-ask-in').click(); });
    ck('1월 가져오기 창에 「앞서 넣은 다른 달 합계도 … 220,000 → 0원」', /앞서 넣은 다른 달 합계도 지금 장부와 달라 함께 고쳐요: 운행 장부 운임\(2026-12\) 220,000 → 0원/.test(await confirmText(A.p)), true);
    await okConfirm(A.p);
    ck('12월 0 · 1월 693,000(+b 220,000) — 두 달 합 = 장부 끊은·넣은 운임 합 한 번', [await taxAmt(A.p, '2026-12'), await taxAmt(A.p, '2027-01'), await A.p.evaluate(() => lgLive(lgAll()).reduce((s, r) => s + lgGross(r), 0) - 10000 * 0)].join(' | '), 'tax:0 | free:40000,tax:693000 | 733000');
    await A.p.evaluate(() => lgTaxImport()); await A.p.evaluate(() => { const m = document.getElementById('lg-billask-modal'); if (m) document.getElementById('lg-ask-in').click(); });
    ck('한 번 더 → 「이미 가져왔어요」(창 없음)', await confirmText(A.p), '');
    console.log('\n════ ⑧ 옛 건 · 띠 · 엑셀');
    ck('옛 건(bill 칸 없음) = 아직 · 세무 날짜 = 내린 날', await A.p.evaluate(() => { const o = { date: '2026-11-03', ddate: '2026-11-04' }; return lgBillSt(o) + ' ' + lgTaxDate(o); }), 'none 2026-11-04');
    ck('띠 — 1월 안 끊은 건: 2/5~2/10 에만', await A.p.evaluate(() => { const t = Object.assign({}, lgAll().c1); delete t.bill; return [!!lgBillDueBand('2027-02-04'), !!lgBillDueBand('2027-02-05'), !!lgBillDueBand('2027-02-10'), !!lgBillDueBand('2027-02-11')].join(' '); }), 'false true true false');
    ck('띠 글 「계산서 안 끊은 건 2건(1월 내린 일 · 106,000원) — 2/10이 가까워요」', await A.p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = lgBillDueBand('2027-02-07'); return d.textContent; }), '🧾 계산서 안 끊은 건 2건(1월 내린 일 · 106,000원) — 2/10이 가까워요 · 끊었으면 「🧾 계산서 끊음」으로 적어요');
    await A.p.evaluate(() => { _lgView.ym = '2027-01'; lgExcel(); });
    ck('엑셀 U1 「계산서」 · V1 「작성일자」 · 끊은 건 「끊음 / 2027-01-31」 · 카드 건 「안 끊는 거래」 · 아직 「아직」', await A.p.evaluate(() => { const ws = window.__xw.Sheets[window.__xw.SheetNames[0]]; const rows = XLSX.utils.sheet_to_json(ws, { header: 1 }); const f = (cl) => { const r = rows.find((x) => x[1] === cl[0] && x[0] === cl[1]); return r ? r[20] + '/' + (r[21] || '') : 'none'; }; return [ws.U1.v, ws.V1.v, f(['바른로지스', '2026-12-31']), f(['미래식품', '2027-01-18']), f(['미래식품', '2027-01-16'])].join(' | '); }), '계산서 | 작성일자 | 끊음/2027-01-31 | 안 끊는 거래/ | 아직/');
    ck('페이지 오류 0', A.p.__errs.length + (A.p.__errs.length ? ' ' + A.p.__errs.join(' | ') : ''), '0');
    await A.ctx.close();

    console.log('\n════ ⑨ 두 기기 — 계산서 표시는 다른 기기의 다른 칸 고침에 안 지워짐');
    resetSrv();
    const P = await page(b, fileNew), Q = await page(b, fileNew); await asCargo(P.p); await asCargo(Q.p);
    await P.p.evaluate(async () => { await lgPut({ id: 't1', date: '2027-01-20', client: '미래식품', fare: 100000, vat: 'add', recv: { st: 'none' }, pays: [] }); });
    await Q.p.evaluate(async () => { _lgLoaded = false; await lgPull(); });
    await P.p.evaluate(async () => { const t = Object.assign({}, lgAll().t1); t.bill = lgBillMake('done', '2027-01-31', t.bill); await lgPut(t); });
    await Q.p.evaluate(async () => { const t = Object.assign({}, lgAll().t1, { memo: 'Q 메모' }); await lgPut(t); });
    await P.p.evaluate(async () => { await lgPull(); }); await Q.p.evaluate(async () => { await lgPull(); });
    ck('P 의 계산서 끊음 · Q 의 메모 둘 다 남음(서버·두 폰)', [await P.p.evaluate(() => lgBillSt(lgAll().t1) + ':' + lgAll().t1.memo), await Q.p.evaluate(() => lgBillSt(lgAll().t1) + ':' + lgAll().t1.memo), JSON.parse(SERVER['ledger_202701'].value).rows.t1.bill.date].join(' | '), 'done:Q 메모 | done:Q 메모 | 2027-01-31');
    await P.p.evaluate(async () => { const t = Object.assign({}, lgAll().t1); t.bill = lgBillMake('none', '', t.bill); await lgPut(t); });
    await Q.p.evaluate(async () => { const t = Object.assign({}, lgAll().t1, { goods: '식자재' }); await lgPut(t); });
    await P.p.evaluate(async () => { await lgPull(); }); await Q.p.evaluate(async () => { await lgPull(); });
    ck('P 가 「아직」으로 되돌린 것도 Q 의 고침에 안 되살아남', [await P.p.evaluate(() => lgBillSt(lgAll().t1)), await Q.p.evaluate(() => lgBillSt(lgAll().t1) + ':' + lgAll().t1.goods)].join(' | '), 'none | none:식자재');
    await P.ctx.close(); await Q.ctx.close();

    console.log('\n════ 다른 업종 = v464');
    for (const biz of ['logistics', 'academy', 'public', 'delivery']) {
      const N = await page(b, fileNew, '?org=' + biz + '_demo'), O = await page(b, fileOld, '?org=' + biz + '_demo');
      const g = (X) => X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); const tabs = getOrderedAdminTabs().map((t) => t.id); const nav = document.getElementById('admin-nav').innerHTML; let tax = ''; if (tabs.indexOf('tax') >= 0) { switchAdminTab('tax'); tax = document.getElementById('admin-content').innerHTML.replace(/\d{4}-\d{2}-\d{2}/g, ''); } return tabs.join(',') + '|' + nav + '|' + tax; });
      ck('  ' + biz + ' 탭 줄 · 세무관리 화면 = v464', (await g(N)) === (await g(O)), true);
      await N.ctx.close(); await O.ctx.close();
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
