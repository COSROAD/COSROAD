/* 코스로드97-C 나(v459) 스텁 — 이용약관 제5조의2(개인화물·용달 무료 이용) · 2027-01-16 시행 · 공고 2026-12-30
   ① terms.html — 초안(결과_97B 약관 초안)대로 제5조 1·2항 덧붙임 · 제5조의2 일곱 항 · 제11조 6항 · 부칙 4 · 맨 아래 공고줄 · 다른 줄 0
   ② 공고 trm0116 — 앱·홈 바이트 같음 · 「(개인화물·용달은 예외)」 · 「6개월 무료로 시작할 수 있어요(제5조의2 · 1월 16일부터 …)」 · until 그대로 01-16
   ③ 홈 무료 글 — data-from 2027-01-16 · 한국 시각 01-15 23:59 숨김 · 01-16 00:00 보임 · data-on="1" 이면 그 전에도 보임
   ④ 공고일 7일 — 공고 2026-12-30 → 시행 2027-01-16 = 17일(≥ 7)
   ★ 기록 묶음 — 옛 쪽 97-C 가(v458) · 새 쪽 작업트리(커밋 뒤 thisRef(459)) */
const fs = require('fs');
const cp = require('child_process');
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const LF = (s) => String(s).replace(/\r\n/g, '\n');
const OLD_REF = process.env.COS_TERMS97C_OLD || require('./thisref.js').thisRef(458) || '';
const NEW_REF = process.env.COS_TERMS97C_NEW || require('./thisref.js').thisRef(459) || '';
const at = (ref, p) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + p, { maxBuffer: 64 << 20 }).toString());
const now = (p) => (NEW_REF && NEW_REF !== 'worktree') ? at(NEW_REF, p) : LF(fs.readFileSync(COS_ROOT + '/' + p, 'utf8'));
const T = now('terms.html'), T0 = at(OLD_REF, 'terms.html'), APP = now('index.html'), HOME = now('home.html');

console.log('\n① terms.html');
ck('제5조 1항 끝 — 무료 이용 대상은 사업자 확인으로 승인 없이 성립', /승인 전에는 서비스 이용이 제한됩니다\. 다만 제5조의2에 따른 무료 이용 대상은 국세청 사업자 확인이 끝나면 회사의 승인 없이 이용 계약이 성립합니다\./.test(T), true);
ck('제5조 2항 · 제11조 6항 — 「(제5조의2의 무료 이용은 예외)」 두 곳', (T.match(/\(제5조의2의 무료 이용은 예외\)/g) || []).length, 2);
const sec = (T.split('<h2 id="cargo-free">제5조의2 (개인화물·용달 무료 이용)</h2>')[1] || '').split('</p>')[0];
ck('제5조의2 — 일곱 항(대상·기간 6개월·사업자마다 한 번·하루 한도·자동 결제 없음·끝난 뒤 보기만·혜택 그만둠)', [/^\n<p>1\. 대상/.test(sec), /6개월<\/b>/.test(sec), /사업자등록번호마다 한 번/.test(sec), /하루 5회.*하루 10건/.test(sec), /자동 결제는 없습니다/.test(sec), /보기만<\/b>/.test(sec), /7\. 회사는 이 혜택을/.test(sec)].join(''), 'truetruetruetruetruetruetrue');
ck('부칙 4 — 2027년 1월 16일 시행 · 공고일 2026년 12월 30일 · 7일 전', /4\. 제5조의2\(개인화물·용달 무료 이용\)[^<]*<b>2027년 1월 16일<\/b>부터 시행합니다\. \(공고일 2026년 12월 30일 · 이용자에게 불리하지 않은 혜택 추가라 제3조 2항에 따라 7일 전 공고\)/.test(T), true);
ck('맨 아래 공고줄', /제5조의2 덧붙임 공고일: 2026년 12월 30일 \/ 시행일: 2027년 1월 16일<br>/.test(T), true);
ck('「평생 무료」·금액 글 0', /평생|\d+,\d{3}원/.test(sec), false);
{ const a = T0.split('\n'), b = T.split('\n'); const rem = a.filter((l) => b.indexOf(l) < 0), add = b.filter((l) => a.indexOf(l) < 0);
  ck('다른 줄 0 — 뺀 줄 4(5조 1·2항 · 11조 6항 · 부칙 3) · 더한 줄 14', rem.length + '/' + add.length, '4/14'); }

console.log('\n② 공고 trm0116');
const ln = (src) => (src.split('\n').find((l) => l.indexOf("{ id:'trm0116'") >= 0) || '').trim();
ck('앱 = 홈(바이트)', ln(APP) !== '' && ln(APP) === ln(HOME), true);
ck('「무료 체험(30일)을 없애고(개인화물·용달은 예외)」', /무료 체험\(30일\)을 없애고\(개인화물·용달은 예외\),/.test(ln(APP)), true);
ck('「개인화물·용달은 6개월 무료로 시작할 수 있어요(제5조의2 · 1월 16일부터 …)」', /<b>개인화물·용달은 6개월 무료로 시작할 수 있어요<\/b>\(제5조의2 · 1월 16일부터 · 사업자마다 한 번 · 자동 결제 없음\)\./.test(ln(APP)), true);
ck('until 01-16 · 제목 그대로', /until:'2027-01-16'/.test(ln(APP)) && /\[이용약관 변경 안내\] 2027년 1월 16일 시행 \(공고 2026년 12월 17일\)/.test(ln(APP)), true);

console.log('\n③ 홈 무료 글 — 날짜로 저절로');
{
  const tag = (HOME.match(/<p id="home-cargo-free"[^>]*>/) || [''])[0];
  const scr = (HOME.match(/<script>\(function\(\)\{ var e=document\.getElementById\("home-cargo-free"\);[\s\S]*?<\/script>/) || [''])[0].replace(/^<script>|<\/script>$/g, '');
  const run = (ms, dataOn) => { const e = { hidden: true, getAttribute: (k) => (k === 'data-on' ? dataOn : (k === 'data-from' ? (tag.match(/data-from="([^"]*)"/) || [])[1] : null)) };
    const RealDate = Date; const FD = function (x) { return new RealDate(x === undefined ? ms : x); }; FD.now = () => ms;
    new Function('document', 'Date', scr)({ getElementById: () => e }, FD); return e.hidden ? '숨김' : '보임'; };
  const KST = (y, m, d, hh, mm) => Date.UTC(y, m - 1, d, hh, mm) - 9 * 3600e3;
  ck('칸 — data-on 빈 값 · data-from 2027-01-16 · hidden', /data-on="" data-from="2027-01-16" hidden/.test(tag), true);
  ck('01-15 23:59 KST 숨김 · 01-16 00:00 KST 보임', [run(KST(2027, 1, 15, 23, 59), ''), run(KST(2027, 1, 16, 0, 0), '')].join(' '), '숨김 보임');
  ck('data-on="1" 이면 그 전에도 보임 · 오늘(12-30) 숨김', [run(KST(2026, 12, 30, 12, 0), '1'), run(KST(2026, 12, 30, 12, 0), '')].join(' '), '보임 숨김');
}

console.log('\n④ 공고 기간');
{ const days = Math.round((Date.UTC(2027, 0, 16) - Date.UTC(2026, 11, 30)) / 86400e3);
  ck('공고 12-30 → 시행 01-16 = ' + days + '일(제3조 2항 7일 이상) · 올리는 날이 01-08 을 넘으면 멈출 것', days >= 7, true); }
console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
