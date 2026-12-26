/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-Q2(v439) — 사고 화면: 번호가 없어도 「내 보험사」 자리 · 사고 담당 넣기 · 「지금 탄 사람」은 학원·공공만
   (크롬 · 전화·문자 단추는 누르지 않고 주소·글만 · 문자는 smsOpen 가로채기 · 바깥 요청 차단 · 실제 전화·문자·api 0)
   ① 업종 넷 × 관리자·기사·도우미 × 보험사 있음/없음 × 사고 담당 있음/없음
   ② 관리자 「내 보험사 · 번호 넣기」 → 차량관리 그 차량(둘째 차) · 보험사 접기 펼침 · 이름 칸 포커스 · 「사고 담당 넣기」 → 설정
   ③ 사고 담당 없음 = 문자창이 받는 번호 없이 열림(지금처럼) · OLD(640c680) 대조 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 190) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92Q2_OLD || '640c680';
const fileNew = COS_ROOT + '/_run92q2_new.html', fileOld = COS_ROOT + '/_run92q2_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, opt) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { reqs: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  p.on('request', (r) => { if (!r.url().startsWith('file://')) st.reqs.push(r.url()); });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof accOpen === 'function', {}, { timeout: 25000 });
  await p.evaluate((opt) => {
    const biz = opt.biz, mode = opt.mode, lg = biz === 'logistics' || biz === 'delivery';
    document.getElementById('login-screen').classList.add('hide'); document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    const org = biz + '_t92q2';
    if (mode === 'driver') { window._driverOrg = org; window._isDriverAcct = true; window._driverCarId = 'car2'; window._auth = { currentUser: { uid: 'drv_x', isAnonymous: false, getIdToken: async () => 'T' } }; if (opt.helper) window._isHelperAcct = true; }
    else window._userOrgId = org;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '행복학원', destLat: 37.42, destLon: 126.67 }, opt.acc ? { accName: '김실장', accTel: '010-7777-8888' } : { accName: '', accTel: '' });
    currentMode = mode; currentCarId = 'car2'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '박기사', phone: '010-9000-0002' }, Object.assign({ id: 'car2', name: '2호차', driver: '김기사', phone: '010-9000-0001', plate: '12가3456' }, opt.ins ? { insName: '○○화재', insTel: '1588-0100' } : {})];
    courses = lg ? [] : [{ id: 'c1', name: '1코스', depart: '15:00' }];
    const D = todayDay();
    members = [1, 2].map((i) => ({ id: i, name: '학생' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car2', on: true, offOn: true, location: 'L', lat: 37.4, lon: 126.6, phone: '010-1111-000' + i }));
    const g = getFbOrgId(); localStorage.setItem('tkd_members__' + g, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + g, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + g, JSON.stringify(courses));
    window.alert = () => {}; window.saveCarState = () => Promise.resolve(true); window.saveMembers = () => Promise.resolve(true);
    window.showToast = () => {}; window.__opened = []; window.open = function (u) { window.__opened.push(String(u)); return null; };
    window.__sms = []; window.smsOpen = function (ph, body) { window.__sms.push((ph || []).join(',') + '|' + String(body).split('\n')[0]); };
    const geo = { getCurrentPosition: function (ok) { setTimeout(() => ok({ coords: { latitude: 37.1, longitude: 127.6 } }), 10); } };
    try { Object.defineProperty(navigator, 'geolocation', { configurable: true, get: () => geo }); } catch (e) {}
    switchTab('drive');
  }, opt);
  return { ctx, p, st };
}
const look = (X) => X.p.evaluate(async () => {
  accOpen(); await new Promise((r) => setTimeout(r, 60));
  const ins = document.getElementById('acc-ins'), set = document.getElementById('acc-setacc'), rid = document.getElementById('acc-riders');
  return [ins ? ins.tagName.toLowerCase() + ':' + ins.textContent.trim() : '없음', set ? '담당넣기' : '-', rid ? '탄사람' : '-'].join(' | ');
});

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 자리 — 업종 넷 × 누구 × 보험사·사고 담당');
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
      const lg = biz === 'logistics' || biz === 'delivery', rid = lg ? '-' : '탄사람';
      for (const [who, mode, helper] of [['관리자', 'admin', false], ['기사', 'driver', false], ['도우미', 'driver', true]]) {
        for (const ins of [false, true]) for (const acc of [false, true]) {
          const X = await openPage(b, fileNew, { biz, mode, helper, ins, acc });
          const r = await look(X);
          const insW = ins ? 'a:📞 내 보험사 · ○○화재 사고 접수' : (mode === 'admin' ? 'button:📞 내 보험사 · 번호 넣기' : 'div:보험사 번호가 없어요 — 관리자에게 물어보세요');
          const setW = (!acc && mode === 'admin') ? '담당넣기' : '-';
          ck(((!ins && biz === 'academy') ? '★ ' : '  ') + biz + ' ' + who + ' 보험사' + (ins ? 'O' : 'X') + ' 담당' + (acc ? 'O' : 'X'), r, [insW, setW, rid].join(' | '));
          if (X.st.errs.length) ck('    페이지 오류', X.st.errs.join(' | '), '');
          await X.ctx.close();
        }
      }
    }
    {
      const O = await openPage(b, fileOld, { biz: 'academy', mode: 'admin', ins: false, acc: false });
      ck('  (대조) OLD 관리자 보험사X 담당X', await look(O), 'div:📞 내 보험사 · 번호가 없어요 번호 넣기 | - | 탄사람');
      await O.ctx.close();
      const O2 = await openPage(b, fileOld, { biz: 'academy', mode: 'driver', ins: false, acc: false });
      ck('  (대조) OLD 기사 보험사X', await look(O2), 'div:📞 내 보험사 · 번호가 없어요 — 관리자에게 물어보세요 | - | 탄사람');
      await O2.ctx.close();
    }

    console.log('\n════ ② 관리자 — 그 자리로');
    {
      const X = await openPage(b, fileNew, { biz: 'academy', mode: 'admin', ins: false, acc: false });
      const r = await X.p.evaluate(async () => {
        accOpen(); await new Promise((r) => setTimeout(r, 30));
        document.getElementById('acc-ins').click(); await new Promise((r) => setTimeout(r, 200));
        const d = document.querySelector('details.car-ins'), f = document.activeElement;
        return [document.getElementById('acc-modal') ? '창 남음' : '창 닫힘', currentAdminTab, currentCarTab, d && d.open, f && f.id].join(' | ');
      });
      ck('★ 「내 보험사 · 번호 넣기」 → 차량관리 · 둘째 차(2호차) · 접기 펼침 · 이름 칸', r, '창 닫힘 | cars | 1 | true | car-insname-1');
      const r2 = await X.p.evaluate(async () => {
        switchTab('drive'); accOpen(); await new Promise((r) => setTimeout(r, 30));
        document.getElementById('acc-setacc').click(); await new Promise((r) => setTimeout(r, 100));
        return [document.getElementById('acc-modal') ? '창 남음' : '창 닫힘', currentAdminTab, !!document.getElementById('org-accname')].join(' | ');
      });
      ck('★ 「사고 담당 넣기」 → 설정 · 사고 담당 칸 보임', r2, '창 닫힘 | settings | true');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ③ 사고 담당 없음 — 문자창은 받는 번호 없이(지금처럼)');
    for (const [tag, file] of [['NEW', fileNew], ['OLD', fileOld]]) for (const mode of ['admin', 'driver']) {
      const X = await openPage(b, file, { biz: 'academy', mode, ins: false, acc: false });
      await X.p.waitForTimeout(300); X.st.reqs.length = 0;   /* 처음 뜰 때의 글꼴·CDN(차단) 요청은 빼고 사고 화면 뒤만 센다 */
      const r = await X.p.evaluate(async () => { accOpen(); await new Promise((r) => setTimeout(r, 80)); accSms(); return window.__sms.join(' ; '); });
      ck('  ' + tag + ' ' + mode + ' 문자(받는 번호|첫 줄)', r, '|[행복학원] 사고가 났어요');
      ck('    사고 화면·문자 뒤 바깥 요청 0', X.st.reqs.join(' '), '');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 전화·문자 단추는 누르지 않음(문자는 smsOpen 가로채기) · 119·112·1588-2504·실제 번호 0 · 바깥 요청 차단');
})();
