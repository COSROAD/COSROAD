/* 코스로드93-B 서버 스텁 — api/admin-account.js withdrawSelf · restoreOrg
   가짜 firebase-admin(drvenv) · 실제 쓰기 0 · 문자 0 · 운영 api 0
   ① 탈퇴: 대상 = 토큰 uid(본문 uid 안 씀) · 서버 시각(본문 시각·폰 시계 무시) · withdrawTerms keep · 두 번 눌러도 처음 시각 · 로그인 끊기 · 기록
   ② 거절: 확인 글 없음 · 기사 · 도우미 · 마스터 · 익명 · 잘못된·만료 토큰 · 계정 없음
   ③ 되살리기: 마스터만 · 세 칸만 지움(승인·기간·요금제 그대로) · 탈퇴 아님/없음 400 · 응답 alive
   ④ 겹침: 탈퇴 + 기간 연장 · 탈퇴 + 되살리기 (트랜잭션 · 서로 안 지움) · 지우는 것 0 */
const E = require('./drvenv.js');
const { SRC, makeState, call } = E;
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 80) + (ok ? '' : '   (기대 ' + want + ')')); };
const DAY = 86400000;
function base() {
  const S = makeState();
  S.now = Date.UTC(2026, 11, 27, 3, 0, 0);
  S.tokens = {
    ownerTok: { uid: 'OWNER1', firebase: { sign_in_provider: 'password' } },
    otherTok: { uid: 'OTHER1', firebase: { sign_in_provider: 'password' } },
    masterTok: { uid: 'MASTER1', firebase: { sign_in_provider: 'password' } },
    drvTok: { uid: 'drv_academy_owner1_car1', firebase: { sign_in_provider: 'custom' }, driver: true },
    hlpTok: { uid: 'hlp_academy_owner1_st1', firebase: { sign_in_provider: 'custom' }, helper: true },
    anonTok: { uid: 'ANON', firebase: { sign_in_provider: 'anonymous' } },
    ghostTok: { uid: 'GHOST', firebase: { sign_in_provider: 'password' } }
  };
  Object.assign(S.docs, {
    'admins/MASTER1': { role: 'master' },
    'users/OWNER1': { orgId: 'academy_owner1', approved: true, status: 'active', plan: 'paid', paidUntil: S.now + 30 * DAY, contractMonths: 6, orgName: '가온학원' },
    'users/OTHER1': { orgId: 'academy_other1', approved: true, plan: 'paid', paidUntil: S.now + 10 * DAY, orgName: '다른학원' },
    'users/drv_academy_owner1_car1': { role: 'driver', driverOrg: 'academy_owner1', ownerUid: 'OWNER1', carId: 'car1' },
    'users/hlp_academy_owner1_st1': { role: 'helper', driverOrg: 'academy_owner1', ownerUid: 'OWNER1', staffId: 'st1' }
  });
  return S;
}
const adm = (S, body, tok) => call(SRC.admin, S, body, tok, '1.2.3.4');
const logs = (S, uid) => Object.keys(S.docs).filter((k) => k.indexOf('billingLog/' + uid + '/items/') === 0).map((k) => S.docs[k].type).join(',');
(async () => {
  console.log('════ ① 탈퇴 — 토큰의 uid · 서버 시각');
  {
    const S = base();
    const r = await adm(S, { action: 'withdrawSelf', confirm: '탈퇴', uid: 'OTHER1', org: 'academy_other1', withdrawnAt: 1 }, 'ownerTok');
    ck('200 ok', r.code + ' ' + r.body.ok, '200 true');
    const u = S.docs['users/OWNER1'];
    ck('내 계정 withdrawn·withdrawnAt(서버 시각)·withdrawTerms', [u.withdrawn, u.withdrawnAt === S.now, u.withdrawTerms].join(), 'true,true,keep');
    ck('본문에 넣은 남의 uid(OTHER1)는 그대로', S.docs['users/OTHER1'].withdrawn === undefined, true);
    ck('승인·기간·요금제 그대로', [u.approved, u.paidUntil === S.now + 30 * DAY, u.plan, u.contractMonths].join(), 'true,true,paid,6');
    ck('로그인 끊기(revokeRefreshTokens OWNER1)', S.calls.some((c) => c[0] === 'revokeRefreshTokens' && c[1] === 'OWNER1'), true);
    ck('기록 billingLog type withdraw', logs(S, 'OWNER1'), 'withdraw');
    const at0 = u.withdrawnAt;
    S.now += 365 * DAY;   /* 시계를 1년 뒤로 — 다시 눌러도 처음 시각 */
    const r2 = await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ownerTok');
    ck('두 번 눌러도 성공 · already · 처음 시각 그대로', [r2.body.ok, r2.body.already, S.docs['users/OWNER1'].withdrawnAt === at0].join(), 'true,true,true');
    ck('기록은 한 번', logs(S, 'OWNER1'), 'withdraw');
    const S2 = base(); S2.now = Date.UTC(2025, 11, 27, 3, 0, 0);
    await adm(S2, { action: 'withdrawSelf', confirm: '탈퇴', withdrawnAt: Date.UTC(2030, 0, 1) }, 'ownerTok');
    ck('서버 시계 1년 앞 — withdrawnAt = 서버 시각(본문 값 무시)', S2.docs['users/OWNER1'].withdrawnAt === S2.now, true);
  }
  console.log('\n════ ② 거절');
  {
    const S = base();
    let r = await adm(S, { action: 'withdrawSelf' }, 'ownerTok');
    ck('확인 글 없음 → 400', r.code, 400);
    r = await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'drvTok');
    ck('기사 → 403', r.code, 403);
    r = await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'hlpTok');
    ck('동승 도우미 → 403', r.code, 403);
    r = await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'masterTok');
    ck('마스터 → 403', r.code, 403);
    r = await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'anonTok');
    ck('익명 → 403', r.code, 403);
    r = await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'expiredTok');
    ck('만료·잘못된 토큰 → 401', r.code, 401);
    r = await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ghostTok');
    ck('계정 문서 없음 → 404', r.code, 404);
    ck('거절된 뒤 쓰기 0(아무도 탈퇴 안 됨)', ['OWNER1', 'drv_academy_owner1_car1', 'hlp_academy_owner1_st1', 'OTHER1'].map((k) => S.docs['users/' + k].withdrawn === undefined).join(), 'true,true,true,true');
  }
  console.log('\n════ ③ 되살리기 — 마스터만');
  {
    const S = base();
    await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ownerTok');
    let r = await adm(S, { action: 'restoreOrg', uid: 'OWNER1' }, 'otherTok');
    ck('마스터 아님 → 403 · 그대로 탈퇴', r.code + ' ' + S.docs['users/OWNER1'].withdrawn, '403 true');
    r = await adm(S, { action: 'restoreOrg', uid: 'OWNER1' }, 'ownerTok');
    ck('본인이 되살리기 → 403', r.code, 403);
    r = await adm(S, { action: 'restoreOrg', uid: 'OTHER1' }, 'masterTok');
    ck('탈퇴 아닌 업체 → 400', r.code, 400);
    r = await adm(S, { action: 'restoreOrg', uid: 'NOPE' }, 'masterTok');
    ck('없는 계정 → 400', r.code, 400);
    r = await adm(S, { action: 'restoreOrg', uid: 'drv_academy_owner1_car1' }, 'masterTok');
    ck('기사 문서 → 400', r.code, 400);
    r = await adm(S, { action: 'restoreOrg', uid: 'OWNER1' }, 'masterTok');
    const u = S.docs['users/OWNER1'];
    ck('마스터 → 200 · 세 칸 없음', [r.code, 'withdrawn' in u, 'withdrawnAt' in u, 'withdrawTerms' in u].join(), '200,false,false,false');
    ck('승인·기간·요금제·이름 그대로', [u.approved, u.paidUntil === S.now + 30 * DAY, u.plan, u.contractMonths, u.orgName].join(), 'true,true,paid,6,가온학원');
    ck('응답 alive · paidUntilStr', [r.body.alive, !!r.body.paidUntilStr].join(), 'true,true');
    ck('기록 withdraw,restore', logs(S, 'OWNER1').split(',').sort().join(), 'restore,withdraw');
    const S2 = base(); S2.docs['users/OWNER1'].paidUntil = S2.now - DAY;
    await adm(S2, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ownerTok');
    const r2 = await adm(S2, { action: 'restoreOrg', uid: 'OWNER1' }, 'masterTok');
    ck('기간 끝난 업체 되살리기 → alive false(만료 화면 · 기간 안 늘림)', [r2.body.ok, r2.body.alive, S2.docs['users/OWNER1'].paidUntil === S2.now - DAY].join(), 'true,false,true');
  }
  console.log('\n════ ④ 겹침');
  {
    const S = base();
    const [a, b] = await Promise.all([
      adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ownerTok'),
      adm(S, { action: 'extendOrg', uid: 'OWNER1', plan: 'monthly', amount: 50000 }, 'masterTok')
    ]);
    const u = S.docs['users/OWNER1'];
    ck('탈퇴 + 기간 연장 동시 → 둘 다 남음', [a.body.ok, b.body.ok, u.withdrawn, u.paidUntil > S.now + 30 * DAY].join(), 'true,true,true,true');
    const S2 = base();
    await adm(S2, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ownerTok');
    S2.txLag = 3;
    const [c, d] = await Promise.all([
      adm(S2, { action: 'restoreOrg', uid: 'OWNER1' }, 'masterTok'),
      adm(S2, { action: 'extendOrg', uid: 'OWNER1', plan: 'monthly', amount: 50000 }, 'masterTok')
    ]);
    const u2 = S2.docs['users/OWNER1'];
    ck('되살리기 + 연장 동시 → 되살림 · 연장 기간 안 지워짐', [c.body.ok, d.body.ok, u2.withdrawn === undefined, u2.paidUntil > S2.now + 30 * DAY].join(), 'true,true,true,true');
    const S3 = base();
    await adm(S3, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ownerTok');
    const [e1, e2] = await Promise.all([
      adm(S3, { action: 'restoreOrg', uid: 'OWNER1' }, 'masterTok'),
      adm(S3, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ownerTok')
    ]);
    ck('탈퇴(두 번째) + 되살리기 동시 → 둘 다 성공 · 문서 하나(지운 문서 0)', [e1.body.ok, e2.body.ok, !!S3.docs['users/OWNER1']].join(), 'true,true,true');
    ck('지우기 0(users·billingLog 문서 delete 호출 0)', S.calls.concat(S2.calls, S3.calls).filter((c) => /delete/.test(c[0])).length, 0);
  }
  console.log('\n════ ⑤ 탈퇴 직후 기사 로그인 막힘 → 되살리면 돌아옴 (판정은 원래 있던 isAliveUser 한 줄 — 바뀐 것 0)');
  {
    const crypto = require('crypto');
    const S = base();
    S.docs['orgCodes/123456'] = { orgId: 'academy_owner1', createdAt: 1 };
    S.docs['driverPins/academy_owner1_car1'] = { org: 'academy_owner1', carId: 'car1', pinHash: crypto.createHash('sha256').update('1234|academy_owner1|SEKRIT-TEST').digest('hex'), updatedAt: 1 };
    const login = () => call(SRC.drv, S, { action: 'login', orgCode: '123456', pin: '1234', deviceId: 'DEV-A' }, null, '1.2.3.4');
    ck('탈퇴 전 기사 로그인 200', (await login()).code, 200);
    await adm(S, { action: 'withdrawSelf', confirm: '탈퇴' }, 'ownerTok');
    const r = await login();
    ck('탈퇴 직후 기사 로그인 → 403 (원래 그런 것: 소유자 살아 있음 판정)', r.code, 403);
    await adm(S, { action: 'restoreOrg', uid: 'OWNER1' }, 'masterTok');
    ck('되살린 뒤 기사 로그인 200', (await login()).code, 200);
  }
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패');
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
