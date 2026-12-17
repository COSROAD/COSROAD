/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드91-F1(v400) 실제 크롬 — 홈 맨 위 그림 높이(컴 clamp(380px, 32vw, 560px) · 폰 91-D 그대로) · 통신판매업 신고번호
   ① 1024·1280·1440·1920 × (겨울 맑음 · 겨울 비 · 눈) — 그림 높이 · 비/눈 캔버스 높이 = 그림 칸 · 배지가 그림 안 · 가로 넘침 0
   ② 폰 360·390·768 — 91-D 그대로(2:1 · 최소 220)
   ③ 통신판매업 「제2024-인천연수구-2753호」 — 홈 바닥글 보임 · 이용약관·위치 약관·앱 사업자 정보 · 홈 챗봇 문의처
   ★ 바깥 요청 전부 차단 · COS_SHOT 이 있으면 캡처 */
const { chromium } = require('playwright');
const fs = require('fs');
const SHOT = process.env.COS_SHOT || '';
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 160))); };
const NO = '제2024-인천연수구-2753호';
async function home(b, w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h || 900 } });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/home.html', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__cosWx && typeof window.__cosWx.preview === 'function', {}, { timeout: 15000 });
  return p;
}
const measure = (p) => p.evaluate(() => {
  const art = document.querySelector('.hero-art'), img = document.getElementById('hero-img');
  const ar = art.getBoundingClientRect(), ir = img.getBoundingClientRect();
  const cv = [...art.querySelectorAll('canvas')].filter((c) => c.offsetParent !== null || getComputedStyle(c).display !== 'none').map((c) => Math.round(c.getBoundingClientRect().height));
  const badge = [...art.children].filter((e) => e !== img && e.tagName !== 'CANVAS' && e.tagName !== 'NOSCRIPT' && getComputedStyle(e).position === 'absolute' && e.getBoundingClientRect().height > 0 && !e.classList.contains('wx-scene'))
    .map((e) => { const r = e.getBoundingClientRect(); return r.top >= ar.top - 1 && r.bottom <= ar.bottom + 1 && r.left >= ar.left - 1 && r.right <= ar.right + 1; });
  return { img: Math.round(ir.height), art: Math.round(ar.height), cv: cv, badgeIn: badge.every(Boolean), nb: badge.length,
    src: (img.getAttribute('src') || '').split('/').pop(), fit: getComputedStyle(img).objectFit, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
(async () => {
  const b = await chromium.launch();
  console.log('════ ① 컴 — 그림 높이 clamp(380px, 32vw, 560px) × 겨울 맑음·비·눈');
  for (const w of [1024, 1280, 1440, 1920]) {
    const want = Math.max(380, Math.min(560, Math.round(w * 0.32)));
    for (const [sn, k] of [['winter', 'sun'], ['winter', 'rain'], ['winter', 'snow']]) {
      const p = await home(b, w, 1000);
      await p.waitForTimeout(1500);   /* 처음 날씨 불러오기(바깥 차단 → 실패)가 끝난 뒤에 미리보기 — 먼저 하면 실패 처리가 효과를 거둔다 */
      await p.evaluate(([a, c]) => window.__cosWx.preview(a, c), [sn, k]);
      await p.waitForTimeout(400);
      const m = await measure(p);
      const cvOk = k === 'sun' ? true : (m.cv.length >= 1 && m.cv.every((x) => Math.abs(x - m.art) <= 1));
      say(Math.abs(m.img - want) <= 1 && m.art === m.img && m.fit === 'cover' && cvOk && m.badgeIn && m.over <= 0,
        (k === 'sun' ? '★ ' : '  ') + w + ' ' + sn + '·' + k + ' 그림 ' + want + 'px · 캔버스 = 그림 칸 · 배지 안 · 넘침 0', JSON.stringify(m));
      if (SHOT) await p.locator('.hero-art').screenshot({ path: SHOT + '/f_' + w + '_' + k + '.png' });
      await p.close();
    }
  }
  console.log('════ ② 폰 — 91-D 그대로');
  for (const [w, lo, hi] of [[360, 220, 230], [390, 220, 230], [768, 380, 390]]) {
    const p = await home(b, w, 800);
    const m = await measure(p);
    say(m.img >= lo && m.img <= hi && m.over <= 0, (w === 390 ? '★ ' : '  ') + w + ' 그림 ' + lo + '~' + hi + '(2:1 · 최소 220) 그대로', JSON.stringify(m));
    if (SHOT && w === 390) await p.locator('.hero-art').screenshot({ path: SHOT + '/f_390_phone.png' });
    await p.close();
  }
  console.log('════ ③ 통신판매업 신고번호');
  {
    const p = await home(b, 390, 800);
    const m = await p.evaluate(() => { const e = document.getElementById('mail-order-no'); return { hidden: e.hidden, t: e.textContent.trim() }; });
    say(m.hidden === false && m.t === '통신판매업 신고번호 제2024-인천연수구-2753호', '★ 홈 바닥글 줄 보임', JSON.stringify(m));
    await p.close();
    const R = (f) => fs.readFileSync(COS_ROOT + '/' + f, 'utf8');
    say(R('terms.html').indexOf('통신판매업 신고: ' + NO) > 0 && R('location-terms.html').indexOf('통신판매업 신고: ' + NO) > 0, '★ 이용약관·위치 약관 사업자 정보', '');
    say(R('index.html').indexOf('통신판매업 신고: ' + NO + '<br/>') > 0, '  앱 로그인 화면 사업자 정보', '');
    say(/t:'문의처',[^\n]*\n[^\n]*통신판매업 신고 제2024-인천연수구-2753호/.test(R('home.html')) && R('lib/helper-kb.js').indexOf(NO) > 0, '  홈 챗봇 문의처 · 지식 사본', '');
  }
  await b.close();
  console.log((bad ? 'X 실패 ' + bad + ' / ' : '✔ 전부 통과 ') + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 오류 ' + (e && e.stack || e)); process.exit(1); });
