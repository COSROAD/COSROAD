/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '../..').replace(/\\/g, '/');
/* 코스로드93-B 규칙 — 탈퇴 세 칸(withdrawn·withdrawnAt·withdrawTerms)을 **본인이 못 쓰게**
   ① 옛 규칙(94-A 커밋 af56a3f)에서 본인이 세 칸을 되돌리기·바꾸기·지우기 → **허용**(재현)
   ② 새 규칙(작업트리)에서 같은 쓰기 → **거부** · 본인의 업체 이름·연락처 고치기는 그대로 허용 · 마스터 testAccess 그대로
   ★ 다른 줄 0 — 두 규칙 글의 차이가 그 목록 두 줄뿐인지도 잰다 */
import fs from 'fs';
import { execSync } from 'child_process';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteField } from 'firebase/firestore';

const lf = (s) => String(s).split(String.fromCharCode(13) + String.fromCharCode(10)).join(String.fromCharCode(10));
import { createRequire } from 'module';
const OLD_REF = process.env.COS_T93B_OLD || createRequire(import.meta.url)('../thisref.js').thisRef(444) || 'fb96570';   /* 바로 앞 커밋(94-C) — 제목 (v444) 로 찾는다 */
/* ★ 97-C: 회차 기록 — 새 쪽도 이 회차 커밋(93-B v445)에 고정(뒷 회차 97-C 가 같은 목록에 넷을 더해 「더한 줄 2」가 거짓으로 깨졌다) · 지금 판은 COS_T93B_NEW=worktree */
const NEW_REF93 = process.env.COS_T93B_NEW || createRequire(import.meta.url)('../thisref.js').thisRef(445) || '';
const RULES_NEW = (NEW_REF93 && NEW_REF93 !== 'worktree') ? lf(execSync('git show ' + NEW_REF93 + ':firestore.rules', { cwd: COS_ROOT }).toString()) : lf(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8'));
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

const ORG = 'academy_acme', OWNER = 'uOwner', WD = 'uWd', MASTER = 'uMaster';
const now = Date.now(), DAY = 86400000;

async function suite(name, rules, want) {
  console.log('\n════ ' + name);
  const env = await initializeTestEnvironment({ projectId: 'cos-93b', firestore: { host: '127.0.0.1', port: 8988, rules } });
  await env.clearFirestore();
  const seed = async () => env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'admins', MASTER), { role: 'master' });
    await setDoc(doc(db, 'users', OWNER), { orgId: ORG, bizType: 'academy', approved: true, status: 'active', plan: 'paid', paidUntil: now + 30 * DAY, orgName: '가온학원', contact: '010-1111-2222' });
    await setDoc(doc(db, 'users', WD), { orgId: 'academy_wd', bizType: 'academy', approved: true, status: 'active', plan: 'paid', paidUntil: now + 30 * DAY,
      orgName: '탈퇴학원', withdrawn: true, withdrawnAt: now - 3 * DAY, withdrawTerms: 'keep' });
  });
  const me = (uid) => env.authenticatedContext(uid).firestore();
  const W = want;
  await seed(); await t('탈퇴한 본인이 withdrawn:false 로 되돌리기', W, () => updateDoc(doc(me(WD), 'users', WD), { withdrawn: false }));
  await seed(); await t('탈퇴한 본인이 withdrawn 지우기', W, () => updateDoc(doc(me(WD), 'users', WD), { withdrawn: deleteField() }));
  await seed(); await t('탈퇴한 본인이 withdrawnAt 바꾸기(1년 뒤)', W, () => updateDoc(doc(me(WD), 'users', WD), { withdrawnAt: now + 365 * DAY }));
  await seed(); await t('탈퇴한 본인이 withdrawnAt 지우기', W, () => updateDoc(doc(me(WD), 'users', WD), { withdrawnAt: deleteField() }));
  await seed(); await t('탈퇴한 본인이 withdrawTerms 바꾸기', W, () => updateDoc(doc(me(WD), 'users', WD), { withdrawTerms: 'other' }));
  await seed(); await t('탈퇴한 본인이 withdrawTerms 지우기', W, () => updateDoc(doc(me(WD), 'users', WD), { withdrawTerms: deleteField() }));
  await seed(); await t('본인이 스스로 withdrawn:true 쓰기(옛 앱 탈퇴 길)', W, () => updateDoc(doc(me(OWNER), 'users', OWNER), { withdrawn: true, withdrawnAt: now }));
  await seed(); await t('본인 업체 이름·연락처 고치기(그대로 허용)', 'allow', () => updateDoc(doc(me(OWNER), 'users', OWNER), { orgName: '가온학원2', contact: '010-3333-4444' }));
  await seed(); await t('마스터 testAccess 켜기(그대로 허용)', 'allow', () => updateDoc(doc(me(MASTER), 'users', OWNER), { testAccess: true }));
  await seed(); await t('마스터가 화면에서 withdrawn 지우기(서버로만)', 'deny', () => updateDoc(doc(me(MASTER), 'users', WD), { withdrawn: deleteField() }));
  await env.cleanup();
}

await suite('① 옛 규칙(' + OLD_REF + ') — 재현: 본인이 탈퇴 칸을 쓴다', RULES_OLD, 'allow');
await suite('② 새 규칙 — 본인 쓰기 거부', RULES_NEW, 'deny');
console.log('\n════ ③ 규칙 글 차이');
const a = RULES_OLD.split('\n'), b = RULES_NEW.split('\n');
const removed = a.filter((l) => b.indexOf(l) < 0), added = b.filter((l) => a.indexOf(l) < 0);
ck('뺀 줄 1 · 더한 줄 2(목록 끝 줄만)', removed.length + '/' + added.length, '1/2');
ck('더한 줄에 세 칸', /'withdrawn','withdrawnAt','withdrawTerms'/.test(added.join('\n')), true);
console.log('\n' + (fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
