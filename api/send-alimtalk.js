// COSROAD — 알리고 알림톡 발송 (v266)
//
// ── v266 에서 바뀐 것 ────────────────────────────────────────────────────
// v265 까지 이 파일도 send-sms 와 똑같이 **Origin 헤더 한 줄만** 보고,
// 받는 번호·본문·템플릿코드를 요청이 적어 준 그대로 알리고로 보냈다.
// 이제 send-sms 와 **같은 문지기**(lib/send-guard.js)를 쓴다:
//   · 로그인 토큰 필수 · 승인·이용 기간 확인
//   · 받는 번호는 **그 업체 회원 명부**에 있는 번호만 (기사는 자기 차량 회원만)
//   · 템플릿코드는 **서버가 아는 목록**에 있는 것만
//   · 업체별 1분·하루 상한
//
// ★ 번호·본문·키 원문은 응답에도 로그에도 넣지 않는다.

import {
  admin, openGate, fail, whoIsCalling, canSendFor, callerCarScope, orgPhones, rateHit,
  orgLimits, phoneDigits, sha256, TPL_ALLOWED, leaveSentToday, markLeaveSent
} from '../lib/send-guard.js';
/* ★ v328(79-E): 요일별 설정 한 벌 — **앱 79-B 한 벌과 같은 이름·같은 뜻**.
   여기서 쓰는 것은 `dropNeedsNotify`(혼자 하차 또는 그날 다른 곳 하차)와 `todayDay` 둘이다. */
import * as DP from '../lib/day-plan.js';
/* ★★ v297(60-B4b): 본문·버튼·알리고 호출을 `lib/alimtalk-core.js` **한 벌**로 모았다 —
   출석 전용 기기(서버가 보낸다)와 **같은 글·같은 코드**를 쓰기 위한 것이다.
   ★ 앱이 보낸 `message` 가 있으면 **그것을 그대로** 쓴다(글자는 같다 · 배포 직후 옛 앱 호환) —
     없을 때만 여기서 만든다. */
import { buildAlimtalkMessage, alimtalkForm, postAlimtalk, atOk, tplLiveFor, liveButton, buildLiveMessage,
         buildDepartSmsText, buildLeaveMessage, buildLeaveSmsText, tplLeaveCodeFor } from '../lib/alimtalk-core.js';
/* ★★ 77-D: 출발 알림 일괄 발송(`mode:'depart'`) — 위치 토큰 발급·하루 한 번 표시는 `lib/live-core.js` 한 벌 */
import * as LV from '../lib/live-core.js';
import { postSms, smsOk } from '../lib/sms-core.js';
import { cargoMsgGate } from '../lib/cargo-free.js';   /* ★★ 97-B */
import { departSendCore } from '../lib/depart-core.js';   /* ★ 90-P: 출발 알림 보내기 한 벌 */

/* ★★ v319(73-B): **하차 알림톡은 그날 하원 알림이 이미 갔으면 보내지 않는다.**
   왜 — 패드·출석 기기에서 **두 번째 PIN**(하원)을 누르면 서버가 귀가 알림을 보낸다(73-B).
   그 뒤 기사가 「하차 완료」를 누르면 **같은 사람에게 그날 두 번째 알림**이 간다.
   ★ 이 가드는 **서버에만** 둘 수 있다 — 기사는 규칙상 `data/attendanceTime` 을 못 읽는다.
   ★ 앱이 `memberId` 를 함께 보내고, 서버는 **그 차량 «회원» 인지**(`callerCarScope`) 확인한 뒤
     판정한다. 건너뛰면 `{ ok:true, skipped:'left' }` — 하차 완료 표시는 그대로 남는다.
   ★ `memberId` 가 **없는 옛 앱**은 종전 그대로 보낸다(배포 틈을 막는다 · 교훈 ⑳).
   ★★ v328(79-E): 보는 자리가 **바뀌었다** — 「하원 PIN 기록」이 아니라
     **「그날 귀가 알림이 실제로 나갔나」**(`leaveSentToday`) + **「그래도 또 보내야 하나」**
     (`DP.dropNeedsNotify`)다. 까닭은 아래 판정 자리의 쪽지에 적었다.
     그래서 v327 까지 쓰던 `kstDateStr2`·`leftAlready` 는 **없앴다**(부르는 곳 0). */
const DROPOFF_TPLS = ['UJ_4932', 'UO_4686'];   /* ★ 77-D: 학원 하차 새 코드 UO_4686 도 같은 판정 · ★ 90-D: 옛 학원 하차 코드는 허용 목록과 함께 뺐다 */
/* 그 `memberId` 가 **지금 보내는 그 번호의 주인**인가 — 남의 «회원» id 를 적어 보내
   남의 기록을 들여다보지 못하게 한다(앱은 늘 같은 사람의 id·번호를 함께 보낸다).
   ★ 위 `callerCarScope`·`orgPhones` 가 **번호**를 그 차량 «회원» 로 이미 좁혔으므로,
     「그 번호가 이 id 의 번호인가」만 더 보면 범위가 같아진다. */
/* ★ v328(79-E): 번호 주인이면 **그 «회원» 레코드를 돌려준다**(없으면 null) —
   아래 판정이 `aloneDrop`·`byDay` 를 봐야 하므로 명단을 **두 번 읽지 않는다**. */
async function memberOwnsRcv(A, org, memberId, rcv) {
  try {
    const snap = await A.db.collection('orgs').doc(org).collection('data').doc('members').get();
    if (!snap.exists) return null;
    const list = JSON.parse(String((snap.data() || {}).value || '[]'));
    if (!Array.isArray(list)) return null;
    const m = list.find((x) => x && String(x.id) === String(memberId));
    if (!m) return null;
    const mine = (phoneDigits(m.phone) === rcv || phoneDigits(m.phone2) === rcv);
    return mine ? m : null;
  } catch (e) { return null; }
}

/* ★ 91-X: 출발 시각 받기 — 숫자 · now-30분 ~ now+1분 · KST 같은 날만(그 밖은 0 = 종전 보내는 때) */
function departAtOk(v, now) {
  const t = Number(v);
  if (!(t > 0) || !isFinite(t) || t < now - 30 * 60 * 1000 || t > now + 60 * 1000) return 0;
  const d = (ms) => new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 10);
  return d(t) === d(now) ? t : 0;
}
/* ══ ★★ 77-D: 출발 알림 일괄 발송 (`mode:'depart'`) ═════════════════════════════════════════════
   설계: 결과_77B0 E-3 · 지시문 77-D A. 앱이 보내는 것은 **{ org, leg, carId(관리자만), ids:[«회원»id…] }** 뿐 —
   번호·본문·템플릿은 **서버가 정한다**(번호를 모아 보내지 않는다).
   한 사람마다 차례로:
     ① 그 «회원» 이 **오늘(서버 KST) 그 차량** 인가(`dayCarOf` = 부르는 쪽 차량 · 관리자는 고른 차량) — 아니면 건너뜀
     ② **하루 한 번** — 하원(drop)은 `leaveSentToday`(하원 PIN 귀가와 **같은 표시**) · 그 밖은 `departSentToday`
     ③ 번호 = 그 «회원» 의 phone·phone2 가운데 **명부 범위**(`orgPhones` 그 차량) 안의 것
     ④ 상한 `rateHit` · ⑤ 위치 토큰(`issueView`) → 위치 판 알림톡(단추 「실시간 위치 보기」)
     ⑥ 못 붙이면(동의 없음 · 차량 없음 … — `LIVE_ON=false` 는 77-D2 부터 **맨 앞에서 거절**) **위치 없는 판** — 하원 = `UN_7423`·`UN_7424`(→ 실패면 문자) ·
        픽업·출발 = **문자**(위치 없는 알림톡 판이 없다 · 사장님 11-30 ④) · 그 까닭을 `why` 로 돌려준다
     ⑦ **정말 나갔을 때만** 하루 한 번 표시를 찍는다(v275 보정1)
   응답: { ok, sent, already, nophone, failed, skipped, live:(위치 판으로 나간 수), why } — 번호·이름 0. */
async function departBulk(A, req, res, b) {
  /* ★★ 77-D2(사장님 12-02 09:46): 실시간 위치가 **켜지기 전**(`LIVE_ON=false`)에는 일괄 발송을 **받지 않는다** —
     로그인·명부·빈도 기록·발송·하루 한 번 표시 **모두 0**(맨 앞에서 끊는다 · Firestore 읽기 0).
     앱은 그 동안 단추를 그리지 않는다(`LIVE_APP_ON`). 하원 PIN 귀가·출석·하차 알림은 이 길이 아니라 그대로다. */
  /* ★★ 85-A(사장님 12-03 19:41·19:48): **하원(drop) 단계는 위치가 꺼져 있어도 받는다** — 그날 차량을 타는 «회원» 의
     귀가 알림은 하원 PIN 이 아니라 **이 길**(기사 「🏠 귀가 출발 알림」)로 간다(`driver-auth leaveNotify` 가 타는 «회원» 을 건너뛴다).
     꺼짐이면 `issueView` 가 `why:'off'` 라 **위치 없는 귀가 알림톡**(학원 UN_7423 · 공공 UN_7424) → 실패면 문자 ·
     켜짐이면 위치 판(UO_4332·UO_4333 · 77-D 그대로). 하원 단계는 학원·공공에만 있다(`legOk` 가 아래에서 업종을 본다).
     ★ 등원 픽업·물류·택배 출발은 **종전대로** 꺼짐이면 맨 앞에서 거절(Firestore 읽기 0). */
  /* ★ 77-G·77-G2: 깃발은 기관 목록(`liveOnFor`) — 본문 기관으로 먼저(읽기 0) · 아래에서 **확인된 기관**으로 한 번 더 본다 */
  if (!LV.liveOnFor(String(b.org || '')) && String(b.leg || '') !== 'drop') return res.status(403).json({ ok: false, result_code: -1, code: 'live_off', message: '출발 알림은 실시간 위치가 켜지면 열려요.' });
  const caller = await whoIsCalling(A, req);
  if (!caller) return fail(res, 401, '로그인이 필요해요. 다시 로그인한 뒤 보내 주세요.');
  const can = await canSendFor(A, caller, String(b.org || ''));
  if (!can.ok) return fail(res, can.code, can.message);
  const org = can.org;
  if (!LV.liveOnFor(org) && String(b.leg || '') !== 'drop') return res.status(403).json({ ok: false, result_code: -1, code: 'live_off', message: '출발 알림은 실시간 위치가 켜지면 열려요.' });
  const scope = await callerCarScope(A, caller);
  if (!scope.ok) return fail(res, scope.code, scope.message);
  const now = Date.now();
  const info = await LV.orgInfo(A, org, now);
  const biz = info.biz;
  const leg = String(b.leg || '');
  if (!LV.legOk(biz, leg)) return fail(res, 400, '운행 단계가 올바르지 않아요.');
  let carId = scope.carId;
  if (!carId) {                                                 /* 관리자 — 그 업체 차량인지 확인 */
    carId = String(b.carId || '');
    if (!carId || !(await LV.carName(A, org, carId))) return fail(res, 400, '차량을 찾지 못했어요.');
  }
  const ids = Array.isArray(b.ids) ? b.ids.map((x) => String(x)).filter((x) => /^[A-Za-z0-9_.:-]{1,40}$/.test(x)) : [];
  if (!ids.length) return fail(res, 400, '보낼 사람이 없어요.');
  if (ids.length > 50) return fail(res, 400, '한 번에 50명까지 보낼 수 있어요.');
  /* ★★ 90-P: 보내는 일은 `lib/depart-core.js` 한 벌(위치 서버 「도착 5분 전 자동」과 같이 쓴다) */
  /* ★★ 91-X: 앱이 보낸 「보내기 누른 때」(departAt) — 글에 보이는 시각만 · 지금보다 30분 넘게 앞이거나 1분 넘게 뒤 · KST 다른 날이면 버리고 종전(now) */
  const shownAt = departAtOk(b.departAt, now);
  const out = await departSendCore(A, org, carId, leg, ids, now, info, shownAt);
  if (out.code) return fail(res, out.code, out.message);
  return res.status(200).json(out);
}

export default async function handler(req, res) {
  if (openGate(req, res)) return;

  let A;
  try { A = admin(); }
  catch (e) {
    const m = String(e && e.message);
    return fail(res, 500, m === 'NO_SERVICE_ACCOUNT'
      ? '서버에 관리자 키가 아직 등록되지 않았어요. 관리자에게 알려 주세요.'
      : '서버 관리자 키 형식이 올바르지 않아요. 관리자에게 알려 주세요.');
  }

  try {
    const b = req.body || {};
    /* ★★ 77-D: 「🚐 출발 알림 보내기」 일괄 발송 — 앱은 **«회원» id 목록만** 보낸다(번호·본문·템플릿 0) */
    if (String(b.mode || '') === 'depart') return await departBulk(A, req, res, b);
    const { tpl_code, name, message, biz, courier, invoice } = b;

    const caller = await whoIsCalling(A, req);
    if (!caller) return fail(res, 401, '로그인이 필요해요. 다시 로그인한 뒤 보내 주세요.');

    const can = await canSendFor(A, caller, String(b.org || ''));
    if (!can.ok) return fail(res, can.code, can.message);
    const org = can.org;

    /* 템플릿은 **서버가 아는 것만** — 승인 안 된 코드로 아무 글이나 나가지 못하게 */
    if (!TPL_ALLOWED.includes(String(tpl_code || ''))) {
      return fail(res, 400, '알 수 없는 알림톡 템플릿이에요.');
    }

    const rcv = phoneDigits(b.receiver);
    if (!/^0\d{8,10}$/.test(rcv)) return fail(res, 400, '받는 번호가 올바르지 않아요.');

    /* 받는 번호는 그 업체 회원 명부에 있는 번호만 (기사는 자기 차량 회원만 ·
       **동승 도우미**는 배정 문서에서 그때 읽은 차량 회원만 — 43-B, callerCarScope) */
    const scope = await callerCarScope(A, caller);
    if (!scope.ok) return fail(res, scope.code, scope.message);
    const allow = await orgPhones(A, org, scope.carId);
    if (allow === null) return fail(res, 500, '회원 명부를 읽지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    if (!allow.has(rcv)) {
      return fail(res, 403, '회원 명부에 없는 번호예요. 회원관리에서 번호를 확인해 주세요.');
    }

    if (String(message || '').length > 1000) {
      return fail(res, 400, '본문이 너무 깁니다 (1000자 이내).');
    }

    /* ★★ v319(73-B): 하차 알림톡인데 **그날 하원 알림이 이미 갔으면** 보내지 않는다.
       ★ `memberId` 는 **지금 보내는 번호의 주인**이어야 한다(`memberOwnsRcv`) — 번호는 위
         `callerCarScope`·`orgPhones` 가 그 차량 «회원» 로 이미 좁혔으므로 범위가 같아진다
         (남의 «회원» id 를 적어 보내 남의 기록을 들여다보지 못하게).
       ━━ ★★★ v328(79-E) 에 **판정을 바꿨다** ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
       v327 까지는 **「하원 PIN 기록이 있으면」**(`attendanceTime[오늘][id].out`) 건너뛰었다.
       그런데 귀가 알림은 `data/org.leaveNotify === true` 일 때만 나가고 **기본은 꺼짐**이다 →
       **하원 알림을 안 켠 업체**에서 아이가 하원 PIN 을 누르면 귀가 알림도 안 가고 하차 알림도
       건너뛰어 **보호자가 아무 소식도 못 받았다**(묶음이 v327 판으로 재현한다).
       → 이제 **둘을 함께** 본다:
         ① 「그날 귀가 알림이 **실제로 나갔나**」(`SG.leaveSentToday` — 서버만 읽고 쓰는 자리)
         ② 「그래도 **또 보내야 하나**」(`DP.dropNeedsNotify` — 혼자 하차 또는 그날 다른 곳 하차)
       **①이 참이고 ②가 거짓일 때만** 건너뛴다(응답 `skipped:'left'` 는 **그대로** — 옛 앱이
       그 글자로 「이미 하원 알림이 갔어요」를 띄운다 · 교훈 ⑳ 배포 틈).
       ★ 업종은 읽지 않는다 — 이 갈래는 **하차 템플릿**(`DROPOFF_TPLS` = 학원·공공)에서만 돌고,
         `byDay`·`aloneDrop` 칸도 그 두 업종만 저장한다(`lib/day-plan.js byDayUsable` 쪽지).
       ★ 요일은 **서버 KST**(`DP.todayDay()`) — 앱이 보낸 값을 믿지 않는다. */
    const mid = String(b.memberId || '').trim();
    if (mid && DROPOFF_TPLS.includes(String(tpl_code || ''))) {
      const mine = await memberOwnsRcv(A, org, mid, rcv);
      if (mine && await leaveSentToday(A, org, mid)
          && !DP.dropNeedsNotify(mine, DP.todayDay())) {
        return res.status(200).json({ ok: true, skipped: 'left' });
      }
    }

    const over = await rateHit(A, 'org.' + sha256(org), orgLimits(), 1);
    if (over) return fail(res, 429, over);
    const cfOver = await cargoMsgGate(A.db, can.owner, org, 1);   /* ★ 97-B: 무료 기간 업체만 */
    if (cfOver) return fail(res, 429, cfOver);

    const apikey    = process.env.ALIGO_KEY;
    const userid    = process.env.ALIGO_USER_ID;
    const senderkey = process.env.ALIGO_SENDER_KEY;
    const sender    = process.env.ALIGO_SENDER;
    if (!apikey || !userid || !senderkey || !sender) {
      return fail(res, 500, '알림톡 설정이 아직 안 됐어요. 관리자에게 알려 주세요.');
    }

    /* 본문 — 앱이 보냈으면 그대로, 없으면 **같은 한 벌**로 만든다(v297) */
    const msg = String(message || '') || buildAlimtalkMessage(biz, b.orgName, name, b.time, invoice, courier);
    const formData = alimtalkForm({ tplCode: tpl_code, receiver: rcv, name: name,
                                    message: msg, biz: biz, courier: courier, invoice: invoice });
    if (!formData) return fail(res, 500, '알림톡 설정이 아직 안 됐어요. 관리자에게 알려 주세요.');
    const data = await postAlimtalk(formData);
    return res.status(200).json(data);
  } catch (error) {
    console.log('[send-alimtalk] 실패');
    return fail(res, 500, '알림톡을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }
}
