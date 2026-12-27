/* 코스로드94-C 측정 도구(묶음 아님) — 사진첩 고르기를 지금 APK 로 띄우고 받은 파일을 90초 기다린다 · 고르기는 사람이 화면에서(또는 adb input tap) */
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
  console.log('■ 3. 사진첩에서 여러 장 — 지금 APK(p.createIntent → parseResult)가 모두 돌려주나');
  sh('shell pm grant ' + PKG + ' android.permission.CAMERA');
  const X = await launch();
  await X.p.evaluate(() => { accOpen(); document.getElementById('acc-rec').click(); return 1; });
  await X.p.waitForFunction(() => !!document.getElementById('acc-cam-modal'), {}, { timeout: 15000 }).catch(() => {});
  await X.p.evaluate(() => { accCamDone(); window.__picked = null; const inp = document.querySelector('.ar-gal input'); const o = inp.onchange; inp.onchange = function () { window.__picked = Array.from(this.files).map((f) => f.name + ':' + f.size); if (o) o.call(this); }; inp.click(); return 1; });
  await sleep(4000);
  sh('shell screencap -p /sdcard/g1.png'); sh('pull /sdcard/g1.png "' + OUT + '/_emu94c_gal1.png"');
  const xml = ui(); fs.writeFileSync(OUT + '/_emu94c_gal1.xml', xml);
  console.log('    고르기 화면: ' + ((/package="([^"]+)"/.exec(xml) || [])[1] || '?'));
  console.log('READY'); 
  let got = null; for (let i = 0; i < 90 && !got; i++) { await sleep(1000); got = await X.p.evaluate(() => window.__picked ? JSON.stringify({ picked: window.__picked }) : ''); }
  await sleep(2500);
  console.log('    받은 파일: ' + (got || '없음(90초)') + ' · 담김 ' + await X.p.evaluate(() => JSON.stringify({ whole: (_accRec.pend.whole || []).length, bad: (_accRec.bad || {}).whole || 0 })));
  process.exit(0);
})().catch((e) => { console.log('X 멈춤: ' + (e && e.message)); process.exit(2); });
