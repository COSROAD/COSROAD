/* 코스로드99-A(v461) · 99-A2(v462) · 99-B(v463) 스텁 — 운행 장부 「오더 글 붙이기」 셈(lgParseOrder) — index.html 의 그 덩어리를 그대로 떠서 돌린다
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
  ['1톤 12 인천 → 부평', { from: '인천', to: '부평' }],   /* 99-A2: 그냥 「1톤」은 차 크기 — 무게 안 채움 */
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
  ['13:30 상차 인천 남동 하차 부평 9만', { from: '인천 남동', to: '부평', fare: 90000, memo: '13:30 상차' }],   /* 99-B: 시각은 메모에 */
  ['인천남동→부천오정12만', { from: '인천남동', to: '부천오정', fare: 120000 }],
  ['인천 부천 십이만원', { fare: 120000 }],
  ['오더번호 20261230-0012 인천→부천 11만', { from: '인천', to: '부천', fare: 110000 }],
  ['#38211 인천→김포 9만원', { from: '인천', to: '김포', fare: 90000 }],
  ['차량 80바1234 인천→부천 10만', { from: '인천', to: '부천', fare: 100000 }],
  ['<script>alert(1)</script> 인천→부천 "10만"', { from: '인천', to: '부천', fare: 100000 }],
  ['인수증 도착 후 7일 입금 / 인천→부천 / 12만', { memo: '인수증 도착 후 7일 입금', from: '인천', to: '부천', fare: 120000 }],
  ['화물: 식자재 / 무게 1톤 / 인천→부천 / 13만', { goods: '식자재', weight: '1톤', from: '인천', to: '부천', fare: 130000 }],
  ['3.5톤 인천→대전 35만', { from: '인천', to: '대전', fare: 350000 }],   /* 99-A2: 차 크기 */
  ['500kg 부천→인천 7만', { weight: '500kg', from: '부천', to: '인천', fare: 70000 }],
  ['운임 15만 인천→김포 대기료 2만', { fare: 150000, from: '인천', to: '김포' }],
  ['인천→부천 12만 / 인천→김포 9만', {}, null, [120000, 90000]],
  ['1) 인천→부천 12만\n2) 인천→김포 9만', { from: '인천', to: '부천', fare: 120000 }, null, null, 2],
  ['12만 인천 부천', { fare: 120000 }],
  ['인천 남동구 고잔동 → 경기 시흥시 정왕동 12만', { from: '인천 남동구 고잔동', to: '경기 시흥시 정왕동', fare: 120000 }],
  ['2026년 12월 31일 인천→부천 120000', { date: '2026-12-31', from: '인천', to: '부천', fare: 120000 }],
  ['운임 1.2', {}, 12000],
  ['1월 5일 오후 2시 상차', { date: '2027-01-05', memo: '14:00 상차' }],   /* 99-B */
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
    ['1톤 카고 인천 → 부천 운임 9만 착불', { from: '인천', to: '부천', fare: 90000 }],   /* 99-A2: 「1톤 카고」는 차 크기 */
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

console.log('\n④ 99-A2 — 한 오더 안 빈 줄 · 붙여 쓴 날짜 · 부가세 낱말 · 차 크기 톤');
{
  /* [글, 채울 칸(정확히), 알림 글에 들어갈 낱말(없으면 알림 0), 부가세 고르기?, 「몇 건인가요?」 n(0 = 안 물음), 건 수] */
  const A2 = [
    ['상차: 인천 남동 / 하차: 부천 오정\n\n운임 12만원', { from: '인천 남동', to: '부천 오정', fare: 120000 }, '', false, 0, 1],
    ['상차: 인천 남동\n하차: 부천 오정\n\n\n운임: 12만원\n부가세 별도', { from: '인천 남동', to: '부천 오정', fare: 120000, vat: 'add' }, '', false, 0, 1],
    ['운임 12만원\n\n인천 → 부천', { from: '인천', to: '부천', fare: 120000 }, '', false, 0, 1],
    ['인천→부천\n\n김포→일산 15만', {}, '', false, 2, 0],
    ['인천→부천 12만\n\n김포→일산', {}, '', false, 2, 0],
    ['인천→부천 12만\n\n인천→김포 9만', { from: '인천', to: '부천', fare: 120000 }, '', false, 0, 2],
    ['12만\n\n13만\n\n인천→부천', {}, '', false, 3, 0],
    ['내일상차 인천→부천 12만', { date: '2026-12-31', from: '인천', to: '부천', fare: 120000 }, '', false, 0, 1],
    ['오늘상차 내일하차 인천→부천 12만', { date: '2026-12-30', from: '인천', to: '부천', fare: 120000 }, '', false, 0, 1],
    ['익일착 인천→부천 12만', { from: '인천', to: '부천', fare: 120000 }, '내리는 날(12/31)만', false, 0, 1],
    ['내일하차 인천→부천 12만', { from: '인천', to: '부천', fare: 120000 }, '내리는 날(12/31)만', false, 0, 1],
    ['하차일 1/3 상차 인천 하차 부천 9만', { from: '인천', to: '부천', fare: 90000 }, '내리는 날(1/3)만', false, 0, 1],
    ['상차일: 12/31 하차일: 1/2 인천→부천 9만', { date: '2026-12-31', from: '인천', to: '부천', fare: 90000 }, '', false, 0, 1],
    ['모레상차 익일착 인천→부천 9만', { date: '2027-01-01', from: '인천', to: '부천', fare: 90000 }, '', false, 0, 1],
    ['오늘 내일 인천→부천 9만', { from: '인천', to: '부천', fare: 90000 }, '날짜가 여럿', false, 0, 1],
    ['오늘착불 인천→부천 5만', { from: '인천', to: '부천', fare: 50000 }, '', false, 0, 1],
    ['인천→부천 12만 부가세 미포함', { from: '인천', to: '부천', fare: 120000, vat: 'add' }, '', false, 0, 1],
    ['인천→부천 12만 VAT 불포함', { from: '인천', to: '부천', fare: 120000, vat: 'add' }, '', false, 0, 1],
    ['인천→부천 12만 부가세 포함 안 됨', { from: '인천', to: '부천', fare: 120000, vat: 'add' }, '', false, 0, 1],
    ['인천→부천 12만 VAT포함안됨', { from: '인천', to: '부천', fare: 120000, vat: 'add' }, '', false, 0, 1],
    ['인천→부천 12만 부가세는 별도', { from: '인천', to: '부천', fare: 120000, vat: 'add' }, '', false, 0, 1],
    ['인천→부천 12만 부가세포함', { from: '인천', to: '부천', fare: 120000, vat: 'inc' }, '', false, 0, 1],
    ['인천→부천 12만 부가세 10%', { from: '인천', to: '부천', fare: 120000 }, '', true, 0, 1],
    ['인천→부천 12만 VAT 문의', { from: '인천', to: '부천', fare: 120000 }, '', true, 0, 1],
    ['인천→부천 12만 유류비 미포함', { from: '인천', to: '부천', fare: 120000 }, '', false, 0, 1],
    ['5톤 카고 인천→부천 25만', { from: '인천', to: '부천', fare: 250000 }, '', false, 0, 1],
    ['1톤 차 인천→부천 9만', { from: '인천', to: '부천', fare: 90000 }, '', false, 0, 1],
    ['1톤 탑차 / 무게 500kg / 인천→부천 9만', { weight: '500kg', from: '인천', to: '부천', fare: 90000 }, '', false, 0, 1],
    ['5톤 윙 중량 3톤 인천→평택 30만', { weight: '3톤', from: '인천', to: '평택', fare: 300000 }, '', false, 0, 1],
    ['2.5톤 인천→부천 15만', { from: '인천', to: '부천', fare: 150000 }, '', false, 0, 1]
  ];
  let w3 = 0, bad3 = [];
  A2.forEach(([txt, want, noteWord, vatPick, ambN, nBlk], i) => {
    const r = E.lgParseOrder(txt, T);
    const got = {}; KEYS.forEach((k) => { if (r.f[k] != null && r.f[k] !== '') got[k] = r.f[k]; });
    const bad = Object.keys(got).filter((k) => String(got[k]) !== String(want[k]));
    const miss = Object.keys(want).filter((k) => got[k] == null);
    w3 += bad.length;
    const notes = (r.notes || []).join(' | ');
    const noteOk = noteWord ? notes.indexOf(noteWord) >= 0 : !notes;
    const vatOk = !!(r.pick && r.pick.vat) === vatPick;
    const ambOk = ambN ? (r.ambig && r.ambig.n === ambN) : !r.ambig;
    const nOk = (r.blocks || []).length === nBlk;
    if (bad.length) bad3.push(txt + ' ' + bad.map((k) => k + '=' + got[k]).join(','));
    ck((i + 1) + '. ' + JSON.stringify(txt).slice(0, 44), [bad.length ? 'X:' + bad.map((k) => k + '=' + got[k]).join(',') : 'o', miss.length ? 'miss:' + miss.join(',') : '', noteOk ? '' : 'note?' + notes, vatOk ? '' : 'vat?', ambOk ? '' : 'amb?', nOk ? '' : 'n=' + (r.blocks || []).length].join(' ').trim(), 'o');
  });
  ck('99-A2 보기 글 ' + A2.length + '개 — 틀리게 채운 칸 0', w3 + (bad3.length ? ' ' + bad3.join(' | ') : ''), '0');
  wrong += w3;
  /* 묻기 단추가 고르는 두 길 — 「한 건」은 합쳐 읽은 값 · 「n건」은 덩어리마다 */
  const r = E.lgParseOrder('인천→부천\n\n김포→일산 15만', T);
  ck('「한 건」 = 합쳐 읽음(첫 화살표 줄) · 「2건」 = 덩어리 둘', [r.ambig.one.f.from, r.ambig.one.f.to, r.ambig.one.f.fare, r.ambig.many.length, r.ambig.many[1].f.from, r.ambig.many[1].f.fare].join('|'), '인천|부천|150000|2|김포|150000');
  /* 대조 — a8eb7d7 판은 같은 글들을 틀리게 채웠다(이 묶음이 그것을 잡는다) */
  try {
    const OLD = require('child_process').execSync('git -C ' + COS_ROOT + ' show a8eb7d7:index.html', { maxBuffer: 1 << 28 }).toString().replace(/\r\n/g, '\n');
    const oa = OLD.indexOf('/* ══ ★★ 99-A('), ob = OLD.indexOf('function lgFillRoute(', oa);
    const O = new Function('fmtNum', OLD.slice(oa, ob) + '\nreturn { lgParseOrder };')((n) => String(n));
    let ow = 0; A2.forEach(([txt, want]) => { const o = O.lgParseOrder(txt, T); KEYS.forEach((k) => { if (o.f[k] != null && o.f[k] !== '' && String(o.f[k]) !== String(want[k])) ow++; }); });
    ck('[대조] a8eb7d7 판은 같은 보기 글에서 틀린 칸이 있었다', ow > 0, true);
    console.log('     (a8eb7d7 판 틀린 칸 ' + ow + ')');
  } catch (e) { ck('[대조] a8eb7d7 판 읽기', String(e.message).slice(0, 80), 'ok'); }
}

console.log('\n⑤ 99-B — 싣는 날·내리는 날 · 줄임말 · 「낼」 · 시각은 메모');
{
  /* [글, 싣는 날(date · 비우면 비움), 내리는 날(ddate · 비우면 비움), 메모(정확히 · 비우면 메모 0), 알림 낱말(없으면 알림 0)] */
  const B = [
    ['오늘 저녁 상차 내일 아침 하차 인천→부천 12만', T, '2026-12-31', '', ''],
    ['금일 18시 상차 익일 08시 하차 인천→부천 12만', T, '2026-12-31', '18:00 상차 · 08:00 하차', ''],
    ['12/31 상차 1/1 하차 인천→부천 12만', '2026-12-31', '2027-01-01', '', ''],
    ['당상익착 인천→부천 12만', T, '2026-12-31', '', ''],
    ['당상내착 인천→부천 12만', T, '2026-12-31', '', ''],
    ['당상당착 인천→부천 12만', T, T, '', ''],
    ['내일상차 익착 인천→부천 12만', '2026-12-31', '2027-01-01', '', ''],
    ['익상익착 인천→부천 12만', '2026-12-31', '2027-01-01', '', ''],
    ['익착 인천→부천 12만', '', '2026-12-31', '', '내리는 날(12/31)만'],
    ['내착 인천→부천 12만', '', '2026-12-31', '', '내리는 날(12/31)만'],
    ['당착 인천→부천 12만', '', T, '', '내리는 날(12/30)만'],
    ['낼 상차 인천→부천 12만', '2026-12-31', '', '', ''],
    ['낼상차 모레하차 인천→부천 12만', '2026-12-31', '2027-01-01', '', ''],
    ['모레상차 익일착 인천→부천 9만', '2027-01-01', '2027-01-02', '', ''],
    ['오늘 오후 6시 상차 / 내일 오전 9시 하차 / 인천→부천 12만', T, '2026-12-31', '18:00 상차 · 09:00 하차', ''],
    ['상차 18:00 하차 08:30 인천→부천 12만', '', '', '18:00 상차 · 08:30 하차', ''],
    ['13:30 상차 인천 남동 하차 부평 9만', '', '', '13:30 상차', ''],
    ['상차 인천남동 오후3시 하차 부천 오정 내일 오전 9시 12만', '2026-12-31', '', '', ''],
    ['당상모착 인천→부천 12만', T, '2027-01-01', '', ''],
    ['당상후착 인천→부천 12만', '', '', '', '모르는 줄임말'],
    ['가상나착 인천→부천 12만', '', '', '', '모르는 줄임말'],
    ['12/31 상차 12/30 하차 인천→부천', '2026-12-31', '', '', '싣는 날보다 앞'],
    ['상차일 12/31 하차일 1/1 · 18시 · 인천→부천 12만', '2026-12-31', '2027-01-01', '', ''],
    ['금일 상차 오늘착불 인천→부천 5만', T, '', '', '']
  ];
  let w5 = 0, bad5 = [];
  B.forEach(([txt, d, dd, memo, nw], i) => {
    const r = E.lgParseOrder(txt, T);
    const got = [r.f.date || '', r.f.ddate || '', r.f.memo || ''];
    const notes = (r.notes || []).join(' | ');
    const bad = []; if (got[0] && got[0] !== d) bad.push('date=' + got[0]); if (got[1] && got[1] !== dd) bad.push('ddate=' + got[1]); if (got[2] && got[2] !== memo) bad.push('memo=' + got[2]);
    w5 += bad.length; if (bad.length) bad5.push(txt + ' ' + bad.join(','));
    const miss = []; if (d && !got[0]) miss.push('date'); if (dd && !got[1]) miss.push('ddate'); if (memo && !got[2]) miss.push('memo');
    const noteOk = nw ? notes.indexOf(nw) >= 0 : !notes;
    const money = /18|08|13|30|09/.test(String(r.f.fare || '').slice(0, 2)) && !/만/.test(txt) ? 'fare?' : '';
    ck((i + 1) + '. ' + JSON.stringify(txt).slice(0, 44), [bad.length ? 'X:' + bad.join(',') : 'o', miss.length ? 'miss:' + miss.join(',') : '', noteOk ? '' : 'note?' + notes, money].join(' ').trim(), 'o');
  });
  ck('99-B 보기 글 ' + B.length + '개 — 틀리게 채운 칸 0(싣는 날·내리는 날·메모)', w5 + (bad5.length ? ' ' + bad5.join(' | ') : ''), '0');
  wrong += w5;
  ck('시각은 돈으로 안 읽음 — 「금일 18시 상차 익일 08시 하차 12만」 운임 120,000 · 「상차 18:00 하차 08:30」 운임 0', [E.lgParseOrder('금일 18시 상차 익일 08시 하차 인천→부천 12만', T).f.fare, E.lgParseOrder('상차 18:00 하차 08:30 인천→부천', T).f.fare == null].join(' '), '120000 true');
  /* 대조 — dae35a6 판은 줄임말·「낼」을 날짜로 못 읽었다 */
  try {
    const OLD = require('child_process').execSync('git -C ' + COS_ROOT + ' show dae35a6:index.html', { maxBuffer: 1 << 28 }).toString().replace(/\r\n/g, '\n');
    const oa = OLD.indexOf('/* ══ ★★ 99-A('), ob = OLD.indexOf('function lgFillRoute(', oa);
    const O = new Function('fmtNum', OLD.slice(oa, ob) + '\nreturn { lgParseOrder };')((n) => String(n));
    ck('[대조] dae35a6 — 「당상익착」 「낼 상차」 날짜 0 · 내리는 날 칸 없음', [O.lgParseOrder('당상익착 인천→부천 12만', T).f.date == null, O.lgParseOrder('낼 상차 인천→부천 12만', T).f.date == null, O.lgParseOrder('12/31 상차 1/1 하차', T).f.ddate == null].join(' '), 'true true true');
  } catch (e) { ck('[대조] dae35a6 판 읽기', String(e.message).slice(0, 80), 'ok'); }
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
