/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드96-C(v456) 실제 크롬 — 운행 장부 고침 둘 · 먼저 옛 판(96-B 4d59b82 · v455)에서 **똑같이 재현** → 새 판에서 고쳐짐
   ① 느린 인터넷(서버 답 2.5초)에서 0.7초 사이로 「저장」 두 번 → 옛 판: 같은 건 둘 · ✅ 두 번 · 새 판: 한 건 · 창은 바로 닫힘(기기에 남김) · ✅ 한 번
      + 세 번 누름 · 꽉 찬 폰(서버를 기다림 · 10초 → 까닭 · 늦게 들어감 · 또 눌러도 한 건) · 저장 중 뒤로가기 · 끊김 → 이어짐 · 두 기기 · 운행 완료 뒤 T맵은 서버를 안 기다림
   ② 장부 「받음」 → 같은 거래처 다음 명세서 전잔액 → 옛 판: 받은 돈이 안 빠짐 · 새 판: 장부 건에서 읽음
      + 명세서 하나에 장부 건 여럿(일부 받음 · 면세/별도 섞임 · 뗀 돈) · 장부 건 지움 · 명세서 지움 · 장부에 없는 명세서 표시·「장부에 넣기」 · 숨은 수납에 안 쌓음
   ③ 물류 — 명세서 목록 화면·전잔액·수납 쌓기·안내 글 = 옛 판 바이트
   ★ 가짜 서버(낙관적 동시성 · 늦게 답하기) · 바깥 요청 차단 · 실서버·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN96C_OLD || require('../thisref.js').thisRef(455) || '4d59b82';
/* ★ 회차 기록 — 새 쪽도 이 회차 커밋(v456)에 고정 · 지금 판으로 재려면 COS_RUN96C_NEW=worktree */
const NEW_REF = process.env.COS_RUN96C_NEW || require('../thisref.js').thisRef(456) || '';
const fileNew = COS_ROOT + '/_run96c_new.html', fileOld = COS_ROOT + '/_run96c_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
let SERVER = {}, VER = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function page(b, file) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__alerts = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__alerts.push(d.message()); d.accept(); });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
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
    window._userBizType = a.biz; window._userBizSub = a.sub || ''; window._userOrgId = a.biz + '_t96c'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); cars = loadCars(); cars[0].plate = '80바1234'; courses = [];
    members = [{ id: 1, name: '김민준', days: [todayDay()], carId: 'car1', phone: '032-555-1000', on: true, location: '인천', lat: 37.40, lon: 126.72 },
               { id: 2, name: '이서연', days: [todayDay()], carId: 'car1', phone: '032-555-3000', on: true, location: '인천', lat: 37.38, lon: 126.66 }];
    const og = getFbOrgId(); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars));
    window.__online = true; window.__delay = 0; window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: function () { return { key: arguments[arguments.length - 1] }; },
      getDoc: async function (ref) { if (!window.__online) throw new Error('offline'); const r = JSON.parse(await window.__srvGet(ref.key)); return { exists: () => !!r.d, data: () => r.d }; },
      runTransaction: async function (db, fn) {
        if (!window.__online) throw new Error('offline');
        if (window.__delay) await new Promise((r) => setTimeout(r, window.__delay));   /* 느린 인터넷 — 서버 답이 늦게 옴 */
        for (let i = 0; i < 6; i++) { const sets = {}, seen = {};
          const tx = { get: async (ref) => { const r = JSON.parse(await window.__srvGet(ref.key)); seen[ref.key] = r.v; return { exists: () => !!r.d, data: () => r.d }; }, set: (ref, v) => { sets[ref.key] = v; } };
          const out = await fn(tx); if (await window.__srvCommit(sets, seen)) return out; }
        throw new Error('contention');
      }
    });
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.__toasts = []; window.showToast = function (t) { window.__toasts.push(String(t)); };
    _lgLoaded = true;
  }, { biz, sub });
}
const fillStorage = (p) => p.evaluate(() => { let i = 0; for (const sz of [2000000, 500000, 100000, 20000, 4000, 500, 50, 5]) { const blob = 'x'.repeat(sz); for (;;) { try { localStorage.setItem('__fill' + (i++), blob); } catch (e) { break; } } } return i; });
const YMK = () => 'ledger_' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7).replace('-', '');
const srvLive = () => { try { const rows = JSON.parse(SERVER[YMK()].value).rows; return Object.keys(rows).filter((k) => !rows[k].del).length; } catch (e) { return 0; } };
const openNew = (p, fare) => p.evaluate((f) => { lgOpen(); document.getElementById('lg-fare').value = f; document.getElementById('lg-client').value = '김민준'; }, fare);
const pressSave = (p) => p.evaluate(() => { const b = document.querySelector('#ledger-modal button[onclick="lgSaveModal()"]'); if (b) b.click(); return !!b; });
const state = (p) => p.evaluate(() => ({ rows: lgLive(lgAll()).length, modal: !!document.getElementById('ledger-modal'), ok: window.__toasts.filter((t) => /✅/.test(t)).length, wait: window.__toasts.filter((t) => /⏳/.test(t)).length, btn: (document.querySelector('#ledger-modal button[onclick="lgSaveModal()"]') || {}).textContent || '', note: ((document.getElementById('lg-wait-note') || {}).textContent || '') }));

(async () => {
  const b = await chromium.launch();
  try {
    for (const side of ['old', 'new']) {
      const file = side === 'old' ? fileOld : fileNew, tag = side === 'old' ? '(재현·옛 판) ' : '★ ', NEW = side === 'new';
      console.log('\n════ ' + (NEW ? '새 판 — 고침' : '옛 판 ' + OLD_REF.slice(0, 7) + ' — 똑같이 재현'));

      /* ① 느린 인터넷 · 두 번 누름 */
      SERVER = {}; VER = {};
      let X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
      await X.p.evaluate(() => { window.__delay = 2500; });
      await openNew(X.p, '100,000'); await pressSave(X.p); await sleep(700); const s07 = await state(X.p); await pressSave(X.p);
      await sleep(3500); let st = await state(X.p);
      await sleep(2600); st = await state(X.p);
      if (!NEW) ck(tag + '① 답 2.5초 · 0.7초 사이 두 번 → 같은 건 둘 · ✅ 두 번 · 0.7초엔 창 그대로', [st.rows, srvLive(), st.ok, s07.modal].join(' '), '2 2 2 true');
      else ck(tag + '① 답 2.5초 · 두 번 → 한 건(폰·서버) · ✅ 한 번 · 0.7초엔 창이 이미 닫힘', [st.rows, srvLive(), st.ok, s07.modal].join(' '), '1 1 1 false');
      if (NEW) {
        /* 세 번 — 창이 닫히기 전 같은 누름 안에서도(단추 막음) */
        await X.p.evaluate(() => { window.__toasts.length = 0; });
        await openNew(X.p, '70,000');
        const tri = await X.p.evaluate(() => { const b = document.querySelector('#ledger-modal button[onclick="lgSaveModal()"]'); b.click(); b.click(); b.click(); return lgLive(lgAll()).length; });
        await sleep(3000);
        ck(tag + '①-2 세 번 누름 → 한 건 더(2건) · 서버 2 · ✅ 한 번', [tri, (await state(X.p)).rows, srvLive(), (await state(X.p)).ok].join(' '), '2 2 2 1');
      }
      await X.ctx.close();

      /* ① 운행 완료 뒤 T맵 — 서버를 기다리나 */
      SERVER = {}; VER = {};
      X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
      const tm = await X.p.evaluate(async () => { window.__delay = 2500; window.__tmap = 0; lgOpen('', { to: '이서연', stop: { id: 2, date: todayStr() } }, function () { window.__tmap = Date.now(); }); document.getElementById('lg-fare').value = '90,000'; const t0 = Date.now(); document.querySelector('#ledger-modal button[onclick="lgSaveModal()"]').click(); const sync = window.__tmap ? 1 : 0; await new Promise((r) => setTimeout(r, 3000)); return [sync, window.__tmap ? (window.__tmap - t0 < 300 ? 'fast' : 'slow') : 'none'].join(' '); });
      ck(tag + '①-3 운행 완료 뒤 T맵 — ' + (NEW ? '누름 안에서 바로(서버 안 기다림)' : '서버 답(2.5초) 뒤에야'), tm, NEW ? '1 fast' : '0 slow');
      await X.ctx.close();

      if (NEW) {
        /* 꽉 찬 폰 + 느린 답 → 서버를 기다림 · 10초(시험은 1.5초) 뒤 까닭 · 또 눌러도 · 늦게 들어감 */
        SERVER = {}; VER = {};
        X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
        await fillStorage(X.p);
        await X.p.evaluate(() => { LG_SAVE_WAIT_MS = 1500; window.__delay = 4000; });
        await openNew(X.p, '100,000'); await pressSave(X.p); await sleep(400);
        const a1 = await state(X.p);
        await sleep(1500); const a2 = await state(X.p); await pressSave(X.p); await pressSave(X.p);
        await sleep(2800); const a3 = await state(X.p);
        ck(tag + '①-4 꽉 찬 폰 · 느린 답 — 창 그대로·「저장 중…」 → 1.5초 뒤 까닭 · 또 눌러도 · 늦게 들어감 → 한 건 · 닫힘 · ✅', [a1.modal, a1.btn, /가득 차/.test(a2.note), a2.btn, a3.rows, srvLive(), a3.modal, a3.ok].join('|'), 'true|저장 중…|true|서버 답을 기다리는 중…|1|1|false|1');
        /* 저장 중 뒤로가기 → 늦게 들어가면 ✅ */
        await X.p.evaluate(() => { window.__toasts.length = 0; });
        await openNew(X.p, '55,000'); await pressSave(X.p); await sleep(300);
        await X.p.evaluate(() => { history.back ? closeLedgerModal() : 0; });
        await sleep(4500); const a4 = await state(X.p);
        ck(tag + '①-5 저장 중 뒤로가기(창 닫음) → 늦게 들어감 · ✅ · 2건', [a4.modal, a4.rows, srvLive(), a4.ok].join(' '), 'false 2 2 1');
        await X.ctx.close();

        /* 끊김 → 이어짐 */
        SERVER = {}; VER = {};
        X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
        await X.p.evaluate(() => { window.__online = false; });
        await openNew(X.p, '30,000'); await pressSave(X.p); await pressSave(X.p); await sleep(400);
        const o1 = await state(X.p);
        await X.p.evaluate(async () => { window.__online = true; await lgFlush(); });
        ck(tag + '①-6 끊김 — 바로 닫힘 · ⏳ · 두 번 눌러도 1건 → 이어지면 서버 1', [o1.modal, o1.wait >= 1, o1.rows, srvLive()].join(' '), 'false true 1 1');
        await X.ctx.close();

        /* 두 기기 · 느린 답 · 저마다 두 번 */
        SERVER = {}; VER = {};
        const A = await page(b, file), B = await page(b, file); await boot(A.p, 'logistics', 'cargo'); await boot(B.p, 'logistics', 'cargo');
        for (const D of [A, B]) { await D.p.evaluate(() => { window.__delay = 1500; }); await openNew(D.p, '40,000'); }
        await Promise.all([pressSave(A.p), pressSave(B.p)]); await sleep(500); await Promise.all([pressSave(A.p), pressSave(B.p)]);
        await sleep(3500);
        ck(tag + '①-7 두 기기 · 느린 답 · 저마다 두 번 → 서버 2건', srvLive(), 2);
        await A.ctx.close(); await B.ctx.close();
      }

      /* ② 받음 → 다음 명세서 전잔액 */
      SERVER = {}; VER = {};
      X = await page(b, file); await boot(X.p, 'logistics', 'cargo');
      const r2 = await X.p.evaluate(async () => {
        const P0 = JSON.stringify(loadPayments());
        await lgPut({ id: 'k1', date: '2026-12-20', client: '김민준', memberId: 1, fare: 100000, vat: 'free', recv: { st: 'none' } });
        _lgView.pick = { k1: 1 }; lgInvoiceGo(); saveInvoice();
        await new Promise((r) => setTimeout(r, 300));
        const inv1 = loadInvoices()[0];
        await lgPut(Object.assign({}, lgAll().k1, { recv: { st: 'all', date: '2026-12-25' } }));
        switchAdminTab('invoice'); selectInvoiceMember(1); invoiceDate = '2026-12-27'; invoiceItems = [{ name: '두 번째', spec: '', unit: '건', qty: 1, price: 50000, taxType: 'free' }]; saveInvoice();
        await new Promise((r) => setTimeout(r, 300));
        const inv2 = loadInvoices().find((x) => x.id !== inv1.id);
        return { owed: lgOwed(lgAll().k1), prev: calcInvoiceBalance(inv2).prevBalance, coll1: invCollected(inv1), linked: lgAll().k1.inv === inv1.id, pay: JSON.stringify(loadPayments()) === P0, html: document.getElementById('admin-content').innerHTML };
      });
      if (!NEW) ck(tag + '② 장부 받음 → 둘째 명세서 전잔액 100,000(안 빠짐) · 숨은 수납에 쌓임', [r2.owed, r2.prev, r2.coll1, r2.pay].join(' '), '0 100000 0 false');
      else {
        ck(tag + '② 장부 받음 → 둘째 명세서 전잔액 0 · 첫 명세서 수금액 100,000 · 숨은 수납 그대로', [r2.owed, r2.prev, r2.coll1, r2.linked, r2.pay].join(' '), '0 0 100000 true true');
        ck(tag + '②-2 직접 쓴 둘째 명세서 → 「장부에 없는 명세서」 · 「장부에 넣기」 한 개씩', [(r2.html.match(/inv-noledger/g) || []).length, (r2.html.match(/lgFromInvoiceAsk/g) || []).length].join(' '), '1 1');
        const r2b = await X.p.evaluate(async () => {
          /* 명세서 하나에 장부 건 셋 — 별도(뗀 돈 10,000 · 일부 30,000) · 면세(안 받음) · 별도(받음) */
          await lgPut({ id: 'm1', date: '2026-12-21', client: '이서연', memberId: 2, fare: 100000, vat: 'add', fee: 10000, recv: { st: 'part', amt: 30000 } });
          await lgPut({ id: 'm2', date: '2026-12-21', client: '이서연', memberId: 2, fare: 50000, vat: 'free', recv: { st: 'none' } });
          await lgPut({ id: 'm3', date: '2026-12-22', client: '이서연', memberId: 2, fare: 20000, vat: 'add', wait: 2000, recv: { st: 'all' } });
          _lgView.pick = { m1: 1, m2: 1, m3: 1 }; lgInvoiceGo(); saveInvoice(); await new Promise((r) => setTimeout(r, 300));
          const iv = loadInvoices().find((x) => String(x.memberId) === '2');
          const cb = calcInvoiceBalance(iv); const a = [iv.total, invCollected(iv), invUnpaid(iv), netUnpaid([iv]).net, memberTotalUnpaid(2), cb.prevBalance + iv.total - cb.basePaid].join(',');   /* 끝 = 인쇄·영수증의 「이번 잔액 = 전잔액 + 합계 − 수금」 */
          await lgPut(Object.assign({}, lgAll().m2, { del: 1 }));   /* 장부 건 지움 */
          const bb = invUnpaid(iv);
          const nx = { id: 'inv_x', kind: 'sale', memberId: 2, date: '2026-12-29', createdAt: Date.now() + 9, items: [], total: 1000 };
          const prev = calcInvoiceBalance(nx).prevBalance;
          deleteInvoice(iv.id); confirmOk(); await new Promise((r) => setTimeout(r, 300));
          const c = [lgAll().m1.inv || '', calcInvoiceBalance(nx).prevBalance].join('/');
          return [a, bb, prev, c].join(' | ');
        });
        /* total 110,000+50,000+24,200 = 184,200 · 못 받은 돈 (110,000−10,000−30,000)+50,000+0 = 120,000 · 수금 = 184,200−120,000 = 64,200(받은 54,200 + 뗀 돈 10,000) · 인쇄 잔액 120,000 */
        ck(tag + '②-3 장부 건 셋(일부·면세·받음·뗀 돈) · 지움 · 명세서 지움', r2b, '184200,64200,120000,120000,120000,120000 | 70000 | 70000 | /0');
        const r2c = await X.p.evaluate(async () => {
          const iv2 = loadInvoices().find((x) => x.items && x.items[0] && x.items[0].name === '두 번째');
          const p1 = lgFromInvoice(iv2.id); const p2 = lgFromInvoice(iv2.id); await Promise.all([p1, p2]);
          const rows = lgInvRows(iv2);
          renderInvoice(); const h = document.getElementById('admin-content').innerHTML;
          return [rows.length, rows[0] && rows[0].fare, rows[0] && rows[0].vat, invUnpaid(iv2), /inv-noledger/.test(h)].join(' ');
        });
        ck(tag + '②-4 「장부에 넣기」(두 번 불러도 한 번) → 장부 건 1 · 면세 50,000 · 못 받은 돈 50,000 · 표시 사라짐', r2c, '1 50000 free 50000 false');
      }
      await X.ctx.close();

      /* ③ 물류 — 같은 자료로 화면·전잔액·수납·글 바이트 */
      X = await page(b, file); await boot(X.p, 'logistics', '');
      const r3 = await X.p.evaluate(async () => {
        const t = []; const sv = window.showConfirmModal; window.showConfirmModal = function (cb, title) { t.push(title); }; deleteInvoice('x'); window.showConfirmModal = sv;
        switchTab('admin'); switchAdminTab('invoice'); selectInvoiceMember(1); invoiceDate = '2026-12-20'; invoiceItems = [{ name: '쌀', spec: '', unit: '포', qty: 2, price: 30000, taxType: 'add' }]; saveInvoice();
        const a = loadInvoices()[0]; a.payments = [{ date: '2026-12-21', method: '현금', amount: 20000 }]; saveInvoicesList(loadInvoices().map((x) => (x.id === a.id ? a : x)));
        selectInvoiceMember(1); invoiceDate = '2026-12-27'; invoiceItems = [{ name: '보리', spec: '', unit: '포', qty: 1, price: 10000, taxType: 'free' }]; saveInvoice();
        const b2 = loadInvoices().find((x) => x.id !== a.id);
        startEditInvoice(b2.id); invoiceItems[0].price = 12000; saveInvoice();
        renderInvoice();
        const h = document.getElementById('admin-content').innerHTML.replace(/inv_\d+/g, 'inv_N');
        return JSON.stringify({ t: t[0], prev: calcInvoiceBalance(b2).prevBalance, coll: invCollected(a), un: invUnpaid(a), pay: Object.values(loadPayments()).map((x) => x.amount), h });
      });
      const r3s = r3 + '#' + X.p.__alerts.join('|');
      if (!NEW) global.__R3OLD = r3s;
      else {
        const o = JSON.parse(r3);
        ck('★ ③ 물류 명세서 — 목록 화면·전잔액·수금·수납 쌓기·글 = 옛 판 바이트', r3s === global.__R3OLD, true);
        ck('  (물류 전잔액 46,000 · 수납 청구 78,000 · 장부 표시 0)', [o.prev, o.pay.join(','), /inv-noledger|lgFromInvoiceAsk/.test(o.h)].join(' '), '46000 78000 false');
      }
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
