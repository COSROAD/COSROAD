/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드90-H(v369) — 관리자가 기사·직원 PIN 보기 (서버 · 가짜 firebase-admin · 실서버 0 · 발송 0)
   ① 정할 때 해시 + 암호문 · 응답에 PIN·암호문 0 · 문서에 평문 0
   ② 로그인 길 그대로(해시) — driver-auth.js 0줄 · 실제 로그인 200
   ③ viewPin — 소유자·마스터 ok · 남의 업체·기사·도우미·출석 기기·익명·_test 출입 계정 403
   ④ 옛 PIN(암호문 없음)·옮겨 붙인 암호문·해시와 안 맞는 암호문 = 안내(why old)
   ⑤ 직원·도우미 · 기록 한 줄(kind·by) · PIN·암호문·비밀 0
   ⑥ 지우기·기기 풀기 때 암호문도 지움 · 출석 기기 풀기는 그대로
   ⑦ 옛 자료 옮기기·driverInfo canView · no-store · 만료 업체도 보기는 됨
   ⑧ 소스 — 새 env 0 · 규칙 0줄 · 앱 「👁 PIN 보기」·10초·복사 단추 0 · 버전
   ★ 대조: 고치기 전(07c8f94 · v367) admin-account 에는 viewPin 이 없다(400). */
const cp = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
/* ★ 90-H2(v370)가 기기 풀기·시험 업체 출입 계정을 바꿨다 — 이 묶음은 **90-H 회차 약속**이라 서버를 그 커밋(60bd162)에 고정한다 */
process.env.COS_API_NEW_REF = process.env.COS_API_NEW_REF || '60bd162';
const E = require('./drvenv.js');
const { SRC, makeState, call } = E;
const { thisRef } = require('./thisref.js');
const OLD_REF = '07c8f94';
const LF = (s) => String(s).split('\r\n').join('\n');
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const OLD_ADM = gshow(OLD_REF, 'api/admin-account.js');
const THIS_REF = thisRef(369);

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(56) + String(got).slice(0, 60)
    + (ok ? '' : '   (기대 ' + want + ')'));
};

const SECRET = 'SEKRIT-TEST';
const sha = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const hashOf = (pin, org) => sha(pin + '|' + org + '|' + SECRET);
const ORG = 'academy_owner1', ORG2 = 'academy_other', OWNER = 'OWNER1', OWNER2 = 'OWNER2', MASTER = 'MASTER1';
const NOW = Date.UTC(2026, 9, 31, 11, 20, 0);
const DAY = 86400000;
const LIVE = { approved: true, withdrawn: false, paidUntil: NOW + 30 * DAY, plan: 'paid' };

function st(over, ownerDoc) {
  const S = makeState();
  S.tokens = {
    ownerTok:  { uid: OWNER, firebase: { sign_in_provider: 'password' } },
    owner2Tok: { uid: OWNER2, firebase: { sign_in_provider: 'password' } },
    masterTok: { uid: MASTER, firebase: { sign_in_provider: 'password' } },
    drvTok:    { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } },
    hlpTok:    { uid: 'hlp_' + ORG + '_st1', helper: true, org: ORG, staffId: 'st1', firebase: { sign_in_provider: 'custom' } },
    kskTok:    { uid: 'ksk_' + ORG, kiosk: true, org: ORG, firebase: { sign_in_provider: 'custom' } },
    anonTok:   { uid: 'ANON1', firebase: { sign_in_provider: 'anonymous' } },
    testTok:   { uid: 'TESTER', firebase: { sign_in_provider: 'password' } }
  };
  Object.assign(S.docs, {
    'admins/MASTER1': { role: 'master' },
    ['users/' + OWNER]: Object.assign({ orgId: ORG }, ownerDoc || LIVE),
    ['users/' + OWNER2]: Object.assign({ orgId: ORG2 }, LIVE),
    ['users/drv_' + ORG + '_car1']: { role: 'driver', driverOrg: ORG, carId: 'car1' },
    ['users/hlp_' + ORG + '_st1']: { role: 'helper', driverOrg: ORG, staffId: 'st1' },
    'users/TESTER': { orgId: 'academy_x', approved: true, withdrawn: false, testAccess: true, paidUntil: NOW + DAY },
    ['orgCodes/123456']: { orgId: ORG, createdAt: 1 }
  }, over || {});
  return S;
}
const adm = (src, S, body, tok) => call(src, S, body, tok || 'ownerTok', '1.2.3.4');
const view = (S, body, tok) => adm(SRC.admin, S, Object.assign({ action: 'viewPin', org: ORG }, body), tok);
const dpin = (S, c, org) => S.docs['driverPins/' + (org || ORG) + '_' + c];
const spin = (S, i) => S.docs['staffPins/' + ORG + '_' + i];

(async () => {
  console.log('════ 대조 — 고치기 전(' + OLD_REF + ')');
  {
    const S = st();
    const r = await adm(OLD_ADM, S, { action: 'viewPin', org: ORG, carId: 'car1' });
    ck('[옛] viewPin 이 없다(400)', r.code + '/' + ((r.body || {}).message || ''), '400/알 수 없는 요청이에요.');
    await adm(OLD_ADM, S, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    ck('[옛] setDriverPin 은 해시만(암호문 칸 없음)', 'pinSeal' in (dpin(S, 'car1') || {}), false);
  }

  console.log('\n════ ① 정할 때 해시 + 암호문');
  const S = st();
  {
    const r = await adm(SRC.admin, S, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    ck('setDriverPin 200 · 응답 그대로 {"ok":true}', r.code + ' ' + JSON.stringify(r.body), '200 {"ok":true}');
    const d = dpin(S, 'car1') || {};
    ck('해시는 종전 재료 그대로', d.pinHash, hashOf('2468', ORG));
    ck('암호문 꼴 v1.<base64> (iv12+tag16+4)', /^v1\.[A-Za-z0-9+/=]+$/.test(d.pinSeal || '') && Buffer.from(String(d.pinSeal).slice(3), 'base64').length, 32);
    ck('문서 칸 = org·carId·pinHash·pinSeal·updatedAt', Object.keys(d).sort().join(','), 'carId,org,pinHash,pinSeal,updatedAt');
    ck('문서 어디에도 평문 "2468" 0', JSON.stringify(S.docs).indexOf('2468'), -1);
    const d1 = d.pinSeal;
    await adm(SRC.admin, S, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    ck('같은 PIN 다시 정해도 암호문은 매번 다르다(iv 무작위)', dpin(S, 'car1').pinSeal !== d1, true);
    const r2 = await adm(SRC.admin, S, { action: 'setStaffPin', org: ORG, staffId: 'st1', pin: '1357' });
    ck('setStaffPin 200 · 응답 그대로', r2.code + ' ' + JSON.stringify(r2.body), '200 {"ok":true}');
    ck('staffPins 해시 + 암호문', (spin(S, 'st1') || {}).pinHash === hashOf('1357', ORG) && /^v1\./.test((spin(S, 'st1') || {}).pinSeal || ''), true);
  }

  console.log('\n════ ② 로그인 길 그대로');
  {
    const L = await call(SRC.drv, S, { action: 'login', orgCode: '123456', pin: '2468', deviceId: 'DEV-1' }, null, '1.2.3.9');
    ck('기사 로그인(해시 대조) 200', L.code, 200);
    const L2 = await call(SRC.drv, st(), { action: 'login', orgCode: '123456', pin: '9999', deviceId: 'DEV-2' }, null, '1.2.3.8');
    ck('틀린 PIN 은 종전대로 401', L2.code, 401);
    ck('driver-auth.js 는 ' + OLD_REF + ' 와 바이트 같음', LF(SRC.drv) === gshow(OLD_REF, 'api/driver-auth.js'), true);
    ck('driver-auth.js 에 pinSeal 글자 0', SRC.drv.indexOf('pinSeal'), -1);
  }

  console.log('\n════ ③ 누가 볼 수 있나');
  {
    S.logs.length = 0;
    const o = await view(S, { carId: 'car1' });
    ck('★ 소유자 → 200 · 4자리', o.code + ' ' + JSON.stringify(o.body), '200 {"ok":true,"pin":"2468"}');
    ck('  Cache-Control: no-store', o.headers['Cache-Control'], 'no-store');
    const m = await view(S, { carId: 'car1' }, 'masterTok');
    ck('★ 마스터 → 200 · 4자리', m.code + '/' + (m.body || {}).pin, '200/2468');
    for (const [tok, name] of [['owner2Tok', '남의 업체 소유자'], ['drvTok', '기사'], ['hlpTok', '도우미'],
                               ['kskTok', '출석 기기'], ['testTok', '_test 출입 계정(실업체)']]) {
      const x = await view(S, { carId: 'car1' }, tok);
      ck('★ ' + name + ' → 403 · PIN 없음', x.code + '/' + ('pin' in (x.body || {})), '403/false');
    }
    const an = await view(S, { carId: 'car1' }, 'anonTok');
    ck('★ 익명 → 거부(2xx 아님) · PIN 없음', (an.code >= 400) + '/' + ('pin' in (an.body || {})), 'true/false');
    const no = await call(SRC.admin, S, { action: 'viewPin', org: ORG, carId: 'car1' }, null, '1.2.3.4');
    ck('★ 토큰 없음 → 401', no.code, 401);
    /* _test 업체에서도 출입 계정은 못 본다(지시: 소유자·마스터만) */
    const T = st({ 'users/TESTER': { orgId: 'academy_x', approved: true, withdrawn: false, testAccess: true, paidUntil: NOW + DAY } });
    await adm(SRC.admin, T, { action: 'setDriverPin', org: '_test', carId: 'car1', pin: '4321' }, 'masterTok');
    const tt = await adm(SRC.admin, T, { action: 'viewPin', org: '_test', carId: 'car1' }, 'testTok');
    ck('  _test 출입 계정 → 403(정하기는 되지만 보기는 마스터만)', tt.code, 403);
    const tm = await adm(SRC.admin, T, { action: 'viewPin', org: '_test', carId: 'car1' }, 'masterTok');
    ck('  _test 마스터 → 4321', (tm.body || {}).pin, '4321');
    const bad = await view(S, { carId: 'car1', staffId: 'st1' });
    ck('  차량·직원 둘 다 주면 400', bad.code, 400);
  }

  console.log('\n════ ④ 옛 PIN · 옮겨 붙인 암호문 · 해시와 안 맞는 암호문');
  {
    const O = st({ ['driverPins/' + ORG + '_car2']: { org: ORG, carId: 'car2', pinHash: hashOf('1111', ORG), updatedAt: 1 } });
    const r = await view(O, { carId: 'car2' });
    ck('★ 옛 PIN(암호문 없음) → 200 why old · 안내 글', r.code + '/' + r.body.why + '/' + r.body.message,
       '200/old/예전에 정한 PIN 이라 보이지 않아요 — 한 번 다시 정하면 그다음부터 보여요');
    ck('  옛 PIN 응답에 pin 칸 0', 'pin' in r.body, false);
    /* car1 암호문을 car2 문서에 옮겨 붙이면 풀리지 않는다(AAD) */
    await adm(SRC.admin, O, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    O.docs['driverPins/' + ORG + '_car2'].pinSeal = dpin(O, 'car1').pinSeal;
    O.docs['driverPins/' + ORG + '_car2'].pinHash = hashOf('2468', ORG);   /* 해시까지 맞춰도 AAD 가 막는다 */
    const mv = await view(O, { carId: 'car2' });
    ck('★ 남의 문서 암호문을 옮겨 붙이면 → old', mv.body.why, 'old');
    /* 해시만 바뀐 채(암호문이 옛 PIN) → 돌려주지 않는다 */
    O.docs['driverPins/' + ORG + '_car1'].pinHash = hashOf('8642', ORG);
    const mm = await view(O, { carId: 'car1' });
    ck('★ 해시와 안 맞는 암호문 → old(엉뚱한 4자리 0)', mm.body.why + '/' + ('pin' in mm.body), 'old/false');
    /* 비밀(OTP_SECRET)이 바뀌면 못 푼다 → old */
    const K = st(); await adm(SRC.admin, K, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    K.env.OTP_SECRET = 'OTHER-SECRET';
    const kk = await view(K, { carId: 'car1' });
    ck('  비밀이 바뀌면 → old', kk.body.why, 'old');
    const np = await view(st(), { carId: 'car9' });
    ck('  PIN 없는 차량 → 404 nopin', np.code + '/' + np.body.why, '404/nopin');
    const r0 = await view(st(), { staffId: 'st9' });
    ck('  PIN 없는 직원 → 404 nopin', r0.code + '/' + r0.body.why, '404/nopin');
  }

  console.log('\n════ ⑤ 직원·도우미 · 기록 한 줄');
  {
    S.logs.length = 0;
    const s1 = await view(S, { staffId: 'st1' });
    ck('★ 직원 PIN → 1357', s1.code + '/' + s1.body.pin, '200/1357');
    S.docs['orgs/' + ORG + '/drivers/hlp_' + ORG + '_st1'] = { role: 'helper', staffId: 'st1', carId: 'car1', ownerUid: OWNER };
    const s2 = await view(S, { staffId: 'st1' }, 'masterTok');
    ck('★ 동승 도우미(배정 있음) → 1357', s2.body.pin, '1357');
    await view(S, { carId: 'car1' });
    const pv = S.logs.filter((l) => l.indexOf('[pin-view]') === 0);
    ck('기록 셋 — staff/owner · helper/master · driver/owner', pv.join(' | '),
       '[pin-view] org=' + ORG + ' kind=staff by=owner | [pin-view] org=' + ORG + ' kind=helper by=master | [pin-view] org=' + ORG + ' kind=driver by=owner');
    const all = JSON.stringify(S.logs);
    ck('★ 기록 어디에도 PIN(2468·1357) 0', all.indexOf('2468') + '/' + all.indexOf('1357'), '-1/-1');
    ck('★ 기록에 암호문·비밀·해시 0', [dpin(S, 'car1').pinSeal.slice(3, 20), SECRET, hashOf('2468', ORG).slice(0, 16)].filter((x) => all.indexOf(x) >= 0).length, 0);
    const O = st({ ['staffPins/' + ORG + '_st5']: { org: ORG, staffId: 'st5', pinHash: hashOf('5555', ORG), updatedAt: 1 } });
    O.logs.length = 0;
    const so = await view(O, { staffId: 'st5' });
    ck('  옛 직원 PIN → old · 기록에 old=1', so.body.why + '/' + O.logs.filter((l) => /\[pin-view\].*kind=staff by=owner old=1/.test(l)).length, 'old/1');
  }

  console.log('\n════ ⑥ 지우기·기기 풀기');
  {
    const D = st(); await adm(SRC.admin, D, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    await adm(SRC.admin, D, { action: 'setStaffPin', org: ORG, staffId: 'st1', pin: '1357' });
    D.docs['driverDevices/' + ORG + '_car1'] = { org: ORG, carId: 'car1', deviceId: 'X' };
    D.docs['driverDevices/' + ORG + '_hlp_st1'] = { org: ORG, staffId: 'st1', deviceId: 'Y' };
    D.docs['driverDevices/' + ORG + '_kiosk'] = { org: ORG, deviceId: 'Z' };
    const h0 = dpin(D, 'car1').pinHash;
    const u1 = await adm(SRC.admin, D, { action: 'unbindDevice', org: ORG, carId: 'car1' });
    ck('★ 기사 기기 풀기 200 · 암호문 지움 · 해시 그대로', u1.code + '/' + ('pinSeal' in dpin(D, 'car1')) + '/' + (dpin(D, 'car1').pinHash === h0), '200/false/true');
    ck('  기기 문서도 지움', 'driverDevices/' + ORG + '_car1' in D.docs, false);
    const vv = await view(D, { carId: 'car1' });
    ck('  풀고 나면 보기 → old(다시 정하면 보인다)', vv.body.why, 'old');
    const L = await call(SRC.drv, D, { action: 'login', orgCode: '123456', pin: '2468', deviceId: 'DEV-9' }, null, '1.2.3.7');
    ck('  그래도 로그인은 된다(해시)', L.code, 200);
    const u2 = await adm(SRC.admin, D, { action: 'unbindDevice', org: ORG, staffId: 'st1' });
    ck('★ 직원 기기 풀기 → 암호문 지움 · 해시 그대로', u2.code + '/' + ('pinSeal' in spin(D, 'st1')) + '/' + !!spin(D, 'st1').pinHash, '200/false/true');
    const u3 = await adm(SRC.admin, D, { action: 'unbindDevice', org: ORG, kiosk: true });
    ck('  출석 기기 풀기 — PIN 문서 손대지 않음', u3.code + '/' + JSON.stringify(Object.keys(spin(D, 'st1')).sort()), '200/["org","pinHash","staffId","updatedAt"]');
    await adm(SRC.admin, D, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    ck('  다시 정하면 또 보인다', (await view(D, { carId: 'car1' })).body.pin, '2468');
    await adm(SRC.admin, D, { action: 'removeDriverPin', org: ORG, carId: 'car1' });
    ck('★ PIN 지우기 → 문서째(암호문 포함) 없음 · 보기 404', !!dpin(D, 'car1') + '/' + (await view(D, { carId: 'car1' })).code, 'false/404');
    await adm(SRC.admin, D, { action: 'setStaffPin', org: ORG, staffId: 'st1', pin: '1357' });
    await adm(SRC.admin, D, { action: 'removeStaffPin', org: ORG, staffId: 'st1' });
    ck('★ 직원 PIN 지우기 → 문서째 없음 · 보기 404', !!spin(D, 'st1') + '/' + (await view(D, { staffId: 'st1' })).code, 'false/404');
  }

  console.log('\n════ ⑦ 옛 자료 옮기기 · driverInfo · 만료 업체');
  {
    const M = st();
    await adm(SRC.admin, M, { action: 'migrateDriverData', org: ORG, cars: [{ carId: 'car3', pin: '3333' }] });
    await adm(SRC.admin, M, { action: 'migrateStaffPins', org: ORG, staff: [{ staffId: 'st3', pin: '4444' }] });
    ck('옮기기도 암호문을 둔다(기사·직원) → 보기 됨', (await view(M, { carId: 'car3' })).body.pin + '/' + (await view(M, { staffId: 'st3' })).body.pin, '3333/4444');
    M.docs['driverPins/' + ORG + '_car4'] = { org: ORG, carId: 'car4', pinHash: hashOf('7777', ORG), updatedAt: 1 };
    const di = await adm(SRC.admin, M, { action: 'driverInfo', org: ORG });
    ck('★ driverInfo canView — 새 PIN 참 · 옛 PIN 거짓', di.body.info.car3.canView + '/' + di.body.info.car4.canView, 'true/false');
    ck('  driverInfo 응답에 암호문·PIN 0', /pinSeal|v1\.|3333/.test(JSON.stringify(di.body)), false);
    const X = st(null, { approved: true, withdrawn: false, paidUntil: NOW - DAY, plan: 'paid' });
    X.docs['driverPins/' + ORG + '_car1'] = { org: ORG, carId: 'car1', pinHash: hashOf('2468', ORG), updatedAt: 1 };
    const xs = await adm(SRC.admin, X, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    ck('  만료 업체 — 정하기는 종전대로 403 expired', xs.code + '/' + xs.body.why, '403/expired');
    const xv = await view(X, { carId: 'car1' });
    ck('  만료 업체 — 보기는 읽기라 열림(옛 PIN 이면 old)', xv.code + '/' + xv.body.why, '200/old');
  }

  console.log('\n════ ⑧ 소스 약속');
  {
    const A = LF(SRC.admin);
    const envs = (s) => Array.from(new Set((s.match(/process\.env\.[A-Z_]+/g) || []))).sort().join(',');
    ck('★ 새 환경변수 0 (admin-account env 목록 같음)', envs(A) === envs(OLD_ADM), true);
    ck('  키 = OTP_SECRET 에서 HKDF-SHA256 · 용도 글자 pin-view', /hkdfSync\('sha256'/.test(A) && /'pin-view'/.test(A) && /aes-256-gcm/.test(A), true);
    ck('  규칙(firestore.rules) ' + OLD_REF + ' 과 같음', LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8')).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === gshow(OLD_REF, 'firestore.rules'), true);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
    { const RU = fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8');
      ck('  규칙 — driverPins 는 if false · staffPins·pinSeal 글자 0(앱 접근 = 거부)',
         /match \/driverPins\/\{id\}\s+\{ allow read, write: if false; \}/.test(RU) && !/staffPins|pinSeal/.test(RU), true); }
    ck('  viewPin 은 canManage 를 안 쓴다(소유자·마스터만)', /const by = isMaster \? 'master' : \(\(await isOwnerOf\(org\)\) \? 'owner' : ''\);/.test(A), true);
    const APP = THIS_REF ? gshow(THIS_REF, 'index.html') : LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
    const fnA = APP.slice(APP.indexOf('async function viewPinShow('), APP.indexOf('async function driverAcctApi('));
    ck('★ 앱 — 10초 뒤 가림 · 복사 단추 0 · 기기 칸 0', /}, 10000\);/.test(fnA) && !/clipboard|복사|localStorage/.test(fnA), true);
    ck('★ 앱 — 기사 카드·직원 창에 「👁 PIN 보기」', (APP.match(/👁 PIN 보기<\/button>/g) || []).length, 2);
    ck('  앱 — 옛 PIN 안내 글 한 벌', /var PIN_VIEW_OLD = '예전에 정한 PIN 이라 보이지 않아요 — 한 번 다시 정하면 그다음부터 보여요';/.test(APP), true);
    ck('  앱 — 「PIN 값은 서버에만 있어요」 글 0', APP.indexOf('PIN 값은 서버에만 있어요'), -1);
    ck('  APP_VERSION = version.json = 369', ((/const APP_VERSION = (\d+);/.exec(APP) || [])[1]) + '/'
       + JSON.parse(THIS_REF ? gshow(THIS_REF, 'version.json') : fs.readFileSync(COS_ROOT + '/version.json', 'utf8')).version, '369/369');
  }

  console.log('\n' + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('✘ 터짐', e && e.stack); process.exit(1); });
