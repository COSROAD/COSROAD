/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-S 정정3 — **측정 도구**(돌림판 밖 · 통과/실패 없음): f0ddd67(v408) 앱 vs 8eacbf3(v412) 앱이 rc-quick 에 보내는 본문을 나란히 놓고 다른 칸을 모두 적는다
   데이터 꼴(물류 · 사장님 업체 꼴): 거래처 4곳·6곳 · 업체 주소 = 거래처 한 곳(새마유통 · 운영 기록 좌표 그대로) · 회사 켬/끔 · 정한 순서 있음/없음 · 앞끝 고정 · 지금 기준 셈/업체 출발 최적화
   ★ 실제 티맵 0 — rc-quick 은 가로채서 본문만 적고 운영과 같은 거절(200 {ok:false,message:'T맵 오류 (400) 1100'})을 돌려준다(두 판 같은 답 → 그 뒤 요청도 같은 조건)
   ★ 쓰는 법: node tool91s_bodies.js > 표.txt  (COS_TOOL_OK=1 이면 거절 대신 정상 답 — 성공 뒤 이어지는 요청(경로 셈 등)도 본다) */
const { chromium } = require('playwright');
const fs = require('fs'), cp = require('child_process');
const ORG = [37.4205124958959, 126.6788953669];
const ALL = [['(주) 트라고', 37.4561, 126.7021], ['컬리 평택센터', 37.0123, 127.0567], ['컬리 김포물류센터', 37.6312, 126.6098], ['새마유통', ORG[0], ORG[1]], ['스마트상사', 37.4012, 126.7333], ['끝 곳', 37.4396186745083, 126.61695212921977]];
const REFS = ['f0ddd67', '8eacbf3'];
const OK = !!process.env.COS_TOOL_OK;
async function page(b, ref, n) {
  const file = COS_ROOT + '/_tool91s_' + ref + '.html';
  fs.writeFileSync(file, cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':index.html', { maxBuffer: 64 << 20 }));
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__req = []; p.__errs = []; p.__file = file;
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));   /* 먼저 건다 — 나중에 건 그물이 이긴다 */
  await p.route('https://cosroad.vercel.app/api/rc-quick', (r) => {
    const q = JSON.parse(r.request().postData() || '{}'); p.__req.push(q);
    if (!OK) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, message: 'T맵 오류 (400) 1100' }) });
    if (q.action === 'route') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, timeSec: 900 }) });
    const v = q.vias || []; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, order: q.action === 'optimize' ? v.map((_, i) => i) : undefined, stops: v.map((_, i) => ({ i, sec: 600 * (i + 1) })), endSec: 600 * (v.length + 1) }) });
  });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof optimizeRoute === 'function' && typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate(({ ORG, STOPS }) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._firstSyncOk = true; window._driverOrg = 'logistics_test';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: 'logistics', destLat: ORG[0], destLon: ORG[1], destName: '프리존', name: '시험' });
    currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1';
    currentCarId = 'car1'; currentCourseId = ''; currentDay = todayDay(); driveLeg = 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }]; courses = [];
    const D = todayDay();
    members = STOPS.map((s, i) => ({ id: i + 1, name: s[0], days: [D], courseId: '', carId: 'car1', phone: '010-1111-00' + String(i + 1).padStart(2, '0'), on: true, offOn: true, location: 'L' + (i + 1), lat: s[1], lon: s[2] }));
    const o = getFbOrgId(); localStorage.setItem('tkd_members__' + o, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + o, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + o, JSON.stringify(courses));
    ['tkd_eta_plan_', 'tkd_ret_off_', 'tkd_route_order_', 'tkd_route_fix_', 'tkd_depart_chain_', 'tkd_etanow_'].forEach((k) => { try { localStorage.removeItem(k + o); } catch (e) {} });
    window.showStatus = () => {}; window.alert = () => {}; window.showToast = () => {}; window.saveCarState = () => Promise.resolve(true);
    try { Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (ok) => ok({ coords: { latitude: ORG[0], longitude: ORG[1], accuracy: 10 } }), watchPosition: () => 1, clearWatch: () => {} }, configurable: true }); } catch (e) {}
    document.getElementById('drive-screen').style.display = 'flex'; renderDrive();
  }, { ORG, STOPS: ALL.slice(ALL.length - n) });   /* 4곳 = 뒤 넷(새마유통 포함) · 6곳 = 전부 */
  return { ctx, p };
}
/* 장면 — 두 판에 똑같이 */
const SCENES = [
  { k: '업체 출발 최적화 · 회사 켬', set: () => {} },
  { k: '업체 출발 최적화 · 회사 끔', set: () => { try { const a = loadRetOff(); a[routeOrderSlot()] = { day: todayStr() }; saveRetOffLocal(a); } catch (e) {} } },
  { k: '정한 순서 있음', set: () => { const ro = loadRouteOrder(); ro[routeOrderSlot()] = members.map((m) => String(m.id)).reverse(); saveRouteOrderLocal(ro); } },
  { k: '앞끝 고정(맨 끝)', set: () => { const fx = loadRouteFix(); fx[routeOrderSlot()] = { first: '', last: String(members[0].id) }; saveRouteFixLocal(fx); } },
  { k: '출발 알림 뒤 🔀(지금 기준 셈 · 회사 켬)', set: () => { window._departAt = Date.now(); } },
  { k: '출발 알림 뒤 🔀 · 회사 끔', set: () => { window._departAt = Date.now(); try { const a = loadRetOff(); a[routeOrderSlot()] = { day: todayStr() }; saveRetOffLocal(a); } catch (e) {} } },
  { k: '첫 곳 완료 뒤 🔀(지금 기준 셈)', set: () => { window._departAt = Date.now() - 600000; markDeliveryDone(members[0].id); } },
];
const flat = (o, pre, out) => { out = out || {}; Object.keys(o || {}).forEach((k) => { const v = o[k], kk = pre ? pre + '.' + k : k; if (v && typeof v === 'object') flat(v, kk, out); else out[kk] = v; }); return out; };
(async () => {
  const b = await chromium.launch();
  const out = [];
  try {
    for (const n of [4, 6]) for (const sc of SCENES) {
      const got = {};
      for (const ref of REFS) {
        const { ctx, p } = await page(b, ref, n);
        await p.evaluate(sc.set);
        await p.evaluate(() => { optimizedOrder = null; return optimizeRoute(); }); await new Promise((r) => setTimeout(r, 600));
        got[ref] = { req: p.__req.slice(), errs: p.__errs.slice() };
        await ctx.close(); try { fs.unlinkSync(p.__file); } catch (e) {}
      }
      out.push('━━ 거래처 ' + n + '곳 · ' + sc.k);
      const A = got[REFS[0]].req, B = got[REFS[1]].req;
      out.push('   요청 수  ' + REFS[0] + ' ' + A.length + ' · ' + REFS[1] + ' ' + B.length + '   (' + A.map((x) => x.action).join(',') + ' | ' + B.map((x) => x.action).join(',') + ')');
      for (let i = 0; i < Math.max(A.length, B.length); i++) {
        const fa = flat(A[i] || {}), fb = flat(B[i] || {}); const keys = Array.from(new Set(Object.keys(fa).concat(Object.keys(fb)))).sort();
        const diff = keys.filter((k) => JSON.stringify(fa[k]) !== JSON.stringify(fb[k]));
        out.push('   요청 ' + (i + 1) + ' ' + (A[i] ? A[i].action : '-') + ' / ' + (B[i] ? B[i].action : '-') + ' — 다른 칸 ' + diff.length + (diff.length ? '' : ' (바이트 같음: ' + (JSON.stringify(A[i]) === JSON.stringify(B[i])) + ')'));
        diff.forEach((k) => out.push('      · ' + k + ' : ' + JSON.stringify(fa[k]) + '  →  ' + JSON.stringify(fb[k])));
        const pick = (q) => q ? JSON.stringify({ action: q.action, sx: q.sx, sy: q.sy, sname: q.sname, ex: q.ex, ey: q.ey, ename: q.ename, veh: q.veh, vias: (q.vias || []).map((v) => v.name) }) : '-';
        out.push('      ' + REFS[0] + ' ' + pick(A[i])); out.push('      ' + REFS[1] + ' ' + pick(B[i]));
      }
      [REFS[0], REFS[1]].forEach((r) => { if (got[r].errs.length) out.push('   페이지 오류 ' + r + ': ' + got[r].errs.join(' | ')); });
    }
  } finally { await b.close(); REFS.forEach((r) => { try { fs.unlinkSync(COS_ROOT + '/_tool91s_' + r + '.html'); } catch (e) {} }); }
  console.log(out.join('\n'));
})().catch((e) => { console.error(e); process.exit(1); });
