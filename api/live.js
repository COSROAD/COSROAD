// COSROAD — 실시간 위치 창구 (77-B · **꺼진 채**)
// Vercel: api/live.js
//
// 동작 다섯 (설계: 결과_77B0 B 표)
//   start — 기사·도우미(또는 관리자 + carId)가 운행을 연다 → **올리기 열쇠**(32자)를 돌려준다
//   push  — 열쇠로 한 점을 **덮어쓴다**(로그인 불필요 — 77-E 안드로이드도 같은 창구·같은 열쇠)
//   eta   — 열쇠로 그 운행의 도착 예정(`{회원id:'HH:MM'}`)을 갈아 끼운다
//   stop  — 열쇠 또는 그 차량 로그인으로 운행을 닫는다(좌표를 지운다 · 멱등)
//   view  — 보호자(로그인 없음)가 **토큰**으로 그 아이 몫만 본다(B-2 칸 전수 · 이 밖의 칸 0)
//   pause — ★ 77-G2: 열쇠로 「잠시 멈춤 / 다시 켜기」(위치정보법 제24조② 일시 중지 · 안드로이드 알림줄 단추·기사 설정이 부른다)
//   reroute — ★ 90-O: 열쇠로 「출발 알림 때 도로 선을 차 위치에서 다시 받기」(위치가 아직 없으면 첫 위치 때 · lib/live-reroute.js)
//   autodep — ★ 90-P: 열쇠로 「출발 알림 단추를 눌렀다 · 이 차례 나머지는 도착 5분 전 자동」(학원·공공만)
//   consent — ★ 77-G2: 기사·도우미 로그인으로 동의 상태 보기(get) · 철회(revoke) · 다시 동의(grant) — 기록은 서버(`liveConsentLog`)
//   resume  — ★ 90-W: 기사·도우미 로그인으로 「오늘 하던 운행」 확인(check) · 이어 가기(go — 같은 runId · 새 열쇠 · 동의 있어야) — 그만은 stop(로그인)
//
// ★★ 깃발 `LIVE_ORGS`(lib/live-core.js · 기관 목록)에 없는 기관이면 **다섯 동작 모두** `why:'off'` 로 끝난다 —
//   Firestore·빈도 기록도 안 건드린다(그래서 올려도 바깥 동작 변화 0).
// ★★ 자리는 전부 **서버만** 쓴다(`carLive`·`liveView`·`departSent`) — 규칙 파일에 글자 0회.
// ★ 업체·차량은 **토큰 claim / 배정 문서**에서만 온다(본문 불신) — 도우미는 `callerCarScope` 한 벌.
// ★ 좌표·토큰·열쇠 원문은 **기록(console)에 남기지 않는다**.
// ★ 키는 Vercel 환경변수에만(절대규칙 1) — 새 환경변수 없음(FIREBASE_SERVICE_ACCOUNT 만 쓴다).

import { admin, whoIsCalling, callerCarScope, canSendFor, ALLOWED } from '../lib/send-guard.js';
import { rlGuard } from '../lib/rate-limit.js';
import * as LV from '../lib/live-core.js';
import * as RR from '../lib/live-reroute.js';
import { departSendCore, autoDue, AUTO_BIZ, autoAtOk } from '../lib/depart-core.js';   /* ★ 90-P: 학원·공공 도착 5분 전 자동 출발 알림 */   /* ★ 90-O: 도로 선 다시 받기(출발 알림 때 · 길 벗어나면) */

const OFF_MSG = '실시간 위치는 아직 준비 중이에요.';

function send(res, code, body) { return res.status(code).json(body); }
const no = (res, code, why, message) => send(res, code, { ok: false, why: why, message: message });

/* 머리 — CORS · POST 만 · 출처.
   ★ 출처(Origin)가 **없는** 요청은 `push`·`stop` 만 받는다 — 77-E 안드로이드(네이티브)는
     Origin 을 안 보낸다. 그 둘은 **열쇠**가 문지기다. 브라우저의 교차 출처 POST 는 늘 Origin 을 단다. */
function gate(req, res, action) {
  const origin = (req.headers && req.headers.origin) || '';
  res.setHeader('Access-Control-Allow-Origin', ALLOWED.includes(origin) ? origin : ALLOWED[0]);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method === 'OPTIONS') { res.status(200).end(); return true; }
  if (req.method !== 'POST') { no(res, 405, 'method', 'POST만 허용됩니다.'); return true; }
  if (origin && !ALLOWED.includes(origin)) { no(res, 403, 'origin', '허용되지 않은 출처입니다.'); return true; }
  if (!origin && action !== 'push' && action !== 'stop' && action !== 'pause') { no(res, 403, 'origin', '허용되지 않은 출처입니다.'); return true; }
  return false;
}

export default async function handler(req, res) {
  const b = (req.body && typeof req.body === 'object') ? req.body : {};
  const action = String(b.action || '');
  if (gate(req, res, action)) return;
  if (['start', 'push', 'eta', 'stop', 'view', 'provided', 'pause', 'consent', 'reroute', 'autodep', 'resume', 'runeta', 'leg', 'accaddr'].indexOf(action) < 0) return no(res, 400, 'action', '알 수 없는 요청이에요.');
  if (action === 'accaddr') return await doAccAddr(req, res, b);   /* ★★ 95-B: 위치 공유 켜짐과 무관(사고 기록) — 아래 깃발보다 앞 · 꺼진 채(ACC_ADDR_ON) */

  /* ★★ 깃발 — 켜진 기관이 하나도 없으면 다섯 동작 모두 여기서 끝난다(읽기·쓰기·빈도 기록 0).
     ★ 77-G: 기관 목록이 되었다 — 본문에 기관이 있는 셋(push·eta·stop)은 **여기서** 그 기관으로 본다(읽기 0) ·
       start 는 토큰의 기관이 정해진 뒤 · view 는 보기 문서의 기관으로(`viewOf`). */
  if (!LV.liveAny()) return send(res, 200, { ok: false, why: 'off', message: OFF_MSG });
  if ((action === 'push' || action === 'eta' || action === 'stop' || action === 'pause' || action === 'reroute' || action === 'autodep' || action === 'leg') && !LV.liveOnFor(String(b.org || ''))) return send(res, 200, { ok: false, why: 'off', message: OFF_MSG });

  /* 빈도 — IP 별(lib/rate-limit.js 한 벌). push 는 세지 않는다(아래 push 쪽지). */
  if (action !== 'push') {
    const rl = await rlGuard(req, action === 'view' ? 'live-view' : 'live');
    if (rl) return no(res, rl.code, 'rate', rl.message);
  }

  let A;
  try { A = admin(); }
  catch (e) { return no(res, 500, 'server', '서버 설정을 확인하지 못했어요. 관리자에게 알려 주세요.'); }

  const now = Date.now();
  try {
    if (action === 'view') return send(res, 200, await LV.viewOf(A, b.t, now));
    if (action === 'start') return await doStart(A, req, res, b, now);
    if (action === 'provided') return await doProvided(A, req, res, now);
    if (action === 'push') return await doPush(A, res, b, now);
    if (action === 'eta') return await doEta(A, res, b, now);
    if (action === 'pause') return await doPause(A, res, b, now);
    if (action === 'reroute') return await doReroute(A, res, b, now);
    if (action === 'autodep') return await doAutoDep(A, res, b, now);
    if (action === 'consent') return await doConsent(A, req, res, b, now);
    if (action === 'resume') return await doResume(A, req, res, b, now);
    if (action === 'runeta') return await doRunEta(A, req, res, b, now);
    if (action === 'leg') return await doLeg(A, res, b, now);
    return await doStop(A, req, res, b, now);
  } catch (e) {
    console.log('[live] 처리 실패 ' + action);
    return no(res, 500, 'server', '잠시 뒤 다시 시도해 주세요.');
  }
}

/* ── provided (77-G) ─────────────────────────────────────────────────────
   위치정보법 제19조③ — 개인위치정보를 제3자에게 줄 때마다 **그 주체(기사)에게** 「제공받는 자·제공일시·제공목적」을 알린다.
   기사·도우미 화면이 운행 중에 이것을 불러 머리줄에 보여 준다(새 단추 0).
   문지기: 로그인(기사·도우미만) → 그 업체 켜짐(목록) → 그 사람 차량(`callerCarScope`) · 돌려주는 것: 오늘 그 차량 내역
   (시각·«회원» 아이디·받는 번호 끝 4자리·목적) — 좌표 0 · 이름은 앱이 자기 명단으로 붙인다. */
async function doProvided(A, req, res, now) {
  const caller = await whoIsCalling(A, req);
  if (!caller || !(caller.driver || caller.helper)) return no(res, 401, 'login', '다시 로그인해 주세요.');
  const org = String(caller.org || '');
  if (!LV.liveOnFor(org)) return send(res, 200, { ok: false, why: 'off', message: OFF_MSG });
  const scope = await callerCarScope(A, caller);
  if (!scope.ok || !scope.carId) return no(res, scope.code || 403, 'nocar', scope.message || '차량이 없어요.');
  const items = await LV.providedToday(A, org, scope.carId, now);
  if (items === null) return no(res, 500, 'server', '잠시 뒤 다시 시도해 주세요.');
  return send(res, 200, { ok: true, count: items.length, items: items });
}

/* ══ ★★ 95-B(사장님 12-28 14:35 「사고시 사고장소 입력에 차량 현위치 자동 파악」) — 사고 기록 「사고 난 곳」 주소 찾기 ══
   ★ **꺼진 채**(ACC_ADDR_ON=false) — 좌표를 주소로 바꾸려면 기사 위치를 티맵으로 보내야 하는데 위치 약관 제5조의2 가 맡긴 일은
     「도로 경로·도착 예정」뿐이다 → 약관을 고쳐 공고하고 시행일이 지나야 켠다(앱 index.html ACC_ADDR_ON 과 같은 값)
   · rc-quick reverse(로드잡도 쓰는 창구 · 로그인 0)는 **바이트 그대로** 두고 코스로드는 이 길: 허용 출처(gate) · IP 빈도(rlGuard live) ·
     로그인(기사·도우미만 — 회사 PC 관리자는 차 위치가 아니다) · 그 업체가 살아 있음 · 차량당 하루 5번(`accAddr/{업체}_{차량}` = {day, n} · 서버 전용 · 규칙 글자 0)
   · 좌표·주소는 로그·기록에 0 · 티맵 응답의 주소 글만 돌려준다(저장은 앱이 사고 기록 글로만) · 새 api 파일 0 · 새 env 0(RC_TMAP_KEY) */
const ACC_ADDR_ON = false;
const ACC_ADDR_DAY_MAX = 5;
async function doAccAddr(req, res, b) {
  if (!ACC_ADDR_ON) return send(res, 200, { ok: false, why: 'off', message: '사고 장소 자동 찾기는 아직 꺼져 있어요.' });
  const rl = await rlGuard(req, 'live');
  if (rl) return no(res, rl.code, 'rate', rl.message);
  let A;
  try { A = admin(); } catch (e) { return no(res, 500, 'server', '서버 설정을 확인하지 못했어요.'); }
  const now = Date.now();
  const caller = await whoIsCalling(A, req);
  if (!caller || !(caller.driver || caller.helper)) return no(res, 401, 'login', '기사 로그인으로만 찾을 수 있어요.');
  const org = String(caller.org || '');
  const info = await LV.orgInfo(A, org, now);
  if (!info.alive) return no(res, 403, 'expired', '업체 이용 기간이 끝났어요.');
  if (!LV.geoOk(b.lat, b.lon)) return no(res, 400, 'geo', '위치 값이 올바르지 않아요.');
  const scope = await callerCarScope(A, caller);
  const unit = (scope && scope.carId) ? String(scope.carId) : ('hlp_' + String(caller.staffId || caller.uid || ''));
  const cref = A.db.collection('accAddr').doc(org + '_' + unit), day = LV.kstDateStr(now);
  let over = false;
  try {
    over = await A.db.runTransaction(async (tx) => {
      const s0 = await tx.get(cref); const v = (s0.exists && s0.data()) || {};
      const n = (String(v.day || '') === day) ? (Number(v.n) || 0) : 0;
      if (n >= ACC_ADDR_DAY_MAX) return true;
      tx.set(cref, { day: day, n: n + 1, org: org });
      return false;
    });
  } catch (e) { return no(res, 500, 'server', '잠시 뒤 다시 시도해 주세요.'); }
  if (over) return no(res, 429, 'limit', '오늘은 주소 찾기를 ' + ACC_ADDR_DAY_MAX + '번 다 썼어요 — 직접 적어 주세요.');
  const key = RR.tmapKey();   /* 티맵 키 한 벌(lib/live-reroute · RC_TMAP_KEY · 새 env 0) */
  if (!key) return no(res, 500, 'server', '서버 설정을 확인하지 못했어요.');
  try {
    const url = 'https://apis.openapi.sk.com/tmap/geo/reversegeocoding?version=1'
      + '&lat=' + encodeURIComponent(Number(b.lat)) + '&lon=' + encodeURIComponent(Number(b.lon))
      + '&coordType=WGS84GEO&addressType=A10';
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
    let r;
    try { r = await fetch(url, { headers: { appKey: key }, signal: ctl.signal }); } finally { clearTimeout(tm); }
    if (!r || !r.ok) { console.log('[ACC_ADDR] 티맵 거절', r && r.status); return send(res, 200, { ok: false, why: 'nf', message: '주소를 찾지 못했어요.' }); }
    const j = await r.json();
    const a = (j && j.addressInfo) || null;
    const full = a ? String(a.fullAddress || '') : '';
    const parts = full.split(',').map((x) => x.trim()).filter(Boolean);
    const addr = parts.length ? parts[0] : '';
    if (!addr) return send(res, 200, { ok: false, why: 'nf', message: '주소를 찾지 못했어요.' });
    return send(res, 200, { ok: true, addr: addr.slice(0, 120) });
  } catch (e) {
    console.log('[ACC_ADDR] 실패', (e && e.name) || '');
    return send(res, 200, { ok: false, why: 'nf', message: '주소를 찾지 못했어요.' });
  }
}

/* ── start ───────────────────────────────────────────────────────────────
   문지기: 로그인(익명 거부) → 업체(`canSendFor` — 기간·소유자 살아 있음·둘러보기 거부)
          → 차량(`callerCarScope` 한 벌 · 관리자는 본문 carId 를 **그 업체 차량 목록**에서 확인)
          → 업종·다리 → 동의(기사·도우미 — 처음이면 `consent:true` 일 때만 서버가 적는다)
   ★ 같은 차량에 이미 운행이 있으면 **새 runId·새 열쇠로 갈아 끼운다**(나중에 start 한 쪽이 이김 —
     기사·도우미 둘 다 올릴 수 있어도 열쇠는 하나뿐이다 · 사장님 판단 6). */
async function doStart(A, req, res, b, now) {
  const caller = await whoIsCalling(A, req);
  if (!caller) return no(res, 401, 'login', '다시 로그인해 주세요.');
  const staffSide = caller.driver || caller.helper;
  const org = staffSide ? caller.org : String(b.org || '');
  if (!org) return no(res, 400, 'org', '업체 정보가 빠졌어요.');
  if (!LV.liveOnFor(org)) return send(res, 200, { ok: false, why: 'off', message: OFF_MSG });   /* ★ 77-G: 그 기관이 꺼져 있으면 */
  const can = await canSendFor(A, caller, org);
  if (!can.ok) return no(res, can.code || 403, 'denied', '이용 기간이 끝났거나 권한이 없어 위치를 공유할 수 없어요.');

  const scope = await callerCarScope(A, caller);
  if (!scope.ok) return no(res, scope.code || 403, 'nocar', scope.message);
  let carId = scope.carId;
  let cName = '';
  if (!carId) {                                       /* 관리자 — 본문 차량을 그 업체 목록에서 확인 */
    carId = String(b.carId || '');
    cName = carId ? await LV.carName(A, org, carId) : '';
    if (!carId || !cName) return no(res, 400, 'nocar', '차량을 찾지 못했어요.');
  }
  const info = await LV.orgInfo(A, org, now);
  const leg = String(b.leg || '');
  if (!LV.legOk(info.biz, leg)) return no(res, 400, 'badleg', '운행 단계가 올바르지 않아요.');

  if (staffSide) {
    const dref = A.db.collection('orgs').doc(org).collection('drivers').doc(caller.uid);
    let had = false, offAt = 0;
    try { const d = await dref.get(); const dv = (d.exists && d.data()) || {}; had = Number(dv.liveConsentAt) > 0; offAt = Number(dv.liveConsentOffAt) || 0; } catch (e) {}
    /* ★★ 77-G3(77-G2 판단 ④): ⚙ 에서 **철회한** 사람은 다시 묻지 않는다 — `why:'revoked'`(앱은 동의 창 0 · 알림은 위치 없는 판) ·
       다시 켜는 길은 본인이 ⚙ 「위치 공유에 다시 동의」(consent grant)뿐 — 여기서 `consent:true` 가 와도 받지 않는다.
       한 번도 답하지 않은 사람(동의도 철회도 없음)은 종전대로 `consent` 로 묻는다. */
    if (!had && offAt > 0) return send(res, 200, { ok: false, why: 'revoked', message: '위치 공유 동의를 거두셨어요 — ⚙ 설정에서 다시 동의할 수 있어요.' });
    if (!had) {
      if (b.consent !== true) return send(res, 200, { ok: false, why: 'consent', message: '위치 공유 동의가 필요해요.' });
      await dref.set({ liveConsentAt: now }, { merge: true });
      await LV.logConsent(A, org, caller.uid, 'grant', now);      /* ★ 77-G2: 동의 기록 */
    }
  }

  await LV.cleanOrg(A, org, now);
  const key = LV.newKey();
  const run = {
    org: org, carId: String(carId), runId: LV.newToken(), leg: leg, day: LV.kstDateStr(now),
    ret: b.ret === true,   /* ★ 91-Q ①: 마지막 곳 뒤 회사로(앱이 정함 · 하원·물류·택배) — 다시 받는 길의 끝점 */
    keyHash: LV.sha256(key), by: String(caller.uid), startedAt: now, legAt: now, expiresAt: LV.runExpireAt(now, now),   /* ★★ 91-O 보정: 구간 30분(완료 때 leg 가 지금 + 30분으로 다시 잡는다 · push 는 안 민다) */
    source: LV.sourceOf(req.headers && req.headers['user-agent'], b.native === true),   /* ★ 77-H: 취득경로(확인자료) */
    lat: null, lon: null, acc: null, at: 0, eta: LV.cleanEta(b.eta), ended: false
  };
  /* ★ 90-J: 순서 id 목록 — 있을 때만 칸을 만든다(없으면 문서 꼴 종전 그대로) */
  const ord = LV.cleanOrder(b.order); if (ord.length) run.order = ord;
  /* ★★ 91-J: 차량 「경로 차종」 — 운행을 열 때 한 번 읽어 담는다(다시 받기·채우기가 같은 값 · 없으면 칸 0 = 종전 본문) */
  { const veh = await RR.carVeh(A, org, carId); if (veh) run.veh = veh; }
  /* ★ 90-O: 길 벗어남 판단용 선(그 칸 남은 구간 · 차량 기록 한 번 읽기) — 출발 알림 때 다시 받기는 앱이 reroute 로 부른다 */
  if (ord.length) { const sd = await RR.seedLine(A, org, carId, leg, ord, now); if (sd.rline) { run.rline = sd.rline; run.rkey = sd.rkey; } }
  await A.db.collection(LV.COL_CAR).doc(LV.carDocId(org, carId)).set(run);
  return send(res, 200, { ok: true, runId: run.runId, key: key, expiresAt: run.expiresAt, every: LV.PUSH_EVERY });
}

/* ★★ 91-O 보정: 구간 끝 문서 — 좌표·도로 선·도착 거리 0 · 다시 열 재료(열쇠 해시·차례·도착 예정·90-P 칸·차종·연 사람·취득경로)만 남긴다 */
function legEndDoc(c, now) {
  const keep = ['org', 'carId', 'runId', 'leg', 'day', 'keyHash', 'by', 'source', 'startedAt', 'legAt', 'expiresAt', 'order', 'veh', 'adep', 'asent', 'eta', 'reta', 'etaAt', 'retaAt', 'ret'];   /* ★ 91-P: 예정을 셈한 때도 — 받는 분 「(○○분 전 예정)」 */
  const o = {}; keep.forEach((k) => { if (c[k] !== undefined) o[k] = c[k]; });
  if (!o.eta || typeof o.eta !== 'object') o.eta = {};
  return Object.assign(o, { lat: null, lon: null, acc: null, at: 0, ended: true, endedAt: now, endWhy: 'leg' });
}

/* ── leg (91-O 보정) ─────────────────────────────────────────────────────
   완료 때(남은 곳이 있고 그날 출발 알림 차례가 있을 때) 앱이 부른다(열쇠 · 위치 서버 push 와 같은 문지기) — 그 구간 공유를 **지금 + 30분**으로.
   · 열려 있으면 끝 시각만 다시 잡는다 · 30분이 지나 끝났으면(endWhy 'leg' · 또는 끝 시각 지남) **같은 runId 를 다시 연다**(좌표는 다음 push 부터 · 도로 선은 다음 push 가 받는다)
   · 다른 까닭으로 닫혔거나(퇴근·끄기·마지막 완료·철회) 다른 날이면 404 → 앱이 start(동의 다시 0 — 90-Z)
   · 읽기 1 · 쓰기 1 · 티맵 0 */
async function doLeg(A, res, b, now) {
  if (!idOk(b.org) || !idOk(b.carId) || !LV.isKey(b.key)) return no(res, 400, 'bad', '요청이 올바르지 않아요.');
  const ref = runRef(A, b);
  if (!(await orgAliveCached(A, String(b.org), now, true))) return orgGone(A, res, String(b.org), now);   /* ★★ 94-B: 탈퇴·기간 끝 — 다시 열지 않고 닫음 */
  const out = await A.db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) return { code: 404, why: 'ended', message: '운행이 끝났어요.' };
    const c = s.data() || {};
    if (String(c.day || '') !== LV.kstDateStr(now)) return { code: 404, why: 'ended', message: '운행이 끝났어요.' };
    if (c.ended && c.endWhy !== 'leg') return { code: 404, why: 'ended', message: '운행이 끝났어요.' };
    if (!c.keyHash || c.keyHash !== LV.sha256(b.key)) return { code: 403, why: 'key', message: '올리기 열쇠가 맞지 않아요.' };
    const revived = !!c.ended || !(Number(c.expiresAt) > now);
    const nx = Object.assign({}, c, { legAt: now, expiresAt: LV.runExpireAt(now, now) });
    if (revived) { delete nx.ended; delete nx.endedAt; delete nx.endWhy; nx.paused = false; nx.pausedAt = 0; nx.lat = null; nx.lon = null; nx.acc = null; nx.at = 0; }
    tx.set(ref, nx);
    return { ok: true, revived: revived, expiresAt: nx.expiresAt, runId: nx.runId };
  });
  if (!out.ok) return no(res, out.code, out.why, out.message);
  return send(res, 200, { ok: true, revived: out.revived, expiresAt: out.expiresAt, runId: out.runId, every: LV.PUSH_EVERY });
}

/* 열쇠로 그 운행 문서를 연다(트랜잭션 안) — 맞으면 { c }, 아니면 { code, why, message } */
function checkRun(s, key, now) {
  if (!s.exists) return { code: 404, why: 'ended', message: '운행이 끝났어요.' };
  const c = s.data() || {};
  if (c.ended) return { code: 404, why: 'ended', message: '운행이 끝났어요.' };
  if (!c.keyHash || c.keyHash !== LV.sha256(key)) return { code: 403, why: 'key', message: '올리기 열쇠가 맞지 않아요.' };
  if (!(Number(c.expiresAt) > now)) return { code: 410, why: 'expired', message: '운행 시간이 지났어요.' };
  return { c: c };
}
const runRef = (A, b) => A.db.collection(LV.COL_CAR).doc(LV.carDocId(b.org, b.carId));
const idOk = (s) => /^[A-Za-z0-9_-]{1,80}$/.test(String(s || ''));

/* ── push ────────────────────────────────────────────────────────────────
   ★ IP 빈도를 **세지 않는다** — 정상 한 번에 Firestore 쓰기가 하나 더 붙어(10초마다)
     하루 무료 쓰기량을 두 배로 쓴다. 대신 ① 열쇠(192비트 무작위 · 해시만 저장) ② 같은 운행
     5초 미만 간격 거절(쓰기 0) ③ 운행 상한(시행일 전 2시간 · 뒤 위치가 30분 안 오면 끝 · 최대 10시간 — 90-W) ④ 좌표 범위 — 가 문지기다. */
async function doPush(A, res, b, now) {
  if (!idOk(b.org) || !idOk(b.carId) || !LV.isKey(b.key)) return no(res, 400, 'bad', '요청이 올바르지 않아요.');
  if (!LV.geoOk(b.lat, b.lon)) return no(res, 400, 'geo', '위치 값이 올바르지 않아요.');
  const acc = Number(b.acc);
  const accV = (isFinite(acc) && acc >= 0 && acc <= 100000) ? Math.round(acc) : null;
  const ref = runRef(A, b);
  if (!(await orgAliveCached(A, String(b.org), now, false))) return orgGone(A, res, String(b.org), now);   /* ★★ 94-B: 탈퇴·기간 끝 — 받지 않고 닫음 */
  const out = await A.db.runTransaction(async (tx) => {
    const r = checkRun(await tx.get(ref), b.key, now);
    if (!r.c) return r;
    if (r.c.paused) return { ok: true, paused: true };       /* ★ 77-G2: 잠시 멈춤 — 받되 **적지 않는다**(쓰기 0 · 좌표 0) */
    if (now - Number(r.c.at || 0) < LV.PUSH_MIN_MS) return { code: 429, why: 'soon', message: '너무 자주 올리고 있어요.' };
    /* ★★ 90-O: 도로 선 다시 받기 — ① 출발 알림 때 표시(rpend · 3분 안 첫 위치) ② 선에서 300m 넘게 벗어난 위치가 연속 2번 · 마지막에서 3분 ·
       하루 10번은 본체(takeQuota)가 센다 · 판단에 읽기 0(운행 문서에 든 비교용 선 rline) · 선이 없으면 셈 0 */
    const nx = Object.assign({}, r.c, { lat: Number(b.lat), lon: Number(b.lon), acc: accV, at: now });
    /* ★★ 91-O 보정: 끝 시각은 **밀지 않는다** — 구간 시작(legAt) + 30분 그대로(다시 잡는 것은 완료 때 leg 하나) */
    let trig = '';
    if (r.c.rline) nx.roff = (RR.lineOffM(r.c.rline, b.lat, b.lon) > LV.ROUTE_OFF_M) ? (Number(r.c.roff) || 0) + 1 : 0;
    if (Number(r.c.rpend) > 0) { if (now - Number(r.c.rpend) < RR.REROUTE_PEND) trig = 'depart'; nx.rpend = 0; }
    if (!trig && Number(nx.roff) >= RR.REROUTE_OFF_N && now - Number(r.c.rat || 0) >= RR.REROUTE_GAP) trig = 'off';
    /* ★★ 91-I: 운행 길(rgeo)이 없거나 지금 차례와 다르면(처음·실패·차례 바뀜) 한 번 받는다 — 마지막 다시 받기에서 3분 · 채우기끼리 10분 · 하루 10번(본체) */
    if (!trig && RR.needFill(r.c, now)) { trig = 'fill'; nx.rfill = now; }
    if (trig) { nx.rat = now; nx.roff = 0; }
    /* ★★ 90-P: 학원·공공 — 차례 나머지 곳 도착 예정 5분 전이면 자동 출발 알림(보낸 곳은 asent 에 먼저 적어 두 번 안 보냄) */
    /* ★★ 91-L: 도착 예정 = 지금 + T맵 남은 구간 시간(다시 받은 길 위 차 위치 · 같은 쓰기 · 읽기·티맵 0) — 기사·관리자·받는 분·90-P 가 이 값 하나 */
    { const re = RR.runEtaNow(r.c, Number(b.lat), Number(b.lon), now); if (re) { nx.reta = re; nx.retaAt = now; } }   /* ★ 91-P: 셈한 때 */
    const due = autoDue(r.c.adep, r.c.asent, r.c.eta, now, nx.reta);   /* ★ 90-V2 · ★ 91-L: 방금 셈한 값으로 */
    if (due.length) nx.asent = (Array.isArray(r.c.asent) ? r.c.asent : []).concat(due);
    tx.set(ref, nx);
    return { ok: true, by: String(r.c.by || ''), source: String(r.c.source || ''), trig: trig, run: nx, due: due };
  });
  if (!out.ok) return no(res, out.code, out.why, out.message);
  if (out.paused) return send(res, 200, { ok: true, paused: true });
  /* ★ 90-O: 다시 받기 — 실패해도 올리기는 성공(종전 선 그대로) */
  let rvOut = null;
  if (out.trig) { try { const rr0 = await RR.rerouteCar(A, out.run, Number(b.lat), Number(b.lon), out.trig, now); if (rr0 && rr0.ok) rvOut = { reta: rr0.reta, rdist: rr0.rdist, at: now }; } catch (e) { console.log('[REROUTE_FAIL] run'); } }
  let auto = [];
  if (out.due && out.due.length) { try { auto = await autoSend(A, out.run, out.due, now); } catch (e) { console.log('[AUTODEP_FAIL] run'); } }
  /* ★ 77-H: 받음 확인자료(초 단위) — 실제로 적은 점만 · 실패해도 올리기는 성공(기록 실패만 한 줄) */
  try {
    const okLog = await LV.logRecv(A, { org: b.org, carId: b.carId, subject: out.by, source: out.source }, now);
    if (!okLog) console.log('[LIVE_LOG_FAIL] recv');
  } catch (e) { console.log('[LIVE_LOG_FAIL] recv'); }
  /* ★★ 90-W 덧붙임 2: 남은 곳 0(마지막 완료)이면 운행을 닫는다 — 1분에 한 번 차량 기록 읽기 1(인스턴스 기억 · 놓쳐도 앱의 「모든 지점 완료」가 닫는다) */
  let ended = false;
  try {
    const ck = LV.carDocId(String(b.org), String(b.carId)), last = _remChk.get(ck) || 0;
    if ((now - last >= LV.REMAIN_CHECK_MS || now < last) && Array.isArray(out.run.order) && out.run.order.length) {
      _remChk.set(ck, now); if (_remChk.size > 500) _remChk.clear();
      const cs = await A.db.collection('orgs').doc(String(b.org)).collection('carState').doc(String(b.carId)).get();
      const st = JSON.parse(String(((cs.exists && cs.data()) || {}).value || '{}')) || {};
      if (LV.allStopsDone(st, String(out.run.leg || ''), out.run.order, LV.kstDateStr(now))) ended = await closeRun(A, runRef(A, b), now, out.run.runId);
    }
  } catch (e) {}
  const pb = auto.length ? { ok: true, at: now, auto: auto } : { ok: true, at: now };
  if (ended) pb.ended = 'done';   /* 앱·안드로이드: 공유 끝 */
  pb.expiresAt = Number(out.run.expiresAt) || 0;   /* ★ 90-W: 앱·안드로이드가 끝 타이머를 다시 건다 */
  if (rvOut) pb.rv = rvOut;   /* ★ 90-V2: 이 push 에서 길을 다시 받았으면 다음 곳 도로 거리·예정(웹 기사 화면) */
  return send(res, 200, pb);
}

/* ★★ 94-B: 업체가 살아 있나(탈퇴·기간 끝·승인 취소면 거짓) — push 는 5초마다라 인스턴스 기억 5분(ORG_ALIVE_MS · 업체마다) ·
   leg(완료 때 · 드묾)는 늘 새로 본다 · 읽기 실패는 막지 않는다(95-C — 아래) */
const ORG_ALIVE_MS = 5 * 60 * 1000;
const _orgAlive = new Map();
/* ★★ 95-C: 「죽었다」와 「못 읽었다」를 가른다 — 못 읽었으면(orgInfo.readErr · 던짐) 닫지 않고 받던 대로 받으며 기억하지 않는다 ·
   false 는 기억하지 않는다(true 만 5분 — 연장·되살리기 뒤 바로 받음) · 「죽었다」면 그 자리에서 한 번 더 새로 읽어 같은 답일 때만 거짓 */
async function orgAliveRead(A, org, now) {
  try { const info = await LV.orgInfo(A, org, now); return info.readErr ? 'err' : (info.alive ? 'alive' : 'dead'); } catch (e) { return 'err'; }
}
async function orgAliveCached(A, org, now, fresh) {
  const c = _orgAlive.get(org);
  if (!fresh && c && now - c.at < ORG_ALIVE_MS && now >= c.at) return true;
  let r = await orgAliveRead(A, org, now);
  if (r === 'dead') r = await orgAliveRead(A, org, now);
  if (r === 'alive') { _orgAlive.set(org, { at: now }); if (_orgAlive.size > 500) _orgAlive.clear(); return true; }
  _orgAlive.delete(org);
  return r !== 'dead';
}
async function orgGone(A, res, org, now) {
  try { await LV.closeOrgRuns(A, org, now, 'org'); } catch (e) {}
  return no(res, 404, 'ended', '업체 이용이 끝나 위치 공유를 닫았어요.');   /* 앱·안드로이드: 404 = 공유 끝(stopLive('server') · endBy("server")) */
}

/* ★ 90-W 덧붙임 2: 남은 곳 0 확인 시각(인스턴스 기억 · 차량별 1분) · 운행 닫기 한 벌(stop 과 같은 꼴 · 그 runId 일 때만) */
const _remChk = new Map();
async function closeRun(A, ref, now, runId) {
  return A.db.runTransaction(async (tx) => {
    const s = await tx.get(ref); if (!s.exists) return false;
    const c = s.data() || {}; if (c.ended || String(c.runId || '') !== String(runId || '')) return false;
    tx.set(ref, { org: c.org, carId: c.carId, runId: c.runId, leg: c.leg, day: c.day, keyHash: '', lat: null, lon: null, acc: null, at: 0, eta: {},
                  ended: true, endedAt: now, endWhy: 'done', startedAt: c.startedAt, expiresAt: c.expiresAt });
    return true;
  });
}

/* ★ 90-P: 자동 출발 알림 — 끝난 곳은 빼고(차량 기록 한 번 읽기) `departSendCore` 한 벌로 · 실제로 나간 아이디만 돌려준다(앱 토스트) */
async function autoSend(A, run, ids, now) {
  const org = String(run.org || ''), carId = String(run.carId || ''), leg = String(run.leg || '');
  let st = {};
  try { const cs = await A.db.collection('orgs').doc(org).collection('carState').doc(carId).get(); st = JSON.parse(String(((cs.exists && cs.data()) || {}).value || '{}')) || {}; } catch (e) {}
  const todo = ids.filter((id) => !LV.stopDone(st, leg, id, LV.kstDateStr(now)));
  if (!todo.length) return [];
  const info = await LV.orgInfo(A, org, now);
  if (!info.alive || AUTO_BIZ.indexOf(info.biz) < 0) return [];
  const shownAt = autoAtOk(run.adep && run.adep.at, now);   /* ★★ 91-Z: 「⏰ 출발/귀가」 = 그날 처음 누른 때 · 범위 밖이면 0(종전 보내는 때) */
  const out = await departSendCore(A, org, carId, leg, todo, now, info, shownAt);
  return (out && Array.isArray(out.sentIds)) ? out.sentIds.slice() : [];
}

/* ── autodep (90-P) ─────────────────────────────────────────────────────
   학원·공공 기사가 「🚐 픽업 / 🏠 귀가 출발 알림」을 누를 때 앱이 부른다(열쇠) — 그날 차례(ids)와 이미 보낸 첫 곳(sent)을 운행 문서에 둔다.
   그 뒤 push 가 도착 예정 5분 전 곳을 보낸다 · 물류·택배는 받지 않는다(90-M 완료 때 그대로) · 운행이 닫히면 같이 사라진다. */
async function doAutoDep(A, res, b, now) {
  if (!idOk(b.org) || !idOk(b.carId) || !LV.isKey(b.key)) return no(res, 400, 'bad', '요청이 올바르지 않아요.');
  const info = await LV.orgInfo(A, String(b.org), now);
  if (AUTO_BIZ.indexOf(info.biz) < 0) return send(res, 200, { ok: true, off: 'biz' });
  const ids = LV.cleanOrder(b.ids), sent = LV.cleanOrder(b.sent);
  const ref = runRef(A, b);
  const out = await A.db.runTransaction(async (tx) => {
    const r = checkRun(await tx.get(ref), b.key, now);
    if (!r.c) return r;
    /* ★ 91-Z: 처음 누른 때(앱 _departAt) — 받은 값이 범위 안이면 그것 · 없으면 같은 날 앞서 둔 값 그대로(「이미 갔어요」·새로고침 뒤 다시 누름) */
    const day = LV.kstDateStr(now), prev = (r.c.adep && r.c.adep.day === day) ? (Number(r.c.adep.at) || 0) : 0;
    const at = autoAtOk(b.at, now) || autoAtOk(prev, now);
    tx.set(ref, Object.assign({}, r.c, { adep: Object.assign({ day: day, ids: ids }, at ? { at: at } : {}), asent: sent }));
    return { ok: true };
  });
  if (!out.ok) return no(res, out.code, out.why, out.message);
  return send(res, 200, { ok: true, n: ids.length });
}

/* ── runeta (91-L) ──────────────────────────────────────────────────────
   운행 중 도착 예정(서버가 push 마다 셈한 `reta` · 지금 + T맵 남은 시간)을 화면이 15초마다 읽는다 — 기사 화면·관리자 카드가 받는 분 화면과 같은 값.
   문지기: 로그인(익명 거부) · 기사·도우미 = 자기 차량(`callerCarScope`) · 관리자 = 그 업체(`canSendFor`) + 본문 차량 · 켜진 기관만 · 읽기 1(+관리자 확인).
   돌려주는 것: 열려 있나 · 다리 · 마지막 위치 시각 · 멈춤 · {아이디: ms} — 좌표 0. */
async function doRunEta(A, req, res, b, now) {
  const caller = await whoIsCalling(A, req);
  if (!caller) return no(res, 401, 'login', '다시 로그인해 주세요.');
  const staffSide = caller.driver || caller.helper;
  const org = staffSide ? caller.org : String(b.org || '');
  if (!idOk(org)) return no(res, 400, 'org', '업체 정보가 빠졌어요.');
  if (!LV.liveOnFor(org)) return send(res, 200, { ok: false, why: 'off', message: OFF_MSG });
  let carId = '';
  if (staffSide) { const sc = await callerCarScope(A, caller); if (!sc.ok || !sc.carId) return send(res, 200, { ok: true, live: false }); carId = sc.carId; }
  else {
    const can = await canSendFor(A, caller, org);
    if (!can.ok) return no(res, can.code || 403, 'denied', '권한이 없어요.');
    carId = String(b.carId || ''); if (!idOk(carId)) return no(res, 400, 'bad', '요청이 올바르지 않아요.');
  }
  const s = await A.db.collection(LV.COL_CAR).doc(LV.carDocId(org, carId)).get();
  const c = (s.exists && s.data()) || {};
  if (c.ended || !c.keyHash || String(c.day || '') !== LV.kstDateStr(now) || !(Number(c.expiresAt) > now)) return send(res, 200, { ok: true, live: false });
  const reta = {}; Object.keys(c.reta || {}).forEach((k) => { const v = Number(c.reta[k]); if (v > 0) reta[k] = v; });
  return send(res, 200, { ok: true, live: true, leg: String(c.leg || ''), at: Number(c.at) || 0, paused: !!c.paused, reta: reta });
}

/* ── reroute (90-O) ─────────────────────────────────────────────────────
   출발 알림을 누를 때 앱이 부른다(열쇠 · push 와 같은 문지기). 위치가 30초 안에 들어와 있으면 **지금** 다시 받고,
   아니면 표시(rpend)만 — 3분 안 첫 위치(push)에서 받는다. 잠시 멈춤이면 아무것도 안 한다. 실패·상한·10분 안은 조용히(종전 선). */
async function doReroute(A, res, b, now) {
  if (!idOk(b.org) || !idOk(b.carId) || !LV.isKey(b.key)) return no(res, 400, 'bad', '요청이 올바르지 않아요.');
  const ref = runRef(A, b);
  const out = await A.db.runTransaction(async (tx) => {
    const r = checkRun(await tx.get(ref), b.key, now);
    if (!r.c) return r;
    if (r.c.paused) return { ok: true, paused: true };
    const fresh = LV.geoOk(r.c.lat, r.c.lon) && now - Number(r.c.at || 0) < 30000;
    const nx = Object.assign({}, r.c, fresh ? { rat: now, rpend: 0, roff: 0 } : { rpend: now });
    tx.set(ref, nx);
    return { ok: true, fresh: fresh, run: nx };
  });
  if (!out.ok) return no(res, out.code, out.why, out.message);
  if (out.paused) return send(res, 200, { ok: true, paused: true });
  if (!out.fresh) return send(res, 200, { ok: true, pending: true });
  let rr = { ok: false, why: 'error' };
  try { rr = await RR.rerouteCar(A, out.run, Number(out.run.lat), Number(out.run.lon), 'depart', now); } catch (e) { console.log('[REROUTE_FAIL] run'); }
  return send(res, 200, Object.assign({ ok: true, done: !!rr.ok, why: rr.ok ? '' : String(rr.why || '') }, rr.ok ? { rv: { reta: rr.reta, rdist: rr.rdist, at: now } } : {}));   /* ★ 90-V2: 다음 곳 도로 거리·예정(기사 화면 한 줄) */
}

/* ── pause (77-G2) ───────────────────────────────────────────────────────
   위치정보법 제24조② — 개인위치정보주체(기사)는 **언제든 일시 중지를 요구**할 수 있고 사업자는 거절하지 못한다.
   열쇠(push 와 같은 문지기 · 안드로이드 알림줄 단추는 Origin 없이 온다)로 `paused` 를 켜고 끈다.
   ★ 멈추면 **좌표를 지운다**(보호자 화면은 `paused` · 「잠시 위치를 볼 수 없어요」) · 다시 켜면 다음 점부터 보인다. */
async function doPause(A, res, b, now) {
  if (!idOk(b.org) || !idOk(b.carId) || !LV.isKey(b.key)) return no(res, 400, 'bad', '요청이 올바르지 않아요.');
  const on = b.paused === true;
  const ref = runRef(A, b);
  const out = await A.db.runTransaction(async (tx) => {
    const r = checkRun(await tx.get(ref), b.key, now);
    if (!r.c) return r;
    const nx = Object.assign({}, r.c, { paused: on, pausedAt: on ? now : 0 });
    if (on) { nx.lat = null; nx.lon = null; nx.acc = null; nx.at = 0; }
    tx.set(ref, nx);
    return { ok: true };
  });
  if (!out.ok) return no(res, out.code, out.why, out.message);
  return send(res, 200, { ok: true, paused: on });
}

/* ── resume (90-W 덧붙임) ───────────────────────────────────────────────────
   앱을 다시 열거나 새로 받으면 열쇠(메모리)가 사라진다 — 그날 그 사람이 연 운행이 아직 열려 있으면 한 번 묻고(check) 이어 간다(go).
   이어 가기 = **같은 runId**(보호자 링크·도착 예정·차례·다시 받은 길 그대로) · 열쇠만 새로 · 잠시 멈춤 풂 · 끝 시각은 상한 규칙대로.
   열려 있음 = 끝 안 남 · 오늘(KST) · 끝 시각 전 · 연 사람(by) = 지금 로그인한 사람 · ★ 동의가 지금도 있어야 go(기기가 바뀌어 비워졌으면 why:'consent' → 앱은 처음 출발처럼 묻는다).
   그만은 기존 stop(로그인 갈래) 그대로. 문지기는 start 와 같다(로그인·기관 켜짐·기간·차량). */
async function doResume(A, req, res, b, now) {
  const caller = await whoIsCalling(A, req);
  if (!caller || !(caller.driver || caller.helper)) return no(res, 401, 'login', '다시 로그인해 주세요.');
  const org = String(caller.org || '');
  if (!LV.liveOnFor(org)) return send(res, 200, { ok: false, why: 'off', message: OFF_MSG });
  const can = await canSendFor(A, caller, org);
  if (!can.ok) return no(res, can.code || 403, 'denied', '이용 기간이 끝났거나 권한이 없어 위치를 공유할 수 없어요.');
  const scope = await callerCarScope(A, caller);
  if (!scope.ok || !scope.carId) return send(res, 200, { ok: true, open: false });
  const go = b.op === 'go';
  if (go) {
    let had = false;
    try { const d = await A.db.collection('orgs').doc(org).collection('drivers').doc(caller.uid).get(); had = Number(((d.exists && d.data()) || {}).liveConsentAt) > 0; } catch (e) {}
    if (!had) return send(res, 200, { ok: false, why: 'consent', message: '위치 공유 동의가 필요해요.' });
  }
  const ref = A.db.collection(LV.COL_CAR).doc(LV.carDocId(org, scope.carId));
  const key = go ? LV.newKey() : '';
  const out = await A.db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) return { open: false };
    const c = s.data() || {};
    const open = !c.ended && !!c.keyHash && String(c.day || '') === LV.kstDateStr(now) && Number(c.expiresAt) > now && String(c.by || '') === String(caller.uid);
    if (!open) return { open: false };
    if (!go) return { open: true, c: c };
    const nx = Object.assign({}, c, { keyHash: LV.sha256(key), paused: false, pausedAt: 0, resumedAt: now });
    /* ★ 91-O 보정: 끝 시각 그대로(그 구간 30분) — 이어 가기가 공유를 늘리지 않는다 */
    tx.set(ref, nx);
    return { open: true, c: nx };
  });
  if (!out.open) return send(res, 200, { ok: true, open: false });
  const base = { ok: true, open: true, carId: scope.carId, leg: String(out.c.leg || ''), startedAt: Number(out.c.startedAt) || 0 };
  if (!go) return send(res, 200, Object.assign(base, { paused: !!out.c.paused }));
  return send(res, 200, Object.assign(base, { runId: out.c.runId, key: key, expiresAt: out.c.expiresAt, every: LV.PUSH_EVERY }));
}

/* ── consent (77-G2) ─────────────────────────────────────────────────────
   위치정보법 제24조① — 동의를 **언제든 거둘 수** 있다. 기사·도우미 **본인 로그인**만(업체·차량은 토큰·배정 문서에서).
   op: get(지금 상태) · revoke(철회 — 동의 칸을 비우고 그 차량 운행을 닫는다 · 기록) · grant(다시 동의 · 기록).
   ★ 철회 뒤 그 차량 알림은 **위치 없는 판**(issueView `why:'consent'` → UN·문자 · 77-D 그대로). */
async function doConsent(A, req, res, b, now) {
  const caller = await whoIsCalling(A, req);
  if (!caller || !(caller.driver || caller.helper)) return no(res, 401, 'login', '다시 로그인해 주세요.');
  const org = String(caller.org || '');
  if (!LV.liveOnFor(org)) return send(res, 200, { ok: false, why: 'off', message: OFF_MSG });
  const op = String(b.op || 'get');
  const dref = A.db.collection('orgs').doc(org).collection('drivers').doc(caller.uid);
  let cur = 0, offAt = 0;
  try { const d = await dref.get(); const dv = (d.exists && d.data()) || {}; cur = Number(dv.liveConsentAt) || 0; offAt = Number(dv.liveConsentOffAt) || 0; } catch (e) {}
  /* ★ 90-W: none = 동의도 철회도 없음(처음 · 기기가 바뀌어 비워짐) — 앱은 「철회함」 대신 「아직 동의 전」 */
  if (op === 'get') return send(res, 200, { ok: true, consent: cur > 0, none: !(cur > 0) && !(offAt > 0) });
  if (op === 'grant') {
    await dref.set({ liveConsentAt: now }, { merge: true });
    await LV.logConsent(A, org, caller.uid, 'grant', now);
    return send(res, 200, { ok: true, consent: true });
  }
  if (op !== 'revoke') return no(res, 400, 'op', '알 수 없는 요청이에요.');
  await dref.set({ liveConsentAt: 0, liveConsentOffAt: now }, { merge: true });
  await LV.logConsent(A, org, caller.uid, 'revoke', now);
  /* 지금 운행 중이면 닫는다(좌표 지움) — 그 사람 차량만 */
  const scope = await callerCarScope(A, caller);
  if (scope.ok && scope.carId) {
    const ref = runRef(A, { org: org, carId: scope.carId });
    await A.db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      if (!s.exists) return;
      const c = s.data() || {};
      if (c.ended) return;
      tx.set(ref, { org: c.org, carId: c.carId, runId: c.runId, leg: c.leg, day: c.day,
                    keyHash: '', lat: null, lon: null, acc: null, at: 0, eta: {},
                    ended: true, endedAt: now, startedAt: c.startedAt, expiresAt: c.expiresAt });
    });
  }
  return send(res, 200, { ok: true, consent: false });
}

/* ── eta ─────────────────────────────────────────────────────────────── */
async function doEta(A, res, b, now) {
  if (!idOk(b.org) || !idOk(b.carId) || !LV.isKey(b.key)) return no(res, 400, 'bad', '요청이 올바르지 않아요.');
  const eta = LV.cleanEta(b.eta);
  const ord = LV.cleanOrder(b.order);   /* ★ 90-J: 보내 왔으면(빈 목록 포함 · 배열일 때만) 그 값으로 · 안 보냈으면 그대로 */
  const ref = runRef(A, b);
  /* ★ 90-O: 차례를 보내 왔으면 비교용 선도 그 칸으로(차량 기록 한 번 읽기 · 운행 문서의 구간으로) */
  let sd = null;
  /* ★ 90-O2: 다시 받은 길(rgeo)과 같은 차례면 그대로 둔다 · 차례가 바뀌면 다시 받은 길은 버린다(옛 차례 길) */
  const same = (x) => Array.isArray(x) && x.length === ord.length && x.every((v, i) => String(v) === ord[i]);
  if (Array.isArray(b.order)) { try { const s0 = await ref.get(); const c0 = (s0.exists && s0.data()) || {}; if (c0.leg && !same(c0.rgeoIds)) sd = ord.length ? await RR.seedLine(A, b.org, b.carId, c0.leg, ord, now) : { rline: '', rkey: '' }; } catch (e) {} }
  const out = await A.db.runTransaction(async (tx) => {
    const r = checkRun(await tx.get(ref), b.key, now);
    if (!r.c) return r;
    const upd = { eta: eta, etaAt: now };   /* ★ 91-P: 앱 예정을 받은 때 */
    if (Array.isArray(b.order)) upd.order = ord;
    if (typeof b.ret === 'boolean') upd.ret = b.ret;   /* ★ 91-Q ①: 회사로 켬/끔 — 다음 다시 받기(벗어남·채움·출발 알림)부터 끝점에 쓴다 */
    /* ★ 90-V2: 옛 차례로 잰 예정·거리는 버린다 · ★★ 91-I: 다시 받은 길(rgeo)과 비교용 선은 **새 선을 받을 때까지 둔다**(지우면 화면이 점선으로 돌아간다) —
       새 칸 선이 있으면 그 선으로 · 없으면 앞 선 그대로 · 새 길은 다음 push 가 받는다(needFill) */
    if (sd) { if (sd.rline) { upd.rline = sd.rline; upd.rkey = sd.rkey; } upd.roff = 0; upd.reta = null; upd.rdist = null; upd.rtot = null; upd.rsec = null; }
    tx.set(ref, Object.assign({}, r.c, upd));
    return { ok: true };
  });
  if (!out.ok) return no(res, out.code, out.why, out.message);
  return send(res, 200, { ok: true, n: Object.keys(eta).length });
}

/* ── stop ────────────────────────────────────────────────────────────────
   열쇠 **또는** 그 차량 로그인(기사·그 차량 도우미·그 업체 관리자)으로 닫는다.
   ★ 닫으면 **좌표·열쇠·도착 예정을 지운** 표시만 남긴다(`ended:true`) — 보는 쪽이 「운행이 끝났어요」를
     알 수 있게. 그 표시도 `expiresAt` 이 지나면 다음 `start` 의 청소가 지운다(이력 0).
   ★ 없으면 그냥 성공(멱등) — 로그아웃·차량 바뀜에서 여러 번 불려도 된다. */
async function doStop(A, req, res, b, now) {
  if (!idOk(b.org) || !idOk(b.carId)) return no(res, 400, 'bad', '요청이 올바르지 않아요.');
  let byLogin = false;
  if (!LV.isKey(b.key)) {
    const caller = await whoIsCalling(A, req);
    if (!caller) return no(res, 401, 'login', '다시 로그인해 주세요.');
    const staffSide = caller.driver || caller.helper;
    if (staffSide && caller.org !== String(b.org)) return no(res, 403, 'denied', '내 업체가 아니에요.');
    const can = await canSendFor(A, caller, String(b.org));
    if (!can.ok) return no(res, can.code || 403, 'denied', '권한이 없어요.');
    const scope = await callerCarScope(A, caller);
    if (!scope.ok) return no(res, scope.code || 403, 'nocar', scope.message);
    if (scope.carId && scope.carId !== String(b.carId)) return no(res, 403, 'nocar', '내 차량이 아니에요.');
    byLogin = true;
  }
  const ref = runRef(A, b);
  const out = await A.db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) return { ok: true, had: false };
    const c = s.data() || {};
    if (c.ended) return { ok: true, had: false };
    if (!byLogin && (!c.keyHash || c.keyHash !== LV.sha256(b.key))) {
      return { code: 403, why: 'key', message: '올리기 열쇠가 맞지 않아요.' };
    }
    /* ★★ 91-O 보정: 그 구간 30분이 지나 끝난 것(앱 타이머 why:'time' · 또는 끝 시각이 이미 지남 — 옛 앱·옛 APK 도 이 갈래)은 **구간 끝**(endWhy 'leg'):
       좌표·도로 선은 지우고 열쇠 해시·차례·도착 예정·90-P 자동 칸은 남긴다 → 그날 다음 완료 때 leg 로 같은 runId 를 다시 연다 · 받는 분 화면은 「공유 끝 · 도착 예정」 */
    const legEnd = !byLogin && (b.why === 'time' || (!b.why && !(Number(c.expiresAt) > now)));   /* 새 앱은 까닭을 보낸다(time 만 구간 끝 · out·user·done·leg·logout 은 종전 끝) · 옛 앱은 까닭 없음 → 끝 시각이 지났으면 구간 끝 */
    if (legEnd) {
      tx.set(ref, legEndDoc(c, now));
      return { ok: true, had: true, leg: true };
    }
    tx.set(ref, { org: c.org, carId: c.carId, runId: c.runId, leg: c.leg, day: c.day,
                  keyHash: '', lat: null, lon: null, acc: null, at: 0, eta: {},
                  ended: true, endedAt: now, startedAt: c.startedAt, expiresAt: c.expiresAt });
    return { ok: true, had: true };
  });
  if (!out.ok) return no(res, out.code, out.why, out.message);
  return send(res, 200, { ok: true, had: out.had });
}
