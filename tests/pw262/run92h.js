/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-H(v425) — 연락처가 빠진 곳을 미리 알려 주기 (크롬 · 바깥 요청 모두 가짜 · 실제 카카오·문자·티맵 0)
   ① 4업종 × (있음 / 비상연락처만 / 없음): 목록 「연락처 없음」 · 운행 카드 「⚠ 연락처 없음」 · 대시보드 할 일
   ② 대시보드: 0명 = 39cab6c 바이트 같음 · 1·3·5명 글(이름 3개 + 외 ○) · 누르면 «회원» 목록 · 번호 넣고 저장하면 사라짐 · 꺾쇠·따옴표 이름 안전
   ③ 저장 토스트: 연락처 없음 / 요일 없음 / 둘 다 — 저장되고 글이 맞음
   ④ 엑셀: 연락처 빈 줄 0·2·7 · 좌표 실패 글(옛 「기관 좌표로 임시 등록」 0)
   ⑤ 연락처 없는 곳 완료 취소 확인 글 · 다시 완료 글 / 있는 곳은 종전 글
   ⑥ 대조 39cab6c — 표시 0 · 있음일 때 목록·운행 화면 글 바이트 같음 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 160) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92H_OLD || '39cab6c';
const ORG = [37.4205124958959, 126.6788953669];
const BIZ = ['academy', 'public', 'logistics', 'delivery'];
const fileNew = COS_ROOT + '/_run92h_new.html', fileOld = COS_ROOT + '/_run92h_old.html';
/* ★ 회차 기록 — 새 쪽도 이 회차 커밋(v425)에 고정(뒷 회차 95-E 가 도착지 줄을 일부러 바꿔 「운행 화면 글 바이트」가 거짓으로 깨졌다 · CLAUDE.md 검사 묶음 규칙) · 지금 판으로 재려면 COS_RUN92H_NEW=worktree */
const NEW_REF = process.env.COS_RUN92H_NEW || require('../thisref.js').thisRef(425) || '';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? cp.execSync('git -C ' + COS_ROOT + ' show ' + NEW_REF + ':index.html', { maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));
const isLg = (b) => b === 'logistics' || b === 'delivery';

async function openPage(b, file, biz, opt) {
  opt = opt || {};
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { reqs: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); st.reqs.push(u.split('/api/')[1]);
    let body = { ok: true, code: 0 };
    if (/kakao-search/.test(u)) body = /NOGEO/.test(decodeURIComponent(u)) ? { documents: [] } : { documents: [{ x: '126.70', y: '37.45', address_type: 'ROAD_ADDR' }] };
    if (/send-alimtalk/.test(u)) { let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {} if (q.mode === 'depart') body = { ok: true, sent: (q.ids || []).length }; }
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof saveMember === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, opt, ORG }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    const lg = biz === 'logistics' || biz === 'delivery', mode = opt.mode || 'admin';
    window._userBizType = biz; window._firstSyncOk = true;
    window.invMissMuted = () => true;   /* ★ 92-T: 택배 「송장번호가 없어요」 확인 창 = 「오늘은 다시 묻지 않기」 켬과 같게(이 묶음은 종전 완료 흐름을 잰다) */
    if (mode === 'driver') { window._driverOrg = biz + '_t92h'; window._isDriverAcct = true; window._driverCarId = 'car1'; window._auth = { currentUser: { uid: 'drv_x', isAnonymous: false, getIdToken: async () => 'DRV' } }; }
    else window._userOrgId = biz + '_t92h';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: ORG[0], destLon: ORG[1], destName: '학원', name: '시험' });
    currentMode = mode; currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = lg ? 'pickup' : (opt.leg || 'dropoff');
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = lg ? [] : [{ id: 'c1', name: '1코스', depart: '15:00' }];
    const D = todayDay();
    const ph = (c) => c === 'phone' ? { phone: '010-1111-0001' } : c === 'phone2' ? { phone2: '010-2222-0001' } : {};
    const n = opt.n || 3, noN = opt.noN == null ? 1 : opt.noN;
    members = Array.from({ length: n }, (_, i) => Object.assign({ id: i + 1, name: (opt.names && opt.names[i]) || ('사람' + (i + 1)), days: [D], courseId: lg ? '' : 'c1', carId: 'car1', on: true, offOn: true, location: 'L', lat: 37.40 + i / 300, lon: 126.66 + i / 300 },
      i < noN ? ph(opt.contact || 'none') : { phone: '010-1111-' + String(1000 + i) }));
    const g = getFbOrgId(); localStorage.setItem('tkd_members__' + g, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + g, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + g, JSON.stringify(courses));
    window.alert = () => {}; window.saveCarState = () => Promise.resolve(true); window.saveMembers = function () { return Promise.resolve(true); };
    window.__toasts = []; const _st = window.showToast; window.showToast = function (m, o) { window.__toasts.push(String(m)); try { return _st(m, o); } catch (e) {} };
    window.tmapNavigate = function () {}; window.tmapAfterDone = function () {};
  }, { biz, opt, ORG });
  return { ctx, p, st };
}
const dashHtml = (p) => p.evaluate(() => { currentAdminTab = 'dashboard'; switchTab('admin'); renderAdminTab('dashboard'); const el = document.getElementById('admin-content'); return el ? el.innerHTML : ''; });
const listTags = (p) => p.evaluate(() => { currentAdminTab = 'members'; switchTab('admin'); renderAdminTab('members'); return document.querySelectorAll('.no-contact-tag').length; });
const cardTags = (p) => p.evaluate(() => { switchTab('drive'); return document.querySelectorAll('#app-content .card-no-contact').length; });

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 4업종 × 연락처');
    for (const biz of BIZ) for (const c of ['phone', 'phone2', 'none']) {
      const N = await openPage(b, fileNew, biz, { contact: c });
      const want = c === 'none' ? 1 : 0;
      const dh = await dashHtml(N.p);
      ck((c === 'none' ? '★ ' : '  ') + biz + ' ' + c + ' — 목록·카드 표시 · 대시보드 할 일', [await listTags(N.p), await cardTags(N.p), /⚠ 연락처 없는/.test(dh) ? 1 : 0].join(' '), [want, want, want].join(' '));
      ck('  ' + biz + ' ' + c + ' 페이지 오류 0', N.st.errs.join(' | '), '');
      await N.ctx.close();
    }

    console.log('\n════ ② 대시보드');
    {
      const N = await openPage(b, fileNew, 'academy', { noN: 0 }), O = await openPage(b, fileOld, 'academy', { noN: 0 });
      ck('★ 0명 — 대시보드 바이트 = ' + OLD, (await dashHtml(N.p)) === (await dashHtml(O.p)), true);
      await N.ctx.close(); await O.ctx.close();
      for (const k of [1, 3, 5]) {
        const X = await openPage(b, fileNew, 'academy', { n: 6, noN: k });
        const t = await X.p.evaluate(() => { currentAdminTab = 'dashboard'; switchTab('admin'); renderAdminTab('dashboard'); const d = [...document.querySelectorAll('#admin-content div')].find((x) => /^⚠ 연락처 없는/.test(x.textContent)); return d ? d.textContent : ''; });
        const want = k === 1 ? '⚠ 연락처 없는 회원 1명 (사람1) — 눌러서 넣어 주세요 ↗' : k === 3 ? '⚠ 연락처 없는 회원 3명 (사람1 · 사람2 · 사람3) — 눌러서 넣어 주세요 ↗' : '⚠ 연락처 없는 회원 5명 (사람1 · 사람2 · 사람3 외 2) — 눌러서 넣어 주세요 ↗';
        ck('  ' + k + '명 글', t, want);
        if (k === 3) {
          const tab = await X.p.evaluate(() => { const d = [...document.querySelectorAll('#admin-content div')].find((x) => /^⚠ 연락처 없는/.test(x.textContent)); d.click(); return currentAdminTab; });
          ck('  누르면 «회원» 목록', tab, 'members');
          const gone = await X.p.evaluate(() => { members.forEach((m) => { m.phone = '010-3333-0000'; }); currentAdminTab = 'dashboard'; renderAdminTab('dashboard'); return /⚠ 연락처 없는/.test(document.getElementById('admin-content').innerHTML); });
          ck('  번호를 넣으면 사라짐', gone, false);
        }
        await X.ctx.close();
      }
      const E = await openPage(b, fileNew, 'academy', { n: 2, noN: 1, names: ['<b>꺾"쇠\'</b>', '둘'] });
      const e = await E.p.evaluate(() => { currentAdminTab = 'dashboard'; switchTab('admin'); renderAdminTab('dashboard'); const d = [...document.querySelectorAll('#admin-content div')].find((x) => /^⚠ 연락처 없는/.test(x.textContent)); return { txt: d ? d.textContent : '', b: d ? d.querySelectorAll('b').length : -1 }; });
      ck('★ 꺾쇠·따옴표 이름 — 글자 그대로 · 태그로 안 읽힘', [/<b>꺾"쇠'<\/b>/.test(e.txt), e.b].join(' '), 'true 0');
      await E.ctx.close();
    }

    console.log('\n════ ③ 저장 토스트');
    for (const [nc, nd, want] of [[true, false, '✅ 저장됐어요 — 연락처가 없어 알림은 안 가요 · 나중에 고칠 수 있어요'], [false, true, '✅ 저장됐어요 — 등원 요일을 고르지 않아 운행에는 안 들어가요 · 나중에 고칠 수 있어요'], [true, true, '✅ 저장됐어요 — 등원 요일을 고르지 않아 운행에는 안 들어가요 · 연락처가 없어 알림은 안 가요 · 나중에 고칠 수 있어요'], [false, false, '✅ 저장됐어요!']]) {
      const X = await openPage(b, fileNew, 'academy', { noN: 0 });
      const r = await X.p.evaluate(async ({ nc, nd }) => {
        currentAdminTab = 'members'; switchTab('admin'); openAddModal();
        document.getElementById('m-name').value = '새사람';
        const L = document.getElementById('m-location'); L.value = '주소'; L.setAttribute('data-lat', '37.41'); L.setAttribute('data-lon', '126.66');
        document.getElementById('m-phone').value = nc ? '' : '010-4444-0001';
        Object.values(dayIdMap).forEach((d) => { document.getElementById('d-' + d).checked = !nd && d === 'mon'; });
        const n0 = members.length; await saveMember();
        return { added: members.length - n0, toast: (window.__toasts || []).slice(-1)[0] || '' };
      }, { nc, nd });
      ck((nc && nd ? '★ ' : '  ') + '연락처 ' + (nc ? '없음' : '있음') + ' · 요일 ' + (nd ? '없음' : '있음') + ' — 저장 · 글', r.added + ' ' + r.toast, '1 ' + want);
      await X.ctx.close();
    }

    console.log('\n════ ④ 엑셀 올리기 결과');
    for (const k of [0, 2, 7]) {
      const X = await openPage(b, fileNew, 'academy', { noN: 0, n: 0 });
      const msg = await X.p.evaluate(async (k) => {
        currentAdminTab = 'members'; switchTab('admin');
        const rows = [['이름', '코스', '차량', '픽업장소', '연락처1', '연락처2', '등원요일']];
        for (let i = 0; i < 8; i++) rows.push(['엑셀' + i, '1코스', '1호차', i === 7 ? '주소 NOGEO' : '주소' + i, i < k ? '' : '010-5555-' + String(1000 + i), '', '월,화']);
        window.XLSX = { read: () => ({ SheetNames: ['s'], Sheets: { s: {} } }), utils: { sheet_to_json: () => rows } };
        const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: '' } }), 0); }; };
        if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
        handleExcelFile({ name: 'm.xlsx' });
        for (let t = 0; t < 60; t++) { await new Promise((r) => setTimeout(r, 100)); const sv = document.getElementById('xp-save'); if (sv) sv.click(); /* ★ 92-J: 미리보기 → 「이대로 저장」 */ const el = document.getElementById('upload-result'); if (el && /업로드 완료/.test(el.textContent)) break; }
        window.FileReader = Orig;
        return (document.getElementById('upload-result') || {}).textContent || '';
      }, k);
      const line = (msg.split('\n').find((l) => /연락처 없음/.test(l)) || '');
      const want = k === 0 ? '' : k === 2 ? '⚠️ 연락처 없음 2건: 엑셀0, 엑셀1 — 알림이 안 가요 · 수정에서 넣어 주세요' : '⚠️ 연락처 없음 7건: 엑셀0, 엑셀1, 엑셀2, 엑셀3, 엑셀4 외 2 — 알림이 안 가요 · 수정에서 넣어 주세요';
      ck((k === 7 ? '★ ' : '  ') + '연락처 빈 줄 ' + k + ' — 결과 글', line, want);
      ck('  ' + k + ' — 좌표 실패 글(새 꼴) · 옛 「기관 좌표로 임시 등록」 0', [/주소 위치를 못 찾음: 엑셀7 — 수정에서 「📍 검색」으로 잡아 주세요/.test(msg), /기관 좌표로 임시 등록/.test(msg)].join(' '), 'true false');
      await X.ctx.close();
    }

    console.log('\n════ ⑤ 완료 취소·다시 완료 글');
    for (const biz of ['academy', 'logistics']) for (const c of ['none', 'phone']) {
      const X = await openPage(b, fileNew, biz, { mode: 'driver', contact: c });
      const fn = isLg(biz) ? 'sendDeliveryDone' : 'sendDropoffDone', kind = isLg(biz) ? 'deliv' : 'drop';
      const r = await X.p.evaluate(({ fn, kind }) => {
        switchTab('drive'); window[fn](1);
        let ask = ''; const o = window.showConfirmModal; window.showConfirmModal = function (f, m) { ask = m; }; doneUndoAsk(1); window.showConfirmModal = o;
        doneUndo(1, kind); window.__toasts = []; window[fn](1);
        return { ask, redo: (window.__toasts || []).filter((t) => /완료/.test(t))[0] || '' };
      }, { fn, kind });
      const wantAsk = c === 'none' ? '다음 곳 출발 알림은 이미 나갔어요. 완료만 되돌립니다.' : '완료 알림·다음 곳 출발 알림은 이미 나갔어요. 완료만 되돌립니다.';
      const wantRedo = c === 'none' ? /\(연락처가 없어 알림은 안 갔어요\)/ : /\(완료 알림은 이미 갔어요\)/;
      ck((c === 'none' ? '★ ' : '  ') + biz + ' ' + c + ' — 취소 확인 글 · 다시 완료 글', [r.ask === wantAsk, wantRedo.test(r.redo)].join(' ') + ' ' + r.redo, 'true true ' + r.redo);
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 대조 ' + OLD);
    {
      const O = await openPage(b, fileOld, 'academy', { contact: 'none' });
      ck('★ 옛 판 — 연락처 없음 표시 0(목록·카드·대시보드)', [await listTags(O.p), await cardTags(O.p), /⚠ 연락처 없는/.test(await dashHtml(O.p)) ? 1 : 0].join(' '), '0 0 0');
      await O.ctx.close();
      for (const biz of BIZ) {
        const N = await openPage(b, fileNew, biz, { noN: 0 }), O2 = await openPage(b, fileOld, biz, { noN: 0 });
        const grab = (X) => X.p.evaluate(() => { currentAdminTab = 'members'; switchTab('admin'); renderAdminTab('members'); const a = document.getElementById('admin-content').innerHTML; switchTab('drive'); return a + '|' + document.getElementById('app-content').innerHTML; });
        const _t92 = (h) => h.replace(/<span class="dlv-(late|noinv)"[^>]*>[^<]*<\/span>/g, '').split('📍 배송 순서').join('📍 납품 순서').split('배송 관리 —').join('납품 관리 —');   /* ★ 92-T: 택배 글(배송 순서·관리 · ⏰·송장번호 없음)만 옛 꼴로 */
        ck('  ' + biz + ' 연락처 모두 있음 — 목록·운행 화면 글 바이트 = ' + OLD, _t92(await grab(N)) === (await grab(O2)), true);
        await N.ctx.close(); await O2.ctx.close();
      }
    }
  } finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('────────────────────────────────────────');
  console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
