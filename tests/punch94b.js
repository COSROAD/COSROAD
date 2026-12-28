/* 94-A 「고치지 말고 재현해 보고」 — 자정 넘어 「퇴근」을 누르면 서버 punch 가 **새 날의 출근**으로 적는다 (94-B 몫)
   ★ 고치는 것 없이 **재기만** 한다 · 가짜 firebase-admin(drvenv) — 실제 쓰기 0 · 문자 0 · 운영 api 0.
   ★ 이 묶음은 「지금 서버가 그렇게 한다」를 못 박는다 — 94-B 가 고치면 기대값을 그 회차에 맞춘다. */
/* ★ 94-B: 이 묶음은 94-A 회차 기록(고치기 전 동작을 못 박음) — 서버 글은 그 커밋(v443)으로 읽는다 · 고친 동작은 mid94b.js */
process.env.COS_API_NEW_REF = process.env.COS_API_NEW_REF || require('./thisref.js').thisRef(443) || '8469c78';
const E = require('./drvenv.js');
const { SRC, makeState, call } = E;
const crypto = require('crypto');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(56) + String(got).slice(0, 70) + (ok ? '' : '   (기대 ' + want + ')')); };
const SECRET = 'SEKRIT-TEST';
const sha = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const ORG = 'logistics_owner1', OWNER = 'OWNER1';
const KST = (y, mo, d, h, mi) => Date.UTC(y, mo - 1, d, h - 9, mi, 0);
function base() {
  const S = makeState();
  S.now = KST(2026, 12, 26, 8, 51);
  S.tokens = { ownerTok: { uid: OWNER, firebase: { sign_in_provider: 'password' } } };
  Object.assign(S.docs, {
    ['users/' + OWNER]: { orgId: ORG, approved: true, withdrawn: false, paidUntil: S.now + 30 * 86400000, plan: 'paid', bizType: 'logistics' },
    ['orgCodes/123456']: { orgId: ORG, createdAt: 1 },
    ['driverPins/' + ORG + '_car1']: { org: ORG, carId: 'car1', pinHash: sha('1234|' + ORG + '|' + SECRET), updatedAt: 1 }
  });
  return S;
}
const drv = (S, body, tok) => call(SRC.drv, S, body, tok, '1.2.3.4');
const attOf = (S) => { const d = S.docs['orgs/' + ORG + '/carState/car1']; return d ? JSON.parse(d.value).att : {}; };
(async () => {
  console.log('════ 자정 넘어 「퇴근」 — 지금 서버(punch)가 하는 일');
  const S = base();
  const lr = await drv(S, { action: 'login', orgCode: '123456', pin: '1234', deviceId: 'DEV-A' }, null);
  ck('로그인', lr.code, 200);
  const tok = lr.body.token;
  let r = await drv(S, { action: 'checkin' }, tok);
  ck('12-26 08:51 「출근」 → kind', r.body.kind, 'in');
  S.now = KST(2026, 12, 27, 0, 30);
  r = await drv(S, { action: 'checkout' }, tok);
  ck('12-27 00:30 「퇴근」 → kind (★ 새 날 출근으로 적힘)', r.body.kind, 'in');
  ck('  12-26 기록', JSON.stringify(attOf(S)['2026-12-26']), '{"in":"08:51"}');
  ck('  12-27 기록', JSON.stringify(attOf(S)['2026-12-27']), '{"in":"00:30"}');
  S.now = KST(2026, 12, 27, 8, 50);
  r = await drv(S, { action: 'checkin' }, tok);
  ck('12-27 08:50 「출근」 → kind (★ 진짜 출근이 퇴근이 됨)', r.body.kind, 'out');
  ck('  12-27 기록', JSON.stringify(attOf(S)['2026-12-27']), '{"in":"00:30","out":"08:50"}');
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패');
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
