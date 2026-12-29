/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드90-H2(v370) — 90-H 판단 ②③ 보완 (사장님 12-09 12:04 「권고대로」 · 가짜 firebase-admin · 실서버 0)
   ② 「📱 기기 풀기」 때 pinSeal 을 지우지 않는다 → 기기 풀기 뒤에도 「👁 PIN 보기」 그대로(기사·직원) ·
      암호문이 바뀌는 때는 PIN 지우기(문서째 → 404)·PIN 바꾸기(새 4자리)뿐
   ③ viewPin — 마스터 · 그 업체 승인 소유자 + **아이디가 `_test` 로 끝나는 시험 업체에 한해** 테스트 출입 계정(by=test) ·
      정식 업체는 출입 계정 403 그대로 · 남의 업체·기사·도우미·출석 기기 403 그대로
   ④ 로그인(driver-auth) 60bd162 와 바이트 같음 · 규칙 0줄 · 판정 글자 /_test$/ = lib/live-core.js isLiveTestOrg
   ★ 대조: 90-H(60bd162) 판은 기기 풀기 뒤 old · 시험 업체 출입 계정 403 이었다. */
const cp = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
/* ★ 94-B: 이 묶음은 90-H2(v370) 회차 기록 — 「driver-auth 가 60bd162 와 바이트 같음」은 그 커밋 서버 글로 잰다(94-B 가 자정 퇴근으로 driver-auth 를 고침) */
process.env.COS_API_NEW_REF = process.env.COS_API_NEW_REF || require('./thisref.js').thisRef(370) || '';
const E = require('./drvenv.js');
const { SRC, makeState, call } = E;
const { thisRef } = require('./thisref.js');
const LF = (s) => String(s).split('\r\n').join('\n');
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const H_REF = '60bd162';
const OLD_ADM = gshow(H_REF, 'api/admin-account.js');
const THIS_REF = thisRef(370);

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 60) + (ok ? '' : '   (기대 ' + want + ')')); };
const SECRET = 'SEKRIT-TEST';
const NOW = Date.UTC(2026, 9, 31, 11, 20, 0), DAY = 86400000;
const LIVE = { approved: true, withdrawn: false, paidUntil: NOW + 30 * DAY, plan: 'paid' };

function st(org) {
  const S = makeState();
  S.tokens = {
    ownerTok:  { uid: 'OWNER1', firebase: { sign_in_provider: 'password' } },
    owner2Tok: { uid: 'OWNER2', firebase: { sign_in_provider: 'password' } },
    masterTok: { uid: 'MASTER1', firebase: { sign_in_provider: 'password' } },
    testTok:   { uid: 'TESTER', firebase: { sign_in_provider: 'password' } },
    test0Tok:  { uid: 'TESTER0', firebase: { sign_in_provider: 'password' } },
    drvTok:    { uid: 'drv_' + org + '_car1', driver: true, org: org, carId: 'car1', firebase: { sign_in_provider: 'custom' } },
    hlpTok:    { uid: 'hlp_' + org + '_st1', helper: true, org: org, staffId: 'st1', firebase: { sign_in_provider: 'custom' } },
    kskTok:    { uid: 'ksk_' + org, kiosk: true, org: org, firebase: { sign_in_provider: 'custom' } }
  };
  Object.assign(S.docs, {
    'admins/MASTER1': { role: 'master' },
    'users/OWNER1': Object.assign({ orgId: org }, LIVE),
    'users/OWNER2': Object.assign({ orgId: 'academy_other' }, LIVE),
    'users/TESTER': { orgId: 'academy_x', approved: true, withdrawn: false, testAccess: true, paidUntil: NOW + DAY },
    'users/TESTER0': { orgId: 'academy_y', approved: true, withdrawn: false, testAccess: false, paidUntil: NOW + DAY },
    ['users/drv_' + org + '_car1']: { role: 'driver', driverOrg: org, carId: 'car1' },
    ['users/hlp_' + org + '_st1']: { role: 'helper', driverOrg: org, staffId: 'st1' },
    'orgCodes/123456': { orgId: org, createdAt: 1 }
  });
  return S;
}
const adm = (src, S, body, tok) => call(src, S, body, tok || 'ownerTok', '1.2.3.4');
const dpin = (S, org) => S.docs['driverPins/' + org + '_car1'];

(async () => {
  const ORG = 'academy_owner1';
  console.log('════ ② 기기 풀기 뒤에도 보기 그대로');
  {
    /* 대조 — 90-H 판은 지웠다 */
    const O = st(ORG); await adm(OLD_ADM, O, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    await adm(OLD_ADM, O, { action: 'unbindDevice', org: ORG, carId: 'car1' });
    ck('[대조 60bd162] 기기 풀기 뒤 → old', (await adm(OLD_ADM, O, { action: 'viewPin', org: ORG, carId: 'car1' })).body.why, 'old');
    const S = st(ORG);
    await adm(SRC.admin, S, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '2468' });
    await adm(SRC.admin, S, { action: 'setStaffPin', org: ORG, staffId: 'st1', pin: '1357' });
    S.docs['driverDevices/' + ORG + '_car1'] = { org: ORG, carId: 'car1', deviceId: 'X' };
    S.docs['driverDevices/' + ORG + '_hlp_st1'] = { org: ORG, staffId: 'st1', deviceId: 'Y' };
    const seal0 = dpin(S, ORG).pinSeal;
    const u1 = await adm(SRC.admin, S, { action: 'unbindDevice', org: ORG, carId: 'car1' });
    ck('★ 기사 기기 풀기 200 · 기기 문서 지움 · 암호문 그대로', u1.code + '/' + (('driverDevices/' + ORG + '_car1') in S.docs) + '/' + (dpin(S, ORG).pinSeal === seal0), '200/false/true');
    ck('★ 기사 — 기기 풀기 뒤 보기 = 2468', (await adm(SRC.admin, S, { action: 'viewPin', org: ORG, carId: 'car1' })).body.pin, '2468');
    await adm(SRC.admin, S, { action: 'unbindDevice', org: ORG, staffId: 'st1' });
    ck('★ 직원 — 기기 풀기 뒤 보기 = 1357', (await adm(SRC.admin, S, { action: 'viewPin', org: ORG, staffId: 'st1' })).body.pin, '1357');
    await adm(SRC.admin, S, { action: 'setDriverPin', org: ORG, carId: 'car1', pin: '8642' });
    ck('★ PIN 바꾸기 뒤 → 새 4자리 · 암호문 바뀜', (await adm(SRC.admin, S, { action: 'viewPin', org: ORG, carId: 'car1' })).body.pin + '/' + (dpin(S, ORG).pinSeal !== seal0), '8642/true');
    await adm(SRC.admin, S, { action: 'removeDriverPin', org: ORG, carId: 'car1' });
    const v = await adm(SRC.admin, S, { action: 'viewPin', org: ORG, carId: 'car1' });
    ck('★ PIN 지우기 뒤 → 404 nopin(문서째)', v.code + '/' + v.body.why, '404/nopin');
    ck('  admin-account 에 pinSealDrop 글자 0(칸만 지우는 길 없앰)', /pinSealDrop/.test(SRC.admin), false);
  }

  console.log('\n════ ③ 시험 업체(_test 끝)만 테스트 출입 계정 허용');
  for (const [org, okTest] of [['logistics_test', true], ['_test', true], ['academy_test', true], ['freezon', false], ['academy_acme', false], ['a_test_b', false]]) {
    const S = st(org);
    await adm(SRC.admin, S, { action: 'setDriverPin', org: org, carId: 'car1', pin: '4321' }, 'masterTok');
    S.logs.length = 0;
    const r = await adm(SRC.admin, S, { action: 'viewPin', org: org, carId: 'car1' }, 'testTok');
    ck((okTest ? '★ ' : '  ') + org + ' · 테스트 출입 계정 → ' + (okTest ? '4321 · by=test' : '403'),
       okTest ? (r.code + '/' + r.body.pin + '/' + S.logs.filter((l) => /^\[pin-view\] org=\S+ kind=driver by=test$/.test(l)).length) : (r.code + '/' + ('pin' in (r.body || {}))),
       okTest ? '200/4321/1' : '403/false');
    if (org === 'logistics_test') {
      const r0 = await adm(SRC.admin, S, { action: 'viewPin', org: org, carId: 'car1' }, 'test0Tok');
      ck('  logistics_test · 출입 꺼진 계정 → 403', r0.code, 403);
      const rm = await adm(SRC.admin, S, { action: 'viewPin', org: org, carId: 'car1' }, 'masterTok');
      ck('  logistics_test · 마스터 → 4321 · by=master', rm.body.pin + '/' + S.logs.some((l) => / by=master$/.test(l)), '4321/true');
    }
  }
  {
    const org = 'academy_owner1'; const S = st(org);
    await adm(SRC.admin, S, { action: 'setDriverPin', org: org, carId: 'car1', pin: '2468' });
    ck('  정식 업체 소유자 → 2468 · by=owner', (await adm(SRC.admin, S, { action: 'viewPin', org: org, carId: 'car1' })).body.pin + '/' + S.logs.some((l) => / by=owner$/.test(l)), '2468/true');
    for (const [tok, name] of [['owner2Tok', '남의 업체 소유자'], ['drvTok', '기사'], ['hlpTok', '도우미'], ['kskTok', '출석 기기']]) {
      const x = await adm(SRC.admin, S, { action: 'viewPin', org: org, carId: 'car1' }, tok);
      ck('★ ' + name + ' → 403 그대로', x.code + '/' + ('pin' in (x.body || {})), '403/false');
    }
    const T = st('logistics_test');
    await adm(SRC.admin, T, { action: 'setDriverPin', org: 'logistics_test', carId: 'car1', pin: '4321' }, 'masterTok');
    for (const [tok, name] of [['drvTok', '기사'], ['kskTok', '출석 기기']]) {
      const x = await adm(SRC.admin, T, { action: 'viewPin', org: 'logistics_test', carId: 'car1' }, tok);
      ck('  시험 업체에서도 ' + name + ' → 403', x.code, 403);
    }
    const all = JSON.stringify(S.logs.concat(T.logs));
    ck('  기록에 PIN(2468·4321) 0', all.indexOf('2468') + '/' + all.indexOf('4321'), '-1/-1');
  }

  console.log('\n════ ④ 바뀌지 않은 것');
  {
    ck('★ 로그인(driver-auth.js) 60bd162 와 바이트 같음', LF(SRC.drv) === gshow(H_REF, 'api/driver-auth.js'), true);
    ck('  규칙(firestore.rules) 60bd162 과 같음', LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8')).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === gshow(H_REF, 'firestore.rules'), true);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
    const A = LF(SRC.admin);
    const rgx = (A.match(/async function isTestAccessFor\(org\) \{\n\s*if \(!org \|\| !(\/[^/]+\/)\.test\(org\)\)/) || [])[1];
    const lv = (LF(fs.readFileSync(COS_ROOT + '/lib/live-core.js', 'utf8')).match(/export function isLiveTestOrg\(org\) \{ return (\/[^/]+\/)\.test/) || [])[1];
    ck('  판정 글자 — isTestAccessFor = live-core isLiveTestOrg = /_test$/', rgx + ' ' + lv, '/_test$/ /_test$/');
    ck('  viewPin 판정 줄', /const by = isMaster \? 'master' : \(\(await isOwnerOf\(org\)\) \? 'owner' : \(\(await isTestAccessFor\(org\)\) \? 'test' : ''\)\);/.test(A), true);
    const envs = (s) => Array.from(new Set(s.match(/process\.env\.[A-Z_]+/g) || [])).sort().join(',');
    ck('  새 env 0', envs(A) === envs(OLD_ADM), true);
    const APP = THIS_REF ? gshow(THIS_REF, 'index.html') : LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
    ck('  문답 — 「기기 풀기 뒤 안 보여요」 글 0', APP.indexOf('「📱 기기 풀기」를 한 뒤에도 다시 정할 때까지 안 보여요'), -1);
    ck('  APP_VERSION = version.json = 370', ((/const APP_VERSION = (\d+);/.exec(APP) || [])[1]) + '/' + JSON.parse(THIS_REF ? gshow(THIS_REF, 'version.json') : fs.readFileSync(COS_ROOT + '/version.json', 'utf8')).version, '370/370');
  }

  console.log('\n' + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('✘ 터짐', e && e.stack); process.exit(1); });
