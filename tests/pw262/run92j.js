/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-J(v427) — 엑셀로 이미 등록된 사람 고치기 · 먼저 보여 주고 확인 (크롬 · 진짜 SheetJS 0.18.5 · 주소 검색·서버 가짜 · 실제 카카오·문자·티맵 0)
   ① 4업종: 내려받아 아무것도 안 고치고 올림 → 바뀐 사람 0 · 저장 0 · 주소 검색 0 · 자료 바이트 같음
   ② 칸마다 하나씩 고침 → 그 칸만 바뀜(나머지 바이트 같음)
   ③ 빈칸·없는 칸·0·「없음」·「등원과 같음」·「아니오」
   ④ 이름 바꿈(번호로) · 동명이인 · 다른 업체 파일 · 한 사람 두 줄 · 번호 칸 지운 파일
   ⑤ 체크 끔 · 모두 끄기 · 취소 = 저장 0 · 미리보기 중 다른 기기가 바꿈/지움
   ⑥ 주소 못 찾음 · PIN 겹침/성공 · 못 올린 줄과 섞임 · 500줄
   ⑦ 미리보기 화면 — 390 폭 · escape · 붉은 줄 · 글 그대로(보고문용) */
const { chromium, devices } = require('playwright');
const fs = require('fs');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92j_new.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
const BIZ = ['academy', 'public', 'logistics', 'delivery'];

async function openPage(b, biz, vp) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }, vp ? { viewport: vp } : {}));
  const p = await ctx.newPage(); const st = { reqs: [], bodies: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); st.reqs.push(u.split('/api/')[1].split('?')[0]);
    let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    if (q.action) st.bodies.push(q);
    let body = { ok: true, code: 0 };
    if (/kakao-search/.test(u)) body = /NOGEO/.test(decodeURIComponent(u)) ? { documents: [] } : { documents: [{ x: '126.80', y: '37.50', address_type: 'ROAD_ADDR' }] };
    if (q.action === 'checkPinDup') body = { ok: true, dup: q.pin === '7777' };
    if (q.action === 'setMemberPin') body = q.pin === '7777' ? { ok: false, message: '이미 다른 분이 쓰는 PIN 이에요' } : { ok: true };
    if (q.action === 'migrateMemberPins') body = { ok: true, dup: 0, bad: 0 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + fileNew, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof handleExcelFile === 'function' && typeof xlPreviewOpen === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((biz) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    const lg = biz === 'logistics' || biz === 'delivery';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92j';
    window._auth = { currentUser: { uid: 'own_x', isAnonymous: false, getIdToken: async () => 'TOK' } };
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.42, destLon: 126.67, destName: '학원', name: '시험' });
    currentMode = 'admin'; currentAdminTab = 'members';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }, { id: 'car2', name: '2호차', driver: '이', phone: '010-9000-0002' }];
    courses = lg ? [] : [{ id: 'c1', name: '3시30분반', depart: '15:00' }, { id: 'c2', name: '5~6시반', depart: '17:00' }];
    members = []; nextId = 100;
    window.__alerts = []; window.alert = (m) => { window.__alerts.push(String(m)); };
    window.__saves = 0;
    window.saveCarState = () => Promise.resolve(true);
    window.saveMembers = function () { window.__saves++; try { localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members)); } catch (e) {} return Promise.resolve(true); };
    window.saveCourses = function () { window.__saves++; };
    if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
    window.__grab = function (fn) { let got = null; const w = XLSX.writeFile; XLSX.writeFile = function (wb, name) { got = { wb, name }; }; try { fn(); } finally { XLSX.writeFile = w; } return got; };
    window.__aoaOf = function (wb) { return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }); };
    window.__bin = function (aoa) { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 's'); return XLSX.write(wb, { type: 'binary', bookType: 'xlsx' }); };
    window.__exportAoa = function () { return __aoaOf(__grab(() => downloadMembersExcel()).wb); };
    /* 올리기 → 미리보기가 뜰 때까지 (저장은 안 누른다) */
    window.__open = async function (aoa) {
      const el = document.getElementById('upload-result'); el.textContent = '';
      const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: __bin(aoa) } }), 0); }; };
      handleExcelFile({ name: 'm.xlsx' });
      for (let t = 0; t < 400; t++) { await new Promise((r) => setTimeout(r, 25)); if (document.getElementById('excel-preview-modal') || /⛔ 이 업종/.test(el.textContent)) break; }
      window.FileReader = Orig;
      const md = document.getElementById('excel-preview-modal');
      return { head: (document.getElementById('xp-head') || {}).textContent || '', text: md ? md.innerText : '', rows: md ? md.querySelectorAll('[data-xp-i]').length : -1, warn: md ? md.querySelectorAll('.xp-warn').length : -1 };
    };
    window.__save = async function () {
      const el = document.getElementById('upload-result');
      document.getElementById('xp-save').click();
      for (let t = 0; t < 1200; t++) { await new Promise((r) => setTimeout(r, 25)); if (/업로드 완료/.test(el.textContent)) break; }
      await new Promise((r) => setTimeout(r, 30));
      return el.textContent;
    };
    window.__mem = function () { return JSON.parse(JSON.stringify(members)); };
    window.__seed = function (list) { members = JSON.parse(JSON.stringify(list)); try { localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members)); } catch (e) {} };
  }, biz);
  return { ctx, p, st };
}
/* 4업종 「모든 칸 채운」 두 사람(92-I 왕복과 같은 꼴) + 요일 없는 사람 */
const seedOf = (biz) => {
  const lg = biz === 'logistics' || biz === 'delivery';
  const a = { id: 1, name: '가나다', courseId: lg ? '' : 'c2', carId: 'car2', location: '인천 연수구 용담로 111', addrDetail: '101동 202호', lat: 37.45, lon: 126.7, phone: '010-1234-5678', phone2: lg ? '' : '010-9876-5432', days: ['월', '수', '금'], regfee: lg ? 0 : 50000, monthly: lg ? 0 : 120000, note: '정문 대기', on: true, offOn: true, dropLocation: '인천 연수구 용담로 111', dropLat: 37.45, dropLon: 126.7, hasPin: true, photo: 'data:x' };
  const z = { id: 2, name: '라마바', courseId: lg ? '' : 'c1', carId: 'car1', location: '인천 남동구 만수동 1', lat: 37.44, lon: 126.71, phone: '010-2222-3333', phone2: '', days: [], regfee: 0, monthly: 0, note: '', on: false, dropLocation: '인천 남동구 만수동 1', dropLat: 37.44, dropLon: 126.71 };
  if (!lg) { Object.assign(a, { carIdDrop: 'car1', dropLocation: '행복아파트 101동', dropLat: 37.46, dropLon: 126.69, aloneDrop: true, byDay: { '화': { courseId: 'c1', carId: 'car1', pickLoc: '용현초 정문', pickLat: 37.47, pickLon: 126.68 } } }); Object.assign(z, { carIdDrop: '', aloneDrop: false, byDay: {} }); }
  if (biz === 'logistics') Object.assign(a, { bizNo: '123-45-67890', ceo: '김한빛', bizCat: '도소매', bizItem: '식품', bizEmail: 'tax@hanbit.com' });
  if (biz === 'delivery') { Object.assign(a, { ordNo: '00123', courier: '05', invoice: '012345678901', sender: '프리존', senderPhone: '010-1111-2222' }); Object.assign(z, { ordNo: 'ORD-9', courier: '', invoice: '', sender: '', senderPhone: '' }); }
  return [a, z];
};
const kakaoN = (st) => st.reqs.filter((u) => /kakao-search/.test(u)).length;
const diffKeys = (A, B) => { const ks = new Set([...Object.keys(A || {}), ...Object.keys(B || {})]); return [...ks].filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k])).sort().join(','); };

(async () => {
  const b = await chromium.launch();
  const sample = {};
  try {
    console.log('════ ① 4업종 — 안 고치고 다시 올림');
    for (const biz of BIZ) {
      const X = await openPage(b, biz);
      const r = await X.p.evaluate(async (seed) => {
        __seed(seed); const before = JSON.stringify(members); const aoa = __exportAoa();
        const pv = await __open(aoa); const s0 = __saves; const t = await __save();
        return { pv, t, same: JSON.stringify(members) === before, saves: __saves - s0, hdrEnd: aoa[0].slice(-1)[0] };
      }, seedOf(biz));
      ck('★ ' + biz + ' 미리보기 머리', r.pv.head, '새로 0명 · 바뀐 사람 0명 · 그대로 2명 · 못 올린 줄 0');
      ck('★ ' + biz + ' 저장 0 · 주소 검색 0 · PIN 보내기 0 · 자료 바이트 같음', [r.saves, kakaoN(X.st), X.st.bodies.length, r.same].join(' '), '0 0 0 true');
      ck('  ' + biz + ' 내려받기 맨 끝 칸 · 결과 글', r.hdrEnd + ' | ' + r.t.split('\n')[0], '번호(고치지 마세요) | ✅ 업로드 완료! 0명 등록, 0명 건너뜀 · 그대로 2명');
      ck('  ' + biz + ' 페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ② 칸마다 하나씩 고침 → 그 칸만 바뀜');
    const CASES = {
      academy: [['이름', '가나다라', 'name'], ['코스(수업반)', '3시30분반', 'courseId'], ['차량', '1호차', 'carId,carIdDrop'], ['하원 차량', '2호차', 'carIdDrop'], ['보호자연락처1', '010-5555-6666', 'phone'], ['보호자연락처2', '010-7777-8888', 'phone2'], ['등원요일', '월,화', 'days'],
        ['등록비', '60,000', 'regfee'], ['월정액', '130,000원', 'monthly,monthlyHist'], ['특이사항', '후문', 'note'], ['상세주소', '3층', 'addrDetail'], ['혼자하차', '아니오', 'aloneDrop'], ['요일별설정', '목>하차:할머니집', 'byDay'],   /* ★ 92-N: 월정액을 바꾸면 이력(monthlyHist)도 */
        ['픽업장소', '인천 연수구 새주소 5', 'lat,location,lon'], ['하차장소', '새 하차 9', 'dropLat,dropLocation,dropLon']],
      logistics: [['거래처명', '새상호', 'name'], ['거래처전화', '032-999-8888', 'phone'], ['배송요일', '화', 'days'], ['사업자등록번호', '222-33-44444', 'bizNo'], ['대표자', '이대표', 'ceo'], ['업태', '제조', 'bizCat'], ['종목', '부품', 'bizItem'], ['계산서이메일', 'a@b.c', 'bizEmail'], ['특이사항', '새메모', 'note'], ['상세주소', '5층', 'addrDetail'], ['배정차량', '1호차', 'carId'],
        ['거래처주소', '인천 남동구 새길 2', 'dropLat,dropLocation,dropLon,lat,location,lon']],
      delivery: [['주문번호', 'NEW-1', 'ordNo'], ['받는분', '새받는분', 'name'], ['받는분연락처', '010-4444-5555', 'phone'], ['택배사', 'CJ', 'courier'], ['송장번호', '999', 'invoice'], ['보내는사람', '새보냄', 'sender'], ['보내는전화', '010-3333-1111', 'senderPhone'], ['배송메세지', '문앞', 'note'], ['배송요일', '매일', 'days']]
    };
    for (const biz of ['academy', 'logistics', 'delivery']) {
      const X = await openPage(b, biz);
      for (const [col, val, want] of CASES[biz]) {
        const r = await X.p.evaluate(async ({ seed, col, val }) => {
          __seed(seed); const before = JSON.parse(JSON.stringify(members[0])); const aoa = __exportAoa();
          const j = aoa[0].indexOf(col); aoa[1][j] = val;
          const pv = await __open(aoa); await __save();
          return { pv, before, after: members.find((m) => m.id === 1), z: JSON.stringify(members[1]) === JSON.stringify(seed[1]) };
        }, { seed: seedOf(biz), col, val });
        ck('  ' + biz + ' 「' + col + '」 → 바뀐 칸 · 다른 사람 그대로', diffKeys(r.before, r.after) + ' | ' + r.pv.head.replace(/ · 그대로.*/, '') + ' | ' + r.z, want + ' | 새로 0명 · 바뀐 사람 1명 | true');
      }
      ck('  ' + biz + ' 페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, 'academy');
      const r = await X.p.evaluate(async (seed) => {
        seed[1].dropLocation = seed[1].location; __seed(seed); const aoa = __exportAoa();
        aoa[2][aoa[0].indexOf('픽업장소')] = '인천 새동네 77';
        await __open(aoa); await __save(); const m = members[1];
        return [m.location, m.dropLocation, m.dropLat].join(' / ');
      }, seedOf('academy'));
      ck('★ 하차가 「픽업과 같음」이던 사람 — 픽업 바꾸면 하차도 따라감', r, '인천 새동네 77 / 인천 새동네 77 / 37.5');
      const g = await X.p.evaluate(async (seed) => { __seed(seed); const aoa = __exportAoa(); aoa[1][aoa[0].indexOf('요일별설정')] = '화>코스:3시30분반|등원차:1호차|픽업:용현초 정문 ; 목>하차:할머니집'; window.__k0 = 0; await __open(aoa); await __save(); return JSON.stringify(members[0].byDay); }, seedOf('academy'));
      ck('  요일별 장소 — 안 바뀐 화요일은 좌표 그대로 · 새 목요일만 찾음', [/"pickLat":37.47/.test(g), /"dropLoc":"할머니집","dropLat":37.5/.test(g), kakaoN(X.st)].join(' '), 'true true 2');
      await X.ctx.close();
    }

    console.log('\n════ ③ 빈칸·없는 칸·0·지우는 말');
    {
      const X = await openPage(b, 'academy');
      let r = await X.p.evaluate(async (seed) => {
        __seed(seed); const before = JSON.stringify(members); const aoa = __exportAoa();
        const keep = ['이름', '번호(고치지 마세요)']; aoa[1] = aoa[1].map((v, j) => (keep.indexOf(aoa[0][j]) >= 0 ? v : ''));
        const pv = await __open(aoa); await __save(); return { head: pv.head, same: JSON.stringify(members) === before };
      }, seedOf('academy'));
      ck('★ 이름·번호만 두고 모두 빈칸 → 그대로(지우지 않음)', r.head + ' ' + r.same, '새로 0명 · 바뀐 사람 0명 · 그대로 2명 · 못 올린 줄 0 true');
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const before = JSON.stringify(members);
        const pv = await __open([['이름', '픽업장소', '월정액'], ['가나다', '인천 연수구 용담로 111', '']]); await __save(); return { head: pv.head, same: JSON.stringify(members) === before };
      }, seedOf('academy'));
      ck('  없는 칸(옛 양식 세 칸) → 그대로', r.head + ' ' + r.same, '새로 0명 · 바뀐 사람 0명 · 그대로 1명 · 못 올린 줄 0 true');
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); const c = (h) => aoa[0].indexOf(h);
        aoa[1][c('월정액')] = 0; aoa[1][c('등원요일')] = '없음'; aoa[1][c('요일별설정')] = '없음'; aoa[1][c('하원 차량')] = '등원과 같음'; aoa[1][c('혼자하차')] = '아니오';
        const pv = await __open(aoa); await __save(); const m = members[0];
        return [m.monthly, JSON.stringify(m.days), JSON.stringify(m.byDay), JSON.stringify(m.carIdDrop), m.aloneDrop, pv.text.includes('월정액 120,000 → 0')].join(' ');
      }, seedOf('academy'));
      ck('★ 0 · 「없음」×2 · 「등원과 같음」 · 「아니오」 → 지워짐', r, '0 [] {} "" false true');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ④ 누구인가');
    {
      const X = await openPage(b, 'academy');
      let r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); aoa[1][0] = '새이름';
        const pv = await __open(aoa); await __save(); return { pv, n: members.map((m) => m.id + ':' + m.name).join(' ') };
      }, seedOf('academy'));
      ck('★ 이름 바꿈(번호 + 연락처로 찾음) · 붉은 줄', r.n + ' | ' + r.pv.warn + ' ' + /⚠ 이름·연락처가 바뀌어요/.test(r.pv.text), '1:새이름 2:라마바 | 1 true');
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); aoa[1][0] = '딴사람'; aoa[1][aoa[0].indexOf('보호자연락처1')] = '010-0000-0000'; aoa[1][aoa[0].indexOf('보호자연락처2')] = '';
        const pv = await __open(aoa); return pv;
      }, seedOf('academy'));
      ck('★ 다른 업체 파일(번호 같고 이름·연락처 다름) → 안 고침', r.head + ' | ' + /번호 1 은\(는\) 「가나다」 인데 이름·연락처가 모두 달라 다른 사람으로 보여요/.test(r.text), '새로 0명 · 바뀐 사람 0명 · 그대로 1명 · 못 올린 줄 1 | true');
      await X.p.evaluate(() => xlPreviewClose());
      r = await X.p.evaluate(async (seed) => {
        const t = JSON.parse(JSON.stringify(seed[1])); t.id = 3; t.name = seed[0].name; t.phone = '010-3333-4444'; seed.push(t); __seed(seed);
        const H = ['이름', '픽업장소', '보호자연락처1', '월정액'];
        const a1 = await __open([H, ['가나다', 'x', '010-3333-4444', 7]]); await __save();
        const got = members.find((m) => m.id === 3).monthly + '/' + members.find((m) => m.id === 1).monthly;
        const a2 = await __open([H, ['가나다', 'x', '', 8]]);
        xlPreviewClose(); return { a1: a1.head, got, a2: a2.head, w: /같은 이름이 2명이라 누구인지 못 가려요/.test(a2.text) };
      }, seedOf('academy'));
      ck('★ 동명이인 — 연락처로 가림', r.a1 + ' | ' + r.got, '새로 0명 · 바뀐 사람 1명 · 그대로 0명 · 못 올린 줄 0 | 7/120000');
      ck('  동명이인 — 연락처 없으면 안 고침', r.a2 + ' | ' + r.w, '새로 0명 · 바뀐 사람 0명 · 그대로 0명 · 못 올린 줄 1 | true');
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); const row = aoa[1].slice(); row[aoa[0].indexOf('월정액')] = 1; aoa.push(row);
        const pv = await __open(aoa); xlPreviewClose(); return pv;
      }, seedOf('academy'));
      ck('★ 한 사람 두 줄 → 둘 다 안 고침', r.head + ' | ' + /2줄 가나다 — 한 파일에 같은 사람이 두 줄이에요 \(2줄·4줄\)/.test(r.text), '새로 0명 · 바뀐 사람 0명 · 그대로 1명 · 못 올린 줄 2 | true');
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); const j = aoa[0].indexOf('번호(고치지 마세요)'); aoa.forEach((row) => row.splice(j, 1)); aoa[1][aoa[0].indexOf('월정액')] = 99;
        const pv = await __open(aoa); await __save(); return pv.head + ' | ' + members[0].monthly;
      }, seedOf('academy'));
      ck('  번호 칸 지운 파일 → 이름으로 찾음', r, '새로 0명 · 바뀐 사람 1명 · 그대로 1명 · 못 올린 줄 0 | 99');
      await X.ctx.close();
      const D = await openPage(b, 'delivery');
      r = await D.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); aoa[2][aoa[0].indexOf('번호(고치지 마세요)')] = ''; aoa[2][aoa[0].indexOf('송장번호')] = '777';
        const pv = await __open(aoa); await __save(); return pv.head + ' | ' + members[1].invoice;
      }, seedOf('delivery'));
      ck('  택배 — 번호 없으면 주문번호로 찾음', r, '새로 0명 · 바뀐 사람 1명 · 그대로 1명 · 못 올린 줄 0 | 777');
      await D.ctx.close();
    }

    console.log('\n════ ⑤ 체크 · 취소 · 미리보기 중 다른 기기');
    {
      const X = await openPage(b, 'academy');
      let r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); const j = aoa[0].indexOf('월정액'); aoa[1][j] = 1; aoa[2][j] = 2;
        await __open(aoa); document.querySelector('[data-xp-i="0"]').checked = false; await __save();
        return members.map((m) => m.monthly).join(',');
      }, seedOf('academy'));
      ck('★ 체크 끈 줄은 안 바뀜', r, '120000,2');
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); const j = aoa[0].indexOf('월정액'); aoa[1][j] = 1; aoa[2][j] = 2;
        await __open(aoa); xlPreviewToggleAll(); const t1 = document.getElementById('xp-all').textContent; const off = [...document.querySelectorAll('[data-xp-i]')].every((c) => !c.checked);
        xlPreviewToggleAll(); const on = [...document.querySelectorAll('[data-xp-i]')].every((c) => c.checked); xlPreviewClose(); return [t1, off, on].join(' ');
      }, seedOf('academy'));
      ck('  모두 끄기 ↔ 모두 켜기', r, '모두 켜기 true true');
      const k0 = kakaoN(X.st), b0 = X.st.bodies.length;
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const before = JSON.stringify(members); const s0 = __saves; const n0 = nextId, c0 = courses.length; const aoa = __exportAoa();
        aoa[1][aoa[0].indexOf('픽업장소')] = '새주소'; aoa[1][aoa[0].indexOf('PIN')] = '4321'; aoa[1][aoa[0].indexOf('코스(수업반)')] = '새코스'; aoa.push(['새사람', '없던코스', '1호차', '', '주소N']);
        const pv = await __open(aoa); document.querySelector('#excel-preview-modal button[onclick="xlPreviewClose()"]').click();
        await new Promise((r) => setTimeout(r, 300));
        return [pv.head, JSON.stringify(members) === before, __saves - s0, nextId - n0, courses.length - c0, !!document.getElementById('excel-preview-modal'), document.getElementById('upload-result').textContent].join(' | ');
      }, seedOf('academy'));
      ck('★ 취소 — 바뀐 것 0(자료·저장·번호·코스) · 창 닫힘', r + ' | 주소검색 ' + (kakaoN(X.st) - k0) + ' · PIN ' + (X.st.bodies.length - b0), '새로 1명 · 바뀐 사람 1명 · 그대로 1명 · 못 올린 줄 0 | true | 0 | 0 | 0 | false | 취소했어요 — 바뀐 것은 없어요 | 주소검색 0 · PIN 0');
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); aoa[1][aoa[0].indexOf('월정액')] = 5; aoa[2][aoa[0].indexOf('월정액')] = 6;
        await __open(aoa);
        /* 미리보기 중 다른 기기 — 1번의 특이사항을 바꿈(리스너가 배열을 새로 줌) · 2번을 지움 */
        const fresh = JSON.parse(JSON.stringify(members)); fresh[0].note = '다른 기기'; members = [fresh[0]];
        const t = await __save(); const m = members[0];
        return [members.length, m.note, m.monthly, /그 사이 지워진 사람이라 고치지 않았어요/.test(t)].join(' ');
      }, seedOf('academy'));
      ck('★ 미리보기 중 다른 기기가 바꾼 칸은 그대로 · 지운 사람은 안 되살림', r, '1 다른 기기 5 true');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 주소 못 찾음 · PIN · 섞임 · 500줄');
    {
      const X = await openPage(b, 'academy');
      let r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); const c = (h) => aoa[0].indexOf(h);
        aoa[1][c('픽업장소')] = '없는곳 NOGEO'; aoa[1][c('월정액')] = 7;
        aoa[2][c('PIN')] = '7777';
        aoa.push(['없는차', '', '9호차', '', '주소Q']); aoa.push(['새로', '', '', '', '주소R', '010-1']);
        const pv = await __open(aoa); const t = await __save(); const m = members[0], z = members[1];
        return { pv: pv.head, loc: m.location + '/' + m.lat + '/' + m.monthly, pin: String(z.pin) + '/' + String(z.hasPin), t };
      }, seedOf('academy'));
      ck('★ 주소 못 찾음 — 주소는 그대로 · 월정액은 고침', r.loc + ' | ' + /1줄|2줄 가나다 — 주소 「없는곳 NOGEO」 위치를 못 찾아 주소는 그대로 뒀어요/.test(r.t), '인천 연수구 용담로 111/37.45/7 | true');
      ck('★ PIN 서버 거절 — PIN 만 그대로 · 알림', r.pin + ' | ' + /3줄 라마바 — PIN 은 그대로 뒀어요 — 이미 다른 분이 쓰는 PIN 이에요/.test(r.t), 'undefined/undefined | true');
      ck('  못 올린 줄·새 사람과 섞임', r.pv + ' | ' + /4줄 없는차 — 「9호차」 라는 차량이 없어요/.test(r.t) + ' ' + /1명 등록, 1명 고침, 1명 건너뜀/.test(r.t), '새로 1명 · 바뀐 사람 2명 · 그대로 0명 · 못 올린 줄 1 | true true');
      r = await X.p.evaluate(async (seed) => {
        __seed(seed); const aoa = __exportAoa(); aoa[2][aoa[0].indexOf('PIN')] = '4321';
        await __open(aoa); await __save(); const z = members[1]; return [String(z.pin), z.hasPin].join('/');
      }, seedOf('academy'));
      ck('  PIN 성공 — 평문 0 · hasPin', r + ' | ' + X.st.bodies.filter((q) => q.action === 'setMemberPin').map((q) => q.memberId + ':' + q.pin).join(','), 'undefined/true | 2:7777,2:4321');
      const big = await X.p.evaluate(async () => {
        const list = []; for (let i = 0; i < 500; i++) list.push({ id: i + 1, name: '많이' + i, courseId: 'c1', carId: 'car1', location: '주소' + i, lat: 37.4, lon: 126.6, dropLocation: '주소' + i, dropLat: 37.4, dropLon: 126.6, phone: '010-1000-' + String(1000 + i), phone2: '', days: ['월'], regfee: 0, monthly: 100, note: '', on: true, carIdDrop: '', aloneDrop: false, byDay: {} });
        __seed(list); const aoa = __exportAoa(); const j = aoa[0].indexOf('월정액'); for (let i = 1; i < aoa.length; i++) aoa[i][j] = 200;
        const t0 = performance.now(); const pv = await __open(aoa); const tOpen = Math.round(performance.now() - t0);
        const t1 = performance.now(); await __save(); const tSave = Math.round(performance.now() - t1);
        return { head: pv.head, rows: pv.rows, ok: members.every((m) => m.monthly === 200), tOpen, tSave };
      });
      ck('★ 500줄 — 미리보기 500줄 · 모두 고침', [big.head, big.rows, big.ok].join(' | '), '새로 0명 · 바뀐 사람 500명 · 그대로 0명 · 못 올린 줄 0 | 500 | true');
      console.log('    (500줄 미리보기까지 ' + big.tOpen + 'ms · 저장 ' + big.tSave + 'ms)');
      ck('  500줄 — 미리보기 3초 안', big.tOpen < 3000, true);
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ⑦ 미리보기 화면 (390) · escape · 글 그대로');
    {
      const X = await openPage(b, 'academy', { width: 390, height: 844 });
      const r = await X.p.evaluate(async (seed) => {
        seed[0].name = '<b>가"나\'</b>'; __seed(seed); const aoa = __exportAoa(); const c = (h) => aoa[0].indexOf(h);
        aoa[1][c('월정액')] = 70000; aoa[1][c('보호자연락처1')] = '010-5555-6666';
        aoa[2][c('등원요일')] = '월수'; aoa[2][c('하원 차량')] = '2호차';
        aoa.push(['새친구', '3시30분반', '1호차', '', '인천 새길 1', '010-1212-3434']); aoa.push(['', '', '', '', '주소만']);
        const pv = await __open(aoa); const md = document.querySelector('#excel-preview-modal > div');
        const fit = document.documentElement.scrollWidth <= window.innerWidth && md.getBoundingClientRect().right <= window.innerWidth;
        const tags = document.querySelectorAll('#excel-preview-modal b b').length;
        return { pv, fit, tags };
      }, seedOf('academy'));
      ck('★ 390 — 가로 넘침 0 · 이름 escape(태그로 안 읽힘)', r.fit + ' ' + r.tags + ' ' + r.pv.text.includes('<b>가"나\'</b>'), 'true 0 true');
      ck('  붉은 줄 = 연락처 바뀐 사람 하나', r.pv.warn, 1);
      sample.text = r.pv.text;
      fs.writeFileSync(require('os').tmpdir() + '/run92j_preview.txt', r.pv.text);
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS 0.18.5 · 주소 검색·서버 가짜 — 실제 카카오·문자·티맵 0');
  process.exit(fail ? 1 : 0);
})();
