/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
import fs from 'fs';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-F2 — 서버 체험 일수 기본 30 → 0 (스텁 · 실서버 0 · 발송 0)
   ① lib/price.js 기본 0 · 저장된 값(30·14)은 그대로 이김 ② 안내 글(신청자 문자·승인 대기·만료 안내 한 벌) 0 이면 「체험」 말 0 · 앱 priceNoticeLines 와 같은 글
   ③ admin-account 승인 — 체험 일수가 비어 오면 0(전 30) · 넣으면 그 값 */
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 90) + (ok ? '' : '   (기대 ' + want + ')')); };
const LF = (x) => String(x).split(String.fromCharCode(13) + String.fromCharCode(10)).join(String.fromCharCode(10));
const P = await import(pathToFileURL(COS_ROOT + '/lib/price.js').href);
console.log('════ ① 기본값');
ck('★ PRICE_DEFAULT.trialDays = 0', P.PRICE_DEFAULT.trialDays, 0);
ck('  저장 값이 이긴다 — 30 · 14 · 0', [P.trialDaysOf({ trialDays: 30 }), P.trialDaysOf({ trialDays: '14' }), P.trialDaysOf({ trialDays: 0 })].join(','), '30,14,0');
ck('  비었거나 엉뚱하면 기본 0', [P.trialDaysOf({}), P.trialDaysOf({ trialDays: '' }), P.trialDaysOf({ trialDays: 'abc' })].join(','), '0,0,0');
console.log('════ ② 안내 글');
const t0 = P.priceNotice({});
ck('★ 기본(0) — 「체험」 말 0 · 「바로 이용 기간 시작(자동 결제 없음)」', !/체험/.test(t0) && /입금 확인 후 승인 → 바로 이용 기간 시작\(자동 결제 없음\)/.test(t0), true);
ck('  저장 값 30 이면 종전 글 「30일 체험 뒤 계약 기간 시작」', /30일 체험 뒤 계약 기간 시작/.test(P.priceNotice({ trialDays: 30 })), true);
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
ck('  앱 priceNoticeLines 0 일 때 글과 같은 문장', APP.indexOf("'입금 확인 후 승인 → 바로 이용 기간 시작(자동 결제 없음)'") > 0, true);
const SU = LF(fs.readFileSync(COS_ROOT + '/api/signup.js', 'utf8'));
ck('  신청자 문자는 priceNotice 한 벌(코드에 일수 0)', /import \{ priceNotice \} from '\.\.\/lib\/price\.js'/.test(SU) && !/30일 체험/.test(SU), true);
console.log('════ ③ 승인 창구');
const AA = LF(fs.readFileSync(COS_ROOT + '/api/admin-account.js', 'utf8'));
ck('★ 비어 오면 0(전 30) · 넣으면 그 값 · 0~365 검사 그대로', /\? 0 : Number\(b\.trialDays\);/.test(AA) && !/\? 30 : Number\(b\.trialDays\)/.test(AA) && /trialDays < 0 \|\| trialDays > 365/.test(AA), true);
ck('  0 이면 plan 표시 paid(종전 식 그대로)', /plan: trialDays > 0 \? 'trial' : 'paid'/.test(AA), true);
console.log((fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
