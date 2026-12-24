// COSROAD — 차량 「경로 차종」 → 티맵 경로 값 한 벌 (91-J · 사장님 12-18 14:01 「권고대로」)
// ★ 근거: T맵 공식 문서 「다중 경유지 안내 30」(tmapapi.tmapmobility.com · 12-18 크롬으로 읽음 — 결과_91I 4절):
//   searchOption 0 = 교통최적+추천(기본값) · 17 = 교통최적+화물차(「화물차 제원정보 입력시 해당 화물차용 경로탐색으로 제공」)
//   carType = 「톨게이트 요금에 대한 차종」 1 승용차 · 2 중형승합차 · 3 대형승합차 · 4 대형화물차 · 5 특수화물차
//   truckType 1 화물자동차 · truckWidth 폭 cm 100~300 · truckHeight 높이 cm 100~600 · truckWeight 적재중량 kg 500~40000
//   · truckTotalWeight 총중량 kg 500~40000 · truckLength 길이 cm 200~4000 (truckType 을 넣으면 다섯 다 필수)
// ★★ 91-N(사장님 12-18 18:16 「권고대로」): 코스로드 차량은 값이 없어도 `{k:'car'}`(승용 · carType 1)를 보낸다 — 화면·운행 서버 둘 다 ·
//   본문에 veh 가 아예 없을 때(로드잡 · 옛 화면)만 종전 0·4 · 5톤은 carType 3(대형) · 2.5톤·5톤 총중량은 추정값 + 등록증 안내 그대로.
// ★ 고른 값이 없으면(빈 값·모르는 값) `null` → 보내는 본문이 **종전 바이트 그대로**(searchOption '0' · carType '4') —
//   api/rc-quick.js 는 로드잡과 공용이고 로드잡은 이 칸을 안 보낸다(바뀜 0) · 코스로드 옛 차량도 바뀜 0.
// ★ 표준 제원(트럭 다섯 칸) — 현대 공식 제원표(결과_91J 근거 표): 1톤 = 포터II 초장축 일반캡 · 2.5톤 = 마이티 2.5톤 카고 장축(저상) ·
//   5톤 = 파비스 4X2 5.5톤 카고 장축(치수만 · 적재는 5톤) · 총중량은 제원표에 없어 1톤은 공차 1,690 + 적재 1,000 + 3명×65kg = 2,885 ·
//   2.5톤·5톤은 **추정값**(등록증 「차량총중량」으로 고쳐 넣기) · 차량 관리에서 고칠 수 있다.

export const TRUCK_RANGE = {          /* T맵 문서 허용 범위 — 벗어나면 화면이 막고, 서버는 그 차종 표준값으로 바꾼다 */
  w: [100, 300], h: [100, 600], load: [500, 40000], total: [500, 40000], len: [200, 4000]
};

/* 고르기 다섯(빈 값 = 승용 기본 · 종전 본문) — so = searchOption · ct = carType(통행료 분류) · truck = 표준 제원(cm·kg) */
export const ROUTE_VEH = {
  car:  { label: '승용',            so: '0',  ct: '1' },   /* ★ 91-N: 코스로드 차량 기본(고른 값 없음) — 앱·운행 서버가 {k:'car'} 를 보낸다 · 로드잡은 안 보내 종전 4 그대로 */
  van:  { label: '승합(12~15인승)', so: '0',  ct: '1' },
  t1:   { label: '1톤 화물',   so: '17', ct: '1', truck: { w: 174, h: 197, load: 1000, total: 2885, len: 518 } },
  t25:  { label: '2.5톤 화물', so: '17', ct: '2', truck: { w: 208, h: 235, load: 2500, total: 6000, len: 621 } },
  t5:   { label: '5톤 화물',   so: '17', ct: '3',   /* ★ 91-N: 대형(2축 대형화물 · 통행료 3종) */ truck: { w: 240, h: 287, load: 5000, total: 11500, len: 780 } }
};

const inRange = (v, r) => isFinite(Number(v)) && Number(v) >= r[0] && Number(v) <= r[1];

/** 차량 칸(cars[].routeVeh) → 깨끗한 값 { k, w, h, load, total, len } 또는 null(승용 기본)
    · 트럭 다섯 칸은 범위 안이면 그 값 · 아니면 그 차종 표준값 */
export function vehClean(v) {
  if (!v || typeof v !== 'object') return null;
  const k = String(v.k || '');
  const d = ROUTE_VEH[k];
  if (!d) return null;
  const o = { k: k };
  if (d.truck) for (const f of Object.keys(TRUCK_RANGE)) o[f] = inRange(v[f], TRUCK_RANGE[f]) ? Math.round(Number(v[f])) : d.truck[f];
  return o;
}

/** 티맵 본문에 넣을 칸(순서 그대로) — 값 없음 = 종전 두 칸 · 승합 = 두 칸 · 화물 = 두 칸 + truck 여섯 */
export function vehBody(v) {
  const c = vehClean(v);
  if (!c) return { searchOption: '0', carType: '4' };
  const d = ROUTE_VEH[c.k];
  const b = { searchOption: d.so, carType: d.ct };
  /* ★★ 92-D: truck 여섯 칸은 **문자열**로 — 운영 12-24 00:18:01·00:18:28 UTC 92-C 가리기 기록 veh=t1 · 경유 5 · routeSequential30 두 번 모두
     숫자(꼴 0) = 400/1100 「지정된 데이터 양식이 틀립니다」 → 문자열(꼴 1 · so "17" 그대로) = 200 · 사장님 화면 「(승용 기준 셈)」 없이 여섯 곳 예정.
     문서 한 판(tmapapi.tmapmobility.com)은 Number 라 적었지만 운영은 문자열만 받는다(tmap-skopenapi.readme.io 판·견본 본문은 string) · searchOption "17" 은 맞다.
     칸 차례·carType 은 그대로 · 1톤·2.5톤·5톤 모두. */
  if (d.truck) Object.assign(b, { truckType: '1', truckWidth: String(c.w), truckHeight: String(c.h), truckWeight: String(c.load), truckTotalWeight: String(c.total), truckLength: String(c.len) });
  return b;
}
