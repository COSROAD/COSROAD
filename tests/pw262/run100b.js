/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드100-A2 ㉡(v469) 실제 크롬 — 셀프 신고 적는 칸(개인화물) (360px · 가짜 Firestore · 바깥 차단 · 실서버·국세청·발송 0)
   ① 세무관리 지출: 증빙 단추 한 번 · 1/11 처음 값 · 고친 값 · 항목(보험료·할부 이자 0 / 지입료·협회비·그 밖 고름) · 산 곳·사업자번호 · 기억
   ② 차·장비 산 것(판 날·판 금액) · ③ 유가보조금(매출에 안 섞음 · 부가세 화면 그대로) · ④ 차계부 증빙 · 옛 기록(증빙 칸 없음)
   ⑤ 장부 든 돈 증빙 · 미리 떼인 세금(받을 돈 · 세무 지출 제외) · ⑥ 영수증 사진(99-E 찍기·다듬기) · ⑦ 두 기기(줄 단위 얹기)
   ⑧ 물류·학원·공공 = v468(세무·차계부 화면) · 360px 그림 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN100B_OLD || require('../thisref.js').thisRef(468) || '87c8dd2';
const NEW_REF = process.env.COS_RUN100B_NEW || require('../thisref.js').thisRef(469) || '';
const fileNew = COS_ROOT + '/_run100b_new.html', fileOld = COS_ROOT + '/_run100b_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_RUN100B_SHOT || '';
async function page(b, file, when, q) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = []; p.__ans = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); if (d.type() === 'prompt') d.accept(p.__ans.length ? p.__ans.shift() : ''); else d.accept(); });
  if (when) await p.clock.install({ time: new Date(when) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file + (q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderTax === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function asOrg(p, biz) {
  await p.evaluate((biz) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz === 'cargo' ? 'logistics' : biz; window._userBizSub = biz === 'cargo' ? 'cargo' : ''; window._userOrgId = biz + '_t100b'; window._firstSyncOk = true;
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
    window.__toasts = []; window.showToast = function (m) { window.__toasts.push(String(m)); };
    window.__up = { n: 0 }; window.uploadDriveLogPhoto = function (d, cb) { window.__up.n++; cb('https://example.test/rc' + window.__up.n + '.jpg'); };
    members = [{ id: 3, name: '바른로지스', location: '인천 서구', lat: 37.5, lon: 126.6, on: true, days: ['월', '화', '수', '목', '금', '토', '일'], carId: 'car1' }];
    switchTab('admin');
  }, biz);
}
const taxOpen = (p) => p.evaluate(() => { switchAdminTab('tax'); taxTab = 'records'; taxViewYear2 = 2026; taxViewMonth2 = 12; taxSelDate = null; taxInputOpen = true; taxCalOpen = false; renderTax(); });
const lastExp = (p) => p.evaluate(() => { const d = loadTaxData()['2026_12'] || { expense: [] }; const r = d.expense[d.expense.length - 1]; return r ? JSON.stringify({ c: r.category, a: r.amount, ev: r.ev || null, asset: r.asset || null }) : '-'; });
const typeExp = (p, name, amt) => p.evaluate(([name, amt]) => { const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); document.getElementById('tax-name').value = name; document.getElementById('tax-amount').value = String(amt); }, [name, amt]);
const mkImg = (p, w, h) => p.evaluate(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#000'; x.font = '60px sans-serif'; x.fillText('영수증 33,000', 40, 120); return c.toDataURL('image/png'); }, [w, h]);

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 세무관리 지출 — 증빙 · 공급가액·부가세 · 항목');
    const X = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asOrg(X.p, 'cargo');
    await taxOpen(X.p);
    ck('개인화물 세무 입력: 수입이면 유가보조금 단추 · 지출이면 항목 여섯·증빙 다섯', await X.p.evaluate(() => { const a = document.getElementById('tax-cargo-inc').style.display !== 'none' && document.getElementById('tax-cargo-exp').style.display === 'none'; const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); return [a, document.getElementById('tax-cargo-exp').style.display !== 'none', document.querySelectorAll('[data-taxitem]').length, document.querySelectorAll('#ev-bar-tx [data-ev]').length].join(' '); }), 'true true 6 5');
    await typeExp(X.p, '통신비', '33,000'); await X.p.evaluate(() => { taxCargoItem('통신비'); evPick('tx', 'card'); addTaxRecordUnified(); });
    ck('통신비 33,000 · 카드 → 공급가액 30,000 · 부가세 3,000(1/11)', await lastExp(X.p), '{"c":"통신비","a":33000,"ev":{"k":"card","sup":30000,"vat":3000},"asset":null}');
    ck('다음 새 기록은 마지막 고른 증빙(카드)을 기억', await X.p.evaluate(() => { renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); return (document.querySelector('#ev-bar-tx [data-ev="card"]') || {}).textContent; }), '✓ 카드');
    await typeExp(X.p, '보험료', '1,200,000'); await X.p.evaluate(() => { taxCargoItem('보험료'); addTaxRecordUnified(); });
    ck('보험료 + 카드 → 부가세 없는 항목이라 0 · 공급가액 = 금액', await lastExp(X.p), '{"c":"보험료","a":1200000,"ev":{"k":"card","sup":1200000,"vat":0},"asset":null}');
    await typeExp(X.p, '그 밖', '22,000'); await X.p.evaluate(() => { taxCargoItem('그 밖'); addTaxRecordUnified(); });
    ck('「그 밖」 — 부가세 있음/없음 안 고르면 저장 안 함 · 알림', X.p.__dlg.slice(-1)[0] + ' / ' + JSON.parse(await lastExp(X.p)).c, '부가세가 있는 지출인지 골라 주세요(「부가세 있음」·「없음」) / 보험료');
    await X.p.evaluate(() => { evPickVy('tx', 'y'); evPick('tx', 'tax'); document.getElementById('ev-more-tx').open = true; const sh = document.getElementById('ev-shop-tx'); sh.value = '○○상사'; evField('tx', 'shop', sh); const bn = document.getElementById('ev-bno-tx'); bn.value = '123-45-67890'; evField('tx', 'bno', bn); addTaxRecordUnified(); });
    ck('그 밖 + 있음 + 세금계산서 → 1/11 · 산 곳 · 사업자번호(숫자만)', await lastExp(X.p), '{"c":"그 밖","a":22000,"ev":{"k":"tax","sup":20000,"vat":2000,"vy":"y","shop":"○○상사","bno":"1234567890"},"asset":null}');
    await typeExp(X.p, '지입료·협회비', '110,000'); await X.p.evaluate(() => { taxCargoItem('지입료·협회비'); evPickVy('tx', 'y'); evPick('tx', 'tax'); document.getElementById('ev-more-tx').open = true; const s = document.getElementById('ev-sup-tx'); s.value = '100,500'; const v = document.getElementById('ev-vat-tx'); v.value = '9,500'; evField('tx', 'sup', s); addTaxRecordUnified(); });
    ck('공급가액·부가세를 손으로 고치면 그 값(man)', await lastExp(X.p), '{"c":"지입료·협회비","a":110000,"ev":{"k":"tax","sup":100500,"vat":9500,"man":1,"vy":"y"},"asset":null}');
    await typeExp(X.p, '주차', '5,000'); await X.p.evaluate(() => { evPick('tx', 'simple'); addTaxRecordUnified(); });
    ck('간이영수증 → 부가세 0', await lastExp(X.p), '{"c":"주차","a":5000,"ev":{"k":"simple","sup":5000,"vat":0},"asset":null}');

    console.log('\n════ ② 차·장비 산 것 · ③ 유가보조금');
    await typeExp(X.p, '차·장비 산 것', '33,000,000'); await X.p.evaluate(() => { taxCargoItem('차·장비 산 것'); evPick('tx', 'tax'); addTaxRecordUnified(); });
    ck('차·장비 산 것 → 산 값 전체 한 줄 · 증빙 · 자산 표시(판 날 없음)', await lastExp(X.p), '{"c":"차·장비 산 것","a":33000000,"ev":{"k":"tax","sup":30000000,"vat":3000000},"asset":{}}');
    ck('차·장비 칸에 「할부 원금은 경비가 아니라 적지 않아요」 안내', await X.p.evaluate(() => { const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); taxCargoItem('차·장비 산 것'); document.getElementById('ev-more-tx').open = true; const a = document.getElementById('tax-asset-box'); return a.style.display !== 'none' && /할부 원금은 경비가 아니라 적지 않아요/.test(a.textContent); }), true);
    X.p.__ans.push('2027-06-30', '15,000,000');
    await X.p.evaluate(() => { const d = loadTaxData()['2026_12'].expense; taxAssetSell(d.length - 1); });
    ck('「판 것 적기」 → 판 날·판 금액', JSON.parse(await lastExp(X.p)).asset ? JSON.stringify(JSON.parse(await lastExp(X.p)).asset) : '-', '{"sellDate":"2027-06-30","sellAmt":15000000}');
    await X.p.evaluate(() => { renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'income'; updateTaxInputStyle(); taxCargoIncome('유가보조금'); document.getElementById('tax-amount').value = '450,000'; addTaxRecordUnified(); });
    ck('유가보조금 → taxType 「보조금」(과세·면세 아님) · 과세/면세 칸 숨김 · 안내', await X.p.evaluate(() => { const d = loadTaxData()['2026_12'].income; const r = d[d.length - 1]; return r.category + ' ' + r.taxType; }), '유가보조금 보조금');
    ck('부가세 화면 2기 과세 수입에 보조금 안 섞임(0)', await X.p.evaluate(() => { taxTab = 'tax'; renderTax(); return /과세 수입: 0원/.test(document.getElementById('admin-content').textContent.split('2기')[1] || ''); }), true);
    ck('목록 줄 꼬리: 🧾카드 · 🚚 차·장비 판 날 · 매출에 안 섞음', await X.p.evaluate(() => { taxTab = 'records'; renderTax(); const t = document.getElementById('admin-content').textContent; return [/🧾카드 · 부가세 3,000/.test(t), /🚚 차·장비 · 판 날 2027-06-30 15,000,000원/.test(t), /매출에 안 섞음/.test(t)].join(' '); }), 'true true true');
    if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await X.p.evaluate(() => { const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); taxCargoItem('그 밖'); evPick('tx', 'card'); document.getElementById('tax-type-select').scrollIntoView(); }); await X.p.screenshot({ path: SHOT + '/100A2_360_tax.png' }); }

    console.log('\n════ ⑥ 영수증 사진 — 99-E 찍기·다듬기');
    await X.p.evaluate(() => { renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); document.getElementById('tax-name').value = '세차'; document.getElementById('tax-amount').value = '11,000'; evPick('tx', 'card'); evPhoto('tx'); });
    ck('사진 창: 「영수증 사진」 · 카드번호 가림 한 줄 · 계기판 글 없음', await X.p.evaluate(() => { const t = document.getElementById('odoph-modal').textContent; return [/📷 영수증 사진/.test(t), /카드번호가 보이면 가리고/.test(t), /계기판/.test(t)].join(' '); }), 'true true false');
    const src = await mkImg(X.p, 1200, 1600); await X.p.evaluate((s) => odoPhLoad(s), src); await X.p.waitForFunction(() => _odoPh && _odoPh.stage === 'edit', {}, { timeout: 5000 });
    await X.p.evaluate(() => { odoPhRotate(); odoPhUse(); }); await X.p.waitForTimeout(150);
    ck('다듬기 → 올림 → 창 닫힘 · 「✓ 사진 있음」 · 아직 저장 전(기록 0)', await X.p.evaluate(() => [!document.getElementById('odoph-modal'), /사진 있음/.test(document.getElementById('ev-ph-tx').textContent), window.__up.n].join(' ')) + ' ' + (await lastExp(X.p)).indexOf('세차'), 'true true 1 -1');
    await X.p.evaluate(() => addTaxRecordUnified());
    ck('저장 → 그 지출 증빙에 사진 주소', await X.p.evaluate(() => { const d = loadTaxData()['2026_12'].expense; const r = d[d.length - 1]; return r.category + ' ' + (r.ev && r.ev.photo && r.ev.photo.url); }), '세차 https://example.test/rc1.jpg');
    ck('페이지 오류 0', X.p.__errs.length + ' ' + X.p.__errs.join(' | '), '0 ');
    await X.ctx.close();

    console.log('\n════ ④ 차계부 증빙 · 옛 기록');
    {
      const C = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asOrg(C.p, 'cargo');
      await C.p.evaluate(() => { const d = loadCarlog(); d.records.push({ id: 'old1', carId: 'car1', type: 'fuel', date: '2026-12-01', amount: 70000, liters: 40, item: '주유', by: 'admin' }); saveCarlog(d); openCarlog(); });
      ck('주유 칸에 증빙 단추(마지막 고른 것 없으면 안 고름)', await C.p.evaluate(() => [document.querySelectorAll('#ev-bar-cl [data-ev]').length, !!document.querySelector('#ev-bar-cl button[style*="#444CE7"]')].join(' ')), '5 false');
      await C.p.evaluate(() => { evPick('cl', 'card'); document.getElementById('cl-amount').value = '88,000'; document.getElementById('cl-liters').value = '50'; saveCarlogEntry(); });
      ck('주유 88,000 · 카드 → 기록 ev 부가세 8,000 · 줄에 「🧾카드」', await C.p.evaluate(() => { const r = loadCarlog().records.find((x) => x.amount === 88000); return JSON.stringify(r.ev) + ' ' + /🧾카드 · 부가세 8,000/.test(document.getElementById('carlog-modal').textContent); }), '{"k":"card","sup":80000,"vat":8000} true');
      ck('옛 기록(증빙 칸 없음) 고치기 → 안 고른 채 · 그대로 저장하면 칸 안 생김', await C.p.evaluate(() => { editCarlogEntry('old1'); const sel = !!document.querySelector('#ev-bar-cl button[style*="#444CE7"]'); saveCarlogEntry(); const r = loadCarlog().records.find((x) => x.id === 'old1'); return sel + ' ' + ('ev' in r); }), 'false false');
      if (SHOT) { await C.p.evaluate(() => { openCarlog(); evPick('cl', 'card'); document.getElementById('ev-bar-cl').scrollIntoView(); }); await C.p.screenshot({ path: SHOT + '/100A2_360_carlog.png' }); }
      await C.ctx.close();
    }

    console.log('\n════ ⑤ 장부 — 든 돈 증빙 · 미리 떼인 세금');
    {
      const L = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asOrg(L.p, 'cargo');
      await L.p.evaluate(() => { _lgLoaded = true; _lgRows = {}; switchAdminTab('ledger'); lgOpen('', { date: '2026-12-30', fare: 100000, vat: 'add', client: '바른로지스' }); document.getElementById('lg-toll').value = '3,300'; document.getElementById('lg-wht').value = '3,300'; evPick('lgc', 'card'); });
      const row = await L.p.evaluate(() => JSON.stringify((({ toll, wht, costEv }) => ({ toll, wht, costEv }))(lgRowFromModal())));
      ck('통행료 3,300 · 카드 → costEv 부가세 300 · 미리 떼인 세금 3,300', row, '{"toll":3300,"wht":3300,"costEv":{"k":"card","sup":3000,"vat":300}}');
      ck('받을 돈 = 110,000 − 떼인 세금 3,300 = 106,700 · 세무 지출 = 든 돈 3,300 만(세금 빼고)', await L.p.evaluate(async () => { const r = lgRowFromModal(); await lgPut(r); closeLedgerModal(); return lgOwed(lgAll()[r.id]) + ' ' + JSON.stringify(lgTaxRows('2026-12', true).filter((x) => x.kind === 'expense').map((x) => x.amount)); }), '106700 [3300]');
      ck('든 돈 0 이면 증빙 칸 안 생김 · 떼인 세금 0 이면 칸 안 생김(옛 건 모양)', await L.p.evaluate(() => { lgOpen('', { date: '2026-12-30', fare: 50000, vat: 'add' }); evPick('lgc', 'card'); const r = lgRowFromModal(); closeLedgerModal(); return ('costEv' in r) + ' ' + ('wht' in r); }), 'false false');
      if (SHOT) { await L.p.evaluate(() => { lgOpen('', { date: '2026-12-30', fare: 100000, vat: 'add' }); const dt = document.querySelector('#ledger-modal details'); dt.open = true; evPick('lgc', 'card'); document.getElementById('lg-wht').scrollIntoView(); }); await L.p.screenshot({ path: SHOT + '/100A2_360_ledger.png' }); }
      ck('페이지 오류 0', L.p.__errs.length + ' ' + L.p.__errs.join(' | '), '0 ');
      await L.ctx.close();
    }

    console.log('\n════ ⑦ 두 기기 — 같은 달 다른 지출(증빙 붙은 줄)');
    {
      const T = await page(b, fileNew); await asOrg(T.p, 'cargo');
      ck('A 기기 지출(카드 증빙) + B 기기 지출(계산서 증빙) → 줄 단위로 둘 다 · 증빙 그대로', await T.p.evaluate(() => {
        const base = { '2026_12': { income: [], expense: [] } };
        const a = { '2026_12': { income: [], expense: [{ id: 'ra', name: '통신비(카드)', amount: 33000, category: '통신비', date: '2026-12-10', ev: { k: 'card', sup: 30000, vat: 3000 } }] } };
        const server = { '2026_12': { income: [], expense: [{ id: 'rb', name: '그 밖(계좌이체)', amount: 22000, category: '그 밖', date: '2026-12-11', ev: { k: 'tax', sup: 20000, vat: 2000, vy: 'y' } }] } };
        const out = mapApply(server, mapDiff(base, a, 'tax'));
        return out['2026_12'].expense.map((r) => r.id + ':' + r.ev.k + ':' + r.ev.vat).sort().join(' ');
      }), 'ra:card:3000 rb:tax:2000');
      await T.ctx.close();
    }

    console.log('\n════ ⑧ 물류·학원·공공 = v468 (세무 화면·차계부)');
    for (const biz of ['logistics', 'academy', 'public']) {
      const g = async (file) => { const Z = await page(b, file, '2026-12-30T10:00:00+09:00', '?org=' + biz + '_demo'); const r = await Z.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); switchAdminTab('tax'); taxTab = 'records'; taxInputOpen = true; renderTax(); const s = document.getElementById('tax-type-select'); s.value = 'expense'; updateTaxInputStyle(); const tax = document.getElementById('admin-content').innerHTML; let cl = ''; try { openCarlog(); cl = document.getElementById('carlog-modal').innerHTML; setCarlogType('etc'); cl += document.getElementById('carlog-modal').innerHTML; } catch (e) { cl = 'x'; } return tax + '|' + cl; }); await Z.ctx.close(); return r; };
      ck('  ' + biz + ' 세무 입력(지출)·차계부(주유·기타) = v468', (await g(fileNew)) === (await g(fileOld)), true);
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
