/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드92-U(v441) — 끝난 하루 배송은 이력으로 (크롬 · 메모리 가짜 Firestore · 시계 2026-12-26 KST · 바깥 요청 차단 · 실제 api 0)
   ⓪ 재기 — 실제 저장 꼴 한 건 크기 · 한도까지 몇 건 · 차량 사본 · 백업
   ① 3일째 경계 · 매주 반복·안 끝난 것·다른 업종 안 옮김 · 한 줄 칸(전화·주소·메세지 0) · PIN 지우기 0
   ② 끊김 — 얹기 실패 · 다시 읽기 실패 · 명단 빼기 전에 끊김 → 다시 돌리면 겹침 0
   ③ 두 번 동시 · 2,500건 · 옮긴 뒤 배송현황 그날 건수 같음 · 그 달 엑셀
   ④ 한도 알림 70% · 기사는 안 돎 · 둘러보기·읽기 전용 안 돎 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 200) + (ok ? '' : '   (기대 ' + want + ')')); };
const XLSX_JS = fs.readFileSync(COS_ROOT + '/tests/fixtures/vendor/xlsx-0.18.5.full.min.js');
const fileNew = COS_ROOT + '/_run92u_new.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));

async function openPage(b, opt) {
  opt = opt || {};
  const ctx = await b.newContext(Object.assign({}, devices['Pixel 7'], { serviceWorkers: 'block', timezoneId: 'Asia/Seoul' }));
  const p = await ctx.newPage(); const st = { errs: [], api: [] };
  await p.clock.install({ time: new Date('2026-12-26T10:00:00+09:00') });
  p.on('pageerror', (e) => st.errs.push(String(e && e.message).slice(0, 120)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.route('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: XLSX_JS }));
  await p.route('https://cosroad.vercel.app/api/**', (r) => { st.api.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await p.goto('file:///' + fileNew, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof dlvHistMoveOnce === 'function' && !!window.XLSX, {}, { timeout: 25000 });
  await p.evaluate((opt) => {
    const biz = opt.biz || 'delivery';
    document.getElementById('login-screen').classList.add('hide'); document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true; window._userOrgId = biz + '_t92u';
    orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz, name: '한빛택배' });
    currentMode = opt.mode || 'admin'; currentAdminTab = 'schedule';
    cars = [{ id: 'car1', name: '1호차' }, { id: 'car2', name: '2호차' }];
    window.alert = () => {}; window.__toasts = []; window.showToast = (m) => window.__toasts.push(String(m));
    window.__xw = null; XLSX.writeFile = function (wb) { window.__xw = wb; };
    /* 메모리 가짜 Firestore — doc · getDoc · setDoc · runTransaction (끊김 흉내: __failTx[key] · __failRead[key]) */
    const S = window.__store = {}; window.__failTx = {}; window.__failRead = {}; window.__txN = 0;
    const snap = (path) => ({ exists: () => !!S[path], data: () => S[path] });
    window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: (db, ...parts) => ({ path: parts.join('/') }),
      getDoc: async (ref) => { const k = ref.path.split('/').pop(); if (window.__failRead[k]) return { exists: () => false, data: () => ({}) }; return snap(ref.path); },
      setDoc: async (ref, v) => { S[ref.path] = JSON.parse(JSON.stringify(v)); },
      deleteDoc: async (ref) => { window.__delN = (window.__delN || 0) + 1; delete S[ref.path]; },
      runTransaction: async (db, fn) => { window.__txN++; const tx = { get: async (ref) => { if (window.__failRead[ref.path.split('/').pop()]) throw new Error('읽기 실패'); return snap(ref.path); }, delete: (ref) => { window.__delN = (window.__delN || 0) + 1; delete S[ref.path]; }, set: (ref, v) => { const k = ref.path.split('/').pop(); if (window.__failTx[k]) throw new Error('끊김'); S[ref.path] = JSON.parse(JSON.stringify(v)); }, update: () => {} }; await new Promise((r) => setTimeout(r, 5)); return fn(tx); },
    });
    /* 서버 날짜 머리말 흉내(version.json 응답 Date) — __srvDate 가 비면 머리말 없음 */
    window.__srvDate = new Date().toUTCString();
    const _f = window.fetch; window.fetch = async function (u, o) { if (/^version\.json/.test(String(u))) return { ok: true, headers: { get: (h) => (/^date$/i.test(h) ? window.__srvDate : null) } }; return _f(u, o); };
    window.saveMembers = function () { localStorage.setItem('tkd_members', JSON.stringify(members)); window.__saveN = (window.__saveN || 0) + 1; return Promise.resolve(true); };
    window.saveCarState = () => Promise.resolve(true);
    window.__seed = function (list, done, at) { members = JSON.parse(JSON.stringify(list)); localStorage.setItem('tkd_members', JSON.stringify(members)); localStorage.setItem(deliveryDoneKey(), JSON.stringify(done || {})); localStorage.setItem(deliveryAtKey(), JSON.stringify(at || {})); window.__saveN = 0; _dlvHistCache = {}; };
    window.__hist = function (k) { const v = S['orgs/' + getFbOrgId() + '/data/' + k]; return v ? JSON.parse(v.value).rows : null; };
  }, opt);
  return { ctx, p, st };
}
const M = (id, extra) => Object.assign({ id, name: '받는분' + id, carId: 'car1', location: '인천광역시 연수구 송도과학로 ' + id + ' 송도더샵 101동', lat: 37.39, lon: 126.64, dropLocation: '인천광역시 연수구 송도과학로 ' + id + ' 송도더샵 101동', dropLat: 37.39, dropLon: 126.64, phone: '010-1234-' + String(5000 + id).slice(-4), phone2: '', days: ['화'], note: '부재 시 문 앞에 놓아 주세요', on: true, courier: '04', invoice: '6' + String(100000000000 + id), ordNo: 'ORD-20261222-' + id, sender: '한빛택배', senderPhone: '032-555-6666', courseId: 'c1', regfee: 0, monthly: 0, pin: '', addrDetail: '101동 1203호', dlv: '2026-12-22' }, extra || {});

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⓪ 재기 — 실제 저장 꼴');
    {
      const X = await openPage(b);
      const r = await X.p.evaluate((one) => {
        const rec = JSON.stringify(one), inDoc = utf8Len(JSON.stringify(JSON.stringify([one, one]))) - utf8Len(JSON.stringify(JSON.stringify([one])));
        members = [one]; const cd = JSON.stringify(carDataDocFor('car1')), cdOne = utf8Len(cd);
        return { rec: utf8Len(rec), inDoc, max: Math.floor((FS_DOC_MAX - 200) / inDoc), at70: Math.floor(FS_DOC_MAX * 0.7 / inDoc), cdOne, histRow: utf8Len(JSON.stringify(JSON.stringify(dlvHistRow(one, '2026-12-22', '14:05')))) };
      }, M(1));
      console.log('    한 건(JSON) ' + r.rec + 'B · 명단 문서 안(문자열 꼴) 한 건 ' + r.inDoc + 'B · 1MB 까지 ≈ ' + r.max + '건 · 70% ≈ ' + r.at70 + '건 · 차량 사본(한 건짜리 문서) ' + r.cdOne + 'B · 이력 한 줄 ' + r.histRow + 'B');
      ck('  재기 값이 나옴(숫자)', [r.rec > 300, r.max > 1000, r.histRow < r.inDoc].join(','), 'true,true,true');
      await X.ctx.close();
    }

    console.log('\n════ ① 무엇을 옮기나');
    {
      const X = await openPage(b);
      const r = await X.p.evaluate(async (L) => {
        __seed(L, { 1: '2026-12-23', 2: '2026-12-24', 3: '2026-12-22', 5: '2026-12-01~u', 6: '2026-12-20' }, { 1: '14:05' });
        const res = await dlvHistMoveOnce();
        const h = __hist('dlvHist_car1_202612') || {};
        return [res.moved, members.map((m) => m.id).join(','), Object.keys(h).join(','), JSON.stringify(h['1|2026-12-23'] || {}), window.__saveN].join(' # ');
      }, [M(1), M(2), M(3, { dlv: '' , days: ['월'] }), M(4), M(5, { dlv: '2026-12-01' }), M(6, { dlv: '2026-12-20', carId: 'car2' })]);
      ck('★ 옮김 수 · 남은 명단 · 이력 아이디 · 한 줄 칸 · 저장 1번', r, '2 # 2,3,4,5 # 1|2026-12-23 # {"id":"1","date":"2026-12-23","time":"14:05","name":"받는분1","courier":"04","invoice":"6100000000001","ordNo":"ORD-20261222-1","carId":"car1"} # 1');
      ck('  (2번 12-24 완료 = 2일 · 3번 매주 반복 · 4번 안 끝남 · 5번 되돌림) 안 옮김 · 6번 2호차 이력', await X.p.evaluate(() => Object.keys(__hist('dlvHist_car2_202612') || {}).join(',')), '6|2026-12-20');   /* ★ 92-V: 줄 이름 = 아이디|끝낸 날 */
      ck('  한 줄에 전화·주소·배송메세지 0', await X.p.evaluate(() => /010-|송도과학로|문 앞/.test(JSON.stringify(window.__store))), false);
      ck('  PIN 지우기·서버 api 0', X.st.api.length, 0);
      ck('  다시 돌려도 0', await X.p.evaluate(async () => (await dlvHistMoveOnce()).moved), 0);
      await X.ctx.close();
      for (const [biz, mode] of [['logistics', 'admin'], ['delivery', 'driver']]) {
        const Y = await openPage(b, { biz, mode });
        ck('  ' + biz + ' ' + mode + ' — 안 돎', await Y.p.evaluate(async (L) => { __seed(L, { 1: '2026-12-01' }); const r = await dlvHistMoveOnce(); return r.why + ' ' + members.length + ' ' + window.__txN; }, [M(1, { dlv: '2026-12-01' })]), 'skip 1 0');
        await Y.ctx.close();
      }
    }

    console.log('\n════ ② 끊김 — 다시 돌리면 잃지도 두 번 세지도 않음');
    {
      const X = await openPage(b);
      const r = await X.p.evaluate(async (L) => {
        const out = [];
        __seed(L, { 1: '2026-12-20', 2: '2026-12-20' });
        window.__failTx['dlvHist_car1_202612'] = 1; let a = await dlvHistMoveOnce(); out.push('얹기실패:' + a.moved + '/' + members.length + '/' + JSON.stringify(__hist('dlvHist_car1_202612')));
        window.__failTx = {}; window.__failRead['dlvHist_car1_202612'] = 1; a = await dlvHistMoveOnce(); out.push('읽기실패:' + a.moved + '/' + members.length + '/' + Object.keys(__hist('dlvHist_car1_202612') || {}).length);
        window.__failRead = {};
        /* 명단에서 빼기 전에 끊김(이력엔 있음 · 명단 그대로) → 다시 */
        a = await dlvHistMoveOnce(); out.push('다시:' + a.moved + '/' + members.length + '/' + Object.keys(__hist('dlvHist_car1_202612') || {}).length);
        return out.join(' · ');
      }, [M(1, { dlv: '2026-12-20' }), M(2, { dlv: '2026-12-20' })]);
      ck('★ 얹기 실패 = 명단 그대로 · 다시 읽기 실패 = 명단 그대로(이력엔 있음) · 다시 = 둘 옮김 · 이력 2줄', r, '얹기실패:0/2/null · 읽기실패:0/2/0 · 다시:2/0/2'   /* ★ 92-V: 그 문서를 못 읽으면 얹기에서 멈춤(덮어쓰지 않음) */);
      await X.ctx.close();
    }

    console.log('\n════ ③ 두 번 동시 · 2,500건 · 건수 같음 · 엑셀');
    {
      const X = await openPage(b);
      const r = await X.p.evaluate(async (L) => {
        __seed(L, { 1: '2026-12-20', 2: '2026-12-20', 3: '2026-12-21' });
        /* 두 기기 흉내 — 같은 이력 문서에 같은 줄을 동시에 얹기 */
        const rows = [dlvHistRow(members[0], '2026-12-20', ''), dlvHistRow(members[1], '2026-12-20', '')];
        await Promise.all([dlvHistMerge('dlvHist_car1_202612', rows), dlvHistMerge('dlvHist_car1_202612', rows.slice(0, 1))]);
        const n1 = Object.keys(__hist('dlvHist_car1_202612')).length;
        const runA = dlvHistMoveOnce(), runB = dlvHistMoveOnce(); const ra = await runA, rb = await runB;
        return [n1, ra.moved + '/' + rb.why, Object.keys(__hist('dlvHist_car1_202612')).length, members.length].join(' # ');
      }, [M(1, { dlv: '2026-12-20' }), M(2, { dlv: '2026-12-20' }), M(3, { dlv: '2026-12-21' })]);
      ck('★ 동시 얹기 겹침 0 · 동시 실행은 하나만 · 이력 3줄 · 명단 0', r, '2 # 3/running # 3 # 0');
      const BIG = []; for (let i = 1; i <= 2500; i++) BIG.push(M(i, { carId: i % 2 ? 'car1' : 'car2', dlv: '2026-12-1' + (i % 9) }));   /* 실제 저장 꼴(⓪ 한 건 ≈ 669B) */
      const r2 = await X.p.evaluate(async (BIG) => {
        Object.keys(window.__store).forEach((k) => delete window.__store[k]);   /* ★ 92-V: 앞 장면 이력(줄 이름이 아이디|날짜라 같은 아이디도 따로 셈)을 비우고 잰다 */
        const L = BIG.slice(), done = {};
        L.forEach((m) => { done[m.id] = m.dlv; });
        L.push({ id: 9999, name: '오늘', carId: 'car1', dlv: '2026-12-26', days: ['토'] });
        __seed(L, done);
        const before = utf8Len(JSON.stringify(JSON.stringify(members)));
        deliverySelDate = '2026-12-15'; const c0 = dlvDoneOn('2026-12-15').rows.length;
        const t0 = Date.now(); const res = await dlvHistMoveOnce(); const ms = Date.now() - t0;
        dlvHistMonth('2026-12'); for (let t = 0; t < 100 && _dlvHistCache['m2026-12'].loading; t++) await new Promise((r) => setTimeout(r, 20));
        const c1 = dlvDoneOn('2026-12-15').rows.length;
        const h = renderDeliverySchedule(); const box = document.createElement('div'); box.innerHTML = h;
        const sec = box.querySelector('#dlv-done-day'); const cars = [...box.querySelectorAll('.dlv-car-cnt')].map((x) => x.textContent).join(',');
        exportDlvMonth('2026-12'); const a = XLSX.utils.sheet_to_json(window.__xw.Sheets[window.__xw.SheetNames[0]], { header: 1 });
        return [before > 1048576, res.moved, members.length, c0 + '=' + c1, (sec || {}).textContent ? sec.querySelector('div').textContent.replace(/\s+/g, ' ').trim() : '', cars, a.length - 1, a[0].join(','), /010-|송도/.test(JSON.stringify(a))].join(' # ');
      }, BIG);
      ck('★ 2,500건(1MB 넘음) 옮김 · 명단 1 · 그날 건수 같음 · 화면 차량별 · 그 달 엑셀 2,500줄 · 전화·주소 0', r2, 'true # 2500 # 1 # 278=278 # ✅ 이날 끝낸 배송 278건12월 엑셀 # 🚐 1호차 139건,🚐 2호차 139건 # 2500 # 날짜,시각,차량,받는분,택배사,송장번호,주문번호 # false');
      await X.ctx.close();
    }

    console.log('\n════ ④ 한도 알림 · 막힌 때');
    {
      const X = await openPage(b);
      const BIG2 = []; for (let i = 1; i <= 1200; i++) BIG2.push(M(i, { dlv: '2026-12-26' }));   /* 1,200건 ≈ 803KB(77%) · 600건 ≈ 39% */
      const r = await X.p.evaluate((L) => {
        __seed(L.slice(0, 600)); const a = dlvLimitBandHtml();
        __seed(L); const b2 = dlvLimitBandHtml(); const box = document.createElement('div'); box.innerHTML = b2;
        return [a === '', (box.textContent || '').slice(0, 14), /저장 한도의 \d+%/.test(box.textContent)].join(' # ');
      }, BIG2);
      ck('★ 70% 아래 빈 글 · 넘으면 「끝난 배송이 많아요」', r, 'true # 끝난 배송이 많아요 — 배 # true');
      ck('  둘러보기·읽기 전용·첫 동기화 전 — 안 돎', await X.p.evaluate(async (L) => {
        __seed(L, { 1: '2026-12-01' }); const out = [];
        window._firstSyncOk = false; out.push((await dlvHistMoveOnce()).why); window._firstSyncOk = true;
        const ro = window.isReadOnlyMode; window.isReadOnlyMode = () => true; out.push((await dlvHistMoveOnce()).why); window.isReadOnlyMode = ro;
        const dm = window.isDemoMode; window.isDemoMode = () => true; out.push((await dlvHistMoveOnce()).why); window.isDemoMode = dm;
        return out.join(',') + ' ' + members.length;
      }, [M(1, { dlv: '2026-12-01' })]), 'blocked,blocked,blocked 1');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }

    console.log('\n════ ⑤ 보관 1년 — 건수만 남기고 지움 · 서버 날짜');
    {
      const X = await openPage(b);
      const r = await X.p.evaluate(async () => {
        __seed([]);
        const row = (id, d, car) => ({ id: String(id), date: d, time: '', name: '분' + id, courier: '04', invoice: 'I' + id, ordNo: 'O' + id, carId: car });
        await dlvHistMerge('dlvHist_car1_202511', [row(1, '2025-11-03', 'car1'), row(2, '2025-11-03', 'car1'), row(3, '2025-11-20', 'car1')]);
        await dlvHistMerge('dlvHist_car2_202511', [row(4, '2025-11-03', 'car2')]);
        await dlvHistMerge('dlvHist_car1_202512', [row(5, '2025-12-01', 'car1')]);
        await dlvHistMerge('dlvHist_car1_202612', [row(6, '2026-12-20', 'car1')]);
        const out = [];
        const idx0 = Object.keys((await loadFromFirebase('dlvHistIdx')).keys).sort().join(',');
        /* 폰 시계가 서버와 3일 다름 → 안 지움 */
        window.__srvDate = new Date(Date.now() - 3 * 86400000).toUTCString(); out.push((await dlvHistPruneOnce()).why);
        window.__srvDate = null; out.push((await dlvHistPruneOnce()).why);
        /* 건수 쓰기 실패 · 다시 읽기 실패 → 안 지움 */
        window.__srvDate = new Date().toUTCString();
        window.__failTx['dlvHistCnt'] = 1; out.push((await dlvHistPruneOnce()).pruned); window.__failTx = {};
        window.__failRead['dlvHistCnt'] = 1; out.push((await dlvHistPruneOnce()).pruned); window.__failRead = {};
        out.push('지움0:' + (window.__delN || 0));
        const res = await dlvHistPruneOnce();
        const cnt = (await loadFromFirebase('dlvHistCnt')).days;
        const idx1 = Object.keys((await loadFromFirebase('dlvHistIdx')).keys).sort().join(',');
        const left = [!!__hist('dlvHist_car1_202511'), !!__hist('dlvHist_car2_202511'), !!__hist('dlvHist_car1_202512'), !!__hist('dlvHist_car1_202612')].join('/');
        const again = (await dlvHistPruneOnce()).pruned;
        _dlvHistCache = {}; deliverySelDate = '2025-11-03'; dlvHistCnt(); dlvHistMonth('2025-11');
        for (let t = 0; t < 100 && (_dlvHistCache.cnt.loading || _dlvHistCache['m2025-11'].loading); t++) await new Promise((r) => setTimeout(r, 20));
        const box = document.createElement('div'); box.innerHTML = renderDeliverySchedule();
        const only = (box.querySelector('.dlv-cnt-only') || {}).textContent || '', note = (box.querySelector('#dlv-keep-note') || {}).textContent || '';
        return [idx0, out.join(','), res.pruned + ' cut ' + res.cut, JSON.stringify(cnt), idx1, left, again, only, note].join(' # ');
      });
      ck('★ 목록 · 시계 다름/머리말 없음/건수 실패/읽기 실패 = 안 지움 · 2025-11 둘 지움(12달 전 2025-12 부터 남김) · 건수 · 다시 0 · 화면', r,
        'dlvHist_car1_202511,dlvHist_car1_202512,dlvHist_car1_202612,dlvHist_car2_202511 # noclock,noclock,0,0,지움0:0 # 2 cut 2025-12 # {"2025-11-03":{"car1":2,"car2":1},"2025-11-20":{"car1":1}} # dlvHist_car1_202512,dlvHist_car1_202612 # false/false/true/true # 0 # 건수만 남아 있어요 — 모두 3건 · 1호차 2건 · 2호차 1건 # 배송 이력은 1년 동안 보관해요. 더 두려면 엑셀로 내려받아 주세요');
      ck('  페이지 오류 0', X.st.errs.join(' | '), '');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 메모리 가짜 Firestore · 바깥 요청 차단 — 실제 api·운영 자료 0');
})();
