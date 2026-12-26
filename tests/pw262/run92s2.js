/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-S2(v438) — 「보강」 낱말(학원 보강 · 공공 추가 이용) · 품목 삭제 확인 창 + 고른 품목만
   (크롬 · 진짜 SheetJS 0.18.5 · 시계 2026-12-15 KST · 바깥 요청 차단 · 실제 api 0)
   ① 학원·공공 화면·엑셀(칸 · 머리 · 아래 안내) · 물류·택배는 출결 통계 단추 0
   ② 품목 삭제: 확인 창(이름 · 품목 창 위에 보임) · 취소 = 0 · 그대로 · 앞에 더해짐 · 앞이 지워짐 · 그 품목 지워짐 · 그 품목 값 바뀜 ·
      OLD(dd6c067 · 확인 없이 차례 번호) 대조 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 190) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92S2_OLD || 'dd6c067';
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92s2_new.html', fileOld = COS_ROOT + '/_run92s2_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file, biz) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [] };
  await p.clock.install({ time: new Date('2026-12-15T10:00:00+09:00') });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderAdminTab === 'function' && typeof removeProduct === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((biz) => {
    document.getElementById('login-screen').classList.add('hide'); document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92s2';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '시험' });
    currentMode = 'admin'; window.alert = () => {};
    window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.__xw = null; XLSX.writeFile = function (wb) { window.__xw = wb; };
    window.saveProducts = function (l) { localStorage.setItem('tkd_products', JSON.stringify(l)); };
  }, biz);
  return { ctx, p, st };
}

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 「보강」 낱말 — 학원 보강 · 공공 추가 이용');
    for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
      const X = await openPage(b, fileNew, biz);
      const r = await X.p.evaluate(() => {
        members = [{ id: 1, name: '가', days: ['월'], courseId: 'c1', carId: 'car1', location: 'L', lat: 37.4, lon: 126.6, on: true }];
        localStorage.setItem('tkd_members', JSON.stringify(members));
        localStorage.setItem('tkd_attendance', JSON.stringify({ '2026-12-02': { 1: 'present' }, '2026-12-07': { 1: 'present' } }));
        localStorage.setItem('tkd_attendance_time', '{}');
        switchAdminTab('attendance'); const btn = document.getElementById('att-summary-btn');
        if (!btn) return '단추 없음';
        btn.click(); const mk = (document.getElementById('att-makeup') || {}).textContent || '';
        const foot = [...document.querySelectorAll('#att-summary-panel div')].map((d) => d.textContent).find((t) => /다니는 요일 가운데/.test(t)) || '';
        window.__xw = null; exportAttendanceExcel(); const a = XLSX.utils.sheet_to_json(window.__xw.Sheets[window.__xw.SheetNames[0]], { header: 1, defval: '' });
        return [mk, a[0].slice(-1)[0], a[1][2 + 1], a[1].slice(-1)[0], /「\(([^)]*)\)」/.exec(foot)[1]].join(' | ');
      });
      const want = { academy: '보강 · 가 보강 1회 | 보강 | ✅ (보강) | 1 | 보강', public: '추가 이용 · 가 추가 이용 1회 | 추가 이용 | ✅ (추가 이용) | 1 | 추가 이용', logistics: '단추 없음', delivery: '단추 없음' }[biz];
      ck((biz === 'public' ? '★ ' : '  ') + biz + ' 화면 줄 · 엑셀 머리 · 2일 칸 · 보강 수 · 아래 안내', r, want);
      await X.ctx.close();
    }
    {
      const O = await openPage(b, fileOld, 'public');
      ck('  (대조) OLD 공공은 「보강」', await O.p.evaluate(() => T('보강')), '보강');
      await O.ctx.close();
    }

    console.log('\n════ ② 품목 삭제 — 확인 창 · 고른 품목만');
    const P = [{ id: 'p1', name: '생수', spec: '2L', price: 1000 }, { id: 'p2', name: '라면', spec: '5입', price: 4000 }, { id: 'p3', name: '휴지', spec: '30롤', price: 15000 }];
    const job = (X, scen, old) => X.p.evaluate(async ({ P, scen }) => {
      localStorage.setItem('tkd_products', JSON.stringify(P)); window.__toasts = [];
      openProductManager();
      const shown = { open: false, title: '', top: false };
      removeProduct(1);   /* 라면 */
      const cm = document.getElementById('confirm-modal');
      if (cm && cm.style.display === 'flex') {
        shown.open = true; shown.title = (cm.querySelector('div div:nth-child(2)') || {}).textContent || '';
        const ok = document.getElementById('confirm-ok-btn'); const rc = ok.getBoundingClientRect();
        shown.top = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 2) === ok;
      }
      const L = JSON.parse(localStorage.getItem('tkd_products'));
      if (scen === 'addFront') L.unshift({ id: 'p0', name: '새품목', price: 1 });
      if (scen === 'delFront') L.splice(0, 1);
      if (scen === 'delSelf') L.splice(1, 1);
      if (scen === 'changed') L[1].price = 4500;
      if (scen && scen !== 'cancel') localStorage.setItem('tkd_products', JSON.stringify(L));
      if (shown.open) { if (scen === 'cancel') closeConfirmModal ? closeConfirmModal() : (cm.style.display = 'none'); else document.getElementById('confirm-ok-btn').click(); }
      const names = JSON.parse(localStorage.getItem('tkd_products')).map((x) => x.name + (x.price === 4500 ? '(4500)' : '')).join(',');
      return [shown.open ? '창' : '창 없음', shown.title, shown.top ? '위' : (shown.open ? '가려짐' : '-'), names, window.__toasts.slice(-1)[0] || ''].join(' | ');
    }, { P, scen });
    {
      const N = await openPage(b, fileNew, 'logistics'), O = await openPage(b, fileOld, 'logistics');
      const T = '「라면」 품목을 삭제할까요?';
      for (const [scen, want, wantOld] of [
        ['', '창 | ' + T + ' | 위 | 생수,휴지 | ', '창 없음 |  | - | 생수,휴지 | '],
        ['cancel', '창 | ' + T + ' | 위 | 생수,라면,휴지 | ', null],
        ['addFront', '창 | ' + T + ' | 위 | 새품목,생수,휴지 | ', null],
        ['delFront', '창 | ' + T + ' | 위 | 휴지 | ', null],
        ['delSelf', '창 | ' + T + ' | 위 | 생수,휴지 | 이미 지워졌거나 바뀌었어요 — 다시 확인해 주세요', null],
        ['changed', '창 | ' + T + ' | 위 | 생수,라면(4500),휴지 | 이미 지워졌거나 바뀌었어요 — 다시 확인해 주세요', null]]) {
        ck((scen ? '★ ' : '  ') + '품목 ' + (scen || '그대로'), await job(N, scen), want);
        if (wantOld) ck('    (대조) OLD — 확인 창 없이 바로 지움', await job(O, scen), wantOld);
      }
      ck('  NEW 페이지 오류 0', N.st.errs.join(' | '), '');
      await N.ctx.close(); await O.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 진짜 SheetJS · 바깥 요청 차단 — 실제 api 0');
})();
