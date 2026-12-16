/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* v326(코스로드79-C) 실제 크롬 — 운행 적용 (legView 두 다리 · 명단 · 사본 · 오늘 아닌 요일)
   ⓐ **요일 탭을 바꿔 가며** — 명단·카드 주소·최적화 지점 좌표·티맵 목적지가 **그날 값**
   ⓑ **기본만 있는 «회원» 은 v325 와 같다**(대조)
   ⓒ 보완 D — 오늘 아닌 요일이면 배너 + 단추 흐림 + **요청 0건**
   ⓓ 기사 폰 사본 — **합집합** + `byDay`·`aloneDrop` 두 칸(실제 `rebuildCarData`)
   ⓔ 보완 B — 차량·코스 삭제 뒤 `byDay` 정리 · **빠른 배정은 기본만**
   ⓕ 🚶 한 글자 · 「⚠ 위치 확인 필요」 · 최적화에서 빠진다
   ⓖ 물류·택배 변화 0   ⓗ 네 화면 크기 · 콘솔 오류 0
   ★ 바깥 요청 전부 차단 · Firestore 가짜 — 실제 쓰기 0 · 발송 0 */
const { chromium } = require('playwright');
const APP = 'file:///' + COS_ROOT + '/index.html';
const NL = String.fromCharCode(10);
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
/* ★ 80-C: 브라우저 시계와 **같은 날**(월요일)로 고정 — 실제 시계를 보면 요일마다 결과가 갈린다 */
const TODAY = '월';
let bad = 0;
const say = (ok, m, x) => { if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + m + (x === undefined ? '' : '   ' + x)); };

/* 씨앗 — 「화요일만 다른」 «회원», 기본만 있는 «회원», 좌표 없는 «회원» */
const D5 = ['월', '화', '수', '목', '금', '토', '일'];
const MEM = [
  { id: 1, name: '가하은', carId: 'car1', carIdDrop: '', courseId: 'c1', days: D5, on: true,
    location: '기본픽업', addrDetail: '', lat: 37.41, lon: 126.68, phone: '010-1',
    dropLocation: '기본하차', dropLat: 37.42, dropLon: 126.69, aloneDrop: false,
    byDay: { 화: { courseId: 'c2', carId: 'car2', carIdDrop: 'car3',
      pickLoc: '피아노학원', pickDetail: '', pickLat: 37.51, pickLon: 126.71,
      dropLoc: '할머니집', dropDetail: '', dropLat: 37.52, dropLon: 126.72 } } },
  { id: 2, name: '나다은', carId: 'car1', carIdDrop: '', courseId: 'c1', days: D5, on: true,
    location: '늘같은집', addrDetail: '202호', lat: 37.43, lon: 126.66, phone: '010-2',
    dropLocation: '', dropLat: null, dropLon: null },
  { id: 3, name: '다가을', carId: 'car1', carIdDrop: '', courseId: 'c1', days: D5, on: true,
    location: '좌표없는곳', addrDetail: '', lat: null, lon: null, phone: '010-3',
    dropLocation: '', dropLat: null, dropLon: null, aloneDrop: true }
];
const CARS = [{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }, { id: 'car3', name: '3호차' }];
const COURSES = [{ id: 'c1', name: '3시반', depart: '15:00', arrive: '15:40' },
                 { id: 'c2', name: '5시반', depart: '17:00', arrive: '17:40' }];
const ORG = { name: 'A학원', bizType: 'academy', destName: 'A학원', destLat: 37.44, destLon: 126.65 };

const seed = `(function(){
  var EMPTY={ ride:{}, rideOff:{}, carlog:{records:[],plans:{}}, delivDone:{}, dropDone:{}, att:{} };
  window.__srv={ t1:{
    'data/members': ${JSON.stringify(MEM)}, 'data/cars': ${JSON.stringify(CARS)},
    'data/courses': ${JSON.stringify(COURSES)}, 'data/org': ${JSON.stringify(ORG)},
    'data/orgDriver': ${JSON.stringify(ORG)}, 'data/migration': { carState:true, at:1 },
    'data/staff': [], 'data/staffAtt': {},
    'carState/car1': EMPTY, 'carState/car2': EMPTY, 'carState/car3': EMPTY } };
  window.__writes=[]; window.__toasts=[]; window.__fetches=[]; window.__sms=[];
  /* 처음 모양 — ⓔ 가 자료를 고친 뒤 ⓕ 에서 되돌린다(묶음끼리 서로 흔들리지 않게) */
  window.__seedMem=${JSON.stringify(MEM)};
  window.__seedCars=${JSON.stringify(CARS)};
  window.__seedCrs=${JSON.stringify(COURSES)};
  window._db={}; window._fbReady=true;
  function boxOf(o){ window.__srv[o]=window.__srv[o]||{}; return window.__srv[o]; }
  function pathOf(a){ return Array.prototype.slice.call(a,1); }
  function dec(d){ return (d && d.value!==undefined)? JSON.parse(d.value) : d; }
  window._firestore={
    doc:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/')}; },
    collection:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/')}; },
    getDoc:async function(ref){ var b=boxOf(ref.org), h=Object.prototype.hasOwnProperty.call(b,ref.key);
      return { exists:function(){return h;}, data:function(){return {value:JSON.stringify(b[ref.key])};} }; },
    getDocs:async function(ref){ var b=boxOf(ref.org), pre=ref.key+'/';
      var ks=Object.keys(b).filter(function(k){ return k.indexOf(pre)===0; });
      return { forEach:function(cb){ ks.forEach(function(k){ cb({ id:k.slice(pre.length),
        data:function(){ return {value:JSON.stringify(b[k])}; } }); }); } }; },
    setDoc:async function(ref,d){ window.__writes.push(ref.key); boxOf(ref.org)[ref.key]=dec(d); },
    updateDoc:async function(){}, deleteDoc:async function(ref){ delete boxOf(ref.org)[ref.key]; },
    deleteField:function(){}, serverTimestamp:function(){ return Date.now(); },
    runTransaction:async function(db,fn){ return await fn({
      get:async function(ref){ var v=boxOf(ref.org)[ref.key];
        return { exists:function(){return v!==undefined;}, data:function(){return {value:JSON.stringify(v)};} }; },
      set:function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); }, update:function(){}, delete:function(){} }); },
    onSnapshot:function(){ return function(){}; },
    query:function(){ return arguments[0]; }, where:function(){ return {}; },
    orderBy:function(){ return {}; }, limit:function(){ return {}; }
  };
  window.alert=function(){}; window.confirm=function(){return true;}; window.prompt=function(){return '';};
  window.open=function(u){ window.__sms.push(String(u||'')); return null; };
})();`;

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
  /* ★ 80-C: 시계를 **월요일(2026-11-30 12:00 KST)** 로 고정한다 — 이 묶음은 「오늘 요일」에 따라
     결과가 갈려(화요일 요일별 자료) 화요일에 거짓으로 깨졌다(80-A·80-B 보고). 타이머는 그대로 돈다. */
  await p.clock.setFixedTime(new Date('2026-11-30T03:00:00Z'));
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e && e.message).slice(0, 140)));
  /* ★ `tmap://` 는 PC 크롬에 등록된 앱이 없어 「scheme does not have a registered handler」가
     난다 — **폰에서는 안 나는 소리**이고 앱 결함이 아니다(v273 묶음부터 같은 자리). */
  p.on('console', (m) => { if (m.type() === 'error') { const t = m.text();
    if (!/net::ERR_|Failed to load|version\.json|ERR_FILE|registered handler|tmap:\/\//.test(t)) errs.push(t.slice(0, 130)); } });
  await p.addInitScript(seed);
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto(APP, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate(async () => {
    window.driverAcctApi = async () => ({ ok: true });
    window.showToast = (t) => { window.__toasts.push(String(t)); };
    /* 바깥으로 나가는 길을 **세기만** 한다(실제 발송 0) */
    window.fetch = async (u, o) => { window.__fetches.push(String(u)); return { json: async () => ({ ok: true }) }; };
    currentMode = 'admin'; window._userBizType = 'academy';
    window._userPaidUntil = Date.now() + 9e9; window._userUid = 'u'; window._userOrgId = 't1';
    window._isDriverAcct = false; window._isHelperAcct = false;
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    try { initApp(); } catch (e) {}
    for (let i = 0; i < 60 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 400));
  });

  /* 운행 화면을 세운다 — 요일·방향·차량·코스를 바꿔 가며 다시 그린다 */
  const draw = (day, leg, carId, courseId) => p.evaluate(async (a) => {
    currentDay = a.day; driveLeg = a.leg; currentCarId = a.carId; currentCourseId = a.courseId;
    optimizedOrder = null; etaMap = {};
    switchTab('drive');
    renderDrive();
    await new Promise((r) => setTimeout(r, 150));
    const host = document.getElementById('app-content');
    const names = Array.from(host.querySelectorAll('.card-name')).map((x) => x.textContent.trim());
    const locs = Array.from(host.querySelectorAll('.card-location')).map((x) => x.textContent.trim());
    return { names: names, locs: locs, txt: String(host.innerText || '').replace(/\s+/g, ' '),
             html: host.innerHTML };
  }, { day: day, leg: leg, carId: carId, courseId: courseId });

  console.log(NL + 'ⓐ 요일 탭을 바꿔 가며 — 명단·카드 주소가 그날 값');
  {
    const mon = await draw('월', 'pickup', 'car1', 'c1');
    say(mon.names.join(',') === '가하은,나다은,다가을', '월요일 1호차·3시반 = 셋', mon.names.join(','));
    say(mon.locs[0] === '기본픽업', '  가하은 픽업이 **기본**', mon.locs[0]);
    const tue1 = await draw('화', 'pickup', 'car1', 'c1');
    say(tue1.names.indexOf('가하은') < 0, '★★ 화요일 1호차·3시반에서 가하은이 **빠진다**(차·반이 다르다)', tue1.names.join(','));
    const tue2 = await draw('화', 'pickup', 'car2', 'c2');
    say(tue2.names.join(',') === '가하은', '★★ 화요일 **2호차·5시반**에 가하은이 있다', tue2.names.join(','));
    say(tue2.locs[0] === '피아노학원', '★★ 카드 주소가 **그날 픽업 장소**', tue2.locs[0]);
    const tue3 = await draw('화', 'dropoff', 'car3', 'c2');
    say(tue3.names.join(',') === '가하은', '★★ 화요일 **3호차** 하차에 가하은이 있다', tue3.names.join(','));
    say(tue3.locs[0] === '할머니집', '★★ 카드 주소가 **그날 하차 장소**', tue3.locs[0]);
    /* 최적화 지점 좌표·티맵 목적지가 그날 값 */
    const r = await p.evaluate(async () => {
      currentDay = '화'; driveLeg = 'pickup'; currentCarId = 'car2'; currentCourseId = 'c2';
      optimizedOrder = null; renderDrive();
      const act = getActiveStudents();
      window.__sms = []; window.__tn = []; window.tmapNavigate = function (h) { window.__tn.push(h); };   /* ★ 90-Y2: iframe 대신 주소 이동 한 자리 */
      openTmap();
      await new Promise((x) => setTimeout(x, 1200));
      return { n: act.length, lat: act[0] && act[0].lat, lon: act[0] && act[0].lon,
               url: (window.__sms[0] || ''), iframe: (window.__tn || []).join('|') };
    });
    say(r.n === 1 && r.lat === 37.51 && r.lon === 126.71,
      '★★ 최적화에 넘기는 좌표가 **그날 값**', r.lat + '/' + r.lon);
    say(/37\.51|126\.71/.test(r.iframe + r.url), '★★ 티맵 목적지도 **그날 좌표**', (r.iframe || r.url).slice(0, 70));
    /* 코스 시각 — 그날 코스(5시반)의 출발·도착이 보인다 */
    const t = await draw('화', 'pickup', 'car2', 'c2');
    say(/17:00/.test(t.txt) && /17:40/.test(t.txt), '★ 출발·도착 시각이 **그날 코스**(5시반)', '17:00/17:40');
  }

  console.log(NL + 'ⓑ 기본만 있는 «회원» 은 v325 와 같다');
  {
    const mon = await draw('월', 'pickup', 'car1', 'c1');
    const tue = await draw('화', 'pickup', 'car1', 'c1');
    const pick = (r, who) => { const i = r.names.indexOf(who); return i < 0 ? null : r.locs[i]; };
    say(pick(mon, '나다은') === '늘같은집 202호', '나다은 픽업 = 기본주소+상세(v325 꼴)', pick(mon, '나다은'));
    say(pick(tue, '나다은') === '늘같은집 202호', '  요일을 바꿔도 같다', pick(tue, '나다은'));
    const dropR = await draw('월', 'dropoff', 'car1', 'c1');
    const i = dropR.names.indexOf('나다은');
    say(dropR.locs[i] === '늘같은집', '★ 하차는 **상세 없이**(v325 와 같다)', dropR.locs[i]);
    say(dropR.names.indexOf('가하은') >= 0, '  가하은도 월요일 하차는 1호차', dropR.names.join(','));
  }

  console.log(NL + 'ⓒ 보완 D — 오늘(' + TODAY + ') 아닌 요일이면 보내기·완료 0');
  {
    const other = DAYS.find((d) => d !== TODAY);
    const t0 = await draw(TODAY, 'dropoff', 'car1', 'c1');
    say(!/보내기·완료는 꺼져 있어요/.test(t0.txt), '오늘은 **안내 띠가 없다**');
    const t1 = await draw(other, 'dropoff', 'car1', 'c1');
    say(/보내기·완료는 꺼져 있어요/.test(t1.txt), '★ 다른 요일에는 **안내 띠가 뜬다**');
    say(/opacity:\.45/.test(t1.html), '★ 완료·보내기 단추가 흐려진다');
    const r = await p.evaluate(async () => {
      window.__fetches = []; window.__sms = []; window.__toasts = [];
      const before = JSON.stringify(loadDropoffDone());
      sendDropoffDone(1); sendDropoffSoon(1); sendArrivalSoon(1); sendDeliveryDone(1);
      LIVE_APP_ON = true;     /* ★ 77-D2: 꺼진 동안은 그 앞에서 멈춘다 — 「오늘만」 문지기를 재려면 켠 흉내 */
      sendDepartNotify();
      LIVE_APP_ON = false;
      await new Promise((x) => setTimeout(x, 400));
      return { f: window.__fetches.length, s: window.__sms.length,
               toasts: window.__toasts.slice(), same: before === JSON.stringify(loadDropoffDone()) };
    });
    say(r.f === 0, '★★ 바깥 **요청 0건**', r.f + '건');
    say(r.s === 0, '★★ 문자앱도 **0번**', r.s + '번');
    say(r.same, '★★ 완료 기록도 **안 남는다**');
    say(r.toasts.filter((x) => /만 보낼 수 있어요/.test(x)).length === 5,
      '★ 다섯 자리 모두 까닭을 알린다', r.toasts.length + '건');
    /* 오늘로 돌아오면 다시 된다(대조) */
    const r2 = await p.evaluate(async (td) => {
      currentDay = td; driveLeg = 'dropoff'; currentCarId = 'car1'; currentCourseId = 'c1';
      renderDrive();
      window.__fetches = []; window.__sms = []; window.__toasts = [];
      sendDropoffSoon(1);
      await new Promise((x) => setTimeout(x, 300));
      return { s: window.__sms.length, toasts: window.__toasts.slice() };
    }, TODAY);
    say(r2.s > 0, '★★ 대조 — 오늘이면 **나간다**', r2.s + '번');
  }

  console.log(NL + 'ⓓ 기사 폰 사본 — 합집합 + 두 칸');
  {
    const r = await p.evaluate(async () => {
      window.__writes = [];
      currentMode = 'admin';
      await rebuildCarData();
      await new Promise((x) => setTimeout(x, 300));
      /* 가짜 `setDoc` 은 `{value:…}` 를 **풀어서** 담는다 — 그래서 그대로 읽는다 */
      const docOf = (cid) => window.__srv.t1['carData/' + cid] || null;
      const pick = (cid) => { const d = docOf(cid); return d ? d.members.map((m) => m.name) : []; };
      const d3 = docOf('car3');
      const g = d3 && d3.members[0];
      const d1 = docOf('car1');
      return { car1: pick('car1'), car2: pick('car2'), car3: pick('car3'),
               byDay: !!(g && g.byDay && g.byDay['화']),
               dropLoc: g && g.byDay && g.byDay['화'] && g.byDay['화'].dropLoc,
               alone: d1 ? d1.members.filter((m) => m.aloneDrop === true).map((m) => m.name) : [] };
    });
    say(r.car2.join(',') === '가하은', '★★ 2호차 사본에 **요일별 «회원»**', r.car2.join(','));
    say(r.car3.join(',') === '가하은', '★★ 3호차 사본에도 들어간다(합집합)', r.car3.join(','));
    say(r.byDay === true, '★★ 사본에 `byDay` 가 담겼다');
    say(r.dropLoc === '할머니집', '  화요일 하차 장소까지', r.dropLoc);
    say(r.alone.join(',') === '다가을', '★ `aloneDrop` 도 담긴다', r.alone.join(','));
    say(r.car1.length === 3, '1호차 사본은 셋(기본 등원)', r.car1.length + '명');
  }

  console.log(NL + 'ⓔ 보완 B — 삭제 뒤 byDay 정리 · 빠른 배정은 기본만');
  {
    /* 빠른 배정 — `byDay` 를 건드리지 않는다 */
    const r0 = await p.evaluate(async () => {
      const before = JSON.stringify((loadMembers() || []).find((m) => m.id === 1).byDay);
      assignMemberToCar(1, 'car2', 'both');
      await new Promise((x) => setTimeout(x, 300));
      const m = (loadMembers() || []).find((x) => x.id === 1);
      return { same: before === JSON.stringify(m.byDay), carId: m.carId };
    });
    say(r0.same, '★★ 빠른 배정은 `byDay` 를 **안 건드린다**');
    say(r0.carId === 'car2', '  기본 차량만 바뀐다', r0.carId);
    /* 차량 삭제 — 그 차량을 가진 byDay 칸만 비운다
       ★ 삭제는 **앱의 확인 창**을 거친다(절대규칙 3) → 제목을 읽고 `confirmOk()` 로 누른다
         (`window.confirm` 이 아니다 — v323 묶음과 같은 방법). */
    const r1 = await p.evaluate(async () => {
      /* 기본 배정을 비워 `carLinkBlock` 을 지난다(3호차는 **요일별로만** 쓰인다) */
      const ms = loadMembers() || [];
      ms.forEach((m) => { if (m.carId === 'car3') m.carId = 'car1'; m.carIdDrop = ''; });
      saveMembers();
      currentCarTab = 2;                       /* 3호차 */
      deleteCurrentCar();
      await new Promise((x) => setTimeout(x, 250));
      const ttl = String((document.querySelector('#confirm-modal div div:nth-child(2)') || {}).textContent || '');
      const shown = document.getElementById('confirm-modal').style.display === 'flex';
      confirmOk();
      await new Promise((x) => setTimeout(x, 900));
      const m = (loadMembers() || []).find((x) => x.id === 1);
      return { gone: (loadCars() || []).every((c) => c.id !== 'car3'), ttl: ttl, shown: shown,
               dropcar: (m.byDay && m.byDay['화']) ? m.byDay['화'].carIdDrop : '(없음)',
               keptCar: (m.byDay && m.byDay['화']) ? m.byDay['화'].carId : '(없음)',
               keptLoc: (m.byDay && m.byDay['화']) ? m.byDay['화'].dropLoc : '(없음)' };
    });
    say(r1.shown, '★ 삭제는 **확인 창**을 거친다(절대규칙 3)');
    say(/요일별 설정 1곳도 함께 비워져요/.test(r1.ttl), '★★ 확인 창이 **몇 곳 비워지는지** 적는다', r1.ttl.slice(0, 50));
    say(r1.gone, '3호차가 지워졌다');
    say(r1.dropcar === '', '★★ 요일별 **하원차 칸만** 비었다', '"' + r1.dropcar + '"');
    say(r1.keptCar === 'car2', '  같은 요일 등원차는 **남는다**', r1.keptCar);
    say(r1.keptLoc === '할머니집', '  장소도 남는다', r1.keptLoc);
    /* 코스 삭제 — 그 코스를 가진 byDay 칸만 비운다 */
    const r2 = await p.evaluate(async () => {
      const ms = loadMembers() || [];
      ms.forEach((m) => { m.courseId = 'c1'; });   /* 기본은 c1 — c2 는 요일별에만 남는다 */
      saveMembers();
      const i = (loadCourses() || []).findIndex((c) => c.id === 'c2');
      deleteCourse(i);
      await new Promise((x) => setTimeout(x, 250));
      const ttl = String((document.querySelector('#confirm-modal div div:nth-child(2)') || {}).textContent || '');
      confirmOk();
      await new Promise((x) => setTimeout(x, 700));
      const m = (loadMembers() || []).find((x) => x.id === 1);
      return { ttl: ttl, course: (m.byDay && m.byDay['화']) ? m.byDay['화'].courseId : '(없음)',
               keptCar: (m.byDay && m.byDay['화']) ? m.byDay['화'].carId : '(없음)' };
    });
    say(/요일별 설정 1곳도 함께 비워져요/.test(r2.ttl), '★ 코스 확인 창에도 수를 적는다', r2.ttl.slice(0, 50));
    say(r2.course === '', '★★ 요일별 **코스 칸만** 비었다', '"' + r2.course + '"');
    say(r2.keptCar === 'car2', '  차량은 남는다', r2.keptCar);
  }

  console.log(NL + 'ⓕ 🚶 한 글자 · 「위치 확인 필요」 · 최적화에서 빠진다');
  {
    const r = await p.evaluate(async (td) => {
      /* 자료를 처음 모양으로 되돌린다 */
      window.__srv.t1['data/members'] = JSON.parse(JSON.stringify(window.__seedMem));
      window.__srv.t1['data/cars'] = JSON.parse(JSON.stringify(window.__seedCars));
      window.__srv.t1['data/courses'] = JSON.parse(JSON.stringify(window.__seedCrs));
      await syncFromFirebase();
      await new Promise((x) => setTimeout(x, 500));
      currentDay = td; driveLeg = 'dropoff'; currentCarId = 'car1'; currentCourseId = 'c1';
      optimizedOrder = null; renderDrive();
      await new Promise((x) => setTimeout(x, 200));
      const host = document.getElementById('app-content');
      const cards = Array.from(host.querySelectorAll('.student-card')).map((c) => ({
        name: (c.querySelector('.card-name') || {}).textContent || '',
        walk: /🚶/.test(c.innerHTML),
        warn: /위치 확인 필요/.test(c.innerHTML)
      }));
      window.__toasts = [];
      await optimizeRoute();
      await new Promise((x) => setTimeout(x, 400));
      return { cards: cards, toasts: window.__toasts.slice(),
               order: (optimizedOrder || []).map((s) => s.name) };
    }, TODAY);
    const by = r.cards.find((c) => /가하은/.test(c.name)) || {};
    const al = r.cards.find((c) => /다가을/.test(c.name)) || {};
    const bs = r.cards.find((c) => /나다은/.test(c.name)) || {};
    say(al.walk === true, '★ 「혼자 하차」 «회원» 에 🚶', String(al.walk));
    say(bs.walk === false, '  보통 «회원» 에는 없다(대조)', String(bs.walk));
    say(al.warn === true, '★★ 좌표 없는 «회원» 에 「⚠ 위치 확인 필요」', String(al.warn));
    say(bs.warn === false, '  좌표 있는 «회원» 에는 없다(대조)', String(bs.warn));
    say(r.toasts.some((t) => /위치가 없는/.test(t)), '★ 최적화가 **빼고** 알린다', (r.toasts[0] || '').slice(0, 40));
    say(r.order.indexOf('다가을') < 0, '★★ 최적화 순서에 **안 들어간다**', r.order.join(','));
    say(by.walk === (TODAY === '화'), '화요일이면 가하은도 🚶(그날 다른 곳 하차)', String(by.walk));
  }

  console.log(NL + 'ⓖ 기사 «회원» 탭 — 사본은 합집합 · 화면은 그날만');
  {
    const r = await p.evaluate(async () => {
      currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car2';
      currentCarId = 'car2'; currentCourseId = 'c2';
      const mon = (() => { currentDay = '월'; return driverScopeMembers(loadMembers() || []).map((m) => m.name); })();
      const tue = (() => { currentDay = '화'; return driverScopeMembers(loadMembers() || []).map((m) => m.name); })();
      window._driverCarId = 'car1'; currentCarId = 'car1'; currentCourseId = 'c1';
      const mon1 = (() => { currentDay = '월'; return driverScopeMembers(loadMembers() || []).map((m) => m.name); })();
      const tue1 = (() => { currentDay = '화'; return driverScopeMembers(loadMembers() || []).map((m) => m.name); })();
      currentMode = 'admin'; window._isDriverAcct = false; window._driverCarId = '';
      return { mon: mon, tue: tue, mon1: mon1, tue1: tue1 };
    });
    say(r.mon.length === 0, '★★ 2호차 기사 — **월요일엔 아무도 없다**', '[' + r.mon.join(',') + ']');
    say(r.tue.join(',') === '가하은', '★★ 화요일에만 가하은이 보인다', r.tue.join(','));
    say(r.mon1.join(',') === '가하은,나다은,다가을', '1호차 기사 — 월요일 셋', r.mon1.join(','));
    say(r.tue1.join(',') === '나다은,다가을', '★ 화요일엔 가하은이 **빠진다**(그날 2·3호차)', r.tue1.join(','));
  }

  console.log(NL + 'ⓗ 물류·택배 변화 0');
  {
    const r = await p.evaluate(async () => {
      window._userBizType = 'logistics';
      const o = loadOrgSettings() || {}; o.bizType = 'logistics'; saveOrgSettings(o);
      currentDay = '화'; driveLeg = 'pickup'; currentCarId = 'car1';
      optimizedOrder = null; renderDrive();
      await new Promise((x) => setTimeout(x, 250));
      const host = document.getElementById('app-content');
      const locs = Array.from(host.querySelectorAll('.card-location')).map((x) => x.textContent.trim());
      const names = Array.from(host.querySelectorAll('.card-name')).map((x) => x.textContent.trim());
      return { names: names, locs: locs, usable: byDayUsable(),
               walk: /🚶/.test(host.innerHTML), legs: /픽업 \(등원\)/.test(host.innerText || '') };
    });
    say(r.usable === false, '`byDayUsable()` 거짓');
    say(r.locs[0] === '기본픽업', '★ 화요일에도 **기본 주소**(byDay 안 읽음)', r.locs[0]);
    say(r.names.length === 3, '명단은 코스와 무관하게 셋', r.names.length + '곳');
    say(r.walk === false, '🚶 도 안 나온다');
  }

  console.log(NL + 'ⓘ 네 크기 — 운행 화면이 안 깨진다');
  for (const [w, h] of [[1920, 969], [1366, 768], [390, 844], [360, 640]]) {
    await p.setViewportSize({ width: w, height: h });
    const r = await p.evaluate(async (td) => {
      window._userBizType = 'academy';
      const o = loadOrgSettings() || {}; o.bizType = 'academy'; saveOrgSettings(o);
      currentDay = td; driveLeg = 'dropoff'; currentCarId = 'car1'; currentCourseId = 'c1';
      optimizedOrder = null; renderDrive();
      await new Promise((x) => setTimeout(x, 200));
      const host = document.getElementById('app-content');
      const cs = getComputedStyle(document.body);
      return { cards: host.querySelectorAll('.student-card').length, wb: cs.wordBreak,
               scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }, TODAY);
    say(r.cards === 3, '[' + w + 'x' + h + '] 카드 3장', r.cards + '장');
    say(r.wb === 'keep-all', '[' + w + 'x' + h + '] keep-all', r.wb);
    say(r.scroll <= 0, '[' + w + 'x' + h + '] 가로 넘침 0', r.scroll + 'px');
  }

  say(errs.length === 0, '콘솔 오류 0', errs.slice(0, 3).join(' | '));
  await b.close();
  /* ★ 끝줄은 **돌림판이 찾는 문구**로 적는다(v325 에 「어긋남 0」으로 적어 「안 돌았다」가 됐다) */
  console.log(NL + (bad ? 'X 실패 ' + bad + '건' : 'o 전부 통과 — 실제 크롬 4크기'));
  console.log('※ 바깥 요청 차단 · Firestore 가짜 — 실제 쓰기 0 · 발송 0');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('ERR', (e && e.stack) || e); process.exit(1); });
