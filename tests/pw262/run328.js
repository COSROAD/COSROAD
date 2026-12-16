/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* v328(코스로드79-E) 실제 크롬 — 앱 쪽 바뀐 곳(서버 판정은 `tests/dayplan79e.js` 가 잰다)
   ⓐ 하차 알림 응답 `skipped:'left'` → **「오늘 이미 하원 알림이 갔어요」** 토스트
   ⓑ 🚶 «회원» 은 서버가 **안 건너뛰므로** 그 글이 안 나온다(실제 응답으로 가른다)
   ⓒ 문답 — 「준비 중」 0 · 새 글이 검색어로 찾히고 **창에 그려진다**
   ⓓ 앱이 보내는 길에 `memberId` 가 **그대로** 실린다(서버 판정의 전제)
   ⓔ 네 화면 크기 · 콘솔 오류 0
   ★ 바깥 요청 전부 차단 · Firestore 가짜 — 실제 쓰기 0 · 발송 0 */
const { chromium } = require('playwright');
const APP = 'file:///' + COS_ROOT + '/index.html';
const NL = String.fromCharCode(10);
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const TODAY = DAYS[[6, 0, 1, 2, 3, 4, 5][new Date().getDay()]];
let bad = 0;
const say = (ok, m, x) => { if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + m + (x === undefined ? '' : '   ' + x)); };

const D7 = ['월', '화', '수', '목', '금', '토', '일'];
const MEM = [
  { id: 1, name: '가하은', carId: 'car1', carIdDrop: '', courseId: 'c1', days: D7, on: true,
    location: '기본픽업', lat: 37.41, lon: 126.68, phone: '010-1111-1111',
    dropLocation: '기본하차', dropLat: 37.42, dropLon: 126.69, aloneDrop: false },
  { id: 2, name: '나다은', carId: 'car1', carIdDrop: '', courseId: 'c1', days: D7, on: true,
    location: '혼자집', lat: 37.43, lon: 126.66, phone: '010-2222-2222',
    dropLocation: '', dropLat: null, dropLon: null, aloneDrop: true }
];
const CARS = [{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }];
const COURSES = [{ id: 'c1', name: '3시반', depart: '15:00', arrive: '15:40' }];
const ORG = { name: 'A학원', bizType: 'academy', destName: 'A학원', destLat: 37.44, destLon: 126.65 };

const seed = `(function(){
  var EMPTY={ ride:{}, rideOff:{}, carlog:{records:[],plans:{}}, delivDone:{}, dropDone:{}, att:{} };
  window.__srv={ t1:{
    'data/members': ${JSON.stringify(MEM)}, 'data/cars': ${JSON.stringify(CARS)},
    'data/courses': ${JSON.stringify(COURSES)}, 'data/org': ${JSON.stringify(ORG)},
    'data/orgDriver': ${JSON.stringify(ORG)}, 'data/migration': { carState:true, at:1 },
    'data/staff': [], 'data/staffAtt': {}, 'carState/car1': EMPTY } };
  window.__writes=[]; window.__toasts=[]; window.__posts=[];
  /* 서버 응답을 묶음이 정한다 — skipped 를 바꿔 끼워 앱이 어떻게 말하는지 본다.
     ★ 이 글은 **템플릿 문자열 안**이다 — 백틱(역따옴표)을 쓰면 문자열이 거기서 끝난다
       (처음에 그렇게 적어 문법 오류가 났다 · 쪽지에도 백틱을 쓰지 않는다). */
  window.__reply={ ok:true, code:0 };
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
    updateDoc:async function(){}, deleteDoc:async function(){},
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
  await p.evaluate(async (td) => {
    window.driverAcctApi = async () => ({ ok: true });
    window.showToast = (t) => { window.__toasts.push(String(t)); };
    /* ★ 앱이 서버로 보내는 것을 **그대로 적어 두고** 응답은 묶음이 정한다(진짜 발송 0) */
    window.sendMsgApi = async (api, body) => { window.__posts.push({ api: api, body: body });
      return window.__reply; };
    currentMode = 'admin'; window._userBizType = 'academy';
    window._userPaidUntil = Date.now() + 9e9; window._userUid = 'u'; window._userOrgId = 't1';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    try { initApp(); } catch (e) {}
    for (let i = 0; i < 60 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
    currentDay = td; driveLeg = 'dropoff'; currentCarId = 'car1'; currentCourseId = 'c1';
    renderDrive();
    await new Promise((r) => setTimeout(r, 300));
  }, TODAY);

  console.log(NL + 'ⓐ·ⓓ 하차 알림 — `memberId` 를 보내고 `skipped:left` 를 사람말로');
  {
    const r = await p.evaluate(async () => {
      window.__posts = []; window.__toasts = [];
      window.__reply = { ok: true, skipped: 'left' };
      sendDropoffDone(1);
      await new Promise((x) => setTimeout(x, 500));
      return { posts: window.__posts.slice(), toasts: window.__toasts.slice() };
    });
    const post = (r.posts || [])[0] || {};
    say(post.api === 'send-alimtalk', '하차 알림을 서버 창구로 보낸다', String(post.api));
    say(String((post.body || {}).memberId) === '1',
      '★★ `memberId` 를 함께 보낸다(서버 판정의 전제)', String((post.body || {}).memberId));
    /* ★ 77-D: 학원 하차는 새 코드 UO_4686(단추 없음) */
    say(/UJ_49|UO_4686/.test(String((post.body || {}).tpl_code || '')),
      '  하차 템플릿 코드로 보낸다', String((post.body || {}).tpl_code));
    say(r.toasts.some((t) => /오늘 이미 .*알림이 갔어요/.test(t)),
      '★★ `skipped:left` → 「**오늘** 이미 하원 알림이 갔어요」', (r.toasts.find((t) => /갔어요/.test(t)) || '').slice(0, 44));
    say(!r.toasts.some((t) => /^이미 .*알림이 갔어요/.test(t)),
      '  v327 의 「오늘」 없는 글은 안 나온다');
  }

  console.log(NL + 'ⓑ 🚶 «회원» 은 서버가 안 건너뛴다 → 그 글이 안 나온다');
  {
    const r = await p.evaluate(async () => {
      window.__posts = []; window.__toasts = [];
      /* 🚶 «회원»(2번)에게는 서버가 **건너뛰지 않는다**(`dropNeedsNotify` 참) → 보통 성공 응답 */
      window.__reply = { ok: true, code: 0 };
      sendDropoffDone(2);
      await new Promise((x) => setTimeout(x, 500));
      return { posts: window.__posts.slice(), toasts: window.__toasts.slice() };
    });
    say(String(((r.posts[0] || {}).body || {}).memberId) === '2', '🚶 «회원» 도 `memberId` 를 보낸다',
      String(((r.posts[0] || {}).body || {}).memberId));
    say(!r.toasts.some((t) => /알림이 갔어요/.test(t)), '★★ 「이미 갔어요」가 **안 나온다**',
      r.toasts.slice(0, 2).join(' | '));
    say(r.toasts.some((t) => /하차 완료/.test(t)), '  완료 토스트는 나온다',
      (r.toasts.find((t) => /하차 완료/.test(t)) || '').slice(0, 30));
  }

  console.log(NL + 'ⓒ 문답 — 「준비 중」 0 · 새 글이 창에 그려진다');
  {
    const r = await p.evaluate(async () => {
      const ask = (q, mode) => { currentMode = mode;
        const a = helperAnswer(q);
        return (a.item ? [a.item.t] : (a.items || []).map((x) => x.t)); };
      const byT = (t) => HELP_QA.find((x) => x.t === t) || {};
      const all = HELP_QA.map((x) => x.a).join('\n');
      return { n: HELP_QA.length,
               ready: /하차 알림 규칙은 준비 중/.test(all),
               walk: /🚶 인 분과/.test(byT('🚶 혼자 하차 (마중 없음)').a || ''),
               leave: /이 설정을 꺼 두셨으면 하차 알림은 그대로 나가요/.test(byT('하원(귀가) 알림 켜기·끄기').a || ''),
               when: /귀가\(하원\) 알림이 실제로 나갔으면/.test(byT('알림톡·문자는 언제 나가나요').a || ''),
               q1: ask('혼자 하차', 'admin'), q2: ask('알림톡', 'admin'), q3: ask('하원 알림', 'admin') };
    });
    /* ★ 80-B: 「그 회차에 84」는 **그 커밋의 글**로 잰다 — 뒷 회차가 문답을 더하면 작업트리는 늘어난다 */
    const _qaAt = (function () { try { const T = require('../thisref.js'); const s = T.srcAt(T.thisRef(328));
      const i = s.indexOf('var HELP_QA=['); const j = s.indexOf(String.fromCharCode(10) + '];', i);
      return (s.slice(i, j).match(/{role:'/g) || []).length; } catch (e) { return -1; } })();
    say(_qaAt === 84, '문답 수 84(이번에 더하지 않고 **글만** 고쳤다) — v328 커밋 글', _qaAt + '개');
    say(r.n >= 84, '  (지금도 84 이상)', r.n + '개');
    say(r.ready === false, '★★ 「하차 알림 규칙은 준비 중」 **0**');
    say(r.walk, '★ 🚶 문답이 「늘 나가요」로 고쳐졌다');
    say(r.leave, '★★ 하원 알림 문답에 「끈 업체는 하차 알림 그대로」');
    say(r.when, '★ 「언제 나가나요」에도 적었다');
    say(r.q1.indexOf('🚶 혼자 하차 (마중 없음)') >= 0, '「혼자 하차」로 찾힌다', r.q1.join(','));
    say(r.q3.indexOf('하원(귀가) 알림 켜기·끄기') >= 0, '「하원 알림」으로 찾힌다', r.q3.join(','));
    /* 창을 실제로 열어 그려지는지 */
    const r2 = await p.evaluate(async () => {
      currentMode = 'admin';
      if (typeof openHelperChat === 'function') openHelperChat();
      await new Promise((x) => setTimeout(x, 400));
      const inp = document.getElementById('helper-input');
      if (!inp) return { ok: false };
      inp.value = '혼자 하차';
      if (typeof helperSend === 'function') helperSend();
      await new Promise((x) => setTimeout(x, 500));
      const box = document.getElementById('helper-msgs');
      return { ok: true, txt: String((box || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 400) };
    });
    say(r2.ok !== false, '도우미 창이 열린다');
    if (r2.ok !== false) {
      say(/혼자 하차|마중/.test(r2.txt), '★ 창에 그 답이 그려진다', (r2.txt || '').slice(0, 56));
      say(!/준비 중/.test(r2.txt), '  「준비 중」이라고 안 한다');
    }
  }

  console.log(NL + 'ⓔ 네 크기 — 운행 화면이 안 깨진다');
  for (const [w, h] of [[1920, 969], [1366, 768], [390, 844], [360, 640]]) {
    await p.setViewportSize({ width: w, height: h });
    const r = await p.evaluate(async (td) => {
      try { document.getElementById('helper-chat').style.display = 'none'; } catch (e) {}
      currentMode = 'admin'; currentDay = td; driveLeg = 'dropoff';
      currentCarId = 'car1'; currentCourseId = 'c1';
      optimizedOrder = null; switchTab('drive'); if (typeof _cardFold === 'object') { _cardFold.done = true; _cardFold.off = true; } /* 91-A: 완료·뺀 카드는 접힘 — 펼쳐서 잰다 */ renderDrive();
      await new Promise((x) => setTimeout(x, 200));
      const host = document.getElementById('app-content');
      const cs = getComputedStyle(document.body);
      return { cards: host.querySelectorAll('.student-card').length, wb: cs.wordBreak,
               walk: (host.innerHTML.match(/🚶/g) || []).length,
               scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }, TODAY);
    say(r.cards === 2, '[' + w + 'x' + h + '] 카드 2장', r.cards + '장');
    say(r.walk >= 1, '[' + w + 'x' + h + '] 🚶 보임', r.walk + '개');
    say(r.wb === 'keep-all', '[' + w + 'x' + h + '] keep-all', r.wb);
    say(r.scroll <= 0, '[' + w + 'x' + h + '] 가로 넘침 0', r.scroll + 'px');
  }

  say(errs.length === 0, '콘솔 오류 0', errs.slice(0, 3).join(' | '));
  await b.close();
  /* ★ 끝줄은 **돌림판이 찾는 문구**로 적는다(v325 에 「어긋남 0」으로 적어 「안 돌았다」가 됐다) */
  console.log(NL + (bad ? 'X 실패 ' + bad + '건' : 'o 전부 통과 — 실제 크롬 4크기'));
  console.log('※ 바깥 요청 차단 · Firestore 가짜 · 서버 응답은 묶음이 정함 — 실제 쓰기 0 · 발송 0');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('ERR', (e && e.stack) || e); process.exit(1); });
