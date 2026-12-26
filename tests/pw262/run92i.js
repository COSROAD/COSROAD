/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-I(v426) — 엑셀 양식·올리기·내려받기 맞춤 (크롬 · 진짜 SheetJS 0.18.5(앱과 같은 판 · tests/fixtures/vendor) · 주소 검색·서버 모두 가짜 · 실제 카카오·문자·티맵 0)
   ⓪ 지시문 0번 표 16줄 — OLD(39cab6c)에서 재현 → 지금 판에서 맞음
   ① 4업종 왕복: 모든 칸 채운 사람 → 내려받기 → 빈 업체에 올리기 → PIN 말고 같음
   ② 샘플 양식 그대로 올리기 = OLD 와 같은 값(새 칸 빼고) · 4업종
   ③ 옛 양식 셋 + .xls · 칸 순서 섞기 · 빈 줄 사이 · 숫자/글자 칸 섞기 · 꺾쇠·따옴표 이름 · 500줄
   ④ 만든 파일 다시 읽어 칸 형식(PIN·전화·송장·주문번호 = 글자)
   ⑤ 결과 글 — 줄 번호·이름·까닭 · 20줄 + 외 · 안내 있으면 「확인」(저절로 안 넘어감) · 없으면 저절로
   ⑥ 품목: 머리글로 · 메모 저장·수정 칸 · 겹침 이름 · 다른 양식 거절 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92I_OLD || '39cab6c';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92i_new.html', fileOld = COS_ROOT + '/_run92i_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));
const BIZ = ['academy', 'public', 'logistics', 'delivery'];

async function openPage(b, file, biz, opt) {
  opt = opt || {};
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { reqs: [], bodies: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); st.reqs.push(u.split('/api/')[1]);
    let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    if (q.action) st.bodies.push(q);
    let body = { ok: true, code: 0 };
    if (/kakao-search/.test(u)) body = /NOGEO/.test(decodeURIComponent(u)) ? { documents: [] } : { documents: [{ x: '126.70', y: '37.45', address_type: 'ROAD_ADDR' }] };
    if (q.action === 'checkPinDup') body = { ok: true, dup: q.pin === '7777' };
    if (q.action === 'migrateMemberPins') body = { ok: true, moved: (q.members || []).length, dup: 0, bad: 0 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof handleExcelFile === 'function' && typeof saveMember === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate(({ biz, opt }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    const lg = biz === 'logistics' || biz === 'delivery';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92i';
    window._auth = { currentUser: { uid: 'own_x', isAnonymous: false, getIdToken: async () => 'TOK' } };
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: 37.42, destLon: 126.67, destName: '학원', name: '시험' });
    currentMode = 'admin';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }, { id: 'car2', name: '2호차', driver: '이', phone: '010-9000-0002' }];
    courses = lg ? [] : [{ id: 'c1', name: '3시30분반', depart: '15:00' }, { id: 'c2', name: '5~6시반', depart: '17:00' }];
    members = []; nextId = 1;
    const g = getFbOrgId(); localStorage.setItem('tkd_members__' + g, '[]'); localStorage.setItem('tkd_cars__' + g, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + g, JSON.stringify(courses));
    window.__alerts = []; window.alert = (m) => { window.__alerts.push(String(m)); };
    window.saveCarState = () => Promise.resolve(true); window.saveMembers = function () { try { localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members)); } catch (e) {} return Promise.resolve(true); }; window.saveCourses = function () {};
    window.__saved = null; window.saveProducts = function (l) { window.__saved = JSON.parse(JSON.stringify(l)); localStorage.setItem('tkd_products', JSON.stringify(l)); };
    window.loadProducts = function () { try { return JSON.parse(localStorage.getItem('tkd_products') || '[]'); } catch (e) { return []; } };
    window.__renders = 0; const _ra = window.renderAdminTab; window.renderAdminTab = function (t) { if (t === 'members') window.__renders++; try { return _ra(t); } catch (e) {} };
    /* 파일 하나를 올리는 길 — 진짜 XLSX 로 파일을 만들고 FileReader 만 바꿔 끼운다 */
    window.__wbBin = function (aoa, bookType) { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 's'); return XLSX.write(wb, { type: 'binary', bookType: bookType || 'xlsx' }); };
    window.__upload = async function (bin, wantDone) {
      if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
      const el = document.getElementById('upload-result'); el.textContent = '';
      const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
      handleExcelFile({ name: 'm.xlsx' });
      for (let t = 0; t < 600; t++) { await new Promise((r) => setTimeout(r, 50)); const sv = document.getElementById('xp-save'); if (sv) sv.click(); /* ★ 92-J: 미리보기 → 「이대로 저장」 */ if (/업로드 완료|⛔ 이 업종/.test(el.textContent)) break; }
      window.FileReader = Orig;
      await new Promise((r) => setTimeout(r, 30));
      return el.textContent;
    };
    window.__uploadProd = async function (aoa) {
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), '품목');
      const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
      const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsArrayBuffer = function () { setTimeout(() => fr.onload({ target: { result: buf } }), 0); }; };
      window.openProductManager = function () {};
      window.__alerts = []; uploadProductExcel({ target: { files: [{ name: 'p.xlsx' }] } });
      for (let t = 0; t < 100; t++) { await new Promise((r) => setTimeout(r, 30)); if (window.__alerts.length) break; }
      window.FileReader = Orig;
      return { alert: window.__alerts.join('|'), list: loadProducts() };
    };
    /* 내려받기·샘플 — writeFile 을 바꿔 끼워 책을 손에 쥔다 */
    window.__grab = function (fn) { let got = null; const w = XLSX.writeFile; XLSX.writeFile = function (wb, name) { got = { wb, name }; }; try { fn(); } finally { XLSX.writeFile = w; } return got; };
    window.__aoa = function (wb, i) { return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[i || 0]], { header: 1, defval: '' }); };
    window.__mem = function () { return JSON.parse(JSON.stringify(members)); };
  }, { biz, opt });
  return { ctx, p, st };
}
const MH = ['이름', '코스(수업반)', '차량', '하원 차량', '픽업장소', '보호자연락처1', '보호자연락처2', '등원요일', '등록비', '월정액', 'PIN', '특이사항', '하차장소', '요일별설정'];
const mrow = (o) => [o.name || '가', o.course || '3시30분반', o.car == null ? '1호차' : o.car, o.dropCar || '', o.loc || '주소A', o.ph || '010-1111-2222', '', o.days == null ? '월,수' : o.days, o.reg == null ? 0 : o.reg, o.mon == null ? 0 : o.mon, o.pin == null ? '' : o.pin, '', o.drop || '', ''];
const up = (X, aoa, bt) => X.p.evaluate(async ({ aoa, bt }) => { const t = await __upload(__wbBin(aoa, bt)); return { t, m: __mem() }; }, { aoa, bt });

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⓪ 0번 표 16줄 — ' + OLD + ' 재현 / 지금 판');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const isNew = tag === 'NEW', star = isNew ? '  ' : '★ ';
      let X;
      // 1 금액
      X = await openPage(b, file, 'academy');
      let r = await up(X, [MH, mrow({ name: '금액', reg: '50,000', mon: '100,000원' })]);
      ck(star + tag + ' 1 등록비 「50,000」·월정액 「100,000원」', r.m.map((m) => m.regfee + '/' + m.monthly).join(','), isNew ? '50000/100000' : '50/100');
      await X.ctx.close();
      // 3·4 요일
      X = await openPage(b, file, 'academy');
      r = await up(X, [MH, mrow({ name: 'a', days: '월수금' }), mrow({ name: 'b', days: '월·수' }), mrow({ name: 'c', days: '월요일,수요일' }), mrow({ name: 'd', days: '월/수' }), mrow({ name: 'e', days: '월, 수요일, 금' })]);
      ck(star + tag + ' 3·4 요일 다섯 꼴', r.m.map((m) => m.name + ':' + m.days.join('')).join(' '), isNew ? 'a:월수금 b:월수 c:월수 d:월수 e:월수금' : 'a:월화수목금토일 b:월화수목금토일 c:월화수목금토일 d:월화수목금토일 e:월금');
      await X.ctx.close();
      // 5 없는 차량
      X = await openPage(b, file, 'academy');
      r = await up(X, [MH, mrow({ name: '구호', car: '9호차' }), mrow({ name: '팔호', dropCar: '8호차' })]);
      ck(star + tag + ' 5 「9호차」·하원 「8호차」', r.m.map((m) => m.name + ':' + m.carId + '/' + (m.carIdDrop || '-')).join(' ') + (isNew ? ' | ' + /2줄 구호 — 「9호차」 라는 차량이 없어요/.test(r.t) + ' ' + /3줄 팔호 — 하원 차량 「8호차」/.test(r.t) : ''), isNew ? ' | true true' : '구호:car1/- 팔호:car1/-');
      await X.ctx.close();
      // 6 하차장소 못 찾음
      X = await openPage(b, file, 'academy');
      r = await up(X, [MH, mrow({ name: '하차', drop: '먼곳 NOGEO' })]);
      const m6 = r.m[0] || {};
      const dp = await X.p.evaluate(() => { const m = members[0]; return m ? String(dayPlace(m, '월', 'drop').lat) : 'x'; });
      ck(star + tag + ' 6 하차장소 못 찾음 — 하차 좌표 · 하원 위치', [String(m6.dropLat), dp, /하차장소 위치를 못 찾음: 하차/.test(r.t)].join(' '), isNew ? 'null null true' : '37.45 37.45 false');
      await X.ctx.close();
      // 7 PIN 123(숫자) · 'abcd'
      X = await openPage(b, file, 'academy');
      r = await up(X, [MH, mrow({ name: '핀', pin: 123 }), mrow({ name: '핀글', pin: 'abcd' })]);
      await X.p.waitForTimeout(300);
      r.m = await X.p.evaluate(() => __mem());
      const mig = X.st.bodies.filter((q) => q.action === 'migrateMemberPins').map((q) => (q.members || []).map((x) => x.pin).join(',')).join(';');
      ck(star + tag + ' 7 PIN 123·abcd — 저장 값 · 서버로 보낸 PIN', r.m.map((m) => m.name + ':' + (m.pin == null ? '∅' : m.pin) + (m.hasPin ? '#' : '')).join(' ') + ' | ' + mig, isNew ? '핀:∅# 핀글: | 0123' : '핀:123 핀글:abcd | ');
      if (isNew) ck('  NEW 7 PIN 안내 — 핀글 이름', /PIN 이 4자리 숫자가 아니라 PIN 없이 올림: 핀글/.test(r.t), true);
      await X.ctx.close();
      // 8·9·10 택배
      X = await openPage(b, file, 'delivery');
      const DH = ['배정차량', '주문번호', '받는분', '받는분연락처', '배송지주소', '배송요일', '택배사', '송장번호', '보내는사람', '보내는전화', '배송메세지'];
      r = await up(X, [DH, ['', 'O1', '빈차', '010-1', '주소1', '', 'CJ대한통운', '1', '', '', ''], ['1호차', 'O2', '같은이름', '010-2', '주소2', '', '대한통운', '2', '', '', ''], ['1호차', 'O3', '같은이름', '010-3', '주소3', '', '한진', '3', '', '', ''],
        ['1호차', 'O4', 'c4', '010-4', '주소4', '', '우체국', '4', '', '', ''], ['1호차', 'O5', 'c5', '010-5', '주소5', '', '롯데', '5', '', '', ''], ['1호차', 'O6', 'c6', '010-6', '주소6', '', '로젠', '6', '', '', ''], ['1호차', 'O7', 'c7', '010-7', '주소7', '', '경동택배', '7', '', '', '']]);
      ck(star + tag + ' 8 배정차량 빈 줄 · 9 같은 이름 다른 주문', r.m.map((m) => m.name + ':' + m.carId).join(' '), isNew ? '빈차:car1 같은이름:car1 같은이름:car1 c4:car1 c5:car1 c6:car1 c7:car1' : '같은이름:car1 c4:car1 c5:car1 c6:car1 c7:car1');
      ck(star + tag + ' 10 택배사 줄임말 여섯', r.m.filter((m) => m.name !== '빈차').map((m) => m.courier || '∅').join(' ') + (isNew ? ' | ' + /모르는 택배사라 비워 둠: c7\(「경동택배」\)/.test(r.t) : ''), isNew ? '04 05 01 08 06 ∅ | true' : '∅ ∅ ∅ ∅ ∅');
      await X.ctx.close();
      // 11 다른 양식
      X = await openPage(b, file, 'academy');
      r = await up(X, [['코드', '품명', '규격', '단위', '과세구분', '메모', '단가', ''], ['', '', '', '', '', '', '입고가', '출고가_A'], ['SM-1', '버터', '12kg', 'BOX', '포함', '', 1000, 2000]]);
      ck(star + tag + ' 11 품목 양식을 «회원» 에', r.m.length + ' ' + (/⛔ 이 업종 양식이 아니에요/.test(r.t) ? '거절' : /업로드 완료/.test(r.t) ? '완료' : '?'), isNew ? '0 거절' : '1 완료');
      await X.ctx.close();
      // 12 칸 순서 바꿈
      X = await openPage(b, file, 'academy');
      r = await up(X, [['차량', '이름', '픽업장소', '코스(수업반)', '등원요일'], ['2호차', '섞음', '주소S', '5~6시반', '화']]);
      r.cs = await X.p.evaluate(() => { const o = {}; courses.forEach((c) => { o[c.id] = c.name; }); return o; });
      ck(star + tag + ' 12 칸 순서 섞기', r.m.map((m) => m.name + ':' + m.carId + ':' + (r.cs[m.courseId] || m.courseId) + ':' + m.location + ':' + m.days.join('')).join(' ') + ' | ' + Object.values(r.cs).join(','), isNew ? '섞음:car2:5~6시반:주소S:화 | 3시30분반,5~6시반' : '2호차:car1:섞음:5~6시반:월화수목금 | 3시30분반,5~6시반,섞음');
      await X.ctx.close();
      // 13·14·15 내려받기 → 다시 올리기
      X = await openPage(b, file, 'academy');
      const rt = await X.p.evaluate(async () => {
        members = [{ id: 1, name: '상세', courseId: 'c1', carId: 'car1', location: '주소D', addrDetail: '101동 1호', lat: 37.45, lon: 126.7, dropLocation: '주소D', dropLat: 37.45, dropLon: 126.7, phone: '010-1', phone2: '', days: [], regfee: 0, monthly: 0, note: '', on: true, aloneDrop: true }];
        const g = __grab(() => downloadMembersExcel()); const aoa = __aoa(g.wb);
        members = []; nextId = 5;
        const t = await __upload(XLSX.write(g.wb, { type: 'binary', bookType: 'xlsx' }));
        const m = __mem()[0] || {};
        return { hdr: aoa[0].join(','), loc: aoa[1][aoa[0].indexOf('픽업장소')], m: { location: m.location, addrDetail: m.addrDetail, aloneDrop: m.aloneDrop, days: (m.days || []).join('') }, t, name: g.name };
      });
      ck(star + tag + ' 13 상세주소 — 내려받은 주소 칸 · 다시 올린 주소/상세', rt.loc + ' | ' + rt.m.location + ' / ' + rt.m.addrDetail, isNew ? '주소D | 주소D / 101동 1호' : '주소D 101동 1호 | 주소D 101동 1호 / undefined');
      ck(star + tag + ' 14 혼자 하차 왕복', String(rt.m.aloneDrop), isNew ? 'true' : 'undefined');
      ck(star + tag + ' 15 요일 0개 왕복', rt.m.days || '(0개)', isNew ? '(0개)' : '월화수목금');
      await X.ctx.close();
      // 2·16 품목
      X = await openPage(b, file, 'logistics');
      const pr = await X.p.evaluate(() => __uploadProd([['코드', '품명', '규격', '단위', '과세구분', '메모', '단가', ''], ['', '', '', '', '', '', '입고가', '출고가_A'], ['P1', '우유', '1L', 'EA', '포함', '냉장', '1,500', '2,000'], ['P2', '버터', '', 'EA', '면세', '', 500, 600]]));
      ck(star + tag + ' 2 품목 단가 「1,500」·「2,000」', pr.list.map((p) => p.name + ':' + p.inPrice + '/' + p.price).join(' '), isNew ? '우유:1500/2000 버터:500/600' : '우유:0/0 버터:500/600');
      ck(star + tag + ' 16 품목 메모', pr.list.map((p) => p.memo || '∅').join(' '), isNew ? '냉장 ∅' : '∅ ∅');
      await X.ctx.close();
    }

    console.log('\n════ ① 4업종 왕복 (모든 칸 → 내려받기 → 빈 업체 → 같음)');
    for (const biz of BIZ) {
      const X = await openPage(b, fileNew, biz);
      const res = await X.p.evaluate(async (biz) => {
        const lg = biz === 'logistics' || biz === 'delivery';
        const base = { id: 1, name: '<꽉"찬\'>', courseId: lg ? '' : 'c2', carId: 'car2', location: '인천 연수구 용담로 111', addrDetail: '101동 202호', lat: 37.45, lon: 126.7, phone: '010-1234-5678', phone2: lg ? '' : '010-9876-5432', days: ['월', '수', '금'], regfee: lg ? 0 : 50000, monthly: lg ? 0 : 120000, note: '정문 "대기"', on: true, dropLocation: '인천 연수구 용담로 111', dropLat: 37.45, dropLon: 126.7 };
        const zero = Object.assign({}, base, { id: 2, name: '요일없음', days: [], addrDetail: '', note: '' });
        if (!lg) {
          Object.assign(base, { carIdDrop: 'car1', dropLocation: '행복아파트 101동', dropLat: 37.45, dropLon: 126.7, aloneDrop: true, byDay: { '화': { courseId: 'c1', carId: 'car1', pickLoc: '용현초 정문', pickLat: 37.45, pickLon: 126.7 } } });
          Object.assign(zero, { carIdDrop: '', aloneDrop: false, byDay: {} });
        }
        if (biz === 'logistics') Object.assign(base, { bizNo: '123-45-67890', ceo: '김한빛', bizCat: '도소매', bizItem: '식품', bizEmail: 'tax@hanbit.com' });
        if (biz === 'delivery') { Object.assign(base, { ordNo: '00123', courier: '05', invoice: '012345678901', sender: '프리존', senderPhone: '010-1111-2222' }); Object.assign(zero, { ordNo: 'ORD-9', courier: '', invoice: '', sender: '', senderPhone: '' }); }
        members = [base, zero];
        const g = __grab(() => downloadMembersExcel());
        members = []; nextId = 10;
        const t = await __upload(XLSX.write(g.wb, { type: 'binary', bookType: 'xlsx' }));
        const KEYS = [...(lg ? [] : ['courseId']), 'name', 'carId', 'carIdDrop', 'location', 'addrDetail', 'dropLocation', 'phone', 'phone2', 'days', 'regfee', 'monthly', 'note', 'aloneDrop', 'bizNo', 'ceo', 'bizCat', 'bizItem', 'bizEmail', 'ordNo', 'courier', 'invoice', 'sender', 'senderPhone'];
        const pick = (m) => { const o = {}; KEYS.forEach((k) => { let v = m[k]; if (v === undefined || v === false || v === '') v = null; if (Array.isArray(v)) v = v.join(','); o[k] = v; }); o.byDay = JSON.stringify(Object.keys(m.byDay || {}).map((d) => d + ':' + ['courseId', 'carId', 'carIdDrop', 'pickLoc', 'dropLoc'].map((k) => (m.byDay[d][k] || '')).join('/'))); return JSON.stringify(o); };
        const got = __mem();
        const diff = [base, zero].map((o, i) => { const a = JSON.parse(pick(o)), z = got[i] ? JSON.parse(pick(got[i])) : {}; return Object.keys(a).filter((k) => String(a[k]) !== String(z[k])).map((k) => k + ':' + a[k] + '→' + z[k]).join(';'); });
        return { n: got.length, diff: diff.join(' || '), name: g.name, t };
      }, biz);
      ck('★ ' + biz + ' 왕복 — 두 사람 모든 칸 같음', res.n + ' ' + res.diff, '2  || ');
      ck('  ' + biz + ' 파일 이름 = 업종말', /_(회원|이용자|거래처|배송지)명단\.xlsx$/.test(res.name) ? res.name.split('_').pop() : res.name, { academy: '회원명단.xlsx', public: '이용자명단.xlsx', logistics: '거래처명단.xlsx', delivery: '배송지명단.xlsx' }[biz]);
      ck('  ' + biz + ' 페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ② 샘플 양식 그대로 올리기 = ' + OLD + ' (새 칸 빼고) · 머리글');
    for (const biz of BIZ) {
      const vals = {};
      for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
        const X = await openPage(b, file, biz);
        vals[tag] = await X.p.evaluate(async () => {
          const g = __grab(() => downloadSampleExcel());
          await __upload(XLSX.write(g.wb, { type: 'binary', bookType: 'xlsx' }));
          const strip = (m) => { const o = Object.assign({}, m); delete o.id; delete o.addrDetail; delete o.aloneDrop; Object.keys(o.byDay || {}).forEach((d) => {}); return o; };
          return { m: JSON.stringify(__mem().map(strip)), hdr: __aoa(g.wb)[0].join(','), name: g.name, guide: __aoa(g.wb, 1).map((r) => r[0]).join(',') };
        });
        await X.ctx.close();
      }
      /* ★ 92-S: 엑셀로 새로 올린 사람(월정액 있음)에게 「이번 달부터 청구」 이력이 붙는다 — 그 칸만 빼고 견준다 */
      /* ★ 92-T: 택배 양식 첫 줄은 「배송일」(오늘 하루 배송)로 바뀌었다 — 택배는 배송일·요일 칸도 빼고 견준다 */
      const _noHist = (j) => JSON.stringify(JSON.parse(j).map((m) => { const o = Object.assign({}, m); delete o.monthlyHist; if (biz === 'delivery') { delete o.dlv; delete o.days; } return o; }));
      ck('★ ' + biz + ' 샘플 올린 값 = OLD(92-S 청구 이력 칸 빼고)', _noHist(vals.NEW.m) === _noHist(vals.OLD.m) ? '같음' : vals.NEW.m.slice(0, 200), '같음');
      ck('  ' + biz + ' 머리글 = OLD + 맨 끝 새 칸', vals.NEW.hdr.replace(biz === 'public' ? '이용요일' : '@', biz === 'public' ? '등원요일' : '@'), vals.OLD.hdr + (biz === 'delivery' ? ',상세주소,배송일' : isLgB(biz) ? ',상세주소' : ',상세주소,혼자하차'));   /* ★ 92-T: 택배 「배송일」 */
      ck('  ' + biz + ' 샘플 파일 이름', vals.NEW.name, { academy: '회원명단_샘플양식.xlsx', public: '이용자명단_샘플양식.xlsx', logistics: '거래처명단_샘플양식.xlsx', delivery: '배송지명단_샘플양식.xlsx' }[biz]);
      ck('  ' + biz + ' 작성안내 새 줄', ['상세주소', isLgB(biz) ? '' : '혼자하차', isLgB(biz) ? '' : '등록비', isLgB(biz) ? '' : '월정액', isLgB(biz) ? '' : '보호자연락처2'].filter(Boolean).every((k) => vals.NEW.guide.split(',').indexOf(k) >= 0), true);
    }

    console.log('\n════ ③ 옛 양식 · .xls · 섞기 · 빈 줄 · 숫자/글자 · 꺾쇠 · 500줄');
    {
      const X = await openPage(b, fileNew, 'academy');
      const oldA = ['이름', '코스(수업반)', '차량', '픽업장소', '보호자연락처1', '보호자연락처2', '등원요일', '등록비', '월정액', 'PIN', '특이사항', '하차장소'];
      let r = await up(X, [oldA, ['옛1', '5~6시반', '2호차', '주소O', '010-1', '', '화,목', 30000, 90000, '', '메모', '']]);
      ck('  옛 양식(하원 차량·요일별설정 없음)', r.m.map((m) => [m.name, m.courseId, m.carId, m.carIdDrop, m.location, m.days.join(''), m.regfee, m.monthly, m.note].join(':')).join(' '), '옛1:c2:car2::주소O:화목:30000:90000:메모');
      await X.p.evaluate(() => { members = []; });
      r = await up(X, [MH.slice(0, 13), ['옛2', '3시30분반', '1호차', '2호차', '주소P', '010-2', '', '월', 0, 0, '', '', '']]);
      ck('  옛 양식(요일별설정 없음)', r.m.map((m) => m.name + ':' + m.carIdDrop + ':' + JSON.stringify(m.byDay)).join(' '), '옛2:car2:undefined');
      await X.p.evaluate(() => { members = []; });
      r = await up(X, [MH, mrow({ name: '옛3' })]);
      ck('  옛 양식(새 칸 없음) — 상세·혼자 칸 안 생김', r.m.map((m) => m.name + ':' + ('addrDetail' in m) + ':' + ('aloneDrop' in m)).join(' '), '옛3:false:false');
      await X.p.evaluate(() => { members = []; });
      r = await up(X, [MH, mrow({ name: '엑스엘에스', reg: 1000 })], 'biff8');
      ck('  .xls(biff8)', r.m.map((m) => m.name + ':' + m.regfee).join(' '), '엑스엘에스:1000');
      await X.p.evaluate(() => { members = []; });
      r = await up(X, [MH, mrow({ name: '하나' }), [], ['', '', '', '', '', '', '', '', '', '', '', '', '', ''], mrow({ name: '둘', ph: 1012345678, reg: '7000', mon: 8000 }), ['', '3시30분반', '', '', '주소Z']]);
      ck('  빈 줄 사이 · 숫자 전화 · 글자 금액 · 이름 없는 줄', r.m.map((m) => m.name + ':' + m.phone + ':' + m.regfee + ':' + m.monthly).join(' ') + ' | ' + /6줄 \(이름 없음\) — 이름 칸이 비었어요/.test(r.t), '하나:010-1111-2222:0:0 둘:010-1234-5678:7000:8000 | true');
      await X.p.evaluate(() => { members = []; });
      r = await up(X, [MH, mrow({ name: '<script>"\'' })]);
      const safe = await X.p.evaluate(() => document.querySelectorAll('#upload-result script').length);
      ck('  꺾쇠·따옴표 이름 — 그대로 저장 · 결과 글에 태그 0', r.m.map((m) => m.name).join(' ') + ' ' + safe, '<script>"\' 0');
      await X.p.evaluate(() => { members = []; });
      const many = [MH]; for (let i = 0; i < 500; i++) many.push(mrow({ name: '많이' + i, days: i % 3 ? '월,수' : '없음' }));
      const t0 = Date.now(); r = await up(X, many);
      ck('  500줄 — 모두 등록 · 요일 없음 167', r.m.length + ' ' + r.m.filter((m) => !m.days.length).length + ' ' + (/업로드 완료! 500명 등록, 0명 건너뜀/.test(r.t)), '500 167 true');
      console.log('    (500줄 ' + (Date.now() - t0) + 'ms)');
      await X.ctx.close();
      const Y = await openPage(b, fileNew, 'public');
      r = await up(Y, [['이름', '픽업장소', '이용요일'], ['공공', '주소Q', '평일']]);
      ck('  공공 「이용요일」 머리글 · 평일', r.m.map((m) => m.days.join('')).join(' '), '월화수목금');
      r = await up(Y, [['이름', '픽업장소', '등원요일'], ['공공2', '주소Q2', '매일']]);
      ck('  공공 옛 「등원요일」 머리글 · 매일', r.m.slice(-1).map((m) => m.days.join('')).join(' '), '월화수목금토일');
      await Y.ctx.close();
    }

    console.log('\n════ ④ 만든 파일 다시 읽어 칸 형식');
    for (const biz of BIZ) {
      const X = await openPage(b, fileNew, biz);
      const ty = await X.p.evaluate((biz) => {
        members = [{ id: 1, name: '형식', courseId: 'c1', carId: 'car1', location: 'L', lat: 1, lon: 1, phone: '010-1234-5678', phone2: '010-2222-3333', days: ['월'], regfee: 50000, monthly: 0, pin: '0123', note: '', ordNo: '00123', invoice: '012345678901', courier: '04', senderPhone: '010-5', bizNo: '123-45-67890' }];
        const g = __grab(() => downloadMembersExcel());
        const wb2 = XLSX.read(XLSX.write(g.wb, { type: 'binary', bookType: 'xlsx' }), { type: 'binary' });
        const ws = wb2.Sheets[wb2.SheetNames[0]], aoa = XLSX.utils.sheet_to_json(ws, { header: 1 });
        const col = (h) => aoa[0].indexOf(h), cell = (h) => { const c = ws[XLSX.utils.encode_cell({ r: 1, c: col(h) })]; return c ? c.t + ':' + c.v : '∅'; };
        const lg = biz === 'logistics' || biz === 'delivery';
        const hs = biz === 'delivery' ? ['받는분연락처', '주문번호', '송장번호', '보내는전화'] : biz === 'logistics' ? ['거래처전화', '사업자등록번호'] : ['보호자연락처1', '보호자연락처2', 'PIN', '등록비'];
        return hs.map((h) => h + '=' + cell(h)).join(' ');
      }, biz);
      ck('  ' + biz + ' 칸 형식', ty, { academy: '보호자연락처1=s:010-1234-5678 보호자연락처2=s:010-2222-3333 PIN=s: 등록비=n:50000', public: '보호자연락처1=s:010-1234-5678 보호자연락처2=s:010-2222-3333 PIN=s: 등록비=n:50000'   /* ★ 92-K: 내려받기 PIN 칸은 늘 빈 칸(칸은 글자 꼴 그대로) */, logistics: '거래처전화=s:010-1234-5678 사업자등록번호=s:123-45-67890', delivery: '받는분연락처=s:010-1234-5678 주문번호=s:00123 송장번호=s:012345678901 보내는전화=s:010-5' }[biz]);
      await X.ctx.close();
    }

    console.log('\n════ ⑤ 결과 글 · 「확인」');
    {
      const X = await openPage(b, fileNew, 'academy');
      const rows = [MH]; for (let i = 0; i < 25; i++) rows.push(mrow({ name: '없는차' + i, car: '없는차량' }));
      let r = await up(X, rows);
      const lines = r.t.split('\n');
      ck('★ 25줄 건너뜀 — 앞 20줄 + 외 5줄', [lines.filter((l) => /· \d+줄 없는차/.test(l)).length, lines.some((l) => /· 외 5줄/.test(l)), lines[0]].join(' | '), '20 | true | ✅ 업로드 완료! 0명 등록, 25명 건너뜀');
      ck('  첫 줄 번호 = 엑셀 2줄', /· 2줄 없는차0 — 「없는차량」 라는 차량이 없어요/.test(r.t), true);
      const s1 = await X.p.evaluate(async () => { const n0 = __renders; await new Promise((r) => setTimeout(r, 2200)); return { auto: __renders - n0, btn: !!document.querySelector('#upload-result button') }; });
      ck('★ 안내 있음 — 2초 지나도 안 넘어감 · 「확인」 있음', s1.auto + ' ' + s1.btn, '0 true');
      const s2 = await X.p.evaluate(() => { const n0 = __renders; document.querySelector('#upload-result button').click(); return __renders - n0; });
      ck('  「확인」 누르면 목록 다시 그림', s2, 1);
      await X.p.evaluate(() => { members = []; });
      r = await up(X, [MH, mrow({ name: '깔끔' })]);
      const s3 = await X.p.evaluate(async () => { const n0 = __renders; await new Promise((r) => setTimeout(r, 1800)); return { auto: __renders - n0, btn: !!document.querySelector('#upload-result button') }; });
      ck('  안내 없음 — 저절로 넘어감 · 단추 0', s3.auto + ' ' + s3.btn, '1 false');
      await X.p.evaluate(() => { members = [{ id: 1, name: '있음', days: ['월'], location: 'x' }]; });
      r = await up(X, [MH, mrow({ name: '있음' }), mrow({ name: '겹핀', pin: '7777' }), mrow({ name: '돈', reg: '오만원' }), mrow({ name: '요일', days: '월,화요,x' })]);
      ck('  까닭 — (92-J: 있는 사람은 고침) · PIN 겹침 · 금액 · 요일', [/✅ 업로드 완료! 0명 등록, 1명 고침/, /3줄 겹핀 — PIN 7777 이\(가\) 이미 쓰이고 있어요/, /4줄 돈 — 등록비 「오만원」/, /5줄 요일 — 요일 「월,화요,x」/].map((re) => re.test(r.t)).join(' '), 'true true true true');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 품목');
    {
      const X = await openPage(b, fileNew, 'logistics');
      let pr = await X.p.evaluate(() => __uploadProd([['품명', '단가', '코드', '메모'], ['한줄', '3,300원', 'Q1', '뒤칸'], [], ['', '', '', ''], ['', '100']]));
      ck('  한 줄 머리글 · 칸 섞기 · 빈 줄 · 품명 없는 줄', pr.list.map((p) => p.name + ':' + p.code + ':' + p.price + ':' + p.memo).join(' ') + ' | ' + /5줄 — 품명 칸이 비었어요/.test(pr.alert), '한줄:Q1:3300:뒤칸 | true');
      pr = await X.p.evaluate(() => __uploadProd([['코드', '품명', '규격', '단위', '과세구분', '메모', '단가', ''], ['', '', '', '', '', '', '입고가', '출고가_A'], ['Q1', '겹침', '', '', '', '', 1, 2], ['Q9', '돈', '', '', '', '', '일천', 2]]));
      ck('  겹친 품목 이름 · 단가 못 읽음', [/이미 있어 건너뜀 1건[\s\S]*· 겹침/.test(pr.alert), /4줄 돈 — 단가 「일천」/.test(pr.alert)].join(' '), 'true true');
      pr = await X.p.evaluate(() => __uploadProd([['이름', '픽업장소'], ['가', '나']]));
      ck('  «회원» 양식을 품목에 — 거절 · 0개', [/품목 양식이 아니에요/.test(pr.alert), pr.list.length].join(' '), 'true 1');
      const ed = await X.p.evaluate(() => {
        delete window.openProductManager; window.openProductManager = window.__opm || null;
        return null;
      });
      await X.ctx.close();
      const Z = await openPage(b, fileNew, 'logistics');
      const e2 = await Z.p.evaluate(() => {
        localStorage.setItem('tkd_products', JSON.stringify([{ code: 'Q1', name: '우유', spec: '', unit: 'EA', price: 2, inPrice: 1, memo: '냉장' }]));
        prodEditIdx = 0; openProductManager();
        const c = document.getElementById('ped-code-0'), m = document.getElementById('ped-memo-0');
        const shown = (c && c.value) + '/' + (m && m.value);
        c.value = 'Q2'; m.value = '';
        saveProductEdit(0);
        const p = loadProducts()[0];
        const line = (document.getElementById('prod-list') || {}).textContent || '';
        return shown + ' → ' + p.code + '/' + ('memo' in p) + ' | ' + /Q2 ·/.test(line);
      });
      ck('★ 품목 수정 칸 — 코드·메모 보임 · 고침 · 읽기 줄에 코드', e2, 'Q1/냉장 → Q2/false | true');
      ck('  페이지 오류 0', Z.st.errs.join(' | '), '');
      await Z.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS 0.18.5 · 주소 검색·서버 가짜 — 실제 카카오·문자·티맵 0');
  process.exit(fail ? 1 : 0);
})();
function isLgB(b) { return b === 'logistics' || b === 'delivery'; }
