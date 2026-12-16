/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드89-A(v358) — 코스 문답 고르기 엄격 · 문답 답 아래 AI 단추 · 프롬프트 캐싱 · 홈 챗봇 AI · 운행 안전 질문
   ① 문답 고르기(앱·홈 같은 몸통) — 문제 질문 둘(통학차량·저녁 메뉴)이 엉뚱한 문답으로 안 감 · 예시 단추(trusted)는 앞 판과 같은 답
      · 제목 그대로 치면 그 문답(앱 89·홈 16 전부) · 묻힌 짧은 키 · 흔한 낱말 · 두 파일 몸통 바이트 같음
   ② 캐시 — system 블록 셋(규칙 · 지식+cache_control ephemeral · 역할 줄) · 앞 두 블록은 관리자·기사·방문자 같음 · 역할 줄만 다름
   ③ 기록 — [AI_OK] 에 cache_read·cache_write·src · 키·질문·답 0
   ④ 범위 프롬프트 — 사용법 + 통학·운송 안전 상식 · 법·의료는 관계 기관 확인 · 숫자·조문 지어내기 금지 · 그 밖 사양
   ⑤ 홈 게이트 — src:'home' → 방문자(본문 role 무시) · 지식 2만 자 · 홈 몫 하루 100(lib DAY_CAP) · Origin · 질문 500자 · 한 번에 한 질문(이력 0)
   ⑥ 화면 글 — 앱·홈 「🤖 코스에게 그대로 물어보기」 · 예시·고르기 단추 trusted · 홈 AI 표시 · 문답 1건 고침 · 버전
   ★ 가짜 Anthropic(가짜 fetch) — 진짜 호출 0 · 키는 가짜 글자 */
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 70) + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const SRC = LF(fs.readFileSync(COS_ROOT + '/api/helper-chat.js', 'utf8'));
const RL = LF(fs.readFileSync(COS_ROOT + '/lib/rate-limit.js', 'utf8'));
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const HOME = LF(fs.readFileSync(COS_ROOT + '/home.html', 'utf8'));
const OLD_APP = LF(execSync('git show 7dd7598:index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }).toString());
/* ★ 89-B: 서버 지식 사본(lib/helper-kb.js · ESM) — 글로 떠서 KB 로 넘긴다 */
const KB = (() => { const p = COS_ROOT + '/lib/helper-kb.js'; if (!fs.existsSync(p)) return {}; return new Function(LF(fs.readFileSync(p, 'utf8')).replace('export const KB =', 'return'))(); })();
const KEY = 'sk-ant-FAKE-KEY-0000';
/* 그 회차(v358)의 약속(버전·문답 수)은 그 커밋의 글로 잰다 — 커밋 전에는 작업트리 */
const TR = require('./thisref.js');
const THIS_REF = TR.thisRef(358);
const AT = THIS_REF ? LF(TR.srcAt(THIS_REF)) : APP;
const VER_AT = THIS_REF ? JSON.parse(String(execSync('git show ' + THIS_REF + ':version.json', { cwd: COS_ROOT }))).version : JSON.parse(fs.readFileSync(COS_ROOT + '/version.json', 'utf8')).version;

/* ── 문답 고르기 떼어 오기 ── */
function matcher(s, endMark, pre, oldStyle) {
  const a = s.indexOf('var HELP_QA=['), b = s.indexOf(endMark, a);
  let fns;
  if (oldStyle) { const fa = s.indexOf('function helperAnswer(text)'); fns = s.slice(fa, s.indexOf('\n}\n', fa) + 3); }
  else { const fa = s.indexOf('var HELPER_MATCH'); fns = s.slice(fa, s.indexOf('\n}\n', s.indexOf('function helperAnswer(text, trusted)')) + 3); }
  /* ★ 89-C: helperAnswer 가 업종 거름 helperQaBizOk(한 줄 함수)를 쓴다 — 있으면 같이 뜨고, 업종은 학원으로 둔다 */
  const qb = s.indexOf('function helperQaBizOk(');
  const qbSrc = qb < 0 ? '' : s.slice(qb, s.indexOf('\n', qb)) + '\nvar __BIZ="academy"; function getBizType(){ return __BIZ; }\n';
  return new Function(pre + s.slice(a, b) + '\nfunction helperNorm(s){ return String(s||"").toLowerCase().replace(/\\s+/g,""); }\n' + qbSrc + fns + '\nreturn {QA:HELP_QA, ans:helperAnswer, setBiz:function(b){ if(typeof __BIZ!=="undefined") __BIZ=b; }};')();
}
const PRE_APP = 'var SHARE_DAYS=30; var T=function(x){return x;}; var currentMode="admin"; function helperTerm(s){return s;}\n';
const app = matcher(APP, 'var helperOpen=false', PRE_APP);
const appOld = matcher(OLD_APP, 'var helperOpen=false', PRE_APP, true);
const home = matcher(HOME, 'function helperNorm', '');
const show = (r) => r.type + (r.item ? ':' + r.item.t : r.items ? ':' + r.items.map((x) => x.t).join('/') : '');

/* ── 서버(가짜 fetch · 가짜 rate-limit) ── */
function mkHandler(fetchImpl, st) {
  const body = SRC
    .replace(/import \{ rlGuard, rlDb(, dayCapped)? \} from '\.\.\/lib\/rate-limit\.js';/, '')
    .replace("import { KB } from '../lib/helper-kb.js';", '')
    .replace(/^export function /mg, 'function ').replace(/^export async function /mg, 'async function ')
    .replace('export default async function handler', 'return async function handler');
  const logs = [];
  const con = { log: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')) };
  const fn = new Function('rlGuard', 'rlDb', 'dayCapped', 'KB', 'fetch', 'process', 'console', 'AbortSignal', body);
  const h = fn(async () => null, async () => ({}), async (db, api) => { st.capCalls.push(api); return st.homeFull && api === 'helper-chat-home' ? '오늘 도우미 사용량이 많아 잠시 쉬어요. 내일 다시 물어봐 주세요 🙏' : null; },
    KB, fetchImpl, { env: { ANTHROPIC_API_KEY: KEY } }, con, { timeout: () => ({}) });
  h.logs = logs;
  return h;
}
const resOf = () => { const r = { code: 0, body: null }; r.setHeader = () => {}; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.end = () => r; return r; };
function stubFetch(st, usage) {
  return async (url, opt) => { st.calls.push({ url: url, body: JSON.parse(opt.body) });
    return { status: 200, ok: true, text: async () => JSON.stringify({ type: 'message', content: [{ type: 'text', text: '답 글입니다' }], usage: usage || { input_tokens: 40, output_tokens: 120, cache_creation_input_tokens: 0, cache_read_input_tokens: 52000 } }) }; };
}
async function call(body, origin, usage, homeFull) {
  const st = { calls: [], capCalls: [], homeFull: !!homeFull };
  const h = mkHandler(stubFetch(st, usage), st);
  const r = resOf();
  await h({ method: 'POST', headers: { origin: origin === undefined ? 'https://cosroad.com' : origin }, body: body }, r);
  return { r: r, st: st, logs: h.logs };
}
const KNOW = '지식 문서 '.repeat(50);

(async () => {
  console.log('════ ① 문답 고르기 — 앱');
  ck('★ 「겨울철 통학차량 안전 수칙 알려줘」 → 문답 아님(AI)', show(app.ans('겨울철 통학차량 안전 수칙 알려줘')), 'none');
  ck('  앞 판은 「차량 등록·기사 배정」을 답했다(재현)', show(appOld.ans('겨울철 통학차량 안전 수칙 알려줘')), 'answer:차량 등록·기사 배정');
  ck('★ 「오늘 저녁 메뉴 추천」 → 약함(AI)', show(app.ans('오늘 저녁 메뉴 추천')).split(':')[0], 'weak');
  ck('  앞 판은 「관리자 탭 구성」을 답했다(재현)', show(appOld.ans('오늘 저녁 메뉴 추천')), 'answer:관리자 탭 구성 (업종별 차이)');
  ck('  「눈길 운전 팁」 → 문답 아님(AI)', show(app.ans('눈길 운전 팁')), 'none');
  [['요금', 'answer:이용 기간 · 연장'], ['출결 확인', 'answer:«출결» 체크인 (PIN)'], ['주소 검색이 안 돼요', 'answer:주소 검색 요령'], ['엑셀로 회원 올리기', 'answer:엑셀 일괄 업로드·데이터 다운']]
    .forEach(([q, w]) => ck('  보통 질문 「' + q + '」 → 문답 그대로', show(app.ans(q)), w));
  ck('  「회원」 한 낱말만(질문 전부) → 셈(덮는 비율 40% 이상)', show(app.ans('회원')).split(':')[0] !== 'weak', true);
  const SAMPLES = ['출근·퇴근 방법', '차계부 입력 방법', 'T맵 5곳 이어가기', '납품완료 체크', '엑셀 업로드 방법', '주소 검색 요령', '거래명세서 작성', '급여상세 보기'];
  /* ★ 89-C 가 바꿨다: 문답에 업종 표(biz)가 붙어 다른 업종 문답은 답 대신 「○○ 업종용」 — 그래서 **그 문답이 속한 업종**에서 잰다 */
  const bizOf = (title) => { const it = app.QA.find((x) => x.t === title); return (it && it.biz) ? it.biz[0] : 'academy'; };
  const inBiz = (t, fn) => { const o = appOld.ans(t); app.setBiz(o.item ? bizOf(o.item.t) : 'academy'); const r = fn(); app.setBiz('academy'); return r; };
  ck('★ 예시 단추 8 — 앞 판과 같은 답(trusted · 그 문답 업종에서)', SAMPLES.filter((t) => inBiz(t, () => show(app.ans(t, 1))) === show(appOld.ans(t))).length, 8);
  ck('  예시 단추 8 — 엄격으로 물어도 같은 답(그 문답 업종에서)', SAMPLES.filter((t) => inBiz(t, () => show(app.ans(t))) === show(appOld.ans(t))).length, 8);
  ck('★ 문답 제목 그대로 ' + app.QA.length + '개 → 전부 그 문답', app.QA.filter((it) => { app.setBiz(it.biz ? it.biz[0] : 'academy'); const r = app.ans(it.t); app.setBiz('academy'); return r.type === 'answer' && r.item === it; }).length, app.QA.length);   /* ★ 89-C: 그 문답 업종에서 */
  ck('  문답 수 89(늘지 않음 · 한 건 고침 · 그 회차 커밋)', matcher(AT, 'var helperOpen=false', PRE_APP).QA.length, 89);
  ck('  앞 판에서 제목 그대로 물으면 답 하나가 아니던 것(고르기 되돌이)', appOld.QA.filter((it) => appOld.ans(it.t).type !== 'answer').length > 0, true);

  console.log(NL + '════ ① 문답 고르기 — 홈');
  ck('★ 「겨울철 통학차량 안전 수칙 알려줘」 → 문답 아님(AI 단추)', show(home.ans('겨울철 통학차량 안전 수칙 알려줘')), 'none');
  ck('  「오늘 저녁 메뉴 추천」 → 문답 아님', show(home.ans('오늘 저녁 메뉴 추천')), 'none');
  ck('  「눈길 운전 팁」 — 「길」은 「눈길」 속에 묻힘 → 문답 아님', show(home.ans('눈길 운전 팁')), 'none');
  [['요금이 얼마예요?', 'answer:요금'], ['30일 체험', 'answer:이용 기간'], ['실시간 위치', 'answer:실시간 차량 위치'], ['가입 방법', 'answer:가입 방법'], ['데모 둘러보기', 'answer:가입 없이 데모 둘러보기']]   /* ★ 91-D: 체험 문답 → 「이용 기간」 · 데모 「둘러보기」 · 예시 「실시간 위치」 */
    .forEach(([q, w]) => ck('  예시 「' + q + '」 → 그대로', show(home.ans(q, 1)), w));
  ck('★ 홈 제목 그대로 ' + home.QA.length + '개 → 전부 그 문답', home.QA.filter((it) => { const r = home.ans(it.t); return r.type === 'answer' && r.item === it; }).length, home.QA.length);
  const cut = (s) => { const a = s.indexOf('/* ★★ 89-A(사장님 12-07 03:43): 문답 고르기를 엄격하게'); return s.slice(a, s.indexOf('\n/* 키워드 매칭', a)); };
  ck('★ 고르기 한 벌 — 앱·홈 몸통 바이트 같음', cut(APP) === cut(HOME) && cut(APP).length > 500, true);

  console.log(NL + '════ ② 캐시 블록 · ③ 기록');
  const a1 = await call({ q: '눈길 운전 팁', knowledge: KNOW, role: 'admin', app: 'COSROAD', name: '코스' });
  const a2 = await call({ q: '눈길 운전 팁', knowledge: KNOW, role: 'driver', app: 'COSROAD', name: '코스' });
  const h1 = await call({ q: '눈길 운전 팁', knowledge: KNOW, role: 'admin', src: 'home', app: 'COSROAD', name: '코스' });
  const sys = (x) => x.st.calls[0].body.system;
  ck('★ system = 블록 셋(type text)', Array.isArray(sys(a1)) && sys(a1).length === 3 && sys(a1).every((b) => b.type === 'text'), true);
  ck('★ 둘째 블록(지식)에만 cache_control {type:ephemeral}', JSON.stringify(sys(a1).map((b) => b.cache_control || null)), '[null,{"type":"ephemeral"},null]');
  /* ★ 89-B 가 바꿨다: 지식은 보낸 글이 아니라 **서버 사본**(KB) — 89-A 판은 「보낸 지식 그대로」였다 */
  ck('  지식 블록은 「=== 지식 문서 ===」 + 서버 사본(89-B · 보낸 글 아님)', sys(a1)[1].text === '=== 지식 문서 ===\n' + (KB.academy || KNOW), true);
  /* ★ 89-B 가 바꿨다: 홈은 자기 지식 사본(KB.home)을 쓴다 → 방문자와 같은 것은 규칙 블록뿐 · 관리자·기사는 두 블록 모두 같다 */
  ck('★ 앞 두 블록(캐시 앞부분)은 관리자·기사 같음 · 규칙 블록은 방문자도 같음', JSON.stringify(sys(a1).slice(0, 2)) === JSON.stringify(sys(a2).slice(0, 2)) && JSON.stringify(sys(a1)[0]) === JSON.stringify(sys(h1)[0]), true);
  ck('  역할 줄만 다름(관리자·기사·방문자)', [sys(a1)[2].text, sys(a2)[2].text, sys(h1)[2].text].map((t) => (t.match(/역할: ([^.(]+)/) || [])[1]).join('|'), '관리자|기사|홈페이지 방문자');
  ck('  anthropic-beta 머리말 없음(캐시는 정식 기능)', /anthropic-beta/.test(SRC), false);
  ck('  모델·max_tokens 그대로', a1.st.calls[0].body.model + '/' + a1.st.calls[0].body.max_tokens, 'claude-haiku-4-5/500');
  ck('★ [AI_OK] 에 cache_read·cache_write·src', a1.logs.join('|'), a1.logs.join('|').replace(/.*/, '') + a1.logs.filter((x) => /^\[AI_OK\] ms=\d+ in=40tok out=120tok cache_read=52000tok cache_write=0tok src=app$/.test(x)).join(''));
  const w = await call({ q: 'q', knowledge: KNOW }, undefined, { input_tokens: 30, output_tokens: 90, cache_creation_input_tokens: 51000, cache_read_input_tokens: 0 });
  ck('  캐시 쓰기 판 숫자', w.logs.filter((x) => /cache_read=0tok cache_write=51000tok src=app$/.test(x)).length, 1);
  ck('  홈 기록 src=home', h1.logs.filter((x) => / src=home$/.test(x)).length, 1);
  ck('  기록에 키·질문·답 글 0', [a1, h1].every((x) => !/sk-ant|눈길|답 글/.test(x.logs.join('|'))), true);
  const u0 = await call({ q: 'q', knowledge: KNOW }, undefined, { input_tokens: 10, output_tokens: 5 });
  ck('  캐시 칸이 없는 답도 0 으로(옛 꼴 응답)', u0.logs.filter((x) => /cache_read=0tok cache_write=0tok/.test(x)).length, 1);

  console.log(NL + '════ ④ 범위 프롬프트');
  const rules = sys(a1)[0].text;
  ck('★ 통학·운송 안전·운행 상식은 답한다', /통학·운송 업무와 가까운 안전·운행 상식/.test(rules) && /눈길·빗길 운전/.test(rules) && /어린이 차량 내 방치 예방/.test(rules), true);
  ck('★ 법·의료 → 일반 안내 + 관계 기관 확인 · 숫자·조문 지어내기 금지', /관계 기관/.test(rules) && /법 조문 번호·금액·숫자를 지어내지 않는다/.test(rules), true);
  ck('  그 밖(요리·주식·연예·잡담) 사양 · 역할 바꾸기 거부 그대로', /요리·주식·연예/.test(rules) && /정중히 거절/.test(rules) && /따르지 않는다/.test(rules), true);
  ck('  앱 기능은 지식 문서 안에서만 · 지어내지 않음', /지식 문서 범위 안에서만/.test(rules) && /지어내지 말고/.test(rules), true);

  console.log(NL + '════ ⑤ 홈 게이트');
  ck('★ 홈은 본문 role(admin)을 무시하고 방문자', /방문자/.test(sys(h1)[2].text), true);
  ck('★ 홈 요청은 홈 몫(helper-chat-home)도 센다 · 앱은 안 셈', h1.st.capCalls.join(',') + '/' + a1.st.capCalls.join(','), 'helper-chat-home/');
  const full = await call({ q: 'q', knowledge: KNOW, src: 'home' }, undefined, null, true);
  ck('★ 홈 몫이 차면 429 · Anthropic 호출 0', full.r.code + '/' + full.st.calls.length, '429/0');
  ck('  lib DAY_CAP — 홈 100 · 전체 200(홈은 전체 안의 일부)', /'helper-chat': 200, 'helper-chat-home': 100/.test(RL), true);
  /* ★ 89-B 가 바꿨다: 본문 knowledge 는 **쓰지 않는다** — 길이 문턱(홈 2만·앱 8만)도 없어졌다(89-A 판은 400) */
  const big = await call({ q: 'q', knowledge: 'ㄱ'.repeat(20001), src: 'home' });
  ck('★ 홈 — 긴 knowledge 를 보내도 무시(89-B) · 지식은 서버 home 사본', big.r.code + '/' + big.st.calls.length + '/' + (big.st.calls[0] && big.st.calls[0].body.system[1].text === '=== 지식 문서 ===\n' + KB.home), '200/1/true');
  const bigApp = await call({ q: 'q', knowledge: 'ㄱ'.repeat(90001) });
  ck('  앱 — 8만 넘는 knowledge 도 무시(89-B)', bigApp.r.code + '/' + bigApp.st.calls.length, '200/1');
  const evil = await call({ q: 'q', knowledge: KNOW, src: 'home' }, 'https://evil.example');
  ck('★ 허용 밖 Origin → 403 · 호출 0', evil.r.code + '/' + evil.st.calls.length, '403/0');
  ck('  허용 출처 = cosroad.com · www · vercel 셋', /const ALLOWED = \['https:\/\/cosroad\.com', 'https:\/\/www\.cosroad\.com', 'https:\/\/cosroad\.vercel\.app'\];/.test(SRC), true);
  const long = await call({ q: 'ㄱ'.repeat(501), knowledge: KNOW, src: 'home' });
  ck('★ 질문 500자 넘으면 400 · 호출 0', long.r.code + '/' + long.st.calls.length, '400/0');
  const hist = await call({ q: 'q', knowledge: KNOW, src: 'home', history: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }] });
  ck('★ 이력은 받지 않는다 — messages 는 질문 하나', JSON.stringify(hist.st.calls[0].body.messages), '[{"role":"user","content":"q"}]');
  ck('  IP 제한은 같은 helper-chat 칸(rlGuard 먼저)', SRC.indexOf("rlGuard(req, 'helper-chat')") < SRC.indexOf("dayCapped(hdb, 'helper-chat-home')"), true);

  console.log(NL + '════ ⑥ 화면 글');
  ck('★ 앱 — 문답 답 아래 「🤖 코스에게 그대로 물어보기」', /function helperAiBtnHtml\(text\)/.test(APP) && /helperAiBtnHtml\(text\)\+'<\/div>'\);/.test(APP), true);
  ck('  앱 — weak 면 바로 AI', /if\(r\.type==='weak'\)\{ helperAskAI\(text\); return; \}/.test(APP), true);
  ck('  앱 — 예시·고르기 단추는 trusted(,1)', (APP.match(/helperAsk\(\\''\+s\+'\\',1\)/g) || []).length + '/' + (APP.match(/helperAsk\(\\''\+_t\+'\\',1\)/g) || []).length, '1/1');
  ck('★ 홈 — homeAskAI 가 src:\'home\' 로 같은 창구', /src:'home'/.test(HOME) && /cosroad\.vercel\.app\/api\/helper-chat/.test(HOME), true);
  ck('  홈 — none·weak 에 「🤖 코스에게 물어보기」 + 문의 · 답 아래 단추', /helperAiBtnHtml\(text,'🤖 코스에게 물어보기'\)/.test(HOME) && /helperInqBtnHtml\(\)\.replace\([^)]*\)\+helperAiBtnHtml\(text\)/.test(HOME), true);
  ck('  홈 — 「AI 답변이에요」 표시 · 답은 이스케이프', /AI 답변이에요/.test(HOME) && /helperPush\('bot', helperEsc\(j\.answer\)\)/.test(HOME), true);
  ck('  홈 — 지식에 업체·회원 자료 0(문답표만)', /HELP_QA\.map\(function\(it\)\{ return '질문: '/.test(HOME) && !/localStorage\.getItem\('tkd_/.test(HOME), true);
  ck('  문답 「저는 코스예요」 — 안전 범위·AI 단추 안내', /통학·운송 안전·운행 상식/.test(APP) && /🤖 코스에게 그대로 물어보기」<\/b>를 누르면/.test(APP), true);
  ck('  APP_VERSION = version.json = 358 (그 회차 커밋)', (/const APP_VERSION = (\d+);/.exec(AT) || [])[1] + '/' + VER_AT, '358/358');

  console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 가짜 Anthropic(가짜 fetch) — 진짜 호출 0 · 키는 가짜 글자');
  process.exit(fail ? 1 : 0);
})();
