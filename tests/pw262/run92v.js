/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-V(v442) — 택배 올리기 전 고침 여섯 (크롬 · 메모리 가짜 Firestore · 진짜 SheetJS · 시계 고정 · 바깥 요청 차단 · 실제 api·발송 0)
   ① 옮기는 사이 바뀐 배송(날짜·송장·되돌림·지움·차량) → 명단에 남음 · 같은 아이디 다른 날 → 이력 두 줄 (OLD 24107a1 = 사라짐 · 대조)
   ② 이력 읽기 실패·깨진 글·날짜 못 읽은 줄 → 안 지움 · 얹기 때 깨진 문서 → 덮어쓰지 않음 (OLD = 지움·덮음)
   ③ 지운 차량 이력도 보임(「지운 차량」) · 목록 못 읽으면 「이력을 못 불러왔어요」 · 엑셀 막음 (OLD = 0건)
   ④ 해 넘김 배송일 12-28 ~ 01-05 날마다 (OLD = 늘 올해)
   ⑤ 같은 분 상자 둘(파일 안 · 어제 못 한 것) · 주문번호 같고 송장 다름 = 건너뜀 · 매주 반복 송장 갈기 그대로 (OLD = 건너뜀·덮어씀)
   ⑥ 데이터 초기화 — 이력·건수·목록 지움 · 확인 글 · 백업 안내 한 줄 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 220) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92V_OLD || '24107a1';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92v_new.html', fileOld = COS_ROOT + '/_run92v_old.html';
const NEW_REF = process.env.COS_RUN92V_NEW || require('../thisref.js').thisRef(442) || 'f8fa01d';   /* ★ 94-D: 이 묶음은 92-V 회차 기록 — 새 쪽도 그 커밋(94-D 가 「주문 같음 송장 다름」을 상자 둘로 바꿈) */
fs.writeFileSync(fileNew, cp.execSync('git -C ' + COS_ROOT + ' show ' + NEW_REF + ':index.html', { maxBuffer: 64 << 20 }));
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
const M = (id, extra) => Object.assign({ id, name: '받는분' + id, carId: 'car1', location: '주소' + id, lat: 37.4, lon: 126.6, phone: '010-1000-000' + id, days: ['일'], courier: '04', invoice: 'INV' + id, ordNo: '', on: true }, extra || {});

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 옮기는 사이 바뀐 배송');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file);
      for (const [nm, act, wantNew, wantOld] of [
        ['날짜·송장 바꿈', "m.dlv='2026-12-28'; m.days=['월']; m.invoice='NEW1';", '0 # 1 # 2026-12-28/NEW1', '1 # 0 # -'],
        ['완료 되돌림', "__setDone(1, '2026-12-20~u');", '0 # 1 # 2026-12-20/INV1', '1 # 0 # -'],
        ['차량 바꿈', "m.carId='car2';", '0 # 1 # 2026-12-20/INV1', '1 # 0 # -'],
        ['송장만 바꿈', "m.invoice='FIX1';", '0 # 1 # 2026-12-20/FIX1', '1 # 0 # -'],
        ['지움', "members=[];", '0 # 0 # -', '1 # 0 # -']]) {
        const r = await X.p.evaluate(async (act) => {
          __seed([{ id: 1, name: '가', carId: 'car1', dlv: '2026-12-20', days: ['일'], courier: '04', invoice: 'INV1', location: 'L', phone: '010-1' }], { 1: '2026-12-20' });
          let did = false;
          window.__onWait = (n) => { if (did || n < 2) return; did = true; const m = members[0]; eval(act); localStorage.setItem('tkd_members', JSON.stringify(members)); };
          const res = await dlvHistMoveOnce(); window.__onWait = null;
          const m = members[0];
          return [res.moved, members.length, m ? m.dlv + '/' + m.invoice : '-'].join(' # ');
        }, act);
        ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' ' + nm + ' — 옮김 · 명단 · 남은 배송', r, tag === 'NEW' ? wantNew : wantOld);
      }
      const r2 = await X.p.evaluate(async () => {
        __seed([{ id: 1, name: '가', carId: 'car1', dlv: '2026-12-22', days: ['화'], courier: '04', invoice: 'INV2', location: 'L', phone: '010-1' }], { 1: '2026-12-22' });
        __put('dlvHist_car1_202612', { v: 1, rows: { '1|2026-12-20': { id: '1', date: '2026-12-20', time: '', name: '가', courier: '04', invoice: 'INV1', ordNo: '', carId: 'car1' }, '1': { id: '1', date: '2026-12-20', time: '', name: '가', courier: '04', invoice: 'INV1', ordNo: '', carId: 'car1' } } });
        __put('dlvHistIdx', { v: 1, keys: { dlvHist_car1_202612: 1 } });
        const res = await dlvHistMoveOnce();
        const rows = __get('dlvHist_car1_202612').rows; const inv = Object.keys(rows).map((k) => rows[k].invoice).sort().join(',');
        return res.moved + ' # ' + members.length + ' # ' + inv;
      });
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' 같은 아이디 다른 날 끝냄 — 옮김 · 명단 · 이력 송장', r2, tag === 'NEW' ? '1 # 0 # INV1,INV1,INV2' : '1 # 0 # INV1,INV1');
      ck('  ' + tag + ' 페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ② 못 읽었으면 안 지움 · 깨진 문서 덮지 않음');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file);
      const r = await X.p.evaluate(async () => {
        const out = [];
        const base = () => { __seed([]); __put('dlvHist_car1_202511', { v: 1, rows: { 'a|2025-11-03': { id: 'a', date: '2025-11-03', carId: 'car1' } } }); __put('dlvHistIdx', { v: 1, keys: { dlvHist_car1_202511: 1 } }); };
        base(); window.__failGet['dlvHist_car1_202511'] = 1; let p = await dlvHistPruneOnce(); window.__failGet = {}; out.push('읽기실패:' + p.pruned + '/' + !!__get('dlvHist_car1_202511') + '/' + JSON.stringify((__get('dlvHistCnt') || {}).days || {}));
        base(); __put('dlvHist_car1_202511', '{깨짐'); p = await dlvHistPruneOnce(); out.push('깨짐:' + p.pruned + '/' + !!window.__store[__P('dlvHist_car1_202511')]);
        base(); __put('dlvHist_car1_202511', { v: 1, rows: { x: { id: 'x', date: '?' } } }); p = await dlvHistPruneOnce(); out.push('날짜못읽음:' + p.pruned + '/' + !!__get('dlvHist_car1_202511'));
        base(); window.__failGet['dlvHistIdx'] = 1; p = await dlvHistPruneOnce(); window.__failGet = {}; out.push('목록실패:' + p.pruned + '/' + !!__get('dlvHist_car1_202511'));
        base(); window.__failTx['dlvHist_car1_202511'] = 1; p = await dlvHistPruneOnce(); window.__failTx = {}; out.push('지우기실패:' + p.pruned + '/' + !!__get('dlvHist_car1_202511') + '/' + JSON.stringify((__get('dlvHistCnt') || {}).days || {}));
        base(); p = await dlvHistPruneOnce(); out.push('정상:' + p.pruned + '/' + !!__get('dlvHist_car1_202511') + '/' + JSON.stringify(__get('dlvHistCnt').days));
        /* 얹기 — 있는 문서가 깨졌으면 덮지 않음 */
        __seed([{ id: 1, name: '가', carId: 'car1', dlv: '2026-12-20', days: ['일'], invoice: 'I', location: 'L', phone: '1' }], { 1: '2026-12-20' });
        __put('dlvHist_car1_202612', '{깨짐'); const mv = await dlvHistMoveOnce(); out.push('얹기깨짐:' + mv.moved + '/' + members.length + '/' + window.__store[__P('dlvHist_car1_202612')].value);
        __seed([{ id: 1, name: '가', carId: 'car1', dlv: '2026-12-20', days: ['일'], invoice: 'I', location: 'L', phone: '1' }], { 1: '2026-12-20' });
        __put('dlvHistIdx', '{깨짐'); const mv2 = await dlvHistMoveOnce(); out.push('목록깨짐:' + mv2.moved + '/' + members.length + '/' + window.__store[__P('dlvHistIdx')].value);
        return out.join(' · ');
      });
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' 보관 지우기·얹기 실패 자리', r, tag === 'NEW'
        ? '읽기실패:0/true/{} · 깨짐:0/true · 날짜못읽음:0/true · 목록실패:0/true · 지우기실패:0/true/{} · 정상:1/false/{"2025-11-03":{"car1":1}} · 얹기깨짐:0/1/{깨짐 · 목록깨짐:0/1/{깨짐'
        : r);
      if (tag === 'OLD') ck('  (대조) OLD 읽기 실패에도 지움', /^읽기실패:1\/false\/\{\}/.test(r), true);
      await X.ctx.close();
    }

    console.log('\n════ ③ 지운 차량 · 목록 못 읽음');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file);
      const r = await X.p.evaluate(async () => {
        __seed([]);
        __put('dlvHist_car9_202612', { v: 1, rows: { 'a|2026-12-20': { id: 'a', date: '2026-12-20', time: '', name: '가', courier: '04', invoice: 'I9', ordNo: '', carId: 'car9' } } });
        __put('dlvHistIdx', { v: 1, keys: { dlvHist_car9_202612: 1 } });
        deliverySelDate = '2026-12-20'; dlvHistMonth('2026-12');
        for (let t = 0; t < 100 && _dlvHistCache['m2026-12'].loading; t++) await new Promise((r) => setTimeout(r, 20));
        const box = document.createElement('div'); box.innerHTML = renderDeliverySchedule();
        const sec = box.querySelector('#dlv-done-day'); exportDlvMonth('2026-12'); const a = window.__xw ? XLSX.utils.sheet_to_json(window.__xw.Sheets[window.__xw.SheetNames[0]], { header: 1 }).length - 1 : -1;
        const one = (sec ? sec.textContent.replace(/\s+/g, ' ').trim() : '') + ' # 엑셀 ' + a;
        __seed([]); __put('dlvHist_car1_202612', { v: 1, rows: {} }); window.__failGet['dlvHistIdx'] = 1; window.__xw = null; window.__toasts = [];
        dlvHistMonth('2026-12'); for (let t = 0; t < 100 && _dlvHistCache['m2026-12'].loading; t++) await new Promise((r) => setTimeout(r, 20));
        const box2 = document.createElement('div'); box2.innerHTML = renderDeliverySchedule(); exportDlvMonth('2026-12');
        return one + ' || ' + ((box2.querySelector('#dlv-done-day') || {}).textContent || '').replace(/\s+/g, ' ').trim() + ' # 엑셀 ' + (window.__xw ? '받음' : '막음') + ' # ' + (window.__toasts.slice(-1)[0] || '');
      });
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' 지운 차량 이력 · 목록 못 읽음', r, tag === 'NEW'
        ? '✅ 이날 끝낸 배송 1건12월 엑셀🚐 지운 차량 1건 # 엑셀 1 || ✅ 이날 끝낸 배송 —12월 엑셀이력을 못 불러왔어요 다시 # 엑셀 막음 # 이력을 못 불러왔어요 — 「다시」를 누른 뒤 내려받아 주세요'
        : r);
      if (tag === 'OLD') ck('  (대조) OLD 지운 차량 0건', /이날 끝낸 배송 0건/.test(r), true);
      await X.ctx.close();
    }

    console.log('\n════ ④ 해 넘김 배송일 — 2026-12-28 ~ 2027-01-05');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05'];
      const out = [];
      for (const d of days) {
        const X = await openPage(b, file, { date: d });
        out.push(await X.p.evaluate(() => [xlDate('1/2').d, xlDate('12/31').d, xlDate('12.30').d].join(',')));
        await X.ctx.close();
      }
      const want = days.map(() => '2027-01-02,2026-12-31,2026-12-30').join(' | ');
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' 1/2 · 12/31 · 12.30 (아홉 날)', out.join(' | '), tag === 'NEW' ? want : out.join(' | '));
      if (tag === 'OLD') ck('  (대조) OLD 12-30 에 1/2 = 2026-01-02 · 01-02 에 12/31 = 2027-12-31', [out[2].split(',')[0], out[5].split(',')[1]].join(' '), '2026-01-02 2027-12-31');
    }
    {
      const X = await openPage(b, fileNew, { date: '2026-12-30' });
      const r = await X.p.evaluate(async () => { __seed([]); const u = await __run([['받는분', '배송지주소', '송장번호', '배송일'], ['가', '주소가', 'A1', '1/2'], ['나', '주소나', 'B1', '12/29'], ['다', '주소다', 'C1', '']], true); return u.txt.match(/오늘 하루[^지해]*/)[0].trim() + ' | ' + (u.txt.match(/지난 날짜 \d+건 — 오늘 명단에 나와요/) || [''])[0] + ' | ' + (u.txt.match(/해가 다른 배송일: [0-9-]+/) || [''])[0]; });
      ck('★ 12-30 미리보기 — 지난 날짜 한 줄 · 해가 다른 배송일', r, '오늘 하루 1건 · 다른 날 2건 · 매주 반복 0건 | 지난 날짜 1건 — 오늘 명단에 나와요 | 해가 다른 배송일: 2027-01-02');
      await X.ctx.close();
    }

    console.log('\n════ ⑤ 같은 분께 상자 둘');
    const H = ['받는분', '받는분연락처', '배송지주소', '주문번호', '송장번호', '배송일'];
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file, { date: '2026-12-27' });
      const r = await X.p.evaluate(async (H) => {
        const out = [];
        __seed([]);
        let u = await __run([H, ['가', '010-1', '주소', '', 'AAA', ''], ['가', '010-1', '주소', '', 'BBB', '']]);
        out.push('파일안:' + members.map((m) => m.invoice).join(','));
        __seed([{ id: 1, name: '가', phone: '010-1', location: '주소', lat: 37.4, lon: 126.6, carId: 'car1', dlv: '2026-12-26', days: ['토'], invoice: 'AAA', ordNo: '', courier: '04', on: true }]);
        u = await __run([H, ['가', '010-1', '주소', '', 'BBB', '2026-12-27']]);
        out.push('어제것:' + members.map((m) => m.invoice + '/' + m.dlv).join(',') + ' (' + u.head + ')');
        __seed([{ id: 1, name: '가', phone: '010-1', location: '주소', lat: 37.4, lon: 126.6, carId: 'car1', dlv: '2026-12-27', days: ['일'], invoice: 'AAA', ordNo: 'O1', courier: '04', on: true }]);
        u = await __run([H, ['가', '010-1', '주소', 'O1', 'BBB', '2026-12-27']], true);
        out.push('주문같음:' + u.head + ' ' + (/주문번호 O1 이 같은데 송장번호가 달라요\(AAA · BBB\)/.test(u.txt)));
        __seed([{ id: 1, name: '가', phone: '010-1', location: '주소', lat: 37.4, lon: 126.6, carId: 'car1', days: ['일', '수'], invoice: 'AAA', ordNo: '', courier: '04', on: true }]);
        u = await __run([['받는분', '받는분연락처', '배송지주소', '송장번호', '배송요일'], ['가', '010-1', '주소', 'BBB', '일,수']]);
        out.push('매주반복:' + members.map((m) => m.invoice).join(',') + ' (' + u.head + ')');
        return out.join(' · ');
      }, H);
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' 파일 안 둘 · 어제 못 한 것 + 오늘 새 상자 · 주문 같음 송장 다름 · 매주 반복', r, tag === 'NEW'
        ? '파일안:AAA,BBB · 어제것:AAA/2026-12-26,BBB/2026-12-27 (새로 1명 · 바뀐 사람 0명 · 그대로 0명 · 못 올린 줄 0) · 주문같음:새로 0명 · 바뀐 사람 0명 · 그대로 0명 · 못 올린 줄 1 true · 매주반복:BBB (새로 0명 · 바뀐 사람 1명 · 그대로 0명 · 못 올린 줄 0)'
        : r);
      if (tag === 'OLD') ck('  (대조) OLD 파일 안 둘째 건너뜀 · 어제 것 덮어씀', /파일안:AAA ·/.test(r) && /어제것:BBB\/2026-12-27 \(/.test(r), true);
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 데이터 초기화 · 백업 안내');
    {
      const X = await openPage(b, fileNew);
      const r = await X.p.evaluate(async () => {
        __seed([{ id: 1, name: '가', carId: 'car1', days: ['토'] }]);
        __put('dlvHist_car1_202612', { v: 1, rows: {} }); __put('dlvHist_car2_202611', { v: 1, rows: {} }); __put('dlvHistIdx', { v: 1, keys: { dlvHist_car1_202612: 1, dlvHist_car2_202611: 1 } }); __put('dlvHistCnt', { v: 1, days: {} });
        let cb = null, title = ''; window.showConfirmModal = (fn, t) => { cb = fn; title = t; };
        window.backupData = () => true; window._memberPinWipe = async () => ({ ok: true });
        resetData(); await cb();
        const left = Object.keys(window.__store).map((k) => k.split('/').pop()).join(',');
        switchAdminTab('settings'); const sub = [...document.querySelectorAll('.setting-row-sub')].map((e) => e.textContent).find((t) => /파일로 저장/.test(t));
        return /배송 이력도 지워져요\./.test(title) + ' # ' + (left || '없음') + ' # ' + sub;
      });
      ck('★ 확인 글 · 이력·목록·건수 지움 · 백업 안내 한 줄', r, 'true # 없음 # 전체 데이터를 파일로 저장배송 이력은 스케줄 탭 월 엑셀로 받아 두세요');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 메모리 가짜 Firestore · 진짜 SheetJS · 바깥 요청 차단 — 실제 api·발송 0');
})();
