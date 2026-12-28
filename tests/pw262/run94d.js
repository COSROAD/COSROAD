/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드94-D(v446) — 권고 묶음(앱만) (크롬 · 메모리 가짜 Firestore · 진짜 SheetJS · 시계 고정 · 바깥 요청 차단 · 실제 api·발송 0)
   ① 요율: 손으로 공식 값(13.14 등)으로 맞춘 업체 — 저장한 해까지만 · 새 해는 표 (OLD v445 = 2027-01 도 13.14 · 대조) · 11월분까지 바이트 같음 · 4.5 손값 그대로 + 「2027년 기준은 5.0이에요 · 바꾸기」
   ② 택배 엑셀: 주문번호 같고 송장 다름 = 상자 둘(둘 다 넣음) · 같은 송장이 있으면 그것과 맞춤 · 한쪽 송장 빔 = 같은 것 (OLD = 건너뜀)
   ③ 사고 사진 jpeg 0.8(찍기·고르기) · «알림장» 사진 0.6 그대로 · 한 장 5MB 아래
   ④ 마스터 셈: 탈퇴 업체를 승인 n곳·승인 대기·승인된 업체에서 빼고 「🚪 탈퇴 n곳」 묶음 · 그 줄에 남은 날 대신 「탈퇴」 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 220) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN94D_OLD || require('../thisref.js').thisRef(445) || '1e42ae9';   /* 바로 앞 커밋(93-B v445) */
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run94d_new.html', fileOld = COS_ROOT + '/_run94d_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));


async function openPage(b, file, opt) {
  opt = opt || {};
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [] };
  await p.clock.install({ time: new Date((opt.date || '2026-12-26') + 'T10:00:00+09:00') });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/kakao/.test(r.request().url()) ? { documents: [{ x: '126.8', y: '37.5', address_type: 'ROAD_ADDR' }] } : { ok: true, dup: false }) }));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof dlvHistMoveOnce === 'function' && typeof handleExcelFile === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate(() => {
    document.getElementById('login-screen').classList.add('hide'); document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'delivery'; window._firstSyncOk = true; window._userOrgId = 'delivery_t92v';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'delivery', name: '한빛택배', tel: '032-555-6666' });
    currentMode = 'admin'; currentAdminTab = 'schedule';
    cars = [{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }];
    window.alert = () => {}; window.confirm = () => true; window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.__xw = null; XLSX.writeFile = function (wb) { window.__xw = wb; };
    ['upload-result', 'admin-content'].forEach((id) => { if (!document.getElementById(id)) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); } });
    /* 메모리 가짜 Firestore — 끊김: __failGet[key](읽기 던짐) · __failTx[key](쓰기 던짐) · __onWait(기다릴 때마다 · 다른 기기 흉내) */
    const S = window.__store = {}; window.__failGet = {}; window.__failTx = {}; window.__onWait = null; window.__waitN = 0;
    const kOf = (ref) => ref.path.split('/').pop();
    const wait = async () => { window.__waitN++; await new Promise((r) => setTimeout(r, 3)); if (window.__onWait) { try { window.__onWait(window.__waitN); } catch (e) {} } };
    const snap = (path) => ({ exists: () => !!S[path], data: () => S[path] });
    window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: (db, ...parts) => ({ path: parts.join('/') }),
      getDoc: async (ref) => { await wait(); if (window.__failGet[kOf(ref)]) throw new Error('읽기 실패'); return snap(ref.path); },
      setDoc: async (ref, v) => { await wait(); S[ref.path] = JSON.parse(JSON.stringify(v)); },
      deleteDoc: async (ref) => { await wait(); delete S[ref.path]; },
      runTransaction: async (db, fn) => {
        await wait(); const W = [];
        const tx = { get: async (ref) => { if (window.__failGet[kOf(ref)]) throw new Error('읽기 실패'); return snap(ref.path); }, set: (ref, v) => { W.push(['s', ref, v]); }, delete: (ref) => { W.push(['d', ref]); }, update: () => {} };
        const out = await fn(tx);
        W.forEach((w) => { if (window.__failTx[kOf(w[1])]) throw new Error('쓰기 실패'); });
        W.forEach((w) => { if (w[0] === 's') S[w[1].path] = JSON.parse(JSON.stringify(w[2])); else delete S[w[1].path]; });   /* 다 되거나 하나도 안 되거나 */
        return out;
      },
    });
    window.saveMembers = function () { localStorage.setItem('tkd_members', JSON.stringify(members)); return Promise.resolve(true); };
    window.saveCarState = () => Promise.resolve(true);
    window.__srvDate = new Date().toUTCString();
    const _f = window.fetch; window.fetch = async function (u, o) { if (/^version\.json/.test(String(u))) return { ok: true, headers: { get: (h) => (/^date$/i.test(h) ? window.__srvDate : null) } }; return _f(u, o); };
    window.__seed = function (list, done) { members = JSON.parse(JSON.stringify(list)); localStorage.setItem('tkd_members', JSON.stringify(members)); localStorage.setItem(deliveryDoneKey(), JSON.stringify(done || {})); localStorage.setItem(deliveryAtKey(), '{}'); _dlvHistCache = {}; Object.keys(window.__store).forEach((k) => delete window.__store[k]); window.__onWait = null; window.__failGet = {}; window.__failTx = {}; nextId = 100; };
    window.__P = (k) => 'orgs/' + getFbOrgId() + '/data/' + k;
    window.__put = (k, v) => { window.__store[window.__P(k)] = { value: typeof v === 'string' ? v : JSON.stringify(v) }; };
    window.__get = (k) => { const v = window.__store[window.__P(k)]; return v ? JSON.parse(v.value) : null; };
    window.__setDone = (id, d) => { const o = JSON.parse(localStorage.getItem(deliveryDoneKey()) || '{}'); if (d == null) delete o[id]; else o[id] = d; localStorage.setItem(deliveryDoneKey(), JSON.stringify(o)); };
    window.__run = async function (aoa, cancel) {
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 's'); const bin = XLSX.write(wb, { type: 'binary', bookType: 'xlsx' });
      const el = document.getElementById('upload-result'); el.textContent = '';
      const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
      handleExcelFile({ name: 'm.xlsx' });
      for (let t = 0; t < 400; t++) { await new Promise((r) => setTimeout(r, 20)); if (document.getElementById('xp-save')) break; }
      window.FileReader = Orig;
      const box = document.getElementById('excel-preview-modal'); const txt = box ? box.textContent.replace(/\s+/g, ' ') : '';
      const head = (document.getElementById('xp-head') || {}).textContent || '';
      if (cancel) { xlPreviewClose(); return { head, txt }; }
      document.getElementById('xp-save').click();
      for (let t = 0; t < 2000; t++) { await new Promise((r) => setTimeout(r, 20)); if (/업로드 완료/.test(el.textContent)) break; }
      await new Promise((r) => setTimeout(r, 40));
      return { head, txt, out: el.textContent };
    };
  });
  return { ctx, p, st };
}


(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 요율 — 손으로 공식 값으로 맞춘 업체');
    const rateCase = async (file) => {
      const X = await openPage(b, file);
      const r = await X.p.evaluate(() => {
        const base = Object.assign({}, orgSettings);
        const with_ = (o) => { orgSettings = Object.assign({}, base, o); };
        const L = (ym) => insRatesFor(ym).ltc, N = (ym) => insRatesFor(ym).np;
        const out = {};
        with_({ insRates: { np: 4.75, hi: 3.595, ltc: 13.14, ei: 0.9 }, insRatesBy: null }); out.oldLtc = [L('2026-11'), L('2026-12'), L('2027-01'), L('2027-06')].join(',');
        with_({ insRates: null, insRatesBy: { '2026-11': { np: 4.75, hi: 3.595, ltc: 13.14, ei: 0.9 } } }); out.byLtc = [L('2026-11'), L('2026-12'), L('2027-01')].join(',');
        with_({ insRates: null, insRatesBy: { '2026-12': { np: 4.75, hi: 3.595, ltc: 12.95, ei: 0.9 } } }); out.by1295 = [L('2026-12'), L('2027-01')].join(',');
        with_({ insRates: { np: 4.5, hi: 3.595, ltc: 12.95, ei: 0.9 }, insRatesBy: null }); out.np45 = [N('2026-11'), N('2026-12'), N('2027-01')].join(',');
        out.notes45 = typeof insYearNotes === 'function' ? JSON.stringify([insYearNotes('2026-12'), insYearNotes('2027-01')]) : '-';
        with_({ insRates: null, insRatesBy: { '2026-12': { np: 5.0, hi: 3.595, ltc: 13.14, ei: 0.9 } } }); out.np50 = [N('2026-12'), N('2027-01')].join(',');
        /* 11월분까지 — 여러 업체 꼴 × 2026-01..11 */
        const V = [{}, { insRates: { np: 4.75, hi: 3.595, ltc: 13.14, ei: 0.9 } }, { insRatesBy: { '2026-11': { np: 4.75, hi: 3.595, ltc: 13.14, ei: 0.9 } } },
          { insRates: { np: 4.5, hi: 3.5, ltc: 12.95, ei: 0.9 } }, { insRates: { np: 5.0, hi: 3.595, ltc: 13.9, ei: 1.0 } }, { insRatesBy: { '2026-03': { np: 4.6, hi: 3.595, ltc: 12.95, ei: 0.9 }, '2026-08': { np: 4.75, hi: 3.7, ltc: 13.14, ei: 0.9 } } }];
        out.nov = V.map((v) => { with_(Object.assign({ insRates: null, insRatesBy: null }, v)); const a = []; for (let m = 1; m <= 11; m++) a.push(insRatesFor('2026-' + String(m).padStart(2, '0'))); return JSON.stringify(a); }).join('|');
        orgSettings = base;
        return out;
      });
      await X.ctx.close();
      return r;
    };
    const RO = await rateCase(fileOld), RN = await rateCase(fileNew);
    ck('  (재현) OLD 옛 insRates.ltc=13.14 → 11·12월·2027-01·06', RO.oldLtc, '13.14,13.14,13.14,13.14');
    ck('★ NEW 옛 insRates.ltc=13.14 → 2026 은 13.14 · 2027 은 표(13.90)', RN.oldLtc, '13.14,13.14,13.9,13.9');
    ck('  (재현) OLD insRatesBy[2026-11].ltc=13.14 → 2027-01 도 13.14', RO.byLtc, '13.14,13.14,13.14');
    ck('★ NEW insRatesBy[2026-11].ltc=13.14 → 2027-01 은 13.90', RN.byLtc, '13.14,13.14,13.9');
    ck('★ NEW insRatesBy[2026-12].ltc=12.95(옛 공식 값) → 2026-12 는 12.95 · 2027 은 13.90', RN.by1295, '12.95,13.9');
    ck('★ NEW 손값 국민연금 4.5 → 2027 에도 4.5', RN.np45, '4.5,4.5,4.5');
    ck('★ NEW 4.5 한 줄 — 2026-12 없음 · 2027-01 「기준 5.0」', RN.notes45, '[[],[{"f":"np","v":4.5,"def":5}]]');
    ck('★ NEW 2026-12 에 저장한 5.0(2027 공식 값) → 2027 에도 5.0(표와 같음)', RN.np50, '5,5');
    ck('★ 11월분까지 여섯 꼴 × 11달 — OLD 와 바이트 같음', RN.nov === RO.nov, true);
    {
      const X = await openPage(b, fileNew, { date: '2027-01-05' });
      const r = await X.p.evaluate(async () => {
        orgSettings = Object.assign({}, orgSettings, { insRates: { np: 4.5, hi: 3.595, ltc: 12.95, ei: 0.9 }, insRatesBy: null });
        _payYmSel = '2027-01'; switchAdminTab('attendance'); await new Promise((r) => setTimeout(r, 200));
        const note = [...document.querySelectorAll('.ins-year-note')].map((e) => e.textContent).join(' / ');
        const np0 = (document.getElementById('ins-np') || {}).value;
        const a = document.querySelector('.ins-year-note a'); if (a) a.click(); await new Promise((r) => setTimeout(r, 200));
        const by = orgSettings.insRatesBy || {};
        return [note, np0, JSON.stringify(by['2027-01'] || null), insRatesFor('2027-01').np, document.querySelectorAll('.ins-year-note').length, insRatesFor('2026-12').np].join(' # ');
      });
      ck('★ 2027-01 요율 칸 아래 한 줄 → 「바꾸기」 → 2027-01 부터 5.0 · 한 줄 사라짐 · 2026-12 는 4.5', r, '국민연금 4.5 — 2027년 기준은 5.0이에요 · 바꾸기 # 4.5 # {"np":5,"hi":3.595,"ltc":13.9,"ei":0.9} # 5 # 0 # 4.5');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ② 택배 엑셀 — 주문번호 같고 송장 다름');
    const H = ['받는분', '받는분연락처', '배송지주소', '주문번호', '송장번호', '배송일', '배송메세지'];
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file, { date: '2026-12-28' });
      const r = await X.p.evaluate(async (H) => {
        const out = [];
        const m0 = (id, inv, extra) => Object.assign({ id, name: '가', phone: '010-1', location: '주소', lat: 37.4, lon: 126.6, carId: 'car1', dlv: '2026-12-28', days: ['월'], invoice: inv, ordNo: 'O1', courier: '04', on: true }, extra || {});
        __seed([m0(1, 'AAA')]);
        let u = await __run([H, ['가', '010-1', '주소', 'O1', 'BBB', '2026-12-28', '']]);
        out.push('둘째상자:' + members.map((m) => m.invoice).sort().join(',') + ' (' + u.head + ')');
        __seed([m0(1, 'AAA'), m0(2, '')]);
        u = await __run([H, ['가', '010-1', '주소', 'O1', 'AAA', '2026-12-28', '문앞']]);
        out.push('같은송장:' + members.map((m) => m.invoice + '=' + (m.note || '')).sort().join(',') + ' (' + u.head + ')');
        __seed([m0(1, 'AAA')]);
        u = await __run([H, ['가', '010-1', '주소', 'O1', '', '2026-12-28', '경비실']]);
        out.push('한쪽빔:' + members.map((m) => m.invoice + '=' + (m.note || '')).join(',') + ' (' + u.head + ')');
        __seed([]);
        u = await __run([H, ['가', '010-1', '주소', 'O1', 'AAA', '2026-12-28', ''], ['가', '010-1', '주소', 'O1', 'BBB', '2026-12-28', ''], ['가', '010-1', '주소', 'O1', 'AAA', '2026-12-28', '']]);
        out.push('파일안:' + members.map((m) => m.invoice).sort().join(',') + ' (' + u.head + ')');
        return out.join(' · ');
      }, H);
      if (tag === 'OLD') { console.log('     OLD ' + r); ck('  (재현) OLD 둘째 상자 건너뜀 · 파일 안 둘째 건너뜀', /둘째상자:AAA \(/.test(r) && /파일안:AAA \(/.test(r), true); }
      else ck('★ NEW 둘째 상자 넣음 · 같은 송장과 맞춤 · 한쪽 송장 빔 = 같은 것 · 파일 안 둘 넣고 셋째(같은 송장) 건너뜀', r,
        '둘째상자:AAA,BBB (새로 1명 · 바뀐 사람 0명 · 그대로 0명 · 못 올린 줄 0) · 같은송장:=,AAA=문앞 (새로 0명 · 바뀐 사람 1명 · 그대로 0명 · 못 올린 줄 0) · 한쪽빔:AAA=경비실 (새로 0명 · 바뀐 사람 1명 · 그대로 0명 · 못 올린 줄 0) · 파일안:AAA,BBB (새로 2명 · 바뀐 사람 0명 · 그대로 0명 · 못 올린 줄 1)');
      ck('  ' + tag + ' 페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ③ 사고 사진 화질');
    {
      const X = await openPage(b, fileNew);
      const r = await X.p.evaluate(async () => {
        const cv = document.createElement('canvas'); cv.width = 4000; cv.height = 3000; const g = cv.getContext('2d');
        const id = g.createImageData(4000, 3000); for (let i = 0; i < id.data.length; i += 4) { id.data[i] = (i * 7919) % 255; id.data[i + 1] = (i * 104729) % 255; id.data[i + 2] = (i >> 9) % 255; id.data[i + 3] = 255; } g.putImageData(id, 0, 0);
        const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
        const file = new File([blob], 'a.png', { type: 'image/png' });
        const one = (q) => new Promise((r) => compressNoticeImage(file, (d) => r(d), 1600, q));
        const d8 = await one(ACC_JPEG_Q), d6 = await one(undefined);
        const bytes = (d) => Math.round((d.length - d.indexOf(',') - 1) * 3 / 4);
        const src = document.documentElement.innerHTML;
        return [ACC_JPEG_Q, bytes(d8) > bytes(d6), bytes(d8) < 5 * 1024 * 1024, /1600, ACC_JPEG_Q\)/.test(accRecPick.toString()), /toDataURL\('image\/jpeg', ACC_JPEG_Q\)/.test(accCamShot.toString()), (src.match(/ACC_JPEG_Q/g) || []).length].join(',') + ' # ' + bytes(d8) + ' / ' + bytes(d6);
      });
      ck('★ 사고 0.8 · 0.6 보다 큼 · 잡음 가득한 4000×3000 도 5MB 아래 · 고르기·찍기 둘 다 0.8(이름은 정의 하나 + 쓰는 곳 둘)', r.split(' # ')[0], '0.8,true,true,true,true,3');
      console.log('     (잡음 사진 긴 쪽 1600 · 0.8 / 0.6 바이트) ' + r.split(' # ')[1]);
      await X.ctx.close();
    }

    console.log('\n════ ④ 마스터 — 탈퇴 업체 따로');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file);
      const r = await X.p.evaluate(() => {
        let root = document.getElementById('master-root'); if (!root) { root = document.createElement('div'); root.id = 'master-root'; document.body.appendChild(root); }
        const now = Date.now(), D = 86400000;
        signupUsers = [
          { _uid: 'A1', orgName: '가온학원', bizType: 'academy', approved: true, paidUntil: now + 30 * D, createdAt: now - 90 * D },
          { _uid: 'A2', orgName: '나래물류', bizType: 'logistics', approved: true, paidUntil: now + 10 * D, createdAt: now - 90 * D, withdrawn: true, withdrawnAt: now - 2 * D, withdrawTerms: 'keep' },
          { _uid: 'A3', orgName: '다온택배', bizType: 'delivery', approved: false, createdAt: now - 1 * D },
          { _uid: 'A4', orgName: '라온공공', bizType: 'public', approved: false, createdAt: now - 3 * D, withdrawn: true, withdrawnAt: now - 1 * D },
          { _uid: 'D1', role: 'driver' }];
        masterInquiries = []; drawMasterPanel();
        const t = root.textContent.replace(/\s+/g, ' ');
        const top = (t.match(/승인 \d+곳 \([^)]*\)/) || [''])[0];
        const pend = (t.match(/승인 대기 \(\d+\)/) || [''])[0], appr = (t.match(/승인된 업체 \(\d+\)/) || [''])[0];
        const wd = (document.getElementById('mst-wd-count') || {}).textContent || '';
        const rows = [...root.querySelectorAll('.mst-wd-row')].map((e) => e.textContent.replace(/\s+/g, ' ').trim());
        const wdRowNames = rows.map((x) => (x.match(/^\S+/) || [''])[0]).join(',');
        const noDays = rows.every((x) => !/남은 \d+일|이용 끝/.test(x)) && rows.every((x) => /탈퇴/.test(x));
        const restore = root.querySelectorAll('.mst-wd-row button[onclick^="masterRestoreAsk"]').length;
        return [top, pend, appr, wd, wdRowNames, noDays, restore].join(' # ');
      });
      if (tag === 'OLD') ck('  (재현) OLD 탈퇴 업체가 승인 n곳·대기·승인된 업체에 섞임', r.split(' # ').slice(0, 3).join(' # '), '승인 2곳 (학원 1 · 물류 1) # 승인 대기 (2) # 승인된 업체 (2)');
      else ck('★ NEW 승인 1곳 · 대기 1 · 승인된 1 · 「🚪 탈퇴 2곳(예전 1곳)」 두 줄 · 남은 날 없음 · 되살리기 둘', r, '승인 1곳 (학원 1) # 승인 대기 (1) # 승인된 업체 (1) # 🚪 탈퇴 2곳(예전 1곳) # 나래물류,라온공공 # true # 2');
      ck('  ' + tag + ' 페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 메모리 가짜 Firestore · 진짜 SheetJS · 바깥 요청 차단 — 실제 api·발송 0');
})();
