// COSROAD — 출발 알림 한 벌 (90-P · 앱 단추 `send-alimtalk mode:'depart'` 와 위치 서버 「도착 5분 전 자동」이 **같은 코드**로 보낸다)
// ★ 규칙을 두 벌로 두지 않는다 — 그 차 «회원» 만 · 하원은 그날 타는 «회원» 만 · 한 분 하루 1회(하원 leaveSent · 그 밖 departSent) ·
//   명부 번호만 · 업체 상한 · 위치 링크 발급(받은 때부터 2시간) · 위치 판 실패면 위치 없는 판 → 문자 · 제공 기록 — 77-D·85-A 그대로 옮겼다.
// ★ 부르는 쪽이 문지기(로그인·업체·차량·업종·다리·아이디 꼴)를 먼저 지난다 — 여기는 「누구에게 무엇을」만 한다.
// ★ 번호·본문·키 원문은 기록에 0.
import { orgPhones, rateHit, orgLimits, phoneDigits, sha256, leaveSentToday, markLeaveSent } from './send-guard.js';
import * as DP from './day-plan.js';
import { alimtalkForm, postAlimtalk, atOk, tplLiveFor, liveButton, buildLiveMessage, buildDepartSmsText, buildLeaveMessage, buildLeaveSmsText, tplLeaveCodeFor } from './alimtalk-core.js';
import * as LV from './live-core.js';
import { postSms, smsOk } from './sms-core.js';

/** 보내기 — info = LV.orgInfo 결과 · 반환 { ok, sent, already, nophone, failed, skipped, live, why } 또는 { ok:false, code, message } */
/* ★★ 91-X(사장님 12-22 20:27 「실제 출발알림 시각」): `shownAt`(앱이 「보내기」를 누른 때 · 부르는 쪽이 범위를 걸러 줌)이 있으면
   본문 「⏰ 출발」에 그 시각을 쓴다 — 승인 템플릿 글자는 그대로(변수 값만) · 없으면 종전(보내는 때 KST) · 날짜·요일·하루 한 번 판정은 now 그대로 */
export async function departSendCore(A, org, carId, leg, ids, now, info, shownAt) {
  const biz = info.biz;
  let list = [];
  try {
    const snap = await A.db.collection('orgs').doc(org).collection('data').doc('members').get();
    list = JSON.parse(String(((snap.exists && snap.data()) || {}).value || '[]'));
    if (!Array.isArray(list)) list = [];
  } catch (e) { return { ok: false, code: 500, message: '회원 명부를 읽지 못했어요. 잠시 뒤 다시 시도해 주세요.' }; }
  const allow = await orgPhones(A, org, carId);
  if (allow === null) return { ok: false, code: 500, message: '회원 명부를 읽지 못했어요. 잠시 뒤 다시 시도해 주세요.' };
  const day = DP.todayDay(now);
  const dpLeg = (leg === 'drop') ? 'drop' : 'pick';
  const kst = new Date((Number(shownAt) > 0 ? Number(shownAt) : now) + 9 * 3600 * 1000);   /* ★ 91-X */
  const timeStr = String(kst.getUTCHours()).padStart(2, '0') + ':' + String(kst.getUTCMinutes()).padStart(2, '0');
  const out = { ok: true, sent: 0, already: 0, nophone: 0, failed: 0, skipped: 0, live: 0, why: '' };
  const sentIds = [];   /* ★ 90-P: 정말 나간 아이디(자동 발송 토스트용 · 앱 응답에는 안 싣는다) */
  /* ★★ 85-A: 하원 단계는 그날 **타는** «회원» 만 — 오늘 하원을 뺀 «회원» 은 PIN 때 이미 받았거나(안 타는 «회원») 차에 없다.
     판정은 `DP.ridesDropToday` 한 벌(하원 PIN `leaveNotify` 와 같은 뜻) · 토글 칸은 그 차 문서 **한 번** 읽는다. */
  let offMap = {};
  if (leg === 'drop') {
    try {
      const cs = await A.db.collection('orgs').doc(org).collection('carState').doc(String(carId)).get();
      if (cs.exists) offMap = (JSON.parse(String((cs.data() || {}).value || '{}')) || {}).rideOff || {};
    } catch (e) { offMap = {}; }
  }
  const kd = LV.kstDateStr(now);
  for (const id of ids) {
    const m = list.find((x) => x && String(x.id) === id);
    if (!m || DP.dayCarOf(m, day, dpLeg, biz) !== carId) { out.skipped++; continue; }
    if (leg === 'drop' && !DP.ridesDropToday(m, day, offMap[id] || null, kd, biz)) { out.skipped++; continue; }
    const already = (leg === 'drop') ? await leaveSentToday(A, org, id) : await LV.departSentToday(A, org, id, now);
    if (already) { out.already++; continue; }
    const phones = [m.phone, m.phone2].map(phoneDigits).filter((p, i, a) => /^0\d{8,10}$/.test(p) && allow.has(p) && a.indexOf(p) === i);
    if (!phones.length) { out.nophone++; continue; }
    const over = await rateHit(A, 'org.' + sha256(org), orgLimits(), phones.length);
    if (over) return Object.assign(out, { ok: false, message: over });
    const iv = await LV.issueView(A, org, m, leg, { now: now, info: info, list: list });   /* ★ 77-G: 읽은 명단으로 지점 목록 */
    if (!iv.ok && !out.why) out.why = iv.why || 'error';
    const place = (leg === 'pick') ? String((DP.dayPlaceOf(m, day, 'pick', biz) || {}).loc || '') : '';
    let sentAny = false, liveAny = false;
    const liveRcv = [];                                         /* ★ 77-G: 위치 링크가 나간 번호 — 제공사실 기록 */
    for (const rcv of phones) {
      let ok = false;
      if (iv.ok) {                                              /* 위치 판 */
        const form = alimtalkForm({ tplCode: tplLiveFor(biz, leg), receiver: rcv, name: m.name,
          message: buildLiveMessage(biz, leg, info.orgName, m.name, timeStr, place, m.invoice, m.courier),
          biz: biz, button: liveButton(iv.token) });
        try { ok = !!form && atOk(await postAlimtalk(form)); } catch (e) { ok = false; }
        if (ok) { liveAny = true; liveRcv.push(rcv); }
      }
      if (!ok && leg === 'drop' && tplLeaveCodeFor(biz)) {      /* 위치 없는 귀가 알림톡 */
        const form = alimtalkForm({ tplCode: tplLeaveCodeFor(biz), receiver: rcv, name: m.name,
          message: buildLeaveMessage(biz, info.orgName, m.name, timeStr), biz: biz, noButton: true });
        try { ok = !!form && atOk(await postAlimtalk(form)); } catch (e) { ok = false; }
      }
      if (!ok) {                                                /* 문자 */
        const txt = (leg === 'drop') ? buildLeaveSmsText(biz, info.orgName, m.name, timeStr)
          : buildDepartSmsText(biz, leg, info.orgName, m.name, timeStr, place, m.invoice, m.courier);
        try { ok = smsOk(await postSms({ receiver: rcv, msg: txt, title: (leg === 'drop' ? '귀가 알림' : '출발 알림'), msgType: 'LMS' })); }
        catch (e) { ok = false; }
      }
      if (ok) sentAny = true;
    }
    if (liveRcv.length) await LV.logProvide(A, { org: org, carId: carId, leg: leg, memberId: id, rcv: liveRcv, via: 'depart' }, now);
    if (sentAny) {
      out.sent++; if (liveAny) out.live++; sentIds.push(id);
      try { if (leg === 'drop') await markLeaveSent(A, org, id); else await LV.markDepartSent(A, org, id, now); } catch (e) {}
    } else { out.failed++; console.log('[depart] 출발 알림 실패 (알림톡·문자 둘 다)'); }
  }
  Object.defineProperty(out, 'sentIds', { value: sentIds, enumerable: false });   /* JSON 응답 바이트 그대로 */
  return out;
}

/* ══ ★★ 90-P(사장님 12-14 18:14): 학원·공공 출발 알림 — 나머지 곳은 **도착 예정 5분 전 자동** ══
   · 판단은 위치 받는 서버(api/live push) — 운행 문서(carLive)의 `adep`(출발 알림 단추를 누른 날 그 차례 · 학원·공공만)·`asent`(이미 보낸 곳)·`eta` 로만(읽기 0) ·
   · 보내기는 위 `departSendCore` 한 벌(한 분 하루 1회 · 하원 PIN 받은 분 제외 · 그 차 «회원» 만 — 규칙 두 벌 0) ·
   · 앱 상수 `DEPART_AUTO_MIN` 과 같은 값(묶음이 맞댄다) */
export const DEPART_AUTO_MIN = 5;
export const AUTO_BIZ = ['academy', 'public'];
/** 지금 보낼 곳 — 차례에 있고 · 아직 안 보냈고 · 도착 예정이 5분 이내(지났어도) */
/* ★★ 91-Z(사장님 12-23 01:05·01:07): 학원·공공은 차가 학원을 **한 번** 떠난다 — 도착 5분 전 자동 알림의 「⏰ 출발」(귀가 「⏰ 귀가」 = 학원을 나선 때도 같은 뜻)은
   그날 처음 출발 알림을 누른 때(운행 문서 adep.at) · 범위 = KST 같은 날 · 지금보다 1분 넘게 뒤가 아님 · 6시간 안 — 아니면 0(종전 보내는 때) */
export const AUTO_AT_MAX_MS = 6 * 3600 * 1000;
export function autoAtOk(v, now) {
  const t = Number(v);
  if (!(t > 0) || !isFinite(t) || t > now + 60 * 1000 || t < now - AUTO_AT_MAX_MS) return 0;
  const d = (ms) => new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 10);
  return d(t) === d(now) ? t : 0;
}
export function autoDue(adep, asent, eta, now, reta) {   /* ★ 90-V2: reta(다시 받은 도착 예정 ms) 우선 · 지난 reta 는 버리고 앱 예정으로 */
  if (!adep || !Array.isArray(adep.ids) || String(adep.day || '') !== LV.kstDateStr(now)) return [];
  const done = {}; (Array.isArray(asent) ? asent : []).forEach((x) => { done[String(x)] = 1; });
  const e = eta || {};
  const r = (reta && typeof reta === 'object') ? reta : {};
  return adep.ids.filter((id) => { if (done[id]) return false; const rm = LV.minLeftReta(r[id], now); const m = (rm !== null) ? rm : LV.minLeftOf(e[id], now); return m !== null && m <= DEPART_AUTO_MIN; });
}
