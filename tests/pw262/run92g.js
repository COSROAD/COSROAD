/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-G(v424) — 연락처가 없어도 「완료」는 되게 (크롬 · 바깥 요청 모두 가짜 · 실제 카카오·문자·티맵 0)
   4업종(학원·공공 = 하원 🏠 하차완료 · 물류·택배 = 🚚 납품·배송완료) × 첫 곳 연락처(있음 / 비상연락처만 / 없음)
   ① 단추 보임 · 누르면 완료 · 남은 수 줄고 완료 수 늚 · 다음 곳이 1번
   ② 완료 알림 요청 — 있음 1 · 비상연락처만 1(그 번호) · 없음 0 · 문자앱 열기 0 · 없음 안내 「알림은 안 갔어요」
   ③ 다음 곳 출발 알림(차례 기록 있음) — 연락처 없는 곳을 완료해도 종전처럼 1번
   ④ 완료 취소 → 다시 완료 = 알림 다시 안 감
   ⑤ 학원·공공: 하원 띠·운행 끝내기·대시보드 셈(dropPendingToday)에 연락처 없는 아이 포함 · 완료하면 빠짐 · 대시보드 확인 글
   ⑥ 대조 61d0468 — 연락처 없음 = 단추 없음 / 있음 = 완료 알림 요청 본문 바이트 같음 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 150) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92G_OLD || '61d0468';
const ORG = [37.4205124958959, 126.6788953669];
const BIZ = ['academy', 'public', 'logistics', 'delivery'];
const fileNew = COS_ROOT + '/_run92g_new.html', fileOld = COS_ROOT + '/_run92g_old.html';
/* ★ 회차 기록 — 새 쪽도 이 회차 커밋(v424)에 고정(뒷 회차 95-E 가 도착지 줄을 일부러 바꿔 「운행 화면 글 바이트」가 거짓으로 깨졌다 · CLAUDE.md 검사 묶음 규칙) · 지금 판으로 재려면 COS_RUN92G_NEW=worktree */
const NEW_REF = process.env.COS_RUN92G_NEW || require('../thisref.js').thisRef(424) || '';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? cp.execSync('git -C ' + COS_ROOT + ' show ' + NEW_REF + ':index.html', { maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, biz, contact, mode) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { reqs: [], errs: [], smsOpen: 0 };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/**', (r) => {
    const u = r.request().url(); let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    st.reqs.push({ api: u.split('/api/')[1].split('?')[0], q, raw: r.request().postData() || '' });
    let body = { ok: true, code: 0 };
    if (/send-alimtalk/.test(u) && q.mode === 'depart') body = { ok: true, sent: (q.ids || []).length, live: 0 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof sendDropoffDone === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ biz, contact, ORG, mode }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    const lg = biz === 'logistics' || biz === 'delivery';
    window.dlvPhotoOn = function () { return false; };   /* ★ 95-A: 이 묶음은 사진 끔(종전 완료 길) — 사진 켬 길은 run95a */ window._userBizType = biz; window._firstSyncOk = true;
    window.invMissMuted = () => true;   /* ★ 92-T: 택배 「송장번호가 없어요」 확인 창 = 「오늘은 다시 묻지 않기」 켬과 같게(이 묶음은 종전 완료 흐름을 잰다) */
    if (mode === 'driver') { window._driverOrg = biz + '_t92g'; window._isDriverAcct = true; window._driverCarId = 'car1'; window._auth = { currentUser: { uid: 'drv_x', isAnonymous: false, getIdToken: async () => 'DRV' } }; }
    else window._userOrgId = biz + '_t92g';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, destLat: ORG[0], destLon: ORG[1], destName: '학원', name: '시험' });
    if (lg) LIVE_APP_ON = true;   /* 물류·택배 다음 곳 출발 알림은 위치 켜진 업체만(90-M) */
    currentMode = mode; currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = lg ? 'pickup' : 'dropoff';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = lg ? [] : [{ id: 'c1', name: '1코스', depart: '15:00' }];
    const D = todayDay();
    const ph = contact === 'phone' ? { phone: '010-1111-0001' } : contact === 'phone2' ? { phone2: '010-2222-0001' } : {};
    members = [['가', 37.4561, 126.7021], ['나', 37.4312, 126.6598], ['다', 37.4012, 126.7333]].map((s, i) => Object.assign({ id: i + 1, name: s[0], days: [D], courseId: lg ? '' : 'c1', carId: 'car1', on: true, offOn: true, location: 'L', lat: s[1], lon: s[2] }, i === 0 ? ph : { phone: '010-1111-000' + (i + 1) }));
    const g = getFbOrgId(); localStorage.setItem('tkd_members__' + g, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + g, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + g, JSON.stringify(courses));
    /* 오늘 차례 기록 — 첫 곳(가)은 이미 받음 */
    const slot = String(currentCarId) + '|' + routeLegKey(), all = {}; all[slot] = { day: todayStr(), ord: ['1', '2', '3'], sent: ['1'] }; localStorage.setItem(departChainKey(), JSON.stringify(all));
    window.alert = () => {}; window.saveCarState = () => Promise.resolve(true);
    window.__toasts = []; const _st = window.showToast; window.showToast = function (m, o) { window.__toasts.push(String(m)); try { return _st(m, o); } catch (e) {} };
    window.__smsOpen = 0; const _wo = window.open; window.open = function (u) { if (/^sms:/.test(String(u))) window.__smsOpen++; return null; };
    window.tmapNavigate = function () {}; window.tmapAfterDone = function () {};
    switchTab('drive');
  }, { biz, contact, ORG, mode: mode || 'driver' });
  return { ctx, p, st };
}
const isLg = (biz) => biz === 'logistics' || biz === 'delivery';
const doneFn = (biz) => isLg(biz) ? 'sendDeliveryDone' : 'sendDropoffDone';
const cardBtn = (p, biz) => p.evaluate((fn) => { const c = [...document.querySelectorAll('#app-content [onclick*="' + fn + '(1)"]')]; return c.length; }, doneFn(biz));
const remaining = (p) => p.evaluate(() => { const ids = getActiveStudents().map((s) => String(s.id)).filter((id) => !isStopCompleted(Number(id))); return ids.join(','); });
const doneCount = (p, biz) => p.evaluate((lg) => (lg ? ['1', '2', '3'].filter((id) => isDeliveryDoneToday(Number(id))) : ['1', '2', '3'].filter((id) => isDropoffDoneToday(Number(id)))).length, isLg(biz));

(async () => {
  const b = await chromium.launch();
  try {
    for (const biz of BIZ) {
      console.log('════ ' + biz);
      for (const contact of ['phone', 'phone2', 'none']) {
        const N = await openPage(b, fileNew, biz, contact);
        const btn = await cardBtn(N.p, biz);
        const r0 = await remaining(N.p);
        ck('★ ' + contact + ' — 첫 곳 완료 단추 보임 · 남은 1,2,3', btn + ' ' + r0, (btn >= 1 ? btn : 1) + ' 1,2,3');
        N.st.reqs.length = 0;
        await N.p.evaluate((fn) => window[fn](1), doneFn(biz));
        await N.p.waitForTimeout(600);
        const after = await N.p.evaluate(() => ({ toast: (window.__toasts || []).filter((t) => /완료|발송/.test(t))[0] || '', sms: window.__smsOpen }));
        const done = await doneCount(N.p, biz), r1 = await remaining(N.p);
        ck('  ' + contact + ' — 완료 기록 · 남은 2,3(다음 곳이 1번) · 완료 1', [done, r1].join(' '), '1 2,3');
        const notify = N.st.reqs.filter((x) => x.api === 'send-alimtalk' && x.q.mode !== 'depart');
        const recv = notify.map((x) => x.q.receiver).join(',');
        const want = contact === 'phone' ? '1 010-1111-0001' : contact === 'phone2' ? '1 010-2222-0001' : '0 ';
        ck('★ ' + contact + ' — 완료 알림 요청 수 · 받는 번호', notify.length + ' ' + recv, want);
        ck('  ' + contact + ' — 문자앱 열기 0', after.sms, 0);
        if (contact === 'none') ck('★ none — 안내 글 「연락처가 없어 알림은 안 갔어요」 · 「알림톡 발송!」 아님', [/연락처가 없어 알림은 안 갔어요/.test(after.toast), /알림톡 발송/.test(after.toast)].join(' '), 'true false');
        const dep = N.st.reqs.filter((x) => x.api === 'send-alimtalk' && x.q.mode === 'depart');
        ck('★ ' + contact + ' — 다음 곳(나) 출발 알림 1번', dep.length + ' ' + (dep[0] ? JSON.stringify(dep[0].q.ids) : ''), '1 ["2"]');
        /* ④ 완료 취소 → 다시 완료 */
        N.st.reqs.length = 0;
        await N.p.evaluate((lg) => { doneUndo(1, lg ? 'deliv' : 'drop'); }, isLg(biz));
        const undone = await doneCount(N.p, biz);
        await N.p.evaluate((fn) => window[fn](1), doneFn(biz)); await N.p.waitForTimeout(400);
        const again = N.st.reqs.filter((x) => x.api === 'send-alimtalk').length;
        ck('  ' + contact + ' — 완료 취소(0) → 다시 완료(1) · 알림·출발 알림 다시 0', [undone, await doneCount(N.p, biz), again].join(' '), '0 1 0');
        ck('  ' + contact + ' 페이지 오류 0', N.st.errs.join(' | '), '');
        await N.ctx.close();
      }
      if (!isLg(biz)) {
        const N = await openPage(b, fileNew, biz, 'none');
        const pend0 = await N.p.evaluate(() => dropPendingToday('car1').map((m) => String(m.id)).join(','));
        ck('★ 하원 띠·끝내기·대시보드 셈 — 연락처 없는 아이(1) 포함', pend0, '1,2,3');
        await N.p.evaluate(() => sendDropoffDone(1)); await N.p.waitForTimeout(300);
        ck('  완료하면 빠짐', await N.p.evaluate(() => dropPendingToday('car1').map((m) => String(m.id)).join(',')), '2,3');
        await N.ctx.close();
        const A = await openPage(b, fileNew, biz, 'none', 'admin');
        const msg = await A.p.evaluate(() => { let t = ''; const o = window.showConfirmModal; window.showConfirmModal = function (fn, m) { t = m; }; dashDropDone(1); window.showConfirmModal = o; return t; });
        ck('  대시보드 확인 글 — 연락처 없음', msg, '가 하차완료로 기록할까요? (연락처가 없어 알림은 안 가요)');
        await A.ctx.close();
      }
      /* ⑥ 대조 */
      {
        const O = await openPage(b, fileOld, biz, 'none');
        ck('★ 대조 ' + OLD + ' — 연락처 없음 = 완료 단추 없음', await cardBtn(O.p, biz), 0);
        await O.ctx.close();
        const N = await openPage(b, fileNew, biz, 'phone'), O2 = await openPage(b, fileOld, biz, 'phone');
        for (const X of [N, O2]) { X.st.reqs.length = 0; await X.p.evaluate((fn) => window[fn](1), doneFn(biz)); await X.p.waitForTimeout(600); }
        const pick = (st) => st.reqs.filter((x) => x.api === 'send-alimtalk' && x.q.mode !== 'depart').map((x) => x.raw).join('\n');
        ck('  있음 — 완료 알림 요청 수·본문 바이트 = ' + OLD, [pick(N.st) === pick(O2.st), pick(N.st).length > 0].join(' '), 'true true');
        const cardHtml = async (X) => X.p.evaluate(() => { renderDrive(); return document.getElementById('app-content').innerHTML.replace(/\s+/g, ' '); });
        await N.ctx.close(); await O2.ctx.close();
        const N2 = await openPage(b, fileNew, biz, 'phone'), O3 = await openPage(b, fileOld, biz, 'phone');
        const _t92 = (h) => h.replace(/ ?<span class="dlv-(late|noinv)"[^>]*>[^<]*<\/span>/g, '').split('📍 배송 순서').join('📍 납품 순서').split('배송 관리 —').join('납품 관리 —');   /* ★ 92-T: 택배 글(배송 순서·관리 · ⏰·송장번호 없음)만 옛 꼴로 */
        ck('  있음 — 운행 화면 글 바이트 = ' + OLD, _t92(await cardHtml(N2)) === (await cardHtml(O3)), true);
        await N2.ctx.close(); await O3.ctx.close();
      }
    }
  } finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('────────────────────────────────────────');
  console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
