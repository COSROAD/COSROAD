/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-E(v422) — 크롬(Pixel 7 흉내 · 390) · 바깥 요청 모두 가짜(실제 api 0)
   ① 운행 화면 당김 끄기 — 앱 다리 흉내 + MainActivity 받침(SHIM)을 페이지가 뜬 뒤 심음(onPageFinished 와 같은 차례) · 진짜 switchTab(.active 꼴)
      운행 탭: 아래 단추 줄·요일 탭·목록 맨 위·머리띠 어디서 눌러도 마지막 값 true · 다른 탭 맨 위 = false(종전) · 탭 오가기 · 입력창 = true(종전)
      크롬 overscroll-behavior-y: 운행 contain · 다른 탭 '' · 목록 스크롤 그대로 · 대조 af47828 판 = 아래 단추 줄 false
   ② 차량관리 경로 차종 — 4업종: 1톤/2.5톤/5톤 고름 → 다섯 칸 안 보임 · 값 = 표준 · 저장 막힘 0 · 직접 고치기·되돌리기 · 고쳐 둔 차 값 유지 ·
      빈 칸 저장 = 표준 · 범위 밖 막힘 + 펼침 · 「차종」 글 칸 1톤 → 맞춤 / 11톤·1.5톤·포터 → 그대로 / 이미 고른 값 유지 · 캡처(접힘·펼침) */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process'), path = require('path');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 150) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92E_OLD || 'af47828';
const SHOTS = process.env.COS_SHOT_DIR || '';
const ORG = [37.4205124958959, 126.6788953669];
const BIZ = ['academy', 'public', 'logistics', 'delivery'];
const fileNew = COS_ROOT + '/_run92e_new.html', fileOld = COS_ROOT + '/_run92e_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));
const kt = fs.readFileSync(COS_ROOT + '/android/app/src/main/java/com/cosroad/app/MainActivity.kt', 'utf8').replace(/\r\n/g, '\n');
const SHIM = kt.slice(kt.indexOf('val SHIM = """') + 14, kt.indexOf('""".trimIndent()'));

async function openPage(b, file, biz, mode) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await p.addInitScript(() => { window.__up = []; window.CosroadNative = { setScrollUp: (u) => window.__up.push(u), saveFile() {}, print() {}, share() {} }; });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof switchTab === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, ORG, mode }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    const lg = biz === 'logistics' || biz === 'delivery';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92e';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: ORG[0], destLon: ORG[1], destName: '프리존', name: '시험' });
    currentMode = mode; currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001', model: '' }, { id: 'car2', name: '2호차', driver: '이', phone: '010-9000-0002', model: '', routeVeh: { k: 't1', w: 180, h: 230, load: 1000, total: 2885, len: 518 } }];
    courses = lg ? [] : [{ id: 'c1', name: '1코스', depart: '09:00' }];
    const D = todayDay();
    members = Array.from({ length: 14 }, (_, i) => ({ id: i + 1, name: '곳' + (i + 1), days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-00' + String(i + 1).padStart(2, '0'), on: true, offOn: true, location: 'L', lat: 37.40 + i / 500, lon: 126.66 + i / 500 }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    window.alert = (m) => { window.__alert = String(m); }; window.saveCarState = () => Promise.resolve(true);
    window.__toasts = []; const _st = window.showToast; window.showToast = function (m, o2) { window.__toasts.push(String(m)); try { return _st(m, o2); } catch (e) {} };
  }, { biz, ORG, mode });
  await p.evaluate((shim) => { (0, eval)(shim); }, SHIM);   /* onPageFinished 뒤에 심김과 같은 차례 */
  return { ctx, p, st };
}
const touchAt = (p, sel) => p.evaluate((sel) => {
  const el = typeof sel === 'string' ? document.querySelector(sel) : null; if (!el) return 'NOEL';
  const t = new Touch({ identifier: 1, target: el, clientX: 10, clientY: 10 });
  el.dispatchEvent(new TouchEvent('touchstart', { touches: [t], targetTouches: [t], changedTouches: [t], bubbles: true, cancelable: true }));
  el.dispatchEvent(new TouchEvent('touchend', { touches: [], targetTouches: [], changedTouches: [t], bubbles: true, cancelable: true }));
  return window.__up[window.__up.length - 1];
}, sel);

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 운행 화면 당김 끄기');
    for (const biz of BIZ) {
      const N = await openPage(b, fileNew, biz, 'driver');
      await N.p.evaluate(() => switchTab('drive'));
      await N.p.waitForTimeout(150);
      const lay = await N.p.evaluate(() => ({ act: document.getElementById('drive-screen').classList.contains('active'), ac: getComputedStyle(document.getElementById('app-content')).overflowY, ob: document.documentElement.style.overscrollBehaviorY }));
      ck('  ' + biz + ' 운행 = .active 꼴 · #app-content 스크롤 · overscroll contain', [lay.act, lay.ac, lay.ob].join(' '), 'true auto contain');
      const at = [];
      for (const sel of ['#optimize-btn', '#bottom-action', '#day-tabs', '#app-content .card, #app-content > *', '#main-header']) at.push(await touchAt(N.p, sel));
      ck('★ ' + biz + ' 운행 — 단추 줄·요일 탭·목록 맨 위·머리띠 어디서든 마지막 값 true', at.join(','), 'true,true,true,true,true');
      const sc = await N.p.evaluate(() => { const ac = document.getElementById('app-content'); const fl = document.createElement('div'); fl.style.height = '3000px'; ac.appendChild(fl); ac.scrollTop = 200; const v = ac.scrollTop; fl.remove(); return v; });
      ck('  ' + biz + ' 목록 스크롤 그대로(scrollTop 움직임)', sc > 0, true);
      await N.p.evaluate(() => { document.getElementById('app-content').scrollTop = 0; switchTab('member'); });
      const leave = await N.p.evaluate(() => ({ last: window.__up[window.__up.length - 1], ob: document.documentElement.style.overscrollBehaviorY }));
      ck('  ' + biz + ' 다른 탭으로 — 다리 false · overscroll 되돌림', [leave.last, leave.ob].join('|'), 'false|');
      ck('★ ' + biz + ' 다른 탭 맨 위 누름 = false(당기면 새로고침 · 종전)', await touchAt(N.p, '#member-screen'), false);
      const inp = await N.p.evaluate(() => { const i = document.createElement('input'); i.id = '__i92e'; document.getElementById('member-screen').appendChild(i); return 1; });
      ck('  ' + biz + ' 다른 탭 입력창 = true(91-Q 종전)', inp && await touchAt(N.p, '#__i92e'), true);
      await N.p.evaluate(() => switchTab('drive'));
      ck('  ' + biz + ' 다시 운행 — 들어오자마자 true', await N.p.evaluate(() => window.__up[window.__up.length - 1]), true);
      ck('  ' + biz + ' 페이지 오류 0', N.st.errs.join(' | '), '');
      await N.ctx.close();
    }
    {
      const O = await openPage(b, fileOld, 'logistics', 'driver');
      await O.p.evaluate(() => switchTab('drive'));
      ck('★ 대조 ' + OLD + ' — 아래 단추 줄 누름 = false(당기면 새로고침)', await touchAt(O.p, '#optimize-btn'), false);
      await O.ctx.close();
    }

    console.log('\n════ ② 차량관리 경로 차종');
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    for (const biz of BIZ) {
      const N = await openPage(b, fileNew, biz, 'admin');
      await N.p.evaluate(() => { currentAdminTab = 'cars'; currentCarTab = 0; switchTab('admin'); renderAdminTab('cars'); });
      for (const [k, lbl] of [['t1', '1톤'], ['t25', '2.5톤'], ['t5', '5톤']]) {
        const r = await N.p.evaluate((k) => { currentCarTab = 0; setCarVeh(0, k); const v = cars[0].routeVeh, d = ROUTE_VEH[k].truck;
          return { dims: document.querySelectorAll('.veh-dims').length, line: (document.querySelector('.veh-std-line') || {}).textContent || '', std: Object.keys(d).every((f) => v[f] === d[f]), bad: carVehBad(), note: /총중량은 추정값이에요/.test(document.getElementById('admin-content').textContent) }; }, k);
        ck('★ ' + biz + ' ' + lbl + ' — 다섯 칸 안 보임 · 한 줄 · 값 = 표준 · 저장 막힘 0', [r.dims, r.line, r.std, String(r.bad)].join(' | '), '0 | ✅ ' + lbl + ' 화물 표준 크기로 맞췄어요 — 따로 넣을 것 없어요 | true | null');
        ck('  ' + biz + ' ' + lbl + ' 총중량 추정 안내 한 줄', r.note, k !== 't1');
      }
      await N.p.evaluate(() => { currentCarTab = 0; setCarVeh(0, 't1'); });
      if (SHOTS) { await N.p.evaluate(() => { document.querySelectorAll('[data-shot92e]').forEach((x) => x.removeAttribute('data-shot92e')); const l = document.querySelector('.veh-std-line'); if (l) l.parentElement.setAttribute('data-shot92e', '1'); }); const _e = await N.p.$('[data-shot92e]'); if (_e) await _e.screenshot({ path: path.join(SHOTS, biz + '_390_접힘.png') }); }
      let r = await N.p.evaluate(() => { vehEditToggle(0); return document.querySelectorAll('.veh-dims input').length; });
      ck('  ' + biz + ' 「직접 고치기 ▾」 → 다섯 칸 열림', r, 5);
      if (SHOTS) { await N.p.evaluate(() => { document.querySelectorAll('[data-shot92e]').forEach((x) => x.removeAttribute('data-shot92e')); const l = document.querySelector('.veh-std-line'); if (l) l.parentElement.setAttribute('data-shot92e', '1'); }); const _e = await N.p.$('[data-shot92e]'); if (_e) await _e.screenshot({ path: path.join(SHOTS, biz + '_390_펼침.png') }); }
      r = await N.p.evaluate(() => { const el = document.querySelectorAll('.veh-dims input')[0]; el.value = '180'; el.dispatchEvent(new Event('input', { bubbles: true })); vehEditToggle(0); return { w: cars[0].routeVeh.w, line: document.querySelector('.veh-std-line').textContent, reset: !!document.querySelector('.veh-reset-btn') }; });
      ck('  ' + biz + ' 고친 값 유지 · 「직접 고친 크기로 셈해요」 · 되돌리기 단추', [r.w, r.line, r.reset].join(' | '), '180 | ✏ 직접 고친 크기로 셈해요 | true');
      r = await N.p.evaluate(() => { vehResetStd(0); return { w: cars[0].routeVeh.w, line: document.querySelector('.veh-std-line').textContent }; });
      ck('  ' + biz + ' 「표준값으로 되돌리기」 → 174 · 표준 줄', [r.w, r.line.slice(0, 1)].join(' '), '174 ✅');
      r = await N.p.evaluate(() => { currentCarTab = 1; renderAdminTab('cars'); return { w: cars[1].routeVeh.w, h: cars[1].routeVeh.h, line: (document.querySelector('.veh-std-line') || {}).textContent || '' }; });
      ck('★ ' + biz + ' 이미 고쳐 둔 차(2호차 180·230) — 값 그대로 · 직접 고친 줄', [r.w, r.h, r.line].join(' | '), '180 | 230 | ✏ 직접 고친 크기로 셈해요');
      r = await N.p.evaluate(() => { currentCarTab = 0; cars[0].routeVeh.w = ''; cars[0].routeVeh.len = 0; const bad = carVehBad(); return { bad, w: cars[0].routeVeh.w, len: cars[0].routeVeh.len }; });
      ck('★ ' + biz + ' 빈 칸 저장 = 표준값으로 채움 · 막힘 0', [String(r.bad), r.w, r.len].join(' '), 'null 174 518');
      r = await N.p.evaluate(() => { cars[0].routeVeh.w = 999; delete _vehEditOpen[0]; const bad = carVehBad(); currentCarTab = 0; renderAdminTab('cars'); return { bad: !!bad, msg: bad && bad.msg, open: document.querySelectorAll('.veh-dims input').length }; });
      ck('★ ' + biz + ' 범위 밖(폭 999) — 막힘 + 그 차 다섯 칸 펼침', [r.bad, /100~300/.test(r.msg), r.open].join(' '), 'true true 5');
      r = await N.p.evaluate(() => { cars[0].routeVeh.w = 174; delete cars[0].routeVeh; delete cars[1].routeVeh; const out = {};
        for (const t of ['1톤', '2.5톤 윙바디', '5 톤', '11톤', '1.5톤', '포터2', '25톤', '봉고3 1톤']) { delete cars[0].routeVeh; carModelVeh(0, t); out[t] = cars[0].routeVeh ? cars[0].routeVeh.k : '-'; }
        cars[0].routeVeh = { k: 't25', w: 208, h: 235, load: 2500, total: 6000, len: 621 }; carModelVeh(0, '1톤'); out.keep = cars[0].routeVeh.k;
        out.toast = (window.__toasts || []).filter((x) => /경로 차종을/.test(x))[0] || ''; return out; });
      ck('★ ' + biz + ' 「차종」 글 칸 → 1톤 t1 · 2.5톤 t25 · 5 톤 t5 · 11톤·1.5톤·포터2·25톤 그대로 · 봉고3 1톤 t1', ['1톤', '2.5톤 윙바디', '5 톤', '11톤', '1.5톤', '포터2', '25톤', '봉고3 1톤'].map((t) => r[t]).join(','), 't1,t25,t5,-,-,-,-,t1');
      ck('  ' + biz + ' 이미 고른 값(2.5톤)은 덮지 않음 · 알림 한 줄', [r.keep, r.toast].join(' | '), 't25 | 🛣 경로 차종을 1톤 화물로 맞췄어요');
      const oc = await N.p.evaluate(() => { currentCarTab = 0; renderAdminTab('cars'); const i = [...document.querySelectorAll('#admin-content input')].find((x) => /carModelVeh/.test(x.getAttribute('onchange') || '')); return !!i && !/carModelVeh/.test(i.getAttribute('oninput') || ''); });
      ck('  ' + biz + ' 글 칸은 change 때만(치는 중 0)', oc, true);
      ck('  ' + biz + ' 페이지 오류 0', N.st.errs.join(' | '), '');
      await N.ctx.close();
    }
  } finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('────────────────────────────────────────');
  console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
