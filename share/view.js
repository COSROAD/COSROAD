// 코스로드 공유 화면 — 그리는 글 **한 벌** (v320 · 코스로드75)
//
// ★★ 입구 넷(`s.html`·`notice.html`·`invoice.html`·`payslip.html`)이 **이 파일 하나**를 쓴다.
//   전에는 `s.html` 안에 박혀 있었다. 종류별 입구를 만들면서 **복사하지 않고** 밖으로 뺐다
//   (교훈 ㉒ · 복사해 두면 한쪽만 고쳐져 화면·셈이 갈린다).
// ★ 글은 `s.html` 에 있던 것을 **그대로** 옮긴 것이다 — 한 글자도 안 바꿨다.
// ★ 토큰은 `location.hash` 에서 읽는다 — **프래그먼트는 서버로 가지 않는다**(접근 기록·리퍼러에
//   토큰이 안 남는다). 입구 주소가 `/notice`·`/invoice`·`/payslip` 로 갈려도 그 성질은 같다.
// ★ 이 파일은 **`type="module"`** 로 불린다(안에서 Firebase 를 `import` 한다).
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
// Firebase Auth 는 **불러오지 않는다.** 아래 load() 의 설명 참고 —
// 공유 열람에 인증이 필요 없고, Auth 를 초기화하면 Firestore 가 그 상태를 기다리다 멈춘다.

// 앱과 같은 Firebase 웹 설정 (웹 설정값은 비밀이 아니다 — 실제 방어선은 보안 규칙이다)
const firebaseConfig = {
  apiKey: "AIzaSyBTpvJtKQvfpmyyJS6rteCJDgsphvMyCgI",
  authDomain: "cosroad-9a49c.firebaseapp.com",
  projectId: "cosroad-9a49c",
  storageBucket: "cosroad-9a49c.firebasestorage.app",
  messagingSenderId: "491198626337",
  appId: "1:491198626337:web:48b1e2cbd833abfd590160"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const root = document.getElementById('root');
/* HTML escape — **따옴표까지** 바꾼다 (v247 보안).
   v246까지는 & < > 만 바꿨다. 그러면 속성 자리(src="…")에 들어간 값이
   따옴표 하나로 속성을 닫고 onerror= 같은 것을 끼워 넣을 수 있다(XSS).
   s.html 은 앱(index.html)과 같은 cosroad.com 이라 앱의 localStorage·로그인 정보까지 위험해진다.
   shares 문서는 로그인한 누구나 만들 수 있으므로(규칙이 ownerUid 만 본다)
   **문서 값은 전부 남이 쓴 글로 보고** 다룬다.
   & 를 먼저 바꾸는 순서는 그대로 — 나중에 바꾸면 &amp;quot; 처럼 두 번 escape 된다. */
function esc(s){
  return String(s==null?'':s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function won(n){ return (Number(n)||0).toLocaleString(); }
function show(title, lines){
  root.innerHTML = '<div class="msg"><h2>'+esc(title)+'</h2>'
    + (lines||[]).map(function(l){ return '<p>'+esc(l)+'</p>'; }).join('') + '</div>';
}

// 토큰은 '#' 뒤에서만 읽는다
const token = (location.hash || '').replace(/^#/, '').trim();
// 우리가 만드는 토큰은 base64url 22자 이상 — 형식이 아니면 조회 자체를 하지 않는다
const TOKEN_OK = /^[A-Za-z0-9_-]{22,128}$/;

// 만료일 'YYYY-MM-DD' (Firestore Timestamp → 기기 날짜). 못 읽으면 빈 문자열.
function expStr(d){
  try{
    const ed = d.expiresAt && d.expiresAt.toDate ? d.expiresAt.toDate() : null;
    if(ed) return ed.getFullYear()+'-'+String(ed.getMonth()+1).padStart(2,'0')+'-'+String(ed.getDate()).padStart(2,'0');
  }catch(e){}
  return '';
}
function barHtml(){
  return '<div class="bar"><button class="sub" onclick="window.print()">🖨 인쇄 / PDF 저장</button></div>';
}
function noteHtml(exp){
  return exp ? '<div class="note">이 링크는 '+esc(exp)+'까지 볼 수 있어요.</div>' : '';
}

/* ══════════ 알림장 (kind:'notice', v246) ══════════
   담긴 값: 기관명 · 작성일 · 본문 · 사진 주소. 받는 대상 이름·연락처는 애초에 담기지 않는다. */
function renderNotice(d){
  const org = String((d.org && d.org.name) || '');
  const date = String(d.date || '');
  const imgs = Array.isArray(d.images) ? d.images : [];
  /* v309(코스로드68): 제목·머리글을 **업종 용어**로 — 발급할 때 `org.label` 에 담아 보낸다
     (물류는 「공지」). 그 칸이 없는 **옛 링크**는 종전 글자 「알림장」으로 떨어진다. */
  const label = String((d.org && d.org.label) || '알림장');
  try{ if(org) document.title = org + ' ' + label + (date ? '_'+date : ''); }catch(e){}

  let pics = '';
  imgs.forEach(function(u){
    const s = String(u||'');
    /* 우리 Firebase Storage 가 준 주소만 그린다 (v247 보안).
       앱의 getDownloadURL(SDK 10.12.0)은 반드시
         https://firebasestorage.googleapis.com/v0/b/<버킷>/o/<경로>?alt=media&token=…
       형태를 돌려준다(SDK 안의 _host="firebasestorage.googleapis.com" · makeUrl 실측 확인).
       v246의 `^https://` 검사는 아무 https 주소나 통과시켰다 — 남이 만든 문서로
       외부 주소를 심을 수 있었다. 여기서 호스트를 못 박고, esc 가 따옴표까지 막는다. */
    if(s.indexOf('https://firebasestorage.googleapis.com/') !== 0) return;
    pics += '<img class="nt-img" src="'+esc(s)+'" onclick="window.open(this.src,\'_blank\')" alt="첨부 사진"/>';
  });

  root.innerHTML = barHtml()
    + '<div class="doc">'
      + '<h1>'+esc(label)+'</h1>'
      + '<div class="org">'+esc(org)+(date ? '　|　'+esc(date) : '')+'</div>'
      + '<div class="nt-body">'+esc(d.content||'')+'</div>'
      + pics
      + (pics ? '<div class="small">사진을 누르면 원본이 새 창으로 열려요.</div>' : '')
    + '</div>'
    + noteHtml(expStr(d));
}

/* ══════════ 급여명세서 (kind:'payslip', v246) ══════════
   항목 순서는 임금명세서 양식에 맞춘다 —
   기관명 / 성명(구분) / 대상 기간 / 지급일 / 지급 내역+식대 / 지급 합계 /
   공제 내역+합계 / 실지급액 / 근로 정보 / 안내. */
function renderPayslip(d){
  const org  = String((d.org && d.org.name) || '');
  const w    = d.worker || {};
  const ym   = String(d.ym || '');
  const y    = ym.slice(0,4), m = Number(ym.slice(5,7));
  const last = (y && m) ? new Date(Number(y), m, 0).getDate() : 0;
  const period = (y && m) ? (ym+'-01 ~ '+ym+'-'+String(last).padStart(2,'0')) : '';
  const lines  = Array.isArray(d.lines) ? d.lines : [];
  const deds   = Array.isArray(d.deductions) ? d.deductions : [];
  try{ if(w.name && ym) document.title = '급여명세서_'+String(w.name).replace(/[\\/:*?"<>|]/g,' ').trim()+'_'+ym; }catch(e){}

  let pay = '';
  lines.forEach(function(l){
    const h = Number(l.hours)||0, r = Number(l.rate)||0;
    pay += '<tr><td>'+esc(l.label)+'</td>'
         + '<td class="rgt">'+(h?h:'')+(h&&r?' × '+won(r)+'원':'')+'</td>'
         + '<td class="rgt">'+won(l.amount)+'</td></tr>';
  });
  if(Number(d.meal)||0){
    pay += '<tr><td>식대</td><td class="rgt">—</td><td class="rgt">'+won(d.meal)+'</td></tr>';
  }
  if(!pay) pay = '<tr><td colspan="3" style="text-align:center;color:#98A2B3;">지급 내역이 없어요</td></tr>';

  let ded = '';
  deds.forEach(function(x){
    ded += '<tr><td>'+esc(x.label)+'</td><td class="rgt">'+won(x.amount)+'</td></tr>';
  });
  if(!ded) ded = '<tr><td colspan="2" style="text-align:center;color:#98A2B3;">공제 내역이 없어요</td></tr>';

  /* 지급 합계 = 항목 합계(d.total) + 식대. 실지급액(d.net)은 앱이 계산한 값을 그대로 쓴다. */
  const payTotal = (Number(d.total)||0) + (Number(d.meal)||0);
  /* 4대보험은 공제가 네 줄로 온다 — 그때만 참고 계산 안내를 붙인다 */
  const isIns4 = deds.length > 1;

  root.innerHTML = barHtml()
    + '<div class="doc">'
      + '<h1>임금명세서</h1>'
      + '<div class="org">'+esc(org)+'</div>'
      + '<div class="meta">'
        + '<div>성명 : <b>'+esc(w.name||'')+'</b>'+(w.role?' ('+esc(w.role)+')':'')+'</div>'
        + '<div>대상 기간 : <b>'+esc(period)+'</b></div>'
        + '<div>지급일 : <b>'+esc(d.payDate||'')+'</b></div>'
      + '</div>'
      + '<div class="ps-sec">지급 내역</div>'
      + '<table class="ps-tbl"><thead><tr><th>항목</th><th>계산 방법 (시간 × 시급)</th><th>금액</th></tr></thead>'
      + '<tbody>'+pay+'</tbody>'
      + '<tfoot><tr class="sum"><td colspan="2" class="rgt">지급 합계</td><td class="rgt">'+won(payTotal)+'</td></tr></tfoot></table>'
      + '<div class="ps-sec">공제 내역</div>'
      + '<table class="ps-tbl"><thead><tr><th>항목</th><th>금액</th></tr></thead>'
      + '<tbody>'+ded+'</tbody>'
      + '<tfoot><tr class="sum"><td class="rgt">공제 합계</td><td class="rgt">'+won(d.dedTotal)+'</td></tr></tfoot></table>'
      + '<div class="ps-net"><span>실지급액</span><b>'+won(d.net)+' 원</b></div>'
      + '<div class="ps-sec">근로 정보</div>'
      + '<div class="meta" style="border-top:none;padding-top:0;">'
        + '<div>출근일수 : <b>'+esc(d.workDays==null?'':d.workDays)+'일</b></div>'
        + '<div>총 근로시간 (출퇴근 기록 기준) : <b>'+esc(d.totalHours==null?'':d.totalHours)+'시간</b></div>'
      + '</div>'
      + (isIns4 ? '<div class="small">4대보험은 요율 기준 참고 계산이에요 — 실제 고지액과 다를 수 있어요.</div>' : '')
    + '</div>'
    + noteHtml(expStr(d));
}

function render(d){
  const rows = Array.isArray(d.rows) ? d.rows : [];
  const t = d.totals || {};
  const nb = d.net || {};
  let body = '';
  rows.forEach(function(r){
    const its = Array.isArray(r.items) ? r.items : [];
    body += '<tbody>';
    if(its.length >= 2){
      const span = its.length + 1;
      its.forEach(function(it, ii){
        body += '<tr>'
          + (ii===0 ? '<td class="ctr" rowspan="'+span+'">'+esc(r.date)+'</td><td class="ctr" rowspan="'+span+'">'+esc(r.kind)+'</td>' : '')
          + '<td class="item">'+esc(it.label)+'</td>'
          + '<td class="rgt">'+won(it.supply)+'</td>'
          + '<td class="rgt">'+won(it.vat)+'</td>'
          + '<td class="rgt">'+won((Number(it.supply)||0)+(Number(it.vat)||0))+'</td>'
          + '<td></td><td></td></tr>';
      });
      body += '<tr class="subt"><td class="rgt">소계</td>'
        + '<td class="rgt">'+won(r.supply)+'</td><td class="rgt">'+won(r.vat)+'</td>'
        + '<td class="rgt">'+won(r.grand)+'</td><td class="rgt">'+won(r.paid)+'</td>'
        + '<td class="rgt">'+won(r.unpaid)+'</td></tr>';
    } else {
      body += '<tr><td class="ctr">'+esc(r.date)+'</td><td class="ctr">'+esc(r.kind)+'</td>'
        + '<td class="item">'+esc(its.length ? its[0].label : '')+'</td>'
        + '<td class="rgt">'+won(r.supply)+'</td><td class="rgt">'+won(r.vat)+'</td>'
        + '<td class="rgt">'+won(r.grand)+'</td><td class="rgt">'+won(r.paid)+'</td>'
        + '<td class="rgt">'+won(r.unpaid)+'</td></tr>';
    }
    body += '</tbody>';
  });

  const period = (d.period && (esc(d.period.start)+' ~ '+esc(d.period.end))) || '';

  // 받는 분이 인쇄→PDF 저장할 때의 기본 파일명 = 이 title → 앱과 같은 「거래처명_기간」.
  // 스냅샷에 이미 있는 값(client.name · period)만 쓴다. 다른 정보는 넣지 않는다.
  try{
    const cn = String((d.client && d.client.name) || '').replace(/[\\/:*?"<>|]/g,' ').replace(/\s+/g,' ').trim();
    const ps = d.period && d.period.start, pe = d.period && d.period.end;
    if(cn && ps && pe) document.title = cn + '_' + ps + '~' + pe;
  }catch(e){}

  let exp = '';
  try{
    const ed = d.expiresAt && d.expiresAt.toDate ? d.expiresAt.toDate() : null;
    if(ed) exp = ed.getFullYear()+'-'+String(ed.getMonth()+1).padStart(2,'0')+'-'+String(ed.getDate()).padStart(2,'0');
  }catch(e){}

  root.innerHTML =
    '<div class="bar">'
      + '<button class="sub" onclick="window.print()">🖨 인쇄 / PDF 저장</button>'
    + '</div>'
    + '<div class="inv-sheet">'
      + '<div class="inv-head"><div class="inv-title">거래내역 명세</div>'
      + '<div class="inv-sub">'+esc((d.client&&d.client.name)||'')+' · '+period+'</div></div>'
      + '<div class="inv-date">공급자 : '+esc((d.org&&d.org.name)||'')+'　|　거래처 : '+esc((d.client&&d.client.name)||'')+'　|　건수 : '+esc(d.count||rows.length)+'건</div>'
      + '<table class="range-tbl"><colgroup><col class="rc-date"><col class="rc-kind"><col class="rc-item">'
      + '<col class="rc-num"><col class="rc-num"><col class="rc-num"><col class="rc-num"><col class="rc-num"></colgroup>'
      + '<thead><tr><th>거래일자</th><th>구분</th><th>품목</th><th>공급가액</th><th>세액</th><th>합계</th><th>수금/결제</th><th>미수/미결</th></tr></thead>'
      + body
      + '<tfoot><tr><td colspan="3" class="rgt">합 계</td>'
      + '<td class="rgt">'+won(t.supply)+'</td><td class="rgt">'+won(t.vat)+'</td>'
      + '<td class="rgt">'+won(t.grand)+'</td><td class="rgt">'+won(t.paid)+'</td>'
      + '<td class="rgt">'+won(nb.net)+'</td></tr></tfoot>'
      + '</table>'
      + '<div class="inv-foot"><div>기간 내 거래를 모두 표시합니다.</div>'
      + '<div class="inv-net">'
        + '<div>매출 미수 : '+won(nb.sale)+' 원</div>'
        + '<div>매입 미지급 : '+won(nb.purchase)+' 원</div>'
        + '<div class="inv-grand">순 미수 : '+won(nb.net)+' 원</div>'
      + '</div></div>'
    + '</div>'
    + (exp ? '<div class="note">이 링크는 '+esc(exp)+'까지 볼 수 있어요.</div>' : '');
}

async function load(){
  if(!token){
    show('주소가 올바르지 않아요', ['링크를 다시 확인해 주세요.']);
    return;
  }
  if(!TOKEN_OK.test(token)){
    show('링크가 올바르지 않아요', ['주소가 잘렸는지 확인해 주세요.']);
    return;
  }
  /* 로그인하지 않고 바로 읽는다. 보안 규칙의 공유 열람 조건이
       allow get: if resource.data.expiresAt > request.time
     이라 **인증이 필요 없다.**
     예전에는 signInAnonymously 를 먼저 했는데 화면이 "불러오는 중…" 에서 멈췄다.
     원인은 로그인 자체가 아니라 **같은 Firebase 앱에 Auth 를 초기화한 것**이다 —
     Auth 가 붙어 있으면 Firestore 가 인증 상태가 정해질 때까지 요청을 미룬다.
     그래서 로그인을 백그라운드로 돌려도 소용이 없고, Auth 를 아예 안 부르는 것이 답이다.
     (실측: Auth 초기화 O → 멈춤 / Auth 초기화 X → 정상 렌더) */
  try{
    const snap = await getDoc(doc(db, 'shares', token));
    if(!snap.exists()){
      // 만료된 문서도 규칙에서 막히므로 여기로 떨어질 수 있다 — 어느 쪽인지 알려주지 않는다
      show('링크가 만료되었거나 주소가 올바르지 않아요', ['보낸 분께 새 링크를 받아 주세요.']);
      return;
    }
    /* 문서의 kind 로 화면을 가른다 (v246).
       kind 가 없거나 'oneInvoice'·'clientRange'(지금까지 만든 문서들)이면
       **종전 render() 그대로** — 이미 보낸 링크가 그대로 열려야 한다. */
    const d = snap.data();
    const kind = String((d && d.kind) || '');
    if(kind === 'notice')       renderNotice(d);
    else if(kind === 'payslip') renderPayslip(d);
    else                        render(d);
  }catch(e){
    // permission-denied = 만료 또는 없는 토큰. 구분해 알려주면 토큰 확인 수단이 되므로 합쳐서 안내한다.
    show('링크가 만료되었거나 주소가 올바르지 않아요', ['보낸 분께 새 링크를 받아 주세요.']);
  }
}
/* ══════════ 실시간 위치 (`track.html` · 77-C · **꺼진 채**) ══════════
   ★ 이 화면은 Firestore 를 **안 읽는다** — 서버 창구 `api/live` 의 `view` 만 부른다(그 아이 몫만 · 77-B0 B-2).
   ★ 토큰은 `?t=` 로 오고 **읽자마자 주소에서 지운다**(`replaceState`) · 서버에는 **POST 본문**으로만.
   ★ 보이는 것은 B-2 칸 + `driverTel` 뿐이다 — 다른 아이·다른 지점·명단 0(서버가 애초에 안 준다).
   ★ 15초마다 다시 묻는다 · **화면이 가려지면 멈추고** 다시 보이면 곧바로 묻는다 ·
     `done`·`ended`·`expired`(또는 서버가 꺼짐 `off`)를 받으면 **스스로 멈춘다**.
   ★★ 77-C2: 지도 = **카카오**(사장님 12-02 00:25) — 키는 앱 `index.html` 의 `KAKAO_JS_KEY` 와 **같은 값 한 벌**
     (공개용 JavaScript 키 · 도메인 셋 제한 · 절대규칙 1 의 예외 — CLAUDE.md · 묶음이 두 값이 같은지 맞댄다).
     지도 SDK 는 **이 화면에서만** 부른다(공유 화면 넷은 0) · 못 띄우면 **글로만**(지점·도착 예정·전화).
     지도는 **한 번만** 만든다 — 15초마다 **차량 점만 옮긴다**(다시 만들기 0) · 보이는 것은 차량 점(live 때만) + 그 지점 하나. */
const TRACK_API = 'https://cosroad.vercel.app/api/live';
/* ★ 77-G2(사장님 12-04): 차가 보일 때(live) **5초**마다 묻는다 · 아직 안 보이거나 잠시 멈춤이면 15초 · 화면이 가려지면 멈춘다 */
const TRACK_EVERY = 15000;
const TRACK_LIVE_EVERY = 5000;
const SNAP_M = 500;                                        /* 두 점이 500m 넘게 떨어지면 미끄러지지 않고 바로 옮긴다 */
const KAKAO_MAP_KEY = '94961729e3fc7ed924bd6e41f03b2ee8';   /* = index.html KAKAO_JS_KEY (같은 값 한 벌) */
const TRACK_TOKEN_OK = /^[A-Za-z0-9_-]{22}$/;
/* ★★ 77-C2: 업종·다리별 낱말 — 응답의 `biz`(academy·public·logistics·delivery) + `leg`(pick·drop·depart) 로 고른다.
   학원 등원 「픽업」 · 하원 「귀가」 · 공공 「픽업」·「귀가」 · 물류 「납품」 · 택배 「배송」(사장님 12-02 00:25 ·
   학원 하원은 01:26 에 「하차」→「귀가」 — 위치 판 템플릿 UO_4332 「귀가 알림」과 같게 · 완료 글·지점 글은 그대로).
   `biz` 가 없는 옛 토큰(77-C 발급분)은 다리 낱말(`LEG_WORD`)로 떨어진다. */
const BIZ_WORD = {
  'academy:pick':     { head: '픽업 차량', what: '픽업', place: '타는 곳',   done: '',                  sfx: ' 님' },
  'academy:drop':     { head: '귀가 차량', what: '귀가', place: '내리는 곳', done: '안전하게 내렸어요', sfx: ' 님' },
  'public:pick':      { head: '픽업 차량', what: '픽업', place: '타는 곳',   done: '',                  sfx: ' 님' },
  'public:drop':      { head: '귀가 차량', what: '귀가', place: '내리는 곳', done: '안전하게 내리셨어요', sfx: ' 님' },
  'logistics:depart': { head: '납품 차량', what: '납품', place: '거래처',    done: '납품을 마쳤어요',   sfx: '' },
  'delivery:depart':  { head: '배송 차량', what: '배송', place: '받는 곳',   done: '배송을 마쳤어요',   sfx: ' 님' }
};
const LEG_WORD = {
  pick:   { head: '픽업 차량', what: '픽업', place: '타는 곳', done: '', sfx: ' 님' },
  drop:   { head: '귀가 차량', what: '귀가', place: '내리는 곳', done: '안전하게 내렸어요', sfx: ' 님' },   /* 옛 토큰 하원 — 학원·공공 둘 다 「귀가」 */
  depart: { head: '납품·배송 차량', what: '도착', place: '받는 곳', done: '납품·배송을 마쳤어요', sfx: ' 님' }
};
/* ★★ 77-G3(사장님 12-06 21:36 · 클로드 권고 「옆면 그늘을 몸통에 붙여 다듬기」): 차 표시 = **업종별 3D 아이콘** —
   학원 노란 통학버스 · 공공 흰 승합(초록 테두리) · 물류 파란 화물트럭 · 택배 주황 탑차(직접 그린 SVG · 위쪽 = 진행 방향 · 그늘은 몸통 안 + 바닥 그림자) ·
   지도 위 차(진행 방향으로 그대로 돌린다 · 미끄러짐 77-G2 그대로) · 글 줄 「마지막 위치」·「아직 안 보냄」의 작은 그림 · **업종을 모르면 🚐**(옛 토큰). */
const CAR_SVG = {
  academy: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 96 96\" width=\"96\" height=\"96\"><defs><linearGradient id=\"at\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#FFE37A\"/><stop offset=\".45\" stop-color=\"#FFC21A\"/><stop offset=\".82\" stop-color=\"#FFC21A\"/><stop offset=\"1\" stop-color=\"#C98F00\"/></linearGradient><linearGradient id=\"ar\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\".78\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".22\"/></linearGradient><linearGradient id=\"ag\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#d8ecff\"/><stop offset=\".6\" stop-color=\"#5d8fc8\"/><stop offset=\"1\" stop-color=\"#2c4f7c\"/></linearGradient><radialGradient id=\"ah\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\".34\"/><stop offset=\".7\" stop-color=\"#000\" stop-opacity=\".12\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\"0\"/></radialGradient></defs><ellipse cx=\"50\" cy=\"52\" rx=\"22\" ry=\"39\" fill=\"url(#ah)\"/><rect x=\"31\" y=\"24.1\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#1d2129\"/><rect x=\"60\" y=\"24.1\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#15181e\"/><rect x=\"31\" y=\"64.22\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#1d2129\"/><rect x=\"60\" y=\"64.22\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#15181e\"/><rect x=\"33\" y=\"16\" width=\"30\" height=\"68\" rx=\"9\" fill=\"url(#at)\" stroke=\"#9A6E00\" stroke-width=\"1\"/><path d=\"M37,22 Q48,17.5 59,22 L58,26.880000000000003 L38,26.880000000000003 Z\" fill=\"url(#ag)\"/><rect x=\"34.8\" y=\"32.32\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#3a5f8f\" fill-opacity=\".85\"/><rect x=\"58.2\" y=\"32.32\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#2c4f7c\" fill-opacity=\".9\"/><rect x=\"34.8\" y=\"41.296\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#3a5f8f\" fill-opacity=\".85\"/><rect x=\"58.2\" y=\"41.296\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#2c4f7c\" fill-opacity=\".9\"/><rect x=\"34.8\" y=\"50.272000000000006\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#3a5f8f\" fill-opacity=\".85\"/><rect x=\"58.2\" y=\"50.272000000000006\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#2c4f7c\" fill-opacity=\".9\"/><rect x=\"34.8\" y=\"59.248000000000005\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#3a5f8f\" fill-opacity=\".85\"/><rect x=\"58.2\" y=\"59.248000000000005\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#2c4f7c\" fill-opacity=\".9\"/><rect x=\"34.8\" y=\"68.224\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#3a5f8f\" fill-opacity=\".85\"/><rect x=\"58.2\" y=\"68.224\" width=\"3\" height=\"6.976000000000001\" rx=\"1\" fill=\"#2c4f7c\" fill-opacity=\".9\"/><rect x=\"39\" y=\"30.96\" width=\"18\" height=\"46.239999999999995\" rx=\"5\" fill=\"#FFD23F\" stroke=\"#C98F00\" stroke-opacity=\".35\" stroke-width=\"1\"/><rect x=\"33.5\" y=\"58.16\" width=\"29\" height=\"4\" fill=\"#2B2B2B\"/><rect x=\"42\" y=\"33.68\" width=\"12\" height=\"4\" rx=\"2\" fill=\"#FF6B3D\" stroke=\"#7a4b00\" stroke-opacity=\".5\"/><rect x=\"33\" y=\"16\" width=\"30\" height=\"68\" rx=\"9\" fill=\"url(#ar)\"/><rect x=\"41\" y=\"33.68\" width=\"5.3999999999999995\" height=\"38.080000000000005\" rx=\"3\" fill=\"#fff\" fill-opacity=\".26\"/><circle cx=\"38\" cy=\"18.6\" r=\"2\" fill=\"#fff8c4\" stroke=\"#b8a200\" stroke-width=\".6\"/><circle cx=\"58\" cy=\"18.6\" r=\"2\" fill=\"#fff8c4\" stroke=\"#b8a200\" stroke-width=\".6\"/></svg>",
  public: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 96 96\" width=\"96\" height=\"96\"><defs><linearGradient id=\"pt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#FFFFFF\"/><stop offset=\".45\" stop-color=\"#F4F7F8\"/><stop offset=\".82\" stop-color=\"#F4F7F8\"/><stop offset=\"1\" stop-color=\"#BCC7CD\"/></linearGradient><linearGradient id=\"pr\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\".78\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".22\"/></linearGradient><linearGradient id=\"pg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#d8ecff\"/><stop offset=\".6\" stop-color=\"#5d8fc8\"/><stop offset=\"1\" stop-color=\"#2c4f7c\"/></linearGradient><radialGradient id=\"ph\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\".34\"/><stop offset=\".7\" stop-color=\"#000\" stop-opacity=\".12\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\"0\"/></radialGradient></defs><ellipse cx=\"50\" cy=\"52\" rx=\"21\" ry=\"33\" fill=\"url(#ph)\"/><rect x=\"32\" y=\"27.700000000000003\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#1d2129\"/><rect x=\"59\" y=\"27.700000000000003\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#15181e\"/><rect x=\"32\" y=\"60.74000000000001\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#1d2129\"/><rect x=\"59\" y=\"60.74000000000001\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#15181e\"/><rect x=\"34\" y=\"22\" width=\"28\" height=\"56\" rx=\"8.4\" fill=\"url(#pt)\" stroke=\"#12B76A\" stroke-width=\"2.2\"/><path d=\"M38,28 Q48,23.5 58,28 L57,35.44 L39,35.44 Z\" fill=\"url(#pg)\"/><rect x=\"35.8\" y=\"39.92\" width=\"3\" height=\"8.826666666666668\" rx=\"1\" fill=\"#3a5f8f\" fill-opacity=\".85\"/><rect x=\"57.2\" y=\"39.92\" width=\"3\" height=\"8.826666666666668\" rx=\"1\" fill=\"#2c4f7c\" fill-opacity=\".9\"/><rect x=\"35.8\" y=\"50.74666666666667\" width=\"3\" height=\"8.826666666666668\" rx=\"1\" fill=\"#3a5f8f\" fill-opacity=\".85\"/><rect x=\"57.2\" y=\"50.74666666666667\" width=\"3\" height=\"8.826666666666668\" rx=\"1\" fill=\"#2c4f7c\" fill-opacity=\".9\"/><rect x=\"35.8\" y=\"61.57333333333334\" width=\"3\" height=\"8.826666666666668\" rx=\"1\" fill=\"#3a5f8f\" fill-opacity=\".85\"/><rect x=\"57.2\" y=\"61.57333333333334\" width=\"3\" height=\"8.826666666666668\" rx=\"1\" fill=\"#2c4f7c\" fill-opacity=\".9\"/><rect x=\"40\" y=\"38.8\" width=\"16\" height=\"33.60000000000001\" rx=\"5\" fill=\"#FFFFFF\" stroke=\"#BCC7CD\" stroke-opacity=\".35\" stroke-width=\"1\"/><rect x=\"34.5\" y=\"56.72\" width=\"27\" height=\"4\" fill=\"#12B76A\"/><rect x=\"34\" y=\"22\" width=\"28\" height=\"56\" rx=\"8.4\" fill=\"url(#pr)\"/><rect x=\"42\" y=\"41.04\" width=\"4.8\" height=\"26.880000000000003\" rx=\"3\" fill=\"#fff\" fill-opacity=\".26\"/><circle cx=\"39\" cy=\"24.6\" r=\"2\" fill=\"#fff8c4\" stroke=\"#b8a200\" stroke-width=\".6\"/><circle cx=\"57\" cy=\"24.6\" r=\"2\" fill=\"#fff8c4\" stroke=\"#b8a200\" stroke-width=\".6\"/></svg>",
  logistics: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 96 96\" width=\"96\" height=\"96\"><defs><linearGradient id=\"lt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#6FA0F0\"/><stop offset=\".45\" stop-color=\"#2E6BD6\"/><stop offset=\".82\" stop-color=\"#2E6BD6\"/><stop offset=\"1\" stop-color=\"#1A4596\"/></linearGradient><linearGradient id=\"lr\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\".78\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".22\"/></linearGradient><linearGradient id=\"lg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#d8ecff\"/><stop offset=\".6\" stop-color=\"#5d8fc8\"/><stop offset=\"1\" stop-color=\"#2c4f7c\"/></linearGradient><linearGradient id=\"lb\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#FFFFFF\"/><stop offset=\".5\" stop-color=\"#E8EEF7\"/><stop offset=\"1\" stop-color=\"#A3B3CB\"/></linearGradient><radialGradient id=\"lh\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\".34\"/><stop offset=\".7\" stop-color=\"#000\" stop-opacity=\".12\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\"0\"/></radialGradient></defs><ellipse cx=\"50\" cy=\"52\" rx=\"22\" ry=\"37\" fill=\"url(#lh)\"/><rect x=\"31\" y=\"25.3\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#1d2129\"/><rect x=\"60\" y=\"25.3\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#15181e\"/><rect x=\"31\" y=\"63.06\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#1d2129\"/><rect x=\"60\" y=\"63.06\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#15181e\"/><rect x=\"33\" y=\"18\" width=\"30\" height=\"25.2\" rx=\"9\" fill=\"url(#lt)\" stroke=\"#123778\" stroke-width=\"1\"/><path d=\"M37,23 Q48,19.2 59,23 L58,28.560000000000002 L38,28.560000000000002 Z\" fill=\"url(#lg)\"/><rect x=\"32\" y=\"37.2\" width=\"32\" height=\"44.8\" rx=\"3\" fill=\"url(#lb)\" stroke=\"#A3B3CB\" stroke-width=\"1\"/><line x1=\"35\" y1=\"46.160000000000004\" x2=\"61\" y2=\"46.160000000000004\" stroke=\"#A3B3CB\" stroke-opacity=\".3\" stroke-width=\"1\"/><line x1=\"35\" y1=\"55.120000000000005\" x2=\"61\" y2=\"55.120000000000005\" stroke=\"#A3B3CB\" stroke-opacity=\".3\" stroke-width=\"1\"/><line x1=\"35\" y1=\"64.08\" x2=\"61\" y2=\"64.08\" stroke=\"#A3B3CB\" stroke-opacity=\".3\" stroke-width=\"1\"/><line x1=\"35\" y1=\"73.03999999999999\" x2=\"61\" y2=\"73.03999999999999\" stroke=\"#A3B3CB\" stroke-opacity=\".3\" stroke-width=\"1\"/><rect x=\"32\" y=\"56.016000000000005\" width=\"32\" height=\"5\" fill=\"#2E6BD6\"/><rect x=\"32\" y=\"37.2\" width=\"32\" height=\"44.8\" rx=\"3\" fill=\"url(#lr)\"/><rect x=\"36\" y=\"40.2\" width=\"9\" height=\"38.8\" rx=\"2\" fill=\"#fff\" fill-opacity=\".22\"/><circle cx=\"38\" cy=\"20.6\" r=\"2\" fill=\"#fff8c4\" stroke=\"#b8a200\" stroke-width=\".6\"/><circle cx=\"58\" cy=\"20.6\" r=\"2\" fill=\"#fff8c4\" stroke=\"#b8a200\" stroke-width=\".6\"/></svg>",
  delivery: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 96 96\" width=\"96\" height=\"96\"><defs><linearGradient id=\"dt\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#FDA65F\"/><stop offset=\".45\" stop-color=\"#F97316\"/><stop offset=\".82\" stop-color=\"#F97316\"/><stop offset=\"1\" stop-color=\"#B84E08\"/></linearGradient><linearGradient id=\"dr\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\".78\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".22\"/></linearGradient><linearGradient id=\"dg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#d8ecff\"/><stop offset=\".6\" stop-color=\"#5d8fc8\"/><stop offset=\"1\" stop-color=\"#2c4f7c\"/></linearGradient><linearGradient id=\"db\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#FFC08A\"/><stop offset=\".5\" stop-color=\"#FB8A35\"/><stop offset=\"1\" stop-color=\"#BE530A\"/></linearGradient><radialGradient id=\"dh\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\".34\"/><stop offset=\".7\" stop-color=\"#000\" stop-opacity=\".12\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\"0\"/></radialGradient></defs><ellipse cx=\"50\" cy=\"52\" rx=\"21.5\" ry=\"36\" fill=\"url(#dh)\"/><rect x=\"31.5\" y=\"25.9\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#1d2129\"/><rect x=\"59.5\" y=\"25.9\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#15181e\"/><rect x=\"31.5\" y=\"62.480000000000004\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#1d2129\"/><rect x=\"59.5\" y=\"62.480000000000004\" width=\"5\" height=\"11\" rx=\"2\" fill=\"#15181e\"/><rect x=\"33.5\" y=\"19\" width=\"29\" height=\"24.599999999999998\" rx=\"8.7\" fill=\"url(#dt)\" stroke=\"#8C3B06\" stroke-width=\"1\"/><path d=\"M37.5,24 Q48,20.2 58.5,24 L57.5,29.23 L38.5,29.23 Z\" fill=\"url(#dg)\"/><rect x=\"32.5\" y=\"37.599999999999994\" width=\"31\" height=\"43.400000000000006\" rx=\"3\" fill=\"url(#db)\" stroke=\"#BE530A\" stroke-width=\"1\"/><line x1=\"35.5\" y1=\"46.279999999999994\" x2=\"60.5\" y2=\"46.279999999999994\" stroke=\"#BE530A\" stroke-opacity=\".3\" stroke-width=\"1\"/><line x1=\"35.5\" y1=\"54.959999999999994\" x2=\"60.5\" y2=\"54.959999999999994\" stroke=\"#BE530A\" stroke-opacity=\".3\" stroke-width=\"1\"/><line x1=\"35.5\" y1=\"63.64\" x2=\"60.5\" y2=\"63.64\" stroke=\"#BE530A\" stroke-opacity=\".3\" stroke-width=\"1\"/><line x1=\"35.5\" y1=\"72.32\" x2=\"60.5\" y2=\"72.32\" stroke=\"#BE530A\" stroke-opacity=\".3\" stroke-width=\"1\"/><rect x=\"32.5\" y=\"55.827999999999996\" width=\"31\" height=\"5\" fill=\"#FFFFFF\"/><rect x=\"32.5\" y=\"37.599999999999994\" width=\"31\" height=\"43.400000000000006\" rx=\"3\" fill=\"url(#dr)\"/><rect x=\"36.5\" y=\"40.599999999999994\" width=\"8.7\" height=\"37.400000000000006\" rx=\"2\" fill=\"#fff\" fill-opacity=\".22\"/><circle cx=\"38.5\" cy=\"21.6\" r=\"2\" fill=\"#fff8c4\" stroke=\"#b8a200\" stroke-width=\".6\"/><circle cx=\"57.5\" cy=\"21.6\" r=\"2\" fill=\"#fff8c4\" stroke=\"#b8a200\" stroke-width=\".6\"/></svg>"
};
function carSrc(biz){ const s = CAR_SVG[String(biz || '')]; return s ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s) : ''; }
function carGlyph(biz){ const u = carSrc(biz); return u ? '<img class="tk-car-mini" src="' + u + '" alt="">' : '🚐'; }
function wordOf(j){ return BIZ_WORD[String(j.biz||'') + ':' + String(j.leg||'')] || LEG_WORD[j.leg] || LEG_WORD.pick; }
let _tk = { token: '', timer: null, stopped: false, last: null, fails: 0, map: null, mapTried: false, carMk: null, placeMk: null,
            path: [], line: null, stopOv: [], route: null, carAt: null, anim: 0, road: null, tagOv: [] };   /* ★ 77-G2: 노선 선 · 미끄러짐 */   /* ★ 77-G: 선(열려 있는 동안 받은 점만 · 서버·기기 저장 0) · 경유 번호 */
/* ★★ 77-G: 경유 순서 — 「N곳 중 K번째 · 앞에 M곳 남음」 · 번호는 원 숫자 · 이름·주소 0 */
const CIRC = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
function circ(n){ return (n >= 1 && n <= 20) ? CIRC.charAt(n - 1) : String(n); }
/* 선에 넣어도 되는 점인가 — 정확도 100m 넘음 · 앞 점과 속도 50m/s(시속 180km) 넘음이면 뺀다 */
function pathOk(prev, c){
  if(!c || !(c.at > 0)) return false;
  if(c.acc != null && Number(c.acc) > 100) return false;
  if(!prev) return true;
  if(c.at <= prev.at) return false;
  const R = 6371000, r = Math.PI / 180, dLa = (c.lat - prev.lat) * r, dLo = (c.lon - prev.lon) * r;
  const x = Math.sin(dLa/2)*Math.sin(dLa/2) + Math.cos(prev.lat*r)*Math.cos(c.lat*r)*Math.sin(dLo/2)*Math.sin(dLo/2);
  const m = 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return m / ((c.at - prev.at) / 1000) <= 50;
}
function orderHtml(j, w){
  if(!(j.myN > 0 && j.total > 0)) return '';
  const word = w.what + ' 순서';   /* 업종 낱말(77-C2 표) — 픽업·귀가·납품·배송 순서 */
  return '<div class="tk-line tk-order">우리 '+esc(j.name ? j.name + w.sfx : '')+' '+esc(word)+': <b>'+esc(String(j.total))+'곳 중 '+esc(String(j.myN))+'번째</b>'
       + ' · 앞에 <b>'+esc(String(j.ahead || 0))+'곳</b> 남음</div>';
}

/* ★★ 90-L(v377): 카카오T 「안심공유」 꼴 — 위 큰 지도(도로 따라 「차 → 우리 지점」 실선 · 「도착」 말풍선) + 아래 카드(「N분 이내에 도착해요」).
   도로 선 = 서버 view 의 `route`(polyline 6자리 · 서버 lib/live-core.js lineEncode 와 같은 꼴 — 묶음이 두 벌을 맞댄다) · 없으면 종전 점선.
   기사 이름·차량번호 0(「업체 · 1호차」만 — 사장님 12-11 21:43 ①). */
function lineDecode(str){
  const s = String(str || ''), out = []; let i = 0, la = 0, lo = 0;
  const one = () => { let r = 0, sh = 0, b; do { if (i >= s.length) return null; b = s.charCodeAt(i++) - 63; r |= (b & 0x1f) << sh; sh += 5; } while (b >= 0x20); return (r & 1) ? ~(r >> 1) : (r >> 1); };
  while (i < s.length) { const a = one(), b = one(); if (a === null || b === null) break; la += a; lo += b; out.push([la / 1e6, lo / 1e6]); }
  return out;
}
function minText(j){
  const m = (j.minLeft === null || j.minLeft === undefined || j.minLeft === '') ? null : Number(j.minLeft);
  if(m === null || !isFinite(m)) return '도착 예정 정보가 아직 없어요';
  if(m < 0) return '잠시 후 도착해요';
  if(m <= 1) return '곧 도착해요';
  return m + '분 이내에 도착해요';
}
function cardRows(j, w){
  const st = String(j.startLabel || '');
  return '<div class="tk-rows">'
    + (st ? '<div class="tk-row"><i class="tk-dot tk-dot-s"></i><span class="tk-rk">출발</span><span class="tk-rv">'+esc(st)+'</span></div>' : '')
    + '<div class="tk-row"><i class="tk-dot tk-dot-e"></i><span class="tk-rk">도착</span><span class="tk-rv">'+esc(j.place ? (j.place.label || '등록된 장소') : (w.place + ' 위치 정보 없음'))+'</span></div>'
    + '</div>';
}
function hm(ms){ const d = new Date(Number(ms)||0); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
function agoText(ms){
  const m = Math.max(0, Math.round((Date.now() - Number(ms||0)) / 60000));
  return m <= 0 ? '방금 전' : (m + '분 전');
}
function trackStop(){ _tk.stopped = true; if(_tk.timer){ clearTimeout(_tk.timer); _tk.timer = null; } }
function trackNext(){
  if(_tk.stopped) return;
  if(_tk.timer) clearTimeout(_tk.timer);
  if(document.visibilityState === 'hidden'){ _tk.timer = null; return; }     /* 가려지면 멈춘다 */
  _tk.timer = setTimeout(trackPoll, (_tk.last && _tk.last.state === 'live') ? TRACK_LIVE_EVERY : TRACK_EVERY);
}
async function trackPoll(){
  _tk.timer = null;
  if(_tk.stopped || _tk.busy) return;
  _tk.busy = true;
  let j = null;
  try{
    const r = await fetch(TRACK_API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'view', t: _tk.token }), cache: 'no-store', referrerPolicy: 'no-referrer' });
    j = await r.json();
  }catch(e){ j = null; }
  _tk.busy = false;
  if(!j){
    _tk.fails++;
    if(_tk.last) renderTrack(_tk.last, true);
    else show('연결이 끊겼어요 — 다시 시도 중', ['잠시만 기다려 주세요.']);
    trackNext();
    return;
  }
  _tk.fails = 0;
  if(j.ok === false){
    if(j.why === 'off'){ trackStop(); show('실시간 위치는 아직 준비 중이에요', ['보내 드린 알림에 적힌 시각을 참고해 주세요.']); return; }
    if(j.why === 'rate'){ if(_tk.last) renderTrack(_tk.last, true); trackNext(); return; }
    trackStop(); show('위치를 불러오지 못했어요', ['잠시 뒤 링크를 다시 열어 주세요.']); return;
  }
  _tk.last = j;
  renderTrack(j, false);
  if(j.state === 'done' || j.state === 'ended' || j.state === 'expired') trackStop();
  else trackNext();
}
function telHtml(j){
  /* 사장님 12-01 18:17: 「📞 기사에게 전화」 — **wait·live 일 때만**(서버가 그때만 번호 칸을 준다) */
  if(!(j.state === 'wait' || j.state === 'live' || j.state === 'paused')) return '';
  const t = String(j.driverTel || '').replace(/[^0-9+-]/g, '');
  if(t.replace(/[^0-9]/g, '').length < 9) return '';
  return '<a class="tk-call" href="tel:'+esc(t)+'">📞 기사에게 전화</a>'
       + '<div class="tk-small">운행 중 통화는 짧게 부탁드려요</div>';
}
/* 화면 틀은 **한 번만** 만든다 — 지도 칸(#tk-map)이 다시 그리기에 지워지지 않게(지도는 하나 · 점만 옮긴다) */
function trackShell(){
  if(document.getElementById('tk-map')) return;
  _tk.map = null; _tk.carMk = null; _tk.placeMk = null; _tk.line = null; _tk.stopOv = []; _tk.route = null; _tk.carAt = null; _tk.road = null; _tk.tagOv = []; _tk.follow = false; _tk.prog = 0;
  /* ★ 90-L: 위 큰 지도 + 아래 카드(카카오T 꼴) · 「⌖ 전체 보기」 = 처음 맞춤으로 다시
     ★ 91-E: 단추 둘 — 「🚐 차량 따라가기」(차 둘레 크게 · 위치가 올 때마다 지도도 따라감 · 켜진 동안 파란 단추) · 「⌖ 전체 보기」(차 + 우리 지점 + 남은 선 · 따라가기 끔)
     손으로 끌거나 확대하면 따라가기 끔 · 지점 좌표가 없으면 전체 보기 숨김(따라가기만) · 단추는 지도 칸 **밖** 묶음(z 10 · 누름 바로 · touch-action) */
  root.innerHTML = '<div class="doc tk" role="status" aria-live="polite">'
    + '<div class="tk-mapwrap" id="tk-mapwrap"><div class="tk-map" id="tk-map" role="img" aria-label="차량과 도착 지점 지도"></div>'
    + '<div class="tk-btns"><button type="button" class="tk-follow" id="tk-follow" aria-pressed="false" aria-label="차량 따라가기">🚐 차량 따라가기</button>'
    + '<button type="button" class="tk-fit" id="tk-fit" aria-label="전체 보기">⌖ 전체 보기</button></div></div>'
    + '<div class="tk-card"><div id="tk-top"></div><div id="tk-mid"></div><div id="tk-bot"></div></div></div>';
  const fb = document.getElementById('tk-fit'); if(fb) fb.onclick = function(){ trackFit(true); };
  const fw = document.getElementById('tk-follow'); if(fw) fw.onclick = function(){ trackFollow(!_tk.follow); };
}
/* ★ 91-E: 단추 보이기 — 따라가기 = 운행 중 차 위치가 있을 때 · 전체 보기 = 우리 지점 좌표가 있을 때 */
function trackBtnSync(j){
  const fb = document.getElementById('tk-fit'), fw = document.getElementById('tk-follow');
  const hasCar = !!(j && j.state === 'live' && j.car), hasPl = !!(j && j.place && isFinite(j.place.lat) && isFinite(j.place.lon));
  if(fb) fb.style.display = hasPl ? '' : 'none';
  if(fw) fw.style.display = hasCar ? '' : 'none';
  if(!hasCar && _tk.follow) trackFollow(false);
}
/* 우리가 지도를 옮기는 동안(_tk.prog)은 「손으로 움직임」으로 세지 않는다 */
function trackProg(fn){ _tk.prog = Date.now(); try{ fn(); }finally{ _tk.prog = Date.now(); } }
function trackFollow(on){
  const K = window.kakao && window.kakao.maps, j = _tk.last;
  _tk.follow = !!on;
  const fw = document.getElementById('tk-follow');
  if(fw){ fw.classList.toggle('on', _tk.follow); fw.setAttribute('aria-pressed', _tk.follow ? 'true' : 'false'); }
  if(!_tk.follow || !(K && _tk.map && j && j.car)) return;
  trackProg(function(){ try{ _tk.map.relayout(); }catch(e){} _tk.map.setLevel(3); _tk.map.setCenter(new K.LatLng(j.car.lat, j.car.lon)); });
}
/* 손으로 끌기·확대 → 따라가기 끔(사용자 조작 우선) — 우리 움직임 뒤 0.6초 안은 빼고 */
function trackUserMove(){ if(_tk.follow && Date.now() - (_tk.prog || 0) > 600) trackFollow(false); }
function renderTrack(j, offline){
  const w = wordOf(j);
  if(j.state === 'expired'){
    _tk.map = null;
    show('링크가 만료되었거나 주소가 올바르지 않아요', ['위치 보기는 운행하는 날, 정해진 시간 동안만 열려요.']);
    return;
  }
  try{ document.title = (j.orgName ? j.orgName + ' ' : '') + w.head + ' 위치'; }catch(e){}
  let mid = '';
  if(j.state === 'done'){
    mid = '<div class="tk-big tk-ok">✅ '+esc(w.done || '운행을 마쳤어요')+(j.doneAt ? ' <span>('+esc(j.doneAt)+')</span>' : '')+'</div>'
        + '<div class="tk-small">위치 보기가 끝났어요.</div>';
  } else if(j.state === 'ended'){
    mid = '<div class="tk-big">위치 보기가 끝났어요</div><div class="tk-small">오늘 운행 안내는 여기까지예요.</div>';
  } else if(j.state === 'paused'){
    /* ★ 77-G2(위치정보법 제24조② 일시 중지): 기사가 잠시 멈췄다 — 위치 0 · 다시 켜지면 저절로 보인다 */
    const eta2 = j.eta ? '<div class="tk-line">'+esc(w.what)+' 예정 <b>'+esc(j.eta)+'</b></div>' : '';
    mid = '<div class="tk-big tk-paused">⏸ 잠시 위치를 볼 수 없어요</div>'
        + '<div class="tk-small">기사님이 위치 공유를 잠시 멈췄어요 — 다시 켜지면 여기에 저절로 보여요.</div>' + eta2 + orderHtml(j, w);
  } else {
    /* ★ 90-L: 큰 글씨 「N분 이내에 도착해요」 · 작은 줄 「14:09 도착 예정 · 마지막 위치 5분 전」 */
    const sub = [];
    if(j.eta) sub.push(esc(j.eta)+' 도착 예정');
    if(j.state === 'live' && j.car) sub.push(carGlyph(j.biz)+' 마지막 위치 '+esc(agoText(j.car.at)));
    else sub.push(carGlyph(j.biz)+' 차량이 아직 위치를 보내지 않았어요');
    /* ★ 90-V2: 「약 ○.○km 남음」 — 서버가 운행 중(live)에만 준다(도로 선 길이 · 없으면 직선) · 멈춤이면 칸 0 */
    const km = (j.state === 'live' && Number(j.kmLeft) > 0) ? '<div class="tk-small tk-km">약 '+esc(String(Number(j.kmLeft).toFixed(1)))+'km 남음</div>' : '';
    mid = '<div class="tk-big tk-min">'+esc(minText(j))+'</div>' + km
        + '<div class="tk-small tk-sub">'+sub.join(' · ')+'</div>' + orderHtml(j, w);
  }
  const live = (j.state === 'wait' || j.state === 'live' || j.state === 'paused');
  trackShell();
  document.getElementById('tk-top').innerHTML =
      '<span class="tk-tag">'+esc(w.what)+'</span>'
    + '<div class="org">'+esc(j.orgName || '')+(j.carName ? ' · '+esc(j.carName) : '')+'</div>'
    + (j.name ? '<div class="tk-who">'+esc(j.name + w.sfx)+'</div>' : '')
    + (offline ? '<div class="tk-warn">연결이 끊겼어요 — 다시 시도 중</div>' : '');
  document.getElementById('tk-mid').innerHTML = mid;
  document.getElementById('tk-bot').innerHTML = (live ? cardRows(j, w) : '') + telHtml(j);
  const box = document.getElementById('tk-map'), wrap = document.getElementById('tk-mapwrap');
  if(live){ if(wrap) wrap.style.display = ''; trackMap(j); }
  else { if(box) box.style.display = 'none'; if(wrap) wrap.style.display = 'none'; }
}
/* ★ 90-L: 처음 한 번 **차 + 우리 지점 + 남은 선**이 다 들어오게 · 그 뒤 15초마다 다시 맞추지 않음 · 「⌖ 전체 보기」 로만 다시 */
function trackFit(force){
  const K = window.kakao && window.kakao.maps; const j = _tk.last;
  if(!(K && _tk.map && j) || (_tk.fitted && !force)) return;
  if(force && _tk.follow) trackFollow(false);   /* ★ 91-E: 전체 보기는 따라가기를 끈다 */
  const was = force ? trackView() : '';
  const bd = new K.LatLngBounds(); let n = 0;
  const add = function(la, lo){ if(isFinite(la) && isFinite(lo)){ bd.extend(new K.LatLng(la, lo)); n++; } };
  if(j.place) add(j.place.lat, j.place.lon);
  if(j.state === 'live' && j.car) add(j.car.lat, j.car.lon);
  (_tk.roadPts || []).forEach(function(p){ add(p[0], p[1]); });
  /* ★ 91-E: 지도 칸 크기가 바뀌었을 수 있다(앱 안 브라우저 위 막대가 접히면 58vh 가 달라진다) → relayout 뒤 맞춤 · 한 점이면 레벨도 되돌림 */
  trackProg(function(){
    try{ _tk.map.relayout(); }catch(e){}
    if(n >= 2){ _tk.map.setBounds(bd); _tk.fitted = true; }
    else if(n === 1 && force){ _tk.map.setLevel(5); _tk.map.setCenter(j.place ? new K.LatLng(j.place.lat, j.place.lon) : new K.LatLng(j.car.lat, j.car.lon)); }
  });
  if(force && was && was === trackView()){ const w = document.getElementById('tk-mapwrap'); if(w){ w.classList.remove('tk-flash'); void w.offsetWidth; w.classList.add('tk-flash'); setTimeout(function(){ w.classList.remove('tk-flash'); }, 500); } }   /* 눌렀는데 화면이 같으면 살짝 깜빡 */
}
function trackView(){ try{ const c = _tk.map.getCenter(); return _tk.map.getLevel() + ':' + c.getLat().toFixed(5) + ',' + c.getLng().toFixed(5); }catch(e){ return ''; } }
/* 카카오 지도 — **이 화면에서만** SDK 를 부른다 · 지도는 하나 · 15초마다 차량 점만 옮긴다 ·
   못 띄우면 지도 칸을 숨기고 글로만(지점·도착 예정·전화). */
function trackMap(j){
  const box = document.getElementById('tk-map');
  if(!box) return;
  const hasStops = Array.isArray(j.stops) && j.stops.length > 0;
  if(!KAKAO_MAP_KEY || !(j.place || j.car || hasStops) || _tk.mapFailed){ box.style.display = 'none'; return; }
  box.style.display = '';
  const K = window.kakao && window.kakao.maps;
  if(!(K && K.Map)){
    if(_tk.mapTried) return;                        /* SDK 받는 중 — 받으면 마지막 응답으로 다시 그린다 */
    _tk.mapTried = true;
    const sc = document.createElement('script');
    sc.src = 'https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&appkey=' + encodeURIComponent(KAKAO_MAP_KEY);
    sc.onload = function(){ try{ window.kakao.maps.load(function(){ if(_tk.last) trackMap(_tk.last); }); }catch(e){ _tk.mapFailed = true; box.style.display = 'none'; } };
    sc.onerror = function(){ _tk.mapFailed = true; const b2 = document.getElementById('tk-map'); if(b2) b2.style.display = 'none'; };
    document.head.appendChild(sc);
    return;
  }
  try{
    const pl = j.place ? new K.LatLng(j.place.lat, j.place.lon) : null;
    const cl = (j.state === 'live' && j.car) ? new K.LatLng(j.car.lat, j.car.lon) : null;
    const first = hasStops ? j.stops[0] : null;
    if(!_tk.map){
      _tk.map = new K.Map(box, { center: cl || pl || (first ? new K.LatLng(first.lat, first.lon) : null), level: 5 });
      _tk.fitted = false;
      try{ if(K.event && K.event.addListener){ K.event.addListener(_tk.map, 'dragstart', trackUserMove); K.event.addListener(_tk.map, 'zoom_start', trackUserMove); } }catch(e){}   /* ★ 91-E */
      /* 경유 번호가 있으면 우리 지점은 번호 원으로 보인다(📍 대신) · 없으면 종전 📍 */
      if(pl && !hasStops) _tk.placeMk = new K.Marker({ map: _tk.map, position: pl, title: '📍' });
    }
    /* ★ 77-G: 경유 번호 — 매번 새로(끝남·순서가 바뀐다) · 우리 지점은 색·크기 다르게 + 「우리」 · 끝난 곳은 흐리게 ✓ */
    _tk.stopOv.forEach(function(o){ try{ o.setMap(null); }catch(e){} });
    _tk.stopOv = [];
    if(hasStops && K.CustomOverlay){
      j.stops.forEach(function(st){
        const el = document.createElement('div');
        el.className = 'tk-stop' + (st.me ? ' tk-stop-me' : '') + (st.done ? ' tk-stop-done' : '');
        el.textContent = circ(st.n) + (st.me ? ' 우리' : '') + (st.done ? ' ✓' : '');
        _tk.stopOv.push(new K.CustomOverlay({ map: _tk.map, position: new K.LatLng(st.lat, st.lon), content: el, yAnchor: 0.5, zIndex: st.me ? 3 : 2 }));
      });
    }
    /* ★★ 90-L: 도로 따라 그린 「차 → 우리 지점」 **진한 실선**(서버 route) — 있으면 직선 점선·지나간 선은 안 그린다 */
    const roadPts = j.route ? lineDecode(j.route) : [];
    _tk.roadPts = roadPts;
    const hasRoad = roadPts.length >= 2 && !!K.Polyline;
    if(hasRoad){
      const rp2 = roadPts.map(function(p){ return new K.LatLng(p[0], p[1]); });
      if(!_tk.road) _tk.road = new K.Polyline({ map: _tk.map, path: rp2, strokeWeight: 7, strokeColor: '#1D4ED8', strokeOpacity: 0.9, strokeStyle: 'solid', zIndex: 2 });
      else { _tk.road.setPath(rp2); _tk.road.setMap(_tk.map); }
    } else if(_tk.road){ _tk.road.setMap(null); }
    /* 「도착」 말풍선(우리 지점) · 출발 전이면 선 첫 점에 「출발」 꼬리표 */
    _tk.tagOv.forEach(function(o){ try{ o.setMap(null); }catch(e){} }); _tk.tagOv = [];
    if(K.CustomOverlay){
      const tag = function(la, lo, cls, txt){ const el = document.createElement('div'); el.className = 'tk-pin ' + cls; el.textContent = txt;
        _tk.tagOv.push(new K.CustomOverlay({ map: _tk.map, position: new K.LatLng(la, lo), content: el, yAnchor: 1.6, zIndex: 6 })); };
      if(j.place) tag(j.place.lat, j.place.lon, 'tk-pin-e', '도착');
      if(hasRoad && !(j.state === 'live' && j.car)) tag(roadPts[0][0], roadPts[0][1], 'tk-pin-s', '출발');
    }
    /* ★★ 77-G2(사장님 12-04 ⑤): 그날 그 차 **전체 노선 선** — 들르는 곳을 번호 차례(①②③…)대로 잇는다 ·
       점은 서버가 준 번호·좌표뿐(이름·주소 0) · 아래에 깔고(점선) 지나간 선·🚐 가 그 위 · ★ 90-L: 도로 선이 있으면 감춘다 */
    if(hasRoad){ if(_tk.route) _tk.route.setMap(null); }
    else if(hasStops && K.Polyline){
      const rp = j.stops.slice().sort(function(a, b){ return a.n - b.n; }).map(function(st){ return new K.LatLng(st.lat, st.lon); });
      if(rp.length >= 2){
        if(!_tk.route) _tk.route = new K.Polyline({ map: _tk.map, path: rp, strokeWeight: 4, strokeColor: '#7C3AED', strokeOpacity: 0.55, strokeStyle: 'shortdash', zIndex: 1 });
        else _tk.route.setPath(rp);
      }
    }
    /* ★ 77-G: 선 — 이 화면이 열려 있는 동안 받은 점만(서버·기기 저장 0 · 닫으면 사라짐) · 튀는 점은 뺀다 */
    if(cl && j.car){
      const prev = _tk.path.length ? _tk.path[_tk.path.length - 1] : null;
      if(!prev || prev.at !== Number(j.car.at)){
        const c = { lat: Number(j.car.lat), lon: Number(j.car.lon), at: Number(j.car.at), acc: j.car.acc };
        if(pathOk(prev, c)) _tk.path.push(c);
      }
      if(_tk.path.length >= 2 && K.Polyline && !hasRoad){
        const pts = _tk.path.map(function(p){ return new K.LatLng(p.lat, p.lon); });
        if(!_tk.line) _tk.line = new K.Polyline({ map: _tk.map, path: pts, strokeWeight: 5, strokeColor: '#1A6BFF', strokeOpacity: 0.75, strokeStyle: 'solid' });
        else _tk.line.setPath(pts);
      }
    }
    /* 🚐 — 선 끝(지금 위치) · ★ 77-G2: 앞 점에서 새 점까지 **미끄러지듯** 옮기고(다음 점이 올 때까지) 진행 방향으로 돌린다 ·
       500m 넘게 뛰면 바로 옮긴다 · 동작 줄이기면 바로 옮긴다 · 지도 다시 만들기 0 */
    if(cl){
      const to = { lat: Number(j.car.lat), lon: Number(j.car.lon) };
      if(!_tk.carMk){
        if(K.CustomOverlay){ const ce = document.createElement('div'); ce.className = 'tk-car'; const ci = document.createElement('span'); ci.className = 'tk-car-i';
          const src = carSrc(j.biz);   /* ★ 77-G3: 업종 아이콘(위쪽 = 진행 방향) · 모르면 🚐 */
          if(src){ const im = document.createElement('img'); im.className = 'tk-car-img'; im.src = src; im.alt = ''; ci.appendChild(im); _tk.carSvg = true; }
          else { ci.textContent = '🚐'; _tk.carSvg = false; }
          ce.appendChild(ci);
          _tk.carMk = new K.CustomOverlay({ map: _tk.map, position: cl, content: ce, yAnchor: 0.5, zIndex: 5 }); _tk.carEl = ci; }
        else _tk.carMk = new K.Marker({ map: _tk.map, position: cl, title: '🚐' });
        _tk.carAt = to;
      } else {
        _tk.carMk.setMap(_tk.map);
        carGlide(K, _tk.carAt, to);
      }
      if(_tk.follow){ trackProg(function(){ _tk.map.panTo(cl); }); }   /* ★ 91-E: 따라가기 — 차가 늘 가운데 */
    } else if(_tk.carMk){ _tk.carMk.setMap(null); }
    if(hasRoad && _tk.line){ _tk.line.setMap(null); }
    /* 확대 — ★ 90-L: 처음 한 번 차 + 우리 지점 + 남은 선 전부(trackFit) · 15초마다 다시 맞추지 않는다 */
    trackFit(false);
    trackBtnSync(j);   /* ★ 91-E */
  }catch(e){ _tk.mapFailed = true; box.style.display = 'none'; }
}
/* ★ 77-G2: 두 점 사이 거리(m) · 방향(도 · 북 0 · 동 90) */
function geoM(a, b){ const R = 6371000, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
  const x = Math.sin(dLa/2)*Math.sin(dLa/2) + Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLo/2)*Math.sin(dLo/2); return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)); }
function geoDeg(a, b){ const r = Math.PI / 180, y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r),
  x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r); return (Math.atan2(y, x) / r + 360) % 360; }
/* 🚐 그림은 왼쪽(서쪽)을 본다 — 동쪽으로 가면 좌우만 뒤집고, 기울기는 ±90° 안에서만(위아래가 뒤집히지 않게) */
function carTurn(deg){ if(!_tk.carEl) return;
  if(_tk.carSvg){ _tk.carEl.style.transform = 'rotate(' + Math.round(deg) + 'deg)'; _tk.carDeg = deg; return; }   /* ★ 77-G3: 업종 아이콘은 위쪽 = 진행 방향 → 그대로 돌린다(위에서 보는 그림이라 뒤집힘 없음) */
  const east = deg > 0 && deg < 180; const tilt = east ? deg - 90 : deg - 270;
  _tk.carEl.style.transform = (east ? 'scaleX(-1) rotate(' + (-tilt) + 'deg)' : 'rotate(' + tilt + 'deg)'); _tk.carDeg = deg; }
function carGlide(K, from, to){
  if(_tk.anim){ cancelAnimationFrame(_tk.anim); _tk.anim = 0; }
  const end = new K.LatLng(to.lat, to.lon);
  if(!from){ _tk.carMk.setPosition(end); _tk.carAt = to; return; }
  const d = geoM(from, to);
  if(d >= 3) carTurn(geoDeg(from, to));                     /* 3m 안 흔들림은 방향을 안 바꾼다 */
  let reduce = false; try{ reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){}
  if(d > SNAP_M || d < 1 || reduce){ _tk.carMk.setPosition(end); _tk.carAt = to; return; }
  const dur = Math.max(800, TRACK_LIVE_EVERY - 600), t0 = performance.now();
  const step = function(now){
    const k = Math.min(1, (now - t0) / dur);
    const cur = { lat: from.lat + (to.lat - from.lat) * k, lon: from.lon + (to.lon - from.lon) * k };
    _tk.carMk.setPosition(new K.LatLng(cur.lat, cur.lon)); _tk.carAt = cur;
    _tk.anim = (k < 1) ? requestAnimationFrame(step) : 0;
  };
  _tk.anim = requestAnimationFrame(step);
}
function trackMain(){
  let t = '';
  try{ t = String(new URLSearchParams(location.search).get('t') || '').trim(); }catch(e){}
  /* ★ 주소에서 토큰을 **바로 지운다** — 화면 캡처·주소 복사·뒤로가기 기록에 남지 않게 */
  try{ if(location.search) history.replaceState(null, '', location.pathname); }catch(e){}
  if(!TRACK_TOKEN_OK.test(t)){ show('링크가 만료되었거나 주소가 올바르지 않아요', ['보내 드린 알림의 단추를 다시 눌러 주세요.']); return; }
  _tk.token = t;
  document.addEventListener('visibilitychange', function(){
    if(_tk.stopped) return;
    if(document.visibilityState === 'hidden'){ if(_tk.timer){ clearTimeout(_tk.timer); _tk.timer = null; } }
    else if(!_tk.timer && !_tk.busy){ trackPoll(); }
  });
  trackPoll();
}

/* 입구 가르기 — `track.html` 만 `data-kind="track"` 을 단다(나머지 넷은 종전 그대로 load()) */
if(document.body && typeof document.body.getAttribute === 'function' && document.body.getAttribute('data-kind') === 'track'){
  trackMain();
} else {
  load();
  // 같은 탭에서 토큰만 바뀌는 경우도 다시 그린다
  window.addEventListener('hashchange', function(){ location.reload(); });
}
