/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드79-C — 운행 적용(legView 두 다리 · 명단 · 사본 · 오늘 아닌 요일 · 삭제 정리) (v326)
   보는 것
     ⓞ **대조 시험** — v325 에서는 `legView` 가 **픽업이면 `m` 그대로**였고(요일별 픽업 장소가
        화면에 하나도 안 나왔다) · `_dropCarOf` 가 **기본 차량**이었고 · 문지기가 **없었다**
     ① `legView` **두 다리** 납작 — 그날 장소·좌표·상세 · **기본만 있는 «회원» 은 v325 와 같다**
     ② 그날 **차량·코스**로 명단 거르기(`legCarOf`·`dayCourseOf`)
     ③ **범위는 합집합**(`inCarEitherLeg`→`dayCarsAll`) · **기본만** 보는 자리(`inCarBase`)
     ④ 기사 폰 사본 — `byDay`·`aloneDrop` 두 칸 · 범위 합집합
     ⑤ 보완 D — 보내기·완료 **다섯 자리**가 `notTodayBlocked()` 를 지난다 · 공유 창 · 배너
     ⑥ 보완 B — `byDayRefScan` 이 **그 값을 가진 칸만** 비우고 빈 요일을 치운다
     ⑦ 기록이 들어가는 문서는 **오늘 요일**의 차량(`_pickCarOf`·`_dropCarOf`)
     ⑧ 장소를 **직접 읽는 곳 0** — `sendDropoffSoon` 도 `dayPlace`
     ⑨ 좌표 없으면 **기관 좌표로 안 바꾸고** 「위치 확인 필요」 · 최적화·티맵에서 빠진다
     ⑩ 서버·규칙 **0줄** · 버전 326 · 물류·택배 변화 0 · 로그아웃 짝
   ★ 앱 소스를 떠서 함수만 돌린다(가짜 전역) — 실서비스 Firestore 0 · 진짜 발송 0 */
const fs = require('fs');
const cp = require('child_process');
const T = require('./thisref.js');

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 40)
    + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => x.replace(/\r\n/g, '\n');
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const blank = (s) => s.replace(/[^\n]/g, ' ');
const codeOnly = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank)
  .replace(/^[ \t]*\/\/.*$/gm, blank).replace(/<!--[\s\S]*?-->/g, blank);
const CODE = codeOnly(APP);

/* ── 앱의 한 벌을 **소스에서 그대로 떠서** 돌린다 ───────────────────────────────
   ★ 소스 글을 복사해 적지 않는다 — 복사하면 앱이 바뀌어도 묶음이 통과한다(가짜 통과). */
const PICK = ['byDayUsable', 'byDayOf', 'dayCourseOf', 'dayCarOf', 'dayPlace',
  'legCarsAll', 'dayCarsAll', 'isDayDiffDrop', 'byDayCount', 'hasAnyByDay', 'byDayList',
  'dropCarOf', 'inCarEitherLeg', 'inCarBase', 'isDropOnly', 'isDropLeg',
  'legKind', 'legCarOf', 'legLoc', 'legLat', 'legLon', 'legOn', 'legView', 'hasGeo',
  'todayDay', 'viewingToday', 'notTodayBlocked', 'byDayRefScan', 'byDayRefNote',
  '_mById', '_pickCarOf', '_dropCarOf'];
function grab(src, n) {
  const a = src.indexOf('function ' + n + '(');
  if (a < 0) throw new Error(n + ' 를 못 찾음');
  const b = src.indexOf(NL + '}', a);
  return src.slice(a, b + 2);
}
function load(opt) {
  const o = opt || {};
  const src = o.src || CODE;
  let body = '';
  (o.names || PICK).forEach((n) => { body += grab(src, n) + NL; });
  const pre = 'var DAYS=["월","화","수","목","금","토","일"];' + NL
    + 'var members=' + JSON.stringify(o.members || []) + ';' + NL
    + 'var cars=' + JSON.stringify(o.cars || []) + ', courses=' + JSON.stringify(o.courses || []) + ';' + NL
    + 'var currentDay=' + JSON.stringify(o.day || '월') + ';' + NL
    + 'var driveLeg=' + JSON.stringify(o.leg || 'pickup') + ';' + NL
    + 'var SAVED=0, TOASTS=[];' + NL
    + 'function getBizType(){ return ' + JSON.stringify(o.biz || 'academy') + '; }' + NL
    + 'function saveMembers(){ SAVED++; }' + NL
    + 'function loadMembers(){ return members; }' + NL
    + 'function showToast(s){ TOASTS.push(String(s)); }' + NL
    + 'function fmtNum(n){ return String(n); }' + NL
    + 'function isDropoffDoneToday(){ return false; }' + NL
    + 'function T(s){ return s; }' + NL
    + 'function TUnit(){ return "명"; }' + NL
    + 'function escapeMasterHtml(s){ return String(s==null?"":s); }' + NL;
  const api = (o.names || PICK).join(',');
  // eslint-disable-next-line no-new-func
  return new Function(pre + body + NL
    + 'return {api:{' + api + '}, g:{get members(){return members;}, set currentDay(v){currentDay=v;},'
    + ' set driveLeg(v){driveLeg=v;}, get saved(){return SAVED;}, get toasts(){return TOASTS;}}};')();
}

/* 씨앗 — 화요일만 다른 «회원» 하나 · 기본만 있는 «회원» 하나 */
const CARS = [{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }, { id: 'car3', name: '3호차' }];
const CRS = [{ id: 'c1', name: '3시반' }, { id: 'c2', name: '5시반' }];
const mkBy = () => ({
  id: 1, name: '가하은', carId: 'car1', carIdDrop: '', courseId: 'c1',
  days: ['월', '화', '수', '목', '금'],
  location: '집앞', addrDetail: '101동', lat: 37.1, lon: 127.1,
  dropLocation: '', dropLat: null, dropLon: null, on: true,
  byDay: { 화: { courseId: 'c2', carId: 'car2', carIdDrop: 'car3',
    pickLoc: '피아노학원', pickDetail: '', pickLat: 37.5, pickLon: 127.5,
    dropLoc: '할머니집', dropDetail: '', dropLat: 37.6, dropLon: 127.6 } }
});
const mkBase = () => ({
  id: 2, name: '나다은', carId: 'car1', carIdDrop: 'car2', courseId: 'c1',
  days: ['월', '화', '수', '목', '금'],
  location: '우리집', addrDetail: '202호', lat: 37.2, lon: 127.2,
  dropLocation: '학원앞', dropLat: 37.3, dropLon: 127.3, on: true
});
const seed = (o) => Object.assign({ members: [mkBy(), mkBase()], cars: CARS, courses: CRS }, o || {});

/* ══════════════════════════════════════════════════════════════════════════ */
console.log(NL + '════ ⓞ 대조 시험 — v325 에서는 이랬다(그래서 안 보였다)');
{
  const OLDREF = process.env.COS_SRC_OLD_REF || T.thisRef(325);
  const OLD = codeOnly(LF(T.srcAt(OLDREF)));
  console.log('      (v325 자리: ' + (OLDREF || '찾지 못함') + ')');
  ck('v325 `legView` 가 **픽업이면 `m` 그대로**',
    /function legView\(m\)\{ if\(!isDropLeg\(\)\) return m;/.test(OLD), true);
  ck('v325 `legCarOf` 는 그날이 아니라 `dropCarOf`/`carId`',
    /function legCarOf\(m\)\{ return isDropLeg\(\) \? dropCarOf\(m\)/.test(OLD), true);
  ck('v325 `_dropCarOf` 는 **기본** 차량', /function _dropCarOf\(id\)\{[^\n]*dropCarOf\(m\)/.test(OLD), true);
  ck('v325 `inCarEitherLeg` 는 **기본**만 봤다',
    /function inCarEitherLeg[\s\S]{0,160}dropCarOf\(m\)===c;/.test(OLD), true);
  ck('v325 에 `notTodayBlocked` 0회', (OLD.match(/notTodayBlocked/g) || []).length, 0);
  ck('v325 에 `todayDay` 0회', (OLD.match(/\btodayDay\b/g) || []).length, 0);
  ck('v325 에 `hasGeo` 0회', (OLD.match(/\bhasGeo\b/g) || []).length, 0);
  ck('v325 에 `byDayRefScan` 0회', (OLD.match(/byDayRefScan/g) || []).length, 0);
  ck('v325 사본 칸에 `byDay` 없음',
    /CAR_DATA_MEMBER_KEYS = \[[\s\S]{0,400}?\];/.exec(OLD)[0].indexOf("'byDay'"), -1);
  ck('v325 `sendDropoffSoon` 이 **기본 장소**를 직접 읽었다',
    /var place = m\.dropLocation \|\| m\.location/.test(OLD), true);
  /* ★ 그 판으로 실제로 돌려 본다 — **요일별 픽업 장소가 안 나온다**(이 회차가 고친 그 결함) */
  const OLDAPI = load(seed({ src: OLD, day: '화', leg: 'pickup',
    names: ['byDayUsable', 'byDayOf', 'dayCourseOf', 'dayCarOf', 'dayPlace', 'dropCarOf',
      'isDropLeg', 'legCarOf', 'legLoc', 'legLat', 'legLon', 'legOn', 'legView'] })).api;
  const ov = OLDAPI.legView(mkBy());
  ck('★★ v325: 화요일 픽업 장소가 **기본 그대로**였다', ov.location, '집앞');
  ck('★★ v325: 화요일 등원 차량도 **기본 그대로**였다', OLDAPI.legCarOf(mkBy()), 'car1');
}

console.log(NL + '════ ① legView 두 다리 — 그날 장소·좌표 · 기본만 있는 «회원» 은 그대로');
{
  const A = load(seed({ day: '화', leg: 'pickup' })).api;
  const vb = A.legView(mkBy());
  ck('화요일 **픽업 장소**가 그날 값', vb.location, '피아노학원');
  ck('  좌표도 그날 값', vb.lat + '/' + vb.lon, '37.5/127.5');
  ck('  그날 상세는 빈 값(요일별에는 상세 칸이 없다)', vb.addrDetail, '');
  const D = load(seed({ day: '화', leg: 'dropoff' })).api;
  const vd = D.legView(mkBy());
  ck('화요일 **하차 장소**가 그날 값', vd.location, '할머니집');
  ck('  좌표도 그날 값', vd.lat + '/' + vd.lon, '37.6/127.6');
  ck('  하원 상세는 **v325 처럼 빈 값**', vd.addrDetail, '');
  /* 다른 요일(요일 칸 없음) → 기본 */
  const A2 = load(seed({ day: '수', leg: 'pickup' })).api;
  ck('수요일(요일 칸 없음) 픽업은 **기본**', A2.legView(mkBy()).location, '집앞');
  ck('  상세도 기본 그대로', A2.legView(mkBy()).addrDetail, '101동');
  /* ★★ 기본만 있는 «회원» — v325 와 **같은 값** */
  ck('★★ 기본 «회원» 픽업 = v325 와 같음', A.legView(mkBase()).location, '우리집');
  ck('★★ 기본 «회원» 픽업 상세 = v325 와 같음', A.legView(mkBase()).addrDetail, '202호');
  ck('★★ 기본 «회원» 하차 = v325 와 같음', D.legView(mkBase()).location, '학원앞');
  ck('★★ 기본 «회원» 하차 상세 = v325 처럼 빈 값', D.legView(mkBase()).addrDetail, '');
  ck('★★ 기본 «회원» 하차 차량 = v325 와 같음', D.legCarOf(mkBase()), 'car2');
  ck('`on` 은 등원=on · 하원=offOn 그대로', String(A.legView(mkBase()).on) + '/' + String(D.legView(mkBase()).on), 'true/true');
  /* 물류·택배는 byDay 를 **읽지도 않는다** */
  const Lg = load(seed({ day: '화', leg: 'pickup', biz: 'logistics' })).api;
  ck('★ 물류는 화요일도 **기본**(byDay 안 읽음)', Lg.legView(mkBy()).location, '집앞');
  ck('  물류 차량도 기본', Lg.legCarOf(mkBy()), 'car1');
}

console.log(NL + '════ ② 그날 차량·코스');
{
  const A = load(seed({ day: '화', leg: 'pickup' })).api;
  ck('화요일 등원 차량', A.legCarOf(mkBy()), 'car2');
  ck('화요일 코스', A.dayCourseOf(mkBy(), '화'), 'c2');
  const D = load(seed({ day: '화', leg: 'dropoff' })).api;
  ck('화요일 하원 차량', D.legCarOf(mkBy()), 'car3');
  const A3 = load(seed({ day: '목', leg: 'pickup' })).api;
  ck('목요일 등원 차량(기본)', A3.legCarOf(mkBy()), 'car1');
  ck('목요일 코스(기본)', A3.dayCourseOf(mkBy(), '목'), 'c1');
  /* 소스에서 거르는 자리 넷이 모두 `dayCourseOf` 를 쓴다 */
  const n = (CODE.match(/dayCourseOf\(m,\s*currentDay\)===currentCourseId/g) || []).length;
  ck('운행 거르기 **셋**이 그날 코스를 쓴다(getActiveStudents·탭·명단)', n >= 3, true);
  ck('`m.courseId===currentCourseId` **0회**(남은 자리 없음)',
    (CODE.match(/m\.courseId===currentCourseId/g) || []).length, 0);
  ck('티맵 명단도 그날 코스', /todayListT[\s\S]{0,160}dayCourseOf\(m,currentDay\)===currentCourseId/.test(CODE), true);
  ck('코스 탭 수도 그날 코스', /dayCourseOf\(m,currentDay\)===c\.id&&m\.on/.test(CODE), true);
}

console.log(NL + '════ ③ 범위는 합집합 · 기본만 보는 자리는 따로');
{
  const A = load(seed({ day: '월' })).api;
  ck('`dayCarsAll` 합집합(네 대)', A.dayCarsAll(mkBy()).slice().sort().join(','), 'car1,car2,car3');
  ck('`legCarsAll` 등원 쪽', A.legCarsAll(mkBy(), 'pick').slice().sort().join(','), 'car1,car2');
  ck('`legCarsAll` 하원 쪽', A.legCarsAll(mkBy(), 'drop').slice().sort().join(','), 'car1,car3');
  ck('★★ `inCarEitherLeg` 는 **합집합** — 3호차도 참', A.inCarEitherLeg(mkBy(), 'car3'), true);
  ck('★ `inCarBase` 는 **기본만** — 3호차는 거짓', A.inCarBase(mkBy(), 'car3'), false);
  ck('  기본 «회원» 은 둘이 같다(합집합=기본)',
    String(A.inCarEitherLeg(mkBase(), 'car2')) + '/' + String(A.inCarBase(mkBase(), 'car2')), 'true/true');
  ck('  없는 차량은 둘 다 거짓',
    String(A.inCarEitherLeg(mkBy(), 'car9')) + '/' + String(A.inCarBase(mkBy(), 'car9')), 'false/false');
  const Lg = load(seed({ biz: 'logistics' })).api;
  ck('★ 물류 합집합은 **기본 하나**', Lg.dayCarsAll(mkBy()).join(','), 'car1');
  /* 소스: 「먼저 해제하세요」와 차량관리 해제 단추는 **기본**을 본다 */
  ck('`carLinkBlock` 이 `inCarBase` 를 쓴다', /inCarBase\(m, car\.id\)/.test(CODE), true);
  ck('차량관리에 **요일별 가지**가 있다(해제 단추 없음)',
    /if\(!inCarBase\(m, car\.id\)\)\{[\s\S]{0,500}요일별/.test(CODE), true);
  /* ★ 기사 «회원» 탭은 **그날 차량**만 보여 준다(사본은 합집합) */
  ck('`driverScopeMembers` 는 **그날 차량**으로 거른다',
    /dayCarOf\(m, currentDay, 'pick'\)===lock \|\| dayCarOf\(m, currentDay, 'drop'\)===lock/
      .test(grab(CODE, 'driverScopeMembers')), true);
  ck('  (그래서 `inCarEitherLeg` 를 더는 안 쓴다)',
    /inCarEitherLeg/.test(grab(CODE, 'driverScopeMembers')), false);
  ck('  그 가지에 `_rmBtn` 이 없다',
    /if\(!inCarBase\(m, car\.id\)\)\{([\s\S]*?)\} else if/.exec(CODE)[1].indexOf('_rmBtn'), -1);
}

console.log(NL + '════ ④ 기사 폰 사본 — 두 칸 + 합집합');
{
  const keys = /CAR_DATA_MEMBER_KEYS = \[([\s\S]*?)\];/.exec(CODE)[1];
  ck("사본에 `'byDay'`", keys.indexOf("'byDay'") >= 0, true);
  ck("사본에 `'aloneDrop'`", keys.indexOf("'aloneDrop'") >= 0, true);
  ck('사본 범위가 `inCarEitherLeg`(= 합집합)', /mine = \(members\|\|\[\]\)\.filter\(function\(m\)\{ return inCarEitherLeg\(m, cid\); \}\)/.test(CODE), true);
  /* 실제로 담기는지 — 소스의 `carDataDocFor` 를 떠서 돌린다 */
  const body = grab(CODE, 'carDataDocFor');
  const pre = 'var DAYS=["월","화","수","목","금","토","일"];'
    + 'var members=' + JSON.stringify([mkBy(), mkBase()]) + ';'
    + 'var cars=' + JSON.stringify(CARS) + ', courses=' + JSON.stringify(CRS) + ';'
    + 'var CAR_DATA_MEMBER_KEYS=[' + keys + '];'
    + 'function getBizType(){ return "academy"; }'
    + [grab(CODE, 'dropCarOf'), grab(CODE, 'byDayUsable'), grab(CODE, 'byDayOf'),
      grab(CODE, 'dayCarOf'), grab(CODE, 'legCarsAll'), grab(CODE, 'dayCarsAll'),
      grab(CODE, 'inCarEitherLeg')].join(NL);
  // eslint-disable-next-line no-new-func
  const doc = new Function(pre + NL + body + NL + 'return carDataDocFor("car3");')();
  ck('★★ 3호차 사본에 **요일별 «회원» 이 들어 있다**', doc.members.length, 1);
  ck('  그 «회원» 의 `byDay` 가 담겼다', !!(doc.members[0].byDay && doc.members[0].byDay['화']), true);
  ck('  화요일 하차 장소까지 담겼다', doc.members[0].byDay['화'].dropLoc, '할머니집');
  // eslint-disable-next-line no-new-func
  const doc1 = new Function(pre + NL + body + NL + 'return carDataDocFor("car1");')();
  ck('1호차 사본은 둘 다(기본 등원)', doc1.members.length, 2);
}

console.log(NL + '════ ⑤ 보완 D — 오늘 아닌 요일이면 보내기·완료 0');
{
  const A = load(seed({ day: '월' }));
  const today = A.api.todayDay();
  ck('`todayDay()` 가 DAYS 안의 값', ['월', '화', '수', '목', '금', '토', '일'].indexOf(today) >= 0, true);
  /* 오늘로 맞추면 통과 · 다른 요일이면 막힌다 */
  A.g.currentDay = today;
  ck('오늘을 보고 있으면 `notTodayBlocked()` 거짓', A.api.notTodayBlocked(), false);
  ck('  안내도 안 띄운다', A.g.toasts.length, 0);
  const other = ['월', '화', '수', '목', '금', '토', '일'].find((d) => d !== today);
  A.g.currentDay = other;
  ck('★★ 다른 요일이면 **막는다**', A.api.notTodayBlocked(), true);
  ck('  까닭을 알린다', /오늘\(.+요일\)만 보낼 수 있어요/.test(A.g.toasts[0] || ''), true);
  /* 소스: 보내기·완료 **다섯 자리**가 머리에서 막는다 */
  const gates = ['sendDropoffSoon', 'sendArrivalSoon', 'sendDropoffDone',
    'sendDeliveryDone', 'sendDepartNotify'];
  gates.forEach((n) => {
    const b = grab(CODE, n);
    /* ★ 85-A: 그 줄이 `if(!LIVE_APP_ON && !isDropLeg())` 로 넓어졌다(하원 단계는 위치 꺼짐에도 보낸다) — 꼴은 그대로 머리 한 줄
       ★ 77-D2: `sendDepartNotify` 는 그 앞에 「위치 꺼짐이면 멈춤」(쪽지 한 줄 + `if(!LIVE_APP_ON)` 한 줄)이 하나 더 있다 —
       둘 다 **머리**이고 둘 다 요청 0 이다(그 꼴만 받는다 · 다른 줄이 끼면 깨진다) */
    ck(n + ' **첫 줄**에서 막는다',
      /^function [^\n]*\n(?:\s*(?:\/\*[^\n]*\*\/)?\s*if\(!LIVE_APP_ON(?: && !isDropLeg\(\))?\)\{[^\n]*return; \}[^\n]*\n)?\s*if\(notTodayBlocked\(\)\) return;/.test(b), true);
  });
  ck('`notTodayBlocked()` 부르는 곳은 **다섯**',
    (CODE.match(/if\(notTodayBlocked\(\)\) return;/g) || []).length, gates.length);
  ck('운행 화면에 **꺼짐 안내 띠**가 있다',
    /_sendOff[\s\S]{0,400}보내기·완료는 꺼져 있어요/.test(CODE), true);
  /* ★ 85-A 보완: 학원·공공 하원 💬(하차완료 짝)를 뺐다 — 남은 자리 넷(곧도착 · 물류·택배 💬 · 납품/배송완료 · 하차완료) */
  ck('완료·보내기 단추가 흐려진다(`_offDim`)',
    (CODE.match(/\$\{_offDim\}/g) || []).length >= 4, true);
  ck('공유 창 단추도 오늘이 아니면 꺼진다', /const _on=!!departTplCode\(\) && _today;/.test(CODE), true);
  ck('  그 까닭을 적는다', /오늘\(' \+ todayDay\(\) \+ '요일\)만 보낼 수 있어요/.test(CODE), true);
}

console.log(NL + '════ ⑥ 보완 B — 삭제 때 그 값을 가진 byDay 칸만 비운다');
{
  /* 차량 — `carIdDrop:'car3'` 만 비우고 나머지 칸은 남는다 */
  const A = load(seed({}));
  ck('비울 칸 세기(차량 car3)', A.api.byDayRefScan('car', 'car3', false), 1);
  ck('  세기만 할 때는 저장 0', A.g.saved, 0);
  ck('  자료도 그대로', A.g.members[0].byDay['화'].carIdDrop, 'car3');
  ck('★★ 비우면 **그 칸만** 빈다', (A.api.byDayRefScan('car', 'car3', true), A.g.members[0].byDay['화'].carIdDrop), '');
  ck('  같은 요일의 다른 칸은 **남는다**', A.g.members[0].byDay['화'].carId, 'car2');
  ck('  장소도 남는다', A.g.members[0].byDay['화'].pickLoc, '피아노학원');
  ck('  저장은 한 번', A.g.saved, 1);
  /* 코스 */
  const B = load(seed({}));
  ck('코스 비울 칸 세기', B.api.byDayRefScan('course', 'c2', false), 1);
  B.api.byDayRefScan('course', 'c2', true);
  ck('코스만 비워진다', B.g.members[0].byDay['화'].courseId, '');
  ck('  차량은 남는다', B.g.members[0].byDay['화'].carId, 'car2');
  /* 뜻 있는 칸이 하나도 안 남으면 그 요일을 치운다 */
  const C = load(seed({ members: [{ id: 1, name: '혼자', carId: 'car1', carIdDrop: '', courseId: 'c1',
    days: ['화'], location: '집', lat: 1, lon: 1, byDay: { 화: { carId: 'car9' } } }] }));
  ck('빈 껍데기가 될 요일은 **치운다**',
    (C.api.byDayRefScan('car', 'car9', true), !!(C.g.members[0].byDay && C.g.members[0].byDay['화'])), false);
  ck('  `byDay` 자체도 치운다', C.g.members[0].byDay === undefined, true);
  /* 없는 값·없는 요일은 아무것도 안 한다 */
  const D = load(seed({}));
  ck('없는 차량이면 0건 · 저장 0', String(D.api.byDayRefScan('car', 'carX', true)) + '/' + D.g.saved, '0/0');
  ck('빈 id 는 0건', D.api.byDayRefScan('car', '', true), 0);
  ck('확인 창 글 — 비울 칸이 있으면 적는다', /요일별 설정 1곳도 함께 비워져요/.test(D.api.byDayRefNote('car', 'car3')), true);
  ck('  없으면 **아무 글자도 안 붙인다**', D.api.byDayRefNote('car', 'carX'), '');
  /* 소스: 두 삭제 자리가 부른다 */
  ck('차량 삭제가 부른다', /byDayRefScan\('car', car\.id, true\)/.test(CODE), true);
  /* ★ 92-S: 코스 삭제는 누를 때 잡아 둔 id(`_cid`)로 부른다(확인 뒤 차례 번호 대신 id 로 다시 찾음) */
  ck('코스 삭제가 부른다', /byDayRefScan\('course', (c\.id|_cid), true\)/.test(CODE), true);
  ck('차량 확인 창에 수를 적는다', /byDayRefNote\('car', car\.id\)/.test(CODE), true);
  ck('코스 확인 창에 수를 적는다', /byDayRefNote\('course', c\.id\)/.test(CODE), true);
}

console.log(NL + '════ ⑦ 기록이 들어가는 문서는 **오늘 요일**의 차량');
{
  ck('`_pickCarOf` 가 `todayDay()` 를 쓴다', /function _pickCarOf\(id\)\{[^\n]*todayDay\(\), 'pick'\)/.test(CODE), true);
  ck('`_dropCarOf` 가 `todayDay()` 를 쓴다', /function _dropCarOf\(id\)\{[^\n]*todayDay\(\), 'drop'\)/.test(CODE), true);
  ck('★★ 그 둘은 `currentDay` 를 **안 쓴다**(요일 탭이 기록을 옮기면 안 된다)',
    /function _(pick|drop)CarOf\(id\)\{[^\n]*currentDay/.test(CODE), false);
  /* 실제 값 — 오늘이 화요일일 때만 car2/car3 가 되는 것을 「오늘로 맞춰」 잰다 */
  const A = load(seed({}));
  const td = A.api.todayDay();
  const want = { pick: (td === '화') ? 'car2' : 'car1', drop: (td === '화') ? 'car3' : 'car1' };
  ck('오늘(' + td + ') 등원 담당 문서', A.api._pickCarOf(1), want.pick);
  ck('오늘(' + td + ') 하원 담당 문서', A.api._dropCarOf(1), want.drop);
  ck('기본 «회원» 은 오늘과 무관하게 기본',
    A.api._pickCarOf(2) + '/' + A.api._dropCarOf(2), 'car1/car2');
}

console.log(NL + '════ ⑧ 장소를 직접 읽는 곳 0');
{
  ck('★ `m.dropLocation || m.location` **0회**',
    (CODE.match(/m\.dropLocation \|\| m\.location/g) || []).length, 0);
  ck('`sendDropoffSoon` 이 `dayPlace` 를 쓴다',
    /var place = dayPlace\(m, currentDay, 'drop'\)\.loc/.test(grab(CODE, 'sendDropoffSoon')), true);
  ck('`legLoc`·`legLat`·`legLon` 도 한 벌을 쓴다',
    ['legLoc', 'legLat', 'legLon'].every((n) => /dayPlace\(m, currentDay, legKind\(\)\)/.test(grab(CODE, n))), true);
  ck('`legView` 도 한 벌', /dayPlace\(m, currentDay, legKind\(\)\)/.test(grab(CODE, 'legView')), true);
  /* 하차 알림 본문(승인 글)은 **한 글자도 안 바꿨다** */
  const OLDREF = process.env.COS_SRC_OLD_REF || T.thisRef(325);
  const OLD = LF(T.srcAt(OLDREF));
  const cut = (s) => { const a = s.indexOf('function buildDropoffMessage'); return s.slice(a, s.indexOf(NL + '}', a)); };
  /* ★ 77-D: 이 칸은 **그 회차의 약속** — 그 커밋의 글로 잰다(77-D 가 템플릿 코드·하차 글·발송 자리를 바꿨다) */
  ck('★ 하차 알림톡 승인 글은 **바이트로 같다** — v326 커밋 글', cut(LF(T.srcAt(T.thisRef(326)) || APP)) === cut(OLD), true);
}

console.log(NL + '════ ⑨ 좌표 없으면 기관 좌표로 안 바꾸고 드러낸다');
{
  const A = load(seed({})).api;
  ck('좌표 있으면 참', A.hasGeo({ lat: 37.1, lon: 127.1 }), true);
  ck('없으면 거짓', A.hasGeo({ lat: null, lon: null }), false);
  ck('0 도 거짓(안 잡힌 값)', A.hasGeo({ lat: 0, lon: 0 }), false);
  ck('글자여도 숫자면 참', A.hasGeo({ lat: '37.1', lon: '127.1' }), true);
  ck('칸이 없으면 거짓', A.hasGeo({}), false);
  ck('카드에 「위치 확인 필요」가 붙는다', /hasGeo\(s\)\?''\:[\s\S]{0,200}위치 확인 필요/.test(CODE), true);
  ck('최적화가 좌표 없는 지점을 **뺀다**', /const active=_all\.filter\(hasGeo\);/.test(CODE), true);
  ck('  몇 곳인지 알린다', /위치가 없는 '\+fmtNum\(_noGeoN\)/.test(CODE), true);
  ck('티맵도 **뺀다**', /const remaining=_remAll\.filter\(hasGeo\);/.test(CODE), true);
  /* ★★ v156 함정 — **운행·알림 길에는** 기관 좌표로 바꾸는 코드가 **0**이다.
     ★ 79-C 때 남은 한 자리는 **엑셀 가져오기 기본 주소**였다(`geocodeNext`) — 전부터 있던 것이고
       **이름을 `좌표실패` 에 담아 알려 준다**(조용하지 않다). 79-C 지시문 밖이라 안 건드렸고
       보고문 「예외로 남긴 표」에 적었다.
     ★★ **그 「하나」는 그 회차(v326)를 두고 한 기록**이라 `srcAt` 로 **그 커밋의 글**을 읽는다 —
       작업트리로 재면 **v329(79-G ⑤)가 그 자리를 없앤 순간 거짓으로 깨진다**(실제로 깨졌다).
       「지금도 그러한가」는 바로 아래에서 **0**으로 잰다. */
  const SRC326 = T.srcAt(process.env.COS_SRC_NEW_REF || T.thisRef(326));
  const subs = (SRC326.match(/\.lat\s*=\s*orgSettings\.destLat/g) || []).length;
  ck('★ 그 회차(v326)에 기관 좌표로 바꾸는 자리는 **하나**', subs, 1);
  ck('  그 자리는 **이름을 알려 준다**(조용하지 않다)',
    /m\.lat=orgSettings\.destLat; m\.lon=orgSettings\.destLon; 좌표실패\.push\(m\.name\)/.test(SRC326), true);
  /* ★★ 지금 — v329(79-G ⑤)가 그 한 자리마저 없앴다(좌표를 비우고 ⚠ 를 띄운다) → **0곳** */
  ck('★★ 지금은 **0곳**(v329 가 엑셀 길도 비우기로 바꿨다)',
    (CODE.match(/\.lat\s*=\s*orgSettings\.destLat/g) || []).length, 0);
  ck('  그 자리는 이제 **비우고 이름을 알려 준다**',
    /m\.lat=null; m\.lon=null; 좌표실패\.push\(m\.name\)/.test(CODE), true);
  ['legView', 'dayPlace', 'optimizeRoute', 'openTmap', 'sendDropoffSoon'].forEach((n) => {
    ck('  ' + n + ' 에는 0회', /orgSettings\.dest(Lat|Lon)\s*;|\.lat\s*=\s*orgSettings/.test(grab(CODE, n)), false);
  });
}

console.log(NL + '════ ⑩ 서버·규칙 0줄 · 버전 · 물류·택배 변화 0 · 로그아웃 짝');
{
  const THIS = process.env.COS_SRC_NEW_REF || T.thisRef(326);
  const PREV = process.env.COS_SRC_PREV_REF || (THIS ? THIS + '~1' : 'HEAD');
  const names = cp.execSync('git -C ' + COS_ROOT + ' diff --name-only ' + PREV
    + (THIS ? ' ' + THIS : ''), { maxBuffer: 1 << 24 }).toString().trim().split('\n').filter(Boolean);
  console.log('      (잰 자리: ' + PREV + ' → ' + (THIS || '작업트리') + ')');
  ck('★★ `api/`·`lib/` 0줄', names.filter((f) => /^(api|lib)\//.test(f)).join(','), '');
  ck('★★ `firestore.rules` 0줄', names.indexOf('firestore.rules'), -1);
  ck('★★ `storage.rules` 0줄', names.indexOf('storage.rules'), -1);
  ck('★ `relay/` 0줄', names.filter((f) => /^relay\//.test(f)).join(','), '');
  ck('`APP_VERSION` 326', (/const APP_VERSION = (\d+);/.exec(T.srcAt(THIS)) || [])[1], '326');
  ck('`version.json` 326', JSON.parse(T.srcAt(THIS, 'version.json')).version, 326);
  /* 물류·택배 — `byDay` 를 읽는 길이 **업종으로 막힌다** */
  const Lg = load(seed({ biz: 'logistics', day: '화', leg: 'pickup' })).api;
  ck('물류 `byDayUsable()` 거짓', Lg.byDayUsable(), false);
  ck('물류 `byDayOf` 늘 null', Lg.byDayOf(mkBy(), '화'), null);
  ck('물류 `dayCourseOf` 기본', Lg.dayCourseOf(mkBy(), '화'), 'c1');
  ck('물류 `dayPlace` 기본', Lg.dayPlace(mkBy(), '화', 'pick').loc, '집앞');
  const Dl = load(seed({ biz: 'delivery', day: '화', leg: 'pickup' })).api;
  ck('택배도 같다', Dl.legView(mkBy()).location, '집앞');
  /* 로그아웃 짝 — 새로 더한 것은 **함수**뿐이다 */
  ck('새 기기 저장 칸 0', /setItem\('tkd_(today|sendoff|byday)/.test(CODE), false);
  ck('새 전역 0(`_sendOff`·`_offDim` 는 **그릴 때만 쓰는 지역 변수**)',
    /^var _sendOff|^var _offDim/m.test(CODE), false);
  ck('  그 둘은 `renderDrive` 안에 있다', /function renderDrive\(\)\{[\s\S]*?var _sendOff = !viewingToday\(\);/.test(CODE), true);
  ck('새 리스너 0', (CODE.match(/onSnap\(/g) || []).length, (codeOnly(LF(T.srcAt(process.env.COS_SRC_OLD_REF || T.thisRef(325)))).match(/onSnap\(/g) || []).length);
  /* ★ 77-G: 이 칸은 **그 회차의 약속**(그 회차에 새 타이머 0) — 그 커밋의 글로 잰다(77-G 가 위치 제공 알림 60초 타이머를 더했다 · stopLive 가 거둔다) */
  ck('새 타이머 0 — v326 커밋 글', (codeOnly(LF(T.srcAt(T.thisRef(326)) || APP)).match(/setInterval\(/g) || []).length, (codeOnly(LF(T.srcAt(process.env.COS_SRC_OLD_REF || T.thisRef(325)))).match(/setInterval\(/g) || []).length);
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass
  : '✔ ' + pass + '/' + (pass + fail) + ' 전부 통과'));
console.log('※ 앱 소스를 떠서 함수만 돌렸다 — 실서비스 Firestore 0 · 진짜 발송 0');
process.exit(fail ? 1 : 0);
