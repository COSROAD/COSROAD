/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드100-A4(v473) 실제 크롬 — 신고 자료 고침 (개인화물 · 가짜 자료 · 바깥 차단 · 실서버·국세청·홈택스·발송 0)
   ① 인쇄물: 명세 5/60/300줄 A4 PDF — 쪽마다 아래 한 줄 · 그 줄과 겹치는 글 0 · 거의 빈 쪽 0 · 날짜 한 줄 · 모든 줄 글이 보임 (재현 v472 → 고침)
   ② 첫 동기화 전이면 안 만듦 + 못 읽은 것 (재현 → 고침) ③ 점검 「계산서 작성일자와 내린 날의 달이 다른 운임」
   ④ (3)·(4) 나누기 ⑤ 알선 수수료 증빙 ⑥ 사진 이름 무작위 32자 · 바꾸거나 지운 뒤 옛 파일 지움(다른 기록이 쓰면 안 지움 · 저장 실패면 안 지움)
   ⑦ 물류·학원·공공 = v472
   ★ PDF 읽기는 PyMuPDF(COS_PYLIB — 저장소 밖 · 없으면 ① 은 「도구 없음」으로 실패) */
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const { execSync, execFileSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 220) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN100F_OLD || require('../thisref.js').thisRef(472) || '94e9976';
const NEW_REF = process.env.COS_RUN100F_NEW || require('../thisref.js').thisRef(473) || '';
const fileNew = COS_ROOT + '/_run100f_new.html', fileOld = COS_ROOT + '/_run100f_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_SHOT_DIR || '';
const TMP = fs.mkdtempSync(os.tmpdir() + '/r100f_');
const PYLIB = process.env.COS_PYLIB || (() => { try { execFileSync('python', ['-c', 'import pymupdf'], { stdio: 'ignore' }); return '.'; } catch (e) { return ''; } })();   /* PyMuPDF 가 python 에 깔려 있으면 그대로 */
/* PDF 쪽마다: 글자 수 · 아래 줄 수 · 아래 줄과 겹친 글 · 꺾인 날짜 — 쓰는 법은 파일 끝 PY */
const PY = [
  'import sys, re, json', 'import pymupdf as fitz', 'doc = fitz.open(sys.argv[1]); NOTE = "신고를 돕는 정리 자료예요"; out = []',
  'for i, pg in enumerate(doc):',
  '    t = pg.get_text("text"); ws = pg.get_text("words"); fb = [b for b in pg.get_text("blocks") if NOTE in b[4]]',
  '    ov = 0',
  '    for b in fb:',
  '        for w in ws:',
  '            if w[4] in b[4]: continue',
  '            if not (w[2] <= b[0] or w[0] >= b[2] or w[3] <= b[1] + 0.5 or w[1] >= b[3] - 0.5): ov += 1',
  '    body = len(re.sub(r"\\s", "", t)) - (len(re.sub(r"\\s", "", fb[0][4])) if fb else 0)',
  '    out.append({"chars": body, "foot": len(fb), "over": ov, "broken": len([l for l in t.split("\\n") if re.search(r"\\d{4}-\\d{2}-\\s*$", l)])})',
  'print(json.dumps({"pages": out, "text": "".join(p.get_text("text") for p in doc)}, ensure_ascii=False))'
].join('\n');
fs.writeFileSync(TMP + '/chk.py', PY);
function pdfInfo(pdfPath) {
  const r = execFileSync('python', ['-W', 'ignore', TMP + '/chk.py', pdfPath], { env: Object.assign({}, process.env, { PYTHONPATH: PYLIB, PYTHONIOENCODING: 'utf-8' }), maxBuffer: 64 << 20 }).toString();
  return JSON.parse(r);
}
async function page(b, file, when) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = []; p.__ans = true;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); if (p.__ans) d.accept(); else d.dismiss(); });
  if (when) await p.clock.install({ time: new Date(when) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderTax === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function asBiz(p, biz) {
  await p.evaluate((biz) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz === 'cargo' ? 'logistics' : biz; window._userBizSub = biz === 'cargo' ? 'cargo' : ''; window._userOrgId = biz + '_t100f'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); orgSettings.name = '김차주화물'; cars = [{ id: 'car1', name: '1호차', number: '12가3456' }]; courses = [];
    localStorage.setItem('tkd_cars__' + getFbOrgId(), JSON.stringify(cars));
    window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: function () { return { key: arguments[arguments.length - 1] }; },
      getDoc: async function () { return { exists: () => false, data: () => null }; },
      runTransaction: async function (db, fn) { const tx = { get: async () => ({ exists: () => false, data: () => null }), set: () => {} }; return fn(tx); }
    });
    window.__csOk = true;
    ['saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.saveCarState = function () { return Promise.resolve(window.__csOk); };
    window.showToast = function () {};
    members = [{ id: 3, name: '바른로지스', location: '인천 서구', lat: 37.5, lon: 126.6, on: true, days: ['월', '화', '수', '목', '금', '토', '일'], carId: 'car1' }];
    localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members));
    switchTab('admin'); _lgLoaded = true; _lgRows = {};
    /* 가짜 Storage — 올린 이름·지운 주소를 적음 */
    window.__up = []; window.__del = [];
    window._storage = {};
    window._storageFns = Object.assign({}, window._storageFns || {}, {
      storageRef: (st, p) => ({ p }),
      uploadString: async (ref) => { window.__up.push(ref.p); return { ref }; },
      getDownloadURL: async (ref) => 'https://firebasestorage.googleapis.com/v0/b/x/o/' + encodeURIComponent(ref.p) + '?alt=media',
      deleteObject: async (ref) => { window.__del.push(ref.p); }
    });
  }, biz);
}
/* 1년치 + 2기 명세 n 줄(차계부 주유 · 카드) */
async function seed(p, n) {
  await p.evaluate((n) => {
    _lgRows = {
      L1: { id: 'L1', date: '2026-02-03', client: '바른로지스', memberId: 3, from: '인천', to: '대전', fare: 200000, vat: 'add', bill: { st: 'done', date: '2026-02-03' }, fee: 20000, ins: 1000, toll: 11000, park: 3000, costEv: { toll: { k: 'card', sup: 11000, vat: 0 } }, at: 1 },
      L2: { id: 'L2', date: '2026-06-30', ddate: '2026-07-01', client: '새마유통', from: '평택', to: '수원', fare: 110000, vat: 'inc', bill: { st: 'skip' }, etc: 5500, wht: 3300, costEv: { etc: { k: 'cash', sup: 5000, vat: 500 } }, at: 2 },
      L3: { id: 'L3', date: '2026-08-10', client: '바른로지스', memberId: 3, from: '김포', to: '부천', fare: 50000, vat: 'free', at: 3 }
    };
    const recs = [];
    for (let i = 0; i < n; i++) { const d = new Date(Date.UTC(2026, 6, 1) + (i % 180) * 86400000).toISOString().slice(0, 10); recs.push({ id: 'f' + i, carId: 'car1', type: 'fuel', date: d, amount: 11000 + i, liters: 10, item: '주유', ev: { k: 'card', sup: 10000 + i, vat: 1000 } }); }
    localStorage.setItem('tkd_carlog', JSON.stringify({ plans: {}, records: recs }));
    localStorage.setItem('tkd_tax', JSON.stringify({ '2026_08': { income: [{ name: '용달 운임(카드)', category: '용달 운임', amount: 33000, date: '2026-08-20', taxType: '과세', method: '카드' }], expense: [] } }));
  }, n);
}
async function printPdf(X, tag) {
  const [pop] = await Promise.all([X.ctx.waitForEvent('page'), X.p.evaluate(() => { switchAdminTab('tax'); taxTab = 'report'; _rpView = { y: 2026, p: 'h2' }; renderTax(); rpPrint(); })]);
  await pop.waitForLoadState('domcontentloaded');
  const f = TMP + '/' + tag + '.pdf';
  fs.writeFileSync(f, await pop.pdf({ format: 'A4', preferCSSPageSize: true }));
  if (SHOT) fs.copyFileSync(f, SHOT + '/' + tag + '.pdf');
  await pop.close();
  return f;
}
(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 인쇄물 — 명세 5 / 60 / 300 줄 A4 PDF');
    if (!PYLIB || !fs.existsSync(PYLIB)) { fail++; console.log('  ✘ PDF 읽는 도구(COS_PYLIB · PyMuPDF) 없음 — ① 을 못 잼'); }
    else {
      for (const side of ['old', 'new']) {
        for (const n of [5, 60, 300]) {
          const X = await page(b, side === 'old' ? fileOld : fileNew, '2027-01-20T10:00:00+09:00'); await asBiz(X.p, 'cargo'); await seed(X.p, n);
          const info = pdfInfo(await printPdf(X, '100f_' + side + '_' + n));
          const P = info.pages, near = P.filter((x) => x.chars < 160).length, over = P.reduce((s, x) => s + x.over, 0), broken = P.reduce((s, x) => s + x.broken, 0), feet = P.filter((x) => x.foot > 0).length;
          const allRows = Array.from({ length: n }, (_, i) => String(10000 + i).replace(/\B(?=(\d{3})+(?!\d))/g, ',')).every((v) => info.text.indexOf(v) >= 0);
          if (side === 'old') ck('(재현 v472) 명세 ' + n + '줄: 쪽 ' + P.length + ' · 아래 줄 ' + feet + '쪽 · 겹침 ' + over + ' · 꺾인 날짜 ' + broken + ' · 거의 빈 쪽 ' + near + ' → 문제 있음', over + broken + near > 0 || feet < P.length, true);
          else ck('★ 명세 ' + n + '줄: 쪽마다 아래 줄 · 겹침 0 · 꺾인 날짜 0 · 거의 빈 쪽 0 · 모든 줄 보임', [feet === P.length, over, broken, near, allRows].join(' '), 'true 0 0 0 true');
          await X.ctx.close();
        }
      }
    }

    console.log('\n════ ② 첫 동기화 전 — 기름값·보험료가 빠진 자료');
    for (const side of ['old', 'new']) {
      const X = await page(b, side === 'old' ? fileOld : fileNew, '2027-01-20T10:00:00+09:00'); await asBiz(X.p, 'cargo'); await seed(X.p, 3);
      const r = await X.p.evaluate(() => { window._firstSyncOk = false; switchAdminTab('tax'); taxTab = 'report'; renderTax(); const w = document.getElementById('rp-wait'), m = document.getElementById('rp-miss'); return [!!w, !!document.getElementById('rp-vat'), m ? m.textContent : ''].join(' | '); });
      if (side === 'old') ck('(재현 v472) 첫 동기화 전에도 자료가 나옴(안내 없음)', r, 'false | true | ');
      else ck('★ 첫 동기화 전 → 안 만듦 · 못 읽은 것: 차계부·세무관리·거래처', r, 'true | false | 아직 못 읽은 것: 차계부·세무관리·거래처(첫 동기화가 아직 안 끝남)');
      if (side === 'new') ck('  장부도 덜 읽었으면 둘 다 적음', await X.p.evaluate(() => { _lgPartial = true; renderTax(); const t = document.getElementById('rp-miss').textContent; _lgPartial = false; window._firstSyncOk = true; renderTax(); return t + ' → ' + !!document.getElementById('rp-vat'); }), '아직 못 읽은 것: 차계부·세무관리·거래처(첫 동기화가 아직 안 끝남) · 운행 장부(서버에서 다 못 읽음) → true');
      await X.ctx.close();
    }

    const X = await page(b, fileNew, '2027-01-20T10:00:00+09:00'); await asBiz(X.p, 'cargo'); await seed(X.p, 3);
    console.log('\n════ ③ 점검 — 계산서 작성일자와 내린 날의 달이 다른 운임');
    ck('작성 2027-01-05 · 내린 날 2026-12-27 → 2027 1기 점검에 · 해가 달라요 · 셈은 작성일자', await X.p.evaluate(() => { _lgRows.L9 = { id: 'L9', date: '2026-12-27', client: '바른로지스', memberId: 3, fare: 100000, vat: 'add', bill: { st: 'done', date: '2027-01-05' }, at: 9 }; _rpView = { y: 2027, p: 'h1' }; const D = rpData(), c = D.checks.find((x) => x.key === 'bdiff'); const r = [c.title, c.list.map((x) => x.t).join('/'), D.vat.g('s1').n + '/' + D.vat.g('s1').sup].join(' | '); delete _lgRows.L9; _rpView = { y: 2026, p: 'h2' }; return r; }), '계산서 작성일자와 내린 날의 달이 다른 운임 | 작성 2027-01-05 · 내린 날 2026-12-27 · 해가 달라요 · 바른로지스 · 110,000원 | 1/100000');

    console.log('\n════ ④ (3)·(4) 나누기');
    const how = await X.p.evaluate(() => {
      switchAdminTab('ledger'); lgOpen('L2'); const s = document.getElementById('lg-bst'); const hb = document.getElementById('lg-bhow-box'); const vis = [s.value, hb.style.display];
      document.getElementById('lg-bhow').value = 'card'; const row = lgRowFromModal();
      s.value = 'done'; lgBstSync(); const vis2 = hb.style.display; closeLedgerModal();
      return [vis.join(','), vis2, JSON.stringify({ st: row.bill.st, how: row.bill.how })].join(' | ');
    });
    ck('장부 건 「안 끊는 거래」 → 받은 방법 칸 보임 · 끊음이면 숨김 · 고른 값 저장', how, 'skip, | none | {"st":"skip","how":"card"}');
    ck('카드 → (3) · 계좌·현금 → (4) · 안 고름 → (3) 또는 (4) · 세무 수입 카드 → (3)', await X.p.evaluate(() => { const g = () => { const v = rpData().vat.g; return ['s3', 's4', 's34'].map((k) => v(k).n + '/' + v(k).sup).join(' '); }; const a = g(); _lgRows.L2.bill = { st: 'skip', how: 'card' }; const b2 = g(); _lgRows.L2.bill = { st: 'skip', how: 'etc' }; const c = g(); _lgRows.L2.bill = { st: 'skip' }; return [a, b2, c].join(' ‖ '); }), '1/30000 0/0 1/100000 ‖ 2/130000 0/0 0/0 ‖ 1/30000 1/100000 0/0');
    ck('여러 건 「안 끊음」을 다시 눌러도 고른 받은 방법 그대로 · 바꾸면 새로', await X.p.evaluate(() => [JSON.stringify(lgBillMake('skip', '', { st: 'skip', how: 'card', at: 1 })), lgBillMake('skip', '', { st: 'skip', how: 'card', at: 1 }, 'etc').how, lgBillMake('done', '2026-07-01', { st: 'skip', how: 'card' }).how === undefined].join(' ')), '{"st":"skip","how":"card","at":1} etc true');

    console.log('\n════ ⑤ 알선 수수료 증빙');
    const fee = await X.p.evaluate(() => {
      const out = [];
      for (const [k, extra] of [['', ''], ['tax', ''], ['card', '']]) {
        switchAdminTab('ledger'); lgOpen('', { date: '2026-12-30', fare: 100000, vat: 'add' });
        document.getElementById('lg-fee').value = '11,000';
        if (k) evPick('lgfee', k);
        const r = lgRowFromModal(); out.push(JSON.stringify((r.costEv || {}).fee || null)); closeLedgerModal();
      }
      return out.join(' | ');
    });
    ck('안 고름 → 칸 없음 · 세금계산서 → 10,000/1,000 · 카드 → 부가세 0', fee, 'null | {"k":"tax","sup":10000,"vat":1000} | {"k":"card","sup":11000,"vat":0}');
    ck('신고 자료: 세금계산서 받은 수수료 = (10) · 안 고른 수수료 = 뗀 돈(종전) · 받을 돈 셈 그대로', await X.p.evaluate(() => { _lgRows.L1.costEv.fee = { k: 'tax', sup: 18182, vat: 1818 }; _rpView = { y: 2026, p: 'h1' }; const D = rpData(), g = D.vat.g; const r = [g('p10').n + '/' + g('p10').vat, g('taken').n + '/' + g('taken').amt, lgTaken(_lgRows.L1)].join(' '); delete _lgRows.L1.costEv.fee; _rpView = { y: 2026, p: 'h2' }; return r; }), '1/1818 1/1000 21000');

    console.log('\n════ ⑥ 사진 파일');
    const up = await X.p.evaluate(async () => { window.__up = []; await new Promise((res) => uploadDriveLogPhoto('data:image/jpeg;base64,AA', () => res(), true)); await new Promise((res) => uploadDriveLogPhoto('data:image/jpeg;base64,AA', () => res())); return window.__up.map((p) => p.split('/').pop()).join(' '); });
    ck('영수증·계기판 = ph_ + 32자(crypto) · 그 밖(사고 사진 등) 종전 이름', /^ph_[0-9a-f]{32}\.jpg [0-9]+_[0-9a-z]{6}\.jpg$/.test(up) + ' ' + up.split(' ')[0].length, 'true 39');
    const U = (n) => 'https://fs.example/orgs/logistics_t100f/drivelog-photos/ph_' + n + '.jpg';
    const ph = await X.p.evaluate(async ([u1, u2, u3]) => {
      const d = loadCarlog(); d.records.push({ id: 'o1', carId: 'car1', type: 'odo', date: '2026-12-30', odo: 1000, photo: { url: u1 } }, { id: 'e1', carId: 'car1', type: 'etc', date: '2026-12-29', amount: 5000, item: '세차', ev: { k: 'card', sup: 4545, vat: 455, photo: { url: u2 } } }, { id: 'e2', carId: 'car1', type: 'etc', date: '2026-12-27', amount: 5000, item: '세차', ev: { k: 'card', sup: 4545, vat: 455, photo: { url: u3 } } }, { id: 'e3', carId: 'car1', type: 'etc', date: '2026-12-27', amount: 5000, item: '세차', ev: { k: 'card', sup: 4545, vat: 455, photo: { url: u3 } } }); localStorage.setItem('tkd_carlog', JSON.stringify(d));
      const wait = () => new Promise((r) => setTimeout(r, 50));
      const out = [];
      window.__del = [];
      const oc = window.confirm; window.confirm = (m) => { window.__lastConfirm = m; return false; }; odoPhStart('car1', '2026-12-30'); window.confirm = oc; out.push('묻기:' + /옛 사진 파일은 지워져요/.test(window.__lastConfirm || ''));
      /* 계기판 사진 바꾸기 — 올린 뒤 그 기록에 새 주소 · 옛 주소 지움 */
      _odoPh = { carId: 'car1', ds: '2026-12-30', data: 'data:image/jpeg;base64,AA', stage: 'up', mode: '' }; odoPhPaint = function () {}; odoPhClose = function () { _odoPh = null; };
      odoPhUpload(); await wait(); await wait();
      out.push('계기판 바꿈:' + window.__del.length + ':' + (window.__del[0] || '').split('/').pop());
      /* 지우기 — 확인 창 글 · 지운 뒤 파일 */
      window.__del = []; let msg = '';
      const scm = showConfirmModal; showConfirmModal = function (fn, m) { msg = m; fn(); }; carlogDeleteRecord('e1'); await wait();
      out.push('지우기:' + /사진 파일도 지워요/.test(msg) + ':' + window.__del.map((p) => p.split('/').pop()).join(','));
      /* 같은 주소를 다른 기록이 쓰면 안 지움 */
      window.__del = []; carlogDeleteRecord('e2'); await wait(); out.push('같은 주소 남음:' + window.__del.length);
      /* 저장 실패면 안 지움 */
      window.__del = []; window.__csOk = false; carlogDeleteRecord('e3'); await wait(); out.push('저장 실패:' + window.__del.length); window.__csOk = true;
      showConfirmModal = scm;
      return out.join(' ');
    }, [U('a'), U('b'), U('c')]);
    ck('계기판 사진 바꾸면 묻고 · 저장 뒤 옛 파일 · 기록 지우면 한 줄 + 파일 · 같은 주소면 안 지움 · 저장 실패면 안 지움', ph, '묻기:true 계기판 바꿈:1:ph_a.jpg 지우기:true:ph_b.jpg 같은 주소 남음:0 저장 실패:0');
    ck('장부 건 지우기도 한 줄 + 서버에 적은 뒤 파일 · 세무 줄 지우기도 한 줄', await X.p.evaluate(async (u) => {
      _lgRows.P1 = { id: 'P1', date: '2026-12-20', client: '바른로지스', fare: 10000, vat: 'add', toll: 5000, costEv: { toll: { k: 'card', sup: 5000, vat: 0, photo: { url: u } } }, at: 11 };
      window.__del = []; let msg = ''; const lc = lgConfirm; lgConfirm = function (m, fn) { msg = m; fn(); }; const lp = lgPut; lgPut = function (t) { _lgRows[t.id] = t; return Promise.resolve({ server: true }); };
      lgDelAsk('P1'); await new Promise((r) => setTimeout(r, 50)); lgConfirm = lc; lgPut = lp;
      const a = /사진 파일도 지워요/.test(msg) + ':' + window.__del.length;
      const t = loadTaxData(); t['2026_12'] = { income: [], expense: [{ name: '통신비(카드)', category: '통신비', amount: 22000, date: '2026-12-10', ev: { k: 'card', sup: 20000, vat: 2000, photo: { url: u.replace('ph_d', 'ph_e') } } }] }; localStorage.setItem('tkd_tax', JSON.stringify(t));
      taxViewYear2 = 2026; taxViewMonth2 = 12; window.__del = []; let m2 = ''; const scm = showConfirmModal; showConfirmModal = function (fn, m) { m2 = m; fn(); }; deleteTaxRecord('expense', 0); await new Promise((r) => setTimeout(r, 50)); showConfirmModal = scm;
      return a + ' ' + /사진 파일도 지워요/.test(m2) + ':' + window.__del.length;
    }, U('d')), 'true:1 true:1');
    await X.ctx.close();

    console.log('\n════ ⑦ 물류·학원·공공 = v472 (세무 네 탭 · 차계부 기타 · 지우기 글 · 장부 0)');
    for (const biz of ['logistics', 'academy', 'public']) {
      const got = {};
      for (const side of ['old', 'new']) {
        const Z = await page(b, side === 'old' ? fileOld : fileNew, '2027-01-20T10:00:00+09:00'); await asBiz(Z.p, biz);
        got[side] = await Z.p.evaluate(() => { const o = ['monthly', 'records', 'tax', 'sched'].map((t) => { switchAdminTab('tax'); taxTab = t; taxViewYear2 = 2026; taxViewMonth2 = 11; renderTax(); return document.getElementById('admin-content').innerHTML; });
          const d = loadCarlog(); d.records.push({ id: 'x1', carId: 'car1', type: 'odo', date: '2026-12-30', odo: 5, photo: { url: 'u' } }); localStorage.setItem('tkd_carlog', JSON.stringify(d));
          let msg = ''; const scm = showConfirmModal; showConfirmModal = function (fn, m) { msg = m; }; carlogDeleteRecord('x1'); showConfirmModal = scm;
          openCarlog(); setCarlogType('etc'); o.push(document.getElementById('carlog-modal').innerHTML, msg, String(window.__lastConfirm || '')); return o.join('\n#####\n'); });
        await Z.ctx.close();
      }
      ck(biz + ' = v472 바이트', got.old === got.new ? 'same ' + got.new.length : 'diff', 'same ' + got.old.length);
    }
    ck('물류·학원·공공 문답 지식 = v472(lib/helper-kb.js 에서 cargo 줄만)', (() => { const o = execSync('git show ' + OLD_REF + ':lib/helper-kb.js', { cwd: COS_ROOT }).toString().split(/\r?\n/), n = ((NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':lib/helper-kb.js', { cwd: COS_ROOT }).toString() : fs.readFileSync(COS_ROOT + '/lib/helper-kb.js', 'utf8')).split(/\r?\n/); return n.map((l, i) => l === o[i] ? '' : l.trim().split(':')[0]).filter(Boolean).join(','); })(), 'cargo');
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 700) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
