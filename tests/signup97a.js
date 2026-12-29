/* 코스로드97-A(v452) 스텁 — api/signup.js 새 가입 업종: 택배 받지 않음 · 개인화물(cargo) = 저장 업종 logistics + bizSub 'cargo'
   ① 업종별 가입 — 학원·공공·물류는 users 문서가 옛 판(95-E 커밋)과 칸·값 같음(createdAt·bizCheckedAt 제외)
   ② 개인화물 — bizType logistics · bizSub cargo · orgId logistics_… · 마스터 알림 문자 「(개인화물)」
   ③ 택배로 직접 보냄 → 400(계정·users·문자 0) · 모르는 업종 400 · 화면이 bizSub 를 따로 보내도 무시
   ★ 실제 호출 0 · 실제 키 0 (env261 가 fetch 를 전부 가로챈다) */
const crypto = require('crypto');
const cp = require('child_process');
const E = require('./env261.js');
const { SRC_SIGNUP, makeState, makeHandler, req, res, ntsValid } = E;
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 90) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_SIGNUP97A_OLD || require('./thisref.js').thisRef(451) || '1a4caf3';
const SRC_OLD = cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD_REF + ':api/signup.js').toString();
const SECRET = 'SEKRIT-TEST';
const sha = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const PHONE = '01012345678', CODE = '975310', LOGIN = PHONE + '@phone.cosroad.com';
function fixBizNo(nine) { const w = [1, 3, 7, 1, 3, 7, 1, 3, 5]; let sum = 0; for (let i = 0; i < 9; i++) sum += Number(nine[i]) * w[i];
  sum += Math.floor((Number(nine[8]) * 5) / 10); return nine + String((10 - (sum % 10)) % 10); }
const BNO = fixBizNo('211881143');
function st() { const S = makeState(); S.ntsReply = ntsValid('01');
  S.docs['otp/' + sha(PHONE + 'signup')] = { codeHash: sha(CODE + SECRET), expiresAt: Date.now() + 60000, tries: 0, sentAt: [Date.now()] };
  S.docs['orgs/_master/data/billing'] = { notifyPhone: '010-9999-8888' }; return S; }
const body = (o) => Object.assign({ action: 'create', phone: PHONE, code: CODE, password: 'pw1234', bizType: 'academy', orgName: '김차주 화물', agree: true, b_no: BNO, p_nm: '홍길동', start_dt: '20200301' }, o || {});
async function call(SRC, S, b) { const h = makeHandler(SRC, S).handler; const r = res(); await h(req(b, null), r); return r; }
const strip = (rec) => { const o = Object.assign({}, rec); delete o.createdAt; delete o.bizCheckedAt; o.orgId = String(o.orgId || '').replace(/_.*$/, '_UID'); return JSON.stringify(o); };

(async () => {
  console.log('\n① 학원·공공·물류 — 옛 판과 users 문서 같음');
  for (const biz of ['academy', 'public', 'logistics']) {
    const S1 = st(), S0 = st();
    const r1 = await call(SRC_SIGNUP, S1, body({ bizType: biz })), r0 = await call(SRC_OLD, S0, body({ bizType: biz }));
    const u1 = S1.docs['users/' + (S1.authByEmail[LOGIN] || {}).uid] || {}, u0 = S0.docs['users/' + (S0.authByEmail[LOGIN] || {}).uid] || {};
    ck(biz + ' 200 · 옛 판도 200', r1.code + ' ' + r0.code, '200 200');
    ck(biz + ' users 문서 = 옛 판', strip(u1) === strip(u0), true);
    ck(biz + ' 마스터 알림 글 = 옛 판', ((S1.aligo[0] || {}).form || {}).msg === ((S0.aligo[0] || {}).form || {}).msg, true);
    ck(biz + ' bizSub 칸 없음', 'bizSub' in u1, false);
  }
  console.log('\n② 개인화물(cargo)');
  { const S = st(); const r = await call(SRC_SIGNUP, S, body({ bizType: 'cargo', bizSub: 'xx' }));
    const uid = (S.authByEmail[LOGIN] || {}).uid, u = S.docs['users/' + uid] || {};
    ck('200', r.code, 200);
    ck('저장 업종 logistics', u.bizType, 'logistics');
    ck('갈래 bizSub cargo(화면 값 무시)', u.bizSub, 'cargo');
    ck('orgId = logistics_ + uid 12자', u.orgId, 'logistics_' + String(uid).slice(0, 12));
    ck('마스터 알림 「(개인화물)」(97-B 부터 「개인화물·용달」)', /김차주 화물 \(개인화물(·용달)?\)/.test(((S.aligo[0] || {}).form || {}).msg || ''), true);
    ck('칸 = 물류 칸 + bizSub', Object.keys(u).sort().join(','), ['approved','bizCeo','bizCheckedAt','bizNo','bizNoDup','bizOpenDate','bizSub','bizType','contact','createdAt','orgId','orgName','phone','plan','signupMethod','status'].join(','));
  }
  { const S0 = st(); const r0 = await call(SRC_OLD, S0, body({ bizType: 'cargo' }));
    ck('대조: 옛 판은 cargo 를 400(업종을 골라 주세요)', r0.code + ' ' + (r0.body && r0.body.message || r0.body && r0.body.error || ''), '400 업종을 골라 주세요.'); }
  console.log('\n③ 택배·모르는 업종 거절 · 물류에 bizSub 보내도 무시');
  { const S = st(); const r = await call(SRC_SIGNUP, S, body({ bizType: 'delivery' }));
    ck('택배 400', r.code, 400);
    ck('글 「택배 업종은 새로 가입을 받지 않아요」', /택배 업종은 새로 가입을 받지 않아요/.test(JSON.stringify(r.body)), true);
    ck('계정 0 · users 0 · 문자 0 · 국세청 0', [Object.keys(S.authByEmail).length, Object.keys(S.docs).filter((k) => k.indexOf('users/') === 0).length, S.aligo.length, S.nts.length].join(','), '0,0,0,0');
    const S0 = st(); const r0 = await call(SRC_OLD, S0, body({ bizType: 'delivery' }));
    ck('대조: 옛 판은 택배 가입 200', r0.code, 200); }
  { const S = st(); const r = await call(SRC_SIGNUP, S, body({ bizType: 'Cargo' })); ck('대소문자 다른 값 400', r.code, 400); }
  { const S = st(); await call(SRC_SIGNUP, S, body({ bizType: 'logistics', bizSub: 'cargo' }));
    const u = S.docs['users/' + (S.authByEmail[LOGIN] || {}).uid] || {}; ck('물류 + 화면 bizSub → 칸 없음', 'bizSub' in u, false); }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
