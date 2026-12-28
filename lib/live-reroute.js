// COSROAD — 위치 화면 도로 선을 **차 위치에서 다시 받기** (90-O · 사장님 12-14 09:29·09:31 「권고대로」)
// 까닭: 90-L 선은 최적화·순서 저장 때 **업체 출발지 기준**으로 서버가 티맵에 물은 길 — 기사가 실제로 가는 길(폰 티맵 앱 안내)은 받아올 수 없다.
//   가) 출발 알림을 누를 때 — 차 현재 위치 → 아직 안 끝난 곳(지금 차례 그대로) 다중 경유지 안내 한 번 → 그 칸 routeLast.geo 교체
//   나) 차가 선에서 300m 넘게 벗어난 위치가 **연속 2번** → 같은 일 한 번(마지막 다시 받기에서 3분 · 차량당 하루 10번)
// ★ 판단은 **서버(위치 받는 api/live push)** — 기사 화면이 뒤로 가도(안드로이드 앱이 위치를 올림) 된다 · 화면 0줄.
// ★★ 90-O2(클로드 대조 12-14): 다시 받은 길은 **운행 문서(`carLive`)에만** — `rgeo`(구간별 선 · ids 차례 · 끝난 곳 빈 칸)·`rgeoIds` ·
//   운행이 닫히면(퇴근·모두 완료·2시간·로그아웃·철회) 같이 사라진다. 7일 보관 칸(`carState.routeLast.geo` · 업체·기사가 읽는 문서)은 **건드리지 않는다**
//   (길 첫 점 = 그때 차 위치 · 지나간 길이 운행 뒤에 남으면 「운행이 끝나면 지움 · 이력 0」과 어긋난다) · 차량 기록은 **읽기만**(칸 고르기·끝난 곳) ·
//   하루 셈은 서버 전용 **`liveReroute/{org}_{차량}`** = { day, n, at, dep:{칸:시각} } (규칙 글자 0 = 앱 전부 거부 · 날 바뀌면 0부터) ·
//   벗어남 셈·마지막 다시 받기 시각·비교용 선은 운행 문서(`carLive`)의 `roff`·`rat`·`rline`·`rkey`(서버만 · 운행이 닫히면 같이 사라짐).
// ★ 티맵 키·창구는 rc-quick 과 같다(RC_TMAP_KEY · `lib/tmap-route.js` 한 벌 · 새 env 0) · 실패하면 조용히 종전 선.
// ★ 좌표·키·열쇠는 기록(console)에 남기지 않는다.

import * as LV from './live-core.js';
import * as DP from './day-plan.js';
import { tmapStartTime, tmapRouteFetchSafe, tmapParse } from './tmap-route.js';   /* ★ 91-U: 화물 거절 → 승용 한 번 다시(rc-quick 과 한 벌) */
import { vehClean } from './route-veh.js';

export const COL_REROUTE   = 'liveReroute';
export const REROUTE_MAX   = 10;                 // 차량당 하루(KST) 상한 — 출발 알림 때 + 벗어남 합
export const REROUTE_GAP   = 3 * 60 * 1000;      // 벗어남 다시 받기 사이 최소 간격
export const REROUTE_DEP   = 10 * 60 * 1000;     // 같은 칸 출발 알림 다시 받기 사이 최소 간격
export const REROUTE_OFF_N = 2;                  // 300m 넘게 벗어난 위치가 연속 몇 번이면(GPS 튐 거름)
export const REROUTE_PEND  = 3 * 60 * 1000;      // 출발 알림 때 위치가 아직 없으면 — 이 안에 첫 위치가 오면 그때 묻는다
export const DEST_ID       = '__org';            // ★ 91-N: 등원(학원·공공) 도착지 = 업체 주소 — reta·rsec 의 칸 이름(«회원» id 와 겹치지 않게 밑줄 둘)
export const STOP_SEC      = 60;                // ★ 90-V2: 한 곳 머무는 시간(앱 ETA_STOP_SEC 와 같은 값) — 티맵은 머문 시간을 빼고 준다

/** ★★ 90-V2: 다시 받은 길의 **남은 곳별** 도착 예정(ms)·차에서 그 곳까지 도로 거리(m) — { reta:{id:ms}, rdist:{id:m} }
    stops[].sec(주행 초) + 앞 곳마다 STOP_SEC · 거리 = 구간 거리 누적 · 값을 못 읽은 곳은 넣지 않는다 */
export function runEtaOf(parsed, mids, last, now) {
  const reta = {}, rdist = {}, rsec = {};   /* ★ 91-L: rsec = 다시 받은 출발(차 위치)에서 그 곳까지 누적 초(앞 곳 머문 시간 포함) — push 마다 남은 시간 셈의 재료 */
  const secOf = {}; (parsed.stops || []).forEach((s) => { const id = mids[s.i]; if (id) secOf[id] = Number(s.sec); });
  if (last && Number(parsed.endSec) >= 0 && parsed.endSec !== null) secOf[last] = Number(parsed.endSec);
  const order = mids.concat(last ? [last] : []);
  let acc = 0;
  const mOf = {}; (parsed.dist || []).forEach((d) => { const id = (d.i === -1) ? last : mids[d.i]; if (id) mOf[id] = Number(d.m) || 0; });
  order.forEach((id, k) => {
    if (isFinite(secOf[id])) { rsec[id] = secOf[id] + k * STOP_SEC; reta[id] = now + rsec[id] * 1000; }
    if (id in mOf) { acc += mOf[id]; rdist[id] = Math.round(acc); }
  });
  return { reta: reta, rdist: rdist, rsec: rsec };
}

/** ★★ 91-L(사장님 12-18 16:35 「항상 현재 기점 · T맵 방식이면 따로 셈 필요 없다」): 운행 중 도착 예정 한 벌 — **지금 + T맵 남은 구간 시간**
    · 운행 문서의 다시 받은 길(`rgeo`·`rgeoIds`)과 구간 누적 초(`rsec` · T맵이 준 값)로 · 차 위치를 그 선 위에 내려 놓고(가장 가까운 점)
      지금 구간 = 남은 거리 비율만큼 그 구간 T맵 초 · 다음 구간들 = 머문 시간(STOP_SEC) + 그 구간 T맵 초 → 각 남은 곳 = 지금 + 남은 초
    · 길이 막혀 그대로 서 있으면 남은 초는 그대로라 예정이 지금만큼 뒤로 · 티맵 새 호출 0(선은 91-I 규칙대로 벗어나거나 차례가 바뀌면 다시 받음)
    · 재료가 없으면 null(앱 계획 표시 · 「(계획)」) · 지나간 곳은 내지 않는다 */
export function runEtaNow(c, lat, lon, now) {
  if (!c || !Array.isArray(c.rgeoIds) || !Array.isArray(c.rgeo) || !c.rsec || typeof c.rsec !== 'object' || !LV.geoOk(lat, lon)) return null;
  const ids = LV.cleanOrder(c.rgeoIds), segs = [];
  let prev = null;
  ids.forEach((id, k) => {
    const s = Number(c.rsec[id]), P = LV.lineDecode(c.rgeo[k] || '');
    if (!(s >= 0) || P.length < 2) return;
    const drive = Math.max(0, prev === null ? s : s - prev - STOP_SEC);
    segs.push({ id: id, P: P, drive: drive }); prev = s;
  });
  /* ★ 91-N: 등원 학원·공공 — 마지막 곳 뒤 업체 주소 구간(rdest · rsec[DEST_ID])도 같은 셈으로 */
  { const s = Number(c.rsec[DEST_ID]), P = LV.lineDecode(c.rdest || ''); if (segs.length && s >= 0 && P.length >= 2) segs.push({ id: DEST_ID, P: P, drive: Math.max(0, s - prev - STOP_SEC) }); }
  if (!segs.length) return null;
  const k0 = 111320, cy = Number(lat), cx = Number(lon);
  let bi = 0, bd = Infinity, bfrac = 0;
  segs.forEach((g, gi) => {
    let tot = 0; const L = [];
    for (let i = 0; i < g.P.length - 1; i++) { const a = g.P[i], b = g.P[i + 1], kx = Math.cos(a[0] * Math.PI / 180) * k0; const l = Math.hypot((b[1] - a[1]) * kx, (b[0] - a[0]) * k0); L.push(l); tot += l; }
    let run = 0;
    for (let i = 0; i < g.P.length - 1; i++) {
      const a = g.P[i], b = g.P[i + 1], kx = Math.cos(a[0] * Math.PI / 180) * k0;
      const bx = (b[1] - a[1]) * kx, by = (b[0] - a[0]) * k0, px = (cx - a[1]) * kx, py = (cy - a[0]) * k0;
      const LL = bx * bx + by * by; let u = LL ? (px * bx + py * by) / LL : 0; u = Math.max(0, Math.min(1, u));
      const d = Math.hypot(px - u * bx, py - u * by);
      if (d < bd) { bd = d; bi = gi; bfrac = tot > 0 ? (run + u * L[i]) / tot : 1; }
      run += L[i];
    }
  });
  const out = {};
  let acc = segs[bi].drive * (1 - bfrac);
  out[segs[bi].id] = Math.round(now + acc * 1000);
  for (let j = bi + 1; j < segs.length; j++) { acc += STOP_SEC + segs[j].drive; out[segs[j].id] = Math.round(now + acc * 1000); }
  return out;
}
const SLOT_LEG = { pick: 'pickup', drop: 'dropoff', depart: 'go' };

/** ★★ 91-J: 그 차량 「경로 차종」(data/cars 의 cars[].routeVeh) — 운행을 열 때 **한 번** 읽어 운행 문서에 담는다(push 마다 읽기 0) · 없으면 null(승용 · 종전 본문) */
export async function carVeh(A, org, carId) {
  try {
    const s = await orgRef(A, org).collection('data').doc('cars').get();
    const list = JSON.parse(String(((s.exists && s.data()) || {}).value || '[]'));
    const c = Array.isArray(list) ? list.find((x) => x && String(x.id) === String(carId)) : null;
    return c ? (vehClean(c.routeVeh) || { k: 'car' }) : null;   /* ★ 91-N: 코스로드 차량인데 고른 값 없음 = 승용(carType 1) */
  } catch (e) { return null; }
}

/** ★★ 91-I: 운행 길 채우기가 필요한가 — 차례가 있고 · 운행 길(rgeo)이 없거나 그 차례가 지금 차례와 다르고 ·
    마지막 다시 받기(rat)에서 3분 · 마지막 채우기(rfill)에서 10분 · 잠시 멈춤 아님(push 가 앞에서 거름) */
export function needFill(c, now) {
  const ord = LV.cleanOrder(c && c.order);
  if (!ord.length) return false;
  const ids = Array.isArray(c.rgeoIds) ? LV.cleanOrder(c.rgeoIds) : [];
  const same = Array.isArray(c.rgeo) && ids.length === ord.length && ids.every((x, i) => x === ord[i]);
  if (same) return false;
  return now - (Number(c.rat) || 0) >= REROUTE_GAP && now - (Number(c.rfill) || 0) >= REROUTE_DEP;
}

const orgRef = (A, org) => A.db.collection('orgs').doc(String(org));
export const tmapKey = () => (process.env.RC_TMAP_KEY || process.env.TMAP_KEY || '').trim();   /* ★ 95-B: 사고 장소 찾기(api/live accaddr)도 이 한 벌 */

/** 운행 차례(carLive.order)와 **같은 ids** 를 가진 그날 그 구간 칸 — { key, ids, geo } 또는 null */
export function slotOfRun(st, order, leg, dayLabel, now) {
  const rl = st && st.routeLast;
  const ord = LV.cleanOrder(order);
  const want = SLOT_LEG[leg] || '';
  if (!rl || typeof rl !== 'object' || Array.isArray(rl) || !ord.length || !want) return null;
  let best = null, bestAt = -1;
  for (const k of Object.keys(rl)) {
    const p = String(k).split('|');
    if (p.length !== 3 || p[1] !== String(dayLabel) || p[2] !== want) continue;
    const v = rl[k];
    if (!v || typeof v !== 'object' || !Array.isArray(v.ids)) continue;
    const at = Number(v.at);
    if (!(at > 0) || now - at > LV.ROUTE_LAST_MS || at - now > 60 * 1000) continue;
    const ids = LV.cleanOrder(v.ids);
    if (ids.length !== ord.length || ids.some((x, i) => x !== ord[i])) continue;
    if (at > bestAt) { best = { key: k, ids: ids, geo: Array.isArray(v.geo) ? v.geo.map((g) => (typeof g === 'string' ? g : '')) : null }; bestAt = at; }
  }
  return best;
}

/** 비교용 선 — 그 칸에서 **아직 안 끝난 곳까지의** 구간을 잇는다(빈 칸은 건너뜀) · 없으면 '' */
export function remainLine(slot, st, leg, date) {
  if (!slot || !Array.isArray(slot.geo)) return '';
  let P = [];
  slot.ids.forEach((id, i) => {
    if (LV.stopDone(st || {}, leg, id, date)) return;
    const g = LV.lineDecode(slot.geo[i] || '');
    if (g.length) P = P.concat(g);
  });
  return P.length >= 2 ? LV.lineEncode(P.slice(0, LV.LINE_MAX_PTS)) : '';
}

/** 점에서 선까지 가장 가까운 거리(m) — 선이 없으면 Infinity */
export function lineOffM(str, lat, lon) {
  const P = LV.lineDecode(str);
  if (P.length < 2 || !LV.geoOk(lat, lon)) return Infinity;
  const c = [Number(lat), Number(lon)], k = 111320;
  let best = Infinity;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], cx = Math.cos(a[0] * Math.PI / 180) * k;
    const bx = (b[1] - a[1]) * cx, by = (b[0] - a[0]) * k, px = (c[1] - a[1]) * cx, py = (c[0] - a[0]) * k;
    const L = bx * bx + by * by; let u = L ? (px * bx + py * by) / L : 0; u = Math.max(0, Math.min(1, u));
    const dx = px - u * bx, dy = py - u * by, d = Math.sqrt(dx * dx + dy * dy);
    if (d < best) best = d;
  }
  return best;
}

/** 운행을 열 때·차례가 바뀔 때 — 비교용 선(`rline`)과 칸 이름(`rkey`) · 차량 기록 한 번 읽기 */
export async function seedLine(A, org, carId, leg, order, now) {
  try {
    const cs = await orgRef(A, org).collection('carState').doc(String(carId)).get();
    const st = JSON.parse(String(((cs.exists && cs.data()) || {}).value || '{}')) || {};
    const slot = slotOfRun(st, order, leg, DP.todayDay(now), now);
    if (!slot) return { rline: '', rkey: '' };
    return { rline: remainLine(slot, st, leg, LV.kstDateStr(now)), rkey: slot.key };
  } catch (e) { return { rline: '', rkey: '' }; }
}

/** 하루 셈 — 칸·까닭을 보고 **셀 수 있으면 하나 올리고** 참 · 아니면 { ok:false, why } (트랜잭션) */
export async function takeQuota(A, org, carId, key, why, now) {
  const ref = A.db.collection(COL_REROUTE).doc(LV.carDocId(org, carId));
  const day = LV.kstDateStr(now);
  try {
    return await A.db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      const cur = (s.exists && s.data()) || {};
      const same = String(cur.day || '') === day;
      const n = same ? (Number(cur.n) || 0) : 0;
      const dep = (same && cur.dep && typeof cur.dep === 'object') ? cur.dep : {};
      if (n >= REROUTE_MAX) return { ok: false, why: 'cap' };
      if (why === 'depart' && now - (Number(dep[key]) || 0) < REROUTE_DEP) return { ok: false, why: 'again' };
      if (why === 'depart') dep[key] = now;
      tx.set(ref, { org: String(org), carId: String(carId), day: day, n: n + 1, at: now, dep: dep });
      return { ok: true, n: n + 1 };
    });
  } catch (e) { return { ok: false, why: 'error' }; }
}

/** ★ 본체 — 차 위치 → 남은 곳(지금 차례 그대로) 다중 경유지 안내 한 번 → 그 칸 geo 교체 · 운행 문서 비교용 선 갈아 끼움
    run = 운행 문서(carLive) 값 · why = 'depart' | 'off' · 반환 { ok, why, n?, calls }(calls = 티맵 호출 수 0·1) */
export async function rerouteCar(A, run, lat, lon, why, now) {
  const org = String(run.org || ''), carId = String(run.carId || ''), leg = String(run.leg || '');
  if (!org || !carId || !LV.geoOk(lat, lon)) return { ok: false, why: 'nopos', calls: 0 };
  if (!Array.isArray(run.order) || !run.order.length) return { ok: false, why: 'noorder', calls: 0 };
  const key = tmapKey();
  if (!key) return { ok: false, why: 'nokey', calls: 0 };
  const day = DP.todayDay(now), date = LV.kstDateStr(now);
  /* ① 차량 기록 — 그 칸(운행 차례와 같은 ids)과 끝난 곳 */
  let st = {};
  try {
    const cs = await orgRef(A, org).collection('carState').doc(carId).get();
    st = JSON.parse(String(((cs.exists && cs.data()) || {}).value || '{}')) || {};
  } catch (e) { return { ok: false, why: 'read', calls: 0 }; }
  /* ★★ 91-I: 최적화·순서 저장 칸(routeLast)이 없거나 선이 없어도(직접 차례·카드 차례 — 91-H 「차례 늘」) 운행 차례 그대로 받는다 ·
     칸 이름은 하루 셈의 「같은 칸 출발 알림 10분」에만 쓴다(`run|구간`) — 전에는 칸이 없으면 noslot 으로 늘 점선이었다 */
  const slot = slotOfRun(st, run.order, leg, day, now) || { key: 'run|' + leg, ids: LV.cleanOrder(run.order), geo: null };
  /* ② 좌표 — 그날 그 차·그 구간 지점(명단 한 번 읽기 · 이름·주소 0) */
  const info = await LV.orgInfo(A, org, now);
  const list = await LV.stopListOf(A, org, carId, leg, info.biz, day, null, info.biz === 'delivery' ? date : '', st.delivDone || {});   /* ★ 92-T: 택배 하루 배송(읽기 추가 0) */
  const pos = {}; list.forEach((x) => { if (LV.geoOk(x.lat, x.lon)) pos[x.id] = x; });
  const remain = slot.ids.filter((id) => !LV.stopDone(st, leg, id, date) && pos[id]);
  if (!remain.length) return { ok: false, why: 'nothing', calls: 0 };
  /* ③ 하루 셈(차량당 10 · 같은 칸 출발 알림 10분) — 넘으면 티맵을 부르지 않는다 */
  const q = await takeQuota(A, org, carId, slot.key, why, now);
  if (!q.ok) return { ok: false, why: q.why, calls: 0 };
  /* ④ 티맵 한 번 — 출발 = 차 위치 · 경유 = 남은 곳(마지막 빼고) · 도착 = 마지막 남은 곳
     ★★ 91-N: 학원·공공 **등원**(pick)이고 업체 주소 좌표가 있으면 도착 = 업체 주소(경유 = 남은 곳 전부 · 티맵 호출 수 같음) →
        「학원(기관) 도착」도 T맵 시간(reta[DEST_ID]) · 하원·물류·택배·좌표 없음은 종전 */
  /* ★★ 91-Q ①: 하원(학원·공공)·물류·택배 — 운행 문서 ret(앱 「🏢 회사로 돌아가기」 켬)이면 도착 = 최종 도착지(없으면 업체 주소) · 같은 칸 이름 DEST_ID · 티맵 호출 수 같음 */
  const pickOrg = leg === 'pick' && (info.biz === 'academy' || info.biz === 'public') && LV.geoOk(info.destLat, info.destLon);
  const coPt = LV.geoOk(info.finalLat, info.finalLon) ? { lat: info.finalLat, lon: info.finalLon } : (LV.geoOk(info.destLat, info.destLon) ? { lat: info.destLat, lon: info.destLon } : null);
  const nearCo = !!coPt && Math.hypot((Number(lat) - coPt.lat) * 111320, (Number(lon) - coPt.lon) * 88000) < 100;   /* 티맵은 출발 = 도착이면 거부(022004) — 차가 회사 100m 안이면 종전 */
  const retCo = !pickOrg && leg !== 'pick' && run.ret === true && !!coPt && !nearCo;
  const toOrg = pickOrg || retCo;
  const last = toOrg ? DEST_ID : remain[remain.length - 1], mids = toOrg ? remain.slice() : remain.slice(0, -1);
  const endPt = pickOrg ? { lat: info.destLat, lon: info.destLon } : retCo ? coPt : pos[last];
  const startTime = tmapStartTime(now);
  let parsed, parsedTot = null;
  try {
    const t = await tmapRouteFetchSafe(key, true, {
      sx: Number(lon), sy: Number(lat), sname: '차량',
      ex: endPt.lon, ey: endPt.lat, ename: '도착',
      vias: mids.map((id, i) => ({ name: '경유' + (i + 1), lat: pos[id].lat, lon: pos[id].lon })),
      veh: run.veh || null   /* ★ 91-J: 운행 문서에 담아 둔 차량 경로 차종(없으면 종전 본문) */
    }, startTime);
    if (t.fellBack) console.log('[REROUTE_VEH_FALLBACK] ' + JSON.stringify({ veh: run.veh || null, first: t.first && t.first.r && t.first.r.status, retryOk: !!(t.r.ok && !t.j.error) }));   /* ★ 91-U: 화물 거절 → 승용 다시 · 키 0 */
    if (!t.r.ok || t.j.error || !t.j.properties) { console.log('[REROUTE_FAIL] tmap ' + t.r.status); return { ok: false, why: 'tmap', n: q.n, calls: t.fellBack ? 2 : 1 }; }
    parsed = tmapParse(t.j, mids.length, startTime); parsedTot = t.j.properties || {};
  } catch (e) { console.log('[REROUTE_FAIL] fetch'); return { ok: false, why: 'tmap', n: q.n, calls: 1 }; }
  const lineOf = {};
  parsed.geo.forEach((g) => { const id = (g.i === -1) ? last : mids[g.i]; if (id) lineOf[id] = g.line; });
  if (!remain.every((id) => lineOf[id])) return { ok: false, why: 'noline', n: q.n, calls: 1 };
  /* ⑤ 운행 문서에만 — 같은 운행일 때만 · 차량 기록(7일 보관 칸)은 0 · 비교용 선도 이 길로 */
  const newGeo = slot.ids.map((id) => lineOf[id] || '');
  const rv = runEtaOf(parsed, mids, last, now), tot = parsedTot || {};
  const rline = remainLine({ ids: slot.ids, geo: newGeo }, st, leg, date);
  let wrote = false;
  try {
    const cref = A.db.collection(LV.COL_CAR).doc(LV.carDocId(org, carId));
    await A.db.runTransaction(async (tx) => {
      const s = await tx.get(cref);
      const c = (s.exists && s.data()) || null;
      if (!c || c.ended || c.runId !== run.runId) return;
      tx.set(cref, Object.assign({}, c, { rgeo: newGeo, rgeoIds: slot.ids, rline: rline, rkey: slot.key, roff: 0, rat: now, rpend: 0,
        ...(toOrg ? { rdest: lineOf[DEST_ID] || null } : {}),   /* ★ 91-N: 마지막 곳 → 업체 주소 구간 선(등원 학원·공공만 · 화면에는 안 그림 · 남은 시간 셈 재료) */
        reta: rv.reta, retaAt: now, rdist: rv.rdist, rsec: rv.rsec, rtot: { t: Number(tot.totalTime) || 0, d: Number(tot.totalDistance) || 0, at: now } }));   /* ★ 90-V2: 실제 도로 시간·거리(운행 문서에만 · 운행이 닫히면 같이 사라짐) */
      wrote = true;
    });
  } catch (e) { return { ok: false, why: 'write', n: q.n, calls: 1 }; }
  if (!wrote) return { ok: false, why: 'ended', n: q.n, calls: 1 };
  return { ok: true, why: why, n: q.n, calls: 1, reta: rv.reta, rdist: rv.rdist };
}
