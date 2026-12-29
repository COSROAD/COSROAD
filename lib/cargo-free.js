// COSROAD — 개인화물·용달 무료 기간 한 벌 (97-B · 사장님 12-29 17:59)
// 쓰는 곳: api/signup.js(가입 때 바로 시작) · api/rc-quick.js(경로 셈 하루 한도) · api/send-sms.js·api/send-alimtalk.js(알림톡·문자 하루 한도)
//
// ★ 켜고 끄기·개월·한도는 **마스터 설정**(orgs/_master/data/billing)의 칸 넷 — 코드에 박지 않는다(아래 기본값은 칸이 비었을 때만)
//   cargoFreeOn(참일 때만 켬 · **처음 값 끔** — 약관 시행 뒤 사장님이 켠다) · cargoFreeMonths(6) · cargoFreeRouteDay(5) · cargoFreeMsgDay(10)
// ★ 무료 기간인가 = users 문서 `plan:'free' && 살아 있음`(lib/period.js isAliveUser 한 줄)
//   ★★ 97-C: 갈래(bizSub)는 **보지 않는다** — 그 칸은 규칙이 본인 수정을 막지 않았다(97-B 때) · 지우면 한도가 풀렸다(재현) ·
//   plan 은 규칙이 본인 수정을 막는 칸이고 plan 'free' 는 startCargoFree 만 적는다
//   결제(연장)하면 admin-account 가 plan 을 'paid' 로 바꾸므로 한도가 저절로 풀린다 · 끝나면 살아 있지 않아 보기만(종전 만료와 같음)
// ★ 사업자등록번호마다 한 번 — 서버 전용 `bizFreeTrial/{sha256(사업자번호)}`(첫 결제 할인 `bizFirstPay` 와 **같은 꼴의 열쇠 · 다른 컬렉션**)
//   규칙 파일에 글자 0회 = 앱은 읽기·쓰기·지우기 모두 막힘 · 트랜잭션 하나로 「찍기 + 계정 열기」(동시에 두 번이어도 한 번)
// ★ api/ 밖에 둔 까닭은 lib/period.js 와 같다(Vercel: api/ 안 파일은 그 자체가 함수 주소)
import { createHash } from 'crypto';
import { addMonthsEnd, isAliveUser, kstParts } from './period.js';

export const CARGO_FREE_DEFAULT = { months: 6, routeDay: 5, msgDay: 10 };
const sha = (s) => createHash('sha256').update(String(s), 'utf8').digest('hex');
const intIn = (v, lo, hi, d) => { const n = Number(v); return (v !== null && v !== '' && Number.isInteger(n) && n >= lo && n <= hi) ? n : d; };

/* 마스터 설정 → 쓸 값 (칸이 없거나 틀리면 기본값 · 켬은 참일 때만) */
export function cargoFreeCfg(b) {
  b = b || {};
  return {
    on: b.cargoFreeOn === true,
    months: intIn(b.cargoFreeMonths, 1, 24, CARGO_FREE_DEFAULT.months),
    routeDay: intIn(b.cargoFreeRouteDay, 0, 1000, CARGO_FREE_DEFAULT.routeDay),
    msgDay: intIn(b.cargoFreeMsgDay, 0, 10000, CARGO_FREE_DEFAULT.msgDay)
  };
}
export function isFreeCargo(u, now) {
  return !!u && u.plan === 'free' && isAliveUser(u, now);
}
/* 끝 = 시작한 날에서 n달 뒤 같은 날 23:59:59.999 KST(같은 날이 없으면 그 달 말일 — lib/period.js 규칙) */
export function freeUntil(now, months) { return addMonthsEnd(now, months); }

export async function readBilling(db) {
  try {
    const s = await db.collection('orgs').doc('_master').collection('data').doc('billing').get();
    return (s.exists && s.data()) || {};
  } catch (e) { return null; }
}

/* 가입 직후 — 사업자번호 칸을 찍고 그 계정을 연다(한 트랜잭션) · 실패·이미 받음이면 { ok:false } → 종전대로 승인 기다림 */
export async function startCargoFree(db, uid, bizNo, cfg, now) {
  const no = String(bizNo || '').replace(/[^0-9]/g, '');
  if (!no || !uid) return { ok: false, why: 'nobiz' };
  const fref = db.collection('bizFreeTrial').doc(sha(no));
  const uref = db.collection('users').doc(String(uid));
  const until = freeUntil(now, cfg.months);
  try {
    return await db.runTransaction(async (tx) => {
      const s = await tx.get(fref);
      if (s.exists) return { ok: false, why: 'used', usedAt: Number((s.data() || {}).at || 0) || null };
      tx.set(fref, { at: now, uid: String(uid), months: cfg.months, until: until });
      tx.update(uref, { approved: true, status: 'active', plan: 'free', freeStart: now, freeMonths: cfg.months,
                        trialEnd: until, paidUntil: until, contractMonths: 0, approvedBy: 'auto' });
      return { ok: true, until: until };
    });
  } catch (e) {
    console.log('[cargo-free] 바로 시작 실패 — 승인 기다림으로');
    return { ok: false, why: 'error' };
  }
}

function kstDate(ms) { const p = kstParts(ms); return p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0'); }
/* 업체·종류마다 **그날(KST)** 셈 — 넘으면 { over:true } · 세기가 깨지면 막지 않는다(lib/rate-limit.js 와 같은 태도)
   자리: rl/cf.<route|msg>.<sha256(org)>.<날짜> — 규칙 글자 0(앱 접근 0) · 날짜가 바뀌면 새 문서라 0부터 */
export async function cfDayHit(db, kind, org, n, cap, now) {
  const ref = db.collection('rl').doc('cf.' + kind + '.' + sha(org) + '.' + kstDate(now));
  try {
    return await db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      const c = Number((((s.exists && s.data()) || {}).n) || 0);
      if (c + n > cap) return { over: true, used: c };
      tx.set(ref, { n: c + n, kind: kind, updatedAt: now });
      return { over: false, used: c + n };
    });
  } catch (e) {
    console.log('[cargo-free] 한도 기록 실패 ' + kind);
    return { over: false, err: true };
  }
}
export const ROUTE_FULL = (cap) => '무료 기간에는 경로 셈(최적화·순서)이 하루 ' + cap + '번까지예요 — 오늘은 다 썼어요. 내일 다시 할 수 있어요 · T맵 열기·장부는 그대로 돼요';
export const MSG_FULL = (cap) => '무료 기간에는 알림톡·문자가 하루 ' + cap + '건까지예요 — 오늘은 다 썼어요. 내일 다시 보낼 수 있어요 · 장부·T맵 열기는 그대로 돼요';

/* 부른 사람의 업체 주인(users 문서) — 기사·도우미면 ownerUid 의 문서 */
export async function ownerOf(db, uid) {
  try {
    const s = await db.collection('users').doc(String(uid)).get();
    const u = (s.exists && s.data()) || null;
    if (!u) return null;
    if (u.role === 'driver' || u.role === 'helper') {
      if (!u.ownerUid) return null;
      const o = await db.collection('users').doc(String(u.ownerUid)).get();
      return (o.exists && o.data()) || null;
    }
    return u;
  } catch (e) { return null; }
}

/* 알림톡·문자 — 무료 기간 업체면 그날 n건을 센다 · 넘으면 글, 아니면 null(다른 업종·결제한 업체는 읽기 0) */
export async function cargoMsgGate(db, owner, org, n, now) {
  const t = (now === undefined) ? Date.now() : now;
  if (!isFreeCargo(owner, t)) return null;
  const cfg = cargoFreeCfg(await readBilling(db));
  const r = await cfDayHit(db, 'msg', org, Number(n) || 1, cfg.msgDay, t);
  return r.over ? MSG_FULL(cfg.msgDay) : null;
}

/* 경로 셈 — rc-quick 이 부른다(토큰이 있을 때만 · 없으면 종전 그대로 — 로드잡·옛 앱)
   deps = { db, verify(idToken) → { uid, anonymous } } · 넘으면 글, 아니면 null */
export async function cargoRouteGate(req, deps, now) {
  const authz = String((req.headers && req.headers.authorization) || '');
  if (!authz.startsWith('Bearer ')) return null;
  if (!deps || !deps.db || !deps.verify) return null;
  let t;
  try { t = await deps.verify(authz.slice(7).trim()); } catch (e) { return null; }
  if (!t || !t.uid || t.anonymous) return null;
  const ms = (now === undefined) ? Date.now() : now;
  const owner = await ownerOf(deps.db, t.uid);
  if (!isFreeCargo(owner, ms)) return null;
  const cfg = cargoFreeCfg(await readBilling(deps.db));
  const r = await cfDayHit(deps.db, 'route', String(owner.orgId || ''), 1, cfg.routeDay, ms);
  return r.over ? ROUTE_FULL(cfg.routeDay) : null;
}
