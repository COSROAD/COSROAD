/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-L(v429) A — 수납 「납부처리」 정산 미납 · 이름 겹치면 남의 세무 줄 지움 (크롬 · 바깥 요청 차단 · 실제 api·문자 0)
   ① 학원·공공·택배 × (납부처리 / 방법 고르기 / 저장된 옛 collected:0) → 정산·엑셀 행·미납 문자 대상·납입증명서 모두 「납부」
   ② 물류 부분수금 — 저장 값·정산 바이트 = OLD
   ③ 「가나」·「김가나」 · 같은 이름 둘 · link 없는 옛 줄 · 두 번 눌러도 하나 · 취소 → 다시 납부
   ④ 대조: OLD(39cab6c)로 돌리면 ①·③ 이 실패 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92L_OLD || '39cab6c';
const fileNew = COS_ROOT + '/_run92l_new.html', fileOld = COS_ROOT + '/_run92l_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, biz, mem) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof togglePayment === 'function' && typeof selectPayMethod === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, mem }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92l';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '시험' });
    currentMode = 'admin'; courses = [{ id: 'c1', name: '반' }];
    members = mem;
    payViewYear = 2026; payViewMonth = 11;
    localStorage.setItem('tkd_payments__' + getFbOrgId(), '{}'); localStorage.setItem('tkd_tax__' + getFbOrgId(), '{}');
    try { localStorage.setItem('tkd_payments', '{}'); localStorage.setItem('tkd_tax', '{}'); } catch (e) {}
    window.renderPayment = function () {}; window.renderTax = function () {}; window.showToast = function () {};
    window.confirm = () => true; window.alert = () => {};
    window.showConfirmModal = function (fn) { fn(); };
    window.__sms = []; window.smsOpen = function (ph, msg) { window.__sms.push(ph.join(',')); };
    if (!document.getElementById('pay-method-modal')) { const d = document.createElement('div'); d.id = 'pay-method-modal'; document.body.appendChild(d); }
    /* 납부처리 단추가 읽는 칸 — 물류만 금액 칸이 있다 */
    window.__fields = function (id, opt) {
      ['pay-method-' + id, 'pay-date-' + id, 'pay-amount-' + id].forEach((x) => { const e = document.getElementById(x); if (e) e.remove(); });
      const m = document.createElement('select'); m.id = 'pay-method-' + id; m.innerHTML = '<option value="카드">카드</option>'; document.body.appendChild(m);
      const d = document.createElement('input'); d.id = 'pay-date-' + id; d.value = '2026-11-20'; document.body.appendChild(d);
      if (opt && opt.amount != null) { const a = document.createElement('input'); a.id = 'pay-amount-' + id; a.value = String(opt.amount); document.body.appendChild(a); }
    };
    window.__payClick = function (id) { __fields(id); confirmPayment(id); };
    window.__payPick = function (id) { __fields(id); window._payMemberId = id; selectPayMethod('계좌이체'); };
    window.__tax = function () { const t = loadTaxData()['2026_11']; return (t && t.income) ? t.income.map((r) => r.name) : []; };
    window.__report = function () { const d = buildPayReportData('2026-11'); return d.rows.map((r) => r.name + ':' + r.paid + '/' + r.unpaid).join(' ') + ' | ' + d.totals.paid + '/' + d.totals.unpaid; };
    window.__xlsRows = function () { let rows = null; const w = window.XLSX; window.XLSX = { utils: { book_new: () => ({}), aoa_to_sheet: (a) => { rows = rows || a; return {}; }, book_append_sheet: () => {} }, writeFile: () => {} }; try { exportPayReport('2026-11'); } catch (e) {} window.XLSX = w; return rows ? rows.filter((r) => r[0] === '하나').map((r) => r[0] + ':' + r[3] + '/' + r[5]).join(' ') : '?'; };
    window.__unpaidSms = function () { window.__sms = []; try { sendUnpaidAll(); } catch (e) {} return window.__sms.length; };
    window.__cert = function (id) {
      ['cert-year', 'cert-member', 'cert-birth', 'cert-purpose'].forEach((x) => { let e = document.getElementById(x); if (!e) { e = document.createElement('input'); e.id = x; document.body.appendChild(e); } });
      document.getElementById('cert-year').value = '2026'; document.getElementById('cert-member').value = String(id);
      const c = _collectCertData(); return c ? c.total + ':' + c.rows.map((r) => r.amount).join(',') : 'x';
    };
  }, { biz, mem });
  return { ctx, p, st };
}
const M1 = (extra) => Object.assign({ id: 1, name: '하나', courseId: 'c1', carId: 'car1', monthly: 100000, regfee: 0, phone: '010-1111-1111', days: ['월'] }, extra || {});

(async () => {
  const b = await chromium.launch();
  try {
    for (const [tag, file] of [['NEW', fileNew], ['OLD', fileOld]]) {
      const isNew = tag === 'NEW', star = isNew ? '★ ' : '  ';
      console.log('\n════ ' + tag + ' ① 납부처리 · 방법 고르기 · 옛 collected:0');
      for (const biz of ['academy', 'public', 'delivery']) {
        for (const how of ['click', 'pick', 'old']) {
          const X = await openPage(b, file, biz, [M1()]);
          const r = await X.p.evaluate((how) => {
            if (how === 'click') __payClick(1);
            else if (how === 'pick') __payPick(1);
            else { const d = loadPayments(); d[getPaymentKey(1, 2026, 11)] = { paid: true, method: '현금', date: '2026-11-03', memo: '', amount: 0, collected: 0 }; savePayments(d); }
            const pd = loadPayments()[getPaymentKey(1, 2026, 11)];
            return { rep: __report(), xls: __xlsRows(), sms: __unpaidSms(), cert: __cert(1), keys: Object.keys(pd).sort().join(',') };
          }, how);
          const good = how === 'pick' || isNew;
          ck((how === 'click' ? star : '  ') + tag + ' ' + biz + ' ' + how + ' — 정산 · 엑셀 · 미납 문자 대상', [r.rep, r.xls, r.sms].join(' | '), good ? '하나:100000/0 | 100000/0 | 하나:100000/0 | 0' : '하나:0/100000 | 0/100000 | 하나:0/100000 | 0');
          ck('  ' + tag + ' ' + biz + ' ' + how + ' — 납입증명서 합계', r.cert, isNew ? '100000:100000' : '0:0');
          if (how === 'click') ck('  ' + tag + ' ' + biz + ' 납부처리 저장 칸', r.keys, isNew ? 'date,fee,memo,method,paid' : 'amount,collected,date,memo,method,paid');   /* ★ 92-N: 낸 달은 받은 금액(fee)으로 고정 */
          await X.ctx.close();
        }
      }
      console.log('\n════ ' + tag + ' ② 물류 부분수금 (종전 바이트)');
      {
        const X = await openPage(b, file, 'logistics', [M1({ monthly: 0 })]);
        const r = await X.p.evaluate(() => { const d = loadPayments(); d[getPaymentKey(1, 2026, 11)] = { paid: false, amount: 50000 }; savePayments(d); __fields(1, { amount: 30000 }); document.getElementById('pay-amount-1').value = '30000'; confirmPayment(1); return JSON.stringify(loadPayments()) + ' ' + JSON.stringify(loadTaxData()['2026_11'].income.map((x) => [x.name, x.amount, x.category, x.linkMemberId])); });
        sample[tag + 'logi'] = r;
        await X.ctx.close();
      }
      console.log('\n════ ' + tag + ' ③ 이름 겹침');
      {
        const X = await openPage(b, file, 'academy', [M1({ id: 1, name: '가나' }), M1({ id: 2, name: '김가나', phone: '010-2' })]);
        const r = await X.p.evaluate(() => { __payPick(2); __payPick(1); const a = __tax().join(','); __payPick(1); const b = __tax().join(','); togglePayment(1); const c = __tax().join(','); __payClick(1); const d = __tax().join(','); return [a, b, c, d]; });
        ck(star + tag + ' 「김가나」 낸 뒤 「가나」 냄 → 둘 다 남음', r[0], isNew ? '김가나 수강료(계좌이체),가나 수강료(계좌이체)' : '가나 수강료(계좌이체)');
        ck('  ' + tag + ' 「가나」 두 번 → 줄 하나', r[1].split(',').filter((x) => /^가나 /.test(x)).length, 1);
        ck(star + tag + ' 「가나」 취소 → 「김가나」 줄 남음', r[2], isNew ? '김가나 수강료(계좌이체)' : '');
        ck('  ' + tag + ' 취소 → 다시 납부처리 → 줄 하나씩', r[3], isNew ? '김가나 수강료(계좌이체),가나 수강료(카드)' : '가나 수강료(카드)');
        await X.ctx.close();
      }
      {
        const X = await openPage(b, file, 'academy', [M1({ id: 1, name: '가나' }), M1({ id: 3, name: '가나', phone: '010-3' })]);
        const r = await X.p.evaluate(() => { __payPick(1); __payPick(3); const a = __tax().length; togglePayment(3); return a + ' ' + __tax().length + ' ' + __report(); });
        ck(star + tag + ' 같은 이름 둘 — 둘 다 내면 줄 둘 · 하나 취소해도 다른 이의 줄 남음', r.split(' ').slice(0, 2).join(' '), isNew ? '2 1' : '1 0');
        await X.ctx.close();
      }
      {
        const X = await openPage(b, file, 'academy', [M1({ id: 1, name: '가나' })]);
        const r = await X.p.evaluate(() => {
          const d = loadPayments(); d[getPaymentKey(1, 2026, 11)] = { paid: true, method: '현금', date: '2026-11-03', memo: '' }; savePayments(d);
          const t = loadTaxData(); t['2026_11'] = { income: [{ name: '가나 수강료(현금)', amount: 100000, category: '수강료', date: '2026-11-03', taxType: '과세' }, { name: '김가나 수강료(현금)', amount: 100000, category: '수강료', date: '2026-11-03', taxType: '과세' }], expense: [] }; saveTaxData(t);
          togglePayment(1); return __tax().join(',');
        });
        ck('  ' + tag + ' link 없는 옛 줄 — 한 명이면 그 줄만 지움(「김가나」 옛 줄 남음)', r, isNew ? '김가나 수강료(현금)' : '');
        await X.ctx.close();
      }
      {
        const X = await openPage(b, file, 'academy', [M1({ id: 1, name: '가나' }), M1({ id: 3, name: '가나', phone: '010-3' })]);
        const r = await X.p.evaluate(() => {
          const d = loadPayments(); d[getPaymentKey(1, 2026, 11)] = { paid: true, method: '현금', date: '2026-11-03', memo: '' }; savePayments(d);
          const t = loadTaxData(); t['2026_11'] = { income: [{ name: '가나 수강료(현금)', amount: 100000, category: '수강료', date: '2026-11-03', taxType: '과세' }], expense: [] }; saveTaxData(t);
          togglePayment(1); return __tax().join(',');
        });
        ck('  ' + tag + ' link 없는 옛 줄 + 같은 이름 둘 — 못 가려 안 지움', r, isNew ? '가나 수강료(현금)' : '');
        await X.ctx.close();
      }
    }
    ck('★ 물류 부분수금 — 저장 값·세무 줄 바이트 = ' + OLD, sample.NEWlogi === sample.OLDlogi ? '같음' : sample.NEWlogi + ' ≠ ' + sample.OLDlogi, '같음');
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 바깥 요청 차단 — 실제 api·문자 0 · OLD 줄은 39cab6c 의 재현 값(그 판의 틀린 값을 기대로 적었다)');
  process.exit(fail ? 1 : 0);
})();
const sample = {};
