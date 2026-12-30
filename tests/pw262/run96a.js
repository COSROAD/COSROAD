/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드96-A(v453) 실제 크롬 — 개인화물 운행 장부 (360px · 가짜 Firestore(트랜잭션) · 바깥 요청 차단 · 실서버·발송 0)
   ⓐ 탭 아홉(운행 장부 둘째) · 다른 업종 탭 줄 = 97-A 판 바이트
   ⓑ 한 건 적기(날짜·운임만) → 오늘/이번 달 합계 · 「더 적기」 · 고치기·지우기 확인 창 · 지난 건 그대로 · 자주 쓰는 구간
   ⓒ 받을 날 지남 띠 · 맡긴 곳별 못 받은 돈 · 차계부 빼기 켬/끔(남은 돈) · 설정 저장해도 켬 그대로
   ⓓ 세무로 — 두 번 눌러도 한 줄 · 고친 뒤 「달라졌어요」 확인 · 엑셀 합계 수식
   ⓔ 고른 건 → 거래명세서(줄 채움) → 저장하면 그 건 🧾(다시 못 고름)
   ⓕ 운행 탭 납품완료 → 「운임 적기」(그 곳) → 「나중에」 닫으면 T맵 · 「운임 안 적은 완료」 셈
   ⓖ 끊긴 곳에서 적기 → 대기 띠 → 이어지면 올라감 · 두 기기(같은 서버)에서 따로 적기 → 둘 다 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN96A_OLD || require('../thisref.js').thisRef(452) || 'eb10861';
const fileNew = COS_ROOT + '/_run96a_new.html', fileOld = COS_ROOT + '/_run96a_old.html';
/* ★ 99-B: 새 쪽도 고정 — 99-B 가 첫 화면 숫자·받은 돈 칸을 바꿨다 · 뒤 회차(96-B·97-B)가 더한 칸까지 재므로 마지막으로 통과한 v462(dae35a6) · 지금 판은 COS_RUN96A_NEW=worktree */
const NEW_REF = process.env.COS_RUN96A_NEW || require('../thisref.js').thisRef(462) || 'dae35a6';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_RUN96A_SHOT || '';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const SERVER = {};   /* 두 기기가 같이 쓰는 가짜 서버(문서 이름 → {value}) */
let VER = {};
async function page(b, file, q) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', geolocation: { latitude: 37.5, longitude: 126.72, accuracy: 20 }, permissions: ['geolocation'] });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => d.accept());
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
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t96a'; window._firstSyncOk = true;
    currentMode = 'admin';
    if (!keep) { try { localStorage.clear(); } catch (e) {} }
    orgSettings = loadOrgSettings(); cars = loadCars(); cars[0].plate = '80바1234'; courses = [];
    const D = todayDay();
    members = [{ id: 1, name: '바른로지스', days: [D], carId: 'car1', phone: '032-555-1000', on: true, location: '인천 남동구', lat: 37.40, lon: 126.72 },
               { id: 2, name: '미래식품', days: [D], carId: 'car1', phone: '032-555-3000', on: true, location: '인천 연수구', lat: 37.38, lon: 126.66 }];
    const og = getFbOrgId(); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars));
    window.__online = true;
    window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: function () { return { key: arguments[arguments.length - 1] }; },
      getDoc: async function (ref) { if (!window.__online) throw new Error('offline'); const r = JSON.parse(await window.__srvGet(ref.key)); return { exists: () => !!r.d, data: () => r.d }; },
      runTransaction: async function (db, fn) {
        if (!window.__online) throw new Error('offline');
        for (let i = 0; i < 6; i++) {
          const sets = {}, seen = {};
          const tx = { get: async (ref) => { const r = JSON.parse(await window.__srvGet(ref.key)); seen[ref.key] = r.v; return { exists: () => !!r.d, data: () => r.d }; }, set: (ref, v) => { sets[ref.key] = v; } };
          const out = await fn(tx);
          if (await window.__srvCommit(sets, seen)) return out;
        }
        throw new Error('contention');
      }
    });
    window.saveCarState = function () { return Promise.resolve(true); };
    window.saveToFirebase = function () { return Promise.resolve(true); };
    window.saveMapKey = function () { return Promise.resolve(true); };
    window.saveListKey = function () { return Promise.resolve(true); };
    window.__tm = []; window.tmapAfterDone = function () { window.__tm.push(1); };
    window.__toasts = []; const st = window.showToast; window.showToast = function (t, o) { window.__toasts.push(String(t)); };
    window.__xw = null; window.XLSX && (XLSX.writeFile = function (wb) { window.__xw = wb; });
    currentCarId = 'car1'; currentDay = D;
  }, !!keep);
}
const ledgerText = (p) => p.evaluate(() => (document.getElementById('ledger-wrap') || {}).textContent || '');
const openLedger = (p) => p.evaluate(async () => { switchTab('admin'); _lgLoaded = false; switchAdminTab('ledger'); for (let i = 0; i < 40 && !_lgLoaded; i++) await new Promise((r) => setTimeout(r, 50)); renderLedger(); });
async function fillSave(p, o) {
  await p.evaluate((o) => { for (const k in o) { const e = document.getElementById('lg-' + k); if (e) e.value = o[k]; } }, o);
  await p.evaluate(() => lgSaveModal());
  await p.waitForTimeout(250);
}
const okConfirm = (p) => p.evaluate(() => { const m = document.getElementById('confirm-modal'); const shown = m && m.style.display === 'flex'; if (shown) confirmOk(); return shown; });

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⓐ 탭');
    const X = await page(b, fileNew, ''); await asCargo(X.p);
    ck('개인화물 탭 아홉 · 운행 장부 둘째', await X.p.evaluate(() => getOrderedAdminTabs().map((t) => adminTabLabel(t)).join(',')), '현황,운행 장부,거래처관리,차량관리,거래명세서,세무관리,파트너,이용안내,설정');
    for (const biz of ['logistics', 'academy', 'public', 'delivery']) {
      const N = await page(b, fileNew, '?org=' + biz + '_demo'), O = await page(b, fileOld, '?org=' + biz + '_demo');
      const g = (P) => P.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); return getOrderedAdminTabs().map((t) => t.id).join(',') + '|' + document.getElementById('admin-nav').innerHTML; });
      ck('  ' + biz + ' 탭 줄 = 97-A 판(바이트) · 장부 없음', [(await g(N)) === (await g(O)), /ledger/.test(await g(N))].join(' '), 'true false');
      await N.ctx.close(); await O.ctx.close();
    }

    console.log('\n════ ⓑ 한 건 적기');
    await openLedger(X.p);
    ck('빈 장부 안내', /이 달에 적은 건이 없어요/.test(await ledgerText(X.p)), true);
    await X.p.evaluate(() => lgOpen());
    ck('창: 날짜 오늘 · 「더 적기」 접힘', await X.p.evaluate(() => [document.getElementById('lg-date').value === todayStr(), !document.querySelector('#ledger-modal details').open].join(' ')), 'true true');
    await X.p.evaluate(() => lgSaveModal());
    ck('운임 없이 저장 → 막음', await X.p.evaluate(() => !!document.getElementById('ledger-modal')), true);
    await fillSave(X.p, { fare: '180,000', client: '바른로지스', from: '서해물산', to: '미래식품', fee: '18,000', toll: '3,200', due: '2026-01-01' });
    let t = await ledgerText(X.p);
    ck('오늘 1건 · 운임 198,000(별도) · 뗀 돈 18,000 · 든 돈 3,200 · 남은 돈 176,800', [/오늘 · 1건/.test(t), /운임 198,000원/.test(t), /뗀 돈 18,000원/.test(t), /든 돈 3,200원/.test(t), /남은 돈 176,800원/.test(t)].join(' '), 'true true true true true');
    ck('받을 날 지남 띠(받을 날 2026-01-01)', /받을 날 지난 것 1건/.test(t), true);
    if (SHOT) await X.p.screenshot({ path: SHOT + '/96A_장부.png' });
    const id1 = await X.p.evaluate(() => Object.keys(lgAll())[0]);
    await X.p.evaluate((id) => lgOpen(id), id1);
    await X.p.evaluate(() => { document.getElementById('lg-rst').value = 'part'; document.getElementById('lg-ramt').value = '50,000'; });
    await X.p.evaluate(() => lgSaveModal());
    ck('고치기 → 확인 창', await okConfirm(X.p), true);
    await X.p.waitForTimeout(250);
    await X.p.evaluate(() => { _lgView.by = 'client'; renderLedger(); });
    t = await ledgerText(X.p);
    ck('맡긴 곳별 — 못 받은 돈 = 198,000 − 18,000 − 50,000 = 130,000', /못 받은 돈 130,000원/.test(t), true);
    await X.p.evaluate(() => { _lgView.by = 'date'; lgAgain(); });
    ck('지난 건 그대로 — 맡긴 곳·구간·운임 채움 · 날짜 오늘 · 받은 돈 비움', await X.p.evaluate(() => [document.getElementById('lg-client').value, document.getElementById('lg-to').value, document.getElementById('lg-fare').value, document.getElementById('lg-date').value === todayStr(), document.getElementById('lg-rst').value].join('|')), '바른로지스|미래식품|180,000|true|none');
    await X.p.evaluate(() => { document.getElementById('lg-vat').value = 'free'; document.getElementById('lg-fare').value = '70,000'; });
    await X.p.evaluate(() => lgSaveModal()); await X.p.waitForTimeout(250);
    ck('자주 쓰는 구간 단추', await X.p.evaluate(() => { lgOpen(); const n = document.querySelectorAll('#ledger-modal button[onclick^="lgFillRoute"]').length; closeLedgerModal(); return n > 0; }), true);
    ck('이번 달 2건', /이번 달 · 2건/.test(await ledgerText(X.p)), true);
    /* 지우기 */
    const id2 = await X.p.evaluate(() => Object.keys(lgAll()).find((k) => lgAll()[k].vat === 'free'));
    await X.p.evaluate((id) => { lgOpen(id); lgDelAsk(id); }, id2);
    ck('지우기 → 확인 창', await okConfirm(X.p), true);
    await X.p.waitForTimeout(250);
    ck('  지운 뒤 1건 · 서버에 지움 표시', await X.p.evaluate((id) => [lgLive(lgAll()).length, !!lgAll()[id].del].join(' '), id2), '1 true');

    console.log('\n════ ⓑ-2 받은 곳(96-A 덧붙임)');
    await X.p.evaluate(() => { const r = lgLive(lgAll())[0]; return lgPut(Object.assign({}, r, { extNo: 'RJ-777' })); });
    const idS = await X.p.evaluate(() => lgLive(lgAll())[0].id);
    await X.p.evaluate((id) => lgOpen(id), idS);
    await X.p.evaluate(() => { document.getElementById('lg-src').value = 'office'; lgSaveModal(); });
    await okConfirm(X.p); await X.p.waitForTimeout(250);
    ck('받은 곳 「소속 사무실」 저장 · 바깥 번호 그대로(창에 없는 칸 지킴)', await X.p.evaluate((id) => [lgAll()[id].src, lgAll()[id].extNo].join(' '), idS), 'office RJ-777');
    await X.p.evaluate(() => { lgOpen(); document.getElementById('lg-fare').value = '40,000'; document.getElementById('lg-src').value = 'call'; lgSaveModal(); });
    await X.p.waitForTimeout(250);
    t = await ledgerText(X.p);
    ck('「이번 달 받은 곳별」 — 사무실·콜', [/이번 달 받은 곳별/.test(t), /소속 사무실 1건 198,000원/.test(t), /개별 콜 1건 44,000원/.test(t)].join(' '), 'true true true');
    ck('  목록 줄 꼬리 「· 개별 콜」', /· 개별 콜/.test(t), true);
    await X.p.evaluate(() => { const id = lgLive(lgAll()).find((r) => r.src === 'call').id; return lgPut(Object.assign({}, lgAll()[id], { del: 1 })); });
    await X.p.evaluate(() => renderLedger());
    console.log('\n════ ⓒ 차계부 빼기');
    await X.p.evaluate(() => { const d = loadCarlog(); d.records.push({ id: 'c1', carId: 'car1', type: 'fuel', date: todayStr(), amount: 60000 }, { id: 'c2', carId: 'car1', type: 'acc', date: todayStr(), amount: 9 }); localStorage.setItem('tkd_carlog', JSON.stringify(d)); renderLedger(); });
    ck('끔: 남은 돈 176,800 · 「(끔)」', [/이번 달 · 1건[\s\S]*남은 돈 176,800원/.test(await ledgerText(X.p)), /\(끔\)/.test(await ledgerText(X.p))].join(' '), 'true true');
    await X.p.evaluate(() => lgCarlogToggle(true));
    t = await ledgerText(X.p);
    ck('켬: 차계부 60,000 빼고 남은 돈 116,800 · 「(켬)」', [/차계부 60,000원/.test(t), /남은 돈 116,800원/.test(t), /\(켬\)/.test(t)].join(' '), 'true true true');
    await X.p.evaluate(() => { renderAdminTab('settings'); saveOrgInfo(); });
    ck('설정 저장해도 켬 그대로', await X.p.evaluate(() => orgSettings.ledgerCarlog), true);
    await openLedger(X.p);

    console.log('\n════ ⓓ 세무 · 엑셀');
    await X.p.evaluate(() => lgTaxImport());
    const taxRows = () => X.p.evaluate(() => { const ym = _lgView.ym, d = loadTaxData()[ym.slice(0, 4) + '_' + ym.slice(5, 7)] || {}; return [].concat(d.income || [], d.expense || []).filter((r) => r.source === 'ledger').map((r) => r.ledgerPart + ':' + r.amount).join(','); });
    ck('세무로 — 수입(과세) 198,000 · 지출 21,200', await taxRows(), 'tax:198000,cost:21200');
    await X.p.evaluate(() => lgTaxImport());
    ck('두 번 눌러도 한 줄 · 「이미 가져왔어요」', [await taxRows(), /이미 가져왔어요/.test(await X.p.evaluate(() => window.__toasts.join('|')))].join(' '), 'tax:198000,cost:21200 true');
    await X.p.evaluate(() => { const r = lgLive(lgAll())[0]; return lgPut(Object.assign({}, r, { fare: 200000 })); });
    await X.p.evaluate(() => lgTaxImport());
    ck('고친 뒤 → 「달라졌어요」 확인 창', await okConfirm(X.p), true);
    ck('  바꾼 뒤 수입 220,000(한 줄)', await taxRows(), 'tax:220000,cost:21200');
    await X.p.evaluate(() => lgExcel());
    ck('엑셀 — 머리·한 건·합계 줄 수식', await X.p.evaluate(() => { const ws = window.__xw.Sheets[window.__xw.SheetNames[0]]; return [ws.A1.v, ws.J2.v, ws.A3.v, ws.G3.f, ws.M3.f].join('|'); }), '날짜|220000|합계|SUM(G2:G2)|SUM(M2:M2)');   /* 96-B — 「더 받는 돈」(H) 칸이 들어와 한 칸씩 밀림 */

    console.log('\n════ ⓔ 거래명세서');
    await X.p.evaluate(() => { const id = lgLive(lgAll())[0].id; _lgView.pick = {}; _lgView.pick[id] = 1; lgInvoiceGo(); });
    ck('거래명세서 탭 · 거래처 바른로지스 · 줄 1(운임 200,000 별도)', await X.p.evaluate(() => [currentAdminTab, String(invoiceSelMember), invoiceItems.length, invoiceItems[0].price, invoiceItems[0].taxType].join('|')), 'invoice|1|1|200000|add');
    await X.p.evaluate(() => saveInvoice()); await X.p.waitForTimeout(300);
    ck('저장 → 그 건 inv 이음', await X.p.evaluate(() => !!lgLive(lgAll())[0].inv), true);
    await openLedger(X.p);
    ck('  목록에서 다시 못 고름(🧾 · 고르기 꺼짐)', await X.p.evaluate(() => { const c = document.querySelector('.lg-pick'); return c && c.disabled; }), true);

    console.log('\n════ ⓕ 운행 완료 → 운임 적기');
    await X.p.evaluate(() => { switchTab('drive'); sendDeliveryDone(2, true, true); });
    await X.p.waitForTimeout(200);
    ck('완료 → 「💰 운임 적기」 · 내리는 곳 미래식품', await X.p.evaluate(() => [!!document.getElementById('ledger-modal'), document.getElementById('lg-to').value, isDeliveryDoneToday(2)].join('|')), 'true|미래식품|true');
    ck('  닫기 전에는 T맵 0', await X.p.evaluate(() => window.__tm.length), 0);
    await X.p.evaluate(() => closeLedgerModal());
    ck('  「나중에」 → T맵', await X.p.evaluate(() => window.__tm.length), 1);
    await openLedger(X.p);
    ck('「운임 안 적은 완료 1건」', /운임 안 적은 완료 1건/.test(await ledgerText(X.p)), true);
    await X.p.evaluate(() => lgOpenFromStop(2, todayStr()));
    await fillSave(X.p, { fare: '90,000', client: '미래식품' });
    ck('  적으면 0건', /운임 안 적은 완료/.test(await ledgerText(X.p)), false);

    console.log('\n════ ⓖ 끊긴 곳 · 두 기기');
    await X.p.evaluate(() => { window.__online = false; lgOpen(); });
    await fillSave(X.p, { fare: '10,000', client: '끊김' });
    t = await ledgerText(X.p);
    ck('끊김 — 이 기기 장부에 있음 · 「못 올린 것 1건」', [/끊김/.test(t), /못 올린 것 1건/.test(t)].join(' '), 'true true');
    await X.p.evaluate(async () => { window.__online = true; await lgFlush(); renderLedger(); });
    ck('이어짐 → 올라감(띠 0 · 서버에 있음)', [/못 올린 것/.test(await ledgerText(X.p)), /끊김/.test(JSON.stringify(SERVER))].join(' '), 'false true');
    const Y = await page(b, fileNew, ''); await asCargo(Y.p);
    await openLedger(Y.p);
    ck('둘째 기기가 받음(같은 건 수)', await Y.p.evaluate(() => lgLive(lgAll()).length), await X.p.evaluate(() => lgLive(lgAll()).length));
    await Promise.all([X.p.evaluate(() => lgPut({ id: 'dx', date: todayStr(), fare: 1111, vat: 'add', client: '기기1' })), Y.p.evaluate(() => lgPut({ id: 'dy', date: todayStr(), fare: 2222, vat: 'add', client: '기기2' }))]);
    await openLedger(X.p);
    ck('두 기기 동시 — 둘 다 남음', await X.p.evaluate(() => ['dx', 'dy'].every((k) => lgAll()[k] && !lgAll()[k].del)), true);
    /* 만료(읽기 전용) — 막고 안내 · 기기에도 안 남김 */
    ck('만료 업체: 저장 막음 · 안내 · 대기열 0', await X.p.evaluate(async () => { window.__rob = 0; window.readOnlyBlocked = function () { window.__rob++; }; const was = window.isReadOnlyMode; window.isReadOnlyMode = function () { return true; }; const n0 = Object.keys(lgAll()).length; lgOpen(); document.getElementById('lg-fare').value = '5,000'; lgSaveModal(); await lgPut({ id: 'ro', date: todayStr(), fare: 1, vat: 'add' }); window.isReadOnlyMode = was; return [Object.keys(lgAll()).length === n0, window.__rob, Object.keys(JSON.parse(localStorage.getItem(lgQKey()) || '{}')).length].join(' '); }), 'true 2 0');
    await X.p.evaluate(() => closeLedgerModal());
    ck('오류 0', X.p.__errs.concat(Y.p.__errs).join(' / '), '');
    if (SHOT) { await X.p.evaluate(() => lgOpen()); await X.p.screenshot({ path: SHOT + '/96A_적기.png' }); }
    await X.ctx.close(); await Y.ctx.close();
  } finally {
    await b.close();
    try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {}
  }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
