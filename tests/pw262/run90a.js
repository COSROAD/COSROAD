/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-A(v360) 실제 크롬 390·360 — 세무 달이 한쪽 배열만 있을 때(서버 줄 동기화로 생김)
   ① 물류 수금(매출)·결제(매입) — 실제 단추 → 명세서·세무 둘 다 저장 · 토스트 · 알림 0 · 오류 0
   ② 학원·공공 납부(단추 confirmPayment) · 결제수단 고르기(selectPayMethod) → 납부·세무 둘 다
   ③ 세무 탭 그리기 · 직접 입력(수입·지출) · 엑셀 두 가지(그 달 · 한 해 요약)
   ④ 택배 — 수납·세무 탭이 없다(그대로) · 세무 읽기 함수는 한쪽 달에도 안전
   ⑤ 대조: 앞 판(v359 · 6e7ad83) — 같은 장면에서 수금·납부가 TypeError 로 멈춘다(재현 · 납부는 반쪽)
   ★ 바깥 요청 전부 차단 · Firestore 0 */
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const { execSync } = require('child_process');
const NL = String.fromCharCode(10);
let n = 0, bad = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(58) + (got == null ? '' : String(got).slice(0, 110))); };
const APPF = COS_ROOT + '/index.html';

async function openApp(b, file, w, biz) {
  const ctx = await b.newContext({ viewport: { width: w, height: 820 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e.message).slice(0, 140)));
  await p.addInitScript('window._db=null; window._firestore=null; window._fbReady=true; window._demoTourSeen=true;');
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderPayment === 'function', {}, { timeout: 25000 });
  await p.evaluate((bz) => {
    window.__alerts = []; window.alert = function (m) { window.__alerts.push(String(m)); };
    window.confirm = function () { return true; };
    window.__toast = []; var _st = window.showToast; window.showToast = function (m) { window.__toast.push(String(m)); };
    window.__xlsx = []; window.XLSX = { utils: { book_new: () => ({}), aoa_to_sheet: (rows) => { window.__xlsx.push(rows.length); return {}; }, book_append_sheet: () => {} }, writeFile: () => {} };
    window._userBizType = bz;
    const ym = todayStr().slice(0, 7).split('-'), KEY = ym[0] + '_' + ym[1];
    window.__KEY = KEY; window.__Y = parseInt(ym[0]); window.__M = parseInt(ym[1]);
    localStorage.setItem('tkd_members', JSON.stringify([{ id: 1, name: '가나다상사', monthly: 120000, phone: '010-1111-2222', days: ['월'] }, { id: 2, name: '라마바', monthly: 90000 }]));
    localStorage.setItem('tkd_invoices', JSON.stringify([
      { id: 'S1', kind: 'sale', date: todayStr(), createdAt: 1, memberId: 1, memberName: '가나다상사', items: [], supply: 100000, vat: 10000, total: 110000, payments: [] },
      { id: 'P1', kind: 'purchase', date: todayStr(), createdAt: 2, memberId: 1, memberName: '가나다상사', items: [], supply: 50000, vat: 5000, total: 55000, payments: [] }]));
    /* ★ 그 달은 지출만(수입 배열 없음) · 지난달은 수입만(지출 배열 없음) — 서버 줄 동기화로 생기는 모양 */
    const t = {}; t[KEY] = { expense: [{ id: 'tx1', name: '임대료', amount: 300000, category: '임대료', date: todayStr() }] };
    t['2026_01'] = { income: [{ id: 'tx2', name: '기타', amount: 1000, category: '기타', date: '2026-01-05', taxType: '과세' }] };
    localStorage.setItem('tkd_tax', JSON.stringify(t));
    localStorage.setItem('tkd_payments', '{}');
    members = loadMembers();
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    const ad = document.getElementById('admin-screen'); if (ad) ad.classList.add('show');
    currentMode = 'admin';
    payViewYear = window.__Y; payViewMonth = window.__M;
    try { logiPayYear = window.__Y; logiPayMonth = window.__M; logiPayKind = 'sale'; logiPaySelDate = null; } catch (e) {}
  }, biz);
  p.__ctx = ctx; return p;
}
const taxOf = (p) => p.evaluate(() => { const t = JSON.parse(localStorage.getItem('tkd_tax') || '{}')[window.__KEY] || {}; return { inc: (t.income || []).length, exp: (t.expense || []).length }; });

(async () => {
  const b = await chromium.launch();
  const OLDF = COS_ROOT + '/_tmp_v359_index.html';
  fs.writeFileSync(OLDF, execSync('git show 6e7ad83:index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
  try {
    console.log('════ ① 물류 수금·결제 (실제 단추)');
    for (const w of [390, 360]) {
      const p = await openApp(b, APPF, w, 'logistics');
      await p.evaluate(() => { logiPayKind = 'sale'; logiPaySelDate = todayStr(); renderPayment(); });
      await p.fill('#lcoll-S1', '110000');
      await p.click('button[onclick="logiCollect(\'S1\')"]');
      await p.waitForTimeout(200);
      let r = await p.evaluate(() => ({ pay: (JSON.parse(localStorage.getItem('tkd_invoices'))[0].payments || []).length, toast: window.__toast.slice(-1)[0] || '', alerts: window.__alerts.length }));
      let t = await taxOf(p);
      say(r.pay === 1 && t.inc === 1 && t.exp === 1 && /수금 110,000원/.test(r.toast) && r.alerts === 0 && p.__errs.length === 0, w + ' ★ 수금 — 명세서 1 · 세무 수입 1 · 지출 그대로 · 토스트 · 오류 0', JSON.stringify({ r, t, e: p.__errs }));
      await p.evaluate(() => { logiPayKind = 'purchase'; logiPaySelDate = todayStr(); renderPayment(); });
      await p.fill('#lcoll-P1', '55000');
      await p.click('button[onclick="logiCollect(\'P1\')"]');
      await p.waitForTimeout(200);
      t = await taxOf(p);
      r = await p.evaluate(() => ({ pay: (JSON.parse(localStorage.getItem('tkd_invoices'))[1].payments || []).length, toast: window.__toast.slice(-1)[0] || '' }));
      say(r.pay === 1 && t.inc === 1 && t.exp === 2 && /결제 55,000원/.test(r.toast) && p.__errs.length === 0, w + '   결제(매입) — 명세서 1 · 세무 지출 2', JSON.stringify({ r, t }));
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      say(ov <= 0, w + '   넘침 0', ov);
      await p.__ctx.close();
    }

    console.log(NL + '════ ② 학원·공공 납부 (단추 · 결제수단 창)');
    for (const biz of ['academy', 'public']) {
      for (const w of [390, 360]) {
        const p = await openApp(b, APPF, w, biz);
        await p.evaluate(() => renderPayment());
        await p.click('button[onclick="confirmPayment(1)"]');
        await p.waitForTimeout(200);
        let r = await p.evaluate(() => { const k = getPaymentKey(1, payViewYear, payViewMonth); return { paid: !!(JSON.parse(localStorage.getItem('tkd_payments'))[k] || {}).paid, alerts: window.__alerts.length }; });
        let t = await taxOf(p);
        say(r.paid && t.inc === 1 && t.exp === 1 && r.alerts === 0 && p.__errs.length === 0, w + ' ' + biz + ' ★ 납부 단추 — 납부·세무 수입 둘 다 · 오류 0', JSON.stringify({ r, t, e: p.__errs }));
        await p.evaluate(() => { window._payMemberId = 2; selectPayMethod('카드'); });
        await p.waitForTimeout(200);
        r = await p.evaluate(() => { const k = getPaymentKey(2, payViewYear, payViewMonth); return { paid: !!(JSON.parse(localStorage.getItem('tkd_payments'))[k] || {}).paid, toast: window.__toast.slice(-1)[0] || '' }; });
        t = await taxOf(p);
        say(r.paid && t.inc === 2 && /카드 납부 처리됐어요/.test(r.toast) && p.__errs.length === 0, w + ' ' + biz + '   결제수단 창 — 납부·세무 둘 다', JSON.stringify({ r, t }));
        const gap = await p.evaluate(() => taxGapCheck());
        say(gap.checked === 2 && gap.gaps === 0, w + ' ' + biz + '   taxGapCheck — 납부 2 · 반쪽 0', JSON.stringify(gap));
        await p.__ctx.close();
      }
    }

    console.log(NL + '════ ③ 세무 탭 — 그리기 · 직접 입력 · 엑셀');
    for (const biz of ['academy', 'logistics']) {
      const p = await openApp(b, APPF, 390, biz);
      const r = await p.evaluate(() => {
        taxViewYear2 = window.__Y; taxViewMonth2 = window.__M; try { taxInputOpen = true; } catch (e) {}
        ['monthly', 'tax', 'sched'].forEach(function (tb) { taxTab = tb; renderTax(); });   /* 세부 탭 넷 모두 그려 본다 */
        taxTab = 'records';
        let drawn = false; try { renderTax(); drawn = !!document.getElementById('admin-content'); } catch (e) { return { err: e.message }; }
        document.getElementById('tax-type-select').value = 'income';
        document.getElementById('tax-name').value = '기타수입';
        document.getElementById('tax-amount').value = '7,000';
        addTaxRecordUnified();
        exportTaxExcel(); exportTaxSummary();
        taxViewYear2 = 2026; taxViewMonth2 = 1; renderTax(); exportTaxExcel();
        return { drawn, xlsx: window.__xlsx.slice(), alerts: window.__alerts.length };
      });
      const t = await taxOf(p);
      say(r.drawn && t.inc === 1 && t.exp === 1 && r.alerts === 0 && p.__errs.length === 0, '390 ' + biz + ' ★ 세무 탭 그리기 · 직접 입력 수입 → 그 달 수입 1', JSON.stringify({ r, t, e: p.__errs }));
      say(JSON.stringify(r.xlsx) === '[3,14,2]', '390 ' + biz + '   엑셀 — 그 달 3줄 · 한 해 요약 14줄(★ 92-O 맨 아래 합계 한 줄) · 지출 없는 달 2줄(오류 0)', JSON.stringify(r.xlsx));
      await p.__ctx.close();
    }

    console.log(NL + '════ ④ 택배 — 탭 없음 · 읽기 안전');
    {
      const p = await openApp(b, APPF, 390, 'delivery');
      const r = await p.evaluate(() => ({ tabs: getOrderedAdminTabs().map((t) => t.id).join(','), shape: (() => { const d = loadTaxData()[window.__KEY]; return Array.isArray(d.income) && Array.isArray(d.expense); })() }));
      say(!/payment|tax/.test(r.tabs) && r.shape && p.__errs.length === 0, '★ 택배 — 수납·세무 탭 없음(종전) · loadTaxData 모양 채움', r.tabs);
      await p.__ctx.close();
    }

    console.log(NL + '════ ⑤ 대조 — 앞 판(v359) 같은 장면');
    {
      const p = await openApp(b, OLDF, 390, 'logistics');
      await p.evaluate(() => { logiPayKind = 'sale'; logiPaySelDate = todayStr(); renderPayment(); });
      await p.fill('#lcoll-S1', '110000');
      await p.click('button[onclick="logiCollect(\'S1\')"]');
      await p.waitForTimeout(200);
      const r = await p.evaluate(() => ({ pay: (JSON.parse(localStorage.getItem('tkd_invoices'))[0].payments || []).length, toast: window.__toast.length }));
      say(p.__errs.some((e) => /reading 'push'/.test(e)) && r.pay === 0 && r.toast === 0, '★ v359 수금 — TypeError(push) · 저장 0 · 토스트 0(말없이 멈춤 재현)', p.__errs[0]);
      await p.__ctx.close();
      const q = await openApp(b, OLDF, 390, 'academy');
      await q.evaluate(() => renderPayment());
      await q.click('button[onclick="confirmPayment(1)"]');
      await q.waitForTimeout(200);
      const r2 = await q.evaluate(() => { const k = getPaymentKey(1, payViewYear, payViewMonth); return !!(JSON.parse(localStorage.getItem('tkd_payments'))[k] || {}).paid; });
      const t2 = await taxOf(q);
      say(q.__errs.some((e) => /reading 'push'/.test(e)) && r2 && t2.inc === 0, '  v359 납부 — TypeError · 납부는 저장 · 세무 수입 0(반쪽 재현)', JSON.stringify({ paid: r2, t2 }));
      await q.__ctx.close();
    }
  } finally { try { fs.unlinkSync(OLDF); } catch (e) {} }
  await b.close();
  console.log(NL + (bad ? '실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('ERR', (e && e.stack) || e); try { fs.unlinkSync(COS_ROOT + '/_tmp_v359_index.html'); } catch (x) {} process.exit(1); });
