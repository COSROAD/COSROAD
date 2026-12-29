/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드96-B(v455) 실제 크롬 — 운행 장부 올리기 전 고침 다섯 · 먼저 옛 판(96-A 덧붙임 01e607f · v454)에서 **똑같이 재현** → 새 판에서 고쳐짐
   ① 폰 저장 칸이 꽉 참 → 옛 판: 「✅」인데 서버·대기열·사본 0 · 새 판: 메모리 대기열로 서버에 올라감 · 꽉 참 + 끊김 = 「저장하지 못했어요」 + 창 그대로 + 목록 0
   ② 장부 → 명세서 → 떠남 → 다른 거래처 명세서 저장 → 옛 판: 장부 건에 남의 명세서 · 새 판: 이음 0(같은 거래처면 이음)
   ③ 명세서 지움 → 옛 판: 장부 건 잠긴 채 · 새 판: 이음 풀림 · 다른 기기에서 지운 명세서(없는 id)도 고를 수 있음 · 첫 동기화 전에는 안 풂
   ④ 그 달 문서가 깨짐 → 옛 판: 새 건 하나만 남기고 덮어씀 · 새 판: 안 씀 · 대기열에 남김 · 띠 · 목록 문서(ledgerIdx)도 같게
   ⑤ 대기료 → 옛 판: 든 돈 · 새 판: 더 받는 돈(받을 총액에 · 부가세 같게) · 엑셀 칸 · 명세서 줄
   ⑥ 물류 명세서 저장·삭제 안내 글 = 옛 판 바이트 · 개인화물은 수납 글 0
   ★ 가짜 서버(낙관적 동시성) · 바깥 요청 차단 · 실서버·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN96B_OLD || require('../thisref.js').thisRef(454) || '01e607f';
const fileNew = COS_ROOT + '/_run96b_new.html', fileOld = COS_ROOT + '/_run96b_old.html';
/* ★ 회차 기록 — 새 쪽도 이 회차 커밋(v455)에 고정 · 지금 판으로 재려면 COS_RUN96B_NEW=worktree */
const NEW_REF = process.env.COS_RUN96B_NEW || require('../thisref.js').thisRef(455) || '';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
let SERVER = {}, VER = {};
async function page(b, file) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__alerts = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__alerts.push(d.message()); d.accept(); });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.exposeFunction('__srvGet', (k) => JSON.stringify({ d: SERVER[k] || null, v: VER[k] || 0 }));
  await p.exposeFunction('__srvCommit', (sets, seen) => { for (const k in seen) if ((VER[k] || 0) !== seen[k]) return false; for (const k in sets) { SERVER[k] = sets[k]; VER[k] = (VER[k] || 0) + 1; } return true; });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof lgPut === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function boot(p, biz, sub) {
  await p.evaluate((a) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = a.biz; window._userBizSub = a.sub || ''; window._userOrgId = a.biz + '_t96b'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); cars = loadCars(); cars[0].plate = '80바1234'; courses = [];
    members = [{ id: 1, name: '김민준', days: [todayDay()], carId: 'car1', phone: '032-555-1000', on: true, location: '인천', lat: 37.40, lon: 126.72 },
               { id: 2, name: '이서연', days: [todayDay()], carId: 'car1', phone: '032-555-3000', on: true, location: '인천', lat: 37.38, lon: 126.66 }];
    const og = getFbOrgId(); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars));
    window.__online = true; window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: function () { return { key: arguments[arguments.length - 1] }; },
      getDoc: async function (ref) { if (!window.__online) throw new Error('offline'); const r = JSON.parse(await window.__srvGet(ref.key)); return { exists: () => !!r.d, data: () => r.d }; },
      runTransaction: async function (db, fn) {
        if (!window.__online) throw new Error('offline');
        for (let i = 0; i < 6; i++) { const sets = {}, seen = {};
          const tx = { get: async (ref) => { const r = JSON.parse(await window.__srvGet(ref.key)); seen[ref.key] = r.v; return { exists: () => !!r.d, data: () => r.d }; }, set: (ref, v) => { sets[ref.key] = v; } };
          const out = await fn(tx); if (await window.__srvCommit(sets, seen)) return out; }
        throw new Error('contention');
      }
    });
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.__toasts = []; window.showToast = function (t) { window.__toasts.push(String(t)); };
    window.__xw = null; if (window.XLSX) XLSX.writeFile = function (wb) { window.__xw = wb; };
  }, { biz, sub });
}
/* 폰 저장 칸을 꽉 채운다(큰 조각 → 작은 조각) */
const fillStorage = (p) => p.evaluate(() => { let i = 0; for (const sz of [2000000, 500000, 100000, 20000, 4000, 500, 50, 5]) { const blob = 'x'.repeat(sz); for (;;) { try { localStorage.setItem('__fill' + (i++), blob); } catch (e) { break; } } } return i; });
const YMK = () => 'ledger_' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7).replace('-', '');
const srvRows = (k) => { try { return Object.keys(JSON.parse(SERVER[k].value).rows); } catch (e) { return null; } };

(async () => {
  const b = await chromium.launch();
  try {
    for (const side of ['old', 'new']) {
      const file = side === 'old' ? fileOld : fileNew, tag = side === 'old' ? '(재현·옛 판) ' : '★ ';
      console.log('\n════ ' + (side === 'old' ? '옛 판 ' + OLD_REF.slice(0, 7) + ' — 똑같이 재현' : '새 판 — 고침'));

      /* ① 꽉 찬 폰 */
      SERVER = {}; VER = {};
      let X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
      await fillStorage(X.p);
      const r1 = await X.p.evaluate(async () => { lgOpen(); document.getElementById('lg-fare').value = '100,000'; lgSaveModal(); await new Promise((r) => setTimeout(r, 400)); return { modal: !!document.getElementById('ledger-modal'), toast: window.__toasts.join('|'), q: localStorage.getItem(lgQKey()), copy: localStorage.getItem(lgKey()) }; });
      const onSrv = (srvRows(YMK()) || []).length;
      if (side === 'old') ck(tag + '① 꽉 찬 폰 — 「✅」인데 서버 0 · 대기열 0 · 사본 0', [/✅/.test(r1.toast), onSrv, !!r1.q, !!r1.copy].join(' '), 'true 0 false false');
      else ck(tag + '① 꽉 찬 폰 — 메모리 대기열로 서버에 1건 · 「✅」 · 창 닫힘', [onSrv, /✅/.test(r1.toast), r1.modal].join(' '), '1 true false');
      if (side === 'new') {
        const r1b = await X.p.evaluate(async () => { window.__online = false; window.__toasts.length = 0; const n0 = lgLive(lgAll()).length; lgOpen(); document.getElementById('lg-fare').value = '7,000'; lgSaveModal(); await new Promise((r) => setTimeout(r, 400)); return { modal: !!document.getElementById('ledger-modal'), n: lgLive(lgAll()).length - n0, q: Object.keys(lgQueue()).length, toast: window.__toasts.join('|') }; });
        ck(tag + '①-2 꽉 찬 폰 + 끊김 — 「저장하지 못했어요」 · 창 그대로 · 목록 0 · 대기열 0', [/저장하지 못했어요/.test(X.p.__alerts.join('|')), r1b.modal, r1b.n, r1b.q, /✅|⏳/.test(r1b.toast)].join(' '), 'true true 0 0 false');
        const r1c = await X.p.evaluate(async () => { window.__online = true; lgSaveModal(); await new Promise((r) => setTimeout(r, 400)); return [!!document.getElementById('ledger-modal'), window.__toasts.join('|')].join(' '); });
        ck(tag + '①-3 이어진 뒤 같은 창에서 다시 「저장」 → 올라감', /^false .*✅/.test(r1c) && (srvRows(YMK()) || []).length === 2, true);
      }
      await X.ctx.close();

      /* ② 떠났다 다른 거래처 명세서 */
      SERVER = {}; VER = {};
      X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
      const r2 = await X.p.evaluate(async () => {
        await lgPut({ id: 'k1', date: todayStr(), client: '김민준', fare: 50000, vat: 'add' });
        _lgView.pick = { k1: 1 }; lgInvoiceGo();
        switchAdminTab('members'); switchAdminTab('invoice');
        selectInvoiceMember(2); invoiceItems = [{ name: '이서연 물건', spec: '', unit: '건', qty: 1, price: 9000, taxType: 'add' }]; saveInvoice();
        await new Promise((r) => setTimeout(r, 300));
        const inv = loadInvoices()[0];
        return { linked: lgAll().k1.inv || '', invMember: inv && inv.memberId };
      });
      if (side === 'old') ck(tag + '② 떠났다가 이서연 명세서 저장 → 김민준 장부 건에 이서연 명세서', [!!r2.linked, r2.invMember].join(' '), 'true 2');
      else ck(tag + '② 떠났다가 이서연 명세서 저장 → 장부 이음 0', [!!r2.linked, r2.invMember].join(' '), 'false 2');
      if (side === 'new') {
        const r2b = await X.p.evaluate(async () => { _lgView.pick = { k1: 1 }; lgInvoiceGo(); selectInvoiceMember(2); saveInvoice(); await new Promise((r) => setTimeout(r, 300)); const a = !!lgAll().k1.inv; _lgView.pick = { k1: 1 }; lgInvoiceGo(); saveInvoice(); await new Promise((r) => setTimeout(r, 300)); return [a, lgAll().k1.inv === loadInvoices()[0].id].join(' '); });
        ck(tag + '②-2 거래처를 바꾸면 이음 0 · 같은 거래처 그대로 저장하면 이음', r2b, 'false true');
        /* ③ 지우면 풀림 */
        const r3 = await X.p.evaluate(async () => { const id = lgAll().k1.inv; deleteInvoice(id); confirmOk(); await new Promise((r) => setTimeout(r, 300)); switchAdminTab('ledger'); _lgLoaded = true; renderLedger(); const c = document.querySelector('.lg-pick[data-id="k1"]'); return [lgAll().k1.inv || '', c && c.disabled].join('|'); });
        ck(tag + '③ 명세서 지움 → 장부 이음 풀림 · 다시 고를 수 있음', r3, '|false');
        const r3b = await X.p.evaluate(async () => { await lgPut(Object.assign({}, lgAll().k1, { inv: 'inv_gone' })); renderLedger(); const a = document.querySelector('.lg-pick[data-id="k1"]').disabled; window._firstSyncOk = false; renderLedger(); const bb = document.querySelector('.lg-pick[data-id="k1"]').disabled; window._firstSyncOk = true; return [a, bb].join(' '); });
        ck(tag + '③-2 다른 기기에서 지운 명세서(없는 id) → 고를 수 있음 · 첫 동기화 전에는 안 풂', r3b, 'false true');
        const r3c = await X.p.evaluate(() => { const t = []; const sv = window.showConfirmModal; window.showConfirmModal = function (cb, title) { t.push(title); }; deleteInvoice('x'); window.showConfirmModal = sv; return t[0]; });
        ck(tag + '③-3 개인화물 명세서 지우기 글에 「수납」 0', /수납/.test(r3c), false);
      } else {
        const r3o = await X.p.evaluate(async () => { const id = loadInvoices()[0].id; await lgPut(Object.assign({}, lgAll().k1, { inv: id })); deleteInvoice(id); confirmOk(); await new Promise((r) => setTimeout(r, 300)); switchAdminTab('ledger'); _lgLoaded = true; renderLedger(); const c = document.querySelector('.lg-pick[data-id="k1"]'); return [!!lgAll().k1.inv, c && c.disabled].join(' '); });
        ck(tag + '③ 명세서 지움 → 장부 건 잠긴 채', r3o, 'true true');
      }
      await X.ctx.close();

      /* ④ 깨진 달 문서 */
      SERVER = {}; VER = {};
      X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
      const BROKEN = '{"v":1,"rows":{"a1":{"id":"a1","date":"2026-12-01","fare":1}'; SERVER[YMK()] = { value: BROKEN };   /* 끝이 잘린 글 */
      await X.p.evaluate(async () => { await lgPut({ id: 'n1', date: todayStr(), fare: 3000, vat: 'add' }); });
      const raw = (SERVER[YMK()] || {}).value || '';
      if (side === 'old') ck(tag + '④ 깨진 그 달 문서 → 새 건 하나로 덮어씀(옛 글 사라짐)', [srvRows(YMK()) && srvRows(YMK()).join(','), /a1/.test(raw)].join(' '), 'n1 false');
      else {
        const r4 = await X.p.evaluate(() => { _lgLoaded = true; switchTab('admin'); switchAdminTab('ledger'); renderLedger(); return [Object.keys(lgQueue()).join(','), !!document.getElementById('lg-corrupt')].join(' '); });
        ck(tag + '④ 깨진 그 달 문서 → 안 씀(글 그대로) · 대기열에 남김 · 띠', [raw === BROKEN, r4].join(' '), 'true n1 true');
        SERVER = {}; VER = {}; SERVER.ledgerIdx = { value: 'not json' };
        await X.p.evaluate(async () => { await lgPut({ id: 'n2', date: todayStr(), fare: 1000, vat: 'add' }); });
        ck(tag + '④-2 목록 문서(ledgerIdx)가 깨짐 → 그 달 문서도 안 씀', [!!SERVER[YMK()], SERVER.ledgerIdx.value].join(' '), 'false not json');
      }
      await X.ctx.close();

      /* ⑤ 대기료 */
      X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
      const r5 = await X.p.evaluate(() => { const r = { fare: 100000, vat: 'add', wait: 10000, toll: 3000 }; return [lgGross(r), lgSpent(r), lgLeft(r)].join(','); });
      if (side === 'old') ck(tag + '⑤ 대기 10,000 = 든 돈(받을 총액 110,000 · 든 돈 13,000)', r5, '110000,13000,97000');
      else {
        ck(tag + '⑤ 대기료 = 더 받는 돈(받을 총액 (100,000+10,000)×1.1 = 121,000 · 든 돈 3,000)', r5, '121000,3000,118000');
        const r5b = await X.p.evaluate(async () => {
          lgOpen(); const lab = document.getElementById('ledger-modal').textContent; document.getElementById('lg-fare').value = '100,000'; document.getElementById('lg-wait').value = '10,000'; document.getElementById('lg-hand').value = '5,000'; document.getElementById('lg-client').value = '김민준'; lgSaveModal(); await new Promise((r) => setTimeout(r, 300));
          const id = Object.keys(lgAll()).find((k) => lgAll()[k].hand === 5000); const row = lgAll()[id];
          _lgView.ym = todayStr().slice(0, 7); lgExcel(); const ws = window.__xw.Sheets[window.__xw.SheetNames[0]];
          _lgView.pick = {}; _lgView.pick[id] = 1; lgInvoiceGo();
          return [/더 받는 돈/.test(lab) && /대기료/.test(lab) && /수작업비/.test(lab), row.wait, lgGross(row), ws.H1.v, ws.H2.v, ws.J2.v, ws.H3.f, ws.N3.f, invoiceItems.map((x) => x.name + ':' + x.price + ':' + x.taxType).join('/')].join('|');
        });
        ck(tag + '⑤-2 창 칸 · 저장 · 엑셀 「더 받는 돈」(H)·받을 총액(J)·합계 수식 · 명세서 줄', r5b, 'true|10000|126500|더 받는 돈|15000|126500|SUM(H2:H2)|SUM(N2:N2)|운송:100000:add/대기료:10000:add/수작업비:5000:add');
      }
      await X.ctx.close();

      /* ⑦ 두 기기 — 한쪽 폰은 꽉 참 · 둘이 같은 달에 같이 적음 → 둘 다 남음 · 깨진 문서는 둘 다 안 씀 */
      if (side === 'new') {
        SERVER = {}; VER = {};
        const A = await page(b, file), B = await page(b, file); await boot(A.p, 'logistics', 'cargo'); await boot(B.p, 'logistics', 'cargo');
        await fillStorage(A.p);
        await Promise.all([A.p.evaluate(() => lgPut({ id: 'da', date: todayStr(), fare: 1000, vat: 'add' })), B.p.evaluate(() => lgPut({ id: 'db', date: todayStr(), fare: 2000, vat: 'add', wait: 500 }))]);
        const both = (srvRows(YMK()) || []).sort().join(',');
        const seen = await A.p.evaluate(async () => { await lgPull(); return Object.keys(lgAll()).filter((k) => !lgAll()[k].del).sort().join(','); });
        ck(tag + '⑦ 두 기기(한쪽 꽉 참) 같은 달 같이 적음 → 서버 둘 다 · 꽉 찬 폰도 둘 다 봄', both + ' / ' + seen, 'da,db / da,db');
        await A.ctx.close(); await B.ctx.close();
      }
      /* ⑥ 물류 명세서 저장·삭제 글 */
      X = await page(b, file); await boot(X.p, 'logistics', '');
      const r6 = await X.p.evaluate(async () => { const t = []; const sv = window.showConfirmModal; window.showConfirmModal = function (cb, title) { t.push(title); }; deleteInvoice('x'); window.showConfirmModal = sv; switchTab('admin'); switchAdminTab('invoice'); selectInvoiceMember(1); invoiceItems = [{ name: '쌀', spec: '', unit: '포', qty: 2, price: 30000, taxType: 'add' }]; saveInvoice(); return t[0]; });
      X.__r6 = r6 + '#' + X.p.__alerts.join('|');
      if (side === 'old') global.__R6OLD = X.__r6; else ck('★ ⑥ 물류 명세서 저장·지우기 글 = 옛 판 바이트(「수납」 그대로)', [X.__r6 === global.__R6OLD, /수납/.test(X.__r6)].join(' '), 'true true');
      ck('  ' + side + ' 오류 0', X.p.__errs.join(' / '), '');
      await X.ctx.close();
    }
  } finally {
    await b.close();
    try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {}
  }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
