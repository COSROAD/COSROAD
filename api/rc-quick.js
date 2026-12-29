// ════════════════════════════════════════════════════════════
//  ROADJOB 퀵 — 주소 검색 · 거리 계산
//  티맵 키는 서버에만 둔다 (앱에는 없음)
//  Vercel 환경변수: TMAP_KEY (없으면 COSROAD와 같은 키 사용)
// ═══════════════════════════════════════════════════════════

/* 로드잡 전용 티맵 키. COSROAD 키(브라우저 설정 탭)와는 별개입니다.
   Vercel 환경변수: RC_TMAP_KEY */
const TMAP = (process.env.RC_TMAP_KEY || process.env.TMAP_KEY || '').trim();

/* ★★ v325(78-E): **사용 횟수 제한** 한 벌 (78-B 결함 6) — 이 창구는 로그인도 빈도 제한도
   없이 열려 있어 남이 마구 부르면 **사장님 티맵 사용량이 깎인다**(v267 이 로그인 없는 진단
   창구를 지운 것과 **같은 꼴**). 숫자·까닭은 `lib/rate-limit.js` 에 모아 두었다.
   ★ **CORS `'*'` 는 그대로 둔다** — 바로 아래 쪽지대로 카톡 인앱 브라우저 때문이다. */
import { rlGuard, rlDb } from '../lib/rate-limit.js';
import { cargoRouteGate } from '../lib/cargo-free.js';   /* ★★ 97-B: 개인화물 무료 기간 경로 셈 하루 한도(토큰 있을 때만 · 로드잡·다른 업종 그대로) */
import { tmapStartTime, tmapRouteFetchSafe, tmapParse, tmapSize } from '../lib/tmap-route.js';   /* ★ 91-U: 화물 거절 → 승용 한 번 다시(한 벌) */
import { vehBody } from '../lib/route-veh.js';   /* ★ 91-S 정정3: 거절 기록에 실제로 보낸 차종 칸(searchOption·carType 등)을 남기려고 — 계산만 · 보내는 본문은 tmapRouteFetch 그대로 */   /* ★ 90-O: 최적화·다중 경유지 한 벌(보내기·읽기 · 90-L 도로 선 포함) — 위치 서버 다시 받기와 같이 쓴다 */

/* ★ 97-B: 토큰 확인은 firebase-admin 을 **필요할 때만** 부른다(lib/rate-limit.js rlDb 와 같은 앱) */
async function routeGateDeps() {
  const db = await rlDb();
  if (!db) return null;
  try {
    const { getAuth } = await import('firebase-admin/auth');
    const auth = getAuth();
    return { db: db, verify: async (tok) => { const t = await auth.verifyIdToken(tok); return { uid: t.uid, anonymous: !!(t.firebase && t.firebase.sign_in_provider === 'anonymous') }; } };
  } catch (e) { return null; }
}

export default async function handler(req, res) {
  /* 카카오톡 인앱 브라우저는 origin을 다르게 보내 허용목록 방식이 CORS로 막힌다.
     쿠키·인증을 안 쓰는 공개 API라 전체 허용(*)이 안전하다. */
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');   /* ★ 97-B: 개인화물 앱이 경로 셈에 토큰을 싣는다 */
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, message: 'POST만 허용' });

  const { action } = req.body || {};

  if (!TMAP) {
    return res.status(500).json({ ok: false, message: '서버에 티맵 키(RC_TMAP_KEY)가 없습니다.' });
  }

  /* ★ 키를 쓰기 **전에** 센다 — 넘으면 티맵을 부르지 않는다(사용량이 깎이지 않게) */
  const rl = await rlGuard(req, 'rc-quick');
  if (rl) return res.status(rl.code).json({ ok: false, message: rl.message });

  try {
    /* 좌표는 소수점 6자리로 정리해 보냄 (공식 샘플 형식, 구식 검증기 대비) */
    const c6 = function (x) { return Number(x).toFixed(6); };

    /* ── 주소 검색 ── */
    if (action === 'search') {
      const { keyword } = req.body;
      if (!keyword || String(keyword).trim().length < 2) {
        return res.status(400).json({ ok: false, message: '두 글자 이상 입력해 주세요.' });
      }
      /* 키는 주소에 붙이지 않고 헤더로 — 티맵 문서 방식.
         주소에 붙이면 로그·중계서버에 키가 남을 수 있습니다. */
      const url = 'https://apis.openapi.sk.com/tmap/pois?version=1'
        + '&searchKeyword=' + encodeURIComponent(keyword)
        + '&resCoordType=WGS84GEO&reqCoordType=WGS84GEO&count=8';
      const r = await fetch(url, { headers: { appKey: TMAP } });
      const j = await r.json();
      const list = (((j.searchPoiInfo || {}).pois || {}).poi || []).map(function (p) {
        const road = [p.upperAddrName, p.middleAddrName, p.roadName, p.firstBuildNo].filter(Boolean).join(' ');
        return {
          name: p.name,
          addr: road || [p.upperAddrName, p.middleAddrName, p.lowerAddrName].filter(Boolean).join(' '),
          lat: Number(p.frontLat || p.noorLat),
          lon: Number(p.frontLon || p.noorLon)
        };
      }).filter(function (x) { return x.lat && x.lon; });
      return res.status(200).json({ ok: true, list });
    }

    /* ── 거리 계산 ── */
    if (action === 'route') {
      const { sx, sy, ex, ey } = req.body;
      if (!sx || !sy || !ex || !ey) return res.status(400).json({ ok: false, message: '좌표 누락' });

      const r = await fetch('https://apis.openapi.sk.com/tmap/routes?version=1&format=json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', appKey: TMAP },
        body: JSON.stringify({
          startX: c6(sx), startY: c6(sy),
          endX: c6(ex), endY: c6(ey),
          reqCoordType: 'WGS84GEO', resCoordType: 'WGS84GEO',
          searchOption: '0'
        })
      });
      const j = await r.json();
      const f = (j.features && j.features[0] && j.features[0].properties) || null;
      if (!f) return res.status(200).json({ ok: false, message: '경로를 찾지 못했습니다.' });

      return res.status(200).json({
        ok: true,
        distanceM: f.totalDistance || 0,   // 미터
        timeSec: f.totalTime || 0          // 초
      });
    }

    /* ── 경로 순서 최적화 (COSROAD 운행) ──
       공식 상품 주소는 routeOptimization10/20/30/100 (경유지 수별 상품·단가가 다름).
       옛 주소(optimized-order)는 현재 상품에 없어 항상 거절되므로 교체함 (2026-07-22).
       경유지 수에 맞는 가장 싼 상품을 자동 선택: ≤10→10(44원) ≤20→20(55원) ≤30→30(66원) ≤100→100(77원) */
    /* ★★ 90-I(v371 · 사장님 12-09 「경유지 순서를 직접 정하기」): **`sequential`** — 순서를 **바꾸지 않고** 그대로 가는 길의 도착 예정.
       공식 문서(tmapapi.tmapmobility.com 「다중 경유지 안내 30」 · 2026-12-09 크롬으로 읽음 · 진짜 호출 0):
         Resource URI https://apis.openapi.sk.com/tmap/routes/routeSequential30?version={version} · REST / Post Method
         요청 = 최적화와 같은 칸(startX·startY·startTime(YYYYMMDDHHMM)·endX·endY·viaPoints[viaPointId·viaPointName·viaX·viaY·viaTime]…)
         「경유지는 최대 30개까지」(100·200 상품 따로) · 응답 Point properties = index·viaPointId·arriveTime(YYYYMMDDHH24MISS)
         ·deliveryTime·waitTime·pointType(S·B1…·E) — **최적화와 같은 꼴**이라 아래 읽는 코드를 그대로 쓴다.
         경유지 최적화 안내 FAQ: 「본 API는 경유지 입력 순서와 관계없이 각 배송지에 대한 최적화된 경로를 찾아줍니다」(= 다중 경유지 안내는 입력 순서).
       요금(openapi.sk.com API 사용 요금 · Free/Premium): 다중 경유지 30 「100건 / 일 · 22원 / 건」 · 100 「50건 / 일 · 33원」 · 200 「20건 / 일 · 44원」
         (최적화 10 「50건 / 일 · 44원」) · 같은 TMAP 상품 묶음(경로) — 키·허용 출처·횟수 제한 그대로 · 새 env 0.
       ★ 응답 꼴은 `optimize` 와 같다(order 는 보낸 차례 그대로 0,1,2…) · `optimize` 응답 바이트는 그대로다. */
    if (action === 'optimize' || action === 'sequential') {
      const seq = (action === 'sequential');
      const cfMsg = String((req.headers && req.headers.authorization) || '').startsWith('Bearer ') ? await cargoRouteGate(req, await routeGateDeps()) : null;   /* ★ 97-B: 넘으면 티맵을 부르지 않는다 */
      if (cfMsg) return res.status(429).json({ ok: false, message: cfMsg, why: 'cargo_free_limit' });
      const { sx, sy, sname, ex, ey, ename, vias } = req.body;
      if (!sx || !sy || !ex || !ey || !Array.isArray(vias)) {
        return res.status(400).json({ ok: false, message: '좌표 또는 경유지 누락' });
      }
      /* 티맵은 출발지와 도착지가 같으면 거부합니다 (022004) */
      if (String(sx) === String(ex) && String(sy) === String(ey)) {
        return res.status(400).json({ ok: false, message: '출발지와 도착지가 같습니다.' });
      }
      if (vias.length > (seq ? 200 : 100)) {
        return res.status(400).json({ ok: false, message: '경유지는 ' + (seq ? 200 : 100) + '곳까지 가능합니다 (현재 ' + vias.length + '곳).' });
      }

      /* 좌표 빠진 지점 잡기 — 값이 비면 티맵이 9401(필수 파라메터 없음)을 내고,
         T맵 앱은 빈 좌표 지점들을 「중복」(022004)으로 거부한다.
         어느 지점이 문제인지 이름을 콕 집어 알려준다. */
      const numOk = function (x) {
        return x !== undefined && x !== null && String(x).trim() !== '' && isFinite(Number(x));
      };
      const 좌표없는지점 = [];
      if (!numOk(sx) || !numOk(sy)) 좌표없는지점.push(sname || '출발지');
      if (!numOk(ex) || !numOk(ey)) 좌표없는지점.push(ename || '도착지');
      vias.forEach(function (v) {
        if (!numOk(v.lon) || !numOk(v.lat)) 좌표없는지점.push(v.name || '(이름 없는 지점)');
      });
      if (좌표없는지점.length) {
        console.error('최적화 불가 — 좌표 없는 지점:', 좌표없는지점.join(', '));
        return res.status(200).json({
          ok: false,
          message: '좌표가 등록되지 않은 지점이 있습니다: ' + 좌표없는지점.join(', ')
            + ' — 해당 지점의 주소를 「주소 검색」으로 다시 등록해 주세요.'
        });
      }
      /* ★ 90-O: 보내기·읽기는 `lib/tmap-route.js` 한 벌(상품 크기·startTime·본문·Point·도착 예정·LineString) — 응답 바이트 그대로 */
      const startTime = tmapStartTime(Date.now());
      const { r, raw, j, fellBack, first } = await tmapRouteFetchSafe(TMAP, seq, { sx: sx, sy: sy, sname: sname, ex: ex, ey: ey, ename: ename, vias: vias, veh: req.body.veh }, startTime);
      /* ★ 91-U: 화물 거절로 승용 다시 셈이 일어났으면 첫 거절을 남긴다(원인 칸 찾기 · 키 0) */
      if (fellBack && first) {
        try {
          console.error('[TMAP_REJECT] ' + JSON.stringify({ action: action, sname: String(sname || ''), ename: String(ename || ''), veh: req.body.veh === undefined ? null : req.body.veh,
            nVias: vias.length, sent: vehBody(req.body.veh), product: (seq ? 'routeSequential' : 'routeOptimization') + tmapSize(seq, vias.length), startTime: startTime,
            code: (first.j && first.j.error && (first.j.error.code || first.j.error.id)) || '', status: first.r.status, retried: 'car', retryOk: !!(r.ok && !j.error) }).slice(0, 640));
        } catch (e) {}
      }   /* ★ 91-J: 차량 경로 차종(없으면 종전 본문 · 로드잡은 안 보냄) */
      if (!r.ok || j.error) {
        /* 거절 사유 전문을 서버 기록에 남긴다 — 지점 이름·좌표는 개인정보가 아님 */
        console.error('최적화 T맵 거절 (' + r.status + '):', raw.replace(/\s+/g, ' ').slice(0, 400));
        console.error('보낸 요청 요약:', JSON.stringify({ sx: sx, sy: sy, ex: ex, ey: ey,
          vias: vias.map(function (v) { return { name: v.name, lat: v.lat, lon: v.lon }; }) }).slice(0, 500));
        /* ★ 91-S 정정3(운영 1100 원인 찾기): 같은 거절에 무엇을 보냈는지 더 남긴다 — action·이름·앱이 보낸 veh·경유 수·**티맵에 실제로 간 차종 칸**·상품·startTime · 키 값 0 */
        try {
          console.error('[TMAP_REJECT] ' + JSON.stringify({ action: action, sname: String(sname || ''), ename: String(ename || ''), veh: req.body.veh === undefined ? null : req.body.veh,
            nVias: vias.length, sent: vehBody(fellBack ? { k: 'car' } : req.body.veh), product: (seq ? 'routeSequential' : 'routeOptimization') + tmapSize(seq, vias.length), startTime: startTime,
            code: (j.error && (j.error.code || j.error.id)) || '', status: r.status, retried: fellBack ? 'car' : '' }).slice(0, 640));
        } catch (e) {}
        return res.status(200).json({
          ok: false,
          message: 'T맵 오류 (' + r.status + ') ' + ((j.error && (j.error.id || j.error.code)) || ''),
          상세: j.error || raw.slice(0, 200)
        });
      }
      const p = j.properties;
      if (!p) return res.status(200).json({ ok: false, message: '경로를 찾지 못했습니다.' });
      const { order, stops, endSec, geo } = tmapParse(j, vias.length, startTime);
      const body = {
        ok: true,
        order: order,                           // 경유지 최적 순서 (원래 배열 번호)
        timeSec: Number(p.totalTime) || 0,
        distanceM: Number(p.totalDistance) || 0,
        stops: stops,                           // ★ 77-C 더함: 경유지별 출발부터 주행 초(방문 순서)
        endSec: endSec                          // ★ 77-C 더함: 도착지까지 주행 초(없으면 null)
      };
      if (geo.length) body.geo = geo;           // ★ 90-L 더함: 구간별 도로 선(없으면 칸 0 — 로드잡이 받는 칸 그대로)
      if (fellBack) body.vehFallback = 'car';   // ★ 91-U 더함: 화물 거절 → 승용으로 다시 셈한 답(앱 「(승용 기준 셈)」 · 그 밖엔 칸 0 — 바이트 그대로)
      return res.status(200).json(body);
    }

    /* ── 좌표 -> 주소 (내 위치) ── */
    if (action === 'reverse') {
      const { lat, lon } = req.body;
      if (!lat || !lon) return res.status(400).json({ ok: false, message: '좌표 누락' });

      const url = 'https://apis.openapi.sk.com/tmap/geo/reversegeocoding?version=1'
        + '&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lon)
        + '&coordType=WGS84GEO&addressType=A10';
      const r = await fetch(url, { headers: { appKey: TMAP } });
      const j = await r.json();
      const a = (j.addressInfo) || null;
      if (!a) return res.status(200).json({ ok: false, message: '주소를 찾지 못했습니다.' });

      const road = a.fullAddress ? String(a.fullAddress).split(',')[0] : '';
      const name = a.buildingName || road || '내 위치';
      return res.status(200).json({
        ok: true,
        name: name,
        addr: road || a.fullAddress || '',
        lat: Number(lat), lon: Number(lon)
      });
    }

    return res.status(400).json({ ok: false, message: '알 수 없는 요청' });
  } catch (e) {
    console.error('rc-quick 오류:', e);
    return res.status(500).json({ ok: false, message: '서버 오류: ' + (e && e.message ? e.message : String(e)) });
  }
}
