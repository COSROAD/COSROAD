/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드94-C(v444) 실제 크롬 360 — 사고 사진
   ① 첫째: 「📸 사진 찍고 기록 남기기」 한 번 → 앱 안 카메라(가짜 카메라 장치) · 네 칸 차례·건너뛰기·이어 찍기 → 기록 칸에 칸마다 · 저장 → 다시 열기(카메라 0)
   ② 못 열면(거절·없음·대답 없음) 기록 칸 + 까닭 · PC · 「보기」 · 둘러보기 = 기록 칸 바로
   ③ ✕·뒤로가기 · 찍은 것 없으면 사고 화면 · 있으면 기록 칸 · 카메라 꺼짐(track ended) · 바코드 스캔 켜고 끄기 그대로
   ④ 기록 칸: 찍기·사진첩 둘(앱 = 앱 안 카메라 · 브라우저 = capture=environment + 「카메라가 안 열리나요?」) · PC 「사진 고르기」 · 적던 글 보존
   ⑤ 못 읽는 파일(가짜 HEIC) · 섞임 · 크게 보기(z 10080 · 좌우 · 닫기 · 뒤로가기 · 못 불러온 사진 「다시」) · 안 저장 닫기 확인
   ⑥ 업종 넷 × 기사·관리자 · 360 넘침 0 · 카메라 화면 사진(tests/pw262/_shot94c.png)
   ⓞ 옛 판(94-A 커밋)은 누르면 기록 칸 · 썸네일이 target=_blank · 못 읽어도 말 0
   ★ 바깥 요청 차단 · 사진 올리기·서버 저장 가짜 · 119·112·보험사 단추 누르지 않음 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 150) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN94C_OLD || require('../thisref.js').thisRef(443);
const fileNew = COS_ROOT + '/_run94c_new.html', fileOld = COS_ROOT + '/_run94c_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');

async function openPage(b, opt) {
  opt = opt || {};
  const dev = opt.pc ? { viewport: { width: 1280, height: 800 } } : Object.assign({}, devices['Pixel 7'], { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });
  const ctx = await b.newContext(Object.assign({}, dev, { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  if (!opt.noPerm) await ctx.grantPermissions(['camera']);
  const p = await ctx.newPage(); const st = { errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + (opt.old ? fileOld : fileNew), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof accRecOpen === 'function', {}, { timeout: 25000 });
  await p.evaluate((opt) => {
    const mode = opt.mode || 'driver';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = opt.biz || 'logistics'; window._firstSyncOk = true;
    const org = (opt.biz || 'logistics') + '_t94c';
    if (mode === 'driver') { window._driverOrg = org; window._isDriverAcct = true; window._driverCarId = 'car1'; } else window._userOrgId = org;
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: opt.biz || 'logistics', name: '시험업체' });
    currentMode = mode; currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay();
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001', plate: '12가3456' }];
    members = []; courses = [];
    window.__a = []; window.alert = (m) => window.__a.push(String(m)); window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.__conf = []; window.__confAns = true; window.confirm = (m) => { window.__conf.push(String(m)); return window.__confAns; };
    window.__srvOk = true; window.saveCarState = async function () { return window.__srvOk; };
    window.__ups = 0; window.uploadDriveLogPhoto = function (d, cb) { window.__ups++; setTimeout(() => cb('https://firebasestorage.example/acc' + window.__ups + '.jpg'), 5); };
    window.__accs = function () { return loadCarlog().records.filter((r) => r.type === 'acc'); };
    localStorage.setItem('tkd_carlog', JSON.stringify({ records: [], plans: {} }));
    if (opt.native) window.isNativeApp = function () { return true; };
    if (opt.demo) window.isDemoMode = function () { return true; };
    if (opt.gum) { const why = opt.gum; navigator.mediaDevices.getUserMedia = function () { return why === 'hang' ? new Promise(() => {}) : Promise.reject(Object.assign(new Error(why), { name: why })); }; }
  }, opt);
  return { ctx, p, st };
}
const press = (p) => p.evaluate(() => { accOpen(); const b = document.getElementById('acc-rec'); b.click(); return !!b; });
const camUp = (p) => p.waitForFunction(() => { const v = document.getElementById('acc-cam-video'); return v && v.videoWidth > 0; }, {}, { timeout: 8000 }).then(() => true).catch(() => false);
const ui = (p) => p.evaluate(() => ({ cam: !!document.getElementById('acc-cam-modal'), form: !!document.getElementById('accrec-modal'), acc: !!document.getElementById('acc-modal'),
  kind: (document.getElementById('acc-cam-kind') || {}).textContent || '', why: (document.getElementById('ar-camwhy') || {}).textContent || '' }));

(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    console.log('════ ⓞ 옛 판(' + String(OLD_REF).slice(0, 7) + ') 재현');
    {
      const X = await openPage(b, { old: true });
      await press(X.p);
      const r = await X.p.evaluate(() => { const f = document.getElementById('accrec-modal'); _accRec.photos.push({ k: 'whole', url: 'https://x.example/a.jpg' }); accRecRender({});
        const a = document.querySelector('#accrec-modal a[target="_blank"]'); const lbl = Array.from(document.querySelectorAll('#accrec-modal input[type=file]')).map((i) => i.getAttribute('capture') + '/' + i.multiple);
        return [!!f, !document.getElementById('acc-cam-modal'), !!a, lbl[0], /카메라·사진첩 모두 돼요/.test(document.getElementById('accrec-modal').innerText)]; });
      ck('옛 판: 누르면 기록 칸 바로(카메라 0) · 저장 사진 = target=_blank · 고르기 하나(capture 없음) · 「카메라·사진첩 모두 돼요」', r.join(), 'true,true,true,null/true,true');
      await X.ctx.close();
    }

    console.log('\n════ ① 첫째 — 한 번 누르면 카메라');
    {
      const X = await openPage(b, {});
      await X.p.evaluate(() => { window.__clicks = 0; document.addEventListener('click', () => window.__clicks++, true); });
      await press(X.p);
      const up = await camUp(X.p);
      let u = await ui(X.p);
      ck('누름 1번 → 앱 안 카메라 화면(영상 나옴) · 기록 칸 아직 0', [await X.p.evaluate(() => window.__clicks), up, u.cam, u.form].join(), '1,true,true,false');
      ck('맨 위 「1/4 멀리서 전체」', u.kind, '1/4 멀리서 전체');
      fs.mkdirSync(COS_ROOT + '/tests/pw262', { recursive: true });
      await X.p.screenshot({ path: COS_ROOT + '/tests/pw262/_shot94c.png' });
      const seq = await X.p.evaluate(async () => {
        const w = (ms) => new Promise((r) => setTimeout(r, ms));
        accCamShot(); await w(50); accCamShot(); const k1 = document.getElementById('acc-cam-kind').textContent;   /* 셔터 = 그 칸 · 저절로 안 넘어감 */
        accCamNext(); const k2 = document.getElementById('acc-cam-kind').textContent; accCamShot();
        document.querySelectorAll('.acc-cam-chip')[3].click(); const k4 = document.getElementById('acc-cam-kind').textContent; accCamShot();
        const chips = Array.from(document.querySelectorAll('.acc-cam-chip')).map((c) => c.textContent).join('|');
        const tr = _accCam.stream.getVideoTracks()[0]; const set = tr.getSettings();
        const sz = await new Promise((r) => { const im = new Image(); im.onload = () => r(im.width + 'x' + im.height); im.src = _accRec.pend.whole[0]; });
        const audio = _accCam.stream.getAudioTracks().length;
        accCamDone(); await w(50);
        return { k1, k2, k4, chips, ended: tr.readyState, res: set.width + 'x' + set.height, sz, audio, pend: ['whole', 'hit', 'plate', 'road'].map((k) => (_accRec.pend[k] || []).length).join(','), form: !!document.getElementById('accrec-modal'), cam: !!document.getElementById('acc-cam-modal'), line: (document.getElementById('ar-pend') || {}).textContent };
      });
      ck('셔터 두 번 = 그 칸 그대로 · 「다음 ›」 = 2/4 · 칸 이름 = 4/4', [seq.k1, seq.k2, seq.k4].join(' · '), '1/4 멀리서 전체 · 2/4 부딪힌 곳 · 4/4 도로·신호등');
      ck('칸 이름 줄에 장수', seq.chips, '1 멀리서 전체 · 2|2 부딪힌 곳 · 1|3 상대 차 번호판|4 도로·신호등 · 1');
      ck('「다 찍었어요」 → 기록 칸 · 칸마다 2,1,0,1 · 카메라 꺼짐(ended) · 소리 0', [seq.form, seq.cam, seq.pend, seq.ended, seq.audio].join(), 'true,false,2,1,0,1,ended,0');
      ck('맨 위 「사진 4장 — 아래 「저장」을 눌러야 남아요」', seq.line, '📷 사진 4장 — 아래 「저장」을 눌러야 남아요');
      console.log('    (카메라 받은 해상도 ' + seq.res + ' · 저장 사진 ' + seq.sz + ' — 가짜 장치)');
      const sv = await X.p.evaluate(async () => { document.getElementById('ar-memo').value = '접촉'; await accRecSave(); const a = __accs()[0]; const id = a.id; accRecClose(); accRecOpen(id);
        return [a.photos.map((x) => x.k).join(','), !!document.getElementById('acc-cam-modal'), document.querySelectorAll('#accrec-modal .ar-thumb').length, document.getElementById('ar-memo').value].join(' | '); });
      ck('저장 → 다시 열기(「보기」) = 카메라 0 · 사진 4 · 글', sv, 'whole,whole,hit,road | false | 4 | 접촉');
      ck('페이지 오류 0', JSON.stringify(X.st.errs), '[]');
      await X.ctx.close();
    }

    console.log('\n════ ② 못 열면 기록 칸 + 까닭 · PC · 둘러보기');
    for (const [g, want] of [['NotAllowedError', '카메라 권한이 막혀 있어요'], ['NotFoundError', '카메라를 찾지 못했어요'], ['NotReadableError', '다른 앱이 카메라를 쓰고 있어요'], ['hang', '카메라가 대답하지 않아요']]) {
      const X = await openPage(b, { gum: g });
      await press(X.p);
      await X.p.waitForFunction(() => !!document.getElementById('accrec-modal'), {}, { timeout: 7000 }).catch(() => {});
      const u = await ui(X.p);
      ck('  ' + g + ' → 기록 칸 · 「' + want + '」 · 찍기·사진첩', [u.form, u.cam, u.why.indexOf(want) >= 0, await X.p.evaluate(() => document.querySelectorAll('.ar-shot').length + '/' + document.querySelectorAll('.ar-gal').length)].join(), 'true,false,true,4/4');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { pc: true });
      await press(X.p);
      const r = await X.p.evaluate(() => [!!document.getElementById('accrec-modal'), !!document.getElementById('acc-cam-modal'), document.querySelectorAll('.ar-pick').length, document.querySelectorAll('.ar-shot').length, !!document.getElementById('ar-cam-alt'), /「사진 고르기」로 넣어요/.test(document.getElementById('accrec-modal').innerText)].join());
      ck('PC → 기록 칸 바로 · 「사진 고르기」 하나 · 찍기 0', r, 'true,false,4,0,false,true');
      await X.ctx.close();
      const D = await openPage(b, { demo: true });
      await press(D.p);
      ck('둘러보기 → 카메라 안 켬(기록 칸)', (await ui(D.p)).form + ',' + (await ui(D.p)).cam, 'true,false');
      await D.ctx.close();
    }

    console.log('\n════ ③ ✕·뒤로가기 · 카메라 꺼짐 · 바코드 스캔');
    {
      const X = await openPage(b, {});
      await press(X.p); await camUp(X.p);
      let r = await X.p.evaluate(() => { const tr = _accCam.stream.getVideoTracks()[0]; accCamClose(); return [tr.readyState, !!document.getElementById('acc-modal'), !!document.getElementById('accrec-modal'), _accRec === null].join(); });
      ck('찍은 것 없이 ✕ → 사고 화면 · 카메라 꺼짐', r, 'ended,true,false,true');
      await X.p.evaluate(() => { document.getElementById('acc-rec').click(); });
      await camUp(X.p);
      r = await X.p.evaluate(() => { accCamShot(); return 1; });
      await X.p.goBack().catch(() => {});
      await X.p.waitForTimeout(400);
      const u = await ui(X.p);
      const pend = await X.p.evaluate(() => _accRec ? (_accRec.pend.whole || []).length : -1);
      ck('한 장 찍고 뒤로가기 → 사진 지닌 채 기록 칸', [u.cam, u.form, pend].join(), 'false,true,1');
      const hid = await X.p.evaluate(async () => { accCamOpen(1, 'form'); await new Promise((r) => setTimeout(r, 1500)); const s1 = !!(_accCam && _accCam.stream); const tr = _accCam.stream.getVideoTracks()[0];
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange'));
        const st = tr.readyState; Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange'));
        await new Promise((r) => setTimeout(r, 1500)); const back = !!(_accCam && _accCam.stream); accCamClose(); return [s1, st, back].join(); });
      ck('화면이 숨으면 카메라 끔 · 다시 보이면 켬', hid, 'true,ended,true');
      const lo = await X.p.evaluate(async () => { accCamOpen(0, 'form'); await new Promise((r) => setTimeout(r, 1500)); const tr = _accCam.stream.getVideoTracks()[0]; csQueueReset(); return [tr.readyState, !!document.getElementById('acc-cam-modal')].join(); });
      ck('로그아웃 길(csQueueReset) → 카메라 꺼짐 · 창 0', lo, 'ended,false');
      const bc = await X.p.evaluate(async () => { if (!('BarcodeDetector' in window)) window.BarcodeDetector = function () { this.detect = () => Promise.resolve([]); };
        openBarcodeScan(); await new Promise((r) => setTimeout(r, 1500)); const s = _bcStream; const tr = s && s.getVideoTracks()[0]; const on = tr && tr.readyState; closeBarcodeScan(); return [on, tr && tr.readyState, !!document.getElementById('bc-modal')].join(); });
      ck('바코드 스캔 켜고 끄기 그대로(같은 한 벌)', bc, 'live,ended,false');
      ck('페이지 오류 0', JSON.stringify(X.st.errs), '[]');
      await X.ctx.close();
    }

    console.log('\n════ ④ 기록 칸 단추 · 적던 글 보존');
    {
      const X = await openPage(b, { gum: 'NotAllowedError' });
      await press(X.p); await X.p.waitForFunction(() => !!document.getElementById('accrec-modal'), {}, { timeout: 7000 });
      const r = await X.p.evaluate(() => { const s = document.querySelector('.ar-shot input'), g = document.querySelector('.ar-gal input'); return [s && s.getAttribute('capture'), s && s.multiple, g && g.multiple, g && g.getAttribute('capture'), !!document.getElementById('ar-cam-alt')].join(); });
      ck('브라우저: 찍기 = capture=environment · 사진첩 = 여러 장 · 「카메라가 안 열리나요?」', r, 'environment,false,true,,true');
      await X.ctx.close();
      const N = await openPage(b, { native: true, gum: 'NotAllowedError' });
      await press(N.p); await N.p.waitForFunction(() => !!document.getElementById('accrec-modal'), {}, { timeout: 7000 });
      const n = await N.p.evaluate(() => { const s = document.querySelector('.ar-shot'); return [s.tagName, /accCamOpen\(0, 'form'\)/.test(s.getAttribute('onclick') || ''), !!document.getElementById('ar-cam-alt'), /코스로드 › 권한 › 카메라/.test(document.getElementById('ar-camwhy').textContent)].join(); });
      ck('앱: 찍기 = 앱 안 카메라 단추(파일 고르기 아님) · 권한 안내에 「코스로드」', n, 'BUTTON,true,false,true');
      await N.ctx.close();
      const Y = await openPage(b, {});
      await press(Y.p); await camUp(Y.p);
      const t = await Y.p.evaluate(async () => { accCamDone(); document.getElementById('ar-memo').value = '적던 글'; document.getElementById('ar-plate').value = '34나5678';
        accCamOpen(2, 'form'); await new Promise((r) => setTimeout(r, 1500)); const k = document.getElementById('acc-cam-kind').textContent; accCamShot(); accCamDone();
        return [k, document.getElementById('ar-memo').value, document.getElementById('ar-plate').value, (_accRec.pend.plate || []).length].join(' | '); });
      ck('기록 칸에서 「찍기」(3번 칸) → 3/4 · 찍고 돌아와도 적던 글 그대로', t, '3/4 상대 차 번호판 | 적던 글 | 34나5678 | 1');
      await Y.ctx.close();
    }

    console.log('\n════ ⑤ 못 읽는 파일 · 섞임 · 크게 보기 · 안 저장 닫기');
    {
      const X = await openPage(b, { gum: 'NotAllowedError' });
      await press(X.p); await X.p.waitForFunction(() => !!document.getElementById('accrec-modal'), {}, { timeout: 7000 });
      await X.p.setInputFiles('.ar-gal input >> nth=1', [{ name: 'a.heic', mimeType: 'image/heic', buffer: Buffer.from('ftypheic-not-an-image') }]);
      await X.p.waitForFunction(() => !(_accRec.busy && _accRec.busy.hit), {}, { timeout: 5000 });
      let r = await X.p.evaluate(() => [(_accRec.pend.hit || []).length, (document.querySelector('.ar-bad') || {}).textContent].join(' | '));
      ck('못 읽는 파일(HEIC) 1장 → 그 칸 「사진 1장을 못 읽었어요 …」', r, '0 | 사진 1장을 못 읽었어요 — JPG 로 바꾸거나 다시 찍어 주세요');
      await X.p.setInputFiles('.ar-gal input >> nth=1', [{ name: 'b.heic', mimeType: 'image/heic', buffer: Buffer.from('xx') }, { name: 'c.jpg', mimeType: 'image/jpeg', buffer: JPG }]);
      await X.p.waitForFunction(() => !(_accRec.busy && _accRec.busy.hit), {}, { timeout: 5000 });
      r = await X.p.evaluate(() => [(_accRec.pend.hit || []).length, (document.querySelector('.ar-bad') || {}).textContent].join(' | '));
      ck('섞임(못 읽음 1 + JPG 1) → 읽은 것은 담김', r, '1 | 사진 1장을 못 읽었어요 — JPG 로 바꾸거나 다시 찍어 주세요');
      const v = await X.p.evaluate(async () => { _accRec.photos.push({ k: 'whole', url: 'https://firebasestorage.example/broken.jpg' }); document.getElementById('ar-memo').value = '보존'; accRecRender(accRecFormVals());
        document.querySelector('.ar-thumb').click(); await new Promise((r) => setTimeout(r, 600));
        const m = document.getElementById('acc-view-modal'); const z = getComputedStyle(m).zIndex; const cap1 = document.getElementById('acc-view-cap').textContent; const err = getComputedStyle(document.getElementById('acc-view-err')).display;
        accViewMove(1); await new Promise((r) => setTimeout(r, 200)); const cap2 = document.getElementById('acc-view-cap').textContent; return { z, cap1, err, cap2 }; });
      ck('크게 보기 z 10080 · 저장 사진 못 불러옴 = 「다시」 · 좌우 넘기기', [v.z, v.cap1, v.err !== 'none', v.cap2].join(' | '), '10080 | 1/2 · 멀리서 전체 | true | 2/2 · 부딪힌 곳 · 올리기 전');
      await X.p.goBack().catch(() => {}); await X.p.waitForTimeout(400);
      r = await X.p.evaluate(() => [!!document.getElementById('acc-view-modal'), !!document.getElementById('accrec-modal'), document.getElementById('ar-memo').value].join());
      ck('뒤로가기 → 크게 보기만 닫힘 · 기록 칸 · 적던 글 그대로', r, 'false,true,보존');
      r = await X.p.evaluate(() => { window.__confAns = false; accRecClose(); const stay = !!document.getElementById('accrec-modal'); const msg = window.__conf.slice(-1)[0]; window.__confAns = true; accRecClose(); return [stay, msg, !!document.getElementById('accrec-modal')].join(' | '); });
      ck('안 저장 사진 있이 닫기 → 「사진 1장을 저장하지 않았어요. 닫을까요?」 · 아니요면 그대로', r, 'true | 사진 1장을 저장하지 않았어요. 닫을까요? | false');
      ck('페이지 오류 0', JSON.stringify(X.st.errs), '[]');
      await X.ctx.close();
    }

    console.log('\n════ ⑥ 업종 넷 × 기사·관리자 · 360');
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
      for (const mode of ['driver', 'admin']) {
        const X = await openPage(b, { biz, mode });
        await press(X.p); const up = await camUp(X.p);
        const ov = await X.p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const r = await X.p.evaluate(() => { accCamShot(); accCamDone(); return [!!document.getElementById('accrec-modal'), (_accRec.pend.whole || []).length].join(); });
        ck('  ' + biz + ' ' + mode + ' — 카메라 · 찍고 기록 칸 · 넘침 0', [up, r, ov <= 0, X.st.errs.length].join(), 'true,true,1,true,0');
        await X.ctx.close();
      }
    }
  } finally {
    await b.close();
    try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {}
  }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  process.exit(fail ? 1 : 0);
})();
