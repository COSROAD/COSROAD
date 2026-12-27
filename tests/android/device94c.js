/* 코스로드94-C 측정 도구(묶음 아님 · 돌림판에 적지 않는다) — **지금 APK(0.5 · versionCode 6) 그대로** 에뮬레이터에서 사고 카메라를 잰다.
   미리: 에뮬레이터(cosroad_test · 뒤 카메라 emulated) 켜짐 · 작업 폴더를 8994 로 내주는 정적 서버 · APK 설치
   · 시험판 APK 는 http://10.0.2.2: 시작 주소만 받는다 → http 는 보안 맥락이 아니라 getUserMedia 가 없다(운영은 https).
     그래서 에뮬레이터 WebView 디버그 플래그 한 줄(/data/local/tmp/webview-command-line · --unsafely-treat-insecure-origin-as-secure)로
     **그 시험 주소만** 운영(https)과 같은 보안 맥락으로 둔다 — APK·앱 코드는 그대로.
   · WebView 원격 디버깅(디버그 APK 는 기본 켜짐)으로 붙어 화면 상태를 읽고, OS 권한 창은 uiautomator 로 누른다.
   · 119·112·보험사 단추는 누르지 않는다 · 실서버 0 */
const { execSync } = require('child_process');
const fs = require('fs');
const A = 'D:/Android/Sdk/platform-tools/adb.exe', PKG = 'com.cosroad.app', START = 'http://10.0.2.2:8994/blank';
const OUT = process.argv[2] || '.';
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(60) + String(got).slice(0, 140) + (ok ? '' : '   (기대 ' + want + ')')); };
const sh = (c) => { try { return execSync('"' + A + '" ' + c, { env: Object.assign({}, process.env, { MSYS_NO_PATHCONV: '1' }), maxBuffer: 1 << 26 }).toString(); } catch (e) { return String(e.stdout || ''); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function ui() { sh('shell uiautomator dump /sdcard/ui.xml'); return sh('shell cat /sdcard/ui.xml'); }
function tapText(re) {
  const x = ui(); const m = new RegExp('text="(' + re + ')"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"', 'i').exec(x);
  if (!m) return '';
  sh('shell input tap ' + Math.round((+m[2] + +m[4]) / 2) + ' ' + Math.round((+m[3] + +m[5]) / 2)); return m[1];
}
/* WebView 페이지에 바로 붙는다(Playwright 의 브라우저 붙기는 WebView 가 안 받는다) — Runtime.evaluate 하나로 evaluate·waitForFunction 흉내
   ★ 보안 맥락: 시험판 APK 는 http://10.0.2.2: 만 시작 주소로 받고 http 는 보안 맥락이 아니다(WebView 133 은 --unsafely-treat-insecure-origin-as-secure 를 읽고도 안 따름 — 실측).
     그래서 빈 시작 쪽에 붙은 뒤 **Fetch 가로채기**로 https://cosroad.com/ 요청을 **작업 폴더 파일로 대신 답하고**(운영 서버로 가는 요청 0 · 그 밖 주소는 막음)
     https://cosroad.com/?app=android 로 옮긴다 → 운영과 같은 출처·보안 맥락 · 앱의 trusted(host)·onPermissionRequest 를 그대로 지난다. */
const ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
const CT = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const REQ = { cosroad: 0, other: 0 };
async function cdpPage() {
  let list = [];
  for (let i = 0; i < 20 && !list.length; i++) { try { list = (await (await fetch('http://127.0.0.1:9333/json')).json()).filter((x) => x.type === 'page'); } catch (e) {} if (!list.length) await sleep(500); }
  if (!list.length) throw new Error('WebView 페이지 못 찾음');
  const ws = new WebSocket(list[0].webSocketDebuggerUrl); let id = 0; const wait = {};
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  const send = (method, params) => new Promise((r) => { const n = ++id; wait[n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  ws.onmessage = (m) => { const d = JSON.parse(m.data);
    if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; return; }
    if (d.method === 'Fetch.requestPaused') {
      const u = new URL(d.params.request.url), rid = d.params.requestId;
      if (u.origin === 'https://cosroad.com') {
        REQ.cosroad++;
        let pth = u.pathname === '/' ? '/index.html' : u.pathname; const f = ROOT + pth;
        if (pth === '/sw.js' || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { send('Fetch.fulfillRequest', { requestId: rid, responseCode: 404, body: '' }); return; }
        const ext = (pth.match(/.[a-z0-9]+$/i) || [''])[0].toLowerCase();
        send('Fetch.fulfillRequest', { requestId: rid, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: CT[ext] || 'application/octet-stream' }], body: fs.readFileSync(f).toString('base64') });
      } else { REQ.other++; send('Fetch.failRequest', { requestId: rid, errorReason: 'BlockedByClient' }); }
    } };
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await send('Page.enable', {});
  await send('Page.navigate', { url: 'https://cosroad.com/?app=android' });
  await sleep(4000);
  const evaluate = async (fn, arg) => { const expr = '(' + fn.toString() + ')(' + JSON.stringify(arg === undefined ? null : arg) + ')';
    const d = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
    if (d.result && d.result.exceptionDetails) throw new Error('평가 오류: ' + JSON.stringify(d.result.exceptionDetails).slice(0, 300));
    return d.result && d.result.result ? d.result.result.value : undefined; };
  const waitForFunction = async (fn, _a, o) => { const end = Date.now() + ((o && o.timeout) || 10000); while (Date.now() < end) { try { if (await evaluate(fn)) return true; } catch (e) {} await sleep(300); } throw new Error('기다림 넘침'); };
  return { evaluate, waitForFunction, close: async () => { try { await send('Fetch.disable', {}); ws.close(); } catch (e) {} } };
}
async function launch() {
  sh('shell am force-stop ' + PKG);
  sh("shell \"run-as " + PKG + " rm -rf 'app_webview/Default/Service Worker' 'app_webview/Default/HTTP Cache' 'app_webview/Default/Code Cache' cache\"");   /* 옛 서비스워커·캐시가 가로채기보다 먼저 답하지 않게(권한은 그대로) */
  sh('shell am start -n ' + PKG + '/.MainActivity --es startUrl "' + START + '"');
  await sleep(6000);
  tapText('Wait|대기');   /* 느린 에뮬레이터의 「System UI isn't responding」 창 */
  const pid = sh('shell pidof ' + PKG).trim();
  sh('forward --remove-all');
  sh('forward tcp:9333 localabstract:webview_devtools_remote_' + pid);
  const p = await cdpPage();
  const b = { close: async () => p.close() };
  await p.waitForFunction(() => typeof accRecOpen === 'function', {}, { timeout: 30000 });
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._firstSyncOk = true; window._driverOrg = 'logistics_t94c'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentMode = 'driver'; currentCarId = 'car1'; currentDay = todayDay();
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001', plate: '12가3456' }]; members = []; courses = [];
    window.alert = () => {}; window.showToast = () => {}; window.saveCarState = async () => true;
    localStorage.setItem('tkd_carlog', JSON.stringify({ records: [], plans: {} }));
  });
  return { b, p };
}
const state = (p) => p.evaluate(() => ({ cam: !!document.getElementById('acc-cam-modal'), form: !!document.getElementById('accrec-modal'), vw: (document.getElementById('acc-cam-video') || {}).videoWidth || 0, why: (document.getElementById('ar-camwhy') || {}).textContent || '', kind: (document.getElementById('acc-cam-kind') || {}).textContent || '' }));

(async () => {
  console.log('■ 0. 지금 APK · 화면');
  console.log('    ' + sh('shell dumpsys package ' + PKG).split('\n').filter((l) => /versionName|versionCode/.test(l)).map((l) => l.trim()).join(' · '));
  console.log('\n■ 1. 권한 없음 → 처음 한 번 OS 허락 창 → 허용 → 앱 안 카메라');
  sh('shell pm revoke ' + PKG + ' android.permission.CAMERA');
  let X = await launch();
  ck('앱 안(다리) · 출처 https://cosroad.com · 보안 맥락 · getUserMedia 있음', await X.p.evaluate(() => [isNativeApp(), location.origin, isSecureContext, !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)].join()), 'true,https://cosroad.com,true,true');
  await X.p.evaluate(() => { accOpen(); document.getElementById('acc-rec').click(); });
  await sleep(2500);
  const t1 = tapText('While using the app|앱 사용 중에만 허용|Allow|허용');
  ck('OS 카메라 허락 창이 떴고 「허용」을 누름', !!t1, true);
  await X.p.waitForFunction(() => { const v = document.getElementById('acc-cam-video'); return v && v.videoWidth > 0; }, {}, { timeout: 15000 }).catch(() => {});
  await sleep(2500);
  console.log('    재생 상태: ' + await X.p.evaluate(() => { const v = document.getElementById('acc-cam-video'); return v ? JSON.stringify({ paused: v.paused, t: v.currentTime, rs: v.readyState, w: v.videoWidth, h: v.videoHeight, why: window.__playErr || '' }) : 'no video'; }));
  let s = await state(X.p);
  ck('누름 한 번 → 앱 안 카메라(영상 나옴) · 「1/4 멀리서 전체」', [s.cam, s.vw > 0, s.kind].join(), 'true,true,1/4 멀리서 전체');
  sh('shell screencap -p /sdcard/s94c.png'); sh('pull /sdcard/s94c.png "' + OUT + '/_emu94c_cam.png"');
  const r1 = await X.p.evaluate(async () => {
    const w = (ms) => new Promise((r) => setTimeout(r, ms));
    accCamShot(); await w(300); accCamShot(); await w(300); accCamNext(); accCamShot(); await w(300);
    const tr = _accCam.stream.getVideoTracks()[0], set = tr.getSettings();
    const sz = await new Promise((r) => { const im = new Image(); im.onload = () => r(im.width + 'x' + im.height); im.src = _accRec.pend.whole[0]; });
    const first = _accRec.pend.whole[0];
    accCamDone(); await w(200);
    return { first, pend: ['whole', 'hit', 'plate', 'road'].map((k) => (_accRec.pend[k] || []).length).join(','), ended: tr.readyState, res: set.width + 'x' + set.height, sz, form: !!document.getElementById('accrec-modal'), line: (document.getElementById('ar-pend') || {}).textContent || '' };
  });
  try { fs.writeFileSync(OUT + '/_emu94c_shot.jpg', Buffer.from(String(r1.first).split(',')[1], 'base64')); } catch (e) {}
  ck('이어 찍기 3장(1번 칸 2 · 2번 칸 1) → 「다 찍었어요」 → 기록 칸 · 카메라 꺼짐', [r1.pend, r1.form, r1.ended].join(), '2,1,0,0,true,ended');
  console.log('    (카메라 받은 해상도 ' + r1.res + ' · 저장 사진 ' + r1.sz + ' · ' + r1.line + ')');
  const r2 = await X.p.evaluate(async () => { const s = document.querySelector('.ar-shot'); return [s.tagName, !!document.getElementById('ar-cam-alt')].join(); });
  ck('앱 안 기록 칸: 「📷 찍기」 = 앱 안 카메라 단추 · 「카메라가 안 열리나요?」 0', r2, 'BUTTON,false');
  await X.p.evaluate(() => { document.querySelector('.ar-shot').click(); return 1; });
  await X.p.waitForFunction(() => { const v = document.getElementById('acc-cam-video'); return v && v.videoWidth > 0; }, {}, { timeout: 15000 }).catch(() => {});
  const r3 = await X.p.evaluate(() => { const v = document.getElementById('acc-cam-video'); const ok = !!(v && v.videoWidth > 0); const tr = _accCam && _accCam.stream && _accCam.stream.getVideoTracks()[0]; accCamClose(); return [ok, tr ? tr.readyState : 'none', !!document.getElementById('accrec-modal')].join(); });
  ck('기록 칸 「📷 찍기」 → 앱 안 카메라 · ✕ → 꺼짐 · 기록 칸 그대로', r3, 'true,ended,true');
  const r4 = await X.p.evaluate(async () => { if (!('BarcodeDetector' in window)) return 'BarcodeDetector 없음'; openBarcodeScan(); await new Promise((r) => setTimeout(r, 2500)); const tr = _bcStream && _bcStream.getVideoTracks()[0]; const on = tr && tr.readyState; closeBarcodeScan(); return [on, tr && tr.readyState].join(); });
  console.log('    바코드 스캔 켜고 끄기: ' + r4);
  await X.b.close();

  console.log('\n■ 2. 거절 → 기록 칸 + 까닭');
  sh('shell pm revoke ' + PKG + ' android.permission.CAMERA');
  sh('shell pm clear-permission-flags ' + PKG + ' android.permission.CAMERA user-set user-fixed');
  X = await launch();
  await X.p.evaluate(() => { accOpen(); document.getElementById('acc-rec').click(); });
  await sleep(2500);
  const t2 = tapText("Don.t allow|허용 안함|거부|Deny");
  await X.p.waitForFunction(() => !!document.getElementById('accrec-modal'), {}, { timeout: 15000 }).catch(() => {});
  s = await state(X.p);
  ck('OS 창 「허용 안 함」 → 기록 칸 · 까닭 「권한이 막혀 있어요 … 코스로드 …」', [!!t2, s.form, s.cam, /카메라 권한이 막혀 있어요/.test(s.why), /코스로드/.test(s.why)].join(), 'true,true,false,true,true');
  sh('shell screencap -p /sdcard/s94c2.png'); sh('pull /sdcard/s94c2.png "' + OUT + '/_emu94c_denied.png"');
  await X.b.close();
  sh('shell pm grant ' + PKG + ' android.permission.CAMERA');

  console.log('\n결과: ' + pass + ' / ' + (pass + fail) + (fail ? ' · 실패 ' + fail : ' 전부 통과'));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('X 멈춤: ' + (e && e.message)); process.exit(2); });
