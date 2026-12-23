// COSROAD — 티맵 「경유지 순서 최적화」·「다중 경유지 안내」 한 벌 (90-O)
// ★ `api/rc-quick.js`(optimize·sequential)와 `lib/live-core.js`(90-O 도로 선 다시 받기)가 **같은 코드**로 부른다 —
//   보내는 꼴·읽는 꼴을 두 벌로 두면 한쪽만 고쳐져 선·도착 예정이 어긋난다(교훈 ㉒).
// ★ `api/` 밖에 둔다 — Vercel 공식: `api/` 안의 파일은 그 자체가 함수 주소로 열린다.
// ★ 키는 부르는 쪽이 넘긴다(Vercel 환경변수 RC_TMAP_KEY — 새 env 0) · 키는 머리말(appKey)로만 · 기록에 0.
// 근거(공식 문서 — 90-I·90-L 에 크롬으로 읽음): Resource URI https://apis.openapi.sk.com/tmap/routes/routeOptimization{10|20|30|100}
//   · routeSequential{30|100|200} ?version=1 · POST · 요청 startX·startY·startTime(YYYYMMDDHHMM)·endX·endY·viaPoints[viaPointId·viaPointName·viaX·viaY·viaTime]
//   · 응답 features = Point(index·viaPointId·arriveTime·deliveryTime·waitTime·pointType S·B1…·E) + 그 지점으로 들어가는 LineString.

import { lineEncode, lineCap, LINE_MAX_PTS, LINE_TOL_M } from './live-core.js';
import { vehBody } from './route-veh.js';

/* 좌표는 소수점 6자리로 정리해 보냄 (공식 샘플 형식, 구식 검증기 대비) */
const c6 = function (x) { return Number(x).toFixed(6); };

/** 상품 크기 — 경유지 수에 맞는 가장 싼 상품 */
export function tmapSize(seq, n) {
  return seq ? (n <= 30 ? '30' : n <= 100 ? '100' : '200')
             : (n <= 10 ? '10' : n <= 20 ? '20' : n <= 30 ? '30' : '100');
}

/** startTime: 한국시간 yyyyMMddHHmm (필수 입력) */
export function tmapStartTime(nowMs) {
  const kst = new Date(((nowMs == null) ? Date.now() : nowMs) + 9 * 3600 * 1000);
  const p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  return '' + kst.getUTCFullYear() + p2(kst.getUTCMonth() + 1) + p2(kst.getUTCDate())
       + p2(kst.getUTCHours()) + p2(kst.getUTCMinutes());
}

/* ★★ 92-C 가리기(임시 · 사장님 12-23 17:32 「1톤으로 안 되는 이유를 찾아봐요」) — 다음 회차에서 되는 꼴 하나로 `vehBody` 를 고치고 이 사다리는 걷어 낸다.
   두 문서 판이 다르다(12-23 크롬으로 읽음 · 결과_92C 1절):
   · tmapapi.tmapmobility.com 「다중 경유지 안내 30」·「경유지 순서 최적화 10」 — searchOption 0~3 + **17: 교통최적+화물차** · truck 여섯 칸 **Number**
   · tmap-skopenapi.readme.io 「다중 경유지 안내 30」(「Updated about 4 years ago」) — searchOption **0~3 만** · truck 여섯 칸 **string**(견본 본문도 "1"·"250" …)
   운영 거절: 12-22 06:20 400/1100 「지정된 데이터 양식이 틀립니다」 · 12-23 00:28 500/1005 — 지금 꼴 = so "17" · truck 숫자.
   → 화물 요청이 T맵 오류 응답일 때만 아래 꼴을 차례로 한 번씩(되면 멈춤) → 그래도 안 되면 종전 승용(91-U).
   · 차례 3(carType 화물 값)은 **뺐다** — 문서의 화물 carType 은 4 대형화물차 · 5 특수화물차뿐이라 1톤 값의 근거가 없다. */
export const TRUCK_LADDER = [
  { n: 1, so: '17', str: true },   /* ⓐ 양식 — truck 여섯 칸 문자열 */
  { n: 2, so: '0',  str: true }    /* ⓑ 17 을 안 받음 — 화물 칸은 받음 */
];
/* 시간: api 함수 상한 15초(vercel.json maxDuration) · 티맵 한 번에 따로 둔 제한 없음(종전) → 사다리 차례를 더 보내기 전에
   첫 요청부터 9초가 지났으면 남은 화물 꼴은 건너뛰고 바로 승용(그 한 번은 늘 보낸다 · 종전 안전 장치) */
export const LADDER_BUDGET_MS = 9000;
/* 본문 차종 칸 — form 없으면 vehBody 그대로(바이트 같음) · form 이면 같은 칸 차례 그대로 값만 바꿈 */
export function vehForm(veh, form) {
  const b = vehBody(veh);
  if (!form) return b;
  if (form.so != null) b.searchOption = String(form.so);
  if (form.str) for (const k of ['truckType', 'truckWidth', 'truckHeight', 'truckWeight', 'truckTotalWeight', 'truckLength']) if (k in b) b[k] = String(b[k]);
  return b;
}

/** 티맵에 한 번 묻는다 — { r, raw, j } (r = fetch 응답) · 던지면 부르는 쪽이 받는다 */
export async function tmapRouteFetch(key, seq, q, startTime) {
  const vias = q.vias;
  const size = tmapSize(seq, vias.length);
  /* 티맵 규칙: 이름(startName·endName·viaPointName)은 URL 인코딩해서 보내야 함.
     인코딩 없이 한글을 보내면 400 이 남. */
  /* 공식 샘플과 동일한 본문 구성 — 빈 값이라도 키가 다 있어야 함 (9401 방지) */
  const r = await fetch('https://apis.openapi.sk.com/tmap/routes/' + (seq ? 'routeSequential' : 'routeOptimization') + size + '?version=1', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', appKey: key },
    body: JSON.stringify({
      reqCoordType: 'WGS84GEO', resCoordType: 'WGS84GEO',
      startName: encodeURIComponent(q.sname || '출발'), startX: c6(q.sx), startY: c6(q.sy),
      startTime: startTime,
      endName: encodeURIComponent(q.ename || '도착'), endX: c6(q.ex), endY: c6(q.ey),
      endPoiId: '',
      ...(q.form ? vehForm(q.veh, q.form) : vehBody(q.veh)),   /* ★ 92-C: 사다리 꼴(form)일 때만 값이 다름 · ★ 91-J: 차량 「경로 차종」 — 없으면 종전 그대로 searchOption '0' · carType '4'(바이트 같음 · 로드잡 공용) · 화물이면 17 + truck 여섯 */
      viaPoints: vias.map(function (v, i) {
        /* 공식 샘플은 viaPointId 가 1부터 — 0은 구식 검증기가 「값 없음」으로 볼 수 있어 1부터 매김 */
        return { viaPointId: String(i + 1), viaPointName: encodeURIComponent(v.name || ('경유' + (i + 1))),
                 viaDetailAddress: '',
                 viaX: c6(v.lon), viaY: c6(v.lat),
                 viaPoiId: '', viaTime: 600,
                 wishStartTime: '', wishEndTime: '' };
      })
    })
  });
  const raw = await r.text();
  let j = {};
  try { j = JSON.parse(raw); } catch (e) {}
  return { r: r, raw: raw, j: j };
}

/** ★★ 91-U(운영 · 사장님 12-22 15:25): 「경로 차종」이 화물(1톤·2.5톤·5톤)일 때 다중 경유 셈이 티맵 1100 으로 거절됐다(12-22 06:20 [TMAP_REJECT] ·
    보낸 칸은 공식 규격(다중 경유지 30·최적화 10 문서 — searchOption 17 · truckType 1 · 제원 다섯 범위 안)과 맞아 어느 칸인지는 규격으로 안 가려짐) →
    **안전 장치**: 화물로 보낸 요청이 4xx 로 거절되면 **승용 꼴({k:'car'})로 한 번만** 다시 보낸다 · { r, raw, j, fellBack, first }(first = 첫 거절) ·
    화물이 아니면(승용·승합·로드잡 veh 없음) 한 번만 부르고 그대로 돌려준다(바이트 · 부르는 수 같음) · 망 오류·시간 초과(던짐)는 다시 안 보냄
    ★★ 92-A(운영 12-23 00:28 UTC [TMAP_REJECT] · 화물 t1 · 경유 5 → 500 / 1005 「시스템오류」): 91-U 는 4xx 만 다시 보내 500 이면 화물 셈이 그대로 실패했다 →
    **T맵 오류 응답이면(4xx · 5xx · 본문 error) 모두** 승용으로 한 번 다시 · 승용·veh 없음의 5xx 는 종전대로 한 번만 */
export async function tmapRouteFetchSafe(key, seq, q, startTime) {
  const t0 = Date.now();
  const a = await tmapRouteFetch(key, seq, q, startTime);
  const isRej = (x) => (Number(x.r && x.r.status) || 0) >= 400 || !!(x.j && x.j.error);
  const rej = isRej(a);
  if (!rej || !vehBody(q.veh).truckType) return Object.assign(a, { fellBack: false, first: null, used: null, tries: null });
  /* ★ 92-C 가리기 사다리(임시) — 차례마다 한 번 · 되면 그 답 · 기록 한 줄([TMAP_TRUCK_TRY] · 키·이름·좌표 0) */
  const codeOf = (x) => String((x.j && x.j.error && (x.j.error.code || x.j.error.id)) || '');
  const tries = [{ n: 0, st: Number(a.r && a.r.status) || 0, code: codeOf(a) }];
  const vk = String((q.veh && q.veh.k) || '');
  const product = (seq ? 'routeSequential' : 'routeOptimization') + tmapSize(seq, (q.vias || []).length);
  const logTry = (used) => { try { console.log('[TMAP_TRUCK_TRY] veh=' + vk + ' nVias=' + (q.vias || []).length + ' product=' + product + ' tries=' + JSON.stringify(tries) + ' used=' + JSON.stringify(used) + ' ms=' + (Date.now() - t0)); } catch (e) {} };
  for (const f of TRUCK_LADDER) {
    if (Date.now() - t0 > LADDER_BUDGET_MS) { tries.push({ n: f.n, skip: 'time' }); continue; }
    let x;
    try { x = await tmapRouteFetch(key, seq, Object.assign({}, q, { form: f }), startTime); }
    catch (e) { tries.push({ n: f.n, st: 0, code: 'net' }); continue; }
    tries.push({ n: f.n, st: Number(x.r && x.r.status) || 0, code: codeOf(x) });
    if (!isRej(x)) { logTry(f.n); return Object.assign(x, { fellBack: false, first: a, used: f.n, tries: tries }); }
  }
  const b = await tmapRouteFetch(key, seq, Object.assign({}, q, { veh: { k: 'car' } }), startTime);
  tries.push({ n: 'car', st: Number(b.r && b.r.status) || 0, code: codeOf(b) });
  logTry('car');
  return Object.assign(b, { fellBack: true, first: a, used: 'car', tries: tries });
}

/** 응답 읽기 — { order, stops, endSec, geo } (nVias = 보낸 경유지 수 · startTime = 보낸 출발 시각) */
export function tmapParse(j, nVias, startTime) {
  /* 방문 순서 복원: 응답의 Point 지점들(features)을 index순으로 정렬해
     우리가 보낸 viaPointId(=원래 배열 번호)만 뽑는다. 출발·도착 지점은 숫자 id가 아니라 걸러짐. */
  const points = (j.features || []).filter(function (f) {
    return f && f.geometry && f.geometry.type === 'Point' && f.properties;
  });
  points.sort(function (a, b) { return Number(a.properties.index || 0) - Number(b.properties.index || 0); });
  const order = [];
  points.forEach(function (f) {
    const id = String(f.properties.viaPointId === undefined ? '' : f.properties.viaPointId);
    if (/^[0-9]+$/.test(id)) {
      const n = Number(id) - 1;   /* viaPointId 는 1부터 매겼으므로 */
      if (n >= 0 && n < nVias && order.indexOf(n) === -1) order.push(n);
    }
  });

  /* ★ 77-C: **지점별 도착 예정** — Point arriveTime(YYYYMMDDHH24MISS) − 출발 시각 = 그 지점까지 걸리는 초 ·
     그 사이 **앞 지점 머문 시간**(우리가 보낸 viaTime 600초가 deliveryTime 으로 돌아온다)은 **뺀다** — 앱이 자기 「승하차 1분」을 더한다.
     stops: [{ i: 원래 경유지 번호, sec }] (방문 순서대로) · endSec: 도착지까지 · 시각을 못 읽으면 그 지점은 넣지 않는다. */
  const ymd14 = function (s) {
    const x = String(s || '');
    if (!/^\d{14}$/.test(x)) return null;
    return Date.UTC(+x.slice(0, 4), +x.slice(4, 6) - 1, +x.slice(6, 8), +x.slice(8, 10), +x.slice(10, 12), +x.slice(12, 14));
  };
  const t0 = ymd14(startTime + '00');
  const stops = [];
  let endSec = null, stayed = 0;
  if (t0 !== null) {
    points.forEach(function (f) {
      const q = f.properties;
      const at = ymd14(q.arriveTime);
      if (at === null) return;
      const sec = Math.max(0, Math.round((at - t0) / 1000) - stayed);
      const pt = String(q.pointType || '');
      const id = String(q.viaPointId === undefined ? '' : q.viaPointId);
      if (/^B/.test(pt) && /^[0-9]+$/.test(id)) {
        const n = Number(id) - 1;
        if (n >= 0 && n < nVias && !stops.some(function (s) { return s.i === n; })) stops.push({ i: n, sec: sec });
        stayed += (Number(q.deliveryTime) || 0) + (Number(q.waitTime) || 0);
      } else if (pt === 'E') {
        endSec = sec;
      }
    });
  }

  /* ★★ 90-L: **도로 선(LineString)** — Point 마다 뒤에 같은 index·viaPointId·pointType 의 LineString = **그 지점으로 들어가는 선**
     (B1 = 출발→1번째 … E = 도착지로). 구간별로 모아(같은 지점 여러 줄이면 잇는다) 함께 줄이고(전체 1,500점 이하) polyline 6자리.
     geo: [{ i: 원래 경유지 번호 · 도착지는 -1, line }] (방문 순서) · LineString 이 없으면 빈 목록. */
  const segMap = {}, segOrd = [], segM = {};
  (j.features || []).forEach(function (f) {
    if (!f || !f.geometry || f.geometry.type !== 'LineString' || !f.properties || !Array.isArray(f.geometry.coordinates)) return;
    const q = f.properties, pt = String(q.pointType || ''), id = String(q.viaPointId === undefined ? '' : q.viaPointId);
    let key = null;
    if (pt === 'E') key = -1;
    else if (/^B/.test(pt) && /^[0-9]+$/.test(id)) { const n = Number(id) - 1; if (n >= 0 && n < nVias) key = n; }
    if (key === null) return;
    const pts = f.geometry.coordinates.filter(function (c) { return Array.isArray(c) && isFinite(c[0]) && isFinite(c[1]); })
      .map(function (c) { return [Number(c[1]), Number(c[0])]; });
    if (!pts.length) return;
    if (!segMap[key]) { segMap[key] = []; segOrd.push({ key: key, idx: Number(q.index || 0) }); }
    segMap[key] = segMap[key].concat(pts);
    segM[key] = (segM[key] || 0) + (Number(q.distance) || 0);   /* ★ 90-V2: 구간 도로 거리(m · LineString properties.distance) */
  });
  segOrd.sort(function (a, b) { return a.idx - b.idx; });
  const capped = lineCap(segOrd.map(function (x) { return segMap[x.key]; }), LINE_MAX_PTS, LINE_TOL_M);
  const geo = segOrd.map(function (x, n) { return { i: x.key, line: lineEncode(capped[n]) }; }).filter(function (g) { return g.line; });
  /* ★ 90-V2: dist = [{ i, m }] 구간별 도로 거리(방문 순서 · 도착지 -1) — rc-quick 응답에는 안 넣는다(받는 칸 그대로) */
  const dist = segOrd.map(function (x) { return { i: x.key, m: Math.round(segM[x.key] || 0) }; });
  return { order: order, stops: stops, endSec: endSec, geo: geo, dist: dist };
}
