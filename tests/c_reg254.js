/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* ⑤ v254 회귀 — v252(edd2752) 와 **바뀐 곳 외**가 바이트 동일한가
   ※ c_reg252.js 는 v252 회차의 기록이라 그대로 두고(그 회차 기대값이 박혀 있다),
     이 회차용으로 따로 둔다. 화면·값 함수 비교 방식은 같다. */
const cp = require('child_process');
const fs = require('fs');
const E = require('./env246.js');

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + label.padEnd(52) + String(got).slice(0, 60)
    + (ok ? '' : '   (기대 ' + want + ')'));
};

const BASE = process.env.COS_SRC_OLD_REF || '23202fc';   // v253 보정4
const OLD = cp.execSync('git -C ' + COS_ROOT + ' show ' + BASE + ':index.html', { maxBuffer: 1 << 28 }).toString();
const NEW = E.SRC_NEW;
/* ※ v255 주기: 이 뭉음은 **그 회차의 기록**이다. v255 가 기사 로그인을 일원화하면서
     리스너 키·함수 목록·문답표·버전·바뀐 파일은 **일부러** 달라졌다. 그래서 그 자리들은
     「그대로인가」를 못 박지 않고 사실만 적고(아래 console.log), 이 회차가 지키려던
     **값 함수·화면 바이트 동일**만 그대로 본다. 이번 회차 누적 표는 c_reg255.js 다. */

/* Storage 래퍼가 키에 '__<orgId>' 를 붙인다 — 접미사 없이 넣으면 빈 자료로 헛돈다 */
const SUF = '__cosroad_default';
const raw = {
  tkd_members: JSON.stringify([
    { id: 1, name: '김아이', phone: '010-1111-2222', location: '인천 연수구 용담로 111', detail: '101동 202호',
      lat: 37.4, lng: 126.7, course: 'A', on: true, offOn: true, fee: 150000 },
    { id: 2, name: '이아이', phone: '010-3333-4444', location: '인천 연수구 송도동 1', lat: 37.39, lng: 126.65,
      course: 'A', on: false, offOn: true, fee: 150000 }
  ]),
  tkd_cars: JSON.stringify([{ id: 'car1', name: '1호차', driver: '박기사', phone: '010-5555-6666', cap: 15 }]),
  tkd_courses: JSON.stringify([{ name: 'A', carId: 'car1' }]),
  tkd_org: JSON.stringify({ name: '코스로드학원', lat: 37.41, lng: 126.68, addr: '인천 연수구 용담로 111' }),
  tkd_payments: JSON.stringify({ '2026-10': { 1: { paid: 150000, date: '2026-10-05' } } }),
  tkd_attendance: JSON.stringify({ '2026-10-26': { 1: 'o', 2: 'x' } }),
  tkd_notices: JSON.stringify([{ date: '2026-10-26', content: '오늘은 비가 옵니다', images: [] }]),
  tkd_staff: JSON.stringify([{ id: 's1', name: '박기사', role: '운전', pay: 2500000 }]),
  tkd_attendance_time: JSON.stringify({ '2026-10-26': { s1: { in: '08:00', out: '18:00' } } }),
  tkd_products: JSON.stringify([{ code: 'P1', name: '박스', price: 1000 }]),
  tkd_invoices: JSON.stringify([]),
  /* ★ 80-E2(v336): 날짜 없는 꺼짐은 배포 기준일(2026-12-01) **다음 날부터 풀린다** — 이 묶음이 보려는 것은
     「rideState 가 덮어쓴다」이므로 **오늘 끈 것**(`offDay` = 오늘)으로 둔다(옛 판은 그 칸을 모른 채 똑같이 덮는다). */
  tkd_ridestate: JSON.stringify({ '1': { on: true, offOn: true }, '2': { on: false, offOn: true, offDay: (function(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })() } })
};
const store = {};
Object.keys(raw).forEach(k => { store[k + SUF] = raw[k]; });
const run = (src, biz) => {
  const R = E.build({ src: src, biz: biz, localStorage: Object.assign({}, store) });
  if (R.error) throw R.error;
  return R;
};

console.log('════ 0. 비교 전 — 샘플 자료가 실제로 읽히나 ════');
{
  const B = run(NEW, 'academy');
  ck('members 2명', B.ev('loadMembers().length'), 2);
  ck('cars 1대', B.ev('loadCars().length'), 1);
  ck('rideState 덮어쓰기 (2번 on=false)', B.ev('loadMembers()[1].on'), false);
}

/* ★ v299(코스로드55 보정1): 설정 화면의 **사업장 주소 칸**이 일부러 달라졌다 —
   주소 검색이 준 공식 시도·시군구를 들고 다니는 `data-sido`·`data-sigungu`·`oninput` 과
   그 아래 안내 한 줄이 더해졌다. **그 둘만** 지우고 견준다(v256 보정3 의 회색 예외와 같은 방식).
   지우고도 나머지가 바이트 동일해야 한다 — 그래서 이 예외가 다른 변화를 덮지 않는다. */
/* ★ v302(코스로드61-2): «알림장» 화면의 **카톡 공유 단추·표식**이 일부러 달라졌다 —
   하드코딩 색이 `:root` 변수(`--kakao`·`--kakao-ink`)로 바뀌고 표식도 노란색이 됐다.
   그 **두 모양만** 옛 색으로 되돌려 견준다(v256 보정3·v299 예외와 같은 방식). */
function norm302(s) {
  return String(s)
    .replace(/font-size:10px;color:var\(--kakao-ink\);background:var\(--kakao\);padding:2px 6px;border-radius:4px;font-weight:700;/g,
             'font-size:10px;color:#B54708;background:#FFFAEB;padding:2px 6px;border-radius:4px;')
    .replace(/color:var\(--kakao-ink\);background:var\(--kakao\);/g, 'color:#3C1E1E;background:#FEE500;');
}
/* ★ v306(코스로드65): **코스 화면**이 일부러 달라졌다 — 끊긴 코스를 가리키는 «회원» 이 있으면
   「📋 코스 없는 «회원» N명 …」 한 줄이 더 그려진다(`noCourseLineHtml`). 그 **한 줄만** 지우고
   견준다(v256 보정3·v299·v302 예외와 같은 방식 — 지우고도 나머지는 바이트 동일해야 한다). */
function norm306(s) {
  return String(s)
    .replace(/\n?\s*<div class="setting-row" style="background:#FFF7E6;[^>]*>📋 코스 없는[\s\S]*?<\/div>/g, '');
}
/* ★ v309(코스로드68): **보기 글(placeholder)이 업종별로** 일부러 달라졌다 —
   «알림장» 검색 칸(`noticeSearchPh`)과 설정의 도착지 이름 칸이 업종에 맞는 보기를 낸다.
   그 **두 칸의 보기 글만** 옛 글로 되돌려 견준다(v256 보정3·v299·v302·v306 예외와 같은 방식).
   ★ 되돌리는 것은 `placeholder="…"` **한 조각씩**이라, 다른 변화가 생기면 그대로 잡힌다. */
function norm309(s) {
  return String(s)
    .replace(/id="notice-search" placeholder="🔍 [^"]*"/g,
             'id="notice-search" placeholder="🔍 이름 검색 (쉼표로 여러 명: 강하은,문소율)"')
    .replace(/id="dest-name"([^>]*?)placeholder="예\) [^"]*"/g,
             'id="dest-name"$1placeholder="예) 태권도장"')
    .replace(/id="org-name"([^>]*?)placeholder="예\) [^"]*"/g,
             'id="org-name"$1placeholder="예) 우리 태권도장"');
}
/* ★ v319(코스로드73-B): **설정 화면**에 「하원 알림 보내기」 칸이 일부러 더해졌다 —
   **학원·공공만** 나오고 기본 꺼짐이다(물류·택배는 **바이트 그대로**여서 지울 것이 없다).
   그 **한 묶음만** 지우고 견준다(v256 보정3·v299·v302·v306·v309 예외와 같은 방식).
   ★ 지우고도 나머지는 바이트 동일해야 한다 — 그래서 이 예외가 다른 변화를 덮지 않는다. */
function norm319(s) {
  /* ★ v411(91-Q ①): 설정 화면에 「🏢 최종 도착지」 칸 묶음이 일부러 더해졌다(업종 넷) — 그 묶음 하나만 지운다(나머지는 바이트 동일) */
  s = String(s).replace(/\s*<label class="form-label">🏢 최종 도착지[\s\S]*?id="final-lon" value="[^"]*"\/>/g, '');
  /* ★ 95-A(v448): 택배 설정 「배송완료 사진」 칸 묶음(켬/끔 · 안내 한 줄)을 일부러 더했다 — 그 묶음 하나만 지운다 */
  s = s.replace(/<label class="form-label">배송완료 사진<\/label>[\s\S]*?「사진 없이 완료」로 마칠 수 있어요<\/div>/g, '');
  /* ★ 95-E(v451): 도착지 이름·주소 칸 묶음을 일부러 고쳤다(물류·택배 「회사(…) 이름·주소」 · 「아직 주소를 안 넣었어요」 · 옛 처음 좌표는 빈 칸) — 그 묶음 하나만 지운다 */
  s = s.replace(/<label class="form-label">(?:도착지 이름|회사\([^)]*\) 이름)<\/label>[\s\S]*?id="dest-lon" value="[^"]*"\/>/g, '');
  return String(s).replace(
    /<label class="form-label">[^<]*알림 보내기<\/label>[\s\S]*?건당 문자 요금[\s\S]*?<\/div>/g, '');
}
function norm299(s) {
  return norm319(norm309(norm306(norm302(String(s)))))
    .replace(/ data-sido="[^"]*" data-sigungu="[^"]*" oninput="orgAddrTouched\(\)"/g, '')
    .replace(/\n\s*<div style="font-size:11\.5px;color:#667085;line-height:1\.6;margin-bottom:8px;">📍 <b>검색으로 고르면[^<]*<\/b>[^<]*<\/div>/g, '')
    /* ★ v334(코스로드80-D2): 사업자등록번호 칸에 숫자 자판 한 칸(`inputmode="numeric"`)만 일부러 더했다 —
       그 속성 **하나만** 지운다(값은 빈 칸이라 꼴을 입혀도 그대로다 · 나머지는 바이트 동일해야 한다) */
    .replace(/ id="org-bizno" inputmode="numeric"/g, ' id="org-bizno"')
    /* ★ 92-U(v441): 택배 배송현황 맨 아래 「배송 이력은 1년 동안 보관해요…」 한 줄을 일부러 더했다 — 그 줄만 지운다 */
    .replace(/<div id="dlv-keep-note"[^>]*>[^<]*<\/div>/g, '')
    /* ★ 92-V(v442): 택배 설정 「데이터 백업」 아래 「배송 이력은 스케줄 탭 월 엑셀로 받아 두세요」 한 줄 */
    .replace(/<br>배송 이력은 스케줄 탭 월 엑셀로 받아 두세요/g, '')
    /* ★ 92-Q(v435): 설정 「🚨 사고 담당」 칸(이름·전화 · 안내 한 줄)을 일부러 더했다 — 그 묶음 **하나만** 지운다 */
    .replace(/\n\s*<label class="form-label">🚨 사고 담당<\/label>\n\s*<div style="display:flex;gap:6px;">\n\s*<input class="form-input" id="org-accname"[^\n]*\n\s*<input class="form-input" id="org-acctel"[^\n]*\n\s*<\/div>\n\s*<div style="font-size:11\.5px;color:#667085;margin:4px 0 2px;">사고가 났을 때[^<]*<\/div>/g, '');
}

console.log('\n════ 1. 화면 HTML 바이트 비교 (업종 4 × 화면 9) ════');
{
  let same = 0, diff = 0;
  ['academy', 'public', 'logistics', 'delivery'].forEach(biz => {
    const A = run(OLD, biz), B = run(NEW, biz);
    ['renderDashboard', 'renderAdminMembers', 'renderNotice', 'renderExcel', 'renderSchedule',
     'renderSettings', 'renderGuide', 'renderShop', 'renderPrintHtml'].forEach(fn => {
      const call = (R) => {
        if (typeof R.sandbox[fn] !== 'function') return 'NOFN';
        try { return String(R.sandbox[fn]()); } catch (e) { return 'ERR:' + e.message; }
      };
      /* ★ 81-A(v340): 빈 자료가 칸에 「undefined」로 들어가던 것을 고쳤다 — 옛 쪽의 `value="undefined"` 를 빈 값으로,
         아이콘 칸은 기본 🚐 로 맞춰 견준다(그 두 모양만 · 나머지는 바이트 동일해야 한다 — 위 예외들과 같은 방식) */
      const a = call(A).replace(/value="undefined"/g, 'value=""').replace(/id="org-icon-input" value=""/g, 'id="org-icon-input" value="🚐"').replace(/위도: undefined \/ 경도: undefined/g, '위도:  / 경도: ').replace(/<label class="form-label">(?:도착지 이름|회사\([^)]*\) 이름)<\/label>[\s\S]*?id="dest-lon" value="[^"]*"\/>/g, ''), b = norm299(call(B)).replace(/ class="tb(?: tb-x)?"/g, '');
      /* ★ v474(101-A · 01-01-1): 새 판 쪽 수정·삭제·✕ 단추에 붙은 손끝 크기 표시 ` class="tb"`(와 `tb tb-x`)만 지우고 견준다
         — 기준은 v253 그대로 · 다른 글자가 하나라도 다르면 전처럼 실패한다 */
      /* v256 보정3: 설정 화면의 회색 글자 한 곳(--gray-300 → --gray-400)만 달라진다 — 그 색은 빼고 견준다 */
      if (a === b || a.split('var(--gray-300)').join('var(--gray-400)') === b) same++;
      else {
        diff++;
        console.log('  ✘ ' + biz + ' / ' + fn + ' 길이 ' + a.length + ' → ' + b.length);
        for (let i = 0; i < Math.max(a.length, b.length); i++) {
          if (a[i] !== b[i]) { console.log('      첫 차이 ' + i + ': …' + a.slice(i - 40, i + 60) + '  ≠  …' + b.slice(i - 40, i + 60)); break; }
        }
      }
    });
  });
  ck('바이트 다른 칸', diff, 0);
  console.log('      ' + same + '칸 비교 (모두 같음)');
}

console.log('\n════ 2. 값을 돌려주는 함수 — 반환값 바이트 동일 ════');
{
  const A = run(OLD, 'academy'), B = run(NEW, 'academy');
  [['phoneDigits(82)', "phoneDigits('+82 10-1111-2222')"],
   ['phoneLoginId', "phoneLoginId('010-1111-2222')"],
   ['looksLikePhoneId(번호)', "looksLikePhoneId('010-1111-2222')"],
   ['looksLikePhoneId(메일)', "looksLikePhoneId('a@b.com')"],
   ['fullLoc', 'fullLoc(members[0])'],
   ['loadRideState', 'JSON.stringify(loadRideState())'],
   ['applyRideState', 'JSON.stringify((members||[]).map(function(m){return [m.id,m.on,m.offOn];}))'],
   ['escapeMasterHtml', 'escapeMasterHtml(String.fromCharCode(60)+"a b"+String.fromCharCode(34)+"c"+String.fromCharCode(39))'],
   ['escapeNoticeHtml', 'escapeNoticeHtml("x"+String.fromCharCode(38)+"y")'],
   ['jsArg', 'jsArg("a"+String.fromCharCode(34)+"b")'],
   ['buildPayslipData 키', 'Object.keys(buildPayslipData("2026-10","s1","2026-11-10")||{}).sort().join(",")'],
   ['SHARE_DAYS', 'SHARE_DAYS'], ['PAYSLIP_SHARE_DAYS', 'PAYSLIP_SHARE_DAYS'],
   ['SIGNUP_EXPIRE_DAYS', 'SIGNUP_EXPIRE_DAYS'],
   ['getFbOrgId', 'String(getFbOrgId())'],
   ['orgIdFromUrlOrDefault', 'String(orgIdFromUrlOrDefault())'],
   ['keepLoginKey', 'String(keepLoginKey())'],
   ['isDemoMode', 'String(isDemoMode())'],
   ['isAccountApproved', 'String(isAccountApproved())'],
   /* v263: 이용 기간 판정이 바뀌어 돌려주는 칸이 늘었다(trialing·untilStr·trialEndStr).
      이 표의 뜻은 「보정3 이 이 값을 안 건드렸나」이므로 **공통 칸 셋**만 견준다. */
   ['getTrialStatus(공통 칸)', '(function(){var s=getTrialStatus();return JSON.stringify([s.blocked,s.banner,s.daysLeft]);})()'],
   /* v255: 리스너에 driverPay 가 늘고 기사 모드 걸러내기가 붙었다 → 목록은 c_reg255 에서 본다 */
  ].forEach(([name, ex]) => {
    let a, b;
    try { a = String(A.ev(ex)); } catch (e) { a = 'ERR:' + e.message; }
    try { b = String(B.ev(ex)); } catch (e) { b = 'ERR:' + e.message; }
    ck(name, b, a);
  });
}

console.log('\n════ 3. 함수 목록 — 새로 생긴 것만 늘었나 ════');
{
  const A = run(OLD, 'academy'), B = run(NEW, 'academy');
  const fnsOf = (R) => Object.keys(R.sandbox).filter(k => typeof R.sandbox[k] === 'function').sort();
  const a = fnsOf(A), b = fnsOf(B);
  const added = b.filter(x => a.indexOf(x) < 0).sort();
  const gone  = a.filter(x => b.indexOf(x) < 0);
  const V255_GONE = ['driverAcctCreate','driverAcctHtml','driverAcctLoad','driverAcctOf',
                     'driverAcctRefresh','driverAcctRemoveAsk','driverAcctResetAsk'];
  /* v260: 개통 대장 죽은 함수 다섯(addMasterCompany·copyMasterUrl·deleteMasterCompany
     ·loadMasterCompanies·saveMasterCompanies)을 지웠다 — 부르는 곳 0 을 먼저 확인했다.
     이번 회차 표는 q_app260.js. 그 다섯은 아래 목록에서 뺀 뒤 견준다. */
  const V260_GONE = ['addMasterCompany', 'copyMasterUrl', 'deleteMasterCompany', 'loadMasterCompanies', 'saveMasterCompanies'];
  /* v261(코스로드27 가입 개편): 가입을 서버(api/signup.js)로 옮기면서
     화면의 옛 가입 함수 열 개를 지웠다 — 부르는 곳 0 을 먼저 확인했다.
     이번 회차 표는 t_app261.js. 그 열 개는 아래 목록에서 뺀 뒤 견준다. */
  const V261_GONE = ['suCreateAccount','suSaveUserDoc','doSignupEmail','doSignupPhone',
                     'suSetMethod','suSyncContact','suCheckCommon',
                     'notifyMasterSignup','notifyApplicantAccount','sendSignupSms'];
  const V263_GONE = ['setUserApproval'];   /* v263: 승인을 서버로 옮기며 지움 */
  /* v269: 안 쓰는 savePdfInvoice 를 지웠다(부르는 곳 0 확인 — 그 회차 표는 run269) ·
     v270: 안 쓰는 「미납 알림 미리보기」 창을 지우며 sendUnpaidSMS 도 지웠다(9296953).
     ★ 이 묶음은 **지운 함수 목록을 앞으로 이어 적는** 꼴이다 — 뒤 회차가 함수를 지우면
       여기에 한 줄 더한다(안 더하면 v254 기록이 거짓 실패가 된다). v275 에서 두 개를 더했다. */
  const V269_GONE = ['savePdfInvoice'];
  const V270_GONE = ['sendUnpaidSMS'];
  /* ★★ v325(79-B): 「📍 공유」를 **출발 알림 보내기**로 바꾸며 둘을 지웠다(78-B·79-A 6절) —
     `copyShareText`(복사)·`sendSMS`(첫 «학부모» 한 명에게만 보냈다). 둘 다 글에
     **아이 전원의 이름과 집 주소**가 들어 있어 받는 분이 남의 주소를 보게 됐다. */
  const V325_GONE = ['copyShareText', 'sendSMS'];
  ck('없어진 함수는 v255·v260·v261·v263·v269·v270·v325 이 지운 것뿐',
    gone.filter(x => V255_GONE.indexOf(x) < 0 && V260_GONE.indexOf(x) < 0 && V261_GONE.indexOf(x) < 0
                  && V263_GONE.indexOf(x) < 0 && V269_GONE.indexOf(x) < 0 && V270_GONE.indexOf(x) < 0
                  && V325_GONE.indexOf(x) < 0)
        .join(',') || '없음', '없음');
  /* ★ 대조 — 목록만 늘린 것이 아니라 **정말** 없어졌나 */
  ck('  v325 가 지운 둘이 정말 없다',
    V325_GONE.filter(x => gone.indexOf(x) >= 0).join(','), 'copyShareText,sendSMS');
  console.log('      없어진 함수: ' + (gone.join(',') || '없음'));
  console.log('      새 함수: ' + (added.join(',') || '없음') + ' (v254 는 0개 · v255 가 늘렸다)');
  ck('v252 의 pwr*·mcp* 는 그대로 있나',
    ['openPwResetSheet', 'pwrSendCode', 'pwrDoReset', 'pwrMailPath', 'masterChangePhoneAsk',
     'mcpSendCode', 'mcpDoChange', 'mcpApi'].every(f => b.indexOf(f) >= 0), true);
  ck('logout·sendPwReset 도 그대로', b.indexOf('logout') >= 0 && b.indexOf('sendPwReset') >= 0, true);
}

console.log('\n════ 4. 문답표 — 변경 없음 (지시문 ■6) ════');
{
  const qa = require('./qa252.js');
  const a = qa.read(OLD), b = qa.read(NEW);
  console.log('      문답 수: ' + a.length + ' → ' + b.length + ' (v255 기사 로그인 문답)');
  ck('문답이 줄지 않았다', b.length >= a.length, true);
  ck('_test 를 안내하는 문답 0개',
    b.filter(q => /_test|테스트 공간|테스트 기관/.test(q.t + q.a + q.keys.join(','))).length, 0);
}

console.log('\n════ 5. 버전·파일 ════');
{
  console.log('      지금 버전: ' + JSON.parse(fs.readFileSync('' + COS_ROOT + '/version.json', 'utf8')).version
    + ' (이 회차는 254 여셌다)');
  ck('둘이 같은가', JSON.parse(fs.readFileSync('' + COS_ROOT + '/version.json', 'utf8')).version
     === Number(/const APP_VERSION = (\d+);/.exec(NEW)[1]), true);
  /* ★ v261 에서 못 박음 — 작업트리와 견주면 **뒤 회차가 고친 파일까지** 섞여 들어와
     「이 회차는 X 를 안 건드렸다」가 거짓으로 깨진다(v261 이 api/otp.js·규칙을 고쳤다).
     그래서 BASE ↔ **이 회차의 커밋** 으로 범위를 못 박는다. */
  const ROUND = '2eadaaa';     // v254 커밋
  const stat = cp.execSync('git -C ' + COS_ROOT + ' diff --numstat ' + BASE + ' ' + ROUND).toString().trim().split('\n');
  console.log('      바뀐 파일:');
  stat.forEach(l => { const p = l.split('\t'); console.log('        ' + p[2].padEnd(22) + '+' + p[0] + ' / −' + p[1]); });
  /* v254 는 api/admin-account.js 를 **일부러** 바꾼다 (지시문 ②) */
  console.log('      바뀐 파일 수: ' + stat.length + ' (이 회차는 5여셌다 — v255 가 driver-auth.js 를 더했다)');
  ck('v254 가 바꾼 다섯 파일이 모두 들어 있다',
    ['CLAUDE.md','api/admin-account.js','firestore.rules','index.html','version.json']
      .every(f => stat.some(l => l.split('\t')[2] === f)), true);
  /* v256 보정3 이 s.html 에 한국어 줄바꿈 두 줄을 넣었다 (사장님 원칙) →
     이 회차가 **자신은** 안 건드렸는지로 본다 */
  ck('이 회차는 s.html 을 안 건드렸다',
    cp.execSync('git -C ' + COS_ROOT + ' diff --name-only ' + BASE + ' 05a0f30').toString()
      .split(String.fromCharCode(10)).every(n => n.indexOf('s.html') < 0), true);
  ck('★ api/otp.js 는 안 건드렸나', stat.every(l => l.indexOf('api/otp.js') < 0), true);
  ck('package.json 은 안 건드렸나', stat.every(l => l.indexOf('package.json') < 0), true);
}

console.log('\n' + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass + '건'
                          : '✔ ' + pass + '/' + pass + ' 전부 통과'));
