/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드97-C 다(v460) 실제 크롬 — 개인화물 거래명세서 「받은 돈」·「뗀 돈」 두 줄 (결과_96C 제안 1)
   ① 옛 판(97-C 나 v459)에서 재현 — 뗀 돈까지 「입금(수금)」 한 줄로 찍힘
   ② 새 판 — 인쇄(명세서)·영수증·월말 정산(화면·엑셀 두 장) 모두 받은 돈·뗀 돈 따로 · 합 = 수금 · 잔액 그대로 · 뗀 돈 0 이면 줄 없음 · 일부 받음
   ③ 물류 — 같은 자료로 인쇄 글·영수증 줄·정산 엑셀 = 옛 판 바이트
   ★ 바깥 요청 차단 · 실서버·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN97C_OLD || require('../thisref.js').thisRef(459) || '';
const NEW_REF = process.env.COS_RUN97C_NEW || require('../thisref.js').thisRef(460) || '';
const fileNew = COS_ROOT + '/_run97c_new.html', fileOld = COS_ROOT + '/_run97c_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
async function page(b, file) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => d.accept());
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('**', (r) => (r.request().url().startsWith('file://') || /xlsx\.full/.test(r.request().url()) ? r.fallback() : r.abort()));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof buildInvoiceDoc === 'function' && typeof lgPut === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function run(b, file, sub) {
  const X = await page(b, file);
  const out = await X.p.evaluate(async (sub) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._userBizSub = sub; window._userOrgId = 'logistics_t97c'; window._firstSyncOk = true; currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); orgSettings.name = '김차주'; orgSettings.bankAccount = '농협 123'; cars = loadCars(); courses = [];
    members = [{ id: 1, name: '바른로지스', phone: '032-555-1000', on: true }, { id: 2, name: '한서해', phone: '032-555-2000', on: true }];
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.showToast = function () {}; window._db = null; _lgLoaded = true;
    window.__xw = []; XLSX.writeFile = function (wb) { window.__xw.push(wb); };
    window.finishExcelExport = function (sheets, name, wb) { window.__xw.push(wb); };
    const ym = todayStr().slice(0, 7), d = ym + '-10', d2 = ym + '-12';
    /* 명세서 A: 장부 둘(별도 100,000·뗀 돈 10,000·일부 30,000 / 면세 50,000 안 받음) · B: 장부 하나(별도 20,000 다 받음 · 뗀 돈 0) */
    await lgPut({ id: 'a1', date: d, client: '바른로지스', memberId: 1, fare: 100000, vat: 'add', fee: 10000, recv: { st: 'part', amt: 30000, date: d } });
    await lgPut({ id: 'a2', date: d, client: '바른로지스', memberId: 1, fare: 50000, vat: 'free', recv: { st: 'none' } });
    await lgPut({ id: 'b1', date: d2, client: '한서해', memberId: 2, fare: 20000, vat: 'add', recv: { st: 'all', date: d2 } });
    const mk = async (ids) => { _lgView.pick = {}; ids.forEach((i) => { _lgView.pick[i] = 1; }); lgInvoiceGo(); saveInvoice(); await new Promise((r) => setTimeout(r, 200)); return loadInvoices()[0]; };
    const A = await mk(['a1', 'a2']), B = await mk(['b1']);
    const rc = (iv) => (buildReceiptLines(iv.id) || []).filter((l) => l.t === 'lr').map((l) => l.l + '=' + l.r).join(' | ');
    const doc = (iv) => { const r = buildInvoiceDoc(iv.id); return (r && r.body) || ''; };
    const bal = (h) => ((h.match(/<table class="inv-bal">[\s\S]*?<\/table>/) || [''])[0]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    settleYm = ym; renderSettlementModal(); const sm = document.getElementById('settle-modal'); const scr = sm ? sm.querySelector('table').innerText.replace(/\s+/g, ' ') : ''; sm && sm.remove();
    exportSettlement(ym); const wb = window.__xw[window.__xw.length - 1];
    const sheet = (n) => { const ws = wb.Sheets[n]; return XLSX.utils.sheet_to_json(ws, { header: 1 }).map((r) => r.join(',')).join(' / '); };
    const f = (n, a) => (wb.Sheets[n][a] || {}).f || '';
    return { recA: rc(A), recB: rc(B), balA: bal(doc(A)), balB: bal(doc(B)), docA: doc(A).replace(/inv_\d+/g, 'inv_N'), scr, s1: sheet('정산요약'), s2: sheet('명세서목록'), fA: f('정산요약', 'E5') + ' ' + f('명세서목록', 'I3'), fL: f('정산요약', 'D5') + ' ' + f('명세서목록', 'H3') };
  }, sub);
  out.errs = X.p.__errs.join(' / ');
  await X.ctx.close();
  return out;
}
(async () => {
  const b = await chromium.launch();
  try {
    const O = await run(b, fileOld, 'cargo'), N = await run(b, fileNew, 'cargo');
    console.log('\n════ ① 옛 판 ' + OLD_REF.slice(0, 7) + ' — 재현');
    ck('영수증 A — 뗀 돈까지 「입금 40,000」 한 줄(받은 돈은 30,000)', /입금=40,000/.test(O.recA) && !/받은 돈|뗀 돈/.test(O.recA), true);
    ck('명세서 A — 「입금액 40,000」', /입금액 40,000/.test(O.balA), true);
    console.log('\n════ ② 새 판');
    ck('영수증 A — 받은 돈 30,000 · 뗀 돈 10,000 · 현잔액 120,000(옛 판과 같음)', [/받은 돈=30,000/.test(N.recA), /뗀 돈\(수수료·산재\)=10,000/.test(N.recA), /입금=/.test(N.recA), (N.recA.match(/현잔액=([\d,]+)/) || [])[1], (O.recA.match(/현잔액=([\d,]+)/) || [])[1]].join(' '), 'true true false 120,000 120,000');
    ck('영수증 B — 뗀 돈 0 → 받은 돈 줄만', [/받은 돈=22,000/.test(N.recB), /뗀 돈/.test(N.recB)].join(' '), 'true false');
    ck('명세서 A — 받은 돈 30,000 · 뗀 돈 10,000 · 현잔액 옛 판과 같음', [/받은 돈 30,000/.test(N.balA), /뗀 돈 10,000/.test(N.balA), (N.balA.match(/현잔액 ([\d,]+)/) || [])[1] === (O.balA.match(/현잔액 ([\d,]+)/) || [])[1]].join(' '), 'true true true');
    ck('명세서 B — 뗀 돈 줄 없음', /뗀 돈/.test(N.balB), false);
    ck('월말 정산 화면 — 받은 돈·뗀 돈 칸 · 당월 미수 = 매출 − 받은 돈 − 뗀 돈', [/받은 돈 뗀 돈 당월 미수/.test(N.scr), /바른로지스 160,000 30,000 10,000 120,000/.test(N.scr) || N.scr].join(' '), 'true true');
    ck('월말 정산 엑셀 — 두 장 머리 · 수식(B−C−D · F−G−H)', [/거래처,매출,받은 돈,뗀 돈,당월 미수/.test(N.s1), /합계,받은 돈,뗀 돈,잔액/.test(N.s2), N.fA].join(' '), 'true true B5-C5-D5 F3-G3-H3');
    console.log('     (참고: 매출 160,000 = 110,000 + 50,000 · 실제 장부 미수 120,000 — 받은 날·명세서 날짜가 같은 달)');
    const OL = await run(b, fileOld, ''), NL2 = await run(b, fileNew, '');
    console.log('\n════ ③ 물류 — 옛 판 바이트');
    ck('물류 영수증·명세서·정산 화면·엑셀 두 장·수식 = 옛 판', ['recA', 'recB', 'docA', 'scr', 's1', 's2', 'fL'].every((k) => OL[k] === NL2[k]), true);
    ck('  오류 0(넷)', [O.errs, N.errs, OL.errs, NL2.errs].join(''), '');
  } finally {
    await b.close();
    try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {}
  }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
