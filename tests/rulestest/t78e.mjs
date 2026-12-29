/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '../..').replace(/\\/g, '/');
/* 코스로드78-E(v325) 규칙 — **`rl`(사용 횟수 세는 칸)이 「규칙 없음 = 거부」인지** 실제 규칙으로 확인한다.
   ★★ 왜 재나 — 열린 창구의 호출 수를 담는 **새 컬렉션**인데 **규칙 파일에 한 줄도 안 넣었다**
     (`memberPins` v296 · `staffPins` v280 과 **같은 방식**). Firestore 는 「맞는 규칙이 없으면
     거부」이므로 앱은 **읽지도 쓰지도 못해야** 한다 — 그 전제를 **코드가 아니라 에뮬레이터로** 못 박는다.
   ★ 왜 중요한가 — 앱이 이 칸을 쓸 수 있으면 **제한을 스스로 지워** 한도를 우회할 수 있다.
   ★ 규칙 파일은 **한 줄도 안 바꿨다**(아래 ④에서 줄 수까지 센다). */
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
/* 서버가 만드는 자리 꼴 그대로 — `rl/<창구>.<sha256(ip)>` 와 `rl/day.<창구>.<날짜>` */
const IPDOC = 'kakao-search.' + 'a'.repeat(64);
const DAYDOC = 'day.helper-chat.2026-11-29';

const env = await initializeTestEnvironment({
  projectId: 'cos-78e', firestore: { host: '127.0.0.1', port: 8988, rules: RULES }
});
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, 'users', OWNER), { orgId: ORG, bizType: 'academy', approved: true,
    withdrawn: false, paidUntil: now + 30 * DAY, plan: 'paid' });
  await setDoc(doc(db, 'users', DRV), { role: 'driver', driverOrg: ORG, ownerUid: OWNER, carId: 'car1' });
  await setDoc(doc(db, 'users', HLP), { role: 'helper', driverOrg: ORG, ownerUid: OWNER, staffId: 'st1' });
  await setDoc(doc(db, 'orgs', ORG, 'drivers', DRV), { carId: 'car1', ownerUid: OWNER, createdAt: now });
  await setDoc(doc(db, 'orgs', ORG, 'data', 'members'), { value: '[]', updatedAt: now });
  /* 서버(Admin SDK)가 적어 둔 세기 — 사람은 이것을 못 보고 못 지워야 한다 */
  await setDoc(doc(db, 'rl', IPDOC), { api: 'kakao-search', at: [now], updatedAt: now });
  await setDoc(doc(db, 'rl', DAYDOC), { api: 'helper-chat', n: 7, updatedAt: now });
});

const asOwner = () => env.authenticatedContext(OWNER, {}).firestore();
const asDrv = () => env.authenticatedContext(DRV, { driver: true, org: ORG, carId: 'car1' }).firestore();
const asHelper = () => env.authenticatedContext(HLP, { helper: true, org: ORG, staffId: 'st1' }).firestore();
const asKiosk = () => env.authenticatedContext(KSK, { kiosk: true, org: ORG }).firestore();
const asAnon = () => env.unauthenticatedContext().firestore();
/* 마스터도 못 봐야 한다 — 사람 자료가 아니고 서버가 세는 칸이다 */
const asMaster = () => env.authenticatedContext('MASTER', {}).firestore();

console.log('════ ① `rl` — 누구도 못 읽고 못 쓴다 (규칙 없음 = 거부)');
for (const [who, db] of [['업체 소유자', asOwner()], ['기사', asDrv()], ['도우미', asHelper()],
                         ['출석 기기', asKiosk()], ['마스터 계정', asMaster()],
                         ['로그인 안 함', asAnon()]]) {
  await t(who + ' → rl 읽기', 'deny', () => getDoc(doc(db, 'rl', IPDOC)), 'rl.read.' + who);
  await t(who + ' → rl 쓰기', 'deny',
    () => setDoc(doc(db, 'rl', IPDOC), { at: [] }), 'rl.write.' + who);
  await t(who + ' → rl 고치기', 'deny',
    () => updateDoc(doc(db, 'rl', IPDOC), { at: [] }), 'rl.update.' + who);
  await t(who + ' → rl 목록', 'deny', () => getDocs(collection(db, 'rl')), 'rl.list.' + who);
  /* ★ 지우기가 열려 있으면 **제한을 스스로 풀 수 있다** — 가장 중요한 칸이다 */
  await t(who + ' → rl 지우기(제한 풀기)', 'deny',
    () => deleteDoc(doc(db, 'rl', IPDOC)), 'rl.delete.' + who);
}

console.log('\n② 하루 전체 상한 칸도 같다 (`rl/day.…`)');
{
  const o = asOwner();
  await t('소유자 → 하루 칸 읽기', 'deny', () => getDoc(doc(o, 'rl', DAYDOC)), 'rlday.read');
  await t('소유자 → 하루 칸 지우기', 'deny', () => deleteDoc(doc(o, 'rl', DAYDOC)), 'rlday.delete');
  await t('소유자 → 하루 칸 n 고치기', 'deny',
    () => updateDoc(doc(o, 'rl', DAYDOC), { n: 0 }), 'rlday.update');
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

console.log('\n④ 규칙 파일에 `rl` 이 **없다** (코드로도 확인 · 줄 수 그대로)');
{
  ck('`rl` 컬렉션 글자 수', (RULES.match(/match \/rl\b/g) || []).length, 0);
  ck('  같은 방식인 `memberPins` 도 0', (RULES.match(/memberPins/g) || []).length, 0);
  ck('  `staffPins` 도 0', (RULES.match(/staffPins/g) || []).length, 0);
  /* 632줄 파일 + 끝 줄바꿈 → 쪼개면 **633칸**(마지막은 빈 칸)이다 — v275 뒤 그대로 */
  ck('규칙 줄 수(한 줄도 안 바꿨다 · 632줄)', RULES_NO88.split(String.fromCharCode(10)).length, 633);
}

fs.writeFileSync('t78e_table.json', JSON.stringify(table, null, 1));
console.log('\n' + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass + '건'
                          : '✔ ' + pass + '/' + pass + ' 전부 통과') + '  (표: t78e_table.json)');
await env.cleanup();
process.exit(fail ? 1 : 0);
