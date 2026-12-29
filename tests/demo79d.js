/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드79-D — 둘러보기 샘플(요일별·혼자 하차·좌표) + 문답표 (v327)
   보는 것
     ⓞ **대조 시험** — v326 샘플에는 **좌표가 0개**였고 `byDay`·`aloneDrop` 도 **0개**였다
        (그래서 v326 의 「위치 확인 필요」가 **모든 카드**에 떴다)
     ① 네 업종 샘플 **모두 좌표가 있다** · 값이 인천(샘플 지역) 안이다
     ② 학원·공공에만 **요일별 한 명 + 혼자 하차 한 명** · 물류·택배는 **0**
     ③ 요일별 샘플이 **그 요일에 다른 차·다른 반**이 된다(79-B 한 벌로 실측)
     ④ 샘플이 **엑셀 문법과 맞물린다**(`byDayToText` → `byDayParseText` 왕복)
     ⑤ 문답표 — **새 셋**(요일별·혼자 하차·요일 탭 꺼짐) · 검색어로 찾힌다 ·
        고친 아홉 자리 · **없어진 것을 안내하는 글 0** · 역할이 맞다
     ⑥ 둘러보기는 **서버에 안 쓴다**(데모 가드 그대로) · 버전 327 · 서버·규칙 0줄 · 로그아웃 짝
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

function grab(src, n) {
  const a = src.indexOf('function ' + n + '(');
  if (a < 0) throw new Error(n + ' 를 못 찾음');
  const b = src.indexOf(NL + '}', a);
  return src.slice(a, b + 2);
}
/* 샘플 한 벌을 **소스에서 그대로 떠서** 업종별로 받아 온다 */
function sampleOf(biz, src) {
  const body = grab(src || CODE, 'getDemoSample');
  const pre = 'function getBizType(){ return ' + JSON.stringify(biz) + '; }' + NL + 'function isCargo(){ return false; }' + NL;   /* ★ 97-A: 개인화물 샘플 갈래(여기선 네 업종만) */
  // eslint-disable-next-line no-new-func
  return new Function(pre + body + NL + 'return getDemoSample();')();
}
/* 요일별 한 벌(79-B/79-C)을 떠서 샘플에 물려 본다 */
function dayApi(biz, s, src) {
  const names = ['byDayUsable', 'byDayOf', 'dayCourseOf', 'dayCarOf', 'dayPlace', 'dropCarOf',
    'legCarsAll', 'dayCarsAll', 'isDayDiffDrop', 'byDayCount', 'hasAnyByDay', 'byDayList',
    'byDayToText', 'byDayParseText'];
  let body = '';
  names.forEach((n) => { body += grab(src || CODE, n) + NL; });
  const pre = 'var DAYS=["월","화","수","목","금","토","일"];' + NL
    + 'var BYDAY_KEYS=' + JSON.stringify({ '코스': 'courseId', '등원차': 'carId', '등원차량': 'carId',
      '하원차': 'carIdDrop', '하원차량': 'carIdDrop', '픽업': 'pickLoc', '픽업장소': 'pickLoc',
      '하차': 'dropLoc', '하차장소': 'dropLoc' }) + ';' + NL
    + 'var cars=' + JSON.stringify(s.cars) + ', courses=' + JSON.stringify(s.courses) + ';' + NL
    + 'function getBizType(){ return ' + JSON.stringify(biz) + '; }' + NL
    + 'function fmtNum(n){ return String(n); }' + NL
    + 'function escapeMasterHtml(x){ return String(x==null?"":x); }' + NL;
  // eslint-disable-next-line no-new-func
  return new Function(pre + body + NL + 'return {' + names.join(',') + '};')();
}
/* 문답표 한 벌 — 소스에서 배열을 떠서 **실제 객체**로 돌린다 */
function qaOf(src) {
  const s = src || APP;
  const m = /HELP_QA\s*=\s*\[/.exec(s);
  let i = m.index, d = 0, j = m.index + m[0].length - 1;
  for (; j < s.length; j++) { const c = s[j]; if (c === '[') d++; else if (c === ']') { d--; if (d === 0) { j++; break; } } }
  const arr = s.slice(m.index + m[0].length - 1, j);
  // eslint-disable-next-line no-new-func
  return new Function('var SHARE_DAYS=30;' + NL + 'return ' + arr + ';')();
}
const QA = qaOf(APP);
/* 앱의 매칭 함수를 그대로 써서 「그 검색어로 찾히나」를 잰다 */
function answerOf(q, mode, biz) {
  const pre = 'var HELP_QA=' + JSON.stringify(QA) + ';' + NL
    + 'var currentMode=' + JSON.stringify(mode) + ';' + NL;
  // eslint-disable-next-line no-new-func
  /* ★ 89-A: helperAnswer 가 고르기 점수(HELPER_MATCH·helperKeyHit·helperScore)와 제목 맞춤(helperTerm)을 쓴다 — 그 한 벌도 같이 뜬다 */
  const ma = CODE.indexOf('var HELPER_MATCH'), mb = ma < 0 ? -1 : CODE.indexOf('function helperAnswer(', ma);
  const MATCH = ma < 0 ? '' : CODE.slice(ma, mb);
  /* ★ 89-C: 업종 거름 helperQaBizOk(한 줄 함수)도 같이 뜬다 — 이 묶음의 문답은 학원·공공(79-D) 이라 업종은 학원 */
  const qb = CODE.indexOf('function helperQaBizOk(');
  const QB = qb < 0 ? '' : CODE.slice(qb, CODE.indexOf(NL, qb)) + NL + 'function getBizType(){ return ' + JSON.stringify(biz || 'academy') + '; }' + NL;
  return new Function(pre + 'function helperTerm(s){ return s; }' + NL + QB + MATCH + NL + grab(CODE, 'helperNorm') + NL + grab(CODE, 'helperAnswer') + NL
    + 'var r=helperAnswer(' + JSON.stringify(q) + ');'
    + 'return (r.item?[r.item.t]:(r.items||[]).map(function(x){return x.t;}));')();
}

/* ══════════════════════════════════════════════════════════════════════════ */
console.log(NL + '════ ⓞ 대조 시험 — v326 샘플에는 좌표가 0개였다');
{
  const OLDREF = process.env.COS_SRC_OLD_REF || T.thisRef(326);
  const OLD = codeOnly(LF(T.srcAt(OLDREF)));
  console.log('      (v326 자리: ' + (OLDREF || '찾지 못함') + ')');
  ['academy', 'public', 'logistics', 'delivery'].forEach((bz) => {
    const o = sampleOf(bz, OLD);
    const geo = o.members.filter((m) => m.lat != null && m.lon != null).length;
    ck('★★ v326 ' + bz + ' 샘플 좌표 0개 (' + o.members.length + '명 중)', geo, 0);
  });
  const oa = sampleOf('academy', OLD);
  ck('★ v326 학원 샘플에 `byDay` 0명', oa.members.filter((m) => m.byDay).length, 0);
  ck('★ v326 학원 샘플에 `aloneDrop` 0명', oa.members.filter((m) => m.aloneDrop === true).length, 0);
  ck('v326 문답 수 81', qaOf(LF(T.srcAt(OLDREF))).length, 81);
  ck('v326 투어에 「위치를 기사·…에게 공유」 글이 있었다', /위치를 기사/.test(OLD), true);
}

console.log(NL + '════ ① 네 업종 샘플 — 좌표가 다 있다 (인천 안)');
{
  ['academy', 'public', 'logistics', 'delivery'].forEach((bz) => {
    const o = sampleOf(bz);
    const n = o.members.length;
    const geo = o.members.filter((m) => m.lat != null && m.lon != null).length;
    ck(bz + ' — ' + n + '명 모두 좌표', geo, n);
    /* 인천 범위(샘플 지역) 안인가 — 위도 37.3~37.6 · 경도 126.5~126.8 */
    const inRange = o.members.every((m) => m.lat > 37.3 && m.lat < 37.6 && m.lon > 126.5 && m.lon < 126.8);
    ck('  좌표가 인천(샘플 지역) 안', inRange, true);
    /* 같은 좌표를 돌려쓰지 않았나(지도에서 한 점에 겹치면 체험이 안 된다) */
    const uniq = new Set(o.members.map((m) => m.lat + ',' + m.lon)).size;
    ck('  서로 다른 지점', uniq, n);
  });
}

console.log(NL + '════ ② 요일별·혼자 하차 — 학원·공공만');
{
  [['academy', '수'], ['public', '목']].forEach((p) => {
    const bz = p[0], day = p[1];
    const o = sampleOf(bz);
    const bd = o.members.filter((m) => m.byDay);
    const al = o.members.filter((m) => m.aloneDrop === true);
    ck(bz + ' — 요일별 «회원» 한 명', bd.length, 1);
    ck('  그 요일은 ' + day, Object.keys(bd[0].byDay).join(','), day);
    ck('  🚶 혼자 하차 한 명', al.length, 1);
    ck('  둘은 **다른 사람**이다(한 명에 몰지 않았다)', bd[0].id === al[0].id, false);
    /* 요일별 칸 안에 **코스·차량·장소**가 다 들어 있나 + 그 장소에 좌표가 있나 */
    const e = bd[0].byDay[day];
    ck('  그날 코스가 있다', !!e.courseId, true);
    ck('  그날 등원 차량이 있다', !!e.carId, true);
    ck('  그날 하원 차량은 **비어 있다**(「비우면 기본」이 보이게)', String(e.carIdDrop || ''), '');
    ck('  그날 픽업 장소에 좌표가 있다', (e.pickLat != null && e.pickLon != null), true);
  });
  ['logistics', 'delivery'].forEach((bz) => {
    const o = sampleOf(bz);
    ck(bz + ' — `byDay` 0명', o.members.filter((m) => m.byDay).length, 0);
    ck('  `aloneDrop` 0명', o.members.filter((m) => m.aloneDrop === true).length, 0);
  });
}

console.log(NL + '════ ③ 그 요일에 **다른 차·다른 반**이 된다');
{
  [['academy', '수'], ['public', '목']].forEach((p) => {
    const bz = p[0], day = p[1];
    const s = sampleOf(bz);
    const A = dayApi(bz, s);
    const m = s.members.filter((x) => x.byDay)[0];
    const other = (day === '수') ? '월' : '월';
    ck(bz + ' ' + other + ' 등원 차량(기본)', A.dayCarOf(m, other, 'pick'), m.carId);
    ck(bz + ' ' + day + ' 등원 차량(**다른 차**)', A.dayCarOf(m, day, 'pick') !== m.carId, true);
    ck('  ' + day + ' 코스도 **다른 반**', A.dayCourseOf(m, day) !== m.courseId, true);
    ck('  ' + day + ' 픽업 장소도 다르다', A.dayPlace(m, day, 'pick').loc !== m.location, true);
    ck('  ' + day + ' 하원 차량은 **기본으로 떨어진다**(보완 A)', A.dayCarOf(m, day, 'drop'), m.carId);
    ck('  ' + other + ' 픽업은 기본 장소', A.dayPlace(m, other, 'pick').loc, m.location);
    /* 그 «회원» 이 그날 그 차에 들어가나 — 합집합·그날 판정 둘 다 */
    const dayCar = A.dayCarOf(m, day, 'pick');
    ck('  합집합에 그 차가 있다', A.dayCarsAll(m).indexOf(dayCar) >= 0, true);
    /* 혼자 하차 «회원» 은 🚶 판정이 참 */
    const al = s.members.filter((x) => x.aloneDrop === true)[0];
    ck('  🚶 «회원» 의 `aloneDrop` 이 참', al.aloneDrop, true);
    ck('  그 «회원» 에는 요일별 하차 차이가 없다', A.isDayDiffDrop(al, day), false);
  });
}

console.log(NL + '════ ④ 샘플이 엑셀 문법과 맞물린다 (왕복)');
{
  [['academy', '수'], ['public', '목']].forEach((p) => {
    const bz = p[0], day = p[1];
    const s = sampleOf(bz);
    const A = dayApi(bz, s);
    const m = s.members.filter((x) => x.byDay)[0];
    const txt = A.byDayToText(m);
    ck(bz + ' 글이 「' + day + '>」 로 시작', txt.indexOf(day + '>') === 0, true);
    ck('  코스·등원차 이름이 **이름으로** 적힌다', /코스:.+\|등원차:/.test(txt), true);
    /* 글자 → 자료 → 글자가 같아야 한다 */
    const back = A.byDayParseText(txt, s.cars, s.courses);
    ck('  다시 읽힌다', back.ok, true);
    const m2 = { carId: m.carId, carIdDrop: '', courseId: m.courseId, byDay: back.byDay };
    ck('  ★ 왕복(글자→자료→글자)', A.byDayToText(m2), txt);
    /* 장소에 문법 글자가 섞여 있지 않나 — 섞이면 왕복이 깨진다 */
    const e = m.byDay[day];
    const bads = [';', '|', ':', '>'];
    ck('  장소에 문법 글자 0',
      bads.some((c) => String(e.pickLoc || '').indexOf(c) >= 0 || String(e.dropLoc || '').indexOf(c) >= 0), false);
  });
}

console.log(NL + '════ ⑤ 문답표 — 새 셋 · 검색어 · 고친 자리 · 없어진 안내 0');
{
  /* ★ 80-B: 「그 회차에 84」는 **그 커밋의 글**로 잰다 — 뒷 회차가 문답을 더하면 작업트리는 늘어난다
     (CLAUDE.md 「회차 기록 묶음은 그 커밋에 고정」 · v315 아홉 묶음과 같은 자리) */
  ck('문답 수 84 (v326 81 + 셋) — v327 커밋 글',
     qaOf(LF(T.srcAt(process.env.COS_SRC_NEW_REF || T.thisRef(327)))).length, 84);
  ck('  (지금도 84 이상)', QA.length >= 84, true);
  const byT = (t) => QA.find((x) => x.t === t) || null;
  const NEW3 = ['요일마다 장소·차량·반이 달라요 (요일별 설정)',
    '🚶 혼자 하차 (마중 없음)',
    '다른 요일을 보면 보내기·완료가 꺼져요'];
  NEW3.forEach((t) => ck('새 문답 「' + t.slice(0, 22) + '…」', !!byT(t), true));
  ck('  역할 — 요일별 설정은 관리자', (byT(NEW3[0]) || {}).role, 'admin');
  ck('  역할 — 혼자 하차는 둘 다(all)', (byT(NEW3[1]) || {}).role, 'all');
  ck('  역할 — 요일 탭 꺼짐은 기사', (byT(NEW3[2]) || {}).role, 'driver');
  /* 검색어로 찾히나 — 앱의 매칭 함수를 그대로 쓴다 */
  ck('★ 「요일별」(관리자) → 요일별 설정', answerOf('요일별', 'admin').join(','), NEW3[0]);
  ck('★ 「요일마다 달라요」(관리자)', answerOf('요일마다 달라요', 'admin').join(','), NEW3[0]);
  ck('★ 「혼자 하차」(관리자)', answerOf('혼자 하차', 'admin').indexOf(NEW3[1]) >= 0, true);
  ck('★ 「마중」(기사)', answerOf('마중', 'driver').indexOf(NEW3[1]) >= 0, true);
  ck('★ 「다른 요일」(기사)', answerOf('다른 요일', 'driver').indexOf(NEW3[2]) >= 0, true);
  ck('★ 「안 눌려요」(기사)', answerOf('안 눌려요', 'driver').indexOf(NEW3[2]) >= 0, true);
  ck('★ 「요일탭」(기사)', answerOf('요일탭', 'driver').indexOf(NEW3[2]) >= 0, true);
  /* ★ 물류 배송현황의 `요일별` 키를 좁혔다 — 안 좁히면 학원 관리자에게 그 글이 섞여 나왔다 */
  ck('★★ 「요일별」에 **물류 배송현황이 안 섞인다**',
    answerOf('요일별', 'admin').indexOf('배송현황 (물류·택배)') < 0, true);
  ck('  대조 — 「요일별배송」으로는 그 글이 나온다',
    answerOf('요일별배송', 'admin', 'logistics').indexOf('배송현황 (물류·택배)') >= 0, true);   /* ★ 89-C: 그 문답은 물류·택배 것 — 그 업종에서 잰다 */
  /* 고친 아홉 자리 — 글자로 확인 */
  const has = (t, s) => ((byT(t) || {}).a || '').indexOf(s) >= 0;
  ck('고침 — 회원 등록에 요일별 줄', has('회원/거래처 등록', '요일마다 다른가요'), true);
  ck('고침 — 엑셀에 「요일별설정」 칸', has('엑셀 일괄 업로드·데이터 다운', '요일별설정'), true);
  ck('  엑셀에 「하차장소」 왕복', has('엑셀 일괄 업로드·데이터 다운', '하차장소'), true);
  ck('고침 — 최적화에 「위치 확인 필요」', has('코스 최적화', '위치 확인 필요'), true);
  ck('고침 — 운행 중 완료에 요일 꺼짐', has('운행 중 완료·알림', '보내기·완료는 꺼져 있어요'), true);
  ck('고침 — 차량 등록에 「📅 요일별」 띠', has('차량 등록·기사 배정', '📅 요일별'), true);
  ck('고침 — 하원 차량에 요일별 안내', has('등원·하원 차량을 따로 (하원 차량)', '요일마다 차량이 다를'), true);
  ck('고침 — 코스 추가에 요일별 비우기', has('코스(노선) 추가·운행 시각', '요일별 칸만 비워'), true);
  ck('고침 — 데모에 요일별 샘플 안내', has('데모(샘플) 계정', '요일 단추'), true);
  ck('고침 — 기사 운행 화면에 🚶', has('기사 운행 화면 사용법', '🚶'), true);
  /* ★ 없어진 것을 **하라고** 안내하는 글 0 */
  const allA = QA.map((x) => x.a).join(NL);
  ck('★ 「운행 정보 복사」 0', (allA.match(/운행 정보 복사/g) || []).length, 0);
  ck('★ 「문자로 공유」 0', (allA.match(/문자로 공유/g) || []).length, 0);
  ck('★ 「공유 단추」 0', (allA.match(/공유 단추/g) || []).length, 0);
  /* 「📋 복사」가 남은 자리 둘은 **까닭이 있다** — ① 없앴다고 알리는 글 ② 업체 번호 복사(있는 단추) */
  ck('★ 「📋 복사」는 **둘**뿐', (allA.match(/📋 복사/g) || []).length, 2);
  ck('  ① 「없앴어요」로 적힌 자리', has('출발 알림 보내기 (옛 「📍 공유」)', '「📋 복사」·「📱 문자 보내기」는 없앴어요'), true);
  ck('  ② 업체 번호 복사는 **지금도 있는 단추**', /orgCodeCopy\(\)[\s\S]{0,200}📋 복사/.test(CODE), true);
  /* 투어 글도 사실대로 */
  ck('★ 투어의 「위치를 기사·…에게 공유」 0', (CODE.match(/위치를 기사/g) || []).length, 0);
  /* ★ 77-D2: 그 회차(v327)의 약속은 그 커밋 글로 · 지금은 위치 깃발에 따라 「③ 출발 알림」/「③ 운행 안내」 */
  ck('  투어가 「출발 알림 보내기」로 적힌다 — v327 커밋 글', /title:'③ 출발 알림'/.test(codeOnly(LF(T.srcAt(process.env.COS_SRC_NEW_REF || T.thisRef(327)) || APP))), true);
  /* ★ 85-A: 판정을 `shareBtnLook().live` 한 벌로 — 하원 단계(학원·공공)는 위치 꺼짐에도 출발 알림이 열린다 */
  ck('  (지금) 위치 꺼짐이면 「③ 운행 안내」 — 77-D2 · 85-A 한 벌', /title:\(shareBtnLook\(\)\.live\?'③ 출발 알림':'③ 운행 안내'\)/.test(CODE), true);
}

console.log(NL + '════ ⑥ 데모 가드 · 버전 · 서버·규칙 0줄 · 로그아웃 짝');
{
  const THIS = process.env.COS_SRC_NEW_REF || T.thisRef(327);
  const PREV = process.env.COS_SRC_PREV_REF || (THIS ? THIS + '~1' : 'HEAD');
  const names = cp.execSync('git -C ' + COS_ROOT + ' diff --name-only ' + PREV
    + (THIS ? ' ' + THIS : ''), { maxBuffer: 1 << 24 }).toString().trim().split('\n').filter(Boolean);
  console.log('      (잰 자리: ' + PREV + ' → ' + (THIS || '작업트리') + ')');
  ck('★★ `api/`·`lib/` 0줄', names.filter((f) => /^(api|lib)\//.test(f)).join(','), '');
  ck('★★ `firestore.rules` 0줄', names.indexOf('firestore.rules'), -1);
  ck('★★ `storage.rules` 0줄', names.indexOf('storage.rules'), -1);
  ck('`APP_VERSION` 327', (/const APP_VERSION = (\d+);/.exec(T.srcAt(THIS)) || [])[1], '327');
  ck('`version.json` 327', JSON.parse(T.srcAt(THIS, 'version.json')).version, 327);
  /* 데모 가드 — 샘플은 **로컬이 비었을 때만** 쓰이고 서버로 올리지 않는다 */
  ck('★ 샘플은 로컬이 비었을 때만(차량)', /_stored && isDemoMode\(\)[\s\S]{0,80}_s\.cars/.test(CODE), true);
  ck('★ 둘러보기는 `saveToFirebase` 를 앞에서 막는다',
    /function saveToFirebase[\s\S]{0,700}isDemoMode\(\)/.test(CODE), true);
  ck('★ 둘러보기는 사본(`rebuildCarData`)도 안 만든다',
    /function rebuildCarData[\s\S]{0,700}isDemoMode\(\)\) return;/.test(CODE), true);
  /* 로그아웃 짝 — 이번에 더한 것은 **샘플 자료와 문답 글**뿐이다 */
  ck('새 기기 저장 칸 0', /setItem\('tkd_demo(byday|alone)/.test(CODE), false);
  ck('새 전역 0', /^var _demoByDay|^var _demoAlone/m.test(CODE), false);
  const OLDC = codeOnly(LF(T.srcAt(process.env.COS_SRC_OLD_REF || T.thisRef(326))));
  ck('새 리스너 0', (CODE.match(/onSnap\(/g) || []).length, (OLDC.match(/onSnap\(/g) || []).length);
  /* ★ 77-G: 이 칸은 **그 회차의 약속**(그 회차에 새 타이머 0) — 그 커밋의 글로 잰다(77-G 가 위치 제공 알림 60초 타이머를 더했다 · stopLive 가 거둔다) */
  ck('새 타이머 0 — v327 커밋 글', (codeOnly(LF(T.srcAt(T.thisRef(327)) || APP)).match(/setInterval\(/g) || []).length, (OLDC.match(/setInterval\(/g) || []).length);
  /* 샘플 밖은 글자까지 같다 — `getDemoSample` 과 HELP_QA·투어 한 줄만 바뀌었다 */
  const cut = (s) => {
    let t = s;
    [['function getDemoSample(', NL + '}'], ['var HELP_QA=[', NL + '];']].forEach((p) => {
      const a = t.indexOf(p[0]); if (a < 0) return;
      const b = t.indexOf(p[1], a); t = t.slice(0, a) + t.slice(b + p[1].length);
    });
    return t;
  };
  const diffLines = cp.execSync('git -C ' + COS_ROOT + ' diff --numstat ' + PREV
    + (THIS ? ' ' + THIS : '') + ' -- index.html', { maxBuffer: 1 << 24 }).toString().trim();
  console.log('      (index.html ' + (diffLines || '바뀐 줄 없음') + ')');
  ck('★ 바뀐 파일은 `index.html`·`version.json`·`tests/`·CLAUDE.md 뿐',
    names.filter((f) => !/^(index\.html|version\.json|CLAUDE\.md|tests\/)/.test(f)).join(','), '');
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass
  : '✔ ' + pass + '/' + (pass + fail) + ' 전부 통과'));
console.log('※ 앱 소스를 떠서 함수만 돌렸다 — 실서비스 Firestore 0 · 진짜 발송 0');
process.exit(fail ? 1 : 0);
