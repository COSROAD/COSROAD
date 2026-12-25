/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-K(v428) — 품목 과세 → 명세서 줄 · 품목 추가 칸 코드·메모 · 내려받기 PIN 빈 칸 · 미리보기 안내 (크롬 · 진짜 SheetJS 0.18.5 · 바깥 요청 가짜 · 실제 api 0)
   ① 과세 글자 12가지 × 넣는 길 넷(빈 줄 채우기·새 줄·pickProduct·바코드 새 줄·새 바코드 등록) → taxType · 공급가·세액 손셈
   ② 수량 +1 은 손으로 바꾼 과세 그대로 · 작성 중인 줄·저장된 명세서 그대로 · 과세 칸 없는 옛 품목 = 117fb19 와 줄 바이트 같음
   ③ 품목 관리: 추가 칸 코드·메모·과세 · 수정 고르기 · 읽기 줄 표시 · 코드 겹침 되묻기
   ④ 엑셀 품목: 모르는 과세 글자 알림 · 양식 작성안내
   ⑤ 내려받기 PIN 빈 칸(평문 남은 사람·옮긴 사람) · 92-J 왕복 바뀐 사람 0
   ⑥ 미리보기 안내(PIN 4자리 아님 · 모르는 택배사) */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92K_OLD || '117fb19';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92k_new.html', fileOld = COS_ROOT + '/_run92k_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, biz) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { reqs: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); st.reqs.push(u.split('/api/')[1].split('?')[0]);
    let body = { ok: true, code: 0 };
    if (/kakao-search/.test(u)) body = { documents: [{ x: '126.80', y: '37.50', address_type: 'ROAD_ADDR' }] };
    if (/barcode-info/.test(u)) body = { ok: false, notFound: true };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof addInvoiceItemFromProduct === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((biz) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92k';
    window._auth = { currentUser: { uid: 'own_x', isAnonymous: false, getIdToken: async () => 'TOK' } };
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.42, destLon: 126.67, name: '시험' });
    currentMode = 'admin';
    cars = [{ id: 'car1', name: '1호차' }]; courses = [{ id: 'c1', name: '3시30분반' }];
    window.__alerts = []; window.alert = (m) => { window.__alerts.push(String(m)); };
    window.__confirm = true; window.__asked = []; window.confirm = (m) => { window.__asked.push(String(m)); return window.__confirm; };
    window.saveProducts = function (l) { localStorage.setItem('tkd_products', JSON.stringify(l)); };
    window.loadProducts = function () { try { return JSON.parse(localStorage.getItem('tkd_products') || '[]'); } catch (e) { return []; } };
    window.saveMembers = function () { return Promise.resolve(true); }; window.saveCourses = function () {}; window.saveCarState = () => Promise.resolve(true);
    window.renderInvoice = function () {};
    window.__setProds = function (l) { localStorage.setItem('tkd_products', JSON.stringify(l)); };
    window.__grab = function (fn) { let got = null; const w = XLSX.writeFile; XLSX.writeFile = function (wb, name) { got = { wb, name }; }; try { fn(); } finally { XLSX.writeFile = w; } return got; };
    window.__aoaOf = function (wb, i) { return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[i || 0]], { header: 1, defval: '' }); };
    window.__bin = function (aoa) { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 's'); return XLSX.write(wb, { type: 'binary', bookType: 'xlsx' }); };
  }, biz);
  return { ctx, p, st };
}
const WORDS = [['포함', 'inc'], ['과세포함', 'inc'], ['과세(포함)', 'inc'], ['별도', 'add'], ['과세별도', 'add'], ['과세(별도)', 'add'], ['과세', 'add'], ['면세', 'free'], ['비과세', 'free'], ['', 'add'], ['xyz', 'add'], [null, 'add']];
const hand = (tt, qty, price) => { const g = qty * price; if (tt === 'free') return g + '/0'; if (tt === 'inc') { const s = Math.round(g / 1.1); return s + '/' + (g - s); } return g + '/' + Math.round(g * 0.1); };

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 과세 글자 × 넣는 길');
    {
      const X = await openPage(b, fileNew, 'logistics');
      for (const [w, want] of WORDS) {
        const r = await X.p.evaluate((w) => {
          const prod = { code: '880000000001', name: '품', spec: '', unit: 'EA', price: 1100, inPrice: 900 }; if (w !== null) prod.tax = w;
          __setProds([prod]); invoiceKind = 'sales';
          const out = {};
          invoiceItems = [{ name: '', spec: '', unit: '', qty: 3, price: 0, taxType: 'free' }]; addInvoiceItemFromProduct(0); out.fill = invoiceItems[0].taxType;
          invoiceItems = [{ name: '딴것', spec: '', unit: '', qty: 1, price: 1, taxType: 'add' }]; addInvoiceItemFromProduct(0); out.push = invoiceItems[1].taxType;
          invoiceItems = [{ name: '', spec: '', unit: '', qty: 3, price: 0, taxType: 'free' }]; pickProduct(0, 0); out.pick = invoiceItems[0].taxType;
          invoiceItems = [{ name: '딴것', spec: '', unit: '', qty: 1, price: 1, taxType: 'add' }]; handleBarcodeValue('880000000001'); out.bc = invoiceItems[1].taxType;
          invoiceItems = [{ name: '', spec: '', unit: '', qty: 3, price: 0, taxType: 'add' }]; addInvoiceItemFromProduct(0);
          const a = itemAmounts(invoiceItems[0]); out.amt = a.supply + '/' + a.vat;
          return out;
        }, w);
        ck((w === 'xyz' || w === '포함' ? '★ ' : '  ') + '「' + w + '」 → 빈 줄·새 줄·pickProduct·바코드', [r.fill, r.push, r.pick, r.bc].join(' '), [want, want, want, want].join(' '));
        ck('  「' + w + '」 공급가/세액 = 손셈(3 × 1,100)', r.amt, hand(want, 3, 1100));
      }
      const nb = await X.p.evaluate(() => { __setProds([]); invoiceKind = 'sales'; invoiceItems = [{ name: '', spec: '', unit: '', qty: 1, price: 0, taxType: 'free' }];
        const box = document.createElement('div'); box.id = 'barcode-result'; document.body.appendChild(box);
        showBarcodeRegForm('8809999999999', '새바코드품', ''); document.getElementById('bcreg-price').value = '2,000'; saveBarcodeProduct('8809999999999');
        return invoiceItems[0].taxType + ' ' + invoiceItems[0].name + ' ' + JSON.stringify(loadProducts()[0]); });
      ck('  새 바코드 등록 → 과세 없는 품목 = 별도(add)', nb.split(' {')[0], 'add 새바코드품');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ② 바뀌지 않아야 할 것');
    {
      const X = await openPage(b, fileNew, 'logistics');
      let r = await X.p.evaluate(() => {
        __setProds([{ code: 'B1', name: '면세품', price: 1000, tax: '면세' }]); invoiceKind = 'sales';
        invoiceItems = [{ name: '면세품', spec: '', unit: '', qty: 2, price: 1000, taxType: 'inc' }];   /* 손으로 바꾼 과세 */
        handleBarcodeValue('B1'); return invoiceItems.length + ' ' + invoiceItems[0].qty + ' ' + invoiceItems[0].taxType;
      });
      ck('★ 이미 있는 줄 수량 +1 — 손으로 바꾼 과세 그대로', r, '1 3 inc');
      r = await X.p.evaluate(() => {
        __setProds([{ name: '포함품', price: 1000, tax: '포함' }]);
        invoiceItems = [{ name: '작성중', spec: '', unit: '', qty: 1, price: 500, taxType: 'free' }];
        const before = JSON.stringify(invoiceItems[0]); addInvoiceItemFromProduct(0); return [JSON.stringify(invoiceItems[0]) === before, invoiceItems[1].taxType].join(' ');
      });
      ck('  작성 중인 다른 줄은 안 바뀜 · 새 줄만 포함', r, 'true inc');
      r = await X.p.evaluate(() => {
        __setProds([{ name: '포함품', price: 1000, tax: '포함' }]);
        const saved = [{ name: '포함품', spec: '', unit: '', qty: 2, price: 1000, taxType: 'add' }];   /* 저장된 명세서 줄(과세 별도로 저장됨) */
        invoiceItems = JSON.parse(JSON.stringify(saved)); const t0 = invoiceTotal() + '/' + invoiceVat();
        try { renderInvoice(); } catch (e) {}
        return [JSON.stringify(invoiceItems) === JSON.stringify(saved), t0, invoiceTotal() + '/' + invoiceVat()].join(' ');
      });
      ck('★ 저장된 명세서 줄 — 품목이 「포함」이어도 금액 그대로', r, 'true 2000/200 2000/200');
      await X.ctx.close();
      const seq = (page) => page.p.evaluate(() => {
        __setProds([{ code: 'C1', name: '옛품목', spec: '1L', unit: 'EA', price: 1500, inPrice: 1000 }, { name: '옛둘', price: 300 }]); invoiceKind = 'sales';
        invoiceItems = [{ name: '', spec: '', unit: '', qty: 1, price: 0, taxType: 'add' }];
        addInvoiceItemFromProduct(0); addInvoiceItemFromProduct(1); handleBarcodeValue('C1'); pickProduct(1, 0);
        return JSON.stringify(invoiceItems) + ' ' + invoiceTotal() + '/' + invoiceVat();
      });
      const N = await openPage(b, fileNew, 'logistics'), O = await openPage(b, fileOld, 'logistics');
      const a = await seq(N), o = await seq(O);
      ck('★ 과세 칸 없는 옛 품목 — 줄·금액 바이트 = ' + OLD, a === o ? '같음' : a + ' ≠ ' + o, '같음');
      await N.ctx.close(); await O.ctx.close();
    }

    console.log('\n════ ③ 품목 관리');
    {
      const X = await openPage(b, fileNew, 'logistics');
      let r = await X.p.evaluate(() => {
        __setProds([{ code: 'D1', name: '있던품', price: 1 }]); prodEditIdx = null; openProductManager();
        const ok = ['prod-code', 'prod-memo', 'prod-tax'].every((id) => !!document.getElementById(id));
        const def = document.getElementById('prod-tax').value;
        document.getElementById('prod-name').value = '새품'; document.getElementById('prod-code').value = 'N1'; document.getElementById('prod-memo').value = '냉동'; document.getElementById('prod-tax').value = 'free';
        addProduct(); const p = loadProducts()[1];
        return [ok, def, p.code, p.memo, p.tax].join(' ');
      });
      ck('★ 추가 칸 코드·메모·과세(처음 = 과세 별도)', r, 'true add N1 냉동 면세');
      r = await X.p.evaluate(() => {
        window.__asked = []; window.__confirm = false; openProductManager();
        document.getElementById('prod-name').value = '겹칠품'; document.getElementById('prod-code').value = 'D1'; addProduct();
        const n1 = loadProducts().length, q1 = window.__asked.slice(-1)[0] || '';
        window.__confirm = true; openProductManager(); document.getElementById('prod-name').value = '겹칠품'; document.getElementById('prod-code').value = 'D1'; addProduct();
        return [n1, /코드 「D1」 는 이미 「있던품」 품목에 있어요/.test(q1), loadProducts().length].join(' ');
      });
      ck('★ 코드 겹침 — 되묻고 취소면 안 넣음 · 예면 넣음', r, '2 true 3');
      r = await X.p.evaluate(() => {
        __setProds([{ code: 'E1', name: '모름', price: 1, tax: 'xyz' }, { code: 'E2', name: '포함품', price: 1, tax: '포함' }]);
        prodEditIdx = null; openProductManager(); const tags = [...document.querySelectorAll('#prod-list .prod-tax-tag')].map((x) => x.textContent).join('|');
        prodEditIdx = 0; openProductManager(); const sel = document.getElementById('ped-tax-0').value; const hint = /몰라서 과세 별도로 셈해요/.test(document.getElementById('prod-modal').textContent);
        document.getElementById('ped-tax-0').value = 'inc'; window.__asked = []; saveProductEdit(0);
        return [tags, sel, hint, loadProducts()[0].tax, window.__asked.length].join(' ');
      });
      ck('★ 읽기 줄 과세 표시 · 모르는 글자 안내 · 수정 고르기 · 코드 안 바꾸면 안 물음', r, '과세 별도(「xyz」)|과세 포함 add true 포함 0');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ④ 엑셀 품목');
    {
      const X = await openPage(b, fileNew, 'logistics');
      const r = await X.p.evaluate(async () => {
        __setProds([]);
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['코드', '품명', '과세구분', '단가'], ['F1', '가', '포함', 100], ['F2', '나', '부가세포함임', 200], ['F3', '다', '', 300]]), '품목');
        const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
        const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsArrayBuffer = function () { setTimeout(() => fr.onload({ target: { result: buf } }), 0); }; };
        window.openProductManager = function () {}; window.__alerts = []; uploadProductExcel({ target: { files: [{}] } });
        for (let t = 0; t < 60; t++) { await new Promise((r) => setTimeout(r, 30)); if (window.__alerts.length) break; }
        window.FileReader = Orig;
        const g = __grab(() => downloadProductTemplate()); const guide = __aoaOf(g.wb, 1);
        return { a: window.__alerts.join('|'), types: loadProducts().map((p) => prodTaxType(p)).join(','), sheets: g.wb.SheetNames.join(','), tg: guide.filter((x) => x[0] === '과세구분').map((x) => x[1]).join('') };
      });
      ck('★ 모르는 과세 글자 — 저장하고 알림 · 별도로 셈', [r.types, /과세구분을 몰라 과세 별도로 셈해요 1건[\s\S]*나\(「부가세포함임」\)/.test(r.a)].join(' '), 'inc,add,add true');
      ck('  양식 작성안내 — 쓰는 말 셋 · 비우면 별도', [r.sheets, /별도[\s\S]*포함[\s\S]*면세[\s\S]*비우면 별도/.test(r.tg)].join(' '), '품목,작성안내 true');
      await X.ctx.close();
    }

    console.log('\n════ ⑤ 내려받기 PIN 빈 칸 · 92-J 왕복');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file, 'academy');
      const r = await X.p.evaluate(async () => {
        members = [{ id: 1, name: '평문', courseId: 'c1', carId: 'car1', location: 'L1', lat: 1, lon: 1, dropLocation: 'L1', dropLat: 1, dropLon: 1, phone: '010-1', phone2: '', days: ['월'], regfee: 0, monthly: 0, pin: '1234', note: '', on: true, carIdDrop: '', aloneDrop: false, byDay: {} },
          { id: 2, name: '옮김', courseId: 'c1', carId: 'car1', location: 'L2', lat: 1, lon: 1, dropLocation: 'L2', dropLat: 1, dropLon: 1, phone: '010-2', phone2: '', days: ['월'], regfee: 0, monthly: 0, hasPin: true, note: '', on: true, carIdDrop: '', aloneDrop: false, byDay: {} }];
        const g = __grab(() => downloadMembersExcel()); const aoa = __aoaOf(g.wb); const j = aoa[0].indexOf('PIN');
        const pins = aoa.slice(1).map((r) => String(r[j])).join(',');
        if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
        const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: XLSX.write(g.wb, { type: 'binary', bookType: 'xlsx' }) } }), 0); }; };
        handleExcelFile({ name: 'x' }); for (let t = 0; t < 100; t++) { await new Promise((r) => setTimeout(r, 25)); if (document.getElementById('xp-head')) break; }
        window.FileReader = Orig; const head = (document.getElementById('xp-head') || {}).textContent || '';
        return pins + ' | ' + head + ' | ' + JSON.stringify([members[0].pin, members[1].hasPin]);
      });
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' PIN 칸(평문 남은 사람·옮긴 사람) · 다시 올리면', r, tag === 'NEW' ? ', | 새로 0명 · 바뀐 사람 0명 · 그대로 2명 · 못 올린 줄 0 | ["1234",true]' : '1234, | 새로 0명 · 바뀐 사람 0명 · 그대로 2명 · 못 올린 줄 0 | ["1234",true]');
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 미리보기 안내');
    {
      const X = await openPage(b, fileNew, 'academy');
      let t = await X.p.evaluate(async () => {
        members = [];
        if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
        const bin = __bin([['이름', '픽업장소', 'PIN'], ['핀글', '주소1', 'abcd'], ['정상', '주소2', '']]);
        const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
        handleExcelFile({ name: 'x' }); for (let k = 0; k < 100; k++) { await new Promise((r) => setTimeout(r, 25)); if (document.getElementById('xp-head')) break; }
        window.FileReader = Orig; const md = document.getElementById('excel-preview-modal'); const tx = md ? md.innerText : ''; xlPreviewClose(); return tx;
      });
      ck('★ 학원 — 「PIN 이 4자리 숫자가 아니라…」 저장 전에 보임', /⚠️ 알림[\s\S]*PIN 이 4자리 숫자가 아니라 PIN 없이 올려요: 핀글/.test(t), true);
      await X.ctx.close();
      const D = await openPage(b, fileNew, 'delivery');
      t = await D.p.evaluate(async () => {
        members = [];
        if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
        const bin = __bin([['받는분', '배송지주소', '택배사'], ['경동', '주소1', '경동택배'], ['씨제', '주소2', 'CJ']]);
        const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
        handleExcelFile({ name: 'x' }); for (let k = 0; k < 100; k++) { await new Promise((r) => setTimeout(r, 25)); if (document.getElementById('xp-head')) break; }
        window.FileReader = Orig; const md = document.getElementById('excel-preview-modal'); const tx = md ? md.innerText : ''; xlPreviewClose(); return tx;
      });
      ck('★ 택배 — 「모르는 택배사라 비워 둬요」 저장 전에 보임 · 아는 것은 안 나옴', [/모르는 택배사라 비워 둬요: 경동\(「경동택배」\)/.test(t), /씨제/.test(t.split('⚠️ 알림')[1] || '')].join(' '), 'true false');
      ck('  페이지 오류 0', D.st.errs.join(' | '), '');
      await D.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS 0.18.5 · 바깥 요청 가짜 — 실제 카카오·문자·티맵 0');
  process.exit(fail ? 1 : 0);
})();
