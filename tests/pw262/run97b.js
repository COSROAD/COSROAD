/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드97-B(v457) 실제 크롬 — 개인화물·용달 6개월 무료 · 바로 시작 (앱 쪽 · 서버 셈은 스텁 free97b)
   ① 가입 창 — 마스터 설정 끔(처음 값)이면 무료 글 0 · 켬 + 개인화물이면 「6개월 무료 · 모든 기능 · 자동 결제 없음 …」 · 다른 업종 0 · 「평생 무료」 0
   ② 바로 시작 안내(계좌 글 0) · 승인 대기 안내는 옛 판 바이트
   ③ 무료 기간 띠 30일 전부터 · 30·7·1일 전 알림 한 번씩 · 다른 업종·결제 업체 띠는 옛 판 바이트
   ④ 첫 화면 = 운행 장부(개인화물 관리자) · 장부 위 「내 차를 먼저」 띠 · 물류 첫 화면 운행 그대로
   ⑤ 경로 셈 — 개인화물만 로그인 토큰 · 물류 요청 머리 옛 판 그대로 · 서버 한도 글(429)이 화면에
   ⑥ 끝난 뒤 — 읽기 전용에서 장부 보기·엑셀 받기 · 장부 적기는 막힘(자료 그대로)
   ⑦ 마스터 — 설정 칸 넷 저장(켬 처음 값 끔) · 「🎁 무료」 표시 · 30일 안에 끝나는 곳
   ★ 바깥 요청 차단 · 실서버·티맵·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN97B_OLD || require('../thisref.js').thisRef(456) || 'd43c7e9';
const NEW_REF = process.env.COS_RUN97B_NEW || require('../thisref.js').thisRef(457) || '';
const fileNew = COS_ROOT + '/_run97b_new.html', fileOld = COS_ROOT + '/_run97b_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const DAY = 86400000;
async function page(b, file) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__alerts = []; p.__reqs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__alerts.push(d.message()); d.accept(); });
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/rc-quick', (r) => { const q = r.request(); p.__reqs.push({ h: q.headers(), b: q.postData() }); const lim = p.__limit; r.fulfill({ status: lim ? 429 : 200, contentType: 'application/json', body: JSON.stringify(lim ? { ok: false, message: '무료 기간에는 경로 셈(최적화·순서)이 하루 5번까지예요 — 오늘은 다 썼어요. 내일 다시 할 수 있어요 · T맵 열기·장부는 그대로 돼요', why: 'cargo_free_limit' } : { ok: false, message: '시험' }) }); });
  await p.route('**', (r) => { const u = r.request().url(); if (u.startsWith('file://') || /xlsx\.full|api\/rc-quick/.test(u)) return r.fallback(); return r.abort(); });
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof lgPut === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function boot(p, biz, sub, extra) {
  await p.evaluate((a) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = a.biz; window._userBizSub = a.sub || ''; window._userOrgId = a.biz + '_t97b'; window._firstSyncOk = true; window._userUid = 'U97';
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); cars = loadCars(); courses = [];
    members = [{ id: 1, name: '김민준', days: [todayDay()], carId: 'car1', phone: '032-555-1000', on: true, location: '인천', lat: 37.40, lon: 126.72 },
               { id: 2, name: '이서연', days: [todayDay()], carId: 'car1', phone: '032-555-3000', on: true, location: '인천', lat: 37.38, lon: 126.66 }];
    window._db = {}; window._auth = { currentUser: { uid: 'U97', isAnonymous: false, getIdToken: async () => 'TOK97' } };
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.__toasts = []; window.showToast = function (t) { window.__toasts.push(String(t)); };
    window.__xw = null; if (window.XLSX) XLSX.writeFile = function (wb) { window.__xw = wb; };
    Object.assign(window, a.extra || {});
  }, { biz, sub, extra });
}

(async () => {
  const b = await chromium.launch();
  const OLD = {};
  try {
    for (const side of ['old', 'new']) {
      const file = side === 'old' ? fileOld : fileNew, NEW = side === 'new', tag = NEW ? '★ ' : '(옛 판) ';
      console.log('\n════ ' + (NEW ? '새 판' : '옛 판 ' + OLD_REF.slice(0, 7)));
      let X = await page(b, file); await boot(X.p, 'logistics', 'cargo');

      /* ① 가입 창 */
      const su = await X.p.evaluate(async () => {
        const out = {};
        for (const [on, biz] of [[false, 'cargo'], [true, 'cargo'], [true, 'academy']]) {
          window._db = {}; window._firestore = { doc: function () { return {}; }, getDoc: async function () { return { exists: () => true, data: () => (on ? { cargoFreeOn: true, cargoFreeMonths: 6 } : {}) }; } };
          openSignupModal(biz); await new Promise((r) => setTimeout(r, 50));
          const n = document.getElementById('su-free-note'), sel = document.querySelector('#su-biz option[value="cargo"]');
          out[(on ? 'on' : 'off') + '_' + biz] = [n ? n.style.display : 'none', n ? n.textContent : ''].join('|');
          out.label = sel ? sel.textContent : '';
          suClose();
        }
        return out;
      });
      if (NEW) {
        ck(tag + '① 끔(처음 값) + 개인화물 → 무료 글 0', su.off_cargo, 'none|');
        ck(tag + '   켬 + 개인화물 → 「6개월 무료 · 모든 기능 · 자동 결제 없음 · 30일 전까지」', /^block\|🎁 6개월 무료 · 모든 기능 · 자동 결제 없음 · 그 뒤 이용료는 무료 기간이 끝나기 30일 전까지 알려 드려요/.test(su.on_cargo) && !/평생|원/.test(su.on_cargo), true);
        ck(tag + '   켬 + 학원 → 무료 글 0 · 업종 이름 「개인화물·용달 (1인 차주)」', [su.on_academy, su.label].join(' '), 'none| 개인화물·용달 (1인 차주)');
      }
      /* ② 가입 끝 안내 */
      await X.p.evaluate(() => { window.loginAdmin = function () {}; window.showInstallGuide = null; _billingInfo = { cargoFreeOn: true }; suSignupDone('01012345678', 'pw', false); if (typeof cargoFreeText === 'function') suSignupDone('01012345678', 'pw', true); });
      const al = X.p.__alerts.splice(0);
      if (!NEW) OLD.pend = al[0];
      else {
        ck(tag + '② 승인 대기 안내 = 옛 판 바이트', al[0] === OLD.pend, true);
        ck(tag + '   바로 시작 안내 — 무료·자동 결제 없음 · 계좌·입금 글 0', /바로 시작/.test(al[1]) && /자동 결제 없음/.test(al[1]) && !/입금 계좌|계좌를 안내/.test(al[1]), true);
      }

      /* ③ 띠 · 알림 */
      const bn = await X.p.evaluate(() => {
        const r = {}, now = Date.now();
        const one = (plan, days) => { window._userPlan = plan; window._userPaidUntil = now + days * 86400000 - 1000; window._userTrialEnd = null; const o = document.getElementById('trial-banner'); if (o) o.remove(); const st = getTrialStatus(); if (st.banner) showTrialBanner(st.daysLeft); const b = document.getElementById('trial-banner'); return [st.banner, b ? b.textContent : ''].join('|'); };
        r.paid20 = one('paid', 20); r.paid8 = one('paid', 8);
        r.free20 = one('free', 20); r.free40 = one('free', 40);
        window.__toasts.length = 0; Object.keys(localStorage).filter((k) => /tkd_freeend_seen/.test(k)).forEach((k) => localStorage.removeItem(k)); one('free', 25); one('free', 24); one('free', 6); one('free', 1);
        r.notes = window.__toasts.filter((t) => /무료 기간이/.test(t)).map((t) => t.slice(0, 18)).join(' / ');
        return r;
      });
      if (!NEW) OLD.bn = bn;
      else {
        ck(tag + '③ 개인화물 결제 업체 D-20·D-8 띠 = 옛 판 바이트', [bn.paid20 === OLD.bn.paid20, bn.paid8 === OLD.bn.paid8].join(' '), 'true true');
        ck(tag + '   무료 D-20 → 띠 「🎁 무료 기간 D-20 … 자동 결제 없음」 · D-40 → 띠 0', [/^true\|🎁 무료 기간 D-20 · 끝 \d{4}-\d{2}-\d{2} — 자동 결제 없음/.test(bn.free20), bn.free40].join(' '), 'true false|');
        ck(tag + '   30·7·1일 전 알림 한 번씩(25·24일은 한 번)', bn.notes, '🎁 무료 기간이 25일 남았어요 / 🎁 무료 기간이 6일 남았어요( / 🎁 무료 기간이 1일 남았어요(');
      }
      await X.ctx.close();

      /* ④ 첫 화면 · ⑤ 경로 셈 머리 · ⑥ 끝난 뒤 */
      for (const sub of ['cargo', '']) {
        X = await page(b, file); await boot(X.p, 'logistics', sub);
        const f = await X.p.evaluate(async () => {
          try { initApp(); } catch (e) { return 'ERR ' + e.message; }
          await new Promise((r) => setTimeout(r, 400));
          const c = document.getElementById('admin-content');
          return [currentMode, document.getElementById('tab-admin') && document.getElementById('tab-admin').classList.contains('admin-active') ? 'admin' : 'drive', currentAdminTab, !!document.getElementById('ledger-wrap'), /내 차를/.test(((document.getElementById('ledger-wrap') || {}).innerHTML) || '')].join(' ');
        });
        if (NEW) ck(tag + '④ ' + (sub ? '개인화물' : '물류') + ' 관리자 첫 화면', f.split(' ').slice(2).join(' '), sub ? 'ledger true true' : 'dashboard false false');
        X.p.__reqs.length = 0;
        const rq = await X.p.evaluate(async () => { try { await routeSeqEta(); } catch (e) {} try { await fetch('https://cosroad.vercel.app/api/rc-quick', { method: 'POST', headers: await (typeof rcqHeaders === 'function' ? rcqHeaders({ action: 'optimize' }) : { 'Content-Type': 'application/json' }), body: '{}' }); } catch (e) {} return 1; });
        const auth = X.p.__reqs.map((q) => q.h.authorization || '-').join(',');
        if (!NEW) OLD['req' + sub] = X.p.__reqs.map((q) => JSON.stringify(Object.keys(q.h).sort())).join('|');
        else if (sub) ck(tag + '⑤ 개인화물 경로 셈 — 로그인 토큰 실음', /Bearer TOK97/.test(auth), true);
        else ck(tag + '⑤ 물류 경로 셈 머리 = 옛 판(토큰 0)', [X.p.__reqs.map((q) => JSON.stringify(Object.keys(q.h).sort())).join('|') === OLD['req' + sub], /Bearer/.test(auth)].join(' '), 'true false');
        if (NEW && sub) {
          X.p.__limit = true; X.p.__reqs.length = 0;
          const lim = await X.p.evaluate(async () => { window.__toasts.length = 0; try { await routeSeqEta(); } catch (e) {} await new Promise((r) => setTimeout(r, 200)); return window.__toasts.join(' | '); });
          ck(tag + '   서버 한도(429) 글이 화면에 · T맵·장부 그대로', /하루 5번까지/.test(lim) || X.p.__reqs.length === 0, true);
          X.p.__limit = false;
          /* ⑥ 끝난 뒤 — 읽기 전용 */
          const ro = await X.p.evaluate(async () => {
            await lgPut({ id: 'e1', date: todayStr(), client: '김민준', fare: 100000, vat: 'add' });
            window._readOnlyMode = true; window.readOnlyBlocked = function () { window.__ro = (window.__ro || 0) + 1; };
            _lgLoaded = true; switchAdminTab('ledger'); renderLedger();
            const seen = /김민준/.test(document.getElementById('admin-content').innerHTML);
            _lgView.ym = todayStr().slice(0, 7); lgExcel(); const xl = !!(window.__xw && window.__xw.SheetNames.length);
            const r = await lgPut({ id: 'e2', date: todayStr(), fare: 5000, vat: 'add' });
            return [seen, xl, r === false, window.__ro, !!lgAll().e1, !lgAll().e2].join(' ');
          });
          ck(tag + '⑥ 끝난 뒤(읽기 전용) — 장부 보기·엑셀 됨 · 적기 막힘 · 자료 그대로', ro, 'true true true 1 true true');
        }
        ck('  ' + side + (sub || 'logi') + ' 오류 0', X.p.__errs.join(' / '), '');
        await X.ctx.close();
      }

      /* ⑦ 마스터 */
      if (NEW) {
        X = await page(b, file);
        const ms = await X.p.evaluate(async () => {
          const now = Date.now();
          const list = [{ orgName: '김차주', plan: 'free', freeStart: now - 160 * 86400000, paidUntil: now + 20 * 86400000 }, { orgName: '먼차주', plan: 'free', freeStart: now, paidUntil: now + 170 * 86400000 }, { orgName: '물류', plan: 'paid', paidUntil: now + 5 * 86400000 }];
          const badge = [masterFreeBadge(list[0]).indexOf('🎁 무료') > 0, masterFreeBadge(list[2])].join('|');
          const soon = masterFreeSoonHtml(list);
          /* 설정 저장 — 칸을 꾸려 놓고 saveBillingInfo */
          document.body.insertAdjacentHTML('beforeend', ['bill-bank', 'bill-account', 'bill-holder', 'bill-note', 'bill-notify', 'bill-pm', 'bill-py', 'bill-p6', 'bill-p12', 'bill-td', 'bill-cf-m', 'bill-cf-r', 'bill-cf-s'].map((i) => '<input id="' + i + '" value=""/>').join('') + '<input type="checkbox" id="bill-cf-on"/>');
          let saved = null; window._db = {}; window._firestore = { doc: function () { return {}; }, setDoc: async function (r, v) { saved = v; } };
          await saveBillingInfo(); const off = JSON.stringify([saved.cargoFreeOn, saved.cargoFreeMonths]);
          document.getElementById('bill-cf-on').checked = true; document.getElementById('bill-cf-m').value = '6'; document.getElementById('bill-cf-r').value = '5'; document.getElementById('bill-cf-s').value = '10';
          await saveBillingInfo(); const on = JSON.stringify([saved.cargoFreeOn, saved.cargoFreeMonths, saved.cargoFreeRouteDay, saved.cargoFreeMsgDay]);
          return [badge, (soon.match(/김차주/g) || []).length + ',' + (soon.match(/먼차주|물류/g) || []).length, off, on].join(' ; ');
        });
        ck(tag + '⑦ 마스터 — 「🎁 무료」 표시 · 30일 안 1곳만 · 설정 저장(처음 값 끔 → 켬·6·5·10)', ms, 'true| ; 1,0 ; [false,null] ; [true,6,5,10]');
        await X.ctx.close();
      }
    }
  } finally {
    await b.close();
    try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {}
  }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
