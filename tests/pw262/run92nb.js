/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-N B(v431) — 차량 삭제는 고른 그 차량만 (크롬 · 바깥 요청 차단 · 서버 창구는 가짜 · 실제 api 0)
   기다리는 사이(PIN·기기 지우기) 다른 기기가 앞 차량을 지움/더함 → 고른 차량만 · 이미 지워짐 · 그 사이 배정 생김
   대조: 6e822cb 는 차례 번호로 지워 **다른 차량**이 지워진다 */
const { chromium, devices } = require('playwright');
const fs = require('fs'), cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD = process.env.COS_RUN92NB_OLD || '6e822cb';
const fileNew = COS_ROOT + '/_run92nb_new.html', fileOld = COS_ROOT + '/_run92nb_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, cp.execSync('git -C ' + COS_ROOT + ' show ' + OLD + ':index.html', { maxBuffer: 64 << 20 }));

async function openPage(b, file) {
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof deleteCurrentCar === 'function', {}, { timeout: 25000 });
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'academy'; window._firstSyncOk = true; window._userOrgId = 'academy_t92nb';
    currentMode = 'admin'; currentAdminTab = 'cars';
    window.__alerts = []; window.alert = (m) => { window.__alerts.push(String(m)); };
    window.saveCars = function () {}; window.saveMembers = function () {}; window.renderAdminTab = function () {};
    window.showConfirmModal = function (fn) { window.__done = Promise.resolve(fn()); };
    window.__calls = []; window.__mid = null;
    window.driverAcctApi = async function (q) { window.__calls.push(q.action + ':' + q.carId); await new Promise((r) => setTimeout(r, 10)); if (window.__mid) { const f = window.__mid; window.__mid = null; f(); } return { ok: true }; };
    window.__go = async function (list, tab, mid, mem) {
      cars = JSON.parse(JSON.stringify(list)); members = mem || []; currentCarTab = tab; window.__mid = mid; window.__alerts = []; window.__calls = [];
      deleteCurrentCar(); await window.__done;
      return cars.map((c) => c.id).join(',') + ' | ' + window.__alerts.join(' / ').replace(/\n/g, ' ');
    };
  });
  return { ctx, p, st };
}
const C = ['car1', 'car2', 'car3'].map((id) => ({ id, name: id.replace('car', '') + '호차' }));

(async () => {
  const b = await chromium.launch();
  try {
    for (const [tag, file] of [['NEW', fileNew], ['OLD', fileOld]]) {
      const isNew = tag === 'NEW', star = isNew ? '★ ' : '  ';
      console.log('\n════ ' + tag);
      const X = await openPage(b, file);
      let r = await X.p.evaluate((C) => __go(C, 1, null), C);
      ck('  ' + tag + ' 아무 일 없음 — 2호차만 지움', r, 'car1,car3 | ');
      r = await X.p.evaluate((C) => __go(C, 1, () => { cars = cars.filter((c) => c.id !== 'car1'); }), C);
      ck(star + tag + ' 기다리는 사이 앞 차량(1호차)을 다른 기기가 지움 → 2호차 삭제', r, isNew ? 'car3 | ' : 'car2 | ');
      r = await X.p.evaluate((C) => __go(C, 1, () => { cars = [{ id: 'car0', name: '새차' }].concat(cars); }), C);
      ck(star + tag + ' 기다리는 사이 앞에 새 차량이 생김 → 2호차 삭제', r, isNew ? 'car0,car1,car3 | ' : 'car0,car2,car3 | ');
      r = await X.p.evaluate((C) => __go(C, 1, () => { cars = cars.filter((c) => c.id !== 'car2'); }), C);
      ck(star + tag + ' 기다리는 사이 그 차량이 이미 지워짐 → 남은 차량 그대로', r, isNew ? 'car1,car3 | 「2호차」 차량은 이미 지워졌어요.' : 'car1 | ');
      r = await X.p.evaluate((C) => __go(C, 1, () => { members.push({ id: 9, name: '새배정', carId: 'car2', days: ['월'] }); }, []), C);
      ck(star + tag + ' 기다리는 사이 배정 생김 → 차량 안 지움 · PIN 안내', r.split(' | ')[0] + ' | ' + /그 사이 배정이 생겨 차량은 지우지 않았어요/.test(r) + ' ' + /기사 PIN·묶인 기기는 이미 지워졌어요/.test(r), isNew ? 'car1,car2,car3 | true true' : 'car1,car3 | false false');
      ck('  ' + tag + ' 서버 지우기 차례(고른 차량 id)', await X.p.evaluate(() => window.__calls.join(',')), 'removeDriverPin:car2,unbindDevice:car2');
      ck('  ' + tag + ' 페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 서버 창구 가짜 — 실제 api 0 · OLD 줄은 6e822cb 의 재현 값');
  process.exit(fail ? 1 : 0);
})();
