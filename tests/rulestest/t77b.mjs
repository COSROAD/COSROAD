/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '../..').replace(/\\/g, '/');
/* 코스로드77-B 규칙 — 실시간 위치 자리 넷이 **「규칙 없음 = 거부」**인지 실제 규칙으로 못 박는다.
   자리: `carLive`(차량 위치) · `liveView`(보기 토큰) · `departSent`(출발 알림 나감) · `leaveSent`(귀가 · v328)
   ★★ 넷 다 **서버(Admin SDK)만** 쓴다 — 규칙 파일에 한 글자도 없다(`rl`·`memberPins` 와 같은 방식).
   ★★ 왜 중요한가
     · `carLive` 를 **읽을 수 있으면** 남의 차(아이들 동선)를 본다 · **쓸 수 있으면** 가짜 위치를 띄운다
     · `liveView` 를 **목록**할 수 있으면 토큰(=보기 주소)을 훑어 남의 아이 위치를 본다
     · `departSent`·`leaveSent` 를 쓰거나 지울 수 있으면 알림을 **조용히 막거나 두 번** 보낸다
   여섯 역할 × 네 자리 × 다섯 동작(읽기·목록·만들기·고치기·지우기) = **120칸 전부 거부** + 대조 2.
   ★ 규칙 파일은 **한 줄도 안 바꿨다**(아래 ④에서 줄 수까지 센다). */
import fs from 'fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc, updateDoc, collection, getDocs } from 'firebase/firestore';

const lf = (s) => String(s).split(String.fromCharCode(13) + String.fromCharCode(10))
  .join(String.fromCharCode(10));
const RULES = lf(fs.readFileSync('firestore.rules', 'utf8'));

/* 88-A(v356)가 더한 `sysHealth` 칸(8줄)은 빼고 센다 — 그 회차 묶음(t88a)이 641 을 잰다 */
const RULES_NO88 = RULES.replace(/\n\n    \/\/ ── sysHealth\/\{id\}[\s\S]*?match \/sysHealth\/\{id\} \{[\s\S]*?\n    \}\n/, '\n').replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))");   /* 93-B 가 더한 탈퇴 세 칸(본인 막음 목록 끝 줄)도 빼고 센다 — t93b 가 잰다 */

let pass = 0, fail = 0, cells = 0;
const table = {};
async function t(label, want, fn, key) {
  let got;
  try { await (want === 'allow' ? assertSucceeds(fn()) : assertFails(fn())); got = want; }
  catch (e) { got = (want === 'allow' ? 'deny' : 'allow'); }
  if (key) table[key] = got;
  if (got === want) { pass++; console.log('  ✔ ' + (want === 'allow' ? '허용' : '거부') + '  ' + label); }
  else { fail++; console.log('  ✘ ' + (want === 'allow' ? '허용기대→거부' : '거부기대→허용') + '  ' + label); }
}
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) { pass++; console.log('  ✔ ' + label + '   ' + got); }
  else { fail++; console.log('  ✘ ' + label + '   ' + got + '   (기대 ' + want + ')'); }
};

const ORG = 'cosroad_acme', OWNER = 'cosroad_acme';
const DRV = 'drv_cosroad_acme_car1', HLP = 'hlp_cosroad_acme_st1', KSK = 'ksk_cosroad_acme';
const TOK = 'a1B2c3D4e5F6g7H8i9J0kL';
const now = Date.now(), DAY = 86400000;
/* 서버가 만드는 자리 꼴 그대로 */
const SEED = {
  carLive: [ORG + '_car1', { org: ORG, carId: 'car1', runId: 'r', leg: 'drop', day: '2026-11-30', keyHash: 'h',
                            lat: 37.45, lon: 126.7, acc: 10, at: now, eta: { 1: '15:20' }, ended: false,
                            startedAt: now, expiresAt: now + 7200000 }],
  liveView: [TOK, { org: ORG, memberId: '1', carId: 'car1', leg: 'drop', day: '2026-11-30', name: '가하은',
                    place: null, orgName: 'A', carName: '1호차', issuedAt: now, expiresAt: now + 7200000, closed: '' }],
  departSent: [ORG, { day: '2026-11-30', ids: { 1: true }, updatedAt: now }],
  leaveSent: [ORG, { day: '2026-11-30', ids: { 1: true }, updatedAt: now }]
};

const env = await initializeTestEnvironment({
  projectId: 'cos-77b', firestore: { host: '127.0.0.1', port: 8988, rules: RULES }
});
await env.clearFirestore();
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, 'users', OWNER), { orgId: ORG, bizType: 'academy', approved: true,
    withdrawn: false, paidUntil: now + 30 * DAY, plan: 'paid' });
  await setDoc(doc(db, 'users', DRV), { role: 'driver', driverOrg: ORG, ownerUid: OWNER, carId: 'car1' });
  await setDoc(doc(db, 'users', HLP), { role: 'helper', driverOrg: ORG, ownerUid: OWNER, staffId: 'st1' });
  await setDoc(doc(db, 'orgs', ORG, 'drivers', DRV), { carId: 'car1', ownerUid: OWNER, createdAt: now });
  await setDoc(doc(db, 'orgs', ORG, 'drivers', HLP), { role: 'helper', staffId: 'st1', carId: 'car1', ownerUid: OWNER });
  await setDoc(doc(db, 'orgs', ORG, 'data', 'members'), { value: '[]', updatedAt: now });
  for (const [colName, [id, d]] of Object.entries(SEED)) await setDoc(doc(db, colName, id), d);
});

const asOwner = () => env.authenticatedContext(OWNER, {}).firestore();
const asDrv = () => env.authenticatedContext(DRV, { driver: true, org: ORG, carId: 'car1' }).firestore();
const asHelper = () => env.authenticatedContext(HLP, { helper: true, org: ORG, staffId: 'st1' }).firestore();
const asKiosk = () => env.authenticatedContext(KSK, { kiosk: true, org: ORG }).firestore();
const asAnon = () => env.unauthenticatedContext().firestore();
/* 보호자 화면은 로그인 없이 연다 — 앱처럼 **익명 로그인**한 꼴도 따로 본다 */
const asAnonAuth = () => env.authenticatedContext('anon_uid', { firebase: { sign_in_provider: 'anonymous' } }).firestore();

console.log('════ ① 네 자리 × 여섯 역할 × 다섯 동작 — 전부 거부');
for (const [who, mk] of [['업체 소유자', asOwner], ['기사(그 차량)', asDrv], ['도우미(그 차량)', asHelper],
                         ['출석 기기', asKiosk], ['로그인 안 함(보호자)', asAnon], ['익명 로그인', asAnonAuth]]) {
  const db = mk();
  for (const [colName, [id, d]] of Object.entries(SEED)) {
    const k = colName + '.' + who + '.';
    cells += 5;
    await t(who + ' → ' + colName + ' 읽기', 'deny', () => getDoc(doc(db, colName, id)), k + 'get');
    await t(who + ' → ' + colName + ' 목록(훑기)', 'deny', () => getDocs(collection(db, colName)), k + 'list');
    await t(who + ' → ' + colName + ' 만들기', 'deny', () => setDoc(doc(db, colName, id + 'X'), d), k + 'create');
    await t(who + ' → ' + colName + ' 고치기', 'deny', () => updateDoc(doc(db, colName, id), { at: 1 }), k + 'update');
    await t(who + ' → ' + colName + ' 지우기', 'deny', () => deleteDoc(doc(db, colName, id)), k + 'delete');
  }
}
ck('잰 칸 수', cells, 120);

console.log('\n② ★ 대조 시험 — 같은 검사로 **허용도 잡히나**');
{
  await t('소유자 → 자기 업체 data/members 읽기', 'allow',
    () => getDoc(doc(asOwner(), 'orgs', ORG, 'data', 'members')), 'contrast.ownerReadMembers');
  await t('기사 → 자기 배정 문서 읽기', 'allow',
    () => getDoc(doc(asDrv(), 'orgs', ORG, 'drivers', DRV)), 'contrast.drvReadOwn');
}

console.log('\n③ 위치 동의 칸(`drivers/{uid}.liveConsentAt`)은 **서버만** 쓴다 — 기사가 스스로 못 적는다');
{
  await t('기사 → 자기 배정 문서에 동의 적기', 'deny',
    () => updateDoc(doc(asDrv(), 'orgs', ORG, 'drivers', DRV), { liveConsentAt: now }), 'consent.drvWrite');
  await t('도우미 → 자기 배정 문서에 동의 적기', 'deny',
    () => updateDoc(doc(asHelper(), 'orgs', ORG, 'drivers', HLP), { liveConsentAt: now }), 'consent.hlpWrite');
}

console.log('\n④ 규칙 파일에 네 자리가 **없다** (줄 수 그대로)');
{
  for (const n of ['carLive', 'liveView', 'departSent', 'leaveSent']) {
    ck('`' + n + '` 글자 수', (RULES.match(new RegExp(n, 'g')) || []).length, 0);
  }
  ck('  (대조) `carState` 는 잡힌다', (RULES.match(/match \/orgs\/\{orgId\}\/carState/g) || []).length > 0, true);
  ck('규칙 줄 수(한 줄도 안 바꿨다 · 632줄)', RULES_NO88.split(String.fromCharCode(10)).length, 633);
}

fs.writeFileSync('t77b_table.json', JSON.stringify(table, null, 1));
console.log('\n' + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass + '건'
                          : '✔ ' + pass + '/' + pass + ' 전부 통과') + '  (표: t77b_table.json)');
await env.cleanup();
process.exit(fail ? 1 : 0);
