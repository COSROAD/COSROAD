// COSROAD — 문자·알림톡 문지기 한 벌 (v266)
// 쓰는 곳: api/send-sms.js · api/send-alimtalk.js
//
// 왜 — v265 까지 두 서버는 **Origin 헤더 한 줄만** 보고 받는 번호·본문을 그대로 보냈다.
//   Origin 은 브라우저 밖에서 마음대로 적을 수 있어, 사실상 누구나 사장님 알리고 계정으로
//   아무 번호에 문자를 보낼 수 있었다(0단계 조사에서 배포 서버로 확인).
//   이 파일은 그 문을 닫는다 — **받는 번호와 「보내도 되는가」를 화면이 아니라 서버가 정한다.**
//   (모범: lib/otp-core.js 빈도 제한 · 그리고 지금은 지운 api/rc-notify.js 의 머리글 설계)
//
// ★ api/ 밖에 둔 이유 — Vercel 공식 문서(/docs/functions/runtimes/node-js):
//   "Keep shared utilities and route modules outside `api/` and import them from your function entry point."
//   (lib/otp-core.js · lib/period.js · lib/price.js 와 같은 자리·같은 이유)
//
// ★ 새 환경변수 없음 — FIREBASE_SERVICE_ACCOUNT · ALIGO_* 는 이미 있다.
// ★ 번호·본문·키 원문은 **응답에도 로그에도** 넣지 않는다.

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { createHash } from 'crypto';
/* 이용 기간 판정 한 벌 (코스로드45) — 규칙·api/driver-auth 와 **같은 한 줄** */
import { isAliveUser } from './period.js';
/* 요일별 설정 한 벌 (v328 · 79-E) — **앱 79-B 한 벌과 같은 뜻**(묶음이 두 글을 맞댄다).
   `orgPhones` 의 기사 범위가 **모든 요일 차량 합집합**을 보게 한다. */
import { dayCarsAll, todayDay as dpTodayDay } from './day-plan.js';

/* ── 허용 출처 (v266) ─────────────────────────────────────────────────────
   roadjob.co.kr·www.roadjob.co.kr·roadcrew.kr 을 **뺐다**.
   0단계 조사에서 배포된 roadjob.co.kr 을 받아 확인한 결과, 로드잡은
   자기 서버(roadjob.vercel.app)만 부르고 cosroad.vercel.app 은 한 곳도 안 부른다.
   ※ 이것은 문지기가 아니라 **브라우저용 CORS 설정**이다 — 진짜 문지기는 아래 토큰 확인이다. */
export const ALLOWED = ['https://cosroad.com', 'https://www.cosroad.com', 'https://cosroad.vercel.app'];

/* 문의 알림을 받을 번호 — 마스터가 billing.notifyPhone 에 넣는다. 비면 이 번호.
   api/signup.js 의 MASTER_PHONE_FALLBACK 과 **같은 값**이다. */
export const MASTER_PHONE_FALLBACK = '010-3660-3911';

/* ── 상한 (전부 여기 한 곳) ───────────────────────────────────────────── */
/* ★ 업체별 상한 — v266 보정1 (사장님 결정 11-04)
   처음엔 1분 60명·하루 500명이었는데, **출석·하차·납품 알림톡도 같은 상한에 세어진다.**
   학생 250명 학원이 등원·하원 알림만 보내도 하루 500 을 넘고, 버스가 닿을 때 1분에 30명
   출석(보호자 2명씩)이면 1분 60 에 걸린다 — **정상 업체가 막혔다.** 그래서 다섯 배로 올렸다.
   ★ 이 숫자를 바꾸면 `index.html` HELP_QA 「문자·알림톡이 안 나가요」와 CLAUDE.md 도 같이 고친다
     (429 안내 문구는 이 상수를 그대로 읽으므로 손댈 것이 없다). */
export const ORG_PER_MIN  = 300;    // 업체별 1분에 보낼 수 있는 **받는 사람 수**
export const ORG_PER_DAY  = 3000;   // 업체별 하루 받는 사람 수
export const REQ_MAX_RCV  = 50;     // 한 요청에 받는 사람 수 (알리고 쪽 제한과 같다)
export const INQ_IP_MIN   = 1;      // 문의: 같은 IP 1분 1회
export const INQ_IP_DAY   = 5;      // 문의: 같은 IP 하루 5회
export const INQ_UID_DAY  = 10;     // 문의: 로그인 계정 하루 10회
export const INQ_BODY_MAX = 500;    // 문의 본문 길이
export const INQ_PREFIX   = '[코스로드 문의] ';   // 앞머리 고정 — 본문을 통째로 남이 정하지 못하게

/* 알림톡 — **서버가 아는 템플릿만** (지금 앱이 쓰는 코드 전수).
   index.html BIZ_TEMPLATE_CODES(출석) · BIZ_DROPOFF_TEMPLATE_CODES(하차) 와 같은 목록 —
   ★ 템플릿을 늘리면 **두 곳을 같이** 고쳐야 한다. */
/* ★★ 77-D: 학원 출석 **UO_4685** · 학원 하차 **UO_4686**(둘 다 단추 없음 · 12-01 승인)을 더했다.
   ★ 90-D(12-08): 옛 학원 출석·하차 두 코드는 **뺐다** — 12-02 이후 새 코드로 문제없이 나갔다(그 코드로 오면 403 · 다른 코드 0 변경).
   위치 판(UO_4332…UO_4688)·귀가(UN_…)는 **서버만** 보내므로 여기 없다(앱 창구 목록). */
export const TPL_ALLOWED = ['UI_7550', 'UI_7542', 'UI_7257', 'UJ_4932', 'UO_4685', 'UO_4686'];

/* 서버 전용 컬렉션 — 규칙은 read, write: if false (Admin SDK 만 쓴다) */
export const RL_COL = 'sendRl';

export const sha256 = (s) => createHash('sha256').update(String(s), 'utf8').digest('hex');
export const fail = (res, code, message) => res.status(code).json({ ok: false, result_code: -1, message });

/* 서비스 계정 — 함수가 깨어 있는 동안 한 번만 (admin-account.js 와 같은 꼴) */
export function admin() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('NO_SERVICE_ACCOUNT');
    let sa;
    try { sa = JSON.parse(raw); } catch (e) { throw new Error('BAD_SERVICE_ACCOUNT'); }
    initializeApp({ credential: cert(sa) });
  }
  return { auth: getAuth(), db: getFirestore() };
}

/* 번호에서 숫자만 (+82 → 0) — index.html·admin-account.js 와 같은 규칙 */
export function phoneDigits(raw) {
  let t = String(raw || '').replace(/[^0-9]/g, '');
  if (t.indexOf('82') === 0 && t.length >= 11) t = '0' + t.slice(2);
  return t;
}

/* 요청자 IP — lib/otp-core.js clientIp() 와 같은 순서
   (Vercel 공식 문서: x-forwarded-for 는 플랫폼이 덮어써 위조를 막는다) */
export function clientIp(req) {
  const h = (req && req.headers) || {};
  const pick = (v) => String(v || '').split(',')[0].trim();
  return pick(h['x-vercel-forwarded-for']) || pick(h['x-forwarded-for'])
      || pick(h['x-real-ip']) || ((req.socket && req.socket.remoteAddress) || '');
}

/* ── ① 누가 부르나 ────────────────────────────────────────────────────────
   Authorization: Bearer <ID 토큰> 을 확인한다. 익명 로그인은 거부.
   반환: { uid, driver, helper, org, carId, staffId } · 못 읽으면 null
   ★ 43-B(v281): **동승 도우미**(`helper` claim)가 늘었다. 도우미 토큰에는 **carId 가 없다** —
     배정이 수시로 바뀌므로 차량은 `orgs/{org}/drivers/{uid}.carId` 에서 **그때 읽는다**
     (아래 `callerCarScope`). 토큰에 담아 두면 배정을 뗀 뒤에도 옛 차량으로 보낼 수 있다. */
export async function whoIsCalling(A, req) {
  const authz = String((req.headers && req.headers.authorization) || '');
  const idToken = authz.startsWith('Bearer ') ? authz.slice(7).trim() : '';
  if (!idToken) return null;
  let t;
  try { t = await A.auth.verifyIdToken(idToken); } catch (e) { return null; }
  if (t.firebase && t.firebase.sign_in_provider === 'anonymous') return null;
  return {
    uid: t.uid,
    driver: t.driver === true,                    // 기사 custom token claim (driver-auth.js)
    helper: t.helper === true,                    // 동승 도우미 claim (driver-auth.js login, 43-B)
    org: String(t.org || ''),
    carId: String(t.carId || ''),
    staffId: String(t.staffId || '')
  };
}

/* ── ①-2 받는 번호를 가릴 **차량** (43-B) ───────────────────────────────
   기사: 토큰의 carId · 도우미: **배정 문서**에서 그때 읽는다 · 관리자: '' (업체 전체)
   반환: { ok:true, carId } 또는 { ok:false, code, message }
   ★ 이 함수 하나만 쓴다 — 전에는 두 서버가 각각 `caller.driver ? caller.carId : ''` 로
     적고 있었다. 도우미를 한쪽에만 더하면 그 창구만 열린다. */
export async function callerCarScope(A, caller) {
  if (!caller) return { ok: false, code: 401, message: '다시 로그인해 주세요.' };
  if (caller.driver) return { ok: true, carId: caller.carId };
  if (caller.helper) {
    let snap;
    try {
      snap = await A.db.collection('orgs').doc(caller.org)
                       .collection('drivers').doc(caller.uid).get();
    } catch (e) { snap = null; }
    const carId = String(((snap && snap.exists && snap.data()) || {}).carId || '');
    /* 배정이 없으면(떼였으면) **아무에게도 못 보낸다** — 업체 전체로 넓어지면 안 된다 */
    if (!carId) {
      return { ok: false, code: 403, message: '동승할 차량이 배정되지 않았어요. 관리자에게 말씀해 주세요.' };
    }
    return { ok: true, carId: carId };
  }
  return { ok: true, carId: '' };                 // 관리자·소유자 — 업체 명부 전체
}

/* 살아 있는 업체인가 — v263 한 줄:
     approved == true && withdrawn != true && paidUntil > 지금
   ★ 코스로드45(v277-1): 같은 한 줄을 **`lib/period.js isAliveUser` 한 곳**에 모았다.
     전에는 여기와 `api/driver-auth.js` 가 따로 적고 있었고, 그쪽만 v263 **이전** 방식에
     멈춰 있어 기간 끝난 업체 기사가 서버에서 통과했다. 이제 셋(규칙·여기·driver-auth)이
     **같은 함수**를 본다. 고칠 때는 그 파일 하나만 고친다. */
const aliveDoc = (u, now) => isAliveUser(u, now);

/* ── ② 이 사람이 이 업체로 보낼 수 있나 ─────────────────────────────────
   반환: { ok:true, org } 또는 { ok:false, code, message } */
export async function canSendFor(A, caller, org) {
  const now = Date.now();
  org = String(org || '');
  if (!org) return { ok: false, code: 400, message: '업체 정보가 빠졌어요.' };

  /* 둘러보기는 **서버도** 거부한다 — 샘플 자료로 진짜 문자를 보내면 안 된다 */
  if (/_demo$/.test(org)) {
    return { ok: false, code: 403, message: '둘러보기에서는 문자를 보낼 수 없어요.' };
  }

  /* ★ 43-B(v281): **동승 도우미도 기사와 같은 길**이다 — 소유자(업체)가 살아 있을 때만.
     도우미 `users/{uid}` 에도 `ownerUid` 가 있어(driver-auth login) 아래 코드가 그대로 맞는다. */
  if (caller.driver || caller.helper) {
    /* 기사 — 토큰의 org 만 믿는다(본문 값 불신, driver-auth.js checkin 과 같은 태도) */
    if (caller.org !== org) return { ok: false, code: 403, message: '내 업체가 아니에요.' };
    /* 소유자가 살아 있을 때만 (규칙 ownerAlive 와 같은 뜻) */
    let dsnap;
    try { dsnap = await A.db.collection('users').doc(caller.uid).get(); } catch (e) { dsnap = null; }
    const ownerUid = String(((dsnap && dsnap.exists && dsnap.data()) || {}).ownerUid || '');
    if (!ownerUid) return { ok: false, code: 403, message: '보낼 수 없는 계정이에요.' };
    let osnap;
    try { osnap = await A.db.collection('users').doc(ownerUid).get(); } catch (e) { osnap = null; }
    if (!osnap || !osnap.exists) {
      /* 마스터가 만든 _test 기사는 소유자가 admins 에 있다 (규칙 ownerAlive 와 같은 예외) */
      let asnap;
      try { asnap = await A.db.collection('admins').doc(ownerUid).get(); } catch (e) { asnap = null; }
      if (asnap && asnap.exists) return { ok: true, org: org };
      return { ok: false, code: 403, message: '보낼 수 없는 계정이에요.' };
    }
    if (!aliveDoc(osnap.data(), now)) {
      return { ok: false, code: 403, message: '이용 기간이 끝났거나 승인 전이라 문자를 보낼 수 없어요.' };
    }
    return { ok: true, org: org, owner: osnap.data() };   /* ★ 97-B: 주인 문서(무료 기간 한도 셈에) */
  }

  /* 관리자 — users/{uid} 가 살아 있고, 그 사람의 orgId 와 같아야 한다 */
  let snap;
  try { snap = await A.db.collection('users').doc(caller.uid).get(); } catch (e) { snap = null; }
  const u = (snap && snap.exists && snap.data()) || null;

  /* _test 는 기존 출입 판정 그대로 — 마스터 또는 「🧪 테스트 출입」 허용 계정 */
  if (/_test$/.test(org)) {
    let isMaster = false;
    try { isMaster = (await A.db.collection('admins').doc(caller.uid).get()).exists; } catch (e) {}
    const testOk = !!(u && u.testAccess === true && u.approved === true && u.withdrawn !== true);
    if (isMaster || testOk) return { ok: true, org: org };
    return { ok: false, code: 403, message: '이 공간에는 보낼 수 없어요.' };
  }

  if (!u) return { ok: false, code: 403, message: '보낼 수 없는 계정이에요.' };
  if (String(u.orgId || '') !== org) return { ok: false, code: 403, message: '내 업체가 아니에요.' };
  if (!aliveDoc(u, now)) {
    return { ok: false, code: 403, message: '이용 기간이 끝났거나 승인 전이라 문자를 보낼 수 없어요.' };
  }
  return { ok: true, org: org, owner: u };   /* ★ 97-B */
}

/* ── ③ 그 업체 회원 명부의 번호만 ───────────────────────────────────────
   orgs/{org}/data/members 는 { value: '<JSON 글자열>' } 꼴이다(앱 saveToFirebase).
   `carId` 가 있으면 **그 차량 회원**만 센다 — 기사는 토큰의 carId,
   **도우미는 배정 문서에서 읽은 carId**(위 callerCarScope), 관리자는 빈 값(업체 전체). */
export async function orgPhones(A, org, carId) {
  let snap;
  try { snap = await A.db.collection('orgs').doc(org).collection('data').doc('members').get(); }
  catch (e) { return null; }
  if (!snap.exists) return new Set();
  let list;
  try { list = JSON.parse(String((snap.data() || {}).value || '[]')); } catch (e) { return null; }
  if (!Array.isArray(list)) return new Set();
  const out = new Set();
  list.forEach((m) => {
    if (!m) return;
    /* 기사: **자기 차량** «회원» 만 — v273 부터 **등원(carId) 또는 하원(carIdDrop)** 어느 쪽이든.
       사장님 결정 11-05: 하원 차량 기사도 그 «회원» 에게 하차 알림을 보내야 한다.
       ★★ v328(79-E): **모든 요일 차량 합집합**(`dayCarsAll`)으로 넓혔다 — 79-B 부터 «회원» 이
         **요일마다 다른 차**를 탈 수 있다(`byDay`). 안 넓히면 「그날 그 차로 태운 기사」가
         그 «회원» 에게 하차 알림을 보낼 때 **403 으로 막힌다**(정상 사용이 막히는 쪽이 더 나쁘다).
         79-A2 2절: **「범위는 넓게 · 판정은 그날로」** — 무엇을 보낼까는 그날 판정이 가른다.
       ★ `dayCarsAll` 은 `carIdDrop` 이 비면 `carId` 로 떨어진다(앱 `dropCarOf` 와 **같은 뜻**) —
         그래서 v327 까지의 두-다리 동작을 **그대로 품는다**.
       ★ 업종은 보지 않는다(인자를 안 넘긴다). 그래도 물류·택배가 넓어지지 않는다 —
         앱이 `carIdDrop`·`byDay` 를 **학원·공공에서만 저장**하고(index.html `saveMember`),
         업종은 **업체마다 고정**이라(주소의 `academy_…` 접두사 또는 `users.bizType`,
         그 칸은 규칙 보호 목록에 있어 본인이 못 바꾼다) 물류·택배 자료에는 그 칸이 없다.
         칸이 없으면 합집합이 `carId` 하나가 되어 지금 동작과 **똑같다**(업종 읽기 1회를 아낀다). */
    if (carId) {
      if (dayCarsAll(m).indexOf(String(carId)) < 0) return;
    }
    [m.phone, m.phone2].forEach((p) => { const d = phoneDigits(p); if (d) out.add(d); });
  });
  return out;
}

/* ── ④ 빈도 제한 ────────────────────────────────────────────────────────
   한 트랜잭션에서 읽고 쓴다(otp-core 와 같은 방식). `n` 은 이번에 보낼 받는 사람 수.
   창(window)마다 { t: 시각, n: 사람 수 } 를 쌓고 합으로 센다.
   ★ **배열 안에 배열을 넣지 않는다** — Firestore 가 「Nested arrays are not supported」로
     거절한다(에뮬레이터에서 실제로 걸렸다). 그래서 [시각, 수] 가 아니라 {t,n} 으로 둔다.
   반환: null 통과 / 문구 막힘 */
export async function rateHit(A, id, limits, n) {
  const now = Date.now();
  const ref = A.db.collection(RL_COL).doc(id);
  const keep = Math.max.apply(null, limits.map((l) => l[0]));
  try {
    return await A.db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      const at = (((s.exists && s.data()) || {}).at || [])
        .filter((e) => e && now - (e.t || 0) < keep);
      for (const [win, max, msg] of limits) {
        const sum = at.filter((e) => now - e.t < win).reduce((a, e) => a + (e.n || 0), 0);
        if (sum + n > max) return msg;
      }
      at.push({ t: now, n: n });
      tx.set(ref, { at: at.slice(-200), updatedAt: now });
      return null;
    });
  } catch (e) {
    console.log('[send-guard] 빈도 기록 실패');
    return '잠시 뒤 다시 시도해 주세요.';
  }
}

/* 세 자리마다 쉼표 — 안내 문구에 숫자를 그대로 적지 않기 위해 (상수 한 곳만 고치면 되게) */
export const comma = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/* 업체별 상한 — 1분 · 하루 (숫자는 위 상수에서만 온다) */
export function orgLimits() {
  return [
    [60 * 1000, ORG_PER_MIN, '문자를 너무 빨리 보내고 있어요(1분에 ' + comma(ORG_PER_MIN) + '명까지). 1분 뒤에 다시 시도해 주세요.'],
    [24 * 3600 * 1000, ORG_PER_DAY, '오늘 보낼 수 있는 문자 수(' + comma(ORG_PER_DAY) + '건)를 다 썼어요. 내일 다시 보내시거나 cosroad@cosroad.com 으로 알려 주세요.']
  ];
}
/* 문의 — IP 별 */
export function inqIpLimits() {
  return [
    [60 * 1000, INQ_IP_MIN, '방금 보내셨어요. 1분 뒤에 다시 보내 주세요.'],
    [24 * 3600 * 1000, INQ_IP_DAY, '오늘은 문의를 더 보낼 수 없어요. 📧 cosroad@cosroad.com 으로 보내 주세요.']
  ];
}
/* 문의 — 로그인 계정별 */
export function inqUidLimits() {
  return [[24 * 3600 * 1000, INQ_UID_DAY, '오늘은 문의를 더 보낼 수 없어요. 📧 cosroad@cosroad.com 으로 보내 주세요.']];
}

/* 문의 알림을 받을 번호 — 마스터 설정값, 없으면 기본 번호 */
export async function notifyPhone(A) {
  try {
    const s = await A.db.collection('orgs').doc('_master').collection('data').doc('billing').get();
    const p = phoneDigits(((s.exists && s.data()) || {}).notifyPhone);
    if (p) return p;
  } catch (e) {}
  return phoneDigits(MASTER_PHONE_FALLBACK);
}

/* ══ 「그날 귀가 알림이 **실제로 나갔나**」 표시 (v328 · 79-E) ═══════════════════
   왜 — v327 까지 `api/send-alimtalk.js leftAlready()` 는 **하원 PIN 기록**(`attendanceTime
   [오늘][id].out`)이 있으면 기사 하차 알림톡을 건너뛰었다. 그런데 귀가 알림은
   `data/org.leaveNotify === true` 일 때만 나가고 **기본은 꺼짐**이다 →
   **하원 알림을 안 켠 업체**에서 아이가 하원 PIN 을 누르면 귀가 알림도 안 가고 하차 알림도
   건너뛰어 **보호자가 아무 소식도 못 받았다**(클로드 확인 · 묶음이 v327 판으로 재현한다).
   → 「PIN 을 눌렀다」가 아니라 **「귀가 알림이 실제로 나갔다」**를 보고 건너뛴다.

   자리: **`leaveSent/{업체}` 한 문서** — `{ day:'YYYY-MM-DD', ids:{ '<회원id>': true } }`
   ★★ **규칙 파일에 이 이름이 한 글자도 없다** → Firestore 는 「맞는 규칙이 없으면 거부」라
     앱은 읽기·쓰기·목록·지우기가 **모두 막힌다**(`memberPins`·`staffPins`·`rl` 과 같은 방식 ·
     에뮬레이터 묶음이 못 박는다). **규칙 0줄**이다.
   ★ **이력을 쌓지 않는다** — 날짜가 바뀌면 그 문서를 **그날 것으로 덮어쓴다**(업체당 문서 하나).
     그래서 따로 치우는 일이 없다(쓰다 멈춘 업체는 옛 날짜 한 칸이 남을 뿐이다 · 수십 바이트).
   ★ 쓰기는 **트랜잭션 한 번** — 같은 시각에 두 명이 하원해도 한쪽이 지워지지 않는다. */
export async function markLeaveSent(A, org, memberId) {
  const id = String(memberId || '');
  if (!org || !id) return false;
  const ref = A.db.collection('leaveSent').doc(String(org));
  const day = kstDay();
  try {
    await A.db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      const cur = (s.exists && s.data()) || null;
      if (!cur || String(cur.day || '') !== day) {
        tx.set(ref, { day: day, ids: { [id]: true }, updatedAt: Date.now() });
        return;
      }
      const ids = (cur.ids && typeof cur.ids === 'object') ? cur.ids : {};
      ids[id] = true;
      tx.set(ref, { day: day, ids: ids, updatedAt: Date.now() });
    });
    return true;
  } catch (e) { return false; }
}
/* 그날 귀가 알림이 **그 «회원»** 에게 나갔나 — 날짜가 다르면 **거짓**(그날 것만 본다) */
export async function leaveSentToday(A, org, memberId) {
  const id = String(memberId || '');
  if (!org || !id) return false;
  try {
    const s = await A.db.collection('leaveSent').doc(String(org)).get();
    if (!s.exists) return false;
    const v = s.data() || {};
    if (String(v.day || '') !== kstDay()) return false;
    return ((v.ids || {})[id] === true);
  } catch (e) { return false; }
}
/* 서버 KST 날짜 — `api/driver-auth.js kstDateStr`·`api/send-alimtalk.js kstDateStr2` 와 같은 식 */
function kstDay(ms) {
  const d = new Date((ms == null ? Date.now() : ms) + 9 * 3600 * 1000);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0')
       + '-' + String(d.getUTCDate()).padStart(2, '0');
}
/* 서버 KST 오늘 요일 — `lib/day-plan.js` 한 벌을 그대로 다시 내보낸다(두 벌로 적지 않는다) */
export const todayDay = dpTodayDay;

/* 공통 머리 — CORS·메서드·출처. 통과하면 null, 막히면 이미 응답을 보낸 뒤 true */
export function openGate(req, res) {
  const origin = (req.headers && req.headers.origin) || '';
  res.setHeader('Access-Control-Allow-Origin', ALLOWED.includes(origin) ? origin : ALLOWED[0]);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.status(200).end(); return true; }
  if (req.method !== 'POST') { fail(res, 405, 'POST만 허용됩니다.'); return true; }
  if (!ALLOWED.includes(origin)) { fail(res, 403, '허용되지 않은 출처입니다.'); return true; }
  return false;
}
