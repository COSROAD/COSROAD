/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드89-C(v361) — 코스 예시·고르기 업종 맞춤 · 「기상청」 글자 빼기(앱·홈)
   ① 문답 업종 표(biz) — 89개 중 표가 붙은 것 · 이름은 네 업종만 · 탭 구성과 맞음(거래명세서 = 물류만 · 택배엔 수납·세무·«알림장» 없음)
   ② 예시 단추 = 업종 × 역할 표 — 그 업종 문답으로 바로 답(AI 0) · 학원 관리자 「거래명세서」·학원 기사 「납품완료」 0
   ③ 업종 넷 — 제목 그대로: 이 업종 문답은 답 · 다른 업종 문답은 「○○ 업종용」 한 줄(otherbiz) · 다른 업종 기능 질문도 otherbiz
   ④ AI 지식(서버 사본)도 그 업종 문답만 — 학원 사본에 거래명세서 0 · 택배 사본에 세무 0
   ⑤ 「기상청」 — 앱 화면 글 0(주석만) · 홈은 푸터 한 줄 「날씨 정보: 기상청(공공데이터포털)」만(주석 빼고)
   ★ 바깥 호출 0 */
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 80) + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const HOME = LF(fs.readFileSync(COS_ROOT + '/home.html', 'utf8'));
const KB = new Function(LF(fs.readFileSync(COS_ROOT + '/lib/helper-kb.js', 'utf8')).replace('export const KB =', 'return'))();
const TR = require('./thisref.js');
const THIS_REF = TR.thisRef(361);
const BIZ = ['academy', 'public', 'logistics', 'delivery'];

function fnSrc(s, name) { const a = s.indexOf('function ' + name + '('); return s.slice(a, s.indexOf(NL + '}', a) + 2); }
function mk(biz, mode) {
  const qa = APP.slice(APP.indexOf('var HELP_QA=['), APP.indexOf('var helperOpen=false'));
  const terms = APP.slice(APP.indexOf('var BIZ_TERMS = {'), APP.indexOf(NL + 'function ', APP.indexOf('var BIZ_TERMS = {')));
  const extra = APP.slice(APP.indexOf('function helperQaBizOk('), APP.indexOf('function helperSamples(')) + fnSrc(APP, 'helperSamples');
  const match = APP.slice(APP.indexOf('var HELPER_MATCH'), APP.indexOf('function helperAnswer(', APP.indexOf('var HELPER_MATCH')));
  return new Function('var SHARE_DAYS=30; function getBizType(){ return ' + JSON.stringify(biz) + '; } var currentMode=' + JSON.stringify(mode) + ';' + NL
    + terms + NL + fnSrc(APP, 'T') + NL + qa + NL + fnSrc(APP, 'helperTerm') + NL + fnSrc(APP, 'helperNorm') + NL + extra + NL + match + NL + fnSrc(APP, 'helperAnswer')
    + NL + 'return {QA:HELP_QA, ans:helperAnswer, samples:helperSamples, table:HELPER_SAMPLES};')();
}
const show = (r) => r.type + (r.item ? ':' + r.item.t : r.items ? ':' + r.items.map((x) => x.t).join('/') : '');

console.log('════ ① 문답 업종 표');
const A = mk('academy', 'admin');
const tagged = A.QA.filter((it) => it.biz);
ck('★ 문답 89(+ 뒷 회차가 더한 공통 문답) · 업종 표 붙은 것 25 · 나머지 공통', (A.QA.length >= 89 ? '89+' : A.QA.length) + '/' + tagged.length, '89+/32');   /* ★ 100-A3: 신고 자료 보기(개인화물) 하나 더 · ★ 97-B: 개인화물·용달 무료 기간 문답 하나 더 · ★ 100-A2: 셀프 신고 적는 칸(개인화물) 하나 더 */   /* ★ 96-A: 운행 장부 문답 하나 더 · ★ 97-A: 개인화물 문답 하나 더 */   /* ★ 95-A: 택배 전용 문답 「배송완료 사진 (택배)」 하나 더 · ★ 92-T: 택배 전용 문답 「오늘 하루 배송 · 매주 반복」 하나 → 26 */   // 90-X 가 공통 문답 하나를 더했다 — 업종 표 25 는 그대로
ck('  업종 이름은 넷 + 개인화물(cargo)', tagged.every((it) => it.biz.length && it.biz.every((b) => BIZ.concat(['cargo']).indexOf(b) >= 0)), true);   /* ★ 97-A: 개인화물 문답 biz:['cargo'] */
const T = (t) => (A.QA.find((x) => x.t === t) || {}).biz;
ck('  거래명세서·품목·바코드·영수증 = 물류만(택배엔 그 탭이 없다)', [T('거래명세서 작성'), T('품목 관리 (물류)'), T('바코드 스캔'), T('영수증 인쇄 (감열 프린터)')].map(String).join('|'), 'logistics|logistics|logistics|logistics');
ck('  «알림장»·세무·월말 정산 = 택배 빼고', [T('«알림장» 보내기'), T('세무 관리 (수입·지출·부가세)'), T('월말/수납 정산')].map(String).join('|'), 'academy,public,logistics|academy,public,logistics|academy,public,logistics');
ck('  출결 PIN·증명서·하원 알림·동승 = 학원·공공', [T('«출결» 체크인 (PIN)'), T('증명서·영수증 발급'), T('하원(귀가) 알림 켜기·끄기'), T('동승 도우미 (함께 타는 직원 로그인)')].map(String).join('|'), 'academy,public|academy,public|academy,public|academy,public');
ck('  배송현황 = 물류·택배', String(T('배송현황 (물류·택배)')), 'logistics,delivery');
const TABS = APP.slice(APP.indexOf('function getOrderedAdminTabs'), APP.indexOf('function getOrderedAdminTabs') + 600);
ck('  근거 — 택배 탭 목록에 invoice·payment·tax·notice 없음 · 물류에만 invoice', /delivery[\s\S]{0,120}order=\['dashboard','members','cars','schedule','attendance','shop','guide','settings'\]/.test(TABS) && /logistics[\s\S]{0,300}'invoice'/.test(TABS), true);

console.log(NL + '════ ② 예시 단추 · ③ 업종 넷');
for (const biz of BIZ) {
  for (const mode of ['admin', 'driver']) {
    const H = mk(biz, mode);
    const sm = H.samples(mode);
    const res = sm.map((x) => H.ans(x, 1));
    ck('★ ' + biz + ' ' + mode + ' 예시 넷 — 모두 이 업종 문답으로 답', res.filter((r) => r.type === 'answer' && (!r.item.biz || r.item.biz.indexOf(biz) >= 0)).length, 4);
  }
}
ck('  학원 관리자 예시에 「거래명세서」 0 · 학원 기사에 「납품완료」 0', !mk('academy', 'admin').samples('admin').some((x) => /거래명세서/.test(x)) && !mk('academy', 'driver').samples('driver').some((x) => /납품/.test(x)), true);
ck('  기사 완료 예시 = 하차완료(학원·공공)·납품완료(물류)·배송완료(택배)', BIZ.map((b) => mk(b, 'driver').samples('driver')[3]).join(','), '하차완료 체크,하차완료 체크,납품완료 체크,배송완료 체크');
ck('  예시 표는 한 곳(HELPER_SAMPLES) — 옛 고정 목록 0', /var HELPER_SAMPLES = \{/.test(APP) && !/\['엑셀 업로드 방법','주소 검색 요령','거래명세서 작성','급여상세 보기'\]/.test(APP), true);
for (const biz of BIZ) {
  const H = mk(biz, 'admin');
  const own = H.QA.filter((it) => !it.biz || it.biz.indexOf(biz) >= 0), other = H.QA.filter((it) => it.biz && it.biz.indexOf(biz) < 0);
  const ownOk = own.filter((it) => { const r = H.ans(it.t); return r.type === 'answer' && r.item === it; }).length;
  const othOk = other.filter((it) => H.ans(it.t).type === 'otherbiz').length;
  ck('★ ' + biz + ' 제목 그대로 — 이 업종 ' + own.length + ' 모두 답 · 다른 업종 ' + other.length + ' 모두 「○○ 업종용」', ownOk + '/' + othOk, own.length + '/' + other.length);
}
ck('★ 학원 「거래명세서 어떻게 써요」 → 물류 업종용 한 줄', show(mk('academy', 'admin').ans('거래명세서 어떻게 써요')), 'otherbiz:거래명세서 작성');
ck('  물류 「증명서 발급」 → 학원·공공 업종용', show(mk('logistics', 'admin').ans('증명서 발급')), 'otherbiz:증명서·영수증 발급');
ck('  물류 「거래명세서 어떻게 써요」 → 답', show(mk('logistics', 'admin').ans('거래명세서 어떻게 써요')), 'answer:거래명세서 작성');
ck('  약한 맞음은 종전대로 AI(「오늘 저녁 메뉴 추천」)', show(mk('academy', 'admin').ans('오늘 저녁 메뉴 추천')).split(':')[0], 'weak');
ck('  한 줄 글 — 「그 기능은 … 업종용이에요」', /그 기능은 <b>'\+helperBizName\(_bz\)\+'<\/b> 업종용이에요/.test(APP), true);

console.log(NL + '════ ④ AI 지식(서버 사본)도 업종 것만');
ck('★ 학원 사본에 거래명세서 문답 0 · 물류엔 있음', /질문: 거래명세서 작성/.test(KB.academy) + '/' + /질문: 거래명세서 작성/.test(KB.logistics), 'false/true');
ck('  택배 사본에 세무·«알림장» 0', /질문: 세무 관리|알림장 보내기|공지 보내기/.test(KB.delivery), false);
ck('  helperKnowledge 가 helperQaBizOk 로 거른다', /HELP_QA\.filter\(helperQaBizOk\)\.map/.test(APP), true);
/* ★ 이름 겹침 — 문답 거름 함수는 한 벌 · 동승 도우미 helperBizOk() 는 따로 그대로(같은 이름이면 뒤 선언이 이긴다) */
ck('★ 함수 이름 겹침 0 — helperQaBizOk 1 · helperBizOk 1(동승 도우미 · 인자 없음)', (APP.match(/function helperQaBizOk\(/g) || []).length + '/' + (APP.match(/function helperBizOk\(/g) || []).length + '/' + /function helperBizOk\(\)\{ var b=getBizType\(\); return b==='academy'\|\|b==='public'; \}/.test(APP), '1/1/true');
const B = require(COS_ROOT + '/lib/build-helper-kb.js');
ck('  사본 = 지금 문답표로 다시 만든 글(바이트)', B.fileText(B.buildKb()) === LF(fs.readFileSync(COS_ROOT + '/lib/helper-kb.js', 'utf8')), true);

console.log(NL + '════ ⑤ 「기상청」 글자');
const noComment = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/mg, '');
ck('★ 앱 — 주석 빼고 「기상청」 0', (noComment(APP).match(/기상청/g) || []).length, 0);
ck('★ 홈 — 주석 빼고 「기상청」 1(푸터 한 줄)', (noComment(HOME).match(/기상청/g) || []).length, 1);
ck('  홈 푸터 글 그대로', /<div style="margin-top:6px;font-size:12px;opacity:\.75;">날씨 정보: 기상청\(공공데이터포털\)<\/div>/.test(HOME), true);
ck('  홈 「기상청 제공」 0 · 그림 배지 <small>기상청</small> 0', /기상청 제공|<small>기상청<\/small>/.test(noComment(HOME)), false);
ck('  대조: 앞 판(v359)에는 앱 4 · 홈 2(주석 빼고)', (noComment(LF(TR.srcAt(TR.thisRef(359)) || '')).match(/기상청/g) || []).length + '/' + (noComment(LF(execSync('git show 6e7ad83:home.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }).toString())).match(/기상청/g) || []).length, '4/2');

const AT = THIS_REF ? LF(TR.srcAt(THIS_REF)) : APP;
const VER = THIS_REF ? JSON.parse(String(execSync('git show ' + THIS_REF + ':version.json', { cwd: COS_ROOT }))).version : JSON.parse(fs.readFileSync(COS_ROOT + '/version.json', 'utf8')).version;
ck('  APP_VERSION = version.json = 361 (그 회차 커밋)', (/const APP_VERSION = (\d+);/.exec(AT) || [])[1] + '/' + VER, '361/361');
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
