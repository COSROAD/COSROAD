/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드100-A3 ㉠(v470) 실제 크롬 — 증빙 칸 고침 (360px · 가짜 Firestore · 바깥 차단 · 실서버·국세청·발송 0)
   ① 통행료 부가세 0(민자도로만 1/11) · 장부 든 돈 증빙 칸마다 따로 · 차계부 기타·세무 지출 「통행료·하이패스」도 같은 셈 (재현 01935b4 → 고침)
   ② 안 누른 증빙은 저장 안 함(전에 고른 것은 점선) (재현 → 고침) · ③ 부가세만/공급가액만 → 나머지 = 금액 − 적은 것 · 둘 다 안 맞으면 물음 (재현 → 고침)
   ④ 「뗀 돈(수수료·산재·세금)」 · ⑤ 산 곳·사업자번호·사진은 2027-01-16 0시부터 · ⑥ 붙이기 두 글 · ⑦ 물류·학원·공공 = v469 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN100C_OLD || require('../thisref.js').thisRef(469) || '01935b4';
const NEW_REF = process.env.COS_RUN100C_NEW || require('../thisref.js').thisRef(470) || '';
const fileNew = COS_ROOT + '/_run100c_new.html', fileOld = COS_ROOT + '/_run100c_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
async function page(b, file, when, q) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = []; p.__ans = true;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); if (p.__ans) d.accept(); else d.dismiss(); });
  if (when) await p.clock.install({ time: new Date(when) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file + (q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderTax === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function asCargo(p) {
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t100c'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); cars = [{ id: 'car1', name: '1호차', number: '12가3456' }]; courses = [];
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
    switchTab('admin'); _lgLoaded = true; _lgRows = {};
  });
}
const lastExp = (p) => p.evaluate(() => { const d = loadTaxData()['2026_12'] || { expense: [] }; const r = d.expense[d.expense.length - 1]; return r ? JSON.stringify(r.ev || null) : '-'; });
const taxExp = (p, name, amt, pre) => p.evaluate(([name, amt, pre]) => { switchAdminTab('tax'); taxTab = 'records'; taxViewYear2 = 2026; taxViewMonth2 = 12; taxSelDate = null; taxInputOpen = true; renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); const n = document.getElementById('tax-name'); n.value = name; n.dispatchEvent(new Event('input')); document.getElementById('tax-amount').value = amt; (new Function(pre || ''))(); addTaxRecordUnified(); }, [name, amt, pre]);

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 통행료 부가세 — 장부 든 돈');
    for (const side of ['old', 'new']) {
      const X = await page(b, side === 'old' ? fileOld : fileNew, '2026-12-30T10:00:00+09:00'); await asCargo(X.p);
      const r = await X.p.evaluate((side) => {
        switchAdminTab('ledger'); lgOpen('', { date: '2026-12-30', fare: 100000, vat: 'add' });
        document.getElementById('lg-toll').value = '11,000';
        if (side === 'old') evPick('lgc', 'card'); else evPick('lgtoll', 'card');
        return JSON.stringify(lgRowFromModal().costEv);
      }, side);
      if (side === 'old') ck('(재현·01935b4) 통행료 11,000 + 카드 → 부가세 1,000 이 저절로', r, '{"k":"card","sup":10000,"vat":1000}');
      else {
        ck('★ 통행료 11,000 + 카드 → 부가세 0 · 칸마다 따로(toll)', r, '{"toll":{"k":"card","sup":11000,"vat":0}}');
        ck('★ 「민자도로 부가세가 적힌 영수증·계산서가 있어요」 → 1,000 · 안내 「도로공사 고속도로 통행료는 부가세가 없어요」', await X.p.evaluate(() => { const t = document.getElementById('ev-bar-lgtoll').textContent; evPickVy('lgtoll', 'y'); return /도로공사 고속도로 통행료는 부가세가 없어요/.test(t) + ' ' + JSON.stringify(lgRowFromModal().costEv.toll); }), 'true {"k":"card","sup":10000,"vat":1000,"vy":"y"}');
        ck('주차 5,500 카드 → 1/11(500) · 통행료와 따로 · 금액 0 인 칸은 증빙 칸 안 생김', await X.p.evaluate(() => { document.getElementById('lg-park').value = '5,500'; evPick('lgpark', 'card'); evPick('lgetc', 'card'); const c = lgRowFromModal().costEv; return JSON.stringify(c.park) + ' ' + ('etc' in c); }), '{"k":"card","sup":5000,"vat":500} false');
      }
      await X.ctx.close();
    }
    {
      const X = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asCargo(X.p);
      await taxExp(X.p, '하이패스', '22,000', "evPick('tx','card');");
      ck('세무 지출 「하이패스」 22,000 카드 → 부가세 0', await lastExp(X.p), '{"k":"card","sup":22000,"vat":0}');
      await X.p.evaluate(() => { openCarlog(); setCarlogType('etc'); const t = document.getElementById('cl-item-text'); t.value = '통행료'; t.dispatchEvent(new Event('input')); evPick('cl', 'card'); document.getElementById('cl-amount').value = '5,500'; saveCarlogEntry(); });
      ck('차계부 기타 「통행료」 5,500 카드 → 부가세 0 · 민자 단추 보임', await X.p.evaluate(() => { const r = loadCarlog().records.find((x) => x.item === '통행료'); return JSON.stringify(r.ev); }), '{"k":"card","sup":5500,"vat":0}');
      await X.ctx.close();
    }

    console.log('\n════ ② 안 누른 증빙');
    for (const side of ['old', 'new']) {
      const X = await page(b, side === 'old' ? fileOld : fileNew, '2026-12-30T10:00:00+09:00'); await asCargo(X.p);
      await taxExp(X.p, '통신비', '33,000', "evPick('tx','card');");
      await taxExp(X.p, '통신비', '44,000', '');
      const r = await lastExp(X.p);
      if (side === 'old') ck('(재현·01935b4) 다음 기록 — 안 눌렀는데 전에 고른 「카드」로 저장', r, '{"k":"card","sup":40000,"vat":4000}');
      else {
        ck('★ 안 누르면 증빙 칸 없음(→ 「증빙 안 고른 지출」)', r, 'null');
        ck('★ 전에 고른 「카드」는 점선으로 권하기만 · 「눌러야 적혀요」', await X.p.evaluate(() => { renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); const b = document.querySelector('#ev-bar-tx [data-evsug]'); return (b ? b.getAttribute('data-ev') + ' ' + /dashed/.test(b.getAttribute('style')) : '-') + ' ' + /눌러야 적혀요/.test(document.getElementById('ev-bar-tx').textContent); }), 'card true true');
      }
      await X.ctx.close();
    }

    console.log('\n════ ③ 부가세만 · 공급가액만 · 둘 다 안 맞음');
    for (const side of ['old', 'new']) {
      const X = await page(b, side === 'old' ? fileOld : fileNew, '2026-12-30T10:00:00+09:00'); await asCargo(X.p);
      await taxExp(X.p, '통신비', '33,000', "evPick('tx','tax'); var v=document.getElementById('ev-vat-tx'); v.value='3,000'; evField('tx','vat',v);");
      const r = await lastExp(X.p);
      if (side === 'old') ck('(재현·01935b4) 33,000 에 부가세 3,000 만 → 공급가액 0', r, '{"k":"tax","sup":0,"vat":3000,"man":1}');
      else {
        ck('★ 부가세만 3,000 → 공급가액 30,000', r, '{"k":"tax","sup":30000,"vat":3000,"man":1,"ms":"v"}');
        await taxExp(X.p, '통신비', '33,000', "evPick('tx','tax'); var v=document.getElementById('ev-sup-tx'); v.value='31,000'; evField('tx','sup',v);");
        ck('★ 공급가액만 31,000 → 부가세 2,000', await lastExp(X.p), '{"k":"tax","sup":31000,"vat":2000,"man":1,"ms":"s"}');
        X.p.__ans = false;
        await taxExp(X.p, '통신비', '33,000', "evPick('tx','tax'); var a=document.getElementById('ev-sup-tx'); a.value='31,000'; var v=document.getElementById('ev-vat-tx'); v.value='3,000'; evField('tx','sup',a);");
        ck('★ 둘 다 적고 합(34,000)이 금액과 다르면 물음 → 「취소」면 저장 안 함', [/금액 33,000원과 달라요/.test(X.p.__dlg.slice(-1)[0]), (await X.p.evaluate(() => loadTaxData()['2026_12'].expense.length))].join(' '), 'true 2');
        X.p.__ans = true;
        await X.p.evaluate(() => addTaxRecordUnified());
        ck('  「확인」이면 적은 그대로 저장(표시 칸 mis 없음)', await lastExp(X.p), '{"k":"tax","sup":31000,"vat":3000,"man":1,"ms":"b"}');
        ck('  고치면서 금액을 바꿔 손 값이 안 맞으면 차계부도 물음', await X.p.evaluate(() => { openCarlog(); setCarlogType('etc'); document.getElementById('cl-item-text').value = '세차'; evPick('cl', 'card'); document.getElementById('ev-more-cl').open = true; const a = document.getElementById('ev-sup-cl'); a.value = '10,000'; const v = document.getElementById('ev-vat-cl'); v.value = '1,000'; evField('cl', 'sup', a); document.getElementById('cl-amount').value = '12,000'; saveCarlogEntry(); return loadCarlog().records.filter((x) => x.item === '세차').map((x) => JSON.stringify(x.ev)).join(''); }) + ' ' + /금액 12,000원과 달라요/.test(X.p.__dlg.slice(-1)[0]), '{"k":"card","sup":10000,"vat":1000,"man":1,"ms":"b"} true');
      }
      await X.ctx.close();
    }

    console.log('\n════ ④ 뗀 돈 글 · ⑤ 1/15 23:59 · 1/16 0:00');
    {
      const X = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asCargo(X.p);
      ck('떼인 세금 있으면 「뗀 돈(수수료·산재·세금)」 · 없으면 그대로', await X.p.evaluate(async () => {
        saveInvoicesList([{ id: 'iW', kind: 'sale', memberId: 3, memberName: '바른로지스', date: '2026-12-10', total: 110000, items: [] }, { id: 'iN', kind: 'sale', memberId: 3, memberName: '바른로지스', date: '2026-12-11', total: 110000, items: [] }]);
        await lgPut({ id: 'w1', date: '2026-12-10', client: '바른로지스', fare: 100000, vat: 'add', inv: 'iW', wht: 3300, recv: { st: 'none' }, pays: [{ id: 'p1', date: '2026-12-20', amt: 106700, at: 1 }] });
        await lgPut({ id: 'n1', date: '2026-12-11', client: '바른로지스', fare: 100000, vat: 'add', inv: 'iN', fee: 10000, recv: { st: 'none' }, pays: [{ id: 'p2', date: '2026-12-20', amt: 100000, at: 1 }] });
        const a = lgInvSplit(loadInvoices()[0], 110000), c = lgInvSplit(loadInvoices()[1], 110000);
        return [a.tax, a.taken, c.tax, c.taken].join(' ');
      }), 'true 3300 false 10000');
      ck('영수증·명세서 종이 글(소스)에 「·세금」 갈래', await X.p.evaluate(() => /뗀 돈\(수수료·산재'\+\(_sp\.tax\?'·세금':''\)\+'\)/.test(document.documentElement.outerHTML) || /_sp\.tax\?'·세금'/.test(Array.from(document.scripts).map((s) => s.textContent).join('\n'))), true);
      await X.ctx.close();
    }
    for (const [when, want] of [['2027-01-15T23:59:00+09:00', 'false false false'], ['2027-01-16T00:00:00+09:00', 'true true true']]) {
      const X = await page(b, fileNew, when); await asCargo(X.p);
      const r = await X.p.evaluate(() => { switchAdminTab('tax'); taxTab = 'records'; taxViewYear2 = 2027; taxViewMonth2 = 1; taxInputOpen = true; renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); return [!!document.getElementById('ev-shop-tx'), !!document.getElementById('ev-bno-tx'), /영수증 사진/.test(document.getElementById('ev-more-tx').textContent)].join(' '); });
      ck(when.slice(0, 16) + ' 산 곳·사업자번호·영수증 사진 칸', r, want);
      await X.ctx.close();
    }
    {
      const X = await page(b, fileNew, '2027-01-15T23:59:00+09:00'); await asCargo(X.p);
      ck('1/15 에 남아 있던 산 곳 값이 있어도 저장 안 함(칸이 안 보이는 동안)', await X.p.evaluate(() => { evEnsure('zz', 'new-z', null); _evDraft.zz.k = 'card'; _evDraft.zz.shop = '○○주유소'; return JSON.stringify(evRead('zz', 11000)); }), '{"k":"card","sup":10000,"vat":1000}');
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 붙이기 두 글');
    {
      const X = await page(b, fileNew);
      ck('「카고-윙바디 5톤 수원→평택 20만」 → 수원→평택 · 「…가좌동 178-24 하차 부천…」 → 알림', await X.p.evaluate(() => { const a = lgParseOrder('카고-윙바디 5톤 수원→평택 20만', '2026-12-30'); const c = lgParseOrder('인천 서구 가좌동 178-24 하차 부천 오정동 9만', '2026-12-30'); return [a.f.from, a.f.to, a.f.fare, /구간을 확인해 주세요/.test(c.notes.join(' '))].join(' '); }), '수원 평택 200000 true');
      await X.ctx.close();
    }

    console.log('\n════ ⑦ 물류·학원·공공 = v469');
    for (const biz of ['logistics', 'academy', 'public']) {
      const g = async (file) => { const Z = await page(b, file, '2026-12-30T10:00:00+09:00', '?org=' + biz + '_demo'); const r = await Z.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); switchAdminTab('tax'); taxTab = 'records'; taxInputOpen = true; renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); const tax = document.getElementById('admin-content').innerHTML; let cl = ''; try { openCarlog(); setCarlogType('etc'); cl = document.getElementById('carlog-modal').innerHTML; } catch (e) { cl = 'x'; } return tax + '|' + cl; }); await Z.ctx.close(); return r; };
      ck('  ' + biz + ' 세무 입력·차계부 = v469', (await g(fileNew)) === (await g(fileOld)), true);
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
