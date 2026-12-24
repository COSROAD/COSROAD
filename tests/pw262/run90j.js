/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-J(v372) 실제 크롬 — 맨 앞·맨 끝 고정 + 나머지 자동 (90-I 틀을 그대로 씀)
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
  const M = [1, 2, 3, 4].map((i) => ({ id: i, name: '곳' + i, carId: 'car1', days: D, phone: '010-1111-000' + i, on: true, location: '주소' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, courseId: 'c1' }));
  M.push({ id: 5, name: '곳5', carId: 'car2', days: D, phone: '010-1111-0005', on: true, location: '주소5', lat: 37.5, lon: 126.8, courseId: 'c1' });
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
    window.showToast = function () {}; window.showStatus = function (m) { window.__st = m; }; if (typeof retOn === 'function') window.retOn = function () { return false; };   /* ★ 91-R: 90-J 호출 수(회사로 끔) 길 · 회사로 켬은 run91r */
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

const ids = (s) => s.list.join();
const pickFix = (p, which, name) => p.evaluate(({ which, name }) => {
  const rows = Array.from(document.querySelectorAll('.route-preview .route-stop'));
  const row = rows.find((r) => (r.querySelector('.stop-name') || {}).innerText === name);
  const b = row && Array.from(row.querySelectorAll('button')).find((x) => x.getAttribute('aria-label') === (which === 'first' ? '맨 앞 고정' : '맨 끝 고정'));
  if (b) b.click(); return !!b;
}, { which, name });
const fixRows = (p) => p.evaluate(() => Array.from(document.querySelectorAll('.route-preview .route-stop')).filter((r) => r.querySelector('button[aria-label="맨 앞 고정"]'))
  .map((r) => r.querySelector('.stop-name').innerText + ':' + Array.from(r.querySelectorAll('button')).filter((b) => /^✓/.test(b.textContent)).map((b) => b.getAttribute('aria-label')[2]).join('')).join(' '));

(async () => {
  const b = await chromium.launch();

  console.log('════ ① 관리자 — 업종 넷 × 390·PC');
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    for (const w of [390, 1280]) {
      const org = biz + '_acme', tag = (w === 390 ? '390' : 'PC ') + ' ' + biz.slice(0, 5);
      const p = await boot(b, { org, biz, w });
      await asAdmin(p, org, biz); await drive(p);
      await clickText(p, '✏ 순서 정하기');
      let modes = await p.evaluate(() => Array.from(document.querySelectorAll('.route-preview button')).map((x) => x.textContent.trim()).filter((t) => t === '직접 순서' || t === '앞·끝만 고정').join('|'));
      let s = await state(p);
      say(modes === '직접 순서|앞·끝만 고정' && s.ups.length === 4, tag + ' ★ 편집 — 고르기 둘 · 처음은 「직접 순서」(▲▼)', modes);
      await clickText(p, '앞·끝만 고정');
      say((await fixRows(p)) === '곳1: 곳2: 곳3: 곳4:', tag + ' ★ 「앞·끝만 고정」 — 줄마다 [맨 앞][맨 끝]', await fixRows(p));
      await pickFix(p, 'first', '곳3'); await pickFix(p, 'last', '곳1');
      say((await fixRows(p)) === '곳1:끝 곳2: 곳3:앞 곳4:', tag + '   곳3 맨 앞 · 곳1 맨 끝 고름', await fixRows(p));
      await pickFix(p, 'last', '곳3');
      say((await fixRows(p)) === '곳1: 곳2: 곳3:끝 곳4:', tag + '   한 곳은 앞·끝 둘 다 안 됨(곳3 을 끝으로 → 앞 풀림 · 곳1 끝 풀림)', await fixRows(p));
      await pickFix(p, 'last', '곳3');
      say((await fixRows(p)) === '곳1: 곳2: 곳3: 곳4:', tag + '   다시 누르면 풀림', await fixRows(p));
      await clickText(p, '취소'); s = await state(p);
      say(!/📌/.test(s.head) && ids(s) === '곳1,곳2,곳3,곳4', tag + '   취소 — 저장 0', ids(s));
      await clickText(p, '✏ 순서 정하기'); await clickText(p, '앞·끝만 고정'); await pickFix(p, 'first', '곳3'); await pickFix(p, 'last', '곳1'); await clickText(p, '저장');
      await p.waitForTimeout(300); s = await state(p);
      const key = await p.evaluate(() => routeOrderSlot().split('|').slice(1).join('|'));
      const doc = await p.evaluate((org) => { const d = window.__srv[org]['carState/car1'] || {}; return JSON.stringify({ f: d.routeFix || null, o: d.routeOrder || null }); }, org);
      say(/📌 맨 앞: 곳3 · 맨 끝: 곳1 — 나머지는 자동/.test(s.head) && /↺ 자동 순서로/.test(s.head) && s.btn === '🔀 최적화', tag + ' ★ 저장 — 「📌 맨 앞: 곳3 · 맨 끝: 곳1 — 나머지는 자동」 · ↺ · 「🔀 최적화」 그대로', s.head.replace(/\s+/g, ' ').slice(0, 70));
      say(ids(s) === '곳3,곳2,곳4,곳1' && s.cards.join() === '곳3,곳2,곳4,곳1', tag + ' ★ 목록·카드 — 맨 앞 곳3 · 맨 끝 곳1 · 가운데 차례 그대로', ids(s) + ' / ' + s.cards.join());
      say(doc === JSON.stringify({ f: { [key]: { first: '3', last: '1' } }, o: null }), tag + ' ★ 차량 문서 routeFix 한 칸(routeOrder 칸 없음)', doc);
      const lo0 = await p.evaluate(() => liveOrderIds().join(','));
      say(lo0 === '3,2,4,1', tag + '   위치 화면 순서 id(최적화 전) = 3,2,4,1', lo0);
      p.__rq.length = 0;
      await p.evaluate(async () => { _departAt = Date.now(); await optimizeRoute(); });
      s = await state(p);
      const rq = p.__rq.map((r) => r.action + ' ' + (r.sname || '').replace('시험업체(출발)', '업체') + '→' + r.ename + ' [' + (r.vias || []).map((v) => v.name).join(',') + ']').join(' | ');
      /* ★ 92-F: 학원·공공 등원은 끝(곳1) 뒤 「마지막 집 → 학원」 경로 셈 1번이 더 붙는다(사장님 12-24 13:15) */
      const _rq92f = (biz === 'academy' || biz === 'public') ? ' | route →undefined []' : '';
      say(rq === 'optimize 곳3→곳1 [곳2,곳4] | sequential 업체→곳1 [곳3,곳4,곳2]' + _rq92f, tag + ' ★ 🔀 최적화 — optimize 곳3→곳1 [가운데] + sequential 업체 출발(호출 2' + (_rq92f ? ' + 등원 학원 도착 route 1 · 92-F' : '') + ')', rq);
      say(ids(s) === '곳3,곳4,곳2,곳1' && s.cards.join() === '곳3,곳4,곳2,곳1' && Object.keys(JSON.parse(s.eta)).length === 4, tag + ' ★ 결과 — 곳3 · (T맵 가운데 곳4·곳2) · 곳1 · 도착 예정 넷', ids(s) + ' ' + s.eta);
      const tm = await p.evaluate(() => { window.__tn = []; window.tmapNavigate = function (h) { window.__tn.push(h); }; _tmapLastUrl = ''; openTmap(); const f = window.__tn.filter((x) => /^tmap:/.test(x)).pop() || '';   /* ★ 90-Y2: iframe 대신 주소 이동 한 자리 */ return decodeURIComponent(f); });
      say(/via1name=곳3/.test(tm) && /via2name=곳4/.test(tm) && /via3name=곳2/.test(tm) && /goalname=곳1/.test(tm), tag + ' ★ T맵 넘김 — 곳3→곳4→곳2→곳1', tm.slice(0, 80));
      const lv = await p.evaluate(() => { window.__lv = []; liveApi = function (b) { window.__lv.push(b); return Promise.resolve({ ok: true }); }; _live = { org: 'x', carId: 'car1', key: 'k' }; liveEta(); const o = (window.__lv[0] || {}).order; _live = null; return JSON.stringify(o); });
      say(lv === '["3","4","2","1"]', tag + ' ★ 위치 올리기(eta)에 순서 id — 위치 화면 번호가 이 차례', lv);
      say(p.__errs.length === 0 && (await overflow(p)) <= 0, tag + '   넘침 0 · 오류 0', p.__errs.join('|'));
      /* 직접 순서로 저장하면 고정이 지워진다 */
      await clickText(p, '✏ 순서 정하기');
      const m1 = await p.evaluate(() => _roMode);
      await clickText(p, '직접 순서'); await p.evaluate(() => routeEditMove(3, -1)); await clickText(p, '저장'); await p.waitForTimeout(300);
      const doc2 = await p.evaluate((org) => { const d = window.__srv[org]['carState/car1'] || {}; return JSON.stringify({ f: d.routeFix || null, o: d.routeOrder || null }); }, org);
      s = await state(p);
      say(m1 === 'fix' && doc2 === JSON.stringify({ f: {}, o: { [key]: s.list.map((x) => x.replace('곳', '')) } }) && /📌 직접 정한 순서/.test(s.head) && !/맨 앞:/.test(s.head), tag + ' ★ 고정 → 직접 순서 저장 = 고정 칸 지움 · 「📌 직접 정한 순서」', doc2);
      /* 다시 고정으로 저장하면 전체 순서가 지워진다 */
      await clickText(p, '✏ 순서 정하기'); await clickText(p, '앞·끝만 고정'); await pickFix(p, 'first', '곳2'); await clickText(p, '저장'); await p.waitForTimeout(300);
      const doc3 = await p.evaluate((org) => { const d = window.__srv[org]['carState/car1'] || {}; return JSON.stringify({ f: d.routeFix || null, o: d.routeOrder || null }); }, org);
      s = await state(p);
      say(doc3 === JSON.stringify({ f: { [key]: { first: '2', last: '' } }, o: {} }) && /📌 맨 앞: 곳2 — 나머지는 자동/.test(s.head), tag + ' ★ 고정 저장 = 전체 순서 지움 · 「📌 맨 앞: 곳2 — 나머지는 자동」', doc3);
      /* 맨 앞만 — optimize 곳2→가장 먼(곳4) + sequential */
      p.__rq.length = 0; await p.evaluate(async () => { optimizedOrder = null; renderDrive(); _departAt = Date.now(); await optimizeRoute(); });
      say(p.__rq.map((r) => r.action + ' ' + r.ename).join(' | ') === 'optimize 곳4 | sequential 곳4', tag + '   맨 앞만 — 끝 = 남은 곳 중 가장 먼 곳(곳4) · 호출 2', p.__rq.map((r) => r.action + ' ' + r.ename).join(' | '));
      /* ↺ — 둘 다 지움 */
      await clickText(p, '↺ 자동 순서로'); await p.evaluate(() => { document.getElementById('confirm-ok-btn').click(); }); await p.waitForTimeout(300);
      const doc4 = await p.evaluate((org) => { const d = window.__srv[org]['carState/car1'] || {}; return JSON.stringify({ f: d.routeFix || null, o: d.routeOrder || null }); }, org);
      s = await state(p);
      say(doc4 === '{"f":{},"o":{}}' && !/📌/.test(s.head), tag + ' ★ ↺ 자동 순서로 — 고정·순서 둘 다 지움', doc4);
      p.__rq.length = 0; await p.evaluate(async () => { await optimizeRoute(); });
      say(p.__rq.length === 1 && p.__rq[0].action === 'optimize' && p.__rq[0].sname === '시험업체(출발)', tag + '   지운 뒤 「🔀 최적화」 = 종전(업체 출발 optimize 1번)', p.__rq.map((r) => r.action).join(','));
      await p.__ctx.close();
    }
  }

  console.log(NL + '════ ② 기사·도우미 — 관리자가 정한 고정 그대로 · 저장은 자기 차량 문서');
  for (const biz of ['academy', 'logistics']) {
    for (const who of ['driver', 'helper']) {
      const org = biz + '_acme';
      const td = await (async () => { const p0 = await boot(b, { org, biz }); const d = await p0.evaluate(() => todayDay()); await p0.__ctx.close(); return d; })();
      const k = (biz === 'logistics' ? '-' : 'c1') + '|' + td + '|' + (biz === 'logistics' ? 'go' : 'pickup');
      const p = await boot(b, { org, biz, extra: { cs1: { routeFix: { [k]: { first: '4', last: '2' } } } } });
      await p.evaluate(async ({ org, who }) => {
        window.showToast = function () {};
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
      const tg = biz.slice(0, 5) + ' ' + who;
      say(ids(s) === '곳4,곳1,곳3,곳2' && /📌 맨 앞: 곳4 · 맨 끝: 곳2/.test(s.head), tg + ' ★ 관리자가 정한 고정 그대로(곳4 … 곳2)', ids(s));
      const hb = await p.evaluate(() => Array.from(document.querySelectorAll('.route-header button')).map((x) => x.textContent.trim()).join('|'));
      say(hb === '✏ 순서 정하기|↺ 자동 순서로', tg + '   머리 단추 ✏·↺ 둘(새 머리 단추 0)', hb);
      await clickText(p, '✏ 순서 정하기');
      say((await p.evaluate(() => _roMode)) === 'fix' && (await fixRows(p)) === '곳4:앞 곳1: 곳3: 곳2:끝', tg + '   편집을 열면 「앞·끝만 고정」 · 지금 고정 표시', await fixRows(p));
      await pickFix(p, 'last', '곳3'); await clickText(p, '저장'); await p.waitForTimeout(300);
      const doc = await p.evaluate((org) => JSON.stringify((window.__srv[org]['carState/car1'] || {}).routeFix || null), org);
      say(doc === JSON.stringify({ [k]: { first: '4', last: '3' } }), tg + ' ★ 기사 저장 → 자기 차량 문서 그 칸', doc);
      say(p.__errs.length === 0 && (await overflow(p)) <= 0, tg + '   넘침 0 · 오류 0', p.__errs.join('|'));
      await p.__ctx.close();
    }
  }

  console.log(NL + '════ ③ 그날 고정 곳 빠짐 · 남은 곳 = 고정뿐');
  {
    const org = 'academy_acme', biz = 'academy';
    const td = await (async () => { const p0 = await boot(b, { org, biz }); const d = await p0.evaluate(() => todayDay()); await p0.__ctx.close(); return d; })();
    const p = await boot(b, { org, biz, extra: { cs1: { routeFix: { ['c1|' + td + '|pickup']: { first: '3', last: '1' } } } } });
    await asAdmin(p, org, biz); await drive(p);
    await p.evaluate(() => { const st = loadRideState(); st[3] = { on: false, offDay: todayStr() }; localStorage.setItem('tkd_ridestate', JSON.stringify(st)); members = applyRideState(members); renderDrive(); });
    let s = await state(p);
    say(ids(s) === '곳2,곳4,곳1', '★ 맨 앞 고정 곳(곳3)이 오늘 빠짐 → 그 고정만 건너뜀 · 곳1 은 끝', ids(s));
    p.__rq.length = 0; await p.evaluate(async () => { _departAt = Date.now(); await optimizeRoute(); });
    say(p.__rq.map((r) => r.action + ' ' + (r.sname || '').replace('시험업체(출발)', '업체') + '→' + r.ename).join(' | ') === 'optimize 업체→곳1', '  최적화 — 맨 끝만 걸림 → 업체 출발 optimize 1번(끝 = 곳1)', p.__rq.map((r) => r.action).join(','));
    await p.evaluate(() => { const st = loadRideState(); st[2] = { on: false, offDay: todayStr() }; st[4] = { on: false, offDay: todayStr() }; st[3] = { on: true }; localStorage.setItem('tkd_ridestate', JSON.stringify(st)); members = applyRideState(members); optimizedOrder = null; renderDrive(); });
    p.__rq.length = 0; await p.evaluate(async () => { await optimizeRoute(); });
    s = await state(p);
    say(p.__rq.map((r) => r.action).join(',') === 'sequential,route' && ids(s) === '곳3,곳1', '★ 남은 곳 = 고정 둘(곳3·곳1)뿐 → 최적화 없이 sequential 1번 + 등원 학원 도착 route 1(92-F)', p.__rq.map((r) => r.action).join(',') + ' ' + ids(s));
    await p.__ctx.close();
  }

  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
