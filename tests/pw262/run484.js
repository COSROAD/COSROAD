/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* v484(컨트롤 · b2e2ce7) 실제 크롬 — 차계부 기대값 (가짜 자료 · 바깥 차단 · 실서버 0) · 코드탭 01-02-1
   ① 기사 차계부: 맨 위 사진 단추 없음 · 「수정」 46×38 · 삭제 0 · 기록마다 수정 두 번(세 곳에서 막힘) · 관리자·증빙 기록 막힘 · 도우미 0
   ② 1인 차주(개인화물 관리자 운행 탭에서 여는 같은 창) = 번수 제한 없음
   ③ 두 기기: 수정 창이 열린 사이 다른 기기가 그 기록을 고치거나 지우면 저장 안 함(관리자 고침이 안 사라짐)
   ④ 관리자 차계부: 📷 단추 · 지난달 사진 줄 · 월말 저장 뒤 사진 물음 — 학원·공공·물류·택배 0 · 개인화물 있음
   ⑤ 옛 판(6b783af · v475) 대조: 기사 수정 단추 0 · 관리자 4업종 📷 있음 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 200) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN484_OLD || '6b783af';
const NEW_REF = process.env.COS_RUN484_NEW || require('../thisref.js').thisRef(484) || '';
const fileNew = COS_ROOT + '/_run484_new.html', fileOld = COS_ROOT + '/_run484_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const RECS = (biz) => {
  const r = [
    { id: 'f1', carId: 'car1', type: 'fuel', date: '2027-01-19', amount: 55000, liters: 30, item: '주유', odo: 12000, by: 'driver' },
    { id: 'r1', carId: 'car1', type: 'repair', date: '2027-01-18', amount: 80000, item: '엔진오일', by: 'driver' },
    { id: 'a1', carId: 'car1', type: 'repair', date: '2027-01-17', amount: 99000, item: '관리자 정비', by: 'admin' },
    { id: 'o1', carId: 'car1', type: 'odo', date: '2027-01-19', odoStart: 11900, odo: 12050, by: 'driver', photo: { url: 'https://fs.example/orgs/x/drivelog-photos/ph_a.jpg' } },
    { id: 'op', carId: 'car1', type: 'odo', date: '2026-12-30', odo: 11000, by: 'driver' },
    { id: 'x1', carId: 'car1', type: 'acc', date: '2027-01-16', by: 'driver', acc: { place: '앞' } }
  ];
  if (biz === 'cargo') r.push({ id: 'e1', carId: 'car1', type: 'etc', date: '2027-01-15', amount: 11000, item: '세차', by: 'driver', ev: { k: 'card', sup: 10000, vat: 1000 } });
  return r;
};
async function page(b, file, biz, mode, when, helper) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => d.dismiss());
  await p.clock.install({ time: new Date(when || '2027-01-20T18:00:00+09:00') });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDriverCarlog === 'function' && typeof renderCarlogModal === 'function', {}, { timeout: 25000 });
  await p.evaluate(([biz, mode, helper, recs]) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz === 'cargo' ? 'logistics' : biz; window._userBizSub = biz === 'cargo' ? 'cargo' : ''; window._firstSyncOk = true;
    if (mode === 'driver') { window._isDriverAcct = true; window._isHelperAcct = !!helper; window._driverOrg = biz + '_t484'; window._driverCarId = 'car1'; window._userOrgId = ''; }
    else { window._isDriverAcct = false; window._isHelperAcct = false; window._userOrgId = biz + '_t484'; }
    currentMode = mode; currentCarId = 'car1';
    try { localStorage.clear(); } catch (e) {}
    cars = [{ id: 'car1', name: '1호차', number: '12가3456' }];
    window.__alerts = []; window.alert = (m) => window.__alerts.push(String(m));
    window.__asked = 0; const op = window.odoPhOpen; window.odoPhOpen = function () { window.__asked++; };
    window.saveCarState = function () { return Promise.resolve(true); };
    ['saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.showToast = function () {};
    localStorage.setItem('tkd_carlog', JSON.stringify({ plans: {}, records: recs }));
  }, [biz, mode, !!helper, RECS(biz)]);
  return { ctx, p };
}
const rows = (p, mid) => p.evaluate((mid) => {
  const m = document.getElementById(mid); if (!m) return 'no-modal';
  const ed = [...m.querySelectorAll('.drv-edit')].map((x) => { const r = x.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); });
  const no = [...m.querySelectorAll('.drv-noedit')].map((x) => x.textContent.trim());
  const del = [...m.querySelectorAll('span,button')].filter((x) => x.textContent.trim() === '삭제').length;
  return '수정 ' + ed.length + '(' + [...new Set(ed)].join(',') + ') · 막힘 [' + no.join('/') + '] · 삭제 ' + del;
}, mid);
(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⑤ 옛 판 대조(v475)');
    {
      const X = await page(b, fileOld, 'logistics', 'driver'); await X.p.evaluate(() => openDriverCarlog());
      ck('(재현 v475) 기사 차계부 수정 단추 0', await rows(X.p, 'dcarlog-modal'), '수정 0() · 막힘 [] · 삭제 0'); await X.ctx.close();
      const Y = await page(b, fileOld, 'academy', 'admin'); await Y.p.evaluate(() => { openCarlog(); carlogSelCar = 'car1'; renderCarlogModal(); });
      ck('(재현 v475) 학원 관리자 차계부 계기판 📷 있음', await Y.p.evaluate(() => document.querySelectorAll('#carlog-modal .odoph-row').length > 0), true); await Y.ctx.close();
    }

    console.log('\n════ ① 기사 차계부');
    const X = await page(b, fileNew, 'logistics', 'driver'); await X.p.evaluate(() => openDriverCarlog());
    ck('★ 수정 = 주유·정비·계기판 둘(46×38) · 관리자 정비 「관리자 기록」 · 사고 0 · 삭제 0', await rows(X.p, 'dcarlog-modal'), '수정 4(46x38) · 막힘 [관리자 기록] · 삭제 0');
    ck('  맨 위(입력 칸보다 앞)에 사진 단추·지난달 줄 없음', await X.p.evaluate(() => { const m = document.getElementById('dcarlog-modal'); const first = m.querySelector('input,button[onclick*="setDriverCarlogType"]'); const ph = [...m.querySelectorAll('.odoph-prev,#odoph-today,button[onclick*="odoPhStart"]')]; return ph.filter((e) => first && (first.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING)).length; }), 0);
    const step = (v) => X.p.evaluate((v) => { editDriverCarlog('f1'); if (v) document.getElementById('dcl-amount').value = v; saveDriverCarlogEdit(); const r = loadCarlog().records.find((x) => x.id === 'f1'); return r.amount + ' ' + (r.drvEd || 0); }, v);
    ck('안 바꾸고 저장 → 번수 0', await step(null), '55000 0');
    ck('1번 고침', await step('56,000'), '56000 1');
    ck('2번 고침', await step('57,000'), '57000 2');
    ck('  단추 자리 「수정 2번 씀」', await rows(X.p, 'dcarlog-modal'), '수정 3(46x38) · 막힘 [수정 2번 씀/관리자 기록] · 삭제 0');
    ck('세 번째 — 여는 함수 막힘', await X.p.evaluate(() => { window.__alerts = []; editDriverCarlog('f1'); return window.__alerts.length + ' ' + driverCarlogEditId; }), '1 null');
    ck('세 번째 — 저장 함수를 바로 불러도 값 그대로', await X.p.evaluate(() => { driverCarlogEditId = 'f1'; const a = document.getElementById('dcl-amount'); if (a) a.value = '99,999'; saveDriverCarlogEdit(); const r = loadCarlog().records.find((x) => x.id === 'f1'); return r.amount + ' ' + r.drvEd; }), '57000 2');
    ck('관리자 기록 — 여는 함수 막힘', await X.p.evaluate(() => { window.__alerts = []; editDriverCarlog('a1'); return window.__alerts.length + ' ' + driverCarlogEditId; }), '1 null');
    ck('계기판 퇴근 km 고침 → 사진 남음 · 번수 1', await X.p.evaluate(() => { editDriverCarlog('o1'); document.getElementById('dcl-odo').value = '12,060'; saveDriverCarlogEdit(); const r = loadCarlog().records.find((x) => x.id === 'o1'); return [r.odo, r.drvEd, !!(r.photo && r.photo.url)].join(' '); }), '12060 1 true');
    ck('  페이지 오류 0', X.p.__errs.join(' | '), '');

    console.log('\n════ ③ 두 기기 — 창이 열린 사이 다른 기기가 고침·지움');
    ck('다른 기기가 금액을 고침 → 저장 안 함 · 그 기기 값 그대로 · 번수 그대로', await X.p.evaluate(() => {
      editDriverCarlog('r1'); document.getElementById('dcl-item').value = '기사가 고친 글';
      const L = loadCarlog(); const o = L.records.find((x) => x.id === 'r1'); const other = Object.assign({}, o, { amount: 88000, item: '관리자가 고친 글' });
      clWatch({ car1: { carlog: { records: L.records.map((x) => x.id === 'r1' ? other : x) } } });   /* 리스너가 받은 자료(읽기만) */
      const L2 = loadCarlog(); L2.records = L2.records.map((x) => x.id === 'r1' ? other : x); localStorage.setItem('tkd_carlog', JSON.stringify(L2));   /* 반영됨 */
      window.__alerts = []; saveDriverCarlogEdit();
      const r = loadCarlog().records.find((x) => x.id === 'r1'); return [r.amount, r.item, r.drvEd || 0, window.__alerts.length, driverCarlogEditId].join(' | ');
    }), '88000 | 관리자가 고친 글 | 0 | 1 | ');   /* null 은 join 에서 빈 글 */
    ck('다른 기기가 지움 → 저장 안 함 · 되살리지 않음', await X.p.evaluate(() => {
      const L = loadCarlog(); const f = L.records.find((x) => x.id === 'f1'); f.drvEd = 0; localStorage.setItem('tkd_carlog', JSON.stringify(L));
      editDriverCarlog('f1'); document.getElementById('dcl-amount').value = '60,000';
      const rest = loadCarlog().records.filter((x) => x.id !== 'f1');
      clWatch({ car1: { carlog: { records: rest } } }); localStorage.setItem('tkd_carlog', JSON.stringify({ plans: {}, records: rest }));
      window.__alerts = []; saveDriverCarlogEdit();
      return [loadCarlog().records.some((x) => x.id === 'f1'), window.__alerts.length].join(' ');
    }), 'false 1');
    ck('  계기판 같은 날 줄 하나(둘 아님)', await X.p.evaluate(() => loadCarlog().records.filter((x) => x.type === 'odo' && x.date === '2027-01-19').length), 1);
    await X.ctx.close();

    console.log('\n════ ① 증빙 · 도우미 · ② 1인 차주');
    const C = await page(b, fileNew, 'cargo', 'driver'); await C.p.evaluate(() => openDriverCarlog());
    ck('개인화물 기사: 증빙 붙은 세차 = 「증빙 붙은 기록」', await rows(C.p, 'dcarlog-modal'), '수정 4(46x38) · 막힘 [관리자 기록/증빙 붙은 기록] · 삭제 0'); await C.ctx.close();
    const H = await page(b, fileNew, 'academy', 'driver', null, true); await H.p.evaluate(() => openDriverCarlog());
    ck('도우미: 수정 0 · 입력 칸 0', (await rows(H.p, 'dcarlog-modal')) + ' · 입력 ' + (await H.p.evaluate(() => document.querySelectorAll('#dcarlog-modal input').length)), '수정 0() · 막힘 [] · 삭제 0 · 입력 0'); await H.ctx.close();
    const O = await page(b, fileNew, 'cargo', 'admin'); await O.p.evaluate(() => openDriverCarlog());
    ck('1인 차주(관리자 모드 같은 창): 관리자 기록도 수정 · 번수 안 셈 · 세 번 넘게 고침', await O.p.evaluate(() => {
      const out = [document.querySelectorAll('#dcarlog-modal .drv-edit').length];
      for (let i = 0; i < 3; i++) { editDriverCarlog('f1'); document.getElementById('dcl-amount').value = String(60000 + i); saveDriverCarlogEdit(); }
      const r = loadCarlog().records.find((x) => x.id === 'f1'); out.push(r.amount, r.drvEd || 0);
      editDriverCarlog('a1'); out.push(driverCarlogEditId); return out.join(' ');
    }), '5 60002 0 a1');
    ck('  페이지 오류 0', O.p.__errs.join(' | '), '');
    await O.ctx.close();

    console.log('\n════ ④ 관리자 차계부 사진 기능 — 4업종 0 · 개인화물 있음');
    for (const biz of ['academy', 'public', 'logistics', 'delivery', 'cargo']) {
      /* 📷 단추 · 지난달 줄(2월 2일 — 1월 마지막 계기판 사진 없음) */
      const A = await page(b, fileNew, biz, 'admin', '2027-02-02T10:00:00+09:00');
      const r1 = await A.p.evaluate(() => { const L = loadCarlog(); L.records.push({ id: 'oj', carId: 'car1', type: 'odo', date: '2027-01-31', odo: 12600, by: 'driver' }); L.records.forEach((x) => { if (x.type === 'odo') delete x.photo; }); localStorage.setItem('tkd_carlog', JSON.stringify(L));   /* 1월 계기판 사진 0 — 그 달에 사진이 하나라도 있으면 줄이 안 나오는 것이 앱 뜻(odoPhAuto) */
        openCarlog(); carlogSelCar = 'car1'; renderCarlogModal(); return [document.querySelectorAll('#carlog-modal .odoph-row').length > 0, !!document.querySelector('#carlog-modal .odoph-prev')].join(' '); });
      ck(biz + ' 관리자: 계기판 📷 · 지난달 사진 줄', r1, biz === 'cargo' ? 'true true' : 'false false');
      await A.ctx.close();
      /* 월말(1월 30일) 퇴근 계기판 저장 뒤 사진 물음 */
      const M = await page(b, fileNew, biz, 'admin', '2027-01-30T19:00:00+09:00');
      const r2 = await M.p.evaluate(() => { openCarlog(); carlogSelCar = 'car1'; carlogType = 'odo'; carlogOdoWhen = 'end'; renderCarlogModal(); const d = document.getElementById('cl-date'); if (d) d.value = '2027-01-30'; document.getElementById('cl-odo').value = '12,500'; saveCarlogEntry(); const r = loadCarlog().records.find((x) => x.type === 'odo' && x.date === '2027-01-30'); return (r ? r.odo : '-') + ' 물음 ' + window.__asked; });
      ck(biz + ' 관리자: 월말 퇴근 저장 → 사진 물음', r2, '12500 물음 ' + (biz === 'cargo' ? 1 : 0));
      ck('  ' + biz + ' 페이지 오류 0', M.p.__errs.join(' | '), '');
      await M.ctx.close();
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 700) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail + '건' : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
