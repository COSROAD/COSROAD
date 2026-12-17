/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드90-Q(v382) — 위치기반서비스 이용약관 게시 · 개인정보처리방침 위치 항목 · 동의 문구 약관 주소 한 줄 (글만 · 실서버 0)
   ① location-terms.html = 원문(tests/fixtures/location77g3.md = 드라이브 게시본 사본) 글 그대로 · 머리 안내(>) 0 · 공고·시행일
   ② privacy.html — 티맵 위탁 줄 · 9번 개인위치정보 처리(원문 1~9) · 약관 링크 · 10번 고지 의무 · 공고/시행일
   ③ 링크 — home 맨 아래 · home 챗봇 문답 · privacy 아래
   ④ 앱 동의 문구 — 관리책임자 줄 뒤 약관 주소 한 줄 · 다른 줄 그대로 · 동의 판 번호 0 · 안드로이드 글 0줄 · 위치 도움말 8번 */
const fs = require('fs'), cp = require('child_process');
const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 90) + (ok ? '' : '   (기대 ' + want + ')')); };
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
/* ★ 90-V2·90-W 부터 api/live.js·동의 글·약관이 바뀐다 — 이 묶음은 90-Q 회차 약속이라 그 커밋(v382)의 글로 잰다 */
const THIS_REF = require('./thisref.js').thisRef(382);
const READ = (f) => (THIS_REF ? LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + THIS_REF + ':' + f, { maxBuffer: 1 << 28 }).toString()) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
const OLD = (f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show 840aef2:' + f, { maxBuffer: 1 << 28 }).toString());
const strip = (h) => h.replace(/<br>\n?/g, NL).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const MD = READ('tests/fixtures/location77g3.md');

console.log('════ ① 위치기반서비스 이용약관 쪽');
const LT = READ('location-terms.html');
{
  const sec = MD.slice(MD.indexOf('## 위치기반서비스 이용약관'), MD.indexOf(NL + '---', MD.indexOf('## 위치기반서비스 이용약관')));
  const lines = sec.split(NL).slice(1).filter((l) => l.trim() && !/^>/.test(l)).map((l) => l.replace(/^### /, '').replace(/\*\*/g, ''));
  const txt = strip(LT);
  const miss = lines.filter((l) => txt.indexOf(l) < 0);
  ck('★ 원문 글 줄 전부(' + lines.length + '줄) 그대로 실림', miss.length + (miss.length ? ' ' + miss[0].slice(0, 40) : ''), '0');
  const heads = (LT.match(/<h2>[^<]+<\/h2>/g) || []).map((h) => h.replace(/<\/?h2>/g, '').split(' ')[0]);
  ck('  조 차례 — 제1조~제5조·제5조의2·제6조~제9조·부칙', heads.join(','), '제1조,제2조,제3조,제4조,제5조,제5조의2,제6조,제7조,제8조,제9조,부칙');
  ck('★ 원문 머리 안내(> 줄)·[대괄호]·「77-G」 글 0', /게시본|77-G|\[대괄호\]|초안|법률 자문이 아닙니다/.test(txt), false);
  ck('  맨 아래 — 공고일·시행일 2026년 12월 15일', /공고일: 2026년 12월 15일 \/ 시행일: 2026년 12월 15일/.test(LT), true);
  ck('  terms.html 과 같은 틀(https.js · keep-all · 홈 돌아가기 · 제목)', /<script src="https\.js"><\/script>/.test(LT) && /word-break:keep-all;overflow-wrap:anywhere;/.test(LT) && /<a class="back" href="home\.html">/.test(LT) && /<title>COSROAD 위치기반서비스 이용약관<\/title>/.test(LT), true);
}

console.log('\n════ ② 개인정보처리방침');
const PV = READ('privacy.html');
{
  ck('★ 위탁 표 — 티맵모빌리티(주)(SK오픈API) · 도착 예정 계산(운행 중 차량 위치 포함)', /<tr><td>티맵모빌리티\(주\)\(SK오픈API\)<\/td><td>경로 계산·코스 최적화·도착 예정 계산\(운행 중 차량 위치 포함\)<\/td><\/tr>/.test(PV) && PV.indexOf('<td>SK오픈API(티맵모빌리티)</td>') < 0, true);
  const items = MD.slice(MD.indexOf('## 개인정보처리방침')).split(NL).filter((l) => /^\d+\. /.test(l)).map((l) => l.replace(/\*\*/g, ''));
  const t9 = strip(PV.slice(PV.indexOf('<h2>9. 개인위치정보의 처리</h2>'), PV.indexOf('<h2>10. 고지 의무</h2>')));
  ck('★ 9. 개인위치정보의 처리 — 원문 1~9 그대로', items.length + ' ' + items.filter((l) => t9.indexOf(l) < 0).length, '9 0');
  ck('  9번에 위치기반서비스 이용약관 링크', /<a href="location-terms\.html">위치기반서비스 이용약관<\/a>/.test(PV), true);
  ck('  옛 9번 고지 의무 → 10번 · 8번 그대로', /<h2>10\. 고지 의무<\/h2>/.test(PV) && !/<h2>9\. 고지 의무<\/h2>/.test(PV) && PV.indexOf('<h2>8. 개인정보 보호책임자</h2>') > 0, true);
  ck('★ 맨 아래 — 공고일 12월 15일 / 시행일 12월 22일(시행 7일 전 고지) · 최초 8월 1일', /공고일: 2026년 12월 15일 \/ 시행일: 2026년 12월 22일 \(최초 시행 2026년 8월 1일\)/.test(PV), true);
}

console.log('\n════ ③ 링크');
{
  const H = READ('home.html');
  ck('★ home 맨 아래 「· 위치기반서비스 이용약관」', /개인정보처리방침<\/a> · <a href="location-terms\.html"[^>]*>위치기반서비스 이용약관<\/a><\/div>/.test(H), true);
  ck('  home 챗봇 「약관·개인정보」 답에도', /· 위치기반서비스 이용약관: location-terms\.html/.test(H), true);
  ck('  privacy·location-terms 아래 서로 링크', /href="location-terms\.html">위치기반서비스 이용약관 보기/.test(PV) && /href="privacy\.html">개인정보처리방침 보기/.test(LT), true);
  ck('  vercel.json 그대로(막는 규칙 없음) · api 14', READ('vercel.json') === OLD('vercel.json') && fs.readdirSync(COS_ROOT + '/api').filter((f) => /\.js$/.test(f)).length === 14, true);
}

console.log('\n════ ④ 앱 동의 문구 · 도움말');
{
  const APP = READ('index.html'), OAPP = OLD('index.html');
  const msg = (s) => s.slice(s.indexOf('var LIVE_CONSENT_MSG'), s.indexOf(';', s.indexOf('위치 공유에 동의할까요?', s.indexOf('var LIVE_CONSENT_MSG'))));
  const nm = msg(APP), om = msg(OAPP);
  const BSN = String.fromCharCode(92) + 'n';
  ck('★ 관리책임자 줄 바로 뒤 「· 약관 전문: cosroad.com/location-terms.html」', nm.indexOf("'· 위치정보 관리책임자: 문준식 · 010-3660-3911" + BSN + "'" + NL + "  + '· 약관 전문: cosroad.com/location-terms.html" + BSN + BSN + "위치 공유에 동의할까요?'") > 0, true);
  ck('  다른 줄은 그대로(그 한 줄 빼면 v381 과 같은 글)', nm.replace("'" + NL + "  + '· 약관 전문: cosroad.com/location-terms.html" + BSN, '') === om, true);
  ck('★ 다시 묻지 않음 — 동의 판 번호·재동의 칸 0 · 서버 동의 판정 0줄', !/consentVer|consentRev|CONSENT_VER/.test(APP) && READ('api/live.js') === OLD('api/live.js'), true);
  ck('  안드로이드 공개 창 글 0줄(앱 배포 전)', LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + require('./thisref.js').thisRef(382) + ':android/app/src/main/res/values/strings.xml').toString()) === OLD('android/app/src/main/res/values/strings.xml'), true);   // 그 회차(v382)의 약속 — 90-Y2 가 tmap_install 한 줄을 더했다
  ck('  위치 도움말 8번 「약관 전문: 홈페이지 맨 아래 「위치기반서비스 이용약관」」', /\\n8\. 약관 전문: 홈페이지 맨 아래 「위치기반서비스 이용약관」/.test(APP), true);
  /* ★ 90-R: 판 번호는 **그 회차 커밋**(v382)으로 잰다 — 작업트리로 재면 다음 회차(v383)에 거짓으로 깨진다(CLAUDE.md 검사 묶음 규칙) */
  const TR = require('./thisref.js'), R382 = TR.thisRef(382);
  ck('  APP_VERSION = version.json = 382 (v382 커밋)', ((/const APP_VERSION = (\d+);/.exec(TR.srcAt(R382)) || [])[1]) + '/' + JSON.parse(TR.srcAt(R382, 'version.json')).version, '382/382');
}
console.log('\n════ ⑤ 덧붙임 — 마스터 「📍 위치 확인자료」 업체 고르기');
{
  const APP = READ('index.html');
  const a = APP.indexOf('function masterLiveRecHtml(){'), src = APP.slice(a, APP.indexOf(NL + '}', a) + 2);
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const users = [{ orgId: 'academy_test', orgName: '겹침' }, { orgId: 'acme_x', orgName: '에이크미' }, { orgId: 'drv', role: 'driver' }];
  const html = new Function('signupUsers', 'escapeMasterHtml', 'todayStr', src + '; return masterLiveRecHtml();')(users, esc, () => '2026-12-15');
  const opts = (html.match(/<option value="([^"]+)"( selected)?>([^<]*)<\/option>/g) || []).map((o) => { const m = /value="([^"]+)"( selected)?>([^<]*)</.exec(o); return m[1] + (m[2] ? '*' : '') + '=' + m[3]; });
  ck('★ 시험 업체 넷 맨 앞 · 첫 선택 logistics_test · 그 뒤 가입 업체(겹침·기사 빼고)', opts.join(' | '), 'academy_test=학원 시험 | public_test=공공 시험 | logistics_test*=물류 시험 ((주) 프리존) | delivery_test=택배 시험 | acme_x=에이크미');
  ck('  옛 「_test」 글자 칸 0', /value="_test"/.test(html), false);
}
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
