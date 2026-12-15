/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-S(v384) 실제 크롬 — 앱 안 화면(카카오톡 등)이면 로그인 화면에 「크롬으로 열기」 띠
   UA 흉내: 카카오톡(안드로이드·아이폰) → 띠 · kakaotalk://web/openExternal 주소 · 네이버 인앱 안드로이드 → 크롬 intent 주소 ·
   아이폰 네이버 → 단추 없이 안내 줄 · 일반 크롬·코스로드 앱 → 띠 0 · 로그인 뒤(로그인 화면 숨음) → 띠 안 보임 ·
   누르기 → 자동 이동 0(누를 때만) · 실패해도 화면 그대로 · 주소의 ?org= 유지 · 공유 화면·홈에는 띠 자리 0.
   ★ 화면은 https://cosroad.com/ 로 띄운다(크롬이 그 주소를 내 index.html 로 받게 route) — 실서버 0 · 바깥 호출 0. */
const fs = require('fs');
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 150))); };
const HTML = fs.readFileSync(COS_ROOT + '/index.html', 'utf8');
const UA = {
  kakaoAnd: 'Mozilla/5.0 (Linux; Android 14; SM-S928N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36;KAKAOTALK 2610950',
  kakaoIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.9.5',
  naverAnd: 'Mozilla/5.0 (Linux; Android 14; SM-S928N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.3)',
  naverIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 NAVER(inapp; search; 2000; 12.10.3; 15PRO)',
  chrome: 'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
};
const URL0 = 'https://cosroad.com/?org=academy_test';
async function open(b, ua, url) {
  const ctx = await b.newContext({ userAgent: ua, viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__navs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 120)));
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) p.__navs.push(f.url()); });
  await p.route('**', (r) => {
    const u = r.request().url();
    if (/^https:\/\/cosroad\.com\/(\?|index\.html|$)/.test(u)) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML });
    return r.abort();
  });
  await p.goto(url || URL0, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof inappBandSync === 'function' && document.getElementById('inapp-band'), {}, { timeout: 25000 });
  return { ctx, p };
}
const band = (p) => p.evaluate(() => {
  const el = document.getElementById('inapp-band');
  const r = el.getBoundingClientRect();
  return { vis: el.offsetParent !== null && r.height > 0, text: el.innerText.replace(/\s+/g, ' ').trim(), btn: !!document.getElementById('inapp-open-btn'),
           url: inappOpenUrl(inappKind()), kind: inappKind(), before: !!(el.nextElementSibling && el.nextElementSibling.id === 'login-pick') };
});
/* ★ 90-U: 아이폰이면 「Safari로」(글·단추) · 안드로이드는 「크롬으로」 그대로 */
const TXT = (who, br) => who + ' 안에서 열렸어요. 기기가 이 화면에 묶이니 ' + (br || '크롬으로') + ' 열어 로그인해 주세요.';

(async () => {
  const b = await chromium.launch();
  console.log('════ ① 카카오톡 안드로이드');
  {
    const { ctx, p } = await open(b, UA.kakaoAnd);
    const s = await band(p);
    say(s.vis && s.btn && s.before, '★ 로그인 화면 맨 위(고르기 칸 위) 띠 + 「크롬으로 열기」', s.text);
    say(s.text === TXT('카카오톡') + ' 크롬으로 열기', '  띠 글(카카오톡)', s.text);
    say(s.url === 'kakaotalk://web/openExternal?url=' + encodeURIComponent(URL0), '★ 주소 = kakaotalk://web/openExternal?url=<지금 주소 · ?org= 유지>', s.url);
    say(p.__navs.length === 1, '  자동 이동 0(뜬 뒤 그대로)', p.__navs.join(' | '));
    /* 누르기 — 크롬은 kakaotalk:// 를 모르니 실패 → 화면 그대로 · 오류 창 0 */
    let dlg = 0; p.on('dialog', async (d) => { dlg++; await d.dismiss(); });
    const asked = await p.evaluate(() => { let got = ''; const real = Object.getOwnPropertyDescriptor(Location.prototype, 'href');
      try { inappOpenExternal(); } catch (e) { got = 'throw'; } return got || 'ok'; });
    await p.waitForTimeout(600);
    const still = await p.evaluate(() => !!document.getElementById('inapp-band') && location.href);
    say(asked === 'ok' && dlg === 0 && /^https:\/\/cosroad\.com\/\?org=academy_test/.test(String(still)), '★ 누름 → 실패해도 화면 그대로 · 오류 창 0 · 던짐 0', asked + ' · ' + still);
    say(p.__errs.length === 0, '  페이지 오류 0', p.__errs.join(' | '));
    await ctx.close();
  }
  console.log('════ ② 카카오톡 아이폰');
  {
    const { ctx, p } = await open(b, UA.kakaoIos);
    const s = await band(p);
    say(s.vis && s.btn && s.kind === 'kakao' && s.text === TXT('카카오톡', 'Safari로') + ' Safari로 열기', '★ 띠 + 단추(아이폰도 카카오톡 openExternal · 90-U 「Safari로 열기」)', s.text);
    say(s.url === 'kakaotalk://web/openExternal?url=' + encodeURIComponent(URL0), '  주소 = kakaotalk://web/openExternal…', s.url);
    await ctx.close();
  }
  console.log('════ ③ 네이버 인앱 안드로이드');
  {
    const { ctx, p } = await open(b, UA.naverAnd);
    const s = await band(p);
    say(s.vis && s.btn && s.text === TXT('앱') + ' 크롬으로 열기', '★ 띠(「앱」 안에서) + 단추', s.text);
    const want = 'intent://cosroad.com/?org=academy_test#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(URL0) + ';end';
    say(s.url === want, '★ 주소 = 크롬 intent(호스트·경로·쿼리) + fallback', s.url);
    await ctx.close();
  }
  console.log('════ ④ 네이버 인앱 아이폰');
  {
    const { ctx, p } = await open(b, UA.naverIos);
    const s = await band(p);
    say(s.vis && !s.btn && s.text === TXT('앱', 'Safari로') + ' 오른쪽 위(또는 아래) ⋯ → 『Safari로 열기』', '★ 단추 없이 안내 줄(90-U · 글도 Safari)', s.text);
    await ctx.close();
  }
  console.log('════ ⑤ 띠 0 자리');
  {
    const { ctx, p } = await open(b, UA.chrome);
    const s = await band(p);
    say(!s.vis && s.text === '', '★ 일반 크롬 → 띠 0', JSON.stringify(s));
    await ctx.close();
  }
  {
    const { ctx, p } = await open(b, UA.kakaoAnd, URL0 + '&app=android');
    const s = await band(p);
    say(!s.vis && s.text === '', '★ 코스로드 안드로이드 앱(?app=android) → 띠 0', JSON.stringify(s));
    await ctx.close();
  }
  {
    const { ctx, p } = await open(b, UA.kakaoAnd);
    await p.evaluate(() => { document.getElementById('login-screen').classList.add('hide'); });
    const s = await band(p);
    say(!s.vis, '★ 로그인 뒤(로그인 화면 숨음) → 띠 안 보임', JSON.stringify({ vis: s.vis }));
    await ctx.close();
  }
  {
    const files = ['home.html', 's.html', 'notice.html', 'invoice.html', 'payslip.html', 'track.html', 'share/view.js', 'terms.html', 'privacy.html', 'location-terms.html'];
    const hit = files.filter((f) => fs.existsSync(COS_ROOT + '/' + f) && /inapp-band|inappBandSync|openExternal/.test(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
    say(hit.length === 0, '★ 홈·공유 화면·약관 → 띠 자리 0', hit.join(','));
    const api = fs.readdirSync(COS_ROOT + '/api').concat(fs.readdirSync(COS_ROOT + '/lib')).filter((f) => /openExternal|inappBand/.test(fs.readFileSync(COS_ROOT + '/' + (fs.existsSync(COS_ROOT + '/api/' + f) ? 'api/' : 'lib/') + f, 'utf8')));
    say(api.length === 0, '  서버(api·lib) 0', api.join(','));
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
