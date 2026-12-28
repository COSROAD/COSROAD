/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드95-A(v448) 실제 크롬 — 택배 「배송완료」 = 사진 찍기(보내기는 꺼진 채 · 가짜 카메라 · 가짜 Storage · 실제 발송·업로드 0)
   ⓞ 옛 판(v447) 대조 — 누르면 바로 완료(사진 0)
   ① 누름 → 카메라 · 글 · 사진첩 0 · 찍기 → 다시 찍기 → 이 사진으로 완료 → 완료·알림 한 번·기록 이름 32자·300KB 아래·올림
   ② ✕ = 완료 안 됨 · 카메라 끔 ③ 거절 → 까닭 + 사진 없이 완료(w) ④ 「사진을 못 찍나요?」 ⑤ 같은 분 상자 셋 — 함께 완료(알림 한 번)
   ⑥ 올리기 실패 → 줄·「올리는 중」 → 다시 올림 ⑦ 인터넷 없음 글 ⑧ 5분 되돌리기 뒤 다시 → 사진 다시 · 알림 0 · 옛 사진 지움
   ⑨ 두 번 누름 ⑩ 설정 끔·물류 = 종전 ⑪ 관리자 배송현황 📷 · 보기 ⑫ 차량 기록에 delivPh ⑬ 30일 지움(기록·이력) ⑭ 초기화 지움 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 160) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN95A_OLD || require('../thisref.js').thisRef(447) || '9541289';
const fileNew = COS_ROOT + '/_run95a_new.html', fileOld = COS_ROOT + '/_run95a_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));

async function openPage(b, opt) {
  opt = opt || {};
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { viewport: { width: 360, height: 780 }, deviceScaleFactor: opt.dsf || 1, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  if (!opt.noPerm) await ctx.grantPermissions(['camera']);
  const p = await ctx.newPage(); const st = { errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + (opt.old ? fileOld : fileNew), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof sendDeliveryDone === 'function' && !!window._storageFns, {}, { timeout: 25000 }).catch(() => {});
  await p.evaluate((opt) => {
    const mode = opt.mode || 'driver', biz = opt.biz || 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    window.DLV_PHOTO_ORGS = ['*'];   /* ★ 95-C: 사진 찍기는 시험 업체만 — 이 묶음(업체 delivery_t95a)은 전체로 열어 95-A 동작을 잰다 */
    const org = biz + '_t95a';
    if (mode === 'driver') { window._driverOrg = org; window._isDriverAcct = true; window._driverCarId = 'car1'; } else window._userOrgId = org;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '시험택배' }, opt.org || {});
    currentMode = mode; currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay();
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001' }];
    const t = todayStr(), d = todayDay();
    const M = (id, nm, inv, ph) => ({ id, name: nm, carId: 'car1', location: '주소' + (ph || id), lat: 37.4 + id / 1000, lon: 126.6, phone: '010-1000-00' + String(ph || id).padStart(2, '0'), days: [d], dlv: t, courier: '04', invoice: inv, ordNo: '', on: true });
    members = opt.group ? [M(1, '가', 'A1', 9), M(2, '가', 'B2', 9), M(3, '가', 'C3', 9), M(4, '나', 'D4')] : [M(1, '가', 'A1'), M(2, '나', 'B2')];
    courses = [];
    localStorage.setItem('tkd_members', JSON.stringify(members));
    window.__a = []; window.alert = (m) => window.__a.push(String(m)); window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.confirm = () => true;
    window.saveCarState = async function () { return true; };
    window.__kakao = []; window.sendKakaoAlimtalk = function (m) { window.__kakao.push(m.id + ':' + m.invoice); };
    window.loadAligoSettings = function () {};
    window.tmapAfterDone = function () {}; window.departChainNext = function () {}; window.liveLegOn = function () {};
    /* 가짜 Storage */
    window.__st = {}; window.__upFail = false; window.__del = [];
    window._storage = {};
    window._storageFns = { storageRef: (s, path) => ({ path }),
      uploadString: async (ref, data) => { await new Promise((r) => setTimeout(r, 5)); if (window.__upFail) throw Object.assign(new Error('net'), { code: 'storage/retry-limit-exceeded' }); window.__st[ref.path] = data.length; return { ref }; },
      getDownloadURL: async (ref) => 'https://fs.example/' + ref.path,
      deleteObject: async (ref) => { window.__del.push(ref.path.split('/').pop()); if (!window.__st[ref.path]) throw Object.assign(new Error('nf'), { code: 'storage/object-not-found' }); delete window.__st[ref.path]; } };
    if (opt.gum) { const why = opt.gum; navigator.mediaDevices.getUserMedia = function () { return Promise.reject(Object.assign(new Error(why), { name: why })); }; }
    if (opt.offline) { try { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); } catch (e) {} }
    try { renderDrive(); } catch (e) {}
  }, opt);
  return { ctx, p, st };
}
const camUp = (p) => p.waitForFunction(() => { const v = document.getElementById('dlv-cam-video'); return v && v.videoWidth > 0; }, {}, { timeout: 8000 }).then(() => true).catch(() => false);
const doneOf = (p) => p.evaluate(() => JSON.stringify(loadDeliveryDone()));
const S = (p) => p.evaluate(() => ({ cam: !!document.getElementById('dlv-cam-modal'), kakao: window.__kakao.join(','), done: Object.keys(loadDeliveryDone()).join(','), q: (typeof dlvPhQueue==='function' ? dlvPhQueue().length : 0), rec: (typeof loadDeliveryPh==='function' ? JSON.stringify(loadDeliveryPh()) : '{}') }));

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    console.log('════ ⓞ 옛 판(' + OLD_REF + ')');
    {
      const X = await openPage(b, { old: true });
      await X.p.evaluate(() => sendDeliveryDone(1, true));
      const r = await S(X.p);
      ck('  (재현) 옛 판 — 누르면 바로 완료 · 카메라 0 · 알림 1', [r.cam, r.done, r.kakao].join(' '), 'false 1 1:A1');
      await X.ctx.close();
    }

    console.log('\n════ ① 찍기 → 다시 찍기 → 이 사진으로 완료');
    {
      const X = await openPage(b, { dsf: 2 });
      await X.p.evaluate(() => sendDeliveryDone(1, true));
      const up = await camUp(X.p);
      const r0 = await X.p.evaluate(() => ({ note: (document.getElementById('dlv-cam-note') || {}).textContent, file: document.querySelectorAll('#dlv-cam-modal input[type=file]').length, done: Object.keys(loadDeliveryDone()).length,
        audio: (function () { const v = document.getElementById('dlv-cam-video'); return v && v.srcObject ? v.srcObject.getAudioTracks().length : -1; })(), help: !!document.getElementById('dlv-cam-help'), skipHidden: document.getElementById('dlv-cam-skip').style.display === 'none' }));
      ck('★ 누르면 카메라(영상 옴) · 글 · 사진첩 0 · 소리 0 · 아직 완료 아님 · 「사진 없이」는 접힘', [up, r0.note, r0.file, r0.audio, r0.done, r0.help, r0.skipHidden].join(' | '), 'true | 물건과 놓은 자리만 — 얼굴·현관 비밀번호가 안 나오게 | 0 | 0 | 0 | true | true');
      await X.p.screenshot({ path: __dirname + '/_shot95a.png' });
      await X.p.evaluate(() => dlvCamShot()); await X.p.waitForTimeout(100);
      const r1 = await X.p.evaluate(() => ({ prev: document.getElementById('dlv-cam-prev').style.display !== 'none', after: document.getElementById('dlv-cam-after').style.display, bytes: dlvDataBytes(_dlvCam.shot) }));
      ck('★ 찍음 → 미리보기 · 「다시 찍기 · 이 사진으로 완료」 · 300KB 아래', [r1.prev, r1.after, r1.bytes > 0 && r1.bytes <= 300 * 1024].join(' '), 'true flex true');
      await X.p.screenshot({ path: __dirname + '/_shot95a_2.png' });
      await X.p.evaluate(() => dlvCamRetake());
      const r2 = await X.p.evaluate(() => [document.getElementById('dlv-cam-prev').style.display, document.getElementById('dlv-cam-bar').style.display, Object.keys(loadDeliveryDone()).length].join(' '));
      ck('★ 다시 찍기 → 셔터로 돌아감 · 완료 아님', r2, 'none flex 0');
      await X.p.evaluate(() => dlvCamShot()); await X.p.waitForTimeout(50);
      await X.p.evaluate(() => dlvCamUse()); await X.p.waitForTimeout(300);
      const r3 = await S(X.p);
      const rec = JSON.parse(r3.rec), key = Object.keys(rec)[0], v = rec[key] || {};
      ck('★ 완료 · 알림 한 번 · 카메라 닫힘 · 줄 비움(올림)', [r3.cam, r3.done, r3.kakao, r3.q].join(' '), 'false 1 1:A1 0');
      ck('★ 기록 「1|오늘」 · 이름 dlv_32자 · 주소 · 차고 Storage 에 그 이름', [key === '1|' + (await X.p.evaluate(() => todayStr())), /^dlv_[0-9a-f]{32}\.jpg$/.test(v.n), v.u === 'https://fs.example/orgs/delivery_t95a/drivelog-photos/' + v.n, await X.p.evaluate((n) => !!window.__st['orgs/delivery_t95a/drivelog-photos/' + n], v.n)].join(' '), 'true true true true');
      const tr = await X.p.evaluate(() => { const ds = driverCarStateLocal ? driverCarStateLocal('car1') : null; return ds ? JSON.stringify(Object.keys(ds.delivPh || {})) : '-'; });
      ck('★ 차량 기록(기사 사본)에 delivPh 칸', tr, JSON.stringify([key]));
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ② ✕ · ③ 거절 · ④ 못 찍나요');
    {
      const X = await openPage(b);
      await X.p.evaluate(() => sendDeliveryDone(1, true)); await camUp(X.p);
      const tr = await X.p.evaluate(() => { const t = _dlvCam.stream.getTracks()[0]; window.__trk = t; dlvCamStop(); return 1; });
      const r = await X.p.evaluate(() => [!!document.getElementById('dlv-cam-modal'), window.__trk.readyState, Object.keys(loadDeliveryDone()).length, window.__kakao.length].join(' '));
      ck('★ ✕ → 완료 안 됨 · 카메라 끔 · 알림 0', r, 'false ended 0 0');
      await X.p.evaluate(() => sendDeliveryDone(1, true)); await camUp(X.p);
      await X.p.evaluate(() => { document.getElementById('dlv-cam-help').click(); });
      const r2 = await X.p.evaluate(() => document.getElementById('dlv-cam-skip').style.display);
      await X.p.evaluate(() => document.querySelector('#dlv-cam-skip button').click()); await X.p.waitForTimeout(100);
      const s2 = await S(X.p);
      ck('★ 「사진을 못 찍나요?」 → 「사진 없이 완료」 → 완료 · w user · 알림 1', [r2 === '' ? 'shown' : r2, s2.done, /"w":"user"/.test(s2.rec), s2.kakao].join(' '), 'shown 1 true 1:A1');
      await X.ctx.close();
      const Y = await openPage(b, { gum: 'NotAllowedError' });
      await Y.p.evaluate(() => sendDeliveryDone(2, true)); await Y.p.waitForTimeout(300);
      const r3 = await Y.p.evaluate(() => ({ msg: (document.getElementById('dlv-cam-msg') || {}).textContent || '', skip: document.getElementById('dlv-cam-skip').style.display, bar: document.getElementById('dlv-cam-bar').style.display }));
      ck('★ 거절 → 까닭 + 「사진 없이 완료」 보임 · 셔터 숨김', [/카메라 권한이 막혀 있어요/.test(r3.msg), /사진 없이 완료/.test(r3.msg), r3.skip === '', r3.bar].join(' '), 'true true true none');
      await Y.p.evaluate(() => document.querySelector('#dlv-cam-skip button').click()); await Y.p.waitForTimeout(100);
      const s3 = await S(Y.p);
      ck('★ 거절 → 사진 없이 완료 · w denied', [s3.done, /"w":"denied"/.test(s3.rec), s3.kakao].join(' '), '2 true 2:B2');
      await Y.ctx.close();
    }

    console.log('\n════ ⑤ 같은 분 상자 셋');
    {
      const X = await openPage(b, { group: true });
      await X.p.evaluate(() => sendDeliveryDone(1, true)); await camUp(X.p);
      const t = await X.p.evaluate(() => (document.getElementById('dlv-cam-grp') || {}).textContent || '');
      await X.p.evaluate(() => dlvCamShot()); await X.p.waitForTimeout(50); await X.p.evaluate(() => dlvCamUse()); await X.p.waitForTimeout(300);
      const s = await S(X.p); const rec = JSON.parse(s.rec), names = Object.values(rec).map((v) => v.n);
      ck('★ 「같은 곳에 2개가 더 있어요 — 함께 완료」 → 셋 완료 · 알림 한 번(첫 송장) · 사진 한 장(같은 이름 셋)', [t.trim(), s.done, s.kakao, names.length, new Set(names).size].join(' | '), '같은 곳에 2개가 더 있어요 — 함께 완료 | 1,2,3 | 1:A1 | 3 | 1');
      const toast = await X.p.evaluate(() => window.__toasts.join(' / '));
      ck('  토스트 「가 외 2개 함께 완료」', /가 외 2개 함께 완료/.test(toast), true);
      await X.ctx.close();
      const Y = await openPage(b, { group: true });
      await Y.p.evaluate(() => sendDeliveryDone(1, true)); await camUp(Y.p);
      await Y.p.evaluate(() => { document.getElementById('dlv-cam-grp-on').checked = false; dlvCamShot(); }); await Y.p.waitForTimeout(50); await Y.p.evaluate(() => dlvCamUse()); await Y.p.waitForTimeout(300);
      ck('★ 함께 완료 끔 → 그 건만', (await S(Y.p)).done, '1');
      await Y.ctx.close();
    }

    console.log('\n════ ⑥ 올리기 실패 → 줄 → 다시 · ⑦ 인터넷 없음');
    {
      const X = await openPage(b);
      await X.p.evaluate(() => { window.__upFail = true; sendDeliveryDone(1, true); }); await camUp(X.p);
      await X.p.evaluate(() => dlvCamShot()); await X.p.waitForTimeout(50); await X.p.evaluate(() => dlvCamUse()); await X.p.waitForTimeout(300);
      await X.p.evaluate(() => renderDrive());
      const r = await X.p.evaluate(() => [Object.keys(loadDeliveryDone()).join(','), dlvPhQueue().length, (document.getElementById('dlv-ph-band') || {}).textContent || '', JSON.stringify(Object.values(loadDeliveryPh())[0].u || null)].join(' | '));
      ck('★ 실패해도 완료 · 줄 1 · 「📷 사진 1장 올리는 중」 · 주소 아직 없음', r, '1 | 1 | 📷 사진 1장 올리는 중 | null');
      await X.p.evaluate(async () => { window.__upFail = false; await dlvPhFlush(); });
      const r2 = await X.p.evaluate(() => [dlvPhQueue().length, !!Object.values(loadDeliveryPh())[0].u, !!document.getElementById('dlv-ph-band')].join(' '));
      ck('★ 연결 뒤 다시 올림 → 줄 0 · 주소 · 띠 사라짐', r2, '0 true false');
      await X.ctx.close();
      const Y = await openPage(b, { offline: true });
      await Y.p.evaluate(() => sendDeliveryDone(1, true)); await camUp(Y.p);
      const t = await Y.p.evaluate(() => (document.getElementById('dlv-cam-off') || {}).textContent || '');
      await Y.p.evaluate(() => dlvCamShot()); await Y.p.waitForTimeout(50); await Y.p.evaluate(() => dlvCamUse()); await Y.p.waitForTimeout(300);
      const r3 = await Y.p.evaluate(() => [Object.keys(loadDeliveryDone()).length, dlvPhQueue().length, Object.keys(window.__st).length].join(' '));
      ck('★ 인터넷 없음 — 글 · 찍기 그대로 · 완료 · 줄에 두고 올리지 않음', [t, r3].join(' | '), '인터넷이 안 돼요 — 사진은 이 폰에 두었다가 연결되면 올려요 | 1 1 0');
      await Y.ctx.close();
    }

    console.log('\n════ ⑧ 되돌리기 뒤 다시 · ⑨ 두 번 누름 · ⑩ 끔·물류');
    {
      const X = await openPage(b);
      await X.p.evaluate(() => sendDeliveryDone(1, true)); await camUp(X.p);
      await X.p.evaluate(() => dlvCamShot()); await X.p.waitForTimeout(50); await X.p.evaluate(() => dlvCamUse()); await X.p.waitForTimeout(300);
      const n1 = await X.p.evaluate(() => Object.values(loadDeliveryPh())[0].n);
      await X.p.evaluate(() => { const d = loadDeliveryDone(); d[1] = todayStr() + DONE_UNDO_MARK; localStorage.setItem(deliveryDoneKey(), JSON.stringify(d)); });
      await X.p.evaluate(() => sendDeliveryDone(1, true)); const up = await camUp(X.p);
      await X.p.evaluate(() => dlvCamShot()); await X.p.waitForTimeout(50); await X.p.evaluate(() => dlvCamUse()); await X.p.waitForTimeout(300);
      const r = await X.p.evaluate((n1) => [Object.values(loadDeliveryPh())[0].n !== n1, window.__del.indexOf(n1) >= 0, window.__kakao.length, /완료 알림은 이미 갔어요/.test(window.__toasts.join(' '))].join(' '), n1);
      ck('★ 5분 되돌리기 뒤 다시 → 카메라 다시 · 새 사진 · 옛 사진 지움 · 알림 그대로 한 번', [up, r].join(' '), 'true true true 1 true');
      await X.ctx.close();
      const Y = await openPage(b);
      await Y.p.evaluate(() => sendDeliveryDone(1, true)); await camUp(Y.p);
      await Y.p.evaluate(() => { dlvCamShot(); }); await Y.p.waitForTimeout(50);
      await Y.p.evaluate(() => { dlvCamUse(); dlvCamUse(); document.getElementById('dlv-cam-use') && document.getElementById('dlv-cam-use').click(); }); await Y.p.waitForTimeout(300);
      ck('★ 두 번 누름 → 완료 한 번 · 알림 한 번', (await S(Y.p)).kakao, '1:A1');
      await Y.ctx.close();
      const Z = await openPage(b, { org: { dlvPhotoOn: false } });
      await Z.p.evaluate(() => sendDeliveryDone(1, true));
      const z = await S(Z.p);
      ck('★ 설정 끔 → 종전(바로 완료 · 카메라 0)', [z.cam, z.done, z.kakao].join(' '), 'false 1 1:A1');
      await Z.ctx.close();
      const L = await openPage(b, { biz: 'logistics' });
      await L.p.evaluate(() => sendDeliveryDone(1, true));
      const l = await S(L.p);
      ck('★ 물류 → 종전(카메라 0)', [l.cam, l.done].join(' '), 'false 1');
      await L.ctx.close();
    }

    console.log('\n════ ⑪ 관리자 배송현황 📷 · ⑬ 30일 지움 · ⑭ 초기화');
    {
      const X = await openPage(b, { mode: 'admin' });
      const r = await X.p.evaluate(async () => {
        const t = todayStr();
        markDeliveryDone(1);
        saveDeliveryPhLocal({ ['1|' + t]: { d: t, n: 'dlv_' + 'a'.repeat(32) + '.jpg', u: 'https://fs.example/x.jpg' }, '2|2026-11-01': { d: '2026-11-01', n: 'dlv_' + 'b'.repeat(32) + '.jpg', u: 'https://fs.example/y.jpg' } });
        window.__st['orgs/delivery_t95a/drivelog-photos/dlv_' + 'b'.repeat(32) + '.jpg'] = 1;
        let root = document.getElementById('admin-content'); if (!root) { root = document.createElement('div'); root.id = 'admin-content'; document.body.appendChild(root); }
        root.innerHTML = renderDeliverySchedule();
        const btn = root.querySelector('.dlv-ph-btn'); if (btn) btn.click();
        const img = document.querySelector('#dlv-ph-modal img');
        return [root.querySelectorAll('.dlv-ph-btn').length, img ? img.getAttribute('src') : '-'].join(' ');
      });
      ck('★ 배송현황 오늘 ✔ 옆 📷 → 사진 보기', r, '1 https://fs.example/x.jpg');
      const r2 = await X.p.evaluate(async () => {
        /* 가짜 Firestore — 이력 목록 하나 · 그 달 문서에 30일 지난 줄 하나 · 새 줄 하나 */
        const S2 = {}, P = (k) => 'orgs/delivery_t95a/data/' + k;
        S2[P('dlvHistIdx')] = { value: JSON.stringify({ v: 1, keys: { dlvHist_car1_202611: 1, dlvHist_car1_202612: 1 } }) };
        S2[P('dlvHist_car1_202611')] = { value: JSON.stringify({ v: 1, rows: { '5|2026-11-10': { id: '5', date: '2026-11-10', name: '옛', ph: 'dlv_' + 'c'.repeat(32) + '.jpg', pu: 'https://fs.example/c.jpg' } } }) };
        S2[P('dlvHist_car1_202612')] = { value: JSON.stringify({ v: 1, rows: { '6|2026-12-20': { id: '6', date: '2026-12-20', name: '새', ph: 'dlv_' + 'd'.repeat(32) + '.jpg', pu: 'https://fs.example/d.jpg' } } }) };
        window.__st['orgs/delivery_t95a/drivelog-photos/dlv_' + 'c'.repeat(32) + '.jpg'] = 1;
        window.__st['orgs/delivery_t95a/drivelog-photos/dlv_' + 'd'.repeat(32) + '.jpg'] = 1;
        window._db = {}; window._firestore = { doc: (db, ...a) => ({ path: a.join('/') }), getDoc: async (ref) => ({ exists: () => !!S2[ref.path], data: () => S2[ref.path] }),
          runTransaction: async (db, fn) => fn({ get: async (ref) => ({ exists: () => !!S2[ref.path], data: () => S2[ref.path] }), set: (ref, v) => { S2[ref.path] = v; } }), deleteDoc: async (ref) => { delete S2[ref.path]; } };
        const res = await dlvPhPruneOnce(true);
        const old = JSON.parse(S2[P('dlvHist_car1_202611')].value).rows['5|2026-11-10'], nw = JSON.parse(S2[P('dlvHist_car1_202612')].value).rows['6|2026-12-20'];
        const rec = loadDeliveryPh();
        return [res.n, res.why, Object.keys(rec).join(','), old.phx, 'pu' in old, !!nw.pu, Object.keys(window.__st).map((k) => k.split('/').pop().slice(4, 5)).sort().join('')].join(' | ');
      });
      ck('★ 30일 지움 — 기록 칸 하나·이력 줄 하나 지움(phx · 주소 지움) · 새 것은 그대로', r2.replace(/\d{4}-\d{2}-\d{2}/, 'T'), '2 | ok | 1|T | 1 | false | true | d');
      const r3 = await X.p.evaluate(async () => { const ok = await dlvPhWipeAll(); return [ok, Object.keys(loadDeliveryPh()).length, dlvPhQueue().length, Object.keys(window.__st).length].join(' '); });
      ck('★ 초기화 — 기록·줄·이력에 적힌 사진 지움', r3, 'true 0 0 0');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 가짜 카메라 · 가짜 Storage · 알림톡 스텁 · 바깥 요청 차단 — 실제 발송·업로드 0');
})();
