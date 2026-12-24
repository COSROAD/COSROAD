/* tests/ 로 옮김(코스로드53) — 저장소 루토는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드79-B — 요일별 설정(장소·차량·코스) + 「혼자 하차」 + 엑셀 + 「📍 공유」 고침 (v325)
   보는 것
     ⓞ **대조 시험** — 고치기 전(v324)에는 공용 함수도 `byDay` 도 **없었다**
     ① 공용 함수 한 벌 — **모든 칸 「비면 기본」**(보완 A · 하원차·하차 장소까지)
     ② 엑셀 한 칸 문법 — 이름으로 읽기 · **모르는 이름이면 거절** · 왕복(글자→자료→글자)
     ③ 엑셀 양식·내보내기 칸 — 「요일별설정」 맨 끝 · **「하차장소」도 내보낸다**(전엔 빠져 있었다)
     ④ 「📍 공유」 — 이름·주소·복사·문자·옛 GPS 문구 **0** · 꺼진 단추 · `TPL` 비면 꺼짐
     ⑤ 학원·공공만 · 물류·택배는 `byDay` 를 **읽지도 않는다**
     ⑥ 서버·규칙 **0줄** · 버전 325 · 로그아웃 짝
   ★ 앱 소스를 떠서 함수만 돌린다(가짜 전역) — 실서비스 Firestore 0 · 진짜 발송 0 */
const fs = require('fs');
const cp = require('child_process');
const T = require('./thisref.js');

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(56) + String(got).slice(0, 40)
    + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => x.replace(/\r\n/g, '\n');
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const blank = (s) => s.replace(/[^\n]/g, ' ');
const codeOnly = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank)
  .replace(/^[ \t]*\/\/.*$/gm, blank).replace(/<!--[\s\S]*?-->/g, blank);
const CODE = codeOnly(APP);

/* 앱의 요일별 한 벌을 **소스에서 그대로 떠서** 돌린다(가짜 전역 몇 개만 끼운다) */
function loadByDay(biz, carsArg, coursesArg) {
  /* ★ v326(79-C): `dayCarsAll` 이 **`legCarsAll` 을 부르게** 바뀌었다(다리별 모으기 한 벌) —
     안 떠 오면 `ReferenceError` 로 **묶음이 아예 안 돈다**(실제로 그랬다). */
  const names = ['byDayUsable', 'byDayOf', 'dayCourseOf', 'dayCarOf', 'dayPlace',
    'legCarsAll', 'dayCarsAll',
    'isDayDiffDrop', 'byDayCount', 'hasAnyByDay', 'byDayList', 'byDayParseText', 'byDayToText',
    'byDayBadge', 'byDayBadgeText', 'dropCarOf'];
  let body = '';
  for (const n of names) {
    const a = CODE.indexOf('function ' + n + '(');
    if (a < 0) throw new Error(n + ' 를 못 찾음');
    const b = CODE.indexOf(NL + '}', a);
    body += CODE.slice(a, b + 2) + NL;
  }
  const pre = 'var DAYS=["월","화","수","목","금","토","일"];' + NL
    + 'var BYDAY_KEYS=' + JSON.stringify({ '코스': 'courseId', '등원차': 'carId', '등원차량': 'carId',
      '하원차': 'carIdDrop', '하원차량': 'carIdDrop', '픽업': 'pickLoc', '픽업장소': 'pickLoc',
      '하차': 'dropLoc', '하차장소': 'dropLoc' }) + ';' + NL
    + 'var cars=' + JSON.stringify(carsArg) + ', courses=' + JSON.stringify(coursesArg) + ';' + NL
    + 'function getBizType(){ return ' + JSON.stringify(biz) + '; }' + NL
    + 'function fmtNum(n){ return String(n); }' + NL
    + 'function escapeMasterHtml(s){ return String(s==null?"":s); }' + NL;
  // eslint-disable-next-line no-new-func
  return new Function(pre + body + NL + 'return {' + names.join(',') + '};')();
}
const CARS = [{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }, { id: 'car3', name: '3호차' }];
const CRS = [{ id: 'c1', name: '3시반' }, { id: 'c2', name: '5시반' }];
const M = loadByDay('academy', CARS, CRS);
const MLOGI = loadByDay('logistics', CARS, CRS);

console.log(NL + '════ ⓞ 대조 시험 — 고치기 전(v324)에는 없었다');
{
  const OLD = codeOnly(LF(T.srcAt(T.thisRef(324))));
  ['dayPlace', 'dayCarOf', 'dayCourseOf', 'dayCarsAll', 'byDayParseText', 'byDayBadge'].forEach((n) => {
    ck('v324 에 `' + n + '` 0회', (OLD.match(new RegExp('\\b' + n + '\\b', 'g')) || []).length, 0);
  });
  ck('v324 에 `byDay` 0회', (OLD.match(/\bbyDay\b/g) || []).length, 0);
  ck('v324 에 `aloneDrop` 0회', (OLD.match(/aloneDrop/g) || []).length, 0);
  ck('v324 「📍 공유」에 **이름+주소 목록**이 있었다',
    /ordered\.map\(\(s,i\)=>\{[\s\S]{0,200}fullLoc\(s\)/.test(OLD), true);
  ck('  「복사」·「문자」 단추도 있었다',
    /copyShareText\(\)/.test(OLD) && /sendSMS\(\)/.test(OLD), true);
  ck('  옛 GPS 문구도 있었다', /실시간 GPS 위치 공유는 GitHub Pages/.test(OLD), true);
}

console.log(NL + '════ ① 모든 칸 「비면 기본」 (보완 A)');
{
  const m = { carId: 'car1', carIdDrop: 'car2', courseId: 'c1',
    location: '기본픽업', addrDetail: '3동', lat: 1, lon: 2,
    dropLocation: '기본하차', dropLat: 3, dropLon: 4,
    byDay: { '화': { carId: 'car3' }, '목': { dropLoc: '할머니집', dropLat: 9, dropLon: 8 },
             '금': { courseId: 'c2', pickLoc: '피아노', pickLat: 5, pickLon: 6 } } };
  ck('빈 요일 등원차 = 기본', M.dayCarOf(m, '월', 'pick'), 'car1');
  ck('빈 요일 하원차 = 기본 하원차', M.dayCarOf(m, '월', 'drop'), 'car2');
  ck('그날 등원차만 바꿨을 때', M.dayCarOf(m, '화', 'pick'), 'car3');
  ck('★ 그날 하원차를 안 적으면 **기본 하원차**', M.dayCarOf(m, '화', 'drop'), 'car2');
  ck('빈 요일 코스 = 기본', M.dayCourseOf(m, '화'), 'c1');
  ck('그날 코스', M.dayCourseOf(m, '금'), 'c2');
  ck('빈 요일 픽업 = 기본(상세까지)',
    M.dayPlace(m, '월', 'pick').loc + '/' + M.dayPlace(m, '월', 'pick').detail, '기본픽업/3동');
  ck('빈 요일 하차 = 기본 하차', M.dayPlace(m, '월', 'drop').loc, '기본하차');
  ck('그날 하차', M.dayPlace(m, '목', 'drop').loc + '/' + M.dayPlace(m, '목', 'drop').lat, '할머니집/9');
  ck('그날 픽업', M.dayPlace(m, '금', 'pick').loc + '/' + M.dayPlace(m, '금', 'pick').lat, '피아노/5');
  ck('★ 그날 픽업만 적었으면 하차는 **기본**', M.dayPlace(m, '금', 'drop').loc, '기본하차');
  ck('★ 합집합(모든 요일 차량)', M.dayCarsAll(m).sort().join(','), 'car1,car2,car3');
  ck('그날 하차가 기본과 다른가(목)', M.isDayDiffDrop(m, '목'), true);
  ck('  (금은 픽업만 바꿨다)', M.isDayDiffDrop(m, '금'), false);
  ck('개수·목록', M.byDayCount(m) + ' ' + M.byDayList(m).join('·'), '3 화·목·금');
  /* 기본 하차가 **없는** «회원» — 하차는 픽업으로 떨어진다(기존 규칙) */
  const m2 = { carId: 'car1', location: '집', lat: 1, lon: 2, byDay: {} };
  ck('기본 하차가 없으면 픽업으로', M.dayPlace(m2, '월', 'drop').loc, '집');
  /* 빈 칸만 든 요일은 **세지 않는다** */
  const m3 = { carId: 'car1', location: '집', byDay: { '수': { carId: '', dropLoc: '' } } };
  ck('빈 칸만 든 요일은 0개', M.byDayCount(m3), 0);
}

console.log(NL + '════ ② 엑셀 한 칸 문법 — 이름으로 · 거절 · 왕복');
{
  const ok1 = M.byDayParseText('화>코스:5시반|등원차:2호차|하차:행복101동 ; 목>하차:할머니집', CARS, CRS);
  ck('읽는다', ok1.ok, true);
  ck('  코스·차량을 **id 로** 바꿨다',
    JSON.stringify(ok1.byDay['화']), '{"courseId":"c2","carId":"car2","dropLoc":"행복101동"}');
  ck('  둘째 요일도', JSON.stringify(ok1.byDay['목']), '{"dropLoc":"할머니집"}');
  ck('「화요일>…」도 받는다', M.byDayParseText('화요일>하차:집', CARS, CRS).byDay['화'].dropLoc, '집');
  ck('공백이 많아도', M.byDayParseText('  화 >  하차 : 집  ', CARS, CRS).byDay['화'].dropLoc, '집');
  ck('빈 값은 **담지 않는다**(비면 기본)',
    JSON.stringify(M.byDayParseText('화>하차:|등원차:', CARS, CRS).byDay), '{}');
  ck('빈 글자는 빈 byDay', JSON.stringify(M.byDayParseText('', CARS, CRS).byDay), '{}');
  /* ★ 모르는 이름·꼴은 **거절**한다 */
  const bad1 = M.byDayParseText('화>등원차:9호차', CARS, CRS);
  ck('★ 없는 차량 이름 → 거절', bad1.ok + '/' + bad1.why, 'false/「9호차」 라는 차량이 없어요');
  const bad2 = M.byDayParseText('화>코스:없는반', CARS, CRS);
  ck('★ 없는 코스 이름 → 거절', bad2.ok + '/' + bad2.why, 'false/「없는반」 라는 코스가 없어요');
  ck('모르는 요일 → 거절', M.byDayParseText('달>하차:집', CARS, CRS).ok, false);
  ck('모르는 항목 → 거절', M.byDayParseText('화>기타:집', CARS, CRS).ok, false);
  ck('「>」 없으면 거절', M.byDayParseText('화 하차:집', CARS, CRS).ok, false);
  ck('「:」 없으면 거절', M.byDayParseText('화>하차집', CARS, CRS).ok, false);
  /* ★★ 왕복 — 글자 → 자료 → 글자가 **같다** */
  {
    const txt = '화>코스:5시반|등원차:2호차|하원차:3호차|픽업:피아노|하차:행복101동 ; 목>하차:할머니집';
    const r = M.byDayParseText(txt, CARS, CRS);
    const back = M.byDayToText({ byDay: r.byDay, carId: 'car1', location: 'x' });
    ck('★★ 글자 → 자료 → 글자 **왕복**', back, txt);
  }
  ck('요일별이 없으면 빈 글자', M.byDayToText({ byDay: {} }), '');
}

console.log(NL + '════ ③ 엑셀 양식·내보내기 칸');
{
  /* ★ 92-I: 이 칸은 **그 회차(v325)의 약속** — 그 커밋의 글로 잰다(92-I 가 가져오기를 머리글 지도 한 벌로 다시 쓰고 맨 끝에 상세주소·혼자하차를 더했다) */
  const CODE = codeOnly(LF(T.srcAt(T.thisRef(325)) || APP));
  /* 양식 머리글 — 「요일별설정」이 **맨 끝** */
  const hdr = /\['이름','코스\(수업반\)','차량','하원 차량','픽업장소','보호자연락처1','보호자연락처2','등원요일','등록비','월정액','PIN','특이사항','하차장소','요일별설정'\]/;
  ck('양식 머리글 맨 끝에 「요일별설정」', hdr.test(CODE), true);
  ck('  작성안내에 보기 한 줄', /\['요일별설정','요일마다 코스·차량·장소가 다를 때만/.test(CODE), true);
  ck('  샘플 줄에 보기가 들어 있다', /화>코스:5~6시반\|등원차:2호차\|하차:행복아파트 101동/.test(CODE), true);
  /* 가져오기 — 머리글로 찾는다(옛 파일 그대로) */
  ck('가져오기는 **머리글로** 칸을 찾는다', /_bdCol=\(biz==='academy'\|\|biz==='public'\) \? _hdr\.indexOf\('요일별설정'\) : -1/.test(CODE), true);
  ck('  모르는 이름이면 그 줄을 **안 올린다**', /_bdBad\.push\(name\+' — '\+_bdRes\.why\); skipped\+\+; return;/.test(CODE), true);
  ck('  좌표 못 찾으면 그 줄을 **안 올린다**(보완 E)', /m\._drop79=true/.test(CODE) && /if\(m\._drop79\)\{ skipped\+\+; return false; \}/.test(CODE), true);
  ck('  까닭을 사람에게 보여 준다', /요일별설정 때문에 등록하지 않은 줄/.test(CODE), true);
  /* 내보내기 — 같은 칸 + 하차장소(전엔 빠져 있었다) */
  const exp = /rows=\[\['이름','코스\(수업반\)','차량','하원 차량','픽업장소','보호자연락처1','보호자연락처2','등원요일','등록비','월정액','PIN','특이사항','하차장소','요일별설정'\]\]/;
  ck('내보내기도 **같은 칸**', exp.test(CODE), true);
  ck('  `byDayToText(m)` 를 쓴다', /byDayToText\(m\)\]\)/.test(CODE), true);
  const OLD = codeOnly(LF(T.srcAt(T.thisRef(324))));
  ck('★ (대조) v324 내보내기에는 「하차장소」가 **없었다**',
    /rows=\[\['이름','코스\(수업반\)','차량','하원 차량','픽업장소','보호자연락처1','보호자연락처2','등원요일','등록비','월정액','PIN','특이사항'\]\]/.test(OLD), true);
}

console.log(NL + '════ ④ 「📍 공유」 고침');
{
  const i = CODE.indexOf('function showSharePanel(');
  const body = CODE.slice(i, CODE.indexOf(NL + '}', i));
  /* ★ `s.name` 으로 재면 **`orgSettings.name` 에 걸린다**(처음에 그렇게 적어 거짓 실패했다) →
     「한 사람씩 줄을 만드는 자리」(`ordered.map`)와 `fullLoc(s)` 로 잰다 */
  ck('★ 글에 **이름·주소 목록 0**', /fullLoc\(s\)|ordered\.map/.test(body), false);
  ck('★ 「복사」 함수 0회(코드)', (CODE.match(/copyShareText/g) || []).length, 0);
  ck('★ 「문자 보내기」(sendSMS) 0회(코드)', (CODE.match(/\bsendSMS\b/g) || []).length, 0);
  ck('★ 옛 GPS 문구 0회', (APP.match(/실시간 GPS 위치 공유는 GitHub Pages/g) || []).length, 0);
  /* ★ 82-A: 이 칸은 **그 회차의 약속** — v325 커밋 글로 잰다(82-A 가 창 제목을 업종·단계별 이름 `_look.label` 로 바꿨다) */
  { const O = codeOnly(LF(T.srcAt(T.thisRef(325)) || APP)); const oi = O.indexOf('function showSharePanel(');
    ck('제목이 「출발 알림 보내기」 — v325 커밋 글', /🚐 출발 알림 보내기/.test(O.slice(oi, O.indexOf(NL + '}', oi))), true); }
  ck('  지금은 제목·보내기 글이 `shareBtnLook()` 한 벌(82-A)', /_look=shareBtnLook\(\)/.test(body) && /_look\.label\+' 보내기'/.test(body), true);
  /* ★ 77-D: 이 칸은 **그 회차의 약속** — 그 커밋의 글로 잰다(77-D 가 템플릿 코드·하차 글·발송 자리를 바꿨다) */
  ck('꺼진 단추 — `TPL` 이 비면 꺼진다 — v325 커밋 글', /var BIZ_DEPART_TEMPLATE_CODES = \{ academy:'', public:'' \}/.test(String(T.srcAt(T.thisRef(325), 'index.html') || '')), true);
  ck('  `departTplCode()` 로 켜고 끈다', /_on=!!departTplCode\(\)/.test(body), true);
  ck('  꺼졌을 때 까닭을 적는다', /승인 뒤에 켜집니다/.test(body), true);
  ck('  「○명」을 천단위로', /fmtNum\(_n\)/.test(body), true);
  ck('지도 단추 둘은 남았다', /openNaverMap\(\)/.test(body) && (/tmap\.co\.kr/.test(body) || /tmapGoDest\(\)/.test(body)), true);   // 90-Y2: T맵 단추 = tmapGoDest()
  ck('문답도 새 글로', /출발 알림 보내기 \(옛 「📍 공유」\)/.test(APP), true);
  ck('  문답에 옛 단추 안내 0', /운행 정보 복사 → 카카오톡/.test(APP), false);
}

console.log(NL + '════ ⑤ 학원·공공만 — 물류·택배는 읽지도 않는다');
{
  const m = { carId: 'car1', carIdDrop: 'car2', location: '집', dropLocation: '하차',
    byDay: { '월': { carId: 'car3', pickLoc: '딴곳' } }, aloneDrop: true };
  ck('학원: byDay 를 본다', M.dayCarOf(m, '월', 'pick'), 'car3');
  ck('★ 물류: byDay 를 **안 본다**', MLOGI.dayCarOf(m, '월', 'pick'), 'car1');
  ck('  물류: 장소도 기본', MLOGI.dayPlace(m, '월', 'pick').loc, '집');
  ck('  물류: 개수 0', MLOGI.byDayCount(m), 0);
  ck('  물류: 배지 없음', MLOGI.byDayBadge(m), '');
  /* ★ 물류·택배는 `dropCarOf` 가 **등원 차량**을 돌려준다(하원 개념이 없다 · v273) →
     합집합도 car1 하나다. 처음에 'car1,car2' 로 적었는데 **코드가 맞고 기대가 틀렸다**. */
  ck('  물류: 합집합은 등원 차량 하나', MLOGI.dayCarsAll(m).join(','), 'car1');
  ck('학원: 배지에 「요일별 1개」·「혼자 하차」',
    /요일별 1개/.test(M.byDayBadge(m)) && /혼자 하차/.test(M.byDayBadge(m)), true);
  ck('  화면 칸은 학원·공공만 보인다', /if\(!byDayUsable\(\)\)\{ wrap\.style\.display='none'/.test(CODE), true);
  ck('  저장도 학원·공공만', /if\(biz==='academy' \|\| biz==='public'\)\{[\s\S]{0,300}bydayCollect\(\)/.test(CODE), true);
}

console.log(NL + '════ ⑥ 서버·규칙 0줄 · 버전 · 로그아웃 짝');
{
  /* ★★ 기준은 **이 회차 커밋의 부모**다 — 앞 회차(78-E)는 `index.html` 을 안 바꿔
     제목이 「(v324 유지)」이고, 그래서 `thisRef(324)` 는 **그보다 더 앞**(v324 커밋)을 가리킨다.
     그 자리를 기준으로 삼으면 **78-E 가 바꾼 `api/`·`lib/` 가 이 회차 것으로 세어진다**(실제로 그랬다).
     ★ 커밋 전에는 `HEAD`(= 78-E 커밋)가 바로 그 자리다. */
  const THIS = process.env.COS_SRC_NEW_REF || T.thisRef(325);
  const PREV = process.env.COS_SRC_PREV_REF || (THIS ? THIS + '~1' : 'HEAD');
  const names = cp.execSync('git -C ' + COS_ROOT + ' diff --name-only ' + PREV
    + (THIS ? ' ' + THIS : ''), { maxBuffer: 1 << 24 }).toString().trim().split('\n').filter(Boolean);
  console.log('      (잰 자리: ' + PREV + ' → ' + (THIS || '작업트리') + ')');
  ck('★★ `api/`·`lib/` 0줄', names.filter((f) => /^(api|lib)\//.test(f)).join(','), '');
  ck('★★ `firestore.rules` 0줄', names.indexOf('firestore.rules'), -1);
  ck('★★ `storage.rules` 0줄', names.indexOf('storage.rules'), -1);
  ck('`APP_VERSION` 325', (/const APP_VERSION = (\d+);/.exec(T.srcAt(THIS)) || [])[1], '325');
  ck('`version.json` 325', JSON.parse(T.srcAt(THIS, 'version.json')).version, 325);
  /* 로그아웃 짝 — 새 전역은 **창을 여닫는 값**뿐이고 사람·업체 자료가 아니다 */
  ck('새 기기 저장 칸 0', /setItem\('tkd_byday|setItem\('tkd_alone/.test(CODE), false);
  ck('`byDay` 는 «회원» 레코드 안쪽(새 키 0)', /ORG_KEYS = \[[^\]]*byDay/.test(CODE), false);
  ck('창을 열 때 `_bydayData` 를 **비운다**(앞 «회원» 값이 남지 않게)',
    /function bydaySeed\(m\)\{[\s\S]{0,120}_bydayData=\{\};/.test(CODE), true);
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass
  : '✔ ' + pass + '/' + (pass + fail) + ' 전부 통과'));
console.log('※ 앱 소스를 떠서 함수만 돌렸다 — 실서비스 Firestore 0 · 진짜 발송 0');
process.exit(fail ? 1 : 0);
