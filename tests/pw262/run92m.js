/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-M(v430) — 엑셀로 여러 명 고칠 때 도중 실시간 받기가 와도 앞사람 값이 안 사라짐 (크롬 · 진짜 SheetJS 0.18.5 · 바깥 요청 가짜 · 실제 api 0)
   실시간 받기는 앱의 그 줄을 그대로 흉내 낸다: members = applyRideState(lsRebase('members', 서버값, loadMembers(), undefined))
   ① 재현: 1번 월정액 100→777(주소 검색 없음) · 2번 주소 + 월정액 100→888(주소 검색 중 받기) — 117fb19 = 1번 사라짐 / 지금 = 777·888
   ② 받기가 주소 검색 앞·사이·끝(여러 번) · 다른 기기가 같은 사람 다른 칸(둘 다 남음) · 같은 칸(엑셀 값) · 지움(안 되살림) · 새 사람 추가(번호 안 겹침) · 같은 이름 새 사람
   ③ 새 사람 + 고친 사람 섞임 · 새 코스 · PIN 성공 hasPin · 500줄 · 취소 = 0 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92M_OLD || '117fb19';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92m_new.html', fileOld = COS_ROOT + '/_run92m_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { reqs: [], bodies: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); st.reqs.push(u.split('/api/')[1].split('?')[0]);
    let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    if (q.action) st.bodies.push(q);
    let body = { ok: true, code: 0 };
    if (/kakao-search/.test(u)) body = { documents: [{ x: '126.80', y: '37.50', address_type: 'ROAD_ADDR' }] };
    if (q.action === 'checkPinDup') body = { ok: true, dup: false };
    if (q.action === 'setMemberPin') body = { ok: true };
    if (q.action === 'migrateMemberPins') body = { ok: true, dup: 0, bad: 0 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof handleExcelFile === 'function' && typeof xlPreviewOpen === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'academy'; window._firstSyncOk = true; window._userOrgId = 'academy_t92m';
    window._auth = { currentUser: { uid: 'own_x', isAnonymous: false, getIdToken: async () => 'TOK' } };
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'academy', destLat: 37.42, destLon: 126.67, name: '시험' });
    currentMode = 'admin'; currentAdminTab = 'members';
    cars = [{ id: 'car1', name: '1호차' }]; courses = [{ id: 'c1', name: '3시30분반', depart: '15:00' }];
    window.alert = () => {};
    window.__saves = 0;
    window.saveCarState = () => Promise.resolve(true);
    window.saveMembers = function () { window.__saves++; localStorage.setItem('tkd_members', JSON.stringify(members)); return Promise.resolve(true); };
    window.__coursesSaved = null; window.saveCourses = function (c) { window.__coursesSaved = JSON.parse(JSON.stringify(c || courses)); };
    if (!document.getElementById('upload-result')) { const d = document.createElement('div'); d.id = 'upload-result'; document.body.appendChild(d); }
    window.__seed = function (list) { members = JSON.parse(JSON.stringify(list)); localStorage.setItem('tkd_members', JSON.stringify(members)); _lsBase = { members: JSON.parse(JSON.stringify(list)) }; nextId = 50; };
    /* 앱의 members 실시간 받기 그대로 — 서버값(기본: 지금 저장본) · fn 으로 다른 기기 변경을 얹는다 */
    window.__listenN = 0; window.__srvEdit = null;
    window.__listen = function () {
      let R = JSON.parse(localStorage.getItem('tkd_members') || '[]');
      if (window.__srvEdit) R = window.__srvEdit(R) || R;
      const mb = lsRebase('members', R, loadMembers(), undefined);
      _lsBase = { members: JSON.parse(JSON.stringify(R)) };
      members = applyRideState(mb); localStorage.setItem('tkd_members', JSON.stringify(members)); window.__listenN++;
    };
    /* 주소 검색 중 받기 — when: 'each'(검색마다) · 'first'(첫 검색 때만) · 'none' */
    window.__when = 'each'; const _g = window.xlGeocode;
    window.xlGeocode = async function (addr) { const k = ++window.__geoN; if (window.__when === 'each' || (window.__when === 'first' && k === 1)) window.__listen(); return _g(addr); };
    window.__geoN = 0;
    window.__run = async function (aoa, opt) {
      opt = opt || {};
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 's'); const bin = XLSX.write(wb, { type: 'binary', bookType: 'xlsx' });
      const el = document.getElementById('upload-result'); el.textContent = '';
      const Orig = window.FileReader; window.FileReader = function () { const fr = this; fr.readAsBinaryString = function () { setTimeout(() => fr.onload({ target: { result: bin } }), 0); }; };
      handleExcelFile({ name: 'm.xlsx' });
      for (let t = 0; t < 400; t++) { await new Promise((r) => setTimeout(r, 20)); if (document.getElementById('xp-save')) break; }
      window.FileReader = Orig;
      if (opt.cancel) { xlPreviewClose(); return el.textContent; }
      if (opt.beforeSave) opt.beforeSave();
      document.getElementById('xp-save').click();
      for (let t = 0; t < 2000; t++) { await new Promise((r) => setTimeout(r, 20)); if (/업로드 완료/.test(el.textContent)) break; }
      await new Promise((r) => setTimeout(r, 40));
      if (opt.after) { window.__listen(); }
      return el.textContent;
    };
    window.__m = function (id) { return members.find((x) => String(x.id) === String(id)); };
  });
  return { ctx, p, st };
}
const MEM = (id, extra) => Object.assign({ id, name: '사람' + id, courseId: 'c1', carId: 'car1', location: '주소' + id, lat: 37.4, lon: 126.6, dropLocation: '주소' + id, dropLat: 37.4, dropLon: 126.6, phone: '010-1000-000' + id, phone2: '', days: ['월'], regfee: 0, monthly: 100, note: '', on: true, carIdDrop: '', aloneDrop: false, byDay: {} }, extra || {});
const H = ['이름', '픽업장소', '월정액', '번호(고치지 마세요)'];

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 재현 — ' + OLD + ' / 지금');
    for (const [tag, file] of [['OLD', fileOld], ['NEW', fileNew]]) {
      const X = await openPage(b, file);
      const r = await X.p.evaluate(async ({ H, M }) => {
        __seed(M); const t = await __run([H, ['사람1', '주소1', 777, 1], ['사람2', '새주소2', 888, 2]]);
        return [__m(1).monthly, __m(2).monthly, __m(2).location, /2명 고침/.test(t), __listenN].join(' ');
      }, { H, M: [MEM(1), MEM(2)] });
      ck((tag === 'NEW' ? '★ ' : '  ') + tag + ' 1번 777 · 2번 888 · 2번 주소 · 「2명 고침」 · 받기 수', r, tag === 'NEW' ? '777 888 새주소2 true 1' : '100 888 새주소2 true 1');
      await X.ctx.close();
    }

    console.log('\n════ ② 받기 때와 다른 기기');
    const X = await openPage(b, fileNew);
    const ev = (fn, arg) => X.p.evaluate(fn, arg);
    let r = await ev(async ({ H, M }) => { __seed(M); __when = 'each'; __listenN = 0; await __run([H, ['사람1', '새1', 1, 1], ['사람2', '새2', 2, 2], ['사람3', '새3', 3, 3]], { after: true }); return [__m(1).monthly, __m(2).monthly, __m(3).monthly, __m(1).location, __listenN].join(' '); }, { H, M: [MEM(1), MEM(2), MEM(3)] });
    ck('★ 받기가 검색마다(사이 셋) + 저장 뒤(끝) — 셋 다 남음', r, '1 2 3 새1 4');
    r = await ev(async ({ H, M }) => { __seed(M); __when = 'first'; __listenN = 0; __geoN = 0; await __run([H, ['사람1', '주소1', 11, 1], ['사람2', '새2', 22, 2]]); return [__m(1).monthly, __m(2).monthly, __listenN].join(' '); }, { H, M: [MEM(1), MEM(2)] });
    ck('  받기가 첫 검색(앞) 한 번', r, '11 22 1');
    r = await ev(async ({ H, M }) => {
      __seed(M); __when = 'each'; window.__srvEdit = (R) => { R.forEach((m) => { if (m.id === 1) m.note = '다른기기'; }); return R; };
      await __run([H, ['사람1', '주소1', 777, 1], ['사람2', '새2', 888, 2]]); window.__srvEdit = null;
      return [__m(1).monthly, __m(1).note].join(' ');
    }, { H, M: [MEM(1), MEM(2)] });
    ck('★ 다른 기기가 같은 사람 다른 칸 — 둘 다 남음', r, '777 다른기기');
    r = await ev(async ({ H, M }) => {
      __seed(M); __when = 'each'; window.__srvEdit = (R) => { R.forEach((m) => { if (m.id === 1) m.monthly = 555; }); return R; };
      await __run([H, ['사람1', '주소1', 777, 1], ['사람2', '새2', 888, 2]]); window.__srvEdit = null;
      return String(__m(1).monthly);
    }, { H, M: [MEM(1), MEM(2)] });
    ck('  다른 기기가 같은 칸 — 엑셀 값(나중)', r, '777');
    r = await ev(async ({ H, M }) => {
      __seed(M); __when = 'each'; window.__srvEdit = (R) => R.filter((m) => m.id !== 1);
      const t = await __run([H, ['사람1', '주소1', 777, 1], ['사람2', '새2', 888, 2]]); window.__srvEdit = null;
      return [members.length, !__m(1), __m(2).monthly, /1명 고침/.test(t), /2줄 사람1 — 그 사이 지워진 사람이라 고치지 않았어요/.test(t)].join(' ');
    }, { H, M: [MEM(1), MEM(2)] });
    ck('★ 다른 기기가 지움 — 안 되살림 · 알림 · 「1명 고침」(실제로 얹은 수)', r, '1 true 888 true true');
    r = await ev(async ({ H, M, MEM3 }) => {
      __seed(M); __when = 'each'; nextId = 3; window.__srvEdit = (R) => { if (!R.find((m) => m.id === 3)) R.push(MEM3); return R; };
      await __run([H, ['사람1', '새1', 7, 1], ['새엑셀', '주소N', 9, '']]); window.__srvEdit = null;
      const ids = members.map((m) => m.id + ':' + m.name).join(','); const uniq = new Set(members.map((m) => m.id)).size === members.length;
      return [ids, uniq].join(' | ');
    }, { H, M: [MEM(1), MEM(2)], MEM3: MEM(3, { name: '외부' }) });
    ck('★ 다른 기기가 새 사람(3번) 추가 — 엑셀 새 사람 번호 안 겹침', r, '1:사람1,2:사람2,3:외부,4:새엑셀 | true');
    r = await ev(async ({ H, M, MEM3 }) => {
      __seed(M); __when = 'each'; window.__srvEdit = (R) => { if (!R.find((m) => m.id === 9)) R.push(MEM3); return R; };
      const t = await __run([H, ['사람1', '새1', 7, 1], ['같은새', '주소N', 9, '']]); window.__srvEdit = null;
      return [members.filter((m) => m.name === '같은새').length, /그 사이 다른 기기에서 등록돼 건너뜀/.test(t)].join(' ');
    }, { H, M: [MEM(1), MEM(2)], MEM3: MEM(9, { name: '같은새' }) });
    ck('  다른 기기가 같은 이름 새 사람 — 두 벌 안 생김 · 알림', r, '1 true');

    console.log('\n════ ③ 섞임 · 코스 · PIN · 500줄 · 취소');
    r = await ev(async ({ M }) => {
      __seed(M); __when = 'each';
      const t = await __run([['이름', '픽업장소', '월정액', '코스(수업반)', 'PIN', '번호(고치지 마세요)'], ['사람1', '새1', 5, '새코스', '', 1], ['사람2', '새2', 6, '', '4321', 2], ['새사람', '주소Z', 7, '새코스', '', '']]);
      const nc = courses.filter((c) => c.name === '새코스'); const z = members.find((m) => m.name === '새사람');
      return [__m(1).monthly, __m(2).monthly, nc.length, __m(1).courseId === nc[0].id, z && z.courseId === nc[0].id, __m(2).hasPin, String(__m(2).pin), !!(__coursesSaved || []).find((c) => c.name === '새코스'), /1명 등록, 2명 고침/.test(t)].join(' ');
    }, { M: [MEM(1), MEM(2)] });
    ck('★ 새 사람+고친 사람 · 새 코스 하나(둘이 같이 씀·저장됨) · PIN 성공 hasPin', r, '5 6 1 true true true undefined true true');
    r = await ev(async () => {
      const list = []; for (let i = 1; i <= 500; i++) list.push({ id: i, name: '많이' + i, courseId: 'c1', carId: 'car1', location: '주소' + i, lat: 1, lon: 1, dropLocation: '주소' + i, dropLat: 1, dropLon: 1, phone: '', phone2: '', days: ['월'], regfee: 0, monthly: 100, note: '', on: true, carIdDrop: '', aloneDrop: false, byDay: {} });
      __seed(list); __when = 'each'; __listenN = 0;
      const aoa = [['이름', '픽업장소', '월정액', '번호(고치지 마세요)']]; for (let i = 1; i <= 500; i++) aoa.push(['많이' + i, i % 2 ? '새주소' + i : '주소' + i, 200 + i, i]);
      const t0 = performance.now(); const t = await __run(aoa); const ms = Math.round(performance.now() - t0);
      return [members.every((m) => m.monthly === 200 + m.id), members.filter((m) => /^새주소/.test(m.location)).length, __listenN, /500명 고침/.test(t), ms < 30000].join(' ');
    });
    ck('★ 500줄(주소 바꾼 250명 · 검색마다 받기 250번) — 500명 모두 남음', r, 'true 250 250 true true');
    r = await ev(async ({ H, M }) => {
      __seed(M); const before = JSON.stringify(members); const s0 = __saves; const n0 = nextId;
      await __run([H, ['사람1', '새1', 777, 1], ['새', '주소', 1, '']], { cancel: true });
      return [JSON.stringify(members) === before, __saves - s0, nextId - n0, courses.length].join(' ');
    }, { H, M: [MEM(1)] });
    ck('  취소 = 자료·저장·번호·코스 0', r, 'true 0 0 2');
    ck('  페이지 오류 0', X.st.errs.join(' | '), '');
    await X.ctx.close();
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS 0.18.5 · 바깥 요청 가짜 — 실제 카카오·문자·티맵 0');
  process.exit(fail ? 1 : 0);
})();
