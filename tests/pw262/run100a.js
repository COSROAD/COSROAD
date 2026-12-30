/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드100-A2 ㉠(v468) 실제 크롬 — 셀프 신고 원본 정리·고침 (360px · 가짜 Firestore · 바깥 차단 · 실서버·국세청·발송 0)
   ① 세무 수입/지출 — 날짜를 안 골랐는데 다른 달이면 「날짜를 골라 주세요」 · 저장은 날짜의 달 칸 (네 업종 · 재현 ca5a7a3 → 고침)
   ② 옛 줄(달과 날짜가 다름)은 보이기만 · ③ 개인화물 수입 과세/면세 · ④ 차계부 기타 보기 글(개인화물만)
   ⑤ 거래내역 세무 동기화 — 개인화물: 장부에 이어진 명세서 건너뜀 · 두 번 들어간 줄은 보여 주고 물음
   ⑥ 장부를 다 못 읽으면 세무로 가져오기 막음(재현: 앞 달을 「→ 0원」으로 고치자고 물음) · ⑦ 붙이기 다섯 글 · ⑧ 물류·학원·공공 = ① 말고 앞뒤 같음 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN100A_OLD || require('../thisref.js').thisRef(467) || 'ca5a7a3';
const NEW_REF = process.env.COS_RUN100A_NEW || require('../thisref.js').thisRef(468) || '';
const fileNew = COS_ROOT + '/_run100a_new.html', fileOld = COS_ROOT + '/_run100a_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_RUN100A_SHOT || '';
async function page(b, file, when, q) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); d.accept(); });
  if (when) await p.clock.install({ time: new Date(when) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file + (q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderTax === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
/* 업체 화면(둘러보기 아님 — 저장이 그 기기에 남게) · biz: academy|public|logistics|cargo */
async function asOrg(p, biz, opt) {
  await p.evaluate(([biz, opt]) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz === 'cargo' ? 'logistics' : biz; window._userBizSub = biz === 'cargo' ? 'cargo' : ''; window._userOrgId = biz + '_t100a'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); cars = [{ id: 'car1', name: '1호차', number: '12가3456' }]; courses = [];
    window._db = {};
    const fail = !!(opt && opt.readFail);
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: function () { return { key: arguments[arguments.length - 1] }; },
      getDoc: async function () { if (fail) throw new Error('offline'); return { exists: () => false, data: () => null }; },
      runTransaction: async function (db, fn) { const tx = { get: async () => ({ exists: () => false, data: () => null }), set: () => {} }; return fn(tx); }
    });
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.__toasts = []; window.showToast = function (m) { window.__toasts.push(String(m)); };
    members = [{ id: 3, name: '바른로지스', location: '인천 서구', lat: 37.5, lon: 126.6, on: true, days: ['월', '화', '수', '목', '금', '토', '일'], carId: 'car1' }];
    switchTab('admin');
  }, [biz, opt || {}]);
}
const taxOpen = (p, y, m) => p.evaluate(([y, m]) => { switchAdminTab('tax'); taxTab = 'records'; taxViewYear2 = y; taxViewMonth2 = m; taxSelDate = null; taxInputOpen = true; taxCalOpen = false; renderTax(); }, [y, m]);
const taxType = (p, kind, name, amt) => p.evaluate(([kind, name, amt]) => { const s = document.getElementById('tax-type-select'); s.value = kind; document.getElementById('tax-name').value = name; document.getElementById('tax-amount').value = String(amt); addTaxRecordUnified(); }, [kind, name, amt]);
const rowsAt = (p) => p.evaluate(() => { const d = loadTaxData(), out = []; Object.keys(d).sort().forEach((k) => { ['income', 'expense'].forEach((t) => (d[k][t] || []).forEach((r) => out.push(k + ':' + t + ':' + r.date + ':' + r.amount + (r.taxType ? ':' + r.taxType : '')))); }); return out.join(' | ') || '-'; });

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 날짜 없이 저장 — 11월을 보며(오늘 12/30) · 네 업종');
    for (const biz of ['academy', 'public', 'logistics', 'cargo']) {
      for (const side of ['old', 'new']) {
        const X = await page(b, side === 'old' ? fileOld : fileNew, '2026-12-30T10:00:00+09:00'); await asOrg(X.p, biz);
        await taxOpen(X.p, 2026, 11); await taxType(X.p, 'expense', '통행료', 3200);
        const r1 = await rowsAt(X.p);
        if (side === 'old') ck('(재현·ca5a7a3) ' + biz + ' 11월 칸에 12/30 날짜로 저장', r1, '2026_11:expense:2026-12-30:3200');
        else {
          const kept = await X.p.evaluate(() => [document.getElementById('tax-name').value, document.getElementById('tax-amount').value, taxCalOpen, (window.__toasts.slice(-1)[0] || '').indexOf('날짜를 골라 주세요') >= 0].join(' '));
          ck('★ ' + biz + ' 저장 안 함 · 「날짜를 골라 주세요」 · 달력 열림 · 적던 칸 그대로', r1 + ' / ' + kept, '- / 통행료 3200 true true');
          await X.p.evaluate(() => taxSelectDate('2026-11-20'));
          ck('  ' + biz + ' 달력에서 11/20 누름 → 적던 칸 그대로 · 저장 → 11월 칸 11/20', await X.p.evaluate(() => [document.getElementById('tax-name').value, document.getElementById('tax-amount').value].join(' ')) + ' / ' + (await (async () => { await X.p.evaluate(() => addTaxRecordUnified()); return rowsAt(X.p); })()), '통행료 3200 / 2026_11:expense:2026-11-20:3200');
          await taxOpen(X.p, 2026, 12); await taxType(X.p, 'income', '기타수입', 5000);
          ck('  ' + biz + ' 이번 달(12월)은 날짜 없이 → 오늘 · 12월 칸', (await rowsAt(X.p)).split(' | ').slice(-1)[0], '2026_12:income:2026-12-30:5000:과세');
          await taxOpen(X.p, 2026, 12); await X.p.evaluate(() => taxSelectDate('2026-12-03')); await X.p.evaluate(() => { taxViewMonth2 = 11; }); await taxType(X.p, 'expense', '주차', 1000);
          ck('  ' + biz + ' 고른 날(12/03)이 보고 있는 달과 달라도 → 날짜의 달(12월) 칸', (await rowsAt(X.p)).split(' | ').filter((x) => /1000/.test(x)).join(''), '2026_12:expense:2026-12-03:1000');
        }
        await X.ctx.close();
      }
    }

    console.log('\n════ ② 옛 줄(달과 날짜가 다름) · ③ 개인화물 과세/면세 · ④ 차계부 보기 글');
    {
      const X = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asOrg(X.p, 'logistics');
      await X.p.evaluate(() => { const d = loadTaxData(); d['2026_11'] = { income: [], expense: [{ name: '통행료(현금)', amount: 3200, category: '통행료', date: '2026-12-30' }, { name: '바른 (계좌)', amount: 9000, category: '매입 대금', date: '2026-12-02', source: 'payment' }] }; saveTaxData(d); });
      await taxOpen(X.p, 2026, 11);
      ck('11월 칸의 12/30 손 줄 → 「⚠ 달과 날짜가 다른 줄 1개」 · 줄에 「⚠ 다른 달 날짜」 · 수금 줄은 안 셈 · 옮기지 않음', await X.p.evaluate(() => [/달과 날짜가 다른 줄 1개/.test((document.getElementById('tax-mis') || {}).textContent || ''), document.querySelectorAll('#admin-content b').length > 0 && /다른 달 날짜/.test(document.getElementById('admin-content').textContent), Object.keys(loadTaxData()).join(',')].join(' ')), 'true true 2026_11');
      ck('물류: 과세/면세 칸 없음 · 차계부 기타 보기 글 「세차·통행료 등」', await X.p.evaluate(() => { const a = !document.getElementById('tax-vat-type'); switchAdminTab('cars'); try { openCarlog(); setCarlogType('etc'); } catch (e) {} const ph = (document.getElementById('cl-item-text') || {}).placeholder || ''; return a + ' ' + ph; }), 'true 내용 (세차·통행료 등)');
      await X.ctx.close();
      const Y = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asOrg(Y.p, 'cargo');
      await taxOpen(Y.p, 2026, 12);
      await Y.p.evaluate(() => { document.getElementById('tax-type-select').value = 'income'; updateTaxInputStyle(); document.getElementById('tax-vat-type').value = '면세'; document.getElementById('tax-name').value = '면세 운임'; document.getElementById('tax-amount').value = '50000'; addTaxRecordUnified(); });
      ck('개인화물: 수입 면세 고름 → taxType 면세 · 지출일 때는 그 칸 숨김', (await rowsAt(Y.p)) + ' / ' + await Y.p.evaluate(() => { document.getElementById('tax-type-select').value = 'expense'; updateTaxInputStyle(); return document.getElementById('tax-vat-type').style.display; }), '2026_12:income:2026-12-30:50000:면세 / none');
      ck('개인화물: 차계부 기타 보기 글 「통행료」 없음', await Y.p.evaluate(() => { try { openCarlog(); setCarlogType('etc'); } catch (e) {} const ph = (document.getElementById('cl-item-text') || {}).placeholder || ''; return /통행료는 장부 건에/.test(ph) && !/세차·통행료/.test(ph); }), true);
      await Y.ctx.close();
    }

    console.log('\n════ ⑤ 거래내역 세무 동기화 — 개인화물');
    for (const side of ['old', 'new']) {
      const X = await page(b, side === 'old' ? fileOld : fileNew, '2026-12-30T10:00:00+09:00'); await asOrg(X.p, 'cargo');
      await X.p.evaluate(async () => {
        _lgLoaded = true; _lgRows = {};
        saveInvoicesList([{ id: 'iA', kind: 'sale', memberId: 3, memberName: '바른로지스', date: '2026-12-02', total: 110000, items: [], payments: [{ date: '2026-12-10', method: '계좌', amount: 110000 }] },
          { id: 'iB', kind: 'sale', memberId: 3, memberName: '바른로지스', date: '2026-12-05', total: 30000, items: [], payments: [{ date: '2026-12-11', method: '현금', amount: 30000 }] }]);
        await lgPut({ id: 'x1', date: '2026-12-02', client: '바른로지스', fare: 100000, vat: 'add', inv: 'iA', recv: { st: 'none' }, pays: [] });
        syncInvoicesToTax();
      });
      const r = await rowsAt(X.p);
      if (side === 'old') ck('(재현·ca5a7a3) 장부에 이어진 iA 의 수금도 수입으로 → 장부 운임과 두 번', r, '2026_12:income:2026-12-10:110000:과세 | 2026_12:income:2026-12-11:30000:과세');
      else {
        ck('★ 이어진 iA 는 건너뜀 · 이어지지 않은 iB 만 · 알림에 「건너뛰었어요」', r + ' / ' + X.p.__dlg.some((d) => /장부에 이어진 명세서 수금 1건은 건너뛰었어요/.test(d)), '2026_12:income:2026-12-11:30000:과세 / true');
        await X.p.evaluate(() => { const d = loadTaxData(); d['2026_12'].income.push({ name: '바른로지스 (계좌)', amount: 110000, category: '매출 대금', date: '2026-12-10', taxType: '과세', source: 'payment', linkInvId: 'iA', linkPayIdx: 0, linkMemberId: 3 }); saveTaxData(d); syncInvoicesToTax(); });
        const ask = await X.p.evaluate(() => (document.getElementById('confirm-modal') || {}).textContent || '');
        ck('★ 이미 들어간 iA 줄 → 저절로 안 지우고 「두 번 셀 수 있어요 · 지울까요?」 물음', /수금 줄 1개\(110,000원\)가 세무 수입에 따로 들어가 있어요/.test(ask) + ' ' + (await rowsAt(X.p)).split(' | ').length, 'true 2');
        await X.p.evaluate(() => confirmOk()); await X.p.waitForTimeout(100);
        ck('「지우기」 → 그 줄만 지움(iB 그대로)', await rowsAt(X.p), '2026_12:income:2026-12-11:30000:과세');
      }
      await X.ctx.close();
    }
    {
      const X = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asOrg(X.p, 'logistics');
      await X.p.evaluate(() => { saveInvoicesList([{ id: 'iA', kind: 'sale', memberId: 3, memberName: '바른로지스', date: '2026-12-02', total: 110000, items: [], payments: [{ date: '2026-12-10', method: '계좌', amount: 110000 }] }]); syncInvoicesToTax(); });
      ck('물류는 종전대로(수금 → 수입)', await rowsAt(X.p), '2026_12:income:2026-12-10:110000:과세');
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 장부를 다 못 읽음 — 세무로 가져오기');
    for (const side of ['old', 'new']) {
      const X = await page(b, side === 'old' ? fileOld : fileNew, '2027-01-20T10:00:00+09:00'); await asOrg(X.p, 'cargo', { readFail: true });
      const ask = await X.p.evaluate(async () => {
        const d = loadTaxData(); d['2026_12'] = { income: [{ name: '운행 장부 운임(2026-12)', amount: 220000, category: '운임', date: '2026-12-31', taxType: '과세', source: 'ledger', ledgerYm: '2026-12', ledgerPart: 'tax' }], expense: [] }; saveTaxData(d);
        _lgRows = { j1: { id: 'j1', date: '2027-01-05', client: '바른로지스', fare: 100000, vat: 'add', recv: { st: 'none' }, pays: [], bill: { st: 'skip', at: 1 }, at: 1 } };
        lgWriteLocal(lgKey(), _lgRows); _lgLoaded = false;
        switchAdminTab('ledger'); await new Promise((r) => setTimeout(r, 600));
        _lgView.ym = '2027-01'; lgTaxImport();
        await new Promise((r) => setTimeout(r, 200));
        return (document.getElementById('confirm-modal') || {}).textContent || '';
      });
      if (side === 'old') ck('(재현·ca5a7a3) 서버를 다 못 읽었는데 가져오기 → 12월 합계를 「220,000 → 0원」으로 고치자고 물음', /220,000\s*→\s*0원/.test(ask), true);
      else {
        ck('★ 「장부를 다 읽은 뒤에 해 주세요」 · 단추 「다시 읽기」 · 세무 자료 그대로', [/장부를 다 읽은 뒤에 해 주세요/.test(ask), /다시 읽기/.test(ask), !/→\s*0원/.test(ask), await rowsAt(X.p)].join(' '), 'true true true 2026_12:income:2026-12-31:220000:과세');
        ck('  다시 읽기도 실패 → 「아직 다 읽지 못했어요」 · 여전히 막힘', await X.p.evaluate(async () => { confirmOk(); await new Promise((r) => setTimeout(r, 300)); const t = window.__toasts.slice(-1)[0] || ''; return /아직 다 읽지 못했어요/.test(t) + ' ' + _lgPartial; }), 'true true');
      }
      await X.ctx.close();
    }

    console.log('\n════ ⑦ 붙이기 다섯 글(구간)');
    {
      const X = await page(b, fileNew);
      const got = await X.p.evaluate(() => ['내상당착 인천 - 대전 18만원', '서울-부산 40만 010-1234-5678', '시흥 정왕동 12-3 - 천안 성정동 15만', '수원 → 용인 7만 30일 상차 31일 하차 25일 결제', '착불 수원 ~ 이천 8만'].map((x) => { const f = lgParseOrder(x, '2026-12-30').f; return (f.from || '-') + '>' + (f.to || '-') + ':' + f.fare; }).join(' | '));
      ck('★ 다섯 글 모두 구간을 읽음(번지·전화는 곳이 아님)', got, '인천>대전:180000 | 서울>부산:400000 | 시흥 정왕동>천안 성정동:150000 | 수원>용인:70000 | 수원>이천:80000');
      ck('못 읽는 붙여 쓴 대시 글 → 「구간을 확인해 주세요」 · 번지 글은 구간 아님', await X.p.evaluate(() => [/구간을 확인해 주세요/.test(lgParseOrder('상차-하차 12만 내일', '2026-12-30').notes.join(' ')), lgParseOrder('상차 정왕동 12-3 하차 부천 9만', '2026-12-30').f.to].join(' ')), 'true 부천');
      await X.ctx.close();
    }

    console.log('\n════ ⑧ 물류·학원·공공 — 세무 화면(이번 달)·차계부·탭 줄 = v467');
    for (const biz of ['logistics', 'academy', 'public']) {
      const g = async (file) => { const X = await page(b, file, '2026-12-30T10:00:00+09:00', '?org=' + biz + '_demo'); const r = await X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); const tabs = getOrderedAdminTabs().map((t) => t.id).join(','); switchAdminTab('tax'); taxTab = 'records'; taxInputOpen = true; renderTax(); const tax = document.getElementById('admin-content').innerHTML; taxTab = 'tax'; renderTax(); const vat = document.getElementById('admin-content').innerHTML; return tabs + '|' + tax + '|' + vat; }); await X.ctx.close(); return r; };
      ck('  ' + biz + ' 탭 줄 · 세무 수입/지출(이번 달) · 부가세 화면 = v467', (await g(fileNew)) === (await g(fileOld)), true);
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
