/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드89-E(v376) 실제 크롬 — 홈 배경 다섯 장(여름·가을·겨울·비·눈) 탑재
   ① ?hero= 6종(spring 포함) × PC 1440 · 폰 390 = 12 — 그림 뜸 · 받은 파일 너비(폰 800 · PC 1600) · 그림 실패 0 · 오류 0 · 넘침 0
   ② 날씨 흐름 applyFor — 겨울+비→rain · 겨울+눈→snow · 여름+맑음→summer_day · 가을+흐림→autumn_day · 겨울+맑음→winter_day · 봄+소나기→rain · 봄+맑음→spring_day
   ③ preview — (winter,rain)→rain · (winter,snow)→snow · (summer,sun)→summer_day · (spring,'')→spring_day · 비·눈 캔버스가 새 그림 위에서도 돎 · ?hero= 는 preview 보다 이김
   ④ 날씨 배지 그림(89-D) 그대로 · 파일 15개 크기(3200 ≤ 350KB · 4:1)
   ★ 바깥 요청 차단 · 날씨는 가짜 · 실서버 0 · 캡처는 COS_SHOT 폴더가 있으면 거기에(12장) */
const { chromium } = require('playwright');
const fs = require('fs');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 120))); };
const SHOT = process.env.COS_SHOT || '';
const NAMES = { spring: 'spring_day', summer: 'summer_day', autumn: 'autumn_day', winter: 'winter_day', rain: 'rain', snow: 'snow' };
const IC = { sun: ['☀️', '맑음'], overcast: ['☁️', '흐림'], rain: ['🌧️', '비'], shower: ['🌦️', '소나기'], snow: ['❄️', '눈'] };
const wxBody = (kind) => {
  const d0 = new Date(); const ds = (k) => { const d = new Date(d0.getTime() + k * 864e5); return d.toISOString().slice(0, 10); };
  return JSON.stringify({ ok: true, area: '서울', nx: 60, ny: 127, src: '기상청',
    days: [0, 1, 2, 3].map((k) => ({ date: ds(k), min: -2 + k, max: 6 + k, pop: 30, kind: k ? 'sun' : kind, icon: IC[k ? 'sun' : kind][0], word: IC[k ? 'sun' : kind][1], src: 'short' })) });
};
async function home(b, q, w, kind) {
  const ctx = await b.newContext({ viewport: { width: w, height: w > 800 ? 900 : 844 }, deviceScaleFactor: 1, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__img = {}; p.__bad = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  p.on('response', async (r) => { const u = r.url(); if (/img\/hero\//.test(u)) { try { p.__img[u.replace(/^.*img\/hero\//, '')] = (await r.body()).length; } catch (e) {} } });
  p.on('requestfailed', (r) => { if (/img\//.test(r.url())) p.__bad.push(r.url().replace(/^.*img\//, '')); });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/weather**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: wxBody(kind || 'sun') }));
  await p.goto('file:///' + COS_ROOT + '/home.html' + (q || ''), { waitUntil: 'load' });
  await p.waitForTimeout(1400);
  p.__ctx = ctx; return p;
}
const hero = (p) => p.evaluate(() => { const i = document.getElementById('hero-img'), a = i.parentNode, r = i.getBoundingClientRect();
  return { src: i.currentSrc.replace(/^.*img\/hero\//, ''), nw: i.naturalWidth, nh: i.naturalHeight, ok: i.complete && i.naturalWidth > 0, w: Math.round(r.width), h: Math.round(r.height),
    cls: a.classList.contains('hero-new'), data: a.getAttribute('data-hero'), over: document.documentElement.scrollWidth - innerWidth }; });

(async () => {
  const b = await chromium.launch();
  console.log('════ ① ?hero= 여섯 × PC 1440 · 폰 390');
  for (const k of Object.keys(NAMES)) {
    for (const w of [1440, 390]) {
      const p = await home(b, '?hero=' + k, w, 'sun');
      const h = await hero(p);
      const want = NAMES[k] + '-' + (w > 800 ? 1600 : 800) + '.webp';
      say(h.ok && h.src === want && Math.abs(h.nw / h.nh - 4) < 0.05 && h.cls && h.data === NAMES[k] && (w > 800 ? Math.abs(h.h - Math.max(380, Math.min(560, w * 0.32))) <= 1 /* ★ 91-F: 컴 그림 칸 clamp(380px,32vw,560px) */ : (h.h >= 215 && h.w / h.h <= 2.05)) /* ★ 91-D: 폰 그림 칸 2:1 · 최소 220px */ && h.over <= 0 && !p.__bad.length && !p.__errs.length,
        (w > 800 ? 'PC ' : '폰 ') + k.padEnd(6) + ' ★ 그림 뜸 · 받은 너비 ' + (w > 800 ? 1600 : 800) + ' · 실패·오류·넘침 0', h.src + ' ' + h.nw + '×' + h.nh + ' ' + (p.__bad.join(',') + p.__errs.join('|')));
      const got = Object.keys(p.__img);
      say(got.length === 1 && got[0] === want, (w > 800 ? 'PC ' : '폰 ') + k.padEnd(6) + '   받은 배경 그림 = 그 한 장', got.join(',') + ' ' + (p.__img[want] || ''));
      if (SHOT) await (await p.$('.hero-art')).screenshot({ path: SHOT + '/hero_' + k + '_' + (w > 800 ? 'pc' : 'phone') + '.png' });
      await p.__ctx.close();
    }
  }

  console.log(NL + '════ ② 날씨 흐름 applyFor');
  {
    const p = await home(b, '', 1440, 'sun');
    /* ★ 91-D(사장님 12-17 00:33): 비·소나기·진눈깨비 = 그 계절 그림 + 비 캔버스(rain 그림 한 장 아님) · 눈 = 겨울만 snow */
    const A = [['winter', 'rain', 'winter_day'], ['winter', 'snow', 'snow'], ['summer', 'sun', 'summer_day'], ['autumn', 'overcast', 'autumn_day'], ['winter', 'sun', 'winter_day'], ['spring', 'shower', 'spring_day'], ['spring', 'sun', 'spring_day'], ['autumn', 'sleet', 'autumn_day']];
    const r = await p.evaluate((A) => A.map(([sn, k]) => { window.__cosHero.applyFor(sn, k); return window.__cosHero.current(); }), A);
    A.forEach(([sn, k, want], i) => say(r[i] === want, '★ ' + sn + ' + ' + k + ' → ' + want, r[i]));
    const df = await hero(p);
    say(df.data === 'winter_day' || df.data === 'rain' || df.data === 'snow' || df.data === 'spring_day' || df.data === 'summer_day' || df.data === 'autumn_day', '  기본(지금 계절 · 맑음) = 새 그림(옛 그림 0)', df.data);
    await p.__ctx.close();
  }

  console.log(NL + '════ ③ preview');
  {
    const p = await home(b, '', 1440, 'sun');
    for (const [sn, k, want, fx] of [['winter', 'rain', 'winter_day', true], ['winter', 'snow', 'snow', true], ['summer', 'sun', 'summer_day', false], ['spring', '', 'spring_day', false]]) {
      const r = await p.evaluate(async ({ sn, k }) => { window.__cosWx.preview(sn, k); await new Promise((r) => setTimeout(r, 900)); const st = window.__cosWx.state();
        const c = document.querySelector('canvas.wx-canvas'); let ink = 0; if (c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) ink++; }
        return { hero: st.hero, running: st.running, ink, img: document.getElementById('hero-img').currentSrc.replace(/^.*img\/hero\//, '') }; }, { sn, k });
      say(r.hero === want && r.img.indexOf(want + '-') === 0 && (fx ? (r.running && r.ink > 100) : !r.running), '★ preview(' + sn + ',' + (k || "''") + ') → ' + want + (fx ? ' · 캔버스 돎' : ' · 캔버스 0'), JSON.stringify(r));
    }
    await p.__ctx.close();
    const q = await home(b, '?hero=summer', 1440, 'sun');
    const r2 = await q.evaluate(async () => { window.__cosWx.preview('winter', 'rain'); await new Promise((r) => setTimeout(r, 600)); return window.__cosHero.current(); });
    say(r2 === 'summer_day', '  주소 ?hero=summer 는 preview 보다 이김(그대로)', r2);
    await q.__ctx.close();
  }

  console.log(NL + '════ ④ 배지 그림 · 파일');
  {
    const p = await home(b, '?hero=rain', 1440, 'rain');
    const bd = await p.evaluate(() => { const i = document.querySelector('.hero-art img.wx-ico'); return i ? { src: i.getAttribute('src'), w: Math.round(i.getBoundingClientRect().width), ok: i.complete && i.naturalWidth > 0 } : null; });
    say(bd && bd.src === 'img/wx/rain.webp' && bd.ok && bd.w >= 13 && bd.w <= 20, '★ 배지 날씨 그림(89-D) 그대로 · 13~20px', JSON.stringify(bd));
    await p.__ctx.close();
    const sizes = [];
    for (const nm of Object.values(NAMES)) for (const w of [800, 1600, 3200]) { const f = COS_ROOT + '/img/hero/' + nm + '-' + w + '.webp'; sizes.push([nm + '-' + w, fs.existsSync(f) ? fs.statSync(f).size : -1]); }
    say(sizes.every(([k, s]) => s > 0) && sizes.filter(([k]) => /-3200$/.test(k)).every(([, s]) => s <= 350 * 1024), '  파일 18개(새 15 + 봄 3) 있음 · 3200 모두 350KB 이하', sizes.filter(([k]) => /-3200$/.test(k)).map(([k, s]) => k.replace('-3200', '') + ' ' + s).join(' · '));
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
