/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-Q(v435) — 「🚨 사고 났어요」 단추·전화·위치 문자·설정 칸 (크롬 · 바깥 요청 차단 · 실제 api·전화·문자 0)
   ★ 전화·문자 단추는 누르지 않는다 — 여는 주소 글자(href · window.open 인자)만 본다(119·112·1588-2504·실제 번호를 열지 않음)
   ① 업종 넷 × 기사·도우미·관리자·둘러보기 × 360·390: 단추가 늘 보임 · 요일 탭·오늘 탭과 안 겹침 · 가로 넘침 0
   ② 사고 화면 글·여는 주소 · 보험사 없음(관리자 / 기사) · 사고 담당 없음
   ③ 위치: 받음 · 거절 · 8초 넘김 · 기기 없음 · 관리자 기기 · 동의 철회 기사(누를 때만) · 좌표 실린 요청 0 · 닫으면 비움
   ④ 문자 글 · 받는 번호 · 위치 못 받음 · 둘러보기 = 「둘러보기에서는 전화가 걸리지 않아요」
   ⑤ 명단: 등원 도중 · 하원 도중 · 다 내린 뒤 · 다른 요일 탭 ⑥ 설정·차량 칸 저장 → 기사 요약·차량 사본 · 다른 칸 그대로 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 190) + (ok ? '' : '   (기대 ' + want + ')')); };
const fileNew = COS_ROOT + '/_run92q_new.html';
/* ★ 92-R: 이 묶음은 그 회차(92-Q)의 약속 — 그 커밋의 글로 잰다(92-R 이 「사진 찍고 기록 남기기」 단추를 더했다) */
const REF = process.env.COS_RUN92Q_REF || '44d2e19';
fs.writeFileSync(fileNew, require('child_process').execSync('git -C ' + COS_ROOT + ' show ' + REF + ':index.html', { maxBuffer: 64 << 20 }));
const BIZ = ['academy', 'public', 'logistics', 'delivery'];

async function openPage(b, opt) {
  opt = opt || {};
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }, opt.w ? { viewport: { width: opt.w, height: 800 } } : {}));
  const p = await ctx.newPage(); const st = { reqs: [], errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  p.on('request', (r) => st.reqs.push(r.url() + ' ' + (r.postData() || '')));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + fileNew, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof accOpen === 'function', {}, { timeout: 25000 });
  await p.evaluate((opt) => {
    const biz = opt.biz || 'academy', mode = opt.mode || 'driver', lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    const org = opt.org || (biz + '_t92q');
    if (mode === 'driver') { window._driverOrg = org; window._isDriverAcct = true; window._driverCarId = 'car1'; window._auth = { currentUser: { uid: 'drv_x', isAnonymous: false, getIdToken: async () => 'T' } }; if (opt.helper) window._isHelperAcct = true; }
    else window._userOrgId = org;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '행복학원', destLat: 37.42, destLon: 126.67, destName: '학원' }, opt.org2 || {});
    currentMode = mode; currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = opt.leg || 'pickup';
    cars = [Object.assign({ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001', plate: '12가3456' }, opt.car || {})];
    courses = lg ? [] : [{ id: 'c1', name: '1코스', depart: '15:00' }];
    const D = todayDay();
    members = (opt.members || [1, 2, 3]).map((i) => ({ id: i, name: '학생' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', on: true, offOn: true, location: 'L', lat: 37.4, lon: 126.6, phone: '010-1111-000' + i }));
    const g = getFbOrgId(); localStorage.setItem('tkd_members__' + g, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + g, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + g, JSON.stringify(courses));
    window.alert = () => {}; window.saveCarState = () => Promise.resolve(true); window.saveMembers = () => Promise.resolve(true);
    window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.__opened = []; window.open = function (u) { window.__opened.push(String(u)); return null; };
    window.tmapNavigate = () => {};
    /* 위치 흉내 — ok / deny / hang / none */
    window.__geoMode = opt.geo || 'ok'; window.__geoCalls = 0;
    const geo = { getCurrentPosition: function (ok, err) { window.__geoCalls++; const m = window.__geoMode; if (m === 'ok') setTimeout(() => ok({ coords: { latitude: 37.123456, longitude: 127.654321 } }), 30); else if (m === 'deny') setTimeout(() => err({ code: 1 }), 30); } };
    try { Object.defineProperty(navigator, 'geolocation', { configurable: true, get: () => (window.__geoMode === 'none' ? undefined : geo) }); } catch (e) {}
    if (opt.lcm) { try { _lcm.st = opt.lcm; } catch (e) {} }
    switchTab('drive');
  }, opt);
  return { ctx, p, st };
}

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 단추 자리');
    for (const biz of BIZ) for (const who of ['driver', 'helper', 'admin', 'demo']) for (const w of [360, 390]) {
      const o = { biz, w, mode: who === 'admin' || who === 'demo' ? 'admin' : 'driver', helper: who === 'helper', org: who === 'demo' ? '_demo' : undefined };
      const X = await openPage(b, o);
      const r = await X.p.evaluate(() => {
        const btn = document.getElementById('acc-btn'), row = document.getElementById('day-tabs'), act = row.querySelector('.day-tab.active');
        const br = btn.getBoundingClientRect(), rr = row.getBoundingClientRect(), ar = act ? act.getBoundingClientRect() : null;
        const over = [...row.querySelectorAll('.day-tab')].some((t) => { const q = t.getBoundingClientRect(); return q.right > br.left + 0.5 && q.left < br.right && q.width > 0 && q.right <= rr.right + 0.5 && q.left >= rr.left - 0.5; });
        return [getComputedStyle(btn).display !== 'none', Math.round(br.height) >= 40, br.right <= window.innerWidth + 0.5, rr.right <= br.left + 0.5, !ar || (ar.left >= rr.left - 1 && ar.right <= rr.right + 1), document.documentElement.scrollWidth <= window.innerWidth, btn.getAttribute('aria-label')].join(' ');
      });
      ck((w === 360 && who === 'driver' ? '★ ' : '  ') + biz + ' ' + who + ' ' + w + ' — 보임·40px·화면 안·탭과 안 겹침·오늘 탭 보임·넘침 0', r, 'true true true true true true 사고 났어요');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { biz: 'academy' });
      const r = await X.p.evaluate(() => { switchTab('member'); const a = getComputedStyle(document.getElementById('acc-btn')).display; switchTab('drive'); const c = getComputedStyle(document.getElementById('acc-btn')).display; return a + ' ' + c; });
      ck('  다른 탭에서는 숨김 · 운행 화면에서 다시 보임', r, 'none block');
      await X.ctx.close();
    }

    console.log('\n════ ② 사고 화면 · 여는 주소');
    {
      const X = await openPage(b, { biz: 'academy', car: { insName: '○○화재', insTel: '1588-0100' }, org2: { accName: '김실장', accTel: '010-7777-8888' } });
      const r = await X.p.evaluate(async () => { accOpen(); await new Promise((r) => setTimeout(r, 100)); const m = document.getElementById('acc-modal'); return { txt: m.innerText, hrefs: ['acc-119', 'acc-112', 'acc-ins', 'acc-ex'].map((id) => document.getElementById(id).getAttribute('href')).join(' '), back: (window.BACK_PANEL_IDS || []).indexOf('acc-modal') >= 0 }; });
      ck('★ 여는 주소 — 119·112·보험사·도로공사', r.hrefs, 'tel:119 tel:112 tel:15880100 tel:15882504');
      ck('  노란 띠 · 큰 단추 글 · 도로공사 안내 · 문자 안내 · 갓길', ['먼저 몸부터 피하세요. 비상등을 켜고 도로 밖에서 전화하세요.', '119 · 다친 사람·불', '112 · 경찰 신고', '내 보험사 · ○○화재 사고 접수', '한국도로공사 · 1588-2504', '고속도로에서 차가 멈췄을 때 가까운 안전한 곳까지 무료로 견인해 줘요. 큰 화물차는 안 될 수 있고, 민자 고속도로는 번호가 달라요.', '사고 담당에게 위치 문자 보내기 (김실장)', '내 폰의 문자창이 열려요. 확인하고 보내세요.', '고속도로에서는 갓길 표지판의 숫자도 함께 불러 주세요.'].every((t) => r.txt.indexOf(t) >= 0), true);
      ck('  92-Q 만 — 「사진 찍고 기록 남기기」 단추 0 · 뒤로가기 목록에 있음', [/사진 찍고 기록/.test(r.txt), r.back].join(' '), 'false true');
      sample = r.txt;
      await X.ctx.close();
      for (const mode of ['admin', 'driver']) {
        const Y = await openPage(b, { biz: 'logistics', mode });
        const t = await Y.p.evaluate(() => { accOpen(); return document.getElementById('acc-modal').innerText; });
        ck('  보험사·사고 담당 없음 — ' + mode, [/내 보험사 · 번호가 없어요/.test(t), mode === 'admin' ? /번호 넣기/.test(t) : /관리자에게 물어보세요/.test(t), mode === 'admin' ? /사고 담당 번호가 없어요 번호 넣기/.test(t.replace(/\s+/g, ' ')) : /받는 분을 직접 고르세요/.test(t), /지금 탄/.test(t)].join(' '), 'true true true false');
        await Y.ctx.close();
      }
    }

    console.log('\n════ ③ 위치');
    for (const [geo, want] of [['ok', 'ok'], ['deny', 'fail'], ['none', 'fail']]) {
      const X = await openPage(b, { biz: 'academy', geo });
      const r = await X.p.evaluate(async () => { accOpen(); await new Promise((r) => setTimeout(r, 150)); return _accPosSt + ' ' + document.getElementById('acc-pos-st').textContent.trim().slice(0, 24); });
      ck('  ' + geo + ' → ' + want, r.split(' ')[0], want);
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { biz: 'academy', geo: 'hang' });
      await X.p.clock.install();
      const r = await X.p.evaluate(async () => { accOpen(); const a = _accPosSt; return a; });
      await X.p.clock.runFor(8100);
      const r2 = await X.p.evaluate(() => _accPosSt);
      ck('  8초 넘김 → 받는 중 → 못 받음(단추는 안 막힘)', r + ' → ' + r2 + ' ' + await X.p.evaluate(() => { accSms(); return /위치: 지금 못 받았어요/.test(decodeURIComponent(window.__opened.slice(-1)[0] || '')); }), 'wait → fail true');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { biz: 'academy', mode: 'admin' });
      const r = await X.p.evaluate(async () => { accOpen(); await new Promise((r) => setTimeout(r, 150)); return _accPosSt + ' ' + window.__geoCalls; });
      ck('  관리자 기기(혼자 하는 차주) — 이 폰 GPS 를 받음', r, 'ok 1');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { biz: 'academy', org: 'academy_test', lcm: 'off' });
      const r = await X.p.evaluate(async () => { accOpen(); await new Promise((r) => setTimeout(r, 150)); const a = window.__geoCalls + ' ' + !!document.getElementById('acc-pos-get'); document.getElementById('acc-pos-get').click(); await new Promise((r) => setTimeout(r, 150)); return a + ' → ' + window.__geoCalls + ' ' + _accPosSt; });
      ck('★ 동의 철회 기사 — 열 때 안 받고 「내 위치 받기」 누를 때만', r, '0 true → 1 ok');
      const r2 = await X.p.evaluate(async () => { accClose(); return JSON.stringify([_accPos, _accPosSt, !!document.getElementById('acc-modal')]); });
      ck('  닫으면 위치 메모리 비움', r2, '[null,"",false]');
      const leak = X.st.reqs.filter((u) => /37\.12|127\.65/.test(u));
      ck('★ 좌표가 실린 요청 0(우리 서버·다른 회사)', leak.length, 0);
      await X.ctx.close();
    }

    console.log('\n════ ④ 문자 글 · 둘러보기');
    {
      const X = await openPage(b, { biz: 'academy', org2: { accName: '김실장', accTel: '010-7777-8888' } });
      await X.p.clock.install({ time: new Date('2026-12-26T09:42:00+09:00') });
      const r = await X.p.evaluate(async () => { accOpen(); await new Promise((r) => setTimeout(r, 150)); accSms(); return window.__opened.slice(-1)[0]; });
      const body = decodeURIComponent(r.split('?body=')[1] || '');
      ck('★ 받는 번호 · 문자 글(그림 글자 없음)', r.split('?')[0] + ' | ' + body.replace(/\n/g, ' / '), 'sms:01077778888 | [행복학원] 사고가 났어요 / 차량: 1호차 12가3456 / 기사: 김기사 010-9000-0001 / 시각: 12/26 09:42 / 위치: https://map.kakao.com/link/map/37.123456,127.654321');
      const m = await X.p.evaluate(() => { accMap(); return window.__opened.slice(-1)[0]; });
      ck('  지도에서 내 위치 보기 = 같은 지도 주소', m, 'https://map.kakao.com/link/map/37.123456,127.654321');
      await X.ctx.close();
      const Y = await openPage(b, { biz: 'logistics', car: { plate: '', phone: '' } });
      const r2 = await Y.p.evaluate(async () => { orgSettings.name = ''; accOpen(); await new Promise((r) => setTimeout(r, 150)); accSms(); return window.__opened.slice(-1)[0]; });
      ck('  빈 칸은 줄째 뺌 · 사고 담당 없음 = 받는 번호 없이', decodeURIComponent(r2).replace(/\n/g, ' / ').replace(/시각: \d+\/\d+ [\d:]+ /, '시각: … '), 'sms:?body=사고가 났어요 / 차량: 1호차 / 기사: 김기사 / 시각: … / 위치: https://map.kakao.com/link/map/37.123456,127.654321');
      await Y.ctx.close();
      const Z = await openPage(b, { biz: 'academy', mode: 'admin', org: '_demo' });
      const r3 = await Z.p.evaluate(() => { accOpen(); const ev = { prevented: false, preventDefault() { this.prevented = true; } }; const back = accCall(ev); accSms(); return [back, ev.prevented, window.__opened.length, window.__toasts.slice(-1)[0]].join(' | '); });
      ck('★ 둘러보기 — 전화·문자 안 열림 · 안내', r3, 'false | true | 0 | 둘러보기에서는 전화가 걸리지 않아요');
      await Z.ctx.close();
    }

    console.log('\n════ ⑤ 명단(학원·공공 · 기록으로 센 값)');
    {
      const run = async (leg, setup) => { const X = await openPage(b, { biz: 'academy', leg }); const r = await X.p.evaluate(setup); await X.ctx.close(); return r; };
      let r = await run('pickup', () => { const o = {}; o[1] = todayStr() + ' 08:10'; localStorage.setItem(pickAtKey(), JSON.stringify(o)); members[0].on = false; const R = accRiders(); return R.n + ' ' + R.names.join(','); });
      ck('★ 등원 도중(1명 픽업완료) — 탄 사람 = 픽업완료한 사람', r, '1 학생1');
      r = await run('dropoff', () => { const R = accRiders(); return R.n + ' ' + R.names.join(','); });
      ck('★ 하원 도중(아무도 안 내림) — 3명 · 이름', r, '3 학생1,학생2,학생3');
      r = await run('dropoff', () => { const k = 'tkd_dropoff_done_' + getFbOrgId(); const o = {}; members.forEach((m) => { o[m.id] = todayStr(); }); localStorage.setItem(k, JSON.stringify(o)); const R = accRiders(); accOpen(); return R.n + ' ' + /차 안 인원을 직접 세어 119에 알려 주세요/.test(document.getElementById('acc-riders').innerText); });
      ck('  다 내린 뒤 — 0명 · 숫자 없이 「차 안 인원을 직접 세어…」', r, '0 true');
      r = await run('dropoff', () => { currentDay = DAYS[(DAYS.indexOf(todayDay()) + 1) % 7]; const R = accRiders(); accOpen(); return String(R.n) + ' ' + /기록으로는/.test(document.getElementById('acc-riders').innerText); });
      ck('  다른 요일 탭 — 숫자 없음', r, 'null false');
    }

    console.log('\n════ ⑥ 설정·차량 칸');
    {
      const X = await openPage(b, { biz: 'academy', mode: 'admin' });
      const r = await X.p.evaluate(() => {
        orgSettings.tel = '02-111-2222'; currentAdminTab = 'settings'; switchTab('admin'); renderAdminTab('settings');
        const n = document.getElementById('org-accname'), t = document.getElementById('org-acctel');
        n.value = '김실장'; t.value = '01077778888'; t.dispatchEvent(new Event('input', { bubbles: true }));
        const fmt = t.value;
        let saved = null; window.saveOrgSettings = function (o) { saved = JSON.parse(JSON.stringify(o || orgSettings)); };
        try { saveOrgInfo(); } catch (e) {}
        const od = buildOrgDriver(orgSettings);
        cars[0].insName = '○○화재'; cars[0].insTel = '1588-0100';
        const doc = carDataDocFor('car1');
        const doc2 = (() => { const c = Object.assign({}, cars[0]); delete c.insName; delete c.insTel; cars[0] = c; return JSON.stringify(carDataDocFor('car1').car); })();
        return [fmt, orgSettings.accName, orgSettings.accTel, orgSettings.tel, od.accName, od.accTel, doc.car.insName, doc.car.insTel, doc2].join(' | ');
      });
      ck('★ 사고 담당 저장 → 기사 요약 · 전화 하이픈 · 다른 칸(업체 전화) 그대로', r.split(' | ').slice(0, 6).join(' | '), '010-7777-8888 | 김실장 | 010-7777-8888 | 02-111-2222 | 김실장 | 010-7777-8888');
      ck('★ 차량 사본(기사 폰) — 보험사 칸 · 없으면 칸 0(옛 사본 바이트 그대로)', r.split(' | ').slice(6).join(' | '), '○○화재 | 1588-0100 | {"id":"car1","name":"1호차","plate":"12가3456","driver":"김기사","phone":"010-9000-0001"}');
      const c = await X.p.evaluate(() => { currentAdminTab = 'cars'; renderAdminTab('cars'); const d = document.querySelector('details.car-ins'); return d ? d.querySelector('summary').textContent : ''; });
      ck('  차량 카드 접어 둔 칸', c, '🚨 보험사 · 사고 접수 전화 (비어 있음)');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); } catch (e) {} if (sample) fs.writeFileSync(require('os').tmpdir() + '/run92q_screen.txt', sample); }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 전화·문자 단추는 누르지 않고 주소 글자만 — 119·112·1588-2504·실제 번호 0 · 바깥 요청 차단');
  process.exit(fail ? 1 : 0);
})();
let sample = '';
