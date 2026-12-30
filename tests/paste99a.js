/* 코스로드99-A(v461) 스텁 — 운행 장부 「오더 글 붙이기」 셈(lgParseOrder) — index.html 의 그 덩어리를 그대로 떠서 돌린다
   ★ 기준: **틀리게 채운 것 0** — 표에 없는 칸이 채워지면 「틀리게 채움」으로 센다 · 비운 것은 있어도 됨(표의 「비움」)
   ★ 보기 글은 모두 만든 것(사람 이름·번호는 가짜) · 실제 콜 앱 모양이라고 하지 않는다 · 오늘 = 2026-12-30 */
const fs = require('fs');
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
const SRC = fs.readFileSync(COS_ROOT + '/index.html', 'utf8').replace(/\r\n/g, '\n');
const a = SRC.indexOf('/* ══ ★★ 99-A('), b = SRC.indexOf('function lgFillRoute(', a);
const MOD = SRC.slice(a, b);
const E = new Function('fmtNum', MOD + '\nreturn { lgParseOrder, lgKorNum, lgPlaceClean };')((n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','));
const T = '2026-12-30';
let pass = 0, fail = 0, wrong = 0, filled = 0, blank = 0, asked = 0, picked = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(56) + String(got).slice(0, 120) + (ok ? '' : '   (기대 ' + want + ')')); };
const KEYS = ['date', 'fare', 'from', 'to', 'goods', 'weight', 'fee', 'vat', 'memo'];
/* [글, 채울 칸(정확히), 물음 운임 값, 고를 운임 값들, 건 수] */
const CASES = [
  ['인천 남동 → 부천 오정 12만', { from: '인천 남동', to: '부천 오정', fare: 120000 }],
  ['상차: 인천 서구 가좌동 / 하차: 시흥 정왕동 / 운임 150,000원', { from: '인천 서구 가좌동', to: '시흥 정왕동', fare: 150000 }],
  ['상)인천 남동공단 하)부천 오정동 12만5천', { from: '인천 남동공단', to: '부천 오정동', fare: 125000 }],
  ['운임 15 인천→김포', { from: '인천', to: '김포' }, 150000],
  ['12.5만 인천 남동→안산 단원', { from: '인천 남동', to: '안산 단원', fare: 125000 }],
  ['1톤 12 인천 → 부평', { weight: '1톤', from: '인천', to: '부평' }],
  ['010-1234-5678 김기사\n인천→부천 120,000원', { from: '인천', to: '부천', fare: 120000 }],
  ['김기사 인천→부천 120,000원', { from: '인천', to: '부천', fare: 120000 }],
  ['오늘 인천 서구 → 김포 대곶 15만 부가세 별도', { date: T, from: '인천 서구', to: '김포 대곶', fare: 150000, vat: 'add' }],
  ['내일 상차 평택항 하차 오산 세교 13만원 VAT포함', { date: '2026-12-31', from: '평택항', to: '오산 세교', fare: 130000, vat: 'inc' }],
  ['12/31 남동공단→송도 8만 면세', { date: '2026-12-31', from: '남동공단', to: '송도', fare: 80000, vat: 'free' }],
  ['1월 3일 인천항→평택 22만 파렛트 4', { date: '2027-01-03', from: '인천항', to: '평택', fare: 220000, weight: '파렛트 4' }],
  ['운임 120,000 수수료 12,000 인천→부천', { fare: 120000, fee: 12000, from: '인천', to: '부천' }],
  ['120,000 / 150,000 인천→부천', { from: '인천', to: '부천' }, null, [120000, 150000]],
  ['왕복 인천→부천 20만', { memo: '왕복', from: '인천', to: '부천', fare: 200000 }],
  ['상차 인천 남동 / 하차1 부천 오정 / 하차2 시흥 정왕 / 25만', { from: '인천 남동', to: '부천 오정 · 시흥 정왕', fare: 250000 }],
  ['13:30 상차 인천 남동 하차 부평 9만', { from: '인천 남동', to: '부평', fare: 90000 }],
  ['인천남동→부천오정12만', { from: '인천남동', to: '부천오정', fare: 120000 }],
  ['인천 부천 십이만원', { fare: 120000 }],
  ['오더번호 20261230-0012 인천→부천 11만', { from: '인천', to: '부천', fare: 110000 }],
  ['#38211 인천→김포 9만원', { from: '인천', to: '김포', fare: 90000 }],
  ['차량 80바1234 인천→부천 10만', { from: '인천', to: '부천', fare: 100000 }],
  ['<script>alert(1)</script> 인천→부천 "10만"', { from: '인천', to: '부천', fare: 100000 }],
  ['인수증 도착 후 7일 입금 / 인천→부천 / 12만', { memo: '인수증 도착 후 7일 입금', from: '인천', to: '부천', fare: 120000 }],
  ['화물: 식자재 / 무게 1톤 / 인천→부천 / 13만', { goods: '식자재', weight: '1톤', from: '인천', to: '부천', fare: 130000 }],
  ['3.5톤 인천→대전 35만', { weight: '3.5톤', from: '인천', to: '대전', fare: 350000 }],
  ['500kg 부천→인천 7만', { weight: '500kg', from: '부천', to: '인천', fare: 70000 }],
  ['운임 15만 인천→김포 대기료 2만', { fare: 150000, from: '인천', to: '김포' }],
  ['인천→부천 12만 / 인천→김포 9만', {}, null, [120000, 90000]],
  ['1) 인천→부천 12만\n2) 인천→김포 9만', { from: '인천', to: '부천', fare: 120000 }, null, null, 2],
  ['인천→부천\n\n김포→일산 15만', { from: '인천', to: '부천' }, null, null, 2],
  ['12만 인천 부천', { fare: 120000 }],
  ['인천 남동구 고잔동 → 경기 시흥시 정왕동 12만', { from: '인천 남동구 고잔동', to: '경기 시흥시 정왕동', fare: 120000 }],
  ['2026년 12월 31일 인천→부천 120000', { date: '2026-12-31', from: '인천', to: '부천', fare: 120000 }],
  ['운임 1.2', {}, 12000],
  ['1월 5일 오후 2시 상차', { date: '2027-01-05' }],
  ['인천→부천 12만 010 1234 5678', { from: '인천', to: '부천', fare: 120000 }],
  ['인천→부천 운임 12', { from: '인천', to: '부천' }, 120000],
  ['상차 인천\n하차 부천\n운임 12만\n연락처 010-9999-0000\n담당 홍길동', { from: '인천', to: '부천', fare: 120000 }],
  ['인천 부천 12만 13만', {}, null, [120000, 130000]],
  ['익월 말 입금 · 인천→부천 14만', { memo: '익월 말 입금', from: '인천', to: '부천', fare: 140000 }]
];
console.log('\n① 보기 글 ' + CASES.length + '개');
const rows = [];
CASES.forEach(([txt, want, askV, pickV, nBlocks], i) => {
  const r = E.lgParseOrder(txt, T);
  const got = {}; KEYS.forEach((k) => { if (r.f[k] != null && r.f[k] !== '') got[k] = r.f[k]; });
  const bad = Object.keys(got).filter((k) => String(got[k]) !== String(want[k]));
  const miss = Object.keys(want).filter((k) => got[k] == null);
  wrong += bad.length; filled += Object.keys(got).length - bad.length; blank += miss.length;
  const askOk = askV == null ? !(r.ask || []).length : (r.ask || []).some((x) => x.v === askV);
  const pickOk = pickV == null ? !(r.pick && r.pick.fare) : JSON.stringify((r.pick && r.pick.fare) || []) === JSON.stringify(pickV);
  const nOk = (r.blocks || []).length === (nBlocks || 1);
  if (askV != null && askOk) asked++; if (pickV && pickOk) picked++;
  const line = (i + 1) + '. ' + JSON.stringify(txt).slice(0, 44);
  ck(line, [bad.length ? 'X:' + bad.map((k) => k + '=' + got[k]).join(',') : 'o', miss.length ? 'miss:' + miss.join(',') : '', askOk ? '' : 'ask?', pickOk ? '' : 'pick?', nOk ? '' : 'n=' + (r.blocks || []).length].join(' ').trim(), 'o');
  rows.push([i + 1, txt.replace(/\n/g, ' ⏎ ').slice(0, 40), Object.keys(got).map((k) => k + '=' + got[k]).join(' · ') || '(비움)', askV ? '물음 ' + askV : (pickV ? '고르기 ' + pickV.join('/') : '')]);
});
ck('★ 틀리게 채운 칸 0', wrong, 0);
console.log('     (맞게 채운 칸 ' + filled + ' · 비운 칸 ' + blank + ' · 물음 ' + asked + ' · 고르기 ' + picked + ')');

console.log('\n③ 헷갈리는 글 — 비워도 되고 틀리게만 안 채우면 됨');
{
  const HARD = [
    ['홍길동 인천→부천 12만', { from: '인천', to: '부천', fare: 120000 }],
    ['[급] 인천 남동→부천 12만 현불', { from: '인천 남동', to: '부천', fare: 120000 }],
    ['인천에서 부천으로 12만', { fare: 120000 }],
    ['부천 하차 인천 상차 12만', { fare: 120000 }],
    ['인천→부천 12만원 (부가세 별도) 수작업 3만', { vat: 'add', from: '인천', to: '부천', fare: 120000 }],
    ['운임: 12만 / 대기 1시간', { fare: 120000 }],
    ['상차 인천남동 오후3시 하차 부천 오정 내일 오전 9시 12만', { date: '2026-12-31', from: '인천남동', to: '부천 오정', fare: 120000 }],
    ['배차 완료 인천 부천 120000원 010-1111-2222', { fare: 120000 }],
    ['하차: 시흥시 정왕동 1234-5 상차: 인천', { from: '인천', to: '시흥시 정왕동' }],
    ['1톤 카고 인천 → 부천 운임 9만 착불', { weight: '1톤', from: '인천', to: '부천', fare: 90000 }],
    ['"인천"→"부천" 12만 \'x\'', { from: '인천', to: '부천', fare: 120000 }],
    ['결제 30일 후 입금 인천→부천 12만', { from: '인천', to: '부천', fare: 120000, memo: '30일 후 입금' }],
    ['오더번호 A-20261230 상차 인천 하차 부천 8만', { from: '인천', to: '부천', fare: 80000 }],
    ['인천 상차 부천 하차', {}],
    ['김민수 010-2222-3333 / 인천 서구 → 고양 일산 / 18만 / 부가세 포함', { from: '인천 서구', to: '고양 일산', fare: 180000, vat: 'inc' }],
    ['오더 20261230123 인천→부천 9000', { from: '인천', to: '부천' }],
    ['이씨 아저씨 인천 → 부천', { from: '인천', to: '부천' }],
    ['운송비 9,000원 인천 → 부천', { fare: 9000, from: '인천', to: '부천' }]
  ];
  let w2 = 0; const bads = [];
  HARD.forEach(([txt, want]) => {
    const r = E.lgParseOrder(txt, T);
    KEYS.forEach((k) => { if (r.f[k] != null && r.f[k] !== '' && String(r.f[k]) !== String(want[k])) { w2++; bads.push(txt + ' ' + k + '=' + r.f[k]); } });
  });
  ck('헷갈리는 글 ' + HARD.length + '개 — 틀리게 채운 칸 0', w2 + (bads.length ? ' ' + bads.join(' | ') : ''), '0');
  wrong += w2;
}

console.log('\n② 경계');
{
  const big = ('가나다 라마바 ' + '0'.repeat(3) + ' ').repeat(1000) + '인천→부천 12만';
  const t0 = Date.now(); const r = E.lgParseOrder(big, T); const ms = Date.now() - t0;
  ck('아주 긴 글(1만 자 넘음) — 2만 자에서 자름 · 0.5초 안 · 틀린 칸 0', [big.length > 10000, ms < 500, Object.keys(r.f).length === 0 || r.f.fare === 120000].join(' '), 'true true true');
  ck('한글 숫자 — 십이만오천 · 오만 · 백오십만', [E.lgKorNum('십이만오천'), E.lgKorNum('오만'), E.lgKorNum('백오십만')].join(','), '125000,50000,1500000');
  ck('빈 글 · 공백 · 기호만 → 칸 0', [E.lgParseOrder('', T), E.lgParseOrder('   \n\n', T), E.lgParseOrder('!!!@@@', T)].map((r) => Object.keys(r.f).length).join(','), '0,0,0');
  const r2 = E.lgParseOrder('전화 010-1111-2222 왕복 인수증 후 7일 입금', T);
  ck('메모에 전화번호 0', /010|1111|2222/.test(r2.f.memo || ''), false);
}
console.log('\n결과 표(앞 10줄)');
rows.slice(0, 10).forEach((r) => console.log('   ' + r.join(' | ')));
console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
