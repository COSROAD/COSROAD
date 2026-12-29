/* 코스로드97-C 가(v458) 스텁 — 갈래(bizSub)를 지우면 무료 한도가 풀리던 것
   ① 옛 판(97-B 989b950 lib/cargo-free.js)에서 **똑같이 재현** — plan free 인데 bizSub 가 없으면 경로 셈 7번 모두 통과 · 문자 50건 통과
   ② 새 판 — 경로 셈 5번 뒤 막힘 · 문자 한도 그대로 · 갈래를 다른 값으로 바꿔도 같음 · 결제(plan paid) 뒤 풀림 · 무료 아닌 업체 읽기 0
   ③ 실제 창구 send-sms(작업트리) — bizSub 없는 무료 업체도 한도 · 물류는 그대로
   ④ 앱 rcqHeaders — 무료 업체면 갈래와 상관없이 토큰(소스 글) · 규칙 목록에 넷(소스 글 · 실제 허용/거부는 rulestest/t97c.mjs)
   ★ 실제 호출 0 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const COS_ROOT = path.resolve(__dirname, '..').replace(/\\/g, '/');
const SE = require('./sendenv.js');
const glue = require('./cfglue.js');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 100) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_LEAK97C_OLD || require('./thisref.js').thisRef(457) || '989b950';
const LF = (s) => String(s).replace(/\r\n/g, '\n');
/* 옛 판 lib 둘을 임시 폴더에 떠서 같은 헬퍼로 붙인다 */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'leak97c-')).replace(/\\/g, '/');
fs.mkdirSync(tmp + '/lib');
['lib/period.js', 'lib/cargo-free.js'].forEach((p) => fs.writeFileSync(tmp + '/' + p, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD_REF + ':' + p).toString()));
const load = (root) => { const g = glue(root, "import { cargoMsgGate, cargoRouteGate, isFreeCargo } from '../lib/cargo-free.js';"); return new Function('require', g.pre + g.src + '\nreturn { cargoMsgGate, cargoRouteGate, isFreeCargo };')(require); };
const OLD = load(tmp), NEW = load(COS_ROOT);
function miniDb(docs) {
  const ref = (p) => ({ _p: p, get: async () => ({ exists: p in docs, data: () => docs[p] }), collection: (c) => col(p + '/' + c) });
  const col = (c) => ({ doc: (id) => ref(c + '/' + id) });
  return { docs, collection: col, runTransaction: async (fn) => { const w = []; const tx = { get: async (r) => ({ exists: r._p in docs, data: () => docs[r._p] }), set: (r, v) => w.push([r._p, v]) }; const out = await fn(tx); w.forEach(([p, v]) => { docs[p] = v; }); return out; } };
}
const now = Date.UTC(2026, 11, 30, 5);
const owner = (over) => Object.assign({ orgId: 'logistics_C', bizType: 'logistics', plan: 'free', approved: true, paidUntil: now + 100 * 86400e3 }, over || {});   /* bizSub 없음 */
async function routeRun(M, u, n) {
  const db = miniDb({ 'users/U1': u, 'orgs/_master/data/billing': {} });
  const out = []; for (let i = 0; i < n; i++) out.push(await M.cargoRouteGate({ headers: { authorization: 'Bearer U1' } }, { db, verify: async (t) => ({ uid: t }) }, now) ? 'X' : 'o');
  return out.join('');
}
(async () => {
  console.log('\n① 옛 판 ' + OLD_REF.slice(0, 7) + ' — 똑같이 재현(갈래 없음)');
  ck('경로 셈 7번 — 모두 통과(한도 풀림)', await routeRun(OLD, owner(), 7), 'ooooooo');
  ck('문자 50건 한 번에 — 통과', String(await OLD.cargoMsgGate(miniDb({}), owner(), 'logistics_C', 50, now)), 'null');
  ck('  대조: 갈래가 있으면 옛 판도 막음(6번째)', await routeRun(OLD, owner({ bizSub: 'cargo' }), 6), 'oooooX');

  console.log('\n② 새 판 — 갈래와 상관없이 plan free 면 한도');
  ck('갈래 없음 → 경로 셈 5번 뒤 막힘', await routeRun(NEW, owner(), 7), 'oooooXX');
  ck('갈래 다른 값(x) → 같음', await routeRun(NEW, owner({ bizSub: 'x' }), 6), 'oooooX');
  ck('문자 50건 → 막힘(하루 10)', /하루 10건까지/.test(await NEW.cargoMsgGate(miniDb({}), owner(), 'logistics_C', 50, now)), true);
  ck('결제 뒤(plan paid) → 풀림', await routeRun(NEW, owner({ plan: 'paid' }), 7), 'ooooooo');
  const d0 = miniDb({}); const r0 = await NEW.cargoMsgGate(d0, { orgId: 'x', plan: 'paid', approved: true, paidUntil: now + 9e9 }, 'x', 99, now);
  ck('무료 아닌 업체 → 셈 0·읽기 0', [String(r0), Object.keys(d0.docs).length].join(' '), 'null 0');
  ck('끝난 무료(살아 있지 않음) → 셈 0(읽기 전용 길이 막음)', String(await NEW.cargoMsgGate(miniDb({}), owner({ paidUntil: now - 1 }), 'x', 9, now)), 'null');

  console.log('\n③ send-sms 실제 창구(작업트리) — 갈래 없는 무료 업체');
  {
    const S = SE.makeState(); const t = S.now;
    S.tokens = { cTok: { uid: 'C1', firebase: { sign_in_provider: 'password' } }, pTok: { uid: 'P1', firebase: { sign_in_provider: 'password' } } };
    Object.assign(S.docs, {
      'users/C1': { orgId: 'logistics_C1', bizType: 'logistics', plan: 'free', approved: true, paidUntil: t + 100 * 86400e3 },
      'users/P1': { orgId: 'logistics_P1', bizType: 'logistics', approved: true, paidUntil: t + 100 * 86400e3 },
      'orgs/logistics_C1/data/members': { value: JSON.stringify([{ id: 1, phone: '010-1111-1111' }]) },
      'orgs/logistics_P1/data/members': { value: JSON.stringify([{ id: 1, phone: '010-1111-1111' }]) },
      'orgs/_master/data/billing': { cargoFreeMsgDay: 2 }
    });
    const c = [], p = [];
    for (let i = 0; i < 3; i++) c.push((await SE.call(SE.SRC.sms, S, { org: 'logistics_C1', receiver: '010-1111-1111', msg: '시험', title: 'T' }, 'cTok')).code);
    for (let i = 0; i < 3; i++) p.push((await SE.call(SE.SRC.sms, S, { org: 'logistics_P1', receiver: '010-1111-1111', msg: '시험', title: 'T' }, 'pTok')).code);
    ck('갈래 없는 무료(한도 2): 200 200 429 · 물류: 200 200 200', c.join(' ') + ' / ' + p.join(' '), '200 200 429 / 200 200 200');
  }

  console.log('\n④ 소스 글');
  const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8')), RULES = LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8'));
  ck('rcqHeaders — 무료 업체(window._userPlan free)면 갈래와 상관없이 토큰', /isCargo\(\)\) \|\| window\._userPlan === 'free'\) && !isDemoMode\(\)/.test(APP), true);
  ck('규칙 본인 수정 막는 목록에 bizSub·freeStart·freeMonths·approvedBy', /'withdrawn','withdrawnAt','withdrawTerms',\s*'bizSub','freeStart','freeMonths','approvedBy'\]\)\)/.test(RULES), true);
  /* 앱이 본인 users 문서에 그 넷을 쓰는 곳 0 — users 문서를 쓰는 자리는 마스터 testAccess(updateDoc)·미승인 신청 지우기(deleteDoc) 둘뿐 */
  const writes = (APP.match(/\b(?:setDoc|updateDoc)\(\s*(?:d|doc|window\._firestore\.doc)\(window\._db,\s*'users'/g) || []).length;
  const refs = (APP.match(/\(window\._db, 'users', /g) || []).length;
  ck('앱이 users 문서에 이 칸을 쓰는 곳 0(users 문서 자리 셋 = 읽기·testAccess·미승인 지우기)', [writes, refs, /(?:bizSub|freeStart|freeMonths|approvedBy)\s*:/.test(APP.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, ''))].join(' '), '0 3 false');
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
