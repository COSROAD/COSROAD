/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-R(v412) — 91-Q 마무리 (스텁 · 실서버 0 · 실제 티맵 0)
   ⓪ 재현 — 4dfb39f 판: 회사 구간 경로 셈 0 · 「도착」 칸이 회사로 켬이어도 마지막 곳 시각으로 떨어짐 · 셈 기록 갈래가 회사 도착을 버림
   ① 약관 날짜 일곱 자리 — 공고 2026-12-22 · 시행 2026-12-29 · loc1229 · 「12월 29일부터 시행」 · 최초 시행 글·이용약관 01-16 그대로
      · 저장소(추적 파일) 안에 옛 날짜 「12월 28일」·「12월 21일」 공고·「loc1228」이 남지 않음(회차 기록·주석 빼고)
   ② ⓑ 회사 구간 경로 셈 — 부르는 곳 넷 · 회사로 끔·이미 끝점이면 0 · 실패 「예정 못 셈」 · 그날 계획 칸(cf) · 다시 그리기 0
   ③ 회사 줄 ⏱ · 「도착」 = 회사 도착(마지막 곳 시각으로 조용히 안 바꿈) · 셈 기록 갈래도 회사 도착 */
import fs from 'fs';
import cp from 'child_process';
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(70) + String(got).slice(0, 120) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const rd = (p) => LF(fs.readFileSync(COS_ROOT + '/' + p, 'utf8'));
const at = (ref, p) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + p, { encoding: 'utf8', maxBuffer: 64 << 20 }));
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); if (i < 0) return ''; let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } return ''; };
/* ★ 97-C: 회차 기록 — 앱·홈은 이 회차 커밋(91-R v412 · 8eacbf3)에 고정(뒷 회차 97-C 가 trm0116 에 줄을 더해 거짓으로 깨졌다) · 지금 판으로 재려면 COS_LIVE91R_NEW=worktree */
const R91R = process.env.COS_LIVE91R_NEW || '8eacbf3';
const APP = R91R === 'worktree' ? rd('index.html') : at(R91R, 'index.html'), HOME = R91R === 'worktree' ? rd('home.html') : at(R91R, 'home.html'), OLD = at('4dfb39f', 'index.html');

console.log('════ ⓪ 재현 — 4dfb39f');
ck('★ 옛 판 — 회사 구간 경로 셈 함수 0 · 「도착」이 회사로 켬이어도 마지막 곳 시각으로 떨어짐 · 셈 기록이 회사 도착을 버림',
  [OLD.indexOf('function retLegAfterPlan(') < 0, OLD.indexOf("(retOn()&&etaArrCo())||logiLastEta()") >= 0, OLD.indexOf("if(id === ETA_DEST_ID || doneOf(id)) return; etaMap[id] = String(_cr.eta[id]);") >= 0].join(' '), 'true true true');

console.log('\n════ ① 약관 날짜 — 공고 2026-12-22 · 시행 2026-12-29');
{
  const LT = rd('location-terms.html'), PV = rd(fs.existsSync(COS_ROOT + '/privacy_20261229.html') ? 'privacy_20261229.html' : 'privacy.html')   /* ★ 100-A3: 12-29 시행 판은 종전 사본으로 */, FX = rd('tests/fixtures/location77g3.md');
  ck('★ 위치 약관 부칙', LT.indexOf('이 약관은 2026년 12월 29일부터 시행합니다. (공고일 2026년 12월 22일 · 최초 시행 2026년 12월 15일') >= 0, true);
  ck('  위치 약관 맨 아래', LT.indexOf('공고일: 2026년 12월 22일 / 시행일: 2026년 12월 29일 (최초 시행 2026년 12월 15일)') >= 0, true);
  ck('  처리방침 맨 아래(최초 시행 8월 1일 그대로)', PV.indexOf('공고일: 2026년 12월 22일 / 시행일: 2026년 12월 29일 (최초 시행 2026년 8월 1일)') >= 0, true);
  ck('  원문 사본 부칙', FX.indexOf('이 약관은 2026년 12월 29일부터 시행합니다. (공고일 2026년 12월 22일 ·') >= 0, true);
  const ln = (src) => (src.split(NL).find((l) => l.indexOf("{ id:'loc1229'") >= 0) || '').trim();
  ck('★ 공고 loc1229 · until 12-29 · 제목 · 「12월 24일 시행분을 고쳐 12월 29일부터 시행」', /until:'2026-12-29'/.test(ln(APP)) && /2026년 12월 29일 시행 \(공고 2026년 12월 22일\)/.test(ln(APP)) && /2026년 12월 17일에 공고한 12월 24일 시행분을 고쳐 <b>12월 29일부터 시행<\/b>합니다\./.test(ln(APP)), true);
  ck('★ 앱 = 홈(바이트)', ln(APP) !== '' && ln(APP) === ln(HOME), true);
  ck('  이용약관 trm0116(01-16) 그대로 · 앱·홈', /\{ id:'trm0116', until:'2027-01-16'/.test(APP) && /\{ id:'trm0116', until:'2027-01-16'/.test(HOME) && at('4dfb39f', 'home.html').split(NL).find((l) => l.indexOf("id:'trm0116'") >= 0) === HOME.split(NL).find((l) => l.indexOf("id:'trm0116'") >= 0), true);
  /* 저장소 전체 — 옛 날짜 남음 0(추적 파일 · 회차 기록 묶음·CLAUDE.md 이력 줄은 뺌) */
  const files = cp.execSync('git -C ' + COS_ROOT + ' ls-files', { encoding: 'utf8' }).split(NL).filter((f) => /\.(html|js|mjs|md|kts|kt|xml|json)$/.test(f));
  const SKIP = /^(CLAUDE\.md|tests\/live91p\.mjs|tests\/live91r\.mjs|tests\/pw262\/run91h\.js|tests\/pw262\/run90w\.js|tests\/taxsched84a\.js|tests\/fixtures\/nts84a\.json|tests\/fixtures\/bizinfo83a\.json|tests\/pw262\/run92v\.js|tests\/pw262\/run94d\.js|tests\/mid94b\.js|tests\/live94b\.mjs|tests\/rulestest\/t95b\.mjs|tests\/live95c\.mjs)$/;   /* t95b = 사고 장소 하루 셈 시험 날짜(12-28 · 약관과 무관 · 95-B) · live95c = 위치 공유 시험 시각(12-28 · 95-C) */   /* bizinfo83a = 지원사업 공고 시험 자료(마감일 12-28 · 약관과 무관) · run92v = 택배 배송일 해 넘김 시험 날짜(12-28~01-05 · 약관과 무관 · 92-V) */
  const hits = [];
  files.forEach((f) => { if (SKIP.test(f)) return; let t = ''; try { t = fs.readFileSync(COS_ROOT + '/' + f, 'utf8'); } catch (e) { return; } t.split(/\r?\n/).forEach((l, i) => { if (/loc1228|2026년 12월 28일|2026-12-28|공고일? 2026년 12월 21일/.test(l)) hits.push(f + ':' + (i + 1)); }); });
  ck('★ 옛 날짜(12-28 · loc1228 · 공고 12-21) 남은 곳 0 — 추적 파일 ' + files.length + '개(회차 기록 빼고)', hits.join(' ') || '0', '0');
}

console.log('\n════ ② ⓑ 회사 구간 경로 셈');
{
  /* ★ 92-F: 등원도 회사(업체 주소) 구간을 셈하게 판단을 routeEnd 한 벌로 바꿨다 → 아래 두 줄(91-R 의 글 약속)은 이 회차 커밋 8eacbf3 글로 잰다 */
  const APP412 = at('8eacbf3', 'index.html');
  const R = fnOf(APP412, 'retLegAfterPlan');
  ck('★ 부르는 곳 넷(최적화·정한 순서 셈·앞끝 고정·지금 기준 셈) · 1분 다시 셈·다시 그리기에는 0', (APP412.match(/retLegAfterPlan\(\);   \/\* ★ 91-R ⓑ/g) || []).length + ' ' + /if\(!co && retOn\(\)\) await retLegAfterPlan\(\);/.test(fnOf(APP412, 'etaCalcNow')) + ' ' + /retLegAfterPlan/.test(fnOf(APP, 'etaRecalc') + fnOf(APP, 'etaTick') + fnOf(APP, 'renderDrive')), '4 true false');
  ck('  회사로 끔·계획 없음·이미 끝점으로 셈 → 0', /if\(!retOn\(\) \|\| !P \|\| !P\.sec \|\| P\.sec\[ETA_DEST_ID\] != null\) return false;/.test(R), true);
  ck('  rc-quick route(경로 셈 · 최적화 아님) · 끝 = 회사 · 마지막 곳 = 계획 초 가장 큰 곳', /action:'route', sx: st\.lon, sy: st\.lat, ex: co\.lon, ey: co\.lat/.test(R) && /Number\(P\.sec\[b\]\) > Number\(P\.sec\[a\]\)/.test(R), true);
  ck('  회사 도착 = 마지막 곳 초 + 머묾 + 경로 초 · 옛 계획엔 안 얹음', /P\.sec\[ETA_DEST_ID\] = Number\(P\.sec\[lastId\]\) \+ ETA_STOP_SEC \+ Number\(d\.timeSec\);/.test(R) && /if\(_etaPlan !== P\) return false;/.test(R), true);
  ck('★ 실패 — 계획 그대로 · coFail → 회사 줄 「예정 못 셈」 · 그날 계획 칸에 cf', /P\.coFail = 1/.test(R) && /예정 못 셈/.test(fnOf(APP, 'retRowHtml')) && /cf:_etaPlan\.coFail\?1:0/.test(fnOf(APP, 'etaPlanStore')) && /if\(r\.cf\) _etaPlan\.coFail = 1;/.test(fnOf(APP, 'etaPlanRestore')), true);
  ck('  최종 도착지가 바뀌면 옛 끝점 계획 버림', /_prevFinal/.test(fnOf(APP, 'saveOrgInfo')) && /localStorage\.removeItem\(etaPlanKey\(\)\)/.test(fnOf(APP, 'saveOrgInfo')), true);
}

console.log('\n════ ③ 회사 줄 ⏱ · 「도착」 = 회사 도착');
{
  ck('★ 회사 줄 「⏱HH:MM 도착 예정」', /'<span class="stop-eta-badge">⏱'\+eta\+' 도착 예정'/.test(fnOf(APP, 'retRowHtml')), true);
  ck('★ 물류·택배 「도착」 — 회사로 켬이면 회사 도착만(없으면 —)', APP.indexOf("${isLogiBiz()?(retOn()?(etaArrCo()||'—'):(logiLastEta()||'—')):(etaSummaryArr(course)||'–')}") >= 0, true);
  ck('  하원 「도착」 — 회사로 켬인데 예정 없으면 –(코스 도착으로 안 바꿈)', /if\(retOn\(\)\) return '';/.test(fnOf(APP, 'etaSummaryArr')), true);
  ck('★ 셈 기록 갈래(관리자·다른 기기)도 회사 도착 넣음', /Object\.keys\(_cr\.eta\)\.forEach\(function\(id\)\{ if\(doneOf\(id\)\) return; etaMap\[id\] = String\(_cr\.eta\[id\]\); \}\);/.test(fnOf(APP, 'etaRecalc')), true);
  ck('  버전 412(이 회차 커밋 8eacbf3 글)', /const APP_VERSION = 412;/.test(at('8eacbf3', 'index.html')) && /"version": 412/.test(at('8eacbf3', 'version.json')), true);
  ck('  문답 — 회사 = 업체 주소여도 처음부터 · 「예정 못 셈」', /회사가 업체 주소와 같아도 처음 최적화부터 나와요/.test(APP) && /예정 못 셈」 · 91-R/.test(APP), true);
}
console.log('────────────────────────────────────────');
console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
