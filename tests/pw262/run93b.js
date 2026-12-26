/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드93-B(v444) 실제 크롬 360 — 탈퇴는 서버가 · 마스터 되살리기
   ① 탈퇴: 서버 성공 뒤에만 안내·로그아웃 · 실패 = 「탈퇴를 확인하지 못했어요」 + 로그인 그대로 · 시간 초과 · 두 번 눌러도 요청 하나 · 브라우저 직접 쓰기 0 (업종 넷)
   ② 마스터: 「탈퇴 12-27」·「탈퇴(예전)」 · 「탈퇴 n곳(예전 n곳)」 · 탈퇴 업체에만 되살리기 · 확인 글 · 성공 뒤 목록 새로 받기 · 이름 이스케이프 · 360 넘침 0
   ③ 옛 판(af56a3f) 대조 — 탈퇴가 브라우저에서 users 에 직접 쓴다
   ★ 바깥 요청은 가짜 api 하나만 받는다 · 실서버 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const OLD_REF = process.env.COS_RUN93B_OLD || require('../thisref.js').thisRef(444) || 'fb96570';   /* 바로 앞 커밋(94-C) — 제목 (v444) 로 찾는다 */
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(62) + (got == null ? '' : String(got).slice(0, 110))); };
const OLD_FILE = (() => { const f = require('path').join(COS_ROOT, 'tests', 'pw262', '_old93b.html'); fs.writeFileSync(f, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 })); return f.replace(/\\/g, '/'); })();
const NOW = new Date('2026-12-27T10:00:00+09:00').getTime(), DAY = 86400000;
const USERS = [
  { _id: 'U1', orgId: 'academy_a', orgName: '가온<b>학원</b>', bizType: 'academy', approved: true, paidUntil: NOW + 20 * DAY, withdrawn: true, withdrawnAt: new Date('2026-12-27T09:00:00+09:00').getTime(), withdrawTerms: 'keep', createdAt: NOW - 90 * DAY },
  { _id: 'U2', orgId: 'logistics_b', orgName: '옛탈퇴물류', bizType: 'logistics', approved: true, paidUntil: NOW - 5 * DAY, withdrawn: true, withdrawnAt: NOW - 40 * DAY, createdAt: NOW - 200 * DAY },
  { _id: 'U3', orgId: 'public_c', orgName: '이용중공공', bizType: 'public', approved: true, paidUntil: NOW + 50 * DAY, createdAt: NOW - 30 * DAY },
  { _id: 'U4', orgId: 'delivery_d', orgName: '대기택배', bizType: 'delivery', approved: false, createdAt: NOW - 1 * DAY }
];
function init(mode) {
  return `(function(){
  window.__calls=[]; window.__writes=[]; window.__users=${JSON.stringify(USERS)};
  window._db={}; window._fbReady=true;
  window._firestore={ doc:function(){ return { path:Array.prototype.slice.call(arguments,1).join('/') }; },
    collection:function(){ return { path:Array.prototype.slice.call(arguments,1).join('/') }; },
    getDoc:async function(r){ return { exists:function(){ return true; }, data:function(){ return { orgId:'academy_a' }; } }; },
    getDocs:async function(r){ var L=(r.path==='users') ? window.__users : []; window.__calls.push('getDocs '+r.path); return { forEach:function(cb){ L.forEach(function(u){ var d=Object.assign({},u); delete d._id; cb({ id:u._id, data:function(){ return JSON.parse(JSON.stringify(d)); } }); }); }, size:L.length, empty:!L.length, docs:[] }; },
    setDoc:async function(r){ window.__writes.push('set '+r.path); }, updateDoc:async function(r,d){ var x='update '+r.path+' '+JSON.stringify(d); window.__writes.push(x); try{ sessionStorage.setItem('__upd', (sessionStorage.getItem('__upd')||'')+x+'|'); }catch(e){} },
    deleteDoc:async function(r){ window.__writes.push('delete '+r.path); }, runTransaction:async function(){ window.__writes.push('tx'); },
    deleteField:function(){}, onSnapshot:function(){ return function(){}; }, query:function(){ return arguments[0]; }, where:function(){ return {}; } };
  window.alert=function(m){ try{ sessionStorage.setItem('__alert', String(m)); }catch(e){} (window.__a=window.__a||[]).push(String(m)); };
  window.confirm=function(m){ window.__conf=String(m); return true; };
})();`;
}
async function boot(b, opt) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage();
  p.__errs = []; p.__api = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  await p.clock.setFixedTime(new Date(NOW));
  await p.addInitScript(init());
  await p.route('**', async (r) => {
    const u = r.request().url();
    if (u.startsWith('file://')) return r.continue();
    if (u.indexOf('/api/admin-account') >= 0 && r.request().method() === 'POST') {
      const body = JSON.parse(r.request().postData() || '{}'); p.__api.push(body);
      const m = p.__mode || 'ok';
      if (m === 'hang') return;   /* 답 없음(시간 초과) */
      if (m === 'fail') return r.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: false, message: '처리에 실패했어요.' }) });
      const out = body.action === 'restoreOrg' ? { ok: true, alive: false, paidUntilStr: '2026-12-22' } : { ok: true, withdrawnAt: NOW };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(out) });
    }
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
    return r.abort();
  });
  await p.goto('file:///' + (opt.old ? OLD_FILE : COS_ROOT + '/index.html'), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof openWithdrawModal === 'function', {}, { timeout: 25000 });
  await p.evaluate((biz) => {
    window._userBizType = biz; window._userUid = 'U1';
    window._auth = { currentUser: { uid: 'U1', isAnonymous: false, getIdToken: async function () { return 'tok'; } } };
    window._authFns = { signOut: function () { try { sessionStorage.setItem('__signout', '1'); } catch (e) {} } };
    window.logout = function () { try { sessionStorage.setItem('__logout', '1'); } catch (e) {} };
    try { window.tabAuthOk = function () { return true; }; } catch (e) {}
    try { sessionStorage.clear(); } catch (e) {}
  }, opt.biz || 'academy');
  p.__ctx = ctx;
  return p;
}
const wd = async (p, mode, clicks) => {
  p.__mode = mode;
  await p.evaluate((c) => { openWithdrawModal(); document.getElementById('wd-confirm').value = '탈퇴'; for (let i = 0; i < c; i++) doWithdraw(); }, clicks || 1);
};
(async () => {
  const b = await chromium.launch();
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    console.log('\n════ ① 탈퇴 — ' + biz);
    /* 실패 */
    let p = await boot(b, { biz });
    await wd(p, 'fail', 2);
    await p.waitForTimeout(500);
    let st = await p.evaluate(() => ({ err: (document.getElementById('wd-err') || {}).innerText, open: !!document.getElementById('wd-modal'), btn: (document.querySelector('#wd-modal button[onclick="doWithdraw()"]') || {}).disabled, lo: sessionStorage.getItem('__logout'), w: window.__writes.length }));
    say(/^탈퇴를 확인하지 못했어요\. 잠시 뒤 다시 해 주세요\./.test(st.err || '') && st.open && st.btn === false && !st.lo, '실패 → 「탈퇴를 확인하지 못했어요」 · 창 그대로 · 단추 다시 · 로그인 그대로', JSON.stringify(st).slice(0, 110));
    say(p.__api.length === 1 && p.__api[0].action === 'withdrawSelf' && p.__api[0].confirm === '탈퇴' && !('uid' in p.__api[0]), '두 번 눌러도 요청 하나 · withdrawSelf · uid 안 보냄', JSON.stringify(p.__api));
    say(st.w === 0, '브라우저에서 users 직접 쓰기 0', st.w);
    await p.__ctx.close();
    /* 시간 초과 */
    p = await boot(b, { biz });
    await p.evaluate(() => { WD_TIMEOUT_MS = 400; });
    await wd(p, 'hang');
    const mid = await p.evaluate(() => { const bt = document.querySelector('#wd-modal button[onclick="doWithdraw()"]'); return [bt.disabled, bt.innerText]; });
    await p.waitForTimeout(900);
    st = await p.evaluate(() => ({ err: (document.getElementById('wd-err') || {}).innerText, lo: sessionStorage.getItem('__logout'), btn: document.querySelector('#wd-modal button[onclick="doWithdraw()"]').disabled }));
    say(mid[0] === true && /확인하는 중/.test(mid[1]), '답 기다리는 동안 단추 잠김(「확인하는 중…」)', JSON.stringify(mid));
    say(/^탈퇴를 확인하지 못했어요\. 잠시 뒤 다시 해 주세요\.$/.test(st.err || '') && !st.lo && st.btn === false, '시간 초과 → 같은 글 · 로그인 그대로', JSON.stringify(st));
    await p.__ctx.close();
    /* 성공 */
    p = await boot(b, { biz });
    const nav = p.waitForEvent('framenavigated', { timeout: 5000 }).catch(() => null);
    await wd(p, 'ok');
    await nav; await p.waitForTimeout(300);
    st = await p.evaluate(() => ({ a: sessionStorage.getItem('__alert'), so: sessionStorage.getItem('__signout'), lo: sessionStorage.getItem('__logout') }));
    say(/탈퇴 처리했습니다/.test(st.a || '') && /자료는 지우지 않고 보관합니다/.test(st.a || '') && st.so === '1' && st.lo === '1', '성공 → 안내(종전 글 그대로) · 로그아웃 · 새로 받기', JSON.stringify(st).slice(0, 100));
    say(p.__errs.length === 0, '페이지 오류 0', JSON.stringify(p.__errs));
    await p.__ctx.close();
  }

  console.log('\n════ ② 마스터 화면');
  {
    const p = await boot(b, {});
    const r = await p.evaluate(async () => {
      let root = document.getElementById('master-root'); if (!root) { root = document.createElement('div'); root.id = 'master-root'; document.body.appendChild(root); }
      ['login-screen'].forEach((id) => { const e = document.getElementById(id); if (e) e.style.display = 'none'; });
      root.style.display = 'block'; root.style.maxWidth = '360px';
      await loadSignupUsers(); drawMasterPanel();
      const t = root.innerText.replace(/\s+/g, ' ');
      const rows = Array.from(root.querySelectorAll('.mst-wd')).map((e) => e.innerText.replace(/\s+/g, ' '));
      const btns = Array.from(root.querySelectorAll('button')).filter((x) => /되살리기/.test(x.innerText)).length;
      const ov = Array.from(root.querySelectorAll('.mst-wd button')).map((x) => { const q = x.getBoundingClientRect(); return q.right <= 360 + 0.5 && q.left >= 0; });
      const esc = root.innerHTML.indexOf('가온<b>학원</b>') < 0 && t.indexOf('가온<b>학원</b>') >= 0;
      return { cnt: (document.getElementById('mst-wd-count') || {}).innerText, rows, btns, ov, esc, sw: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    say(r.cnt === '🚪 탈퇴 2곳(예전 1곳)', '목록 위 「탈퇴 2곳(예전 1곳)」', r.cnt);
    say(r.rows.join(' | ') === '탈퇴 12-27 ↩ 되살리기 | 탈퇴(예전) ↩ 되살리기', '「탈퇴 12-27」 · 「탈퇴(예전)」', r.rows.join(' | '));
    say(r.btns === 2, '되살리기는 탈퇴한 업체에만(2)', r.btns);
    say(r.esc, '업체 이름 이스케이프(<b> 가 글자로)', r.esc);
    say(r.ov.every(Boolean) && r.sw <= 0, '360 에서 되살리기 단추 넘침 0', JSON.stringify(r.ov) + ' ' + r.sw);
    const before = await p.evaluate(() => window.__calls.filter((c) => c === 'getDocs users').length);
    await p.evaluate(async () => { const bt = Array.from(document.querySelectorAll('#master-root .mst-wd button'))[0]; bt.click(); await new Promise((x) => setTimeout(x, 400)); });
    const after = await p.evaluate(() => ({ conf: window.__conf, a: (window.__a || []).slice(-1)[0], n: window.__calls.filter((c) => c === 'getDocs users').length }));
    say(after.conf === '가온<b>학원</b> 을(를) 다시 쓰게 할까요? 이용 기간은 그대로예요(2027-01-16까지)', '확인 글 「○○ 을(를) 다시 쓰게 할까요? 이용 기간은 그대로예요(…까지)」', after.conf);
    const ra = p.__api.find((x) => x.action === 'restoreOrg');
    say(ra && ra.uid === 'U1' && after.n === before + 1, 'restoreOrg(uid U1) · 성공 뒤 목록 새로 받기', JSON.stringify(ra) + ' ' + before + '→' + after.n);
    say(/만료|연장/.test(after.a || ''), '기간 끝 응답이면 「연장」 안내', after.a);
    const lg = await p.evaluate(() => { const src = String(masterBillingLog); return /withdraw:'탈퇴'/.test(src) && /restore:'되살리기'/.test(src); });
    say(lg, '기록 화면 글자 탈퇴·되살리기', lg);
    say(p.__errs.length === 0, '페이지 오류 0', JSON.stringify(p.__errs));
    await p.__ctx.close();
  }

  console.log('\n════ ③ 옛 판(' + OLD_REF + ') 대조');
  {
    const p = await boot(b, { old: true });
    const nav0 = p.waitForEvent('framenavigated', { timeout: 5000 }).catch(() => null);
    await wd(p, 'ok');
    await nav0; await p.waitForTimeout(300);
    const w = await p.evaluate(() => (sessionStorage.getItem('__upd') || '').split('|').filter(Boolean));
    say(p.__api.length === 0 && w.some((x) => /^update users\/U1 \{"withdrawn":true,"withdrawnAt":\d+\}$/.test(x)), '옛 판: 브라우저가 users/U1 에 withdrawn·withdrawnAt(폰 시계) 직접 씀 · 서버 0', JSON.stringify(w).slice(0, 100));
    await p.__ctx.close();
    const q = await boot(b, { old: true });
    const r = await q.evaluate(async () => { let root = document.getElementById('master-root'); if (!root) { root = document.createElement('div'); root.id = 'master-root'; document.body.appendChild(root); } await loadSignupUsers(); drawMasterPanel(); return [/탈퇴 12-27|탈퇴\(예전\)/.test(root.innerText) || !!root.querySelector('.mst-wd'), !!document.getElementById('mst-wd-count')]; });
    say(r[0] === false && r[1] === false, '옛 판: 마스터 목록에 탈퇴 표시 0(이용 중처럼 보임)', JSON.stringify(r));
    await q.__ctx.close();
  }
  await b.close();
  try { fs.unlinkSync(OLD_FILE); } catch (e) {}
  console.log('\n' + (bad ? '✘ 실패 ' + bad + ' / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})();
