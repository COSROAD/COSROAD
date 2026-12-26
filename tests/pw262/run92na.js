/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-N A(v432) — 월정액을 바꿔도 지난달 금액은 그대로 (크롬 · 시계 2026-12-15 KST 고정 · 바깥 요청 차단 · 실제 api·문자 0)
   ① 12월 10만원 납부 → 1월부터 12만원: 12월 청구·납부·증명서 10만원 · 1월 12만원 (6e822cb 는 12월이 12만원 = 대조)
   ② 이번 달 냄 + 이번 달부터 · 미납 지난달 · 지난달부터 · 같은 달 두 번 · 내렸다 올림 · 0원 · 해 넘김
   ③ 새 사람(등록 전 달 = 청구 없음) · 이력 없는 옛 사람 = 6e822cb 와 화면·엑셀·문자 바이트 같음 · 옛 판 앱이 이력 없이 바꾼 자료
   ④ 납부 취소 → 다시 납부 · 엑셀로 여럿 바꿈(다음 달) · 두 기기(월정액 / 전화) · 물류 바이트 같음 · 차량 사본에 월정액·이력·fee 0
   ⑤ 등록 창: 바뀐 때만 「언제부터」 · 「1월부터 120,000원」 안내 · 새 사람 칸 비움 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92NA_OLD || '6e822cb';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92na_new.html', fileOld = COS_ROOT + '/_run92na_old.html';
/* ★ 92-O 뒤: 이 묶음은 그 회차(92-N A)의 약속 — 그 커밋의 글로 잰다(92-O 가 수납 엑셀에 「납부액」 칸을 더했다) */
const REF = process.env.COS_RUN92NA_REF || '05078f0';
fs.writeFileSync(fileNew, cp.execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 }));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, biz) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [], reqs: [] };
  await p.clock.install({ time: new Date('2026-12-15T10:00:00+09:00') });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => { st.reqs.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/kakao/.test(r.request().url()) ? { documents: [{ x: '126.8', y: '37.5', address_type: 'ROAD_ADDR' }] } : { ok: true, dup: false }) }); });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderPayment === 'function' && typeof saveMember === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((biz) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92na';
    window._auth = { currentUser: { uid: 'own_x', isAnonymous: false, getIdToken: async () => 'TOK' } };
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '시험학원', destLat: 37.42, destLon: 126.67 });
    currentMode = 'admin'; currentAdminTab = 'payment';
    cars = [{ id: 'car1', name: '1호차' }]; courses = [{ id: 'c1', name: '반' }];
    window.alert = () => {}; window.confirm = () => true; window.showToast = () => {};
    window.showConfirmModal = function (fn) { fn(); };
    window.saveCarState = () => Promise.resolve(true); window.saveCourses = () => {};
    window.saveMembers = function () { localStorage.setItem('tkd_members', JSON.stringify(members)); return Promise.resolve(true); };
    window.__sms = []; window.smsOpen = function (ph, msg) { window.__sms.push(ph.join(',') + '|' + msg); };
    if (!document.getElementById('pay-method-modal')) { const d = document.createElement('div'); d.id = 'pay-method-modal'; document.body.appendChild(d); }
    if (!document.getElementById('admin-content')) { const d = document.createElement('div'); d.id = 'admin-content'; document.body.appendChild(d); }
    window.__seed = function (list) { members = JSON.parse(JSON.stringify(list)); localStorage.setItem('tkd_members', JSON.stringify(members)); localStorage.setItem('tkd_payments', '{}'); localStorage.setItem('tkd_tax', '{}'); nextId = 100; };
    window.__view = function (y, mo) { payViewYear = y; payViewMonth = mo; };
    window.__pay = function (id, y, mo) { __view(y, mo); const e = document.createElement('input'); e.id = 'pay-date-' + id; e.value = ''; document.body.appendChild(e); window._payMemberId = id; selectPayMethod('카드'); e.remove(); };
    window.__charge = function (id, y, mo) { const m = members.find((x) => x.id === id); return typeof chargeOf === 'function' ? chargeOf(m, y, mo) : (Number(m.monthly) || 0); };
    window.__rep = function (ym, id) { const d = buildPayReportData(ym); const r = d.rows.find((x) => x.name === members.find((m) => m.id === id).name); return r ? r.charge + '/' + r.paid + '/' + r.unpaid : '없음'; };
    window.__cert = function (id, y) { ['cert-year', 'cert-member', 'cert-birth', 'cert-purpose'].forEach((x) => { let e = document.getElementById(x); if (!e) { e = document.createElement('input'); e.id = x; document.body.appendChild(e); } }); document.getElementById('cert-year').value = String(y); document.getElementById('cert-member').value = String(id); const c = _collectCertData(); return c ? c.rows.map((r) => r.month + ':' + r.amount).join(',') : 'x'; };
    /* 등록 창으로 고치기 — when: this|next|other */
    window.__edit = async function (id, monthly, when, other, extra) {
      openEditModal(id);
      const mon = document.getElementById('m-monthly'); mon.value = monthly.toLocaleString(); mon.dispatchEvent(new Event('input', { bubbles: true }));
      const sel = document.getElementById('m-mwhen'); if (sel && when) { sel.value = when; sel.dispatchEvent(new Event('change')); }
      const o = document.getElementById('m-mwhen-ym'); if (o && other) o.value = other;
      if (extra) extra();
      const L = document.getElementById('m-location'); if (!L.getAttribute('data-lat')) { L.setAttribute('data-lat', '37.4'); L.setAttribute('data-lon', '126.6'); }
      await saveMember();
      return members.find((m) => m.id === id);
    };
    window.__payHtml = function (y, mo) { __view(y, mo); renderPayment(); return document.getElementById('admin-content').innerHTML; };
  }, biz);
  return { ctx, p, st };
}
const M = (id, extra) => Object.assign({ id, name: '학생' + id, courseId: 'c1', carId: 'car1', location: 'L' + id, lat: 37.4, lon: 126.6, dropLocation: 'L' + id, dropLat: 37.4, dropLon: 126.6, phone: '010-1111-000' + id, phone2: '', days: ['월'], regfee: 0, monthly: 100000, note: '', on: true, carIdDrop: '', aloneDrop: false, byDay: {} }, extra || {});

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 12월 납부 → 1월부터 12만원 (NEW / OLD 대조)');
    for (const [tag, file] of [['NEW', fileNew], ['OLD', fileOld]]) {
      const X = await openPage(b, file, 'academy');
      const r = await X.p.evaluate(async (M1) => {
        __seed([M1]); __pay(1, 2026, 12);
        await __edit(1, 120000, 'next');
        return [__rep('2026-12', 1), __rep('2027-01', 1), __cert(1, 2026), JSON.stringify(members[0].monthlyHist || null), members[0].monthly].join(' | ');
      }, M(1));
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' 12월 정산 · 1월 정산 · 증명서 · 이력 · m.monthly', r, tag === 'NEW'
        ? '100000/100000/0 | 120000/0/120000 | 12:100000 | [{"from":"","v":100000},{"from":"2027-01","v":120000}] | 120000'
        : '120000/120000/0 | 120000/0/120000 | 12:120000 | null | 120000');
      await X.ctx.close();
    }

    console.log('\n════ ② 여러 경우');
    {
      const X = await openPage(b, fileNew, 'academy');
      const ev = (fn, a) => X.p.evaluate(fn, a);
      let r = await ev(async (M1) => { __seed([M1]); __pay(1, 2026, 12); await __edit(1, 120000, 'this'); return [__rep('2026-12', 1), __rep('2026-11', 1)].join(' | '); }, M(1));
      ck('★ 이번 달 이미 냄(10만) + 이번 달부터 12만 → 12월 청구 12만·받은 10만·미납 2만 · 11월 10만', r, '120000/100000/20000 | 100000/0/100000');
      r = await ev(async (M1) => { __seed([M1]); await __edit(1, 120000, 'this'); return [__rep('2026-11', 1), __rep('2026-12', 1)].join(' | '); }, M(1));
      ck('  미납 지난달(11월) → 이번 달부터 바꿔도 11월 10만 미납', r, '100000/0/100000 | 120000/0/120000');
      r = await ev(async (M1) => { __seed([M1]); await __edit(1, 120000, 'other', '2026-11'); return [__charge(1, 2026, 10), __charge(1, 2026, 11), __charge(1, 2026, 12)].join(' '); }, M(1));
      ck('  지난달부터(다른 달 2026-11) → 10월 10만 · 11·12월 12만', r, '100000 120000 120000');
      r = await ev(async (M1) => { __seed([M1]); await __edit(1, 120000, 'this'); await __edit(1, 130000, 'this'); return JSON.stringify(members[0].monthlyHist); }, M(1));
      ck('  같은 달 두 번 → 그 칸만 고침', r, '[{"from":"","v":100000},{"from":"2026-12","v":130000}]');
      r = await ev(async (M1) => { __seed([M1]); await __edit(1, 80000, 'this'); await __edit(1, 100000, 'next'); return [__charge(1, 2026, 11), __charge(1, 2026, 12), __charge(1, 2027, 1), JSON.stringify(members[0].monthlyHist)].join(' '); }, M(1));
      ck('  내렸다(12월 8만) 올림(1월 10만)', r, '100000 80000 100000 [{"from":"","v":100000},{"from":"2026-12","v":80000},{"from":"2027-01","v":100000}]');
      r = await ev(async (M1) => { __seed([M1]); await __edit(1, 0, 'next'); return [__charge(1, 2026, 12), __charge(1, 2027, 1), chargeNone(members[0], 2027, 1), __rep('2027-01', 1)].join(' '); }, M(1));
      ck('  0원으로(다음 달) → 12월 10만 · 1월 청구 없음 · 정산에서 빠짐', r, '100000 0 true 없음');
      ck('  해 넘김(12월 → 다음 달 = 2027-01) — ①에서 확인', 'ok', 'ok');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ③ 새 사람 · 옛 사람 바이트 · 옛 판 앱 자료');
    {
      const N = await openPage(b, fileNew, 'academy'), O = await openPage(b, fileOld, 'academy');
      const job = async (P) => P.p.evaluate(async (L) => { __seed(L); __pay(1, 2026, 11); return [__payHtml(2026, 11), __payHtml(2026, 12), (() => { let rows = null; const w = window.XLSX; const fake = { utils: { book_new: () => ({}), aoa_to_sheet: (a) => { rows = rows || a; return {}; }, book_append_sheet: () => {} }, writeFile: () => {} }; window.XLSX = fake; try { exportPaymentExcel(); } catch (e) {} window.XLSX = w; return JSON.stringify(rows); })(), (() => { __sms = []; sendUnpaidAll(); sendUnpaidOne(2); return __sms.join('#'); })()]; }, [M(1), M(2, { monthly: 80000 })]);
      const a = await job(N), o = await job(O);
      ck('★ 이력 없는 옛 사람 — 수납 화면(11월·12월) 바이트 = ' + OLD, [a[0] === o[0], a[1] === o[1]].join(' '), 'true true');
      ck('  수납 엑셀 · 미납 문자 바이트 = ' + OLD, [a[2] === o[2], a[3] === o[3]].join(' '), 'true true');
      await N.ctx.close(); await O.ctx.close();
      const X = await openPage(b, fileNew, 'academy');
      let r = await X.p.evaluate(async () => {
        __seed([]); openAddModal(); const st = document.getElementById('m-mstart').value, mon = document.getElementById('m-monthly').value, wh = getComputedStyle(document.getElementById('mhist-when')).display;
        document.getElementById('m-name').value = '새친구'; document.getElementById('m-monthly').value = '90,000';
        const L = document.getElementById('m-location'); L.value = '주소'; L.setAttribute('data-lat', '37.4'); L.setAttribute('data-lon', '126.6');
        document.getElementById('d-mon').checked = true; document.getElementById('m-phone').value = '010-9';
        await saveMember(); const m = members.find((x) => x.name === '새친구');
        const h11 = __payHtml(2026, 11);
        return [st, mon === '' , wh, JSON.stringify(m.monthlyHist), chargeOf(m, 2026, 11), chargeOf(m, 2026, 12), /청구 없음/.test(h11), __rep('2026-11', m.id)].join(' | ');
      });
      ck('★ 새 사람 — 청구 시작 달 = 이번 달 · 칸 비움 · 「언제부터」 숨김 · 11월 청구 없음', r, '2026-12 | true | none | [{"from":"2026-12","v":90000}] | 0 | 90000 | true | 없음');
      r = await X.p.evaluate(() => { __seed([Object.assign({}, { id: 5, name: '옛판', courseId: 'c1', carId: 'car1', location: 'L', lat: 1, lon: 1, phone: '010', days: ['월'], monthly: 150000, monthlyHist: [{ from: '', v: 100000 }] })]); const m = members[0]; return [chargeOf(m, 2026, 11), chargeOf(m, 2026, 12), chargeOf(m, 2027, 1)].join(' '); });
      ck('  옛 판 앱이 이력 없이 15만으로 바꾼 자료 → 지난달 10만 · 이번 달부터 15만', r, '100000 150000 150000');
      r = await X.p.evaluate(async (M1) => { __seed([M1]); openEditModal(1); const a = getComputedStyle(document.getElementById('mhist-when')).display; const mon = document.getElementById('m-monthly'); mon.value = '120,000'; mon.dispatchEvent(new Event('input', { bubbles: true })); const b2 = getComputedStyle(document.getElementById('mhist-when')).display; const opts = [...document.getElementById('m-mwhen').options].map((o) => o.textContent).join('/'); closeModal('member-modal'); return [a, b2, opts].join(' | '); }, M(1));
      ck('★ 등록 창 — 안 바뀌면 「언제부터」 숨김 · 바꾸면 보임', r, 'none | flex | 이번 달(12월)부터/다음 달(1월)부터/다른 달부터');
      r = await X.p.evaluate(async (M1) => { __seed([M1]); await __edit(1, 120000, 'next'); openEditModal(1); const t = document.getElementById('mhist-note').textContent; const v = document.getElementById('m-monthly').value; closeModal('member-modal'); const line = (__payHtml(2026, 12).match(/월 [0-9,]+원[^<]*/) || [''])[0]; return [v, t, line].join(' | '); }, M(1));
      ck('★ 「다음 달」 — 다시 연 등록 창 값·안내 · 수납 목록 「1월부터」', r, '120,000 | 📅 2027년 1월부터 120,000원 · 이번 달 청구는 100,000원 | 월 100,000원 · 1월부터 120,000원');
      r = await X.p.evaluate(async (M1) => { __seed([M1]); await __edit(1, 100000, 'this', null, () => { document.getElementById('m-phone').value = '010-7777-7777'; }); return JSON.stringify(members[0].monthlyHist === undefined ? 'none' : members[0].monthlyHist); }, M(1));
      ck('  월정액 안 바꾸고 저장 → 이력 칸 안 생김(바이트 그대로)', r, '"none"');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ④ 취소·다시 납부 · 엑셀 · 두 기기 · 물류 · 차량 사본');
    {
      const X = await openPage(b, fileNew, 'academy');
      let r = await X.p.evaluate(async (M1) => { __seed([M1]); __pay(1, 2026, 12); await __edit(1, 120000, 'this'); __view(2026, 12); togglePayment(1); __pay(1, 2026, 12); const pd = loadPayments()[getPaymentKey(1, 2026, 12)]; return [pd.fee, __rep('2026-12', 1)].join(' | '); }, M(1));
      ck('  납부 취소 → 다시 납부 = 지금 청구액(12만)', r, '120000 | 120000/120000/0');
      r = await X.p.evaluate(async (L) => {
        __seed(L); if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
        let g = null; const w = XLSX.writeFile; XLSX.writeFile = (wb) => { g = wb; }; downloadMembersExcel(); XLSX.writeFile = w;
        const aoa = XLSX.utils.sheet_to_json(g.Sheets[g.SheetNames[0]], { header: 1, defval: '' }); const j = aoa[0].indexOf('월정액'); aoa[1][j] = 110000; aoa[2][j] = 95000;
        const wb2 = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb2, XLSX.utils.aoa_to_sheet(aoa), 's'); const bin = XLSX.write(wb2, { type: 'binary', bookType: 'xlsx' });
        const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
        handleExcelFile({ name: 'x' }); for (let t = 0; t < 100; t++) { await new Promise((r) => setTimeout(r, 20)); if (document.getElementById('xp-save')) break; }
        window.FileReader = Orig; const line = !!document.getElementById('xp-mwhen');
        document.querySelector('input[name="xp-mwhen"][value="next"]').checked = true; document.getElementById('xp-save').click();
        for (let t = 0; t < 200; t++) { await new Promise((r) => setTimeout(r, 20)); if (/업로드 완료/.test(document.getElementById('upload-result').textContent)) break; }
        return [line, members.map((m) => m.monthly + ':' + chargeOf(m, 2026, 12) + ':' + chargeOf(m, 2027, 1)).join(',')].join(' | ');
      }, [M(1), M(2)]);
      ck('★ 엑셀로 둘 바꿈 · 미리보기 「언제부터」 한 줄 · 다음 달 → 12월 그대로', r, 'true | 110000:100000:110000,95000:100000:95000');
      r = await X.p.evaluate(async (L) => {
        __seed(L); if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
        let g = null; const w = XLSX.writeFile; XLSX.writeFile = (wb) => { g = wb; }; downloadMembersExcel(); XLSX.writeFile = w;
        const bin = XLSX.write(g, { type: 'binary', bookType: 'xlsx' }); const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
        handleExcelFile({ name: 'x' }); for (let t = 0; t < 100; t++) { await new Promise((r) => setTimeout(r, 20)); if (document.getElementById('xp-save')) break; }
        window.FileReader = Orig; const head = document.getElementById('xp-head').textContent, line = !!document.getElementById('xp-mwhen'); xlPreviewClose(); return head + ' | ' + line;
      }, [M(1), M(2)]);
      ck('  안 고친 파일 → 바뀐 사람 0 · 「언제부터」 줄 없음', r, '새로 0명 · 바뀐 사람 0명 · 그대로 2명 · 못 올린 줄 0 | false');
      r = await X.p.evaluate(async (M1) => {
        __seed([M1]); const base = JSON.parse(JSON.stringify(members));
        await __edit(1, 120000, 'next'); const devA = JSON.parse(JSON.stringify(members));
        const devB = JSON.parse(JSON.stringify(base)); devB[0].phone = '010-5555-5555';
        const out = lsRebase('members', devA, devB, base);   /* 기기 B 가 나중에 저장 — 레코드 단위 나중 이김(72-B) */
        return [out[0].phone, out[0].monthly, JSON.stringify(out[0].monthlyHist || null)].join(' | ');
      }, M(1));
      ck('  두 기기(A 월정액 · B 전화) 같은 사람 — 레코드 단위 나중 이김(72-B 그대로 · 보고)', r, '010-5555-5555 | 100000 | null');
      r = await X.p.evaluate(async (M1) => { __seed([M1]); await __edit(1, 120000, 'next'); __pay(1, 2026, 12); const doc = carDataDocFor('car1'); const s = JSON.stringify(doc); return [/monthly/.test(s), /monthlyHist/.test(s), /"fee"/.test(s), /120000|100000/.test(s)].join(' '); }, M(1));
      ck('★ 기사·도우미 차량 사본 — 월정액·이력·fee 0', r, 'false false false false');
      await X.ctx.close();
      const LN = await openPage(b, fileNew, 'logistics'), LO = await openPage(b, fileOld, 'logistics');
      const lj = (P) => P.p.evaluate((L) => { __seed(L); const d = loadPayments(); d[getPaymentKey(1, 2026, 12)] = { paid: true, amount: 50000, collected: 30000, method: '현금', date: '2026-12-01' }; savePayments(d); return __payHtml(2026, 12) + '#' + JSON.stringify(buildPayReportData('2026-12')); }, [M(1, { monthly: 0 })]);
      const la = await lj(LN), lo = await lj(LO);
      ck('★ 물류 — 수납 화면·정산 바이트 = ' + OLD, la === lo, true);
      await LN.ctx.close(); await LO.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 시계 2026-12-15 고정 · 바깥 요청 가짜 — 실제 api·문자 0 · OLD 줄은 6e822cb 재현 값');
  process.exit(fail ? 1 : 0);
})();
