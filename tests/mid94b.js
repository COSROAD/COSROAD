/* 코스로드94-B(v447) 서버 스텁 — 자정 넘긴 퇴근은 어제 퇴근으로 (api/driver-auth.js punchPick 한 벌)
   가짜 firebase-admin(drvenv) · 실제 쓰기 0 · 문자 0 · 운영 api 0 · 시계는 S.now 로 KST 를 쥔다
   ⓞ 옛 판(1e42ae9 · v445 — 94-D 커밋과 api 같음) 같은 장면: 자정 넘어 「퇴근」 = 새 날 출근 · 다음 날 「출근」 = 퇴근 (재현)
   ① 기사 폰 checkout — 2027-01-01 00:30 (어제 2026-12-31 08:51 출근) → 어제 퇴근 · date 2026-12-31 · prev · 두 번 누름 → noin(쓰기 0)
      · 16시간 넘음 → noin · 오늘 출근 있음 → 종전 퇴근 · 자동 퇴근(outAuto) 뒤 진짜 퇴근 → out 바뀜 · outAuto 지움
   ② checkin — 오늘 출근 있으면 already(그 시각 · 쓰기 0) · 퇴근을 적지 않는다 · 어제 열린 출근이 있어도 오늘 출근
   ③ PIN 판(pinCheckin · action 없음) — 어제 14:00 출근 · 04:59 → 어제 퇴근 · 05:01 → 오늘 출근(종전) · 밤샘 기본(22:00~06:00) 06:30 → 어제 퇴근
   ④ 동승 도우미(직원) — 원본 staffAtt 어제 칸 + 사본 drivers/hlp_… att(date 어제) 같은 트랜잭션 · 직원 판 밤샘
   ⑤ 출석 기기(물류) — 응답 date·prev */
const E0 = require('./drvenv.js');
const { SRC, makeState, call } = E0;
const cp = require('child_process');
const crypto = require('crypto');
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
const OLD_REF = process.env.COS_MID94B_OLD || require('./thisref.js').thisRef(445) || '1e42ae9';
const OLD_DRV = cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD_REF + ':api/driver-auth.js', { maxBuffer: 1 << 26 }).toString().replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const SECRET = 'SEKRIT-TEST';
const sha = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const ORG = 'logistics_owner1', OWNER = 'OWNER1';
const KST = (y, mo, d, h, mi) => Date.UTC(y, mo - 1, d, h - 9, mi, 0);
function base(now) {
  const S = makeState();
  S.now = now;
  S.tokens = {
    ownerTok: { uid: OWNER, firebase: { sign_in_provider: 'password' } },
    drvTok: { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } },
    hlpTok: { uid: 'hlp_' + ORG + '_st1', helper: true, org: ORG, staffId: 'st1', firebase: { sign_in_provider: 'custom' } },
    kskTok: { uid: 'ksk_' + ORG, kiosk: true, org: ORG, firebase: { sign_in_provider: 'custom' } }
  };
  Object.assign(S.docs, {
    ['users/' + OWNER]: { orgId: ORG, approved: true, withdrawn: false, paidUntil: now + 30 * 86400000, plan: 'paid', bizType: 'logistics' },
    ['driverPins/' + ORG + '_car1']: { org: ORG, carId: 'car1', pinHash: sha('1234|' + ORG + '|' + SECRET), updatedAt: 1 },
    ['staffPins/' + ORG + '_st1']: { org: ORG, staffId: 'st1', pinHash: sha('5678|' + ORG + '|' + SECRET), updatedAt: 1 }
  });
  return S;
}
const putAtt = (S, att) => { S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify({ ride: {}, rideOff: {}, carlog: { records: [], plans: {} }, delivDone: {}, dropDone: {}, att: att }) }; };
const attOf = (S) => { const d = S.docs['orgs/' + ORG + '/carState/car1']; return d ? JSON.parse(d.value).att : {}; };
const sattOf = (S) => { const d = S.docs['orgs/' + ORG + '/data/staffAtt']; return d ? JSON.parse(d.value) : {}; };
const J = (x) => JSON.stringify(x === undefined ? null : x);
const drv = (S, body, tok, src) => call(src || SRC.drv, S, body, tok, '1.2.3.4');
(async () => {
  console.log('════ ⓞ 옛 판(' + OLD_REF + ') — 같은 장면 재현');
  {
    const S = base(KST(2027, 1, 1, 0, 30)); putAtt(S, { '2026-12-31': { in: '08:51' } });
    const r = await drv(S, { action: 'checkout' }, 'drvTok', OLD_DRV);
    ck('  (재현) 옛 판 2027-01-01 00:30 「퇴근」 → 새 날 출근', r.body.kind + ' · ' + J(attOf(S)['2027-01-01']) + ' · 12-31 ' + J(attOf(S)['2026-12-31']), 'in · {"in":"00:30"} · 12-31 {"in":"08:51"}');
  }
  console.log('\n════ ① 기사 폰 「퇴근」(checkout)');
  {
    const S = base(KST(2027, 1, 1, 0, 30)); putAtt(S, { '2026-12-31': { in: '08:51' } });
    const r = await drv(S, { action: 'checkout' }, 'drvTok');
    ck('★ 2027-01-01 00:30 → 어제(12-31) 퇴근 · date · prev', [r.code, r.body.kind, r.body.time, r.body.date, r.body.prev].join(' '), '200 out 00:30 2026-12-31 true');
    ck('★   12-31 = {in 08:51, out 00:30} · 01-01 기록 없음', J(attOf(S)['2026-12-31']) + ' · ' + J(attOf(S)['2027-01-01']), '{"in":"08:51","out":"00:30"} · null');
    const w0 = Object.keys(S.docs).length;
    S.now = KST(2027, 1, 1, 0, 31);
    const r2 = await drv(S, { action: 'checkout' }, 'drvTok');
    ck('★ 두 번 누름 → 409 noin · 문서 그대로', [r2.code, r2.body.why, Object.keys(S.docs).length - w0 <= 1, J(attOf(S)['2026-12-31'])].join(' '), '409 noin true {"in":"08:51","out":"00:30"}');
    S.now = KST(2027, 1, 1, 8, 50);
    const r3 = await drv(S, { action: 'checkin' }, 'drvTok');
    ck('★ 그날 08:50 「출근」 → 오늘 출근(퇴근 아님)', r3.body.kind + ' ' + r3.body.date + ' ' + J(attOf(S)['2027-01-01']), 'in 2027-01-01 {"in":"08:50"}');
  }
  for (const [lab, h, m, want] of [['00:51(16시간 = 08:51 + 16h)', 0, 51, 'out'], ['00:52(16시간 1분)', 0, 52, 'noin'], ['04:59', 4, 59, 'noin'], ['05:01', 5, 1, 'noin']]) {
    const S = base(KST(2026, 12, 28, h, m)); putAtt(S, { '2026-12-27': { in: '08:51' } });
    const r = await drv(S, { action: 'checkout' }, 'drvTok');
    ck('★ 어제 08:51 출근 → ' + lab + ' 「퇴근」', (r.body.kind || r.body.why) + (want === 'noin' ? ' · 12-28 ' + J(attOf(S)['2026-12-28']) : ''), want === 'noin' ? 'noin · 12-28 null' : 'out');
  }
  {
    const S = base(KST(2026, 12, 28, 18, 5)); putAtt(S, { '2026-12-28': { in: '08:50' }, '2026-12-27': { in: '08:51' } });
    const r = await drv(S, { action: 'checkout' }, 'drvTok');
    ck('★ 오늘 출근 있음 → 오늘 퇴근(종전) · 어제 그대로', r.body.kind + ' ' + r.body.date + ' ' + J(attOf(S)['2026-12-27']), 'out 2026-12-28 {"in":"08:51"}');
  }
  {
    const S = base(KST(2026, 12, 28, 0, 40)); putAtt(S, { '2026-12-27': { in: '09:10', out: '18:00', outAuto: true } });
    const r = await drv(S, { action: 'checkout' }, 'drvTok');
    ck('★ 자동 퇴근 뒤 진짜 퇴근 → out 00:40 · outAuto 지움', r.body.kind + ' ' + J(attOf(S)['2026-12-27']), 'out {"in":"09:10","out":"00:40"}');
    const S2 = base(KST(2026, 12, 28, 0, 40)); putAtt(S2, { '2026-12-27': { in: '09:10', out: '23:50' } });
    const r2 = await drv(S2, { action: 'checkout' }, 'drvTok');
    ck('★ 어제 진짜 퇴근이 있으면 → noin(어제 퇴근을 바꾸지 않음)', (r2.body.why) + ' ' + J(attOf(S2)['2026-12-27']), 'noin {"in":"09:10","out":"23:50"}');
  }
  console.log('\n════ ② 기사 폰 「출근」(checkin)');
  {
    const S = base(KST(2026, 12, 28, 9, 0)); putAtt(S, { '2026-12-28': { in: '08:50' } });
    const r = await drv(S, { action: 'checkin' }, 'drvTok');
    ck('★ 오늘 출근 있음 → already(그 시각) · 퇴근 안 적음', r.body.kind + ' ' + r.body.time + ' ' + J(attOf(S)['2026-12-28']), 'already 08:50 {"in":"08:50"}');
    const S2 = base(KST(2026, 12, 28, 0, 20)); putAtt(S2, { '2026-12-27': { in: '15:00' } });
    const r2 = await drv(S2, { action: 'checkin' }, 'drvTok');
    ck('★ 어제 열린 출근이 있어도 「출근」 = 오늘 출근', r2.body.kind + ' ' + r2.body.date + ' · 어제 ' + J(attOf(S2)['2026-12-27']), 'in 2026-12-28 · 어제 {"in":"15:00"}');
  }
  console.log('\n════ ③ 관리자 PIN 판(pinCheckin · action 없음)');
  for (const [lab, h, m, want, wantDate] of [['04:59', 4, 59, 'out', '2026-12-27'], ['05:01', 5, 1, 'in', '2026-12-28']]) {
    const S = base(KST(2026, 12, 28, h, m)); putAtt(S, { '2026-12-27': { in: '14:00' } });
    const r = await drv(S, { action: 'pinCheckin', org: ORG, pin: '1234' }, 'ownerTok');
    ck('★ 어제 14:00 출근 · 판 ' + lab, [r.body.kind, r.body.date, !!r.body.prev].join(' '), want + ' ' + wantDate + ' ' + (want === 'out'));
  }
  {
    const S = base(KST(2026, 12, 28, 6, 30)); putAtt(S, { '2026-12-27': { in: '22:10' } });
    S.docs['orgs/' + ORG + '/data/driverPay'] = { value: JSON.stringify({ car1: { baseIn: '22:00', baseOut: '06:00' } }) };
    const r = await drv(S, { action: 'pinCheckin', org: ORG, pin: '1234' }, 'ownerTok');
    ck('★ 밤샘 기본(22:00~06:00) · 06:30 판 → 어제 퇴근', r.body.kind + ' ' + r.body.date + ' ' + J(attOf(S)['2026-12-27']), 'out 2026-12-27 {"in":"22:10","out":"06:30"}');
    const S2 = base(KST(2026, 12, 28, 6, 30)); putAtt(S2, { '2026-12-27': { in: '22:10' } });
    const r2 = await drv(S2, { action: 'pinCheckin', org: ORG, pin: '1234' }, 'ownerTok');
    ck('★ 밤샘 아님 · 06:30 판 → 오늘 출근(종전)', r2.body.kind + ' ' + r2.body.date, 'in 2026-12-28');
    const S3 = base(KST(2026, 12, 28, 18, 0)); putAtt(S3, { '2026-12-28': { in: '08:00' } });
    const r3 = await drv(S3, { action: 'pinCheckin', org: ORG, pin: '1234' }, 'ownerTok');
    const r4 = await drv(S3, { action: 'pinCheckin', org: ORG, pin: '1234' }, 'ownerTok');
    ck('★ 같은 날 판 두 번 — 퇴근 → done(종전)', r3.body.kind + ' ' + r4.body.kind, 'out done');
  }
  console.log('\n════ ④ 동승 도우미 · 직원 판');
  {
    const S = base(KST(2027, 1, 1, 0, 30));
    S.docs['orgs/' + ORG + '/data/staffAtt'] = { value: JSON.stringify({ 'st1_2026-12-31': { in: '17:00' } }) };
    const r = await drv(S, { action: 'checkout' }, 'hlpTok');
    const cp2 = (S.docs['orgs/' + ORG + '/drivers/hlp_' + ORG + '_st1'] || {}).att;
    ck('★ 도우미 01-01 00:30 퇴근 → 원본 st1_2026-12-31 · 사본 date 12-31 (같은 트랜잭션)', [r.body.kind, r.body.date, r.body.staffId, J(sattOf(S)['st1_2026-12-31']), J(cp2)].join(' '),
      'out 2026-12-31 st1 {"in":"17:00","out":"00:30"} {"date":"2026-12-31","in":"17:00","out":"00:30"}');
    const S2 = base(KST(2026, 12, 28, 6, 20));
    S2.docs['orgs/' + ORG + '/data/staffAtt'] = { value: JSON.stringify({ 'st1_2026-12-27': { in: '22:05' } }) };
    S2.docs['orgs/' + ORG + '/data/staff'] = { value: JSON.stringify([{ id: 'st1', name: '김직원', baseIn: '22:00', baseOut: '06:00' }]) };
    const r2 = await drv(S2, { action: 'pinCheckin', org: ORG, pin: '5678' }, 'ownerTok');
    ck('★ 직원 판 · 밤샘 기본 06:20 → 어제 퇴근(punch·date·prev)', [r2.body.kind, r2.body.punch, r2.body.date, r2.body.prev].join(' '), 'staff out 2026-12-27 true');
  }
  console.log('\n════ ⑤ 출석 기기(물류) — 응답 date · prev');
  {
    const S = base(KST(2026, 12, 28, 2, 0)); putAtt(S, { '2026-12-27': { in: '15:00' } });
    const r = await drv(S, { action: 'kioskCheckin', pin: '1234' }, 'kskTok');
    ck('★ 기기 02:00 기사 PIN → 어제 퇴근', [r.code, r.body.kind, r.body.date, r.body.prev].join(' '), '200 out 2026-12-27 true');
  }
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패');
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
