/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드99-B(v463) 실제 크롬 — 밤에 싣고 다음 날 내리기 · 입금일 기준 · 두 번 적히지 않게 (360px · 가짜 Firestore · 바깥 차단 · 실서버·발송 0)
   ⓪ 재현(dae35a6): 붙여서 적은 건 + 완료 → 장부에 같은 일이 2건 / 고친 판: 「이 건인가요?」 → 1건 · 「새로 적기」 · 두 건 가운데 고르기 · 같은 곳 하루 두 번 · 「운임 안 적은 완료」
   ⓐ 싣는 날·내리는 날 — 따라감 · 「다음 날」 · 앞이면 저장 막음 · 해 넘김(12/31 → 1/1) · 목록 「12/31 → 01/01」·「달이 넘어가요」
   ⓑ 입금 줄 — 12/31 상차 · 1/1 하차 · 1/15 일부 · 2/10 나머지 → 1월·2월 들어온 돈 · 1월 일한 금액 · 세무 1월 · 못 받은 돈 0 · 옛 recv 한 줄 · 줄 지움 · 「다 받음」 · 넘치면 물음 · 입금일 처음 값
   ⓒ 두 기기(같은 서버)에서 같은 건에 입금 줄을 따로 더함 → 둘 다 남음 · 한 기기에서 지운 줄은 되살아나지 않음
   ⓓ 세무 가져오기 창 글 · 엑셀 「싣는 날」·「내리는 날」 · 거래명세서 줄 「12/31 → 01/01」 · 월말 정산 받은 돈 = 입금일 달
   ⓔ 다른 업종 탭 줄 = v462 바이트 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN99B_OLD || require('../thisref.js').thisRef(462) || 'dae35a6';
const NEW_REF = process.env.COS_RUN99B_NEW || require('../thisref.js').thisRef(463) || '';
const fileNew = COS_ROOT + '/_run99b_new.html', fileOld = COS_ROOT + '/_run99b_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const SERVER = {}; let VER = {};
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
async function asCargo(p, keep) {
  await p.evaluate((keep) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t99b'; window._firstSyncOk = true;
    currentMode = 'admin';
    if (!keep) { try { localStorage.clear(); } catch (e) {} }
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
    window.showToast = function () {}; window.__tm = 0;
    switchTab('admin'); _lgLoaded = true; switchAdminTab('ledger');
    members = [{ id: 1, name: '미래식품', phone: '032-555-3000', on: true, location: '인천 연수구', lat: 37.38, lon: 126.66 }, { id: 2, name: '바른로지스', phone: '032-555-1000', on: true }];
    localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members));
    window.XLSX && (XLSX.writeFile = function (wb) { window.__xw = wb; });
  }, !!keep);
}
const rows = (p) => p.evaluate(() => lgLive(lgAll()).map((r) => [r.date, r.ddate || '', r.to || '', r.fare, r.stop ? 'stop' : '-'].join('|')).sort().join(' / '));
const paste = (p, txt) => p.evaluate((txt) => { lgPasteOpen(); const ta = document.getElementById('lg-paste'); ta.value = txt; ta.dispatchEvent(new Event('input', { bubbles: true })); }, txt);
const save = async (p) => { await p.evaluate(() => lgSaveModal()); await p.waitForTimeout(300); };
const okConfirm = (p) => p.evaluate(() => { const m = document.getElementById('confirm-modal'); const shown = m && m.style.display === 'flex'; if (shown) confirmOk(); return shown; });
const confirmText = (p) => p.evaluate(() => { const m = document.getElementById('confirm-modal'); return m && m.style.display === 'flex' ? m.textContent : ''; });
const wrapText = (p) => p.evaluate(() => { renderLedger(); return (document.getElementById('ledger-wrap') || {}).textContent || ''; });

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⓪ 두 번 적힘 — 재현과 고침');
    for (const side of ['old', 'new']) {
      resetSrv(); const X = await page(b, side === 'old' ? fileOld : fileNew); await asCargo(X.p);
      await X.p.evaluate(() => { lgOpen(); });
      await paste(X.p, '오늘 저녁 상차 인천 서구 → 미래식품 12만');
      await save(X.p);
      await X.p.evaluate(() => { window.__after = 0; lgOpenFromStop(1, todayStr(), function () { window.__after++; }); });
      const dup = await X.p.evaluate(() => { const m = document.getElementById('lg-dup-modal'); return m ? m.querySelectorAll('.lg-dup-row').length : 0; });
      if (side === 'old') {
        await save(X.p);
        ck('(재현·dae35a6) 붙여 적은 건 + 완료 → 같은 일이 2건(하나는 완료 이음)', await rows(X.p), [todaySafe(), '', '미래식품', 120000].join('|') + '|- / ' + [todaySafe(), '', '미래식품', 120000].join('|') + '|stop');
      } else {
        ck('★ 완료 → 「이미 적은 건이 있어요 — 이 건인가요?」 1줄 · 새 건 창 안 열림', [dup, await X.p.evaluate(() => !document.getElementById('ledger-modal'))].join(' '), '1 true');
        await X.p.evaluate(() => lgDupPick(0)); await X.p.waitForTimeout(300);
        ck('★ 「이 건이에요」 → 1건 · 완료 이음 · 다음 일(T맵) 한 번', [await rows(X.p), await X.p.evaluate(() => window.__after)].join(' # '), [todaySafe(), '', '미래식품', 120000].join('|') + '|stop # 1');
        await X.p.evaluate(() => { window.dlvDoneMap = function () { return { 1: todayStr() }; }; });
        ck('★ 「운임 안 적은 완료」 = 이은 건은 뺌 → 0', await X.p.evaluate(() => lgUnwritten(lgYm(todayStr())).length), 0);
        /* 「새로 적기」 */
        await X.p.evaluate(() => { const r = lgLive(lgAll())[0]; const t = Object.assign({}, r); delete t.stop; lgPut(t); });
        await X.p.waitForTimeout(200);
        await X.p.evaluate(() => lgOpenFromStop(1, todayStr())); await X.p.evaluate(() => lgDupNew());
        ck('「새로 적기」 → 새 건 창(완료 이음 · 미래식품)', await X.p.evaluate(() => { const m = document.getElementById('ledger-modal'); return [!!m, m && m.getAttribute('data-new'), document.getElementById('lg-to').value, !!(window.__lgPre && window.__lgPre.stop)].join('|'); }), 'true|1|미래식품|true');
        await X.p.evaluate(() => closeLedgerModal());
        /* 같은 곳 하루 두 번 · 두 건 가운데 고르기 */
        await X.p.evaluate(() => { lgOpen(); document.getElementById('lg-to').value = '미래식품'; document.getElementById('lg-fare').value = '90,000'; });
        await save(X.p);
        await X.p.evaluate(() => lgOpenFromStop(1, todayStr()));
        ck('같은 곳 하루 두 번 → 고를 건 2줄', await X.p.evaluate(() => document.querySelectorAll('#lg-dup-modal .lg-dup-row').length), 2);
        const which = await X.p.evaluate(() => document.querySelectorAll('#lg-dup-modal .lg-dup-row')[1].textContent.indexOf('132,000') >= 0 ? 1 : 0);   /* 12만 + 부가세 별도 = 132,000 */
        await X.p.evaluate((i) => lgDupPick(i), which); await X.p.waitForTimeout(300);
        ck('두 건 가운데 고름 → 12만 건만 이음 · 9만 건은 그대로 · 3건 아님', await X.p.evaluate(() => lgLive(lgAll()).map((r) => r.fare + (r.stop ? ':stop' : ':-')).sort().join(',')), '120000:stop,90000:-');
        await X.p.evaluate(() => { const m = document.getElementById('lg-dup-modal'); if (m) closeLgDup(); });
        /* 내리는 날을 오늘로 — 다를 때 물음 */
        await X.p.evaluate(() => { const y = lgDayAdd(todayStr(), -1); const r = { id: lgNewId(), date: y, to: '바른로지스', fare: 70000, vat: 'add', recv: { st: 'none' } }; lgPut(r); });
        await X.p.waitForTimeout(200); X.p.__dlg.length = 0;
        await X.p.evaluate(() => lgOpenFromStop(2, todayStr())); await X.p.evaluate(() => lgDupPick(0)); await X.p.waitForTimeout(300);
        ck('어제 싣고 오늘 완료 → 「내리는 날을 오늘로 바꿀까요?」 → 내리는 날 = 오늘', [X.p.__dlg.some((d) => /내리는 날을 오늘/.test(d)), await X.p.evaluate(() => { const r = lgLive(lgAll()).find((x) => x.to === '바른로지스'); return r.ddate === todayStr() && !!r.stop; })].join(' '), 'true true');
        ck('페이지 오류 0', X.p.__errs.length + (X.p.__errs.length ? ' ' + X.p.__errs.join(' | ') : ''), '0');
      }
      await X.ctx.close();
    }

    console.log('\n════ ⓐ 싣는 날 · 내리는 날');
    resetSrv(); const A = await page(b, fileNew); await asCargo(A.p);
    await A.p.evaluate(() => lgOpen());
    ck('창: 「싣는 날 *」·「내리는 날」(처음 = 싣는 날 · 따라감)', await A.p.evaluate(() => [/싣는 날 \*/.test(document.getElementById('ledger-modal').textContent), document.getElementById('lg-ddate').value === document.getElementById('lg-date').value, document.getElementById('lg-ddate').getAttribute('data-follow')].join(' ')), 'true true 1');
    await A.p.evaluate(() => { const a = document.getElementById('lg-date'); a.value = '2026-12-31'; a.dispatchEvent(new Event('change')); });
    ck('싣는 날 고치면 내리는 날도 → 12/31', await A.p.evaluate(() => document.getElementById('lg-ddate').value), '2026-12-31');
    await A.p.evaluate(() => lgDdNext());
    ck('「다음 날」 → 2027-01-01 · 「달이 넘어가요」', await A.p.evaluate(() => [document.getElementById('lg-ddate').value, /달이 넘어가요/.test(document.getElementById('lg-dd-note').textContent)].join(' ')), '2027-01-01 true');
    await A.p.evaluate(() => { const a = document.getElementById('lg-date'); a.value = '2026-12-30'; a.dispatchEvent(new Event('change')); });
    ck('「다음 날」 뒤엔 싣는 날을 고쳐도 내리는 날 그대로', await A.p.evaluate(() => document.getElementById('lg-ddate').value), '2027-01-01');
    await A.p.evaluate(() => { const d = document.getElementById('lg-ddate'); d.value = '2026-12-29'; d.dispatchEvent(new Event('change')); document.getElementById('lg-fare').value = '200,000'; });
    A.p.__dlg.length = 0; await save(A.p);
    ck('내리는 날이 싣는 날보다 앞 → 저장 막음 · 알림', [A.p.__dlg.some((d) => /내리는 날이 싣는 날보다 앞/.test(d)), await A.p.evaluate(() => lgLive(lgAll()).length)].join(' '), 'true 0');
    await A.p.evaluate(() => { const a = document.getElementById('lg-date'); a.value = '2026-12-31'; a.dispatchEvent(new Event('change')); lgDdNext(); document.getElementById('lg-client').value = '바른로지스'; document.getElementById('lg-to').value = '미래식품'; document.getElementById('lg-vat').value = 'free'; document.getElementById('lg-fee').value = '20,000'; });
    await save(A.p);
    ck('저장 → date 12/31 · ddate 1/1', await A.p.evaluate(() => { const r = lgLive(lgAll())[0]; return r.date + '|' + r.ddate; }), '2026-12-31|2027-01-01');
    await A.p.evaluate(() => { _lgView.ym = '2027-01'; _lgView.by = 'date'; });
    let t = await wrapText(A.p);
    ck('1월 목록(일한 것)에 보임 · 「🚚 12/31 → 01/01」·「달이 넘어가요」', [/🚚 12\/31 → 01\/01/.test(t), /달이 넘어가요/.test(t)].join(' '), 'true true');
    await A.p.evaluate(() => { _lgView.ym = '2026-12'; });
    ck('12월 일한 것 목록엔 없음(내린 날 = 1월)', /이 달에 적은 건이 없어요/.test(await wrapText(A.p)), true);
    await A.p.evaluate(() => { const r = lgLive(lgAll())[0]; lgOpen(r.id); });
    ck('고치기 창 — 내리는 날 1/1(따라가지 않음)', await A.p.evaluate(() => [document.getElementById('lg-ddate').value, document.getElementById('lg-ddate').getAttribute('data-follow')].join('|')), '2027-01-01|');
    await A.p.evaluate(() => closeLedgerModal());
    /* 옛 건 — 칸 없음 = 싣는 날과 같음 */
    ck('옛 건(ddate 없음) = 싣는 날과 같음 · 내리는 날이 같으면 칸을 안 둠', await A.p.evaluate(() => { const o = { date: '2026-11-05' }; lgOpen(); document.getElementById('lg-fare').value = '50,000'; const r = lgRowFromModal(); closeLedgerModal(); return [lgDropDate(o), 'ddate' in r].join(' '); }), '2026-11-05 false');

    console.log('\n════ ⓑ 입금 줄 — 입금일 기준');
    const id = await A.p.evaluate(() => lgLive(lgAll())[0].id);
    await A.p.evaluate((id) => lgOpen(id), id);
    ck('받을 돈 180,000(면세 200,000 − 뗀 돈 20,000) · 받은 돈 0', await A.p.evaluate(() => document.getElementById('lg-pay-sum').textContent), '받을 돈 180,000원 · 받은 돈 0원 · 남은 돈 180,000원');
    await A.p.evaluate(() => { lgPayAdd(); });
    ck('입금 줄 더함 → 입금일 오늘(노랑 점선 · 처음 값)', await A.p.evaluate(() => { const d = document.getElementById('lg-pay-d-0'); return [d.value === todayStr(), getComputedStyle(d).borderTopStyle, /처음 값/.test(document.getElementById('lg-pays-box').textContent)].join(' '); }), 'true dashed true');
    await A.p.evaluate(() => { lgPayEd(0, 'date', '2027-01-15'); const a = document.getElementById('lg-pay-a-0'); a.value = '100,000'; a.dispatchEvent(new Event('input')); });
    await save(A.p); ck('고치기 확인 창', await okConfirm(A.p), true); await A.p.waitForTimeout(300);
    await A.p.evaluate((id) => lgOpen(id), id);
    await A.p.evaluate(() => { lgPayAll(); });
    ck('「다 받음」 → 남은 80,000 을 오늘 입금 줄로', await A.p.evaluate(() => { const L = window._lgPayEdit.filter((p) => !p.del); return L.map((p) => p.amt).join(','); }), '100000,80000');
    await A.p.evaluate(() => { lgPayEd(1, 'date', '2027-02-10'); });
    await save(A.p); await okConfirm(A.p); await A.p.waitForTimeout(300);
    ck('저장된 입금 줄 두 개 · 옛 앱용 recv 요약 = 받음', await A.p.evaluate((id) => { const r = lgAll()[id]; return r.pays.map((p) => p.date + ':' + p.amt).join(',') + ' | ' + r.recv.st; }, id), '2027-01-15:100000,2027-02-10:80000 | all');
    await A.p.evaluate(() => { _lgView.ym = '2027-01'; });
    t = await wrapText(A.p);
    ck('1월: 들어온 돈 100,000(1번) · 일한 금액 1건 운임 200,000 · 못 받은 돈 0', [/이번 달 들어온 돈 · 1번100,000원/.test(t), /이번 달 일한 금액 · 1건 · 운임 200,000원/.test(t), /못 받은 돈 0원/.test(t)].join(' '), 'true true true');
    await A.p.evaluate(() => { _lgView.ym = '2027-02'; });
    t = await wrapText(A.p);
    ck('2월: 들어온 돈 80,000 · 일한 금액 0건', [/이번 달 들어온 돈 · 1번80,000원/.test(t), /이번 달 일한 금액 · 0건/.test(t)].join(' '), 'true true');
    await A.p.evaluate(() => { _lgView.by = 'income'; });
    t = await wrapText(A.p);
    ck('2월 「들어온 돈」 목록 — 02/10 · 80,000 · 「일한 날 12/31 → 01/01」 · 다 받음', [/02\/10 · 1번 · 들어온 돈 80,000원/.test(t), /일한 날 12\/31 → 01\/01/.test(t), /다 받음/.test(t)].join(' '), 'true true true');
    await A.p.evaluate(() => { _lgView.ym = '2026-12'; _lgView.by = 'date'; });
    t = await wrapText(A.p);
    ck('12월(싣는 달): 들어온 돈 0 · 일한 금액 0건', [/이번 달 들어온 돈 · 0번0원/.test(t), /이번 달 일한 금액 · 0건/.test(t)].join(' '), 'true true');
    ck('세무 합계 — 1월 면세 200,000 · 12월 없음 · 2월 없음(내린 날 기준)', await A.p.evaluate(() => [JSON.stringify(lgTaxRows('2027-01').map((w) => w.part + ':' + w.amount)), lgTaxRows('2026-12').length, lgTaxRows('2027-02').length].join(' ')), '["free:200000","cost:20000"] 0 0');
    /* 넘치면 물음 */
    await A.p.evaluate((id) => { lgOpen(id); lgPayAdd(5000); }, id);
    A.p.__dlg.length = 0; A.p.__dlgAns = false; await save(A.p); A.p.__dlgAns = true;
    ck('받은 돈 합이 받을 돈보다 많으면 묻기 → 「아니오」 → 저장 0', [A.p.__dlg.some((d) => /받을 돈.*보다 많아요/.test(d)), await A.p.evaluate((id) => lgAll()[id].pays.filter((p) => !p.del).length, id)].join(' '), 'true 2');
    await A.p.evaluate(() => closeLedgerModal());
    /* 줄 지움 */
    await A.p.evaluate((id) => { lgOpen(id); lgPayDel(1); }, id);
    await save(A.p); await okConfirm(A.p); await A.p.waitForTimeout(300);
    ck('입금 줄 지움 → 받은 돈 100,000 · 지운 줄은 del 표시로 남음 · 못 받은 돈 80,000', await A.p.evaluate((id) => { const r = lgAll()[id]; return [lgRecvAmt(r), r.pays.filter((p) => p.del).length, lgOwed(r), r.recv.st].join(' '); }, id), '100000 1 80000 part');
    /* 옛 recv */
    ck('옛 recv 「일부 30,000 · 11/20」 → 한 줄 · 11월 들어온 돈 · 창에 한 줄', await A.p.evaluate(() => { const o = { id: 'old1', date: '2026-11-05', fare: 100000, vat: 'free', recv: { st: 'part', amt: 30000, date: '2026-11-20' }, at: 1 }; _lgRows['old1'] = o; const ins = lgPaysIn(lgLive(lgAll()), '2026-11-01', '2026-11-31'); lgOpen('old1'); const n = window._lgPayEdit.length; closeLedgerModal(); return [lgPays(o).length, lgPaysSum(ins), n].join(' '); }), '1 30000 1');
    ck('옛 recv 「받음 · 날짜 없음」 → 받을 돈 전부를 일한 날 달로', await A.p.evaluate(() => { const o = { id: 'old2', date: '2026-10-07', fare: 50000, vat: 'free', fee: 5000, recv: { st: 'all' }, at: 1 }; _lgRows['old2'] = o; const ins = lgPaysIn(lgLive(lgAll()), '2026-10-01', '2026-10-31'); return [lgPaysSum(ins), lgOwed(o)].join(' '); }), '45000 0');

    console.log('\n════ ⓓ 세무 창 · 엑셀 · 거래명세서 · 월말 정산');
    await A.p.evaluate(() => { _lgView.ym = '2027-01'; lgTaxImport(); });
    const ct = await confirmText(A.p);
    ck('세무 가져오기 창 — 「일이 끝난 날로 보는 것이 보통 · 세무사와 확인」 · 「달이 다른 건 1건」', [/세금은 돈 받은 날이 아니라 일이 끝난 날로 보는 것이 보통이에요/.test(ct), /세무사와 확인/.test(ct), /싣는 달과 내리는 달이 다른 건 1건/.test(ct)].join(' '), 'true true true');
    await okConfirm(A.p);
    ck('세무관리에 1월 면세 200,000 줄', await A.p.evaluate(() => { const d = loadTaxData()['2027_01']; return (d.income || []).filter((x) => x.source === 'ledger').map((x) => x.taxType + ':' + x.amount).join(','); }), '면세:200000');
    await A.p.evaluate(() => lgExcel());
    ck('엑셀 머리 「싣는 날 … 내리는 날」 · 그 건 내리는 날 2027-01-01 · 받은 날 1/15', await A.p.evaluate(() => { const ws = window.__xw.Sheets[window.__xw.SheetNames[0]]; return [ws.A1.v, ws.T1.v, ws.T2 && ws.T2.v, ws.O2 && ws.O2.v].join('|'); }), '싣는 날|내리는 날|2027-01-01|2027-01-15');
    await A.p.evaluate((id) => { _lgView.pick = {}; _lgView.pick[id] = 1; lgInvoiceGo(); }, id);
    ck('거래명세서 줄 — 규격 「12/31 → 01/01」', await A.p.evaluate(() => invoiceItems[0].spec), '12/31 → 01/01');
    await A.p.evaluate(() => { switchAdminTab('ledger'); });
    ck('월말 정산 받은 돈 = 입금 줄의 입금일 달(1월 100,000 · 2월 0)', await A.p.evaluate((id) => { const inv = { id: 'inv1', kind: 'sale', memberId: 2, memberName: '바른로지스', date: '2027-01-01', total: 200000, items: [] }; saveInvoicesList([inv]); const r = Object.assign({}, lgAll()[id], { inv: 'inv1' }); _lgRows[id] = r; const f = (ym) => { const d = buildSettlementData(ym); const row = (d.rows || d).find ? (d.rows || d).find((x) => x && (x.name === '바른로지스' || x[1] === '바른로지스')) : null; return row ? (row.paid != null ? row.paid : JSON.stringify(row).slice(0, 60)) : 'none'; }; return f('2027-01') + ' ' + f('2027-02'); }, id), '100000 0');
    ck('페이지 오류 0', A.p.__errs.length + (A.p.__errs.length ? ' ' + A.p.__errs.join(' | ') : ''), '0');
    await A.ctx.close();

    console.log('\n════ ⓒ 두 기기 — 입금 줄을 따로 더함');
    resetSrv();
    const P = await page(b, fileNew), Q = await page(b, fileNew); await asCargo(P.p); await asCargo(Q.p);
    await P.p.evaluate(async () => { await lgPut({ id: 'two1', date: '2026-12-20', to: '미래식품', fare: 300000, vat: 'free', recv: { st: 'none' }, pays: [] }); });
    await Q.p.evaluate(async () => { _lgLoaded = false; await lgPull(); });
    await P.p.evaluate(async () => { const r = Object.assign({}, lgAll()['two1']); r.pays = (r.pays || []).concat([{ id: 'pA', date: '2026-12-24', amt: 100000, at: Date.now() }]); await lgPut(r); });
    await Q.p.evaluate(async () => { const r = Object.assign({}, lgAll()['two1']); r.pays = (r.pays || []).concat([{ id: 'pB', date: '2026-12-27', amt: 50000, at: Date.now() }]); await lgPut(r); });
    await P.p.evaluate(async () => { await lgPull(); });
    ck('두 기기 각자 더한 입금 줄 → 서버·두 폰 모두 둘 다(150,000)', [await P.p.evaluate(() => lgRecvAmt(lgAll()['two1'])), await Q.p.evaluate(() => lgRecvAmt(lgAll()['two1'])), JSON.parse(SERVER['ledger_202612'].value).rows.two1.pays.filter((p) => !p.del).length].join(' '), '150000 150000 2');
    await P.p.evaluate(async () => { const r = Object.assign({}, lgAll()['two1']); r.pays = r.pays.map((p) => (p.id === 'pA' ? Object.assign({}, p, { del: 1, at: Date.now() }) : p)); await lgPut(r); });
    await Q.p.evaluate(async () => { const r = Object.assign({}, lgAll()['two1'], { memo: 'Q 가 메모 고침' }); await lgPut(r); });
    await P.p.evaluate(async () => { await lgPull(); }); await Q.p.evaluate(async () => { await lgPull(); });
    ck('P 가 지운 줄은 Q 가 다른 칸을 고쳐 올려도 되살아나지 않음 · Q 의 메모도 남음', [await P.p.evaluate(() => lgRecvAmt(lgAll()['two1'])), await Q.p.evaluate(() => lgRecvAmt(lgAll()['two1'])), await P.p.evaluate(() => lgAll()['two1'].memo)].join(' | '), '50000 | 50000 | Q 가 메모 고침');
    await P.ctx.close(); await Q.ctx.close();

    console.log('\n════ ⓔ 다른 업종 = v462 바이트');
    for (const biz of ['logistics', 'academy', 'public', 'delivery']) {
      const N = await page(b, fileNew, '?org=' + biz + '_demo'), O = await page(b, fileOld, '?org=' + biz + '_demo');
      const g = (X) => X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); return getOrderedAdminTabs().map((t) => t.id).join(',') + '|' + document.getElementById('admin-nav').innerHTML; });
      ck('  ' + biz + ' 탭 줄 = v462', (await g(N)) === (await g(O)), true);
      await N.ctx.close(); await O.ctx.close();
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
function resetSrv() { for (const k in SERVER) delete SERVER[k]; VER = {}; }
function todaySafe() { const d = new Date(Date.now() + 9 * 3600000); return d.toISOString().slice(0, 10); }
