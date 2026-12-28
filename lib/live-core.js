/* ══ 실시간 위치 — 서버 한 벌 (77-B · 꺼진 채) ═════════════════════════════════
   설계: 결과_77B0_실시간위치_서버설계_20261130.md (A 자료 꼴 · B 창구 · D-3 청소)
   쓰는 곳: `api/live.js`(start·push·eta·stop·view) · 77-D 에서 `api/driver-auth.js`(하원 PIN)
            와 `api/send-alimtalk.js`(출발 알림 일괄 발송)가 `issueView` 를 부른다.

   ★★ 깃발 `LIVE_ORGS`(77-G · 기관 목록)에 **없는 기관은 아무것도 안 한다** — 다섯 동작 모두 `why:'off'`.
     켜는 조건(사장님 11-29): 알림톡 템플릿 승인 + 위치 화면(77-C) + **위치기반서비스사업 신고 수리**.
   ★★ 자리(전부 **서버만** 쓴다 · 규칙 파일에 글자 0회 = 앱은 읽기·쓰기·목록·지우기 전부 거부):
     · `carLive/{org}_{carId}` — 차량당 **문서 하나 · 덮어쓰기**(이력 0) · 끝나면 좌표를 지운다
     · `liveView/{token}`      — 아이 한 명 · 한 다리 · 그날 하나 · **만료 뒤 지운다**
     · `departSent/{org}`      — 「출발 알림 나감」 하루 한 번 표시(`leaveSent` 와 같은 꼴 · 77-D 가 쓴다)
   ★ 업체 분리: 문서 이름 `{org}_{carId}`(② 길) + 안의 `org` 칸(③ 길) · org 는 **토큰 claim /
     운행 문서**에서만 온다(본문 불신).
   ★ 이 파일은 **firebase-admin 을 import 하지 않는다** — `A`(={db}) 를 받아 쓴다
     (묶음이 가짜 Firestore 로 그대로 돌릴 수 있다 · `lib/day-plan.js`·`lib/period.js` 와 같은 태도).
   ★ 좌표·토큰·열쇠 원문은 **기록(console)에 남기지 않는다**. */

import { randomBytes, createHash } from 'crypto';
import { isAliveUser } from './period.js';
import * as DP from './day-plan.js';

/* ── 깃발 — 기관 목록 (77-G) ─────────────────────────────────────────────────
   목록에 있는 기관만 켜진다 · `'*'` = 전체. 앱 `index.html LIVE_APP_ORGS` 와 **같은 값**이어야 한다(묶음이 맞댄다).
   1단계 = `['_test']`(사장님 폰 실제 시험) → 2단계 = `['*']` 한 줄. 비어 있으면 종전처럼 **전부 꺼짐**. */
export const LIVE_ORGS = ['_test'];
/* ★ 90-G(사장님 12-08 19:37): 아이디가 **`_test` 이거나 `_test` 로 끝나는 시험 업체**(예: `logistics_test`)도 켜진 것으로 본다 —
   정식 업체(끝이 `_test` 아님)는 위치 신고 수리 전이라 **그대로 꺼짐**. 앱 `index.html isLiveTestOrg` 와 같은 한 줄(묶음이 맞댄다). */
export function isLiveTestOrg(org) { return /_test$/.test(String(org || '')); }
export function liveOnFor(org) {
  const o = String(org || '');
  return LIVE_ORGS.indexOf('*') >= 0 || (!!o && (LIVE_ORGS.indexOf(o) >= 0 || isLiveTestOrg(o)));
}
/** 어느 기관이라도 켜져 있나 — 아무도 아니면 창구가 읽기·쓰기 없이 끝난다 */
export function liveAny() { return LIVE_ORGS.length > 0; }

/* ── 숫자 (전부 여기 한 곳) ──────────────────────────────────────────────── */
/* ★★★ 91-O 보정(사장님 12-21 17:56~18:10): 위치 공유 = **구간마다 30분** — 90-W 덧붙임 2(「첫 출발 알림 ~ 마지막 완료 · 자정」)와 시행일 장치(RUN_EXT_FROM)를 **없앤다**.
   · 켜는 때: ① 「출발 알림」(첫 곳 · start) ② **완료 때 남은 곳이 있으면**(그날 출발 알림 차례가 있을 때 · 앱이 `leg` → 실패면 start) — 끝 = 그때 + 30분
   · 끝(먼저 오는 것): 구간 시작 + 30분 · 남은 곳 0 · 퇴근 · 기사 「끄기」 · 그날 자정 · **push 는 끝을 밀지 않는다**(전에는 받을 때마다 밀었다)
   · 30분으로 끝난 운행은 그날 `leg` 로 **같은 runId 를 다시 연다**(받는 분 링크·차례·90-P 자동 그대로 · 좌표·도로 선은 끝날 때 지움)
   · 숫자는 이 한 칸 — 앱 `LIVE_LEG_MS`·안드로이드(서버 응답 expiresAt 을 따름)가 같은 값 · 실고객·시험 업체 같은 규칙 */
export const LEG_MS       = 30 * 60 * 1000;    // 구간 하나의 위치 공유 — 시작 + 30분(그날 자정을 넘기지 않음)
export const REMAIN_CHECK_MS = 60 * 1000;        // 남은 곳 0 확인 — push 때 1분에 한 번(차량 기록 읽기 1)
/** 끝 시각 — 그 구간 시작(legAt) + 30분 · 그날 자정(KST)을 넘기지 않음 */
export function runExpireAt(legAt, now) {
  const s = Number(legAt) || Number(now) || Date.now();
  return Math.min(s + LEG_MS, kstDayEnd(s));
}
/** 그 차 오늘 차례(order) 가 모두 끝났나 — 차례가 비면 거짓(모름 = 안 닫음) */
export function allStopsDone(st, leg, order, date) {
  const L = Array.isArray(order) ? order.filter(Boolean) : [];
  if (!L.length) return false;
  return L.every((id) => stopDone(st || {}, leg, String(id), date));
}
/* ★ 91-O 보정: 받는 분 링크(VIEW)는 **그날 자정까지** — 위치는 운행 상태로 정한다(공유 중 live · 30분 지나 끝 shareoff · 그 곳 완료 done) ·
   다음 완료로 공유가 다시 켜지면 같은 링크가 다시 살아난다(전에는 시행일 전 발급 + 2시간) */
/* ★ 77-G2(사장님 12-04): 움직일 때 **5초** · 멈춰 있을 때(20m 안 · 30초 넘게) **30초** — 앱·안드로이드가 같은 셈.
   서버 문지기는 4초 — 5초 주기에 망 흔들림(±1초)이 와도 정상 점을 거절하지 않게(4초 미만은 여전히 거절 · 쓰기 0). */
export const PUSH_MIN_MS  = 4000;              // 같은 운행에 4초 미만 간격은 거절(앱 주기 5초)
export const PUSH_EVERY   = 5000;              // 앱에 알려 주는 올리기 주기 — 움직일 때
export const PUSH_STILL_MS = 30000;            // 멈춰 있을 때(20m 안) 올리기 주기
export const ETA_MAX      = 200;               // 도착 예정 칸 수 상한
/* 한국 대략(제주·독도 포함) — 이 밖의 좌표는 받지 않는다 */
export const LAT_MIN = 33, LAT_MAX = 39, LON_MIN = 124, LON_MAX = 132;

export const COL_CAR  = 'carLive';
export const COL_VIEW = 'liveView';
export const COL_DEPART = 'departSent';
/* ★★ 77-G: 위치정보 **이용·제공사실 확인자료**(위치정보법 제16조② · 제2조5호) — 「제공받는 자·취득경로·제공일시·제공방법」을
   **위치(좌표) 없이** 자동으로 남긴다 · 서버만 쓴다(규칙 글자 0 = 앱은 읽기·쓰기·지우기 전부 거부).
   보존 기간은 법에 정해진 값이 없어 약관에 적는다(제19조①4) — 지금 **6개월**(PROVIDE_KEEP_MS · 사장님 판단 대기). */
export const COL_PROVIDE = 'liveProvideLog';
export const PROVIDE_KEEP_MS = 183 * 24 * 3600 * 1000;
/* ★★ 77-G2(사장님 12-06 18:37 판단 4): 위치 동의·철회 기록 — 서버만(규칙 글자 0 = 앱 전부 거부) · 좌표 0 ·
   남기는 것: 기관·기사(도우미) 아이디·무엇(grant|revoke)·시각·보존 끝(6개월 — 제공사실 확인자료와 같은 값 · `cleanOrg` 가 지운다) */
export const COL_CONSENT = 'liveConsentLog';
/* ★★ 77-H(사장님 12-08 00:57 · 위치기반서비스 신고 사업계획서 [첨부 2] ③): **받을 때마다** 확인자료 —
   방미통위 양식은 「대상·취득경로·제공 서비스·제공받는 자·이용일시(초 단위)」를 자동 기록하라고 한다.
   77-G 의 `liveProvideLog` 는 **보호자에게 줄 때만** 남았고 기사 식별값이 없었다.
   · 받음 기록 `liveRecvLog/{org}_{carId}_{uid}_{YYYYMMDDHHmm(KST)}` — 차량·기사별 **1분 묶음 문서 하나**에
     그 1분 동안 받은 **초 단위 시각**(`times` · epoch 초)을 쌓는다(차 1대 1시간 운행 ≈ 문서 60) · 좌표·속도·방향 0.
   · 칸: org · carId · subject(기사·도우미 uid — 이름·전화 아님) · source(취득경로) · service · recipient('' — 받음은 제3자 제공 아님) ·
     times · day · minute · expireAt(6개월 · PROVIDE_KEEP_MS 그대로) · 서버만 쓴다(규칙 글자 0 = 앱 전부 거부).
   · 쓰기는 **트랜잭션 하나**(그 분 문서 읽고 시각 하나 더함) — 실패해도 위치 올리기는 멈추지 않는다(부르는 쪽 try · [LIVE_LOG_FAIL]).
   · 동의 철회 때도 지우지 않는다(약관 7조 — 확인자료는 보존 기간 동안 위치 없이 남긴다) · 지난 것은 `cleanOrg` 가 지운다. */
export const COL_RECV = 'liveRecvLog';
/* ★★ 90-D(사장님 12-08 12:30): **Firestore TTL** 로도 지운다 — `cleanOrg` 는 그 업체가 운행을 **시작할 때만** 돌아
   운행을 멈춘 업체의 확인자료가 6개월 뒤에도 남았다. 세 기록(받음·제공·동의)에 **`expireTs`**(Timestamp · `expireAt` 과 같은 시각)를 함께 쓴다.
   · 공식 문서(firebase.google.com/docs/firestore/ttl): 「the TTL field must be set to a Date and time value」 ·
     「not setting the TTL field value will disable the TTL for the individual document」 · 「typically deleted within 24 hours」 ·
     「TTL delete operations count towards your document delete costs」 — 정책은 **컬렉션 그룹 + 필드 이름** 하나씩(콘솔 Time-to-live).
   · 값은 공식 Node 예시와 같은 **`Timestamp.fromDate(new Date(…))`** — 「Date 를 그냥 넣으면 Timestamp 가 된다」는 공식 글을 못 찾아 짐작하지 않는다.
   · `firebase-admin/firestore` 는 **그 자리에서** 받는다(이 파일은 맨 위에서 firebase-admin 을 import 하지 않는다 — 글로 떠서 돌리는 묶음도 그대로 돈다) ·
     못 받으면 그 칸만 빠진다(기록은 남는다 · `expireAt`·`cleanOrg` 가 옛 문서와 함께 받친다). 규칙 0줄 · 좌표 0. */
let _tsMod = null, _tsTried = false;
export async function expireOf(t) {
  const ms = t + PROVIDE_KEEP_MS;
  const out = { expireAt: ms };
  try {
    if (!_tsTried) { _tsTried = true; const m = await import('firebase-admin/firestore'); _tsMod = (m && m.Timestamp && typeof m.Timestamp.fromDate === 'function') ? m.Timestamp : null; }
    if (_tsMod) out.expireTs = _tsMod.fromDate(new Date(ms));
  } catch (e) { _tsMod = null; }
  return out;
}
export const SERVICE = 'COSROAD-LIVE';          /* 코스로드 실시간 차량 위치 안내 */
/* 취득경로 — 운행을 여는 요청(start)의 User-Agent 로 서버가 정한다(push 는 안드로이드 앱이 따로 보내 UA 가 다르다).
   안드로이드 WebView(`; wv)`) 또는 앱 다리(`native:true` — 안드로이드 UA 일 때만 믿는다) = 77-E 앱의 Fused. */
export const SOURCES = {
  fused: 'Google(Fused Location Provider API)',
  android: 'Google(Geolocation API · Android)',
  apple: 'Apple(Core Location · Geolocation API)',
  other: '브라우저 Geolocation API(기타)'
};
export function sourceOf(ua, nativeHint) {
  const u = String(ua || '');
  if (/Android/i.test(u)) return (/; wv\)/.test(u) || nativeHint === true) ? SOURCES.fused : SOURCES.android;
  if (/iPhone|iPad|iPod/i.test(u)) return SOURCES.apple;
  return SOURCES.other;
}
const PURPOSE = { pick: '픽업 차량 위치·도착 예정 안내', drop: '귀가 차량 위치·도착 예정 안내', depart: '납품·배송 차량 위치·도착 예정 안내' };
const tail4 = (p) => String(p || '').replace(/[^0-9]/g, '').slice(-4);

const KST = 9 * 3600 * 1000;
export const sha256 = (s) => createHash('sha256').update(String(s), 'utf8').digest('hex');

/* ── 토큰·열쇠 — **서버가 만든다**(앱이 보낸 값은 받지 않는다) ─────────────
   토큰: 16바이트(128비트) → base64url **22자** · 열쇠: 24바이트 → base64url **32자** */
export function newToken() { return randomBytes(16).toString('base64url'); }
export function newKey()   { return randomBytes(24).toString('base64url'); }
export const isToken = (s) => /^[A-Za-z0-9_-]{22}$/.test(String(s || ''));
export const isKey   = (s) => /^[A-Za-z0-9_-]{32}$/.test(String(s || ''));

/* 서버 KST 날짜 — `api/driver-auth.js kstDateStr` 과 같은 식 */
export function kstDateStr(ms) {
  const d = new Date((ms == null ? Date.now() : ms) + KST);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0')
       + '-' + String(d.getUTCDate()).padStart(2, '0');
}
/* 그날 KST 23:59:59.999 의 밀리초 */
export function kstDayEnd(ms) {
  const d = new Date((ms == null ? Date.now() : ms) + KST);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999) - KST;
}

export const carDocId = (org, carId) => String(org) + '_' + String(carId);
/* 77-H: KST 분 번호 YYYYMMDDHHmm · 받음 문서 이름 */
export function kstMinute(ms) {
  const k = new Date(Number(ms) + KST);
  const p = (n) => String(n).padStart(2, '0');
  return k.getUTCFullYear() + p(k.getUTCMonth() + 1) + p(k.getUTCDate()) + p(k.getUTCHours()) + p(k.getUTCMinutes());
}
export const recvDocId = (org, carId, uid, ms) => [String(org), String(carId), String(uid || '-'), kstMinute(ms)].join('_');
const orgRef = (A, org) => A.db.collection('orgs').doc(String(org));

/* 다리 — 학원·공공 = 'pick'(등원) · 'drop'(하원) / 물류·택배 = 'depart'(출발) */
export function legOk(biz, leg) {
  if (biz === 'logistics' || biz === 'delivery') return leg === 'depart';
  return leg === 'pick' || leg === 'drop';
}
/* day-plan 에 넘길 다리 — 'depart' 는 기본(등원) 차량·주소를 쓴다 */
const dpLeg = (leg) => (leg === 'drop' ? 'drop' : 'pick');

/* 좌표 — 숫자이고 한국 안일 때만 */
export function geoOk(lat, lon) {
  const a = Number(lat), o = Number(lon);
  return isFinite(a) && isFinite(o) && a >= LAT_MIN && a <= LAT_MAX && o >= LON_MIN && o <= LON_MAX;
}

/* 도착 예정 — `{ 회원id: 'HH:MM' }` 꼴만 남긴다(그 밖의 칸·값은 버린다) */
/* ★★ 90-J(v372): 운행 문서의 **순서 id 목록**(`order`) — 직접 정한 순서·앞끝 고정·최적화 결과 차례.
   보호자 위치 화면 번호가 도착 예정이 없어도 그 차례를 따른다 · **아이디만**(좌표·이름 0) · 200개까지 · 겹친 것 뺌 · 꼴이 틀리면 버린다. */
export function cleanOrder(order) {
  const out = [];
  if (!Array.isArray(order)) return out;
  for (const k of order) {
    if (out.length >= 200) break;
    const id = String(k);
    if (!id || id.length > 40 || !/^[A-Za-z0-9_.:-]+$/.test(id) || out.indexOf(id) >= 0) continue;
    out.push(id);
  }
  return out;
}
/* ══ ★★ 90-L(v377): 도로 선 한 벌 — 티맵 최적화·다중 경유지 응답의 LineString 을 **줄이고(Douglas-Peucker) · 인코딩(polyline 6자리)** 해
   앱이 차량 기록 문서에 저장하고(routeLast.geo) · 보기(view)가 「차 → 우리 지점」만 잘라 내려 준다 — **추가 호출 0**.
   꼴 = Google 「Encoded Polyline Algorithm」 그대로(값 × 1e6 · 차이 · 5비트 묶음 + 63) · 점 차례 [위도, 경도].
   ★ 화면(share/view.js lineDecode)도 같은 풀기를 쓴다 — 묶음이 두 벌의 답을 맞댄다. */
export const LINE_MAX_PTS = 1500;      // 한 칸(그날 그 차·그 구간) 전체 점 상한
export const LINE_TOL_M   = 15;        // 첫 줄이기 허용 오차(m) — 넘으면 1.5배씩 늘린다
export const ROUTE_OFF_M  = 300;       // 차가 선에서 이만큼 넘게 벗어나면 선을 안 보낸다(종전 직선)
export function lineEncode(pts) {
  let out = '', pla = 0, plo = 0;
  const one = (v) => { let x = v < 0 ? ~(v << 1) : (v << 1); let r = ''; while (x >= 0x20) { r += String.fromCharCode((0x20 | (x & 0x1f)) + 63); x >>= 5; } return r + String.fromCharCode(x + 63); };
  for (const p of (pts || [])) {
    const la = Math.round(Number(p[0]) * 1e6), lo = Math.round(Number(p[1]) * 1e6);
    if (!isFinite(la) || !isFinite(lo)) continue;
    out += one(la - pla) + one(lo - plo); pla = la; plo = lo;
  }
  return out;
}
export function lineDecode(str) {
  const s = String(str || ''), out = []; let i = 0, la = 0, lo = 0;
  const one = () => { let r = 0, sh = 0, b; do { if (i >= s.length) return null; b = s.charCodeAt(i++) - 63; r |= (b & 0x1f) << sh; sh += 5; } while (b >= 0x20); return (r & 1) ? ~(r >> 1) : (r >> 1); };
  while (i < s.length) { const a = one(), b = one(); if (a === null || b === null) break; la += a; lo += b; out.push([la / 1e6, lo / 1e6]); }
  return out;
}
/* 점과 선분 사이 거리(m) — 짧은 거리라 그 자리 평면으로 본다 */
function segDist(p, a, b) {
  const k = 111320, cx = Math.cos(a[0] * Math.PI / 180) * k;
  const ax = 0, ay = 0, bx = (b[1] - a[1]) * cx, by = (b[0] - a[0]) * k, px = (p[1] - a[1]) * cx, py = (p[0] - a[0]) * k;
  const L = bx * bx + by * by; let u = L ? ((px - ax) * bx + (py - ay) * by) / L : 0; u = Math.max(0, Math.min(1, u));
  const dx = px - u * bx, dy = py - u * by;
  return { d: Math.sqrt(dx * dx + dy * dy), u: u };
}
export function lineSimplify(pts, tolM) {
  const P = (pts || []).filter((p) => p && isFinite(p[0]) && isFinite(p[1]));
  if (P.length <= 2) return P.slice();
  const keep = new Array(P.length).fill(false); keep[0] = keep[P.length - 1] = true;
  const st = [[0, P.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let mx = -1, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = segDist(P[i], P[a], P[b]).d; if (d > mx) { mx = d; mi = i; } }
    if (mx > tolM && mi > 0) { keep[mi] = true; st.push([a, mi], [mi, b]); }
  }
  return P.filter((p, i) => keep[i]);
}
/* 구간 여럿을 함께 줄여 **전체 점이 상한 이하**가 되게 — 줄인 결과(점 배열들) */
export function lineCap(segs, maxPts, tol0) {
  let tol = tol0 || LINE_TOL_M, out = segs.map((g) => lineSimplify(g, tol));
  for (let n = 0; n < 30 && out.reduce((t, g) => t + g.length, 0) > (maxPts || LINE_MAX_PTS); n++) { tol *= 1.5; out = segs.map((g) => lineSimplify(g, tol)); }
  return out;
}
/* ★★ 90-K(v375): 출발 전(운행 문서 차례 없음) 보호자 화면 번호 — 차량 기록 문서의 **마지막 결과 차례**
   `carState/{차량}.routeLast["코스|요일|구간"] = { ids:[…], at }`(앱이 최적화·순서 저장 때 남긴다 · 아이디만).
   고르는 칸: **그날 요일** · **그 구간**(pick→pickup · drop→dropoff · depart→go) · **그 아이가 든** 칸 · **7일 안**(`ROUTE_LAST_MS`) —
   여럿이면 가장 새것 · 없으면 null(종전: 도착 예정 → 명단). 코스 칸은 보지 않는다(아이가 든 칸이면 그 아이의 그날 코스다). */
export const ROUTE_LAST_MS = 7 * 24 * 3600 * 1000;
const ROUTE_LEG = { pick: 'pickup', drop: 'dropoff', depart: 'go' };
export function routeLastEntry(st, mid, leg, dayLabel, now) {
  const rl = st && st.routeLast;
  if (!rl || typeof rl !== 'object' || Array.isArray(rl)) return null;
  const want = ROUTE_LEG[leg] || '', id = String(mid || ''), t = (now == null) ? Date.now() : now;
  if (!want || !id) return null;
  let best = null, bestAt = -1;
  for (const k of Object.keys(rl)) {
    const p = String(k).split('|');
    if (p.length !== 3 || p[1] !== String(dayLabel) || p[2] !== want) continue;
    const v = rl[k];
    if (!v || typeof v !== 'object' || !Array.isArray(v.ids)) continue;
    const at = Number(v.at);
    if (!(at > 0) || t - at > ROUTE_LAST_MS || at - t > 60 * 1000) continue;
    const ids = cleanOrder(v.ids);
    if (ids.indexOf(id) < 0) continue;
    if (at > bestAt) { best = { ids: ids, geo: (Array.isArray(v.geo) ? v.geo.map((g) => (typeof g === 'string' ? g : '')) : null) }; bestAt = at; }
  }
  return best;
}
export function routeLastFor(st, mid, leg, dayLabel, now) { const e = routeLastEntry(st, mid, leg, dayLabel, now); return e ? e.ids : null; }
/* ★★ 90-L: 「차 → 우리 지점」 도로 선 — routeLast 칸의 geo(구간별 선 · ids 와 같은 차례 · geo[k] = ids[k] 로 들어가는 선)에서 자른다.
   · 지금 보는 차례(ordList)와 그 칸 ids 가 **같을 때만** · 우리 지점 다음 구간은 **안 보낸다**
   · 이미 끝난 곳까지의 구간은 건너뛰고(지나간 길 0) · 차 위치가 있으면 선 위 가장 가까운 점부터 · 300m 넘게 벗어나면 ''(종전 직선)
   · 차 위치가 없으면(출발 전) 첫 남은 구간 시작(= 출발지 또는 마지막으로 끝낸 곳)부터 */
export function routeCut(entry, ordList, mid, leg, st, date, car, loose) {
  if (!entry || !Array.isArray(entry.geo) || !Array.isArray(ordList)) return '';
  const ids = entry.ids, ord = cleanOrder(ordList);
  if (ids.length !== ord.length || ids.some((x, i) => x !== ord[i])) return '';
  const k = ids.indexOf(String(mid)); if (k < 0) return '';
  let j0 = 0; while (j0 < k && stopDone(st || {}, leg, ids[j0], date)) j0++;
  let P = [];
  for (let j = j0; j <= k; j++) { const g = lineDecode(entry.geo[j] || ''); if (!g.length) return ''; P = P.concat(P.length ? g.slice(1) : g); }
  if (P.length < 2) return '';
  if (car && geoOk(car.lat, car.lon)) {
    const c = [Number(car.lat), Number(car.lon)]; let best = 1e18, bi = 0, bu = 0;
    for (let i = 0; i < P.length - 1; i++) { const r = segDist(c, P[i], P[i + 1]); if (r.d < best) { best = r.d; bi = i; bu = r.u; } }
    if (best > ROUTE_OFF_M) return loose ? lineEncode(P.slice(0, LINE_MAX_PTS)) : '';   /* ★ 91-I: loose — 벗어났어도 받아 둔 선 그대로(점선으로 안 돌아감 · 다시 받기는 push 가) */
    const a = P[bi], b = P[bi + 1], q = [a[0] + (b[0] - a[0]) * bu, a[1] + (b[1] - a[1]) * bu];
    P = [q].concat(P.slice(bi + 1));
  }
  return lineEncode(P.slice(0, LINE_MAX_PTS));
}
/* ★★ 90-V2: 선 길이(m) — 차 → 우리 지점 도로 선(`route`)의 길이로 「약 ○km 남음」 */
export function lineLenM(str) {
  const P = lineDecode(str); let m = 0;
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], k = Math.PI / 180;
    const dLat = (b[0] - a[0]) * k, dLon = (b[1] - a[1]) * k, h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * k) * Math.cos(b[0] * k) * Math.sin(dLon / 2) ** 2;
    m += 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)); }
  return m;
}
/* ★★ 90-V2: 다시 받은 도착 예정(ms) 우선 — 아직 안 지났거나 1분 안에 지난 값만(지난 값은 앱 예정으로) · 없으면 null */
export function minLeftReta(reta, now) {
  const ms = Number(reta); if (!(ms > 0)) return null;
  const t = (now == null) ? Date.now() : now; if (ms < t - 60 * 1000) return null;
  return Math.ceil((ms - t) / 60000);
}
/* ★ 90-L: 도착 예정까지 남은 분(올림 · 서버 KST) — 예정 없음 null · 지났으면 음수 그대로(화면이 「잠시 후」) */
export function minLeftOf(eta, now) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(eta || '')); if (!m) return null;
  const k = new Date(((now == null) ? Date.now() : now) + 9 * 3600 * 1000);
  const nowS = k.getUTCHours() * 3600 + k.getUTCMinutes() * 60 + k.getUTCSeconds();
  return Math.ceil(((Number(m[1]) * 60 + Number(m[2])) * 60 - nowS) / 60);
}
export function cleanEta(eta) {
  const out = {};
  if (!eta || typeof eta !== 'object' || Array.isArray(eta)) return out;
  let n = 0;
  for (const k of Object.keys(eta)) {
    if (n >= ETA_MAX) break;
    const id = String(k);
    const v = String(eta[k] || '');
    if (!id || id.length > 40 || !/^[A-Za-z0-9_.:-]+$/.test(id)) continue;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) continue;
    out[id] = v; n++;
  }
  return out;
}

/* ── 업체 소유자 · 업종 · 살아 있나 ─────────────────────────────────────────
   ★ `api/driver-auth.js resolveOwnerUid`·`orgBizType`·`ownerAlive` 와 **같은 순서**다
     (77-D 에서 그쪽이 이것을 부르게 합칠 자리 — 지금은 driver-auth 를 안 건드렸다).
   ① 소유자 = `users` 에서 `orgId == org` · 기사·도우미 아님 · 승인 · 탈퇴 아님 · **하나일 때만**
     `_test` 는 마스터(`admins` 첫 문서)
   ② 업종 = 소유자 `users.bizType` → 없으면 `data/orgDriver.bizType` → 그래도 모르면 `academy`
   ③ 살아 있나 = 마스터면 참 · 아니면 `isAliveUser`(lib/period.js 한 벌) */
const BIZ_KNOWN = ['academy', 'public', 'logistics', 'delivery'];
export async function orgInfo(A, org, now) {
  const t = (now == null) ? Date.now() : now;
  const out = { ownerUid: '', alive: false, biz: 'academy', orgName: '', orgTel: '', startName: '' };
  let owners = [], readErr = false;   /* ★★ 95-C: 「살아 있나」를 정하는 읽기가 실패했는가(실패일 때만 readErr 칸 · 정상이면 답 바이트 그대로) */
  try {
    const snap = await A.db.collection('users').where('orgId', '==', String(org)).get();
    snap.forEach((d) => {
      const u = d.data() || {};
      if (u.role === 'driver' || u.role === 'helper') return;
      if (u.approved !== true || u.withdrawn === true) return;
      owners.push({ id: d.id, u: u });
    });
  } catch (e) { owners = []; readErr = true; }
  let bizGot = '', destRaw = null;
  if (owners.length === 1) {
    out.ownerUid = owners[0].id;
    out.alive = isAliveUser(owners[0].u, t);
    bizGot = BIZ_KNOWN.indexOf(String(owners[0].u.bizType || '')) >= 0 ? String(owners[0].u.bizType) : '';
    try { if ((await A.db.collection('admins').doc(out.ownerUid).get()).exists) out.alive = true; } catch (e) { if (!out.alive) readErr = true; }
  } else if (/_test$/.test(String(org))) {
    try {
      const s = await A.db.collection('admins').limit(1).get();
      s.forEach((d) => { if (!out.ownerUid) out.ownerUid = d.id; });
      out.alive = !!out.ownerUid;
    } catch (e) { readErr = true; }
  }
  try {
    const os = await orgRef(A, org).collection('data').doc('orgDriver').get();
    const ov = (os.exists && os.data()) || null;
    if (ov && ov.value) {
      const o = JSON.parse(ov.value) || {};
      out.orgName = String(o.name || '');
      out.orgTel = String(o.tel || '');                         /* ★ 77-C: 기사 연락처가 없을 때 쓰는 업체 전화 */
      destRaw = o.destName;                                       /* ★ 90-L: 출발지 이름(업체 설정 — 학원·센터 이름) · ★★ 95-E: 업종을 안 뒤 destNameFix */
      if (destSetOf(o)) { out.destLat = Number(o.destLat); out.destLon = Number(o.destLon); }   /* ★★ 95-E: 옛 처음 좌표(안 넣음)는 없음 */
      if (geoOk(o.finalLat, o.finalLon)) { out.finalLat = Number(o.finalLat); out.finalLon = Number(o.finalLon); }   /* ★ 91-Q ①: 최종 도착지(회사) — 없으면 업체 주소 */   /* ★ 91-N: 업체 주소 좌표(학원·공공 등원 도착지 — 다시 받기가 쓴다) */
      if (!bizGot && BIZ_KNOWN.indexOf(String(o.bizType || '')) >= 0) bizGot = String(o.bizType);
    }
  } catch (e) {}
  out.biz = bizGot || 'academy';
  if (destRaw !== null) out.startName = destNameFix(destRaw, out.biz).slice(0, 40);
  if (readErr) out.readErr = true;
  return out;
}

/* ══ ★★ 95-E — 업체 도착지 한 벌(앱 index.html orgDestSet·destNameFix 와 같은 뜻 · 묶음 live95e 가 맞댄다) ══
   · 옛 처음 좌표(37.4467·126.6516 — 전에 모든 새 업체에 들어가던 값)는 「안 넣음」 — 단 그 자리에 정말 주소를 검색해 넣은 업체는 요약에 destSet:true(앱 buildOrgDriver)
   · 이름: 업종별 처음 이름 · 다른 업종의 옛 처음 값(물류·택배·공공의 「학원」, 물류·택배의 「센터」)은 그 업종 이름으로 읽음 */
export const ORG_DEF_LAT = 37.4467, ORG_DEF_LON = 126.6516;
export const DEST_NAME_DEF = { academy: '학원', public: '센터', logistics: '회사', delivery: '터미널' };
export function destSetOf(o) {
  o = o || {};
  if (!geoOk(o.destLat, o.destLon)) return false;
  if (Number(o.destLat) === ORG_DEF_LAT && Number(o.destLon) === ORG_DEF_LON && o.destSet !== true) return false;
  return true;
}
export function destNameFix(raw, biz) {
  raw = String(raw == null ? '' : raw).trim(); if (raw === 'undefined' || raw === 'null') raw = '';
  const def = DEST_NAME_DEF[biz] || '학원';
  if (!raw) return def;
  if (raw === '학원' && biz !== 'academy') return def;
  if (raw === '센터' && (biz === 'logistics' || biz === 'delivery')) return def;
  return raw;
}

/* 차량 이름 — `data/cars` 에서 찾는다(없으면 빈 글자) */
export async function carName(A, org, carId) {
  return (await carInfo(A, org, carId)).name;
}
/* ★ 77-C: 차량 한 대의 이름·기사 연락처 — `data/cars` 한 번 읽기.
   기사 연락처는 **차량관리 「연락처」 칸(`cars[].phone`)** 이다 — 기사 계정(PIN)에는 번호 칸이 없다. */
export async function carInfo(A, org, carId) {
  try {
    const s = await orgRef(A, org).collection('data').doc('cars').get();
    const list = JSON.parse(String(((s.exists && s.data()) || {}).value || '[]'));
    const c = Array.isArray(list) ? list.find((x) => x && String(x.id) === String(carId)) : null;
    return c ? { name: String(c.name || ''), phone: String(c.phone || '') } : { name: '', phone: '' };
  } catch (e) { return { name: '', phone: '' }; }
}
/* ★ 77-C: 위치 화면 「📞 기사에게 전화」 번호 — **한 벌**(사장님 12-01 18:17).
   ① 그 운행 차량의 기사 연락처(`cars[].phone`) → ② 없으면 업체 전화(`orgDriver.tel`) → ③ 없으면 빈 값(단추 없음).
   ★ 숫자·「-」·「+」 밖의 글자는 버린다(`tel:` 주소에 들어간다 · 9자 미만이면 번호가 아니다). */
export function telOf(carPhone, orgTel) {
  const clean = (x) => String(x || '').replace(/[^0-9+-]/g, '');
  const ok = (x) => x.replace(/[^0-9]/g, '').length >= 9;
  const a = clean(carPhone), b = clean(orgTel);
  return ok(a) ? a : (ok(b) ? b : '');
}

/* 그 차량에 **위치 공유를 동의한 사람**이 있나 — 기사(`drv_<org>_<car>`) 또는 그 차량 도우미.
   동의는 `orgs/{org}/drivers/{uid}.liveConsentAt` (start 창구가 서버에서 적는다). */
export async function carConsented(A, org, carId) {
  try {
    const s = await orgRef(A, org).collection('drivers').where('carId', '==', String(carId)).get();
    let ok = false;
    s.forEach((d) => { if (Number((d.data() || {}).liveConsentAt) > 0) ok = true; });
    return ok;
  } catch (e) { return false; }
}

/* ── 청소 — **그 업체의 만료된 문서만** 지운다(이력 0) ──────────────────────
   ★ `where('org','==',org)` 하나 — 남의 업체 문서는 **읽지도 지우지도 않는다**. */
/** ★ 77-G: 제공사실 한 건 — 실제로 위치 링크가 **나간** 받는 이에게만(보낸 쪽이 부른다).
    남기는 것: 기관·차량·다리·«회원» 아이디·받는 번호 **끝 4자리**·경로(어디서 보냈나)·목적·시각·보존 끝. 좌표 0. */
export async function logProvide(A, rec, now) {
  const t = (now == null) ? Date.now() : now;
  const r = rec || {};
  const rcv = (Array.isArray(r.rcv) ? r.rcv : []).map(tail4).filter(Boolean);
  if (!r.org || !rcv.length) return false;
  /* ★ 77-H: 대상(subject = 그 차를 운행 중인 기사·도우미 uid)·취득경로는 **운행 문서(carLive)** 에서 — 없으면 빈칸 */
  let subject = '', source = '';
  try {
    if (r.carId) {
      const cs = await A.db.collection(COL_CAR).doc(carDocId(r.org, r.carId)).get();
      const c = (cs.exists && cs.data()) || {};
      if (String(c.org || '') === String(r.org)) { subject = String(c.by || ''); source = String(c.source || ''); }
    }
  } catch (e) {}
  const ex = await expireOf(t);
  try {
    await A.db.collection(COL_PROVIDE).add(Object.assign({
      org: String(r.org), carId: String(r.carId || ''), leg: String(r.leg || ''), memberId: String(r.memberId || ''),
      rcvTail: rcv, via: String(r.via || ''), subject: subject, source: source, service: SERVICE, method: '알림톡 링크(위치 화면)',
      purpose: PURPOSE[String(r.leg || '')] || '차량 위치 안내',
      at: t, day: kstDateStr(t)
    }, ex));
    return true;
  } catch (e) { return false; }
}
/** ★ 77-G: 기사에게 보여 줄 오늘 제공 내역(제19조③ 통보) — 그 차량 · 오늘 · 최근 50건 · 좌표 0 */
export async function providedToday(A, org, carId, now) {
  const t = (now == null) ? Date.now() : now;
  const date = kstDateStr(t);
  const out = [];
  try {
    const s = await A.db.collection(COL_PROVIDE).where('org', '==', String(org)).get();
    s.forEach((d) => {
      const v = d.data() || {};
      if (String(v.org) !== String(org) || String(v.carId) !== String(carId) || v.day !== date) return;
      const k = new Date(Number(v.at) + KST);
      out.push({ at: Number(v.at), hm: String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'),
                 memberId: String(v.memberId || ''), rcv: (Array.isArray(v.rcvTail) ? v.rcvTail : []).map((x) => '…' + x), purpose: String(v.purpose || '') });
    });
  } catch (e) { return null; }
  out.sort((a, b) => b.at - a.at);
  return out.slice(0, 50);
}

/** ★ 77-H: 받음 한 건 — 그 분 묶음 문서에 초 단위 시각 하나(같은 초는 한 번) · 참·거짓 돌려줌(실패해도 던지지 않는다) */
export async function logRecv(A, rec, now) {
  const t = (now == null) ? Date.now() : now;
  const r = rec || {};
  if (!r.org || !r.carId) return false;
  const sec = Math.floor(t / 1000);
  const ref = A.db.collection(COL_RECV).doc(recvDocId(r.org, r.carId, r.subject, t));
  const ex = await expireOf(t);
  try {
    await A.db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      const old = (s.exists && s.data()) || null;
      const times = (old && Array.isArray(old.times)) ? old.times.slice() : [];
      if (times.indexOf(sec) < 0) times.push(sec);
      tx.set(ref, old ? Object.assign({}, old, { times: times }) : Object.assign({
        org: String(r.org), carId: String(r.carId), subject: String(r.subject || ''), source: String(r.source || ''),
        service: SERVICE, recipient: '', times: times, day: kstDateStr(t), minute: kstMinute(t)
      }, ex));
    });
    return true;
  } catch (e) { return false; }
}

/** ★ 77-H: 마스터 열람(개인위치정보주체 열람 요구 대응) — 그 업체·그날(·그 사람) 받음 묶음과 제공 기록 · 좌표 0 */
export async function recordsOf(A, org, day, subject) {
  const out = { recv: [], provide: [] };
  const sub = String(subject || '');
  const s1 = await A.db.collection(COL_RECV).where('org', '==', String(org)).get();
  s1.forEach((d) => {
    const v = d.data() || {};
    if (String(v.org) !== String(org) || v.day !== day || (sub && String(v.subject) !== sub)) return;
    const ts = (Array.isArray(v.times) ? v.times : []).map(Number).filter(isFinite).sort((a, b) => a - b);
    out.recv.push({ carId: String(v.carId || ''), subject: String(v.subject || ''), source: String(v.source || ''), service: String(v.service || ''),
      minute: String(v.minute || ''), first: ts.length ? ts[0] : 0, last: ts.length ? ts[ts.length - 1] : 0, n: ts.length });
  });
  const s2 = await A.db.collection(COL_PROVIDE).where('org', '==', String(org)).get();
  s2.forEach((d) => {
    const v = d.data() || {};
    if (String(v.org) !== String(org) || v.day !== day || (sub && String(v.subject || '') !== sub)) return;
    out.provide.push({ at: Number(v.at) || 0, carId: String(v.carId || ''), subject: String(v.subject || ''), source: String(v.source || ''),
      rcvTail: (Array.isArray(v.rcvTail) ? v.rcvTail : []).map(String), purpose: String(v.purpose || ''), leg: String(v.leg || ''), via: String(v.via || '') });
  });
  out.recv.sort((a, b) => a.first - b.first);
  out.provide.sort((a, b) => a.at - b.at);
  return out;
}

/** ★ 77-G2: 동의·철회 한 건 — 실패해도 동작은 막지 않는다(기록만 빠짐 · 참·거짓 돌려줌) */
export async function logConsent(A, org, uid, kind, now, why) {
  const t = (now == null) ? Date.now() : now;
  if (!org || !uid || (kind !== 'grant' && kind !== 'revoke' && kind !== 'reset')) return false;   /* ★ 90-W: reset(기사·기기가 바뀜) */
  const ex = await expireOf(t);
  try {
    await A.db.collection(COL_CONSENT).add(Object.assign({ org: String(org), uid: String(uid), kind: kind, at: t, day: kstDateStr(t) }, why ? { why: String(why).slice(0, 20) } : {}, ex));
    return true;
  } catch (e) { return false; }
}

/** ★★ 90-W: 위치 동의는 **사람마다** — 기사 계정은 차량마다 하나라 기사(기기)가 바뀌어도 uid 가 같다 →
    기기를 풀거나 PIN 을 바꾸거나 지울 때 그 계정의 동의·철회 표시를 비운다(새 사람은 「처음」 → 다음 운행 때 동의 창) ·
    문서가 **있을 때만** 고친다(없는 배정 문서를 만들면 규칙 isActiveDriver 가 열린다) · 동의·철회가 있었을 때만 `reset` 한 줄(까닭 why) */
export async function consentReset(A, org, uid, why, now) {
  const t = (now == null) ? Date.now() : now;
  if (!org || !uid) return false;
  try {
    const ref = A.db.collection('orgs').doc(String(org)).collection('drivers').doc(String(uid));
    const s = await ref.get();
    if (!s.exists) return false;
    const v = s.data() || {};
    if (!(Number(v.liveConsentAt) > 0) && !(Number(v.liveConsentOffAt) > 0)) return false;
    await ref.set({ liveConsentAt: 0, liveConsentOffAt: 0 }, { merge: true });
    await logConsent(A, org, uid, 'reset', t, why);
    return true;
  } catch (e) { return false; }
}

/** ★★ 94-B: 그 업체의 열린 운행을 모두 닫는다(탈퇴 직후 · 업체가 살아 있지 않은데 올리기가 올 때) —
    닫은 꼴은 api/live closeRun 과 같다(좌표·열쇠·도착 예정 0 · ended · endWhy = why) · 받는 분 링크는 다음 보기부터 끝
    · 이미 닫힌 문서는 그대로 · 돌려주는 값 = 닫은 수 · 실패해도 던지지 않는다(부르는 쪽 일을 막지 않음) */
export async function closeOrgRuns(A, org, now, why) {
  const t = (now == null) ? Date.now() : now;
  if (!org) return 0;
  let n = 0;
  try {
    const snap = await A.db.collection(COL_CAR).where('org', '==', String(org)).get();
    const refs = [];
    snap.forEach((d) => { const c = d.data() || {}; if (!c.ended) refs.push(d.ref || A.db.collection(COL_CAR).doc(d.id)); });
    for (const ref of refs) {
      try {
        const ok = await A.db.runTransaction(async (tx) => {
          const s = await tx.get(ref); if (!s.exists) return false;
          const c = s.data() || {}; if (c.ended) return false;
          tx.set(ref, { org: c.org, carId: c.carId, runId: c.runId, leg: c.leg, day: c.day, keyHash: '', lat: null, lon: null, acc: null, at: 0, eta: {},
                        ended: true, endedAt: t, endWhy: String(why || 'org'), startedAt: c.startedAt, expiresAt: c.expiresAt });
          return true;
        });
        if (ok) n++;
      } catch (e) {}
    }
  } catch (e) {}
  return n;
}

export async function cleanOrg(A, org, now) {
  const t = (now == null) ? Date.now() : now;
  let n = 0;
  /* ★ 77-G: 보존 기간이 지난 제공사실 기록도 같이 지운다(그 업체 것만) · ★ 77-G2: 동의·철회 기록도 같은 6개월 · ★ 77-H: 받음 기록도 */
  for (const col of [COL_PROVIDE, COL_CONSENT, COL_RECV]) {
    try {
      const s = await A.db.collection(col).where('org', '==', String(org)).get();
      const dead = [];
      s.forEach((d) => { const v = d.data() || {}; if (String(v.org || '') === String(org) && !(Number(v.expireAt) > t)) dead.push(d.ref); });
      for (const r of dead.slice(0, 200)) { try { await r.delete(); n++; } catch (e) {} }
    } catch (e) {}
  }
  for (const col of [COL_CAR, COL_VIEW]) {
    try {
      const s = await A.db.collection(col).where('org', '==', String(org)).get();
      const dead = [];
      s.forEach((d) => {
        const v = d.data() || {};
        if (String(v.org || '') !== String(org)) return;          /* 한 번 더 — 남의 것은 안 건드린다 */
        if (!(Number(v.expiresAt) > t)) dead.push(d.ref);
      });
      for (const r of dead) { try { await r.delete(); n++; } catch (e) {} }
    } catch (e) {}
  }
  return n;
}

/* ── 보기 토큰 발급 — `issueView(A, org, m, leg, opt)` ─────────────────────
   부르는 곳(77-D): 하원 PIN(`driver-auth leaveNotify`) · 출발 알림 일괄 발송(`send-alimtalk`).
   · 차량·지점은 **서버가** `lib/day-plan.js` + **KST 오늘**로 정한다(앱이 보낸 요일·차량 불신)
   · 좌표 없는 지점이면 `place:null` — **기관 좌표로 바꾸지 않는다**(v156)
   · 같은 아이·같은 다리·같은 날은 **하나**(있으면 그 토큰을 다시 준다)
   반환: { ok:true, token, carId, reused } 또는 { ok:false, why }
     why: 'off'(깃발) · 'expired'(기간 끝) · 'badleg' · 'nocar'(그날 차량 없음)
          · 'consent'(그 차량 기사·도우미 동의 없음) · 'error'
   ★ 못 붙이면 **까닭을 돌려준다** — 77-D 가 그 까닭으로 「위치 없이 문자」로 떨어진다(사장님 판단 4). */
/** 그날 그 차·그 다리의 지점 목록 — [{id, lat, lon}] (명단 차례 · 좌표 없으면 null — 번호에는 센다) */
/* ★★ 92-T: 택배는 `date`(서버 한국 날짜)·`done`(그 차 `carState.delivDone`)을 받아 「오늘 하루 배송」 판정(`DP.dlvOn`)으로 고른다 ·
   둘 다 안 주면(옛 부름) 종전 요일 · 택배가 아니면 늘 종전 */
export async function stopListOf(A, org, carId, leg, biz, day, list, date, done) {
  let ms = Array.isArray(list) ? list : null;
  if (!ms) {
    try {
      const s = await orgRef(A, org).collection('data').doc('members').get();
      ms = JSON.parse(String(((s.exists && s.data()) || {}).value || '[]'));
    } catch (e) { ms = []; }
  }
  if (!Array.isArray(ms)) return [];
  const out = [];
  ms.forEach((x) => {
    if (!x || x.id == null) return;
    if (date && biz === 'delivery') { if (!DP.dlvOn(x, biz, date, date, (done || {})[String(x.id)], day)) return; }
    else if ((Array.isArray(x.days) ? x.days : []).indexOf(day) < 0) return;
    if (DP.dayCarOf(x, day, dpLeg(leg), biz) !== String(carId)) return;
    const p = DP.dayPlaceOf(x, day, dpLeg(leg), biz);
    const ok = p && geoOk(p.lat, p.lon);
    out.push({ id: String(x.id), lat: ok ? Number(p.lat) : null, lon: ok ? Number(p.lon) : null });
  });
  return out.slice(0, 200);
}
/* 그 아이(곳)가 그날 끝났나 — 하원 dropDone · 납품·배송 delivDone · 픽업은 오늘 「끔」(stopsView·routeCut 한 벌) */
export function stopDone(S, leg, id, date) {
  if (leg === 'drop') return String((S.dropDone || {})[id] || '') === date;
  if (leg === 'depart') return String((S.delivDone || {})[id] || '') === date;
  return !!(S.ride && DP.rideOffToday(S.ride[id], 'on', date, ''));
}
/** 보기용 — 순서 번호·끝남·앞에 남은 곳 (아이디는 내보내지 않는다) */
export function stopsView(stops, mid, leg, st, eta, date, order) {
  const L = Array.isArray(stops) ? stops.slice() : [];
  if (!L.length) return null;
  const e = eta || {};
  const hmOk = (x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || ''));
  /* 그날 최적화 순서 = 도착 예정 시각 차례(같거나 없으면 명단 차례 그대로) */
  const idx = new Map(L.map((x, i) => [x.id, i]));
  /* ★★ 90-J: 운행 문서에 **순서 id 목록**이 있으면 그 차례가 먼저다(직접 정한 순서·앞끝 고정 — 도착 예정이 없어도) ·
     목록에 없는 곳은 그 뒤에 종전 차례(도착 예정 → 명단) · 목록이 비면 종전 그대로 */
  const ord = (Array.isArray(order) && order.length) ? new Map(order.map((id, i) => [String(id), i])) : null;
  L.sort((a, b) => {
    if (ord) {
      const oa = ord.has(a.id) ? ord.get(a.id) : 1e9, ob = ord.has(b.id) ? ord.get(b.id) : 1e9;
      if (oa !== ob) return oa - ob;
    }
    const ea = hmOk(e[a.id]) ? e[a.id] : '99:99', eb = hmOk(e[b.id]) ? e[b.id] : '99:99';
    return ea < eb ? -1 : ea > eb ? 1 : idx.get(a.id) - idx.get(b.id);
  });
  const doneOf = (id) => stopDone(st || {}, leg, id, date);
  let myN = 0, ahead = 0;
  const out = [];
  L.forEach((x, i) => {
    const n = i + 1, done = doneOf(x.id);
    if (x.id === String(mid)) myN = n;
    if (geoOk(x.lat, x.lon)) out.push({ n: n, lat: Number(x.lat), lon: Number(x.lon), done: done, me: x.id === String(mid) });
  });
  if (myN) L.forEach((x, i) => { if (i + 1 < myN && !doneOf(x.id)) ahead++; });
  return { stops: out, myN: myN, total: L.length, ahead: ahead };
}

export async function issueView(A, org, m, leg, opt) {
  const o = opt || {};
  const now = (o.now == null) ? Date.now() : o.now;
  if (!liveOnFor(org)) return { ok: false, why: 'off' };
  if (!m || m.id == null || !org) return { ok: false, why: 'error' };
  const info = o.info || await orgInfo(A, org, now);
  if (!info.alive) return { ok: false, why: 'expired' };
  const biz = info.biz;
  if (!legOk(biz, leg)) return { ok: false, why: 'badleg' };
  const day = DP.todayDay(now);
  const carId = DP.dayCarOf(m, day, dpLeg(leg), biz);
  if (!carId) return { ok: false, why: 'nocar' };
  if (!(await carConsented(A, org, carId))) return { ok: false, why: 'consent' };
  const date = kstDateStr(now);
  const memberId = String(m.id);

  /* 같은 아이·다리·날이면 그 토큰을 다시 쓴다 — 그 업체 문서만 훑는다(만료는 건너뛴다) */
  try {
    const s = await A.db.collection(COL_VIEW).where('org', '==', String(org)).get();
    let hit = '';
    s.forEach((d) => {
      const v = d.data() || {};
      if (hit) return;
      if (String(v.memberId) === memberId && v.leg === leg && v.day === date
          && Number(v.expiresAt) > now && !v.closed) hit = d.id;
    });
    if (hit) return { ok: true, token: hit, carId: carId, reused: true };
  } catch (e) { return { ok: false, why: 'error' }; }

  const p = DP.dayPlaceOf(m, day, dpLeg(leg), biz);
  const place = (p && geoOk(p.lat, p.lon))
    ? { label: String(p.loc || ''), lat: Number(p.lat), lon: Number(p.lon) } : null;
  const token = newToken();
  const ci = await carInfo(A, org, carId);
  /* ★★ 77-G: 경유 지점 번호 — 그날 그 차·그 다리에 타는(받는) «회원» 의 **아이디·좌표만** 발급 때 한 번 모아 둔다
     (보기마다 명단을 또 읽지 않게 · 이름·주소·건물명은 담지 않는다 · 이 문서는 서버만 읽는다).
     순서는 보기 때 정한다(그날 최적화 순서 = 운행 문서의 도착 예정 차례 → 없으면 이 명단 차례). */
  /* ★★ 92-T: 택배는 그 차 완료 기록을 한 번 읽어 「오늘 하루 배송」으로 고른다(읽기 1 · 택배만) */
  let dlvDone = null;
  if (biz === 'delivery') {
    try { const cs = await orgRef(A, org).collection('carState').doc(String(carId)).get(); dlvDone = (JSON.parse(String(((cs.exists && cs.data()) || {}).value || '{}')) || {}).delivDone || {}; } catch (e) { dlvDone = {}; }
  }
  const stops = await stopListOf(A, org, carId, leg, biz, day, o.list, biz === 'delivery' ? date : '', dlvDone);
  const doc = {
    org: String(org), memberId: memberId, carId: String(carId), leg: leg, day: date,
    name: String(m.name || ''), place: place,
    orgName: String(o.orgName || info.orgName || ''),
    carName: String(o.carName != null ? o.carName : ci.name),
    /* ★ 77-C: 「📞 기사에게 전화」 — 발급 때 한 번 정해 둔다(보기마다 `data/cars` 를 또 읽지 않게).
       보는 쪽에는 **wait·live 일 때만** 나간다(viewOf). */
    driverTel: telOf(ci.phone, info.orgTel),
    /* ★ 77-C2: 업종(앱 내부 값 넷 — academy·public·logistics·delivery) — 위치 화면이 업종 낱말을 정확히 쓰게.
       발급 때 한 번 둔다(보기마다 읽기 0 추가) · expired 응답에는 칸이 없다. */
    biz: (BIZ_KNOWN.indexOf(String(biz)) >= 0 ? String(biz) : ''),
    stops: stops,
    startLabel: String(info.startName || ''),   /* ★ 90-L: 「● 출발」 줄 — 다른 경유지 이름·주소는 0 */
    issuedAt: now, expiresAt: kstDayEnd(now), closed: ''   /* ★ 91-O 보정: 그날 자정까지(그 곳 완료·운행 끝·공유 끝은 상태로) */
  };
  try { await A.db.collection(COL_VIEW).doc(token).set(doc); }
  catch (e) { return { ok: false, why: 'error' }; }
  return { ok: true, token: token, carId: String(carId), reused: false };
}

/* ── 「출발 알림 나감」 하루 한 번 표시 — `leaveSent`(lib/send-guard.js)와 **같은 꼴** ──
   `departSent/{org}` = { day, ids:{회원id:true} } · 날짜가 바뀌면 덮어쓴다(이력 0) · 트랜잭션.
   ★ **정말 나갔을 때만** 찍는다(`sent > 0` — v275 보정1) — 그 판단은 부르는 쪽(77-D)이 한다. */
export async function markDepartSent(A, org, memberId, now) {
  const id = String(memberId || '');
  if (!org || !id) return false;
  const ref = A.db.collection(COL_DEPART).doc(String(org));
  const day = kstDateStr(now);
  try {
    await A.db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      const cur = (s.exists && s.data()) || null;
      const ids = (cur && String(cur.day || '') === day && cur.ids && typeof cur.ids === 'object') ? cur.ids : {};
      ids[id] = true;
      tx.set(ref, { day: day, ids: ids, updatedAt: (now == null ? Date.now() : now) });
    });
    return true;
  } catch (e) { return false; }
}
export async function departSentToday(A, org, memberId, now) {
  const id = String(memberId || '');
  if (!org || !id) return false;
  try {
    const s = await A.db.collection(COL_DEPART).doc(String(org)).get();
    if (!s.exists) return false;
    const v = s.data() || {};
    if (String(v.day || '') !== kstDateStr(now)) return false;
    return ((v.ids || {})[id] === true);
  } catch (e) { return false; }
}

/* ── 보기 — 그 아이에게 보일 것만 만든다 (B-2 칸 전수 · 이 밖의 칸 0) ─────────
   상태 판정은 **원본**(`orgs/{org}/carState/{carId}`)을 본다 — 새 원본을 만들지 않는다:
     하원 `dropDone[id] === 오늘` → done · 물류·택배 `delivDone[id] === 오늘` → done
     등원 `ride[id].on === false` **(그 끔이 오늘 것 — `rideOffToday`)** → ended (「태웠다」와 「오늘 안 탐」이 같은 값이라 중립 문구)
   ★ 77-C: B-2 에 **`driverTel`** 한 칸 — wait·live 일 때만 있다(사장님 12-01 18:17).
   ★ 77-C2: B-2 에 **`biz`** 한 칸(academy·public·logistics·delivery) — wait·live·done·ended 에 있고 **expired 에는 없다**
     (있는지 없는지 새지 않게 — 다른 칸과 같은 원칙 · 옛 토큰처럼 발급 때 칸이 없었으면 빈 글자).
   ★ done·ended·expired 면 **차량 위치를 아예 안 준다**(내린 뒤 같은 차 다른 아이 동선을 못 본다). */
const EXPIRED = Object.freeze({ ok: true, state: 'expired', orgName: '', carName: '', name: '',
  leg: '', place: null, car: null, eta: '', doneAt: '' });
export function expiredView() { return Object.assign({}, EXPIRED); }

export async function viewOf(A, token, now) {
  const t = (now == null) ? Date.now() : now;
  if (!isToken(token)) return expiredView();
  let v;
  try {
    const s = await A.db.collection(COL_VIEW).doc(String(token)).get();
    if (!s.exists) return expiredView();
    v = s.data() || {};
  } catch (e) { return expiredView(); }
  if (!(Number(v.expiresAt) > t) || v.closed || String(v.day || '') !== kstDateStr(t)) return expiredView();
  if (!liveOnFor(v.org)) return { ok: false, why: 'off' };          /* ★ 77-G: 그 기관이 꺼져 있으면 보기도 꺼짐 */
  const base = {
    ok: true, state: 'wait',
    orgName: String(v.orgName || ''), carName: String(v.carName || ''), name: String(v.name || ''),
    leg: String(v.leg || ''),
    biz: (BIZ_KNOWN.indexOf(String(v.biz || '')) >= 0 ? String(v.biz) : ''),   /* ★ 77-C2 · expired 에는 없다 */
    place: (v.place && geoOk(v.place.lat, v.place.lon))
      ? { label: String(v.place.label || ''), lat: Number(v.place.lat), lon: Number(v.place.lon) } : null,
    car: null, eta: '', doneAt: ''
  };
  const org = String(v.org || ''), carId = String(v.carId || ''), mid = String(v.memberId || '');
  const date = kstDateStr(t);

  /* ★ 77-C: 「📞 기사에게 전화」 — **wait·live 일 때만** 칸이 생긴다(done·ended·expired 에는 칸 자체가 없다).
     번호가 없으면(차량 연락처·업체 전화 둘 다 없음) 빈 값 → 화면은 단추를 안 그린다. */
  const tel = String(v.driverTel || '');
  /* ★ 77-G: wait·live 에는 경유 지점 칸(stops·myN·total·ahead)도 붙는다 — 번호·좌표·끝남·「우리」 표시만(이름·주소·아이디 0) */
  let stState = null, etaMap = null, ordList = null, runGeo = null, retaMine = null;
  const withTel = (o) => {
    o.driverTel = tel;
    /* ★★ 90-L: 카카오T 「안심공유」 꼴 — 남은 분 · 출발지 이름 · 「차 → 우리 지점」 도로 선(멈춤이면 선 0 — 위치를 감춘다) */
    { const rm = minLeftReta(retaMine, t); o.minLeft = (rm !== null) ? rm : minLeftOf(o.eta, t); }   /* ★ 90-V2: 다시 받은 실제 도로 시간 우선 */
    o.startLabel = String(v.startLabel || '');
    /* ★ 90-O2: 운행 중 다시 받은 길(운행 문서 rgeo · 차 위치에서 출발)이 그 차례와 맞으면 먼저 · 아니면 종전(차량 기록 routeLast — 출발지 기준) */
    const rg = (runGeo && routeCut(runGeo, ordList, mid, v.leg, stState, date, null) !== '') ? runGeo : routeLastEntry(stState, mid, v.leg, DP.todayDay(t), t);
    o.route = (o.state === 'paused') ? '' : routeCut(rg, ordList, mid, v.leg, stState, date, o.car);
    /* ★★ 91-I(사장님 12-18 11:54 「선이 됐다가 다시 점선이 되면 안 된다」): 한 번 받은 운행 길(rgeo)이 있으면 비우지 않는다 —
       차례가 바뀌었거나(새 선을 받기 전) 차가 300m 넘게 벗어났어도 **받아 둔 선 그대로**(그 선의 차례로 자름 · 벗어나면 자르지 않음) ·
       새 선은 push 가 받는다(종전 다시 받기 규칙) · 멈춤은 종전대로 0(위치 감춤) */
    if (!o.route && o.state !== 'paused' && runGeo && runGeo.ids.indexOf(mid) >= 0) o.route = routeCut(runGeo, runGeo.ids, mid, v.leg, stState, date, o.car, true);
    /* ★★ 90-V2: 「약 ○km 남음」 — 운행 중(live)에만 · 차 → 우리 지점 도로 선 길이(road) · 선이 없으면 직선 거리(straight) · 멈춤·출발 전 0 */
    if (o.state === 'live' && o.car && o.place) {
      const road = o.route ? lineLenM(o.route) : 0;
      if (road > 0) { o.kmLeft = Math.round(road / 100) / 10; o.kmRoad = true; }
      else { o.kmLeft = Math.round(lineLenM(lineEncode([[o.car.lat, o.car.lon], [o.place.lat, o.place.lon]])) / 100) / 10; o.kmRoad = false; }
    }
    const sv = stopsView(v.stops, mid, v.leg, stState, etaMap, date, ordList);
    o.stops = sv ? sv.stops : []; o.myN = sv ? sv.myN : 0; o.total = sv ? sv.total : 0; o.ahead = sv ? sv.ahead : 0;
    return o;
  };

  /* 그 아이 상태 — 원본 */
  try {
    const cs = await orgRef(A, org).collection('carState').doc(carId).get();
    const st = JSON.parse(String(((cs.exists && cs.data()) || {}).value || '{}')) || {};
    stState = st;
    ordList = routeLastFor(st, mid, v.leg, DP.todayDay(t), t);   /* ★ 90-K: 출발 전 — 마지막 결과 차례(운행 문서 차례가 있으면 아래에서 그것이 이긴다) */
    /* ★ 77-D: 완료 **시각**(`dropAt`·`delivAt` HH:MM — 앱이 날짜 칸 옆에 적는다)으로 `doneAt` 을 채운다 ·
       옛 자료(시각 없음)는 빈 값 그대로 · 꼴이 HH:MM 이 아니면 버린다 */
    const hm = (x) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || '')) ? String(x) : '');
    if (v.leg === 'drop' && String((st.dropDone || {})[mid] || '') === date) { base.state = 'done'; base.doneAt = hm((st.dropAt || {})[mid]); return base; }
    if (v.leg === 'depart' && String((st.delivDone || {})[mid] || '') === date) { base.state = 'done'; base.doneAt = hm((st.delivAt || {})[mid]); return base; }
    /* ★ 77-C: 「끔」이 **오늘 것**일 때만 ended — 어제 끈 것(`offDay` 가 어제)·기준일 뒤의 날짜 없는 옛 꺼짐은
       앱이 이미 풀어 보여 준다(`rideRollover`). 같은 뜻을 `lib/day-plan.js rideOffToday` 한 벌로 본다. */
    if (v.leg === 'pick' && st.ride && DP.rideOffToday(st.ride[mid], 'on', date, '')) { base.state = 'ended'; return base; }
  } catch (e) {}

  /* 차량 — 같은 날 · 같은 다리의 운행만 · 끝났으면 ended */
  try {
    const s = await A.db.collection(COL_CAR).doc(carDocId(org, carId)).get();
    if (!s.exists) return withTel(base);                          /* 아직 출발 전 */
    const c = s.data() || {};
    if (String(c.org || '') !== org || String(c.carId || '') !== carId) return withTel(base);
    if (String(c.day || '') !== date || c.leg !== v.leg) return withTel(base);   /* 다른 다리 운행은 안 보여 준다 */
    /* ★★ 91-O 보정: 그 구간 30분이 지나 공유가 끝났는데(구간 끝 · 또는 끝 시각 지남) 이 곳이 아직 안 끝났으면 **shareoff** —
       차 위치·선 0 · 「📍 위치 공유가 끝났어요 · 도착 예정 HH:MM」(마지막 도착 예정) · 전화 단추 그대로 · 다음 완료로 다시 켜지면 같은 링크가 live 로 돌아온다 */
    if ((c.ended && c.endWhy === 'leg') || (!c.ended && !(Number(c.expiresAt) > t))) {
      base.state = 'shareoff';
      const rm = Number((c.reta || {})[mid]);
      if (rm > 0) { const k = new Date(rm + KST); base.eta = String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'); base.etaAt = Number(c.retaAt) || 0; }
      else { base.eta = String(((c.eta || {})[mid]) || ''); base.etaAt = base.eta ? (Number(c.etaAt) || 0) : 0; }   /* ★ 91-P: 예정을 셈한 때(ms · 모르면 0 — 화면은 꼬리 0) */
      base.driverTel = tel;
      return base;
    }
    if (c.ended) { base.state = 'ended'; return base; }
    base.eta = String(((c.eta || {})[mid]) || '');
    if (c.reta && typeof c.reta === 'object' && Number(c.reta[mid]) > 0) retaMine = Number(c.reta[mid]);   /* ★ 90-V2 */
    etaMap = c.eta || null;
    if (Array.isArray(c.order) && c.order.length) ordList = c.order;   /* ★ 90-J 운행 문서 차례가 먼저 · ★ 90-K 비었으면 마지막 결과 차례 그대로 */
    if (Array.isArray(c.rgeo) && Array.isArray(c.rgeoIds)) runGeo = { ids: cleanOrder(c.rgeoIds), geo: c.rgeo.map((g) => (typeof g === 'string' ? g : '')) };   /* ★ 90-O2 */
    /* ★★ 77-G2(위치정보법 제24조② 일시 중지): 기사가 「잠시 멈춤」이면 **차량 위치 0** · 상태 `paused`(화면 「잠시 위치를 볼 수 없어요」) ·
       멈춤 동안은 서버에 좌표가 **없다**(`pause` 가 지우고 `push` 가 안 적는다) */
    if (c.paused) { base.state = 'paused'; return withTel(base); }
    if (geoOk(c.lat, c.lon) && Number(c.at) > 0) {
      base.state = 'live';
      base.car = { lat: Number(c.lat), lon: Number(c.lon), at: Number(c.at),
                   acc: (Number(c.acc) > 0 ? Math.round(Number(c.acc)) : null) };   /* ★ 77-G: 정확도 — 화면이 튀는 점을 선에서 뺀다 */
    }
  } catch (e) {}
  return withTel(base);
}
