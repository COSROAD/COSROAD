/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-M(v378) 실제 크롬 — 출발 알림을 차례로(완료 누를 때 다음 곳)
   업종 넷(학원 하원 · 공공 등원(탑승) · 물류 납품 · 택배 배송) × 첫 곳만 · 같은 장소 여럿 · 완료 → 다음 곳 · 건너뜀 · 번호 없는 곳 ·
   이미 받음 · 마지막 곳 뒤 0 · 단추 안 누른 날 0 · 다른 차량 섞임 0 · 다시 최적화(차례 바뀜) 따라감 · 관리자 대시보드에서 하차완료(화면 구간이 달라도)
   · 차례 기록이 차량 문서로 쪼개짐(carState departChain) · 확인 창 글 · 토스트
   ★ 보내기는 sendMsgApi 를 가로챈 가짜(실발송·실서버 0) — 받는 사람·횟수 표를 잰다 · 서버 규칙(하루 한 번 등)은 그대로라 서버 0줄 */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 140))); };
const CASES = [
  { biz: 'academy', leg: 'drop', drive: 'dropoff' },
  { biz: 'public', leg: 'pick', drive: 'pickup' },
  { biz: 'logistics', leg: 'depart', drive: 'pickup' },
  { biz: 'delivery', leg: 'depart', drive: 'pickup' }
];
async function boot(b, c) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof sendDepartNotify === 'function' && typeof departChainNext === 'function', {}, { timeout: 25000 });
  await p.evaluate((c) => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    window._userBizType = c.biz; window.dlvPhotoOn = function () { return false; };   /* ★ 95-A: 이 묶음은 사진 끔(종전 완료 길) — 사진 켬 길은 run95a */ window._firstSyncOk = true; window.LIVE_APP_ON = true;
    window.invMissMuted = () => true;   /* ★ 92-T: 택배 「송장번호가 없어요」 확인 창 = 「오늘은 다시 묻지 않기」 켬과 같게(이 묶음은 종전 완료 흐름을 잰다) */
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: c.biz, destLat: 37.44, destLon: 126.65, destName: '업체' });
    currentMode = 'admin'; currentCarId = 'car1'; currentCourseId = 'c1'; currentDay = todayDay(); driveLeg = c.drive;
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }, { id: 'car2', name: '2호차', driver: '박', phone: '010-9000-0002' }];
    const D = todayDay(), co = (c.biz === 'logistics' || c.biz === 'delivery') ? '' : 'c1';
    const mk = (id, lat, lon, car) => ({ id: id, name: 'm' + id, days: [D], courseId: co, carId: car || 'car1', phone: '010-1111-00' + String(id).padStart(2, '0'), on: true, offOn: true,
      location: 'L' + id, lat: lat, lon: lon, dropLocation: 'L' + id, dropLat: lat, dropLon: lon });
    members = [mk(1, 37.451, 126.701), mk(2, 37.452, 126.702), mk(3, 37.452, 126.702), mk(4, 37.453, 126.703), mk(5, null, null), mk(6, 37.454, 126.704, 'car2')];
    window.__calls = []; window.__toasts = []; window.__alerts = [];
    window.sendMsgApi = async function (api, body) { window.__calls.push({ api: api, mode: body.mode, leg: body.leg, car: body.carId, ids: (body.ids || []).slice() }); return { ok: true, sent: (body.ids || []).length, already: 0, nophone: 0, failed: 0, skipped: 0, live: 0 }; };
    window.showToast = function (t) { window.__toasts.push(String(t)); };
    window.alert = function (t) { window.__alerts.push(String(t)); };
    window.liveStart = function () {}; window.sendDropoffNotify = function () {}; window.sendKakaoAlimtalk = function () {}; window.loadAligoSettings = function () {};
    window.renderDrive = function () {}; window.closeModal = function () {};
    window.__saves = 0; window.saveCarState = function () { window.__saves++; return Promise.resolve(true); };
    try { localStorage.removeItem(departChainKey()); } catch (e) {}
  }, c);
  return { ctx, p };
}
/* 완료 누르기 — 업종마다 그 단추 함수 */
const complete = (p, c, id) => p.evaluate(({ c, id }) => {
  if (c.leg === 'drop') return sendDropoffDone(id);
  if (c.leg === 'depart') return sendDeliveryDone(id);
  const i = members.findIndex((m) => m.id === id); return toggleStudent(i);
}, { c, id });
const calls = (p) => p.evaluate(async () => { await new Promise((r) => setTimeout(r, 60)); return window.__calls.map((x) => x.ids.join('+')); });

(async () => {
  const b = await chromium.launch();
  for (const c of CASES) {
    console.log('════ ' + c.biz + ' · ' + c.leg);
    const tag = c.biz.slice(0, 5) + ' ';
    {
      const { ctx, p } = await boot(b, c);
      /* 확인 창 글 */
      const title = await p.evaluate(() => { sendDepartNotify(); const t = document.querySelector('#confirm-modal div div:nth-child(2)'); const v = t ? t.textContent : ''; try { closeModal('confirm-modal'); document.getElementById('confirm-modal').style.display = 'none'; } catch (e) {} return v; });
      /* ★ 90-P(v381): 학원·공공은 「나머지는 도착 5분 전에 자동으로」 · 물류·택배는 90-M 그대로 */
      const want = (c.biz === 'academy' || c.biz === 'public') ? '첫 곳 1명에게 지금 보내고, 나머지는 도착 5분 전에 자동으로 가요(도착 예정이 없으면 완료 때)' : '첫 곳 1명에게 지금 보내고, 나머지는 완료를 누를 때마다 다음 곳에 차례로 가요';
      say(title === want, tag + '★ 확인 창 글 = 첫 곳 N명 · 나머지(학원·공공 5분 전 자동 · 물류·택배 완료 때)', title);
      await p.evaluate(() => sendDepartNotify(true));
      let cl = await calls(p);
      say(cl.join(' | ') === '1', tag + '★ 단추 = 첫 곳(1)만 · 번호 없는 곳(5)·다른 차량(6) 차례 밖', cl.join(' | '));
      const rec = await p.evaluate(() => { const a = loadDepartChain(); const k = Object.keys(a)[0]; return k + ' ' + JSON.stringify(a[k]); });
      say(/^car1\|(c1|-)\|.\|(dropoff|pickup|go) \{"day":"\d{4}-\d\d-\d\d","ord":\["1","2","3","4"\],"sent":\["1"\]\}$/.test(rec), tag + '  차례 기록(폰 칸) = 오늘 · 차례 1·2·3·4 · 보냄 1', rec);
      const sp = await p.evaluate(() => JSON.stringify((splitCarState().byCar.car1 || {}).departChain || null));
      say(/"ord":\["1","2","3","4"\]/.test(sp), tag + '  차량 문서(carState/car1.departChain)로 쪼개짐', sp.slice(0, 90));
      await complete(p, c, 1); cl = await calls(p);
      say(cl.join(' | ') === '1 | 2+3', tag + '★ 1 완료 → 다음 곳(같은 장소 2·3) 둘 함께', cl.join(' | '));
      const toast = await p.evaluate(() => window.__toasts.filter((t) => /다음 곳/.test(t)).pop() || '');
      say(toast === '📩 다음 곳 2명에게 출발 알림을 보냈어요', tag + '  토스트 「다음 곳 N명에게 출발 알림을 보냈어요」', toast);
      await complete(p, c, 3); cl = await calls(p);
      say(cl.join(' | ') === '1 | 2+3 | 4', tag + '★ 3 완료(2는 건너뜀) → 4 · 이미 받은 2 다시 안 보냄', cl.join(' | '));
      await complete(p, c, 4); cl = await calls(p);
      say(cl.length === 3, tag + '★ 마지막 곳(4) 완료 → 더 안 보냄', cl.join(' | '));
      await complete(p, c, 2); cl = await calls(p);
      say(cl.length === 3, tag + '  건너뛴 2를 뒤늦게 완료 → 뒤 곳 다 받음 · 0', cl.join(' | '));
      say(p.__errs.length === 0, tag + '  오류 0', p.__errs.join('|'));
      await ctx.close();
    }
    {
      const { ctx, p } = await boot(b, c);
      await complete(p, c, 1); const cl = await calls(p);
      say(cl.length === 0, tag + '★ 단추를 안 누른 날 → 완료해도 출발 알림 0(종전)', cl.join(' | '));
      await p.evaluate(() => sendDepartNotify(true)); await calls(p);
      await complete(p, c, 6); const cl2 = await calls(p);
      say(cl2.join(' | ') === '2+3', tag + '  다른 차량(6 · car2) 완료 → car1 차례 섞임 0 · 단추는 첫 남은 곳(2·3)', cl2.join(' | '));
      await ctx.close();
    }
    {
      const { ctx, p } = await boot(b, c);
      await p.evaluate(() => sendDepartNotify(true)); await calls(p);
      /* 다시 최적화(차례 4 → 2·3 → 1) — routeLastSet 이 차례 기록을 따라 바꾼다 */
      await p.evaluate(() => { optimizedOrder = [4, 2, 3, 1].map((i) => legView(members.find((m) => m.id === i))); routeLastSet(); });
      const ord = await p.evaluate(() => { const a = loadDepartChain(); return a[Object.keys(a)[0]].ord.join(','); });
      say(ord === '4,2,3,1', tag + '★ 다시 최적화 → 차례 기록이 새 차례로', ord);
      await complete(p, c, 4); const cl = await calls(p);
      say(cl.join(' | ') === '1 | 2+3', tag + '  새 차례로 4 완료 → 다음 곳 2·3', cl.join(' | '));
      await ctx.close();
    }
  }
  console.log('════ 관리자 대시보드에서 하차완료(화면 구간이 등원이어도)');
  {
    const c = CASES[0];
    const { ctx, p } = await boot(b, c);
    await p.evaluate(() => sendDepartNotify(true)); await calls(p);
    await p.evaluate(() => { driveLeg = 'pickup'; sendDropoffDone(1); });
    const cl = await calls(p);
    say(cl.join(' | ') === '1 | 2+3', '★ 학원 — 대시보드 「🏠 하차완료」(화면은 등원) → 하원 차례 다음 곳', cl.join(' | '));
    const legs = await p.evaluate(() => window.__calls.map((x) => x.leg + ':' + x.car).join(','));
    say(legs === 'drop:car1,drop:car1', '  보낸 구간·차량 = 하원 · 그 «회원» 의 오늘 하원차', legs);
    await ctx.close();
  }
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
