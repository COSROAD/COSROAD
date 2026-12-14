/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드79-E — 서버 요일별 한 벌 · `orgPhones` 합집합 · `_dropCar` 오늘 차 · 하차 판정 교체 (v328)
   보는 것
     ⓞ **대조 시험** — v327 에서는 `lib/day-plan.js` 가 **없었고**, `orgPhones` 가 기본 두 다리만,
        `_dropCar` 가 기본 하원차, 하차 판정이 **하원 PIN 기록**을 봤다(그래서 그 결함이 살아 있었다)
     ① ★★ **앱 한 벌 ↔ 서버 한 벌 같은 결과** — 같은 자료로 돌려 **전부 맞댄다**
     ② `orgPhones` — 그날만 다른 차의 기사도 **허용** · 남의 차·남의 업체는 그대로 막힘
     ③ `_dropCar` — **오늘 하원차**(서버 KST) · 그 문서의 하차 완료를 본다
     ④ ★★ **하차 판정 표** — 하원 알림 켬/끔 × 귀가 나감/안 나감 × 보통/다른 곳/혼자
     ⑤ 「귀가 알림 나감」 표시 — **정말 나갔을 때만** 찍고 · 그날 것만 보고 · 이력 안 쌓음
     ⑥ 보완 C — 서버의 「이 기사 차량 «회원» 인가」 판정 **전수**가 같은 합집합
     ⑦ 규칙 **0줄** · `leaveSent` 가 규칙 파일에 **0회** · 앱 바뀐 곳 · 로그아웃 짝
   ★ 가짜 firebase-admin · 가짜 알리고 — **실제 호출 0건** · 실제 쓰기 0 */
const crypto = require('crypto');
const fs = require('fs');
const cp = require('child_process');
const E = require('./drvenv.js');
const { SRC, makeState, call } = E;
const SE = require('./sendenv.js');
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
const sha = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const SECRET = 'SEKRIT-TEST';
const ORG = 'academy_OWNER1', OWNER = 'OWNER1', KCODE = '777777';
const DAY = 86400000;
/* 가짜 「지금」 = KST **2026-11-04(수) 20:20** — 요일별 샘플이 수요일만 다르다 */
const NOW = Date.UTC(2026, 10, 4, 11, 20, 0);
const KDATE = '2026-11-04', KDAY = '수';
const hashOf = (v) => sha(v + '|' + ORG + '|' + SECRET);

/* 씨앗 — 수요일만 다른 «회원» · 혼자 하차 «회원» · 기본만 있는 «회원» */
const M_BY = { id: 1, name: '가하은', carId: 'car1', carIdDrop: '', courseId: 'c1',
  days: ['월', '화', '수', '목', '금'], phone: '010-1111-1111',
  location: '기본픽업', addrDetail: '101동', lat: 37.41, lon: 126.68,
  dropLocation: '기본하차', dropLat: 37.42, dropLon: 126.69, aloneDrop: false,
  byDay: { 수: { courseId: 'c2', carId: 'car2', carIdDrop: 'car3',
    pickLoc: '피아노학원', pickDetail: '', pickLat: 37.51, pickLon: 126.71,
    dropLoc: '할머니집', dropDetail: '', dropLat: 37.52, dropLon: 126.72 } } };
const M_ALONE = { id: 2, name: '나다은', carId: 'car1', carIdDrop: '', courseId: 'c1',
  days: ['월', '화', '수', '목', '금'], phone: '010-2222-2222',
  location: '혼자집', lat: 37.43, lon: 126.66, dropLocation: '', aloneDrop: true };
const M_BASE = { id: 3, name: '다가을', carId: 'car1', carIdDrop: 'car2', courseId: 'c1',
  days: ['월', '화', '수', '목', '금'], phone: '010-3333-3333',
  location: '늘같은집', addrDetail: '202호', lat: 37.44, lon: 126.65,
  dropLocation: '학원앞', dropLat: 37.45, dropLon: 126.64 };
const MEM = [M_BY, M_ALONE, M_BASE];

/* ── 앱 한 벌 떠 오기 ─────────────────────────────────────────────────────── */
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const blank = (s) => s.replace(/[^\n]/g, ' ');
const codeOnly = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank)
  .replace(/^[ \t]*\/\/.*$/gm, blank).replace(/<!--[\s\S]*?-->/g, blank);
const CODE = codeOnly(APP);
function grab(src, n) {
  const a = src.indexOf('function ' + n + '(');
  if (a < 0) throw new Error(n + ' 를 못 찾음');
  const b = src.indexOf(NL + '}', a);
  return src.slice(a, b + 2);
}
function appApi(biz) {
  const names = ['byDayUsable', 'byDayOf', 'dayCourseOf', 'dayCarOf', 'dayPlace', 'dropCarOf',
    'legCarsAll', 'dayCarsAll', 'isDayDiffDrop', 'todayDay'];
  let body = '';
  names.forEach((n) => { body += grab(CODE, n) + NL; });
  const pre = 'var DAYS=["월","화","수","목","금","토","일"];' + NL
    + 'function getBizType(){ return ' + JSON.stringify(biz) + '; }' + NL;
  // eslint-disable-next-line no-new-func
  return new Function(pre + body + NL + 'return {' + names.join(',') + '};')();
}
/* 서버 한 벌 — 실제 파일을 그대로 돌린다(`export` 만 떼어 한 덩어리로) */
function srvApi(src) {
  const raw = src || fs.readFileSync(COS_ROOT + '/lib/day-plan.js', 'utf8');
  const names = [];
  raw.replace(/^export (?:async )?function ([A-Za-z0-9_]+)/mg, (m, n) => { names.push(n); return m; });
  // eslint-disable-next-line no-new-func
  return new Function(raw.replace(/^export /mg, '') + NL
    + 'return {' + [...new Set(names)].join(',') + '};')();
}

/* ── 서버 환경(기기 출석·관리자 판) ───────────────────────────────────────── */
function st(over) {
  over = over || {};
  const S = makeState({ now: NOW });
  S.docs['users/' + OWNER] = { orgId: ORG, approved: true, withdrawn: false,
    paidUntil: NOW + 30 * DAY, plan: 'paid', bizType: over.biz || 'academy' };
  S.docs['kioskCodes/' + ORG] = { org: ORG, codeHash: hashOf(KCODE), updatedAt: 1 };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(MEM), updatedAt: 1 };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({
    name: '가온학원', icon: '🚐', bizType: over.biz || 'academy' }), updatedAt: 1 };
  MEM.forEach((m) => {
    S.docs['memberPins/' + ORG + '_' + m.id] = { org: ORG, memberId: String(m.id),
      pinHash: hashOf('100' + m.id), updatedAt: 1 };
  });
  const org = { name: '가온학원' };
  if (over.leaveOn) org.leaveNotify = true;
  S.docs['orgs/' + ORG + '/data/org'] = { value: JSON.stringify(org), updatedAt: 1 };
  if (over.attTime) {
    S.docs['orgs/' + ORG + '/data/attendanceTime'] = { value: JSON.stringify(over.attTime), updatedAt: 1 };
  }
  Object.keys(over.carState || {}).forEach((cid) => {
    S.docs['orgs/' + ORG + '/carState/' + cid] = { value: JSON.stringify(over.carState[cid]), updatedAt: 1 };
  });
  /* ★ 85-A: 그날 차량을 **타는** «회원» 은 하원 PIN 때 안 보낸다(기사 「🏠 귀가 출발 알림」 때 간다) —
     이 묶음은 「PIN 때 보내는」 길을 재므로 **오늘 하원을 뺀(안 타는)** «회원» 으로 둔다(`over.rider` 면 그대로 탄다) */
  if (!over.rider) ['car1', 'car2', 'car3'].forEach((cid) => {
    const k = 'orgs/' + ORG + '/carState/' + cid;
    const v = S.docs[k] ? JSON.parse(S.docs[k].value) : {};
    v.rideOff = Object.assign({}, v.rideOff || {});
    MEM.forEach((m) => { v.rideOff[m.id] = { offOn: false, offOnDay: over.day || KDATE }; });
    S.docs[k] = { value: JSON.stringify(v), updatedAt: 1 };
  });
  S.tokens = { ownerTok: { uid: OWNER, firebase: { sign_in_provider: 'password' } },
               kioskTok: { uid: 'ksk_' + ORG, kiosk: true, org: ORG } };
  S.env = { FIREBASE_SERVICE_ACCOUNT: '{"project_id":"x"}', OTP_SECRET: SECRET,
            ALIGO_KEY: 'K', ALIGO_USER_ID: 'U', ALIGO_SENDER_KEY: 'SK', ALIGO_SENDER: '0212345678' };
  return S;
}
const kAtt = (S, pin) => call(SRC.drv, S, { action: 'kioskCheckin', pin: pin }, 'kioskTok', '1.2.3.4');
/* ★★ 귀가 알림은 **알림톡으로 먼저** 간다(v321 부터 `TPL_LEAVE_BY_BIZ` 에 승인 코드가 있다) —
   안 되면 문자로 떨어진다. 그래서 「나갔나」는 **두 창구를 합쳐** 센다
   (처음에 문자만 세어 「안 갔다」로 잘못 읽었다 · 창구를 하나만 세면 거짓으로 깨진다). */
const notifOf = (S) => (S.sent || []).filter((x) =>
  /apis\.aligo\.in\/send|kakaoapi\.aligo\.in/.test(x.url)).length;

/* ── 알림톡 창구 환경 ─────────────────────────────────────────────────────── */
function alimState(over) {
  over = over || {};
  const S = SE.makeState({ now: NOW });
  const car = over.carId || 'car1';
  S.tokens = { drvTok: { uid: 'drv_' + ORG + '_' + car, driver: true, org: ORG, carId: car },
               ownerTok: { uid: OWNER, firebase: { sign_in_provider: 'password' } } };
  S.docs['users/' + OWNER] = { orgId: ORG, approved: true, withdrawn: false, paidUntil: NOW + 30 * DAY };
  S.docs['users/drv_' + ORG + '_' + car] = { role: 'driver', driverOrg: ORG, carId: car, ownerUid: OWNER };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_' + car] = { carId: car, ownerUid: OWNER };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(over.members || MEM) };
  if (over.leaveSent) S.docs['leaveSent/' + ORG] = { day: over.day || KDATE, ids: over.leaveSent, updatedAt: 1 };
  return S;
}
const alimBody = (over) => Object.assign({ org: ORG, receiver: '010-1111-1111',
  tpl_code: 'UO_4686', name: '가하은', message: '하차했습니다', biz: 'academy' }, over || {}); /* 90-D(v365): 옛 학원 코드(출석·하차)는 허용 목록에서 빠졌다 → 지금 쓰는 새 코드로 같은 뜻을 잰다 */

(async () => {

console.log(NL + '════ ⓞ 대조 시험 — v327 에는 이랬다(그래서 결함이 살아 있었다)');
{
  const OLDREF = process.env.COS_SRC_OLD_REF || T.thisRef(327);
  console.log('      (v327 자리: ' + (OLDREF || '찾지 못함') + ')');
  const at = (f) => { try { return LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + OLDREF + ':' + f,
    { maxBuffer: 1 << 26 }).toString()); } catch (e) { return ''; } };
  ck('★★ v327 에 `lib/day-plan.js` 가 **없다**', at('lib/day-plan.js'), '');
  const oldSG = at('lib/send-guard.js');
  ck('★ v327 `orgPhones` 는 **기본 두 다리**만 봤다',
    /const drop = String\(m\.carIdDrop \|\| ''\) \|\| pick;/.test(oldSG), true);
  ck('  v327 에 `dayCarsAll` 0회', (oldSG.match(/dayCarsAll/g) || []).length, 0);
  ck('  v327 에 `leaveSent` 0회', (oldSG.match(/leaveSent/g) || []).length, 0);
  const oldDRV = at('api/driver-auth.js');
  ck('★ v327 `_dropCar` 는 **기본 하원차**',
    /_dropCar: String\(me\.carIdDrop \|\| me\.carId \|\| ''\)/.test(oldDRV), true);
  const oldAL = at('api/send-alimtalk.js');
  ck('★★ v327 하차 판정이 **하원 PIN 기록**을 봤다',
    /async function leftAlready[\s\S]{0,400}v && typeof v === 'object' && v\.out/.test(oldAL), true);
  ck('  v327 에 `dropNeedsNotify` 0회', (oldAL.match(/dropNeedsNotify/g) || []).length, 0);
  /* ★★ **그 판으로 실제로 돌려** 결함을 재현한다 — 하원 알림 끈 업체 + PIN 기록 → 하차 알림 0 */
  const S = alimState({});
  S.docs['orgs/' + ORG + '/data/attendanceTime'] = {
    value: JSON.stringify({ [KDATE]: { 3: { t: '08:10', out: '17:05' } } }) };
  const r = await SE.call(oldAL, S, alimBody({ memberId: '3', receiver: '010-3333-3333', tpl_code: 'UJ_4932' }), 'drvTok');   /* 90-D: 옛 판·지금 허용 목록 둘 다에 있는 하차 코드로 재현 */
  ck('★★★ v327 재현 — 하원 알림 **끈** 업체인데 하차 알림이 **안 갔다**',
    r.code + '/' + String((r.body || {}).skipped) + '/' + (S.aligo || []).length, '200/left/0');
}

console.log(NL + '════ ① 앱 한 벌 ↔ 서버 한 벌 **같은 결과**');
{
  const A = appApi('academy'), Sv = srvApi();
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  let diff = 0, n = 0;
  const cmp = (label, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { diff++;
    console.log('    ✘ 다름: ' + label + ' — 앱 ' + JSON.stringify(a) + ' / 서버 ' + JSON.stringify(b)); } };
  /* 「없는 차량·없는 코스를 가리키는 옛 «회원»」·빈 칸도 함께 넣는다 */
  const WEIRD = [
    M_BY, M_ALONE, M_BASE,
    { id: 9, name: '빈칸', carId: '', carIdDrop: '', courseId: '', days: [], byDay: {} },
    { id: 10, name: '지운차', carId: 'carGONE', courseId: 'cGONE',
      byDay: { 화: { carId: '', carIdDrop: '', courseId: '', pickLoc: '', dropLoc: '' } } },
    { id: 11, name: '옛회원', carId: 'car1', courseId: 'c1', location: '옛집' },
    { id: 12, name: '요일만하원', carId: 'car1', byDay: { 금: { carIdDrop: 'car5' } } }
  ];
  WEIRD.forEach((m) => {
    DAYS.concat(['']).forEach((d) => {
      cmp('dayCourseOf(' + m.id + ',' + d + ')', A.dayCourseOf(m, d), Sv.dayCourseOf(m, d, 'academy'));
      ['pick', 'drop'].forEach((leg) => {
        cmp('dayCarOf(' + m.id + ',' + d + ',' + leg + ')', A.dayCarOf(m, d, leg), Sv.dayCarOf(m, d, leg, 'academy'));
        cmp('dayPlace(' + m.id + ',' + d + ',' + leg + ')', A.dayPlace(m, d, leg), Sv.dayPlaceOf(m, d, leg, 'academy'));
      });
      cmp('isDayDiffDrop(' + m.id + ',' + d + ')', A.isDayDiffDrop(m, d), Sv.isDayDiffDrop(m, d, 'academy'));
    });
    cmp('dayCarsAll(' + m.id + ')', A.dayCarsAll(m).slice().sort(), Sv.dayCarsAll(m, 'academy').slice().sort());
    ['pick', 'drop'].forEach((leg) => {
      cmp('legCarsAll(' + m.id + ',' + leg + ')', A.legCarsAll(m, leg).slice().sort(),
        Sv.legCarsAll(m, leg, 'academy').slice().sort());
    });
    cmp('dropCarOf(' + m.id + ')', A.dropCarOf(m), Sv.dropCarOf(m, 'academy'));
  });
  /* 물류·택배 — 둘 다 byDay 를 **안 읽는다** */
  ['logistics', 'delivery'].forEach((bz) => {
    const A2 = appApi(bz);
    WEIRD.forEach((m) => {
      DAYS.forEach((d) => {
        cmp(bz + ' dayCarOf(' + m.id + ',' + d + ')', A2.dayCarOf(m, d, 'pick'), Sv.dayCarOf(m, d, 'pick', bz));
        cmp(bz + ' dayPlace(' + m.id + ',' + d + ')', A2.dayPlace(m, d, 'pick'), Sv.dayPlaceOf(m, d, 'pick', bz));
      });
      cmp(bz + ' dayCarsAll(' + m.id + ')', A2.dayCarsAll(m).slice().sort(), Sv.dayCarsAll(m, bz).slice().sort());
    });
  });
  ck('★★ 맞댄 칸 ' + n + '개 — 다른 곳 0', diff, 0);
  ck('  (맞댄 칸이 넉넉히 있다)', n > 400, true);
  /* 서버 `todayDay` 는 **KST** 다 — UTC 자정~오전 9시에 어제 요일이 나오면 안 된다 */
  ck('★ 서버 `todayDay` KST — UTC 2026-11-04 20:00 은 **목요일**',
    Sv.todayDay(Date.UTC(2026, 10, 4, 20, 0, 0)), '목');
  ck('  UTC 2026-11-04 11:20 은 **수요일**', Sv.todayDay(NOW), KDAY);
  ck('★ 업종을 안 주면 **칸이 있으면 쓴다**(= 학원과 같은 답)',
    Sv.dayCarOf(M_BY, '수', 'pick'), Sv.dayCarOf(M_BY, '수', 'pick', 'academy'));
  ck('  업종을 주면 물류는 기본', Sv.dayCarOf(M_BY, '수', 'pick', 'logistics'), 'car1');
  /* `dropNeedsNotify` — 앱 🚶 판정과 같은 식 */
  ck('★ `dropNeedsNotify` 혼자 하차 → 참', Sv.dropNeedsNotify(M_ALONE, KDAY), true);
  ck('  그날 다른 곳 하차 → 참', Sv.dropNeedsNotify(M_BY, KDAY), true);
  ck('  보통 하차 → 거짓', Sv.dropNeedsNotify(M_BASE, KDAY), false);
  ck('  요일 칸 없는 날은 거짓', Sv.dropNeedsNotify(M_BY, '월'), false);
  ck('  물류는 혼자 하차도 거짓(그 칸을 안 본다)', Sv.dropNeedsNotify(M_ALONE, KDAY, 'logistics'), false);
}

console.log(NL + '════ ② `orgPhones` — 그날 차 기사는 허용 · 남의 차는 막힘');
{
  /* 수요일 2호차 기사 — 1번 «회원» 은 그날 2호차(등원)다 */
  const S = alimState({ carId: 'car2' });
  const r = await SE.call(SE.SRC.alim, S, alimBody({ memberId: '1' }), 'drvTok');
  ck('★★ 그날만 2호차인 «회원» → 2호차 기사 **허용**', r.code + '/' + (S.aligo || []).length, '200/1');
  /* 수요일 3호차 기사 — 1번 «회원» 은 그날 3호차(하원)다 */
  const S2 = alimState({ carId: 'car3' });
  const r2 = await SE.call(SE.SRC.alim, S2, alimBody({ memberId: '1' }), 'drvTok');
  ck('★★ 그날만 3호차(하원)인 «회원» → 3호차 기사 **허용**', r2.code + '/' + (S2.aligo || []).length, '200/1');
  /* 1호차 기사 — 기본 등원차라 늘 허용(v327 과 같다) */
  const S3 = alimState({ carId: 'car1' });
  const r3 = await SE.call(SE.SRC.alim, S3, alimBody({ memberId: '1' }), 'drvTok');
  ck('기본 1호차 기사도 허용(종전 그대로)', r3.code + '/' + (S3.aligo || []).length, '200/1');
  /* 아무 요일에도 안 타는 5호차 기사 → 403 */
  const S4 = alimState({ carId: 'car5' });
  const r4 = await SE.call(SE.SRC.alim, S4, alimBody({ memberId: '1' }), 'drvTok');
  ck('★★ 어느 요일에도 안 타는 차 기사 → **403**', r4.code + '/' + (S4.aligo || []).length, '403/0');
  ck('  까닭을 사람말로', /명부에 없는 번호/.test(String((r4.body || {}).message || '')), true);
  /* 기본만 있는 «회원» — 2호차는 기본 하원차라 허용 · 3호차는 403(v327 과 같다) */
  const S5 = alimState({ carId: 'car2' });
  const r5 = await SE.call(SE.SRC.alim, S5, alimBody({ memberId: '3', receiver: '010-3333-3333' }), 'drvTok');
  ck('기본 하원차(2호차) 기사 허용 — 종전 그대로', r5.code + '/' + (S5.aligo || []).length, '200/1');
  const S6 = alimState({ carId: 'car3' });
  const r6 = await SE.call(SE.SRC.alim, S6, alimBody({ memberId: '3', receiver: '010-3333-3333' }), 'drvTok');
  ck('★ 그 «회원» 과 무관한 3호차 기사 → **403**(넓어지지 않았다)', r6.code, 403);
  /* 남의 업체 — 종전 그대로 막힌다 */
  const S7 = alimState({ carId: 'car1' });
  const r7 = await SE.call(SE.SRC.alim, S7, alimBody({ org: 'academy_OTHER', memberId: '1' }), 'drvTok');
  ck('★ 남의 업체로 보내면 막힌다', r7.code >= 400, true);
}

console.log(NL + '════ ③ `_dropCar` — **오늘 하원차** 문서를 본다');
{
  /* 수요일(오늘) 1번 «회원» 의 하원차는 **car3** 다.
     car3 문서에 하차 완료가 있으면 → 귀가 알림을 **안 보낸다**(기사 하차가 먼저) */
  const S = st({ leaveOn: true, attTime: { [KDATE]: { 1: '08:10' } },
                 carState: { car3: { dropDone: { 1: KDATE } } } });
  const r = await kAtt(S, '1001');
  ck('★★ 오늘 하원차(car3) 문서의 하차 완료를 본다 → 알림 0', r.body.leg + '/' + notifOf(S), 'out/0');
  /* 기본 하원차(car1) 문서에만 있으면 → **못 보던 것**이 맞다(그 차는 오늘 안 탄다) */
  const S2 = st({ leaveOn: true, attTime: { [KDATE]: { 1: '08:10' } },
                  carState: { car1: { dropDone: { 1: KDATE } } } });
  const r2 = await kAtt(S2, '1001');
  ck('★ 기본 차(car1) 문서만 있으면 → 알림 1(오늘 그 차를 안 탄다)', r2.body.leg + '/' + notifOf(S2), 'out/1');
  /* 기본만 있는 «회원»(3번) — 하원차 car2 · v327 과 같은 동작 */
  const S3 = st({ leaveOn: true, attTime: { [KDATE]: { 3: '08:10' } },
                  carState: { car2: { dropDone: { 3: KDATE } } } });
  const r3 = await kAtt(S3, '1003');
  ck('기본 «회원» 은 종전 그대로(car2 문서)', r3.body.leg + '/' + notifOf(S3), 'out/0');
  /* 소스 — `currentDay` 같은 화면 값이 아니라 **서버 KST** 를 쓴다 */
  const DRV = LF(fs.readFileSync(COS_ROOT + '/api/driver-auth.js', 'utf8'));
  ck('★ `_dropCar` 가 `DP.dayCarOf(…,DP.todayDay(),\'drop\')`',
    /_dropCar: DP\.dayCarOf\(me, DP\.todayDay\(\), 'drop'\)/.test(DRV), true);
  ck('  서버가 **요일을 본문에서 받지 않는다**', /b\.(day|weekday|요일)/.test(DRV), false);
}

console.log(NL + '════ ④ 하차 판정 표 — 켬/끔 × 나감/안 나감 × 보통/다른 곳/혼자');
{
  /* 「귀가 알림이 나갔나」는 **표시 문서**(`leaveSent`)로 준다 — 하원 알림 켬/끔은
     그 표시가 생기느냐로 이미 갈린다(아래 ⑤ 가 그 길을 따로 잰다). */
  const WHO = { 보통: { id: '3', rcv: '010-3333-3333' },
                다른곳: { id: '1', rcv: '010-1111-1111' },
                혼자: { id: '2', rcv: '010-2222-2222' } };
  const want = { '보통/나감': 'left/0', '보통/안나감': 'undefined/1',
                 '다른곳/나감': 'undefined/1', '다른곳/안나감': 'undefined/1',
                 '혼자/나감': 'undefined/1', '혼자/안나감': 'undefined/1' };
  for (const who of ['보통', '다른곳', '혼자']) {
    for (const sent of ['나감', '안나감']) {
      const w = WHO[who];
      const S = alimState({ carId: 'car1',
        leaveSent: (sent === '나감') ? { [w.id]: true } : null });
      const r = await SE.call(SE.SRC.alim, S, alimBody({ memberId: w.id, receiver: w.rcv }), 'drvTok');
      const got = String((r.body || {}).skipped) + '/' + (S.aligo || []).length;
      ck(who + ' × 귀가 ' + sent, got, want[who + '/' + sent]);
    }
  }
  /* ★ 어제 표시는 **안 본다**(그날 것만) */
  const S = alimState({ carId: 'car1', leaveSent: { 3: true }, day: '2026-11-03' });
  const r = await SE.call(SE.SRC.alim, S, alimBody({ memberId: '3', receiver: '010-3333-3333' }), 'drvTok');
  ck('★ **어제** 표시는 안 본다 → 보낸다', String((r.body || {}).skipped) + '/' + (S.aligo || []).length,
    'undefined/1');
  /* ★ 남의 «회원» 표시로는 안 건너뛴다 */
  const S2 = alimState({ carId: 'car1', leaveSent: { 1: true } });
  const r2 = await SE.call(SE.SRC.alim, S2, alimBody({ memberId: '3', receiver: '010-3333-3333' }), 'drvTok');
  ck('★ 남의 «회원» 표시로는 안 건너뛴다', String((r2.body || {}).skipped) + '/' + (S2.aligo || []).length,
    'undefined/1');
  /* ★ 옛 앱(`memberId` 없음)은 종전 그대로 */
  const S3 = alimState({ carId: 'car1', leaveSent: { 3: true } });
  const r3 = await SE.call(SE.SRC.alim, S3, alimBody({ receiver: '010-3333-3333' }), 'drvTok');
  ck('★ 옛 앱(`memberId` 없음)은 종전 그대로 나간다',
    String((r3.body || {}).skipped) + '/' + (S3.aligo || []).length, 'undefined/1');
  /* ★ 하차 템플릿이 아니면 이 가드를 안 지난다 */
  const S4 = alimState({ carId: 'car1', leaveSent: { 3: true } });
  const r4 = await SE.call(SE.SRC.alim, S4, alimBody({ memberId: '3', receiver: '010-3333-3333',
    tpl_code: 'UO_4685' }), 'drvTok');
  ck('★ 등원 템플릿은 이 가드를 안 지난다', (S4.aligo || []).length, 1);
}

console.log(NL + '════ ⑤ 「귀가 알림 나감」 표시 — 정말 나갔을 때만 · 그날 것만');
{
  /* ㉠ 하원 알림을 **켜면** 알림 1 + 표시가 찍힌다 */
  const S = st({ leaveOn: true, attTime: { [KDATE]: { 1: '08:10' } } });
  const r = await kAtt(S, '1001');
  const mk = S.docs['leaveSent/' + ORG] || null;
  ck('㉠ 켜면 알림 1', r.body.leg + '/' + notifOf(S), 'out/1');
  ck('   표시가 찍혔다', mk ? (mk.day + '/' + JSON.stringify(mk.ids)) : '(없음)', KDATE + '/{"1":true}');
  /* ㉡ **안 켜면** 알림 0 · 표시도 **안 찍힌다**(그래서 하차 알림이 간다 — 이 회차의 핵심) */
  const S2 = st({ attTime: { [KDATE]: { 1: '08:10' } } });
  const r2 = await kAtt(S2, '1001');
  ck('★★ ㉡ 안 켜면 알림 0 · **표시 없음**',
    r2.body.leg + '/' + notifOf(S2) + '/' + String(!!S2.docs['leaveSent/' + ORG]), 'out/0/false');
  /* ㉢ 알리고가 거절하면(둘 다 실패) **표시를 안 찍는다** — 「정말 썼을 때만」(v275 보정1) */
  const S3 = st({ leaveOn: true, attTime: { [KDATE]: { 1: '08:10' } } });
  /* ★ **두 창구를 다 거절**해야 한다 — 귀가 알림은 알림톡으로 먼저 가고 안 되면 문자로 떨어진다
     (처음에 문자만 거절해 알림톡이 성공했다 · 한쪽만 거절하면 이 검사가 뜻을 잃는다). */
  S3.atReply = { code: -99, message: '템플릿 불일치(가짜)' };
  S3.smsReply = { result_code: -101, message: '인증오류(가짜)' };
  const r3 = await kAtt(S3, '1001');
  ck('★★ ㉢ 둘 다 실패하면 **표시를 안 찍는다**',
    r3.body.leg + '/' + String(!!S3.docs['leaveSent/' + ORG]), 'out/false');
  const S3b = st({ leaveOn: true, attTime: { [KDATE]: { 1: '08:10' } } });
  S3b.atReply = { code: -99, message: '거절(가짜)' };
  await kAtt(S3b, '1001');
  ck('   (대조) 알림톡만 거절되면 **문자로 떨어져** 찍힌다',
    String(!!S3b.docs['leaveSent/' + ORG]) + '/' + notifOf(S3b), 'true/2');
  /* ㉣ 날짜가 바뀌면 **덮어쓴다**(이력을 쌓지 않는다) */
  const S4 = st({ leaveOn: true, attTime: { [KDATE]: { 1: '08:10' } } });
  S4.docs['leaveSent/' + ORG] = { day: '2026-11-03', ids: { 7: true, 8: true }, updatedAt: 1 };
  await kAtt(S4, '1001');
  const mk4 = S4.docs['leaveSent/' + ORG] || {};
  ck('★★ ㉣ 어제 것은 **덮어쓴다**(이력 0)', mk4.day + '/' + JSON.stringify(mk4.ids),
    KDATE + '/{"1":true}');
  /* ㉤ 같은 날 둘째 사람은 **더해진다**(앞사람을 지우지 않는다) */
  const S5 = st({ leaveOn: true, attTime: { [KDATE]: { 1: '08:10', 3: '08:20' } } });
  await kAtt(S5, '1001');
  await kAtt(S5, '1003');
  const mk5 = S5.docs['leaveSent/' + ORG] || {};
  ck('★★ ㉤ 같은 날 둘째 사람이 **더해진다**', JSON.stringify(mk5.ids), '{"1":true,"3":true}');
  ck('   문서는 업체당 **하나**',
    Object.keys(S5.docs).filter((k) => k.indexOf('leaveSent/') === 0).length, 1);
  /* ㉥ 쓰기는 **트랜잭션**이다 */
  const SG = LF(fs.readFileSync(COS_ROOT + '/lib/send-guard.js', 'utf8'));
  ck('★ 표시 쓰기는 트랜잭션 한 번',
    /export async function markLeaveSent[\s\S]{0,700}runTransaction/.test(SG), true);
  ck('  부르는 곳은 **한 자리**(`leaveNotify` 끝)',
    (LF(fs.readFileSync(COS_ROOT + '/api/driver-auth.js', 'utf8')).match(/markLeaveSent/g) || []).length, 1);
  ck('  정말 나갔을 때만(`sent > 0`)',
    /if \(sent > 0\) \{ try \{ await SG\.markLeaveSent/.test(
      LF(fs.readFileSync(COS_ROOT + '/api/driver-auth.js', 'utf8'))), true);
}

console.log(NL + '════ ⑥ 보완 C — 「이 기사 차량 «회원» 인가」 판정 전수');
{
  /* ★ 90-P(v381): 일괄 발송 고리가 `lib/depart-core.js`(한 벌)로 옮겼다 — 그 파일도 같이 센다 */
  const files = ['api/send-sms.js', 'api/send-alimtalk.js', 'api/driver-auth.js', 'lib/send-guard.js'].concat(fs.existsSync(COS_ROOT + '/lib/depart-core.js') ? ['lib/depart-core.js'] : []);
  const all = files.map((f) => LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8'))).join(NL);
  ck('★ 판정은 `orgPhones` **한 자리**',
    (all.match(/export async function orgPhones/g) || []).length, 1);
  ck('  그 한 자리가 **합집합**(`dayCarsAll`)을 쓴다',
    /if \(carId\) \{\s*if \(dayCarsAll\(m\)\.indexOf\(String\(carId\)\) < 0\) return;/
      .test(LF(fs.readFileSync(COS_ROOT + '/lib/send-guard.js', 'utf8'))), true);
  ck('  손으로 또 적은 곳 0 (`m.carIdDrop ||` 가 서버에 없다)',
    (all.match(/m\.carIdDrop \|\|/g) || []).length, 0);
  /* ★ **부르는 곳만** 센다 — 선언 줄(`export async function orgPhones(A, org, carId)`)이
     같은 글자라 함께 잡힌다(처음에 5로 나왔다 · 「0건」은 대조 뒤에만 쓴다는 그 태도).
     그래서 `await` 가 붙은 것만 센다(네 곳 모두 `await` 로 부른다). */
  /* ★ 77-D: 출발 알림 일괄 발송(`send-alimtalk departBulk`)이 하나 더 부른다 → 다섯 */
  ck('  부르는 곳은 **다섯**(sms·alimtalk·일괄 발송·하원·출석기기)',
    (all.match(/await (?:SG\.)?orgPhones\(A, org,/g) || []).length, 5);
  ck('  (대조) 선언은 한 줄', (all.match(/export async function orgPhones\(/g) || []).length, 1);
  ck('  그 가운데 **기사 범위**를 주는 곳은 둘(sms·alimtalk)',
    (all.match(/orgPhones\(A, org, scope\.carId\)/g) || []).length, 2);
  ck('  서버가 보내는 둘은 **업체 전체**(`\'\'`)', (all.match(/orgPhones\(A, org, ''\)/g) || []).length, 2);
  /* send-sms 도 같은 합집합을 쓰는지 **실제로 돌려** 본다 */
  const S = SE.makeState({ now: NOW });
  S.tokens = { drvTok: { uid: 'drv_' + ORG + '_car2', driver: true, org: ORG, carId: 'car2' } };
  S.docs['users/' + OWNER] = { orgId: ORG, approved: true, withdrawn: false, paidUntil: NOW + 30 * DAY };
  S.docs['users/drv_' + ORG + '_car2'] = { role: 'driver', driverOrg: ORG, carId: 'car2', ownerUid: OWNER };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car2'] = { carId: 'car2', ownerUid: OWNER };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(MEM) };
  const r = await SE.call(SE.SRC.sms, S, { org: ORG, receiver: '010-1111-1111',
    msg: '곧 도착합니다', title: '안내' }, 'drvTok');
  ck('★★ `send-sms` — 그날만 2호차인 «회원» 번호 **허용**', r.code + '/' + (S.aligo || []).length, '200/1');
  const S2 = SE.makeState({ now: NOW });
  S2.tokens = S.tokens; S2.docs = Object.assign({}, S.docs);
  S2.tokens = { drvTok: { uid: 'drv_' + ORG + '_car5', driver: true, org: ORG, carId: 'car5' } };
  S2.docs['users/drv_' + ORG + '_car5'] = { role: 'driver', driverOrg: ORG, carId: 'car5', ownerUid: OWNER };
  S2.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car5'] = { carId: 'car5', ownerUid: OWNER };
  const r2 = await SE.call(SE.SRC.sms, S2, { org: ORG, receiver: '010-1111-1111',
    msg: '곧 도착합니다', title: '안내' }, 'drvTok');
  ck('★ `send-sms` — 어느 요일에도 안 타는 차 기사 → 403', r2.code + '/' + (S2.aligo || []).length, '403/0');
}

console.log(NL + '════ ⑦ 규칙 0줄 · 앱 바뀐 곳 · 로그아웃 짝');
{
  const THIS = process.env.COS_SRC_NEW_REF || T.thisRef(328);
  const PREV = process.env.COS_SRC_PREV_REF || (THIS ? THIS + '~1' : 'HEAD');
  const names = cp.execSync('git -C ' + COS_ROOT + ' diff --name-only ' + PREV
    + (THIS ? ' ' + THIS : ''), { maxBuffer: 1 << 24 }).toString().trim().split('\n').filter(Boolean);
  console.log('      (잰 자리: ' + PREV + ' → ' + (THIS || '작업트리') + ')');
  ck('★★ `firestore.rules` 0줄', names.indexOf('firestore.rules'), -1);
  ck('★★ `storage.rules` 0줄', names.indexOf('storage.rules'), -1);
  /* ★★ 새 컬렉션은 규칙 파일에 **글자 0회** — 「맞는 규칙이 없으면 거부」라 앱이 못 닿는다 */
  const RULES = LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8'));
  ck('★★ `leaveSent` 가 규칙 파일에 **0회**', (RULES.match(/leaveSent/g) || []).length, 0);
  ck('  (대조) `memberPins` 도 0회 — 같은 방식', (RULES.match(/memberPins/g) || []).length, 0);
  ck('  (대조) 규칙에 있는 이름은 잡힌다(`carState`)', (RULES.match(/carState/g) || []).length > 0, true);
  /* 앱도 그 이름을 쓰지 않는다 */
  /* ★ 85-A: 앱이 서버 **응답 칸** `srv.leaveSent`(보낸 수)를 읽게 됐다 — 그 자리(`leaveSent/…` 문서)를 만지는 곳이 0 인지를 잰다 */
  ck('★ 앱(`index.html`)에 `leaveSent` 자리(컬렉션) 0회', (CODE.match(/['"`]leaveSent['"`\/]/g) || []).length, 0);
  ck('  앱이 읽는 `leaveSent` 는 응답 칸 하나(`srv.leaveSent`)', (CODE.match(/leaveSent/g) || []).length + '/' + (CODE.match(/srv\.leaveSent/g) || []).length, '1/1');
  ck('`APP_VERSION` 328', (/const APP_VERSION = (\d+);/.exec(T.srcAt(THIS)) || [])[1], '328');
  ck('`version.json` 328', JSON.parse(T.srcAt(THIS, 'version.json')).version, 328);
  /* 앱 바뀐 곳 — 문구와 문답뿐이다 */
  ck('★ 하차 응답 문구에 「오늘」이 들어갔다', /오늘 이미 '\+T\('하원'\)\+' 알림이 갔어요/.test(CODE), true);
  const QAseg = APP.slice(APP.indexOf('var HELP_QA=['), APP.indexOf('\n];', APP.indexOf('var HELP_QA=[')));
  ck('★ 문답 — 「하차 알림 규칙은 준비 중」 **0회**(사실로 고쳤다)',
    (QAseg.match(/하차 알림 규칙은 준비 중/g) || []).length, 0);
  ck('  🚶 문답이 「하차 알림이 늘 나가요」로', /🚶 인 분과 <b>그날 다른 곳에 하차<\/b>/.test(QAseg), true);
  ck('  하원 알림 문답에 「끈 업체는 하차 알림이 그대로」',
    /이 설정을 꺼 두셨으면 하차 알림은 그대로 나가요/.test(QAseg), true);
  ck('  「언제 나가나요」에도 적었다', /귀가\(하원\) 알림이 실제로 나갔으면<\/b> 생략/.test(QAseg), true);
  /* 로그아웃 짝 — 서버 자리만 늘었다 */
  ck('새 기기 저장 칸 0', /setItem\('tkd_leave/.test(CODE), false);
  ck('새 전역 0', /^var _leaveSent/m.test(CODE), false);
  const OLDC = codeOnly(LF(T.srcAt(process.env.COS_SRC_OLD_REF || T.thisRef(327))));
  ck('새 리스너 0', (CODE.match(/onSnap\(/g) || []).length, (OLDC.match(/onSnap\(/g) || []).length);
  /* ★ 77-G: 이 칸은 **그 회차의 약속**(그 회차에 새 타이머 0) — 그 커밋의 글로 잰다(77-G 가 위치 제공 알림 60초 타이머를 더했다 · stopLive 가 거둔다) */
  ck('새 타이머 0 — v328 커밋 글', (codeOnly(LF(T.srcAt(T.thisRef(328)) || APP)).match(/setInterval\(/g) || []).length, (OLDC.match(/setInterval\(/g) || []).length);
  ck('★ 바뀐 파일은 서버·앱·묶음뿐',
    names.filter((f) => !/^(index\.html|version\.json|CLAUDE\.md|tests\/|api\/|lib\/)/.test(f)).join(','), '');
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass
  : '✔ ' + pass + '/' + (pass + fail) + ' 전부 통과'));
console.log('※ 가짜 firebase-admin · 가짜 알리고 — 실제 호출 0건 · 실제 쓰기 0');
process.exit(fail ? 1 : 0);

})();
