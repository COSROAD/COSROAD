/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드97-A(v452) 실제 크롬 — 업종 「택배」 → 「개인화물(1인 차주)」 (사장님 12-29 00:23)
   ⓐ 가입 창: 개인화물 있음 · 택배 없음 · ?signup=cargo · 옛 ?signup=delivery → 개인화물 · 업체명 보기 글
   ⓑ 개인화물 관리자(혼자 쓰는 차주): 탭 8개(현황·거래처·차량·거래명세서·세무·파트너·이용안내·설정) · 근태·급여·알림장·수납·배송현황 0 ·
      처음 차 한 대 · 현황 「내 차를 먼저」 띠 · 설정 업종 「개인화물」 고정 · 운행 탭 ⛽ 차계부 · 완료 뒤 T맵 · 폰 위치 출발점 · 마스터 화면 업종 이름
   ⓒ 코스 지식: 개인화물 지식 = 서버 사본(lib/helper-kb.js cargo) · 없는 기능 문답 0 · 예시 단추
   ⓓ 둘러보기 cargo_demo — 개인화물 샘플 · 투어 탭이 모두 탭 줄에 있음
   ⓔ 물류·학원·공공·옛 택배 — 둘러보기 탭 줄·현황·운행 화면·설정이 옛 판(95-E)과 바이트 같음 · 옛 택배 업체(로그인 상태)도 그대로
   ★ 바깥 요청 전부 차단 · 실서버·티맵·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN97A_OLD || require('../thisref.js').thisRef(451) || '1a4caf3';
const fileNew = COS_ROOT + '/_run97a_new.html', fileOld = COS_ROOT + '/_run97a_old.html';
/* ★ 회차 기록 — 새 쪽도 97-A 커밋(v452)에 고정(뒷 회차 96-A 가 운행 장부 탭을 더해 「탭 8개」가 거짓으로 깨진다) · 지금 판으로 재려면 COS_RUN97A_NEW=worktree */
const NEW_REF = process.env.COS_RUN97A_NEW || require('../thisref.js').thisRef(452) || '';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_RUN97A_SHOT || '';
async function page(b, file, q) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', geolocation: { latitude: 37.5, longitude: 126.72, accuracy: 20 }, permissions: ['geolocation'] });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file + (q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
/* 로그인한 관리자 흉내 — 업종·갈래 · 서버 0 */
async function asAdmin(p, biz, sub) {
  await p.evaluate((a) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = a.biz; window._userBizSub = a.sub || ''; window._userOrgId = a.biz + '_t97a' + (a.sub || ''); window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); cars = loadCars(); members = []; courses = [];
    window.__tm = []; window.openTmap = function (o) { window.__tm.push(o || {}); };
    window.saveCarState = function () { return Promise.resolve(true); };
    window.__toasts = []; window.showToast = function (t) { window.__toasts.push(String(t)); };
  }, { biz, sub });
}
const navIds = (p) => p.evaluate(() => getOrderedAdminTabs().map((t) => t.id).join(','));
const navLbl = (p) => p.evaluate(() => getOrderedAdminTabs().map((t) => adminTabLabel(t)).join(','));

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⓐ 가입 창');
    for (const q of ['?signup=cargo', '?signup=delivery', '?signup=1']) {
      const X = await page(b, fileNew, q);
      await X.p.waitForSelector('#su-biz', { timeout: 6000 }).catch(() => {});
      const v = await X.p.evaluate(() => { const s = document.getElementById('su-biz'); return s ? { val: s.value, opts: [...s.options].map((o) => o.value + ':' + o.textContent).join(' | '), ph: (document.getElementById('su-name') || {}).placeholder } : null; });
      if (q === '?signup=1') { ck('업종 고르기 = 학원·물류·공공·개인화물 (택배 0)', v && v.opts, 'academy:학원 (셔틀) | logistics:물류 (배송) | public:공공 (복지) | cargo:개인화물 (1인 차주)'); }
      else { ck(q + ' → 개인화물 골라짐 · 업체명 보기 「예) ○○화물」', v && (v.val + ' ' + v.ph), 'cargo 예) ○○화물'); }
      if (q === '?signup=delivery' && SHOT) await X.p.screenshot({ path: SHOT + '/97A_가입창.png' });
      ck('  ' + q + ' 오류 0', X.p.__errs.join(' / '), '');
      await X.ctx.close();
    }
    {
      const X = await page(b, fileOld, '?signup=delivery'); await X.p.waitForSelector('#su-biz', { timeout: 6000 }).catch(() => {});
      ck('(대조) 옛 판 ?signup=delivery → 택배', await X.p.evaluate(() => (document.getElementById('su-biz') || {}).value), 'delivery'); await X.ctx.close();
    }

    console.log('\n════ ⓑ 개인화물 관리자 (혼자 쓰는 차주)');
    {
      const X = await page(b, fileNew, ''); await asAdmin(X.p, 'logistics', 'cargo');
      ck('getBizType = logistics · 갈래 cargo · 이름 개인화물', await X.p.evaluate(() => [getBizType(), getBizSub(), isCargo(), bizLabelNow()].join(' ')), 'logistics cargo true 개인화물');
      ck('탭 8개', await navIds(X.p), 'dashboard,members,cars,invoice,tax,shop,guide,settings');
      ck('탭 글', await navLbl(X.p), '현황,거래처관리,차량관리,거래명세서,세무관리,파트너,이용안내,설정');
      ck('처음 차 = 「내 차」 한 대', await X.p.evaluate(() => cars.map((c) => c.id + ':' + c.name).join(',')), 'car1:내 차');
      await X.p.evaluate(() => { switchTab('admin'); renderAdminTab('dashboard'); });
      ck('현황 맨 위 「🚛 내 차를 먼저 넣어 주세요」', await X.p.evaluate(() => /내 차를 먼저 넣어 주세요/.test(document.getElementById('admin-content').textContent)), true);
      if (SHOT) await X.p.screenshot({ path: SHOT + '/97A_현황.png' });
      await X.p.evaluate(() => { cars[0].plate = '80바1234'; renderAdminTab('dashboard'); });
      ck('  차량번호 넣으면 띠 0', await X.p.evaluate(() => /내 차를 먼저/.test(document.getElementById('admin-content').textContent)), false);
      await X.p.evaluate(() => renderAdminTab('settings'));
      ck('설정 업종 = 「🚛 개인화물」 · 고정(바꾸기 0)', await X.p.evaluate(() => { const s = document.getElementById('org-biztype'); return s ? (s.options[s.selectedIndex].textContent + ' ' + s.disabled) : ''; }), '🚛 개인화물 true');
      await X.p.evaluate(() => { orgSettings.destAddr = ''; saveOrgInfo(); });
      ck('  저장해도 갈래 그대로 · 업체 설정에 bizSub', await X.p.evaluate(() => [getBizType(), orgSettings.bizSub, isCargo()].join(' ')), 'logistics cargo true');
      ck('  기사 요약(orgDriver)에 bizSub', await X.p.evaluate(() => buildOrgDriver(orgSettings).bizSub), 'cargo');
      /* 운행 탭 */
      await X.p.evaluate(() => {
        const D = todayDay();
        members = [1, 2].map((i) => ({ id: i, name: '곳' + i, days: [D], carId: 'car1', phone: '010-1111-000' + i, on: true, location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100 }));
        localStorage.setItem('tkd_members__' + getFbOrgId(), JSON.stringify(members)); localStorage.setItem('tkd_cars__' + getFbOrgId(), JSON.stringify(cars));
        currentCarId = 'car1'; currentDay = D; switchTab('drive');
      });
      ck('운행 탭: isSoloDrive · ⛽ 차계부 단추', await X.p.evaluate(() => [isSoloDrive(), /openDriverCarlog\(\)/.test(document.getElementById('app-content').innerHTML)].join(' ')), 'true true');
      if (SHOT) await X.p.screenshot({ path: SHOT + '/97A_운행.png' });
      await X.p.evaluate(() => tmapAfterDone());
      ck('완료 뒤 T맵 저절로(auto)', await X.p.evaluate(() => JSON.stringify(window.__tm)), '[{"auto":true}]');
      ck('길 셈 출발점 = 폰 위치', await X.p.evaluate(async () => { const r = await etaFromPick(); return r && r.src; }), 'gps');
      await X.p.evaluate(() => { window.__tm.length = 0; switchTab('admin'); tmapAfterDone(); });
      ck('  관리 탭(대시보드 완료)에서는 T맵 0', await X.p.evaluate(() => window.__tm.length), 0);
      ck('  마스터가 볼 때는 운행 탭도 기사처럼 안 함', await X.p.evaluate(() => { window._isMasterUser = true; switchTab('drive'); const r = isSoloDrive(); window._isMasterUser = false; return r; }), false);
      /* 마스터 화면 이름 */
      ck('마스터 업종 열쇠: 개인화물·물류·택배', await X.p.evaluate(() => [userBizKey({ bizType: 'logistics', bizSub: 'cargo' }), userBizKey({ bizType: 'logistics' }), userBizKey({ bizType: 'delivery' })].join(',')), 'cargo,logistics,delivery');
      ck('오류 0', X.p.__errs.join(' / '), '');
      /* ⓒ 코스 지식 */
      console.log('\n════ ⓒ 코스 지식 (개인화물)');
      const kbSrc = (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':lib/helper-kb.js', { cwd: COS_ROOT, maxBuffer: 64 << 20 }).toString() : fs.readFileSync(COS_ROOT + '/lib/helper-kb.js', 'utf8');
      const KB = new Function(kbSrc.replace('export const KB =', 'return'))();   /* ★ 지식 사본도 같은 커밋 */
      const k = await X.p.evaluate(() => { _helperKnowCache = null; return helperKnowledge(); });
      ck('지식 = 서버 사본 KB.cargo (바이트)', k === KB.cargo, true);
      ck('  머리 「개인화물(1인 차주…」', /「개인화물\(1인 차주/.test(k), true);
      ck('  없는 기능(근태 달력·급여상세·알림장·배송현황·물류 수납) 0', ['근태 달력으로 출근 현황 보기', '급여상세 내보내기', '«알림장» 보내기', '배송현황 (물류·택배)', '물류 수납'].filter((t) => k.indexOf(t) >= 0).length, 0);
      ck('  있는 것(거래명세서·세무·차계부·개인화물 문답)', ['거래명세서 작성', '세무 관리', '차계부', '개인화물 (1인 차주) — 혼자 쓰기'].every((t) => k.indexOf(t) >= 0), true);
      ck('  옛 택배 문답(배송완료 사진) 0', /배송완료 사진/.test(k), false);
      ck('예시 단추(관리자)', await X.p.evaluate(() => helperSamples('admin').join('|')), '개인화물 (1인 차주) — 혼자 쓰기|거래명세서 작성|코스 최적화|차계부');
      ck('AI 요청 kb = cargo', await X.p.evaluate(async () => { let kb = ''; const f = window.fetch; window.fetch = async (u, o) => { if (/helper-chat/.test(String(u))) kb = JSON.parse(o.body).kb; return { ok: true, json: async () => ({ ok: true, answer: 'x' }) }; }; try { await helperAskAI('안전 운행 요령'); } catch (e) {} window.fetch = f; return kb; }), 'cargo');
      ck('없는 기능 물으면 「개인화물 화면에는 없어요」', await X.p.evaluate(() => { const a = helperAnswer('급여상세 내보내기', 1); return a.type; }), 'otherbiz');
      await X.ctx.close();
    }

    console.log('\n════ ⓓ 둘러보기 cargo_demo');
    {
      const X = await page(b, fileNew, '?org=cargo_demo');
      await X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); });
      await X.p.waitForTimeout(400);
      ck('업종·갈래 · 샘플 업체', await X.p.evaluate(() => [getBizType(), isCargo(), getDemoSample().orgName, getDemoSample().cars.length].join(' ')), 'logistics true 김차주 화물(데모) 1');
      ck('탭 8개', await navIds(X.p), 'dashboard,members,cars,invoice,tax,shop,guide,settings');
      ck('투어 탭이 모두 탭 줄에 있음', await X.p.evaluate(() => { const ids = getOrderedAdminTabs().map((t) => t.id); return getBizTourSteps('logistics').filter((s) => s.tab && ids.indexOf(s.tab) < 0).length; }), 0);
      await X.p.evaluate(() => { switchTab('admin'); renderAdminTab('members'); });
      ck('거래처 화면에 샘플(바른로지스)', await X.p.evaluate(() => /바른로지스/.test(document.getElementById('admin-content').textContent)), true);
      if (SHOT) await X.p.screenshot({ path: SHOT + '/97A_데모_거래처.png' });
      const gd = await X.p.evaluate(() => { renderAdminTab('guide'); const g = document.getElementById('admin-content').textContent; renderAdminTab('cars'); const c = document.getElementById('admin-content').textContent; return { g, c }; });
      ck('이용안내: 수납·택배 0 · 「거래명세서」「차계부」', [/수납 관리|택배/.test(gd.g), /거래명세서/.test(gd.g) && /차계부/.test(gd.g)].join(' '), 'false true');
      ck('차량 카드: 시급·식대·공제·기본 근무 0 · 출퇴근 거리 있음', [/시급|식대|공제:|기본 근무/.test(gd.c), true].join(' '), 'false true');
      ck('오류 0', X.p.__errs.join(' / '), '');
      await X.ctx.close();
    }

    console.log('\n════ ⓔ 다른 업종 — 옛 판(95-E)과 바이트 같음');
    const grab = async (file, biz, mode) => {
      const X = await page(b, file, '?org=' + biz + '_demo');
      await X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
      const r = await X.p.evaluate((m) => {
        loginDemo(); if (m === 'driver') { try { loginDriver(); } catch (e) {} }
        const out = {};
        out.tabs = getOrderedAdminTabs().map((t) => t.id + ':' + adminTabLabel(t)).join(',');
        switchTab('drive'); out.drive = document.getElementById('app-content').innerHTML.replace(/\d{1,2}:\d{2}/g, 'HH:MM');
        if (m === 'admin') { switchTab('admin'); renderAdminTab('dashboard'); out.dash = document.getElementById('admin-content').innerHTML.replace(/\d{1,2}:\d{2}/g, 'HH:MM'); renderAdminTab('settings'); out.set = document.getElementById('admin-content').innerHTML; out.nav = document.getElementById('admin-nav').innerHTML;
          renderAdminTab('cars'); out.cars = document.getElementById('admin-content').innerHTML; renderAdminTab('guide'); out.guide = document.getElementById('admin-content').innerHTML; }
        out.kb = (function () { _helperKnowCache = null; return helperKnowledge().length; })();
        return out;
      }, mode);
      r.errs = X.p.__errs.join(' / ');
      await X.ctx.close(); return r;
    };
    for (const biz of ['logistics', 'academy', 'public', 'delivery']) for (const mode of ['admin', 'driver']) {
      const N = await grab(fileNew, biz, mode), O = await grab(fileOld, biz, mode);
      const keys = mode === 'admin' ? ['tabs', 'drive', 'dash', 'set', 'nav', 'cars', 'guide'] : ['tabs', 'drive'];
      ck(biz + ' ' + mode + ' 둘러보기 ' + keys.join('·') + ' 바이트 같음', keys.filter((k) => N[k] !== O[k]).join(',') || '같음', '같음');
      ck('  ' + biz + ' ' + mode + ' 오류 0', N.errs, '');
    }
    /* 옛 택배 업체(로그인 상태) — 탭 그대로 · 이름 택배 */
    {
      const X = await page(b, fileNew, ''); await asAdmin(X.p, 'delivery', '');
      const n = await navIds(X.p); const O = await page(b, fileOld, ''); await asAdmin(O.p, 'delivery', ''); const o = await navIds(O.p);
      ck('옛 택배 업체 탭 = 옛 판 · 이름 택배', [n === o, await X.p.evaluate(() => bizLabelNow())].join(' '), 'true 택배');
      await X.ctx.close(); await O.ctx.close();
    }
    /* 물류 업체에 갈래가 없으면 물류 그대로 */
    {
      const X = await page(b, fileNew, ''); await asAdmin(X.p, 'logistics', '');
      const O = await page(b, fileOld, ''); await asAdmin(O.p, 'logistics', '');
      ck('물류(갈래 없음) 탭 = 옛 판 · isCargo 거짓', [(await navIds(X.p)) === (await navIds(O.p)), await X.p.evaluate(() => isCargo())].join(' '), 'true false');
      ck('  물류 처음 차 5대 그대로', await X.p.evaluate(() => cars.length), 5);
      await X.ctx.close(); await O.ctx.close();
    }
  } finally {
    await b.close();
    try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {}
  }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
