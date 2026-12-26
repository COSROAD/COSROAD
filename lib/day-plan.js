/* ══ 요일별 설정 한 벌 — **서버 쪽** (v328 · 코스로드79-E) ═══════════════════════
   왜 — 79-B(v325)가 앱에 만든 한 벌(`byDayUsable`·`byDayOf`·`dayCourseOf`·`dayCarOf`
   ·`dayPlace`·`dayCarsAll`·`isDayDiffDrop`)을 **서버도 같은 뜻으로** 보아야 한다.
   서버가 보는 곳 셋:
     ① `lib/send-guard.js orgPhones` — 기사가 보낼 수 있는 번호 범위(**모든 요일 합집합**)
     ② `api/driver-auth.js` — 하차 완료를 **오늘 탄 차** 문서에서 찾기(79-C 와 같은 문서)
     ③ `api/send-alimtalk.js` — 하차 알림을 건너뛸지(`dropNeedsNotify`)
   ★★ **이름·뜻을 앱과 같게 둔다** — `tests/dayplan79e.js` 가 **앱 함수와 이 함수를 같은 자료로
     돌려 결과를 맞댄다**. 한쪽만 고치면 그 묶음이 깨진다(v273 `dropCarOf`↔`orgPhones` 짝과 같은 태도).
   ★ **모든 칸은 「비면 기본」**이다(79-B 보완 A) — 하원 차량도, 하차 장소도 마찬가지다.
   ★ 기사가 보낸 값은 **하나도 믿지 않는다** — «회원» 자료(`data/members`)와 **서버 KST** 만 본다. */

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

/* 서버 KST 오늘 요일 — 앱 `todayDay()`(v326)와 **같은 식**이다(한쪽만 고치지 말 것).
   ★ `new Date(ms + 9시간)` 뒤 **UTC getter** 로 읽는다(서버 `kstDateStr` 과 같은 방법) —
     Vercel 은 UTC 라 그냥 `getDay()` 를 쓰면 한국 자정~오전 9시에 **어제 요일**이 나온다. */
export function todayDay(ms) {
  const d = new Date((ms == null ? Date.now() : ms) + 9 * 3600 * 1000);
  return DAYS[[6, 0, 1, 2, 3, 4, 5][d.getUTCDay()]] || DAYS[0];
}

/* 이 업종이 요일별 설정을 쓰나 — **학원·공공만**(앱 `byDayUsable` 과 같은 기준).
   ★★ `biz` 를 **안 주면 참**이다(= 칸이 있으면 그대로 쓴다). 까닭은 `orgPhones` 가
     전부터 `carIdDrop` 에 쓰던 그 까닭과 **똑같다**: 앱이 `byDay`·`aloneDrop` 을
     **학원·공공에서만 저장**하고(`index.html saveMember` 의 `bydayFields`), 업종은
     **업체마다 고정**이라 물류·택배 자료에는 그 칸이 **아예 없다**. 칸이 없으면 모든 함수가
     기본값으로 떨어져 **업종을 본 것과 같은 답**이 된다 — 그래서 업종을 읽는 **추가 읽기 1회**를
     아낀다. 업종을 아는 자리에서는 넘겨 주면 앱과 **완전히 같은 판정**이 된다. */
export function byDayUsable(biz) {
  if (biz == null || biz === '') return true;
  return biz === 'academy' || biz === 'public';
}

/* 그 «회원» 의 그 요일 칸 — 없으면 null */
export function byDayOf(m, day, biz) {
  if (!m || !byDayUsable(biz)) return null;
  const bd = m.byDay;
  if (!bd || typeof bd !== 'object') return null;
  const e = bd[String(day || '')];
  return (e && typeof e === 'object') ? e : null;
}

/* 기본 하원 차량 — 앱 `dropCarOf` 와 같은 뜻(`carIdDrop` 이 비면 `carId`) */
export function dropCarOf(m, biz) {
  if (!m) return '';
  if (!byDayUsable(biz)) return String(m.carId || '');
  return String(m.carIdDrop || m.carId || '');
}

/* 그날 코스 — 비면 기본 */
export function dayCourseOf(m, day, biz) {
  const e = byDayOf(m, day, biz);
  const v = e ? String(e.courseId || '') : '';
  return v || String((m && m.courseId) || '');
}

/* 그날 차량 — `leg` 는 'pick'(등원) 또는 'drop'(하원) · **비면 기본**(보완 A) */
export function dayCarOf(m, day, leg, biz) {
  const e = byDayOf(m, day, biz);
  if (leg === 'drop') {
    const dv = e ? String(e.carIdDrop || '') : '';
    return dv || dropCarOf(m, biz);
  }
  const pv = e ? String(e.carId || '') : '';
  return pv || String((m && m.carId) || '');
}

/* 그날 장소 — `{ loc, detail, lat, lon }` · **비면 기본**(앱 `dayPlace` 와 같은 모양) */
export function dayPlaceOf(m, day, leg, biz) {
  const e = byDayOf(m, day, biz);
  if (leg === 'drop') {
    if (e && String(e.dropLoc || '')) {
      return { loc: String(e.dropLoc), detail: String(e.dropDetail || ''),
               lat: (e.dropLat != null ? e.dropLat : null), lon: (e.dropLon != null ? e.dropLon : null) };
    }
    const dl = String((m && m.dropLocation) || '');
    if (dl) {
      return { loc: dl, detail: '',
               lat: (m.dropLat != null ? m.dropLat : null), lon: (m.dropLon != null ? m.dropLon : null) };
    }
    return { loc: String((m && m.location) || ''), detail: String((m && m.addrDetail) || ''),
             lat: (m && m.lat != null ? m.lat : null), lon: (m && m.lon != null ? m.lon : null) };
  }
  if (e && String(e.pickLoc || '')) {
    return { loc: String(e.pickLoc), detail: String(e.pickDetail || ''),
             lat: (e.pickLat != null ? e.pickLat : null), lon: (e.pickLon != null ? e.pickLon : null) };
  }
  return { loc: String((m && m.location) || ''), detail: String((m && m.addrDetail) || ''),
           lat: (m && m.lat != null ? m.lat : null), lon: (m && m.lon != null ? m.lon : null) };
}

/* 그 «회원» 이 **어느 요일이든** 타는 「그 다리」 차량 전부(모으기 · 앱 `legCarsAll`) */
export function legCarsAll(m, leg, biz) {
  const out = {};
  if (!m) return [];
  const add = (v) => { const s = String(v || ''); if (s) out[s] = 1; };
  add(dayCarOf(m, '', leg, biz));
  if (byDayUsable(biz) && m.byDay && typeof m.byDay === 'object') {
    Object.keys(m.byDay).forEach((d) => { add(dayCarOf(m, d, leg, biz)); });
  }
  return Object.keys(out);
}

/* 그 «회원» 이 **어느 요일이든** 타는 차량 전부(합집합 · 앱 `dayCarsAll`)
   ★ 「범위는 넓게 · 판정은 그날로」 — 받는 번호 범위(`orgPhones`)가 이것을 쓴다. */
export function dayCarsAll(m, biz) {
  const out = {};
  if (!m) return [];
  legCarsAll(m, 'pick', biz).forEach((v) => { out[v] = 1; });
  legCarsAll(m, 'drop', biz).forEach((v) => { out[v] = 1; });
  return Object.keys(out);
}

/* 그날 하차 장소가 **기본과 다른가** — 앱 `isDayDiffDrop` 과 같은 뜻 */
export function isDayDiffDrop(m, day, biz) {
  const e = byDayOf(m, day, biz);
  if (!e) return false;
  const v = String(e.dropLoc || '');
  if (!v) return false;
  const base = String((m && m.dropLocation) || '') || String((m && m.location) || '');
  return v !== base;
}

/* ★★ 하차 알림을 **그날 귀가 알림이 갔더라도 또 보내야 하나** (79-E · 사장님 결정 11-30)
   참이면 **늘 보낸다** — 「마중이 없을 수 있다」는 뜻이라 보호자가 꼭 알아야 한다:
     · `aloneDrop === true`  — 혼자 하차(마중 없음)
     · `isDayDiffDrop`       — 그날 **기본과 다른 곳**에 하차(거기서 기다리는 사람이 다르다)
   거짓이면(보통 하차) 그날 귀가 알림이 **실제로 나갔을 때만** 건너뛴다.
   ★ 앱 화면의 🚶 판정(`aloneDrop || isDayDiffDrop` · v326 운행 카드)과 **같은 식**이다. */
export function dropNeedsNotify(m, day, biz) {
  if (!m) return false;
  if (byDayUsable(biz) && m.aloneDrop === true) return true;
  return isDayDiffDrop(m, day, biz);
}

/* ★★ 77-C(80-E 알려 둘 것): 탑승 토글 「끔」이 **오늘 것인가** — 앱 `rideRollover`(index.html)와 **같은 뜻**.
   토글을 끌 때 앱이 그날 날짜를 같이 적는다 — 등원·물류 `on` → `offDay` · 하원 `offOn` → `offOnDay`.
   · 날짜가 **있으면** 그 날짜가 오늘일 때만 꺼진 것
   · 날짜가 **없는** 옛 꺼짐 — 물류·택배 `on` 은 늘 풀린 것 · 그 밖은 **배포 기준일(`ROLLOVER_SINCE`) 당일까지만** 꺼진 것
   ★ `ROLLOVER_SINCE` 는 앱 `index.html` 의 같은 이름 상수와 **같은 값**이어야 한다(`tests/live77c.mjs` 가 맞댄다). */
export const ROLLOVER_SINCE = '2026-12-01';
export function rideOffToday(cell, key, date, biz) {
  const k = (key === 'offOn') ? 'offOn' : 'on';
  if (!cell || cell[k] !== false) return false;
  const dk = (k === 'on') ? 'offDay' : 'offOnDay';
  const d = String(cell[dk] || '');
  if (d) return d === String(date);
  if (k === 'on' && (biz === 'logistics' || biz === 'delivery')) return false;
  return String(date) <= ROLLOVER_SINCE;
}

/* ★★ 85-A(사장님 12-03 19:41·19:48): 그날 **하원 차량을 타는** «회원» 인가 — 앱 `ridesDropToday`(index.html)와 **같은 뜻**.
   · 그날 하원 차량이 있다(`dayCarOf(…,'drop')` · 요일별 포함) **그리고**
   · 오늘 하원 토글이 꺼져 있지 않다(`rideOffToday(cell,'offOn',…)` — 80-E `offOnDay`·`ROLLOVER_SINCE` 와 같은 뜻)
   참이면 하원 PIN 때 귀가 알림을 **안 보낸다** — 기사 「🏠 귀가 출발 알림」 때 간다(`api/send-alimtalk departBulk`).
   거짓(차량 안 탐 · 오늘 뺌)이면 PIN 때 **바로** 보낸다(`api/driver-auth leaveNotify`).
   ★ 학원·공공만 — 그 밖 업종은 늘 거짓(하원 PIN 이 없다). `offCell` = `carState/{오늘 하원차}.rideOff[«회원»id]`. */
export function ridesDropToday(m, day, offCell, date, biz) {
  if (!m) return false;
  if (biz !== 'academy' && biz !== 'public') return false;
  /* ★ 85-B: 그날 **다니지 않는 요일**이면 안 탄다(그날 운행 명단·출발 알림에 없다) — 85-A 는 이것을 안 봐서,
     다니지 않는 요일에 와서 하원 PIN 을 누른 «회원» 이 「탄다」로 잡혀 **아무 알림도 못 받을 수** 있었다(앱 명단에 없으니
     출발 알림·하차완료에도 안 나온다). `days` 칸이 없는 옛 자료는 종전대로 본다(묶음이 대조한다). */
  if (Array.isArray(m.days) && m.days.indexOf(String(day)) < 0) return false;
  if (!dayCarOf(m, day, 'drop', biz)) return false;
  return !rideOffToday(offCell, 'offOn', date, biz);
}

/* ★★ 92-T: 택배 「오늘 하루 배송」 — «회원» 에 `dlv:'YYYY-MM-DD'`(배송할 날)가 있으면 요일(`days`) 대신 그 날짜로 본다.
   · `dlv` 없음 → 종전 `days`(매주 반복) · 택배가 아니면 늘 종전
   · 끝난 것(`delivDone[id]` 날짜 ≥ `dlv` · 되돌림 표시 「날짜~u」는 끝난 것이 아님) → **끝낸 그날에만**
   · 안 끝난 것 → `dlv` 그날 · `dlv` 가 지났으면 **오늘**에도(못 한 물건은 저절로 다음 날로)
   앱 `dlvOn` 과 **같은 뜻**(묶음 tests/dlv92t.js 가 맞댄다). date·today·doneDate 는 'YYYY-MM-DD'. */
const YMD = /^\d{4}-\d{2}-\d{2}$/;
export function dlvDoneOk(m, doneDate) {
  return !!(m && YMD.test(String(m.dlv || '')) && YMD.test(String(doneDate || '')) && String(doneDate) >= String(m.dlv));
}
export function dlvOn(m, biz, date, today, doneDate, day) {
  if (!m) return false;
  const d = String(m.dlv || '');
  if (biz !== 'delivery' || !YMD.test(d)) return (Array.isArray(m.days) ? m.days : []).indexOf(String(day)) >= 0;
  if (dlvDoneOk(m, doneDate)) return String(date) === String(doneDate);
  return String(date) === d || (d < String(today) && String(date) === String(today));
}

export const DAY_NAMES = DAYS;
