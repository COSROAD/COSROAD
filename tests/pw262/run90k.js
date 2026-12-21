/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-K(v375) 실제 크롬 — 법정공휴일 자동(급여·근태) · 출발 전 번호 차례(앱 남기기)
   ① 근무분 — 법정공휴일(설·추석·어린이날·대체) = 찍은 그대로 · 평일 = v374(1370c2b) 와 같음(무작위 300) · 기본 칸 빈 사람 = 종전 함수 그대로
   ② 급여상세 — 날짜 머리 「공휴」·빨강이 법정공휴일에도 · 표 있는 해 안내 0 · 표 없는 해(2030) 안내 한 줄 · 근태 달력도 · 오류 0
   ③ 앱 — 순서 저장·고정 저장·↺ 가 폰 칸 tkd_route_last_<업체> 를 바꾸고 차량 문서로 쪼개짐 · 오류 0
   ★ 바깥 요청 차단 · 실서버 0 */
const { chromium } = require('playwright');
const fs = require('fs'), cp = require('child_process'), path = require('path');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 120))); };
const OLD = path.join(__dirname, 'pin_run90k_old.html');
fs.writeFileSync(OLD, cp.execSync('git -C ' + COS_ROOT + ' show 1370c2b:index.html', { maxBuffer: 1 << 28 }));

async function open(b, file) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof calcPayMinutes === 'function' && typeof payIsSpecialDay === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch();
  const A = await open(b, COS_ROOT + '/index.html'), O = await open(b, OLD);
  console.log('════ ① 근무분');
  const person = { id: 'st1', baseIn: '09:00', baseOut: '18:00' };
  const HOL = ['2026-02-17', '2026-09-25', '2026-05-05', '2026-03-02', '2027-02-09', '2027-09-15', '2027-05-05', '2027-05-03'];
  const raw = await A.p.evaluate(({ person, HOL }) => HOL.map((ds) => { const rec = { in: '07:30', out: '20:10' }; return calcPayMinutes(rec, person, ds, false) + '=' + calcWorkMinutes(rec.in, rec.out); }), { person, HOL });
  say(raw.every((x) => { const a = x.split('='); return a[0] === a[1]; }), '★ 법정공휴일 8곳 — 기본 시간 안 쓰고 찍은 그대로(특근)', raw.join(' '));
  const jh = await A.p.evaluate(({ person }) => { const rec = { in: '07:30', out: '20:10' }; return payIsSpecialDay('2026-07-17') + ' ' + calcPayMinutes(rec, person, '2026-07-17', false) + '=' + calcWorkMinutes(rec.in, rec.out); }, { person });
  say(/^true (\d+)=\1$/.test(jh), '★ 90-K2: 2026-07-17 제헌절(금) — 특근 · 찍은 그대로', jh);
  const oldRaw = await O.p.evaluate(({ person, HOL }) => HOL.map((ds) => { const rec = { in: '07:30', out: '20:10' }; return calcPayMinutes(rec, person, ds, false) + '=' + calcWorkMinutes(rec.in, rec.out); }), { person, HOL });
  say(oldRaw.some((x) => { const a = x.split('='); return a[0] !== a[1]; }), '  대조 — v374 는 그날을 평일로 셈(기본 시간까지)', oldRaw.slice(0, 3).join(' '));
  /* 평일 무작위 300 — v374 와 같은 값 */
  const cases = []; let seed = 7; const rnd = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
  const pad = (x) => String(x).padStart(2, '0');
  for (let i = 0; i < 300; i++) {
    const d = new Date(Date.UTC(2026, 0, 1) + rnd(700) * 864e5); const ds = d.toISOString().slice(0, 10);
    const inM = 360 + rnd(240), outM = inM + 60 + rnd(720);
    cases.push({ ds, rec: { in: pad(Math.floor(inM / 60)) + ':' + pad(inM % 60), out: pad(Math.floor(outM / 60) % 24) + ':' + pad(outM % 60) }, base: rnd(3) });
  }
  const runC = (p) => p.evaluate((cases) => cases.map((c) => { const per = c.base === 0 ? { id: 'x' } : { id: 'x', baseIn: '09:00', baseOut: c.base === 1 ? '18:00' : '17:30' };
    return { sp: payIsSpecialDay(c.ds), m: calcPayMinutes(c.rec, per, c.ds, false) }; }), cases);
  const a1 = await runC(A.p), o1 = await runC(O.p);
  const hol = await A.p.evaluate((cases) => cases.map((c) => payLegalHoliday(c.ds)), cases);
  const diffW = cases.map((c, i) => i).filter((i) => !hol[i] && a1[i].m !== o1[i].m);
  const diffH = cases.map((c, i) => i).filter((i) => hol[i]);
  say(diffW.length === 0, '★ 평일·주말(법정공휴일 아님) 300 중 ' + (300 - diffH.length) + ' — v374 와 같은 분', diffW.slice(0, 3).map((i) => cases[i].ds).join(','));
  say(diffH.length > 0 && diffH.every((i) => a1[i].sp === true), '  무작위 중 법정공휴일 ' + diffH.length + '일 = 특근 판정', diffH.slice(0, 4).map((i) => cases[i].ds).join(','));
  const nb = await A.p.evaluate(() => [calcPayMinutes({ in: '07:30', out: '20:10' }, { id: 'z' }, '2026-02-17', false), calcWorkMinutes('07:30', '20:10')].join('='));
  say(nb.split('=')[0] === nb.split('=')[1], '  기본 칸 빈 사람 = 종전 함수 그대로', nb);

  console.log(NL + '════ ② 급여상세 · 근태 달력');
  const pv = await A.p.evaluate(() => {
    const out = {}; cars = [{ id: 'car1', name: '1호차', driver: '김기사', hourlyWage: 10000 }];
    for (const ym of ['2026-02', '2030-01']) {
      const D = buildPayrollData(ym); const h = pvPrintHtml(D, D.cars, true);
      const box = document.createElement('div'); box.innerHTML = h;
      const heads = Array.from(box.querySelectorAll('td')).filter((td) => /공휴/.test(td.textContent)).map((td) => td.textContent.replace(/공휴/, '') + ':' + td.style.color);
      out[ym] = { heads, note: (box.querySelector('.pay-hol-note') || {}).textContent || '', holCnt: D.dayHol.filter(Boolean).length };
    }
    const cal = document.createElement('div'); cal.innerHTML = renderAttCalendar(2030, 1); const cal26 = document.createElement('div'); cal26.innerHTML = renderAttCalendar(2026, 2);
    out.cal = { n30: cal.querySelectorAll('.pay-hol-note').length, n26: cal26.querySelectorAll('.pay-hol-note').length };
    return out;
  });
  say(pv['2026-02'].holCnt === 3 && pv['2026-02'].heads.length >= 3 && pv['2026-02'].heads.every((x) => /rgb\(204, 0, 0\)/.test(x)), '★ 2026-02 — 설 연휴 16·17·18 「공휴」 빨강', JSON.stringify(pv['2026-02'].heads));
  say(pv['2026-02'].note === '', '  표 있는 해 — 안내 글 0', pv['2026-02'].note);
  say(/2030년 공휴일 표 없음/.test(pv['2030-01'].note) && pv['2030-01'].holCnt === 0, '★ 표 없는 해(2030) — 안내 한 줄 · 법정공휴일 「공휴」 0', pv['2030-01'].note);
  say(pv.cal.n30 === 1 && pv.cal.n26 === 0, '  근태 달력 — 2030 안내 1 · 2026 안내 0', JSON.stringify(pv.cal));
  const oldCal = await O.p.evaluate(() => renderAttCalendar(2026, 2)), newCal = await A.p.evaluate(() => renderAttCalendar(2026, 2));
  /* ★ 91-Q ③(v411): 달력 날짜도 공휴일 빨강 — 2026-02 설 연휴(16·17·18 평일) 세 칸만 색이 바뀐다 · 그 세 칸만 되돌려 나머지는 바이트 그대로인지 잰다 */
  const newCal0 = newCal.replace(/color:#F04438;flex-shrink:0;">(16|17|18)</g, 'color:#344054;flex-shrink:0;">$1<');
  say(newCal !== oldCal && oldCal === newCal0, '  표 있는 해 근태 달력 = v374 바이트 그대로(91-Q 공휴일 세 칸 빨강만 다름)', oldCal.length + '/' + newCal.length);

  console.log(NL + '════ ③ 앱 — 출발 전 번호 차례 남기기');
  const r3 = await A.p.evaluate(() => {
    window.showToast = function () {}; window.renderDrive = function () {}; window.liveEta = function () {};
    cars = [{ id: 'car1', name: '1호차' }]; currentCarId = 'car1'; currentCourseId = 'c1'; driveLeg = 'pickup';
    members = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, days: [currentDay], courseId: 'c1', carId: 'car1', lat: 37.45, lon: 126.7 }));
    window.getActiveStudents = function () { return members.map(legView); };
    const slot = routeOrderSlot(), k = routeLastKey();
    routeEditStart(); _roEdit = ['3', '1', '2']; routeEditSave();
    const a = (loadRouteLast()[slot] || {}).ids;
    routeEditStart(); routeEditMode('fix'); routeFixPick('first', '2'); routeEditSave();
    const b2 = (loadRouteLast()[slot] || {}).ids;
    const sp = splitCarState().byCar.car1 || {};
    const before = JSON.stringify(sp.routeLast || null);
    routeOrderClearAsk();
    document.getElementById('confirm-ok-btn').click();
    const c = loadRouteLast()[slot];
    return { a: a && a.join(','), b: b2 && b2.join(','), before, cleared: c === undefined, key: k };
  });
  say(r3.a === '3,1,2', '★ 직접 순서 저장 → 폰 칸 routeLast = 그 차례', r3.a);
  say(r3.b === '2,1,3', '★ 앞 고정 저장 → 2 먼저', r3.b);
  say(/"[^"]+\|[^"]+\|pickup":\{"ids":\["2","1","3"\]/.test(r3.before), '  차량 문서로 쪼개짐(routeLast 칸)', r3.before);
  say(r3.cleared, '  ↺ 자동 순서로 → 그 칸 지움', r3.cleared);
  say(/^tkd_route_last_/.test(r3.key), '  폰 칸 이름 = tkd_route_last_<업체>', r3.key);
  say(A.p.__errs.length === 0, '  오류 0', A.p.__errs.join('|'));
  await A.ctx.close(); await O.ctx.close(); await b.close();
  try { fs.unlinkSync(OLD); } catch (e) {}
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
