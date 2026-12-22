# CLAUDE.md — COSROAD 작업 규칙

> 이 파일은 Claude Code가 이 폴더에서 작업할 때마다 자동으로 읽는 규칙서입니다.

## ★ 작업 규칙 (매 회차 먼저 지킨다)
1. 회차 끝에는 「보고문」만 낸다(드라이브 깃허브_업로드용 결과_…_날짜.md + 채팅 요약). 「올려라」·다음 회차 지시문을 스스로 만들어 내지 않는다.
2. 올리기(push)는 사장님 「올려라」(승인 날짜·시각이 적힌 것)를 받은 뒤에만 한다.
3. 서버·결제·보안·알림톡·자료 저장·규칙을 바꾸는 회차: 커밋만 → 보고 → 클로드 대조 → 사장님 승인 → 올림.
4. 지시문에 없는 **다른 종류**의 일은 하지 않는다 — 고칠 만한 것을 찾으면 보고문 「알려 둘 것」에만 적는다. (고치는 결함과 **같은 원인·같은 꼴**은 9번대로 같은 회차에 고친다.)
5. 실서버 Firestore 읽기·쓰기 0 · 진짜 알림톡·문자 0 · 키 값을 적거나 보여 주지 않는다.
6. 보고문 끝에는 「로그아웃 짝」 한 줄.
7. 보고문은 드라이브 깃허브_업로드용에 `결과_<회차>_<날짜>.md` 로 올리고, 채팅 끝에는 **복사용 블록 한 줄만** 낸다(```로 감싼다):
   [코스로드N] 드라이브 깃허브_업로드용에 결과_N_날짜.md 올렸습니다 — 그 파일 읽어줘
   커밋 해시·버전·올림 여부·요점·사장님 판단 필요·「로그아웃 짝」은 **보고문 파일 안에** 적는다(채팅에 늘어놓지 않는다). 이 블록에 「올려라」·다음 지시를 넣지 않는다.
8. **새 대화창의 첫 메시지를 받으면**, 그 지시를 하기 전에 먼저: ① 이 작업 규칙을 읽었다고 한 줄 ② `git status` · `git log --oneline -3` · origin/main 과의 차이(올리지 않은 커밋이 있으면 해시와 제목) ③ 드라이브 깃허브_업로드용의 가장 최근 지시문·결과 파일 이름 — 을 7번 꼴로 보고한다(확인 결과는 짧은 파일 `결과_새창확인_<날짜>.md` 에 쓰고 한 줄 블록으로 · 확인 결과가 짧으면 그 한 줄 블록 아래 세 줄 이내로). 올리지 않은 커밋이 있으면 **스스로 올리지 말고** 그 사실만 알린다. 그 뒤 받은 지시를 이어 한다(지시가 「올려라」면 승인 날짜·시각이 적혀 있는지 보고 한다).
9. 결함을 고칠 때는 **같은 원인·같은 꼴이 앱 전체(모든 역할·탭·단추)에 있는지 전수**하고, 같은 회차에서 함께 고친다. 「알려 둘 것」은 지시문 범위를 벗어나는 **다른 종류**의 일에만 쓴다.
10. **외부 유료 API(Anthropic·티맵·알리고·기상청) 의존 — 올린 뒤 「실제 1건」 확인은 사장님 몫, 묶음은 스텁**(진짜 호출 0). 보고문 「올린 뒤 점검」에 그 1건을 적는다
    (88-A · 크레딧 0 이 스텁 묶음에 안 잡혀 아무도 못 봤다). 배포 점검: **코스 AI 에 문답표 밖 질문 1건 → Vercel 로그 `[AI_OK]`** 확인.
11. **공통규칙 ★능동·진화 운영(2026-12-15 · 드라이브 공통규칙.md)** — 자기 권한·역량 안의 일은 사장님께 떠넘기지 않고 찾아 끝까지 처리한 뒤 결과·근거를 보고한다. 보완·개선·리스크·중복·막힘은 묻기 전에 점검해 보고문 「제안」 칸에 먼저 적는다(이렇게 할까요? + 할 일 한 줄). 교훈은 CLAUDE.md·보고문에 남겨 같은 실수·재작업을 줄인다. **단 안전 게이트는 그대로**: 삭제·권한 상승·보안/인증/결제/규칙 변경·되돌리기 힘든 결정·외부 발송(문자·알림톡·메일)·비용 발생·push 는 종전대로 사장님 승인 뒤. 지시문에 없는 다른 종류의 일은 4번대로 「제안」에만 적고 손대지 않는다. 애매하면 스스로 정하지 말고 보고문에서 묻는다.
12. **빼기·해제·숨김을 만들면 같은 화면에 넣기·되돌리기를 같이 만든다**(들어오면 나가고, 나가면 들어온다 · 사장님 12-18 14:50) — 넣기는 **같은 값·같은 함수**로(예: 순서 정하기 「⏸ 빼기」↔「↩ 넣기」 = 카드 오늘 빼기 `rideOffApply`) · 하루 지나 저절로 돌아오는 ✕ 안내는 짝 대신 그 사실을 적는다 · 큰 것(이미 알림이 나간 완료 되돌리기 등)은 보고문 「제안」에 · 전수 표는 결과_91K.

## 프로젝트 개요
- COSROAD (cosroad.com): 학원·공공·물류·택배 4업종 차량 운행 관리 웹앱 — 주식회사 프리존
- 앱: `index.html` 단일 파일(약 50만 자, PWA) / 홈페이지: `home.html` / 약관: `terms.html`·`privacy.html`
- 서버: `api/` Vercel 서버리스 (cosroad.vercel.app)
  - `rc-quick.js` 티맵(검색·경로·경유지 최적화·역지오코딩) — ROADJOB과 공용
  - `kakao-search.js` 주소검색 (카카오 정확도+거리 병합, 카카오에 없으면 네이버 보조)
  - `send-sms.js`·`send-alimtalk.js` 알리고 문자·알림톡 — **문지기는 `lib/send-guard.js` 한 벌**(v266)
    v265까지는 **허용 출처 한 줄만** 보고 받는 번호·본문을 그대로 보냈다. Origin 은 브라우저 밖에서
    마음대로 적을 수 있어 **누구나 아무 번호로 보낼 수 있었다**(코스로드32 0단계, 배포 서버로 확인).
    지금은 **받는 번호와 「보내도 되는가」를 서버가 정한다**:
    · **ID 토큰 필수**(없으면 401) · 익명 로그인 거부
    · `approved && !withdrawn && paidUntil > 지금` — v263 한 줄 그대로(규칙 `isMyOrgActive` 와 같은 뜻).
      기사는 **소유자**가 살아 있을 때만(규칙 `ownerAlive` 와 같은 뜻) · `_demo` 는 **서버도 거부**
    · **받는 번호는 그 업체 `members` 에 있는 번호만** — 하나라도 없으면 **요청 전체 거부**(403).
      기사는 **자기 차량(carId) 회원만**(화면 `driverScopeMembers` 와 같은 기준)
      **v281(43-B): 동승 도우미도 같은 길** — 다만 차량을 **토큰에서 읽지 않고**
      `orgs/{org}/drivers/{uid}.carId` 를 **그때 읽는다**(`callerCarScope` 한 벌).
      배정을 뗀 직후에는 옛 차량 «회원» 에게도 **못 보낸다**(비면 403, 업체 전체로 넓어지지 않는다).
      ★ 전에는 두 창구가 각각 `caller.driver ? caller.carId : ''` 라고 적고 있었다 —
        한쪽만 고치면 그 창구만 열린다. 지금은 **`callerCarScope` 하나**를 둘이 같이 부른다.
    · 상한: 업체별 **1분 300명·하루 3,000명** · 한 요청 50명 · 넘으면 429 (`sendRl` 컬렉션, 규칙 `if false`)
      (v266 보정1 — 처음 60/500 은 **정상 업체가 막혔다**: 등하원 알림톡·출석·납품도 같은 상한에
      세어져 학생 250명 학원이 하루 500 을 넘고, 버스 닿을 때 1분 30명 출석이면 1분 60 에 걸렸다)
      ★ 숫자를 바꿀 곳은 **셋**: `lib/send-guard.js` 상수(429 문구는 상수를 읽는다)
      · `index.html` HELP_QA 「문자·알림톡이 안 나가요」 · 이 줄.
    · 알림톡 `tpl_code` 는 **서버가 아는 6개만**(90-D 에 옛 학원 출석·하차 둘을 빼고 새 둘 UO_4685·UO_4686 을 넣은 여섯) — `TPL_ALLOWED` 와 `index.html` 의
      `BIZ_TEMPLATE_CODES`·`BIZ_DROPOFF_TEMPLATE_CODES` 를 **같이** 고쳐야 한다
    · 문의 알림은 `mode:'inquiry'` — 화면은 **번호를 안 보내고** 서버가 `billing.notifyPhone` 으로 정한다.
      앞머리 「[코스로드 문의]」도 서버가 붙인다. 비로그인 허용 · IP 1분 1회·하루 5회 · 본문 500자
    · 화면은 `sendMsgApi()`·`sendInquirySms()` **둘로만** 부른다(직접 fetch 금지).
      읽기 전용(기간 끝)이면 **부르기 전에** 막는다. 알림장은 **50명씩 나눠** 보내고
      「보냄」 표시(`n.sent`)는 **결과를 받은 뒤에** 찍는다.
    ★ 빈도 기록은 `{ t, n }` 꼴로 쌓는다 — **배열 안에 배열을 넣으면 Firestore 가 거절한다**
      ("Nested arrays are not supported"). 스텁은 통과하고 배포에서만 터진다(v266에 에뮬레이터가 잡음).
    ★ 허용 출처는 **코스로드 3개뿐**(v266). 로드잡은 자기 서버(`roadjob.vercel.app`)를 쓴다 —
      배포된 `roadjob.co.kr` 을 받아 보면 `cosroad` 라는 글자가 **0번** 나온다(두 번 확인).
  - `rc-notify.js` **지웠다** (v266 보정1, 사장님 결정 11-04) — 로드크루 알림 문자였는데
    코스로드에서 부르는 곳 0곳 · 로드잡은 자기 쪽 `roadjob.vercel.app/api/rc-notify` 를 부른다.
    지우면서 로드크루 Firebase 웹키 한 줄도 이 저장소에서 없어졌다.
  - `rc-check.js` **지웠다** (v267, 사장님 결정 11-04) — 서버 설정 진단 창구였는데
    **로그인·허용 출처 확인이 없었다**(`Access-Control-Allow-Origin: '*'`). 누구나 열어
    어떤 환경변수가 설정됐는지 보고, `?tmap=1` 을 붙이면 **사장님 티맵 키로 티맵 API 를 3번**
    부르고(남이 반복하면 사용량이 깎인다) 키 앞뒤 3글자까지 봤다. 부르는 곳은 0곳이었다.
    ★ **환경변수는 안 건드렸다.** `RC_TMAP_KEY` 는 **`api/rc-quick.js` 가 쓴다**(티맵 — 지우면 안 된다).
    `RC_SA_EMAIL`·`RC_SA_KEY` 는 이제 아무 데서도 안 쓴다 — 지울지는 사장님 판단.
    ★ 앞으로 진단 창구를 다시 만들 때는 **허용 출처 + ID 토큰**을 먼저 붙인다
    (`lib/send-guard.js openGate()`·`whoIsCalling()` 를 그대로 쓰면 된다).
  - `admin-account.js` 기사 계정 만들기·비밀번호 다시 정하기 (firebase-admin, v250)
    환경변수 `FIREBASE_SERVICE_ACCOUNT` 필요 · ID 토큰 검사 + 허용 출처 검사
    **v280(43-A) 추가: 직원 PIN 도 서버 해시 · 동승 도우미 배정**
    · `setStaffPin`·`removeStaffPin`·`migrateStaffPins` — 서버 전용 `staffPins/{org}_{staffId}`
      = `{org, staffId, pinHash, updatedAt}` · 해시는 기사와 **같은 재료**(새 환경변수 없음).
      `data/staff[].pin`(평문)은 **옮긴 뒤 비운다** — 옮기기가 **정말 성공했을 때만**(v275 보정1).
      앱에는 `hasPin` 한 칸만 남는다(원문은 화면에 되돌려 보여 주지 않는다).
    · `checkPinDup` 이 **기사+직원**을 함께 본다(`exceptStaffId` 로 자기 자신 제외) —
      앱은 `pinDupWho()` 하나로 묻는다(전에는 평문 명부를 눈으로 훑었다).
    · `api/driver-auth.js pinCheckin` 에 **직원 갈래** — 기사 다음으로 직원 해시를 대조해
      `{kind:'staff', staffId}` 만 돌려준다. **기록은 앱이 지금처럼** `staffAtt` 에 한다
      (그래서 직원 근태·급여 화면이 안 바뀐다). 둘 다 아니면 종전대로 404 `notdriver`.
    · `setCarHelper` — 차량관리 「동승 도우미」. 화면 값은 `cars[].helperStaffId`,
      **권한의 근거는 서버 문서** `orgs/{org}/drivers/hlp_<org>_<직원>`
      = `{role:'helper', staffId, carId, ownerUid}`. 기사와 **같은 컬렉션·같은 모양**이라
      규칙(`isActiveDriver`·`myCarId`·`carData`·`carState`)이 **한 줄도 안 바뀐다**(에뮬레이터로 확인).
      학원·공공만 · 한 차량 1명 · 한 직원 1차량 · **PIN 없는 직원은 못 고른다** ·
      직원/차량을 지우면 배정도 비운다. **도우미 로그인은 43-B 에서 연다**(아직 토큰 발급 0).
    v255 추가: 기사 로그인 관리 — `issueOrgCode`(업체 번호 6자리) · `setDriverPin` · `checkPinDup`
    · `removeDriverPin` · `unbindDevice` · `driverInfo`(PIN 설정 여부·기기·최근 로그인 5건)
    · `migrateDriverData`(옛 `cars[].driverPin` → 해시). 권한은 모두 **마스터 · 소유자 · `_test` 출입 계정** 세 갈래.
    **v278(47): 업체 쪽 「쓰기」 다섯은 이용 기간도 본다** — `issueOrgCode`·`setDriverPin`
    ·`removeDriverPin`·`unbindDevice`·`migrateDriverData` 는 `canManage` 뒤에 `orgAlive(org)`
    (= `lib/period.js isAliveUser`)를 한 번 더 본다. 막히면 403 `why:'expired'`.
    **읽기 셋(`driverInfo`·`checkPinDup`·`kioskInfo`)은 그대로 열어 둔다** — 규칙도 「만료 업체는
    읽기만」이다(v323/78-C 에 `kioskInfo` 를 빠뜨린 것을 바로잡았다 — 전부터 셋이었다).
    ★★ **`issueOrgCode` 는 「조회 + 발급」 둘이다 — 순서가 뜻을 정한다** (v324 · 78-D 에 고쳤다).
      v323 까지는 `canManage` 바로 뒤에서 `orgAlive` 를 봐서, **번호가 이미 있어도** 기간이 끝나면
      403 이었다 → 앱은 업체 번호를 **보여 주려고** 이것을 부르므로(`orgCodeLoad`) 만료 업체
      관리자는 차량관리에서 「번호를 불러오지 못했어요 · 다시 시도」만 영원히 봤다(78-B 결함 2).
      → 지금 순서는 **`canManage` → 찾기(있으면 기간 안 보고 `made:false` 로 돌려줌) →
        없을 때만 `orgAlive` → 만들기**다. 권한 검사는 **그대로 맨 앞**이라 남의 업체는 기간과
        상관없이 403 이고, 찾기는 **읽기 한 번**이라 만료 업체에서 쓰기가 0건이다.
      ★ 앱은 `why:'expired'` 를 보고 「이용 기간이 끝나 번호를 **새로 만들 수 없어요** —
        연장하면 바로 만들어져요」를 띄우고 **「다시 시도」를 주지 않는다**(눌러도 안 되는 길).
        그 밖의 실패(망 끊김)는 **종전 문구 + 다시 시도** 그대로다.
      ★★ **「읽기도 쓰기도 하는 창구」는 읽기 자리를 앞에, 기간 검사를 그 뒤에 둔다** —
        한 동작에 둘이 섞여 있으면 「만료 업체는 읽기만」 원칙이 **조용히 깨진다**.
        같은 꼴을 만들 때는 **그 창구가 화면에서 어떻게 불리는지**(보여 주려고? 만들려고?)를 먼저 본다.
    **마스터는 통과**(기간을 정하는 쪽) · **`_test`** 는 소유자가 마스터라 통과한다.
    마스터 전용 동작(승인·연장·기간·승인취소·비번·할인조회)은 **기간을 보면 안 된다**.
    PIN 해시 = `sha256(pin|org|OTP_SECRET)` — 새 환경변수 없음. **PIN 원문·해시는 응답·로그에 넣지 않는다.**
    ★★ **90-H(v369 · 사장님 12-08 19:50): 관리자(소유자)·마스터는 기사·도우미·직원 PIN 을 볼 수 있다** — PIN 을 정할 때 해시와 함께
      **암호문 `pinSeal`**(AES-256-GCM · 키 = `OTP_SECRET` 에서 HKDF-SHA256 · 용도 글자 `pin-view` · AAD = 업체·car|staff·id · 꼴 `v1.`+base64(iv12|tag16|암호문)) ·
      자리 = `driverPins`·`staffPins` 문서 한 칸(규칙 그대로 = 앱 거부) · **로그인은 해시 그대로**(driver-auth 0줄) · 새 env 0.
      · `viewPin`(소유자·마스터만 — `canManage` 안 씀 · `_test` 출입 계정도 403 · 읽기라 기간 안 봄) → 풀린 값이 **지금 해시와 맞을 때만** 4자리 · 아니면 `why:'old'` ·
        기록 `[pin-view] org kind(driver|helper|staff) by(owner|master)`(PIN 0) · `Cache-Control: no-store`.
      · 지우기(문서째) 때 암호문도 지움 · ★ **90-H2(v370): 기기 풀기는 암호문을 안 건드린다**(풀어도 보기 그대로 · 90-H 지시 7 을 사장님 12-09 12:04 되돌림) · `driverInfo.canView` · 옮기기 둘도 암호문 둠.
      · ★ 90-H2: **아이디가 `_test` 로 끝나는 시험 업체에 한해** 테스트 출입 계정도 본다(`isTestAccessFor` · by=test) · 정식 업체 출입 계정은 403 그대로 · 묶음 `pin90h2.js`(`pin90h` 는 60bd162 에 고정).
      · 화면 「👁 PIN 보기」(기사 카드 · 직원 수정 창) → 4자리 **10초** 뒤 가림 · 복사 단추 0 · 옛 PIN 은 「예전에 정한 PIN 이라 보이지 않아요…」.
      · «회원» 출석 PIN·출석기기 코드는 대상 아님 · 묶음 `pin90h.js` · `pw262/run90h.js`.
  - `driver-auth.js` 기사 로그인·출퇴근 (firebase-admin, v255) — `login` / `checkin` / `checkout` / `pinCheckin`
    환경변수 `FIREBASE_SERVICE_ACCOUNT`·`OTP_SECRET` 필요
    `login`: 업체 번호 + PIN → 해시 대조 → 기기 묶기 → `createCustomToken(drv_<org>_<carId>, {driver,org,carId})`
    없는 번호·틀린 PIN 은 **같은 문구**(업체 존재 여부가 새지 않게) · 10분 5회 잠금 · IP 1시간 60회
    **v260 — 업체 번호 단위 상한 하나 더**: `ORG_FAIL_MAX 20` / `ORG_FAIL_WINDOW 1시간`.
    기기 id 를 바꿔 가며 여러 IP 로 나눠 시도하면 「아직 한 번도 로그인 안 한 기사」의 PIN 을
    맞혀 그 기기로 먼저 묶을 수 있었다. 그래서 **아직 묶이지 않은 기기의 실패만** 업체 단위로 센다
    (`driverRl/o.<sha256(org)>`). 넘으면 그 업체는 **새 기기 로그인만** 1시간 멈추고,
    **이미 묶인 기기는 그대로 로그인된다**(공격으로 업체가 멈추지 않게).
    없는 번호는 세지 않는다(셀 업체가 없고, 앞으로 만들 번호를 미리 막는 길도 막는다).
    새 기기가 제대로 묶이면 그 수를 **비운다**(기사 여럿이 첫 로그인에서 잘못 눌러도 한 명이
    들어오면 풀린다). 멈춘 동안 응답은 기존 잠금과 **같은 꼴**(`why:'orglock'` 은 기록에만 남고
    차량관리 「최근 로그인」에 「새 기기 로그인 잠시 멈춤」으로 보인다).
    `checkin`/`checkout`: carId·org 는 **토큰 claim 만** 쓴다(본문 값 불신) · `driverAtt` 를 트랜잭션으로 고친다
    시각은 **서버 KST**(`new Date(ms+9h)` 후 UTC getter) — 폰 시계를 바꿔도 안 바뀐다
    **v281(43-B) — 로그인에 두 번째 대조: 동승 도우미**
    기사 PIN(`driverPins`)에서 못 찾으면 **직원 PIN(`staffPins`)** 을 이어서 본다(해시 재료 같음).
    · 차량은 **토큰에 안 넣는다** — `createCustomToken(hlp_<org>_<직원>, {helper,org,staffId})`.
      배정이 수시로 바뀌므로 **보는 자리는 `orgs/{org}/drivers/{uid}.carId` 하나**다
      (규칙 `myCarId` 가 보는 그 문서 · 앱도 리스너로 그것을 듣는다 · 문자 서버도 그것을 읽는다).
    · 배정이 없으면 403 `why:'nocar'` 「동승할 차량이 배정되지 않았어요…」 — PIN 이 맞은 사람에게만
      보이는 글이라 업체 정보가 새지 않는다. **기간 판정(`ownerAlive`)은 그 뒤**다.
    · 기기 묶기는 **사람 기준** `driverDevices/<org>_hlp_<직원>` (기사는 차량 기준 `<org>_<carId>`).
      두 갈래가 **같은 함수**(`bindDevice`)를 쓴다 — 복사해 두면 한쪽만 고쳐져 셈이 어긋난다.
    · **틀린 PIN 셈은 두 대조를 합쳐 한 번만** 센다(따로 세면 정상 기사가 절반 횟수에 잠긴다).
      못 찾았을 때 문구·상태코드는 **종전 그대로**(`SAME`·401).
    · `users/hlp_…` = `{role:'helper', driverOrg, ownerUid, staffId}` — **carId 를 안 넣는다**(원본 하나).
    · `checkin`/`checkout` 은 **도우미를 받지 않는다**(`requireDriver` 가 `driver` claim 만 통과 → 403).
      도우미 출퇴근은 43-C 에서 직원 근태로 연다.
    ★ **규칙은 한 줄도 안 바꿨다**(632 그대로) — 도우미 문서가 기사와 **같은 컬렉션·같은 모양**이라
      `isActiveDriver`·`myCarId`·`carData`·`carState`·백업이 그대로 맞는다(에뮬레이터 48칸 실측).
      도우미가 **자기 배정 문서**를 읽을 수 있는 것도 기존 한 줄(`request.auth.uid == driverUid`) 덕이다.
    **v282(43-C) — 도우미 출퇴근은 「직원 근태」로**
    `checkin`/`checkout` 이 **기사·도우미 둘**을 받는다(`requireDriver` → **`requirePuncher`**).
    · 기사는 그대로 `carState/{carId}.att[날짜]` · 도우미는 **`data/staffAtt`** 의
      **`st…_YYYY-MM-DD`**(앱 `attKey(staffId,날짜)` 와 같은 모양) → 근태 달력·직원 급여가 안 바뀐다.
    · `punchStaff()` 가 **트랜잭션으로 그 칸만** 고친다 · 시각은 서버 KST · 백업도 같은 꼴.
    · staffId·org 는 **토큰 claim 만** 쓴다(본문 불신) · 기간 판정 `ownerAlive` 그대로.
    · **배정이 없어도 출퇴근은 된다** — 근태는 차량과 무관하다(사장님 결정). 화면도 그렇게 한다.
    ★★ **도우미는 `data/staffAtt` 를 못 읽는다**(규칙상 관리자 전용) → 서버가 **배정 문서에
      「오늘 내 출퇴근」을 같이 적는다**(`drivers/hlp_….att = {date,in,out}` · 같은 트랜잭션).
      안 그러면 새로고침하면 출근 표시가 사라져 **「출근」을 또 눌러 퇴근이 찍힌다**(실측).
      원본은 어디까지나 `staffAtt` 이고 그 칸은 **그 사람 오늘치 하나**뿐이다(급여는 안 본다).
      → 규칙을 **한 줄도 안 바꿨다**(그 문서는 도우미가 읽을 수 있는 자리다).
    **v282(43-C) — 기기 풀기**: `setStaffPin`·`removeStaffPin` 이 `driverDevices/<org>_hlp_<직원>`
    도 **지운다**(기사 `setDriverPin` 과 같은 태도) · `unbindDevice` 에 **`staffId` 갈래**를 더해
    관리자가 직원 수정 창의 「📱 기기 풀기」로 따로 풀 수 있다(권한·기간·확인 창은 기사와 같은 길).
    `pinCheckin`: 관리자 공용 패드용. 기사 PIN 이 아니면 404 `why:'notdriver'` → 앱이 직원·회원 PIN 으로 이어 본다
    **기간 판정 `ownerAlive` (코스로드46)** — `requireManager` 는 `paidUntil` 을 안 봐서
    기간 끝난 업체도 패드로 기사 출퇴근을 찍을 수 있었다. 검사는 **404 `notdriver` 뒤**에 둔다
    (앞에 두면 기간이 끝났을 때 직원·회원 PIN 까지 403 이 되어 앱의 이어 보기 흐름이 끊긴다).
    서버 전용 컬렉션(규칙 `read, write: if false`): `orgCodes`·`driverPins`·`driverDevices`·`driverLogins`·`driverRl`
  - `signup.js` **가입** (firebase-admin, v261) — `bizCheck` / `create`
    환경변수 `FIREBASE_SERVICE_ACCOUNT`·`OTP_SECRET`·`ALIGO_*`·**`DATA_GO_KR_KEY`**(국세청) 필요
    순서: 인증번호 확인(`purpose:'signup'`) → **국세청 진위+계속사업자 확인을 서버에서 다시**
    → `createUser` → `users/{uid}` → 문자 2건(마스터 알림·신청자 계좌). users 쓰기가 실패하면
    **방금 만든 계정을 지운다**(반쪽 계정 금지). 응답은 `{ok:true}` 뿐 — 토큰·비번·uid 를 안 준다.
    국세청: `POST https://api.odcloud.kr/api/nts-businessman/v1/validate` · `serviceKey`·`returnType` 은 쿼리,
    본문 `{businesses:[{b_no,start_dt,p_nm}]}` — **선택 칸은 보내지 않는다**(`p_nm2` 를 넣으면 진위확인이 안 된다).
    `valid=='01'` AND `status.b_stt_cd=='01'`(계속사업자)만 통과 · **장애·키 없음이면 가입을 막는다**(조용히 통과 금지).
    체크섬(`bizNoChecksumOk`)에서 걸리면 국세청을 **부르지 않는다**. 미리 확인(`bizCheck`)은 IP 1시간 30회.
    같은 사업자번호는 **막지 않고** `bizNoDup` 으로 표시만 한다(지점 운영이 있다 — 사장님 결정).
    마스터 알림 받을 번호는 `orgs/_master/data/billing.notifyPhone`(비면 `010-3660-3911`).
  - `otp.js` 문자 인증번호 (firebase-admin, v252 · v261 공용 분리) — `send` / `verify-reset` / `changePhone`
    환경변수 `FIREBASE_SERVICE_ACCOUNT`·`OTP_SECRET`·`ALIGO_KEY`·`ALIGO_USER_ID`·`ALIGO_SENDER` 필요
    인증번호는 **서버에서만** 만들고 맞춘다 (화면은 번호·6자리만 보낸다) · 코드 원문은 저장·로그 금지(해시만)
    Firestore `otp` 컬렉션에 보관 — 규칙은 `read, write: if false` (Admin SDK 만 접근)
    쓰임새(`purpose`): `reset`(본인 비번 재설정) · `changeNew`(마스터 번호 교체) · **`signup`(가입, v261)**
    `reset` 은 **없는 번호도 성공처럼** 답한다(남의 가입 여부 감추기). `signup` 은 반대로 이미 가입된 번호면 409 —
    가입 창이라 숨길 이유가 없고, 숨기면 왜 안 되는지 알 수 없다.
  - `lib/otp-core.js` 인증번호 공용 한 벌 (v261) — `otp.js`·`signup.js` 가 **같은 코드**로 맞춘다
    만들기·맞추기(`checkCode`)·빈도 제한·번호 규칙(`phoneDigits`·`phoneLoginId`)·`clientIp`·알리고 호출.
    **왜 `api/` 밖인가** — Vercel 공식 문서대로다: `api/` 안의 파일은 **그 자체가 함수 주소로 열린다**
    (「Keep shared utilities and route modules outside `api/`」). 밑줄(`_`) 예외는 공식 문서에 없다.
    ★ 맞추는 코드를 복사하면 두 파일이 서로 다른 셈을 해 v253 의 「5회 틀리면 폐기」가 반쪽이 된다.
    v253: 코드 확인(`checkCode`)은 **한 트랜잭션** — 따로 읽고 쓰면 동시 요청이 「5회 틀리면 폐기」를
    무력화한다. 확인 쪽 빈도 제한도 별도(`rl.v.*` 번호 10분 10회 · `rl.vi.*` IP 10분 30회).
    요청자 IP 는 `clientIp()` 하나로 — `x-vercel-forwarded-for` → `x-forwarded-for` → `x-real-ip` 순
    (Vercel 공식 문서: `x-forwarded-for` 는 플랫폼이 덮어써 위조를 막고, `x-vercel-...` 는 프록시에도 안 덮인다)
  - `live.js` **실시간 위치 창구** (77-B · **꺼진 채** · 설계 결과_77B0) — `start`·`push`·`eta`·`stop`·`view`
    한 벌은 **`lib/live-core.js`**(firebase-admin 을 import 하지 않는다 — `A` 를 받는다).
    ★★ 깃발 **`LIVE_ON = false`** 한 칸 — 거짓이면 다섯 동작 모두 `why:'off'`(Firestore·빈도 기록 0).
      켜는 조건: 템플릿 승인 + 위치 화면(77-C) + **위치기반서비스사업 신고 수리**.
    · 자리 셋은 **서버만**(규칙 글자 0 = 앱 전부 거부 · `tests/rulestest/t77b.mjs` 120칸):
      `carLive/{org}_{carId}`(차량당 한 문서 · 덮어쓰기 · 닫으면 좌표·열쇠를 지운 `ended` 표시)
      · `liveView/{token}`(아이·다리·날 하나 · 2시간 · 그 업체 만료 문서는 `start` 때 청소)
      · `departSent/{org}`(`leaveSent` 와 같은 꼴 · 77-D 가 쓴다)
    · 토큰 22자·열쇠 32자 **서버 무작위** · 열쇠는 **해시만** 저장 · 나중에 `start` 한 쪽이 이김(도우미도 올림).
    · 차량·지점은 `lib/day-plan.js` + **KST 오늘**(`issueView`) · 좌표 없으면 `place:null`(기관 좌표 금지).
    · `view` 는 **B-2 칸 전수**(ok·state·orgName·carName·name·leg·place·car·eta·doneAt) ·
      그 아이가 내렸거나(`dropDone`/`delivDone`) 픽업됐거나(`ride.on:false`) 운행이 닫히면 **위치 0** ·
      없는 토큰·만료·남의 것은 **같은 답**. 상태는 **원본**(`carState`)을 본다.
    · `push`·`stop` 은 **Origin 없이도** 받는다(77-E 안드로이드) — 문지기는 열쇠다. 나머지는 허용 출처만.
    · `issueView` 가 못 붙이면 **까닭**(`off`·`expired`·`consent`·`nocar`·`badleg`)을 돌려준다 → 77-D 가 「위치 없이 문자」.
    · 동의는 `orgs/{org}/drivers/{uid}.liveConsentAt` — **서버가 `start` 에서** 적는다(기사는 못 쓴다).
    · ★ `orgInfo` 는 `driver-auth` 의 `resolveOwnerUid`·`orgBizType`·`ownerAlive` 와 **같은 순서**로 다시 적었다 —
      77-D 에서 driver-auth 가 이것을 부르게 합칠 자리(지금 두 벌).
    **77-C(v337 · 꺼진 채)**: B-2 에 **`driverTel`** 한 칸 — **wait·live 일 때만** 칸이 있다(done·ended·expired 는 칸 자체가 없다).
    번호는 발급 때 `telOf(차량 연락처 cars[].phone, 업체 전화 orgDriver.tel)` 한 벌로 정해 토큰 문서에 둔다(보기마다 안 읽는다) ·
    둘 다 없으면 빈 값 → 화면 단추 없음. 기사 계정(PIN)에는 번호 칸이 없다 — 그래서 차량관리 「연락처」가 기사 번호다.
    · 등원 `ended` 는 **그 「끔」이 오늘 것일 때만** — `lib/day-plan.js rideOffToday`(앱 `rideRollover` 와 같은 뜻 ·
      `ROLLOVER_SINCE` 두 곳 같은 값 · `tests/live77c.mjs` 가 56칸 표로 맞댄다).
    · 위치 화면 `track.html` = 공유 껍데기 꼴 · 그리는 글은 `share/view.js renderTrack`(Firestore 안 읽음 · `api/live view` 만) ·
      `?t=` 를 읽자마자 `replaceState` 로 지움 · POST 본문 · 15초 · 가려지면 멈춤 · 끝 상태·`off` 면 스스로 멈춤.
      ★ 카카오 지도(77-C2): 키 = `index.html` `KAKAO_JS_KEY` 같은 값 · SDK 는 **위치 화면에서만** · 지도 **하나** · 15초마다 **차량 점만 옮김** ·
        못 띄우면 글로만 · B-2 에 **`biz`** 한 칸(expired 에는 없음) → 학원 픽업/귀가 · 공공 픽업/귀가 · 물류 납품 · 택배 배송(학원 하원 「귀가」 = 위치 판 템플릿 UO_4332 · 사장님 12-02 01:26).
    · 앱 `LIVE_APP_ON` 한 칸 = 서버 `LIVE_ON`(묶음이 맞댄다) · `liveStart`/`stopLive` 한 벌 · 끝 여섯이 `stopLive`(퇴근·모든 지점 완료
      ·단계 바꿈·`csQueueReset`(로그아웃·도우미 차량 바뀜)·2시간 타이머) · 관리자 운행은 안 올림(권고).
  - **77-D(v339) 알림톡** — 승인 8종(12-01 · 검수 중 수정 없음 · 글자 기준 = 드라이브 부록 원문 → 저장소 사본 `tests/fixtures/tpl77d.md`,
    `tests/alim77d.js` 가 **바이트로** 맞댄다):
    · 학원 출석 **UO_4685** · 학원 하차 **UO_4686**(둘 다 단추 없음 · 옛 UI_7310·UJ_4933 은 `TPL_ALLOWED` 에만 남김 · 앱 쓰는 곳 0) —
      UO_4686 본문 꼴은 **「📍 하차 장소」 줄 있음으로 확정**(77-D2 · 사장님 12-02 09:46) — 고르기 칸·「없음」 갈래는 지웠다.
    · 위치 판 `TPL_LIVE_BY`(픽업 UO_4687·UO_4688 · 귀가 UO_4332·UO_4333 · 출발 UO_4334·UO_4335) — **서버만** 보낸다(앱 목록·허용 목록에 0) ·
      단추 `liveButton(token)` = 「실시간 위치 보기」 track 주소 · 단추 없음 승인은 `NO_BUTTON_TPLS` 로 **템플릿 코드가** 정한다.
    · 「🚐 출발 알림 보내기」 = `send-alimtalk mode:'depart'`(`departBulk`) — 앱은 **id 목록만**(50명씩) · 서버가 오늘 그 차·하루 한 번
      (하원은 `leaveSent` · 그 밖은 `departSent`)·명부 번호·상한·토큰 · 토큰을 못 붙이면(동의 없음 등) **위치 없는 판**(귀가 UN_7423·UN_7424 / 픽업·출발 문자).
      ★★ 77-D2: **위치가 꺼진 동안은 일괄 발송이 없다** — 앱은 `LIVE_APP_ON=false` 면 단추·까닭 상자·인원 줄을 **그리지 않고**
      (창 이름 「🚐 운행 안내」 · 길찾기만) `sendDepartNotify` 도 맨 앞에서 멈춘다 · 서버 `departBulk` 는 **맨 앞**에서
      `LV.LIVE_ON` 이 거짓이면 403 `code:'live_off'`(로그인 확인·명부·빈도·발송·표시 0). 하원 PIN 귀가·출석·하차 알림은 이 길이 아니라 그대로.
      ★ 같은 창 연관: 택배는 반(코스)이 늘 없어 「📍 공유」가 `course.name` 에서 멈췄다 → 반이 없으면 요일까지만(v339 77-D2).
    · ★ 두 번 구멍: `leaveNotify` 맨 앞에 `leaveSentToday` — 하원 일괄 뒤 하원 PIN 이 또 보내던 것(626e413 재현).
    ★★ **85-A(v347 · 사장님 12-03 19:41·19:48 · 학원·공공 같음): 하원은 모두 PIN · 그날 차량을 타는 «회원» 은 「🏠 귀가 출발 알림」 때 · 안 타는 «회원» 은 PIN 즉시.**
      · 「탄다」 = 그날 하원 차량 있음(`dayCarOf(…,'drop')` · 요일별 포함) && 오늘 하원 토글이 꺼지지 않음(`rideOffToday(cell,'offOn')`) —
        한 벌 **`lib/day-plan.js ridesDropToday`** ↔ 앱 **`ridesDropToday`**(`tests/leave85a.js` ① 이 600칸 맞댄다) · 토글 칸은 **오늘 하원차** `carState` 문서.
      · `leaveNotify` 가 업종 확인 바로 뒤에서 타는 «회원» 을 건너뛴다(까닭 `mr.leaveWhy='rider'` → 응답 `leaveWhy` → PIN 화면 「🚐 차량 하원 — 귀가 알림은 기사님 출발 때 가요」) ·
        업체가 하원 알림을 꺼 두어도 같은 판정(타는 «회원» 의 귀가는 출발 알림 길이다).
      · `departBulk` 는 **하원(drop) 단계만 위치 꺼짐에도 받는다** — 꺼짐 = `issueView` `why:'off'` → 귀가 UN_7423·UN_7424 → 문자 · 켬 = UO_4332·UO_4333 ·
        하원 단계는 `ridesDropToday` 로 **오늘 뺀 «회원» 을 건너뛴다**(그 차 문서 한 번 읽기) · 등원·물류·택배는 종전대로 맨 앞 `live_off`.
      · 출발 알림을 안 누르고 하차완료 → 79-E 판정 그대로 하차 알림(그날 귀가가 안 나갔으므로 빠짐 없음).
      · 앱: `shareBtnLook().live = LIVE_APP_ON || isDropLeg()` (하원 단계 = 카톡 노랑 · 창 「📩 귀가 출발 알림 보내기 (N명)」) · `sendDepartNotify` 는 하원 단계면 타는 «회원» id 만 ·
        카드(사장님 20:06 「전화와 완료만」) — **학원·공공은 위치와 상관없이 📞·📞²·완료만**(곧도착·곧 도착+문자 뺌 · `_acadPub`) · 물류·택배는 77-D 그대로.
        `sendDropoffSoon` 은 부르는 곳 0 이 됐지만 **남겼다**(묶음 다섯이 그 본문을 지킨다).
      · 85-A 보완(087c747): 학원·공공 하원 카드 💬(하차완료 짝)도 뺐다 — 📞·「🏠 하차완료」만.
    ★★ **85-B(v348 · 사장님 12-04 02:22): 하차완료 잊음 막기 — 학원·공공 하원만 · 기사 화면 새 단추 0 · 판정 한 벌 `dropPendingToday(carId)`**
      (= 오늘 그 차 하원을 타는 «회원»(`ridesDropToday`) && 하차완료 기록 없음 && 연락처 있음 · 🚶 넣음 · 오늘 뺌·안 다니는 요일 뺌).
      · A 끝낼 때 확인 창 `dropPendGate` — 자리 셋: 퇴근(`driverPunch('checkout')` 맨 앞) · 하원→픽업(`driveLegPick`) · 머리줄 「나가기」(`logoutAsk` ·
        관리자는 하원 운행 화면일 때만) · 덮개 `drop-pend-modal`(뒤로가기 = 「돌아가기」 `closeDropPend(true)`) · 오늘 아닌 요일 보기는 창 없음.
      · B 운행 화면 맨 위 빨간 띠 `dropPendBandHtml` — 기준 = 귀가 출발 알림 보낸 때(`depart`) → 없으면 첫 하차완료(`first`) + 30분(`DROP_PEND_MIN`) ·
        기기 칸 `tkd_dropwatch_<업체>` = `{date, cars:{차:{depart,first,buzz}}}`(오늘 것만 · 날 바뀌면 버림) · 진동 한 번(`buzz`) · 다시 그릴 타이머 `_dropPendTimer`.
      · C 관리자 대시보드 `dropPendDashHtml`(맨 위 · 빈 글이면 바이트 그대로) — 「하원 시작」 = 그 차 오늘 하차완료 있음 ‖ 그 «회원» 하원 PIN(`attendanceTime.out`) ·
        「🏠 하차완료」 → 확인 창 → `sendDropoffDone` 그대로(기록은 `_dropCarOf` = 오늘 하원차 문서 · 관리자가 보던 차와 무관).
      · ★ 같은 원인 고침: 「탄다」에 **그날 다니는 요일**(`m.days`)을 더했다 — 앱·서버 `ridesDropToday` 둘 다(`days` 칸 없는 옛 자료는 종전대로).
        85-A 판은 안 다니는 요일에 온 «회원» 을 「탄다」로 잡아 하원 PIN 귀가 알림도 출발 알림도 못 받았다(`tests/drop85b.js` ② 재현).
      · ★ 묶음 함정: 호출 그래프 묶음(`reach257`)은 지역 변수 `var go=function(){}` 를 **전역 함수 `go`** 로 읽어 엉뚱한 길을 이었다 — 지역 함수 이름은 고유하게(`toPick`·`endFn`).
        「새 창(덮개) 0」은 회차 약속이라 13 묶음을 그 커밋 글로 고정했다.
    ★★ **90-M(v378 · 사장님 12-12 17:42 「보내는 시간은 완료를 누르면 해요」): 출발 알림을 차례로** — 「📩 … 출발 알림」 단추 = 그날 차례(`liveOrderIds` → 없으면 카드 차례 ·
      좌표 없는 곳 빼고 · 하원은 타는 «회원» 만)의 **첫 곳**(같은 장소 = 좌표 넷째 자리 여럿이면 함께)만 · 차례 기록 **`carState/{차량}.departChain["코스|요일|구간"] = {day, ord, sent}`**(규칙 0줄 ·
      폰 칸 `tkd_depart_chain_<업체>` · 차량 기록 한 벌에 routeLast 와 나란히) · **완료**(하원 하차완료 · 등원 탑승 토글 끔 · 납품·배송완료)를 누르면 `departChainNext(아이디, 구간)` →
      그 곳 **다음** 곳 가운데 안 받았고 안 끝난 첫 곳에 같은 `send-alimtalk mode:'depart'`(**서버 0줄** — 하루 한 번·하원 PIN 받은 분 제외·위치 링크 발급 그대로) ·
      단추를 누른 날(그 칸)만 · 칸은 **그 «회원»** 으로 정한다(관리자 대시보드 하차완료도 맞게) · 다시 최적화·순서 저장하면 `routeLastSet` 이 차례 기록도 바꾼다 · 묶음 `pw262/run90m.js`.
    ★★ **90-P(v381 · 사장님 12-14 18:14): 학원·공공 출발 알림 — 나머지 곳은 도착 예정 5분 전 자동**(물류·택배는 90-M 완료 때 그대로) ·
      보내기는 **`lib/depart-core.js departSendCore` 한 벌**(앱 단추 `send-alimtalk mode:'depart'` 와 위치 서버가 같이 부름 · 규칙 두 벌 0) ·
      앱 단추 → 첫 곳 + `liveAutoDep` → `api/live action:'autodep'`(열쇠 · 학원·공공만) → 운행 문서 `adep{day,ids}`·`asent` ·
      push 가 `autoDue`(운행 문서 eta 로 · 읽기 0 · 5분 = `DEPART_AUTO_MIN` 앱·서버 같은 값)로 고르고 asent 에 먼저 적은 뒤 끝난 곳 빼고 보냄 → 응답 `auto`(정말 나간 아이디) → 앱 토스트 ·
      도착 예정 없음·위치 꺼짐·멈춤·운행 없음이면 90-M 완료 때 그대로(겹침은 서버 「한 분 하루 1회」가 막음) · 묶음 `live90p.mjs`.
    ★★ **90-R(v383 · 결과_90R0 재현): 출발 알림은 위치 동의(liveStart)가 끝난 뒤 첫 곳을 보낸다** — 전에는 기다리지 않아 처음 동의하는 기사의 첫 곳이 **늘 위치 없는 판(문자)**이었다
      (depart 요청이 start 와 1ms 차이로 서버 도착 · 동의는 두 번째 start 에서만 적힘). `departWaitLive` — `liveCan()` 일 때만 기다림 · 상한 `DEPART_WAIT_MS` 20초 ·
      ★ 네이티브 confirm 동안은 **타이머가 멈춘다** → 상한은 「누른 때」와 「동의 창에 답한 때(`_liveAskEnd`)」 중 늦은 쪽부터 센다(안 그러면 20초 넘게 고민한 기사의 첫 곳이 다시 동의와 겨룬다 · 재현) ·
      취소·철회·불가여도 보내기는 막지 않음(위치 없는 판) · 위치 꺼진 업체·관리자 화면은 그 자리에서 보냄 · 재현 도구는 저장소 밖(에뮬레이터 + 진짜 api 셋 + 진짜 index.html).
    ★★ **90-U(v386 · 사장님 12-15 14:34 「권고대로」): 학원·공공 등원 「✅ 픽업완료」 · 완료하면 T맵이 다음 곳으로 바로(4업종)** —
      픽업완료 `sendPickupDone` = **`toggleStudent` 를 그대로 부른다**(토글 끔과 같은 상태 · 새 상태 칸 0 → `isStopCompleted`·90-M·90-P 그대로) · 토글은 결석 등 「오늘 안 탐」 용도로 남김(끈 «회원» 도 종전대로 완료로 셈) ·
      완료 시각은 기기 칸 `tkd_pick_at_<업체>`(서버 0 · 「픽업 완료 HH:MM」 표시만) · 완료 입구 넷(픽업완료·하차완료·납품·배송완료) 끝 `tmapAfterDone()` → `openTmap({auto:true})`
      (기사 화면·오늘·둘러보기/읽기 전용 아님만 · 긴 안내 창 대신 토스트 「🧭 다음 곳 T맵 안내 — ○」 · 남은 곳 0 → 「🎉 모든 지점 완료」) · 묶음 `pw262/run90u.js`.
    ★★ **91-G(v401 · 사장님 12-17 13:35 APK): 출발 알림 뒤 첫 미완료 곳으로 T맵** — `tmapAfterDepart`(결과 창 뒤 · 「이미 갔어요」 창 뒤 · 보낼 곳 0 이어도 남은 곳 있으면 · 2초 두 번 막기 · 남은 곳 0 이면 0) ·
      앱 = 바로 · **웹 = 누르는 띠**(보내기를 기다리는 동안 누름 기운이 사라져 크롬이 바깥 앱 열기를 막는다 · 공유 중이면 90-U2 글) · 묶음 `pw262/run91g.js`.
    ★★ **90-V(v387 · 사장님 12-15 16:23): 도착 예정은 「지금」 기준** — 전에는 기준(출발 알림 누른 때 → 없으면 코스 출발) + 계획 초만 더해 운행이 늦어도 다시 셈 0 ·
      완료마다 `optimizedOrder=null` 이 계획을 버려 예정이 사라졌고, 90-P `autoDue` 는 **지난 예정**을 「곧」으로 세어 남은 곳에 한꺼번에 보냈다(재현).
      `etaRecalc` — 오늘·운행 중(하나라도 끝났거나 계획 출발 지남)이면 남은 곳 = 지금 + (그 곳 계획 초 − 마지막으로 끝난 곳 계획 초) · 끝난 곳 예정 0 · 운행 전·다른 날은 계획 그대로 ·
      계획은 `_etaPlan.slot`(차량|코스|요일|구간)·오늘이면 순서가 풀려도 씀 · 완료 넷 뒤 `etaRecalc` · 5분마다 `etaTick`(보일 때) · `liveEta` 는 지난 HH:MM 을 빼고 보냄 ·
      위 숫자 칸 `etaSummaryDep`(출발 알림 누른 때)·`etaSummaryArr`(코스 도착 + 밀린 만큼) · 서버 0줄 · 묶음 `pw262/run90v.js`.
      ★★ **90-V3(v388 · 클로드 대조 12-15 23:20): 기준 시각 = 마지막 「사건」** — 90-V 는 기준이 「지금」이라 **제때 가는 중에도 5분마다 예정이 5분씩 밀려**
        90-P 「도착 5분 전」이 거의 안 나갔다. 기준 = 마지막으로 끝난 곳(계획 차례 가장 뒤)의 완료 시각(`etaDoneAtMs` — 기기 기록 `tkd_delivery_at`·`tkd_dropoff_at`·`tkd_pick_at` ·
        없으면 처음 본 순간 메모리 `_etaDoneAt`) → 없으면 오늘 `_departAt` → 없으면 계획 출발 · 남은 곳 = 기준 + (그 곳 − 기준 곳 계획 초) ·
        **다음 곳(첫 남은 곳)이 이미 지났을 때만** 그만큼 전부 밀기 — 그 밖엔 다시 셈이 값을 안 바꾼다 · 위치로 다시 재기는 90-V2(서버).
    ★★ **91-A(v392 · 사장님 12-16 13:43 APK): 단추를 다시 누르면 받는 곳 = 지금 차례의 첫 미완료 곳 하나(`departFirstOpen`)** — 전에는 `departNextIds(rec,null)` 이
      이미 받은 곳을 건너뛰고 2번에게 보냈다(순서를 바꾼 뒤 새 1번이 완료 알림 때 이미 받음 → 새마유통 · 재현) · 그 곳이 다 받았으면 **새로 0** + 「○○에 이미 출발 알림이 갔어요」 ·
      물류·택배 `departDoneToday` = 완료 **또는 토글 끔(오늘 뺌)** · 받는 곳은 앱이 고른다(`run.order` 는 보호자 화면 번호만 · 서버 0줄) ·
      **운행 카드·순서 목록 셋**(`cardGroup` 한 벌 — 남은 곳 / ✅ 완료 접힘·시각 / ⏸ 오늘 뺀 곳 접힘·「↩ 다시 넣기」 · 등원은 토글 끔 + 픽업완료 시각 = 완료 · 시각 없이 끔 = 뺀) ·
      차량 칸 머리 「남은 · 완료 · 뺀」 · 카드 번호 1부터 빈틈 0(`_numIds`) · 접힘 상태 `_cardFold`(메모리) · 묶음 `pw262/run91a.js`(옛 묶음은 접힘을 펼쳐 잰다).
    ★ **91-B(v393)**: 도착 예정 다시 셈 **1분**(`ETA_TICK_MS`) · `liveEta` 는 **지난번 보낸 값과 같으면 안 보낸다**(`_live.etaSent` · 1시간 60번 셈에 서버 eta ≤ 1 · v392 는 셈마다 보냄) ·
      출발 알림 결과·「이미 갔어요」 창 끝 「오늘 받은 곳: ○·○」(`departSentLine`) · 오늘 뺀 곳 카드 `card-off` → 완료·💬·곧도착 숨김(CSS `[onclick*="Done("]`·`[onclick*="Soon"]`) ·
      ★★ **91-C(v395)**: 도착 예정 계획을 **오늘 것만 기기에** `tkd_eta_plan_<업체>`({칸: {day, sec, ids, dep}} · 위치·주소·이름 0) — 저장 = `etaPlanFromOptimize` 성공·출발 알림 누름 ·
        지움 = 순서·고정 저장·↺·셈 실패·직선 순서(`etaPlanForget`)·**logout** · 되살림 = `renderDrive` 머리 `etaPlanRestore`(같은 날·같은 칸 · 카드 차례는 그 칸 **이 페이지 첫 그림에만** · `dep` 로 `_departAt` 도 — 물류·택배는 코스 출발이 없다) ·
        머리 날짜 430px 이하 「M/D(요)」(`.hd-s` · 긴 꼴은 글에 그대로) · 묶음 `pw262/run91c.js`.
      웹 기사 운행 화면 위 「📲 앱 사용 권장」 띠 `appHintSync`(운행 글 `#app-content` **밖** `#app-hint` · 앱(`isNativeApp`)·관리자·둘러보기 0 · ✕ = 기기 칸 `cosroad_app_hint_off`(그날 · 기기 설정)) · 묶음 `pw262/run91b.js`.
    · 완료 시각: carState 에 `delivAt`·`dropAt`(HH:MM · 날짜 칸 옆) → `view doneAt`.
    · 기사 카드 📞·📞²·💬·곧도착은 `LIVE_APP_ON` 이 켜질 때만 숨긴다(꺼진 동안 그대로).
    · ★ 묶음 헬퍼 둘(`sendenv`·`drvenv`)이 `lib/live-core.js` 를 **괄호 안에 가둬** 붙인다(이름 겹침) · `sendenv` 에 `where`·`limit`·`delete`
      ·창구별 답(`atReply`·`smsReply`)을 더했다 · `S.liveOn` 이면 깃발 켠 판.
  - **77-E(v341) 기사용 안드로이드 앱** — `android/`(Kotlin · AGP 8.13.2 · Gradle 8.13 Wrapper 체크섬 고정 · compile/target 36 · min 26).
    화면은 WebView 로 `https://cosroad.com/?app=android` · **위치만 앱**(Fused 15초 · 포그라운드 서비스 type=location).
    · 다리 `window.CosroadNative`(코스로드 주소에서 연 쪽만 받는다): `startLive(json)`·`stopLive()`·`liveStatus()`·`saveFile`·`print`·`share`·`setScrollUp`
      · 앱 → 웹 `window.__cosNativeEvent('denied'|'stopped'|'server')`.
    · 웹은 `liveNative()` 면 `watchPosition`·Wake Lock 대신 **열쇠만 다리로** 넘긴다(`LIVE_APP_ON=false` 면 둘 다 0) ·
      `isNativeApp()` 한 벌(다리 있음 또는 `?app=android`) — 앱 안이면 「📲 홈 화면에 추가」 숨김 · 403 device 에 「기기 풀기」 한 줄.
    · ★ 열쇠는 앱 **메모리에만**(`LiveState` · 인텐트·디스크·로그 0) · 올리기 주소는 앱에 **박혀 있다**(웹이 안 보낸다) ·
      새로 받기·앱 닫기·최근 앱에서 밀기 → 앱이 끄고 서버 stop.
    · ★ 배경 위치 권한 **없음**(합친 매니페스트로 확인) · 권한을 묻기 **전에** 눈에 띄는 공개 창.
    · 시험판만 인텐트 값 `startUrl`·`liveApi`(`http://10.0.2.2:`)를 받는다 — 에뮬레이터 측정 도구 `tests/android/device77e.sh` + `mock77e.js`(돌림판 밖).
    · 서명 열쇠는 사장님만(`android/KEYS.md`) · `.gitignore` 가 `*.jks`·`*.keystore`·`keystore.properties`·`*.apk` 를 막는다.
    · ★★ **90-Y(v390): 웹뷰는 `addView(web, MATCH_PARENT×MATCH_PARENT)`** — 크기 없이 넣으면(WRAP_CONTENT) 웹뷰 안 `100vh`·`dvh`·`svh` 가 **0** 이 되어
      `max-height:90vh` 시트·창이 화면 끝 제목 줄만 남았다(에뮬레이터 API 36 · CDP 로 실측) · `applySystemBars()`(API 30+) = 바깥 틀에 상태바·내비 막대·노치·키보드 여백 ·
      흰 바탕 · 막대 아이콘 어둡게 · 웹 `env(safe-area)` 0(두 번 안 띄움) · `textZoom` 85~**115** · 머리줄 날짜 `todayHeadHtml`(한 줄 · 430px 이하 연도 숨김 · 글 꼴은 `todayHeadText` 와 같음).
    · ★★ **90-Y2(v391): T맵 열기는 `tmapLaunch(url)` 한 벌**(운행 「T맵 출발」·완료 뒤 자동·90-U2 띠·출발 알림 창 「T맵으로 경로 확인」 `tmapGoDest`) —
      앱 = 다리 `CosroadNative.openTmap(tmap://)` → 네이티브 `openTmapUrl`(VIEW+BROWSABLE → BROWSABLE 없이 → 패키지 `com.skt.tmap.ku` → 스토어) · **확인 창 0** ·
      웹 = 누름 안 주소 이동(안드로이드 `intent://…;scheme=tmap;package=com.skt.tmap.ku;end` · 그 밖 `tmap://`) · 1.5초 뒤에도 화면 그대로면 띠 「🧭 T맵이 열리지 않았어요 — 눌러서 T맵 설치」
      (플레이·앱스토어 id431589174 · 화면이 숨겨지면 띠를 걷음 — 에뮬레이터 크롬은 T맵이 열리는 데 약 3초) · 같은 주소 2초 안 한 번 ·
      **숨은 iframe·800ms 뒤 늘 뜨던 confirm·`tmap.co.kr/tmap2/public/tmap.jsp`(404) 0곳** · 웹뷰의 `tmap:` 주소 이동도 같은 네이티브 한 벌 ·
      묶음은 iframe 대신 `tmapNavigate` 를 바꿔 끼워 잰다(`run90y2.js` · run90u·90i·90j·326) · 시험용 가짜 T맵 APK 는 저장소 밖(scratchpad · tmap:// 받기만).
  - **77-G(v342) 실시간 위치 켜기 — `_test` 먼저** (사장님 12-02 18:39 · 위치기반서비스 신고 「신청 진행 중」에서 진행)
    · 깃발 = **기관 목록**: 서버 `lib/live-core.js LIVE_ORGS = ['_test']`(+ `liveOnFor(org)`·`liveAny()`) =
      앱 `index.html LIVE_APP_ORGS = ['_test']`(+ `liveAppOn()` — 지금 업체 `getFbOrgId()` 로 판정) · `'*'` = 전체(2단계 한 줄).
      ★ 앱의 `LIVE_APP_ON` 은 **읽으면 그 판정**이 되는 접근자다(종전 코드·묶음이 그대로 읽는다 · 묶음이 `= true` 로 쓰면 목록을 `['*']`로).
      ★ 서버: 본문에 기관이 있는 push·eta·stop 은 **읽기 0** 으로 off · start 는 토큰 기관 확인 뒤 · view 는 보기 문서의 기관 ·
        `issueView`·`departBulk`(본문 기관 + 확인된 기관 두 번) 도 같은 판정.
    · 차량 연락처 = **기사 휴대폰 필수**: `carPhoneOk`·`carInUse`·`carPhoneMissing` 한 벌 · 막는 곳은 사람이 차량을 저장할 때(`saveCarsAndMembers`) ·
      ★ 쓰지 않는 빈 차량(기사명·차량번호·배정·도우미 없음 — 새 업체 기본 1~5호차)은 안 막는다 · 옛 차량은 옮기지 않고 ⚠ 표시만(호차·카드·운행 관리자·대시보드).
    · 위치 화면 경유 번호: 발급 때 그날 그 차·그 다리 지점(**아이디·좌표만**)을 토큰 문서 `stops` 에 둔다(보기마다 명단 읽기 0) ·
      view 가 `stops[{n,lat,lon,done,me}]`·`myN`·`total`·`ahead` 를 더한다(이름·주소·아이디 0 · 순서 = 운행 문서 도착 예정 차례 → 없으면 명단 차례) ·
      `car.acc` 더함 · 화면(`share/view.js`)은 번호 원·「우리」·✓·🚐(CustomOverlay)·선(열려 있는 동안만 · 정확도 100m·속도 50m/s 넘는 점 뺌 · 저장 0).
    · ★★ 위치정보법(2025.10.1판 · 시행령 2026.2.10판 — 원문 대조는 결과_77G):
      ① **이용·제공사실 확인자료**(제16조② — 자동 기록) `liveProvideLog`(서버만 · 규칙 글자 0 · `t77g.mjs`) =
         기관·차량·다리·«회원» 아이디·받는 번호 **끝 4자리**·경로·목적·시각·보존 끝(**6개월** `PROVIDE_KEEP_MS` · 판단 대기) · **좌표 0** ·
         위치 링크가 **실제로 나간** 번호만(일괄 발송 `departBulk` · 하원 PIN `leaveNotify`) · 지난 것은 `cleanOrg` 가 지움.
      ② **기사에게 제공 알림**(제19조③) — `api/live action:'provided'`(기사·도우미 · 자기 차량 · 오늘) → 운행 머리줄 `#live-prov`(60초 · `stopLive` 가 거둠 · 새 단추 0).
      ③ 동의 문구(`LIVE_CONSENT_MSG`)·안드로이드 공개 창 — 목적·제공받는 분·보유·확인자료 6개월·철회를 담았다(같은 뜻).
    · ★★ 로그인·출퇴근 **좌표 없앰**(사장님 12-02 20:02): `writeLogin(org,carId,ok,why,deviceId)` — 좌표 인자·칸 0 · 앱 `driverGetLoc` 지움 ·
      관리자 「최근 로그인」 「📍 위치 보기」 지움 · 옛 좌표 지우기 `admin-account action:'purgeLoginLoc'` 은
      ★ **사장님이 12-06 22:22 한 번 실행했다**(cleared 153 → 다시 세기 found 0) → **77-G3(v357)에 동작째 지웠다** —
        그 이름은 이제 다른 모르는 동작과 같이 400 「알 수 없는 요청이에요」(`tests/live77g.mjs` ⑤ · `live77g3.mjs` ⑤ 가 지킨다).
  - ★★ **90-G(v368 · 사장님 12-08 19:37): 아이디가 `_test` 이거나 `_test` 로 끝나는 시험 업체도 위치 켜짐** — 서버 `lib/live-core.js isLiveTestOrg` = 앱 `index.html isLiveTestOrg`
    (같은 한 줄 `/_test$/` · `LIVE_ORGS` 는 그대로 `['_test']`) · 정식 업체(끝이 `_test` 아님)는 위치 신고 수리 전이라 그대로 꺼짐 · 사장님 시험 업체 752975 = `logistics_test`.
    같은 회차: 물류·택배 요약 「도착」·운행 안내 글 = **마지막 곳 도착 예정**(`logiLastEta` · 최적화 전 「—」 · 코스 도착 칸은 학원·공공만) ·
    머리줄 업체 이름·아이콘 = `orgHeaderSync` 한 벌(서버에서 받은 뒤에도 다시 씀 — 전에는 처음 「COSROAD」가 남았다) · 403 device 글에 인앱(카톡·네이버 등)일 때만 한 줄 ·
    마스터 승인 줄 390 줄바꿈 + 업체 아이디.
  - ★★ **77-G 는 보류 가지(`hold/77g` · 13f8a4e · v342 바탕)였고 77-G2(v355)에 main 위로 옮겨 얹었다** — main 의 `(v342)` 커밋은 **82-A** 다.
    그래서 77-G 를 그 회차 커밋에 고정하는 묶음(`pw262/run77g.js`)은 **`thisRef(355)`** 를 본다(342 를 보면 82-A 판을 읽어 깨진다).
    충돌은 main 뜻 우선: 85-A 「하원 단계는 위치 꺼짐에도 출발 알림」 + 77-G 기관 목록 → `departBulk` 는 `!liveOnFor(org) && leg !== 'drop'` 일 때만 끊는다(두 번 다).
  - **77-G2(v355 · 사장님 12-06 18:37 「권고대로」 · 위치정보 관리책임자 문준식 · 010-3660-3911)** — 켜는 범위는 그대로 `['_test']`.
    · ★★ **잠시 멈춤**(제24조② 일시 중지) = `api/live action:'pause'`(열쇠 · Origin 없이도 — 안드로이드 알림줄) → 서버가 **좌표를 지우고** `paused` ·
      멈춘 동안 push 는 **받되 적지 않는다**(쓰기 0) · 보호자 view 는 **`state:'paused'`**(차 위치 0 · 번호·전화는 있음 · 「⏸ 잠시 위치를 볼 수 없어요」).
      누르는 곳 = **안드로이드 알림줄 작업 단추**(「잠시 멈춤 / 다시 켜기」 · 서비스가 Fused 요청을 떼고 서버에 알림 · 웹에 `paused|resumed`)
      + **기사 ⚙ 설정**(머리줄 ⚙ — **위치 켜진 업체만** · 다른 업체 머리줄 바이트 그대로 · 창 `drv-set-modal`). **운행 화면 단추 0**(사장님 원칙).
    · ★★ **동의 철회·다시 동의**(제24조①) = `api/live action:'consent'`(op get|revoke|grant · 기사·도우미 본인 로그인) — 철회 = 동의 칸 0 + `liveConsentOffAt` +
      **그 차량 운행 닫음** · 기록은 서버 전용 **`liveConsentLog`**(규칙 글자 0 · `t77g2.mjs` 여섯 역할 거부 · 6개월 · `cleanOrg` 청소) ·
      철회 뒤 발급은 `why:'consent'` → 위치 없는 판(77-D 그대로) · 처음 동의(start consent:true)도 grant 기록.
    · ★ 주기: 움직일 때 **5초** · 20m 안에 멈춰 있으면 **30초**(앱 `LIVE_PUSH_MS`·`LIVE_FORCE_MS` = 안드로이드 `PUSH_MS`·`FORCE_MS` = 서버 `PUSH_EVERY`·`PUSH_STILL_MS`) ·
      서버 문지기 `PUSH_MIN_MS` **4초**(5초 주기 ±1초) · 보호자 화면은 **차 보일 때 5초 · 아니면 15초** · 가려지면 멈춤.
    · 보호자 지도: **전체 노선 선**(서버 stops 를 번호 차례로 · 점선 · 이름·주소 0) + 🚐 **미끄러짐**(다음 점까지 · 500m 넘으면 바로 · 동작 줄이기면 바로) ·
      **방향**(그림은 서쪽을 봄 — 동쪽이면 좌우만 뒤집고 기울기 ±90° · 위아래 안 뒤집힘).
    · 머리줄 「📍 위치 공유 중」은 **운행 화면 맨 위**(단추 아님) · 멈춤이면 「⏸ 위치 공유 잠시 멈춤」 · 안드로이드 알림줄 「📍 위치 공유 중 — 코스로드」.
    · 마지막 지점 완료 = 공유 끝(「🎉 모든 지점 완료」 그 자리 `stopLive('done')` 한 벌 · 77-C 그대로) · 물류·택배 카드는 켜진 업체에서 완료만(77-D 그대로).
    · 처리방침 8번에 「위치정보 관리책임자」 줄 · 위치 약관 초안 빈칸은 드라이브 `코스로드77G2_…_초안.md`(게시는 사장님 확인 뒤).
    · 3D 차량 아이콘은 **시안만**(드라이브 `77G2_아이콘시안/`) — 지도는 아직 🚐. → **77-G3 에 넣었다**(아래).
    · 묶음: 스텁 `live77g2.mjs` · 크롬 `pw262/run77g2.js` · 에뮬레이터 `rulestest/t77g2.mjs` · 측정 도구(돌림판 밖) `tests/android/device77g2.sh`(+`expand77g2.js` — 조용한 알림은 접혀 있어 펼쳐 누른다).
    · ★ 안드로이드 0.3(versionCode 3) · 알림줄 단추 `ACT_PAUSE`/`ACT_RESUME` · 다리 `pauseLive(on)` · `LiveState.paused`.
  - **77-G3(v357 · 사장님 12-06 21:36 판단 · 커밋만)** — 켜는 범위 그대로 `['_test']`.
    · ★★ **철회한 기사는 다시 묻지 않는다**(77-G2 판단 ④): `api/live start` 가 `!liveConsentAt && liveConsentOffAt>0` 이면 **`why:'revoked'`** —
      `consent:true` 를 보내도 **받지 않는다**(쓰기 0 · grant 기록 0). 다시 켜는 길은 **⚙ 「위치 공유에 다시 동의」(consent grant) 하나**.
      동의도 철회도 없는 처음 기사는 종전대로 `consent` 로 묻는다 · 판정은 **서버 문서 한 칸**(앱 기기 칸 0 — 기기를 바꿔도 같다).
      앱 `liveStart` 는 `revoked` 면 **confirm 없이** 거짓 → 출발 알림은 위치 없는 판(발급 `issueView` 는 동의 칸 0 이라 `consent` — 77-D 그대로).
    · ★★ **보호자 지도 차 = 업종 3D 아이콘**(`share/view.js CAR_SVG` 넷 · 직접 그린 SVG · 원본 사본 `tests/fixtures/icons77g3/` = 드라이브 `77G3_아이콘/`):
      학원 노란 통학버스 · 공공 흰 승합(초록 테두리) · 물류 파란 화물트럭 · 택배 주황 탑차 · **위쪽 = 진행 방향** → `carTurn` 이 **`rotate(deg)` 그대로**
      (위에서 본 그림이라 뒤집기 없음) · 미끄러짐 그대로 · 그늘은 **몸통 안 + 바닥 타원**(77-G2 시안의 삐져나온 옆면·뒷면 다각형 0).
      그리는 자리 셋: 지도 위 차(44px `.tk-car-img`) · 글 줄 「마지막 위치」·「차량이 아직…」(18px `.tk-car-mini` · `carGlyph`) — 잠시 멈춤은 차 0 그대로.
      ★ **업종을 모르면(옛 토큰 · `biz` 칸 없음) 🚐** 와 77-G2 좌우 뒤집기 그대로(`_tk.carSvg` 거짓) · 지도 없는 판 `Marker` 제목도 🚐.
    · 묶음: 스텁 `live77g3.mjs` · 크롬 `pw262/run77g3.js`(업종 넷 × 390·360 × live·wait·paused · 다른 업체 기사 화면 v356 과 바이트 같음).
  - **77-H(v364 · 사장님 12-08 00:57 「권고대로」 · 위치기반서비스 신고 사업계획서 [첨부 2] ③ 기준)** — 켜는 범위 그대로 `['_test']`.
    · ★★ **받을 때마다 확인자료** `liveRecvLog/{org}_{carId}_{uid}_{YYYYMMDDHHmm(KST)}` — 차량·기사별 **1분 묶음 문서 하나**에 그 1분 동안 받은 **초 단위 epoch**(`times`)를 쌓는다
      (`LV.logRecv` · 트랜잭션 하나 · 같은 초 한 번 · 차 1대 1시간 ≈ 문서 60 · push 한 번 = 위치 쓰기 1 + 받음 쓰기 1) · 칸 = org·carId·**subject(기사·도우미 uid)**·**source(취득경로)**·
      `service:'COSROAD-LIVE'`·`recipient:''`·times·day·minute·expireAt(6개월 `PROVIDE_KEEP_MS`) · **좌표·속도·방향 0** · 실제로 적은 점만(잠시 멈춤·4초 안 거절은 0) ·
      기록이 실패해도 위치 올리기는 성공(`[LIVE_LOG_FAIL] recv` 한 줄) · 서버만(규칙 글자 0 · `rulestest/t77h.mjs` 여섯 역할 거부) · `cleanOrg` 가 6개월 지난 것을 그 업체 것만 지움 · 동의 철회 때는 지우지 않음(약관 7조).
    · 취득경로 `LV.sourceOf(UA, native)` — **운행을 여는 start 요청의 User-Agent**(push 는 안드로이드 앱이 따로 보내 UA 가 다르다) → carLive `source` 에 둔다:
      안드로이드 WebView(`; wv)`)·앱 다리(`native:true` — **안드로이드 UA 일 때만** 믿는다) = `Google(Fused Location Provider API)` · 안드로이드 브라우저 = `Google(Geolocation API · Android)` ·
      아이폰·아이패드 = `Apple(Core Location · Geolocation API)` · 그 밖 = `브라우저 Geolocation API(기타)` · 앱 `liveStart` 가 `native: liveNative()` 를 보낸다.
    · 제공 기록(`logProvide`)에 **subject·source·service** — 운행 문서(carLive)의 `by`·`source` · 운행이 없으면(위치 안 켠 차의 하원 PIN 귀가 등) 빈칸으로 남긴다 · 옛 「기사 기기(운행 중 위치)」 글은 없앴다.
    · 마스터 열람 = `admin-account action:'liveRecords'`(마스터만 · 업체·날짜·기사 uid · 좌표 0 · 번호 끝 4자리) → 마스터 패널 「📍 위치 확인자료」 한 칸(표 + CSV · `masterLiveRecHtml`) — 업체 관리자·기사 화면 0.
    · 묶음: 스텁 `live77h.mjs` · 에뮬레이터 `rulestest/t77h.mjs` · 크롬 `pw262/run77h.mjs`(진짜 api/live·admin-account 를 가짜 Firestore 로 돌려 마스터 화면에 이음).
    · ★★ **90-D(v365): Firestore TTL** — 세 기록(받음·제공·동의)에 **`expireTs`**(Timestamp · `expireAt` 과 같은 시각 · `expireOf` 한 벌 · 공식 예시대로 `Timestamp.fromDate`) ·
      `firebase-admin/firestore` 는 **그 자리에서** 받는다(못 받으면 그 칸만 빠짐 · `expireAt`·`cleanOrg` 그대로 받침) · TTL 정책은 사장님이 콘솔 Time-to-live 에서 컬렉션 그룹 셋 × 필드 `expireTs`.
      (공식: 필드는 Date and time 꼴 · 없거나 다른 꼴이면 그 문서는 건너뜀 · 보통 24시간 안에 지움 · TTL 지우기도 삭제 요금)
  - `rc-quick.js` optimize **77-C**: 응답에 **`stops:[{i,sec}]`·`endSec` 를 더했다**(로드잡이 받는 `ok·order·timeSec·distanceM` 은
    바이트 그대로 · `tests/live77c.mjs` ④가 d5868d4 판과 맞댄다). 근거는 티맵 공식 「경유지 순서 최적화」 Response —
    Point `arriveTime`(YYYYMMDDHH24MISS)·`deliveryTime`·`waitTime`·`pointType`(S·B1…·E) · 요청 `startTime`(YYYYMMDDHHMM).
    ★ 그 문서 사이트는 **JS 로 그려져** 받아 오기 도구로는 빈 껍데기만 온다 → **실제 크롬으로 띄워** 글을 읽었다.
    `sec` 는 **앞 지점 머문 시간(우리가 보낸 viaTime 600초)을 뺀 주행 초** — 앱이 「승하차 1분」(`ETA_STOP_SEC`)을 더한다.
    ★★ **90-I(v371 · 사장님 12-09): `sequential`** — 직접 정한 순서 그대로 T맵 「다중 경유지 안내」(`routeSequential30/100/200` · 공식 문서를 크롬으로 읽음 ·
      요청·응답 꼴이 최적화와 같다 · 「경유지 최적화」 FAQ 「경유지 입력 순서와 관계없이」 = 다중 경유지는 입력 순서) → 같은 `stops`·`endSec` · 200곳 넘으면 400 ·
      요금표(openapi.sk.com API 사용 요금) 다중 경유지 30 「100건 / 일 · 22원 / 건」(최적화 10 「50건 / 일 · 44원」) · `optimize` 응답 바이트 그대로 · 새 env 0.
      앱: 직접 정한 순서 = **`carState/{차량}.routeOrder["코스|요일|구간"]`**(기사·도우미가 이미 쓰는 자기 차량 문서 → **규칙 0줄** · 에뮬레이터 `t90i.mjs`) ·
      폰 칸 `tkd_route_order_<업체>`(`차량|코스|요일|구간` · 물류·택배 코스 `-`·구간 `go`) · 차량 기록 한 벌(쪼개기·합치기·차이표·얹기·없는 칸만 · `csAtSetLocal`)에 꿰었다 ·
      `getActiveStudents`·카드(`clsSt`)가 `routeOrderSort`(정한 차례 · 빠진 곳 건너뜀 · 새 곳 끝에) · 「✏ 순서 정하기」(▲▼ · 저장·취소 · 끌기 0) · 「📌 직접 정한 순서」 ·
      「↺ 자동 순서로」(확인 창) · 정한 순서가 있으면 아래 단추 「🔀 도착 예정 셈」 = `routeSeqEta`(실패해도 순서 그대로 · 직선 정렬 0) · 저장은 빠진·완료 곳 자리를 지킨다 ·
      묶음 `route90i.mjs` · `pw262/run90i.js` · `rulestest/t90i.mjs`.
    ★★ **90-J(v372 · 사장님 12-09 17:35 「가로 하고요」): 맨 앞·맨 끝 고정 + 나머지 자동** — 같은 차량 문서 **`routeFix["코스|요일|구간"] = {first, last}`**(규칙 0줄 ·
      폰 칸 `tkd_route_fix_<업체>` · 차량 기록 한 벌에 routeOrder 와 나란히) · **routeOrder 와 함께 안 씀**(하나를 저장하면 같은 칸의 다른 하나를 지움 · ↺ 는 둘 다) ·
      편집 창 고르기 둘(「직접 순서」 ▲▼ / 「앞·끝만 고정」 [맨 앞][맨 끝] · 새 머리 단추 0) · 머리 「📌 맨 앞: ○○ · 맨 끝: ○○ — 나머지는 자동」 · 단추 글 「🔀 최적화」 그대로 ·
      `routeFixOptimize` — 맨 끝만 = optimize 1(업체 출발) · 맨 앞 있음 = optimize(맨 앞 출발) + sequential(업체 출발 전 구간 도착 예정) 2 · 가운데 1곳 이하 = sequential 1 ·
      그날 빠졌거나 끝난 고정은 그 고정만 건너뜀 · sequential 실패 = 순서 그대로·도착 예정 비움 · 카드는 고정·순서가 있는 칸에서만 결과 차례(`routeCardSort`).
      위치 화면 번호: 운행 문서 `carLive.order`(아이디만 · `LV.cleanOrder` · start·eta 에 앱 `liveOrderIds()`) → `stopsView` 가 그 차례 먼저 · 없으면 종전(도착 예정 → 명단) ·
      start 에 없으면 칸 자체 0 · eta 에 안 보내면 그대로 · 빈 목록이면 비움 · 묶음 `route90j.mjs` · `pw262/run90j.js`.
    ★★ **90-K(v375): 출발 전 보호자 화면 번호도 정한 차례** — 최적화 결과·순서 저장·고정 저장 때 그 칸의 결과 차례(아이디만)를 **`carState/{차량}.routeLast["코스|요일|구간"] = {ids, at}`**(규칙 0줄 ·
      폰 칸 `tkd_route_last_<업체>` · 차량 기록 한 벌에 routeOrder·routeFix 와 나란히 · ↺ 가 지움 · `routeLastSet`) · 서버 `LV.routeLastFor`(그날 요일 · 그 구간 pick→pickup·drop→dropoff·depart→go ·
      그 아이가 든 칸 · 7일 안 · 가장 새것) — view 가 **이미 읽는 carState 문서**에서 고른다(읽기 추가 0 · api/live.js 0줄) · 운행 문서 `carLive.order` 가 있으면 그것이 먼저 · 비었으면 routeLast ·
      없으면 종전(도착 예정 → 명단) · 묶음 `live90k.mjs` · `pw262/run90k.js`.
    ★★ **90-L(v377 · 사장님 12-11 21:43): 위치 화면 = 카카오T 「안심공유」 꼴 · 도로 선은 티맵이 이미 주는 것만(추가 호출 0)** —
      rc-quick optimize·sequential 응답의 **LineString**(공식 문서 Response 예시 — Point 뒤 같은 index·viaPointId·pointType 의 선 = 그 지점으로 들어가는 길)을
      구간별로 모아 줄이고(Douglas-Peucker 15m → 전체 1,500점 이하까지 1.5배씩) polyline 6자리로 `geo:[{i, line}]`(도착 -1 · 없으면 칸 0 · 로드잡 칸 그대로) ·
      앱 `routeGeoTake` → `routeLast[칸].geo`(ids 와 같은 차례 · 7일 넘은 칸·차량당 글자 30만 넘으면 오래된 칸부터 선만 뺌) ·
      서버 `LV.routeCut` — 지금 차례 = 그 칸 ids 일 때만 · 끝난 구간 건너뜀 · 차 위치부터(300m 넘게 벗어나면 '') · 우리 다음 구간 0 · 멈춤이면 0 ·
      view 에 `route`·`minLeft`(올림 · 지나면 음수)·`startLabel`(orgDriver.destName → 토큰 문서) · 읽기 추가 0 · 도로 선 한 벌 `lineEncode/lineDecode/lineSimplify/lineCap`(화면 `share/view.js lineDecode` 와 맞댐) ·
      화면 = 위 큰 지도(58vh · 진한 실선 · 「도착」·출발 전 「출발」 말풍선 · 처음 한 번 맞춤 · 「⌖ 전체 보기」) + 아래 카드(꼬리표 · 「N분 이내에 도착해요」 · 「업체 · 1호차」 · ● 출발/● 도착) · 묶음 `live90l.mjs`·`pw262/run90l.js`.
    ★★ **90-O(v380 · 사장님 12-14 09:31 「권고대로」): 도로 선을 차 위치에서 다시 받기** — 90-L 선은 업체 출발지 기준이라 기사가 실제 가는 길과 달랐다 ·
      판단은 **서버**(`lib/live-reroute.js` · api/live push — 안드로이드가 뒤에서 올려도 된다) · 티맵 보내기·읽기는 **`lib/tmap-route.js` 한 벌**(rc-quick 도 이것 · 응답 바이트 그대로) ·
      가) 출발 알림 → 앱 `liveReroute()` → `api/live action:'reroute'`(열쇠) — 위치가 30초 안이면 바로 · 아니면 `rpend` 표시 → 3분 안 첫 push 때 ·
      나) push 가 운행 문서 `rline`(그 칸 남은 구간 · start·eta 때 차량 기록 한 번 읽어 심음 · 판단에 읽기 0)에서 **300m 넘게 연속 2번**(`roff`) · 마지막(`rat`)에서 3분 → 다시 받기 ·
      본체 `rerouteCar` — 칸 = 운행 차례(carLive.order)와 **같은 ids** · 남은 곳(끝난 곳·좌표 없는 곳 뺌 · 차례 그대로) 다중 경유지 1번(출발 = 차 GPS) →
      ★★ **90-O2: 운행 문서에만** `carLive.rgeo`(ids 차례 · 끝난 곳 빈 칸)·`rgeoIds` — 차량 기록 `routeLast.geo`(7일 보관 · 업체·기사가 읽음)는 **안 건드린다**
      (길 첫 점 = 그때 차 위치 → 운행 뒤 남으면 「운행이 끝나면 지움 · 이력 0」과 어긋남) · 운행이 닫히면 같이 사라짐 · 보기는 rgeo(차례 맞을 때) 먼저 → 없으면 routeLast · eta 로 차례가 바뀌면 rgeo 버림 ·
      하루 셈 서버 전용 **`liveReroute/{org}_{차량}`** = {day, n, at, dep:{칸:시각}}(규칙 글자 0 · `rulestest/t90o.mjs`) · 차량당 하루 **10** · 같은 칸 출발 알림 10분 · 멈춤 0 · 실패 = 종전 선 ·
      보기 화면·live-core·규칙 0줄 · 도착 예정은 그대로(앱 eta) · 묶음 `live90o.mjs`.
    ★★ **91-E: 위치 보기 단추 둘** — 「🚐 차량 따라가기」(레벨 3 · 차 가운데 · 위치 올 때마다 panTo · 켜짐 파랑 · 손 끌기·확대(dragstart·zoom_start)면 꺼짐 · 우리 움직임 0.6초는 안 셈 `trackProg`) ·
      「⌖ 전체 보기」(따라가기 끔 · `relayout()` 뒤 setBounds · 한 점이면 레벨 5 · 같은 화면이면 깜빡 `tk-flash`) · 지점 좌표 없으면 전체 보기 숨김 · 차 없으면 따라가기 숨김(`trackBtnSync`) ·
      묶음 `.tk-btns` z 10 · touch-action · 사장님 「안 됨」은 진짜 카카오 SDK·지금 판·v385 모두 재현 0(결과_91E) · 묶음 `pw262/run91e.js`.
    ★★ **90-V2(v397): 다시 받은 길의 실제 도로 시간·거리** — 같은 티맵 응답 한 번에서(추가 호출 0) `tmapParse` 가 `dist:[{i,m}]`(LineString `properties.distance` 구간 합 · rc-quick 응답엔 안 담음) ·
      `RR.runEtaOf` → 운행 문서 **`reta{id:ms}`**(주행 초 + 앞 곳마다 `STOP_SEC` 60 = 앱 `ETA_STOP_SEC`)·**`rdist{id:m}`**(차에서 누적)·`rtot{t,d,at}` ·
      eta 로 차례가 바뀌면 셋 다 버림 · 운행이 닫히면 같이 사라짐 · 차량 기록 0 · 규칙 0줄 ·
      보기 `minLeft` = `minLeftReta`(1분 넘게 지난 값은 버림) → 없으면 앱 예정 · `kmLeft`(소수 한 자리)·`kmRoad` = live 일 때만(도로 선 길이 → 없으면 직선) → 위치 화면 「약 ○km 남음」 ·
      90-P `autoDue(…, reta)` 도 reta 우선 · reroute·push 응답 `rv{reta,rdist,at}` → 앱 `liveRvTake`(`_live.rv` 에만) → 첫 남은 카드 「🧭 다음 곳까지 ○.○km · HH:MM 도착 예정」
      (받은 지 3분 안 = 도로 · 그 뒤 이 폰 위치에서 직선 「약」) · 묶음 `live90v2.mjs`·`pw262/run90v2.js`.
  - ★★ **90-W(v398 · 사장님 12-15 20:49 설계 승인 · 12-17 10:03 덧붙임 「권고대로」)**
    · **위치 동의는 사람마다** — 기사 계정은 차량마다 하나(uid 같음)라 기사가 바뀌어도 동의가 남았다 → `admin-account` 의 기기를 푸는 다섯 곳
      (`setDriverPin`·`removeDriverPin`·`unbindDevice`(기사·도우미 · 출석 기기 제외)·`setStaffPin`·`removeStaffPin`)이 `LV.consentReset` 한 벌 —
      `drivers/{uid}` 가 **있을 때만** `liveConsentAt:0 · liveConsentOffAt:0`(철회 표시도 비워 새 사람은 「처음」) · 동의·철회가 있었을 때만 `liveConsentLog kind:'reset' why:pin|pinoff|unbind`(6개월 그대로) ·
      ⚙ `consent get` 에 `none`(처음) → 「아직 동의 전 — 다음 출발 알림 때 여쭤요」(「철회함」 아님 · 단추 0).
    · **운행 끝 시각** `LV.runExpireAt(legAt, now)` 한 벌 — ★ 91-O 보정(v409)에 바뀜: **구간 30분**(`LEG_MS`) · min(구간 시작 + 30분, 그날 자정) · `RUN_EXT_FROM`·`runExtOn` 은 없앴다 ·
      start 가 정하고 **push 가 받을 때마다 민다**(잠시 멈춤 push 는 안 민다) · push 응답 `expiresAt` → 웹 `liveExpTake`·안드로이드 `LiveState.until` 이 끝 타이머를 다시 건다(웹은 안드로이드면 타이머 0) · 보기 토큰 VIEW_MS 그대로.
      ★ 91-O 보정: 시행일 칸은 비워 두었다(`location-terms.html` 부칙·맨 아래 · `LEGAL_NOTICES` loc1224 제목·until — 앱·홈 둘 · `tests/fixtures/location77g3.md`) — 날짜는 사장님이 정한다(코드의 날짜 장치 0).
    · **다시 열면 이어 가기** — `api/live action:'resume'`(기사·도우미 로그인 · check|go) · 열림 = 끝 안 남·열쇠 있음·오늘·끝 시각 전·연 사람(by) = 나 ·
      go = **같은 runId** · 새 열쇠 · 잠시 멈춤 풂 · 동의가 지금 없으면 `why:'consent'`(앱은 처음 출발처럼 묻는다) · 그만 = 종전 stop(로그인 갈래) ·
      앱 `liveResumeCheck`(들어온 뒤 한 번 · 첫 동기화 전이면 2초씩 열 번) → 창 `live-resume-modal`(뒤로 = 그만) · `liveAdopt` 한 벌(처음 시작과 같은 길) ·
      안드로이드: 새로 받기·앱 닫기·최근 앱 밀기 = 서버 **잠시 멈춤**(끝 아님 · 다시 열면 묻는다 · 안 열면 30분 뒤 서버가 닫음) · 시간·권한 끝은 종전 stop.
    · 글: 위치 약관 3조·4조 3항·부칙(공고 12-17 · 시행 12-24 · 종전 `location-terms_20261215.html`) · 처리방침 9-1·2번·3번 · 동의 글 「2시간」 줄(동의 판 번호 0 · 다시 동의 0) · 안드로이드 공개 창 ·
      이용약관 체험·구독 → 이용권·자동 결제 없음(불리한 변경 → 제3조 30일 → 시행 2027-01-16 · 그전 승인 업체는 종전 `terms_20261104.html`) · 홈 챗봇 환불 문답 → `node lib/build-helper-kb.js`.
    · 묶음 `live90w.mjs`·`pw262/run90w.js` · 규칙 0줄 · 새 env 0.
    ★★ **90-W 덧붙임 2(사장님 12-17 13:35 · 위 「30분씩·10시간」과 「이어 갈까요?」를 바꿈)**: 운행 = **그날 첫 출발 알림 ~ 남은 곳 0(마지막 완료)·퇴근·「끄기」** · 시간 상한 없음 · **안전 상한 자정**
      (`runExpireAt` = 시행일 전 시작 + 2시간 · 뒤 `kstDayEnd(시작)`) · push 가 **1분에 한 번**(인스턴스 기억 `_remChk` · 차량 기록 읽기 1) `LV.allStopsDone`(차례 `order` 가 모두 `stopDone`)이면 `closeRun` → 응답 `ended:'done'`
      → 웹 `stopLive('server')` · 안드로이드 `endBy("server")` · 받는 분 링크(VIEW)도 시행일부터 **자정 상한만**(그 곳 완료 = done 은 77-C 그대로) ·
      다시 열면 **묻지 않고** resume go(같은 runId) → 머리 「📍 위치 공유 이어 가는 중 · HH:MM · [끄기]」(`liveStopAsk` 확인 창 → stopLive) · 창 `live-resume-modal` 없앰 ·
      안드로이드 MAX_MS 24시간(안전망) · 글(위치 약관 3조 2항·처리방침 9-1·동의 글·공개 창) = 「그날 첫 거래처 출발부터 마지막 거래처 완료(또는 퇴근·공유 끄기)까지 · 받는 분 화면은 그 거래처 완료 때 닫힘 · 자정을 넘기지 않음」.
    ★★ **91-H(v403 · 올리기 전 마무리)**: 약관 변경 공고 = **`LEGAL_NOTICES` 한 벌**(앱 index.html · 홈 home.html 바이트 같음 · 묶음이 맞댐 · {until} 날이 되면 저절로 내림 — 위치 12-24 · 이용약관 01-16) ·
      홈 맨 위 띠(펼침 · ✕ = 그날만 `cos_home_notice_off` · 기기 설정) · 앱 관리자 현황 맨 위·기사 운행 화면 맨 위 한 줄(`legalNoticeLine` · 기사는 위치만 · 누르면 `legal-notice-modal`) ·
      이용약관 부칙 ①01-16 시행 ②**12-17 이후 새 신청은 신청 때부터** ③그전 승인은 시행일 전까지 종전 ·
      운행 차례 늘: `liveRunOrder`(정한 차례 → 없으면 오늘 카드 차례 · 뺀 곳·하원 안 타는 분 빼고 · start·eta) · 「나중에」 = 그날 한 번(`cos_lcm_later_<업체>` = 날짜 · 업체 자료 · logout 에서 지움) · 묶음 `pw262/run91h.js`.
    ★★ **91-I(v404 · 사장님 12-18 11:54·12:15): 받는 분 화면 — 점선 없음 · 한 번 나온 실선은 운행 끝까지** (원인 = 91-H 뒤 첫 곳 완료 → `optimizedOrder=null` → 카드 차례를 보냄 →
      서버 eta 가 「차례 바뀜」으로 rgeo 를 지우고 · 그 차례에 맞는 routeLast 칸이 없어 `rerouteCar` 가 noslot → 늘 점선 · `live91i.mjs` ⓪ 이 eade8d3 로 재현) ·
      앱 `liveRunOrder` = 정한 차례 → **오늘 결과 차례(routeLast)** → 카드 차례 · 서버: eta 는 **rgeo 를 안 지운다**(새 선 받을 때까지) · `rerouteCar` 는 칸이 없어도 운행 차례로 받는다(셈 칸 `run|구간`) ·
      push `needFill`(rgeo 없거나 차례 다름 · rat 3분 · rfill 10분 · 하루 10번) · view 는 rgeo 가 있으면 그 차례로 자르고 벗어나도 자르지 않은 선(`routeCut(...loose)`) · 멈춤은 선 0 그대로 ·
      화면(정정 2): 77-G2 보라 점선·77-G 지나간 길 얇은 선 **그리기 0**(pathOk 째 지움) · 선 받기 전 「🛣 길을 불러오는 중이에요」(`#tk-roadnote` · live 일 때만) · 받은 실선 기억 `_tk.roadKeep`(비어 오면 그대로 · 끝이면 지움) ·
      옛 묶음 live90o·live90v2 는 그 회차 api·lib 로 돈다(`git archive`) · 묶음 `live91i.mjs`·`pw262/run91i.js`.
    ★★ **91-J(v405 · 사장님 12-18 14:01): 차량 「🛣 경로 차종」 → 티맵 경로** — 표 한 벌 **`lib/route-veh.js`**(서버 `ROUTE_VEH`·`TRUCK_RANGE`·`vehClean`·`vehBody`) = 앱 `index.html ROUTE_VEH`·`TRUCK_RANGE`(묶음이 맞댐) ·
      값 `cars[].routeVeh = {k, w, h, load, total, len}`(k: van·t1·t25·t5 · 없으면 승용 기본) · 화물 = searchOption 17 + truckType 1 + 제원 다섯(cm·kg · T맵 범위 밖이면 저장 막음 · 서버는 표준값) ·
      ★ **값이 없으면 티맵 본문이 종전 바이트 그대로**(searchOption '0' · carType '4' — rc-quick 은 로드잡 공용) · `tmapRouteFetch` 는 `q.veh` 로 받는다(`...vehBody(q.veh)`) ·
      화면은 최적화·순서 셈 네 자리에 `veh: routeVehNow()`(없으면 JSON 에서 빠짐) · 위치 서버는 운행을 열 때 `RR.carVeh`(data/cars 읽기 1)로 `run.veh` 에 담아 다시 받기·채우기가 같은 값(push 읽기 0) ·
      기사 사본(차 한 칸)에 `routeVeh`(없으면 칸 0) · 화물 차 기사 「T맵 출발」 위 「🚚 T맵 앱 설정 → 차종을 화물차로 맞춰 주세요」(`#truck-hint` · ✕ = 기기 칸 `tkd_truckhint_off` 그날) ·
      「차종」 글 칸(운행기록부 `model`)은 그대로 · 규칙 0줄 · 묶음 `veh91j.mjs`(4a68528 판에 고정)·`pw262/run91j.js`.
    ★★ **91-N(v408 · 사장님 12-18 18:16 「권고대로」): 작은 보완 묶음 + 완료 되돌리기**
      · 경로 차종: 코스로드 차량은 고른 값이 없어도 **`{k:'car'}`(승용 · carType 1)** 를 보낸다(앱 `routeVehNow` · 운행 서버 `RR.carVeh`) · **veh 가 아예 없는 본문(로드잡)만 종전 0·4**(e4bdadc 와 바이트 같음) ·
        5톤 carType **3**(대형) · 2.5톤·5톤 차량 카드 「⚠ 총중량은 추정값 — 자동차등록증 「차량총중량」으로」.
      · 학원·공공 **등원**(pick) 다시 받기 = 도착지 **업체 주소**(`orgInfo.destLat/destLon` · 경유 = 남은 곳 전부 · 티맵 호출 수 같음) → 운행 문서 `rdest`(그 구간 선 · 화면엔 안 그림) ·
        `reta`·`rsec` 에 **`__org`**(`RR.DEST_ID` = 앱 `ETA_DEST_ID`) · `runEtaNow` 가 그 구간도 셈 · 앱 위 「도착」·순서 목록 「🏫 도착」 = `etaSummaryArr`(운행 중 서버 값 · 아니면 코스 도착) ·
        카드 예정에는 `__org` 를 안 넣는다 · 하원·물류·택배·업체 좌표 없음 = 종전 · ★ 마지막 곳 완료 = 운행 닫힘(90-W)이라 그 뒤 「도착」은 계획.
      · 기사 날씨 카드 ✕ → 같은 자리 「🌤 날씨 다시 보기」(`wxDrvReopenHtml` · 기기 칸 같은 하나) · 대시보드 「❌ 미탑승」 이름 옆 「↩」(`dashRideIn` → `rideOffApply` 등원 칸 · 오늘 뺀 «회원»만).
      · ★★ **완료 되돌리기 5분**(4업종 · 하차·픽업·납품·배송) — 운행 카드 「✅ 완료 n곳」 접힘 위 「↩ 완료 취소(5분)」 · 창 = 그날 **기록 시각(분) + 5분**(`DONE_UNDO_MS` · 새 칸 0) ·
        확인 창 → 완료 기록을 **지우지 않고 「그날~u」**(`DONE_UNDO_MARK`)로 · 완료 시각 칸은 지움 · 픽업은 `tkd_pick_at` 에 「~u 날짜」 + `rideOffApply`(켬) ·
        「오늘 완료」 판정이 앱·서버·위치 화면 **모두 `=== 오늘`** 이라 안 끝난 곳으로 읽힌다(받는 분 링크 done → live · `allStopsDone` 안 닫음) ·
        **다시 완료하면 `doneWasUndone` 이 보고 완료 알림톡·다음 곳 출발 알림 0**(이미 나간 알림은 되돌리지 않는다) · 위치 공유가 끝났으면(마지막 곳) 그날 출발 알림을 눌렀던 기사 화면에서 다시 켠다.
        ★ 「완료」 값을 새로 쓸 때 **참거짓(`if(dropDone[id])`)으로 읽지 말 것** — 「~u」가 참이 된다(지금 읽는 곳은 전수 `===` · `tests/n91n.mjs` ③).
      · 묶음: 스텁 `n91n.mjs` · 크롬 `pw262/day91m.js` 넓힘(학원 하원 줄 · W6 업체 도착 · 완료 실제 누름 + 알림톡 스텁 · 완료 취소 · 운행 중 빼기·넣기 · 계획 + 공유 끔 「(계획)」 · 대조 `COS_DAY_REF=e4bdadc`).
    ★★ **91-O 보정(v409 · 사장님 12-21): 위치 공유는 구간마다 30분** — 원인(조사): 시행일 전 운행 끝 = 시작 + 2시간이고 끝나면 앱이 **말없이** `stopLive`(타이머 · push 410) ·
      완료는 다음 곳 출발 알림만 보내고 공유를 다시 열지 않았다 · 보기 토큰도 2시간(`VIEW_MS`)이라 받는 분은 「expired」.
      · 시작 = 출발 알림(그대로) + **완료 때 남은 곳이 있고 오늘 차례 기록(`departChain`)이 있으면** `liveLegOn(아이디, 구간)`(완료 셋: `toggleStudent` 태움 · `sendDropoffDone` · `sendDeliveryDone`) ·
        끝 = 30분 · 남은 곳 0(90-W) · 퇴근 · 끄기 · 자정 · push 는 끝을 **안 민다**.
      · 서버 `api/live action:'leg'`(열쇠) = 이어 가기(끝만 지금 + 30분) 또는 **구간 끝 운행 되살림(같은 runId · 링크·90-P adep 그대로)** · 읽기 1 쓰기 1 ·
        구간 끝 = `stop why:'time'`(또는 옛 앱이 끝 시각 뒤 why 없이) → `legEndDoc`(열쇠·차례·eta·reta·adep·asent·veh 남김 · 좌표·rgeo 0 · `endWhy:'leg'`) · 그 밖 stop·로그인 stop 은 종전 닫음.
      · 받는 분: 구간 끝·끝 시각 지남 + 그 곳 안 끝남 = **`state:'shareoff'`**(차 0 · `eta` HH:MM = reta → eta · 전화) → 「📍 위치 공유가 끝났어요 · 도착 예정 HH:MM」 · 화면은 계속 물어 다음 구간에 다시 live · 보기 토큰 = 그날 자정.
      · 기사 띠 `liveEndBandHtml`(운행 화면 맨 위 · `_liveEnd` 메모리) 「📍 위치 공유가 끝났어요(30분) — 다음 완료 때 다시 켜져요 · [지금 다시 켜기]」(`liveRelight(true)`) · 끄기는 「껐어요」 · 공유 중 머리 「· HH:MM까지」.
      · **공유 없을 때 「🔀 도착 예정 셈」 = 지금 기준** `etaCalcNow`(그날 하나라도 끝났거나 출발 알림 뒤 · 폰 위치 `etaPosOnce` 8초 → 마지막 완료 곳 → 종전) · sequential 1번 · 하루 10번(`tkd_etanow_<업체>` · 업체 자료) ·
        `_etaPlan.base = 지금` · 꼬리 「(HH:MM 셈)」(`etaTagText`) · routeLast 안 씀 · 그 폰에만.
      · 안드로이드: 제 타이머로 끝나면 stop 에 `why:'time'`(APK 다시 빌드 필요 · 옛 APK 는 서버의 「끝 시각 뒤 why 없음」 판정이 받침).
      · 글: 위치 약관 3조 2항 · 처리방침 9-1 · `LIVE_CONSENT_MSG` 보유 줄 · 안드로이드 공개 창 · `LEGAL_NOTICES` · 문답 둘 → `node lib/build-helper-kb.js`.
      · 묶음: 스텁 `live91o.mjs` · 크롬 `pw262/run91o.js`(받는 분 「공유 끝」 업종 넷) · `pw262/day91m.js` 넓힘(30분 띠·구간 끝·shareoff·완료 되살림·끄기·지금 기준 셈 · 대조 `COS_DAY_REF=f0ddd67`).
    ★★ **91-P(v410 · 사장님 12-21 20:33 「권고대로」): 91-O 보정 마무리** — 위치 약관·처리방침·원문 사본 **공고 2026-12-21 · 시행 2026-12-28** · 공고 띠 `LEGAL_NOTICES` = **`loc1228`**(until 12-28 · 「12월 24일 시행분을 고쳐」 한 줄 · 앱·홈 바이트 같음 · 12-24 띠는 이것으로 바꿈 · 이용약관 01-16 그대로).
      ★ 올리는 날이 밀리면 하루씩 미룰 자리: `location-terms.html` 부칙·맨 아래 · `privacy.html` 맨 아래 · `tests/fixtures/location77g3.md` 부칙 · `LEGAL_NOTICES` loc1228 제목·until(앱·홈) · `tests/live91p.mjs` ③.
      · 「지금 기준」 셈 값을 차량 기록에 — `carState/{차량}.etaCalc["코스|요일|구간"] = {day, at, eta:{아이디:HH:MM}}`(규칙 0줄 · 차량 기록 한 벌 아홉 자리에 departChain 과 나란히 · 기기 칸 `tkd_eta_calc_<업체>` 오늘 것만 · logout 지움) ·
        `etaCalcNow` 성공 뒤 `etaCalcPut(base)` · `etaRecalc` 차례 = 서버 값(공유 중) → 셈 기록(이 폰 계획이 더 새것이 아니면) → 계획 · 꼬리 한 벌 `_etaCalcAt` 「(HH:MM 셈)」 · `renderDrive` 가 계획 없어도 셈 기록이면 다시 셈(관리자·다른 기기).
      · 받는 분 공유 끝 — 운행 문서 `retaAt`(push 다시 셈·다시 받기)·`etaAt`(앱 예정 받은 때) · `legEndDoc` 이 남김 · shareoff 응답 `etaAt`(ms · 모르면 0) → 화면 5분 넘으면 「(N분 전 예정)」(`.tk-ago` · 15초마다 다시 그려 저절로 늘어남).
      · 묶음: 스텁 `live91p.mjs` · 크롬 `run91o.js` ④ · `day91m.js` 「91-P 셈 공유」(기사 차량 문서 → 관리자 mergeCarState 길 · 대조 `COS_DAY_REF=11cff7c`).
    ★★ **91-Q(v411 · 사장님 12-21 21:20 다섯 가지)**
      ① **운행 최종 도착지 = 회사(기본)** — 회사 = 업체 설정 「🏢 최종 도착지」(`finalName·finalAddr·finalLat·finalLon` · 비우면 도착지 주소) · 한 벌 `retDest()`·`retOn()`·**`routeEnd()`**(등원 학원·공공 = 업체 주소 · 하원·물류·택배 = 켜져 있으면 회사 · 없으면 종전) ·
        네 곳이 **끝점만** 바꾼다(최적화·정한 순서 셈·앞끝 고정·지금 기준 셈 · 티맵 호출 수 같음 · 결과 차례에 회사 0) · ★★ **끝점이 그 요청 출발지와 100m 안이면 안 쓴다**(`retNear`·`routeEndOrg`·`routeEndFrom` · 서버 `nearCo`) — 티맵은 출발 = 도착을 거부(022004) · 기본(회사 = 업체 주소)에서는 업체 출발 최적화 끝점은 종전이고 회사 구간은 91-R ⓑ 경로 셈 1번(운행 중은 셈·위치 서버) · 도착 예정 칸 `ETA_DEST_ID`(`__org`) · 위 「도착」·「회사 도착 예정」(`etaArrCo`) ·
        순서 목록·카드 끝 고정 줄 `retRowHtml`(수에 안 셈 · 완료 단추 0 · 편집 중 0) · **끄기↔켜기 같은 자리** `retToggle` = 차량 기록 `carState.retOff["코스|요일|구간"]={day}`(그날 · 아홉 자리 · 기기 칸 `tkd_ret_off_<업체>` · logout 지움) ·
        마지막 곳 완료 뒤 T맵 = 회사(`openTmap` 남은 곳 0) · 위치 서버: start·eta 에 `ret` → 운행 문서 `ret`(legEndDoc 남김) → `rerouteCar` 끝 = 최종 도착지 → 업체 주소(`orgInfo.finalLat/Lon`) · 받는 분 0 ·
        기사 요약 `ORG_DRIVER_KEYS` 에 final 셋(규칙 0줄) · 설정 검색은 `searchDestAddr('final')`(같은 함수 · 칸 앞붙이).
      ② 요일 탭 `dayTabReveal` — 탭 줄 **자기 scrollLeft 만**(scrollIntoView 는 위아래도 움직여 안 씀) · updateTabs·처음 그릴 때·보일 때.
      ③ 달력 색 한 벌 `calHoliday`·`calDayColor`(`CAL_RED`·`CAL_BLUE`) — 일·공휴일(TAX_HOLIDAYS + 그달 임시공휴일) 빨강 · 토 파랑 · 달력 다섯(근태·«출결»·수납·세무·거래명세서) · 운행기록부 표·엑셀은 문서 색(#CC0000) 그대로 공휴일 더함 · 급여상세는 90-K 그대로.
      ④ 입력 중 운행 화면 다시 그리기 미룸 `rdDefer`(운행 화면 안 글자 칸 포커스 · 누른 뒤 1초·고르기 칸은 바로 · 포커스 빠지면 한 번) · 품목 칸 포커스 `invFocusScroll` = nearest(가운데로 안 옮김).
      ⑤ 입력창에서 시작한 끌기 → 새로고침 0: 웹 `overscroll-behavior-y: contain`(포커스·손댄 동안만) · APK 주입 touchstart 가 입력창이면 `setScrollUp(true)` · 당겨서 새로고침은 그대로 · APK 0.5(versionCode 6).
      · 묶음: 스텁 `live91q.mjs` · 크롬 `pw262/run91q.js`(업종 넷 × 360·390).
    ★★ **91-R(v412 · 91-Q 마무리)** — ① 위치 약관 날짜 하루 밂: **공고 2026-12-22 · 시행 2026-12-29** · 공고 띠 **`loc1229`**(until 12-29 · 「12월 24일 시행분을 고쳐 12월 29일부터 시행」 · 앱·홈 같음) — 일곱 자리는 91-P 줄 그대로.
      ② ⓑ **`retLegAfterPlan()`** — 계획에 회사 도착이 없으면(끝점이 출발지 100m 안이라 빠진 경우) 「마지막 곳 → 회사」를 rc-quick **`route`**(티맵 자동차 경로 · 최적화 아님)로 **1번** → `_etaPlan.sec[ETA_DEST_ID]` = 마지막 곳 초 + 머묾 + 경로 초 ·
        부르는 곳 넷(최적화·정한 순서 셈·앞끝 고정·지금 기준 셈)이 계획을 만든 **직후만** · 회사로 끔·이미 끝점이면 0 · 그날 계획 칸(tkd_eta_plan)에 남아 다시 그리기·1분 다시 셈은 0 ·
        실패 = 계획 그대로 · `coFail`(계획 칸 `cf`) → 회사 줄 「예정 못 셈」 · 최종 도착지를 바꾸면 옛 끝점 계획 버림(`saveOrgInfo`).
      ③ 차고 줄 예정 빠짐 원인(4dfb39f): 끝점이 빠진 계획(__org 없음) + 「도착」 칸이 마지막 곳 시각으로 조용히 떨어짐(10845) + 셈 기록 갈래가 __org 를 버림(11692) →
        회사 줄 「⏱HH:MM 도착 예정」 · 「도착」 = 회사로 켬이면 **회사 도착만**(없으면 —/–) · 셈 기록 갈래도 __org · 묶음 스텁 `live91r.mjs` · 크롬 `pw262/run91r.js`(⓪ 옛 판 그대로 띄움 · `COS_RUN91R_ALL_OLD=1` 대조).
    ★★ **91-S 정정3(서버만 · 버전 그대로 412)** — 운영 티맵 1100 원인 찾기: rc-quick 거절 때 `[TMAP_REJECT]` 한 줄(action·sname·ename·앱이 보낸 veh·경유 수·**티맵에 실제로 간 차종 칸** `vehBody`·상품·startTime·코드 · 키 0 · 묶음 `rcq91s.mjs`) ·
      경로 고침은 원인이 나올 때까지 넣지 않는다 · 측정 도구(돌림판 밖) `pw262/tool91s_bodies.js`(f0ddd67·8eacbf3 본문 나란히 — 업체 출발 셈은 바이트 같음 · 지금 기준 셈은 sname 만) · `pw262/tool91s_reload.js`(크롬 안드로이드 흉내 — 🔀·출발 알림 새 문서 0).
    ★★ **91-T(v413)** — ① 실제 T맵 4번(사장님 승인 · 운영 rc-quick · 12-22 03:19 UTC): route 1개 · sequential 경유 1개(트라고·김포·평택 각각) **모두 성공** → 거절은 「어떤 한 곳」·「다중 경유 상품 전체」가 아니다 ·
      거절된 일곱은 모두 경유 3~5개 + 평택·김포가 함께 들어감 → 원인 **못 가림**(더 부르지 않음 · 다음 가릴 것은 결과_91T).
      ② 셈 실패가 「새로고침」처럼 보이던 것 — 실패 길 넷이 차례·계획을 지우고 `renderDrive()` + 안내는 `#app-content` 맨 위 5초(아래를 보던 사람 눈에 안 보임) →
      **실패 = 있던 차례·계획·도착 예정 그대로(다시 그리기 0)** · 계획이 없던 🔀 만 종전 직선 정렬 · 안내는 토스트 `routeFailShow`(id route-fail · 7초) · 까닭 `tmapFailWhy`(「T맵이 요청을 거절했어요(1100)」·「서버에 연결하지 못했어요」) ·
      앞끝 고정 예정 셈(eta) 실패만 새 차례로 그리고 옛 예정을 뺀다(옛 차례 예정이라 안 맞음) · 묶음 크롬 `pw262/run91t.js`(⓪ 57f2d32 판 재현 · `COS_RUN91T_ALL_OLD=1` 대조).
    ★★ **91-U(v414 · 사장님 12-22 15:25)** — 운영 1100 의 확인된 까닭: 「경로 차종」 **화물**(1톤·2.5톤·5톤)로 보낸 다중 경유 셈(06:20 `[TMAP_REJECT]` · 승용으로 바꾸면 됨) ·
      보낸 칸은 공식 규격(다중 경유지 30·최적화 10 문서 표 — searchOption 17 · carType 1~5 · truckType 1 · 제원 다섯 범위)과 맞아 **어느 칸인지는 못 가림**(A 1·2 는 veh 로 본문을 못 만들어 멈춤 · 실제 0) →
      **안전 장치 한 벌 `lib/tmap-route.js tmapRouteFetchSafe`** — 화물로 보낸 요청이 4xx 면 승용 꼴({k:'car'})로 **한 번만** 다시(5xx·승용·veh 없음은 다시 0) · rc-quick 응답 `vehFallback:'car'` + `[TMAP_REJECT]`(retried·retryOk) ·
      위치 서버 `rerouteCar` 도 같은 한 벌(`[REROUTE_VEH_FALLBACK]`) · 앱 셈 넷 `vehFbMark` → 꼬리 「(승용 기준 셈)」(계획 칸 `vf`) + 알림 한 번 · 로드잡(veh 없음) 본문·응답 바이트 그대로 ·
      91-U0(실제 2번): 끝과 같은 좌표 경유·출발 70m 경유도 받음 → 「끝과 100m 안 경유」 규칙 넣지 않음 · 묶음 스텁 `veh91u.mjs` · 크롬 `pw262/run91u.js`(`COS_RUN91U_ALL_OLD=1` 대조).
  - ★★ **90-Z(v399 · 사장님 12-15 23:11·23:14): 기사 위치 동의는 「로그인 때 한 번」 · 한 페이지 모달** — 근무 시작 때 회사가 서면·구두로 미리 알린다 →
    로그인 직후 `liveConsentLogin`(위치 켜진 업체 · 기사·도우미 · 첫 동기화 전이면 2초씩 열 번) → `consent get` → **none 일 때만** 모달 `live-consent-modal`(제목·업체·차량 · 본문 = `LIVE_CONSENT_MSG` 줄 그대로 · 약관 전문은 모달 안 iframe 펼침 · 앱이면 「위치·알림 허용」 미리 한 줄 ·
      [동의하고 시작] [나중에] · 뒤로 = 나중에) → 같은 서버 길 `consent grant`(새 칸 0) → `livePermsAsk`(앱 다리 `askLivePerms` = 시스템 권한 창만 · 웹 `getCurrentPosition` 1회 · 값 버림 · 올리기 0) → 그다음 90-W 이어 가기 ·
      철회한 사람(off)은 로그인 때 안 묻는다(77-G3) · none·off 는 운행 화면 맨 위 「📍 위치 공유 동의 안 함 — [동의하기]」(`liveHeadHtml` · 같은 모달) ·
      출발 알림 받침·⚙ 다시 동의도 **같은 모달**(`confirm(LIVE_CONSENT_MSG)` 0) · 90-R `_liveAskEnd` = 모달 답·권한 답 때 · 동의 글 바이트 그대로(다시 동의 0) ·
      관리자 차량 카드 「📍 위치 동의: 동의 시각 / 철회함 / 아직 안 함」(위치 켜진 업체만 · `driverInfo` consentAt·consentOff) · 위치 약관 4조 1항·처리방침 9-1(90-W 와 같은 판 12-17·12-24) ·
      묶음 `live90z.mjs`·`pw262/run90z.js` · 규칙 0줄 · api/live.js 0줄.
    앱 도착 예정은 `etaPlanFromOptimize`·`etaRecalc` 한 벌 · 기준 = 「출발 알림」 누른 때(`_departAt`) → 없으면 코스 출발 ·
    칸이 없으면 **고르게 나누지 않고** 「도착 예정 정보 없음」.
  - `helper-chat.js` 코스 AI(Anthropic Messages · `claude-haiku-4-5`) — ★★ **88-A(v356): 실패를 조용히 삼키지 않는다**
    · 기록 한 줄 — 성공 `[AI_OK] ms= in=tok out=tok`(사용량 숫자만) · 실패 `[AI_FAIL] kind= status= msg=`(Anthropic 오류 글 200자 · **키·질문·답 0**) ·
      kind = `aiKind()` 한 벌: credit(「credit balance」 글귀) · auth(401·403) · rate(429) · overload(529) · server(5xx) · bad_request(그 밖 4xx) ·
      timeout(25초 `AbortSignal`) · parse(JSON 아님) · empty(빈 답) · nokey(환경변수 없음).
    · 응답에 `reason`(= kind) 한 칸 — **사용자 글(message)은 그대로**(앱은 종전처럼 문답표 없음 글로 떨어진다 · 앱 0줄).
    · 운영 상태 **`sysHealth/ai`**(서버만 쓰기 · 규칙 **마스터만 읽기**) — credit·auth·nokey 실패면 `{lastFailAt, kind, count24h}` ·
      성공이면 `{lastOkAt}` · 둘 다 **한 시간 한 번**(인스턴스 기억 + 문서 시각 · 쓰기 실패는 답을 막지 않는다) ·
      마스터 화면 맨 위 빨간 줄 `aiHealthHtml`(마지막 실패 > 마지막 성공일 때만) · 업체 관리자 화면엔 없다 · 문자 알림 **없음**(기본 끔 · 사장님 승인 뒤).
    ★★ **89-A(v358 · 사장님 12-07 03:43 「권고대로」): 프롬프트 캐싱 · 안전 질문 범위 · 홈 챗봇 AI · 문답 고르기 엄격**
    · system 은 **블록 셋** `buildSystemBlocks` — ① 규칙 ② `=== 지식 문서 ===` + **`cache_control:{type:'ephemeral'}`** ③ 역할 한 줄(캐시 **밖** — 관리자·기사·방문자가 같은 캐시를 쓴다).
      근거 = Anthropic 공식 「Prompt caching」(platform.claude.com): Haiku 4.5 **최소 4,096 토큰**(모자라면 오류 없이 안 됨) · 기본 5분(쓸 때마다 무료로 다시 5분) ·
      값 = 기본 입력 $1 × 쓰기 1.25 · 읽기 0.1 · `input_tokens` 는 **캐시 지점 뒤** 토큰만(합계 = read + write + input) · beta 머리말 필요 없음.
      `[AI_OK]` 줄 = `… cache_read=Ntok cache_write=Ntok src=app|home`(실패 줄도 `src=`).
      ★ 앱 지식은 **업종마다 글이 다르다**(용어 바꿈 · 머리 한 줄) → 캐시도 업종별 · 5분 안에 같은 업종 질문이 와야 읽기다(드물면 쓰기 1.25배만 나간다 — 보고문 비용 표).
    · 범위(C): 사용법 + **통학·운송 안전·운행 상식** · 법·과태료·의료는 일반 안내 + 「관계 기관 확인」 · 법 조문·금액·숫자 지어내기 금지 · 그 밖 사양.
    · 홈(D): `src:'home'` → 역할은 **서버가 방문자로**(본문 role 무시) · 지식 문턱 **2만 자** · **홈 몫 하루 100**(`lib/rate-limit.js DAY_CAP['helper-chat-home']` —
      전체 200 **안의 일부** · 홈 요청은 둘 다 센다) · IP 제한은 같은 `helper-chat` 칸 · 질문 500자 · **한 번에 한 질문**(이력 받지 않음).
      홈은 문답에 없거나 약하면 「준비된 안내에 없네요」 + **「🤖 코스에게 물어보기」(누를 때만)** · 기기 칸 `cosroad_home_ai_used`(하루 10 · **기기 설정** · 로그아웃 짝 아님).
    · 문답 고르기(A) — **앱·홈 같은 몸통** `HELPER_MATCH`·`helperKeyHit`·`helperScore`(`tests/ai89a.js` 가 두 파일 바이트를 맞댄다):
      제목 그대로 → 그 문답 · 짧은 키가 **긴 낱말 속에 묻히면**(「통학차량」의 「차량」) 안 셈 · **흔한 낱말**(`common`)만 맞으면 약함 → 앱은 바로 AI · 홈은 단추 ·
      **예시·고르기 단추는 `helperAsk(…,1)`(trusted) — 종전 고르기 그대로**. 문답 답 아래 「🤖 코스에게 그대로 물어보기」(앱·홈 · 누를 때만 AI).
      ★ 새 문답 키를 넣을 때 「안전」처럼 **AI 가 답해야 할 질문을 가로채는 낱말**은 넣지 않는다(안전 질문이 사용법 문답으로 빠진다).
    ★★ **90-C(v362 · 사장님 12-07 19:34): 답 범위 셋** — 1) 앱 사용법(지식 안에서만) 2) 통학·운송 안전·운행 상식(그대로) 3) **업체 운영 일반 상식**
      (세무·급여·노무·자동차·복지·지원·법 일반) — 일반 안내 수준 · **해마다 바뀌는 숫자는 확실치 않으면 말하지 않고** 말하면 「(○○년 기준 · 바뀌었을 수 있어요)」 ·
      조문·금액 지어내기 금지 · 답 끝에 **질문에 맞는 기관 한 줄**(국세청·고용노동부·근로복지공단·세무사·노무사·변호사) · **개별 사안은 결론 대신 따질 점·물을 곳** ·
      앱 화면은 지금 업종 기능만(89-C). 규칙 블록 ① 한 벌(역할 셋 같음 · 캐시 꼴 그대로) · MAX_TOKENS·횟수 제한 그대로 · 앱 자기소개 4-1 같이 고침 → 지식 사본 다시 만듦.
      홈·공유 화면엔 범위 설명 글이 없다(고칠 자리 0) · 묶음 `tests/ai90c.js`(v361 대조) · `pw262/run90c.js`.
    ★★ **89-B(v359 · 사장님 12-07 07:16): 지식 문서는 서버 사본 `lib/helper-kb.js` — 화면은 이름 `kb` 만 보낸다**
    · `kb` = academy·public·logistics·delivery(앱 `getBizType()`) · home(홈) · 모르는 이름 **400(호출 0)** · 이름이 없으면(옛 화면) 홈 home / 앱 academy.
    · 본문 `knowledge`·`app`·`name` 은 **와도 쓰지 않는다** — 이름은 서버 상수 `APP_NAME`·`BOT_NAME` · 지식 길이 문턱·`clean()` 은 없앴다(남의 글이 들어올 자리가 0).
    · 홈 몫(하루 100)·방문자 역할은 **`kb==='home'`** 으로 정한다(src 칸이 아니라 지식 이름).
    ★★ **사본 만드는 법: `node lib/build-helper-kb.js`** — 앱 `HELP_QA`·`helperTerm`·`helperKnowledge` 와 홈 `HELP_QA`·`homeKnowledge` 를 **소스에서 떠서 돌린다**(바이트 같음).
      **앱·홈 문답표를 고치면 이것을 다시 돌려 `lib/helper-kb.js` 를 같이 커밋한다** — 안 하면 `tests/kb89b.js` ① 이 어긋남으로 실패한다
      (크롬 `pw262/run89b.js` 도 페이지의 helperKnowledge()·homeKnowledge() 를 사본과 바이트로 맞댄다). 화면의 두 함수는 **원본이라 남겨 둔다**.
    ★★ **89-C(v361 · 사장님 12-07 10:33): 코스 예시·답·고르기·AI 지식 모두 「지금 업종」 것만**
    · 문답마다 `biz`(그 업종에서만 쓰는 기능 · 없으면 공통 · 89개 중 25개) — 표는 **화면 탭 구성(`getOrderedAdminTabs`)** 을 따른다:
      거래명세서·품목·바코드·영수증·물류 수납/수금·기간 거래내역 = **물류만**(택배엔 invoice 탭이 없다) · 수납·세무·«알림장»·월말 정산·공유 링크 = 택배 빼고 ·
      출결 PIN·증명서·하원 알림·하원 차량·요일별·혼자 하차·노선·동승 = 학원·공공 · 배송현황 = 물류·택배.
    · 거름 함수 **`helperQaBizOk(item)`** — ★★ 이름 주의: `helperBizOk()`(인자 없음 · 동승 도우미 = 학원·공공)가 **따로 있다**.
      처음에 같은 이름으로 지었다가 **뒤 선언이 이겨** 업종 거름이 실제 페이지에서 조용히 깨졌다(스텁은 내 것만 떠서 통과 · 크롬 `run89c` 가 잡음).
      → **전역 함수를 새로 지을 때는 `function 이름(` 이 이미 있는지 먼저 찾는다**(index.html 은 함수 선언이 수천 개다).
    · 다른 업종 기능을 물으면 `type:'otherbiz'` → 「그 기능은 ○○ 업종용이에요 — 지금 업종(「…」)에는 없어요」 한 줄(AI 0 · 약한 맞음은 종전대로 AI).
    · 예시 단추 = **`HELPER_SAMPLES` 업종 × 역할 표 한 곳** · 기사 완료 예시는 하차완료(학원·공공)·납품완료(물류)·배송완료(택배).
    · AI 지식도 `HELP_QA.filter(helperQaBizOk)` — 문답표를 고치면 `node lib/build-helper-kb.js` 다시(89-B 그대로 · `kb89b`·`kb89c` 가 맞댄다).
  - `support-info.js` 정부 지원사업 공고 모아 보기 (기업마당 + 정부24 보조금24)
    환경변수 `BIZINFO_KEY`(기업마당 전용 키) · `DATA_GO_KR_KEY`(공공데이터포털) — 창구는 **읽기만** 한다.
    업종·공통 키워드로 거르고(`matchFilter`) 마감 지난 것 빼고 **지역**으로 거른 뒤 50건으로 자른다.
    ★★★ **83-A(v344 · 사장님 12-03): 「돈 나오는 공고」만** — 판정 = **(업종 지원 기관 ‖ 업종 낱말) && `isMoneySupport`**.
      v245 의 「공통 키워드」(경영·디지털·스마트·금융·인력·고용)·「공통 기관」 칸은 **없앴다** — 그것이 교육생 모집·설명회·박람회·
      공모전·채용까지 통과시켰다. · 기관은 **`ORG_TABLE` 한 벌**(약칭·정식·산하 → 키 · 「중소벤처기업」 앞붙이로 찾지 않는다 —
      중진공이 걸린다) + **`BIZ_ORG_KEYS`**(학원 교육부·교육청·중기부·소진공 / 공공 복지부·행안부 / 물류·택배 중기부·소진공·
      중진공·신보·기보·국토부) · 기관 글은 소관·수행·접수 **모두**(`it.orgs` — `it.org` 는 화면·지역 판정용으로 그대로).
      · 업종 낱말 `BIZ_WORDS` 는 지자체 공고(기관 표에 지자체 없음)를 잡는 자리 — 넓은 말 금지(「유통업」이 「수산업 유통업」에 걸렸다 · 실측).
      · 돈 판정: 제목에 빼기 말(`EXCLUDE_TITLE`)이 있고 **제목에** 돈 말이 없으면 뺀다 → 그다음 제목·분야·사업개요·태그 어디든
        돈 말(`MONEY_KINDS`) 또는 금액 꼴(`AMOUNT_RE`)이 있으면 남긴다.
      · 보조금24 는 「지원 서비스」라 돈 판정 대신 **빼기 표 + 지원대상이 사업자·기관·시설(`ENTITY_TARGET`)** 일 때만.
      · 응답에 **`money`**(cash·voucher·labor·loan·relief)·**`max`**(「최대 3,000만원」 — 백만·천만은 만원으로)·**`pub`**(올라온 날) 세 칸을 더했다 ·
        🏦 `loan`(빌리는 돈)은 **맨 뒤**(서버 `finalize` + 앱 `supportFetch` 정렬 둘 다 — 두 출처를 합치며 섞이므로).
      ★ **검색어(q)는 종전 그대로** — 사람이 찾는 것이라 기관·돈·대상 판정을 안 건다(꼬리표만 붙인다).
    ★★ **83-B(v346 · 사장님 12-03 19:29): 업태·종목이 맞는 공고를 맨 위로** — 앱이 업체 설정 `bizCat`·`bizItem` 을
      `cat`·`item` 으로 보낸다(비면 안 보냄 · 둘러보기는 업종별 예시 `SUPPORT_DEMO_ITEM`) · 서버 `itemWords()` 가 낱말로 쪼개고
      (쉼표·「·」·띄어쓰기 · `ITEM_STOP` 넓은 말 뺌 · 「업」 꼬리 떼기 · 두 글자 이상) **가까운 말 표 `ITEM_SYN`** 으로 넓힌다.
      · 차례 `rank` = ① 종목 낱말(제목·분야·개요·지원대상 — `itemHit`) ② 업종 낱말 ③ 그 밖(기관만·검색어) ④ 🏦 융자(그대로 맨 뒤) ·
        **50칸 자르기 전에 정렬**(83-A 의 「50칸이면 그만 보기」를 없앴다) · 응답 `rank`·`mine`(①만 🎯)·`saved`.
      · **거름은 더 좁히지 않는다** — 업종 문턱에서 빠졌어도 **종목 낱말 + 돈 판정**이면 살린다(`saved`) · 검색어는 거름 그대로 차례만.
      · 앱은 두 출처를 합칠 때 `rank` 를 지킨다(🏦 맨 뒤 → rank → 마감) · 카드 「🎯 우리 종목」 · 머리 「🎯 우리 종목(○○) 공고 N건 먼저」 ·
        빈칸이면 「설정 → 사용자 정보에 업태·종목을…」(누르면 설정 탭 종목 칸).
      ★ **가까운 말에 「유통」을 넣지 않는다** — 도소매 종목에 청년어촌정착(수산업 유통업)이 🎯 로 16건 붙었다(83-A 「유통업」과 같은 함정 · 묶음이 지킨다).
      ★ **뒤에 「료·비」가 붙은 낱말은 종목으로 안 센다**(`itemHit`) — 「운송료」(박람회 참가비 항목)로 광양시 박람회 공고가 🎯 가 됐었다 · 「배송비」·「학원비」도 같다.
      ★ 시험 자료 `tests/fixtures/bizinfo83a.json` = 기업마당 **공개 목록 화면**(키 없이 보이는 웹) 120건 + 상세 사업개요(2026-12-03) ·
        묶음 `tests/money83a.js` 는 시계를 그날로 못 박는다(마감 거름이 날마다 바뀌지 않게).
    ★ **지역 판정은 `regionPass` 한 곳**이다 — 순서는 「강한 신호 우선」
      (코스로드51에서 다시 적고, **코스로드55에서 시군구를 맨 뒤로** 옮겼다):
      ① 우리 시도 **정식 명칭** ② 다른 시도 **정식 명칭**(제외)
      ③ **기업마당 지역 해시태그** ④ 제목 **머리말 꺾쇠·괄호** ⑤ 우리 시도 짧은 별칭
      ⑥ **낱말 단위** 짧은 이름 ⑦ **기관명에 붙은** 도 약칭
      ⑧ 우리 **시군구**(낱말 단위) ⑨ 아무것도 없으면 통과(전국·정부 공고)
    ★★ **시군구는 시도 신호가 아니다 (코스로드55 · `api/` 만 바뀌어 버전은 v298 그대로)** — 전에는 시군구가 **①보다 앞**이고
      **글자만**(`indexOf`) 보아서, 인천 **중구** 업체에 「[부산] 부산광역시 **중구** …」가,
      인천 **서구** 업체에 「서울특별시 강**서구** …」가 통과했다(겹치는 구 이름 전수 **73칸** 실측).
      구·군 이름은 여러 시도에 **같은 이름으로 있다** — 중구(6곳)·동구(6)·서구(5)·남구(4)
      ·북구(4)·강서구(서울·부산)·고성군(강원·경남) · 「광주시」(경기)↔「광주광역시」.
      → **다른 시도 신호가 하나라도 있으면 우리 시군구 글자가 있어도 제외**하고,
        우리 시도 신호가 **함께** 있으면(공동 공고) 통과한다.
      ★ 「시도 신호가 하나도 없는」 제목(「중구청 …」)은 **종전대로 통과**다(전국 공고 간주) —
        그래서 ⑧은 ⑨와 답이 같다. 줄을 남겨 둔 것은 **정책을 코드에 적어 두기** 위해서다.
      ★ 낱말 단위 셈은 **`hasWord` 한 벌**이다 — 짧은 이름(앞뒤 경계)·기관명 약칭(앞 경계)
        ·시군구(앞 경계) **세 자리**가 같이 쓴다(따로 적으면 한쪽만 고쳐져 또 어긋난다).
        시군구가 **앞 경계만** 보는 까닭: 「중구청」·「중구의」처럼 뒤에 말이 붙는 것이 정상이다.
    ★ **v211 의 구멍 (코스로드51에 고침)** — 정식 명칭만 보고 걸렀기 때문에 공고 제목에 흔한
      **짧은 이름**(`[전남광주·제주]`·`[경남]`·`전남 4차`)이 「지역 표기 없음 = 전국 공고」로
      통과했다. 인천 업체 화면에 타 지역 공고가 떴다(사장님 11-06 캡처 · 배포본으로 재현).
      실측(실제 응답 50건): 인천 업체 bizinfo **27건 → 12건**, 빠진 15건이 **전부** 타 지역이었고
      전국기관 공고는 **0건** 빠졌다.
    ★ **짧은 이름은 네 자리에서만 쓴다** — 해시태그·머리말·낱말 단위·기관명 앞머리.
      아무 데서나 글자만 맞춰 빼면 **전국 공고가 빠진다**(「2026 대전환」·「세종대왕」·「경기 침체」).
      · 낱말 단위 = 앞뒤가 한글이 아닐 때만(그래서 「대전환」·「세종대왕」에 안 걸린다)
      · **`경기` 는 낱말 단위 목록에서 뺐다** — 「경기 침체」·「경기장」이 지역과 무관하게 쓰인다
        (머리말 `[경기]` 안에서는 쓴다)
      · 기관명 앞머리는 **도 약칭 일곱 개만**(`전남`·`전북`·`경남`·`경북`·`충남`·`충북`·`강원`) —
        「(재)전남정보문화산업진흥원」을 잡기 위한 것이고, 광역시 이름은 오탐이 커서 안 넣는다
    ★ **기업마당 해시태그가 지역의 「정식 칸」에 가장 가깝다** (공식 명세 대조):
      요청 `hashtags` 코드표에 지역 16개가 있고 응답 `hashTags` 에 그 이름이 들어온다
      (`"2026,금융,충북,대전,중소벤처기업부"`). 그래서 **`tags` 를 따로 담는다** —
      전에는 `field` 가 `lcategory` 를 먼저 써서 **지역 태그가 버려지고 있었다.**
      `전남광주` 는 **코드표에 있는 묶음 이름**이라 전남·광주 **둘 다**로 센다.
      **정부24(보조금24)에는 지역 칸이 아예 없다**(공식 OAS 확인) → 제목·기관으로만 본다.
    ★ **한계 (아직 못 걸러내는 것)** — **시군구 이름만** 있고 시도가 없는 공고(「함양군 …」)는
      통과한다. 시군구→시도 표(226개)가 필요하고 동명 시군구(고성군 강원·경남 / 광주시 경기)가
      있어 오탐 위험이 크다. 실제 응답 50건에는 그런 공고가 **0건**이었다(같은 검사로 1건을
      잡을 수 있음을 대조로 확인). 넣을지는 사장님 판단.
    ★ 앱은 팝업(`supportAutoCheck`)과 목록(`supportReload`)이 **같은 `supportFetch`** 를 쓴다 —
      그래서 「새 공고 N건」과 목록이 **항상 같은 결과**다(고칠 때 한쪽만 보지 말 것).
      지역은 `supportRegionEff()` = 설정값 또는 **사업장 주소 자동 인식**(`supportRegionAuto`).
    ★★ **v299(코스로드55 보정1): 지역은 「주소 검색이 준 공식 칸」을 쓴다** (사장님 11-09 —
      「주소 찾기를 표준 주소 검색에서 찾으면 전국 공통일 텐데요」). 글자를 쪼개 **짐작하지 않는다.**
      · 공식 문서 대조: **카카오 주소 검색**(`/v2/local/search/address.json`) 응답의
        `address`·`road_address` 에 `region_1depth_name`(시도)·`region_2depth_name`(시군구)가
        **있다**. **키워드 장소 검색**(`keyword.json`)에는 **없다**(주소 문자열만).
        `api/kakao-search.js` 는 `type=address` 응답을 **그대로 통과**시키므로(버리는 칸 0)
        **서버를 고칠 필요가 없었다 · 새 키도 필요 없다**(도로명주소 juso.go.kr 는 승인키가
        필요해서 안 붙였다).
      · 그래서 **사업장 주소(`addrOnly`)는 표준 주소 검색을 먼저** 부른다 — 못 찾으면 종전
        장소 검색으로 떨어진다(상호를 적어도 찾아지던 길 그대로). **«회원» 주소는 안 바꿨다**.
      · 고르면 `orgSettings.addrSido`·`addrSigungu` 에 **공식 값 그대로** 저장한다
        (칸 `#org-addr` 의 `data-sido`·`data-sigungu` 가 들고 있고 `saveOrgInfo` 가 읽는다) ·
        공식 이름→앱 키는 **`sidoKeyFromName` 한 곳**(official·alias 정확히 맞춤).
      · **손으로 고치면 두 칸을 비운다**(`orgAddrTouched`) — 글자와 지역이 어긋나지 않게.
        장소 검색으로 고른 것도 비운다(그 창구에는 지역 칸이 없다).
      · `supportRegionAuto()` 는 **그 두 칸을 먼저** 쓰고, 없을 때만 글자로 짐작한다.
      · **옛 업체는 아무것도 안 바뀐다**(짐작 길) — 설정에서 한 번 「📍 검색」하면 채워진다.
        일괄 변환은 하지 않는다(외부 호출이 필요하다).
      · `orgDriver`(기사 읽기 7칸)에 **안 넣는다** — 기사 화면은 지역을 안 쓴다(`ORG_DRIVER_KEYS`
        가 허용 목록이라 자동으로 빠진다 · 묶음이 지킨다).
      ★ 짐작 길도 **낱말로만** 본다(v299) — 전에는 `w.indexOf(별칭)===0`(낱말 **앞머리**)이라
        시도 없는 주소에서 도로·동 이름이 걸렸다. 실측: 「중구 세종대로 110」→**세종**(실제 서울) ·
        「수원시 영통구 광주길 5」→**광주** · 「성남시 분당구 서울로 100」→**서울** ·
        「천안시 동남구 대전동 3」→**대전**. 이제 별칭과 **똑같거나** 뒤가
        「시·특별시·광역시·특별자치시·도·특별자치도」일 때만 시도로 본다 → 넷 다 **못 찾음**이 되어
        「📍 지역을 못 찾았어요 — ⚙ 에서 골라 주세요」가 뜬다.
    ★ **v282(43-C): 주소 자동 인식이 「첫 낱말」만 보던 것을 고쳤다** — 「수원시 영통구 …」처럼
      시도를 생략한 주소에서 못 찾아 **지역 필터가 조용히 꺼졌다**(전 지역이 보였다).
      이제 **아무 낱말에서나** 시도를 찾고(앞에서부터 — 「경기도 광주시」는 경기), 시군구는
      **시도 바로 다음 낱말**에서 본다. 그래도 못 찾으면 목록 위 「📍」 줄에
      **「지역을 못 찾았어요 — ⚙ 에서 골라 주세요」**를 띄운다(새 창 0 · 기존 줄 문구).
      시군구만 있는 주소는 **못 찾음으로 둔다**(시군구→시도 표는 안 넣는다 — 위 한계와 같은 까닭).
  - `weather.js` **날씨 창구** (86-C · v352) — `GET ?sido=<키>`(홈페이지 · 시도 17) · `?lat=&lng=`(앱 · 업체 「도착지 주소」 좌표)
    → `{ok:true, area, nx, ny, days:[{date,min,max,pop,kind,icon,word,src}] (받은 날만 · 지금 보통 4~5일), src:'기상청'}` · 실패는 **`{ok:false, why}` 200**(화면은 날씨 칸만 숨김).
    계산 한 벌은 **`lib/weather-core.js`**(순수 함수 · firebase-admin 0). 근거 = **기상청 공식 활용가이드 원문**(공공데이터포털 첨부 docx·xlsx — 결과_86C 2절 대조표).
    · 격자 = 가이드 C 코드(LCC · Re 6371.00877 · grid 5 · 30°/60° · 126°/38° · xo 210/5 · yo 675/5 · `(int)(x+1.5)`) — 공식 격자 표 393행과 맞댄다(`tests/fixtures/kma86c_grid.json`).
    · 단기 `VilageFcstInfoService_2.0/getVilageFcst` — Base_time 8회(02·05·…·23시) · **발표 10분 뒤부터** · 02:10 전이면 어제 23시.
    · ★★ **중기 `MidFcstInfoService` 는 2026-11-26 부터 하루 한 번 18시 발표**(06시 없음) · 18시 판은 **5~10일**(4일째 칸 없음) · 「최근 24시간 자료만」 →
      `midTmFc` = 18:30 넘으면 오늘 18시, 아니면 어제 18시. 켜져 있으면 **단기 먼저**, 빈 날만 중기로 채운다.
    · ★★ **86-C3(v354 · 사장님 12-06 15:03 「중기는 사용 안 해도 돼요」): 중기 호출을 끈다** — `lib/weather-core.js` **`USE_MID = false`** 한 칸
      (표·함수는 지우지 않음 · 켜면 그대로 돈다). 꺼진 동안 캐시 없을 때 기상청 **1회**(단기만) · `days` = **단기에서 온 날 가운데 최저·최고가 둘 다 있는 날만**
      (`buildDays` · 빈 칸 「—」 0) · 화면 글은 **「N일 날씨」**(N = 받은 날 수) · 칸 수 = 받은 날 수(홈은 다섯 이하면 한 줄).
    · 키: Vercel `KMA_SERVICE_KEY` → **키 문제(20·21·30·31·32·XML)일 때만** `DATA_GO_KR_KEY` 로 한 번 · 키 값은 응답·기록에 0(XML 오류 글도 버린다).
    · 캐시: 서버 메모리(격자+단기 발표 / 중기 구역+발표 · 30분 · 400칸) + `Cache-Control: s-maxage=1800`. **캐시에 맞으면 횟수 셈도 기상청도 0.**
    · 횟수 제한 `lib/rate-limit.js` `weather` — IP 1분 30 · 1시간 300 · **하루 전체 2,500**(지금 한 번 = 기상청 1회 → 2,500 · 중기를 켜면 3회 → 7,500 — 둘 다 개발계정 하루 10,000 안 · 그 10,000 은 지시문 값이고 가이드에 적혀 있지 않다).
    · CORS 코스로드 셋만 · `api/` 함수 **13개**(옛 묶음의 「12」 약속은 `weather.js` 를 빼고 센다).
    · 홈페이지(`home.html`): 업종 카드 넷 오늘 날씨 칩(눌러도 체험으로 안 넘어가고 N일 펼침) · 맨 위 그림 배지 · 계절 바탕·장식 · 오늘 비·눈이면 그림 위 효과(동작 줄이기면 멈춤) ·
      ★★ **89-C(v361 · 사장님 12-07 10:33·10:45 · 시안 확인 뒤 올림)**: 카드 칩은 **제목 줄(h3) 오른쪽**(꼬리표 옆이면 꼬리표가 좁은 기둥으로 눌렸다) ·
      그림 **이모지 장식 0** — 계절은 SVG 층(그림 1600×400 좌표 `TREES`·`ROOFS`·`WINDOWS`·`LAMPS` · 겨울 쌓인 눈 · 가을 물든 잎+낙엽 · 봄 벚꽃+꽃잎 · 여름 짙은 초록 · 하늘 아주 옅은 계절 색) ·
      비·눈 날은 살짝 어둡게 + 창 불빛 + 처마 등 번짐 + (비) 젖은 바닥 · 알갱이는 **캔버스 하나**(비 세 겹 + 물튀김 · 눈 흔들림 · 폭에 맞춘 개수 · 화면 밖·탭 숨김 멈춤 · 동작 줄이기 = 멈춘 한 장) ·
      폰(≤480)에서 그림 배지 작게 · 「기상청」 글자는 **푸터 한 줄 「날씨 정보: 기상청(공공데이터포털)」만**(앱 0) · 시안·묶음용 `__cosWx.preview(계절, 날씨)`·`state()`.
      **위치 권한을 묻지 않는다** — 지역은 고르는 칸 · 기기 저장 `cos_home_wx_sido`(**기기 설정** · 업체 꼬리 없음 · 없으면 서울).
    · ★★ **89-D(v373 · Owner 12-10 승인): 홈 맨 위 그림은 파일 + 「계절·날씨 → 그림」 표 한 벌** — `home.html` 의 `window.__cosHero`(`HERO` 표 ·
      그림 있는 칸만 `img/hero/<이름>-800|1600|3200.webp` · 없으면 옛 그림 `img/hero/legacy-1600.jpg`(전에 base64 로 박혀 있던 바이트 · 홈 226,526 → 약 106KB)) ·
      지금 표 = 봄만 `spring_day`(여름·가을·겨울·비·눈은 허브 「탑재 시험 후 결정」 — **그림을 받으면 표에 이름만**) · 시험값 `?hero=spring`·`?season=`(그 탭만) ·
      그림 칸 src 는 그 표 스크립트만 정한다(봄에 옛 그림을 먼저 받지 않게 · noscript 옛 그림) · 새 그림이면 `.hero-art.hero-new` → 89-C SVG 계절 층·창 불빛 0(비·눈 어둡게 한 겹 · 캔버스 그대로) ·
      옛 그림일 때는 v372 와 그림 칸 픽셀 같음(`pw262/run89d.js`).
    · ★★ **91-D(v396 · 사장님 12-16·12-17): 홈 그림 = 계절 × 날씨 표 한 벌**(`nameFor`) — 비·소나기·진눈깨비 = **그 계절 그림 + 비 캔버스** · 눈 = 겨울만 `snow` 그림(그 밖 계절은 계절 그림 + 눈 캔버스) ·
      `rain` 그림은 `?hero=rain` 시험값으로만 · 그림 칸 높이 폰(≤768) 2:1·최소 220px · 넓은 화면 4:1·최대 460px(`#hero-img` aspect-ratio + object-fit) ·
      요금 = **단건 이용권**(1개월 50,000 · 12개월 480,000 · 자동 결제 없음 · 계좌 입금 · 토스·카드 문구 0 · 처음 사업자 할인·7일 환불 그대로) · 홈 「30일 체험」 0 ·
      앱 `PRICE_DEFAULT.trialDays` **0**(체험 0 이면 안내 글에 체험 말 0 · 마스터 값이 있으면 그 값) · 서버 `lib/price.js`·`admin-account` 기본 30 은 그대로(판단 대기) ·
      「데모 둘러보기」 · 새 칸 `#live` 「📍 실시간 차량 위치」(가짜 자료 그림) · 바닥글 통신판매업 `#mail-order-no`(`data-no` 빈 값이면 숨김) · 묶음 `pw262/run91d.js`.
    · ★ **91-F(v400)**: 컴(769px 이상) 그림 칸 높이 `clamp(380px, 32vw, 560px)`(폰은 91-D 그대로) · 통신판매업 **제2024-인천연수구-2753호** = 홈 바닥글·약관 둘·앱 로그인 사업자 정보·홈 챗봇 문의처 · 묶음 `pw262/run91f.js` ·
      서버 체험 일수 기본 **0**(`lib/price.js`·`admin-account` 비어 오면 0 · 저장된 값 그대로 · F2 따로 커밋).
    · ★★ **89-E(v376): 홈 배경 여섯 장 모두 탑재** — `HERO` 표 = spring_day · summer_day · autumn_day · winter_day · rain · snow(허브 V0.4 PNG → Lanczos · WebP q82 method 6 · 3200 은 축소 없이) ·
      옛 그림(legacy-1600.jpg)은 noscript 에만 남는다 · `__cosWx.preview(계절, 날씨)` 는 **계절만** 정하고 그림은 실제 흐름(`applyFor` — 비·소나기·진눈깨비 → rain · 눈 → snow · 그 밖 → 계절)과 같은 규칙 ·
      주소 `?hero=` 는 그대로 이긴다 · 묶음 `pw262/run89e.js` · 89-D 약속 묶음 `run89d.js` 는 홈을 1097a36 판에 고정.
    · ★★ 89-D: **날씨 그림 7종** `img/wx/{sun,cloud_sun,cloud,rain,shower,snow,sleet}.webp`(128px 투명) — 꼴 → 파일 표 한 벌(앱 `WX_ICON_FILE`·`wxIconHtml` = 홈 `WXF`·`ico` · 묶음이 맞댄다) ·
      alt = 뜻 글자 · width/height 로 자리 고정 · 그림이 안 열리면 이모지(`data-e` · onerror) · 서버 `ICON`(이모지)은 그대로.
    · ★★ **89-D2(v374): 앱 비 효과 = 캔버스**(시안 `COSROAD_비효과_시안_V0.1`) — `wxFxHtml(kind, pop)` 한 벌(현황 줄·기사 카드) · 기울어진 빗줄기 3겹 원근 + 가까운 겹만 바닥 물튀김 ·
      강도 `wxRainLevel`(비 올 확률 < 60 약 · 60~79 보통 · ≥ 80 강 · 소나기 최소 보통 · 비/눈 약 + 눈 알갱이 CSS · 눈은 종전 CSS) · 비 오는 날 상자 흐린 톤 `wxToneSet` ·
      엔진 `_wxRain` — **rAF 하나**(돌면 다시 안 걸음) · 매 프레임 `isConnected` 로 떨어진 캔버스 빼고 없으면 루프 끝·ResizeObserver 끊음 · 탭 숨김 멈춤 ·
      동작 줄이기 = 멈춘 한 장(크기 바뀌면 다시) · dpr ≤ 2 · 폭 비례(900px · 0.35) · 캔버스 z -1(상자 isolate) · 누름 통과 ·
      ★ 다시 그리기로 **같은 상자에 새 캔버스**가 오면 옛 것을 뺄 때 그 상자 관찰을 끊지 않는다(`run89d2.js` 가 잡은 결함) · 홈 비(89-C 캔버스)는 그대로.
    · 앱: 관리자 현황 맨 위 한 줄(누르면 N일) · **새 업체 기본 좌표(37.4467·126.6516)·좌표 없음이면 숨김**(둘러보기는 그 샘플 자리로 보임) ·
      자리(`#wx-dash`·`#wx-drv-card`)만 채운다(다시 그리지 않음 · 80-C) · 메모리 `_wx` 30분 · 계절 색은 앱에 안 넣는다.
    · ★★ 86-C2(v353 · 사장님 12-06 13:11): 비·눈 효과는 **상자 안에만**(`.wx-box` · `wxFxHtml` 한 벌 · 누름 통과 · 동작 줄이기면 멈춤) —
      관리자 현황 줄 · 기사 카드. **기사(도우미·둘러보기)는 「운행 전」 첫 화면에만 날씨 카드**(`wxDrvCardHtml`) — 운행 전 = 오늘 출근 전 또는
      퇴근 뒤(`wxDrvBeforeRun` · 근태 기록으로) · **출근해 운행 중이면 날씨 0**(86-C 의 운행 머리 글 `wxDriveHtml` 은 없앴다) ·
      카드 단추는 ✕ 하나(닫으면 그날 0 · 기기 설정 `tkd_wxcard_off` = 날짜 하나 · 꼬리 없음) · 인사 글은 `wxGreet` 한 벌(비·눈 → 추위 → 더위 → 하늘).
- **가입: 사업자만, 한 길 (v261).** 가입 창은 업종·업체명 → **휴대폰 문자 인증 6자리**
  → **사업자등록번호·대표자·개업일자 + 「🔎 사업자 확인」**(국세청) → 비밀번호 → 약관 → 「가입 신청」.
  「사업자 확인」을 통과해야 「가입 신청」 단추가 열리고, 사업자 칸을 고치면 다시 잠긴다.
  **계정과 `users/{uid}` 는 서버(`api/signup.js`)만 만든다** — 규칙도 `users create: if false` 로 닫았다.
  화면이 보내온 사업자 확인 결과는 **서버가 다시** 물어 확인한다(화면 값 불신).
  가입 뒤에는 그 번호·비밀번호로 `loginAdmin()` 을 한 번 불러 **승인 대기 화면**으로 간다.
  `users` 에 더해진 칸: `bizNo`·`bizCeo`·`bizOpenDate`·`bizCheckedAt`·`bizNoDup`(+`phone`·`signupMethod`).
  **이 일곱은 본인이 못 바꾼다**(규칙 update 보호 목록 17개). 연락처 칸은 없앴다 — 인증한 번호가 연락처다.
  **이메일 가입은 없앴지만 이미 이메일로 가입한 계정은 그대로** — 이메일 로그인과
  재설정 메일(`pwrMailPath`)은 남겨 뒀다. v260 이전 가입자는 사업자 칸이 없어 마스터 패널에
  「사업자 확인 전」으로 나온다.
- **로그인: 입구가 둘이다 (v255).** 로그인 화면에서 「🚐 기사 로그인」·「👨‍💼 관리자 로그인」을 고른다.
  - 관리자: 휴대폰 번호(또는 이메일) + 비밀번호 — 계정 로그인 (기기 비밀번호 없음, v249)
  - 기사: **업체 번호 6자리 + 내 PIN 4자리** — 서버가 맞추고 custom token 을 준다(`api/driver-auth`).
    기사는 스스로 가입하지 않는다. 관리자가 차량관리에서 PIN 을 정해 준다.
    v250~v254 의 기사 계정(휴대폰+비밀번호)은 없앴다 — **v260 에 그 api 세 동작까지 지웠다**
    (`createDriver`·`resetDriverPassword`·`removeDriver`). 그 이름으로 요청이 오면 400 「알 수 없는 요청이에요」.
    기사 정리는 「PIN 지우기」(`removeDriverPin`)·「기기 풀기」(`unbindDevice`)로 한다.
    새 차량 기본값에도 `driverPin` 칸이 없다(v260) — PIN 은 서버 `driverPins` 에만 둔다.
    (둘러보기 `_demo` 샘플 차량의 `driverPin` 은 체험용이라 그대로 남아 있다.)
  - **동승 도우미도 「🚐 기사 로그인」으로 들어온다 (v281 · 43-B)** — 입구를 따로 만들지 않았다.
    업체 번호 6자리 + **자기 직원 PIN 4자리** → 서버가 기사 PIN 다음에 직원 PIN 을 대조해 가려 준다.
    관리자가 차량관리 「🧑‍🤝‍🧑 동승 도우미」로 **배정해 둔 직원만** 들어온다(학원·공공 · 한 차량 1명).
  - **로그인 ≠ 출근.** 근태로 세는 출퇴근은 운행 화면의 「🌅 출근」·「🌆 퇴근」 단추로만 기록한다.
  - ★★ **기사·도우미·출석 기기에는 승인 대기 화면을 띄우지 않는다** (v330 · 80-A) —
    모듈의 `onAuthStateChanged` 가 실계정마다 `_checkAccountGate` 를 따로 부르는데, 그 게이트가
    기사 계정(v250)을 몰라 `isAccountApproved()` 거짓 → **실제 업체 기사가 로그인하자마자
    「가입 신청이 접수됐습니다」에 덮였다**(`_test`·`_demo` 주소는 앞에서 빠져 시험에 안 보였다).
    이제 `_isDriverAcct`·`_kioskOrg` **또는 토큰 claim**(`driver`·`helper`·`kiosk`)이면 게이트를 끝낸다 —
    전역은 로그인 **뒤에** 서고 `users` 읽기는 실패할 수 있어 **claim 이 받쳐 준다**.
    그 계정의 승인·만료는 **업체**가 진다(서버 `ownerAlive` · 규칙 `isActiveDriver` · 화면 `driver-blocked`).
    ★ **게이트 시험은 `_test`·`_demo` 가 아닌 주소**로 한다(`tests/pw262/run80a.js` — 주소 있음·없음 둘).
  - ★★ **「로그인 유지」 — 읽기 실패는 「승인 안 됨」이 아니다** (v331 · 80-B · 진짜 SDK 로 재현).
    새로고침 직후 폰은 망이 늦게 붙어 `users` 첫 읽기가 **늦거나 실패**한다. v330 까지는
    ① 확인하는 동안 **로그인 화면이 그대로 보였고**(7.5초 실측 — 「유지가 풀렸다」로 보였다)
    ② 실패하면 `_isDriverAcct` 가 안 서서 **기사에게도 「가입 신청이 접수됐습니다」**가 떴다(「로그아웃」 → 유지 풀림).
    → `tryAutoLogin` 은 **토큰 claim(driver·helper)을 먼저** 보고 · `loadUserProfileSure`(최대 네 번)로 다시 읽고 ·
      끝내 못 읽으면 `_userProfileErr` 로 **판정하지 않는다**(승인 대기·만료로 안 보냄 · **유지 표시 남김** ·
      「서버에 연결하지 못했어요」) · 확인하는 동안은 **가림막**(`auto-login-wait` · 20초 상한)으로 로그인 화면을 가린다.
    ★ 같은 꼴을 같이 고쳤다: 모듈 게이트 · 타이핑 로그인(`loginAdmin`) · 출석 기기 자동 로그인(토큰을 못 읽어도 유지 남김).
    ★ 재현 도구: `tests/pw262/real80b.js`(**측정 도구** — Auth·Firestore 에뮬레이터 + gstatic 인터넷 필요 · 돌림판 밖).
  - ★★ **다시 그리기가 지우는 입력 칸은 「상태」로 그린다** (v331 · 80-B) — 기사 계기판 km 칸(`#drv-odo`)은
    출근 뒤 **끼워 넣는** 꼴이라 서버 출근 기록이 리스너로 돌아와 `renderDrive()` 가 다시 그리면 사라졌다.
    이제 `_drvOdo` 상태를 `driverPunchBarHtml` 이 그리고, `renderDrive` 가 포커스·커서를 떠 두었다 되살린다.
    PIN 판(`pin-odo`) 20초 타이머도 **넣는 중이면** 걷지 않는다.
  - ★★★ **리스너는 「입력하는 동안」 받은 값을 반영하지 않는다 — `liveApply` 한 벌** (v332 · 80-C · 앱 전체 전수).
    v331 까지 리스너 스물셋(관리자 `data/*` 18키 · 관리자 차량 기록 · 기사 사본·기록 · 도우미 배정) 가운데
    **v277 차량 기록 한 곳만** 「입력 중이면 다시 그리지 않음」이었다 — 그것도 **메모리·저장 칸은 덮었다**.
    그래서 ① 입력 중 칸·글자·포커스가 지워졌고(회원 검색 · 설정 · 차량관리 · «알림장» · 스케줄 · 세무 · 수납 · 거래명세서)
    ② 차량관리·코스·거래명세서처럼 **넣는 즉시 메모리 배열에 적고 「저장」 때 올리는** 화면은 리스너가 배열을 덮어
    **저장 전 편집값이 사라졌다**(크롬 재현 `tests/pw262/run80c.js` — 고치기 전 8줄 지워짐 → 고친 뒤 0).
    → 모든 리스너가 `liveApply(이름, 반영할 일)` 로 들어온다: 글자 칸에 **포커스**가 있거나 **고친 뒤 저장 안 한 칸**이
      화면에 있으면 미루고(같은 이름은 최신 하나), 포커스가 빠지거나 누를 때 편집이 끝났으면 **차례로 반영 · 화면은 한 번**.
      검색 칸(`LIVE_SEARCH_IDS`)은 「고친 칸」으로 안 세고, 반영 뒤 **글자를 되돌리고 걸러 보기를 다시 건다**.
    ★ **새 리스너를 만들면 반드시 `liveApply` 로 감싼다** · 새 검색 칸은 `LIVE_SEARCH_IDS` 에 넣는다.
    ★ 문서 이벤트(입력 기록)는 **페이지가 뜰 때** 건다(`_liveWire()`) — 늦게 걸면 첫 반영 전 글자가 안 잡혔다.
    ★ PIN 판 결과 칸을 비우는 타이머 열 자리도 넣는 중인 계기판 칸이 있으면 안 비운다(`_pinOdoBusy`).
    ★ `renderByTab` 은 다시 그릴 때 스크롤 자리를 지킨다(재현은 안 됐지만 화면을 숨겼다 보이는 꼴이라 둔다).
    ★ 기사 차계부(따로 뜨는 창)·기사 «회원» 검색(고정 칸)은 **고치기 전에도 안 지워졌다**(대조로 확인).
  - ★★ **전화번호는 「-」 꼴로 보여 주고 저장하되, 비교·발송은 숫자만** (v333 · 80-D).
    한 벌: `fmtPhone`(꼴) · `fmtPhoneInput`(넣는 대로 · 커서 지킴 · 「-」 뒤 지우기) · `fmtPhoneCell`(엑셀 — 앞 0 되살림).
    대상 칸은 `PHONE_FIELD_IDS` + `data-phone` 이고 **문서 한 곳**(input 잡기 단계)에서 건다 — 칸마다 oninput 을 고치지 않는다.
    ★ 업체 번호·PIN·인증번호·사업자번호 칸은 **넣지 않는다**. 로그인 칸(`admin-email`)은 글자·@ 가 섞이면 손대지 않는다.
    ★ 서버는 이미 모두 `phoneDigits` 로 비교한다(`orgPhones`·`send-guard`·`leaveNotify`·가입·인증) — **서버 0줄**.
    ★ 홈페이지(`home.html`)는 같은 규칙의 **작은 사본**을 둔다 — `tests/pw262/run80d.js` 가 두 함수의 답을 맞댄다.
  - ★★ **코스 단추는 칸·단추를 가리지 않는다** (v333 · 80-D) — `fabCheck` 한 곳: 입력 중·창 열림이면 빼꼼,
    밑에 누를 것이 있으면 빈자리로 비킴(없으면 빼꼼) · 말풍선 하루 세 번 · 길게 눌러 끌기(`tkd_fab_pos` · 기기 설정).
    ★ 단추 자리는 **실제 묶음 크기**로 셈한다(첫 안내 글이 있으면 묶음이 넓고 단추는 가운데다 — 처음에 틀렸다).
    ★ 다시 보기는 **미루기가 아니라 묶기**(throttle) — 화면이 자주 바뀌면 미루기는 끝내 안 돈다.
    ★★ **89-B: 「창 열림 → 빼꼼」은 v333~v358 동안 한 번도 안 돌았다** — `BACK_PANEL_IDS` 가 뒤로가기 묶음(IIFE) 안의 `var` 라
      `_fabPanelOpen` 의 `typeof BACK_PANEL_IDS` 가 늘 `undefined`(빈 목록)였다(입력 중 판정만 돌았다 · `run89b.js` ④ 가 v358 로 재현).
      → 그 묶음에서 `window.BACK_PANEL_IDS = BACK_PANEL_IDS` 로 **전역에도 건다**(목록은 한 벌 그대로).
      ★ **묶음(IIFE) 안 `var` 를 밖에서 `typeof` 로 찾는 코드는 조용히 빈 값이 된다** — 밖에서 쓸 값은 그 자리에서 `window.` 에 건다.
    ★ 89-B: 둘러보기의 떠 있는 「📖 사용법 보기」(z 9999)도 **창이 열리면 숨긴다**(`tourBtnCheck` · 코스 챗 창 **포함** — `_anyPanelOpen(false)` ·
      코스 단추는 종전대로 챗 창은 빼고 `_anyPanelOpen(true)`) · `fabCheck` 맨 앞에서 부른다 · 관찰에서 그 단추는 뺀다(스스로 다시 부르지 않게).
      폰 360 에서 그 단추가 코스 챗 아래 단추(🤖·문의)를 덮었다(89-A 크롬 묶음이 잡음). 투어 덮개도 창이라 **투어 중에는 숨는 것이 맞다**.
    ★ 가림 전수: `run80d.js` ② — 업종 넷 × 관리자·기사 × 모든 탭 × 폰 둘 × 스크롤 위·아래 · 같은 잣대(아홉 점).
    ★★ **81-A(v340): 틀은 눌림 통과 · 판정은 틀 전체 + 글자** — 80-D 의 「가림 0」은 **단추 아홉 점만** 쟀다.
      실제로는 틀(`#helper-fab-wrap` 112×85 · pe:auto)이 단추·이름표 **사이·둘레**까지 눌림을 먹어 232자리 중
      **83자리가 안 눌렸고 102자리 글자를 가렸다**(시연 검수 · `run81a.js` 가 892de11 로 재현).
      → 틀 `pointer-events:none` · **단추만** auto · `_fabCovers` 는 `_fabRects`(단추 + **표시 중인** 이름표 —
        빼꼼으로 visibility 가 숨어도 **센다**, 안 세면 빼꼼 상태에서 고른 자리가 이름표 가림 자리가 된다)에
        5×5 점 · **누를 것 또는 글자 조각 상자**가 겹치면 가림 · 탭은 style·class 로만 바뀌므로 **속성 바뀜도 듣되**
        코스 자신의 바뀜은 뺀다(안 빼면 판정이 단추 style 을 바꿔 스스로 계속 불린다).
      → 이름표는 **기기에서 처음 세 번 · 6초**(`cosroad_helper_label_n` — 기기 설정 · 업체 꼬리 없음).
      ★ 새 잣대 = **`elementFromPoint` 로 실제로 눌러 보기 + 보이는 글자 조각 상자** — 「단추 몇 점」 잣대로 0 을 쓰지 말 것.
  - ★★ **자료 칸을 화면·입력 칸에 넣을 때는 `vs()` 한 벌** (v340 · 81-A) — 없는 값(undefined·null·NaN)과
    예전에 글자로 저장된 "undefined"·"null"·"NaN" 은 **빈 값**(옛 값은 옮기지 않고 읽을 때 비운다).
    `escapeMasterHtml`·`_certEsc`·`fmtPhone`·`fullLoc` 이 그것을 지난다 · 업체 아이콘은 `orgIconOf()`(비면 🚐) ·
    사람이 저장할 때(«회원»·업체 설정·직원·차량 「저장」)는 `cleanRecStr` 로 그 글자 칸을 빈 값으로.
    ★ `value="${x.y}"`·`.value=x.y` 를 새로 적지 말 것 — `escapeMasterHtml(x.y)`·`vs(x.y)` 로 적는다
      (`input.value=undefined` 는 「undefined」 글자가 되고 그대로 저장된다 · 업종 넷 재현).
    ★ `x.y ? … : ''` 꼴로 보여 주는 자리는 옛 "undefined" 글자가 참이 되어 그대로 나온다 → `vs(x.y) ? …`.
  - ★★ **사업자등록번호는 「000-00-00000」 · 비교·전송은 숫자만** (v334 · 80-D2).
    한 벌: `fmtBizNo`(3-2-5 · 10자리에서 자른다) · `fmtBizNoView`(보여 주기 — **10자리일 때만** 바꾸고 아니면 적힌 그대로)
    · 넣는 대로는 전화번호와 **같은 함수** `fmtDigitsInput(el, ev, fmt, maxDigits)` — 커서·「-」 뒤 지우기를 한 벌로 지킨다.
    대상 칸은 `BIZNO_FIELD_IDS`(`su-bizno`·`org-bizno`·`m-bizno`) + `data-bizno` · 문서 한 곳(input 잡기 단계).
    보여 주는 자리(거래처 목록·명세서·납입증명서·인쇄·엑셀·마스터)는 **모두 `fmtBizNoView`** · 엑셀 가져오기도 같은 꼴로 저장.
    ★ 옛 값(숫자만)은 **옮기지 않는다** — 보여 줄 때만 꼴을 입힌다 · 서버(`signup`·`admin-account`)는 이미 숫자만 — **서버 0줄**.
  - ★★ **숫자 칸 천단위 전수** (v334 · 80-D2) — 출퇴근 거리(소수 → `fmtDecInput` · 읽기 `numOf`)·급여표 시급(`fmtAmountInput`)을 더했다.
    남긴 칸은 **까닭 목록**으로 못 박았다(`run80d2.js` ① — 목록에 없는 「쉼표 안 붙은 숫자 칸」이 생기면 이름으로 알려 준다):
    번호(PIN·업체 번호·인증·전화·사업자) · 작은 수(체험 일수·계약 개월) · 소수(리터·요율·급여표 시간).
    ★ 그 묶음이 **업체 설정 화면이 `esc` 를 불러 통째로 안 그려지던 것**을 잡았다(고친 판에서 생긴 것 · 커밋 전) —
      `renderSettings` 의 템플릿 안에는 `esc` 가 없다 → **`escapeMasterHtml`** 을 쓴다.
  - ★★★ **「완료」는 그날 기록이고 토글은 「오늘 넣음/뺌」이다 — 둘을 섞지 않는다** (v335 · 80-E · 사장님 12-01 실업체).
    물류 기사가 로그인·출근만 했는데 운행 요약이 **「2 완료 · 0 미완료」** — 첫 칸이 「아직 갈 곳」(켜진 토글) 수인데
    이름이 「완료」였다. 납품완료가 토글을 끄고 `renderDrive` 가 그릴 때마다 「완료 기록 없으면 켬」으로 되돌려,
    **물류 「오늘 뺌」은 한 번도 남지 않았다**. 학원·공공은 토글에 날짜가 없어 **어제 태운 «회원» 이 오늘 ✓ 로** 나왔다.
    · 완료 = **그날 기록**만: 물류·택배 `delivDone` · 하원 `dropDone`(날짜 값 — 날이 바뀌면 저절로 빠진다).
      납품완료는 **토글을 건드리지 않는다** · `legOn` 은 물류에서 「켜짐 && 오늘 완료 아님」.
    · 토글을 끄면 **그날 날짜**를 같이 적는다 — `offDay`(등원·물류 `on`) · `offOnDay`(하원 `offOn`) ·
      불러올 때 `rideRollover` 가 **그 날짜가 오늘이 아니면 켠다**(메모리에서 · 다음 저장이 정리).
      칸은 `carState.ride[id]`·`rideOff[id]` **안쪽**이라 규칙·서버 0줄 · 나르는 자리 넷(`rideCell` 한 벌:
      `splitCarState`·`driverCarStateLocal` · `mergeCarState` · `rideStateOf`/`applyRideState`) · 명단 견주기(`_lsNorm`)에서는 뺀다.
    · ★ 날짜 **없는** 옛 꺼짐: 물류·택배는 켠다(종전 동작) · 학원·공공은 **배포 기준일 당일만 그대로**(그날 아침 태운
      «회원» 보호) · **다음 날부터 켠다**(v336 · 80-E2 · 사장님 12-01 21:46).
      기준일은 **코드의 고정 날짜 한 칸** `ROLLOVER_SINCE`(KST) — 기기 칸에 「처음 본 날」을 적지 않는다(기기마다 풀리는 날이 달라진다).
      ★★ 그 상수는 **글 맨 위**(`APP_VERSION` 옆)에 둔다 — `let members=loadMembers()` 가 로그인 전 맨 위에서
        `rideRollover` 를 부르므로 아래쪽 `var` 는 그때 `undefined` 다(판정이 조용히 빠진다).
      ★ 묶음 `run80e2.js` 가 시계를 기준일·다음 날로 못 박아 잰다 · `run80e.js` 는 v335 약속이라 시계를 기준일에 못 박았다.
    · 요약 두 칸은 **이름대로**: 물류·택배 「완료 · 미완료」 · 하원 「하차 예정 · 하차 완료」 · 등원 「탑승 예정 · 태움·뺌」
      (등원은 「태웠다」 기록이 따로 없고 끄는 것이 곧 태운 표시 — `isStopCompleted` — 그래서 한 칸).
    · 관리자 대시보드 「오늘 납품완료」도 같은 셈(`dashOnOf` 한 벌 — 카드·차량 막대·펼친 명단) · 학원·공공은 종전대로 켜진 토글.
    ★ 서버 `lib/live-core.js` 의 `ride[id].on === false → ended` 는 **어제 끈 것도 끝**으로 본다(날짜를 안 본다) —
      실시간 위치가 꺼져 있어(77-B) 지금은 영향 0 · 켜는 회차(77-C/D)에 `offDay` 를 같이 볼 것.
    ★ 묶음: `tests/pw262/run80e.js` — 업종 넷 × 로그인 직후·일부·전부·다음 날 · 고치기 전(104f01a) 재현 셋.
  - 둘러보기(`_demo`)만 계정 없이 들어간다 — 기사 둘러보기는 종전 PIN 판(앱 자료) 그대로다.
  - ★★★ **90-E(v366 · 사장님 12-08 16:25 카카오톡 안 기사 로그인): 「서버에 연결하지 못했어요」의 원인은 http:// 로 열린 화면이었다.**
    `http://cosroad.com` 이 **https 로 안 넘어가고 200 으로 열린다**(깃허브 Pages 「Enforce HTTPS」 꺼짐으로 보임 · `www` 도 http 로 보냄 · 12-08 머리글 실측).
    그 화면은 **보안 맥락이 아니라** `crypto.subtle` 이 없고(MDN: 보안 맥락 전용 — 「이 기기 번호 ----」) 출처 `http://cosroad.com` 이 서버 허용 목록 밖이라
    **브라우저가 driver-auth 응답을 막아** fetch 가 터졌다 → 한 catch 가 「서버에 연결하지 못했어요」. 관리자 로그인은 Firebase 로 바로 가서 http 에서도 됐다.
    → ① **아홉 화면**(`index`·`home`·`s`·`notice`·`invoice`·`payslip`·`track`·`terms`·`privacy`) charset 바로 뒤 `<script src="https.js"></script>` — **`https.js` 한 벌**(공유 입구 「인라인 script 0」 약속 그대로): http 로 열리면 `https://cosroad.com` + 경로·?·#(토큰) 로 넘김(cosroad.com·www 만) ·
      ② 로그인 단계별 글 `loginFail`(E-NET·E-RESP·E-AUTH·E-OPEN · 기사·출석 기기 한 벌 · client-log 한 줄) · ③ `crypto.subtle` 이 없으면 순수 JS `sha256HexJs` 로 같은 4자리(표시만 · 기기 번호 원문·서버 묶음 0 변경).
    ★ Firebase `getAuth()` 는 이미 indexedDB → localStorage → sessionStorage 차례로 「되는 첫 저장소」를 쓴다(공식 custom-dependencies·Dependencies 문서) → 저장소 대안을 따로 넣지 않았다.
    ★ 사장님 할 일: 저장소 Settings → Pages → **Enforce HTTPS** 켜기(깃허브 공식: http 요청을 https 로 넘김) — 앱의 넘김 줄은 그 받침이다.
    ★ 시험: 크롬이 `https://cosroad.com` 을 내 파일로 받게(route) + host-resolver 로 http 화면 — **진짜 보안 맥락/아님**을 둘 다 만든다(`pw262/run90e.js`).
  - ★★ **90-S(v384 · 사장님 12-15 12:42): 앱 안 화면(카카오톡 등)이면 로그인 화면에 「크롬으로 열기」 띠** — 기기 묶기는 그대로(인앱에서 로그인하면 그 인앱에 묶인다) → 처음부터 크롬으로 열게 돕는다.
    `#inapp-band`(로그인 고르기 칸 위 · 로그인 뒤엔 화면째 숨음) · `inappBandSync`(isInAppBrowser && !isNativeApp) · **자동 이동 0**(단추만) · 주소 = 지금 주소 그대로 ·
    카카오톡 `kakaotalk://web/openExternal?url=` · 안드로이드 다른 앱 = 크롬 intent(+fallback) · 아이폰 다른 앱 = 안내 줄(⋯ → Safari로 열기) · 홈·공유 화면·서버 0 · 묶음 `pw262/run90s.js`.
  - ★★★ **90-T(v385 · 결과_90T0 재현): Firebase 로그인은 브라우저(출처)마다 하나 — 탭이 자기 계정을 기억하고, 다른 탭 때문에 바뀌면 멈춘다.**
    전에는 탭B 에서 학원 기사로 로그인하면 탭A(물류) 계정도 말없이 학원 기사가 되어 ① 보내기 403 → 학원 글 대체 문자 창 ② 새로고침 + 로그인 유지면 **학원 업체 + 물류 업종**으로 떠
    학원 «회원» 에게 물류 「납품 완료」 알림톡이 실제로 나갔다(업종은 주소 `getUrlBizGroup`, 업체는 계정 `_driverOrg` 에서 와 어긋남).
    · 표시 `tabUidMark()` = 화면에 들어갈 때 넷(`onDriverLoggedIn`·`onAdminLoggedIn`·`onKioskLoggedIn`·`renderMasterPanel`) · 메모리 `_tabUid`·`_tabFrozen`·`window._tabSelfOut`
    · 바뀜 = 모듈 `onAuthStateChanged` **맨 앞**(`_test` 게이트보다 앞) `tabAuthWatch` · 쓰기 직전 `tabAuthOk`(`okToWriteNow` · `sendMsgApi`·`liveApi`·`driverAcctApi`·PIN 판 셋·`driverPunch`·마스터 둘 ·
      모듈에서 `setDoc`·`updateDoc`·`deleteDoc`·`runTransaction`·`uploadBytes`·`uploadString` 감쌈 — **노출 줄은 그대로**(list72 ⑦)) → `tabFreeze`(막음 화면 `tab-switch-block` · 리스너·위치 끊기 · 새로고침만)
    · 스스로 로그아웃은 `signOut` 감싸기가 `_tabSelfOut` 을 세워 멈춤으로 안 센다.
    · 주소 `?org=` ≠ 계정 업체면 들어가지 않는다 — 기사·출석 기기는 `onDriverLoggedIn`·`onKioskLoggedIn` 맨 앞(타이핑·자동 둘 다) · 관리자는 자동 로그인에서 **마스터만** 통과(시험 업체는 종전 마스터·테스트 출입 검사) · `tabOrgRefuse` 가 유지 키를 지우고 로그인 화면.
    · 알림톡 실패 대체 문자 `sendCheckinSMSText` 업종별(물류 납품 완료 · 택배 배송 완료 · 학원·공공 그대로).
    · 측정 도구 `pw262/real90t.mjs`(돌림판 밖 · Auth·Firestore 에뮬레이터 + gstatic · 장면 TA·TB·D1·OW·MS·TA2·KS·LO).
  - ★★ **90-X(v394 · 사장님 12-15 19:26): 「🧪 시험 업체 바꾸기」** — 홈 화면 앱(start_url "/")·APK(주소창 없음)에서도 시험 업체 넷으로 가는 길 ·
    보이는 계정 = 마스터(`window._isMasterUser` · 관리자 화면에 들어갈 때 `checkIsAdmin` 한 번) 또는 테스트 출입 승인 계정 · ⚙ 설정 맨 위 한 칸(`testSwitchHtml` · 다른 계정은 빈 글) ·
    이동 = 같은 창 `?org=<업종>_test`(앱이면 `&app=android` 유지) · 「내 업체로」 = 주소 없음(마스터 = `?org=admin`) · 출입 판정은 그대로(이 칸은 길만) ·
    「로그인 유지」 상태를 가는 주소 키로 옮김 — 안 켠 사람은 세션 칸 `cos_sw_temp` 로 한 번만 들어가고 그 자리에서 지움 · 측정 도구 `pw262/real90x.mjs`.
  - ★★ **기기 번호는 「저장한 뒤 다시 읽어」 확인한다 — 못 하면 로그인을 막는다** (v322 · 78-A2).
    `driverDeviceId()` 는 `tkd_drvdev` 를 만들어 저장한 **뒤 다시 읽어** 같은지 보고, 다르거나
    없거나 던지면 **`null`** 을 돌려준다. 기사·출석기기 로그인은 `null` 이면 **서버를 아예 안 부르고**
    까닭을 알려 준다(`DRVDEV_BLOCK_MSG` — 「일반 창에서 열고 사이트 데이터 저장을 허용해 주세요」) ·
    **출퇴근은 빈 값으로 보낸다**(막지 않는다 — 기기 묶기와 상관없는 동작이다).
    까닭 — 저장이 **조용히 안 되는** 브라우저에서는 로그인마다 **새 번호**가 나가 서버 묶음과 안 맞아
    403 device 가 된다(「PIN 재설정하면 한 번 되고 또 막힘」 · 78-A 에서 그 길을 재현).
    ★★ **고정값(`'nodev'`)으로 떨어지면 안 된다** — 저장 못 하는 **다른 기기 둘이 같은 번호**가 되어
      서로의 차량으로 들어간다(중복 로그인 막기의 전제가 깨진다). 그래서 **막는 쪽**을 골랐다.
      v321까지 던지는 브라우저에서 `'nodev'` 가 나가고 있었고, **이미 그렇게 묶인 문서는 손대지 않는다**
      (관리자가 「기기 풀기」로 푼다 — 자동으로 고치면 그 사이 남이 먼저 묶일 수 있다).
    ★ **진단 표시는 번호를 만들지 않는다** — 로그인 화면 「이 기기 번호」는 `driverDeviceIdPeek()`
      (읽기만)로 보고, 없으면 「아직 없음 · 첫 로그인 때 만들어져요」다. `driverDeviceId()` 를 부르면
      **화면을 열기만 해도 번호가 생겨** 진단이 상태를 바꾼다(크롬으로 「만들지 않음」을 실측).
      ★ `renderDevIdLine(true)` 는 **로그인이 막힌 그 자리에서만** 부른다 — 임시 키 검사
        (`drvDevStoreOk`)는 **저장 칸 전체**가 막혔을 때만 거짓이라, 그 키 **하나만** 안 써지면
        「첫 로그인 때 만들어져요」라고 **거짓말**을 한다(그 자리에는 직접 증거가 있다).
    ★ 보여 주는 값은 **`sha256(원문)` 앞 4자리** — 서버 `driverLogins.deviceId`
      (= `sha256(원문).slice(0,12)`)와 **같은 해시**라야 관리자 「최근 로그인」·「묶인 기기」의
      4자리와 **눈으로 맞댈 수 있다**(`driverInfo` 에 `deviceHash`·`dev` 칸만 더했다 — **원문은
      안 내려보낸다**). 기기 **묶기·비교 규칙은 0줄** 바꿨다(`bindDevice` 는 v321과 바이트 같음).
    ★ 403 device 문구는 **「다른 기기나 다른 브라우저」**라고 적는다 — 저장 칸은 **브라우저마다 따로**라
      크롬↔엣지↔삼성인터넷은 같은 PC·폰이어도 **다른 기기로 센다**(서버 상수 셋:
      `DEVICE_MSG_DRIVER`·`DEVICE_MSG_HELPER`·`DEVICE_MSG_KIOSK`).
- 배포: GitHub push → Vercel 자동 배포. 정적 페이지는 GitHub Pages(cosroad.com)
  ★★ **90-B(v363 · 사장님 12-07 23:08): 예전 판에 머물지 않게 — 새 판 띠 + 캐시 피하는 새로고침 + 앱 오류 모으기**
    · 깃허브 Pages 는 index.html 에 **`Cache-Control: max-age=600`**(12-07 머리글 실측) → 그 10분 안의 `reload()` 는 옛 글을 다시 받을 수 있다(크롬은 `reload(true)` 의 true 를 무시).
      v362 까지는 세션 깃발이 서 있어 **조용히 옛 판에 머물렀다**(12-07 사장님 PC v358 이하 · `taxGapCheck is not defined`).
    · 새로고침은 **`verReload()` 한 벌** — 주소에 `_v=시각` 을 붙여 `location.replace`(캐시 열쇠가 바뀐다) · 뜬 뒤 `verStripParam` 이 `_v` 만 지운다(org 등 그대로).
    · 확인 셋 `verCheck`: 열 때 · 탭이 다시 보일 때(1분에 한 번까지) · 30분마다(보일 때만 · `VER_CHECK_MS`). 열 때 새 판이면 한 번 저절로(세션 깃발 `cosroad_reloaded_vN` 그대로) ·
      그래도 옛 판이거나 보일 때·30분에 알아채면 **맨 위 띠** `#ver-band` 「새 판(vN)이 나왔어요 — [지금 새로고침]」(✕ 없음 · `--primary` · 본문·둘러보기 띠·붙박이 머리줄을 그 높이만큼 민다).
    · 저절로 안 하는 때 `verAutoOk`: 입력 중·고친 칸(80-C `liveEditing`) · 창 열림(`_anyPanelOpen`) · 저장 중(`_csSaveRun`·`_lsSaving`·`_mpSaving`) · 기사·도우미 운행 중(`wxDrvBeforeRun` 아님).
    · 출석 기기(`_kioskOrg`)는 띠 + **1분 동안 안 누르면 저절로**(`VER_KIOSK_IDLE_MS`) — 기기 칸은 그대로라 로그인 유지가 남는다.
    · ★ 시험 함정: `sw.js` 서비스워커가 붙은 뒤의 요청은 **Playwright `page.route` 를 비켜 간다** → 새로고침 뒤 가짜 version.json 이 안 먹었다 · 묶음은 `serviceWorkers:'block'`.
    · ★★ **90-D(v365): 자정 넘김** — 「오늘」을 처음 한 번만 정하던 자리(머리줄 날짜 · 요일 탭 `currentDay` · 날짜 넷 `driverAttViewDate`·`deliverySelDate`·`attViewDate`·`invoiceDate` ·
      연월 넷 `attCalYear/Month`·`payViewYear/Month`·`logiPayYear/Month`·`invListYear/Month` · 탑승 토글 `rideRollover`)를 **이 확인 길에 얹어**(보일 때 · 30분 · 누른 뒤 0.4초 · 새 타이머 0)
      `dayRollCheck` 가 자정을 넘긴 것을 알아채면 **「지난 오늘」 그대로인 값만** 오늘로 옮기고 다시 그린다(사람이 고른 날짜·요일은 그대로) ·
      입력 중·창 열림·저장 중·**운행 중**이면 미룸(`_dayPend` · 운행은 시작한 날 화면 그대로 → 퇴근 뒤) · 기록 날짜는 옮기지 않음 · 출석 기기는 다시 그리지 않음(날짜는 서버 KST) ·
      새 날짜 칸을 「처음 한 번 todayStr()」로 만들면 **`dayRollApply` 에 한 줄 더한다**.
    · 앱 오류 모으기: `error`·`unhandledrejection` → **`api/client-log.js`**(api 14개 · sendBeacon · text/plain) → Vercel 로그 **`[APP_ERR] v= kind= role= tab= ua= msg= at=`** 한 줄 ·
      Firestore 기록 0(셈만 `lib/rate-limit.js` `client-log` IP 1분 10·1시간 60 · 하루 1,000) · 늘 204 · 본문 2KB · 허용 출처 셋 · env 새로 0 · 규칙 0줄.
      보내는 칸 일곱(판·업종·역할·탭·기기·글 300자·파일 이름:줄:칸) — **업체·«회원»·전화·주소·토큰·주소창 0** · 전화 꼴·메일은 화면(`clogScrub`)과 서버(`scrub`)가 **같은 한 벌**로 가린다(묶음이 맞댄다) ·
      확장 프로그램·파일 없는 `Script error.` 버림 · 같은 오류 기기당 하루 한 번(`cos_clog_seen` · 기기 설정) · 한 페이지 10건 · 공유 화면(`s.html` 등)에는 아직 없음.
    · 묶음: 스텁 `tests/clog90b.js` · 크롬 `pw262/run90b.js` · 옛 묶음의 「api 12/13개」 약속은 `client-log.js` 를 빼고 센다(weather 와 같은 태도).
- 데이터: localStorage(기관별 키) + Firebase 동기화. `_demo` 기관은 읽기전용 샘플,
  **`_test` 는 마스터 + 마스터가 「🧪 테스트 출입」을 켠 승인 계정만**(규칙·앱 모두, v253) —
  규칙 `testOrgAdmin()` = `_test && (isAdmin() || testAccessOk())`,
  `testAccessOk()` = `users/{uid}.testAccess==true && approved && !withdrawn` (기사는 `approved` 가 없어 막힘).
  `testAccess` 는 **마스터만** 켜고 끈다(본인 변경은 users update 보호 목록으로 차단).
  마스터 권한을 안 주는 이유: 휴대폰 계정은 문자 인증만으로 비번을 바꿀 수 있다(v252).
  앱은 로그인 직후 `testOrgBlockedIfNotMaster()` 로 막는다(마스터·출입 허용 계정만 통과).
  마스터가 만든 `_test` 기사는 `ownerAlive` 에 「소유자가 마스터면 살아 있음」을 두어 통과한다.
  **v254: 출입 허용 계정도 `_test` 에서 기사 계정을 만들고·비번 바꾸고·끊는다**
  (규칙 `drivers` read 에 `testOrgAdmin` · `api/admin-account` 의 `isTestAccessFor(org)` —
  `_test` 기관에서만 열린다). `_test` 기사의 `ownerUid` 는 **항상 마스터**다
  (출입 허용 계정을 소유자로 두면 그 계정 체험이 끝날 때 기사가 같이 잠긴다).
- **v255 기사 읽기·쓰기 범위** (규칙 `firestore.rules`)
  - 읽기 `driverReadableKey` **10개**(v258): `members`·`cars`·`courses`·`org`
    ·`notices`·`rideState`·`carlog`·`deliveryDone`·`dropoffDone`·`driverAtt`
    → `payments`·`tax`·`payrollManual`·`staff`·`drivelogManual`·**`driverPay`** 는 막힌다.
    **v258: `attendance`·`attendanceTime` 도 뺐다** — 기사 화면에는 «회원» 출결을 읽는 자리가
    없는데 덩어리 동기화·리스너가 키 목록을 훑어 **출결 기록 전체가 기사 폰에 내려오고 있었다.**
    목록에서 빼면 `loadFromFirebase` 의 기사 가드가 **부르기 전에** 막아 요청이 안 나간다.
    앱도 `loadFromFirebase`·리스너에서 같은 목록(`DRIVER_READ_KEYS`)으로 한 번 더 막는다 — **두 곳을 같이 고쳐야 한다.**
  - 쓰기 `driverWritableKey` **4개**(v257): `carlog`·`deliveryDone`·`dropoffDone`·`rideState`
    → `driverAtt` 를 뺐고(v255 — 기사 출퇴근은 서버가 트랜잭션으로 쓴다),
    **`attendance`·`attendanceTime` 도 뺐다**(v257 — 기사 화면에 출결을 저장하는 길이 0개임을
    호출 그래프 + 실제 실행으로 전수 확인했다. 카드 토글은 `rideState` 에만 쓴다).
    앱도 같은 목록(`DRIVER_WRITE_KEYS`, `saveToFirebase` 가드)으로 한 번 더 막는다 —
    **두 곳을 같이 고쳐야 한다**(읽기 `DRIVER_READ_KEYS` 와 같은 규칙).
    백업 create 규칙도 이 목록을 따라가므로 자동으로 좁아진다.
    관리자·소유자 쓰기는 그대로다(직원 근태·수기 토글이 같은 키를 쓴다).
  - **v272: 기사 읽기 9개 — `notices` 를 빼고 `org` → `orgDriver` 로 바꿨다.**
    `notices` 는 기사 화면에 그리는 자리가 0곳인데 알림장 본문·대상 회원 이름이 내려왔다.
    `org` 에는 입금 계좌·도장 그림·사업자번호·대표자·보험요율·발신번호가 있어, 기사가
    **실제로 읽는 일곱 칸**(`name`·`icon`·`bizType`·`destName`·`destLat`·`destLon`·`tel`)만
    담은 요약 `orgs/{org}/data/orgDriver` 를 따로 둔다(`ORG_DRIVER_KEYS`·`buildOrgDriver`).
    ★ `bizType` 을 빼면 안 된다 — 기사는 로그인 때 `_userBizType` 를 **안 받으므로**
      `getBizType()` 이 이 칸으로 떨어진다(빠지면 네 업종 글자가 모두 「학원」이 된다).
    ★ 요약은 **관리자 저장 때 같이 쓴다**(`saveOrgSettings` → `saveOrgDriver` · 복원 길도) ·
      옛 업체는 **관리자가 들어올 때 한 번** 만들어진다(`syncFromFirebase`) · 기사 쓰기 금지 ·
      백업 제외(`_skipBackup`). **규칙 `driverReadableKey` 와 앱 `DRIVER_READ_KEYS` 를 같이 고친다.**
    ★★ **같은 자료를 두 키로 두면 리스너가 서로를 덮는다** (v272에 실제로 겪음, 커밋 전 수정).
      `org`·`orgDriver` 는 **둘 다 `orgSettings` 를 채운다.** 관리자는 키 목록을 안 거르므로
      두 리스너가 같이 붙어 **나중에 온 쪽이 이긴다** — `orgDriver` 가 뒤에 오면 `orgSettings`
      가 13칸 → **7칸으로 깎여** 계좌·도장·사업자번호가 사라지고(`tkd_org` 까지),
      그 뒤 업체 설정을 저장하면 **서버 `org` 까지 덮여 영구 손실**이 된다.
      → 관리자는 `orgDriver` 리스너를 **안 붙이고**(`keys.filter`), 핸들러도 역할별로 **갈라 둔다**
        (`org` 은 관리자만 · `orgDriver` 는 기사만). **두 곳을 같이** 봐야 한다.
      같은 자료를 요약본으로 또 두는 일을 할 때는 **리스너·동기화·저장 세 길을 모두** 본다.
    ★★ **로그인 때 도는 코드에서 `saveToFirebase` 를 함부로 부르지 말 것** (v272, 커밋 전 수정).
      그 함수는 둘러보기(`_demo`)·읽기 전용(기간 끝)을 막으면서 **안내를 띄운다** —
      데모는 토스트(「입력은 저장되지 않아요」), 읽기 전용은 **alert 창**(「방금 바꾼 내용은
      저장하지 않았어요」) + `syncFromFirebase` 재호출이다. 사용자는 아무것도 바꾸지 않았는데
      **들어오자마자** 그것을 보게 된다. → 부르기 전에 `isDemoMode()`·`isReadOnlyMode()` 로 막는다.
  - **v274(40-B): 기사 읽기 6개 — `members`·`cars`·`courses` 를 뺐다.**
    기사 폰이 **업체 전체 명단**(이름·주소·연락처)을 받고 있었다. `members` 는 기관 키 하나라
    규칙으로 차량별로 못 나눈다 → **차량별 읽기용 사본** `orgs/{org}/carData/{carId}` 를 두고
    기사는 **자기 차량 문서 하나**만 읽는다(규칙 `match /orgs/{orgId}/carData/{carId}`,
    가리는 기준은 `drivers/{uid}.carId` — 토큰 claim 이 아니다).
    · 사본에 담는 «회원» 칸은 **19개**(`CAR_DATA_MEMBER_KEYS`) — 기사 화면이 실제로 읽는 것만.
      `invoice`·`courier` 는 **택배 기사가 배송 완료 알림톡**에 쓴다(빠지면 본문이 빈다).
      `on`·`offOn` 은 **담지 않는다**(`rideState` 가 원본 — 담으면 원본이 둘).
      수강료·출석 PIN·거래처 사업자 칸·발신번호·급여 수기값은 **관리자 전용**이라 안 담는다.
    · 만드는 함수 `rebuildCarData()` — **전 차량 통째로** 다시 쓴다(그래서 배정이 바뀌면
      옛 차량 사본에서 자동으로 빠진다) · **없어진 차량 문서는 지운다** ·
      부르는 곳: `saveMembers`·`saveCars`·`saveCourses`(→ 빠른 배정·엑셀·차량 삭제가 다 거친다) ·
      복원 · **관리자 로그인 1회**(`syncFromFirebase` — 「옛 자료 옮기기」를 이것이 대신한다) ·
      **둘러보기·읽기 전용에서는 안 부른다**(v272 결함 ②).
    · 기사는 `loadCarData`·`applyCarData` 로 **한 문서에서 셋을 받는다** · 사본이 없으면
      폰에 있던 값을 그대로 쓴다(빈 화면 금지) · **관리자에게는 `carData` 리스너를 붙이지 않는다**
      (붙이면 관리자 화면의 `members`·`cars`·`courses` 원본이 자기 차량 하나 몫으로 깎인다 —
      v272 `orgDriver` 가 `orgSettings` 를 7칸으로 깎던 것과 **같은 꼴**).
    ★★ **폰이 부분 명단을 갖게 되면 「전체를 다시 만들어 저장하는」 코드가 남의 것을 지운다.**
      `saveRideStateFromMembers`(2092)가 그랬다 — `members`(이제 자기 차량만)로 지도를 처음부터
      다시 만들어 통째로 저장했다(실측: 넷 중 둘이 사라졌다). **기사는 받은 전체 지도에서
      내 «회원» 몫만 덮어쓰고**, 관리자는 명단 전체를 가졌으니 지금처럼 다시 만든다.
      `markDeliveryDone`·`markDropoffDone` 은 **이미** 폰의 지도에서 시작하므로 안전하다(실측).
      → 자료를 더 쪼갤 때(40-C) **「다시 만들어 저장하는」 자리를 먼저 찾아 본다.**
  - **v275(40-C): 기사 읽기 `orgDriver` **하나** · 기사 쓰기 **0개**.**
    기사가 쓰던 다섯 가지(탑승 토글·차계부·납품 완료·하차 완료·출퇴근)가 **업체 전체 문서**에
    들어 있어, 기사 폰이 **남의 차량 기록과 직원 근태까지** 받고 **통째로 덮어썼다**.
    → **차량별 기록 문서** `orgs/{org}/carState/{carId}` 하나로 옮겼다(원본 하나 — 두 곳에 두면 서로 덮는다).
    `{ ride:{회원id:{on}} · rideOff:{회원id:{offOn}} · carlog:{records,plans}
       · delivDone:{회원id:날짜} · dropDone:{회원id:날짜} · att:{날짜:{in,out}} }` (`CAR_STATE_PARTS`)
    · **로컬 모양과 load/save 함수 이름·인자를 그대로 뒀다** — 그래서 관리자 화면(수납·세무·급여·
      명세서·운행기록부·근태·차계부·대시보드)은 **한 줄도 안 바뀐다**. 바뀐 것은 「서버에 어떻게
      올리고 내리는가」뿐이다(실측: 네 업종 × 네 크기 18~19곳의 글자·숫자가 v274 와 같다).
    · 관리자는 **전 차량을 합쳐** 보고(`loadAllCarState`→`mergeCarState`) 저장할 때 **다시 쪼갠다**
      (`splitCarState`→`saveCarState`) · 기사는 **자기 문서 하나**만 읽고 쓴다.
      합친 출퇴근을 옛 모양(`{carId_날짜:…}`)으로 돌려주는 `mergedDriverAtt` 가 있어서
      `buildPayrollData`·근태 네 화면이 안 바뀌었다(v272 `carPay` 와 같은 방법).
    · **직원 근태(`st…`)는 차량과 무관** → `data/staffAtt`(관리자 전용)로 **따로** 간다.
      관리자 리스너에서 다섯 키를 빼고 `staffAtt` 를 넣었다 — 핸들러는 **직원 키만** 합친다.
    · 서버 `api/driver-auth.js` `punch`(출퇴근)도 **같은 문서**를 **트랜잭션 그대로** 고친다.
      키가 `carId_날짜` → **`날짜`** 로 짧아졌다(문서가 이미 차량별이라 접두사가 필요 없다).
    · 옛 `data/*` 다섯 키는 **읽지도 쓰지도 않는다** — 관리자 로그인 1회에 **옮기고**
      `data/migration` 에 `{carState:true}` 를 찍는다(**멱등** — 표시는 다 옮긴 뒤에 찍으므로
      중간에 끊기면 다음 로그인에 다시 한다). **옛 키는 지우지 않는다**(되돌릴 길 · 삭제는 나중 회차).
      ★★ **표시는 「정말 썼을 때만」 찍는다** (v275 보정, 커밋 뒤 바로 고침) —
        `saveCarState()` 가 **참·거짓을 돌려주고** 그 값이 참일 때만 `migration` 을 쓴다.
        배포는 **앱 먼저 → 규칙 나중**이라 그 사이에는 `carState` 쓰기가 규칙에 **거부된다**.
        전 판은 거부돼도 표시를 찍어 **옛 기록이 영원히 안 옮겨졌다**(스텁으로 재현 → 고침 →
        대조로 확인). 저장 함수가 오류를 삼키는 자리에 「완료 표시」를 붙일 때는 **항상**
        성공 여부를 돌려받아야 한다.
    · 규칙: `match /orgs/{orgId}/carState/{carId}` (기사는 `myCarId(orgId)==carId` 만 읽기·쓰기) ·
      `driverReadableKey` = `['orgDriver']` · `driverWritableKey` = **항상 거짓** ·
      앱의 `DRIVER_READ_KEYS`·`DRIVER_WRITE_KEYS` 와 **같이 고친다**.
    ★★ **배정이 바뀌면 그 «회원» 몫이 따라 움직여야 한다** — `saveMembers` 가 `saveCarState()` 를
      부른다. 안 부르면 3호차로 옮긴 «회원» 의 탑승·완료 기록이 1호차 문서에 남아 **옛 기사에게 보인다**
      (실측 표: 다가을을 car2→car1 로 옮기면 ride·delivDone·dropDone 이 car1 문서로 이동,
      가하은의 하원 몫은 car2 에 그대로).
    ★★ **백업 문서 id 에는 `/` 를 넣을 수 없다** (v275, 커밋 전 크롬에서 잡음).
      `_backupBeforeSave` 가 문서 id 를 `<key>__<시각>` 으로 만드는데, key 를 `carState/car1` 로
      주면 `orgs/{org}/backups/carState/car1__시각`(**홀수 칸**)이 되어 Firestore 가 거절한다 —
      바깥 try/catch 가 삼켜서 **백업만 조용히 빠진다**. → `_backupBeforeSave(…, idKey)` 네 번째
      인자로 **id 는 `carState_car1`**, **`key` 필드는 `carState/car1`** 로 나눠 적는다
      (규칙과 오래된 백업 정리가 보는 것은 `key` 필드다 · 서버 `punch` 도 같은 꼴).
  - **v277(43-0): 차량 기록은 「바뀐 칸만 트랜잭션으로」 · 관리자도 듣는다.**
    v275·v276 은 `carState/{carId}` 를 **문서 통째로**(setDoc) 썼다. 그래서 같은 차량을 두 사람이
    만지면 **나중에 쓴 쪽이 앞사람 것을 지웠다** — ① 기사가 방금 끈 탑승 토글이 관리자 저장
    한 번에 되살아나고, ② **서버 `punch` 가 찍은 출근 시각까지 지워져 급여에서 빠졌다**(실측).
    · `saveCarState()` 는 **기준본**(`_csBase` — 마지막으로 서버에서 받은 값)과 지금 로컬을 견줘
      **다른 칸만** `runTransaction` 으로 얹는다(`carStatePatch`→`carStateApply`→`writeCarStatePatch`).
      칸 단위: `ride[회원]`·`rideOff[회원]`·`delivDone[회원]`·`dropDone[회원]`
      · `att[날짜].in`/`.out` **따로** · `carlog.records` 는 **id 로**(지운 것은 지운 채로)
      · `carlog.plans[차량]`. **바뀐 것이 없으면 아예 안 쓴다.**
    · ★ **`att` 의 원본은 서버 `punch`** 다 — **기사 앱은 `att` 를 아예 안 보낸다**(`withAtt=false`).
      앱에서 `att` 를 쓰는 곳은 관리자 수기 토글 `toggleDriverAtt` 하나뿐이다(전수 확인).
    · ★ **관리자에게 `carState` 컬렉션 리스너를 되살렸다**(v275 에서 뺐던 것).
      「저장할 때 다시 쪼개니 리스너가 필요 없다」고 적었는데 **받지 않으면 옛 값을 쓴다**를 못 봤다.
      쓰기(합치기)와 듣기는 **둘 다** 있어야 한다. 입력 중(`INPUT`/`TEXTAREA`/`SELECT` 포커스)이면
      다시 그리지 않는다(글자 넣는 중에 화면이 튀지 않게).
    · 기준본은 `loadAllCarState`·`loadMyCarState`·두 리스너·쓰기 성공 때 갱신한다.
    · 참·거짓 돌려주기(v275 보정1)·백업(`carState_<차량>` id)·둘러보기/읽기 전용 막기는 **그대로**.
    · 서버 `api/driver-auth.js punch` 는 **이미 트랜잭션**이라 안 건드렸다.
    ★★ **저장 함수가 「폰의 값을 통째로」 올리면, 받는 길(리스너)이 없을 때 반드시 남의 것을 지운다.**
      자료를 문서로 쪼갤 때는 **쓰기(합치기)와 듣기를 같은 회차에** 본다.
  - **v283(54): 차이표는 「첫 기다림 앞에서 한꺼번에」 만든다.**
    v277~v282 는 `saveCarState()` 안에서 **차량마다** 차이표를 만들고 바로 `await` 로 기다렸고,
    직원 근태 차이표는 **차량 쓰기가 다 끝난 뒤**, 기사 차이표는 **백업 읽기 뒤**에 만들었다.
    기다리는 사이 리스너가 **기준본(`_csBase`·`_saBase`)만** 새것으로 바꾸면, 떠 놓은 옛 로컬과
    견줘 **방금 서버가 찍은 칸을 「지움」으로 계산**했다 — 셋 다 실측(스텁 + 실제 크롬):
    ① 둘째 차량부터 — 다른 차량 기사의 출근(서버 `punch`)이 지워졌다(**급여에서 빠진다**)
    ② 직원 근태 — 도우미 출근(서버 `punchStaff`)이 지워졌다
    ③ 기사 — 관리자가 방금 끈 토글이 되살아났다
    → 지금은 **차량별 차이표 목록 + 직원 근태 차이표를 먼저 다 만들고** 그다음에 차례로 쓴다.
      기사도 차이표를 **백업 읽기 앞**으로 올렸다(백업·쓰기 순서는 그대로).
    ★★ **기준본과 견줄 값은 「같은 순간의 것」이어야 한다** — 「바뀐 칸만 쓰기」를 쓰는 곳은
      **차이표 만들기와 첫 `await` 사이에 아무것도 끼지 않게** 한다(리스너가 그 사이에 온다).
  - **v284(58): 저장은 「한 줄로」 · 받을 때는 덮지 말고 「얹는다」.**
    v283까지는 저장 하나가 끝나기 전에 다른 저장·리스너·동기화가 끼어들면 **로컬과 기준본의
    짝이 어긋났다.** 셋을 실측했다(스텁 + 실제 크롬 · 크롬은 **망 지연을 흉내 내야** 겹친다):
    A **빠르게 두 번 누른 탑승 토글은 마지막 누름이 사라졌다**(폰도 서버도 첫 누름) —
      (a) 둘째 저장은 기준본=로컬이라 차이표가 비어 **안 쓰고**
      (b) 첫 저장의 **리스너 메아리**가 폰의 새 값을 덮었다
    B 차계부 **계기판 km 수정**은 저장이 두세 번 **따로** 돌았다
    C **로그인 동기화 중**에 누르면 서버에 켜져 있던 탑승이 **폰의 옛 빈 값으로 지워졌다**
    → ① `saveCarState()` 는 **한 줄**로 돈다(`_csSaveRun`·`_csSaveAgain`). 돌고 있으면 새로
      시작하지 않고 「한 번 더」만 표시하고, 끝난 뒤 **그때의 로컬·기준본으로 다시 계산**한다.
      돌려주는 참·거짓은 **마지막 저장 결과**(v275 보정1 의 약속 그대로).
    → ② 리스너·동기화는 **「서버값 + 아직 안 올린 내 변경」**을 쓴다(`csRebase`·`saRebase`).
      기준본은 **받은 서버값 그대로** 두고, 얹기는 **그 전 기준본**으로 센다(순서가 중요).
      **기준본이 없으면(첫 로그인) 서버가 이긴다** — 폰의 옛 값을 서버 위에 얹지 않는다.
    → ③ 내 쓰기의 **메아리**는 「보낸 값」(`_csFlight`·`_saFlight`) 기준으로 센다 —
      안 그러면 「보낸 뒤에 또 누른 것」이 0으로 보여 사라진다.
    → ④ 차계부 계기판 수정은 **저장 한 번**(`_carlogHold` 로 모아서 끝에 한 번).
    ★ **막힌 저장은 줄에 넣지 않는다** — 둘러보기·읽기 전용은 `saveCarState()` **맨 앞**에서
      막고(안내는 기존 `readOnlyBlocked`) 줄에 쌓지 않는다.
    ★ **로그아웃·차량 바뀜(`helperSwitchCar`)에서 줄을 비운다**(`csQueueReset()`) —
      안 비우면 줄에 남은 저장이 **다음 사람·다음 차량 문서**로 간다.
    ★ 동기화는 기준본↔로컬을 맞추는 **그 구간**에만 `_csSyncing` 을 켠다(끝나고 줄을 한 번 돌린다).
      「옛 자료 옮기기」 호출은 그 구간 **뒤**라서 참·거짓이 흐려지지 않는다.
    ★★ **「저장 중에 또 저장」이 생기는 코드를 쓸 때는 저장을 줄로 세우고, 받는 길도 같이 본다.**
      쓰기만 고치면 메아리가 되돌리고, 받기만 고치면 둘째 저장이 비어 안 쓴다 — **둘 다** 필요하다.
    ★ **정정(코스로드58)** — 54 보고문의 B 「계기판 수정에서 기록이 사라진다」는 **같은 id 로
      다시 넣는 지어낸 장면**에서만 맞다. 실제 화면 함수(`saveCarlogEntry`)는 다시 넣을 때
      **새 id** 를 쓰므로 그 길은 처음부터 기록을 잃지 않았다(`tests/queue58.js` B-1 로 실측).
  - **v285(58 보정1): 「서버가 이겨야 하는 때」·동기화 표시·저장 줄 비우기 바로잡기.**
    v284 의 ①②를 넣으면서 생긴 셋을 재현해 고쳤다(스텁 + 실제 크롬):
    ① **읽기 전용(기간 끝)·둘러보기에서는 얹지 않는다** — `csRebase`·`saRebase` 맨 앞에서
      `isReadOnlyMode()`·`isDemoMode()` 면 **서버값을 그대로** 돌려준다.
      왜 — 읽기 전용이면 `saveCarState()` 가 `readOnlyBlocked()` 로 안내하고
      `syncFromFirebase` 로 **화면을 되돌리는데**(v279), v284 의 얹기가 **막힌 그 변경을 다시 얹어**
      값이 바뀐 채 남았다(안내는 떴는데 화면은 그대로 · 새로고침하면 사라진다).
      ★ 이 **한 자리**가 동기화와 리스너 셋을 모두 덮는다.
    ② **`_csSyncing` 은 try/finally 로 반드시 끈다** — `syncFromFirebase` 를 얇은 껍데기로 감싸고
      안쪽을 `_syncFromFirebaseOnce` 로 두었다. 안에서 무엇이 던져도 표시가 켜진 채 남지 않는다
      (남으면 그 뒤 저장이 **조용히 거짓만** 돌려주며 새로고침 전까지 안 올라갔다).
      ★ **겹쳐 불릴 때**(로그인 직후 + `readOnlyBlocked` 재호출 등)는 `_csSyncDepth` 로 세어
        **마지막 한 겹만** 구간을 닫는다(`_csSyncEnd()` 한 자리).
    ③ **`_csSaveRun` 은 「내 차례일 때만」 비운다** — v284 는 `finally{ _csSaveRun=null; }` 라,
      저장이 도는 중 `csQueueReset()` 뒤에 시작된 **새 저장의 표시까지** 비워 셋째 저장이
      줄을 안 서고 겹쳐 돌았다(실측). 이제 `if(_csSaveRun === _myRun)` 일 때만 치운다.
    ★★ **「받은 값에 내 변경을 얹는」 코드를 두면, 「서버가 이겨야 하는 때」를 전수로 적어 둬야 한다**
      — 첫 로그인(기준본 없음) · 읽기 전용 · 둘러보기 · 도우미 차량 바뀜(`_csBase={}`)은 덮었다.
      **로그아웃 뒤 다른 업체 로그인은 아직 기준본을 안 비운다**(아래 대기 목록).
  - **v286(58 보정2): 사람·업체가 바뀌면 「그 사람 몫의 기억」을 전부 버린다.**
    `csQueueReset()` 이 저장 줄만 비우고 **기준본을 안 비웠다.** 그래서:
    · 서버 업체는 `orgIdFromUrlOrDefault()` → `?org=` 가 없으면 **`window._userOrgId`** 라
      같은 탭에서 **계정만 바꿔도 업체가 바뀐다**(새로고침 없음)
    · 로컬 키 꼬리는 `curOrgId()` → **`?org=` 만** 본다 → 두 계정이 **같은 로컬 칸**을 쓴다
    · 그래서 앞 업체의 기준본 + **아직 안 올린 로컬 변경**이 남으면, 다음 업체 동기화에서
      v284 의 얹기가 **그 변경을 새 업체 서버값 위에 얹었다** — 스텁 실측:
      **A 업체에서 끈 «회원»1 탑승이 B 업체 «회원»1 에 얹히고 B 서버까지 바뀌었다.**
    ★ **차량 id 는 업체 사이에 실제로 겹친다** — 새 업체 기본 차량이 `car1`~`car5`(`loadCars`) ·
      «회원» id 도 1부터 → **남의 업체 실제 «회원»** 에 얹힌다.
    → `csQueueReset()` 이 `_csBase`·`_saBase`·`_csFlight`·`_saFlight`·`_csSyncDepth` 까지 비운다.
      부르는 곳은 **둘**(`logout()` · `helperSwitchCar()`) · 마스터 `?org=` 는 **새로 페이지를
      받으므로** 전역이 애초에 비어 있다.
    ★★ **「받은 값에 내 변경을 얹는」 장치를 두면, 사람·업체가 바뀔 때 버릴 전역을 전수로 적는다.**
  - **v287(59-B1): 로그아웃은 「화면을 새로 받는다」.**
    `logout()` 끝에서 `_logoutReload()` — **`signOut` 이 끝난 뒤** `location.replace(주소)`.
    왜 — 로그아웃 뒤 같은 탭에 **앞 사람 기억이 남았다**(59-A 실측):
    · 관리자 리스너 **17개**(`carState` 컬렉션 1 + `data` 16키)는 **해지 함수를 안 들고 있어**
      계속 돌며 받은 값으로 **로컬을 통째로 덮었다** — 게다가 `startFirebaseListeners()` 가
      **동기화마다** 다시 걸어 **쌓였다**(A→B 로 들어오면 34개 · 절반이 앞 업체를 듣는다)
    · `_readOnlyMode` 가 참으로 남아 **다음 사람도 읽기 전용**이었다
    · 메모리 전역(명단·업체 설정 등)이 그대로였다
    → 목록을 하나하나 비우는 길은 **새로 더할 때마다 빠뜨린다.** 한 번에 버린다.
    ★ **`signOut` 을 기다려야 한다** — 안 기다리면 인증이 남아 새 화면이 **자동으로 다시 로그인**된다.
      `_authStillSignedIn()` 이 비는 것을 보고 가고, **3초 제한**을 둔다(signOut 이 안 끝나도 간다).
    ★★ **익명은 로그아웃으로 본다** — 이 앱은 사용자가 없으면 `onAuthStateChanged` 에서
      **곧바로 익명 로그인**을 한다. 익명을 「로그인 중」으로 보면 로그아웃이 **매번 3초** 걸린다.
    ★ `?org=` 는 **그대로** 둔다(마스터·`_test` 길) · 「로그인 유지」 키는 **먼저** 지운다.
    ★ `_readOnlyMode = false` 도 같이 둔다 — 새로 받기가 막히는 자리(내장 브라우저) 대비.
    ★ 나가는 길 전수(7곳)가 모두 이 함수를 지난다: 머리줄 「나가기」(관리자·기사·도우미·둘러보기) ·
      승인 대기 · 기간 끝 · 기사 막힘 · 탈퇴 둘. **마스터**는 `?org=admin` 으로 새로 받고(안전),
      **`_test` 막힘 「확인」**은 `location.reload()` 라 로그아웃이 아니다(인증은 남는다 — 종전 그대로).
  - **v288(59-B2): 첫 동기화가 끝나기 전에는 서버로 쓰지 않는다.**
    `_firstSyncOk` 깃발 하나 — 동기화가 **한 번이라도 끝나면** 참(`okToWriteNow()` =
    `_firstSyncOk || _csSyncDepth > 0`). 막는 곳 **셋**: `saveToFirebase`·`saveCarState`
    ·`rebuildCarData`. 막히면 토스트(`firstSyncBlocked`)로 **왜 안 됐는지** 알린다.
    왜 — 로그인 직후 1초 안에 저장하면 **앞 업체(또는 폰에 남은) 자료가 새 업체 문서로** 올라갔다
    (59-A 실측). 그 1초는 `initApp()` 이 `setTimeout(…,1000)` 으로 동기화를 **미루던** 시간이다 —
    까닭은 「Firebase 가 준비될 때까지」였다. 그래서 **기다리는 까닭을 깃발로 바꿨다**:
    `startFirstSync()` 가 `_fbReady` 를 **최대 10초** 기다리고, 실패하면 **2초 간격 2번** 다시 하고
    그래도 안 되면 alert 로 알린다(조용히 넘어가지 않는다).
    ★ `saveCarState` 는 막을 때 `_csSaveAgain = true` 를 세워 **동기화가 끝나면 그 저장이 이어진다**.
    ★★ **「준비될 때까지 1초 기다린다」는 코드를 보면 깃발로 바꿀 자리인지 먼저 본다** — 시간은
      보장이 아니다(느린 폰에서는 모자라고, 빠른 폰에서는 그 사이에 사람이 단추를 누른다).
    **v291(59-B2 보정1): 공유 링크 네 곳도 같은 문지기를 지난다.**
    `shareIssueClientRange`·`shareIssueOneInvoice`·`shareIssueNotice`·`shareIssuePayslip` 은
    `setDoc(doc(_db,'shares',token))` 를 **직접** 불러 깃발을 안 봤다 — 로그인 직후 동기화 전에
    누르면 **폰에 남은 앞 업체 자료로** 링크가 나가고, 그 링크는 **로그인 없이 30일** 열린다
    (스텁 실측: 발급된 문서 안에 앞 업체 알림장 본문이 그대로 들어갔다).
    → 네 함수 **머리**(자료 만들기·사진 올리기보다 앞)에 `okToWriteNow()` 한 줄 ·
      안내는 「자료를 불러오는 중이에요. 잠시 뒤 다시 시도해 주세요.」(기존 `{error:…}` 꼴).
    ★ 문지기 자리는 이제 **일곱**(`!okToWriteNow()` 로 센다) — `saveToFirebase`·`saveCarState`
      ·`rebuildCarData` + 공유 넷. `tests/share291.js` ④ 가 그 수와 네 함수 머리를 지킨다.
    ★★ **`saveToFirebase` 를 거치지 않는 「직접 쓰기」는 문지기를 따로 붙여야 한다** —
      새 창구를 만들 때 `setDoc`·`updateDoc`·`deleteDoc`·`runTransaction`·`uploadString` 을
      **직접** 쓰면 v288·v284·v279 의 문지기(첫 동기화·읽기 전용·둘러보기)를 **모두 비켜 간다**.
  - **v289(59-B4): 관리자 리스너도 해지 함수를 들고, 다시 붙이기 전에 뗀다.**
    `_adminUnsub` 배열 + `stopAdminListeners()` · `startFirebaseListeners()` 는 **맨 앞에서** 뗀다 ·
    `logout()` 도 부른다(새로 받기보다 **앞에** 둔다 — 새로 받기가 막히는 자리 대비).
    등록은 `onSnapshot(` 을 **감싼 `onSnap(`** 하나로 통일했다(둘 다 고치지 않도록).
    ★ 그 밖의 `onSnapshot` 셋은 이미 해지 함수를 들고 있다(`_carDocUnsub` 둘 · `_helperCarUnsub`).
  - **v290(59-B5): 자격증(교육비 납입증명서 이력)도 업체 꼬리 + 내려받기.**
    `tkd_certificates` 는 **올리기만**(`saveCertificates` → `saveToFirebase('certificates')`) 하고
    **꼬리도 없었다** → 다른 업체 자격증 이력이 그 기기에 **영구히** 남았다(59-A 실측).
    고친 곳 넷: `ORG_KEYS` · 동기화 `loadFromFirebase('certificates')` + 로컬 쓰기 ·
    리스너 `keys` 목록 · 리스너 핸들러 갈래. 기사는 `DRIVER_READ_KEYS` 로 **안 받는다**.
    ★ **「올리기만 하는 키」 전수 검사를 묶음에 박아 두었다**(`tests/cert290.js` ⑤) —
      `saveToFirebase('…')` 는 18개, 내려받기·리스너에 없는 것이 **0개**여야 한다.
      ★ 그 검사는 소스에 `var keys = [` 가 **둘**(백업 `tkd_…` · 리스너)임을 가려 읽어야 한다.
    ★ 아직 안 한 짝: `backupData()`·`restoreData()` 의 `tkd_…` 목록에는 `tkd_certificates` 가
      **없다**(백업 받기에 자격증이 안 담긴다 — 고치기 전부터 그랬다 · 사장님 판단 대기).
  - **v292(59-B3): 기기 저장 칸 꼬리도 「로그인한 업체」 하나로.**
    `ORG_KEYS` 20개의 꼬리를 정하던 `curOrgId()` 가 **`?org=` 만** 보았다 —
    `cosroad.com` 에는 `?org=` 가 없으니 **모든 업체가 `tkd_*__cosroad_default` 한 칸**을
    같이 썼다(59-A). 이제 **`getFbOrgId()`** 를 그대로 부른다 —
    `saveToFirebase`·`loadFromFirebase`·`deliveryDoneKey`·`dropoffDoneKey` 가 **이미 쓰는** 그 함수다.
    ★ **기사·도우미는 `_userOrgId` 가 비어 있다**(「로그인 유지」 키가 갈리지 않게 — 3615행 쪽지) →
      `orgIdFromUrlOrDefault()` 로는 안 갈린다. **`getFbOrgId()`**(= `_driverOrg` 우선)여야 갈린다.
    ★ 앱이 아직 안 떴을 때는 `urlOrgId()`(주소만) 로 떨어진다 · 되돌아 들어오기는
      깃발(`_inScope`) 하나로 막는다(`orgIdFromUrlOrDefault` 가 `tkd_orgId` 를 읽는다).
    ★ **옛 `cosroad_default` 칸은 지우지도 옮기지도 않는다** — 새 칸은 비어 있고 첫 동기화가
      **서버 값으로** 채운다(서버가 이긴다 · 되돌릴 길을 남긴다 · 사장님 결정).
    ★★ **글 맨 위의 `let members=loadMembers()` 다섯 줄은 「로그인 전」에 돈다** —
      `orgSettings`(1457)·`courses`(1532)·`cars`(2869)·`members`(2936)·`notices`(2943).
      그때는 업체를 모르니 **되돌림 칸**을 읽는다. `initApp()` 이 앞 셋은 다시 읽었지만
      **«회원»·«알림장» 둘은 안 읽어서**, 서버에 그 업체 문서가 **아직 없는 갓 만든 업체**에서
      동기화의 `if(fbMembers)` 가 덮지 않아 **앞 업체 명단이 화면에 남았다**(크롬 실측:
      고치면 0명 · 안 고치면 「A업체 가하은」). → `initApp()` 에서 둘도 다시 읽는다.
    ★ 서버에 **안 올라가는** 업체 칸은 **`tkd_support_seen` 하나**다(「본 공고」 표시 —
      사람이 넣은 자료가 아니다). 꼬리가 갈리면서 **「새 공고」가 한 번 다시 보인다**(자료 손실 0).
    ★ `?org=` 길(마스터 `admin`·`_test`·둘러보기 `_demo`)은 **주소가 이긴다** — 종전 그대로.
  - **v315(72-B): 「배열+id」 자료 넷도 「바뀐 레코드만」 — `members`·`cars`·`staff`·`courses`.**
    v314 까지 이 넷은 `data/{키}` 문서를 **통째로**(setDoc) 썼다. 그래서 관리자 둘(또는 두 기기)이
    **서로 다른 «회원»** 을 거의 같이 고치면 **나중에 저장한 쪽이 앞사람 것을 지웠다**
    (스텁·크롬 양쪽 실측 · v277 `carState` 와 **같은 함정**).
    · 한 벌은 **`idDiff`·`idApply`·`lsRebase`·`writeListPatch`·`saveListKey`** 다섯이다
      (`carState` 의 `carStatePatch`·`carStateApply`·`csRebase` 와 **같은 꼴**).
      레코드 id 는 `_lsIdOf` 하나로 읽고(`id` 칸), 기준본은 `_lsBase`·보낸 값은 `_lsFlight`.
    · 셈 규칙: **같은 레코드는 나중 이김**(알림 없음 — 사장님 결정) · **지움이 이긴다**
      (내가 고쳤지만 서버에서 사라진 레코드는 **되살리지 않는다**) · 내가 **새로 만든**
      레코드(`fresh`)만 더한다 · **`on`·`offOn` 은 견줄 때 뺀다**(원본은 `carState.ride`).
    · 막는 셋(둘러보기·읽기 전용·첫 동기화)과 줄 세우기(`_lsSaving`·`_lsAgain`)는
      `saveCarState` 와 **같은 자리·같은 문구**다 · 문서 자리는 **`getFbOrgId()`**.
    · **일부러 통째인 자리는 둘**(복원 · 전체 삭제) → `saveMembers({whole:true})` 꼴로
      부르고 **기준본을 그 값으로 맞춘다**(v295 와 같은 태도) · **두 번 묻지 않는다**.
    · 로그아웃 짝: `csQueueReset()` 이 `_lsBase`·`_lsFlight`·`_lsSaving`·`_lsAgain` 도 비운다(v286).
    · `users/{uid}` 두 곳(탈퇴 `doWithdraw` · 테스트 출입 `masterTestAccessGo`)도 **그 칸만**
      고친다(`updateDoc` · 끄기는 `deleteField`). 그 문서는 **서버도 쓴다**(`paidUntil` …) —
      통째로 되쓰면 보호 칸이 `affectedKeys()` 에 들어가 **쓰기 자체가 거부된다**(에뮬레이터 실측).
    ★★ **`window._firestore` 에 안 넣은 함수는 그것을 쓰는 코드를 「조용히 건너뛰게」 만든다** —
      v277·v282·v295 가 만든 「바뀐 칸만」 쓰기 **셋**(`writeCarStatePatch`·`writeAttendancePatch`
      ·`writeStaffAttPatch`)은 `runTransaction` 이 **import·노출 줄에 없어서**
      `if(!runTransaction) … return false` 로 빠져 **실서비스에서 한 번도 돌지 않았다**
      (배포본 `cosroad.com/index.html` 274·293행으로 확인 · v315 에서 넣었다).
      묶음들은 `window._firestore` 를 **가짜로 끼워 넣으면서** 그 안에 `runTransaction` 을
      넣어 두었기 때문에 **아무도 못 잡았다.** → 이제 `tests/list72.js` ⑦ 이 **소스의
      import·노출 줄**을 지키고, `pw262/run315.js` ⓓ 가 **실제 크롬에서 트랜잭션이 도는지**를
      재면서 **빼면 0건이 되는 것**(= v314 배포본)까지 대조한다.
      → **가짜를 끼워 넣는 묶음을 쓸 때는 「소스가 정말 그것을 들고 있나」를 따로 재야 한다.**
  - **v316(72-B 보정1): 그 기간 「기기에만 남은 기록」을 첫 동기화에 한 번 올린다.**
    v277~v314 동안 패치 쓰기 셋이 안 돌아서 앱에서 누른 **탑승 토글·차계부·납품/하차 완료
    ·수기 근태·수기 출석**이 **그 기기 localStorage 에만** 남았다. 그런데 v315 로 앱을 열면
    **그 기록이 사라진다** — 첫 동기화의 얹기(`csRebase`·`saRebase`·`atRebase`)는
    **「그 전 기준본」**으로 세는데 새로 연 페이지에는 기준본이 **없어서**(= 첫 로그인은 서버가
    이긴다) 얹기를 건너뛰고 서버값으로 덮고, 그 뒤 저장해도 차이표가 비어 **0건**이다
    (`tests/left316.js` ① 로 재현 — 올리기 전 상태와 올린 뒤를 나란히 잰다).
    → **`uploadLeftoverOnce()` 한 곳**이 첫 동기화에서 **한 번** 「서버에 **없는** 칸」만 보낸다.
    · **지움(drop)을 안 보낸다** · **값이 다른 칸(수정)도 안 보낸다**(서버 `punch`·다른 기기가
      더 새것일 수 있다) — 그래서 **「없는 칸」만**이다(사장님 지시 11-11 13:46).
    · 거르는 한 벌 넷: `_addsOnlyMap`·`_addsOnlyRec`·`_addsOnlyCell`·`_addsOnlyCs`.
    · **기기+업체마다 한 번** — `tkd_leftover316__<업체>`(서버에 안 올리는 **기기 표시**라
      `ORG_KEYS` 에 넣지 않고 꼬리를 손으로 붙인다 · `tkd_support_seen` 과 같은 성격).
      매번 하면 **남이 지운 칸을 이 기기가 계속 되살린다.** 표시는 **정말 다 썼을 때만** 찍는다.
    · 기사는 **자기 차량 하나** · **`att` 는 안 보낸다**(출퇴근 원본은 서버 `punch`) ·
      직원 근태·출석은 **관리자만**(규칙이 기사를 막는다) · 둘러보기·읽기 전용·출석 기기는 **안 한다**.
    · 올린 값을 **돌려받아 그 자리에 끼운다**(`_cs`·`fbStaffAtt`·`fbAtt`) — 안 하면 올리고도
      아래에서 **옛 서버값으로 덮여** 화면에서 사라진다.
    ★★ **`splitCarState()`·`driverCarStateLocal()` 은 전역 `members`·`cars` 를 본다** —
      그 둘은 **글 맨 위에서 「업체를 모르는 채」 읽히고** `initApp()` 이 다시 읽는다(v292).
      그래서 **동기화 안에서 로컬을 쪼개는 코드는 `initApp()` 뒤에 돌아야 한다**
      (묶음도 `initApp()` 과 같은 다시 읽기를 해야 한다 — 빼먹고 「안 올라간다」로 잘못 읽었다).
    ★ `deliveryDoneKey()`·`dropoffDoneKey()` 는 꼬리가 **밑줄 하나**(`tkd_delivery_done_<업체>`)
      이고 `ORG_KEYS` 가 아니다 — 묶음에서 `__<업체>` 로 적어 두고 또 한 번 잘못 읽었다.
  - **v317(72-C): 「map 꼴」 자료 다섯도 「바뀐 레코드만」 — 수납·세무·급여 4값·수기 둘.**
    `payments`·`tax`·`driverPay`·`drivelogManual`·`payrollManual` 은 **문서 통째로** 쓰고 있었다 —
    관리자 둘이 **서로 다른 달·다른 차량**을 고치면 나중에 저장한 쪽이 앞사람 것을 **지웠다**
    (`tests/map317.js` ① 이 다섯 키 모두 재현 · ② 가 둘 다 남는 것을 잰다 · 크롬 `pw262/run317.js` ⓐ).
    → **한 벌**(`MAP_KEYS`·`mapFlat`·`mapDiff`·`mapApply`·`mpRebase`·`writeMapPatch`·`saveMapKey`) —
      v315 의 배열+id 틀과 **같은 모양**이고, 다른 점은 **레코드를 「경로」로 센다**는 것뿐이다.
    ★ **「레코드 단위」는 키마다 다르다** — 자료 모양이 정한다(`MAP_DEPTH` 한 자리):
      · `payments` **1** (`«회원»id_YYYY_MM`) · `tax` **1** (`YYYY_MM`) · `driverPay` **1** (차량)
      · `drivelogManual` **2** (차량 › 달) · `payrollManual` **가지마다**(`holidays` 2 · `cars` 3)
      ★ 경로를 잇는 글자는 **`\u0001`** 이다 — 달·차량 id 에 들어갈 수 없는 글자여야 한다
        (`_` 나 `/` 로 이으면 `1_2026_11` 같은 키가 **쪼개져** 엉뚱한 레코드가 된다).
      ★ **`tax` 는 그 달 통째가 한 레코드다** — 같은 달을 둘이 고치면 **여전히 나중이 이긴다**
        (수입·지출 줄에 id 가 없다 · 더 잘게 나누려면 줄마다 id 를 붙여야 한다 — 72-D/E).
    ★★ **`driverPay` 는 v255부터 「올리기만」 했다** — 동기화에 `loadFromFirebase('driverPay')` 가
      **없고** 리스너에도 가지가 없어, 급여 4값(시급·식대·공제방식·출퇴근거리)이 **그 기기에만**
      남았다(다른 기기·새 기기에서는 빈 값이라 급여 화면이 기본값으로 셌다). v290 `certificates` 와 **같은 꼴**이다.
      → 동기화 한 줄 + 리스너 가지를 넣었다. `tests/cert290.js` ⑤ 의 「올리기만 하는 키」 전수 검사가
      **이것을 못 잡았다** — 그 검사는 `saveToFirebase('…')` 를 세는데 v317부터 이 다섯은
      `saveMapKey()` 로 부르기 때문이다. 그래서 **`MAP_KEYS`·`LIST_KEYS` 도 같이 세게** 고쳤다.
    ★ **`saveToFirebase` 가 참·거짓을 돌려준다**(일곱 자리 전부) — v316 까지는 **아무것도**
      안 돌려주어 `saveListKey` 의 「통째·첫 저장」 갈래가 **실패해도 참**이라 했다(v275 보정1 위반).
    ★ **기준본 업체 표시는 한 자리**(`baseOrgGuard()`) — 같은 탭에서 **계정만** 바꿔도 업체가
      바뀌므로(v286), 기준본을 **읽는 자리마다** 그것을 지나게 하고 바뀌면 **다섯 묶음을 전부**
      버린다(`_lsBase`·`_mpBase`·`_csBase`·`_saBase`·`_atBase` + 「보낸 값」). v315 의
      `_lsBaseOrg` 는 이 한 자리로 **합쳐 없앴다**.
    ★ **기준본 덮기 순서** — 쓰기 앞에서 셈(`_baseSeq`)을 떠 두고, 기다리는 사이 **리스너가
      기준본을 바꿨으면 덮지 않는다**(`if(_baseSeq === _seq)` — 다섯 쓰기 모두 같은 꼴).
      안 하면 늦게 끝난 쓰기가 기준본을 **옛 것으로 되돌린다**(`tests/race54b.js` ③ 이 재던 그 자리).
    ★ 복원·전체 삭제는 **일부러 통째**다(사람이 확인창을 지났다) — 쓴 값을 **기준본으로 맞춘다**.
  - **v318(72-D): 남은 자료도 「바뀐 레코드만」 — «알림장»·거래명세서·품목·자격증 · 업체 설정 · 세무 줄.**
    72-B(배열+id)·72-C(map) **한 벌을 그대로** 쓴다(새 꼴 0) — 바뀐 것은 **목록에 키를 더한 것**과
    `tax` 를 **줄까지** 쪼갠 것뿐이다. 재현은 `tests/d318.js` ① (여섯 키 모두 하나가 사라졌다).
    · **배열+id 여덟** — `members`·`cars`·`staff`·`courses` + **`notices`·`invoices`·`products`
      ·`certificates`**. «알림장» 의 공유 스냅샷 칸(`shareToken`·`shareTs`·`shareSig` · v311)은
      **그 레코드 안**에 있어 얹기에서 함께 간다(묶음 ③ 이 지킨다).
    · **map 꼴 여섯** — 다섯 + **`org`(업체 설정)**. 깊이 1 이라 **칸 하나가 레코드**다
      (계좌·도장·사업자번호·주소·`addrSido`·발신번호·보험요율 …) · 기사용 요약 `orgDriver` 는
      **저장 뒤 지금처럼 다시 만든다**(만들어 낸 사본이라 통째가 맞다) · 백업은 종전대로 건너뛴다.
    ★★ **`products`(품목)에는 `id` 가 없었다** — 얹으려면 레코드 이름이 있어야 한다.
      `ensureListIds()` 가 **없는 것만 한 번** 붙이고(멱등), **기준본에 id 없는 레코드가 하나라도
      있으면 그 키는 「통째로」 쓴다**(`_lsHasNoId`). 안 그러면 서버의 id 없는 줄은 셈에 안 들어가
      **같은 품목이 두 벌로 쌓인다**(스텁으로 실측). 그래서 **id 붙이는 첫 저장만 통째**(= v317 과
      같은 동작)이고 그 뒤부터 얹는다.
    ★★ **`tax` 는 줄 단위다** — 그 달 안의 `income`·`expense` **줄마다 id**(`MAP_ROWS`·`taxFlat`
      갈래 · `ensureTaxIds` 가 한 번 붙인다). 레코드 이름은 `YYYY_MM␁income␁<줄id>` 다.
      · **옛 줄(id 없음)이 섞인 달은 「그 달 통째」로 센다** — 한쪽만 줄로 쪼개면 서로 못 맞춰
        **같은 줄이 두 벌**이 된다. 그 달만 v317 처럼 동작하고, 한 번 저장되면 줄 단위가 된다.
        옛 앱(v317 이하)이 통째로 써도 **id 는 같은 JSON 안에 있어 지워지지 않는다.**
      · **줄이 하나도 없는 달은 아무것도 내지 않는다** — 처음에는 「그 달 자리」를 남겼더니
        **마지막 줄을 지울 때 그 달을 통째로** 쓰게 되어 **남의 줄이 같이 지워졌다**(묶음이 잡음).
    ★★★ **90-A(v360 · 긴급 · 사장님 12-07 15:41 logistics_test 콘솔 「reading 'push' at addIncomeRecord ← logiCollect」): 세무 달은 한쪽 배열만 올 수 있다.**
      줄 단위로 오가므로 **서버에 그 달이 없을 때 한쪽 줄만 얹히면**(`mapApply` 의 줄 갈래가 `out[M]={}` 에 그 칸만 만든다) 그 달이
      `{expense:[…]}`(또는 `{income:[…]}`)로만 생긴다 → 쓰는 곳은 `if(!data[key])` 만 보고 `data[key].income.push` 해서
      **그 달의 수금·납부·지출이 말없이 멈췄다**(폰은 콘솔도 없다 · 학원 납부는 납부만 저장되고 세무 수입이 빠진 **반쪽**).
      → **`loadTaxData()` 가 읽을 때 고친다**(모든 달 `income`·`expense` 가 배열이 아니면 `[]` · 다른 칸 그대로) · 쓰는 자리는 **`taxMonth(data,key)` 한 벌** ·
        세무 줄 쓰기는 **`taxAddRows(rows)`**(여러 줄도 저장 한 번 · `addIncomeRecord`·`addExpenseRecord` 도 이것을 부른다) ·
        수금(`logiCollect`)·납부(`confirmPayment`·`selectPayMethod`)·세무 직접 입력은 **세무 먼저 → 성공하면 본 자료 저장** + `try/catch` 알림(「저장하지 못했어요 — 새로고침 후 다시 해 주세요.(오류: …)」).
      ★ 빈 배열은 서버로 안 간다 — 한쪽이 없는 달도 `_rowsAllHaveId` 가 「줄 단위 달」로 보고, 빈 줄 묶음은 `mapFlat` 이 아무것도 안 낸다(`tests/tax90a.js` ③).
      ★ 같은 꼴 전수: `MAP_KEYS` 일곱 가운데 **배열로 쪼개는 키는 `tax` 하나**(`MAP_ROWS`) — 나머지(payrollManual·taxSched·drivelogManual·driverPay·payments·org)는
        읽는 자리가 이미 빈 묶음으로 받친다. **새로 `MAP_ROWS` 를 더하면 그 로더도 모양을 고쳐야 한다.**
      ★ 반쪽 점검(읽기만): 관리자 화면 콘솔 `taxGapCheck()` → 「납부 N건 중 세무 수입 줄 없음 M건」 · 채우기는 사장님 승인 뒤.
    ★★ **쓴 값(합친 결과)을 폰에도 넣는다** (v318 · 크롬 `run318.js` ⓒ 가 잡았다 —
      **v315·v317 부터 있던 자리**다). 트랜잭션이 돌려준 값에는 **남의 레코드**가 있는데 폰에는
      없다. 리스너가 오기 전에 저장이 한 번 더 일어나면 다음 차이표가 그것을 **「내가 지웠다」**로
      세어 **남의 것을 지운다**. → 쓰기 성공 뒤 `lsRebase`·`mpRebase` 로 **합쳐 폰에 넣는다**
      (얹기는 **쓰기 전 기준본**으로 센다) · **화면은 다시 그리지 않는다**(글자 넣는 중에 튀지 않게).
    ★★ **`csQueueReset()` 의 키 목록을 손으로 적지 말 것** — v315 가 네 키를 적어 두었고 72-D 에서
      여덟이 되자 **새 넷이 안 비워졌다**(로그아웃 짝 구멍 · `tests/d318.js` ⑦ 이 **돌려서** 잡았다).
      이제 `LIST_KEYS.forEach`·`MAP_KEYS.forEach` 로 돈다 — **목록이 늘어도 저절로 따라온다.**
    ★ `data/*` **통째 쓰기 전수 표**(묶음 ⑧ 이 매번 센다) — 복원·전체 삭제 말고 남은 자리는 **셋**이고
      모두 까닭이 있다: `orgDriver` **둘**(기사용 요약 사본 — 원본은 `org`) · `migration` **하나**
      (옮기기 표시 깃발). 그 밖에 까닭 없는 자리가 생기면 묶음이 **이름과 줄 번호로** 알려 준다.
- ★★ **「로그인이 있으면 로그아웃이 있다」 — 사람·업체가 바뀔 때 거둘 것을 같은 회차에 적는다**
  (사장님 기본 원칙 11-08). 새로 만드는 것이 아래 다섯 중 하나면 **반드시 짝을 적는다.**
  ① **기기 저장 칸**(localStorage) — 업체 자료면 꼬리는 **로그인한 업체** 하나로,
    기기 설정이면 꼬리 없이. **둘 중 어느 쪽인지 주석에 적는다.**
  ② **메모리 전역** — 사람·업체에 딸린 값이면 로그아웃에서 비운다(지금은 **새로 받기**가 대신한다).
  ③ **리스너**(`onSnapshot`) — **해지 함수를 들고 있는다.** 못 들면 만들지 않는다.
  ④ **타이머**(`setInterval`) — 끄는 자리를 같이 만들거나, **지금 전역을 다시 읽어** 누가
    로그인해 있든 맞게 동작하게 한다(`periodCheckNow` 가 그 꼴이다).
  ⑤ **진행 중 저장·올리기** — 사람이 바뀌면 **줄을 비운다**(`csQueueReset`).
  → **회차 끝 보고문에 「이번에 더한 것의 로그아웃 짝」을 한 줄로 적는다.**
    ★ 아직 안 고친 같은 꼴(사장님 판단 대기, 코스로드58·58보정1·58보정2·59-A 보고문 표):
      · ~~기기 저장 칸이 「주소의 `?org=`」로만 갈린다~~ → **v292 에서 고쳤다**(꼬리 = `getFbOrgId()`)
      · ~~백업 받기·복원의 `tkd_…` 목록에 `tkd_certificates` 가 없다~~ → **v305(코스로드64)에 더했다**(목록 20 = `ORG_KEYS` 20)
      · `tkd_support_seen` 은 **서버에 안 올라간다**(기기별 「본 공고」 표시 — v292 보고)
      · ~~첫 동기화가 끝나기 전에 저장하면…~~ → **v288 에서 고쳤다**
      · ~~관리자 리스너 해지 함수 없음~~ → **v289 에서 고쳤다**
      · ~~`_readOnlyMode` 가 `false` 로 돌아오지 않는다~~ → **v287 로그아웃에서 끈다**(새로 받기도 비운다)
      · `saveToFirebase` 로 쓰는 `data/*` 키들은 여전히 **문서 통째로** 쓰고, 리스너도 로컬을
        **통째로** 덮는다(관리자 둘이 같은 키를 동시에 고치면 앞사람 것이 덮인다) —
        **v315(72-B)에 넷을 고쳤다**(`members`·`cars`·`staff`·`courses`) · 남은 것은
        **v317(72-C)에 다섯을 고쳤다**(`payments`·`tax`·`driverPay`·`drivelogManual`·`payrollManual`)
        · **v318(72-D)에 다섯을 고쳤다**(`notices`·`invoices`·`products`·`certificates`·`org` 칸 단위 · `tax` 줄 단위)
        · 남은 것은 72-E(`data/*` 를 문서로 쪼개기)
      · ~~쓰기 성공 때 기준본 덮기 순서 — 기준본이 뒤처질 수 있다~~ → **v317 에서 고쳤다**(`_baseSeq`)
      · ~~앱이 `users/{uid}` 를 **통째로 다시 쓰는 곳 둘**~~ → **v315 에서 「그 칸만」으로 고쳤다**
  - 백업: 기사는 `backups` read·delete 안 되고 **create 만** 된다(쓰기 전 백업을 남겨야 하므로).
    v275: 기사 쓰기 키가 0개가 되었으므로, 그 분기는 **`key == 'carState/' + 내 차량`** 으로 바뀌었다.
  - 급여 4값(시급·식대·공제방식·출퇴근거리)은 `cars` → **`driverPay`** 로 옮겼다
    (`{ carId: {hourlyWage, mealAllow, taxMode, commuteKm} }`). `carPay(car)` 가 옛 값도 함께 봐서
    「옮기기」 전에도 급여가 맞게 나온다. 급여 계산 코드는 `buildPayrollData` 에서 차량에 붙여 주므로 한 줄도 안 바뀌었다.
- **요금 (v264).** 정가 **월 50,000 / 연 480,000**, 첫 결제 할인 **6개월 180,000 / 1년 310,000**
  (전부 **VAT 별도**). 첫 결제 할인은 **사업자등록번호당 1회**다 — 계정당이 아니다
  (같은 사업자가 새 번호로 다시 가입해도 할인은 한 번뿐). 할인 뒤 **연장은 정가**다.
  - 값이 사는 곳: `orgs/_master/data/billing` 의 `priceMonthly`·`priceYearly`·`promo6m`·`promo12m`·`trialDays`.
    마스터 패널 「💳 입금 계좌 안내」에서 넣는다. **비어 있으면 코드 기본값**을 쓴다.
    옛 `fee`(구독료를 글자로 적던 칸)는 **없앴다** — 읽는 곳도 쓰는 곳도 0이다.
  - 상품 이름은 다섯: `promo6m`·`promo12m`·`monthly`·`yearly`·`custom`.
    **개월수는 코드가 정한다**(`PLANS`) — 화면이 보낸 개월수를 서버가 믿지 않는다
    (믿으면 'promo6m' 이라 적고 120개월을 열 수 있다). `custom` 일 때만 마스터가 손으로 넣는다.
  - 첫 결제 1회는 서버 전용 `bizFirstPay/{sha256(사업자번호)}` 한 칸을 **트랜잭션으로 찍어** 지킨다
    (규칙 `read: isAdmin()` · `write: false`). 이미 있으면 400. 연장(`extendOrg`)에 promo 를 주면 400.
    기간 쓰기가 깨지면 찍어 둔 자리를 **되돌린다**(할인을 쓰지도 못하고 잃지 않게).
  - **★ 가격·체험 일수를 바꿀 때 같이 고칠 곳 (다섯 곳)**
    ① `lib/price.js` `PRICE_DEFAULT` (서버 기본값 — 안내 문자)
    ② `index.html` `PRICE_DEFAULT` (앱 기본값 — 승인 창·승인 대기·만료 안내)
    ③ `home.html` 요금 영역 + 챗봇 문답 (정적 페이지라 **글자로** 적혀 있다)
    ④ `index.html` `HELP_QA` 「첫 결제 할인은요?」·「이용 기간 · 연장」·「승인 대기 화면이 나와요」
    ⑤ **`home.html` 체험 안내 자리 세 곳**(v265) — 「이용 방법」 1·2·3단계 · 요금 영역 체험 띠
      · 가입 영역 `.signup-note`. 「30일」이라는 **일수**가 글자로 적힌 자리다.
    ⑥ **`terms.html` 제5조 2·3항 · 제11조 6·7항**(v271 보정1) — 「30일」과 「혜택 조건」이
      **약관 글자로** 적혀 있다. 체험 일수를 바꾸면 **약관도 고쳐야 한다**(법적 문서라 더 중요하다).
      고치면 아래 「공고일·시행일」도 함께 올린다.
    (마스터가 billing 값만 바꾸면 ①②는 안 쓰이지만 ③④⑤⑥은 **글자라 그대로 남는다** — 반드시 같이 본다.)
- **이용 기간 — 판정은 `paidUntil` 하나다 (v263).** 승인할 때 체험 일수·계약 개월수·받은 금액을 **입력**한다
  (금액은 v264부터 상품을 고르면 채워지고, 고치면 「직접 입력」으로 바뀐다).
  - **살아 있음 = `approved == true && withdrawn != true && paidUntil > 지금`** —
    규칙(`isMyOrgActive`·`ownerAlive`)·앱(`getTrialStatus`)·**서버 두 곳**
    (`lib/send-guard.js`·`api/driver-auth.js ownerAlive`) **네 곳이 같은 한 줄**이다. 한 곳만 고치지 말 것.
    `plan` 글자('trial'|'paid'|'expired')는 **표시용만** — 판정에 쓰면 오타 하나로 영구 무료가 된다.
    ★ **서버 쪽 판정은 `lib/period.js isAliveUser` 한 함수**다(코스로드45) — `send-guard` 와
      `driver-auth` 가 **같은 것을 부른다**. 전에는 각자 적어 두었고 `driver-auth` 만 v263 **이전**
      방식(`plan==='paid'` · `trialStart` 없으면 참 · trialStart+30일)에 멈춰 있었다.
      `trialStart` 는 v263 뒤로 아무 데서도 안 써서 **사실상 `approved`·`!withdrawn` 만** 보았고,
      그래서 **기간이 끝난 업체의 기사도 로그인하고 출퇴근이 서버에 쌓였다**
      (punch 는 Admin SDK 라 규칙을 안 거친다 — 고치기 전 코드로 실측).
      ★★ **Admin SDK 로 도는 서버 코드는 규칙이 안 지켜 준다** — 기간·권한을 **코드가 직접** 봐야 한다.
  - `users/{uid}`: `paidUntil`(밀리초, KST 23:59:59.999) · `trialEnd`(표시용) · `contractMonths` · `paidAt`.
    **값이 없으면 막힌다** — 옛 계정 분기는 두지 않았다(v263, 실사용 업체 0곳). 마스터가 「📅 기간」으로 넣는다.
  - 읽기/쓰기가 갈린다: **만료 업체는 읽기만** 된다(`isMyOrgReadable`) · 쓰기·백업·공유 링크 발급은 `isMyOrgActive`.
    미입금(승인 대기)·탈퇴는 **읽기도 막힌다**. 만료면 **기사도 잠긴다**(`ownerAlive`).
  - 앱 읽기 전용: `isReadOnlyMode()` → `saveToFirebase`·공유 4곳·사진 2곳·복원을 앞에서 막고,
    막히면 **안내 + 서버 자료로 되돌린다**(`readOnlyBlocked`). 저장 함수는 전부 로컬+서버를 함께 쓰므로
    서버만 막으면 **조용히 사라진다** — 반드시 되돌려야 한다. 내보내기(엑셀·PDF·백업 받기)는 된다.
    ★★ **v278(47): PIN 패드도 `checkPin()` 맨 앞에서 막고 안내한다**(둘러보기는 제외).
      v275·v277 에서 출퇴근·출석 저장이 `saveCarState()` 를 거치게 되면서, 읽기 전용이면 그 함수가
      **거짓만 돌려주고 조용히** 끝났다 — 화면에는 「✅ ○○님 출근」이 떠서 **기록된 것처럼 보였다**
      (크롬으로 실측: 옛 판은 폰에 기록까지 남았다). 안내는 **기존 `readOnlyBlocked`** 를 그대로 쓰고,
      패드가 서버 오류를 보여 주던 `#pin-result` 자리에 한 줄을 띄운다(새 창 0 · `BACK_PANEL_IDS` 무관).
      ★★ **v279(48): `saveCarState()` 도 읽기 전용이면 `readOnlyBlocked()` 를 부른다** —
        탑승 토글·차계부·납품/하차 완료·수기 근태가 모두 이 함수를 지나므로 **한 자리**로 넷이 해결된다.
        · 안내는 **기존 문구**(「방금 운행 기록은 저장하지 않았어요」) · 되돌리기도 그대로.
        · **둘러보기는 조용히**(그 가지가 앞에 있다) · **로그인 때 도는 호출은 안 온다**
          (`syncFromFirebase` 의 옮기기는 `_roOrDemo` 로, `restoreData` 는 제 앞에서 막는다 — v272 함정).
        · 한 동작이 저장을 두 번 불러도(`saveMembers` → `saveToFirebase` + `saveCarState`)
          **안내는 한 번**이다(`readOnlyBlocked` 의 1.5초 묶음 — 크롬으로 실측).
  - 승인·연장·기간 정하기·승인 취소는 **서버만** 쓴다 — `api/admin-account.js`
    (`approveOrg`·`extendOrg`·`setPeriod`·`unapproveOrg`, 날짜 셈은 `lib/period.js` 한 벌).
    규칙의 마스터 쓰기는 **`testAccess` 하나로** 좁혔다. 기록은 `billingLog/{uid}/items`(마스터 읽기만).
- 모델 B (v232 `350f960`)
  - 로그인: 이메일 인증 제거, 휴대폰번호 + 비밀번호 로그인.
  - 가입은 승인 대기(pending). 마스터가 입금을 확인해 승인해야 이용 시작.
  - 마스터: 실계정 `admins/{uid}` (MASTER_PW 제거). 기관 격리 `isMyOrg`.
  - Firestore `users` delete = `isAdmin() && get('approved',false)!=true` (미승인만 삭제).
  - 미승인 대기 항목은 마스터 패널에서 수동 삭제(🗑), 가입 7일 경과 시 만료 표시.

## 절대 규칙
1. **API 키는 Vercel 환경변수에만.** 코드·커밋·로그·주석 어디에도 키를 넣지 않는다.
   - 예외(사장님 결정 2026-10-14): 카카오 **JavaScript 키**만 `index.html` 포함 허용 — 공개용이고 도메인 제한(JavaScript SDK 도메인)이 걸린 키다. REST 키 등 나머지는 종전대로 환경변수만.
   - ★ 77-C2(사장님 2026-12-02 00:25): 그 **같은 키를 `share/view.js`(위치 화면 지도)에도** 둔다 — **`index.html`·`share/view.js` 두 곳 · 같은 값 한 벌**
     (도메인 셋 `cosroad.com`·`www.cosroad.com`·`cosroad.vercel.app` 등록 · 카카오맵 사용 켜짐 — 사장님 확인).
     값은 보고서·채팅에 적지 않는다 · 두 곳이 **같은 값인지**는 `tests/live77c.mjs` 가 값을 출력하지 않고 맞댄다.
2. **지시문에 명시된 것 외 다른 코드는 건드리지 않는다.**
3. 삭제 동작은 반드시 확인 모달을 거친다.
4. `index.html` 변경 시 `version.json`(과 APP_VERSION)을 1 올린다. `api/`만 변경 시 버전 유지.
5. **삭제됨 (v249, 기기 비밀번호 진입 폐지)** — 예전 규칙: "초기 비밀번호(1234) 안내는
   `_demo`/`_test` 기관에서만 노출한다". 이제 기기 비밀번호(`ADMIN_PW`·`tkd_adminpw`)가 없고
   **계정 로그인(휴대폰·이메일 + 비밀번호)만** 쓴다. 둘러보기(`_demo`)는 로그인 화면의
   「👀 둘러보기 시작」 단추로 계정 없이 들어간다. 기사 진입(`loginDriver`)은 아직 그대로다(코스로드24 예정).
6. **~~연관 작업은 먼저 보고한다~~ → 연관은 찾아서 같이 고친다 (사장님 지시 2026-11-10 · v309/68 부터)**
   ★★ 「두 번 하지 않도록 연관된 작업이 있는 것 같으면 **연관 목록을 찾아서 같이 처리**하는 게
   맞겠죠?」 → 작업 중 **같은 원인·같은 꼴·같은 화면**으로 이어진 곳을 **전수로 찾아 같은 회차에
   같이 고친다.** 2026-10-25 의 「표로만 보고」는 아래 **세 가지에만** 남는다:
   · ① **서버(`api/`·`lib/`)·규칙이 바뀌어야 하는 것** — 멈추고 표로 보고(승인·배포 순서가 있다)
   · ② **사장님 판단이 필요한 것** — 돈·삭제·정책·화면 구성이 크게 바뀌는 것
   · ③ **범위가 커서 따로 회차가 맞는 것**
   → **회차 끝 보고문에 「같이 고친 연관 표」와 「예외로 남긴 표」를 나눠** 적는다.
   (사례: v309 에서 「업종 카드 높이」를 고치며 **같은 꼴인 「경영 비서」 카드 29px 어긋남**을
   함께 찾아 고쳤고, 「검색 예시」를 고치며 **보기 글 열한 자리**를 함께 고쳤다 —
   같이 고친 것 15건 · 예외로 남긴 것 9건.)

## 검증 3원칙 (커밋 전 필수)
A. **외부 API 코드**: 공식 문서와 항목 단위 대조표를 만든 후 작성한다. 추측 금지.
B. **저장 코드**: 스텁 테스트로 실제 저장값을 확인한다.
C. **오류 수정**: 오류 원문(로그·스크린샷) 확보가 먼저다. 추측 수정 커밋 금지.

## 검사 묶음 규칙 (v272 보정1)
- ★★ **그 회차 커밋은 「제목」으로 찾는다 — `tests/thisref.js` 한 벌** (v314 · 코스로드70).
  전에는 묶음마다 `git log --fixed-strings --grep=(v313)` 을 적어 두었는데, `--grep` 은
  **본문까지** 본다 → 뒷 회차 커밋 **본문**에 「(v313)」 같은 글자가 들어가면 **그 커밋이 잡혔다**
  (v314 본문에 「(v313) 삭제」라고 적었더니 `kiosk69` 가 10칸 거짓 실패했다).
  커밋 제목은 「무엇을 했는지 (v버전)」이므로 **제목이 그 글자로 끝나는** 커밋을 고른다.
  → 묶음 열 개가 **같은 헬퍼**(`thisRef(313)`)를 쓴다. 새 묶음도 그것을 쓴다.
  ★★ **그 커밋의 글을 읽는 것도 같은 한 벌** — `srcAt(ref)`(v315 · 72-B).
    「이 회차에 문답(`HELP_QA`) 수가 안 늘었다」처럼 **그 회차를 두고 한 약속**을
    **작업트리**로 재면, 뒷 회차가 문답 하나를 더할 때마다 **거짓으로 깨진다** —
    v315 에서 아홉 묶음(`del63`~`del67`·`biz68`·`sms311`·`url312`·`kiosk69`)이 한꺼번에 그랬다.
    → 그런 검사는 `qaN(srcAt(THIS_REF))` 로 **그 커밋의 글**을 읽는다(커밋 전에는 작업트리).
    ★ 「지금도 그러한가」를 재려면 **작업트리**로 재는 것이 맞다 — 둘을 **구별해서** 적는다.
- **회차 기록 묶음은 양쪽을 커밋에 고정한다** — 옛 쪽만이 아니라 **새 쪽도**
  (`COS_SRC_NEW_REF`·`COS_SRC_OLD_REF` 기본값을 파일 안에 박아 둔다). 범위 검사는
  `git diff <앞커밋> <뒤커밋>` **두 커밋 사이**로 — `git diff <앞커밋>` 하나만 쓰면
  **작업트리까지** 재서 다음 회차에 거짓으로 깨진다(v272·v271 보정1 에서 묶음 21개가 그랬다).
  기대값이 뒷 회차에 **앞으로 고쳐진** 묶음은 **그 기대값이 가리키는 회차**에 맞춘다.
- **규칙·소스 글을 문자열로 찾는 검사는 LF 로 맞춰 읽는다.** 이 저장소는 `core.autocrlf=true` 라
  **작업트리는 CRLF**, 커밋 blob·실제 배포본은 **LF** 다. 안 맞추면 Edit 직후에는 통과하고
  git 이 다시 체크아웃하면(reset·cherry-pick) 실패해 **「통과」가 그때그때 달라진다**.
- **「0건」은 [[대조 시험]] 뒤에만 쓴다** — 같은 검사로 1건을 잡을 수 있음을 먼저 보인다.
  고정한 묶음도 「다음 회차 커밋을 넣으면 실패하는지」로 확인한다.
- ★★★ **브라우저가 「계산값 이름」을 바꾸면 묶음이 한꺼번에 거짓으로 깨진다 — 두 이름을 둘 다 받는다**
  (v321/76 에 겪었다 · 74-C 보정2 의 `without-password` 교훈과 **같은 꼴**).
  소스는 그대로 `align-items:flex-start` 인데(`index.html` 30곳) **크롬 158.0.8127.88** 부터
  `getComputedStyle(...).alignItems` 가 **`flow-start`** 로 나온다(CSS Box Alignment · 뜻은 같다).
  어제 49/49 였던 크롬 돌림판이 하루 만에 `run263`·`run264`·`run293` **셋**이 깨졌다.
  · ★ **먼저 대조한다** — 그 회차 **커밋된 소스**로 돌려 **같이 깨지면 내 고침 탓이 아니다**
    (v320 `index.html` 로 되돌려 8·16·3건이 **그대로** 나오는 것을 보고 판정했다).
  · ★ 고칠 자리는 **묶음 쪽**이고 **한 벌**로 둔다 — `tests/pw262/align.js isFlexStart()`
    (세 묶음이 같이 부른다 · 돌림판에 적지 않는 **공용 헬퍼**다).
  · ★ **금지값은 그대로 잡아야 한다** — `center`(v262 가 금지한 값)는 **받지 않는다**(대조로 확인).
  ★ 돌림판이 「**안 돌았다(출력 없음)**」로 적는 묶음은 **정말 안 돈 것일 수도, 끝줄 문구가 다를 뿐일
    수도** 있다 — `run263` 은 실패 8건인데 끝줄이 「실패 8」이라 그렇게 읽혔다. **직접 돌려 본다.**
- ★★ **규칙(`firestore.rules`)을 바꾸는 회차는 「기사 로그인 → 첫 화면」을 끝까지 돌린다**
  (v276 긴급에서 생긴 규칙 — `rulestest/t276.mjs` + `pw262/run276.js`).
  v274·v275 는 기사 읽기 키를 줄이면서 **스텁으로만** 화면을 그려 봤는데,
  앱이 로그인 직후 `driverAccessCheck()` 로 **`data/members` 를 찔러 보고** 있었다.
  그 키가 규칙에서 빠진 순간부터 **모든 기사가 「지금은 들어갈 수 없어요」로 막혔다**
  (자료는 멀쩡한데 화면만). 스텁은 규칙을 모르므로 끝까지 통과했다.
  → 두 묶음을 **짝으로** 돌린다: ① 에뮬레이터가 **실제 규칙으로 허용/거부 표**를 재고
    (`t276_table.json`) ② 크롬 묶음이 **그 표를 그대로** 가짜 Firestore 에 넣어
    로그인 직후 화면까지 본다(막힘 화면 0 · permission-denied 0 · 목록·단추·저장).
  ③ **막아야 할 때 막히는지**(만료 업체·PIN 지운 기사)도 같이 본다 — 구멍을 내며 고치지 않게.
  ★ 「앱이 어떤 문서를 찔러 보는가」는 규칙을 좁힐 때마다 **전수로** 다시 본다
    (`getDoc`·`getDocs`·`setDoc`·`onSnapshot`·`loadFromFirebase`·`saveToFirebase` 전부).
- **묶음은 저장소 `tests/` 에 둔다** (v282 뒤 코스로드53 — 그전에는 작업 폴더에만 있어
  세션이 바뀌면 사라졌다. 공용 헬퍼 하나가 없어지면 그것을 부르는 묶음이
  `Cannot find module` 로 **아예 안 돌았다** — 코스로드41에서 6개가 그랬다).
  **새 회차 묶음도 거기에** 넣고 돌림판(`tests/runall275.sh`
  ·`tests/rulestest/runall41.sh`·`tests/pw262/runall41.sh`)에 **적는다.**
  · **돌지 않는 묶음은 통과도 실패도 아니다** — 회귀를 돌릴 때 **돌림판 끝줄의 「돈 묶음 수」를
    먼저 본다**(기대: 스텁 **163** · 에뮬레이터 **36** · 크롬 **128**). 통과율부터 보지 말 것.
  · **묶음이 아닌 것은 돌림판에 적지 않는다** — 공용 헬퍼(`env246`·`detect`·`qa252`·`drvenv`·`thisref`
    ·`sendenv`·`otpenv`·`env261`) · 측정 도구(`pw262/run262.js`) · 씨앗 자료.
    통과 문구를 내지 않는 것은 묶음이 아니다(41에서 「문제 1건」으로 잡혔다).
  · 절대경로를 적지 않는다 — 저장소 루트는 파일 맨 위 `COS_ROOT` 한 줄로 찾는다.
  · `.gitattributes` 가 `tests/**` 를 **LF 로 고정**한다(`.sh` 가 CRLF 면 bash 가 깨진다).
  · 돌리는 법·필요한 것은 `tests/README.md`.

## 커밋 규칙
- 메시지: `무엇을 했는지 (v버전)` 한 줄 + 본문에 검증한 항목·대조표를 적는다.
- **브랜치: `main`에 직접 커밋한다.** 작업 브랜치를 따로 만들지 않는다.
- **커밋하면 push까지가 기본이다.** 검증자(클라우드 Claude)가 GitHub에서 커밋을
  확인하는 체계라, 로컬에만 남기면 검증이 막힌다. 묻지 말고 바로 올린다.
  - **예외 — push 전에 사용자에게 한 번 확인**: `api/` 서버 코드, 결제·요금제,
    보안(인증·허용 출처·키 취급) 관련 변경.

### 커밋 전 체크리스트
1. `index.html` 변경 → `version.json`과 `APP_VERSION`을 같은 숫자로 +1.
   (`api/`·문서만 변경이면 버전 유지)
2. **패턴 전수 검색**: 같은 데이터를 다른 변수 이름으로 쓰는 곳까지
   필드 이름 기준(예: `.location`)으로 찾는다. (상세주소 때 m/s 변수 차이로 2번 놓친 사례)
3. **사용자 기능을 추가·변경하면 도우미 챗 문답표도 함께 갱신한다.**
   → `index.html`의 `HELP_QA` 배열(각 항목 `t` 제목 / `keys` 검색어 / `a` 답변).
   기능만 바뀌고 안내가 그대로면 도우미가 틀린 답을 하게 된다.
   **회차 끝 보고문에 `HELP_QA` 바뀐 항목 수와 제목 목록을 적는다** (v256 보정4, 사장님 11-01).
   문답표는 도우미 「코스」의 **유일한** 지식이다 — 매칭(`helperAnswer`)도, AI 에 넘기는
   지식 문서(`helperKnowledge()`)도 이 배열 하나로 만든다. 답변 문구만 고치지 말고
   `keys`(검색어)도 같이 본다: 질문 글에 검색어가 **글자 그대로** 들어가야 찾아지고,
   한 역할 쪽에 못 찾으면 반대 역할 문답으로 넘어가 **엉뚱한 답**이 나간다.
   (사례: v256 보정4 — 관리자가 「비밀번호를 잊었어요」를 물으면 기사 로그인 안내가 나왔다)
4. 메시지 본문에 검증한 항목을 적는다 (검증 3원칙 A·B·C 해당분).
5. push. (위 예외에 해당하면 먼저 확인)

## 화면 규칙
- ★★ **기본 원칙은 앱만이 아니라 홈페이지·공유 화면 전부에 적용한다**
  (사장님 11-10 15:53 「**전체적으로 하는 건 홈페이지도 포함입니다**」 · v309 · 코스로드68).
  대상 파일은 **다섯**이다 — `index.html`(앱) · `home.html`(홈페이지) · `s.html`(공유 화면) ·
  `terms.html` · `privacy.html`. 새 기본 원칙을 정하면 **그 다섯을 전수로** 본다.
  · **천단위**(61-1) — 홈페이지 요금·숫자도 쉼표(v309 에 전수 확인: 이미 다 붙어 있었다)
  · **카톡 노란색**(61-2) — 홈페이지에도 `:root` 에 **같은 두 변수**(`--kakao`·`--kakao-ink`) ·
    표식 한 벌 `.kko` · 「알림톡·문자」처럼 **섞인 글은 카톡 조각만** 감싼다
    ★ 앱의 **알림톡 보내기 단추**는 61-2 에서 「문자와 헷갈리지 않게」 그대로 뒀다가 **82-A 보정(12-03)부터 카톡이 실제로 나가면 노랑**이다
      (아래 61-2 줄) — 홈페이지 「표식」과는 **다른 자리**다.
  · ★★ **위치기반서비스 이용약관 `location-terms.html`**(v382 · 90-Q · 공고·시행 2026-12-15) — 드라이브 게시본 글 그대로(사본 `tests/fixtures/location77g3.md` · 묶음 `terms90q.js` 가 줄마다 맞댄다) ·
    `privacy.html` 9번 「개인위치정보의 처리」(옛 9번 고지 의무 → 10번 · 시행 12-22 = 고지 7일 전) · 위탁 표 티맵모빌리티(주) · home 맨 아래·챗봇·privacy 에서 링크 ·
    앱 동의 문구 맨 끝 「· 약관 전문: cosroad.com/location-terms.html」 한 줄(다시 묻지 않음 · 안드로이드 글 0줄) · 약관 글을 고치면 **원문 사본도 같이** 고친다.
  · **한국어 줄바꿈**(v256 보정3) — 다섯 파일 `body` 에 `keep-all`+`overflow-wrap:anywhere` ·
    `break-word` 도 쓰지 않는다(한글을 낱글자로 쪼갤 수 있다 — v309 에 `s.html .nt-body` 를 고쳤다)
  · **나란한 카드의 제목·설명 높이**(v309) — **subgrid** 로 맞춘다(묶음 부모에 `grid-template-rows`,
    카드에 `grid-template-rows:subgrid; grid-row:span N`). 한 줄에 **하나**인 폭에서는
    카드마다 줄 묶음이 따로여서 **빈칸이 안 생긴다**. subgrid 를 모르는 브라우저는
    `@supports not (grid-template-rows: subgrid)` 로 **여러 장일 때만** 최소 높이를 준다.
    ★ **고치기 전에 4크기에서 어긋남을 px 로 재고**, 0px 인 묶음은 건드리지 않는다
      (v309 실측: `.biz` 54/53px · 「경영 비서」 29px · 나머지 셋 0px).
  · ★★ **앱 안내 글의 「보호자」도 업종 말**(v379 · 90-N · 사장님 12-13 「납품완료 … 보호자 …」) — 위치 제공 알림 줄 · 머리줄·⚙ 잠시 멈춤 · 출발 알림 결과 위치 줄 = `T('학부모')`
    (학원 학부모 · 공공 보호자 · 물류 담당자 · 택배 받는분) · 업종 거름 없는 문답은 «학부모» · 마스터 위치 확인자료(업종 섞임)는 넷 다 적음 ·
    ★ **그대로**: 위치 동의 문구(법 고지 원문) · 알림톡·문자 본문 · 학원·공공 전용 글·칸 · 엑셀 머리글(가져오기 열 이름) · 묶음 `pw262/run90n.js`.
  · **보기 글(placeholder)·예시 이름도 업종에 맞게**(v309) — «회원»/거래처 창은 **4업종 공용**이라
    글자만 두면 물류에서 「예) 홍길동」이 나온다. 업종별 보기는 **`bizPlaceholders()`·
    `noticeSearchPh()`·`orgNamePh(업종)` 세 벌**에 모으고, 가지마다 적지 않는다
    (v309 에 가지마다 적던 두 줄 — 주소·특이사항 — 을 그 한 벌로 옮겼다).
    ★ `orgNamePh` 만 **업종을 인자로** 받는다 — 가입 창은 **로그인 전**이라 `getBizType()` 이 없다
      (업종 고르는 칸의 `onchange="suBizPicked()"` 가 보기 글을 따라 바꾼다).
  · **업종 용어는 공유 화면(`s.html`)에도**(v309) — 「알림장」이 글자로 적혀 있어 물류 업체
    공유 링크에도 「알림장」이 떴다(용어는 「공지」). 발급 쪽이 **`org.label` 에 `T('알림장')`** 을
    담아 보내고, `s.html` 은 그 칸이 없으면 **「알림장」으로 떨어진다**(옛 링크 그대로).
    ★★ **`shares` 문서는 윗단 키를 늘릴 수 없다** — 규칙이 종류마다 `hasOnly` 로 못 박았다
      (notice **9개** · oneInvoice/clientRange 12 · payslip 17 · `firestore.rules` 565~575).
      윗단에 칸을 더하면 **규칙을 고쳐야 한다**(배포 순서가 얽힌다) → **맵(`org`) 안쪽**에 넣는다.
      맵 안쪽은 규칙이 보지 않는다 — 에뮬레이터로 못 박아 두었다(`tests/rulestest/t68.mjs`:
      `org:{name,label}` 허용 ↔ 윗단 `label` **거부**가 같은 묶음에 있다).
- ★★ **문자(SMS/LMS)에는 그림 글자를 넣지 않는다 · 긴 주소 대신 공유 주소 하나**
  (v311 · 코스로드68 보정2 · 사장님 11-10 실서비스 캡처).
  **문자는 EUC-KR(KS X 1001)로 실려 간다** — 그 글자표에 없는 글자는 **전부 「?」**가 된다.
  실서비스에서 「📷 사진 보기」가 **「? 사진 보기」**로 나갔다(앞서는 `ð·` 꼴로도 보였다).
  · 파이썬 `str.encode('euc-kr')` 대조 — **실린다**: `▶ ※ ━ ♥ · → ← ↑ ↓ ☆ ★ ■ □ ● ○ ◆ ◇ ☎ ㈜ ℃ ①`
    **안 실린다**: `⏰ ✅ 👤 📷 👉 📅 📚 🔒 📩 🎒 🚚 💬 📍 📊 🔔 💰 📝 📄`(그림 글자 전부)
  ★★ **고치는 자리는 「문자로 나가는 출구」다 — 글을 만드는 자리가 아니다.**
    `buildDropoffMessage`(하차 알림)는 **알림톡 승인 글**이고, `showSharePanel` 의 운행 안내는
    **화면·카톡 붙여넣기**에도 쓴다. 거기서 그림 글자를 빼면 **알림톡·카톡이 함께 망가진다.**
    → 출구는 **둘뿐**이다: **`smsOpen(phones, body)`**(폰 문자앱) · **`doSendNoticeMessage`**
      (서버 `send-sms` · 본문과 **제목** 둘 다). 둘이 **`smsSafe()` 한 벌**을 부른다.
    ★ `window.open('sms:…')` 를 **새로 적지 말 것** — 적으면 그 자리만 그림 글자가 남는다
      (`tests/sms311.js` 가 그 수를 센다).
  ★ `smsSafe` 는 **자리를 본다** — 「줄 머리」 표시는 `-`(가리키는 것은 `▶`)로 남기고,
    글 가운데 꾸밈은 **뺀다**(「[업체] 🚐 1호차」 → 「[업체] 1호차」 · 가운데에 `-` 를 끼우면
    글이 어색하다). 글자를 뺀 뒤 **줄 머리 들여쓰기는 지키고** 가운데 겹친 공백만 줄인다.
  · **긴 주소는 공유 주소 하나로** — «알림장» 문자는 사진 주소를 줄줄이 넣던 것을
    **`shares` 스냅샷**(`s.html#토큰` · 30일) 한 줄로 바꿨다(`▶ «알림장» 보기:`).
    ★ 같은 «알림장» 에 스냅샷을 **여러 개 만들지 않는다** — 발급 때 토큰을 적어 두고
      (`shareToken`·`shareTs`·**`shareSig`**) 살아 있고 **글이 그대로면** 다시 쓴다.
      `shareSig` 를 함께 보는 까닭: 스냅샷은 **만든 때의 글로 굳으므로**, 글을 고친 뒤 보내면
      「문자 본문」과 「링크 속 글」이 **달라진다**(그때는 새로 만든다).
    ★ **스냅샷을 못 만들면 문자는 그대로 나간다** — 사진 주소로 떨어진다(그림 글자 없이).
      문자를 막지 않는다.
  ★★ **보내는 글에 넣는 주소는 「그 쪽이 읽는 주소」여야 한다** (v312 · 68 보정3).
    출석 알림 문자에 `https://cosroad.com?name=<이름>&time=…&org=…` 를 넣고 있었는데
    앱이 그 칸을 **읽는 곳이 0**이었다(`URLSearchParams` 전수 — `org`·`admin`·`signup` 만 읽는다).
    눌러도 그냥 로그인 화면이 떴고, 그 사이 **«회원» 이름이 주소에 실려** 문자로 나갔다.
    → **그 줄을 뺐다**(사장님 11-10 「빼고 올려요」). 주소를 글에 넣을 때는 **① 받는 쪽이 그것을
      읽는가 ② 사람 정보가 주소에 들어가지 않는가**를 먼저 본다(`tests/url312.js` ④ 가 전수로 센다).
    ★ 화면 단추의 길찾기 주소(티맵·네이버)는 **그 쪽이 읽는 진짜 주소**라 그대로 둔다 — 글에 안 들어간다.
- ★★ **공유 주소는 종류별 입구 셋 · 보여 주는 코드는 한 벌** (v320 · 코스로드75 · 사장님 11-24).
  문자·카톡의 **미리보기 제목**이 «알림장» 을 보내도 「거래내역 명세 — 코스로드」로 떴다.
  까닭 — 네 종류(`notice`·`oneInvoice`·`clientRange`·`payslip`)가 **입구 하나**(`s.html`)를 썼고,
  미리보기를 만드는 쪽은 **JS 를 안 돌리며 `#토큰` 은 서버로 가지 않는다** → 보이는 것은
  **그 입구 파일의 정적인 `<title>`·`og:*` 하나**뿐이다.
  · 입구 셋을 더했다 — **`cosroad.com/notice#토큰`** · **`/invoice#토큰`** · **`/payslip#토큰`**
    (`oneInvoice`·`clientRange` 는 **둘 다 `/invoice`**). 주소를 만드는 자리는
    **`shareUrlOf(token, kind)` 한 곳**이고 종류→입구 표는 **`SHARE_ENTRY` 한 곳**이다.
  · **옛 `s.html#토큰` 은 그대로 열린다**(이미 보낸 문자가 살아 있어야 한다) · 종류를 안 주면
    `s.html` 로 떨어진다 · `s.html` 기본 제목은 **중립**(「코스로드 공유 문서」).
  ★★ **보여 주는 코드는 복사하지 않는다** — 꾸밈은 `share/view.css`, 그리는 글은
    `share/view.js` **한 벌**이고 입구 넷은 **39줄짜리 껍데기**다(다른 것은 제목·og 넉 줄뿐).
    복사해 두면 한쪽만 고쳐져 입구마다 화면이 달라진다(교훈 ㉒).
  ★ 토큰은 **그대로 `#` 뒤**다 — 서버 기록·리퍼러에 안 남는다. `?t=` 로 바꾸면 안 된다.
  ★ **규칙·서버 0줄** — `shares` 문서 꼴은 한 칸도 안 바뀌었다(윗단 `hasOnly` 를 안 건드렸다).
  ★ **확장자 없는 주소**(`/notice` → `notice.html`)는 **GitHub Pages 공식 문서에 적혀 있지 않다** —
    배포본으로 **실측**했다(200 · 되돌려보내기 없음 · `#토큰` 그대로 · 없는 이름은 404 대조).
    근거가 문서가 아니라 실측이므로, Pages 가 바뀌면 **옛 `s.html#` 로 되돌릴 수 있게** 두었다.
  ★★ **외부 `type="module"` 스크립트는 `file://` 에서 CORS 로 막힌다** (`origin 'null'`) —
    공유 화면을 띄우는 묶음은 **로컬 http 서버**로 띄운다(`run320.js`·`run68.js` ⓒ).
    꾸밈(`<link>`)은 `file://` 에서도 받아지므로 **「화면은 그려지는데 콘솔 오류 한 줄」**이 되어
    오류 0 검사만 깨진다 — 한 파일을 뜯어 보는 묶음(`shtml256`·`shtml256b`·`biz68`)은
    **브라우저가 하는 것처럼 끼워 넣어**(`inlineShare`) 옛 꼴로 만든다.
  ★★ **Playwright 는 「나중에 건 그물」이 이긴다** — 모두 막는 `**` 를 **먼저** 걸고 가짜 창구를
    **뒤에** 걸어야 한다. 거꾸로 걸면 `**` 가 가짜를 덮어 화면이 「불러오는 중」에 머문다(실측).
- ★★ **숫자는 말 안 해도 천단위** (사장님 기본 원칙 11-09 · v301 · 코스로드61-1).
  **「양」**(금액·수강료·급여·시급·식대·세금·단가·합계·수량·km·인원·건수)은 **화면·카드·표
  ·입력 칸·인쇄·PDF·엑셀** 어디서나 쉼표를 넣는다. **「번호」**(PIN·전화·사업자번호·우편번호
  ·차량번호·계좌·업체 번호·출석기기 코드·송장번호·연도·날짜·시각·id·품목 code)에는 **넣지 않는다**.
  · 보여 주는 쪽은 **`fmtNum(n, 소수자리)` 한 벌** · 읽는 쪽은 **`numOf(칸|글자)` 한 벌** ·
    쓰는 동안 쉼표는 `fmtAmountInput(el)`(커서 자리를 지킨다) · 엑셀은 `xlsxNumFmt(ws)`.
  ★★ **쉼표가 든 칸을 `parseInt`·`Number` 로 읽으면 안 된다** — `parseInt('50,000')` 은 **50**,
    `Number('123,456')` 은 **NaN** 이다. 천단위를 넣은 칸의 **읽는 곳 전수**를 `numOf` 로 바꾼다
    (한 곳만 빠뜨려도 돈이 1/1000 로 저장된다 — 스텁으로 **저장 값**을 확인한다).
  ★★ **소수가 있는 양은 입력 칸을 바꾸지 않는다** — `fmtAmountInput` 이 숫자 아닌 글자를 다 떼어
    「0.009」를 **9** 로 만든다(실측). 보험요율·주유 리터·출퇴근 거리(km/일)는 `type="number"`
    그대로 두고 **보여 줄 때만** `fmtNum` 을 쓴다.
  ★ 엑셀은 **값을 숫자로 두고 표시 형식만** 준다(`z='#,##0'`) — 글자로 바꾸면 **합계가 안 된다**
    (SheetJS 공식 문서 «Number Formats» 대조: `z` 는 XLSX 의 Number Format Code 로 저장된다).
  ★ CSS 폭(`px`·`%`)·시각(`mm:ss`)·백분율은 「양」이 아니다 — 쉼표를 넣지 않는다.
- ★★ **카톡 공유·보내기 표식은 카카오 노란색** (사장님 기본 원칙 11-09 · v302 · 코스로드61-2).
  카카오톡으로 내보내는 **단추·이모티콘·표식**은 `:root` 의 **변수 둘만** 쓴다 —
  **`--kakao:#FEE500`**(바탕) · **`--kakao-ink:rgba(0,0,0,.85)`**(글자). 하드코딩 금지.
  ★ 공식 근거 — 카카오 공식 디자인 지침 표: 컨테이너 **#FEE500** · 심볼 #000000 ·
    레이블 **#000000 85%**. (「#191919」는 **옛 카카오싱크 가이드** 값이다 — 지금 문서는 85% 검정이다.)
    노란 바탕에 얹은 실제 글자색은 rgb(38,34,0) 이고 대비 **12.52 : 1**(AAA)이다.
  ★★ **카톡(알림톡)이 실제로 나가는 단추는 카톡 노랑** (사장님 12-03 00:10 · 82-A 보정 — 옛 「알림톡 보내기 단추는 그대로」를 바꿨다).
    **보낼 수 있을 때만** 노랑이고 못 보낼 때(꺼짐·다른 요일·코드 없음)는 종전 회색 · **문자(SMS) 보내기 단추는 그대로**.
    지금 고친 것은 운행 창 「📩 ○○ 출발 알림 보내기」 **하나**(판정 `shareBtnLook().send(보낼수있음)`) — 다른 알림톡 단추는 사장님 판단 대기(결과_82A_올림 표).
    운행 화면의 납품·하차 완료 **알림톡 「💬」** 표식은 전부터 노란색이라 **안 건드렸다**.
  ★ 「보기 · 인쇄 · 💬 카톡」처럼 **섞인 단추**는 단추 전체를 노랗게 하지 않고
    **카톡 조각만** 노란 표식으로 감싼다(전체를 노랗게 하면 「카톡 전용」으로 잘못 읽힌다).
  ★★ **노란색은 「누르면 카톡이 실제로 나갈 때」만** (v342 · 82-A · 사장님 12-02) — 운행 아래 줄 공유 단추
    (옛 「📍 공유」)는 이름이 **업종·단계별**(학원·공공 픽업 「🚐 픽업 출발 알림」 · 하원 「🏠 귀가 출발 알림」
    · 물류 「📦 납품 출발 알림」 · 택배 「🚚 배송 출발 알림」)이고, 색은 **위치 꺼짐 = 종전 초록 테두리** ·
    **켜짐 = 카카오 노란색**(`.btn-share.kko-on`). 이름·색·창 제목·창 안 보내기 글은 **`shareBtnLook()` 한 벌**이고
    켜짐 판정은 **`LIVE_APP_ON` 하나만** 읽는다(77-G 가 그것을 기관 목록 접근자로 바꾸면 그대로 따라간다) ·
    `renderDrive()` 맨 앞 `shareBtnSync()` 가 단계·요일·차량이 바뀔 때마다 다시 적고 아래 줄이 넘치면 「알림」을 뺀다.
    ★ 창 안 「📩 … 보내기」 단추는 **보낼 수 있을 때 카톡 노랑**(82-A 보정 · 12-03) · 못 보내면 회색 — `shareBtnLook().send()`.
- ★★ **세무 일정 — 신고·납부 기한 + 다가오면 앱 안 알림** (v345 · 84-A · 사장님 12-03 13:21).
  세무관리 넷째 탭 「📆 세무일정」 · 맨 위 띠(네 세부 탭 모두) · 대시보드 「🧾 세무 할 일」 · 관리자 화면 열 때 **하루 한 번** 토스트 ·
  알림은 **D-7 이내 + 지난 14일(`TAX_PAST_DAYS`)** — 처음 쓰는 업체에 두 달치가 붉게 쏟아지지 않게 · **카톡·문자·알림톡 0**.
  · 사업자 세 칸은 업체 설정 `org` 의 `taxBizKind`(general·simple·exempt·corp)·`taxPayroll`·`taxHalfYear` + 확인 표시 `taxKindOk`
    (없으면 업종으로 짐작 — 학원 = 면세 개인 · 그 밖 = 개인 일반 · 급여 줌 · 「확인해 주세요」).
  · 일정은 **`TAX_RULES` 한 벌**(코드·달·날·누구 몫·`from`/`to` 기준일) · 쉬는 날 미룸은 **`TAX_HOLIDAYS` 한 곳**(해마다 고칠 자리) —
    근거는 **국세청 세무일정 월별 목록**(`nts.go.kr/nts/ad/taxSchdul/selectList.do?taxYear=YYYY&taxMonth=MM&mi=135747`)과
    **한국천문연구원 달력자료**(`astro.kasi.re.kr/kor/life/post/calendarData?search_year=YYYY`). 근로자의 날(05-01)은 국세청 각주대로 넣었다.
    ★ 공휴일 표에 없는 해는 토·일만 미루고 「그해 공휴일 표 없음」을 보인다(조용히 틀리지 않게).
    ★ 근로소득 간이지급명세서는 **2026 지급분까지 반기(7/31·1/31) → 2027년 1월 지급분부터 매월**(국세청 2027.3월 목록) — `from`/`to` 로 갈랐다.
  · 끝냄·직접 넣은 일정 = 새 map 키 **`taxSched`**(`{done:{일정id:날}, custom:{id:{id,date,title}}}` · 깊이 done 2·custom 2) —
    일정 id 는 `코드_기준일`(그 회차만 끝냄) · 규칙 0줄(업체 소유자는 `data/*` 아무 키나) · 기사 읽기 목록에는 **안 넣는다**.
    꿴 자리: `ORG_KEYS`·백업 목록(21 = 21)·이름표·`MAP_KEYS`/`MAP_DEPTH`·`_mpLocal`/`_mpSaveLocal`·동기화 내려받기·리스너 목록+가지·복원(그 칸을 들고 온 백업일 때만).
  ★ 묶음 `tests/taxsched84a.js` 가 **국세청 2026 공식 기한 41줄**(`tests/fixtures/nts84a.json`)과 앱이 계산한 기한을 한 줄씩 맞댄다 —
    공휴일 표를 고치면 이 묶음이 바로 알려 준다. 둘러보기는 `loadTaxSched` 가 샘플 한 건(3일 뒤)을 돌려준다(저장 0).
- ★★★ **목록은 「저장 배열 차례」로 그리지 말고 정렬해서 그린다** (v343 · 82-B · 사장님 12-03 — 「거래명세서가 11-07 뒤로 안 보인다」).
  v318(72-D) 뒤 서버 얹기 `idApply` 는 「내가 새로 만든 레코드」를 **배열 맨 뒤에** 붙이고, 메아리·동기화가 그 서버 차례를
  폰에 다시 쓴다. 화면 저장이 `unshift`(맨 앞)인 목록은 잠깐 맨 위에 있다가 **맨 아래로 내려간다** — 거래명세서는 54건
  목록의 맨 아래(9월 아래)라 「안 보였고」, 날짜로 묶는 달력에는 보였다. ★ 저장 차례(`idApply`)는 **안 바꿨다**(모든 목록 키 공용) —
  고치는 자리는 **보여 주는 쪽**이다: 거래명세서 `invNewestFirst()`(날짜 최신 · 같은 날 `createdAt` 최신 · 사본 정렬) ·
  물류 수납 「그날 거래」 · 자격증 발급 이력(발급일 최신). 다른 목록 키는 화면 저장이 `push`(맨 뒤)라 차례가 같고 «알림장» 은 `ts` 로 정렬한다.
  ★ 새로 「배열 맨 앞에 넣는」 목록을 만들면 **화면에서 정렬**한다(서버 얹기 뒤 차례가 바뀐다).
  ★ 같은 회차: 위 작성 칸 거래처를 아래 목록 거름으로 **저절로 옮기던 줄**(`if(!clientRangeMemberId && invoiceSelMember)`)을 없앴다 —
    거름은 사람이 고를 때만 · 목록·달력이 **같은 거름**(`invClientFilter`) · 걸리면 목록 머리에 「○월 ○일 · 거래처 · N건 만 보는 중 · 전체 보기 ↺」 ·
    탭을 다시 열면(`switchAdminTab('invoice')`) 풀린다.
- ★★ **항목이 많은 고르기는 「검색 고르기」 한 벌 `searchPickHtml(id, items, opt)`** (v349 · 86-A · 사장님 메모 12-05 ⑦).
  글자를 치면 걸러진다(`spkMatch` — 이름·규격·바코드 / 이름·전화·사업자번호는 **숫자만** 비교 · 한글 **초성** `spkCho`) · 없으면 「찾는 항목이 없어요」 ·
  고르면 **종전 onchange 와 같은 함수**(`opt.onPick` 이름)를 부른다. 지금 쓰는 자리 셋: 거래명세서 거래처(`inv-member`)·품목(`inv-pick` · `keep` = 고른 뒤 칸 비움)
  · 기간 거래내역 거래처(`cr-member`). 검색 칸 `<id>-q` 는 **`LIVE_SEARCH_IDS`** 에 넣는다(80-C).
  ★ 목록은 칸 **바로 아래**(떠 있는 상자 아님) · 열면 `spkReveal` 이 **그 스크롤 상자 안에서만** 칸을 보이는 맨 위로 올린다 —
    `scrollIntoView` 는 앱 맨 위 **고정 머리줄 밑**에 칸을 숨겼고(상자가 머리줄 밑에서 시작한다), 붙박이(sticky) 머리가 크면 목록 둘 자리가 없어
    **찾는 동안만 붙박이를 풀고**(`data-spk-unstuck` · 닫거나 고르면 `spkRestick`) 목록 높이를 **`visualViewport`(자판 위 남은 자리)** 에 맞춘다(적어도 두 줄).
  ★ 닫기(`spkLater`)는 **그 칸에 다시 들어와 있으면 닫지 않는다** — 고른 뒤 화면을 다시 그리면 옛 칸의 blur 가 **같은 id 의 새 목록**을 닫았다(크롬 실측).
  ★ 86-A2(v351): 회원 고르기 셋(납입증명서·재원증명·영수증)도 같은 한 벌 — `opt.hidden` 으로 **값은 종전 id 의 숨은 칸**(`cert-member`·`enr-member`·`rcp-member`)에 둔다
    (저장할 때 `getElementById(id).value` 로 읽던 길 그대로 · 처음 값은 명단 첫 «회원» = 종전 select 기본값) · 검색 칸 id 는 `<id>-pk-q`.
- ★★ **근무분은 `calcPayMinutes(rec, person, ds, isStaff)` 한 벌 — 기본 근무시간 · 초과 인정** (v350 · 86-B · 클로드 권고안 · 사장님 「지시해요」).
  사람마다 「기본 출근 · 기본 퇴근」(직원 = `staff[].baseIn/baseOut` 등록 창 · 기사 = `driverPay[차량].baseIn/baseOut` 차량관리 급여 줄).
  규칙(`payEffTimes` 한 곳): 기록은 찍은 그대로 · 기본 출근 **전** 찍음 → 기본 출근 · 기본 퇴근 **뒤** 찍음 → 기본 퇴근 · 지각·조퇴는 실제 ·
  그날 「초과 인정」(`payrollManual.otOk[사람키_날짜]` · 깊이 2 · 기본 끔)이면 실제 · 휴게(v241 · 직원만)는 **계산된** 분에 · 퇴근 없으면 계산 안 함 ·
  기본 시간과 안 겹치는 근무(19~21시 등)는 0(초과 인정으로만).
  ★ **기본 칸이 둘 다 비면 종전 함수 그대로**(`calcWorkMinutes`·`calcStaffWorkMinutes`) — 원 단위까지 v349 와 같다(`run86b` ①).
  ★ 부르는 곳 11 — 급여상세(명세서·payslip 공유·엑셀이 같은 `buildPayrollData`) · 근태 줄 둘 · 월 집계 둘 · 달력 하루 · 대시보드 둘 · PIN 결과 셋.
  ★★ **90-F(v367 · 사장님 12-08 19:15·19:19·19:21): 초과는 출근 쪽·퇴근 쪽 따로 1시간 문턱 → 쪽마다 인정·불인정 · 주말·공휴일은 찍은 그대로.**
    출근 쪽 = 기본 출근보다 **먼저** 일한 분 · 퇴근 쪽 = 기본 퇴근보다 **뒤에** 일한 분(안 겹치는 근무는 해당 쪽 하나로 전부) · **합치지 않는다**(일찍 40 + 늦게 40 = 묻지 않음) ·
    쪽마다 60분(`PAY_OT_MIN`) 미만 → 기본으로 자름 · 이상 → 대기(결정 전에는 기본 = v366 과 같은 금액) · 결정 `otOk[키] = {in, out}`(true 인정 · false 불인정) ·
    **옛 `true` = 두 쪽 인정**(옛 금액 그대로) · 한 벌 `payOtState`·`payOtSide`(옛 `payOtSet`·`payOtOk` 는 두 쪽 함께로 남김) ·
    토·일·임시공휴일 = **`payIsSpecialDay` 한 벌**(급여 특근 판정도 이것) → 기본 시간 안 씀 · 묻지 않음 ·
    ★★ **90-K(v375): 법정공휴일도 자동** — 세무 일정 공휴일 표 **`TAX_HOLIDAYS` 한 벌**을 같이 본다(`payLegalHoliday` · 표를 둘로 나누지 않는다 · 해마다 고칠 자리 한 곳) ·
      급여상세 날짜 머리 「공휴」·빨강도 · 표 없는 해는 종전(토·일·임시) + 급여상세·근태 달력에 「○○년 공휴일 표 없음」(`payHolNoteHtml` · 있는 해는 빈 글).
    화면: 근태 위 「⏱ 초과 인정 대기 N」(한 줄 = 한 쪽 · [인정][불인정] · `otPendHtml`) · 관리 탭 머리 `⏱N` · 현황 한 줄 `otPendDashHtml`(없으면 빈 글) ·
    「✏ 시각」 창은 **60분 넘은 쪽 또는 이미 정한 쪽만** 고르는 칸(결정 전·인정·불인정) — **넘지 않으면 단추·칸이 어디에도 없다**(사장님 19:21) · 기사·도우미·직원 화면 0.
    묶음: 스텁 `pay90f.js`(계산 표·경계·v366 무작위 대조) · 크롬 `pw262/run90f.js`.
  ★ 수정 나누기: 근태 줄 「✏ 시각」 = **그날 출근·퇴근 + 초과 인정만**(`att-time-modal` · 저장은 `saveDriverAtt` + `payOtSet`) ·
    사람 정보는 등록 창에서만(시각 창 아래 「👤 직원 정보 고치기 ›」 / 기사는 차량관리) · 급여상세 시간 칸을 눌러도 그 창.
- ★★ **기사 운행 카드는 두 줄 — ① 순번·이름(·🚶) ② 📞·📞²·(곧도착)·…·완료·토글 한 줄 같은 높이** (v349 · 86-A · 메모 12-04 ⑥).
  `renderDrive` 한 벌(관리자·기사·도우미) · 단추 수·기능은 그대로 · 360 에 들어가게 안쪽 여백만 줄였다 · 측정 도구 `tests/pw262/shot86a.js`(세로 가운데 차 · 사진).
  ★ 86-A2(v351): 학원·공공 **등원** 카드는 완료 단추가 없어 **한 줄**(`_oneRow` — 순번·이름·📞·📞²·토글 · 키 92px) · 하원·물류·택배는 두 줄 그대로.
- ★★ **「수정」으로 위쪽 작성 칸에 불러오는 화면은 「✏ 수정 중」 띠 한 벌** (v342 · 82-A · 사장님 12-02 —
  「폰에서 날짜·품목은 안 고쳐지는 줄 알았다」). `editBandHtml(무엇, 취소)`·`editBandReveal(스크롤 상자)` 두 함수 —
  거래명세서(거래일자 위 · 접힌 머리 펼침 · 아래 띠도 같은 글) · «알림장» · 차계부 기록 셋이 같이 쓴다.
  ★ 거래명세서는 전에 `window.scrollTo` 만 불렀는데 그 화면은 **`#admin-content` 가 스크롤**이라 폰에서 안 올라갔다 —
    스크롤 상자를 **직접** 올린다. 새로 「불러와 고치는」 화면을 만들면 이 한 벌을 쓴다
    (따로 뜨는 창(«회원»·직원 수정)·제자리 고치기(품목 관리)는 대상이 아니다 — 이미 무엇을 고치는지 보인다).
- **사람이 닫는 창(모달·시트)을 새로 만들면 `index.html` 의 `BACK_PANEL_IDS` 에 그 id 를 넣는다** (v269).
  안 넣으면 폰 뒤로가기가 그 창을 못 닫고 **앱이 꺼진다**. 닫는 단추 `onclick` 은
  `close`·`cancel`·`hide`·`remove()`·`display='none'` 류로 짓고 **`logout`·`save`·`delete`·`submit` 을
  섞지 않는다** — 섞이면 뒤로가기가 그 단추를 **일부러 안 누른다**(DANGER 목록).
  **닫는 단추가 없는 막음 화면은 넣지 않는다**(`pending-screen`·`trial-expired`·`driver-blocked`
  ·`testorg-blocked`) — 넣으면 「눌렀는데 아무 일도 안 남」이 되어 앱에서 못 빠져나간다.
  빠뜨리면 검사가 잡는다: `pw262/run269.js` ⑦ 가 **소스의 덮개 id 전수**를
  `BACK_PANEL_IDS` + `BACK_PANEL_SKIP` 과 맞댄다.
- ★★ **카드·단추는 「그 자료를 쓰는 화면」에 둔다** (v313 · 코스로드69 · 사장님 11-10).
  **출석 전용 기기** 카드가 v297부터 **차량 탭**에 있었다(「기사 로그인 관리」 옆이라는 까닭) —
  그 기기가 받는 것은 **«회원» 출석 PIN** 이므로 자리는 **「«출결»관리」**다. 옮겼다.
  · **옛 직원 PIN 옮기기** 카드도 같은 꼴이었다 — HELP_QA 가 전부터 「**근태 화면 위에**」라고
    안내하는데 카드는 차량 탭에 있었다(물류·택배는 근태 화면이 **다른 탭**이라 안내한 자리에
    아예 없었다). **근태 블록 한 곳**(`buildDriverAttHtml`)으로 옮겨 네 업종이 같아졌다.
  ★ **「어느 탭인지」를 코드에 박아 두지 말 것** — 카드가 자리를 옮기면 그 줄이 거짓이 된다.
    `if(currentAdminTab==='cars') renderAdminTab('cars')` 넷을 **`renderAdminTab(currentAdminTab)`**
    로 바꿨다(카드가 어느 탭에 있든 **지금 열린 화면**을 다시 그린다).
  ★★ **출석 전용 기기는 업종으로 갈린다** (v314 · 코스로드70 · 사장님 11-10 「업종별로 해요」).
    **학원·공공** = «회원» 출석만(`punchMember`) · **물류·택배** = **기사·직원 출퇴근만**
    (기사 PIN → `punch(org,carId)` · 직원 PIN → `punchStaff(org,staffId)` · «회원» PIN 안 받음).
    까닭 — 물류·택배 «회원»(거래처·배송지)에는 **PIN 칸이 없다**(수정 창에서 숨고 엑셀 양식에도
    없다) → v313 까지 그 업종 기기는 **무엇을 눌러도 404** 였다(코드로 전수 확인).
    · 카드 자리도 업종별이다 — 학원·공공 「«출결»관리」 · 물류·택배 **「근태관리」**(둘 다 `attendance` 탭).
    · 기기 화면 글도 갈린다(`_kioskWork()`) — 「출퇴근 체크 — 기사·직원 PIN」.
    ★★ **업종은 `orgBizType(org)` 한 벌**이 정한다(`api/driver-auth.js`) —
      **원본은 소유자 계정 `users/{ownerUid}.bizType`**, 없으면 요약 `data/orgDriver.bizType`,
      그래도 모르면 **`academy`**(막는 쪽 — 모르는 업체에서 근태가 찍히는 것보다 안전하다).
      **업체 id 앞붙이(`academy_…`)를 쪼개 짐작하지 않는다** — `cosroad_default`·`_test`·`_demo`
      처럼 업종이 안 들어간 것이 있고 그 글자는 **판정의 근거가 아니다**.
    ★ 찍는 함수는 **이미 있는 셋**을 그대로 쓴다(새로 만들지 않았다) — 그래서 **관리자 판·기사 폰
      ·직원 폰과 같은 날 섞어 찍어도 셈이 맞는다**(출근 → 퇴근 → 이미 퇴근 · 스텁으로 실측).
    ★ 출퇴근에는 **알림톡을 보내지 않는다**(관리자 판·직원 폰과 같다) · 기사 **기기 묶기
      (`driverDevices`)는 건드리지 않는다**(`punch` 는 `carState` 만 쓴다).
- **출석 전용 기기(키오스크)** (v297 · 60-B4b · 사장님 결정 11-08 ②).
  관리자 모드를 열어 둔 기기에 «회원» PIN 판을 띄우면 안 된다 → **입구를 따로** 만들었다.
  · 로그인 화면 셋째 단추 **「🎫 출석 기기」** = 업체 번호 6자리 + **출석기기 코드 6자리** ·
    기기는 업체에 **한 대**(`driverDevices/<org>_kiosk`) · 상한·잠금은 **기사와 같은 함수**.
  · 코드는 `kioskCodes/{org}.codeHash` **해시로만** — 만들 때 **그 자리에서 한 번** 보여 주고
    되돌려 보여 주지 않는다(잊으면 새로 만든다 · 만들면 기기·토큰이 끊긴다).
  · 토큰 `createCustomToken('ksk_<org>', {kiosk:true, org})` — **사람·차량 정보가 없다**.
  ★★ **규칙 0줄** — `users/ksk_…`·`drivers/ksk_…` 문서를 **만들지 않으므로** 규칙의 모든 갈래가
    거짓이 되어 **아무 컬렉션도 못 읽고 못 쓴다**(에뮬레이터 `t296.mjs` 가 `memberPins` 까지 실측).
    출석은 **서버 창구만** 쓴다(`kioskCheckin` → `punchMember` 재사용 · v295 와 같은 자리).
  · 응답은 **그 사람 것만**(이름·사진·시각) — **명단이 기기로 내려가지 않는다**
    (크롬 실측: 업체 저장 칸 0 · Firestore 읽기·쓰기 0 · 리스너 0).
  ★ `getFbOrgId()` 에 **`_kioskOrg` 갈래**를 더했다 — 그 함수가 기기 저장 칸 꼬리(v292)와
    서버 자리를 **둘 다** 정하므로, 빠뜨리면 출석 기기에서 업체가 `cosroad_default` 로 떨어진다.
  ★★ **출석 알림톡은 서버가 보낸다** — 기기는 번호를 모른다. 조건은 **앱과 같다**
    (`lib/send-guard.js` 의 `orgPhones`·`rateHit`·`orgLimits` 를 **그대로** 부른다).
    본문·템플릿·버튼·알리고 호출은 **`lib/alimtalk-core.js` 한 벌**로 모았고
    `api/send-alimtalk.js` 도 그것을 쓴다(앱이 보낸 `message` 가 있으면 그대로 쓴다).
    ★ **두 번 나가지 않는다** — 한 번의 출석에 창구는 하나다:
      관리자 판 = **앱이** 보낸다 · 출석 기기 = **서버가** 보낸다(앱은 보내지 않는다).
    ★ 템플릿코드는 **세 곳이 같아야 한다**: `lib/alimtalk-core.js TPL_BY_BIZ` ·
      `index.html BIZ_TEMPLATE_CODES` · `lib/send-guard.js TPL_ALLOWED`
      (v297 에 한 번 틀린 값을 적었다가 대조로 잡았다).
- **같은 날 다시 눌러도 등원 알림은 한 번** (v298 · 60-B4 보정1 · 사장님 결정 11-09 「1번으로」).
  **PIN 판·출석 기기는 등원만 받는다** — 하원(귀가)은 지금처럼 기사 「하차 완료」 알림이다.
  v297 까지는 같은 «회원» PIN 을 같은 날 두 번 누르면 **누를 때마다** 출석을 다시 쓰고
  백업을 하나 더 남기고 **알림톡을 또 보냈다**(스텁 실측: 둘째 누름에 쓰기 1·백업 1·알림톡 1 ·
  크롬으로도 두 창구 모두 실측).
  · 서버 `punchMember` 가 **그날 처음인지**(`first`)를 돌려준다 — 기준은 **출석 시각 칸이
    이미 있는가** 하나다(앱 `markAttendanceTime` 과 같은 규칙 · 관리자가 손으로 적은
    `{t,by:'admin'}` 꼴도 「이미 있다」로 센다). **시각 칸을 먼저** 보고 그 뒤에 출석 칸을 고친다.
  · 처음이 아니면 **쓰기·백업 0** · 돌려주는 `time` 은 **처음 시각**이다.
    다만 **결석으로 둔 사람이 실제로 왔으면** 출석 칸은 고친다(시각은 처음 것을 지킨다).
  · 알림톡 문지기는 **두 자리**다 — 출석 기기는 **서버** `kioskNotify()` 맨 앞
    (`if (!mr.first) return 0;` 한 줄 · 부르는 쪽에 두지 않았다), 관리자 판은 **앱**
    `checkPin()` 의 `_already`(같은 기준). 한 번의 출석에 창구는 하나라 서로 겹치지 않는다.
  · 화면은 **「✅ 이미 출석했어요 (처음 시각)」** — 관리자 판·출석 기기 **같은 문구**.
  ★★ **옛 앱·옛 서버가 섞이는 틈을 막았다** — 앱은 `first === false` **일 때만** 가른다.
    `first` 가 없는 응답(배포 직후 남은 옛 서버)은 **종전 그대로** 돈다(크롬·스텁 양쪽 대조).
  ★ 둘러보기·오프라인(서버를 안 부르는 길)도 **같은 규칙** — `attTimeInfo()` 로 그날 시각 칸을
    보고 같은 판정을 한다.
  ★ 다른 알림 길은 **이미** 하루 한 번이다 — 하차 완료는 `isDropoffDoneToday`,
    납품/배송 완료는 `isDeliveryDoneToday` 가 앞에서 막는다(알림장 문자는 사람이 다시 누르면
    다시 나간다 — 의도된 것 · 사장님 판단 대기).
- **두 번째 누름 = 하원 · 하원(귀가) 알림은 「서버가 문자로」** (v319 · 73-B · 사장님 11-14 「네 — 권고 넷 그대로」).
  v318 까지 같은 날 두 번째 PIN 은 **「이미 출석했어요」로 끝**이었다(기록 0 · 알림 0). 이제 **하원**이다.
  · 칸 꼴은 **안 바꿨다** — `attendanceTime[날짜][회원]` 이 `{t, by, out}` 으로 **`out` 한 칸만** 늘었다
    (`'HH:MM'`·`{t,by}` 옛 꼴을 그대로 읽는다 · **규칙·백업·동기화가 한 줄도 안 바뀐다** —
    차이표가 그 칸을 **통째 JSON 으로** 견주기 때문이다 · 첫 누름은 **여전히 문자열**로 적는다).
  · **판정·기록·알림은 서버 한 자리**다 — `api/driver-auth.js punchMember()` 가 네 갈래를 가려
    `leg` 로 알려 준다: `in`(등원) · `out`(하원) · `already-in`(간격 안 · 쓰기 0) · `already-out`(쓰기 0).
    앱은 그 값으로 **화면만** 가린다(글은 `_padView` **한 벌** — 판·기기가 같이 쓴다).
  ★ **간격 30분**(`LEAVE_MIN_GAP_MIN` — 서버 한 곳) — 실수로 두 번 누른 것이 하원이 되지 않게.
    응답의 `gapNeed`·`gapLeft` 로 앱이 「하원은 ○분 뒤부터」를 쓴다. 앱 `LEAVE_GAP_MIN` 은
    **서버를 안 부르는 길**(둘러보기·오프라인)에서만 쓰고, 서버 값이 오면 **그쪽이 이긴다**.
    자정을 넘긴 셈은 **「지났다」로 본다**(음수 방지 · 서버 `gapMin` 과 앱 `_gapMin` 같은 규칙).
  ★★ **응답은 더하기만 했다** — `time`(등원 시각)·`first`(그날 처음인가)는 **뜻이 그대로**다.
    하원 누름도 `first:false` 라 **옛 앱은 지금과 똑같이** 돈다(배포 틈 · 교훈 ⑳).
  · **하원 알림은 「서버가 문자로」 보낸다**(`leaveNotify()` 한 자리 · 부르는 곳 둘 — 기기·판).
    문지기 넷: ① `leg==='out'` ② **학원·공공만**(`orgBizType`) ③ **업체가 켰을 때만**
    (`data/org.leaveNotify === true` · **기본 꺼짐** · 설정 화면 「하원 알림 보내기」)
    ④ **그 차량 기사가 오늘 「하차 완료」**를 눌렀으면 **안 보낸다**(`dropDone[회원]===오늘`).
    받는 번호·상한은 **출석 알림과 같은 길**(`SG.orgPhones`·`SG.rateHit`·`orgLimits`) ·
    하루 한 번은 **`out` 칸이 지킨다**(둘째부터 쓰기 0 이라 알림도 0).
  · **거꾸로도 막는다** — 하원이 먼저 갔으면 기사 「하차 완료」 알림톡이 **안 나간다**:
    앱이 `memberId` 를 함께 보내고 `api/send-alimtalk.js` 가 **그날 `out` 이 있으면**
    `{ok:true, skipped:'left'}` 로 답한다(화면은 「이미 하원 알림이 갔어요」 · **하차 완료 표시는 남는다**).
    ★ 그 `memberId` 는 **지금 보내는 번호의 주인**이어야 한다(`memberOwnsRcv`) — 번호는 이미
      `callerCarScope`·`orgPhones` 가 그 차량 «회원» 로 좁혔으므로 **범위가 같아진다**.
    ★ `memberId` 가 **없는 옛 앱**은 종전 그대로 보낸다(배포 틈).
  ★★ **문자 한 벌을 서버에도 두었다 — `lib/sms-core.js`** (`smsSafe`·`postSms`).
    v311 은 **앱 쪽 출구 둘**에만 그림 글자 거르기를 넣었다. 73-B 부터 **서버가 직접** 문자를 보내므로
    서버에 거르기가 없으면 그 글이 **「?」로 나간다**(문자는 EUC-KR). `api/send-sms.js` 도 그 한 벌을 쓴다
    (알리고 주소가 **한 자리**에만 있다). **표(`SMS_SAFE_MAP`)는 앱과 글자까지 같아야 한다** —
    `tests/leave73.js` ⑥ 이 **두 표를 맞대고** 같은 글에 같은 답이 나오는지까지 잰다.
  ★ **알림톡 자리는 미리 두었다** — `lib/alimtalk-core.js` 의 `TPL_LEAVE_BY_BIZ = {academy:'', public:''}`.
    **빈 값이면 문자로 간다**; 승인 코드가 들어오면 **알림톡을 먼저** 보내고 실패하면 문자로 떨어진다
    (`buildLeaveMessage` 는 **승인 신청 글 그대로** — 한 글자도 바꾸지 말 것 ·
     `buildLeaveSmsText` 는 **그림 글자가 없는** 문자용 글이다).
  ★ 화면: 출결 한 줄 **「🏠 17:05」** · «출결» 엑셀 칸 **「✅ 08:10 / 🏠 17:05」** · 업종 용어 `T('하원')`
    (학원 하원 · 공공 **귀가** · 물류·택배 하차). **물류·택배는 영향 0**(설정 칸도 없고 문자도 안 간다).
  ★★ **연관 고침(같은 회차) — v296 뒤 관리자 판이 「누구인지」를 잃고 있었다.**
    `checkPin()` 이 서버가 맞춘 사람을 **명단에서 평문 PIN 으로** 찾고 있었는데(`m.pin === 누른 값`),
    v296 이 «회원» PIN 을 서버 해시로 옮긴 뒤 `data/members[].pin` 은 **비어 있다**. 그래서
    `{id:''}` 로 떨어져 ① 폰 출석·시각이 **`""` 가짜 «회원» 칸**에 쌓이고(그 뒤 관리자 저장이
    그 칸을 **서버로 올렸다**) ② 번호가 없어 **등원 알림톡이 아예 안 나갔다**(크롬 실측 · v318 배포본도 같다).
    → 관리자 판 응답에 **`memberId`** 를 더하고 앱이 **그것으로 먼저** 찾는다(평문 대조는 아직 안 옮긴
      업체용으로 뒤에 남겼다) · **id 를 모르면 폰에 아예 적지 않는다**(`""` 칸 금지).
    ★ **출석 기기 응답에는 넣지 않는다** — 기기는 명단이 없고 쓸 데도 없다(60-A 설계 3-4).
      관리자는 **이미 명단 전체를 가졌으므로** id 는 새로 알려 주는 정보가 아니다.
    ★ `tests/pw262/run319.js` ⓖ 가 **옛 꼴을 재현**해 둘 다(알림톡 0 · 사람 못 찾음) 잰 뒤 고친 것을 대조한다.
  ★ 로그아웃 짝 **0** — 이번에 더한 것은 **업체 설정 한 칸**(`org.leaveNotify` · `data/org` 안)과
    **서버 상수·함수**뿐이다. 새 기기 저장 칸 0 · 새 전역 0 · 새 리스너 0 · 새 타이머 0 ·
    새 진행 중 저장 0 → `csQueueReset()` 에 더할 것이 없다(`org` 은 이미 `MAP_KEYS` 라 v318 이 비운다).
  **v321(76) — 귀가 알림톡을 켰다 · 그러면서 결함 둘이 드러났다**
  `TPL_LEAVE_BY_BIZ = { academy:'UN_7423', public:'UN_7424' }`(승인 · **단추 없음**).
  승인 본문은 `buildLeaveMessage` 와 **바이트로 같다**(학원 261·9줄 · 공공 308·11줄 — 드라이브
  신청 글과 맞대어 확인 · `tests/leave76.js` ⑥ 이 매번 다시 잰다).
  ★★ **① 단추 결함** — 하원 알림톡도 `alimtalkForm()` 을 거치는데 그 함수가 `buttonFor(biz)` 로
    **학원이면 「패밀리 링크 열기」를 붙였다.** 귀가 템플릿은 **단추 없음**으로 승인됐으니
    카카오가 **템플릿 불일치로 거절**한다(코드가 빈 값이던 v319·v320 에는 **드러나지 않았다**).
    → `alimtalkForm({ …, noButton:true })` 한 칸. **출석·하차 템플릿은 단추가 승인돼 있어 그대로**다.
    (알리고 공식 [Notice]: 「템플릿에 추가하지 않은 버튼에 대한 정보는 삭제하셔도 무방합니다」)
  ★★ **② 실패 판정 결함 — 「보냈다」와 「알리고가 받았다」는 다르다.**
    서버만 보는 자리 **셋**이 응답을 아예 안 보고 성공으로 쳤다 → 거절돼도 **문자로 안 떨어지고**
    기록에도 표시가 없었다(아무것도 안 가는데 조용하다):
    · 하원 알림톡 `await postAlimtalk(form); okSent = true;`
    · 출석 기기 알림톡 `await postAlimtalk(form); sent++;`
    · 하원 문자 `okSent = !!(r && r.ok)` — `postSms` 의 `ok` 는 **「설정이 있고 호출했다」**일 뿐이다
    → 판정을 **한 벌씩** 두었다: `lib/alimtalk-core.js atOk()` · `lib/sms-core.js smsOk()`.
    ★★★ **두 규칙이 다르다 — 섞으면 거꾸로 판정한다**(공식 문서 대조):
      · **알림톡**: 성공 예시 `{ "code": 0, … }` → **`code === 0`** 만 성공
        (https://smartsms.aligo.in/alimapi.html)
      · **문자**: 성공 예시 `"result_code": 1` · 「결과 메시지( **result_code 가 0 보다 작은경우**
        실패사유 표기)」 · 실패 `-101` → **`result_code > 0`** 만 성공
        (https://smartsms.aligo.in/smsapi.html)
      칸 이름도 값도 달라서 **한 함수로 합치지 않았다** — 각자 제 파일에 둔다.
    ★ **앱 창구 둘은 멀쩡하다** — `api/send-alimtalk.js`·`api/send-sms.js` 는 알리고 답을 그대로
      앱에 넘기고, **앱이 `d.code===0 || d.result_code>0` 로 올바르게** 판정한다(index.html 7278행).
      그래서 그 둘은 **고치지 않았다**(고치면 앱 동작이 바뀐다).
  ★★★ **가짜 답도 「창구마다 실제 꼴」로 고쳐야 했다** — `tests/drvenv.js` 의 가짜 `fetch` 가
    **둘 다 `{code:0}`** 을 돌려주고 있었다(문자 응답에는 `code` 가 없다). 그대로 두면
    새 판정이 문자 쪽에서 **늘 실패**로 읽혀 `leave73` 이 거짓으로 깨졌다 → 가짜를 **주소로 갈라**
    공식 성공 예시 꼴로 고쳤다(`S.atReply`·`S.smsReply` 로 거절을 흉내 낼 수 있다).
    CLAUDE.md 74-C 보정2 의 ★★★ 교훈과 **같은 자리**다.
  ★ 앱·`TPL_ALLOWED` 에는 귀가 코드를 **넣지 않는다** — 하원 알림은 **서버만** 보낸다
    (앱이 보내는 길 0 · `tests/leave73.js` ⑧ 이 지킨다). 그 둘은 **앱이 보내는 코드 목록**이다.
- **«회원» 출석 PIN 도 서버 해시** (v296 · 60-B4a · 직원 PIN v280 과 **같은 길**).
  v295 까지 «회원» PIN 은 업체 자료 안에 **평문**(`data/members[].pin`)이었고
  **관리자 화면에 「PIN: 1234」로 그대로 보였다**(명단 카드 둘 · «출결» 화면 하나).
  · 서버 전용 `memberPins/{org}_{회원id}` = `{org, memberId, pinHash, updatedAt}` ·
    해시 재료는 기사·직원과 **똑같다**(새 환경변수 없음).
  · 창구 셋: `setMemberPin`·`removeMemberPin`·`migrateMemberPins`(멱등) ·
    `checkPinDup` 이 **기사+직원+«회원» 셋**을 본다(`exceptMemberId` 로 자기 제외).
  · `punchMember` 는 **해시로** 대조하고, **아직 안 옮긴 업체**는 명단의 평문으로도 찾는다
    (옮기기 단추를 누르기 전에도 출석이 된다 — 직원 PIN v280 과 같은 태도).
  · 화면은 **「PIN 설정됨」**만 — 수정 창도 **원문을 되돌려 넣지 않는다**(비우고 저장하면 그대로).
  · 엑셀 가져오기도 **한 번에 옮긴다**(`migrateMemberPins`) — 평문을 새로 만들지 않는다.
  ★★ **옮기기가 정말 성공했을 때만 평문을 비운다**(v275 보정1 교훈) — 겹침·오류가 하나라도
    있으면 **그대로 둔다**(겹쳐서 못 옮긴 PIN 을 지우면 그 사람은 PIN 이 아예 없어진다).
  ★★ **규칙은 한 줄도 안 바꿨다** — Firestore 는 「맞는 규칙이 없으면 거부」이고 `staffPins`
    도 같은 방식이다(규칙 파일에 두 컬렉션 모두 **글자 0회**). 그 전제를 **에뮬레이터로 못 박았다**
    (`rulestest/t296.mjs` — 소유자·기사·도우미·출석기기·익명 다섯 모두 읽기·쓰기·목록·지우기
     **전부 거부** · 대조로 「소유자의 `data/members` 읽기는 허용」을 함께 잰다).
- **«회원» 출석도 「서버가 찍고 · 앱은 바뀐 칸만」** (v295 · 60-B3 · 가장 위험한 회차였다).
  60-B4 의 **출석 전용 기기**는 명단을 안 받고 규칙상 아무 컬렉션도 못 읽는다 → 「PIN 맞추고
  출석 적기」가 **서버**에 있어야 한다. 그 자리를 **입구보다 먼저** 만들었다(60-A 설계 9).
  · 서버 `api/driver-auth.js punchMember()` — `attendance[날짜][회원]='present'` ·
    `attendanceTime[날짜][회원]=시각`(**이미 있으면 그대로**) · **그 칸만** 트랜잭션 ·
    **서버 KST** · 백업 같은 꼴 · 응답은 **그 사람 것만**(`name`·`photo`·`time`·`date`).
    PIN 대조는 아직 **평문**(`data/members.pin`) — 해시는 60-B4(바꿀 자리는 **한 줄**로 모아 뒀다).
  · 출결 판은 **`pinCheckin` + `member:true`** 한 번만 부른다 — 기사·직원 PIN 이면
    **찍지 않고** `wrongPad` 로 답한다(판 분리 v293 과 같은 뜻). 그 갈래는 **기록보다 앞**이다.
  · 앱은 서버가 찍었으면 **폰에만** 적는다(두 번 쓰지 않는다) · 둘러보기·오프라인은 종전 길.
  ★★ **앱의 출석 저장을 「바뀐 칸만」으로 바꿨다**(`writeAttendancePatch`·기준본 `_atBase`) —
    안 바꾸면 **서버가 찍은 칸이 관리자 저장 한 번에 지워진다**(스텁·크롬 실측 · v277 `att` ·
    v282 `staffAtt` 와 **같은 함정**). 기준본은 **동기화·리스너·쓰기 성공** 세 곳에서 갱신하고,
    기준본이 없으면(`null`) **지우기는 안 보낸다**.
  ★★ **얹기 함수를 함부로 돌려쓰지 말 것** — `_csAttApply` 는 칸을 지운 뒤
    **`in`·`out` 이 없으면 그 날짜를 지운다**(출퇴근 전용 규칙). 출석은 칸 이름이 «회원» id 라
    그걸 쓰면 **한 칸만 지워도 그날 전체가 사라진다**(크롬·스텁이 함께 잡았다) →
    「**칸이 하나도 안 남을 때만** 날짜를 지우는」 `_dayCellApply` 를 따로 두었다.
    차이표도 `_csAttDiff`(칸 이름이 `in`·`out` 둘로 **고정**)를 못 쓴다 → `_dayCellDiff`.
  ★★ **리스너에서 얹을 때는 「그 전 기준본」으로 센다** — 기준본을 먼저 서버값으로 바꾸고
    얹으면 「서버값 → 로컬」 차이를 내는 셈이 되어 **서버가 방금 찍은 칸을 지운다**
    (v284 가 적어 둔 순서 규칙을 어겼다가 크롬 묶음이 잡았다 · `run295.js` ⓔ).
  ★ **통째 쓰기는 복원 한 곳만** 남겼다(사람이 「덮어쓴다」고 고른 자리) — 그 자리는
    **기준본을 그 값으로 맞춘다**(안 맞추면 다음 패치가 엉뚱한 지우기를 보낸다).
  ★ 출석 알림톡은 **앱이 보내는 길 그대로**다(관리자 판은 관리자 토큰이라 `send-guard` 통과) —
    출석 기기(60-B4)는 **서버가 보낸다**(기기에 번호를 안 내려보낸다 · 60-A 설계 3-4).
- **PIN 있는 직원은 모두 자기 폰으로 출퇴근한다** (v294 · 60-B2 · 사장님 결정 11-08 ③).
  v293 까지는 **동승 배정이 없으면** `api/driver-auth login` 이 403 `nocar` 로 막아, 직원이
  관리자 기기 앞까지 가야 했다. 이제 **배정 없이도 들어온다**(`requirePuncher` 는 43-C 부터
  이미 배정 없는 도우미를 받고 있었다 — 막던 자리는 **로그인 한 곳**뿐이었다).
  · 로그인 때 `orgs/{org}/drivers/hlp_<org>_<직원>` 문서가 **없으면 서버가 만든다**
    (`{role:'helper', staffId, carId:'', ownerUid}`) — 그 문서가 있어야 규칙 `isActiveDriver`
    가 참이 되어 **자기 배정 문서·`data/orgDriver`** 를 읽는다. **있으면 `carId` 를 안 건드린다**
    (배정은 관리자 `setCarHelper` 만 정한다).
  · 화면은 **출근·퇴근만** — v282 가 이미 그렇게 해 두었고(`_noCarHead`), 문구만 바꿨다:
    「배정된 차량이 없어요 — **출근·퇴근만** 쓸 수 있어요」(`driverNoCarHtml` 한 곳).
  ★ **규칙은 한 줄도 안 바꿨다** — 배정이 없으면 `myCarId` 가 빈 값이라 `carData/*`·`carState/*`
    는 그대로 **거부**된다(에뮬레이터 `t50.mjs` 의 `nocar.*` 네 칸이 그 표다).
  ★★ **56 도 이 회차에서 같이 풀렸다** — 관리자 판(`pinCheckin`)의 직원 갈래가 이제
    **서버 `punchStaff`** 를 부른다. 전에는 서버가 「누구인지」만 주고 **앱이** `staffAtt` 에
    적어, 폰이 읽는 **사본**(`drivers/hlp_….att`)이 안 생겼다 → 판으로 찍은 출근이 그 사람
    폰에 **안 보였다**(새로고침하면 사라져 「출근」을 또 눌렀다).
    · 응답에 **`kind:'staff'` 를 그대로 둔다**(배포 직후 남아 있는 **옛 앱**이 그 글자로 직원을
      가린다) · 찍힌 결과는 **`punch`**(in|out|done)로 보낸다 · 앱은 `handleStaffPinCheckin(st, srv)`
      가 그 값을 적고 **`saveDriverAtt()` 를 부르지 않는다**(원본은 서버가 썼다 — 두 번 쓰지 않는다).
- ★★ **모든 자료는 업체별로 분리·저장한다 — 사진·파일도 업체 경로** (사장님 원칙 11-10 · v308 · 코스로드67).
  새 자료를 어디에 두든 **업체가 갈리는지 먼저 본다.** 갈리는 길은 **셋**이고 그 가운데 하나여야 한다 —
  **① 경로**(`orgs/{org}/…`) · **② 문서 이름**(`{org}_{id}`) · **③ 문서 안 `org` 칸`**.
  업체를 정하는 함수는 **`getFbOrgId()` 한 벌**이다(기기 저장 칸 꼬리 v292 · Storage 경로 v308 ·
  Firestore 자리 · 출석 기기 `_kioskOrg` v297 — **같은 함수**를 쓴다).
  · **Storage(사진)** — `orgs/{org}/notice-images/…` · `orgs/{org}/drivelog-photos/…`(v308).
    ★★ **Storage 규칙의 원본은 Firebase 콘솔**이다(배포 길이 없다) → 저장소 **`storage.rules`**
      는 **기록**이다. 고칠 때는 **콘솔에 게시하고 같은 글을 그 파일에도** 남긴다.
    ★ Storage 규칙은 **Firestore 를 읽을 수 있다**(`firestore.get`·`firestore.exists`) —
      다만 **한 평가에 2문서까지**이고 그 읽기도 **요금에 센다**. 그래서 관리자는 `users/{uid}`
      **한 문서**로 보고, 기사·도우미는 **토큰 `org` 클레임**(읽기 0)으로 본다.
    ★ 에뮬레이터로 잴 때는 **`--only firestore,storage` 로 함께** 띄우고
      **`--project` 를 묶음의 projectId 와 같게** 해야 교차 규칙이 돈다(v308 에 실측).
    ★ 경로를 바꾸는 회차는 **콘솔 규칙 먼저 → 앱 → 확인 → 옛 경로 쓰기 막기** 순서다.
      거꾸로 하면 사진 올리기가 403 이 된다. **옛 사진은 옮기지도 지우지도 않는다**
      (이미 보낸 문자의 주소가 살아 있어야 한다 — 읽기는 영원히 열어 둔다).
  · **백업 파일**에는 **`_org`·`_orgName`** 을 넣고, 복원 때 **다른 업체면 한 번 더 묻는다**(v308).
    파일 이름의 업체 표시는 **`backupOrgTag()` 한 벌**이 정한다 — **「마지막 `_` 뒤」**
    (`academy_acme` → `acme` · v310/68 보정1, 사장님 11-10). 그 조각이 **비거나 12자를 넘으면**
    종전처럼 **뒤 6자**로 떨어진다(v308·v309 는 늘 뒤 6자라 `y_acme` 처럼 잘려 보였다).
    ★ **정본은 파일 안 `_org` 칸**이다 — 이름의 글자는 사람이 파일을 구별하기 위한 표시다.
  · **일부러 안 가르는 것**은 넷뿐이다 — `otp`(사람 번호) · `bizFirstPay`(사업자번호당 1회) ·
    `inquiries`(전역 문의) · `shares`(공개 토큰). 그 밖에 안 갈리는 것을 만들면 **까닭을 주석에 적는다.**
- ★★ **지우는 길을 새로 만들면 서버 칸(PIN·기기·배정)도 같이 지운다 · 연결된 것은 「먼저 해제」 안내**
  (사장님 기본 원칙 11-10 · v304 · 코스로드63 — **로그아웃 짝처럼** 지시문·보고문 기본 점검이다).
  · **서버 칸 짝** — `memberPins`·`staffPins`·`driverPins`·`driverDevices`·`drivers/hlp_…` 는
    **앱이 볼 수 없는 자리**라(규칙이 전부 거부) 창구를 불러야만 지워진다. 「지우기」를 새로
    만들면 **그 자리에서 같이** 지운다(서버 먼저 · 실패하면 멈춘다 — 아래 v300·v303 꼴).
    명단을 **통째로 바꾸는 길**(복원·엑셀 갈아 끼우기·전체 삭제)도 **사라지는 사람·차량**을
    견주어 지운다. ★ **견줄 자료가 없으면(백업에 그 칸이 없으면) 아무것도 지우지 않는다** —
    없는 것을 「전부 사라졌다」로 읽으면 그 업체 PIN 을 **모두** 지운다.
  · **연결 짝** — 지금 쓰이고 있는 배정은 **말없이 고치지 않는다.** 막고 「먼저 해제하세요」로
    어디를 고쳐야 하는지 알린다(`carLinkBlock`·`staffLinkBlock` 한 벌씩 · 네이티브 `alert`,
    새 창 0). **지나간 기록**(출결·수납·급여·차계부)은 **막지 않는다** — 퇴원생·그만둔 직원도
    지울 수 있어야 한다. 「전체 삭제」·「복원」은 사람이 통째로 고른 자리라 **막지 않는다**.
  · **되돌릴 길** — 「전체 삭제」는 **자동 백업을 먼저** 만들고, 안 되면 **아무것도 지우지 않는다**
    (`backupData()` 가 참·거짓을 돌려준다 — v275 보정1 교훈).
  · **문지기** — 삭제 **여섯 곳**(`deleteStaff`·`deleteCurrentCar`·`deleteMemberById`
    ·`bulkDeleteMembers`·`resetData`·`restoreData`)은 맨 앞에서 `okToWriteNow()` 를 본다.
    첫 동기화 전에 지우면 **서버 PIN 만 사라져** 「화면에는 있는데 못 들어오는」 꼴이 된다.
  · **지우는 결과는 서버에도 저장한다** — v303 까지 「전체 삭제」는 로컬 한 줄이라
    **새로고침하면 되살아났다**.
- ★★ **서버에만 있는 것을 지울 때는 「서버 먼저 · 실패하면 멈춘다」** (v300 · 코스로드57).
  `deleteStaff` 는 `saveStaff(list)` 로 **명단에서 먼저 빼고** `removeStaffPin` 실패를
  **빈 try/catch 로 삼켰다**. 그러면 서버에 `staffPins`·`drivers/hlp_…`·묶인 기기가 **남는데**
  화면은 「삭제했어요」 — 지운 직원이 **PIN 으로 계속 로그인**해 배정 차량 «회원» 명단을 볼 수
  있고, 명단에서 사라졌으니 **다시 지울 길도 없었다**(스텁으로 세 경우 실측: 망 끊김 ·
  `{ok:false}` · 403 `expired`).
  → **PIN 있는 직원이면 `removeStaffPin` 을 먼저** 부르고, `!rr || !rr.ok` 면 **아무것도 안 지우고**
    안내한다(「서버에서 이 직원의 PIN 을 지우지 못해 삭제를 멈췄어요…」 · 기간 끝이면 서버 안내
    그대로). 성공했을 때만 명단·배정을 지운다. PIN 없는 직원·둘러보기는 **종전 그대로**.
  ★ 검사 모양(`!rr || !rr.ok` → `alert` → `return`)은 직원 **저장**(`saveStaff`)의 PIN
    바꾸기·지우기와 **같다**(v280부터 그쪽은 이미 그랬다 — 삭제만 빠져 있었다).
  ★ `driverAcctApi` 는 **던지지 않는다** — 망·로그인·서버 오류·403 을 모두 `{ok:false,message}`
    로 돌려준다. 그래서 「`catch` 로만 막으면」 실패가 안 잡힌다(그게 이 버그의 뿌리였다).
  ★ **v303(57 보정1): 차량·«회원» 삭제도 같은 꼴로 맞췄다.**
    · **차량 삭제**(`deleteCurrentCar`) — `removeDriverPin` → `unbindDevice` → `setCarHelper('')`
      를 **차례로 기다리고**(`_steps` 고리), 하나라도 실패하면 **아무것도 안 지운다**.
      v302 까지는 `setCarHelper` 를 **await 하지 않고** 빈 try/catch 로 불렀고, 그 차량
      **기사 PIN·묶인 기기는 아예 안 지웠다** → 지운 차량 기사가 **그 PIN 으로 계속 로그인**됐다.
      ★ 셋 다 **멱등**이다(없는 문서를 지우는 것은 그냥 지나간다) · `removeDriverPin` 이 기기까지
        지우지만 **기기만 남은 경우**를 위해 `unbindDevice` 를 한 번 더 부른다.
    · **«회원» 삭제** — `_memberPinWipe()` **한 벌**이 `removeMemberPin` 을 부른다
      (한 명 삭제·선택 삭제가 **같은 코드**를 쓴다). 선택 삭제는 **성공한 사람만** 지우고
      실패한 사람은 **남기고** 「N명은 서버 PIN 을 못 지워 남겨 두었어요」 · 고른 표시도
      **실패한 사람만** 남겨 다시 누르면 그 사람만 시도한다.
      ★ 남은 해시로 **출석이 찍히지는 않는다**(서버 `punchMember` 는 해시로 찾은 id 를
        **명단에서 다시 찾고** 없으면 404 `nomember` — 서버 스텁 실측). 그래서 위험은 **「하」**이고,
        남는 피해는 「그 번호를 다른 «회원» 에게 줄 때 `checkPinDup` 에 걸린다」 하나다.
  ★ 이미 바른 꼴: **출석기기 코드 지우기**(`kioskCodeRemoveAsk`) · **기사 PIN 지우기**
    (`removeDriverPinAsk`) · **직원 PIN 바꾸기·지우기**(`saveStaff`) — 셋 다 서버 먼저·실패면 멈춤.
  ★ 「PIN 없는 직원의 서버 문서 청소」는 **할 일이 없다** — `drivers/hlp_…` 는 **로그인할 때**
    생기고(v294) 로그인은 PIN 이 있어야 하며, `setCarHelper` 도 **PIN 없는 직원을 거절**한다
    (서버 400 `nopin`). 그래서 PIN 없는 직원에게는 서버 문서가 생길 길이 0이다.
  ★ **직원을 지우면(PIN 지우기) 배정 문서를 지운다**(v294 · 전에는 `carId` 만 비웠다) —
    문서가 PIN 있는 직원 모두에게 생기므로, 남겨 두면 그만둔 직원 토큰이 살아 있는 동안
    `orgDriver` 를 읽는다. 지우면 `exists` 가 거짓이라 **그 자리에서 아무것도 못 읽는다**.
- **PIN 판은 둘이다 — 출결 판(«회원» PIN) · 근태 판(기사·직원 PIN)** (v293 · 60-B1 · 사장님 결정 11-08).
  `openPinCheckin('member'|'work')` 가 **판의 종류**(`pinPadKind`)를 정하고 `checkPin()` 이 **그 종류만** 대조한다.
  고치기 전에는 판이 하나뿐이라 **출결 판에서 직원 PIN 을 누르면 근태가 찍히고**,
  근태 판에서 «회원» PIN 을 누르면 **출석이 찍혔다**(스텁·크롬 실측).
  · 남의 판 PIN 이면 **기록 0 + 안내**(「🚚 기사·직원 PIN 이에요 …」·「🎒 «회원» 출석 PIN 이에요 …」)
  · 안내는 **`#pin-result` 한 자리**에 띄운다 — 새 창 0(`BACK_PANEL_IDS` 무관 · v278 와 같은 방법)
  ★ **함수 이름을 바꾸지 말 것** — 둘러보기 투어가 `button[onclick^="openPinCheckin"]` 로 찾는다
    (접두사라 **인자를 더해도** 맞는다 · 이름을 바꾸면 투어가 그 단추를 못 찾는다).
  ★ 인자 없이 열면 **출결 판**이다(근태를 잘못 찍지 않는 쪽) · 닫을 때도 출결 판으로 되돌린다.
  ★ 출결 판에서 「직원 PIN 이에요」를 말하려면 **대조만 하는 길**이 필요하다 →
    서버 `pinCheckin` 에 **`probe:true`**(쓰기 0 · `driverLogins` 에도 안 남김 · 돌려주는 것은
    **`kind` 하나** — 이름·차량·직원 id·PIN·해시·시각 없음). 앱은 `padDriverPinApi(pin, true)`.
  ★★ **「🔍 PIN 겹침 찾기」는 v323(78-C)에 지웠다** (사장님 결정 11-29) — v293 에 만들었던
    `pinDupScan`·`pinDupScanRun`·단추·결과 칸 **전부**. 겹침은 **저장할 때** 막는다:
    `pinDupWho()` → 서버 `checkPinDup` 이 **«회원»·기사·직원 셋**을 해시로 보고(v296),
    겹치면 저장을 멈추고 누가 쓰는지 알려 준다(네 자리 — «회원» 저장·직원 저장·기사 PIN·엑셀).
    ★★★ **왜 지웠나 — 「씨앗이 평문」인 도구는 해시로 옮긴 날 조용히 죽는다.**
      그 함수는 **평문 «회원» PIN** 을 씨앗으로 모아 그 4자리만 서버에 물었다. v296 이 «회원»
      PIN 을 서버 해시로 옮기며 **평문을 비우자 씨앗이 0개**가 되어, 기사·직원 겹침까지
      **서버에 한 번도 묻지 않고** 늘 「✅ 겹친 PIN 이 없어요」라고 답했다(78-B 에서 크롬 실측 ·
      대조로 안 옮긴 업체에서는 2건을 잡았다). **고장 난 채 「없어요」라고 답하는 단추는
      없는 것보다 나쁘다** — 거짓 안심을 준다.
      → 교훈 둘: ① **자료를 평문→해시로 옮기는 회차는 「그 평문을 읽는 곳」을 전수로 본다**
        (v296 은 저장 길만 고치고 **찾기 도구를 놓쳤다**) ② 「목록을 모아 서버에 묻는」 도구는
        **씨앗을 서버에서** 받아야 한다(앱 자료를 씨앗으로 쓰면 그 자료가 비는 날 함께 죽는다).
  ★ «회원» PIN 은 **서버 해시**다(v296 · `memberPins`) — 화면에는 「PIN 설정됨」만 보이고
    `data/members[].pin` 은 옮긴 업체에서 **비어 있다**. 아직 안 옮긴 업체에는 평문이 남아 있어
    저장 때 검사가 **평문도 함께** 본다(그 자리에 주석으로 적어 두었다).
- ★★ **부수 효과가 있는 「덮어쓰기」도 확인 창을 거친다** (v323 · 78-C · 절대규칙 3 의 짝).
  「지우기」에만 확인 창을 달고 「새로 만들기·바꾸기」를 열어 두면, **되돌릴 수 없는 일이
  단추 한 번에** 일어난다. 78-B 가 찾은 둘을 그 자리에서 고쳤다:
  · **출석기기 「🔄 코드 새로 만들기」** — 코드가 **이미 있을 때만** 확인 창(「지금 쓰는 출석
    기기가 바로 끊어져요」). 서버 `issueKioskCode` 가 **묶인 기기·토큰을 끊는다**.
  · **기사·직원 PIN 「바꾸기」** — **이미 PIN 이 있을 때만** 확인 창 + 토스트도 다르게
    (「✅ PIN 을 바꿨어요 — 묶인 기기가 풀렸어요. 다시 로그인해야 해요」). 서버
    `setDriverPin`·`setStaffPin` 이 `driverDevices` 를 지우고 토큰을 끊는다.
  ★ **처음 만들·정할 때는 창 없이 그대로**다(끊길 것이 없다 · 단추도 늘리지 않았다).
  ★ **서버를 부르는 자리는 확인 창 콜백 안**이라야 한다 — 밖에 두면 「취소」를 눌러도 이미
    보낸 것이 된다. 묶음이 그것을 센다(`tests/pw262/run323.js`: 창이 떠 있는 동안·취소 뒤 **요청 0건**).
  ★ **확인 창 제목은 `textContent`** 라 `\n` 이 공백으로 붙는다 → **한 줄로** 적는다
    (창 아이콘은 모든 호출이 🗑 를 쓴다 — 25곳 공용이라 그대로 두었다).
- ★★ **기기 묶음은 「폰」이 아니라 「기기·브라우저」라고 적는다** (v322·v323 · 78-A/B/C).
  같은 폰이어도 **크롬↔엣지↔삼성인터넷은 저장 칸이 달라 서로 다른 기기로 센다** —
  사장님이 78-A 에서 「같은 기기인데 막힌다」로 겪은 일의 원인이 이것이었다.
  v322 가 403 문구·막힘 화면·관리자 문답을 고치고, **v323 이 남은 네 자리**를 고쳤다:
  기사 문답 · 도우미 문답 · 차량 카드(묶인 기기 줄) · 직원 수정 창.
  → 기기 묶음을 말하는 글을 새로 쓸 때는 **「기기·브라우저」 + 「크롬·엣지·삼성인터넷은 서로
    다른 브라우저로 셉니다」** 한 줄을 같이 적는다(`tests/dup78c.js` ⑤ 가 「폰」만 말하는 자리를 센다).
- **기사 화면 원칙 — 간결하게: 출근·퇴근·차계부·자기 차량 운행만** (v256 보정2, 사장님 11-01).
  「사용하는 앱 창은 항상 간결하고 직관적으로 — 버튼이 많으면 사용자가 불편」.
  기사 화면에 단추를 더하기 전에 먼저 되물을 것. 회원 출석 PIN 판은 **관리자 화면에만** 있다.
  차량 탭도 기사에게는 **자기 차량 한 칸**만 보인다(`driverLockedCarId()` — 토큰의 carId, 화면에서 못 바꿈).
- ★★ **요일별 설정 — 장소·차량·코스가 요일마다 다를 수 있다 (v325 · 79-B · 사장님 11-29)**
  학원은 **요일마다 다른 학원**으로 가는 «회원» 이 있어 그날 **픽업·하차 장소**는 물론
  **차량(등원·하원)·코스(시간)**까지 다를 수 있다. «회원» 레코드 **안쪽** `byDay` 한 칸에
  **그날 다른 것만** 적는다 — `byDay: { '화': { courseId, carId, carIdDrop, pickLoc, pickLat,
  pickLon, dropLoc, dropLat, dropLon } }` + 「혼자 하차」 `aloneDrop`(기본 끔).
  · **학원·공공만**(`byDayUsable()` = `carIdDrop` 과 같은 기준) · 물류·택배는 **읽지도 않는다.**
  · 레코드 안쪽이라 **동기화·백업·규칙이 0줄**이고 **옛 «회원» 은 옮길 것이 없다**(v315/72-B 레코드 단위).
  ★★ **모든 칸은 「비면 기본」이다** — 하원 차량을 안 적으면 **기본 하원차**(`carIdDrop||carId`),
    하차 장소를 안 적으면 **기본 하차**다. 「비면 그날 등원과 같음」으로 두면 **기본 하원차가 따로
    있는 «회원»** 에서 뜻이 갈린다(79-B 보완 A). 화면 글도 전부 「기본과 같음」이다.
  ★ 「그날」을 보는 자리는 **한 벌만** 쓴다 — `dayPlace(m,day,'pick'|'drop')` ·
    `dayCarOf(m,day,leg)` · `dayCourseOf(m,day)` · `dayCarsAll(m)` · `isDayDiffDrop(m,day)` ·
    `byDayCount`·`byDayList`·`byDayBadge`. 흩어 적으면 한쪽만 고쳐져 어긋난다(v273 교훈).
  ★★ **「범위는 넓게 · 판정은 그날로」** — 기사 폰 사본(`carData`)과 서버 받는 범위(`orgPhones`)는
    **모든 요일 차량 합집합**(`dayCarsAll`)으로 넓히고, 「무엇을 보낼까·누가 오늘 타나」는
    **그날 판정**으로 좁힌다. 합집합이 아니면 늦은 발송·요일 바뀜에서 **정상 사용이 403** 으로 막힌다.
    그래서 **Firestore 규칙은 0줄**이다 — 문서는 **차량별**로 그대로이고 기사는 자기 차량 문서만 읽는다
    (요일별로 문서를 쪼개면 규칙·토큰·백업이 다 바뀐다 · v273 「하원 차량」과 **같은 방식**).
  ★ **좌표 없이 저장하지 않는다** — 요일별 장소를 적었으면 「📍 검색」으로 좌표를 잡아야 저장된다
    (v156 함정: 좌표가 없으면 운행에서 **기관 좌표로 조용히 대체**된다). 엑셀도 **못 찾으면 그 줄을
    안 올리고** 까닭을 보여 준다(모르는 차량·코스 **이름**도 같다 — 조용히 기본으로 넘기지 않는다).
  ★ 엑셀은 **맨 끝 한 칸** 「요일별설정」이다 — `화>코스:5시반|등원차:2호차|하차:행복101동 ; 목>하차:할머니집`
    (요일 `;` · 항목 `|` · **이름으로** 적는다 · 빈 항목은 기본). 글자↔자료가 **왕복**한다
    (`byDayParseText`↔`byDayToText`) · **옛 엑셀은 그대로 올라간다**(머리글로 칸을 찾는다).
    ★ v325 에 **내보내기에 빠져 있던 「하차장소」도 함께** 넣었다 — 전에는 내려받아 다시 올리면
      하차 장소가 **사라졌다**(왕복이 깨져 있었다).
  ★ 빠른 배정(차량관리)은 **기본 차량만** 고친다 — `byDay` 를 건드리지 않는다(조용히 지워지면 안 된다).
  **v326(79-C) — 운행에 적용했다. 기둥은 `legView` 다.**
  ★★ **`legView` 가 v325 까지 「픽업이면 `m` 그대로」였다** — 그래서 요일별 **픽업** 장소가
    카드·최적화(`s.lat/lon`)·티맵·공유에 **하나도 반영되지 않았다**(묶음이 v325 판으로 재현).
    이제 **두 다리 모두** `dayPlace`·`dayCarOf` 로 납작하게 만든다 → 그 한 자리를 고치니
    카드·순서·최적화·티맵·공유가 **함께** 따라왔다. 「그 날짜의 값으로 납작하게 만드는 한 자리」가
    있으면 그 아래 화면을 **하나도 안 고쳐도 된다**.
  ★ `addrDetail` 은 **v325 와 같게** 둔다 — 하원은 비우고(하차 장소에는 상세 칸이 없다),
    등원은 그 장소의 상세다. 바꾸면 **기본만 있는 «회원» 의 화면 글자가 달라진다**(대조가 깨진다).
  ★★ **「고른 요일」과 「오늘」은 다른 값이다** — `currentDay` 는 **요일 탭으로 바뀐다**.
    · **화면**(명단·카드·최적화·티맵·공유 글)은 **`currentDay`**
    · **기록이 들어갈 차량 문서**(`_pickCarOf`·`_dropCarOf` → `carState/{carId}`)는 **`todayDay()`**
      — `currentDay` 로 두면 요일 탭을 누르는 것만으로 기록이 문서 사이를 옮겨 다녀
      차이표가 「지움」을 쏟아낸다. 기록은 **찍힌 날**의 차량에 둔다.
    · **보내기·완료**는 `notTodayBlocked()` 가 **오늘만** 통과시킨다(보완 D · 다섯 자리 ·
      4업종 공통 · 서버도 79-E 에서 KST 로 다시 막는다).
  ★★ **범위는 합집합 · 판정은 그날로** — `inCarEitherLeg` 를 **`dayCarsAll`**(모든 요일 차량)로
    넓혔다. 안 넓히면 요일별 «회원» 이 **그날 기사 폰 사본에 아예 안 담긴다**.
    · 사본 `CAR_DATA_MEMBER_KEYS` 에 **`byDay`·`aloneDrop` 두 칸**을 더했다(허용 목록이라 빠지면 조용히 없다).
    · **기본 배정만 보는 자리는 따로 둔다** — `inCarBase`(차량관리 「해제」 단추·`carLinkBlock`).
      그 화면은 **기본만** 고치므로(사장님 결정 ④) 판정도 기본이어야 한다. 요일별로만 엮인
      «회원» 에게는 **해제 단추를 주지 않고** 「📅 요일별 (화·목)」 띠 + 「«회원» 수정에서 고쳐요」.
  ★ **좌표가 없으면 기관 좌표로 바꾸지 않는다**(v156) — `hasGeo()` 한 벌로 보고
    카드에 「⚠ 위치 확인 필요」를 띄우고 **최적화·티맵에서 뺀 뒤 몇 곳인지 알린다**.
    ★ 남은 자리 하나는 **엑셀 가져오기 기본 주소**(`geocodeNext`)다 — 전부터 기관 좌표로
      바꾸고 **이름을 `좌표실패` 에 담아 알려 준다**. 바꿀지는 사장님 판단(79-C 보고문 「예외」).
  ★ **보완 B — 차량·코스를 지우면 `byDay` 의 그 값만 비운다**(`byDayRefScan` 한 벌) ·
    같은 요일의 다른 칸은 **남기고** · 빈 요일 항목은 치운다 · **확인 창에 몇 곳인지 적는다**
    (막지 않는 까닭: 그 화면에 요일별을 고치는 길이 없어 「먼저 해제하세요」를 할 수 없다).
  **v327(79-D) — 둘러보기 샘플 + 문답표**
  ★★ **둘러보기 샘플에 좌표가 하나도 없었다** — v326 이 더한 「⚠ 위치 확인 필요」가
    **네 업종 모든 카드**에 떴다(크롬 실측: 카드 2 · 띠 2). 최적화·티맵도 좌표 없이 불렸다.
    → `getDemoSample` 네 업종 **모두**에 `lat`·`lon` 을 넣었다(인천 구 단위 근삿값 ·
    바깥 지오코딩 호출 0). **새 화면·새 기능을 더하면 둘러보기 샘플도 같은 회차에 본다.**
  ★ 요일별·혼자 하차 샘플은 **학원·공공만** — 학원 **김민준 수요일** · 공공 **김어르신 목요일**
    (코스·등원차·장소를 그날만 바꾸고 **하원차는 비워** 「비우면 기본」이 보이게) ·
    🚶 는 학원 최지우 · 공공 이복지. 물류·택배 샘플에는 `byDay`·`aloneDrop` 이 **없다**.
  ★ **그날 코스가 바뀌면 등·하원이 둘 다 그 코스 탭에 있다** — 명단은 「그날 차량 + **그날
    코스**」로 거른다. 하원차를 비워도 **코스 탭은 그날 코스**다(묶음에서 한 번 틀렸다).
  ★★ **검색어(`keys`)가 겹치면 반대 업종 글이 섞여 나온다** — 새 문답에 `요일별` 을 넣자
    물류 「배송현황」의 같은 키와 겹쳐 **학원 관리자에게 물류 글이 함께** 나왔다.
    그쪽 키를 **`요일별배송`** 으로 좁혔다(v256 보정4 와 같은 함정 · 묶음이 대조로 잰다).
  ★ 문답 **81 → 84**(새 셋: 요일별 설정 · 🚶 혼자 하차 · 다른 요일 꺼짐) + **아홉 자리 고침**.
    ★★ **문답 수를 「그 회차에 안 늘었다」로 재는 묶음은 그 커밋에 고정한다** —
      `dev78`(v322)·`dup78c`(v323)·`org78d`(v324) 셋이 **작업트리**로 재서 한꺼번에 깨졌다
      (v315 가 아홉 묶음에서 겪은 그 함정 · `srcAt(thisRef(N))` 로 고친다).
  ★ **없어진 것을 안내하는 글 0** — 투어 ③의 「위치를 기사·«학부모»에게 공유」를 고쳤다.
    남은 「📋 복사」 둘은 **까닭이 있다**(①「없앴어요」라고 알리는 글 ② **지금도 있는** 업체 번호
    복사 단추) — 묶음이 그 수를 **2로 못 박았다**.
  **v328(79-E) — 서버도 같은 뜻으로 본다 · 하차 알림 판정 교체**
  ★★ **`lib/day-plan.js` 가 서버 한 벌**이다 — 앱 79-B 한 벌과 **이름·뜻이 같다**
    (`byDayUsable`·`byDayOf`·`dayCourseOf`·`dayCarOf`·**`dayPlaceOf`**·`legCarsAll`
    ·`dayCarsAll`·`isDayDiffDrop`·`dropNeedsNotify`·`todayDay`).
    `tests/dayplan79e.js` ① 이 **앱 함수와 서버 함수를 같은 자료로 돌려 574칸을 맞댄다** —
    한쪽만 고치면 그 묶음이 깨진다(v273 `dropCarOf`↔`orgPhones` 짝과 같은 태도).
    ★ 요일은 **서버 KST**(`todayDay`) — 앱이 보낸 요일을 **받지 않는다**(묶음이 전수로 센다).
    ★ `biz` 를 **안 주면 「칸이 있으면 쓴다」**다 — `orgPhones` 가 전부터 `carIdDrop` 에 쓰던
      그 까닭과 같다(앱이 그 칸을 학원·공공만 저장하므로 **업종 읽기 1회를 아낀다**).
  ★ **`orgPhones` 기사 범위 = `dayCarsAll` 합집합** — 안 넓히면 「그날 그 차로 태운 기사」가
    하차 알림을 보낼 때 **403** 이 된다. 판정은 **한 자리**이고 부르는 곳은 넷이라
    `send-sms`·`send-alimtalk` 가 **같이 따라온다**(보완 C 전수 — 손으로 또 적은 곳 0).
  ★ **`_dropCar` = 오늘 하원차**(`dayCarOf(…,'drop')`) — 79-C 가 하차 완료를 **오늘 탄 차**
    문서에 적으므로 서버도 **같은 문서**를 봐야 한다(기본 차를 보면 「기사 하차가 먼저 갔다」를 놓친다).
  ★★★ **「PIN 을 눌렀다」가 아니라 「알림이 **실제로 나갔다**」를 보고 건너뛴다.**
    v327 까지 `send-alimtalk` 은 **하원 PIN 기록**(`attendanceTime[오늘][id].out`)이 있으면
    기사 하차 알림을 건너뛰었다. 그런데 귀가 알림은 `data/org.leaveNotify === true` 일 때만
    나가고 **기본 꺼짐**이다 → **하원 알림을 안 켠 업체**에서 아이가 하원 PIN 을 누르면
    귀가 알림도 안 가고 하차 알림도 건너뛰어 **보호자가 아무 소식도 못 받았다**
    (묶음이 v327 판으로 **재현**한다 · 같은 장면에서 지금은 하차 알림이 나간다).
    → 판정은 **둘**이다: ① `leaveSentToday`(그날 **나간** 표시) ② `dropNeedsNotify`
      (**혼자 하차** 또는 **그날 다른 곳 하차** → 그래도 보낸다). **①이고 ②가 아닐 때만** 건너뛴다.
    ★ 응답 `skipped:'left'` 는 **그대로** 뒀다(옛 앱이 그 글자로 안내한다 — 교훈 ⑳).
    ★★ **「했다」와 「됐다」를 가르는 표시를 둘 때는 「정말 됐을 때만」 찍는다** —
      `markLeaveSent` 는 `sent > 0` 일 때만 부른다(v275 보정1 과 같은 자리 ·
      알림톡·문자가 **둘 다** 실패하면 안 찍는다 — 묶음이 둘 다 거절해 잰다).
  ★ **표시 자리 `leaveSent/{업체}`** = `{ day, ids:{회원id:true} }` — **규칙 파일에 글자 0회**라
    앱이 읽기·쓰기·목록·**지우기** 전부 막힌다(`rl`·`memberPins` 와 같은 방식 ·
    `tests/rulestest/t79e.mjs` 41칸이 여섯 역할로 못 박는다 · **규칙 0줄**).
    · **이력을 쌓지 않는다** — 날짜가 바뀌면 그 문서를 **그날 것으로 덮어쓴다**(업체당 문서 하나).
    · 쓰기는 **트랜잭션 한 번** — 같은 시각에 두 명이 하원해도 앞사람이 안 지워진다.
    ★ 쓰기가 열리면 거짓으로 「갔다」고 적어 **하차 알림을 조용히 막을 수** 있고, 지우기가 열리면
      **같은 소식을 두 번** 보낼 수 있다 — 그래서 그 둘을 에뮬레이터로 따로 잰다.
  ★★ **묶음 헬퍼 둘을 같이 고쳐야 한다** — `drvenv`·`sendenv` 가 lib 를 글자로 떠서 한 덩어리로
    돌리므로 `lib/day-plan.js` 를 **앞에 붙이고** 안쪽 `import` 줄을 지워야 한다. 안 하면
    `dayCarsAll` 이 없어 **조용히 터진다**(v319 `aligoFetch` · v315 `runTransaction` 과 같은 꼴).
    ★ 붙일 때는 **괄호 안에 가둔다** — send-guard 가 `todayDay` 를 **다시 내보내므로**
      같은 자리에 풀어 놓으면 **같은 이름을 두 번 선언**해 틀이 안 돈다.
  ★ 귀가 알림은 **알림톡으로 먼저** 간다(v321) — 「나갔나」를 재는 묶음은 **두 창구를 합쳐** 센다
    (문자만 세면 「안 갔다」로 잘못 읽는다 · 거절을 흉내 낼 때도 `atReply`·`smsReply` **둘 다**).
  **v329(79-G) — 개선 제안 여섯 반영 (앱만 · 서버·규칙 0줄)**
  ① ★★ **탑승·하차 토글도 「오늘만」** — `toggleStudent` 머리에 `notTodayBlocked('바꿀')` 한 줄.
    v326 은 「**보내기·완료**를 끈다」였고 토글은 그 밖이었는데, 토글이 **쓰는 자리**는
    `_pickCarOf`·`_dropCarOf` = **오늘** 차량 문서다 → 수요일 탭을 보며 누르면 화면은 수요일인데
    기록은 **오늘 차** 문서에 들어가 **수요일 기사가 그 변화를 못 봤다**(크롬·스텁 양쪽 재현).
    ★ 문지기는 **`notTodayBlocked` 한 벌**이고 **무엇을 못 하는지**를 인자로 받는다
      (`'보낼'`·`'찍을'`·`'바꿀'`) — 토글에 「보낼 수 있어요」가 나오면 뜻이 틀린다.
    ★ **탑승 상태를 요일별로 두는 것은 아직 아니다**(`ride`·`rideOff` 에 날짜 개념이 0) —
      이번 것은 「**엉뚱한 문서에 안 쓰이게 막기**」까지다(⑫ 로 남겼다).
  ② ★★ **기사 폰 사본은 「바뀐 차량만」 쓴다** — `rebuildCarData()` 가 `value` **글자만** 견준다
    (`updatedAt` 은 비교에서 뺀다 — 넣으면 **값이 같아도 늘 다르다**).
    v328 까지는 **조건 없이** 전 차량을 `setDoc` 했다 → 관리자 로그인 한 번에 **쓰기 = 차량 수**이고,
    기사 폰은 `carData/{내 차량}` 리스너로 **그 차 «회원» 명단 전체를 매번 다시 받았다**
    (실측: 로그인 ×3 → **6건 → 0건** · «회원» 하나를 고치면 **그 차량 1건만**).
    ★ 비교 기준값은 **`_cdBase` 메모리 전역 하나**다(차량id → 그때 쓴 `value`).
      **로그아웃 짝 두 자리**에서 비운다 — `baseOrgGuard()`(같은 탭에서 **계정만** 바꿔도 업체가
      바뀐다 · v286) · `csQueueReset()`(로그아웃·도우미 차량 바뀜). 안 비우면 **앞 업체 사본이
      「안 바뀌었다」로 읽혀** 새 업체 문서가 안 만들어진다(스텁으로 왕복 실측 · 남의 사본 0).
    ★ **문서가 아예 없는 옛 업체는 계속 만든다**(v274 의 뜻) — 기준본에 **모르는 차량이 하나라도
      있을 때만** 컬렉션을 **한 번** 읽어 채운다(`needRead`). 바뀐 것이 없으면 **읽기도 0**이다.
    ★ **없어진 차량 문서 지우기는 그대로**다 — 목록을 읽은 그 결과(`seen`)로, 못 읽었으면
      기준본으로 센다(모르면 **안 지운다** — 남의 것을 지우지 않는 쪽).
    ★ 둘러보기·읽기 전용·기사·`okToWriteNow()` 문지기는 **한 줄도 안 건드렸다**.
  ③ **차량관리 칩 수 = 아래 목록 수** — 칩이 `m.carId`(**기본 등원차만**)로 세고 목록은
    `inCarEitherLeg`(**모든 요일 합집합** · 79-C)여서 「(3)인데 5명」이 보였다 → 칩도 같은 함수로.
  ④ **운행 카드 💬 둘도 `var(--kakao)`** — 61-2 「하드코딩 금지」의 마지막 두 자리.
    ★★ **글자색은 넣지 않았다** — 지시문은 `var(--kakao-ink)` 까지였으나 같은 줄이
      「**화면 변화 0 확인**」도 요구한다. **같은 요소**를 두 판으로 찍어 바이트로 재니
      바탕만 = **746B 같음** · 바탕+글자색 = **761B 다름**이었다(지금 글자색은 상속값이다).
      → 「변화 0」을 지키는 쪽을 골랐다(`pw262/run329.js` ⓒ 가 대조까지 잰다).
    ★ 픽셀 같음을 잴 때는 **같은 요소**를 바꿔 찍는다 — 나란한 **다른 요소** 둘을 찍으면
      **자리가 달라** 늘 「다르다」가 나온다(처음에 그렇게 재서 잘못 읽었다).
  ⑤ ★★ **엑셀 기본 주소도 「기관 좌표로 바꾸지 않는다」** — 못 찾으면 `lat`·`lon` 을 **비우고**
    줄은 올린다 → 카드에 **「⚠ 위치 확인 필요」**(v326)가 뜨고 최적화·티맵에서 빠진다.
    v156 함정의 **마지막 한 자리**였다(이름은 전부터 `좌표실패` 로 알려 주고 있었다).
    ★ 요일별 장소는 **종전대로 「그 줄 안 올림」**이다(79-B) — 기본 주소는 **없으면 운행이 아예
      안 되는** 칸이라 줄을 잃지 않는 쪽이 낫고, 요일별은 **없어도 기본으로 돈다**.
  ⑥ **«알림장» 다시 보내기 확인 창** — 그날 이미 보낸 것이면 「이미 보냈어요 — 또 보낼까요?」
    한 번(절대규칙 3 의 짝 · v323 태도). `sendNoticeSms(id, _okd)` · **취소하면 요청 0건**.
    ★ 「오늘」은 `sentTs` 로 본다 — 옛 «알림장» 은 그 칸이 없어 **`sent` 만** 보고 묻는다.
    ★★ **묶음 둘을 같이 고쳐야 했다** — `sms311` 이 「다시 보내도 스냅샷은 하나」를 재며
      같은 함수를 두 번 부르는데, 확인 창이 끼자 **스텁에 그 창이 없어 터졌다**(통과도 실패도
      아닌 꼴). 그 자리는 **사람이 「보내기」를 누른 뒤**(`, true`)로 바꿨다.
  ★ **회차 기록 둘도 커밋에 고정했다** — `kakao302`(`#FEE500` 남은 줄 **4**)와
    `byday79c`(기관 좌표 자리 **1**)는 **그 회차를 두고 한 약속**이라 `srcAt` 로 그 커밋을 읽고,
    **지금은 둘·0곳**을 바로 아래에서 따로 잰다(CLAUDE.md 검사 묶음 규칙 그대로).
- **두 차량 칸 — `carId`(등원) + `carIdDrop`(하원) · 비면 등원과 같다** (v273, 2단계 40-A).
  한 «회원»이 등원은 1호차, 하원은 2호차로 다닐 수 있다. **학원·공공만** 쓴다
  (`isDropLeg()` 가 그 둘에서만 참 — 물류·택배는 화면에 칸도 없고 값도 저장하지 않는다).
  ★ **차량을 보는 자리는 셋 중 하나로 정한다** — 흩어진 `m.carIdDrop||m.carId` 를 쓰지 말고
    공용 함수를 쓴다: `dropCarOf(m)` · `legCarOf(m)`(방향) · `inCarEitherLeg(m,carId)`(둘 다) ·
    `isDropOnly(m,carId)`(하원만).
  · **방향 따라**(운행·티맵): `getActiveStudents`·`renderDrive`(둘)·`openTmap` → `legCarOf(m)`
  · **둘 다**(명단·기사 범위): `driverScopeMembers`·`renderMembers`·`filterDriverMembers`·`renderCars`
  · **등원 그대로**(돈·통계): 수강료 `renderPayment` · 출결 · 대시보드 — **수강료·출결은 등원 차량 하나 기준**
    (두 번 세어지면 안 된다). 기사 급여는 **출퇴근 시간** 기준이라 상관없다.
  ★ 「등원과 같음」은 **언제나 빈 값**이다 — 등원과 같은 차량을 고르면 빈 값으로 저장한다
    (같은 뜻을 두 모양으로 두지 않는다).
  ★ **「하원만 미배정」은 없다** — `carIdDrop` 이 비면 등원과 같다는 뜻이라, 등원이 이 차량인데
    하원만 떼어 내려면 하원을 **다른 차량에** 주어야 한다. 그래서 차량관리 해제는 상태에 따라
    **되는 것만** 보여 준다(없는 상태를 만들지 않는다).
  ★ 차량을 지울 때 `carId` 뿐 아니라 **`carIdDrop` 도** 비운다(`deleteCurrentCar`).
  ★ 서버 `lib/send-guard.js orgPhones` 도 **등원 또는 하원**이면 허용한다 — 앱 `dropCarOf` 와
    **같은 뜻**이어야 한다(한쪽만 고치지 말 것).
  ★ 배정은 **관리자만** 바꾼다 — 앱에서 기사가 닿는 길 0(전수 확인)이고 규칙도 `members` 가
    `driverWritableKey` 에 없어 막는다.
- **기사 화면은 「자기 차량 한 대」가 전부다 — 운행·회원 두 탭이 **같은 기준**을 쓴다** (v257·v258).
  **차량이 없으면 두 화면 모두 `driverNoCarHtml()` 안내만** 내고 돌아간다(v258) —
  차량 탭·출근·퇴근·차계부가 아예 안 나온다. 문구는 그 함수 한 곳에서만 쓴다.
  기준 함수는 `driverLockedCarId()` 하나(토큰의 carId · 둘러보기는 `demoDriverCarId()`),
  회원 목록은 `driverScopeMembers()` 로 거른다. 회원 목록을 그리는 함수는 **둘**이다 —
  `renderMembers()`(처음)와 `filterDriverMembers()`(검색·정렬). **한쪽만 고치면 새어 나간다.**
  ★ 이것은 **화면에서 거르는 것**이다. `members` 는 기관 키 하나라 규칙으로는 차량별로
  못 나눈다 — 기사 폰에는 전체 명단이 내려간다. 자료를 차량별로 쪼개야 막힌다.
- **동승 도우미 화면 = 기사 화면 그대로 · 다른 점 셋** (v281 · 43-B).
  기준 함수는 `isHelperAcct()` 하나(`window._isHelperAcct`). 차량은 `driverLockedCarId()` 가
  그대로 돌려주므로 **운행·«회원» 두 탭이 한 줄도 안 바뀐다**.
  ① **출근·퇴근 단추를 안 그린다** — 대신 머리줄 `helperBarHtml()` 「🧑‍🤝‍🧑 동승 도우미 · ○호차」
     (단추가 아니다 · 배지도 「동승」). 서버도 받지 않는다(`requireDriver` 403).
  ② **차계부는 보기만** — `renderDriverCarlog` 이 입력 칸을 **안 그리고**,
     `saveDriverCarlogEntry` 가 앞에서 막는다. ★ 이것은 **화면에서 가리는 것**이다 —
     규칙은 그 차량 기사와 도우미를 같게 본다(`carState` 쓰기가 열려 있다). 사장님 결정 ②.
  ③ **차량이 배정 문서에서 온다** — `orgs/{org}/drivers/{내 uid}` 를 리스너로 듣고
     (`helperWatchCar`), 바뀌면 `helperSwitchCar()` 가 **폰을 비우고** 새 차량으로 갈아 끼운다.
     비우는 까닭: 새 차량 사본이 아직 없을 때 **옛 차량 명단이 남으면 남의 «회원» 이 보인다**.
     배정이 비면 `driverNoCarHtml()` 이 도우미 문구(「동승할 차량이 배정되지 않았어요」)를 낸다.
  ★★ **리스너를 갈아 끼울 수 있게 두어야 한다** — `carData`·`carState` 두 리스너를
    `attachCarDocListeners(orgId, carId)` 로 빼고 **해지 함수를 들고 있는다**(`_carDocUnsub`).
    안 떼면 두 차량을 같이 듣게 되고 **나중에 온 쪽이 이겨** 남의 차량 명단이 화면에 남는다
    (v272 `orgDriver` 가 `orgSettings` 를 깎던 것과 **같은 꼴**). 크롬으로 「옛 리스너가 떨어졌다」를 실측한다.
  ★ 「로그인 유지」로 들어올 때는 토큰 응답이 없다 — `loadUserProfile` 이 `role:'helper'` 를 보고
    `helperReadCarId()` 로 배정을 **한 번 읽고** 들어간다(그 뒤 리스너가 따라간다).
  ★ 마스터 패널 가입자 목록은 `role!=='driver' && role!=='helper'` 로 거른다 —
    안 거르면 도우미마다 「승인 대기」 한 줄이 생긴다(v253 에 기사를 거른 것과 같은 자리).
- **v282(43-C): 도우미도 출퇴근한다 — 「직원 근태」로 · 차계부는 그대로 보기만.**
  출근·퇴근 단추는 **기사와 같은 자리·같은 함수**(`driverPunchBarHtml`·`driverPunch`)다.
  다른 점은 **키**뿐이다 — 도우미는 `attKey(직원id, 날짜)`(`st…_날짜`), 기사는 `carId_날짜`.
  · 서버가 돌려준 `staffId` 로 폰에도 적는다 · **계기판 km 칸은 안 띄운다**(차계부 보기만).
  · **배정이 없어도** 단추는 나온다(근태는 차량과 무관) — 그 화면에도 안내와 함께 보여 준다.
  · 「오늘 내 출퇴근」은 **배정 문서 리스너**로 받아 넣는다(`helperSeedAtt`) — 새로고침·
    「로그인 유지」로 들어와도 단추가 맞는 상태로 나온다.
  ★★ **합친 근태(`tkd_driver_att`)를 차량 쪽 값으로 덮는 자리를 모두 봐야 한다** —
    도우미의 「내 출퇴근」은 **직원 키**인데 차량 문서에서 온 값에는 그 키가 없다.
    그래서 덩어리 동기화·차량 기록 리스너·`helperSwitchCar` 세 자리에서 **내 직원 키만 챙겨**
    덮는다(`driverAttSetLocal`). 안 하면 출근 표시가 사라져 「출근」을 또 누르게 된다.
- **v282(43-C): 직원 근태(`data/staffAtt`)도 「바뀐 칸만」 트랜잭션** (`writeStaffAttPatch`).
  v275 에서 떼어낼 때는 **통째로** 썼는데, 43-C 부터 **서버가** 그 문서를 쓰므로 관리자가
  아무 저장을 한 번 하면 **도우미 출근이 지워졌다**(v277 `att` 와 **같은 함정** · 스텁 실측).
  · 자료 모양이 `carState.att` 와 같아 **같은 함수**(`_csAttDiff`·`_csAttApply`)를 쓴다.
  · 기준본 `_saBase` 는 **동기화·리스너·쓰기 성공** 세 곳에서 갱신한다 ·
    기준본이 없으면(`null`) **지우기는 안 보낸다**(안전한 쪽).
  ★★ **서버가 쓰기 시작하는 자료는 앱도 「바뀐 칸만」으로 바꿔야 한다** — 쓰기·듣기·기준본
    세 가지를 **같은 회차에** 본다(v277 교훈과 같다).
- **둘러보기(`_demo`) 기사 화면도 실서비스와 같은 모양** (v257) — 출근·퇴근 단추 + 차계부,
  차량 한 대, 출석 PIN 판 없음. 다만 `demoPunch()` 는 **서버·저장을 안 부른다**(새로고침하면 처음).
- **한국어 줄바꿈은 5개 파일 `body` 에 모두 같은 두 줄** (v256 보정3) —
  `index.html`·`s.html`·`home.html`·`terms.html`·`privacy.html` 전부 `word-break:keep-all; overflow-wrap:anywhere;`.
  **인쇄·PDF 표 칸도 같은 두 줄**(거래명세서·거래내역·급여명세서). 낱글자로 쪼개지 않는다.
  **`break-all` 로 남기는 자리는 URL 상자 `.share-link-box`(235) 한 곳뿐** (v259에 바로잡음).
  보정3 때 「공유 링크 미리보기(3916)」로 적어 둔 둘째 자리는 소스로 보면
  **마스터 패널 「개통 대장」의 `?org=` 주소 줄**이었고, v259가 그 묶음을 화면에서 빼면서 함께 없어졌다.
- **한국어 줄바꿈 `keep-all` 은 `body` 에 전체 적용 — 새 화면도 따로 끄지 말 것** (v256).
  `index.html` `body{word-break:keep-all; overflow-wrap:anywhere;}` 한 자리에서 걸고,
  JS 로 만드는 화면(문자열 HTML)은 상속으로 함께 받는다. 둘을 **같이** 써야 한다 —
  `keep-all` 만 쓰면 띄어쓰기 없는 긴 URL·번호가 가로 스크롤을 만든다.
  일부러 끊는 자리(공유 링크 상자·PDF 표의 `break-all`)는 그 자리에만 남긴다.
- **창(모달) 덮개는 세로 가운데 맞춤을 쓰지 말 것** (v262) —
  `position:fixed;inset:0;display:flex;` 덮개에 **`align-items:center` 금지**.
  가로 방향 flex 에서 세로 가운데는 **엇갈린 축**이라, 안쪽 상자가 길면 위·아래로 똑같이 넘치고
  **위로 넘친 부분은 스크롤로도 못 올라간다**(`overflow:auto` 가 있어도 그렇다 — 브라우저가
  스스로 막아 주는 것은 주된 축(`justify-content`)뿐이다. 그래서 `flex-direction:column` 인
  `.login-screen` 은 같은 꼴인데도 안 잘린다 — 실측 확인).
  → **덮개 `align-items:flex-start` + `overflow-y:auto` · 안쪽 상자 `margin:auto`.**
  짧으면 지금처럼 가운데, 길면 위에서 시작해 끝까지 스크롤된다. v262 에서 같은 꼴 22곳을 이렇게 고쳤다.
- **CSS 변수는 `:root`(index.html 36~45행)에 있는 것만 쓴다.** 없는 이름을 `var()` 로 쓰면
  배경·색이 **조용히 빠져** 글자가 안 보인다 (v255 기사 탭이 `var(--driver)` 로 그랬다 → v256 에서 `--primary` 로).

## 이 프로젝트에서 겪은 함정 (반복 금지)
- 날짜 문자열은 한국(기기) 날짜 — `toISOString().slice(0,10)` 금지(UTC라 0~9시에 어제).
  오늘은 `todayStr()`, Date 객체는 `localDateStr(d)`.
- 탭 안에서 연 화면을 닫을 때는 `currentAdminTab` 으로 복귀 —
  근태 블록은 학원·공공=cars 탭, 물류·택배=attendance 탭.
- 티맵 `viaPointId`는 **1부터** (0이면 9401 "필수 파라메터 없음")
- 티맵 내비 앱은 경유지 5곳까지 → 앱은 "5곳씩 이어가기" 방식 (isStopCompleted)
- 회원/거래처 수정 모달은 **4업종 공용** — 한 곳 수정이 4업종에 영향
- 운행 화면은 회원을 `s`(legView 결과)로 다룸 — `m.` 으로만 검색하면 놓침
- 좌표 없는 회원 저장 시 기관좌표로 조용히 대체하는 코드 금지 (v156에서 제거)
- 주소 표시는 `fullLoc(m)` 사용 (기본주소+상세주소), 좌표·티맵·지오코딩에는 상세주소 미사용
- 품목 바코드 매칭은 품목의 `code` 필드 기준 (별도 바코드 필드 없음)
- **Firebase 모듈을 `import {…}` 로 받아 `window._firestore` 에 담는다 — 거기에 없는 함수는
  그것을 쓰는 코드를 「조용히 건너뛰게」 만든다** (v315에 실측 · 위 v315 쪽지 참고).
  새로 쓰는 Firestore 함수(`runTransaction`·`updateDoc`·`deleteField`·`writeBatch` …)는
  **import 줄과 노출 줄 둘을 같이** 고치고, **묶음이 그 두 줄을 지키게** 한다
  (묶음은 가짜 `_firestore` 를 끼워 넣으므로 그것만으로는 못 잡는다).
- Firebase Storage에 **새 업로드 경로**를 쓰는 기능을 만들면 반드시 콘솔의 Storage
  규칙에 그 경로를 추가해야 한다 — 코드만으로는 403(`storage/unauthorized`)이 난다.
  지시문에 이 단계가 없으면 **작업 전에 되물을 것.**
- ★★ **키를 쓰는 창구에는 「사용 횟수 제한」을 같은 회차에 붙인다 — `lib/rate-limit.js` 한 벌**
  (v325 · 78-E · 78-B 결함 6). 창구 **여섯**이 로그인도 빈도 제한도 없이 열려 있었다:
  `rc-quick`(티맵) · `kakao-search`(카카오·네이버) · `support-info`(기업마당·공공데이터)
  · `barcode-info`(식품안전나라) · `search-addr`(티맵 · **부르는 곳 0곳** → **77-B 에 지웠다**) · `helper-chat`(**돈**).
  · ★ 77-B: 실시간 위치 `api/live.js` 가 `live`(1분 60 · 1시간 600)·`live-view`(1분 240 · 1시간 6,000 —
    보기 15초 × 통신사 공유 IP 뒤 60명)를 쓴다. **`push` 는 세지 않는다**(10초마다 쓰기가 하나 더 붙는다 —
    열쇠·5초 간격·2시간·좌표 범위가 문지기).
  · 한 벌이 하는 일: `clientIp()`(otp-core 와 **글자까지 같은 순서**) → `rl/<창구>.<sha256(ip)>` 에
    시각을 쌓아 **창별로** 센다(트랜잭션 하나) → 넘으면 **429 + 사람말**.
    **막힌 요청은 쓰기 0건**이고, **통과 한 번에 읽기 1·쓰기 1**이다.
  · 돈이 드는 창구는 **하루 전체 상한**(모든 IP 합)을 더 본다 — `rl/day.<창구>.<KST 날짜>`.
    `helper-chat` 은 한 번 **38~53원**(지식 문서 40,470자 · 입력 2.4~3.4만 토큰 · 짐작)이라
    **하루 200**(최악 7,600~10,600원)으로 뚜껑을 덮었다. 숫자는 `LIMITS`·`DAY_CAP` **한 곳**이다.
  ★★ **로그인(ID 토큰)을 넣지 않았다** — 이 여섯은 **둘러보기·홈페이지·공유 화면·카톡 인앱**에서도
    쓰는 길이라(78-E 전수) 토큰을 요구하면 그 길이 **깨진다**. 그래서 **IP 제한만** 둔다.
  ★ **CORS `'*'` 는 그대로 둔다** — 카톡 인앱 브라우저는 Origin 을 다르게 보내 허용목록으로 막힌다
    (`rc-quick` 쪽지에 전부터 적혀 있다). 좁히면 그 길이 깨진다.
  ★★ **세기가 깨지면 막지 않는다**(fail-open) — Firestore 가 없거나 트랜잭션이 터지면 **통과**시킨다.
    세기 때문에 정상 사용이 멈추는 쪽이 더 나쁘다. 돈이 드는 창구는 하루 상한이 그 뒤를 받친다.
  ★ **문지기는 「키를 쓰기 바로 전」**에 둔다 — 넘었을 때 바깥 API 를 **부르지 않아야** 사용량이 안 깎인다.
  ★ 세는 칸 `rl` 은 **규칙 파일에 글자 0회**다 — 「맞는 규칙이 없으면 거부」라 앱은 읽기·쓰기·목록
    ·**지우기**가 모두 막힌다(`memberPins`·`staffPins` 와 같은 방식 · 에뮬레이터 `tests/rulestest/t78e.mjs`
    가 여섯 역할 × 다섯 동작으로 못 박았다 — **지우기가 열리면 제한을 스스로 풀 수 있다**).
  ★ `lib/rate-limit.js` 는 **firebase-admin 을 맨 위에서 import 하지 않는다**(`await import`) —
    이 여섯은 지금까지 admin 을 안 쓰던 **가벼운 중계**라 맨 위에 두면 찬 시작이 다 느려진다.
- **알리고 문자는 발송 서버 IP 등록제** — Vercel 발신 IP는 가변이라 등록 안 된
  대역이 나오면 차단됨(-101 인증오류-IP). 문자가 조용히 안 나가는 형태로 나타난다.
  차단 의심 시: `send-sms.js` 알리고 호출 직전에 발신 IP 로그를 임시로 넣어
  실측(추측 금지) → 알리고에 그 대역(`[0-255]` 형식) 추가 등록 → 로그 제거.
  상세 절차는 로드잡 CLAUDE.md 함정 ④ 참조.
  현재 등록 4건: `43.201.208.226` / `15.164.80.56` / `13.209.67.[0-255]` / `15.164.208.[0-255]`
  ★ 알리고 문자 호출은 이제 **`lib/sms-core.js postSms()` 한 자리**다(v319) — 그 자리에 넣는다.
  ★★ **v319(74-B): 알리고로 나가는 길은 `lib/aligo-fetch.js` 한 벌이다** — 알리고가 **고정 IP만**
    받게 바뀌어(등록해 둔 IP 넷이 모두 「신청 필요」) 가비아에 **중계 서버**를 두었다
    (`relay.cosroad.com` → 1.201.109.4 · 저장소 `relay/relay.js`·`relay/README.md`).
    · 부르는 자리는 **셋뿐**이다(74-A 전수) — `otp-core.js`(인증번호) · `sms-core.js`(문자)
      · `alimtalk-core.js`(알림톡). 셋이 **`aligoFetch(kind, body, ctype)`** 하나를 부른다.
    · **`ALIGO_RELAY_URL` 이 있으면 중계로, 없으면 지금처럼 바로** 알리고로 간다
      (되돌리기 = Vercel 에서 그 환경변수 **지우고 다시 배포**). 토큰은 `ALIGO_RELAY_TOKEN`.
    ★★ **`Content-Type` 은 자리마다 원래 값 그대로** 넘긴다 — 문자 둘은 `;charset=UTF-8`,
      알림톡은 **없다**. 하나로 통일하면 알리고 쪽에서 글자가 깨질 수 있다.
    ★★ **다시 보내지 않는다(재시도 0)** — 문자는 두 번 보내면 **두 번 간다**(되돌릴 수 없다).
      20초가 넘으면 던지고(중계는 504), 다시 보낼지는 **사람이** 화면에서 정한다.
    ★ **알리고 키는 Vercel 환경변수에만** 둔다(절대규칙 1) — 중계는 몸통을 **읽지 않고 바이트
      그대로** 넘긴다. 그래서 중계가 뚫려도 **스스로 보낼 수 없다**(키가 없다).
    ★ 중계는 **열린 프록시가 아니다** — 보낼 곳이 경로마다 **코드에 박혀** 있고(`UPSTREAM`),
      물음표가 붙은 주소는 **404** 로 끊는다(`?url=` 류). 경로는 `/a/sms`·`/a/alimtalk`·`/healthz` 셋.
    ★★ **묶음 헬퍼 넷을 같이 고쳐야 한다** — `drvenv`·`sendenv`·`otpenv`·`env261` 이 lib 를
      **글자로 떠서** 한 덩어리로 돌리므로, 새 한 벌을 **앞에 붙이고** 안쪽 `import` 줄을 지워야
      한다. 안 하면 `aligoFetch` 가 없어 **조용히 터진다**(v315 `runTransaction` 과 같은 꼴).
      ★ 붙이는 자리는 **그것을 쓰는 lib 보다 먼저**다 · `const` 로 만든 정규식을 **선언 앞에서**
        쓰면 터진다(처음에 `drvenv` 에서 그랬다 — 선언을 위로 올려 고쳤다).
    ★ **설치 글의 두 함정**(`relay/README.md` · 묶음 ⑩ 이 지킨다):
      · `PermitRootLogin` 은 **`no` 가 아니라 `prohibit-password`** — `no` 로 두면 일반 계정이
        막혔을 때 **아무도 못 들어오는** 상태가 된다.
      · ★★ **sshd 는 「처음 읽은 값」이 이긴다** — 공식 `man sshd_config`:
        「Unless noted otherwise, for each keyword, the first obtained value will be used.」
        그리고 `Include` 의 `*.conf` 는 **이름 차례**로 읽힌다(「expanded and processed in lexical
        order」). 우분투 24.04 는 그 `Include` 가 본 파일 **맨 위**에 있고 `50-cloud-init.conf`
        가 `PasswordAuthentication yes` 를 들고 있다 → 우리 설정은 **이름이 앞인 `00-cosroad.conf`**
        에 적는다(**`99-` 에 적으면 50- 가 먼저 읽혀 비밀번호 로그인이 안 꺼진다** — v319 74-B
        보정1 에 그렇게 적었다가 바로잡았다). 본 파일에서 `Include` **위**에 같은 키워드가 있으면
        그것이 이기므로 **줄 번호로 확인**하고, 끝으로 **`sudo sshd -T | grep …`** 로
        정말 그렇게 읽히는지 **먼저 확인**한다.
      · `ufw` 는 **켜기 전에 22 를 허용**한다(순서가 바뀌면 그 자리에서 끊긴다) · 사무실 IP 가
        바뀌면 **가비아 웹 콘솔**로 들어가 고친다.
    ★★ **v319(74-C): 설치는 `relay/install.sh` 한 벌이다 — 사장님은 두 줄만 친다.**
      까닭 — SSH 창에서 붙여 넣기가 어렵다(Shift+Insert 만 된다). 설치 글 ⓐ~ⓗ 30줄은 무리였다.
      `curl -fsSL …/relay/install.sh -o install.sh` → `sudo bash install.sh` (여덟 단계).
      ★ **`| bash` 로 받으라고 적지 말 것** — 받은 뒤에 돌려야 다시 돌릴 수 있고 글을 볼 수 있다.
      ★★ **멱등이어야 한다** — 두 번 돌려도 같은 결과(이미 된 단계는 「이미 됨」). 막히면 그 단계
        이름과 까닭 한 줄만 보이고 멈추고, **앞 단계는 그대로 둔다**(다시 돌리면 이어서).
      ★★ **토큰은 서버가 만들고 화면에 찍지 않는다** — `openssl rand -hex 32` 를 **바로 파일로**
        보낸다(`/etc/cosroad-relay/env` · 600). **이미 있으면 그대로 둔다** — 다시 만들면 Vercel 에
        넣어 둔 값과 어긋나 문자가 **전부 막힌다**. 사람이 옮겨 적는 길(README ⓓ 의 PowerShell
        한 줄)은 **없앴다** — 그 줄은 16자밖에 안 나왔다.
      ★★ **끝 요약에 비밀 값이 0이어야 한다** — 사장님이 그 화면을 그대로 보내 주시기 때문이다.
      ★★ **방화벽은 「지금 접속한 IP」로 22 를 먼저 열고, 눈으로 본 뒤에 켠다** —
        IP 는 `$SSH_CLIENT` → `who am i` → `ss` 순으로 찾고(sudo 가 환경변수를 지운다),
        **못 찾으면 켜지 않고 멈춘다**. 80 은 열지 않는다.
      ★★ **SSH 잠금은 되돌릴 수 있어야 한다** — `00-cosroad.conf` 를 쓰고 `sshd -t` → `sshd -T` 로
        읽힌 값 셋을 보고, **하나라도 어긋나면 그 파일을 지우고 되돌린 뒤 멈춘다**(reload 하지
        않으므로 **지금 로그인은 그대로**다). `ubuntu` 계정에 키가 없으면 잠금은 **건너뛴다**.
      ★★ **Caddy 접근 기록(`log` 블록)을 켜면 비밀 머리말이 쌓인다** (보정1) —
        Caddy 는 요청 머리말을 함께 적고, 기본으로 가리는 것은 `Cookie`·`Set-Cookie`
        ·`Authorization`·`Proxy-Authorization` **넷뿐**이다(공식 문서 「logged as REDACTED」).
        그래서 **`X-Relay-Token` 은 원문 그대로** 기록 파일에 쌓인다 → `log` 블록을 **아예 안 쓴다**
        (`format filter` 로 그 머리말만 지울 수도 있지만, 지우는 목록은 **새 머리말이 생기면 또**
        **샌다**. 중계 프로그램이 이미 「시각·경로·상태·ms·바이트수」를 남긴다).
        ★ 머리말에 비밀을 싣는 창구를 만들 때는 **그 앞단(프록시·웹서버) 기록도 함께** 본다.
      ★★ **`RestrictAddressFamilies` 에 `AF_UNIX` 를 빼면 안 된다** (보정1) — 공식 `systemd.exec`:
        「in most cases, the local AF_UNIX address family should be included … including for
        syslog(2) logging.」 이름 풀이(NSS·systemd-resolved)와 기록이 그 길을 쓴다. 빠지면
        **설치 확인(healthz·401·404)은 다 통과하는데 보내는 날 502** 가 난다(그 넷은 바깥으로
        안 나가므로 못 잡는다) → 확인에 **이름 풀이 한 줄**(`getent hosts` · 알리고에 **요청 0**)과
        **`systemctl show … RestrictAddressFamilies`** 를 같이 넣었다.
        ★ 「확인이 통과하는데 실제로는 막혀 있는」 자리를 찾을 때는 **확인이 바깥으로 나가는가**를 본다.
      ★★ **우분투 24.04 는 ssh 를 소켓으로 켠다 → `reload ssh` 가 실패할 수 있다** (보정1).
        `ssh.service` 가 꺼져 있으면 `reload` 가 실패하고 `set -e` 가 **거기서 멈춘다**(설정은
        이미 맞게 쓴 뒤라 더 헷갈린다) → `systemctl reload ssh 2>/dev/null || systemctl restart ssh`
        로 떨어지고, 둘 다 실패하면 까닭을 보이고 멈춘다. **`restart` 는 지금 접속을 끊지 않는다**
        — 공식 `man sshd`: 「It forks a new daemon for each incoming connection.」
      ★★★ **가짜 명령은 「실제 판이 내는 출력」 그대로 만든다 — 이상적인 출력으로 만들면
        묶음은 통과하고 실서버에서 멈춘다** (보정2 · 사장님이 11-24 실제 서버에서 **두 번** 멈췄다).
        둘 다 가짜가 실제와 달라서 못 잡았다:
        · **`ufw status` 는 꺼져 있으면 `Status: inactive` 한 줄뿐**이고 더한 규칙을 **안 보여 준다**.
          가짜는 꺼진 상태에서도 규칙 두 줄을 같이 냈다 → 「22 허용 줄이 안 보입니다」로 멈췄다.
          → 켜기 **전** 확인은 **`ufw show added`**(공식 `man ufw`: 「displays the list of rules as
          they were added on the command-line」 · 「does not show the status of the running
          firewall (use 'ufw status' instead)」) · 켜진 **뒤**만 `ufw status` 로 본다.
        · **`sshd -T` 는 `prohibit-password` 를 옛 이름 `without-password` 로 찍는다**(우분투 24.04).
          까닭 — OpenSSH `servconf.c` 의 `multistate_permitrootlogin` 표에서 **두 이름이 같은 값**
          (`PERMIT_NO_PASSWD`)이고 설정을 읽을 때 **글자는 버리고 값만** 남긴다. 되돌려 찍는
          `fmt_multistate_int` 는 표를 앞에서부터 훑어 **첫 번째로 맞는 이름**을 돌려주므로
          **표에 먼저 적힌 이름**이 나온다 — **9.6 은 `without-password` 가 먼저**이고
          **지금 master 는 둘이 바뀌어** `prohibit-password` 가 먼저다(소스로 둘 다 확인).
          → **두 이름을 둘 다 맞음**으로 받는다(판이 올라가도 안 깨진다).
        ★ 묶음은 **고치기 전 글을 같은 가짜로 돌려** 두 자리에서 멈추는 것까지 잰다(대조 시험).
        ★ 「실서버에서 멈췄다」는 보고를 받으면 **그 명령을 실제로 어떻게 찍는지**부터 확인하고
          (공식 man·소스) **가짜를 그 출력으로 고친 뒤** 스크립트를 고친다 — 순서를 바꾸면
          같은 함정이 다음 단계에서 또 난다(이번에 ①을 고치자 ②가 바로 드러났다).
      ★ 시험 자리 `COS_RELAY_DRY_ROOT` 하나로 **임시 폴더에 두 번 돌려** 멱등·되돌림·IP 못 찾음을
        실제로 재 본다(`tests/install74c.js` · 가짜 ufw·sshd·systemctl·caddy·curl). `sudo` 는
        환경변수를 지우므로 사장님이 돌릴 때는 **늘 비어 있다**.
    ★★ **87-A: 중계는 손님 둘** — `cosroad`(`RELAY_TOKEN` · 종전 그대로) · `roadjob`(`RELAY_TOKEN_ROADJOB` · 로드잡 문자 복구).
      토큰이 누구 것인지로 손님을 정하고(둘 다 `timingSafeEqual`) **횟수 제한·허용 목록이 손님마다 따로**다
      (코스로드 1분 600·1시간 6,000 · 로드잡 1분 120·1시간 1,200 — 한쪽이 넘쳐도 다른 쪽 영향 0).
      · 허용 목록 env `RELAY_ALLOW_USERID_*`·`RELAY_ALLOW_SENDER_*`·`RELAY_ALLOW_TPL_*`(쉼표 · 비면 검사 안 함 · 발신번호는 숫자만 견줌) →
        아니면 **403**(알리고 호출 0) · 그 칸이 두 번 나와도 403 · 로드잡은 아이디·발신번호 목록이 **둘 다 비면 닫힌다**.
      · ★★ 74-B 「몸통을 읽지 않는다」가 **바뀐 곳**: 아이디(문자 **`user_id`** · 알림톡 **`userid`** — 알리고 공식 이름이 다르다)·`sender`·`tpl_code`
        **세 칸만** 메모리에서 읽어 맞대고 버린다(기록·바깥 변수 0 · 넘기는 바이트는 그대로).
      · 토큰이 16자 미만·두 손님 같음이면 **그 손님만** 닫힘 · 아무도 없으면 시작 안 함 · 기록 끝 칸에 손님 이름.
      · install.sh 는 **코스로드 토큰만** 만든다(74-C 약속 그대로) — 로드잡 칸은 README 「ⓡ」 손순서로 사장님이 넣는다(값 화면 0).
      · 묶음 `tests/relay87a.js`(가짜 알리고 · 손님 둘 · 격리 403 · 손님별 429 · 뜨는 갈래 · 기록 값 0).
    ★ **Vercel 환경변수는 알리고 IP 승인 뒤에** 넣는다 — 먼저 넣으면 승인 전 IP 로 나가 전부 실패한다.
    ★ 조용한 넷(가입 알림 둘 · 하원 · 출석 기기)에 **실패 기록 한 줄**을 넣었다(번호·본문 없이) —
      그 넷은 실패해도 **화면에 아무 표시가 없던** 자리다(74-A 1절 표).

- ★★ **소스를 `node -e`·heredoc·`python - <<` 로 고치지 말 것 — 역슬래시가 조용히 먹힌다**
  (v319 에 **여섯 번** 겪었다). `\n`·`\d`·`\s` 가 들어간 글을 셸로 넘기면 `n`·`d`·`s` 로 깎여
  **정규식이 딴것이 되고**, JS 문자열 안에서는 **진짜 줄바꿈**이 되어 문법 오류가 난다.
  문법 오류는 바로 보이지만 **정규식이 깎인 것은 묶음이 조용히 통과**해서 더 나쁘다
  (`/^(\d{1,2}):(\d{2})$/` 가 `/^(d{1,2}):(d{2})$/` 가 되어 **아무 시각도 못 읽었다**).
  → **한 줄은 `Edit`**, 여러 줄·반복은 **스크립트를 `Write` 로 파일에 써서 `node <파일>`** 로 돌린다.
    그 스크립트 안에서도 역슬래시는 **`String.fromCharCode(92)`**, 줄바꿈은 **`String.fromCharCode(10)`** 로
    만든다(파일에 적힌 `\n` 은 안전하지만, 셸을 한 번이라도 거치면 또 먹힌다).
  ★ 고친 뒤에는 **반드시 `node --check` 또는 그 묶음을 돌려** 글이 성한지 본다.
- ★★ **템플릿 문자열(``…``) 안에 `${조건 ? A : ''}` 를 새 줄로 넣으면 「빈 쪽」에 줄바꿈·들여쓰기가 남는다**
  (v319 · `c_reg254.js` 가 **9바이트**로 잡았다). 업종·역할로 갈리는 칸을 더할 때는
  **앞 줄 끝에 붙여야** 안 나오는 쪽이 **바이트 그대로**가 된다
  (안 그러면 회차 기록 묶음이 「물류도 바뀌었다」로 잡는다 — 그 9바이트가 **실제 화면 차이**이기도 하다).
