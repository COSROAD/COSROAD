/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* v329(코스로드79-G) 실제 크롬 — 개선 제안 반영 여섯
   ⓐ 토글 — 오늘 아닌 요일이면 **값도 안 바뀌고 쓰기 0** · 오늘은 그대로
   ⓑ 칩 수 **= 목록 수**(화면 글자로 맞댄다 · 요일별 «회원» 포함)
   ⓒ 💬 색 — **픽셀이 같다**(옛 스타일과 새 스타일을 같은 자리에 그려 사진으로 맞댐)
   ⓓ 좌표 없는 «회원» — 카드 ⚠ · 최적화에서 빠짐(v326 길 그대로)
   ⓔ «알림장» 다시 보내기 — 확인 창 · **취소하면 요청 0** · 확인하면 1
   ⓕ 4업종 · 네 화면 크기 · 콘솔 오류 0
   ★ 바깥 요청 전부 차단 · Firestore 가짜 — 실제 쓰기 0 · 발송 0 */
const { chromium } = require('playwright');
const APP = 'file:///' + COS_ROOT + '/index.html';
const NL = String.fromCharCode(10);
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const TODAY = DAYS[[6, 0, 1, 2, 3, 4, 5][new Date().getDay()]];
const OTHER = DAYS.find((d) => d !== TODAY);
let bad = 0;
const say = (ok, m, x) => { if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + m + (x === undefined ? '' : '   ' + x)); };

const D7 = ['월', '화', '수', '목', '금', '토', '일'];
const MEM = [
  { id: 1, name: '가하은', carId: 'car1', carIdDrop: '', courseId: 'c1', days: D7, on: true,
    location: '집앞', lat: 37.41, lon: 126.68, phone: '010-1111-1111', dropLocation: '' },
  /* 좌표가 없는 «회원» — 엑셀에서 못 찾은 줄과 **같은 모양**(v329 ⑤ 뒤 꼴) */
  { id: 2, name: '나다은', carId: 'car1', carIdDrop: '', courseId: 'c1', days: D7, on: true,
    location: '못찾은곳', lat: null, lon: null, phone: '010-2222-2222', dropLocation: '' },
  /* 수요일만 2호차 — 칩 수가 목록 수와 같아야 한다 */
  { id: 3, name: '다가을', carId: 'car1', carIdDrop: '', courseId: 'c1', days: D7, on: true,
    location: '집3', lat: 37.43, lon: 126.66, phone: '010-3333-3333', dropLocation: '',
    byDay: { 수: { carId: 'car2' } } }
];
const CARS = [{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }];
const COURSES = [{ id: 'c1', name: '3시반', depart: '15:00', arrive: '15:40' }];
const ORG = { name: 'A학원', bizType: 'academy', destName: 'A학원', destLat: 37.44, destLon: 126.65 };
const NOTICES = [
  /* 오늘 이미 보낸 «알림장» — 확인 창이 떠야 한다 */
  { id: 11, content: '오늘 보낸 글', targets: [1], sent: true, sentTs: Date.now() },
  /* 아직 안 보낸 것 — 창 없이 바로 나간다 */
  { id: 12, content: '아직 안 보낸 글', targets: [1] }
];

const seed = `(function(){
  var EMPTY={ ride:{}, rideOff:{}, carlog:{records:[],plans:{}}, delivDone:{}, dropDone:{}, att:{} };
  window.__srv={ t1:{
    'data/members': ${JSON.stringify(MEM)}, 'data/cars': ${JSON.stringify(CARS)},
    'data/courses': ${JSON.stringify(COURSES)}, 'data/org': ${JSON.stringify(ORG)},
    'data/orgDriver': ${JSON.stringify(ORG)}, 'data/migration': { carState:true, at:1 },
    'data/notices': ${JSON.stringify(NOTICES)},
    'data/staff': [], 'data/staffAtt': {}, 'carState/car1': EMPTY, 'carState/car2': EMPTY } };
  window.__writes=[]; window.__toasts=[]; window.__posts=[];
  window.__reply={ ok:true, code:0, result_code:1 };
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
      /* ★ 트랜잭션 쓰기도 **센다** — carState 는 runTransaction 으로 쓰므로
         setDoc 만 세면 「오늘 토글이 서버에 올라간다」가 **0건으로 보인다**(처음에 그랬다).
         ★ 이 글은 **템플릿 문자열 안**이다 — 백틱을 쓰면 문자열이 거기서 끝난다(또 겪었다). */
      set:function(ref,d){ window.__writes.push(ref.key); boxOf(ref.org)[ref.key]=dec(d); },
      update:function(){}, delete:function(){} }); },
    onSnapshot:function(){ return function(){}; },
    query:function(){ return arguments[0]; }, where:function(){ return {}; },
    orderBy:function(){ return {}; }, limit:function(){ return {}; }
  };
  window.alert=function(){}; window.confirm=function(){return true;}; window.prompt=function(){return '';};
  window.open=function(){return null;};
})();`;

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e && e.message).slice(0, 140)));
  p.on('console', (m) => { if (m.type() === 'error') { const t = m.text();
    if (!/net::ERR_|Failed to load|version\.json|ERR_FILE|registered handler|tmap:\/\//.test(t)) errs.push(t.slice(0, 130)); } });
  await p.addInitScript(seed);
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto(APP, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate(async () => {
    window.driverAcctApi = async () => ({ ok: true });
    window.showToast = (t) => { window.__toasts.push(String(t)); };
    window.sendMsgApi = async (api, body) => { window.__posts.push({ api: api, body: body });
      return window.__reply; };
    currentMode = 'admin'; window._userBizType = 'academy';
    window._userPaidUntil = Date.now() + 9e9; window._userUid = 'u'; window._userOrgId = 't1';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    try { initApp(); } catch (e) {}
    for (let i = 0; i < 60 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 400));
  });

  console.log(NL + 'ⓐ 탑승 토글 — 오늘만 바꾼다');
  {
    const r = await p.evaluate(async (a) => {
      const draw = (day) => { currentDay = day; driveLeg = 'pickup';
        currentCarId = 'car1'; currentCourseId = 'c1';
        optimizedOrder = null; switchTab('drive'); if (typeof _cardFold === 'object') { _cardFold.done = true; _cardFold.off = true; } /* 91-A: 완료·뺀 카드는 접힘 — 펼쳐서 잰다 */ renderDrive(); };
      /* 다른 요일에서 눌러 본다 */
      draw(a.other);
      await new Promise((x) => setTimeout(x, 200));
      window.__writes = []; window.__toasts = [];
      const before = JSON.stringify(loadRideState());
      const idx = members.findIndex((m) => m.id === 1);
      toggleStudent(idx);
      await new Promise((x) => setTimeout(x, 400));
      const mid = { writes: window.__writes.length, same: before === JSON.stringify(loadRideState()),
                    toasts: window.__toasts.slice() };
      /* 오늘로 돌아와 눌러 본다 */
      draw(a.today);
      await new Promise((x) => setTimeout(x, 200));
      window.__writes = []; window.__toasts = [];
      const before2 = JSON.stringify(loadRideState());
      toggleStudent(members.findIndex((m) => m.id === 1));
      await new Promise((x) => setTimeout(x, 500));
      return { mid: mid, now: { writes: window.__writes.length,
               changed: before2 !== JSON.stringify(loadRideState()) } };
    }, { today: TODAY, other: OTHER });
    say(r.mid.writes === 0, '★★ 다른 요일(' + OTHER + ') — 서버 쓰기 **0건**', r.mid.writes + '건');
    say(r.mid.same, '★★ 폰 자료도 **안 바뀐다**');
    say(r.mid.toasts.some((t) => /만 바꿀 수 있어요/.test(t)), '★ 까닭을 「바꿀」로 알린다',
      (r.mid.toasts[0] || '').slice(0, 40));
    say(r.now.changed, '★ 오늘(' + TODAY + ')이면 **바뀐다**(대조)');
    say(r.now.writes > 0, '  서버에도 올라간다', r.now.writes + '건');
  }

  console.log(NL + 'ⓑ 차량관리 칩 수 = 목록 수');
  {
    const r = await p.evaluate(async () => {
      /* ★ 관리자 화면을 **먼저 세운다** — 앞 묶음이 운행 화면을 열어 둔 채라
         `renderAdminTab` 만 부르면 첫 번째 그리기가 비어 나온다(처음에 칩을 못 찾았다). */
      currentMode = 'admin'; currentAdminTab = 'cars'; currentCarTab = 0;
      switchTab('admin');
      await new Promise((x) => setTimeout(x, 250));
      renderAdminTab('cars');
      await new Promise((x) => setTimeout(x, 400));
      const h = document.getElementById('admin-content');
      /* 칩 글자 「1호차 (N)」 · 카드 머리 「👥 배정된 «회원» N명」
         ★ 칩 글자는 앞뒤에 아이콘·공백이 붙을 수 있어 **`^` 로 고정하지 않는다**
           (처음에 `/^1호차/` 로 적어 못 찾았다) · 머리 수는 **그 제목 칸**에서 읽는다. */
      const chips = Array.from(h.querySelectorAll('button')).map((x) => x.textContent.trim())
        .filter((t) => /호차/.test(t) && /\(\d+\)/.test(t));
      const ttl = Array.from(h.querySelectorAll('.status-card-title'))
        .map((x) => x.textContent).find((t) => /배정된/.test(t)) || '';
      const head = (ttl.match(/(\d+)\s*[명곳]/) || [])[1];
      const n1 = (chips.find((t) => /1호차/.test(t)) || '').match(/\((\d+)\)/);
      return { chips: chips, ttl: ttl.replace(/\s+/g, ' '), head: head, n1: n1 ? n1[1] : null };
    });
    say(r.n1 && r.n1 === r.head, '★★ 1호차 칩 수 = 아래 목록 수',
      r.n1 + ' / ' + r.head + '   [' + r.chips.join(' | ') + ']');
    const r2 = await p.evaluate(async () => {
      currentCarTab = 1; renderAdminTab('cars');
      await new Promise((x) => setTimeout(x, 350));
      const h = document.getElementById('admin-content');
      const chips = Array.from(h.querySelectorAll('button')).map((x) => x.textContent.trim())
        .filter((t) => /2호차/.test(t) && /\(\d+\)/.test(t));
      const ttl = Array.from(h.querySelectorAll('.status-card-title'))
        .map((x) => x.textContent).find((t) => /배정된/.test(t)) || '';
      const head = (ttl.match(/(\d+)\s*[명곳]/) || [])[1];
      const n2 = (chips[0] || '').match(/\((\d+)\)/);
      return { n2: n2 ? n2[1] : null, head: head };
    });
    say(r2.n2 === r2.head, '★★ 2호차도 같다(요일별 «회원» 포함)', r2.n2 + ' / ' + r2.head);
    say(r2.n2 === '1', '  2호차는 **요일별 한 명**', r2.n2);
  }

  console.log(NL + 'ⓒ 💬 색 — 픽셀이 같다');
  {
    /* ★★ **같은 자리에서 스타일만 바꿔** 잰다 — 두 조각을 나란히 놓고 사진을 맞대면
       **자리가 달라** 바이트가 달라진다(처음에 그렇게 재서 「다르다」로 잘못 읽었다). */
    const BASE = 'display:inline-flex;align-items:center;justify-content:center;font-size:16px;';
    const TAIL = 'border:1px solid #F5DC00;border-radius:8px;padding:5px 10px;';
    await p.evaluate(() => {
      const d = document.createElement('span');
      d.id = 'px1'; d.textContent = '💬';
      const host = document.createElement('div');
      host.id = 'pxtest';
      host.style.cssText = 'position:fixed;left:40px;top:40px;z-index:99999;background:#fff;';
      host.appendChild(d); document.body.appendChild(host);
    });
    const shotOf = async (css) => {
      await p.evaluate((c) => { document.getElementById('px1').setAttribute('style', c); }, BASE + css + TAIL);
      await p.waitForTimeout(250);
      return p.locator('#px1').screenshot();
    };
    const sOld = await shotOf('background:#FEE500;');
    const sNew = await shotOf('background:var(--kakao);');
    const sInk = await shotOf('background:var(--kakao);color:var(--kakao-ink);');
    const cs = await p.evaluate(() => {
      const e = document.getElementById('px1');
      e.setAttribute('style', 'background:var(--kakao);');
      const c = getComputedStyle(e);
      return c.backgroundColor;
    });
    say(cs === 'rgb(254, 229, 0)', '바탕색 계산값이 그대로', cs);
    say(Buffer.compare(sOld, sNew) === 0, '★★★ 바탕만 변수로 바꾸면 사진이 **바이트로 같다**',
      sOld.length + 'B / ' + sNew.length + 'B');
    /* ★ 대조 — 글자색까지 넣으면 **달라진다**(그래서 넣지 않았다 · 지시문 「화면 변화 0」) */
    say(Buffer.compare(sOld, sInk) !== 0, '★ (대조) 글자색까지 넣으면 **달라진다** → 안 넣었다',
      sOld.length + 'B / ' + sInk.length + 'B');
    const src = await p.evaluate(() => {
      const h = document.getElementById('app-content');
      return { hard: (document.documentElement.outerHTML.match(/background:#FEE500/g) || []).length };
    });
    say(src.hard === 0, '★★ 그려진 화면에 `#FEE500` 하드코딩 0', src.hard + '곳');
    await p.evaluate(() => { const h = document.getElementById('pxtest'); if (h) h.remove(); });
  }

  console.log(NL + 'ⓓ 좌표 없는 «회원» — ⚠ · 최적화에서 빠진다');
  {
    const r = await p.evaluate(async (td) => {
      currentDay = td; driveLeg = 'pickup'; currentCarId = 'car1'; currentCourseId = 'c1';
      optimizedOrder = null; switchTab('drive'); if (typeof _cardFold === 'object') { _cardFold.done = true; _cardFold.off = true; } /* 91-A: 완료·뺀 카드는 접힘 — 펼쳐서 잰다 */ renderDrive();
      await new Promise((x) => setTimeout(x, 250));
      const host = document.getElementById('app-content');
      const cards = Array.from(host.querySelectorAll('.student-card')).map((c) => ({
        name: (c.querySelector('.card-name') || {}).textContent || '',
        warn: /위치 확인 필요/.test(c.innerHTML) }));
      window.__toasts = [];
      await optimizeRoute();
      await new Promise((x) => setTimeout(x, 400));
      return { cards: cards, toasts: window.__toasts.slice(),
               order: (optimizedOrder || []).map((s) => s.name) };
    }, TODAY);
    const noGeo = r.cards.find((c) => /나다은/.test(c.name)) || {};
    const ok = r.cards.find((c) => /가하은/.test(c.name)) || {};
    say(noGeo.warn === true, '★★ 좌표 없는 «회원» 에 「⚠ 위치 확인 필요」', String(noGeo.warn));
    say(ok.warn === false, '  좌표 있는 «회원» 에는 없다(대조)', String(ok.warn));
    say(r.order.indexOf('나다은') < 0, '★★ 최적화 순서에 **안 들어간다**', r.order.join(','));
    say(r.toasts.some((t) => /위치가 없는/.test(t)), '  몇 곳인지 알린다',
      (r.toasts.find((t) => /위치가 없는/.test(t)) || '').slice(0, 36));
  }

  console.log(NL + 'ⓔ «알림장» 다시 보내기 — 확인 창 · 취소하면 요청 0');
  {
    const r = await p.evaluate(async () => {
      currentMode = 'admin';
      window.__posts = [];
      sendNoticeSms(11);                        /* 오늘 이미 보낸 것 */
      await new Promise((x) => setTimeout(x, 250));
      const shown = document.getElementById('confirm-modal').style.display === 'flex';
      const ttl = String((document.querySelector('#confirm-modal div div:nth-child(2)') || {}).textContent || '');
      const okTxt = String((document.getElementById('confirm-ok-btn') || {}).textContent || '');
      closeConfirmModal();                      /* 취소 */
      await new Promise((x) => setTimeout(x, 350));
      return { shown: shown, ttl: ttl, okTxt: okTxt, posts: window.__posts.length };
    });
    say(r.shown, '★ 확인 창이 뜬다');
    say(/오늘 이미 보냈어요 — 또 보낼까요\?/.test(r.ttl), '★★ 「오늘 이미 보냈어요 — 또 보낼까요?」', r.ttl.slice(0, 44));
    say(r.okTxt === '보내기', '  단추는 「보내기」', r.okTxt);
    say(r.posts === 0, '★★★ **취소하면 요청 0건**', r.posts + '건');
    const r2 = await p.evaluate(async () => {
      window.__posts = [];
      sendNoticeSms(11);
      await new Promise((x) => setTimeout(x, 250));
      confirmOk();                              /* 확인 */
      await new Promise((x) => setTimeout(x, 700));
      return { posts: window.__posts.length, api: (window.__posts[0] || {}).api };
    });
    say(r2.posts >= 1, '★★ 확인하면 나간다', r2.posts + '건 · ' + String(r2.api));
    const r3 = await p.evaluate(async () => {
      window.__posts = [];
      sendNoticeSms(12);                        /* 아직 안 보낸 것 — 창 없이 */
      await new Promise((x) => setTimeout(x, 600));
      return { shown: document.getElementById('confirm-modal').style.display === 'flex',
               posts: window.__posts.length };
    });
    say(r3.shown === false, '★ 아직 안 보낸 것은 **창 없이** 간다');
    say(r3.posts >= 1, '  바로 나간다', r3.posts + '건');
  }

  console.log(NL + 'ⓕ 4업종 · 네 화면 크기');
  for (const bz of ['academy', 'public', 'logistics', 'delivery']) {
    const r = await p.evaluate(async (a) => {
      window._userBizType = a.bz;
      const o = loadOrgSettings() || {}; o.bizType = a.bz; saveOrgSettings(o);
      currentMode = 'admin'; currentDay = a.other; driveLeg = 'pickup';
      currentCarId = 'car1'; currentCourseId = 'c1';
      optimizedOrder = null; switchTab('drive'); if (typeof _cardFold === 'object') { _cardFold.done = true; _cardFold.off = true; } /* 91-A: 완료·뺀 카드는 접힘 — 펼쳐서 잰다 */ renderDrive();
      await new Promise((x) => setTimeout(x, 220));
      window.__writes = []; window.__toasts = [];
      const before = JSON.stringify(loadRideState());
      toggleStudent(members.findIndex((m) => m.id === 1));
      await new Promise((x) => setTimeout(x, 350));
      return { writes: window.__writes.length, same: before === JSON.stringify(loadRideState()),
               told: window.__toasts.some((t) => /만 바꿀 수 있어요/.test(t)) };
    }, { bz: bz, other: OTHER });
    say(r.writes === 0 && r.same, '[' + bz + '] 다른 요일 토글 — 쓰기 0 · 값 그대로',
      r.writes + '건');
    say(r.told, '  까닭을 알린다');
  }
  await p.evaluate(async () => {
    window._userBizType = 'academy';
    const o = loadOrgSettings() || {}; o.bizType = 'academy'; saveOrgSettings(o);
  });
  for (const [w, h] of [[1920, 969], [1366, 768], [390, 844], [360, 640]]) {
    await p.setViewportSize({ width: w, height: h });
    const r = await p.evaluate(async (td) => {
      currentMode = 'admin'; currentDay = td; driveLeg = 'pickup';
      currentCarId = 'car1'; currentCourseId = 'c1';
      optimizedOrder = null; switchTab('drive'); if (typeof _cardFold === 'object') { _cardFold.done = true; _cardFold.off = true; } /* 91-A: 완료·뺀 카드는 접힘 — 펼쳐서 잰다 */ renderDrive();
      await new Promise((x) => setTimeout(x, 200));
      const host = document.getElementById('app-content');
      return { cards: host.querySelectorAll('.student-card').length,
               wb: getComputedStyle(document.body).wordBreak,
               kakao: (host.innerHTML.match(/var\(--kakao\)/g) || []).length,
               scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }, TODAY);
    say(r.cards >= 2, '[' + w + 'x' + h + '] 카드', r.cards + '장');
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
