/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-T(v440) — 택배 「오늘 하루 배송」 (크롬 · 진짜 SheetJS 0.18.5 · 시계 고정 · 바깥 요청 차단 · 실제 api·알림톡 0)
   ① 12-26 완료 → 12-27·01-02 운행 명단에 없음(카드 0 · 발송 0) · OLD(6f007de)는 01-02 에 다시 나오고 완료 = 발송 1(대조)
   ② 못 한 것 → 다음 날 오늘 명단 · 「⏰ 12/26 에 못 한 배송」 → 완료 → 그 다음 날 없음 · 완료 되돌리기 뒤 · 해 넘김
   ③ 하루 배송 + 매주 반복 섞임 · 요일 탭 일곱 · 스케줄 「요일별 배송지」 날짜 · 차량관리 칸
   ④ 등록 창 — 새로 = 오늘 하루 배송 · 날짜 · 매주 반복으로 바꾸면 dlv 지움 · 옛 자료 = 매주 반복 · OLD 앱이 저장해도 dlv 남음
   ⑤ 엑셀 — 배송일·요일 네 갈래 · 날짜 꼴 · 못 읽음 · 끝난 배송 + 같은 분 새 물건 · 주문번호 같음 알림 · 내려받아 다시 올림 0 · 미리보기 수
   ⑥ 작은 고침 — 배송 순서·관리 · 받는분·배송지 주소 안내 · 보내는전화 = 업체 전화 · 송장번호 없음 확인 창 · 이용안내 · 파트너
   ⑦ 학원·공공·물류 화면 바이트 = OLD · 기사 사본에 dlv */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 200) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92T_OLD || '6f007de';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92t_new.html', fileOld = COS_ROOT + '/_run92t_old.html';
/* ★ 회차 기록 — 새 쪽도 92-T 커밋(v440)에 고정(뒷 회차 95-E 가 도착지 줄·이용안내 글을 일부러 바꿔 ⑥⑦ 이 거짓으로 깨졌다 · CLAUDE.md 검사 묶음 규칙) · 지금 판으로 재려면 COS_RUN92T_NEW=worktree */
const NEW_REF = process.env.COS_RUN92T_NEW || require('../thisref.js').thisRef(440) || '';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? cp.execSync('git -C ' + COS_ROOT + ' show ' + NEW_REF + ':index.html', { maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));
const KST = (d, hm) => new Date(d + 'T' + (hm || '10:00') + ':00+09:00');

async function openPage(b, file, opt) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [] };
  await p.clock.install({ time: KST(opt.date || '2026-12-26') });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/kakao/.test(r.request().url()) ? { documents: [{ x: '126.8', y: '37.5', address_type: 'ROAD_ADDR' }] } : { ok: true, dup: false }) }));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof handleExcelFile === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((opt) => {
    const biz = opt.biz || 'delivery', mode = opt.mode || 'admin';
    document.getElementById('login-screen').classList.add('hide'); document.getElementById('main-app').style.display = 'block';
    window.dlvPhotoOn = function () { return false; };   /* ★ 95-A: 이 묶음은 사진 끔(종전 완료 길) — 사진 켬 길은 run95a */ window._userBizType = biz; window._firstSyncOk = true;
    if (mode === 'driver') { window._driverOrg = biz + '_t92t'; window._isDriverAcct = true; window._driverCarId = 'car1'; } else window._userOrgId = biz + '_t92t';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '한빛택배', tel: '032-555-6666', destLat: 37.42, destLon: 126.67 });
    currentMode = mode; currentCarId = 'car1'; currentCourseId = (biz === 'academy' || biz === 'public') ? 'c1' : ''; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001', plate: '12가3456' }];
    courses = [{ id: 'c1', name: '1코스', depart: '15:00' }];
    window.alert = () => {}; window.confirm = () => true;
    window.saveCarState = () => Promise.resolve(true);
    window.saveMembers = function () { localStorage.setItem('tkd_members', JSON.stringify(members)); return Promise.resolve(true); };
    window.saveCourses = () => {};
    window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.__at = 0; window.sendKakaoAlimtalk = function () { window.__at++; };
    window.tmapAfterDone = () => {}; window.departChainNext = () => {}; window.liveLegOn = () => {}; window.etaRecalc = () => {};
    window.__xw = null; XLSX.writeFile = function (wb) { window.__xw = wb; };
    ['upload-result', 'admin-content'].forEach((id) => { if (!document.getElementById(id)) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); } });
    window.__seed = function (list, done) { members = JSON.parse(JSON.stringify(list)); localStorage.setItem('tkd_members', JSON.stringify(members)); _lsBase = { members: JSON.parse(JSON.stringify(list)) }; localStorage.setItem(deliveryDoneKey(), JSON.stringify(done || {})); nextId = 100; };
    window.__ids = function () { return getActiveStudents().map((s) => s.id).join(','); };
    window.__cards = function () { switchTab('drive'); renderDrive(); return [...document.querySelectorAll('.student-card')].map((c) => c.getAttribute('data-mid') + ':' + ((c.querySelector('.dlv-late') || {}).textContent || '') + ((c.querySelector('.dlv-noinv') ? '#노송장' : ''))).join(' ; '); };
  }, opt);
  return { ctx, p, st };
}
const M = (id, extra) => Object.assign({ id, name: '받는분' + id, courseId: 'c1', carId: 'car1', location: '주소' + id, lat: 37.4, lon: 126.6, dropLocation: '주소' + id, dropLat: 37.4, dropLon: 126.6, phone: '010-1000-000' + id, phone2: '', days: ['토'], note: '', on: true, courier: '04', invoice: '55500' + id, ordNo: 'ORD-' + id, sender: '한빛', senderPhone: '032-555-6666' }, extra || {});
const setDate = async (X, d) => { await X.p.clock.setSystemTime(KST(d)); await X.p.evaluate(() => { currentDay = todayDay(); }); };

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 12-26 완료한 하루 배송은 다시 안 나온다');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file, { date: '2026-12-26' });
      const r = [];
      await X.p.evaluate((L) => { __seed(L); }, [M(1, { dlv: '2026-12-26' }), M(2, { days: ['토', '일'] })]);
      r.push(await X.p.evaluate(() => { const c = __cards(); sendDeliveryDone(1); return c + ' | 발송 ' + window.__at; }));
      await setDate(X, '2026-12-27'); r.push(await X.p.evaluate(() => __cards()));
      await setDate(X, '2027-01-02'); r.push(await X.p.evaluate(() => { const c = __cards(); const el = [...document.querySelectorAll('.student-card')].find((x) => x.getAttribute('data-mid') === '1'); if (el) sendDeliveryDone(1); return c + ' | 발송 ' + window.__at; }));
      const N = tag === 'NEW';
      ck((N ? '★ ' : '  ') + tag + ' 12-26 · 12-27 · 01-02', r.join(' || '), N ? '1: ; 2: | 발송 1 || 2: || 2: | 발송 1' : '1: ; 2: | 발송 1 || 2: || 1: ; 2: | 발송 2');
      await X.ctx.close();
    }

    console.log('\n════ ② 못 한 것은 다음 날로 · 되돌리기 · 해 넘김');
    {
      const X = await openPage(b, fileNew, { date: '2026-12-26' });
      await X.p.evaluate((L) => { __seed(L); }, [M(1, { dlv: '2026-12-26' }), M(3, { dlv: '2026-12-31', days: ['목'] })]);
      const r = [];
      r.push(await X.p.evaluate(() => __cards()));
      await setDate(X, '2026-12-27'); r.push(await X.p.evaluate(() => { const c = __cards(); sendDeliveryDone(1); return c + ' 발송' + window.__at; }));
      await setDate(X, '2026-12-29'); r.push(await X.p.evaluate(() => __cards()));
      ck('★ 12-26 · 12-27(⏰ 넘어옴 → 완료) · 12-29 없음', r.join(' || '), '1: || 1:⏰ 12/26 에 못 한 배송 발송1 || ');
      /* 되돌리기(~u) 뒤에는 안 끝난 것 */
      const u = await X.p.evaluate(() => { const d = JSON.parse(localStorage.getItem(deliveryDoneKey())); d[1] = '2026-12-27~u'; localStorage.setItem(deliveryDoneKey(), JSON.stringify(d)); return __cards(); });
      ck('  완료 되돌림(~u) 뒤 12-29 — 다시 오늘 명단(⏰)', u, '1:⏰ 12/26 에 못 한 배송');
      await setDate(X, '2027-01-01'); const y = await X.p.evaluate(() => { localStorage.setItem(deliveryDoneKey(), '{"1":"2026-12-27"}'); return __cards(); });
      ck('  해 넘김 — 12-31 배송 못 함 → 01-01 오늘 명단', y, '3:⏰ 12/31 에 못 한 배송');
      await X.ctx.close();
    }

    console.log('\n════ ③ 섞임 · 요일 탭 · 스케줄 · 차량관리');
    {
      const X = await openPage(b, fileNew, { date: '2026-12-26' });
      const r = await X.p.evaluate((L) => {
        __seed(L);
        const tabs = DAYS.map((d) => { currentDay = d; return d + ':' + __ids(); }).join(' ');
        currentDay = todayDay();
        deliverySelDate = '2026-12-30'; const sc1 = renderDeliverySchedule(); deliverySelDate = '2026-12-26'; const sc2 = renderDeliverySchedule();
        const cnt = (h) => (h.match(/data-mid|받는분\d/g) || []).filter((x) => /받는분/.test(x)).join(',');
        switchAdminTab('cars'); const chip = [...document.querySelectorAll('.dlv-chip')].map((e) => e.textContent).join(',');
        return tabs + ' # 12-30 ' + cnt(sc1) + ' # 12-26 ' + cnt(sc2) + ' # ' + chip;
      }, [M(1, { dlv: '2026-12-26' }), M(2, { days: ['토', '월'] }), M(4, { dlv: '2026-12-30', days: ['수'] }), M(5, { dlv: '2026-12-25', days: ['금'] })]);
      ck('★ 요일 탭 일곱 · 스케줄 날짜 · 차량 칸 날짜', r, '월:2 화: 수:4 목: 금: 토:1,2,5 일: # 12-30 받는분4 # 12-26 받는분1,받는분2,받는분5 # 📅 12/26 하루 배송,📅 12/30 하루 배송,📅 12/25 하루 배송');
      const raw = await X.p.evaluate((L) => { __seed(L); __cards(); renderDeliverySchedule(); return localStorage.getItem('tkd_members') === JSON.stringify(L); }, [M(2, { days: ['토', '월'] })]);
      ck('  매주 반복 옛 자료 — 바이트 그대로(dlv 안 붙음)', raw, true);
      ck('  기사 사본에 dlv', await X.p.evaluate((L) => { __seed(L); const d = carDataDocFor('car1'); return JSON.stringify((d.members || []).map((m) => m.dlv || '')); }, [M(1, { dlv: '2026-12-26' }), M(2)]), '["2026-12-26",""]');
      await X.ctx.close();
    }

    console.log('\n════ ④ 등록 창');
    {
      const X = await openPage(b, fileNew, { date: '2026-12-26' });
      const r = await X.p.evaluate(async (L) => {
        __seed(L);
        openAddModal();
        const mode0 = dlvModeVal(), dt0 = document.getElementById('m-dlv').value, ckHidden = document.querySelector('#wrap-days .day-checks').style.display;
        document.getElementById('m-name').value = '새분'; const loc = document.getElementById('m-location'); loc.value = '새주소'; loc.setAttribute('data-lat', '37.4'); loc.setAttribute('data-lon', '126.6');
        document.getElementById('m-dlv').value = '2026-12-29';
        await saveMember();
        const nw = members.find((m) => m.name === '새분');
        openEditModal(2); const mode2 = dlvModeVal();
        openEditModal(nw.id); const mode3 = dlvModeVal(), dt3 = document.getElementById('m-dlv').value;
        document.querySelector('input[name="m-dlvmode"][value="week"]').click(); dlvModeSync();
        ['d-mon', 'd-wed'].forEach((x) => { document.getElementById(x).checked = true; });
        document.getElementById('d-tue').checked = false;
        await saveMember();
        const nw2 = members.find((m) => m.name === '새분');
        return [mode0, dt0, ckHidden, nw.dlv, nw.days.join(''), mode2, mode3 + ' ' + dt3, ('dlv' in nw2) ? 'dlv남음' : 'dlv없음', nw2.days.join('')].join(' | ');
      }, [M(2, { days: ['토'] })]);
      ck('★ 새로=하루·오늘·요일칸 숨김 · 저장 dlv·요일 · 옛 자료=반복 · 하루 열기 · 반복으로 바꿈', r, 'day | 2026-12-26 | none | 2026-12-29 | 화 | week | day 2026-12-29 | dlv없음 | 월수');
      ck('  보내는전화 = 업체 전화(tel) · 받는분·배송지 주소 안내', await X.p.evaluate(async () => {
        openAddModal(); const sp = document.getElementById('m-senderphone').value;
        document.getElementById('m-name').value = ''; await saveMember(); const t1 = window.__toasts.slice(-1)[0];
        document.getElementById('m-name').value = 'x'; document.getElementById('m-location').value = ''; await saveMember(); const t2 = window.__toasts.slice(-1)[0];
        return [sp, t1, t2].join(' | ');
      }), '032-555-6666 | ⚠ 받는분을 입력해주세요 | ⚠ 배송지 주소를 입력해주세요');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
      /* 옛 판 앱이 새 자료를 열고 저장해도 dlv 가 남는다 */
      const O = await openPage(b, fileOld, { date: '2026-12-26' });
      ck('  OLD 앱 — dlv 있는 «회원» 을 열고 저장 → dlv 그대로', await O.p.evaluate(async (L) => { __seed(L); openEditModal(1); document.getElementById('m-note').value = '고침'; await saveMember(); const m = members.find((x) => x.id === 1); return m.dlv + ' ' + m.note; }, [M(1, { dlv: '2026-12-26' })]), '2026-12-26 고침');
      await O.ctx.close();
    }

    console.log('\n════ ⑤ 엑셀');
    {
      const X = await openPage(b, fileNew, { date: '2026-12-26' });
      await X.p.evaluate(() => {
        window.__run = async function (aoa, cancel) {
          const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 's'); const bin = XLSX.write(wb, { type: 'binary', bookType: 'xlsx' });
          return window.__runBin(bin, cancel);
        };
        window.__runBin = async function (bin, cancel) {
          const el = document.getElementById('upload-result'); el.textContent = '';
          const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
          handleExcelFile({ name: 'm.xlsx' });
          for (let t = 0; t < 400; t++) { await new Promise((r) => setTimeout(r, 20)); if (document.getElementById('xp-save')) break; }
          window.FileReader = Orig;
          const head = (document.getElementById('xp-head') || {}).textContent || '', cnt = (document.getElementById('xp-dlvcnt') || {}).textContent || '', notes = ((document.querySelector('#excel-preview-modal .xp-notes') || {}).nextElementSibling || {}).textContent || '';
          if (cancel) { xlPreviewClose(); return { head, cnt, notes }; }
          document.getElementById('xp-save').click();
          for (let t = 0; t < 2000; t++) { await new Promise((r) => setTimeout(r, 20)); if (/업로드 완료/.test(el.textContent)) break; }
          await new Promise((r) => setTimeout(r, 40));
          return { head, cnt, notes, out: el.textContent };
        };
      });
      const H = ['받는분', '받는분연락처', '배송지주소', '배송요일', '주문번호', '송장번호', '배송일'];
      const r = await X.p.evaluate(async (H) => {
        __seed([]);
        const u = await __run([H, ['가', '010-2000-0001', '주소가', '', 'O1', '1', '2026-12-27'], ['나', '010-2000-0002', '주소나', '월,수', 'O2', '2', ''], ['다', '010-2000-0003', '주소다', '월', 'O3', '3', '12/30'], ['라', '010-2000-0004', '주소라', '', 'O4', '4', ''], ['마', '010-2000-0005', '주소마', '', 'O5', '5', '12.26'], ['바', '010-2000-0006', '주소바', '', 'O6', '6', '13/45']]);
        const f = (n) => { const m = members.find((x) => x.name === n); return m ? (m.dlv || '반복') + '/' + m.days.join('') : '없음'; };
        return [u.cnt, ['가', '나', '다', '라', '마', '바'].map((n) => n + ':' + f(n)).join(' '), /바 — 배송일 「13\/45」/.test(u.out)].join(' # ');
      }, H);
      ck('★ 배송일만 · 요일만 · 둘 다(배송일 이김) · 둘 다 빔(오늘) · 12.26 · 못 읽음', r, '오늘 하루 2건 · 다른 날 2건 · 매주 반복 1건 # 가:2026-12-27/일 나:반복/월수 다:2026-12-30/수 라:2026-12-26/토 마:2026-12-26/토 바:없음 # true');
      /* 엑셀 날짜 칸(숫자) */
      const r2 = await X.p.evaluate(async () => {
        __seed([]);
        const ws = XLSX.utils.aoa_to_sheet([['받는분', '배송지주소', '배송일'], ['사', '주소사', new Date(2026, 11, 29)]], { cellDates: false });
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 's'); const bin = XLSX.write(wb, { type: 'binary', bookType: 'xlsx' });
        await __runBin(bin); const m = members.find((x) => x.name === '사'); return m ? m.dlv : '없음';
      });
      ck('  엑셀 날짜 칸', r2, '2026-12-29');
      /* 끝난 하루 배송 · 같은 분께 새 물건 · 주문번호 같음 */
      const r3 = await X.p.evaluate(async (H) => {
        __seed([{ id: 1, name: '가', phone: '010-2000-0001', location: '주소가', lat: 37.4, lon: 126.6, days: ['금'], dlv: '2026-12-25', ordNo: 'O1', invoice: '1', carId: 'car1', on: true }], { 1: '2026-12-25' });
        const u = await __run([H, ['가', '010-2000-0001', '주소가', '', 'O1', '9', '']]);
        return [u.head, /주문번호 O1 은\(는\) 이미 끝난 배송이라 새 물건으로 넣어요/.test(u.notes), members.map((m) => m.id + ':' + m.invoice + ':' + m.dlv).join(',')].join(' # ');
      }, H);
      ck('★ 끝난 배송 · 같은 주문번호 → 새 물건 + 알림 · 옛 것 그대로', r3, '새로 1명 · 바뀐 사람 0명 · 그대로 0명 · 못 올린 줄 0 # true # 1:1:2026-12-25,100:9:2026-12-26');
      /* 내려받아 다시 올림 = 0 (끝난 것·반복·하루) */
      const r4 = await X.p.evaluate(async () => {
        __seed([{ id: 1, name: '가', phone: '010-2000-0001', location: '주소가', lat: 37.4, lon: 126.6, days: ['금'], dlv: '2026-12-25', ordNo: 'O1', invoice: '1', courier: '04', carId: 'car1', on: true },
          { id: 2, name: '나', phone: '010-2000-0002', location: '주소나', lat: 37.4, lon: 126.6, days: ['월', '수'], ordNo: 'O2', invoice: '2', courier: '04', carId: 'car1', on: true },
          { id: 3, name: '다', phone: '010-2000-0003', location: '주소다', lat: 37.4, lon: 126.6, days: ['토'], dlv: '2026-12-26', ordNo: 'O3', invoice: '3', courier: '04', carId: 'car1', on: true }], { 1: '2026-12-25' });
        window.__xw = null; downloadMembersExcel(); const a = XLSX.utils.sheet_to_json(window.__xw.Sheets[window.__xw.SheetNames[0]], { header: 1, defval: '' });
        const bin = XLSX.write(window.__xw, { type: 'binary', bookType: 'xlsx' }); const u = await __runBin(bin, true);
        return a[0].slice(-2).join(',') + ' # ' + a.slice(1).map((x) => x[12]).join(',') + ' # ' + u.head;
      });
      ck('★ 내려받은 파일(배송일 · 번호 맨 끝) 다시 올림 — 바뀐 것 0', r4, '배송일,번호(고치지 마세요) # 2026-12-25,,2026-12-26 # 새로 0명 · 바뀐 사람 0명 · 그대로 3명 · 못 올린 줄 0');
      ck('  양식 맨 끝 「배송일」 · 작성 안내', await X.p.evaluate(() => { window.__xw = null; downloadSampleExcel(); const s = window.__xw.Sheets[window.__xw.SheetNames[0]]; const a = XLSX.utils.sheet_to_json(s, { header: 1, defval: '' }); const g = window.__xw.SheetNames[1] ? XLSX.utils.sheet_to_json(window.__xw.Sheets[window.__xw.SheetNames[1]], { header: 1, defval: '' }).find((x) => x[0] === '배송일') : null; return a[0].slice(-1)[0] + ' # ' + (g ? g[1].slice(0, 12) : '없음'); }), '배송일 # 그날 하루만 배송 — ');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 작은 고침');
    {
      const X = await openPage(b, fileNew, { date: '2026-12-26' });
      const r = await X.p.evaluate(async (L) => {
        __seed(L); switchTab('drive'); renderDrive();
        const txt = document.getElementById('app-content') ? document.getElementById('app-content').textContent : document.body.textContent;
        const words = [/📍 배송 순서/.test(txt), /배송 관리 — /.test(txt), /납품 (순서|관리)/.test(txt)].join(',');
        const cards = __cards();
        sendDeliveryDone(1); const m1 = !!document.getElementById('inv-miss-modal'), at0 = window.__at;
        closeInvMiss(); const afterCancel = isDeliveryDoneToday(1);
        sendDeliveryDone(1); document.getElementById('inv-miss-mute').checked = true; document.getElementById('inv-miss-go').click();
        const done1 = isDeliveryDoneToday(1), at1 = window.__at;
        sendDeliveryDone(3); const m3 = !!document.getElementById('inv-miss-modal'), at3 = window.__at;
        sendDeliveryDone(2); const m2 = !!document.getElementById('inv-miss-modal');
        return [words, cards, m1 + '/' + at0 + '/' + afterCancel, done1 + '/' + at1, m3 + '/' + at3, m2].join(' # ');
      }, [M(1, { invoice: '', dlv: '2026-12-26' }), M(2, { invoice: '555' }), M(3, { invoice: '', dlv: '2026-12-26' })]);
      ck('★ 배송 순서·관리 · 카드 송장번호 없음 · 확인 창(취소=0 · 그대로 완료=발송 · 오늘은 안 물음) · 송장 있으면 안 물음', r, 'true,true,false # 1:#노송장 ; 2: ; 3:#노송장 # true/0/false # true/1 # false/2 # false');
      ck('  로그아웃 짝 — 묻지 않기 칸 지움', await X.p.evaluate(() => { const k = invMissKey(); const before = localStorage.getItem(k); const src = String(logout); return before + ' ' + /localStorage\.removeItem\(invMissKey\(\)\)/.test(src) + ' ' + BACK_PANEL_IDS.indexOf('inv-miss-modal'); }).then((x) => x.replace(/ \d+$/, (m) => (Number(m) >= 0 ? ' 뒤로가기' : ' 없음'))), '2026-12-26 true 뒤로가기');
      ck('  이용안내 · 파트너 글', await X.p.evaluate(() => { const s = document.documentElement.innerHTML; return [/badge:'배송완료 단추'/.test(String(renderGuide)) || /배송완료 단추/.test(renderGuide()), /배송 완료 즉시 알림톡 자동 발송/.test(String(renderGuide)), /전국 코스로드 이용 업체에 홍보/.test(String(renderShop))].join(','); }), 'true,true,true');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ⑦ 학원·공공·물류 바이트 = OLD');
    for (const biz of ['academy', 'public', 'logistics']) {
      const job = (P) => P.p.evaluate(async (L) => {
        __seed(L); switchTab('drive'); renderDrive(); const d = (document.getElementById('app-content') || {}).innerHTML || '';
        openAddModal(); const mo = document.getElementById('member-modal').innerHTML;
        window.__xw = null; downloadSampleExcel(); const t = JSON.stringify(XLSX.utils.sheet_to_json(window.__xw.Sheets[window.__xw.SheetNames[0]], { header: 1 }));
        window.__xw = null; downloadMembersExcel(); const e = JSON.stringify(XLSX.utils.sheet_to_json(window.__xw.Sheets[window.__xw.SheetNames[0]], { header: 1 }));
        return [d.length, mo.length, d, mo, t, e].join('§');
      }, [M(1, { days: ['토'] }), M(2, { days: ['토', '월'] })]);
      const N = await openPage(b, fileNew, { biz, date: '2026-12-26' }), O = await openPage(b, fileOld, { biz, date: '2026-12-26' });
      const n = (await job(N)).replace(/v4\d\d/g, 'vX'), o = (await job(O)).replace(/v4\d\d/g, 'vX');
      ck((biz === 'logistics' ? '★ ' : '  ') + biz + ' 운행 화면·등록 창·양식·내려받기 = OLD', n === o ? '같음' : '다름 ' + n.split('§').slice(0, 2).join('/') + ' vs ' + o.split('§').slice(0, 2).join('/'), '같음');
      await N.ctx.close(); await O.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS · 바깥 요청 가짜 · 알림톡은 sendKakaoAlimtalk 가로채기 — 실제 api·발송 0');
})();
