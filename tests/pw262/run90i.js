/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-I(v371) 실제 크롬 — 경유지 순서 직접 정하기
   ① 업종 넷 × 390·PC (관리자): 「✏ 순서 정하기」 → ▲▼(첫 ▲·끝 ▼ 흐림) → 저장 → 📌 · 순서 목록·카드·T맵 넘김 차례 ·
      차량 문서(carState)에 그 칸 하나 · 「🔀 도착 예정 셈」 → 서버 sequential(보낸 차례 그대로) → 도착 예정 · 취소 · ↺ 자동 순서로(확인 창) · 넘침·오류 0
   ② 칸이 따로 — 요일·픽업/하차(학원·공공)·차량 탭을 바꾸면 정한 순서 없음 · 돌아오면 그대로
   ③ 기사·도우미 — 관리자가 정한 순서를 그대로 보고(같은 값) · 「✏ 순서 정하기」 하나 · 저장하면 자기 차량 문서에
   ④ 새로 생긴 곳은 끝에 + 안내 · 도착 예정 실패 → 순서 그대로 · 도착 예정 없음(직선 정렬 0)
   ★ 바깥 요청 차단 · rc-quick 은 가짜(진짜 T맵 0) · 실서버 0 */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(66) + (got == null ? '' : String(got).slice(0, 110))); };

function seed(org, biz, extra) {
  const D = ['월', '화', '수', '목', '금', '토', '일'];
  const M = [1, 2, 3].map((i) => ({ id: i, name: '곳' + i, carId: 'car1', days: D, phone: '010-1111-000' + i, on: true, location: '주소' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, courseId: 'c1' }));
  M.push({ id: 4, name: '곳4', carId: 'car2', days: D, phone: '010-1111-0004', on: true, location: '주소4', lat: 37.5, lon: 126.8, courseId: 'c1' });
  const CO = [{ id: 'c1', name: '오전반', depart: '10:00', arrive: '11:00' }, { id: 'c2', name: '오후반', depart: '14:00', arrive: '15:00' }];
  const CARS = [{ id: 'car1', name: '1호차', driver: '문기사', phone: '010-9999-0000' }, { id: 'car2', name: '2호차', driver: '김기사', phone: '010-9999-0001' }];
  const ORGSET = { name: '시험업체', bizType: biz, destName: '시험업체', destLat: 37.44, destLon: 126.65 };
  const CS1 = Object.assign({ ride: {}, rideOff: {}, carlog: { records: [], plans: {} }, delivDone: {}, dropDone: {}, att: {} }, (extra && extra.cs1) || {});
  return `(function(){
  window.__srv={}; window.__srv['${org}']={ 'data/members': ${JSON.stringify(M)}, 'data/cars': ${JSON.stringify(CARS)}, 'data/courses': ${JSON.stringify(biz === 'delivery' ? [] : CO)},
    'data/org': ${JSON.stringify(ORGSET)}, 'data/orgDriver': ${JSON.stringify(ORGSET)}, 'data/migration': { carState:true, at:1 },
    'data/staff': [], 'data/staffAtt': {}, 'data/notices': [], 'data/payments': {}, 'data/driverPay': {}, 'data/payrollManual': {},
    'carState/car1': ${JSON.stringify(CS1)}, 'carState/car2': { ride:{}, rideOff:{}, carlog:{records:[],plans:{}}, delivDone:{}, dropDone:{}, att:{} },
    'carData/car1': { members: ${JSON.stringify(M.filter((m) => m.carId === 'car1'))}, cars: ${JSON.stringify(CARS)}, courses: ${JSON.stringify(biz === 'delivery' ? [] : CO)} },
    'drivers/drv_${org}_car1': { carId:'car1', ownerUid:'OWNER' } };
  window._db={}; window._fbReady=true;
  function boxOf(o){ window.__srv[o]=window.__srv[o]||{}; return window.__srv[o]; }
  function pathOf(a){ return Array.prototype.slice.call(a,1); }
  function dec(d){ return (d && d.value!==undefined && Object.keys(d).length<=2 && typeof d.value==='string' && /^[\\[{]/.test(d.value))? JSON.parse(d.value) : d; }
  function snapOf(b,k){ var h=Object.prototype.hasOwnProperty.call(b,k); var v=b[k]; return { exists:function(){return h;}, id:k.split('/').pop(), data:function(){ return (k.indexOf('drivers/')===0)?JSON.parse(JSON.stringify(v)):{value:JSON.stringify(v)}; } }; }
  window._firestore={ doc:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/')}; },
    collection:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/'), col:true}; },
    getDoc:async function(ref){ return snapOf(boxOf(ref.org), ref.key); },
    getDocs:async function(ref){ var b=boxOf(ref.org), pre=ref.key+'/'; var ks=Object.keys(b).filter(function(k){ return k.indexOf(pre)===0 && k.slice(pre.length).indexOf('/')<0; });
      var docs=ks.map(function(k){ return snapOf(b,k); }); return { forEach:function(cb){ docs.forEach(cb); }, docs:docs, size:ks.length, empty:!ks.length }; },
    setDoc:async function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); }, updateDoc:async function(){}, deleteDoc:async function(ref){ delete boxOf(ref.org)[ref.key]; },
    deleteField:function(){}, serverTimestamp:function(){ return Date.now(); },
    runTransaction:async function(db,fn){ return await fn({ get:async function(ref){ return snapOf(boxOf(ref.org), ref.key); }, set:function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); }, update:function(){}, delete:function(){} }); },
    onSnapshot:function(){ return function(){}; }, query:function(){ return arguments[0]; }, where:function(){ return {}; }, orderBy:function(){ return {}; }, limit:function(){ return {}; } };
  window.alert=function(m){ (window.__a=window.__a||[]).push(String(m)); }; window.confirm=function(){return true;}; window.open=function(){return null;};
})();`;
}
async function boot(b, opt) {
  const ctx = await b.newContext({ viewport: { width: opt.w || 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__rq = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  await p.addInitScript(seed(opt.org, opt.biz, opt.extra));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/rc-quick', async (r) => {
    let bd = {}; try { bd = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    p.__rq.push(bd);
    const H = { 'Access-Control-Allow-Origin': '*' };
    if (opt.seqFail && bd.action === 'sequential') return r.fulfill({ status: 200, contentType: 'application/json', headers: H, body: JSON.stringify({ ok: false, message: 'T맵 오류 (500)' }) });
    const n = (bd.vias || []).length;
    const stops = (bd.vias || []).map((v, i) => ({ i: i, sec: 300 * (i + 1) }));
    const order = bd.action === 'optimize' ? (bd.vias || []).map((v, i) => i).reverse() : (bd.vias || []).map((v, i) => i);
    return r.fulfill({ status: 200, contentType: 'application/json', headers: H, body: JSON.stringify({ ok: true, order: order, timeSec: 600 * (n + 1), distanceM: 1000, stops: bd.action === 'optimize' ? order.map((i, k) => ({ i: i, sec: 300 * (k + 1) })) : stops, endSec: 300 * (n + 1) }) });
  });
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof routeEditStart === 'function', {}, { timeout: 25000 });
  p.__ctx = ctx;
  return p;
}
async function asAdmin(p, org, biz) {
  await p.evaluate(async ({ org, biz }) => {
    window.showToast = function (m) { window.__toast = String(m); }; window.showStatus = function (m) { window.__st = m; };   /* ★ 91-T: 셈 실패 안내는 토스트 — 글을 받아 둔다 */
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    window._userBizType = biz; currentMode = 'admin';
    window._userPaidUntil = Date.now() + 9e9; window._userUid = 'OWNER'; window._userOrgId = org;
    try { initApp(); } catch (e) {}
    for (let i = 0; i < 80 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 300));
  }, { org, biz });
}
const drive = (p) => p.evaluate(() => { currentTab = 'drive'; currentCarId = 'car1'; currentCourseId = (courses[0] || {}).id || ''; currentDay = todayDay(); optimizedOrder = null; etaMap = {}; renderDrive(); });
const state = (p) => p.evaluate(() => {
  const head = (document.querySelector('.route-header') || {}).innerText || '';
  const list = Array.from(document.querySelectorAll('.route-preview .route-stop .stop-name')).map((x) => x.innerText).filter((t) => /^\d+\./.test(t)).map((t) => (t.match(/곳\d/) || [''])[0]);
  const cards = Array.from(document.querySelectorAll('.section .student-card, .section [class*="card"]')).map((x) => (x.innerText.match(/곳\d/) || [''])[0]).filter(Boolean);
  const ups = Array.from(document.querySelectorAll('button[aria-label="위로"]')).map((b) => b.style.opacity || '1');
  const dns = Array.from(document.querySelectorAll('button[aria-label="아래로"]')).map((b) => b.style.opacity || '1');
  return { head, list, cards: Array.from(new Set(cards)), ups, dns, btn: (document.getElementById('optimize-btn') || {}).textContent, eta: JSON.stringify(etaMap) };
});
const clickText = (p, t) => p.evaluate((t) => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

(async () => {
  const b = await chromium.launch();

  console.log('════ ① 관리자 — 업종 넷 × 390·PC');
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    for (const w of [390, 1280]) {
      const org = biz + '_acme', tag = (w === 390 ? '390' : 'PC ') + ' ' + biz.slice(0, 5);
      const p = await boot(b, { org, biz, w });
      await asAdmin(p, org, biz); await drive(p);
      let s = await state(p);
      say(/✏ 순서 정하기/.test(s.head) && !/📌/.test(s.head) && s.btn === '🔀 최적화' && s.list.join() === '곳1,곳2,곳3', tag + ' ★ 처음 — 「✏ 순서 정하기」 · 📌 없음 · 「🔀 최적화」', s.list.join());
      await clickText(p, '✏ 순서 정하기'); s = await state(p);
      say(s.ups.length === 3 && s.ups[0] === '0.3' && s.dns[2] === '0.3' && s.ups[1] === '1', tag + ' ★ 편집 — ▲▼ 셋 · 첫 ▲·끝 ▼ 흐림', s.ups.join('/') + ' ' + s.dns.join('/'));
      await p.evaluate(() => { routeEditMove(2, -1); routeEditMove(1, -1); });   /* 곳3 을 맨 위로 */
      s = await state(p); say(s.list.join() === '곳3,곳1,곳2', tag + '   ▲ 두 번 → 곳3·곳1·곳2', s.list.join());
      await clickText(p, '취소'); s = await state(p);
      say(s.list.join() === '곳1,곳2,곳3' && !/📌/.test(s.head), tag + '   취소 — 원래대로 · 저장 0', s.list.join());
      await clickText(p, '✏ 순서 정하기'); await p.evaluate(() => { routeEditMove(2, -1); routeEditMove(1, -1); }); await clickText(p, '저장');
      await p.waitForTimeout(300); s = await state(p);
      const doc = await p.evaluate((org) => JSON.stringify((window.__srv[org]['carState/car1'] || {}).routeOrder || null), org);
      const key = await p.evaluate(() => routeOrderSlot().split('|').slice(1).join('|'));
      say(/📌 직접 정한 순서/.test(s.head) && /↺ 자동 순서로/.test(s.head) && s.list.join() === '곳3,곳1,곳2', tag + ' ★ 저장 — 📌 · ↺ · 목록 곳3·곳1·곳2', s.head.replace(/\s+/g, ' ').slice(0, 60));
      say(s.cards.join() === '곳3,곳1,곳2', tag + ' ★ 카드도 그 차례', s.cards.join());
      say(doc === JSON.stringify({ [key]: ['3', '1', '2'] }), tag + ' ★ 차량 문서 carState/car1.routeOrder 한 칸', doc);
      say(s.btn === '🔀 도착 예정 셈', tag + ' ★ 아래 단추 「🔀 도착 예정 셈」', s.btn);
      const tm = await p.evaluate(() => { window.__tn = []; window.tmapNavigate = function (h) { window.__tn.push(h); }; _tmapLastUrl = ''; openTmap(); const f = window.__tn.filter((x) => /^tmap:/.test(x)).pop() || '';   /* ★ 90-Y2: iframe 대신 주소 이동 한 자리 */ return decodeURIComponent(f); });
      say(/via1name=곳3/.test(tm) && /via2name=곳1/.test(tm) && /goalname=곳2/.test(tm), tag + ' ★ T맵 넘김 — 곳3 → 곳1 → 곳2(도착)', tm.slice(0, 90));
      p.__rq.length = 0;
      await p.evaluate(async () => { _departAt = Date.now(); await optimizeRoute(); });   /* 택배는 코스가 없어 출발 시각 = 출발 알림 누른 때 */
      s = await state(p);
      const rq = p.__rq[0] || {};
      say(rq.action === 'sequential' && (rq.vias || []).map((v) => v.name).join() === '곳3,곳1' && rq.ename === '곳2', tag + ' ★ 서버 sequential — 보낸 차례 그대로(도착 곳2)', rq.action + ' ' + (rq.vias || []).map((v) => v.name).join());
      say(s.list.join() === '곳3,곳1,곳2' && Object.keys(JSON.parse(s.eta)).length === 3 && /✅ 도착 예정 셈함/.test(s.head), tag + ' ★ 순서 그대로 · 도착 예정 셋 · 「✅ 도착 예정 셈함」', s.eta);
      if (biz === 'logistics' || biz === 'delivery') {
        const sh = await p.evaluate(() => { showSharePanel(); const t = (document.getElementById('share-content') || {}).innerText || ''; try { closeShare(); } catch (e) {} return t; });
        const last = await p.evaluate(() => etaMap[2]);
        say(new RegExp('마지막 곳 도착 예정: ' + last).test(sh), tag + '   운행 안내 글 — 마지막 곳(곳2) 도착 예정', last);
      }
      say(p.__errs.length === 0 && (await overflow(p)) <= 0, tag + '   넘침 0 · 오류 0', p.__errs.join('|'));
      /* ② 칸이 따로 */
      const other = await p.evaluate(() => {
        const r = {};
        currentDay = (todayDay() === '월') ? '화' : '월'; optimizedOrder = null; renderDrive(); r.day = !!routeOrderNow();
        currentDay = todayDay(); currentCarId = 'car2'; renderDrive(); r.car = !!routeOrderNow();
        currentCarId = 'car1'; if (typeof isDropLeg === 'function' && (getBizType() === 'academy' || getBizType() === 'public')) { driveLeg = 'dropoff'; renderDrive(); r.leg = !!routeOrderNow(); driveLeg = 'pickup'; }
        renderDrive(); r.back = !!routeOrderNow(); return r;
      });
      say(other.day === false && other.car === false && other.leg !== true && other.back === true, tag + ' ★ 요일·차량·구간 칸 따로 · 돌아오면 그대로', JSON.stringify(other));
      /* ↺ 자동 순서로 — 확인 창 */
      await clickText(p, '↺ 자동 순서로');
      const modal = await p.evaluate(() => { const m = document.getElementById('confirm-modal'); return m && getComputedStyle(m).display !== 'none'; });
      await p.evaluate(() => { document.getElementById('confirm-ok-btn').click(); }); await p.waitForTimeout(300);
      s = await state(p);
      const doc2 = await p.evaluate((org) => JSON.stringify((window.__srv[org]['carState/car1'] || {}).routeOrder || null), org);
      say(modal && !/📌/.test(s.head) && s.btn === '🔀 최적화' && doc2 === '{}', tag + ' ★ ↺ 확인 창 → 지움 · 「🔀 최적화」 · 문서 칸 비움', doc2);
      p.__rq.length = 0; await p.evaluate(async () => { await optimizeRoute(); });
      say((p.__rq[0] || {}).action === 'optimize', tag + '   지운 뒤 「🔀 최적화」 = 종전 optimize', (p.__rq[0] || {}).action);
      await p.__ctx.close();
    }
  }

  console.log(NL + '════ ③ 기사·도우미 — 관리자가 정한 순서 그대로 · 저장은 자기 차량 문서');
  for (const biz of ['academy', 'logistics']) {
    for (const who of ['driver', 'helper']) {
      const org = biz + '_acme';
      const td = await (async () => { const p0 = await boot(b, { org, biz }); const d = await p0.evaluate(() => todayDay()); await p0.__ctx.close(); return d; })();
      const k = (biz === 'logistics' ? '-' : 'c1') + '|' + td + '|' + (biz === 'logistics' ? 'go' : 'pickup');
      const p = await boot(b, { org, biz, extra: { cs1: { routeOrder: { [k]: ['2', '3', '1'] } } } });
      await p.evaluate(async ({ org, who }) => {
        window.showToast = function (m) { window.__toast = String(m); };
        const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
        const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
        currentMode = 'driver'; window._isDriverAcct = true; window._driverOrg = org; window._driverCarId = 'car1';
        if (who === 'helper') window._isHelperAcct = true;
        try { initApp(); } catch (e) {}
        for (let i = 0; i < 80 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
        await new Promise((r) => setTimeout(r, 400));
        currentTab = 'drive'; currentCarId = 'car1'; currentCourseId = (courses[0] || {}).id || ''; currentDay = todayDay(); renderDrive();
      }, { org, who });
      let s = await state(p);
      say(s.list.join() === '곳2,곳3,곳1' && /📌 직접 정한 순서/.test(s.head) && /✏ 순서 정하기/.test(s.head), biz.slice(0, 5) + ' ' + who + ' ★ 관리자가 정한 순서 그대로 · 📌 · ✏ 단추', s.list.join());
      const extraBtns = await p.evaluate(() => Array.from(document.querySelectorAll('.route-header button')).map((x) => x.textContent.trim()).join('|'));
      say(extraBtns === '✏ 순서 정하기|↺ 자동 순서로', biz.slice(0, 5) + ' ' + who + '   머리 단추는 ✏·↺ 둘뿐', extraBtns);
      await clickText(p, '✏ 순서 정하기'); await p.evaluate(() => routeEditMove(0, 1)); await clickText(p, '저장'); await p.waitForTimeout(300);
      const doc = await p.evaluate((org) => JSON.stringify((window.__srv[org]['carState/car1'] || {}).routeOrder || null), org);
      say(doc === JSON.stringify({ [k]: ['3', '2', '1'] }), biz.slice(0, 5) + ' ' + who + ' ★ 기사 저장 → 자기 차량 문서 그 칸', doc);
      say(p.__errs.length === 0 && (await overflow(p)) <= 0, biz.slice(0, 5) + ' ' + who + '   넘침 0 · 오류 0', p.__errs.join('|'));
      await p.__ctx.close();
    }
  }

  console.log(NL + '════ ④ 새 곳 끝에 · 도착 예정 실패');
  {
    const org = 'academy_acme', biz = 'academy';
    const td = await (async () => { const p0 = await boot(b, { org, biz }); const d = await p0.evaluate(() => todayDay()); await p0.__ctx.close(); return d; })();
    const p = await boot(b, { org, biz, seqFail: true, extra: { cs1: { routeOrder: { ['c1|' + td + '|pickup']: ['3', '1'] } } } });
    await asAdmin(p, org, biz); await drive(p);
    let s = await state(p);
    const note = await p.evaluate(() => document.body.innerText.indexOf('＋새로 추가된 곳 1곳은 끝에 붙였어요') >= 0);
    say(s.list.join() === '곳3,곳1,곳2' && note, '★ 정한 [곳3,곳1] + 새 곳2 → 끝에 · 「＋새로 추가된 곳 1곳」', s.list.join());
    await p.evaluate(() => { const st = loadRideState(); st[1] = { on: false, offDay: todayStr() }; localStorage.setItem('tkd_ridestate', JSON.stringify(st)); members = applyRideState(members); renderDrive(); });
    s = await state(p);
    say(s.list.join() === '곳3,곳2', '  오늘 뺀 곳(곳1 탑승 토글 꺼짐) 건너뜀', s.list.join());
    await p.evaluate(() => { const st = loadRideState(); st[1] = { on: true }; localStorage.setItem('tkd_ridestate', JSON.stringify(st)); members = applyRideState(members); renderDrive(); });
    await p.evaluate(async () => { await optimizeRoute(); });
    s = await state(p);
    /* ★ 91-T(v413): 실패 안내는 토스트(route-fail)로 옮겼다 · 차례·예정은 그대로 */ const st = await p.evaluate(() => window.__toast || window.__st || '');
    say(s.list.join() === '곳3,곳1,곳2' && s.eta === '{}' && /순서는 정한 그대로/.test(st), '★ 도착 예정 실패 → 순서 그대로 · 도착 예정 없음 · 안내', st);
    await p.__ctx.close();
  }

  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
