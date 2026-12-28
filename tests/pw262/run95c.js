/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드95-C(v450) 실제 크롬 — 올리기 전 고침(앱 쪽 3·4·5)
   ③ 폰 저장 칸이 차면 배송완료가 안 됨 — 옛 판(13efa5d = 95-B 커밋 앱) 재현 → 새 판: 완료 먼저 · 사진 몸은 IndexedDB · 100장 한도 · 7일 버림 · IndexedDB 막힘 · 앱 닫힘 뒤 이어 올림 · 두 번 올리기 0 · 다른 업체 줄 안 올림
   ④ 배송을 지우면 사진이 남음 — 옛 판 재현(차량 기록에서 이름이 빠짐 · 사진 그대로) → 새 판: 한 건·선택 삭제가 사진을 지움 · 못 지우면 「지울 사진」 목록 → 30일 지우기가 마저 · 차량 바꿈 · 차량 삭제 막힘 · 차량 잃음(목록·날짜)
   ⑤ 사진 찍기는 시험 업체만 — 목록 밖 택배 = v447 과 같음(카메라 0 · 설정 칸 0) · 물류 그대로
   (가짜 카메라 · 가짜 Storage · 가짜 Firestore · 알림톡 스텁 · 바깥 요청 차단 — 실제 발송·업로드 0) */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 160) + (ok ? '' : '   (기대 ' + want + ')')); };
const tr = require('../thisref.js');
const OLD_REF = process.env.COS_RUN95C_OLD || tr.thisRef(449) || '061a482';   /* 95-B 커밋 — 앱은 13efa5d 와 같음 */
const V447 = process.env.COS_RUN95C_447 || tr.thisRef(447) || '9541289';
const fileNew = COS_ROOT + '/_run95c_new.html', fileOld = COS_ROOT + '/_run95c_old.html', file447 = COS_ROOT + '/_run95c_447.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
fs.writeFileSync(file447, execSync('git show ' + V447 + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));

async function openPage(b, opt) {
  opt = opt || {};
  const ctx = opt.ctx || await b.newContext(Object.assign({}, devices['Pixel 7'], { viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  if (!opt.ctx) await ctx.grantPermissions(['camera']);
  const p = await ctx.newPage(); const st = { errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  const file = opt.v447 ? file447 : (opt.old ? fileOld : fileNew);
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof sendDeliveryDone === 'function' && !!window._storageFns, {}, { timeout: 25000 }).catch(() => {});
  const optS = Object.assign({}, opt); delete optS.ctx;
  await p.evaluate((opt) => {
    const mode = opt.mode || 'driver', biz = opt.biz || 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    const org = opt.org || (biz + '_test');
    if (mode === 'driver') { window._driverOrg = org; window._isDriverAcct = true; window._driverCarId = 'car1'; } else window._userOrgId = org;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '시험택배' });
    currentMode = mode; currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay();
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001' }, { id: 'car2', name: '2호차', driver: '박기사', phone: '010-9000-0002' }];
    const t = todayStr(), d = todayDay();
    const M = (id) => ({ id, name: '고객' + id, carId: 'car1', location: '주소' + id, lat: 37.4 + id / 1000, lon: 126.6, phone: '010-1000-' + String(1000 + id), days: [d], dlv: t, courier: '04', invoice: 'INV' + id, ordNo: '', on: true });
    members = []; for (let i = 1; i <= (opt.n || 3); i++) members.push(M(i));
    courses = [];
    if (!opt.keep) { localStorage.clear(); }
    if (opt.filler === 'calib') {   /* 옛 판의 줄(사진 몸 포함 12장)이 놓이면 남는 칸이 거의 없는 폰 — 그만큼 다른 자료를 채움(이진 탐색) */
      const big = 'data:image/jpeg;base64,' + 'A'.repeat(400000), q = [];
      for (let i = 0; i < 12; i++) q.push({ n: 'dlv_' + 'f'.repeat(32) + '.jpg', data: big, ids: [i + 1], day: todayStr(), t: Date.now() });
      localStorage.setItem('tkd_dlvph_q_' + getFbOrgId(), JSON.stringify(q));
      let lo = 0, hi = 6000000;
      while (hi - lo > 8) { const mid = (lo + hi) >> 1; try { localStorage.setItem('__other_app_data', 'C'.repeat(mid)); lo = mid; } catch (e) { hi = mid; } }
      localStorage.setItem('__other_app_data', 'C'.repeat(Math.max(0, lo - 400)));
      localStorage.removeItem('tkd_dlvph_q_' + getFbOrgId());
      window.__filler = Math.max(0, lo - 400);
    } else if (opt.filler) localStorage.setItem('__other_app_data', 'C'.repeat(opt.filler));   /* 같은 칸을 쓰는 다른 업체 자료(명단·기록 등)가 있는 폰 */
    localStorage.setItem('tkd_members', JSON.stringify(members));
    window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m)); window.__a = []; window.alert = (m) => window.__a.push(String(m));
    window.confirm = () => true; window.showConfirmModal = (fn) => fn();
    window.saveCarState = async function () { return true; };
    window.__kakao = []; window.sendKakaoAlimtalk = function (m) { window.__kakao.push(m.id); };
    window.loadAligoSettings = function () {};
    window.tmapAfterDone = function () {}; window.departChainNext = function () {}; window.liveLegOn = function () {};
    window.__st = window.__st || {}; window.__upFail = !!opt.upFail; window.__upN = 0; window.__delFail = false;
    window._storage = {};
    window._storageFns = { storageRef: (s, path) => ({ path }),
      uploadString: async (ref, data) => { await new Promise((r) => setTimeout(r, 20)); if (window.__upFail) throw Object.assign(new Error('net'), { code: 'storage/retry-limit-exceeded' }); window.__upN++; window.__st[ref.path] = data.length; return { ref }; },
      getDownloadURL: async (ref) => 'https://fs.example/' + ref.path,
      deleteObject: async (ref) => { if (window.__delFail) throw Object.assign(new Error('net'), { code: 'storage/retry-limit-exceeded' }); if (!window.__st[ref.path]) throw Object.assign(new Error('nf'), { code: 'storage/object-not-found' }); delete window.__st[ref.path]; } };
    /* 가짜 Firestore(업체 data 문서만 — 지울 사진 목록 · 이력 목록) */
    window.__fs = window.__fs || {};
    window._db = {}; window._firestore = Object.assign({}, window._firestore || {}, { doc: (db, ...a) => ({ path: a.join('/') }),
      getDoc: async (ref) => ({ exists: () => !!window.__fs[ref.path], data: () => window.__fs[ref.path] }),
      runTransaction: async (db, fn) => fn({ get: async (ref) => ({ exists: () => !!window.__fs[ref.path], data: () => window.__fs[ref.path] }), set: (ref, v) => { window.__fs[ref.path] = v; }, delete: (ref) => { delete window.__fs[ref.path]; } }),
      deleteDoc: async (ref) => { delete window.__fs[ref.path]; } });
    if (opt.noIdb) { try { Object.defineProperty(window, 'indexedDB', { get: () => undefined, configurable: true }); } catch (e) {} }
  }, optS);
  return { ctx, p, st };
}
const BIG = 'data:image/jpeg;base64,' + 'A'.repeat(400000);   /* 300KB 사진 꼴(글자 40만) */
/* 한 건 완료 — 카메라 없이 찍은 값만 넣고 「이 사진으로 완료」 */
const SZ = (i) => (i <= 11 ? 400000 : Math.max(50, Math.round(380000 / Math.pow(2, i - 12))));   /* 사진 크기가 저마다 다름 — 큰 사진 11장 뒤로 점점 작은 사진 */
const doneWithShot = (p, id, sz) => p.evaluate(async (a) => {
  try { _dlvCam = { id: a.id, grp: [], stream: null, shot: a.sz ? 'data:image/jpeg;base64,' + 'A'.repeat(a.sz) : a.big, why: '', seq: Date.now() }; dlvCamUse(); } catch (e) { return 'ERR ' + e.message; }
  await new Promise((r) => setTimeout(r, 120));
  return 'ok';
}, { id, big: BIG, sz: sz || 0 });
const lsChars = (p) => p.evaluate(() => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } return n; });

let FILL0 = 420000;
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    /* 컨트롤 재현과 같은 폰: 밀린 사진 13장이 기기 칸을 꽉 채운 상태(옛 꼴 줄 — 사진 몸이 칸 안에) */
    const fill13 = (p) => p.evaluate(() => {
      const key = 'tkd_dlvph_q_' + getFbOrgId(), mk = (L) => { const q = []; for (let i = 0; i < 13; i++) q.push({ n: 'dlv_' + String(i).padStart(32, '0') + '.jpg', data: 'data:image/jpeg;base64,' + 'A'.repeat(L), ids: [100 + i], day: todayStr(), t: Date.now() }); return JSON.stringify(q); };
      let lo = 1000, hi = 600000;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; try { localStorage.setItem(key, mk(mid)); lo = mid; } catch (e) { hi = mid; } }
      localStorage.setItem(key, mk(lo));
      let room = 0; try { for (let k = 1; k < 4096; k *= 2) { localStorage.setItem('__probe', 'x'.repeat(k)); room = k; } } catch (e) {} localStorage.removeItem('__probe');
      return { L: lo, room };
    });
    console.log('════ ③ 폰 저장 칸 — 옛 판(' + OLD_REF.slice(0, 7) + ') 재현');
    {
      const X = await openPage(b, { old: true, n: 3 });
      const f = await fill13(X.p);
      const ret = await X.p.evaluate(async () => { _dlvCam = { id: 1, grp: [], stream: null, shot: 'data:image/jpeg;base64,' + 'A'.repeat(300000), why: '', seq: 1 }; try { dlvCamUse(); } catch (e) { return 'throw ' + e.name; } await new Promise((r) => setTimeout(r, 200)); return 'ok'; });
      const r = await X.p.evaluate(() => ({ cam: !!document.getElementById('dlv-cam-modal'), done: Object.keys(loadDeliveryDone()).length, k: window.__kakao.length }));
      ck('  (재현) 밀린 사진 13장(꽉 참) → 이 사진으로 완료 — 화면 닫힘 · 완료 0 · 알림 0 · QuotaExceeded', [r.cam, r.done, r.k, /Quota/.test(ret)].join(' '), 'false 0 0 true');
      console.log('      (사진 한 장 ' + f.L + '자 · 남은 칸 < ' + (f.room * 2) + '자 · ' + ret + ')');
      await X.ctx.close();
    }
    console.log('\n════ ③ 새 판 — 완료 먼저 · 사진 몸은 IndexedDB');
    {
      const X = await openPage(b, { n: 3 });
      await fill13(X.p);
      const ret = await X.p.evaluate(async () => { _dlvCam = { id: 1, grp: [], stream: null, shot: 'data:image/jpeg;base64,' + 'A'.repeat(300000), why: '', seq: 1 }; try { dlvCamUse(); } catch (e) { return 'throw ' + e.name; } await new Promise((r) => setTimeout(r, 1200)); return 'ok'; });
      const r = await X.p.evaluate(() => ({ done: Object.keys(loadDeliveryDone()).length, k: window.__kakao.length }));
      ck('★ 같은 꽉 찬 폰(옛 꼴 줄 13장) · 운행 화면 다시 그리기 전에 바로 완료 — 먼저 옮기고 완료 1 · 알림 1', [ret, r.done, r.k].join(' '), 'ok 1 1');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { n: 3, noIdb: true, upFail: true });
      await fill13(X.p);
      const ret = await X.p.evaluate(async () => { _dlvCam = { id: 1, grp: [], stream: null, shot: 'data:image/jpeg;base64,' + 'A'.repeat(300000), why: '', seq: 1 }; try { dlvCamUse(); } catch (e) { return 'throw ' + e.name; } await new Promise((r) => setTimeout(r, 1200)); return 'ok'; });
      const r = await X.p.evaluate(() => ({ done: Object.keys(loadDeliveryDone()).length, k: window.__kakao.length, body: dlvPhQueue().filter((x) => x.data).length, mem: Object.keys(_dlvPhMem).length }));
      ck('★ 꽉 찬 폰 + IndexedDB 막힘 — 몸을 메모리로 옮기고 완료 1 · 알림 1 · 칸 안 몸 0', [ret, r.done, r.k, r.body, r.mem].join(' '), 'ok 1 1 0 14');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { n: 3, upFail: true });
      await fill13(X.p);
      await X.p.evaluate(async () => { renderDrive(); for (let i = 0; i < 50 && dlvPhQueue().some((x) => x.data); i++) await new Promise((r) => setTimeout(r, 100)); });
      const m = await X.p.evaluate(async () => ({ q: dlvPhQueue().length, body: dlvPhQueue().filter((x) => x.data).length, idb: (await dlvPhBodyGet(dlvPhQueue()[0].n) || '').length > 1000 }));
      ck('★ 운행 화면을 그리면 옛 꼴 줄 13장 → 몸을 IndexedDB 로 옮김(줄 13 · 칸 안 몸 0)', [m.q, m.body, m.idb].join(' '), '13 0 true');
      for (let i = 1; i <= 3; i++) await doneWithShot(X.p, i);
      await X.p.waitForTimeout(300);
      const r = await X.p.evaluate(() => ({ done: Object.keys(loadDeliveryDone()).length, k: window.__kakao.length, q: dlvPhQueue().length, body: dlvPhQueue().filter((x) => x.data).length }));
      ck('★ 그 뒤 사진 셋 — 완료 3 · 알림 3 · 줄 16 · 칸 안 몸 0', [r.done, r.k, r.q, r.body].join(' '), '3 3 16 0');
      const ch = await lsChars(X.p);
      ck('★ 기기 저장 칸 쓴 양 < 20만 글자(사진 몸은 IndexedDB)', ch < 200000, true);
      const other = await X.p.evaluate(() => { try { localStorage.setItem('__other', 'B'.repeat(1000000)); localStorage.removeItem('__other'); return 'ok'; } catch (e) { return 'quota'; } });
      ck('★ 같은 칸을 쓰는 다른 저장(출퇴근·운행 · 1MB) 그대로 됨', other, 'ok');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.p.evaluate(async () => { window.__upFail = false; await Promise.all([dlvPhFlush(), dlvPhFlush()]); for (let i = 0; i < 30 && dlvPhQueue().length; i++) { await new Promise((r) => setTimeout(r, 100)); await dlvPhFlush(); } });
      const r2 = await X.p.evaluate(async () => ({ q: dlvPhQueue().length, up: window.__upN, bodies: await new Promise((res) => { const rq = indexedDB.open('cosroad_dlvph'); rq.onsuccess = () => { const c = rq.result.transaction('ph').objectStore('ph').count(); c.onsuccess = () => res(c.result); }; }) }));
      ck('★ 연결 뒤 — 두 번 불러도 16장만 올림 · 줄 0 · IndexedDB 몸 0', [r2.q, r2.up, r2.bodies].join(' '), '0 16 0');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { n: 2, upFail: true });
      await X.p.evaluate(() => { const a = []; for (let i = 0; i < 100; i++) a.push({ n: 'dlv_' + String(i).padStart(32, '0') + '.jpg', ids: [900 + i], day: todayStr(), t: Date.now() }); dlvPhQueueSave(a); });
      await doneWithShot(X.p, 1);
      const r = await X.p.evaluate(() => ({ done: Object.keys(loadDeliveryDone()).join(','), k: window.__kakao.length, mine: dlvPhQueue().filter((x) => (x.ids || []).indexOf(1) >= 0).length, rec: JSON.stringify(loadDeliveryPh()), t: window.__toasts.join(' / ') }));
      ck('★ 밀린 사진 100장 — 새 사진은 안 둠(줄에 없음) · 완료·알림 그대로 · w full · 까닭 알림', [r.done, r.k, r.mine, /"w":"full"/.test(r.rec), /이번 사진은 두지 않았어요/.test(r.t)].join(' '), '1 1 0 true true');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { n: 2, upFail: true });
      await doneWithShot(X.p, 1); await X.p.waitForTimeout(200);
      await X.p.evaluate(() => { const a = dlvPhQueue(); a[0].t = Date.now() - 8 * 86400000; dlvPhQueueSave(a); window.__upFail = false; });
      await X.p.evaluate(async () => { await dlvPhFlush(); });
      const r = await X.p.evaluate(async () => ({ q: dlvPhQueue().length, up: window.__upN, rec: JSON.stringify(loadDeliveryPh()), body: await dlvPhBodyGet(Object.keys(loadDeliveryPh()).length ? 'x' : 'x') }));
      ck('★ 7일 넘은 줄 — 버림(올리지 않음) · 기록 w old', [r.q, r.up, /"w":"old"/.test(r.rec)].join(' '), '0 0 true');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { n: 2, upFail: true, noIdb: true });
      await doneWithShot(X.p, 1); await X.p.waitForTimeout(200);
      const r = await X.p.evaluate(() => ({ done: Object.keys(loadDeliveryDone()).length, q: dlvPhQueue().map((x) => x.m).join(','), mem: Object.keys(_dlvPhMem).length }));
      ck('★ IndexedDB 막힘 — 완료 · 메모리에 둠(m 1)', [r.done, r.q, r.mem].join(' '), '1 1 1');
      await X.p.evaluate(async () => { window.__upFail = false; await dlvPhFlush(); });
      ck('  연결 → 메모리 몸 그대로 올림 · 줄 0', await X.p.evaluate(() => [dlvPhQueue().length, window.__upN].join(' ')), '0 1');
      /* 메모리에 두고 앱을 닫음 → 몸을 잃음 */
      await X.p.evaluate(() => { window.__upFail = true; });
      await doneWithShot(X.p, 2); await X.p.waitForTimeout(150);
      await X.p.evaluate(async () => { _dlvPhMem = {}; window.__upFail = false; await dlvPhFlush(); });
      const r3 = await X.p.evaluate(() => ({ q: dlvPhQueue().length, rec: JSON.stringify(loadDeliveryPh()) }));
      ck('  메모리 몸을 잃음(앱 닫힘) → 줄에서 빼고 w lost', [r3.q, /"w":"lost"/.test(r3.rec)].join(' '), '0 true');
      await X.ctx.close();
    }
    {
      /* 올리는 중 앱 닫기 → 다시 열면 이어 올림(같은 이름 한 번) */
      const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
      const X = await openPage(b, { ctx, n: 2, upFail: true });
      await doneWithShot(X.p, 1); await X.p.waitForTimeout(200);
      const nm = await X.p.evaluate(() => dlvPhQueue()[0].n);
      await X.p.close();
      const Y = await openPage(b, { ctx, n: 2, keep: true });
      await Y.p.evaluate(async () => { await dlvPhFlush(); });
      const r = await Y.p.evaluate((nm) => [dlvPhQueue().length, window.__upN, !!window.__st['orgs/delivery_test/drivelog-photos/' + nm]].join(' '), nm);
      ck('★ 올리기 전에 앱 닫힘 → 다시 열면 IndexedDB 몸으로 한 번 올림', r, '0 1 true');
      /* 다른 업체로 들어오면 그 줄은 안 올림 */
      await Y.p.close();
      const Z = await openPage(b, { ctx, n: 2, keep: true, upFail: true });
      await doneWithShot(Z.p, 2); await Z.p.waitForTimeout(150);
      await Z.p.close();
      const W = await openPage(b, { ctx, n: 2, keep: true, org: 'delivery_other_test' });
      await W.p.evaluate(async () => { await dlvPhFlush(); });
      const r2 = await W.p.evaluate(() => [dlvPhQueue().length, window.__upN, JSON.parse(localStorage.getItem('tkd_dlvph_q_delivery_test') || '[]').length].join(' '));
      ck('★ 다른 업체로 들어옴 → 그 업체 줄 0 · 올림 0 · 앞 업체 줄 그대로 1', r2, '0 0 1');
      await ctx.close();
    }

    console.log('\n════ ④ 배송을 지우면 사진 — 옛 판 재현');
    {
      const X = await openPage(b, { old: true, mode: 'admin', n: 2, org: 'delivery_t95c' });
      await X.p.evaluate(async () => { _dlvCam = { id: 1, grp: [], stream: null, shot: 'data:image/jpeg;base64,AAAA', why: '', seq: 1 }; dlvCamUse(); await new Promise((r) => setTimeout(r, 300)); });
      const before = await X.p.evaluate(() => { const c = splitCarState().byCar; return Object.keys(c).filter((k) => c[k].delivPh && Object.keys(c[k].delivPh).length).join(','); });
      await X.p.evaluate(async () => { deleteMemberById(1); await new Promise((r) => setTimeout(r, 300)); });
      const after = await X.p.evaluate(() => ({ cars: (function () { const c = splitCarState().byCar; return Object.keys(c).filter((k) => c[k].delivPh && Object.keys(c[k].delivPh).length).join(','); })(), st: Object.keys(window.__st).length }));
      ck('  (재현) 지우기 전 car1 → 뒤 빈 글 · 사진은 Storage 에 그대로', [before, after.cars === '' ? '빈' : after.cars, after.st].join(' | '), 'car1 | 빈 | 1');
      await X.ctx.close();
    }
    console.log('\n════ ④ 새 판');
    {
      const X = await openPage(b, { mode: 'admin', n: 4 });
      for (const id of [1, 2, 3]) await doneWithShot(X.p, id);
      await X.p.waitForTimeout(400);
      ck('  사진 셋 올림', await X.p.evaluate(() => Object.keys(window.__st).length), 3);
      await X.p.evaluate(async () => { deleteMemberById(1); await new Promise((r) => setTimeout(r, 400)); });
      const r = await X.p.evaluate(() => ({ st: Object.keys(window.__st).length, rec: Object.keys(loadDeliveryPh()).map((k) => k.split('|')[0]).sort().join(','), mem: members.map((m) => m.id).join(',') }));
      ck('★ 한 건 삭제 → 그 사진 지움 · 기록 칸 뺌 · 명단에서 빠짐', [r.st, r.rec, r.mem].join(' | '), '2 | 2,3 | 2,3,4');
      await X.p.evaluate(async () => { window.__delFail = true; _memberSel = { 2: true, 3: true }; bulkDeleteMembers(); await new Promise((r) => setTimeout(r, 400)); window.__delFail = false; });
      const r2 = await X.p.evaluate(() => ({ st: Object.keys(window.__st).length, mem: members.map((m) => m.id).join(','), list: JSON.stringify(Object.values(JSON.parse((window.__fs['orgs/delivery_test/data/dlvPhDel'] || { value: '{"names":{}}' }).value).names).map((v) => v.x)) }));
      ck('★ 선택 삭제 중 사진 지우기 실패 → 명단에서는 빠짐 · 「지울 사진」 목록 2(x 1)', [r2.st, r2.mem, r2.list].join(' | '), '2 | 4 | [1,1]');
      await X.p.evaluate(async () => { await dlvPhPruneOnce(true); });
      const r3 = await X.p.evaluate(() => [Object.keys(window.__st).length, !!window.__fs['orgs/delivery_test/data/dlvPhDel']].join(' '));
      ck('★ 30일 지우기가 목록의 사진을 마저 지움 · 목록 문서 지움', r3, '0 false');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { mode: 'admin', n: 2 });
      await doneWithShot(X.p, 1); await X.p.waitForTimeout(300);
      await X.p.evaluate(async () => { window.__delFail = true; window._firestore.runTransaction = async () => { throw new Error('망'); }; deleteMemberById(1); await new Promise((r) => setTimeout(r, 300)); });
      const r = await X.p.evaluate(() => [members.map((m) => m.id).join(','), Object.keys(loadDeliveryPh()).length, window.__a.join('/').indexOf('배송 사진을 정리하지 못해') >= 0].join(' | '));
      ck('★ 사진도 못 지우고 목록에도 못 적음 → 삭제 멈춤(명단·기록 그대로) · 안내', r, '1,2 | 1 | true');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { mode: 'admin', n: 2 });
      await doneWithShot(X.p, 1); await X.p.waitForTimeout(300);
      const r = await X.p.evaluate(() => { members[0].carId = 'car2'; const c = splitCarState().byCar; return [Object.keys(c.car2 && c.car2.delivPh || {}).length, Object.keys(c.car1 && c.car1.delivPh || {}).length].join(' '); });
      ck('★ 차량을 바꾼 배송 — 사진 기록이 새 차량 문서로', r, '1 0');
      const blk = await X.p.evaluate(() => { members[0].carId = 'car1'; return !!carLinkBlock(cars[0]); });
      ck('★ 배정된 배송이 있는 차량은 삭제가 막힘(기록 그대로)', blk, true);
      const r2 = await X.p.evaluate(async () => { const ok = await dlvPhForget([1], true); const L = JSON.parse(window.__fs['orgs/delivery_test/data/dlvPhDel'].value).names; const e = Object.values(L)[0]; await dlvPhPruneOnce(true); return [ok, !!e.d, !e.x, Object.keys(window.__st).length, Object.keys(loadDeliveryPh()).length].join(' '); });
      ck('★ 차량을 잃은 배송 — 목록에 날짜로(x 0) · 30일 전에는 안 지움 · 기록 칸 뺌', r2, 'true true true 1 0');
      await X.ctx.close();
    }

    console.log('\n════ ⑤ 사진 찍기는 시험 업체만');
    {
      const X = await openPage(b, { org: 'delivery_acme', n: 2 });
      await X.p.evaluate(() => sendDeliveryDone(1, true));
      const r = await X.p.evaluate(() => [!!document.getElementById('dlv-cam-modal'), Object.keys(loadDeliveryDone()).join(','), window.__kakao.join(',')].join(' | '));
      ck('★ 목록 밖 택배(delivery_acme) — 카메라 0 · 바로 완료 · 알림 1', r, 'false | 1 | 1');
      await X.ctx.close();
      const setHtml = async (opt) => { const Y = await openPage(b, Object.assign({ mode: 'admin', n: 1 }, opt)); const h = await Y.p.evaluate(() => { const el = document.createElement('div'); el.innerHTML = renderSettings() || ''; return (document.getElementById('admin-content') ? '' : '') + el.innerHTML; }).catch(() => ''); const has = /org-dlvphoto/.test(h); await Y.ctx.close(); return has; };
      ck('★ 설정 「배송완료 사진」 칸 — 목록 밖 없음 · 시험 업체 있음', [await setHtml({ org: 'delivery_acme' }), await setHtml({})].join(' '), 'false true');
      const Z = await openPage(b, { org: 'delivery_test', n: 2 });
      await Z.p.evaluate(() => sendDeliveryDone(1, true)); await Z.p.waitForTimeout(300);
      ck('★ 시험 업체(delivery_test) — 카메라', await Z.p.evaluate(() => !!document.getElementById('dlv-cam-modal')), true);
      await Z.ctx.close();
      const L = await openPage(b, { biz: 'logistics', org: 'logistics_test', n: 2 });
      await L.p.evaluate(() => sendDeliveryDone(1, true));
      ck('★ 물류 — 카메라 0 · 바로 완료(종전)', await L.p.evaluate(() => [!!document.getElementById('dlv-cam-modal'), Object.keys(loadDeliveryDone()).join(',')].join(' ')), 'false 1');
      await L.ctx.close();
      /* 목록 밖 택배 = v447 과 같은 동작 — 완료 기록·알림 */
      const run = async (opt) => { const Q = await openPage(b, Object.assign({ org: 'delivery_acme', n: 3 }, opt)); await Q.p.evaluate(() => { sendDeliveryDone(1, true); sendDeliveryDone(2, true); }); const v = await Q.p.evaluate(() => [Object.keys(loadDeliveryDone()).join(','), window.__kakao.join(','), !!document.getElementById('dlv-cam-modal')].join(' | ')); await Q.ctx.close(); return v; };
      const a = await run({ v447: true }), c = await run({});
      ck('★ 목록 밖 택배 — 완료 둘 · 알림 둘 · 카메라 0 가 v447 과 같음', a === c ? 'same ' + c : a + ' ≠ ' + c, 'same 1,2 | 1,2 | false');
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); fs.unlinkSync(file447); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 가짜 카메라 · 가짜 Storage · 가짜 Firestore · 알림톡 스텁 · 바깥 요청 차단 — 실제 발송·업로드 0');
})();
