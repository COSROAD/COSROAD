/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드99-E(v466) 실제 크롬 — 월말 계기판 사진: 찍기 → 다듬기 → 그날 계기판 기록에 붙여 운행기록부에 저절로 (360px · 바깥 차단 · 실서버·발송 0)
   ① 말일 3일 전~말일(28·29·30·31일 달) · ② 퇴근 계기판 저장 바로 뒤 물음 · 「나중에」는 그날 다시 안 물음
   ③ 다듬기 — 가로·세로 사진 · 90도 · 손가락 자르기 · 긴 쪽 1600 · 숨은 자료 0 · ④ 붙임 → 운행기록부 월말 칸(화면·인쇄 「찍은 날 · 적은 km」)
   ⑤ 사진 실패 → km 남음 · 「다시 올리기」 · ⑥ 두 번 찍음(늦은 날 이김) · 말일에 쉼 · ⑦ 관리자 직접 사진이 먼저
   ⑧ 같은 날 km 고침(기사 덮어쓰기 · 관리자 수정) → 사진 남음 · 기록 지움 → 연결도 사라짐 · ⑨ 새벽 퇴근(전날 날짜) · 새 달 3일까지 안내
   ⑩ 다른 업종 운행기록부 화면 = v465(사진 없을 때) · ★ 360px 그림: COS_RUN99E_SHOT=<폴더> */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN99E_OLD || require('../thisref.js').thisRef(465) || '0cafd10';
const NEW_REF = process.env.COS_RUN99E_NEW || require('../thisref.js').thisRef(466) || '';
const fileNew = COS_ROOT + '/_run99e_new.html', fileOld = COS_ROOT + '/_run99e_old.html';
const srcNew = (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html');
fs.writeFileSync(fileNew, srcNew);
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_RUN99E_SHOT || '';
async function page(b, file, when, q) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); p.__errs = []; p.__dlg = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('dialog', (d) => { p.__dlg.push(d.message()); d.accept(); });
  if (when) await p.clock.install({ time: new Date(when) });
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file + (q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function asAdmin(p) {
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t99e'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings();
    cars = [{ id: 'car1', name: '1호차', number: '12가3456', driver: '김기사' }];
    localStorage.setItem('tkd_cars__' + getFbOrgId(), JSON.stringify(cars));
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.__toast = []; window.showToast = function (m) { window.__toast.push(String(m)); };
    window.__up = { mode: 'ok', n: 0, last: '' };
    window.uploadDriveLogPhoto = function (d, cb) { window.__up.n++; window.__up.last = d; if (window.__up.mode === 'ok') cb('https://example.test/odo' + window.__up.n + '.jpg'); else cb(null); };
    switchTab('admin');
  });
}
/* 그림 만들기 — w×h 무늬 + 위치 정보 흉내 없이(캔버스는 원래 숨은 자료가 없다) */
const mkImg = (p, w, h) => p.evaluate(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#123'; x.fillRect(0, 0, w, h); x.fillStyle = '#fd2'; x.fillRect(w * 0.25, h * 0.25, w * 0.5, h * 0.5); x.font = '80px sans-serif'; x.fillText('123456', 20, h / 2); return c.toDataURL('image/png'); }, [w, h]);
const loadImg = async (p, w, h) => { const src = await mkImg(p, w, h); await p.evaluate((src) => odoPhLoad(src), src); await p.waitForFunction(() => _odoPh && _odoPh.stage === 'edit', {}, { timeout: 5000 }); };
const outDims = (p) => p.evaluate(() => new Promise((res) => { const u = odoPhOutput(); const im = new Image(); im.onload = () => res(im.width + 'x' + im.height + '|' + (u.slice(0, 23) === 'data:image/jpeg;base64,') + '|' + (atob(u.split(',')[1]).indexOf('Exif') < 0)); im.src = u; }));

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 묻는 때 — 말일 3일 전~말일');
    const A = await page(b, fileNew, '2026-12-30T10:00:00+09:00'); await asAdmin(A.p);
    ck('28일 달(2027-02) 25일 o · 24일 x / 29일 달(2028-02) 26 o · 25 x / 30일 달(2027-04) 27 o · 26 x / 31일 달 28 o · 27 x', await A.p.evaluate(() => [['2027-02-25', '2027-02-24'], ['2028-02-26', '2028-02-25'], ['2027-04-27', '2027-04-26'], ['2027-01-28', '2027-01-27']].map((x) => odoPhInWindow(x[0]) + '/' + odoPhInWindow(x[1])).join(' ')), 'true/false true/false true/false true/false');
    console.log('\n════ ② 퇴근 계기판 저장 바로 뒤 · 「나중에」');
    await A.p.evaluate(() => { odoFillOpen('car1', '2026-12-30', true); document.getElementById('odo-fill-v').value = '123,456'; saveOdoFillAdmin('car1', '2026-12-30'); });
    ck('저장 → km 먼저 저장 · 「📷 이 달 마지막 계기판 사진을 남길까요?」 · 방금 적은 km 크게', await A.p.evaluate(() => { const m = document.getElementById('odoph-modal'); return [odoPhRec('car1', '2026-12-30').odo, !!m && /이 달 마지막 계기판 사진을 남길까요/.test(m.textContent), document.getElementById('odoph-km').textContent].join(' | '); }), '123456 | true | 123,456 km');
    if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await A.p.screenshot({ path: SHOT + '/99E_360_ask.png' }); }
    await A.p.evaluate(() => document.getElementById('odoph-later').click());
    await A.p.evaluate(() => { odoFillOpen('car1', '2026-12-30', true); document.getElementById('odo-fill-v').value = '123,460'; saveOdoFillAdmin('car1', '2026-12-30'); });
    ck('「나중에」 뒤 같은 날 다시 저장 → 안 물음 · km 는 고쳐짐', await A.p.evaluate(() => [!!document.getElementById('odoph-modal'), odoPhRec('car1', '2026-12-30').odo].join(' ')), 'false 123460');
    ck('창 바깥 날(12/20) 저장은 안 물음', await A.p.evaluate(() => { localStorage.removeItem(odoPhLaterKey()); odoFillOpen('car1', '2026-12-20', true); document.getElementById('odo-fill-v').value = '120,000'; saveOdoFillAdmin('car1', '2026-12-20'); return !!document.getElementById('odoph-modal'); }), false);
    ck('창은 뒤로가기 목록(BACK_PANEL_IDS)에', await A.p.evaluate(() => (window.BACK_PANEL_IDS || []).indexOf('odoph-modal') >= 0), true);
    console.log('\n════ ③ 다듬기');
    await A.p.evaluate(() => odoPhStart('car1', '2026-12-30'));
    await loadImg(A.p, 3000, 2000);
    ck('가로 3000×2000 → 다듬기 창 · 그대로 쓰면 1600×1067 JPEG · 숨은 자료(Exif) 0', await outDims(A.p), '1600x1067|true|true');
    await A.p.evaluate(() => odoPhRotate());
    ck('90도 돌리기 → 1067×1600', await outDims(A.p), '1067x1600|true|true');
    await A.p.evaluate(() => { const cv = document.getElementById('odoph-canvas'), r = cv.getBoundingClientRect(); const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { clientX: r.left + r.width * x, clientY: r.top + r.height * y, pointerId: 1, bubbles: true })); ev('pointerdown', 0.25, 0.25); ev('pointermove', 0.5, 0.5); ev('pointermove', 0.75, 0.75); ev('pointerup', 0.75, 0.75); });
    ck('손가락으로 네모 → 그만큼 자름(가운데 절반 · 1000×1500 의 절반 꼴)', await A.p.evaluate(() => { const c = _odoPh.crop; return c ? [c.x, c.y, c.w, c.h].map((v) => Math.round(v * 100) / 100).join(',') : 'none'; }) + ' ' + (await outDims(A.p)).split('|')[0], '0.25,0.25,0.5,0.5 1000x1500');
    if (SHOT) await A.p.screenshot({ path: SHOT + '/99E_360_edit.png' });
    await A.p.evaluate(() => odoPhCropClear());
    await loadImg(A.p, 600, 1000);
    ck('세로 600×1000(작음) → 늘리지 않음 600×1000', await outDims(A.p), '600x1000|true|true');
    console.log('\n════ ④ 붙임 → 운행기록부');
    await A.p.evaluate(() => document.getElementById('odoph-use').click()); await A.p.waitForTimeout(200);
    ck('「이 사진 쓰기」 → 올림 · 그날 계기판 기록에 photo{url, d=찍은 날} · 창 닫힘', await A.p.evaluate(() => { const r = odoPhRec('car1', '2026-12-30'); return [r.photo && r.photo.url, r.photo && r.photo.d, !!document.getElementById('odoph-modal'), /운행기록부에 들어가요/.test(window.__toast.join(' '))].join(' | '); }), 'https://example.test/odo1.jpg | 2026-12-30 | false | true');
    ck('운행기록부 12월 — 월말 칸 사진 = 그 사진 · 「찍은 날 12/30 · 적은 km 123,460km」', await A.p.evaluate(() => { const D = buildDriveLogData('car1', '2026-12'); const d = document.createElement('div'); d.innerHTML = dlvFormHtml(D, 'screen'); return [D.manual.odoPhoto, (d.querySelector('.dlv-ph-cap') || {}).textContent].join(' | '); }), 'https://example.test/odo1.jpg | 찍은 날 12/30 · 적은 km 123,460km');
    ck('인쇄 2쪽에도 같은 글 · 엑셀 사진 줄 글에도 붙임(소스)', await A.p.evaluate(() => { const D = buildDriveLogData('car1', '2026-12'); const d = document.createElement('div'); d.innerHTML = dlvFormHtml(D, 'print', 'data:image/png;base64,AA', 'page2'); return [(d.querySelector('.dlv-ph-cap') || {}).textContent, /odoPhCaption\(D\.photoAuto\)/.test(exportDriveLogbook.toString())].join(' | '); }), '찍은 날 12/30 · 적은 km 123,460km | true');
    await A.p.evaluate(() => { openDriveLogView('car1', '2026-12'); });
    ck('관리자 운행기록부 화면 — 사진 · 「차계부 계기판 기록에서 저절로 넣었어요」 · 지우기 단추 없음', await A.p.evaluate(() => { const m = document.getElementById('dlv-modal'); return [!!m.querySelector('img[src="https://example.test/odo1.jpg"]'), /차계부 계기판 기록에서 저절로 넣었어요/.test(m.textContent), /사진 삭제/.test(m.textContent)].join(' '); }), 'true true false');
    await A.p.evaluate(() => closeDriveLogView());
    console.log('\n════ ⑤ 사진 실패 → km 남음 · 다시 올리기');
    await A.p.evaluate(() => { window.__up.mode = 'fail'; odoPhStart('car1', '2026-12-20'); });
    await loadImg(A.p, 800, 600);
    await A.p.evaluate(() => document.getElementById('odoph-use').click()); await A.p.waitForTimeout(100);
    ck('실패 → 「사진을 올리지 못했어요」 · km 120,000 그대로 · 사진 0', await A.p.evaluate(() => [/사진을 올리지 못했어요/.test(document.getElementById('odoph-modal').textContent), odoPhRec('car1', '2026-12-20').odo, !!odoPhRec('car1', '2026-12-20').photo].join(' ')), 'true 120000 false');
    await A.p.evaluate(() => { window.__up.mode = 'ok'; document.getElementById('odoph-retry').click(); }); await A.p.waitForTimeout(100);
    ck('「다시 올리기」 → 붙음', await A.p.evaluate(() => !!(odoPhRec('car1', '2026-12-20').photo || {}).url), true);
    console.log('\n════ ⑥ 두 번 찍음 · 말일에 쉼 · ⑦ 관리자 사진이 먼저');
    ck('12/20·12/30 둘 다 사진 → 그 달 = 가장 늦은 12/30', await A.p.evaluate(() => odoPhAuto('car1', '2026-12').date), '2026-12-30');
    ck('12/30 기록을 지우면(말일에 쉰 것처럼) → 앞의 12/20 사진이 남음', await A.p.evaluate(() => { const d = loadCarlog(); d.records = d.records.filter((r) => !(r.date === '2026-12-30')); saveCarlog(d); const a = odoPhAuto('car1', '2026-12'); return a.date + ' ' + buildDriveLogData('car1', '2026-12').manual.odoPhoto; }), '2026-12-20 https://example.test/odo3.jpg');
    ck('관리자가 운행기록부에 직접 넣은 사진 → 그것이 먼저(photoAuto 없음)', await A.p.evaluate(() => { driveLogManualSet('car1', '2026-12', 'photo', 'https://example.test/admin.jpg'); const D = buildDriveLogData('car1', '2026-12'); const r = [D.manual.odoPhoto, D.photoAuto === null].join(' '); driveLogManualSet('car1', '2026-12', 'photo', ''); return r; }), 'https://example.test/admin.jpg true');
    console.log('\n════ ⑧ 같은 날 km 고침 → 사진 남음 · 지움 → 연결 사라짐');
    ck('기사 덮어쓰기(carlogSetDailyOdo 같은 날) → 사진 남음', await A.p.evaluate(() => { carlogSetDailyOdo('car1', '2026-12-20', 120500, 'driver'); const r = odoPhRec('car1', '2026-12-20'); return r.odo + ' ' + !!(r.photo || {}).url; }), '120500 true');
    await A.p.evaluate(() => { carlogSelCar = 'car1'; renderCarlogModal(); const r = odoPhRec('car1', '2026-12-20'); editCarlogEntry(r.id); document.getElementById('cl-odo').value = '120,600'; saveCarlogEntry(); });
    ck('관리자 차계부 수정(지우고 다시 넣는 길) → 사진 남음 · km 120,600', await A.p.evaluate(() => { const r = odoPhRec('car1', '2026-12-20'); return r.odo + ' ' + ((r.photo || {}).url || 'none'); }), '120600 https://example.test/odo3.jpg');
    await A.p.evaluate(() => { const m = document.getElementById('odoph-modal'); if (m) odoPhClose(); });
    ck('관리자 차계부 계기판 줄에 「📷✓」', await A.p.evaluate(() => /📷✓/.test(document.getElementById('carlog-modal').textContent)), true);
    ck('기록 지움 → 사진 연결도 사라짐(그 달 사진 없음)', await A.p.evaluate(() => { const d = loadCarlog(); d.records = d.records.filter((r) => r.type !== 'odo'); saveCarlog(d); return odoPhAuto('car1', '2026-12') === null && !buildDriveLogData('car1', '2026-12').manual.odoPhoto; }), true);
    ck('페이지 오류 0', A.p.__errs.length + (A.p.__errs.length ? ' ' + A.p.__errs.join(' | ') : ''), '0');
    await A.ctx.close();

    console.log('\n════ ⑨ 새벽 퇴근(전날 날짜) · 새 달 3일까지 안내');
    const N = await page(b, fileNew, '2027-01-01T02:10:00+09:00'); await asAdmin(N.p);
    await N.p.evaluate(() => { odoFillOpen('car1', '2026-12-31', true); document.getElementById('odo-fill-v').value = '130,000'; saveOdoFillAdmin('car1', '2026-12-31'); });
    ck('1/1 02:10 에 12/31 퇴근 계기판 → 물음(12월 창)', await N.p.evaluate(() => !!document.getElementById('odoph-modal') && /12\/31 적은|방금 적은/.test(document.getElementById('odoph-modal').textContent)), true);
    await loadImg(N.p, 1200, 900); await N.p.evaluate(() => document.getElementById('odoph-use').click()); await N.p.waitForTimeout(100);
    ck('12월 사진 · 찍은 날은 1/1 그대로(꾸미지 않음) · 「찍은 날 1/1 · … (12/31 계기판)」', await N.p.evaluate(() => { const a = odoPhAuto('car1', '2026-12'); return [a.date, a.taken, odoPhCaption(a)].join(' | '); }), '2026-12-31 | 2027-01-01 | 찍은 날 1/1 · 적은 km 130,000km (12/31 계기판)');
    ck('지난달 사진이 있으면 새 달 안내 없음', await N.p.evaluate(() => odoPhPrevNote('car1')), '');
    ck('지난달 사진이 없으면 1/1~1/3 안내 「12월 마지막 계기판 사진이 없어요」 → 누르면 12/31 줄', await N.p.evaluate(() => { const d = loadCarlog(); d.records.forEach((r) => { delete r.photo; }); saveCarlog(d); const x = document.createElement('div'); x.innerHTML = odoPhPrevNote('car1'); return x.textContent; }), '📷 12월 마지막 계기판 사진이 없어요 — 12/31 계기판 줄에 남기기');
    await N.ctx.close();
    const N4 = await page(b, fileNew, '2027-01-04T09:00:00+09:00'); await asAdmin(N4.p);
    ck('1/4 부터는 안내 없음', await N4.p.evaluate(() => { const d = loadCarlog(); d.records.push({ id: 'o1', carId: 'car1', type: 'odo', date: '2026-12-31', odo: 1 }); saveCarlog(d); return odoPhPrevNote('car1'); }), '');
    await N4.ctx.close();

    console.log('\n════ ⑩ 다른 업종 — 사진 없을 때 운행기록부 화면 = v465');
    for (const biz of ['academy', 'logistics', 'public', 'delivery']) {
      const g = async (file) => { const X = await page(b, file, '2026-12-30T10:00:00+09:00', '?org=' + biz + '_demo'); const r = await X.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); const c = (cars[0] || {}).id; if (!c) return 'nocar'; const D = buildDriveLogData(c, '2026-12'); return dlvFormHtml(D, 'screen') + '|' + getOrderedAdminTabs().map((t) => t.id).join(','); }); await X.ctx.close(); return r; };
      ck('  ' + biz + ' 운행기록부 양식·탭 = v465', (await g(fileNew)) === (await g(fileOld)), true);
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
