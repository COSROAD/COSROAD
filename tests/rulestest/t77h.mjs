/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '../..').replace(/\\/g, '/');
/* 코스로드77-H(v364) 규칙 — **`liveRecvLog`(위치 받음 확인자료 · 1분 묶음 · 서버만)가 「규칙 없음 = 거부」인지** 실제 규칙으로 확인한다(t77g2 와 같은 틀).
   ★★ 왜 재나 — 위치정보법 제16조②에 따라 서버가 **자동으로** 남기는 기록이다. 앱이 **지우거나 고칠 수 있으면** 기록이 의미가 없고,
     **읽을 수 있으면** 다른 업체·보호자의 번호 끝자리가 새어 나간다. 규칙 파일에 **한 줄도 안 넣었다**(`leaveSent`·`rl`·`memberPins` 와 같은 방식).
   ★ 규칙 파일은 **한 줄도 안 바꿨다**(④에서 줄 수까지 센다). */
import fs from 'fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc, updateDoc, collection, getDocs } from 'firebase/firestore';

const lf = (s) => String(s).split(String.fromCharCode(13) + String.fromCharCode(10))
  .join(String.fromCharCode(10));
const RULES = lf(fs.readFileSync('firestore.rules', 'utf8'));

/* 88-A(v356)가 더한 `sysHealth` 칸(8줄)은 빼고 센다 — 그 회차 묶음(t88a)이 641 을 잰다 */
const RULES_NO88 = RULES.replace(/\n\n    \/\/ ── sysHealth\/\{id\}[\s\S]*?match \/sysHealth\/\{id\} \{[\s\S]*?\n    \}\n/, '\n').replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))");   /* 93-B 가 더한 탈퇴 세 칸(본인 막음 목록 끝 줄)도 빼고 센다 — t93b 가 잰다 */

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
/* 서버가 만드는 자리 꼴 그대로 — `liveRecvLog/{업체}` = { day, ids:{회원id:true} } */
const LSDOC = 'cosroad_acme_car1_drv_cosroad_acme_car1_202612081000';

const env = await initializeTestEnvironment({
  projectId: 'cos-77h', firestore: { host: '127.0.0.1', port: 8988, rules: RULES }
});
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, 'users', OWNER), { orgId: ORG, bizType: 'academy', approved: true,
    withdrawn: false, paidUntil: now + 30 * DAY, plan: 'paid' });
  await setDoc(doc(db, 'users', DRV), { role: 'driver', driverOrg: ORG, ownerUid: OWNER, carId: 'car1' });
  await setDoc(doc(db, 'users', HLP), { role: 'helper', driverOrg: ORG, ownerUid: OWNER, staffId: 'st1' });
  await setDoc(doc(db, 'orgs', ORG, 'drivers', DRV), { carId: 'car1', ownerUid: OWNER, createdAt: now });
  await setDoc(doc(db, 'orgs', ORG, 'data', 'members'), { value: '[]', updatedAt: now });
  /* 서버(Admin SDK)가 적어 둔 표시 — 사람은 이것을 못 보고 못 고치고 못 지워야 한다 */
  await setDoc(doc(db, 'liveRecvLog', LSDOC), { org: ORG, carId: 'car1', subject: DRV, source: 'Google(Fused Location Provider API)', service: 'COSROAD-LIVE', recipient: '', times: [1796700000, 1796700005], day: '2026-12-08', minute: '202612081000', expireAt: now + 183 * DAY });
  await setDoc(doc(db, 'liveRecvLog', 'cosroad_other'), { org: 'cosroad_other', carId: 'car1', subject: 'drv_x', times: [1], expireAt: now + 183 * DAY });
});

const asOwner = () => env.authenticatedContext(OWNER, {}).firestore();
const asDrv = () => env.authenticatedContext(DRV, { driver: true, org: ORG, carId: 'car1' }).firestore();
const asHelper = () => env.authenticatedContext(HLP, { helper: true, org: ORG, staffId: 'st1' }).firestore();
const asKiosk = () => env.authenticatedContext(KSK, { kiosk: true, org: ORG }).firestore();
const asAnon = () => env.unauthenticatedContext().firestore();
/* 마스터도 앱으로는 못 본다 — 서버(Admin SDK)만 쓰고 읽는 기록이다 */
const asMaster = () => env.authenticatedContext('MASTER', {}).firestore();

console.log('════ ① `liveRecvLog` — 누구도 못 읽고 못 쓴다 (규칙 없음 = 거부)');
for (const [who, db] of [['업체 소유자', asOwner()], ['기사', asDrv()], ['도우미', asHelper()],
                         ['출석 기기', asKiosk()], ['마스터 계정', asMaster()],
                         ['로그인 안 함', asAnon()]]) {
  await t(who + ' → 읽기', 'deny', () => getDoc(doc(db, 'liveRecvLog', LSDOC)), 'lr.read.' + who);
  /* ★ 쓰기가 열리면 **가짜 제공 기록**을 남길 수 있다(확인자료가 믿을 수 없게 된다) */
  await t(who + ' → 쓰기(가짜 기록)', 'deny',
    () => setDoc(doc(db, 'liveRecvLog', LSDOC), { org: ORG, carId: 'car1', subject: DRV, times: [1] }), 'lr.write.' + who);
  await t(who + ' → 고치기', 'deny',
    () => updateDoc(doc(db, 'liveRecvLog', LSDOC), { times: [] }), 'lr.update.' + who);
  await t(who + ' → 목록', 'deny', () => getDocs(collection(db, 'liveRecvLog')), 'lr.list.' + who);
  /* ★ 지우기가 열리면 **제공 기록을 없앨 수** 있다(법이 남기라는 기록) */
  await t(who + ' → 지우기(기록 없애기)', 'deny',
    () => deleteDoc(doc(db, 'liveRecvLog', LSDOC)), 'lr.delete.' + who);
}

console.log('\n② 남의 업체 문서도 같다 (업체 분리)');
{
  const o = asOwner();
  await t('소유자 → 남의 업체 표시 읽기', 'deny',
    () => getDoc(doc(o, 'liveRecvLog', 'cosroad_other')), 'lr.other.read');
  await t('소유자 → 남의 업체 표시 쓰기', 'deny',
    () => setDoc(doc(o, 'liveRecvLog', 'cosroad_other'), { day: 'x', ids: {} }), 'lr.other.write');
  await t('소유자 → 새 업체 문서 만들기', 'deny',
    () => setDoc(doc(o, 'liveRecvLog', 'cosroad_new'), { day: 'x', ids: {} }), 'lr.new.create');
}

console.log('\n③ ★ 대조 시험 — 같은 검사로 **허용도 잡히나** (검사가 살아 있나)');
{
  const o = asOwner();
  await t('소유자 → 자기 업체 data/members 읽기', 'allow',
    () => getDoc(doc(o, 'orgs', ORG, 'data', 'members')), 'contrast.ownerReadMembers');
  const d = asDrv();
  await t('기사 → 자기 배정 문서 읽기', 'allow',
    () => getDoc(doc(d, 'orgs', ORG, 'drivers', DRV)), 'contrast.drvReadOwn');
}

console.log('\n④ 규칙 파일에 `liveRecvLog` 가 **없다** (코드로도 확인 · 줄 수 그대로)');
{
  ck('`liveRecvLog` 글자 수', (RULES.match(/liveRecvLog/g) || []).length, 0);
  ck('  `match /liveRecvLog` 도 0', (RULES.match(/match \/liveRecvLog\b/g) || []).length, 0);
  ck('  같은 방식인 `liveProvideLog`(제공 기록) 도 0', (RULES.match(/liveProvideLog/g) || []).length, 0);
  ck('  같은 방식인 `leaveSent` 도 0', (RULES.match(/leaveSent/g) || []).length, 0);
  ck('  같은 방식인 `rl` 도 0', (RULES.match(/match \/rl\b/g) || []).length, 0);
  ck('  `memberPins` 도 0', (RULES.match(/memberPins/g) || []).length, 0);
  /* ★ 대조 — 규칙에 **있는** 이름은 잡힌다(검사가 글자를 정말 세고 있다) */
  ck('  (대조) `carState` 는 잡힌다', (RULES.match(/match \/orgs\/\{orgId\}\/carState/g) || []).length > 0, true);
  /* 632줄 파일 + 끝 줄바꿈 → 쪼개면 **633칸**(마지막은 빈 칸)이다 — v275 뒤 그대로 */
  ck('규칙 줄 수(한 줄도 안 바꿨다 · 632줄)', RULES_NO88.split(String.fromCharCode(10)).length, 633);
}

fs.writeFileSync('t77h_table.json', JSON.stringify(table, null, 1));
console.log('\n' + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass + '건'
                          : '✔ ' + pass + '/' + pass + ' 전부 통과') + '  (표: t77h_table.json)');
await env.cleanup();
process.exit(fail ? 1 : 0);
