/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '../..').replace(/\\/g, '/');
/* 코스로드88-A(v356) 규칙 — `sysHealth/{id}`(코스 AI 운영 상태)는 **마스터만 읽고** 아무도 못 쓴다.
   ① 마스터 읽기 허용 · 업체 소유자·기사·도우미·출석 기기·로그인 안 함 읽기 거부
   ② 쓰기·고치기·지우기 — 마스터 포함 **전부 거부**(서버 Admin SDK 만)
   ③ 대조 — 같은 검사로 허용이 잡힌다 · 다른 규칙은 그대로(소유자 data/members 읽기 허용) */
import fs from 'fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection } from 'firebase/firestore';

const lf = (s) => String(s).split(String.fromCharCode(13) + String.fromCharCode(10)).join(String.fromCharCode(10));
process.chdir(COS_ROOT + '/tests/rulestest');
const RULES = lf(fs.readFileSync('firestore.rules', 'utf8'));
let pass = 0, fail = 0;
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
const now = Date.now(), DAY = 86400000;
const env = await initializeTestEnvironment({
  projectId: 'cos-88a', firestore: { host: '127.0.0.1', port: 8988, rules: RULES }
});
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, 'admins', 'MASTER'), { role: 'master' });
  await setDoc(doc(db, 'users', OWNER), { orgId: ORG, bizType: 'academy', approved: true, withdrawn: false, paidUntil: now + 30 * DAY, plan: 'paid' });
  await setDoc(doc(db, 'users', DRV), { role: 'driver', driverOrg: ORG, ownerUid: OWNER, carId: 'car1' });
  await setDoc(doc(db, 'users', HLP), { role: 'helper', driverOrg: ORG, ownerUid: OWNER, staffId: 'st1' });
  await setDoc(doc(db, 'orgs', ORG, 'drivers', DRV), { carId: 'car1', ownerUid: OWNER, createdAt: now });
  await setDoc(doc(db, 'orgs', ORG, 'data', 'members'), { value: '[]', updatedAt: now });
  await setDoc(doc(db, 'sysHealth', 'ai'), { lastFailAt: now, kind: 'credit', count24h: 1, lastOkAt: now - DAY });
});
const asOwner = () => env.authenticatedContext(OWNER, {}).firestore();
const asDrv = () => env.authenticatedContext(DRV, { driver: true, org: ORG, carId: 'car1' }).firestore();
const asHelper = () => env.authenticatedContext(HLP, { helper: true, org: ORG, staffId: 'st1' }).firestore();
const asKiosk = () => env.authenticatedContext(KSK, { kiosk: true, org: ORG }).firestore();
const asAnon = () => env.unauthenticatedContext().firestore();
const asMaster = () => env.authenticatedContext('MASTER', {}).firestore();

console.log('════ ① 읽기 — 마스터만');
await t('마스터 → sysHealth/ai 읽기', 'allow', () => getDoc(doc(asMaster(), 'sysHealth', 'ai')), 'sh.read.master');
for (const [who, db] of [['업체 소유자', asOwner()], ['기사', asDrv()], ['도우미', asHelper()], ['출석 기기', asKiosk()], ['로그인 안 함', asAnon()]]) {
  await t(who + ' → 읽기', 'deny', () => getDoc(doc(db, 'sysHealth', 'ai')), 'sh.read.' + who);
  await t(who + ' → 목록', 'deny', () => getDocs(collection(db, 'sysHealth')), 'sh.list.' + who);
}

console.log('\n② 쓰기 — 마스터 포함 전부 거부(서버만)');
for (const [who, db] of [['마스터', asMaster()], ['업체 소유자', asOwner()], ['기사', asDrv()], ['도우미', asHelper()], ['출석 기기', asKiosk()], ['로그인 안 함', asAnon()]]) {
  /* ★ 쓰기가 열리면 「멈췄다」 줄을 거짓으로 끄거나 켤 수 있다 */
  await t(who + ' → 쓰기(성공으로 덮기)', 'deny', () => setDoc(doc(db, 'sysHealth', 'ai'), { lastOkAt: now + 1 }), 'sh.write.' + who);
  await t(who + ' → 고치기', 'deny', () => updateDoc(doc(db, 'sysHealth', 'ai'), { kind: 'x' }), 'sh.update.' + who);
  await t(who + ' → 지우기', 'deny', () => deleteDoc(doc(db, 'sysHealth', 'ai')), 'sh.delete.' + who);
}

console.log('\n③ 대조 · 규칙 글');
await t('소유자 → 자기 업체 data/members 읽기(다른 규칙 그대로)', 'allow', () => getDoc(doc(asOwner(), 'orgs', ORG, 'data', 'members')), 'contrast.ownerReadMembers');
await t('기사 → 자기 배정 문서 읽기', 'allow', () => getDoc(doc(asDrv(), 'orgs', ORG, 'drivers', DRV)), 'contrast.drvReadOwn');
ck('`match /sysHealth/{id}` 한 곳', (RULES.match(/match \/sysHealth\/\{id\}/g) || []).length, 1);
ck('규칙 줄 수(632 + 8줄)', RULES.replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))").split(String.fromCharCode(10)).length, 641);

fs.writeFileSync('t88a_table.json', JSON.stringify(table, null, 1));
console.log('\n' + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass + '건' : '✔ ' + pass + '/' + pass + ' 전부 통과') + '  (표: t88a_table.json)');
await env.cleanup();
process.exit(fail ? 1 : 0);
