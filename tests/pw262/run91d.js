/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-D(v396) 실제 크롬 — 홈페이지: 계절×날씨 그림 · 그림 높이 · 단건 이용권 · 30일 체험 빼기 · 데모 둘러보기 · 실시간 위치 칸 · 통신판매업 자리
   + 앱: 체험 일수 코드 기본값 0 · 체험 0 이면 안내 글에 체험 말 0(설정값이 있으면 그 값) — 결제·기간 셈 서버 0줄 · 실서버·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 150))); };
(async () => {
  const b = await chromium.launch();
  const H = fs.readFileSync(COS_ROOT + '/home.html', 'utf8');
  console.log('════ ① 그림 — 계절 × 날씨 표');
  {
    const p = await b.newPage({ viewport: { width: 390, height: 800 } });
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto('file:///' + COS_ROOT + '/home.html', { waitUntil: 'load' });
    const t = await p.evaluate(() => { const o = {}; ['spring', 'summer', 'autumn', 'winter'].forEach((sn) => ['sun', 'rain', 'shower', 'sleet', 'snow'].forEach((k) => { o[sn + '+' + k] = window.__cosHero.nameFor(sn, k); })); return o; });
    const want = (sn, k) => (k === 'snow' && sn === 'winter') ? 'snow' : sn + '_day';
    const wrong = Object.keys(t).filter((key) => { const [sn, k] = key.split('+'); return t[key] !== want(sn, k); });
    say(wrong.length === 0, '★ 비·소나기·진눈깨비 = 그 계절 그림 · 눈 = 겨울만 snow · 맑음 = 계절', wrong.join(',') || '20칸 맞음');
    const w = await p.evaluate(() => { window.__cosWx.preview('winter', 'rain'); return { img: (document.getElementById('hero-img').getAttribute('src') || '').split('/').pop(), cv: document.querySelectorAll('.hero-art canvas').length }; });
    say(w.img === 'winter_day-1600.webp' && w.cv >= 1, "★ __cosWx.preview('winter','rain') → winter_day + 비 캔버스", JSON.stringify(w));
    await p.close();
  }
  console.log('════ ② 그림 높이');
  for (const [vw, lo, hi] of [[360, 220, 230], [390, 220, 230], [768, 380, 390], [1280, 405, 415]]   /* ★ 91-F: 컴 1280 = clamp(380px,32vw,560px) → 410 */) {
    const p = await b.newPage({ viewport: { width: vw, height: 800 } });
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto('file:///' + COS_ROOT + '/home.html', { waitUntil: 'load' });
    const h = await p.evaluate(() => ({ h: Math.round(document.getElementById('hero-img').getBoundingClientRect().height), sc: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    say(h.h >= lo && h.h <= hi && h.sc === 0, (vw <= 390 ? '★ ' : '  ') + vw + ' 그림 높이 ' + lo + '~' + hi + ' (전 4:1 = ' + Math.round(vw / 4) + ') · 가로 넘침 0', JSON.stringify(h));
    await p.close();
  }
  console.log('════ ③ 요금 · 체험 · 데모 · 위치 · 통신판매업 (홈 글)');
  const vis = H.replace(/<!--[\s\S]*?-->/g, '');
  say(!/구독 신청|구독료<\/a>|월간 구독|연간 구독/.test(vis.split('var HELP_QA')[0]), '★ 화면 글에 「구독 신청·구독료·월간/연간 구독」 0(챗봇 환불 문답은 약관 제11조 글 — 90-W 에서 약관과 함께)', '');
  say(/1개월 이용권/.test(vis) && /12개월 이용권/.test(vis) && /이용 신청하기/.test(vis), '★ 「1개월 이용권 · 12개월 이용권 · 이용 신청하기」', '');
  say(/자동 결제 없음/.test(vis) && !/토스/.test(vis) && !/카드 자동결제는 준비/.test(vis), '★ 자동 결제 없음 · 토스·카드 문구 0', '');
  say(/180,000/.test(vis) && /310,000/.test(vis) && /사업자등록번호당 <b>1회<\/b>/.test(vis) && /7일 안에는 전액 환불/.test(vis), '  처음 사업자 할인·7일 환불 그대로', '');
  say(!/30일 체험/.test(vis.split('var HELP_QA')[0]) && !/체험이 먼저/.test(vis), '★ 화면 글에 「30일 체험」 0', '');
  say(/데모 둘러보기 →/.test(vis) && !/데모 체험/.test(vis), '★ 「데모 둘러보기」', '');
  say(/<section id="live">/.test(vis) && /실시간 위치 보기/.test(vis) && /예시 화면이에요\(가짜 자료\)/.test(vis) && /링크 하나로 실시간 위치·도착 예정/.test(vis), '★ 실시간 위치 칸 · 맨 위 한 줄 · 가짜 자료 표시', '');
  /* ★ 97-A(v452): 택배 카드 → 개인화물 카드 — 개인화물은 위치 공유가 아직 없어(관리자 계정 운행) 그 줄을 안 쓴다(아직 없는 기능 글 0) → 학원·물류·공공 셋 */
  say((vis.match(/📍 (학부모는|거래처에|보호자는|받는 분께)/g) || []).length === 3 && !/받는 분께/.test(vis), '  업종 카드 셋(학원·물류·공공)에 위치 한 줄 · 개인화물 0', (vis.match(/📍 (학부모는|거래처에|보호자는|받는 분께)/g) || []).length);
  {
    const p = await b.newPage({ viewport: { width: 390, height: 800 } });
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto('file:///' + COS_ROOT + '/home.html', { waitUntil: 'load' });
    const m = await p.evaluate(() => { const e = document.getElementById('mail-order-no'); return { hidden: e.hidden, no: e.getAttribute('data-no') }; });
    say(m.hidden === false && m.no === '제2024-인천연수구-2753호', '★ 통신판매업 신고번호 — 91-F 에 번호를 넣어 줄 보임(빈 값이면 숨김 장치 그대로)', JSON.stringify(m));
    await p.close();
  }
  console.log('════ ④ 앱 — 체험 일수 기본 0 · 0 이면 체험 말 0');
  {
    const p = await b.newPage({ viewport: { width: 390, height: 800 } });
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof priceNoticeLines === 'function', {}, { timeout: 25000 });
    const r = await p.evaluate(() => {
      const o = { def: PRICE_DEFAULT.trialDays };
      window._billingInfo = {}; o.empty = priceNoticeLines().join(' | ');
      window._billingInfo = { trialDays: 30 }; o.t30 = priceNoticeLines().join(' | ');
      window._billingInfo = { trialDays: 0 }; o.t0 = priceNoticeLines().join(' | ');
      return o;
    });
    say(r.def === 0, '★ PRICE_DEFAULT.trialDays = 0', r.def);
    say(!/체험/.test(r.empty) && /바로 이용 기간 시작\(자동 결제 없음\)/.test(r.empty), '★ 설정 없음 → 「바로 이용 기간 시작」 · 체험 말 0', r.empty.split(' | ').pop());
    say(/30일 체험 뒤 계약 기간 시작/.test(r.t30), '  마스터가 30 을 넣어 두면 종전 글 그대로', r.t30.split(' | ').pop());
    say(!/체험/.test(r.t0), '  0 이면 체험 말 0', '');
    await p.close();
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
