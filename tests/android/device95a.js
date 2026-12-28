/* 코스로드95-A 측정 도구(묶음 아님 · 돌림판에 적지 않는다) — **지금 APK 그대로** 에뮬레이터에서 택배 배송완료 사진(앱 안 카메라)을 잰다.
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
  sh("shell \"run-as " + PKG + " rm -rf 'app_webview/Default/Service Worker' 'app_webview/Default/HTTP Cache' 'app_webview/Default/Code Cache' cache\"");
  sh('shell am start -n ' + PKG + '/.MainActivity --es startUrl "' + START + '"');
  await sleep(6000);
  tapText('Wait|대기');
  const pid = sh('shell pidof ' + PKG).trim();
  sh('forward --remove-all');
  sh('forward tcp:9333 localabstract:webview_devtools_remote_' + pid);
  const p = await cdpPage();
  const b = { close: async () => p.close() };
  await p.waitForFunction(() => typeof dlvCamOpen === 'function', {}, { timeout: 30000 });
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'delivery'; window._firstSyncOk = true; window.DLV_PHOTO_ORGS = ['*'];   /* ★ 95-C: 깃발 밖 업체라 전체로 엶 */ window._driverOrg = 'delivery_t95a'; window._isDriverAcct = true; window._driverCarId = 'car1';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'delivery', name: '시험택배' });
    currentMode = 'driver'; currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay();
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001' }]; courses = [];
    const t = todayStr(), d = todayDay();
    members = [{ id: 1, name: '가', carId: 'car1', location: '주소1', lat: 37.41, lon: 126.6, phone: '010-1000-0001', days: [d], dlv: t, courier: '04', invoice: 'A1', ordNo: '', on: true }];
    localStorage.setItem('tkd_members', JSON.stringify(members));
    localStorage.removeItem(deliveryDoneKey()); localStorage.removeItem(deliveryPhKey()); localStorage.removeItem(dlvPhQKey());
    window.alert = () => {}; window.showToast = () => {}; window.saveCarState = async () => true;
    window.__kakao = []; window.sendKakaoAlimtalk = (m) => window.__kakao.push(m.id); window.loadAligoSettings = () => {};
    window.tmapAfterDone = () => {}; window.departChainNext = () => {}; window.liveLegOn = () => {};
    window.__st = {}; window._storage = {};
    window._storageFns = { storageRef: (s, path) => ({ path }), uploadString: async (ref, data) => { window.__st[ref.path] = data.length; return { ref }; },
      getDownloadURL: async (ref) => 'https://fs.example/' + ref.path, deleteObject: async () => {} };   /* 가짜 Storage — 실제 올리기 0 */
    renderDrive();
  });
  return { b, p };
}
const state = (p) => p.evaluate(() => ({ cam: !!document.getElementById('dlv-cam-modal'), vw: (document.getElementById('dlv-cam-video') || {}).videoWidth || 0,
  msg: (document.getElementById('dlv-cam-msg') || {}).textContent || '', done: Object.keys(loadDeliveryDone()).join(','), rec: JSON.stringify(loadDeliveryPh()), k: window.__kakao.join(',') }));

(async () => {
  console.log('■ 0. 지금 APK');
  console.log('    ' + sh('shell dumpsys package ' + PKG).split('\n').filter((l) => /versionName|versionCode/.test(l)).map((l) => l.trim()).join(' · '));
  console.log('\n■ 1. 권한 없음 → 배송완료 → OS 허락 창 → 허용 → 앱 안 카메라 → 찍기 → 이 사진으로 완료');
  sh('shell pm revoke ' + PKG + ' android.permission.CAMERA');
  let X = await launch();
  ck('앱 안(다리) · https://cosroad.com · 보안 맥락', await X.p.evaluate(() => [isNativeApp(), location.origin, isSecureContext].join()), 'true,https://cosroad.com,true');
  await X.p.evaluate(() => { sendDeliveryDone(1, true); });
  await sleep(2500);
  const t1 = tapText('While using the app|앱 사용 중에만 허용|Allow|허용');
  ck('OS 카메라 허락 창 → 「허용」', !!t1, true);
  await X.p.waitForFunction(() => { const v = document.getElementById('dlv-cam-video'); return v && v.videoWidth > 0; }, {}, { timeout: 15000 }).catch(() => {});
  await sleep(2000);
  let s = await state(X.p);
  ck('누름 한 번 → 앱 안 카메라(영상) · 아직 완료 아님', [s.cam, s.vw > 0, s.done].join(), 'true,true,');
  sh('shell screencap -p /sdcard/s95a.png'); sh('pull /sdcard/s95a.png "' + OUT + '/_emu95a_cam.png"');
  const r = await X.p.evaluate(async () => {
    const w = (ms) => new Promise((r) => setTimeout(r, ms));
    dlvCamShot(); await w(300);
    const bytes = dlvDataBytes(_dlvCam.shot);
    const sz = await new Promise((r) => { const im = new Image(); im.onload = () => r(im.width + 'x' + im.height); im.src = _dlvCam.shot; });
    const tr = _dlvCam.stream.getVideoTracks()[0];
    dlvCamUse(); await w(600);
    return { bytes, sz, ended: tr.readyState, done: Object.keys(loadDeliveryDone()).join(','), k: window.__kakao.join(','), q: dlvPhQueue().length, up: Object.keys(window.__st).length, rec: JSON.stringify(loadDeliveryPh()) };
  });
  ck('찍기 → 이 사진으로 완료 → 완료 · 알림 1 · 카메라 꺼짐 · 올림(가짜) · 줄 0', [r.done, r.k, r.ended, r.up, r.q].join(), '1,1,ended,1,0');
  ck('사진 300KB 아래 · 긴 쪽 1280 이하', r.bytes > 0 && r.bytes <= 300 * 1024 && Math.max.apply(null, r.sz.split('x').map(Number)) <= 1280, true);
  console.log('    (사진 ' + r.sz + ' · ' + r.bytes + 'B)');
  await X.b.close();

  console.log('\n■ 2. 거절 → 까닭 + 사진 없이 완료');
  sh('shell pm revoke ' + PKG + ' android.permission.CAMERA');
  sh('shell pm clear-permission-flags ' + PKG + ' android.permission.CAMERA user-set user-fixed');
  X = await launch();
  await X.p.evaluate(() => { sendDeliveryDone(1, true); });
  await sleep(2500);
  const t2 = tapText("Don.t allow|허용 안함|거부|Deny");
  await X.p.waitForFunction(() => /카메라 권한이 막혀 있어요/.test((document.getElementById('dlv-cam-msg') || {}).textContent || ''), {}, { timeout: 15000 }).catch(() => {});
  s = await state(X.p);
  ck('「허용 안 함」 → 까닭(코스로드 권한 안내) · 「사진 없이 완료」', [!!t2, /카메라 권한이 막혀 있어요/.test(s.msg), /코스로드/.test(s.msg), /사진 없이 완료/.test(s.msg)].join(), 'true,true,true,true');
  sh('shell screencap -p /sdcard/s95a2.png'); sh('pull /sdcard/s95a2.png "' + OUT + '/_emu95a_denied.png"');
  await X.p.evaluate(() => { document.querySelector('#dlv-cam-skip button').click(); });
  await sleep(500);
  s = await state(X.p);
  ck('사진 없이 완료 → 완료 · w denied · 알림 1', [s.done, /"w":"denied"/.test(s.rec), s.k].join(), '1,true,1');
  await X.b.close();
  sh('shell pm grant ' + PKG + ' android.permission.CAMERA');
  console.log('    운영 서버로 간 요청: 0 (cosroad.com 은 작업 폴더 파일로 답함 ' + REQ.cosroad + '건 · 그 밖 막음 ' + REQ.other + '건)');
  console.log('\n결과: ' + pass + ' / ' + (pass + fail) + (fail ? ' · 실패 ' + fail : ' 전부 통과'));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('X 멈춤: ' + (e && e.message)); process.exit(2); });
