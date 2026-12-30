/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드99-C(v464) 실제 크롬 — 운행 장부 달력 (360px · 가짜 Firestore · 바깥 차단 · 실서버·발송 0)
   ⓐ 막대 「📅 날짜 선택 · ▼ 달력 열기 / ▲ 닫기」 · 처음 닫힘 · 「▲ 달력 접기」
   ⓑ 12/31 상차 · 1/1 하차 · 1/15 일부 · 2/10 나머지 → 1/1 일한 것 · 1/15·2/10 초록 · 다 받은 뒤 빨강 없음 · 달력 합계 두 가지 = 카드
   ⓒ 고른 날 아래 내역(일한 것·입금·받을 돈) · 줄 누르면 그 건 · 다시 누르면 풀림 · 달 옮기면 풀림 · 다른 달 일한 건의 입금도 이 달 칸
   ⓓ 옛 recv(입금일 없음) · 하루 10건(칸 안 밀어 봄 · 360px 안 깨짐) · 지운 건 · 입금 줄 지움 · 받을 날 고침
   ⓔ 물류 수납 달력 HTML = v463 바이트 · 물류 달력 함수 글 = v463 · 다른 업종 탭 줄 = v463
   ⓕ 조사 — 거래명세서 수금 기록 + 장부 입금이 같은 돈이면 월말 정산이 두 번 셈(고치지 않음 · 보고)
   ★ 360px 그림: COS_RUN99C_SHOT=<폴더> 면 남김 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN99C_OLD || require('../thisref.js').thisRef(463) || '564458e';
const NEW_REF = process.env.COS_RUN99C_NEW || require('../thisref.js').thisRef(464) || '';
const fileNew = COS_ROOT + '/_run99c_new.html', fileOld = COS_ROOT + '/_run99c_old.html';
const srcNew = (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html');
const srcOld = execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 });
fs.writeFileSync(fileNew, srcNew); fs.writeFileSync(fileOld, srcOld);
const SHOT = process.env.COS_RUN99C_SHOT || '';
const SERVER = {}; let VER = {};
function resetSrv() { for (const k in SERVER) delete SERVER[k]; VER = {}; }
async function page(b, file, q) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); d.accept(); });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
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
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t99c'; window._firstSyncOk = true;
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
  });
}
const put = (p, r) => p.evaluate(async (r) => { await lgPut(r); }, r);
const go = (p, ym) => p.evaluate((ym) => { _lgView.ym = ym; _lgView.by = 'date'; renderLedger(); }, ym);
/* 달력 칸 글 — 날짜별 [종류:금액:글] */
const cell = (p, ds) => p.evaluate((ds) => { const c = document.querySelector('#lg-cal .lg-cd[data-d="' + ds + '"]'); if (!c) return 'none'; return Array.from(c.querySelectorAll('.lg-cw,.lg-cp,.lg-co')).map((x) => x.className.slice(3) + ':' + x.getAttribute('data-amt') + ':' + x.textContent).join(' / ') || '-'; }, ds);
/* 달력 합계 vs 카드 */
const sums = (p) => p.evaluate(() => {
  const s = (cls) => Array.from(document.querySelectorAll('#lg-cal .' + cls)).reduce((a, x) => a + Number(x.getAttribute('data-amt')), 0);
  const cards = document.querySelectorAll('#ledger-wrap .lg-in');
  const cardIn = cards[1] ? Number(cards[1].children[1].textContent.replace(/[^\d]/g, '')) : -1;
  const m = /운임 ([\d,]+)원/.exec(document.getElementById('lg-work').textContent);
  const cardWork = m ? Number(m[1].replace(/,/g, '')) : -1;
  return [s('lg-cw'), cardWork, s('lg-cp'), cardIn].join(' ');
});

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⓐ 막대 · 여닫기');
    resetSrv(); const A = await page(b, fileNew); await asCargo(A.p);
    ck('처음 닫힘 · 「📅 날짜 선택」·「▼ 달력 열기」 · 달력 없음', await A.p.evaluate(() => { const bar = document.getElementById('lg-calbar'); return [!!bar, /📅 날짜 선택/.test(bar.textContent), /▼ 달력 열기/.test(bar.textContent), !document.getElementById('lg-cal')].join(' '); }), 'true true true true');
    ck('막대는 숫자 카드 아래(일한 금액 칸 뒤 · 목록 단추 앞)', await A.p.evaluate(() => { const w = document.getElementById('ledger-wrap').innerHTML; return [w.indexOf('id="lg-work"') < w.indexOf('id="lg-calbar"'), w.indexOf('id="lg-calbar"') < w.indexOf('＋ 한 건 적기')].join(' '); }), 'true true');
    await A.p.evaluate(() => lgCalToggle());
    ck('열면 「▲ 닫기」 · 달력 · 「▲ 달력 접기」 · 날짜 안내', await A.p.evaluate(() => { const t = document.getElementById('ledger-wrap').textContent; return [/▲ 닫기/.test(document.getElementById('lg-calbar').textContent), !!document.getElementById('lg-cal'), /▲ 달력 접기/.test(t), /날짜를 누르면 그날 일한 것·입금·받을 돈이 보여요/.test(t)].join(' '); }), 'true true true true');
    await A.p.evaluate(() => { const x = Array.from(document.querySelectorAll('#ledger-wrap div')).find((d) => d.textContent === '▲ 달력 접기'); x.click(); });
    ck('「▲ 달력 접기」 → 닫힘', await A.p.evaluate(() => !document.getElementById('lg-cal')), true);

    console.log('\n════ ⓑ 12/31 상차 · 1/1 하차 · 1/15 일부 · 2/10 나머지');
    await put(A.p, { id: 'c1', date: '2026-12-31', ddate: '2027-01-01', client: '바른로지스', from: '인천 서구', to: '미래식품', fare: 200000, vat: 'free', fee: 20000, due: '2027-01-20', recv: { st: 'none' }, pays: [] });
    await A.p.evaluate(() => { _lgView.cal = true; });
    await go(A.p, '2027-01');
    ck('1/1 칸 = 일한 것 「바른로지스 200,000」(맡긴 곳 색)', await cell(A.p, '2027-01-01'), 'cw:200000:바른로지스 200,000');
    ck('1/1 일한 것 색 = 거래처 색(memberColor m2)', await A.p.evaluate(() => { const x = document.querySelector('#lg-cal .lg-cd[data-d="2027-01-01"] .lg-cw'); const t = document.createElement('div'); t.style.color = memberColor('m2'); document.body.appendChild(t); const a = getComputedStyle(x).color, c = getComputedStyle(t).color; t.remove(); return a === c; }), true);
    ck('1/20(받을 날) 칸 = 빨강 「받을 돈 180,000」', await cell(A.p, '2027-01-20'), 'co:180000:바른로지스 받을 돈 180,000');
    await A.p.evaluate(() => { _lgView.ym = '2026-12'; renderLedger(); });
    ck('12월 달력 — 12/31 칸 비어 있음(내린 날 = 1월)', await cell(A.p, '2026-12-31'), '-');
    await A.p.evaluate(async () => { const r = Object.assign({}, lgAll()['c1']); r.pays = [{ id: 'p1', date: '2027-01-15', amt: 100000, at: 1 }]; r.recv = lgRecvSummary(r); await lgPut(r); });
    await go(A.p, '2027-01');
    ck('1/15 칸 = 초록 「✓ 바른로지스 일부입금 100,000」', await cell(A.p, '2027-01-15'), 'cp:100000:✓ 바른로지스 일부입금 100,000');
    ck('1/15 초록 색 #027A48', await A.p.evaluate(() => getComputedStyle(document.querySelector('#lg-cal .lg-cd[data-d="2027-01-15"] .lg-cp')).color), 'rgb(2, 122, 72)');
    ck('1/20 받을 돈 = 남은 80,000', await cell(A.p, '2027-01-20'), 'co:80000:바른로지스 받을 돈 80,000');
    ck('1월 합계 — 달력 일한 것 = 카드 운임 · 달력 초록 = 카드 이번 달 들어온 돈', await sums(A.p), '200000 200000 100000 100000');
    await A.p.evaluate(async () => { const r = Object.assign({}, lgAll()['c1']); r.pays = r.pays.concat([{ id: 'p2', date: '2027-02-10', amt: 80000, at: 2 }]); r.recv = lgRecvSummary(r); await lgPut(r); });
    await go(A.p, '2027-01');
    ck('다 받은 뒤 1/20 빨강 없음 · 1/15 초록 그대로', [await cell(A.p, '2027-01-20'), await cell(A.p, '2027-01-15')].join(' # '), '- # cp:100000:✓ 바른로지스 일부입금 100,000');
    ck('1월 합계 = 카드(다 받은 뒤)', await sums(A.p), '200000 200000 100000 100000');
    await A.p.evaluate(() => lgYmMove(1));
    ck('▶ 2월 — 달력도 2월 · 2/10 초록 「입금완료 80,000」', [await A.p.evaluate(() => !!document.querySelector('#lg-cal .lg-cd[data-d="2027-02-10"]')), await cell(A.p, '2027-02-10')].join(' # '), 'true # cp:80000:✓ 바른로지스 입금완료 80,000');
    ck('2월 합계 — 일한 것 0 = 카드 0 · 초록 80,000 = 카드', await sums(A.p), '0 0 80000 80000');

    console.log('\n════ ⓒ 고른 날 내역');
    await A.p.evaluate(() => document.querySelector('#lg-cal .lg-cd[data-d="2027-02-10"]').click());
    ck('2/10 누름 → 막대 「2027-02-10 선택됨」 · 「02/10 입금 · 합계 80,000원」 · 일한 날 12/31 → 01/01', await A.p.evaluate(() => { const s = document.getElementById('lg-cal-sel'); return [/2027-02-10 선택됨/.test(document.getElementById('lg-calbar').textContent), !!s && /02\/10 입금 · 합계 80,000원/.test(s.textContent), !!s && /일한 날 12\/31 → 01\/01/.test(s.textContent), !!s && /입금완료/.test(s.textContent)].join(' '); }), 'true true true true');
    ck('고른 칸은 보라 바탕', await A.p.evaluate(() => getComputedStyle(document.querySelector('#lg-cal .lg-cd[data-d="2027-02-10"]')).backgroundColor), 'rgb(124, 58, 237)');
    await A.p.evaluate(() => document.querySelector('#lg-cal-sel .lg-sel-row').click());
    ck('내역 줄 누름 → 그 건 창(싣는 날 12/31)', await A.p.evaluate(() => { const m = document.getElementById('ledger-modal'); return !!m && document.getElementById('lg-date').value; }), '2026-12-31');
    await A.p.evaluate(() => closeLedgerModal());
    await A.p.evaluate(() => document.querySelector('#lg-cal .lg-cd[data-d="2027-02-10"]').click());
    ck('한 번 더 누름 → 풀림(날짜 선택 · 내역 없음)', await A.p.evaluate(() => [/📅 날짜 선택/.test(document.getElementById('lg-calbar').textContent), !document.getElementById('lg-cal-sel')].join(' ')), 'true true');
    await A.p.evaluate(() => { lgCalPick('2027-02-10'); lgYmMove(-1); });
    ck('◀ 달 옮기면 고른 날 풀림 · 달력 1월', await A.p.evaluate(() => [_lgView.sel === null, !!document.querySelector('#lg-cal .lg-cd[data-d="2027-01-31"]'), !document.querySelector('#lg-cal .lg-cd[data-d="2027-02-10"]')].join(' ')), 'true true true');
    await A.p.evaluate(() => lgCalPick('2027-01-01'));
    ck('1/1 누름 → 「01/01 일한 것 · 1건 · 운임 200,000원」 · 「🚚 12/31 → 01/01」 · 다 받음', await A.p.evaluate(() => { const s = document.getElementById('lg-cal-sel').textContent; return [/01\/01 일한 것 · 1건 · 운임 200,000원/.test(s), /🚚 12\/31 → 01\/01/.test(s), /다 받음/.test(s)].join(' '); }), 'true true true');
    await A.p.evaluate(async () => { const r = Object.assign({}, lgAll()['c1']); r.pays = r.pays.map((p) => (p.id === 'p2' ? Object.assign({}, p, { del: 1, at: 5 }) : p)); r.recv = lgRecvSummary(r); await lgPut(r); lgCalPick('2027-01-20'); });
    ck('1/20 누름 → 「01/20 받을 돈 · 80,000원」 · 받은 돈 100,000', await A.p.evaluate(() => { const s = document.getElementById('lg-cal-sel').textContent; return [/01\/20 받을 돈 · 80,000원/.test(s), /받은 돈 100,000원/.test(s)].join(' '); }), 'true true');
    await A.p.evaluate(() => lgCalPick('2027-01-20'));

    console.log('\n════ ⓓ 옛 recv · 하루 10건 · 지운 건 · 입금 줄 지움 · 받을 날 고침');
    await put(A.p, { id: 'o1', date: '2027-01-05', client: '미래식품', fare: 50000, vat: 'free', fee: 5000, recv: { st: 'all' } });
    await go(A.p, '2027-01');
    ck('옛 recv 「받음 · 날짜 없음」 → 1/5 칸에 일한 것 + 초록 입금완료 45,000', await cell(A.p, '2027-01-05'), 'cw:50000:미래식품 50,000 / cp:45000:✓ 미래식품 입금완료 45,000');
    await A.p.evaluate(async () => { for (let i = 0; i < 10; i++) await lgPut({ id: 't' + i, date: '2027-01-08', client: '미래식품 냉장 ' + (i + 1) + '번 창고 아주 긴 이름', fare: 10000 * (i + 1), vat: 'free', recv: { st: 'none' }, pays: [] }); });
    await go(A.p, '2027-01');
    const ten = await A.p.evaluate(() => { const c = document.querySelector('#lg-cal .lg-cd[data-d="2027-01-08"]'); const box = c.children[1]; const r = c.getBoundingClientRect(), r2 = document.querySelector('#lg-cal .lg-cd[data-d="2027-01-07"]').getBoundingClientRect(); return [c.querySelectorAll('.lg-cw').length, getComputedStyle(box).overflowY, box.scrollHeight > box.clientHeight, Math.round(r.width) === Math.round(r2.width), r.height <= 92.5, document.documentElement.scrollWidth <= 360].join(' '); });
    ck('하루 10건 — 칸에 10줄 · 칸 안에서 밀어 봄 · 칸 폭 같음 · 높이 92 이하 · 가로 넘침 0', ten, '10 auto true true true true');
    ck('합계 = 카드(10건 더한 뒤)', await sums(A.p), (200000 + 50000 + 550000) + ' ' + (200000 + 50000 + 550000) + ' ' + (100000 + 45000) + ' ' + (100000 + 45000));
    if (SHOT) {
      fs.mkdirSync(SHOT, { recursive: true });
      await A.p.evaluate(() => { lgCalPick('2027-01-15'); });
      const el = await A.p.$('#ledger-wrap');
      await A.p.evaluate(() => { document.getElementById('lg-calbar').scrollIntoView(); });
      await A.p.screenshot({ path: SHOT + '/99C_360_calendar.png', fullPage: false });
      await el.screenshot({ path: SHOT + '/99C_360_full.png' });
      await A.p.evaluate(() => { lgCalPick('2027-01-15'); });
    }
    await A.p.evaluate(async () => { for (let i = 0; i < 10; i++) { const r = Object.assign({}, lgAll()['t' + i], { del: 1 }); await lgPut(r); } });
    await go(A.p, '2027-01');
    ck('지운 건 → 칸에서 사라짐 · 합계 = 카드', [await cell(A.p, '2027-01-08'), await sums(A.p)].join(' # '), '- # 250000 250000 145000 145000');
    await A.p.evaluate(async () => { const r = Object.assign({}, lgAll()['c1']); r.pays = r.pays.map((p) => Object.assign({}, p, { del: 1, at: 9 })); r.recv = lgRecvSummary(r); await lgPut(r); });
    await go(A.p, '2027-01');
    ck('입금 줄 지움 → 1/15 초록 사라짐 · 1/20 받을 돈 180,000 · 합계 = 카드', [await cell(A.p, '2027-01-15'), await cell(A.p, '2027-01-20'), await sums(A.p)].join(' # '), '- # co:180000:바른로지스 받을 돈 180,000 # 250000 250000 45000 45000');
    await A.p.evaluate(async () => { const r = Object.assign({}, lgAll()['c1'], { due: '2027-01-27' }); await lgPut(r); });
    await go(A.p, '2027-01');
    ck('받을 날 고침(1/20 → 1/27) → 빨강이 1/27 로', [await cell(A.p, '2027-01-20'), await cell(A.p, '2027-01-27')].join(' # '), '- # co:180000:바른로지스 받을 돈 180,000');
    await A.p.evaluate(async () => { const r = Object.assign({}, lgAll()['c1'], { due: '2027-02-03' }); await lgPut(r); });
    await go(A.p, '2027-01');
    ck('받을 날이 다음 달이면 이 달엔 빨강 없음 · 2월 2/3 에', [await A.p.evaluate(() => document.querySelectorAll('#lg-cal .lg-co').length), await (async () => { await go(A.p, '2027-02'); return cell(A.p, '2027-02-03'); })()].join(' # '), '0 # co:180000:바른로지스 받을 돈 180,000');
    ck('페이지 오류 0', A.p.__errs.length + (A.p.__errs.length ? ' ' + A.p.__errs.join(' | ') : ''), '0');

    console.log('\n════ ⓕ 조사 — 거래명세서 수금 기록 + 장부 입금(같은 돈)');
    const dbl = await A.p.evaluate(async () => {
      await lgPut({ id: 'd1', date: '2027-03-02', client: '바른로지스', fare: 100000, vat: 'free', recv: { st: 'none' }, inv: 'invD', pays: [{ id: 'q1', date: '2027-03-10', amt: 100000, at: 1 }] });
      saveInvoicesList([{ id: 'invD', kind: 'sale', memberId: 2, memberName: '바른로지스', date: '2027-03-02', total: 100000, items: [], payments: [{ date: '2027-03-10', method: '계좌', amount: 100000 }] }]);
      const d = buildSettlementData('2027-03'); const row = d.rows.find((x) => x.name === '바른로지스');
      return [row.sale, row.paid, invCollected(loadInvoices()[0])].join(' ');
    });
    ck('(조사) 명세서 수금 100,000 + 장부 입금 100,000 → 월말 정산 받은 돈 200,000(두 번) · 명세서 수금액은 100,000', dbl, '100000 200000 100000');
    await A.p.evaluate(() => { _lgView.ym = '2027-03'; renderLedger(); });
    ck('(조사) 장부 달력·카드는 장부 입금만 → 100,000(한 번)', await sums(A.p), '100000 100000 100000 100000');
    await A.ctx.close();

    console.log('\n════ ⓔ 물류 수납 달력 · 다른 업종 = v463 바이트');
    const fnSrc = (src, name) => { const s = String(src).replace(/\r\n/g, '\n'); const a = s.indexOf('function ' + name + '('); const b2 = s.indexOf('\nfunction ', a + 10); return s.slice(a, b2); };
    ck('물류 달력 함수 글 넷 = v463(renderLogiCalendar·logiPaymentsByDate·renderLogiPayment·logiPaySelectDate)', ['renderLogiCalendar', 'logiPaymentsByDate', 'renderLogiPayment', 'logiPaySelectDate', 'memberColor', 'calDayColor'].every((n) => fnSrc(srcNew, n) === fnSrc(srcOld, n) && fnSrc(srcNew, n).length > 30), true);
    {
      const g = async (file) => { const X = await page(b, file, '?org=logistics_demo'); const r = await X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); switchAdminTab('payment'); const now = new Date(); logiPayYear = now.getFullYear(); logiPayMonth = now.getMonth() + 1; logiCalOpen = true; logiPaySelDate = null; renderPayment(); const a = document.getElementById('admin-content').innerHTML; const ds = Object.keys(logiPaymentsByDate(loadInvoices(), logiPayYear, logiPayMonth, 'sale'))[0] || (logiPayYear + '-' + String(logiPayMonth).padStart(2, '0') + '-05'); logiPaySelectDate(ds); const b2 = document.getElementById('admin-content').innerHTML; return { a, b: b2, n: (a.match(/logiPaySelectDate/g) || []).length }; }); await X.ctx.close(); return r; };
      const N = await g(fileNew), O = await g(fileOld);
      ck('물류 수납 달력 화면 HTML(열림) = v463 · 날짜 고른 뒤도 같음 · 칸 ' + N.n, [N.a === O.a, N.b === O.b, N.n >= 28].join(' '), 'true true true');
    }
    for (const biz of ['logistics', 'academy', 'public', 'delivery']) {
      const N = await page(b, fileNew, '?org=' + biz + '_demo'), O = await page(b, fileOld, '?org=' + biz + '_demo');
      const g = (X) => X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); return getOrderedAdminTabs().map((t) => t.id).join(',') + '|' + document.getElementById('admin-nav').innerHTML; });
      ck('  ' + biz + ' 탭 줄 = v463', (await g(N)) === (await g(O)), true);
      await N.ctx.close(); await O.ctx.close();
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
