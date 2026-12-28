/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드95-B(v449) 실제 크롬 — 사고 기록 「사고 난 곳」 자동 채우기(꺼진 채 · 켬은 페이지에서 ACC_ADDR_ON=true · 가짜 서버 · 실제 티맵 0)
   ① 꺼짐 = v448 과 같은 기록 칸(바이트) · 요청 0
   ② 켬 — 성공(찾는 중… → 주소 · 한 줄 · 다시 찾기) · 사고 화면 연 때 위치 먼저 · 오차 100m 넘음 「대략」 · 못 찾음 · 거절(429) · 느림 중 적기 시작 → 안 덮음
        · 적어 둔 글 → 안 찾음 · 보기(옛 기록) · 관리자 · 동의 없음 · 잠시 멈춤 → 요청 0 · 저장은 주소 글만(좌표 0) */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 160) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN95B_OLD || require('../thisref.js').thisRef(448) || 'HEAD';
const fileNew = COS_ROOT + '/_run95b_new.html', fileOld = COS_ROOT + '/_run95b_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));

async function openPage(b, opt) {
  opt = opt || {};
  const ctx = await b.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', geolocation: { latitude: 37.5665, longitude: 126.978, accuracy: opt.acc || 20 }, permissions: ['geolocation'] });
  const p = await ctx.newPage(); const st = { errs: [], hits: [] };
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cosroad.vercel.app/api/live', async (r) => {
    let body = {}; try { body = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    st.hits.push(body);
    const rp = st.reply || { status: 200, body: { ok: true, addr: '서울특별시 중구 세종대로 110' } };
    if (rp.wait) await new Promise((x) => setTimeout(x, rp.wait));
    r.fulfill({ status: rp.status || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(rp.body) });
  });
  await p.goto('file:///' + (opt.old ? fileOld : fileNew), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof accRecOpen === 'function', {}, { timeout: 25000 });
  await p.evaluate((opt) => {
    const mode = opt.mode || 'driver';
    document.getElementById('login-screen').classList.add('hide'); document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._firstSyncOk = true;
    if (mode === 'driver') { window._driverOrg = 'logistics_t95b'; window._isDriverAcct = true; window._driverCarId = 'car1'; } else window._userOrgId = 'logistics_t95b';
    currentMode = mode; currentCarId = 'car1';
    cars = [{ id: 'car1', name: '1호차', driver: '김기사', phone: '010-9000-0001' }];
    window.alert = () => {}; window.showToast = () => {}; window.saveCarState = async () => true;
    window._auth = { currentUser: { uid: 'drv_x', getIdToken: async () => 'tok' } };
    localStorage.setItem('tkd_carlog', JSON.stringify({ records: [{ id: 'acc1', type: 'acc', carId: 'car1', date: '2026-12-20', time: '10:00', place: '', photos: [] }], plans: {} }));
    if (opt.on) window.ACC_ADDR_ON = true;
    if (opt.blocked) window.accPosBlocked = function () { return true; };
  }, opt);
  return { ctx, p, st };
}
const place = (p) => p.evaluate(() => ({ v: (document.getElementById('ar-place') || {}).value, note: ((document.getElementById('ar-place-note') || {}).textContent || '').trim() }));
const openNew = (p, withPos) => p.evaluate(async (withPos) => { accOpen(); if (withPos) { await new Promise((r) => setTimeout(r, 1500)); } accRecOpen(); }, withPos);

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 꺼짐');
    {
      const htm = async (old) => { const X = await openPage(b, { old }); await X.p.evaluate(() => { accOpen(); accRecOpen(); }); await X.p.waitForTimeout(400); const h = await X.p.evaluate(() => document.getElementById('accrec-modal').outerHTML); const n = X.st.hits.length; await X.ctx.close(); return { h, n }; };
      const A = await htm(true), Bn = await htm(false);
      ck('★ 꺼짐 — 기록 칸 HTML 이 v448 과 바이트 같음 · 요청 0', [A.h === Bn.h, Bn.n].join(' '), 'true 0');
    }
    console.log('\n════ ② 켬');
    {
      const X = await openPage(b, { on: true });
      await openNew(X.p, true);
      const w = await place(X.p);
      await X.p.waitForTimeout(600);
      const r = await place(X.p);
      ck('★ 「찾는 중…」 → 주소 · 「지금 위치로 넣었어요 · 틀리면 고쳐 주세요」 · 다시 찾기', [w.note.indexOf('찾는 중') >= 0 || r.v !== '', r.v, /지금 위치로 넣었어요 · 틀리면 고쳐 주세요/.test(r.note), /다시 찾기/.test(r.note)].join(' | '), 'true | 서울특별시 중구 세종대로 110 | true | true');
      ck('  보낸 것 = 사고 화면 연 때 위치(좌표) · 한 번', [X.st.hits.length, X.st.hits[0] && X.st.hits[0].action, X.st.hits[0] && X.st.hits[0].lat].join(' '), '1 accaddr 37.5665');
      const sv = await X.p.evaluate(async () => { document.getElementById('ar-plate').value = '12가3456'; await accRecSave(); await new Promise((r) => setTimeout(r, 200)); const rec = loadCarlog().records.filter((x) => x.type === 'acc').pop(); return JSON.stringify({ place: rec.place, lat: 'lat' in rec, lon: 'lon' in rec }); });
      ck('★ 저장은 주소 글만(좌표 칸 0)', sv, JSON.stringify({ place: '서울특별시 중구 세종대로 110', lat: false, lon: false }));
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { on: true, acc: 250 });
      await openNew(X.p, true); await X.p.waitForTimeout(800);
      ck('★ 오차 250m → 「대략 」', (await place(X.p)).v, '대략 서울특별시 중구 세종대로 110');
      await X.ctx.close();
    }
    for (const [lab, reply, wantNote] of [['못 찾음', { body: { ok: false, why: 'nf' } }, '주소를 못 찾았어요 — 직접 적어 주세요'], ['하루 5번 넘음(429)', { status: 429, body: { ok: false, why: 'limit' } }, '주소를 못 찾았어요 — 직접 적어 주세요']]) {
      const X = await openPage(b, { on: true }); X.st.reply = reply;
      await openNew(X.p, true); await X.p.waitForTimeout(800);
      const r = await place(X.p);
      ck('★ ' + lab + ' → 비움 · 「직접 적어 주세요」 · 저장은 막지 않음', [r.v, r.note.indexOf(wantNote) >= 0, await X.p.evaluate(() => !!document.getElementById('ar-save'))].join(' | '), ' | true | true');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { on: true }); X.st.reply = { wait: 1500, body: { ok: true, addr: '서울특별시 중구 세종대로 110' } };
      await openNew(X.p, true); await X.p.waitForTimeout(300);
      await X.p.click('#ar-place'); await X.p.keyboard.type('안성휴게소 앞');
      await X.p.waitForTimeout(2000);
      ck('★ 찾는 사이 적기 시작 → 덮지 않음', (await place(X.p)).v, '안성휴게소 앞');
      await X.ctx.close();
    }
    {
      const X = await openPage(b, { on: true });
      await X.p.evaluate(() => { accOpen(); accRecOpen('acc1'); }); await X.p.waitForTimeout(800);
      ck('★ 보기(옛 기록) → 요청 0', X.st.hits.length, 0);
      await X.ctx.close();
      const Y = await openPage(b, { on: true, mode: 'admin' });
      await openNew(Y.p, false); await Y.p.waitForTimeout(800);
      ck('★ 관리자(회사 PC) → 요청 0', Y.st.hits.length, 0);
      await Y.ctx.close();
      const Z = await openPage(b, { on: true, blocked: true });
      await openNew(Z.p, false); await Z.p.waitForTimeout(800);
      ck('★ 동의 없음·철회·잠시 멈춤(accPosBlocked) → 요청 0', Z.st.hits.length, 0);
      await Z.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 가짜 서버(route) · 바깥 요청 차단 — 실제 티맵·운영 api 0');
})();
