/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-A(v420) — 크롬(Pixel 7 흉내) · 바깥 요청은 모두 가짜(실제 api·티맵·Firestore 0)
   ⓐ 요일 0개 저장 — 4업종: 새 판 = 저장됨(days []) · 안내 토스트 · 목록 「요일 없음」 · 운행 명단(getActiveStudents)에 안 듦
      대조: 69fc421 판 = 저장 안 됨(「요일을 선택해주세요」)
   ⓑ 셈 누름 → 페이지 이동 0 · 새 문서 0(웹 쪽 다시 받기 길 없음) · 기기 칸 cos_reload_probe 에 누른 때·끝난 때
   ⓒ 다시 받기 기록 — 셈 뒤 새로고침 = [RELOAD] nav=reload hid=1 run=0 · 셈 도중 사라진 뒤 새로 띄움 = nav=navigate hid=0 run=1 ·
      셈 안 누르고 새로고침 = 기록 0 · 3분 지난 표시 = 기록 0 · 보낸 글에 이름·좌표·업체 0
   ⓓ 요일 있는 «회원» 목록 줄 = 69fc421 판과 바이트 같음 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 150) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92A_OLD || '69fc421';
const ORG = [37.4205124958959, 126.6788953669];
const BIZ = ['academy', 'public', 'logistics', 'delivery'];
const fileNew = COS_ROOT + '/_run92a_new.html', fileOld = COS_ROOT + '/_run92a_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, sink) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul', permissions: ['geolocation'], geolocation: { latitude: ORG[0], longitude: ORG[1] } }));
  const p = await ctx.newPage(); const st = { nav: [], loads: 0, errs: [], clog: sink || [] };
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) st.nav.push(f.url().slice(0, 80)); });
  p.on('load', () => { st.loads++; });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    if (/client-log/.test(u)) { st.clog.push(r.request().postData() || ''); return r.fulfill({ status: 204, body: '' }); }
    let body = { ok: true };
    if (/rc-quick/.test(u)) st.rc = (st.rc || 0) + 1;
    if (/rc-quick/.test(u)) body = { ok: true, order: (q.vias || []).map((_, i) => i), stops: (q.vias || []).map((_, i) => ({ i, sec: 600 * (i + 1) })), endSec: 600 * ((q.vias || []).length + 1), timeSec: 900 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof saveMember === 'function' && typeof optimizeRoute === 'function', {}, { timeout: 25000 });
  return { ctx, p, st };
}
async function adminSetup(p, biz) {
  await p.evaluate(({ biz, ORG }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92a';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: ORG[0], destLon: ORG[1], destName: '프리존', name: '시험' });
    currentMode = 'admin';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = [{ id: 'c1', name: '1코스', depart: '15:00' }];
    members = [{ id: 1, name: '가하은', days: ['월', '화', '수', '목', '금', '토', '일'], courseId: 'c1', carId: 'car1', phone: '010-1111-0001', on: true, offOn: true, location: 'L1', lat: 37.45, lon: 126.70 }];
    nextId = 2;
    window.__toasts = []; const _st = window.showToast; window.showToast = function (m, o) { window.__toasts.push(String(m)); try { return _st(m, o); } catch (e) {} };
    window.saveMembers = function () { window.__saved = (window.__saved || 0) + 1; return Promise.resolve(true); };
    window.alert = () => {};
  }, { biz, ORG });
}
async function addNoDays(p) {
  return p.evaluate(async () => {
    openAddModal();
    const _wk = document.querySelector('input[name="m-dlvmode"][value="week"]'); if (_wk) { _wk.checked = true; dlvModeSync(); }   /* ★ 92-T: 택배 새 배송지 처음 값은 「오늘 하루 배송」 — 요일 0개 장면은 「매주 반복」에서 */
    document.getElementById('m-name').value = '요일없음씨';
    const L = document.getElementById('m-location'); L.value = '인천 연수구 1'; L.setAttribute('data-lat', '37.41'); L.setAttribute('data-lon', '126.66');
    Object.values(dayIdMap).forEach((d) => { document.getElementById('d-' + d).checked = false; });
    const n0 = members.length;
    await saveMember();
    const m = members.find((x) => x.name === '요일없음씨');
    return { added: members.length - n0, days: m ? JSON.stringify(m.days) : '-', toast: (window.__toasts || []).slice(-1)[0] || '' };
  });
}

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⓐ 요일 0개 저장 — 4업종');
    for (const biz of BIZ) {
      const N = await openPage(b, fileNew); await adminSetup(N.p, biz);
      const r = await addNoDays(N.p);
      ck('★ ' + biz + ' 새 판 — 저장됨 · days []', r.added + ' ' + r.days, '1 []');
      ck('  ' + biz + ' 안내 토스트(막지 않음)', /요일을 고르지 않아 운행에는 안 들어가요/.test(r.toast), true);
      const L = await N.p.evaluate(() => { renderAdminTab('members'); const t = document.body.textContent; return { tag: document.querySelectorAll('.no-days-tag').length, name: t.indexOf('요일없음씨') >= 0 }; });
      ck('  ' + biz + ' 목록에 보임 · 「요일 없음」 한 곳', L.name + ' ' + L.tag, 'true 1');
      const A = await N.p.evaluate(() => { const D = todayDay(); currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = D; return getActiveStudents().map((s) => s.name).join(','); });
      ck('  ' + biz + ' 운행 명단(오늘)에 안 듦 · 요일 있는 «회원» 은 듦', A, '가하은');
      ck('  ' + biz + ' 페이지 오류 0', N.st.errs.join(' | '), '');
      await N.ctx.close();
      const O = await openPage(b, fileOld); await adminSetup(O.p, biz);
      const r0 = await addNoDays(O.p);
      ck('★ ' + biz + ' 대조 ' + OLD + ' — 저장 안 됨 · 「요일을 선택해주세요」', r0.added + ' ' + /요일을 선택해주세요/.test(r0.toast), '0 true');
      await O.ctx.close();
    }

    console.log('\n════ ⓑ 셈 누름 → 다시 받기 0 · 기기 칸 표시');
    const sink = [];
    const D1 = await openPage(b, fileNew, sink);
    await D1.p.evaluate(({ ORG }) => {
      const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
      document.getElementById('main-app').style.display = 'block';
      window._userBizType = 'logistics'; window._firstSyncOk = true; window._driverOrg = 'logistics_test';
      orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'logistics', destLat: ORG[0], destLon: ORG[1], destName: '프리존', name: '시험' });
      currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
      window._auth = { currentUser: { uid: 'drv_logistics_test_car1', isAnonymous: false, getIdToken: async () => 'DRV' } };
      currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay(); driveLeg = 'pickup';
      cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = [];
      const D = todayDay();
      members = [['트라고', 37.4561, 126.7021], ['김포', 37.6312, 126.6098], ['스마트', 37.4012, 126.7333]].map((s, i) => ({ id: i + 1, name: s[0], days: [D], courseId: '', carId: 'car1', phone: '010-1111-00' + (i + 1), on: true, offOn: true, location: 'L', lat: s[1], lon: s[2] }));
      const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, '[]');
      window.alert = () => {}; window.saveCarState = () => Promise.resolve(true);
      document.getElementById('drive-screen').style.display = 'flex'; document.getElementById('bottom-action').style.display = 'flex'; renderDrive();
    }, { ORG });
    const n0 = D1.st.nav.length, l0 = D1.st.loads;
    await D1.p.click('#optimize-btn'); await D1.p.waitForTimeout(5000);
    ck('★ 셈 누름 → 페이지 이동 0 · 새 문서 0', (D1.st.nav.length - n0) + ' ' + (D1.st.loads - l0), '0 0');
    const pr = await D1.p.evaluate(() => JSON.parse(localStorage.getItem('cos_reload_probe') || 'null'));
    ck('  기기 칸 — 누른 때(c) · 끝난 때(e ≥ c) · 시각 칸 둘뿐', pr && [!!pr.c, pr.e >= pr.c, Object.keys(pr).sort().join('')].join(' '), 'true true ce');
    /* ⓔ(측정) APK 받침(MainActivity SHIM) — 손가락을 댄 곳의 조상만 본다 → 아래 고정 단추 줄은 목록이 내려가 있어도 「맨 위」로 알림 */
    {
      const kt = fs.readFileSync(COS_ROOT + '/android/app/src/main/java/com/cosroad/app/MainActivity.kt', 'utf8').replace(/\r\n/g, '\n');
      const shim = kt.slice(kt.indexOf('val SHIM = """') + 14, kt.indexOf('""".trimIndent()'));
      const r = await D1.p.evaluate((shim) => {
        window.__up = []; window.CosroadNative = { setScrollUp: (u) => window.__up.push(u), saveFile() {}, print() {}, share() {} };
        (0, eval)(shim);
        const ac = document.getElementById('app-content');
        const filler = document.createElement('div'); filler.style.height = '3000px'; filler.id = '__fill92a'; ac.appendChild(filler);
        const se = document.scrollingElement || document.documentElement;
        const fire = (el) => { const t = new Touch({ identifier: 1, target: el, clientX: 10, clientY: 10 }); el.dispatchEvent(new TouchEvent('touchstart', { touches: [t], targetTouches: [t], changedTouches: [t], bubbles: true, cancelable: true })); return window.__up[window.__up.length - 1]; };
        const acScrolls = ac.scrollHeight > ac.clientHeight + 1;
        se.scrollTop = 400; const top1 = se.scrollTop; const downBtn = fire(document.getElementById('optimize-btn'));
        se.scrollTop = 0; const topBtn = fire(document.getElementById('optimize-btn'));
        filler.remove();
        return { acScrolls, top1, downBtn, topBtn };
      }, shim);
      ck('(측정) 운행 화면은 문서 전체가 스크롤(#app-content 자체는 안 늘어남 · 0 이 아님)', [r.acScrolls, r.top1 > 0].join(' '), 'false true');
      ck('(측정) 내려가 있을 때 셈 단추 누름 = 「맨 위 아님」(당김 새로고침 막힘) · 맨 위일 때 = 열림(종전 뜻)', [r.downBtn, r.topBtn].join(' '), 'true false');
    }
    const btnT = await D1.p.evaluate(() => document.getElementById('optimize-btn').textContent);
    ck('  셈 됨(티맵 가짜 한 번 이상 · 단추 「셈 중」 풀림 · 오류 0)', [(D1.st.rc || 0) >= 1, /셈 중/.test(btnT), D1.st.errs.join('|')].join(' '), 'true false ');

    console.log('\n════ ⓒ 다시 받기 기록');
    sink.length = 0;
    await D1.p.reload({ waitUntil: 'domcontentloaded' }); await D1.p.waitForTimeout(5500);
    const line1 = sink.map((x) => { try { return JSON.parse(x).msg; } catch (e) { return ''; } }).filter((m) => /^\[RELOAD\]/.test(m));
    ck('★ 셈 뒤 새로고침 → [RELOAD] 한 줄 · nav=reload · v=0 · hid=1 · run=0', line1.length + ' ' + (line1[0] || '').replace(/hidAgo=\d+s/, 'hidAgo=Ns').replace(/after=\d+s/, 'after=Ns'), '1 [RELOAD] nav=reload v=0 hid=1 hidAgo=Ns run=0 after=Ns lo=0 app=0');
    const raw1 = sink.find((x) => /RELOAD/.test(x)) || '';
    ck('  보낸 몸통 — 이름·좌표·업체 0 · at=reload:1:1', [/트라고|37\.4|126\.|logistics_test/.test(raw1), JSON.parse(raw1 || '{}').at].join(' '), 'false reload:1:1');
    const pr2 = await D1.p.evaluate(() => localStorage.getItem('cos_reload_probe'));
    ck('  읽은 뒤 기기 칸 지움', pr2, 'null');
    sink.length = 0;
    await D1.p.reload({ waitUntil: 'domcontentloaded' }); await D1.p.waitForTimeout(5500);
    ck('★ 셈 없이 새로고침 → 기록 0(대조)', sink.filter((x) => /RELOAD/.test(x)).length, 0);
    /* 셈 도중 앱·렌더러가 죽어 새로 띄운 꼴 — pagehide 없이 표시만 남고 새로 띄움(navigate) */
    sink.length = 0;
    /* 프로세스가 죽으면 pagehide 가 안 난다 → 그 소리를 막고(표시 함수 비움) 새로 띄운다 */
    await D1.p.evaluate(() => { localStorage.setItem('cos_reload_probe', JSON.stringify({ c: Date.now() - 4000 })); window.reloadProbeMark = function () {}; });
    await D1.p.goto('file:///' + fileNew, { waitUntil: 'domcontentloaded' });
    await D1.p.waitForTimeout(5500);
    const l3 = sink.map((x) => { try { return JSON.parse(x).msg; } catch (e) { return ''; } }).filter((m) => /^\[RELOAD\]/.test(m));
    ck('★ 셈 도중 내려가는 소리 없이 사라지고 새로 띄움 → nav=navigate · hid=0 · run=1', (l3[0] || '').replace(/after=\d+s/, 'after=Ns'), '[RELOAD] nav=navigate v=0 hid=0 hidAgo=-1s run=1 after=Ns lo=0 app=0');
    sink.length = 0;
    await D1.p.evaluate(() => { localStorage.setItem('cos_reload_probe', JSON.stringify({ c: Date.now() - 4 * 60 * 1000, e: Date.now() - 4 * 60 * 1000 + 3000 })); });
    await D1.p.reload({ waitUntil: 'domcontentloaded' }); await D1.p.waitForTimeout(5500);
    ck('  3분 지난 표시 → 기록 0', sink.filter((x) => /RELOAD/.test(x)).length, 0);
    await D1.ctx.close();

    console.log('\n════ ⓓ 요일 있는 «회원» 목록 줄 = ' + OLD + ' 판과 같음');
    for (const biz of BIZ) {
      const htmlOf = async (file) => { const X = await openPage(b, file); await adminSetup(X.p, biz); const h = await X.p.evaluate(() => { renderAdminTab('members'); const el = document.getElementById('admin-content'); return el ? el.innerHTML.replace(/\s+/g, ' ') : ''; }); await X.ctx.close(); return h; };
      const hn = await htmlOf(fileNew), ho = await htmlOf(fileOld);
      ck('  ' + biz + ' 목록 글 바이트 같음 · 「요일 없음」 0', (hn === ho) + ' ' + (hn.indexOf('no-days-tag') >= 0), 'true false');
    }
  } finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('────────────────────────────────────────');
  console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
