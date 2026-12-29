/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '../..').replace(/\\/g, '/');
/* 코스로드97-C 가 규칙 — 무료 기간 칸 넷(bizSub·freeStart·freeMonths·approvedBy)을 **본인이 못 쓰게**
   ① 옛 규칙(97-B 989b950)에서 본인이 지우기·바꾸기 → **허용**(재현) ② 새 규칙(작업트리) → **거부** · 이름·연락처 고치기는 그대로 허용 · plan 은 옛 판부터 거부
   ★ 다른 줄 0 — 두 규칙 글의 차이가 목록 끝 줄뿐인지 잰다 */
import fs from 'fs';
import { execSync } from 'child_process';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteField } from 'firebase/firestore';

const NL = String.fromCharCode(10);
const lf = (s) => String(s).split(String.fromCharCode(13) + NL).join(NL);
import { createRequire } from 'module';
const OLD_REF = process.env.COS_T97C_OLD || createRequire(import.meta.url)('../thisref.js').thisRef(457) || '989b950';   /* 바로 앞 커밋(97-B) */
const RULES_NEW = lf(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8'));
const RULES_OLD = lf(execSync('git show ' + OLD_REF + ':firestore.rules', { cwd: COS_ROOT }).toString());

let pass = 0, fail = 0;
async function t(label, want, fn) {
  let got;
  try { await (want === 'allow' ? assertSucceeds(fn()) : assertFails(fn())); got = want; }
  catch (e) { got = (want === 'allow' ? 'deny' : 'allow'); }
  if (got === want) { pass++; console.log('  ✔ ' + (want === 'allow' ? '허용' : '거부') + '  ' + label); }
  else { fail++; console.log('  ✘ ' + (want === 'allow' ? '허용기대→거부' : '거부기대→허용') + '  ' + label); }
}
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + label + '   ' + got + (ok ? '' : '   (기대 ' + want + ')')); };

const ORG = 'logistics_free1', OWNER = 'uFree', MASTER = 'uMaster';
const now = Date.now(), DAY = 86400000;
async function suite(name, rules, want) {
  console.log(NL + '════ ' + name);
  const env = await initializeTestEnvironment({ projectId: 'cos-97c', firestore: { host: '127.0.0.1', port: 8988, rules } });
  await env.clearFirestore();
  const seed = async () => env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'admins', MASTER), { role: 'master' });
    await setDoc(doc(db, 'users', OWNER), { orgId: ORG, bizType: 'logistics', bizSub: 'cargo', approved: true, status: 'active', plan: 'free', freeStart: now, freeMonths: 6, approvedBy: 'auto',
      trialEnd: now + 180 * DAY, paidUntil: now + 180 * DAY, contractMonths: 0, orgName: '김차주', contact: '010-1111-2222' });
  });
  const me = (uid) => env.authenticatedContext(uid).firestore();
  const W = want;
  await seed(); await t('본인이 bizSub 지우기(한도 풀기 시도)', W, () => updateDoc(doc(me(OWNER), 'users', OWNER), { bizSub: deleteField() }));
  await seed(); await t('본인이 bizSub 바꾸기', W, () => updateDoc(doc(me(OWNER), 'users', OWNER), { bizSub: 'x' }));
  await seed(); await t('본인이 freeStart 바꾸기', W, () => updateDoc(doc(me(OWNER), 'users', OWNER), { freeStart: now + 365 * DAY }));
  await seed(); await t('본인이 freeMonths 바꾸기', W, () => updateDoc(doc(me(OWNER), 'users', OWNER), { freeMonths: 24 }));
  await seed(); await t('본인이 approvedBy 지우기', W, () => updateDoc(doc(me(OWNER), 'users', OWNER), { approvedBy: deleteField() }));
  await seed(); await t('본인이 plan 바꾸기(옛 판부터 거부)', 'deny', () => updateDoc(doc(me(OWNER), 'users', OWNER), { plan: 'paid' }));
  await seed(); await t('본인 업체 이름·연락처 고치기(그대로 허용)', 'allow', () => updateDoc(doc(me(OWNER), 'users', OWNER), { orgName: '김차주2', contact: '010-3333-4444' }));
  await seed(); await t('마스터 testAccess 켜기(그대로 허용)', 'allow', () => updateDoc(doc(me(MASTER), 'users', OWNER), { testAccess: true }));
  await env.cleanup();
}
await suite('① 옛 규칙(' + OLD_REF.slice(0, 7) + ') — 재현: 본인이 무료 칸을 쓴다', RULES_OLD, 'allow');
await suite('② 새 규칙 — 본인 쓰기 거부', RULES_NEW, 'deny');
console.log(NL + '════ ③ 규칙 글 차이');
const a = RULES_OLD.split(NL), b = RULES_NEW.split(NL);
const removed = a.filter((l) => b.indexOf(l) < 0), added = b.filter((l) => a.indexOf(l) < 0);
ck('뺀 줄 1 · 더한 줄 2(목록 끝 줄만)', removed.length + '/' + added.length, '1/2');
ck('더한 줄에 네 칸', /'bizSub','freeStart','freeMonths','approvedBy'/.test(added.join(NL)), true);
console.log(NL + (fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
