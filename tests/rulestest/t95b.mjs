/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '../..').replace(/\\/g, '/');
/* 코스로드95-B(v449) 규칙 — 사고 장소 찾기 하루 셈 `accAddr/{업체}_{차량}` 이 「규칙 없음 = 거부」인지 실제 규칙으로 확인한다.
   ★ 쓰기·지우기가 열리면 하루 5번 한도를 스스로 풀 수 있다 · 규칙 파일은 한 줄도 안 바꿨다(글자 0회) */
import fs from 'fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc, updateDoc, collection, getDocs } from 'firebase/firestore';

const lf = (s) => String(s).split(String.fromCharCode(13) + String.fromCharCode(10)).join(String.fromCharCode(10));
const RULES = lf(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8'));
let pass = 0, fail = 0;
async function t(label, want, fn) {
  let got;
  try { await (want === 'allow' ? assertSucceeds(fn()) : assertFails(fn())); got = want; }
  catch (e) { got = (want === 'allow' ? 'deny' : 'allow'); }
  if (got === want) { pass++; console.log('  ✔ ' + (want === 'allow' ? '허용' : '거부') + '  ' + label); }
  else { fail++; console.log('  ✘ ' + (want === 'allow' ? '허용기대→거부' : '거부기대→허용') + '  ' + label); }
}
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + label + '   ' + got + (ok ? '' : '   (기대 ' + want + ')')); };
const ORG = 'delivery_acme', OWNER = 'delivery_acme';
const DRV = 'drv_delivery_acme_car1', HLP = 'hlp_delivery_acme_st1', KSK = 'ksk_delivery_acme';
const now = Date.now(), DAY = 86400000, DOC = ORG + '_car1';
const env = await initializeTestEnvironment({ projectId: 'cos-95b', firestore: { host: '127.0.0.1', port: 8988, rules: RULES } });
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, 'users', OWNER), { orgId: ORG, bizType: 'delivery', approved: true, withdrawn: false, paidUntil: now + 30 * DAY, plan: 'paid' });
  await setDoc(doc(db, 'users', DRV), { role: 'driver', driverOrg: ORG, ownerUid: OWNER, carId: 'car1' });
  await setDoc(doc(db, 'users', HLP), { role: 'helper', driverOrg: ORG, ownerUid: OWNER, staffId: 'st1' });
  await setDoc(doc(db, 'orgs', ORG, 'drivers', DRV), { carId: 'car1', ownerUid: OWNER, createdAt: now });
  await setDoc(doc(db, 'orgs', ORG, 'data', 'members'), { value: '[]', updatedAt: now });
  await setDoc(doc(db, 'accAddr', DOC), { day: '2026-12-28', n: 5, org: ORG });
});
const roles = [['업체 소유자', env.authenticatedContext(OWNER, {}).firestore()], ['기사', env.authenticatedContext(DRV, { driver: true, org: ORG, carId: 'car1' }).firestore()],
  ['도우미', env.authenticatedContext(HLP, { helper: true, org: ORG, staffId: 'st1' }).firestore()], ['출석 기기', env.authenticatedContext(KSK, { kiosk: true, org: ORG }).firestore()],
  ['마스터 계정', env.authenticatedContext('MASTER', {}).firestore()], ['로그인 안 함', env.unauthenticatedContext().firestore()]];
console.log('════ ① `accAddr` — 누구도 못 읽고 못 쓴다(규칙 없음 = 거부)');
for (const [who, db] of roles) {
  await t(who + ' → 읽기', 'deny', () => getDoc(doc(db, 'accAddr', DOC)));
  await t(who + ' → 쓰기(셈 0 으로)', 'deny', () => setDoc(doc(db, 'accAddr', DOC), { day: '2026-12-28', n: 0, org: ORG }));
  await t(who + ' → 고치기', 'deny', () => updateDoc(doc(db, 'accAddr', DOC), { n: 0 }));
  await t(who + ' → 지우기(한도 풀기)', 'deny', () => deleteDoc(doc(db, 'accAddr', DOC)));
  await t(who + ' → 목록', 'deny', () => getDocs(collection(db, 'accAddr')));
}
console.log('\n════ ② 대조 — 같은 규칙에서 소유자의 자기 업체 자료 읽기는 허용');
await t('업체 소유자 → data/members 읽기', 'allow', () => getDoc(doc(roles[0][1], 'orgs', ORG, 'data', 'members')));
console.log('\n════ ③ 규칙 파일에 `accAddr` 글자 0회');
ck('accAddr 글자 수', (RULES.match(/accAddr/g) || []).length, 0);
await env.cleanup();
console.log('\n' + (fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
