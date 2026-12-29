/* 코스로드97-B(v457) 스텁 — 개인화물·용달 6개월 무료 · 바로 시작 (서버 셋 · 실제 호출 0 · 실제 키 0 · 국세청·알리고 가짜)
   ① 가입 — 마스터 설정 끔(처음 값) = 옛 판(96-C) 과 같음(users 문서·문자·응답) · 학원·공공·물류는 켬이어도 옛 판과 같음
   ② 켬 + 개인화물 + 국세청 통과 → 서버가 바로 연다(plan free · paidUntil = 6달 뒤 같은 날 끝) · 계좌 문자 0 · 응답 started
      · 같은 사업자번호 다시(다른 번호로 가입) → 승인 기다림 · 동시에 둘 → 한쪽만 · 앱이 기간·승인을 보내도 무시 · 국세청 실패 → 가입 멈춤(종전)
   ③ 기간 셈 — 8월 31일 → 2월 28일 · 해 넘김 · 끝나는 날 23:59:59.999 KST 까지 살아 있음 · 개월은 마스터 값(1~24)
   ④ 하루 한도 — 알림톡·문자(무료 기간 업체만 · 결제한 개인화물·물류·학원은 그대로) · 경로 셈(토큰 있을 때만)
   ★ 기록 묶음 — 옛 쪽 96-C(v456) · 새 쪽은 작업트리(커밋 뒤 thisRef(457)) */
const crypto = require('crypto');
const cp = require('child_process');
const fs = require('fs');
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
const E = require('./env261.js');
const SE = require('./sendenv.js');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_FREE97B_OLD || require('./thisref.js').thisRef(456) || 'd43c7e9';
const show = (ref, p) => cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + p, { maxBuffer: 64 << 20 }).toString();
const NEW_REF = process.env.COS_FREE97B_NEW || require('./thisref.js').thisRef(457) || '';
const at = (p) => (NEW_REF && NEW_REF !== 'worktree') ? show(NEW_REF, p) : fs.readFileSync(COS_ROOT + '/' + p, 'utf8');
const SRC_NEW = at('api/signup.js'), SRC_OLD = show(OLD_REF, 'api/signup.js');
const SECRET = 'SEKRIT-TEST';
const sha = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const CODE = '975310';
function fixBizNo(nine) { const w = [1, 3, 7, 1, 3, 7, 1, 3, 5]; let sum = 0; for (let i = 0; i < 9; i++) sum += Number(nine[i]) * w[i];
  sum += Math.floor((Number(nine[8]) * 5) / 10); return nine + String((10 - (sum % 10)) % 10); }
const BNO = fixBizNo('211881143'), BNO2 = fixBizNo('123456789');
function st(billing, phones) { const S = E.makeState(); S.ntsReply = E.ntsValid('01');
  (phones || ['01012345678']).forEach((p) => { S.docs['otp/' + sha(p + 'signup')] = { codeHash: sha(CODE + SECRET), expiresAt: Date.now() + 60000, tries: 0, sentAt: [Date.now()] }; });
  S.docs['orgs/_master/data/billing'] = Object.assign({ notifyPhone: '010-9999-8888', bank: '농협', account: '123-45', holder: '프리존' }, billing || {}); return S; }
const body = (o) => Object.assign({ action: 'create', phone: '01012345678', code: CODE, password: 'pw1234', bizType: 'cargo', orgName: '김차주 용달', agree: true, b_no: BNO, p_nm: '홍길동', start_dt: '20200301' }, o || {});
async function call(SRC, S, b) { const h = E.makeHandler(SRC, S).handler; const r = E.res(); await h(E.req(b, null), r); return r; }
const userOf = (S, phone) => S.docs['users/' + ((S.authByEmail[(phone || '01012345678') + '@phone.cosroad.com'] || {}).uid)] || {};
const strip = (rec) => { const o = Object.assign({}, rec); delete o.createdAt; delete o.bizCheckedAt; return JSON.stringify(o); };
const ON = { cargoFreeOn: true };

/* lib/cargo-free.js 를 그대로 떠서(괄호 안 · lib/period.js 함께) 돌린다 */
const CFG = (() => { const g = require('./cfglue.js')(COS_ROOT, "import { cargoFreeCfg, freeUntil, isFreeCargo, cargoMsgGate, cargoRouteGate, startCargoFree, cfDayHit } from '../lib/cargo-free.js';"); return new Function('require', g.pre + g.src + '\nreturn { cargoFreeCfg, freeUntil, isFreeCargo, cargoMsgGate, cargoRouteGate, startCargoFree, cfDayHit, kstEndOfDay: (function(){ return null; })() };')(require); })();
const P = (() => { const s = fs.readFileSync(COS_ROOT + '/lib/period.js', 'utf8').replace(/^export /mg, ''); return new Function(s + '\nreturn { kstEndOfDay, dateStr, isAliveUser };')(); })();
const KST = (y, m, d, hh, mm) => Date.UTC(y, m - 1, d, hh || 0, mm || 0) - 9 * 3600e3;
/* 작은 가짜 db(트랜잭션 · 그날 셈) */
function miniDb(docs) {
  docs = docs || {};
  const ref = (p) => ({ _p: p, get: async () => ({ exists: p in docs, data: () => docs[p] }), collection: (c) => col(p + '/' + c) });
  const col = (c) => ({ doc: (id) => ref(c + '/' + id) });
  return { docs, collection: col, runTransaction: async (fn) => { const w = []; const tx = { get: async (r) => ({ exists: r._p in docs, data: () => docs[r._p] }), set: (r, v) => w.push([r._p, v, 0]), update: (r, v) => w.push([r._p, v, 1]) }; const out = await fn(tx); w.forEach(([p, v, u]) => { docs[p] = u ? Object.assign({}, docs[p], v) : v; }); return out; } };
}

(async () => {
  console.log('\n① 마스터 설정 끔(처음 값) — 옛 판과 같음 · 다른 업종은 켬이어도 같음');
  {
    ck('설정 칸이 없으면 끔 · 6달 · 경로 5 · 문자 10', JSON.stringify(CFG.cargoFreeCfg({})), '{"on":false,"months":6,"routeDay":5,"msgDay":10}');
    ck('켬은 참일 때만(글자 "true" 는 끔)', [CFG.cargoFreeCfg({ cargoFreeOn: 'true' }).on, CFG.cargoFreeCfg({ cargoFreeOn: true }).on].join(' '), 'false true');
    ck('개월 범위 밖 → 6 · 값은 마스터 것', [CFG.cargoFreeCfg({ cargoFreeMonths: 0 }).months, CFG.cargoFreeCfg({ cargoFreeMonths: 3 }).months, CFG.cargoFreeCfg({ cargoFreeRouteDay: 8, cargoFreeMsgDay: 20 }).routeDay].join(' '), '6 3 8');
    for (const [biz, bill] of [['cargo', {}], ['academy', ON], ['public', ON], ['logistics', ON]]) {
      const S1 = st(bill), S0 = st(bill);
      const r1 = await call(SRC_NEW, S1, body({ bizType: biz })), r0 = await call(SRC_OLD, S0, body({ bizType: biz }));
      const m1 = S1.aligo.map((a) => a.form.msg).join(' | '), m0 = S0.aligo.map((a) => a.form.msg).join(' | ').replace('(개인화물)', '(개인화물·용달)');
      ck(biz + (bill.cargoFreeOn ? '(켬)' : '(끔)') + ' — users 문서·응답·문자 = 옛 판(이름표만 개인화물·용달)', [strip(userOf(S1)) === strip(userOf(S0)), JSON.stringify(r1.body) === JSON.stringify(r0.body), m1 === m0, userOf(S1).approved].join(' '), 'true true true false');
    }
  }

  console.log('\n② 켬 + 개인화물 — 바로 시작');
  {
    const S = st(ON); const t0 = Date.now();
    const r = await call(SRC_NEW, S, body({ approved: true, paidUntil: 9e15, plan: 'paid', freeMonths: 60 }));   /* 앱이 속여 보냄 */
    const u = userOf(S);
    const want = CFG.freeUntil(u.freeStart, 6);
    ck('200 · started · 응답에 기간·uid 0', [r.code, JSON.stringify(r.body)].join(' '), '200 {"ok":true,"started":true}');
    ck('승인·plan free·바로 시작(approvedBy auto)', [u.approved, u.status, u.plan, u.approvedBy, u.bizSub].join(' '), 'true active free auto cargo');
    ck('시작 = 서버 시각 · 끝 = 6달 뒤 같은 날 끝(앱 값 무시)', [Math.abs(u.freeStart - t0) < 5000, u.paidUntil === want, u.trialEnd === want, u.freeMonths, u.contractMonths].join(' '), 'true true true 6 0');
    ck('사업자번호 칸(해시) 찍힘 · 원문 0', [!!S.docs['bizFreeTrial/' + sha(BNO)], JSON.stringify(S.docs['bizFreeTrial/' + sha(BNO)]).indexOf(BNO) < 0].join(' '), 'true true');
    ck('문자 = 마스터 알림 하나(「무료 바로 시작」) · 계좌·할인 문자 0', [S.aligo.length, /무료 바로 시작/.test(S.aligo[0].form.msg), S.aligo.some((a) => /입금자명|농협/.test(a.form.msg))].join(' '), '1 true false');
    /* 같은 사업자번호 — 다른 휴대폰으로 다시 */
    S.docs['otp/' + sha('01055556666' + 'signup')] = { codeHash: sha(CODE + SECRET), expiresAt: Date.now() + 60000, tries: 0, sentAt: [Date.now()] };
    const r2 = await call(SRC_NEW, S, body({ phone: '01055556666' }));
    const u2 = userOf(S, '01055556666');
    ck('같은 사업자 다시(다른 번호) → 승인 기다림 · 계좌 문자 나감(종전)', [r2.code, JSON.stringify(r2.body), u2.approved, u2.plan, S.aligo.some((a) => /입금자명/.test(a.form.msg))].join(' '), '200 {"ok":true} false pending true');
    /* 탈퇴 뒤 다시 = 칸이 남아 있으므로 같음(칸은 지우지 않는다) */
    ck('탈퇴해도 칸은 남음(지우는 길 0 · 규칙 글자 0)', /bizFreeTrial/.test(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8')), false);
  }
  {
    const S = st(ON, ['01011112222', '01033334444']);
    const [a, b] = await Promise.all([call(SRC_NEW, S, body({ phone: '01011112222' })), call(SRC_NEW, S, body({ phone: '01033334444' }))]);
    const ua = userOf(S, '01011112222'), ub = userOf(S, '01033334444');
    /* ★ 가짜 auth 는 처리기마다 uid 셈이 따로라(둘 다 UID1) 사용자 문서 대신 응답·칸 수로 본다 */
    ck('같은 사업자 동시에 둘 → 무료(started)는 한쪽만 · 칸 하나', [a.code, b.code, [!!a.body.started, !!b.body.started].sort().join(','), Object.keys(S.docs).filter((k) => k.indexOf('bizFreeTrial/') === 0).length].join(' '), '200 200 false,true 1');
  }
  {
    const S = st(ON); S.ntsReply = E.ntsValid('02');   /* 휴업 */
    const r = await call(SRC_NEW, S, body({}));
    ck('국세청 확인 실패 → 가입 멈춤(계정 0 · 종전)', [r.code >= 400, Object.keys(S.authByEmail).length, !!S.docs['bizFreeTrial/' + sha(BNO)]].join(' '), 'true 0 false');
    const S2 = st(ON); S2.ntsThrow = true;
    const r2 = await call(SRC_NEW, S2, body({}));
    ck('국세청 멈춤 → 가입 멈춤(종전)', [r2.code >= 400, Object.keys(S2.authByEmail).length].join(' '), 'true 0');
  }

  console.log('\n③ 기간 셈 (lib/period.js 규칙)');
  {
    ck('8월 31일 시작 → 2월 28일 끝', P.dateStr(CFG.freeUntil(KST(2026, 8, 31, 10), 6)), '2027-02-28');
    ck('해 넘김 9월 15일 → 3월 15일', P.dateStr(CFG.freeUntil(KST(2026, 9, 15, 23, 50), 6)), '2027-03-15');
    ck('2028 윤년 8월 31일 → 2029-02-28 · 2027-08-30 → 2028-02-29', [P.dateStr(CFG.freeUntil(KST(2028, 8, 31), 6)), P.dateStr(CFG.freeUntil(KST(2027, 8, 30), 6))].join(' '), '2029-02-28 2028-02-29');
    const end = CFG.freeUntil(KST(2026, 12, 29, 9), 6), u = { approved: true, paidUntil: end, bizSub: 'cargo', plan: 'free' };
    ck('끝나는 날 23:59:59.999 KST 까지 살아 있음 · 그 1ms 뒤 끝', [end === P.kstEndOfDay(2027, 6, 29), P.isAliveUser(u, end - 1), P.isAliveUser(u, end), CFG.isFreeCargo(u, end - 1), CFG.isFreeCargo(u, end)].join(' '), 'true true false true false');
    ck('결제(연장)하면 plan paid → 무료 한도 풀림', CFG.isFreeCargo(Object.assign({}, u, { plan: 'paid' }), end - 1), false);
  }

  console.log('\n④ 하루 한도');
  {
    const now = KST(2026, 12, 29, 14);
    const free = { orgId: 'logistics_C', bizSub: 'cargo', plan: 'free', approved: true, paidUntil: now + 86400e3 * 100 };
    const db = miniDb({ 'orgs/_master/data/billing': { cargoFreeMsgDay: 10, cargoFreeRouteDay: 5 } });
    const res = []; for (let i = 0; i < 4; i++) res.push(await CFG.cargoMsgGate(db, free, 'logistics_C', 3, now));
    ck('알림톡·문자 하루 10건 — 3·3·3 통과 · 넷째 3건(12) 막힘', res.map((x) => x ? 'X' : 'o').join(''), 'oooX');
    ck('  막힌 글 — 까닭 · 장부·T맵 그대로', /하루 10건까지.*장부·T맵 열기는 그대로/.test(res[3]), true);
    ck('  다음 날(KST)은 새로', await CFG.cargoMsgGate(db, free, 'logistics_C', 3, now + 86400e3) === null, true);
    const db2 = miniDb({});
    ck('결제한 개인화물·물류 → 셈 0(읽기 0)', [String(await CFG.cargoMsgGate(db2, Object.assign({}, free, { plan: 'paid' }), 'o', 99, now)), String(await CFG.cargoMsgGate(db2, { orgId: 'x', approved: true, paidUntil: now + 9e9 }, 'x', 99, now)), Object.keys(db2.docs).length].join(' '), 'null null 0');
    const dbr = miniDb({ 'users/U1': free, 'users/drv_1': { role: 'driver', ownerUid: 'U1' }, 'users/P1': Object.assign({}, free, { plan: 'paid' }), 'orgs/_master/data/billing': {} });
    const verify = async (tok) => ({ uid: tok, anonymous: tok === 'ANON' });
    const go = (tok) => CFG.cargoRouteGate({ headers: tok ? { authorization: 'Bearer ' + tok } : {} }, { db: dbr, verify }, now);
    const rr = []; for (let i = 0; i < 6; i++) rr.push(await go(i % 2 ? 'drv_1' : 'U1'));
    ck('경로 셈 하루 5번(주인·기사 합쳐) → 여섯째 막힘', rr.map((x) => x ? 'X' : 'o').join(''), 'oooooX');
    ck('  막힌 글 · T맵 열기·장부 그대로', /하루 5번까지.*T맵 열기·장부는 그대로/.test(rr[5]), true);
    ck('토큰 없음·익명·결제 업체 → 막지 않음(종전)', [String(await go('')), String(await go('ANON')), String(await go('P1'))].join(' '), 'null null null');
  }
  /* send-sms 실제 창구에서 */
  {
    const S = SE.makeState();
    const now = S.now;
    S.tokens = { cTok: { uid: 'C1', firebase: { sign_in_provider: 'password' } }, pTok: { uid: 'P1', firebase: { sign_in_provider: 'password' } } };
    Object.assign(S.docs, {
      'users/C1': { orgId: 'logistics_C1', bizType: 'logistics', bizSub: 'cargo', plan: 'free', approved: true, paidUntil: now + 100 * 86400e3 },
      'users/P1': { orgId: 'logistics_P1', bizType: 'logistics', approved: true, paidUntil: now + 100 * 86400e3 },
      'orgs/logistics_C1/data/members': { value: JSON.stringify([{ id: 1, phone: '010-1111-1111' }]) },
      'orgs/logistics_P1/data/members': { value: JSON.stringify([{ id: 1, phone: '010-1111-1111' }]) },
      'orgs/_master/data/billing': { cargoFreeMsgDay: 2 }
    });
    const codes = []; for (let i = 0; i < 3; i++) codes.push((await SE.call(SE.SRC.sms, S, { org: 'logistics_C1', receiver: '010-1111-1111', msg: '시험', title: 'T' }, 'cTok')).code);
    const pc = []; for (let i = 0; i < 3; i++) pc.push((await SE.call(SE.SRC.sms, S, { org: 'logistics_P1', receiver: '010-1111-1111', msg: '시험', title: 'T' }, 'pTok')).code);
    ck('send-sms — 무료 개인화물(한도 2): 200 200 429 · 물류: 200 200 200', codes.join(' ') + ' / ' + pc.join(' '), '200 200 429 / 200 200 200');
  }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
