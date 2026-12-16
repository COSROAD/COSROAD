/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-X(v394) 실제 크롬 — 「🧪 시험 업체 바꾸기」(홈 화면 앱·APK 에서도 시험 업체 넷으로 가는 길 · 화면만)
   보이는 계정: 마스터 · 테스트 출입 승인 → 카드 · 일반 업주·승인 대기·탈퇴·기사·둘러보기 → 빈 글(설정 화면 바이트 그대로)
   이동: 같은 창 ?org=<시험 업체> · 앱이면 &app=android 유지 · 「내 업체로」 = 주소 없음 / 마스터 = ?org=admin · 유지 키 옮김(안 켠 사람 = 세션 임시)
   ★ 진짜 로그인·출입 판정 왕복은 측정 도구 `real90x.mjs`(에뮬레이터 · 돌림판 밖) — 실서버·발송 0 */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 150))); };
async function boot(b, q, who) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html' + (q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof testSwitchHtml === 'function', {}, { timeout: 25000 });
  await p.evaluate((who) => {
    window._userBizType = 'academy'; window._firstSyncOk = true; currentMode = 'admin';
    window._isMasterUser = false; window._userTestAccess = false; window._userApproved = true; window._userWithdrawn = false; window._isDriverAcct = false; window._userOrgId = 'academy_zzz';
    if (who === 'master') { window._isMasterUser = true; window._userOrgId = ''; }
    if (who === 'test') window._userTestAccess = true;
    if (who === 'pending') { window._userTestAccess = true; window._userApproved = false; }
    if (who === 'withdrawn') { window._userTestAccess = true; window._userWithdrawn = true; }
    if (who === 'driver') { window._userTestAccess = true; window._isDriverAcct = true; currentMode = 'driver'; }
    if (who === 'demo') { window._userTestAccess = true; window.isDemoMode = () => true; }
  }, who);
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch();
  console.log('════ 보이는 계정');
  for (const [who, want] of [['test', true], ['master', true], ['owner', false], ['pending', false], ['withdrawn', false], ['driver', false], ['demo', false]]) {
    const { ctx, p } = await boot(b, '', who);
    const r = await p.evaluate(() => ({ html: testSwitchHtml(), set: renderSettings().indexOf('test-switch-card') >= 0 }));
    say(!!r.html === want && r.set === want, (want ? '★ ' : '  ') + who + ' → 카드 ' + (want ? '보임' : '0(빈 글)'), r.html ? (r.html.match(/>[^<>]*시험[^<>]*</g) || []).join(' ') : '(빈 글)');
    await ctx.close();
  }
  {
    /* 일반 업주 설정 글 = 종전(v393) 첫 줄과 같은 꼴 — 빈 글이 끼어도 글자 0 */
    const { ctx, p } = await boot(b, '', 'owner');
    const r = await p.evaluate(() => renderSettings().slice(0, 60));
    say(r.indexOf('<div class="setting-section">' + NL) === 0,'  일반 업주 설정 글 첫 줄 종전 그대로(카드 글자 0)', JSON.stringify(r.slice(0, 40)));
    await ctx.close();
  }
  console.log('════ 이동 · 유지 키');
  {
    const { ctx, p } = await boot(b, '', 'test');
    await p.evaluate(() => { localStorage.setItem(keepLoginKey(), 'admin'); });
    await Promise.all([p.waitForNavigation({ timeout: 15000 }), p.evaluate(() => testSwitchGo('logistics_test'))]);
    const r = await p.evaluate(() => ({ url: location.search, keep: localStorage.getItem('tkd_keeplogin_logistics_test'), temp: sessionStorage.getItem('cos_sw_temp') }));
    say(r.url === '?org=logistics_test' && r.keep === 'admin' && !r.temp, '★ 유지 켠 테스트 출입 → 같은 창 ?org=logistics_test · 그 주소 유지 키 그대로', JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, '?app=android', 'test');
    await p.evaluate(() => { try { localStorage.removeItem(keepLoginKey()); } catch (e) {} });
    await Promise.all([p.waitForNavigation({ timeout: 15000 }), p.evaluate(() => testSwitchGo('academy_test'))]);
    const r = await p.evaluate(() => ({ url: location.search, temp: sessionStorage.getItem('cos_sw_temp') }));
    say(r.url === '?org=academy_test&app=android' && r.temp === 'tkd_keeplogin_academy_test', '★ 앱(?app=android) · 유지 안 켬 → &app=android 유지 · 세션 임시 키 한 번', JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, '?org=public_test', 'test');
    await Promise.all([p.waitForNavigation({ timeout: 15000 }), p.evaluate(() => testSwitchGo(''))]);
    const r = await p.evaluate(() => location.search);
    say(r === '', '★ 「내 업체로」 → 주소 없음', JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, '?org=academy_test', 'master');
    await Promise.all([p.waitForNavigation({ timeout: 15000 }), p.evaluate(() => testSwitchGo(''))]);
    const r = await p.evaluate(() => location.search);
    say(r === '?org=admin', '★ 마스터 「🔐 마스터 화면」 → ?org=admin', JSON.stringify(r));
    await ctx.close();
  }
  {
    const { ctx, p } = await boot(b, '', 'owner');
    const r = await p.evaluate(() => { const u = location.href; testSwitchGo('academy_test'); return location.href === u; });
    say(r, '★ 권한 없는 계정이 함수를 직접 불러도 이동 0', r);
    say(p.__errs.length === 0, '  페이지 오류 0', p.__errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
