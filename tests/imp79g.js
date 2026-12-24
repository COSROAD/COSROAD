/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드79-G — 개선 제안 반영 여섯(탑승 토글·사본 쓰기·칩 수·💬 색·엑셀 좌표·다시 보내기) (v329)
   보는 것
     ⓞ **대조 시험** — v328 에서는 토글에 문지기가 없었고 · 사본을 조건 없이 전 차량 썼고
        · 칩을 기본 등원차로 셌고 · 💬 색이 하드코딩이었고 · 엑셀이 기관 좌표를 넣었다
     ① 토글 — `notTodayBlocked('바꿀')` · 보내기 다섯 자리 글은 **한 글자도 안 바뀜**
     ② 사본 — `value` 만 견주고 `updatedAt` 은 비교에서 뺀다 · 기준본 자리와 **버리는 자리 둘**
     ③ 칩 수 = 목록 기준(`inCarEitherLeg`)
     ④ 💬 — `#FEE500` **0회** · 변수 둘 그대로(`:root` 에 둘)
     ⑤ 엑셀 — 기관 좌표 **0회** · 비워 두고 이름을 알린다 · 요일별은 종전대로 줄 안 올림
     ⑥ «알림장» — 그날 보낸 것이면 확인 창 · 서버 호출은 **콜백 안**
     ⑦ 서버·규칙 0줄 · 버전 329 · 로그아웃 짝
   ★ 앱 소스를 떠서 함수만 돌린다(가짜 전역) — 실서비스 Firestore 0 · 진짜 발송 0 */
const fs = require('fs');
const cp = require('child_process');
const T = require('./thisref.js');

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 42)
    + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => x.replace(/\r\n/g, '\n');
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const blank = (s) => s.replace(/[^\n]/g, ' ');
const codeOnly = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank)
  .replace(/^[ \t]*\/\/.*$/gm, blank).replace(/<!--[\s\S]*?-->/g, blank);
const CODE = codeOnly(APP);
/* ★★ 함수를 떠 오는 자리 — 두 가지를 조심해야 한다(둘 다 이 회차에 겪었다):
   ① **`async` 를 함께** 떠야 한다 — `'function '+n+'('` 로 찾으면 `async function …` 의
     `async` 가 빠져 안쪽 `await` 가 **문법 오류**가 된다(`rebuildCarData` 가 그랬다).
   ② **한 줄 함수**는 `\n}` 로 끝을 찾으면 **다음 함수까지** 삼킨다(`toggleStudent` 가 그랬다 —
     v328 에 문지기가 없는데 「있다」고 나왔다). 한 줄짜리는 `grabLine` 으로 떠 온다. */
function grab(src, n) {
  const a = src.indexOf('function ' + n + '(');
  if (a < 0) throw new Error(n + ' 를 못 찾음');
  const pre = src.slice(Math.max(0, a - 6), a);
  const from = (pre === 'async ') ? a - 6 : a;
  const b = src.indexOf(NL + '}', a);
  return src.slice(from, b + 2);
}
/* 한 줄로 적힌 함수 — 그 **한 줄만** 떠 온다 */
function grabLine(src, n) {
  const a = src.indexOf('function ' + n + '(');
  if (a < 0) throw new Error(n + ' 를 못 찾음');
  const s = src.lastIndexOf(NL, a) + 1;
  const e = src.indexOf(NL, a);
  return src.slice(s, e < 0 ? src.length : e);
}

/* ── ② 사본 쓰기를 **실제로 돌려** 쓰기 수를 센다 ─────────────────────────────
   `rebuildCarData` 와 그것이 쓰는 한 벌을 소스에서 떠서, 가짜 Firestore 로 돌린다.
   ★ 「관리자 로그인 ×3」은 **새 페이지 세 번**이다 → 기준본(`_cdBase`)을 비우고 다시 돈다. */
function carDataRig(src, members, cars, server) {
  const names = ['rebuildCarData', 'carDataDocFor', 'dropCarOf', 'byDayUsable', 'byDayOf',
    'dayCarOf', 'legCarsAll', 'dayCarsAll', 'inCarEitherLeg'];
  let body = '';
  names.forEach((n) => { body += grab(src, n) + NL; });
  const hasBase = /var _cdBase = \{\};/.test(src);
  const pre = 'var DAYS=["월","화","수","목","금","토","일"];' + NL
    + 'var members=' + JSON.stringify(members) + ';' + NL
    + 'var cars=' + JSON.stringify(cars) + ';' + NL
    + 'var courses=[{id:"c1",name:"3시반",depart:"15:00",arrive:"15:40"}];' + NL
    + 'var CAR_DATA_MEMBER_KEYS=' + JSON.stringify(
      JSON.parse('[' + (/CAR_DATA_MEMBER_KEYS = \[([\s\S]*?)\];/.exec(src)[1]).replace(/'/g, '"') + ']')) + ';' + NL
    + (hasBase ? 'var _cdBase = {};' + NL : '')
    + 'var currentMode="admin";' + NL
    /* ★★ 서버 상태는 **참조로** 받는다 — `JSON.stringify` 로 넘기면 틀마다 **복사본**이 되어
       「로그인 ×3」이 매번 **빈 서버**를 보고 전부 다시 쓴다(처음에 그랬다 · 6건으로 나왔다).
       「여러 번 로그인」을 재려면 **같은 서버 객체**를 봐야 한다. */
    + 'var WRITES=[], DELS=[], READS=0;' + NL
    + 'function getBizType(){ return "academy"; }' + NL
    + 'function getFbOrgId(){ return "t1"; }' + NL
    + 'function isDemoMode(){ return false; }' + NL
    + 'function isReadOnlyMode(){ return false; }' + NL
    + 'function okToWriteNow(){ return true; }' + NL
    + 'function baseOrgGuard(){ return "t1"; }' + NL
    + 'var window={ _db:{}, _firestore:{' + NL
    + '  doc:function(){ var p=Array.prototype.slice.call(arguments,1); return {key:p.slice(2).join("/")}; },' + NL
    + '  collection:function(){ return {key:"carData"}; },' + NL
    + '  setDoc:async function(r,d){ WRITES.push(r.key); SRV[r.key]=d; },' + NL
    + '  deleteDoc:async function(r){ DELS.push(r.key); delete SRV[r.key]; },' + NL
    + '  getDocs:async function(){ READS++; var ks=Object.keys(SRV);' + NL
    + '    return { forEach:function(cb){ ks.forEach(function(k){ cb({ id:k.split("/").pop(),' + NL
    + '      data:function(){ return SRV[k]; } }); }); } }; }' + NL
    + '} };' + NL
    + 'var console={ log:function(){} };' + NL;
  // eslint-disable-next-line no-new-func
  return new Function('SRV', pre + body + NL
    + 'return { run:async function(){ await rebuildCarData(); },'
    + '  reset:function(){ ' + (hasBase ? '_cdBase = {};' : '') + ' },'
    + '  stats:function(){ return { w:WRITES.slice(), d:DELS.slice(), r:READS, srv:SRV }; },'
    + '  clear:function(){ WRITES=[]; DELS=[]; READS=0; },'
    + '  setMembers:function(m){ members=m; } };')(server || {});
}
const MEM = [
  { id: 1, name: '가하은', carId: 'car1', carIdDrop: '', courseId: 'c1', days: ['월', '화'],
    location: '집1', lat: 1, lon: 2, phone: '010-1' },
  { id: 2, name: '나다은', carId: 'car2', carIdDrop: '', courseId: 'c1', days: ['월'],
    location: '집2', lat: 3, lon: 4, phone: '010-2' }
];
const CARS = [{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }];

/* ══════════════════════════════════════════════════════════════════════════ */
/* ★ 맨 위에서 `await` 를 쓰면 node 가 **ES 모듈로 읽어** `require` 와 부딪힌다
   (`ERR_AMBIGUOUS_MODULE_SYNTAX` — 처음에 그랬다) → 전체를 async 로 감싼다. */
(async () => {

console.log(NL + '════ ⓞ 대조 시험 — v328 에서는 이랬다');
{
  const OLDREF = process.env.COS_SRC_OLD_REF || T.thisRef(328);
  const OLD = LF(T.srcAt(OLDREF));
  const OLDC = codeOnly(OLD);
  console.log('      (v328 자리: ' + (OLDREF || '찾지 못함') + ')');
  ck('★ v328 토글에 문지기 **없음**', /notTodayBlocked/.test(grabLine(OLDC, 'toggleStudent')), false);
  ck('★ v328 사본은 **조건 없이** 전 차량', /keep\[cid\] = 1;\s*await setDoc\(/.test(OLDC), true);
  ck('  v328 에 `_cdBase` 0회', (OLDC.match(/_cdBase/g) || []).length, 0);
  ck('★ v328 칩 수는 **기본 등원차**', /m\.carId===c\.id;\}\)\.length/.test(OLDC), true);
  ck('★ v328 💬 색이 하드코딩', (OLDC.match(/background:#FEE500/g) || []).length, 2);
  ck('★ v328 엑셀이 **기관 좌표**를 넣었다',
    /m\.lat=orgSettings\.destLat; m\.lon=orgSettings\.destLon/.test(OLDC), true);
  ck('★ v328 «알림장» 에 확인 창 없음', /showConfirmModal/.test(grab(OLDC, 'sendNoticeSms')), false);
  /* ★★ v328 판으로 **실제로 돌려** 쓰기 수를 잰다 — 로그인 세 번에 매번 전 차량 */
  const srv = {};
  let sum = 0;
  for (let i = 0; i < 3; i++) {
    const rig = carDataRig(OLDC, MEM, CARS, srv);
    // eslint-disable-next-line no-await-in-loop
    await rig.run();                     /* ★ `await` 를 빼면 절반만 세어진다(처음에 3이 나왔다) */
    sum += rig.stats().w.length;
  }
  ck('★★★ v328 재현 — 로그인 ×3 에 사본 쓰기 **6건**(=2대×3)', sum, 6);
}

console.log(NL + '════ ① 탑승/하차 토글 — 오늘만');
{
  /* ★ 80-E(v335): 토글이 여러 줄이 되었다(끈 날짜) — 한 줄이면 grabLine, 아니면 grab(끝 `\n}`) */
  const _tg1 = grabLine(CODE, 'toggleStudent');
  const tg = /saveRideStateFromMembers/.test(_tg1) ? _tg1 : grab(CODE, 'toggleStudent');
  ck('토글 **첫 줄**에서 막는다', /^function toggleStudent\(mIdx(, _noChain)?\)\{ if\(notTodayBlocked\('바꿀'\)\) return;/.test(tg)   /* ★ 91-N: 둘째 인자(되돌린 뒤 다시 완료 = 출발 알림 0)가 붙어도 막기는 그대로 첫 줄 */, true);
  ck('  막히면 **쓰지 않는다**(`saveRideStateFromMembers` 가 뒤에 있다)',
    tg.indexOf('notTodayBlocked') < tg.indexOf('saveRideStateFromMembers'), true);
  /* 한 벌이 말을 가린다 — 인자를 안 주면 v326 과 **같은 글** */
  const nb = grab(CODE, 'notTodayBlocked');
  ck('한 벌이 말을 받는다', /function notTodayBlocked\(what\)/.test(nb), true);
  ck('  기본은 「보낼」(v326 글 그대로)', /\(what\|\|'보낼'\)/.test(nb), true);
  ck('★ 보내기 다섯 자리는 **인자를 안 준다**(글이 안 바뀌었다)',
    (CODE.match(/if\(notTodayBlocked\(\)\) return;/g) || []).length, 5);
  /* ★ 91-K: 순서 정하기 빼기·넣기(routeEditOut·routeEditIn)도 같은 「바꿀」 문지기를 쓴다 — 이 약속(v329)은 그 회차 커밋 글로 잰다 */
  ck('  토글만 「바꿀」(v329 커밋 글)', (codeOnly(LF(T.srcAt(T.thisRef(329)) || APP)).match(/notTodayBlocked\('바꿀'\)/g) || []).length, 1);
  /* 실제로 돌려 본다 — 오늘이면 통과, 다른 요일이면 쓰기 0 */
  /* ★ 80-E(v335): 토글이 끌 때 그날 날짜(`todayStr`)를 적는다 — 함께 떠 온다(없으면 ReferenceError) */
  const names = ['notTodayBlocked', 'viewingToday', 'todayDay', 'todayStr', 'toggleStudent', 'isDropLeg'];
  /* ★ 91-K: 토글 핵심이 `rideOffApply` 한 벌로 나갔다(순서 정하기 빼기·넣기와 같은 함수) — 있으면 함께 떠 온다 */
  if (/function rideOffApply\(/.test(CODE)) names.push('rideOffApply', 'isLogiBiz');
  let body = '';
  names.forEach((n) => { body += grab(CODE, n) + NL; });
  const mk = (day) => {
    const pre = 'var DAYS=["월","화","수","목","금","토","일"];' + NL
      + 'var currentDay=' + JSON.stringify(day) + ', driveLeg="pickup";' + NL
      + 'var members=[{id:1,on:true,offOn:true}];' + NL
      + 'var optimizedOrder=null, etaMap={}, SAVED=0, TOASTS=[];' + NL
      + 'function getBizType(){ return "academy"; }' + NL
      + 'function saveRideStateFromMembers(){ SAVED++; }' + NL
      + 'function renderDrive(){}' + NL
      + 'function showToast(s){ TOASTS.push(String(s)); }' + NL
      /* ★ 90-M(v378): 토글이 등원 탑승(끔)이면 다음 곳 출발 알림을 부른다 — 그 둘은 이 시험 밖(빈 함수) */
      + 'function isLogiBiz(){ return false; } function departChainNext(){} function liveLegOn(){}' + NL   /* ★ 91-O 보정: 완료 = 그 구간 위치 공유 다시(이 시험 밖) */
      /* ★ 90-U2(v387): 토글이 도착 예정을 다시 센다 — 이 시험 밖(빈 함수) */
      + 'function etaRecalc(){}' + NL;
    // eslint-disable-next-line no-new-func
    return new Function(pre + body + NL
      + 'toggleStudent(0); return { saved:SAVED, on:members[0].on, toasts:TOASTS, today:todayDay() };')();
  };
  const td = mk('월').today;
  const r1 = mk(td);
  ck('오늘(' + td + ')이면 바뀌고 저장된다', r1.saved + '/' + String(r1.on), '1/false');
  const other = ['월', '화', '수', '목', '금', '토', '일'].find((d) => d !== td);
  const r2 = mk(other);
  ck('★★ 다른 요일(' + other + ')이면 **저장 0 · 값도 안 바뀜**',
    r2.saved + '/' + String(r2.on), '0/true');
  ck('  까닭을 「바꿀」로 알린다', /오늘\(.+요일\)만 바꿀 수 있어요/.test(r2.toasts[0] || ''), true);
}

console.log(NL + '════ ② 기사 사본 — 바뀐 차량만 쓴다');
{
  ck('`value` 만 견준다(`updatedAt` 은 비교에서 뺐다)',
    /if\(_cdBase\[cid\] === want\) continue;/.test(CODE), true);
  ck('  기준본 자리는 **`_cdBase` 한 곳**', (CODE.match(/^var _cdBase = \{\};$/mg) || []).length, 1);
  ck('★★ 버리는 자리 **둘** — `baseOrgGuard`', /_cdBase = \{\};/.test(grab(CODE, 'baseOrgGuard')), true);
  ck('★★   그리고 `csQueueReset`', /_cdBase = \{\};/.test(grab(CODE, 'csQueueReset')), true);
  ck('  문지기 넷 그대로(기사·데모·읽기전용·첫 동기화)',
    ['currentMode===\'driver\'', 'isDemoMode()', 'isReadOnlyMode()', 'okToWriteNow()']
      .every((s) => grab(CODE, 'rebuildCarData').indexOf(s) >= 0), true);

  /* ㉠ 관리자 로그인 ×3 — **새 페이지 세 번**(기준본 비움) · 서버에 이미 있으면 쓰기 0 */
  const srv = {};
  const first = carDataRig(CODE, MEM, CARS, srv);
  await first.run();
  const s1 = first.stats();
  ck('㉠ 처음(옛 업체 — 문서 없음)은 **만든다** 2건', s1.w.length, 2);
  let again = 0, reads = 0;
  for (let i = 0; i < 3; i++) {
    const rig = carDataRig(CODE, MEM, CARS, srv);
    // eslint-disable-next-line no-await-in-loop
    await rig.run();
    again += rig.stats().w.length; reads += rig.stats().r;
  }
  ck('★★★ 관리자 로그인 ×3 — 사본 쓰기 **0건**(v328 은 6건)', again, 0);
  ck('   그 대신 목록 읽기는 세 번(전부터 하던 그 읽기)', reads, 3);

  /* ㉡ «회원» 하나를 고치면 **그 차량 문서만** 1건 */
  const rig2 = carDataRig(CODE, MEM, CARS, srv);
  const MEM2 = JSON.parse(JSON.stringify(MEM));
  MEM2[0].name = '가하은(고침)';
  rig2.setMembers(MEM2);
  await rig2.run();
  const s2 = rig2.stats();
  ck('★★ ㉡ «회원» 하나 고침 → **1건**', s2.w.length, 1);
  ck('   그 차량 문서만', s2.w.join(','), 'carData/car1');

  /* ㉢ 같은 세션에서 다시 부르면 **읽기도 0**(기준본이 다 차 있다) */
  rig2.clear();
  await rig2.run();
  const s3 = rig2.stats();
  ck('★ ㉢ 같은 세션 재호출 — 쓰기 0 · **읽기 0**', s3.w.length + '/' + s3.r, '0/0');

  /* ㉣ 차량을 지우면 그 사본이 **치워진다**(읽기 없이도) */
  const rig3 = carDataRig(CODE, MEM, CARS, srv);
  await rig3.run();
  rig3.clear();
  const rig3b = rig3;
  // 차량 하나를 뺀다 — 같은 틀에서 cars 를 못 바꾸므로 새 틀로 돌린다
  const rigDel = carDataRig(CODE, MEM, [CARS[0]], srv);
  await rigDel.run();
  const s4 = rigDel.stats();
  ck('★ ㉣ 차량을 빼면 그 사본을 **지운다**', s4.d.join(','), 'carData/car2');
  ck('   남은 차량은 **안 쓴다**(값이 같다)', s4.w.length, 0);

  /* ㉤ 업체가 바뀌면(기준본 비움) **새 업체 서버에 맞춰 다시 쓴다** — 남의 사본 0 */
  const srvB = {};                       /* B 업체 서버는 비어 있다 */
  const rigB = carDataRig(CODE, MEM, CARS, srvB);
  await rigB.run();
  ck('★★ ㉤ 업체 왕복 — B 업체에는 **새로 쓴다** 2건', rigB.stats().w.length, 2);
  ck('   A 업체 사본은 그대로(섞이지 않는다)', Object.keys(srv).sort().join(','), 'carData/car1');

  /* ㉥ 목록을 **못 읽으면 전부 쓴다**(안전한 쪽) */
  const bad = carDataRig(CODE, MEM, CARS, {});
  ck('★ 목록 읽기 실패 때 전부 쓰는 길이 있다(`seen = null`)',
    /\}catch\(e\)\{ seen = null;/.test(CODE), true);
  void bad; void rig3b; void s1;
}

console.log(NL + '════ ③ 차량관리 칩 수 = 목록 기준');
{
  ck('칩 수가 `inCarEitherLeg`', /var cnt=members\.filter\(function\(m\)\{return inCarEitherLeg\(m, c\.id\);\}\)\.length;/.test(CODE), true);
  ck('  옛 기준(`m.carId===c.id`) **0회**', (CODE.match(/m\.carId===c\.id;\}\)\.length/g) || []).length, 0);
  ck('  아래 목록도 같은 기준', /var carMembers=members\.filter\(function\(m\)\{return inCarEitherLeg\(m, car\.id\);\}\)/.test(CODE), true);
  /* 실제로 세어 본다 — 요일별로만 2호차를 타는 «회원» 이 있으면 둘이 같아야 한다 */
  const names = ['byDayUsable', 'byDayOf', 'dayCarOf', 'dropCarOf', 'legCarsAll',
    'dayCarsAll', 'inCarEitherLeg'];
  let body = '';
  names.forEach((n) => { body += grab(CODE, n) + NL; });
  const M3 = [
    { id: 1, carId: 'car1', carIdDrop: '', byDay: { 화: { carId: 'car2' } } },
    { id: 2, carId: 'car2', carIdDrop: '' },
    { id: 3, carId: 'car1', carIdDrop: 'car2' }
  ];
  const pre = 'var DAYS=["월","화","수","목","금","토","일"];' + NL
    + 'var members=' + JSON.stringify(M3) + ';' + NL
    + 'function getBizType(){ return "academy"; }' + NL;
  // eslint-disable-next-line no-new-func
  const api = new Function(pre + body + NL + 'return { n:function(cid){ '
    + 'return members.filter(function(m){ return inCarEitherLeg(m, cid); }).length; } };')();
  ck('★ 2호차 — 칩·목록 모두 **셋**(요일별 1 + 기본 1 + 하원 1)', api.n('car2'), 3);
  ck('  1호차는 둘', api.n('car1'), 2);
}

console.log(NL + '════ ④ 💬 색 — 변수로');
{
  ck('★★ `#FEE500` 하드코딩 **0회**(`:root` 선언·쪽지 제외)',
    (CODE.match(/background:#FEE500/g) || []).length, 0);
  /* ★ 85-A 보완(사장님 12-03): 학원·공공 하원 카드 💬 를 뺐다 — 「두 자리」는 **79-G 회차의 약속**이라 그 커밋 글로 재고, 지금은 하나(물류·택배)다 */
  const C329 = codeOnly(LF(T.srcAt(T.thisRef(329)) || APP));
  ck('  운행 카드 두 자리가 변수 — 79-G 커밋 글',
    (C329.match(/background:var\(--kakao\);border:1px solid #F5DC00/g) || []).length, 2);
  ck('  (지금) 하원 💬 를 뺀 뒤 한 자리(물류·택배) — 85-A 보완',
    (CODE.match(/background:var\(--kakao\);border:1px solid #F5DC00/g) || []).length, 1);
  ck('★ `:root` 카톡 변수는 **둘 그대로**(61-2 원칙)',
    (APP.match(/--kakao[a-z-]*:/g) || []).length, 2);
  ck('  테두리는 그대로 뒀다(변수를 더하지 않았다) — 79-G 커밋 글',
    (C329.match(/border:1px solid #F5DC00/g) || []).length, 2);
  /* ★★ **글자색은 넣지 않았다** — 지시문 ④ 는 `var(--kakao-ink)` 도 적었지만 같은 줄에
     「화면 변화 0 확인」이 있다. 실제 크롬으로 **같은 자리에서 스타일만 바꿔** 재어 보니
     바탕만 바꾸면 사진이 **746B 로 바이트까지 같고**, 글자색까지 넣으면 **761B 로 달라졌다**
     (💬 가 `color` 를 따른다). 「화면 변화 0」을 택했다 — `run329.js` ⓒ 가 매번 다시 잰다. */
  ck('★★ 글자색은 안 넣었다(💬 가 `color` 를 따라 **픽셀이 달라진다**)',
    (CODE.match(/color:var\(--kakao-ink\);border:1px solid #F5DC00/g) || []).length, 0);
}

console.log(NL + '════ ⑤ 엑셀 기본 주소 — 기관 좌표를 넣지 않는다');
{
  /* ★ 92-I: 이 칸은 **그 회차(v329)의 약속** — 그 커밋의 글로 잰다(92-I 가 하차 못 찾음을 픽업 좌표로 대신하지 않게 고쳤다) */
  const CODE = codeOnly(LF(T.srcAt(T.thisRef(329)) || APP));
  ck('★★ 기관 좌표 넣는 코드 **0회**',
    (CODE.match(/\.lat=orgSettings\.destLat/g) || []).length, 0);
  ck('  비워 두고 이름을 알린다',
    /else \{ m\.lat=null; m\.lon=null; 좌표실패\.push\(m\.name\); \}/.test(CODE), true);
  ck('  하차 좌표도 따라서 빈다(`m.lat` 을 베낀다)',
    /else \{ m\.dropLat=m\.lat; m\.dropLon=m\.lon; \}/.test(CODE), true);
  ck('★ 그 줄은 **올라간다**(`_drop79` 를 세우지 않는다)',
    /좌표실패\.push\(m\.name\); \}[\s\S]{0,400}_drop79/.test(CODE)
      ? /좌표실패[\s\S]{0,120}_drop79/.test(CODE) : false, false);
  ck('  요일별 장소는 **종전대로 그 줄 안 올림**',
    /_bdBad\.push\(why\); m\._drop79=true;/.test(CODE), true);
  ck('  카드가 그 «회원» 에 「위치 확인 필요」를 띄운다(v326 한 벌)',
    /hasGeo\(s\)\?''\:[\s\S]{0,200}위치 확인 필요/.test(CODE), true);
  ck('  최적화·티맵이 빼는 길도 그대로',
    /const active=_all\.filter\(hasGeo\);/.test(CODE) && /const remaining=_remAll\.filter\(hasGeo\);/.test(CODE), true);
}

console.log(NL + '════ ⑥ «알림장» 다시 보내기 — 그날 보낸 것이면 묻는다');
{
  const fn = grab(CODE, 'sendNoticeSms');
  ck('확인 창을 거친다', /showConfirmModal\(function\(\)\{ sendNoticeSms\(id, true\); \}/.test(fn), true);
  ck('  「이미 보냈어요 — 또 보낼까요?」', /오늘 이미 보냈어요 — 또 보낼까요\?/.test(fn), true);
  ck('★ 그날 기준(`sentTs`)으로 가린다', /localDateStr\(new Date\(_ts\)\) === todayStr\(\)/.test(fn), true);
  ck('  `sentTs` 없는 옛 기록은 **묻는 쪽**', /\(!_ts \|\|/.test(fn), true);
  ck('★★ 서버 호출보다 **먼저** 묻는다(취소하면 요청 0)',
    fn.indexOf('showConfirmModal') < fn.indexOf('loadAligoSettings'), true);
  ck('  단추는 늘지 않았다(목록 글자 그대로)',
    /onclick="sendNoticeSms\('\+n\.id\+'\)"/.test(CODE), true);
  ck('  제목은 한 줄(`\\n` 없음)', /또 보낼까요\?', '보내기'\)/.test(fn), true);
}

console.log(NL + '════ ⑦ 서버·규칙 0줄 · 버전 · 로그아웃 짝');
{
  const THIS = process.env.COS_SRC_NEW_REF || T.thisRef(329);
  const PREV = process.env.COS_SRC_PREV_REF || (THIS ? THIS + '~1' : 'HEAD');
  const names = cp.execSync('git -C ' + COS_ROOT + ' diff --name-only ' + PREV
    + (THIS ? ' ' + THIS : ''), { maxBuffer: 1 << 24 }).toString().trim().split('\n').filter(Boolean);
  console.log('      (잰 자리: ' + PREV + ' → ' + (THIS || '작업트리') + ')');
  ck('★★ `api/`·`lib/` 0줄', names.filter((f) => /^(api|lib)\//.test(f)).join(','), '');
  ck('★★ `firestore.rules` 0줄', names.indexOf('firestore.rules'), -1);
  ck('★★ `storage.rules` 0줄', names.indexOf('storage.rules'), -1);
  ck('`APP_VERSION` 329', (/const APP_VERSION = (\d+);/.exec(T.srcAt(THIS)) || [])[1], '329');
  ck('`version.json` 329', JSON.parse(T.srcAt(THIS, 'version.json')).version, 329);
  /* 로그아웃 짝 — 새 전역은 **`_cdBase` 하나**이고 버리는 자리가 둘이다 */
  ck('★ 새 전역은 `_cdBase` 하나', (CODE.match(/^var _cd[A-Za-z]* = /mg) || []).length, 1);
  ck('새 기기 저장 칸 0', /setItem\('tkd_cdbase|setItem\('tkd_cardata/.test(CODE), false);
  const OLDC = codeOnly(LF(T.srcAt(process.env.COS_SRC_OLD_REF || T.thisRef(328))));
  ck('새 리스너 0', (CODE.match(/onSnap\(/g) || []).length, (OLDC.match(/onSnap\(/g) || []).length);
  /* ★ 77-G: 이 칸은 **그 회차의 약속**(그 회차에 새 타이머 0) — 그 커밋의 글로 잰다(77-G 가 위치 제공 알림 60초 타이머를 더했다 · stopLive 가 거둔다) */
  ck('새 타이머 0 — v329 커밋 글', (codeOnly(LF(T.srcAt(T.thisRef(329)) || APP)).match(/setInterval\(/g) || []).length, (OLDC.match(/setInterval\(/g) || []).length);
  ck('★ 바뀐 파일은 앱·묶음·문서뿐',
    names.filter((f) => !/^(index\.html|version\.json|CLAUDE\.md|tests\/)/.test(f)).join(','), '');
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass
  : '✔ ' + pass + '/' + (pass + fail) + ' 전부 통과'));
console.log('※ 앱 소스를 떠서 함수만 돌렸다 — 실서비스 Firestore 0 · 진짜 발송 0');
process.exit(fail ? 1 : 0);

})();
