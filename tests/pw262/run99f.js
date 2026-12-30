/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드99-F(v467) 실제 크롬 — 99-B·99-C 대조에서 나온 고침 여섯 (360px · 가짜 Firestore · 바깥 차단 · 실서버·발송 0)
   ① 이름이 달라도 「이 건인가요?」(재현 e2aa5ea → 고침) · ② 시각 거꾸로(재현 → 고침) · ③ 「인천 - 대전」·「31일 상차 1일 하차」
   ④ 달력 칸 금액 먼저(하루 10건 · 360px · 합계 = 카드) · ⑤ 월말 정산 두 번 셈 ①+②(명세서 수금만 / 장부 입금만 / 둘 다 / 옮긴 뒤)
   ⑥ 자정 — 개인화물 혼자 운행 12/31 22시 → 23:59 → 00:01 → 1/1 07시 완료(켜 둠 / 껐다 켬) · 다른 업종 바이트 같음 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN99F_OLD || require('../thisref.js').thisRef(466) || 'e2aa5ea';
const NEW_REF = process.env.COS_RUN99F_NEW || require('../thisref.js').thisRef(467) || '';
const fileNew = COS_ROOT + '/_run99f_new.html', fileOld = COS_ROOT + '/_run99f_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_RUN99F_SHOT || '';
const SERVER = {}; let VER = {};
function resetSrv() { for (const k in SERVER) delete SERVER[k]; VER = {}; }
async function page(b, file, when, q, ctx0) {
  const ctx = ctx0 || await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = []; p.__dlgAns = true;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); if (p.__dlgAns) d.accept(); else d.dismiss(); });
  if (when) await p.clock.install({ time: new Date(when) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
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
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t99f'; window._firstSyncOk = true;
    currentMode = 'admin';
    if (!keep) { try { localStorage.clear(); } catch (e) {} }
    orgSettings = loadOrgSettings(); cars = [{ id: 'car1', name: '1호차', number: '12가3456' }]; courses = [];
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
    members = [{ id: 1, name: '시흥물류', location: '경기 시흥시 정왕동 1234', lat: 37.34, lon: 126.73, on: true, days: ['월', '화', '수', '목', '금', '토', '일'], carId: 'car1' },
      { id: 2, name: '한빛상사', location: '경기 안산시 단원구', lat: 37.3, lon: 126.8, on: true, days: ['월', '화', '수', '목', '금', '토', '일'], carId: 'car1' },
      { id: 3, name: '바른로지스', location: '인천 서구', lat: 37.5, lon: 126.6, on: true, days: ['월', '화', '수', '목', '금', '토', '일'], carId: 'car1' }];
    localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members));
    localStorage.setItem('tkd_cars__' + getFbOrgId(), JSON.stringify(cars));
    switchTab('admin'); _lgLoaded = true; switchAdminTab('ledger');
  }, !!keep);
}
const put = (p, r) => p.evaluate(async (r) => { await lgPut(r); }, r);
const dupRows = (p) => p.evaluate(() => { const m = document.getElementById('lg-dup-modal'); return m ? Array.from(m.querySelectorAll('.lg-dup-row')).map((x) => x.textContent.replace(/\s+/g, ' ').slice(0, 60)).join(' || ') : (document.getElementById('ledger-modal') ? '새 건 창' : '없음'); });
const PROBE = ['상차 1/2 09:00 하차 1/2 14:00 파주→오산 5톤 17만', '상차: 내일 08시 / 하차: 내일 15시', '09시 상차 14시 하차', '1/2 09:00 상차 1/2 14:00 하차', '상차 오후 6시 하차 익일 오전 8시'];

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 이름이 달라도 「이 건인가요?」 — 재현과 고침');
    for (const side of ['old', 'new']) {
      resetSrv(); const X = await page(b, side === 'old' ? fileOld : fileNew, '2026-12-30T15:00:00+09:00'); await asCargo(X.p);
      await put(X.p, { id: 'a', date: '2026-12-30', client: '바른로지스', from: '인천 서구', to: '시흥 정왕동', fare: 120000, vat: 'add', recv: { st: 'none' }, pays: [] });
      await X.p.evaluate(() => lgOpenFromStop(1, '2026-12-30'));
      const r1 = await dupRows(X.p);
      await X.p.evaluate(() => { const m = document.getElementById('lg-dup-modal'); if (m) closeLgDup(); const l = document.getElementById('ledger-modal'); if (l) l.remove(); });
      await put(X.p, { id: 'b', date: '2026-12-30', client: '', from: '평택', to: '한빛상사 시흥공장', fare: 90000, vat: 'add', recv: { st: 'none' }, pays: [] });
      await X.p.evaluate(() => lgOpenFromStop(2, '2026-12-30'));
      const r2 = await dupRows(X.p);
      await X.p.evaluate(() => { const m = document.getElementById('lg-dup-modal'); if (m) closeLgDup(); const l = document.getElementById('ledger-modal'); if (l) l.remove(); });
      if (side === 'old') {
        ck('(재현·e2aa5ea) 「시흥 정왕동」 건 + 「시흥물류」 완료 → 새 건 창(두 번 적힘)', r1, '새 건 창');
        ck('(재현·e2aa5ea) 「한빛상사 시흥공장」 + 「한빛상사」 완료 → 새 건 창', r2, '새 건 창');
      } else {
        ck('★ 「시흥물류」 완료 → 묻기 · 첫 줄 = 같은 지역 「시흥 정왕동」 건', r1.split(' || ')[0].indexOf('같은 지역') >= 0 && r1.indexOf('시흥 정왕동') >= 0, true);
        ck('★ 「한빛상사」 완료 → 첫 줄 = 이름이 들어 있는 「한빛상사 시흥공장」 건 · 그다음 「오늘 내리는 다른 건」', [r2.split(' || ')[0].indexOf('한빛상사 시흥공장') >= 0, /오늘 내리는 다른 건/.test(r2.split(' || ')[1] || '')].join(' '), 'true true');
        await put(X.p, { id: 'c', date: '2026-12-20', client: '', to: '시흥 정왕동', fare: 70000, vat: 'add', recv: { st: 'none' }, pays: [] });
        await X.p.evaluate(async () => { const t = Object.assign({}, lgAll().a, { stop: { id: 9, date: '2026-12-30' } }); await lgPut(t); });
        await X.p.evaluate(() => lgOpenFromStop(1, '2026-12-30'));
        const r3 = await dupRows(X.p);
        ck('이미 이어진 건(a)·날이 안 맞는 건(c 12/20)은 안 나옴 · 남은 b 만(오늘 내리는 다른 건)', [r3.indexOf('120,000') < 0, r3.indexOf('77,000') < 0, /한빛상사 시흥공장/.test(r3)].join(' '), 'true true true');
        await X.p.evaluate(() => lgDupPick(0)); await X.p.waitForTimeout(200);
        ck('고르면 그 건에 이음 · 3건 아님(저절로 잇지 않음 — 고른 것만)', await X.p.evaluate(() => lgLive(lgAll()).length + ' ' + !!lgAll().b.stop), '3 true');
        ck('저장되는 건에 표시 칸(__dupK) 없음', await X.p.evaluate(() => Object.keys(lgAll()).some((k) => '__dupK' in lgAll()[k])), false);
      }
      await X.ctx.close();
    }

    console.log('\n════ ② 시각 거꾸로 — 재현과 고침 · ③ 구간·날짜');
    for (const side of ['old', 'new']) {
      const X = await page(b, side === 'old' ? fileOld : fileNew);
      const got = await X.p.evaluate((L) => L.map((x) => { const r = lgParseOrder(x, '2026-12-30'); return (r.f.memo || '-'); }), PROBE);
      if (side === 'old') ck('(재현·e2aa5ea) 「상차 1/2 09:00 하차 1/2 14:00」 → 「09:00 하차」', got[0], '09:00 하차');
      else {
        ck('★ 다섯 글 시각 메모', got.join(' | '), '09:00 상차 · 14:00 하차 | 08:00 상차 · 15:00 하차 | 09:00 상차 · 14:00 하차 | 09:00 상차 · 14:00 하차 | 18:00 상차 · 08:00 하차');
        ck('★ 앞뒤가 섞여 못 정하면 메모 0 · 알림', await X.p.evaluate(() => { const r = lgParseOrder('08시 상차 / 하차 15시', '2026-12-30'); return (r.f.memo || '-') + ' | ' + /시각을 확인해 주세요/.test(r.notes.join(' ')); }), '- | true');
        ck('★ 「인천 - 대전 18만원」 → 인천→대전 · 「31일 상차 1일 하차」 → 12/31·1/1', await X.p.evaluate(() => { const a = lgParseOrder('인천 - 대전 18만원', '2026-12-30').f, c = lgParseOrder('31일 상차 1일 하차 인천→부천 12만', '2026-12-30').f; return [a.from, a.to, a.fare, c.date, c.ddate].join(' '); }), '인천 대전 180000 2026-12-31 2027-01-01');
        ck('번지(정왕동 12-3)·전화는 구간으로 안 읽음 · 「15일 입금」은 날짜 아님', await X.p.evaluate(() => { const a = lgParseOrder('상차 정왕동 12-3 하차 부천 010 - 1234 - 5678 9만', '2026-12-30').f, c = lgParseOrder('15일 입금 인천→부천 9만', '2026-12-30').f; return [a.from, a.to, c.date || '-'].join(' '); }), '정왕동 부천 -');
        ck('구간을 못 읽으면 알림 「구간을 확인해 주세요」', await X.p.evaluate(() => /구간을 확인해 주세요/.test(lgParseOrder('급함 - 12만 내일', '2026-12-30').notes.join(' '))), true);
      }
      await X.ctx.close();
    }

    console.log('\n════ ④ 달력 칸 — 금액 먼저 · 하루 10건 · 360px');
    resetSrv(); const C = await page(b, fileNew, '2027-01-20T10:00:00+09:00'); await asCargo(C.p);
    await C.p.evaluate(async () => {
      for (let i = 0; i < 10; i++) await lgPut({ id: 't' + i, date: '2027-01-08', client: (i % 2 ? '미래식품 냉장 창고 아주 긴 이름' : '바른로지스'), fare: 10000 * (i + 1) + (i === 3 ? 5000 : 0), vat: 'free', due: '2027-01-15', recv: { st: 'none' }, pays: i < 3 ? [{ id: 'p' + i, date: '2027-01-12', amt: 10000 * (i + 1), at: 1 }] : [] });
      await lgPut({ id: 's1', date: '2027-01-05', client: '바른로지스', fare: 8000, vat: 'free', recv: { st: 'none' }, pays: [] });
      _lgView.ym = '2027-01'; _lgView.cal = true; _lgView.sel = '2027-01-08'; renderLedger();
    });
    const cellTxt = (ds) => C.p.evaluate((ds) => Array.from(document.querySelectorAll('#lg-cal .lg-cd[data-d="' + ds + '"] .lg-cw,#lg-cal .lg-cd[data-d="' + ds + '"] .lg-cp,#lg-cal .lg-cd[data-d="' + ds + '"] .lg-co')).map((x) => x.className.slice(3) + ':' + x.getAttribute('data-amt') + ':' + x.textContent).join(' / '), ds);
    ck('1/8 칸 = 한 줄 「55.5만 ·10」(합계 555,000 원 단위 data-amt)', await cellTxt('2027-01-08'), 'cw:555000:55.5만 ·10');
    ck('1/12 초록 「+6만」 · 1/15 빨강 「받을 49.5만」 · 1/5 「8,000」(1만 원 아래 원 그대로)', [await cellTxt('2027-01-12'), await cellTxt('2027-01-15'), await cellTxt('2027-01-05')].join(' | '), 'cp:60000:+6만 | co:495000:받을 49.5만 | cw:8000:8,000');
    ck('「11.5만」 꼴(만 원 아래가 있으면)', await C.p.evaluate(() => [lgManShort(115000), lgManShort(110000), lgManShort(9500), lgManShort(1234000)].join(' ')), '11.5만 11만 9,500 123만');
    ck('360px — 칸 글이 잘리지 않음(줄마다 글 폭 ≤ 칸 폭) · 가로 넘침 0', await C.p.evaluate(() => { const bad = Array.from(document.querySelectorAll('#lg-cal .lg-cw,#lg-cal .lg-cp,#lg-cal .lg-co')).filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent + '(' + x.scrollWidth + '>' + x.clientWidth + ')'); const cut = Array.from(document.querySelectorAll('#lg-cal .lg-cd')).filter((x) => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1).map((x) => x.getAttribute('data-d')); return [bad.length ? bad.join(',') : 'true', cut.length ? 'cut:' + cut.join(',') : 'true', document.documentElement.scrollWidth <= 360].join(' '); }), 'true true true');
    ck('달력 합계 = 카드(일한 것 · 들어온 돈)', await C.p.evaluate(() => { const s = (c) => Array.from(document.querySelectorAll('#lg-cal .' + c)).reduce((a, x) => a + Number(x.getAttribute('data-amt')), 0); const m = /운임 ([\d,]+)원/.exec(document.getElementById('lg-work').textContent); const cards = document.querySelectorAll('#ledger-wrap .lg-in'); return [s('lg-cw'), Number(m[1].replace(/,/g, '')), s('lg-cp'), Number(cards[1].children[1].textContent.replace(/[^\d]/g, ''))].join(' '); }), '563000 563000 60000 60000');
    ck('누르면 아래에 정확한 금액·맡긴 곳(1/8 일한 것 10건 · 운임 555,000원)', await C.p.evaluate(() => /01\/08 일한 것 · 10건 · 운임 555,000원/.test(document.getElementById('lg-cal-sel').textContent) && /바른로지스/.test(document.getElementById('lg-cal-sel').textContent)), true);
    if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await C.p.evaluate(() => { document.getElementById('lg-calbar').scrollIntoView(); }); await C.p.screenshot({ path: SHOT + '/99F_360_calendar.png' }); }
    ck('페이지 오류 0', C.p.__errs.length + (C.p.__errs.length ? ' ' + C.p.__errs.join(' | ') : ''), '0');
    await C.ctx.close();

    console.log('\n════ ⑤ 월말 정산 두 번 셈 — ① + ②');
    for (const side of ['old', 'new']) {
      resetSrv(); const S = await page(b, side === 'old' ? fileOld : fileNew, '2027-03-20T10:00:00+09:00'); await asCargo(S.p);
      const r = await S.p.evaluate(async () => {
        const paid = (ym) => { const row = buildSettlementData(ym).rows.find((x) => x.name === '바른로지스'); return row ? row.paid : 0; };
        const out = {};
        saveInvoicesList([{ id: 'i1', kind: 'sale', memberId: 3, memberName: '바른로지스', date: '2027-03-02', total: 100000, items: [], payments: [{ date: '2027-03-10', method: '계좌', amount: 100000 }] }]);
        await lgPut({ id: 'x1', date: '2027-03-02', client: '바른로지스', fare: 100000, vat: 'free', inv: 'i1', recv: { st: 'none' }, pays: [] });
        out.invOnly = paid('2027-03');
        const t = Object.assign({}, lgAll().x1, { pays: [{ id: 'q1', date: '2027-03-10', amt: 100000, at: 1 }] }); await lgPut(t);
        out.both = paid('2027-03');
        saveInvoicesList([{ id: 'i1', kind: 'sale', memberId: 3, memberName: '바른로지스', date: '2027-03-02', total: 100000, items: [] }]);
        out.ledOnly = paid('2027-03');
        return [out.invOnly, out.both, out.ledOnly].join(' ');
      });
      if (side === 'old') ck('(재현·e2aa5ea) 명세서 수금만 / 둘 다 / 장부 입금만 → 둘 다 = 200,000(두 번)', r, '100000 200000 100000');
      else ck('★ 명세서 수금만 100,000(돈이 사라지지 않게) / 둘 다 100,000(한 번) / 장부 입금만 100,000', r, '100000 100000 100000');
      if (side === 'new') {
        const mv = await S.p.evaluate(async () => {
          lgLive(lgAll()).forEach((r) => { _lgRows[r.id] = Object.assign({}, r, { del: 1 }); });
          saveInvoicesList([{ id: 'i2', kind: 'sale', memberId: 3, memberName: '바른로지스', date: '2027-03-05', total: 165000, items: [{ name: '운송', qty: 1, price: 100000, taxType: 'add' }, { name: '면세분', qty: 1, price: 55000, taxType: 'free' }], payments: [{ date: '2027-03-11', method: '계좌', amount: 120000 }, { date: '2027-04-02', method: '계좌', amount: 45000 }] }]);
          lgFromInvoiceAsk('i2'); const ct = document.getElementById('confirm-modal').textContent; confirmOk(); await new Promise((r) => setTimeout(r, 300));
          const rows = lgInvRows(loadInvoices()[0]);
          const pays = rows.map((r) => (r.vat + ':' + (r.pays || []).map((p) => p.date + '/' + p.amt).join('+'))).sort().join(' ; ');
          const paid = (ym) => { const row = buildSettlementData(ym).rows.find((x) => x.name === '바른로지스'); return row ? row.paid : 0; };
          return [/명세서에 적힌 수금 2번\(165,000원\)은 장부 입금 줄로 옮겨요/.test(ct), pays, paid('2027-03'), paid('2027-04'), rows.reduce((a, r) => a + lgOwed(r), 0)].join(' | ');
        });
        ck('★ 장부에 넣기 → 옛 수금 2번을 장부 입금 줄로(날짜·금액 그대로 · 과세 110,000 먼저 채우고 나머지 면세) · 정산 3월 120,000 · 4월 45,000 · 못 받은 돈 0', mv, 'true | add:2027-03-11/110000 ; free:2027-03-11/10000+2027-04-02/45000 | 120000 | 45000 | 0');
        ck('다시 넣기 막힘(이미 장부에 있음) — 두 번 안 옮김', await S.p.evaluate(() => { S_alert = null; const a = window.alert; let m = ''; window.alert = (x) => { m = x; }; lgFromInvoiceAsk('i2'); window.alert = a; return /이미 장부에 있어요/.test(m); }), true);
      }
      await S.ctx.close();
    }

    console.log('\n════ ⑥ 자정 — 개인화물 혼자 운행');
    for (const side of ['old', 'new']) {
      resetSrv(); const M = await page(b, side === 'old' ? fileOld : fileNew, '2026-12-31T22:00:00+09:00'); await asCargo(M.p);
      await M.p.evaluate(async () => {
        await lgPut({ id: 'n1', date: '2026-12-31', client: '바른로지스', to: '시흥물류', fare: 150000, vat: 'add', recv: { st: 'none' }, pays: [] });
        switchTab('drive'); currentDay = todayDay();
        try { sendDepartNotify(); } catch (e) {}
        markDeliveryDone(3); lgAfterDone(3);   /* 23시 전에 한 곳 끝냄(12/31) — 실제 완료 길(sendDeliveryDone 끝 = lgAfterDone) · 위치 꺼진 업체는 출발 알림 단추가 없어 첫 완료가 시작 */
        if (document.getElementById('lg-dup-modal')) closeLgDup();
        const lm = document.getElementById('ledger-modal'); if (lm) lm.remove();
      });
      await M.p.clock.setSystemTime(new Date('2026-12-31T23:59:00+09:00'));
      await M.p.clock.setSystemTime(new Date('2027-01-01T00:01:00+09:00'));
      const st = await M.p.evaluate(() => { try { dayRollCheck(); } catch (e) {} return [currentDay, viewingToday(), isDeliveryDoneToday(3)].join(' '); });
      if (side === 'old') ck('(재현·e2aa5ea) 00:01 — 요일이 금으로 넘어감 · 「오늘」 아님 처리 · 12/31 완료가 안 끝난 것으로', st, '금 true false');
      else {
        ck('★ 00:01 — 운행 중이라 요일 그대로(목) · 오늘로 셈 · 12/31 에 끝낸 곳도 완료', st, '목 true true');
        /* 껐다 켬 */
        await M.p.reload({ waitUntil: 'domcontentloaded' }); await M.p.waitForFunction(() => typeof renderDrive === 'function', {}, { timeout: 25000 });
        await asCargo(M.p, true);
        const st2 = await M.p.evaluate(() => { switchTab('drive'); try { renderDrive(); } catch (e) {} try { dayRollCheck(); } catch (e) {} return [currentDay, viewingToday(), isDeliveryDoneToday(3), cargoRunDay()].join(' '); });
        ck('★ 껐다 켬(00:01) — 그대로 목 · 운행 날 12/31 이어짐', st2, '목 true true 2026-12-31');
        await M.p.clock.setSystemTime(new Date('2027-01-01T07:00:00+09:00'));
        await M.p.evaluate(() => { markDeliveryDone(1); markDeliveryDone(2); lgAfterDone(1); });
        ck('07:00 완료 → 「이 건인가요?」(12/31 싣고 오늘 내림) · 완료 기록 날짜 = 실제 누른 날 1/1', await M.p.evaluate(() => [!!document.getElementById('lg-dup-modal'), loadDeliveryDone()[1], loadDeliveryDone()[3]].join(' ')), 'true 2027-01-01 2026-12-31');
        await M.p.evaluate(() => lgDupPick(0)); await M.p.waitForTimeout(200);
        ck('고르면 내리는 날 = 1/1(실제 누른 날) · 「내리는 날을 오늘로」 물음', await M.p.evaluate(() => lgAll().n1.ddate + ' ' + !!lgAll().n1.stop) + ' ' + M.p.__dlg.some((d) => /내리는 날을 오늘\(01\/01\)로/.test(d)), '2027-01-01 true true');
        await M.p.evaluate(() => { document.querySelectorAll('.modal,#ledger-modal').forEach((x) => { if (x.id === 'ledger-modal') x.remove(); }); renderDrive(); });
        await M.p.waitForTimeout(100);
        const st3 = await M.p.evaluate(() => { try { dayRollCheck(); } catch (e) {} return [cargoRunDay() || '-', currentDay].join(' '); });
        ck('★ 그날 곳을 다 완료 → 운행 끝 · 이제 요일이 금(1/1)으로 넘어감', st3, '- 금');
      }
      await M.ctx.close();
    }
    {
      const M = await page(b, fileNew, '2026-12-31T22:00:00+09:00'); await asCargo(M.p);
      await M.p.evaluate(async () => { await lgPut({ id: 'm1', date: '2026-12-31', client: '바른로지스', fare: 50000, vat: 'add', recv: { st: 'none' }, pays: [] }); switchTab('drive'); currentDay = todayDay(); markDeliveryDone(3); lgAfterDone(3); if (document.getElementById('lg-dup-modal')) closeLgDup(); const lm = document.getElementById('ledger-modal'); if (lm) lm.remove(); });
      await M.p.clock.setSystemTime(new Date('2027-01-01T11:59:00+09:00'));
      ck('다 못 끝낸 채 1/1 11:59 — 아직 운행 중(목 · 운행 날 12/31)', await M.p.evaluate(() => { try { dayRollCheck(); } catch (e) {} return [cargoRunDay() || '-', currentDay].join(' '); }), '2026-12-31 목');
      await M.p.clock.setSystemTime(new Date('2027-01-01T12:01:00+09:00'));
      ck('다 못 끝내도 다음 날 낮 12시가 지나면 운행 끝 → 넘어감', await M.p.evaluate(() => { try { dayRollCheck(); } catch (e) {} return [cargoRunDay() || '-', currentDay].join(' '); }), '- 금');
      await M.ctx.close();
    }

    console.log('\n════ 다른 업종 = v466 · 운행 중 판정 그대로');
    for (const biz of ['logistics', 'academy', 'public', 'delivery']) {
      const g = async (file) => { const X = await page(b, file, '2026-12-31T23:30:00+09:00', '?org=' + biz + '_demo'); const r = await X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); const tabs = getOrderedAdminTabs().map((t) => t.id).join(','); const nav = document.getElementById('admin-nav').innerHTML; switchTab('drive'); try { sendDepartNotify(); } catch (e) {} return tabs + '|' + nav + '|' + verDriving() + '|' + viewingToday() + '|' + localStorage.getItem('tkd_solorun__' + getFbOrgId()); }); await X.ctx.close(); return r; };
      ck('  ' + biz + ' 탭 줄 · 운행 중 판정 · 혼자 운행 칸 없음 = v466', (await g(fileNew)) === (await g(fileOld)), true);
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
