/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드99-A(v461) 실제 크롬 — 개인화물 운행 장부 「📋 오더 글 붙이기」 (360px · 가짜 Firestore(트랜잭션) · 바깥 요청 차단 · 실서버·발송 0)
   ⓐ 새 건 창에만 붙이기 칸 · 고치기 창엔 없음 · 붙이기 → 칸 채움·초록 · 저장 전엔 장부 0건(저절로 저장 0) · 「저장」 → 그 값 그대로
   ⓑ 사람이 적은 칸은 안 덮음 → 「바꿀까요?」 → 「바꾸기」 · 운임 둘 → 고르기 · 「운임 15」 → 묻기 「네」
   ⓒ 여러 건 → 「2건으로 보여요」 → 저장하면 다음 건 창 → 둘 다 저장 · 붙인 글을 지우면 채운 칸도 비움
   ⓓ 부가세·받은 곳 = 가장 최근 건 · 처음 장부는 종전(부가세 별도 · 안 고름)
   ⓔ 원문 흔적 0 — 기기 칸(localStorage)·IndexedDB·가짜 서버·바깥 요청·콘솔 · 창을 닫으면 메모리 0
   ⓕ 태그·따옴표 글 → 실행 0 · 화면 안 깨짐 · 아주 긴 글 · 누름 수(붙이기부터 저장까지)
   ⓖ 다른 업종(물류·학원·공공·택배) — 탭 줄·현황 화면 = 98-A 판(v460) 바이트 · 360 화면 사진(COS_RUN99A_SHOT) */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN99A_OLD || require('../thisref.js').thisRef(460) || 'be18bb8';
const NEW_REF = process.env.COS_RUN99A_NEW || require('../thisref.js').thisRef(461) || '';
const fileNew = COS_ROOT + '/_run99a_new.html', fileOld = COS_ROOT + '/_run99a_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_RUN99A_SHOT || '';
const MARK = '쿠쿠마커칠칠삼일';   /* 붙인 글에만 있는 글자 — 어디에도 남으면 안 된다 */
const SERVER = {}; let VER = {}; const NET = [];
async function page(b, file, q, scale) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: scale || 1, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__cons = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('console', (m) => p.__cons.push(m.text()));
  p.on('dialog', (d) => d.accept());
  p.on('request', (r) => NET.push(r.url() + ' ' + (r.postData() || '')));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.exposeFunction('__srvGet', (k) => (SERVER[k] ? JSON.stringify({ d: SERVER[k], v: VER[k] || 0 }) : JSON.stringify({ d: null, v: VER[k] || 0 })));
  await p.exposeFunction('__srvCommit', (sets, seen) => { for (const k in seen) if ((VER[k] || 0) !== seen[k]) return false; for (const k in sets) { SERVER[k] = sets[k]; VER[k] = (VER[k] || 0) + 1; } return true; });
  await p.goto('file:///' + file + (q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function' && typeof getOrderedAdminTabs === 'function', {}, { timeout: 25000 });
  return { ctx, p };
}
async function asCargo(p) {
  await p.evaluate(() => {
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t99a'; window._firstSyncOk = true;
    currentMode = 'admin';
    try { localStorage.clear(); } catch (e) {}
    orgSettings = loadOrgSettings(); cars = loadCars(); courses = []; members = [];
    window._db = {};
    window._firestore = Object.assign({}, window._firestore || {}, {
      doc: function () { return { key: arguments[arguments.length - 1] }; },
      getDoc: async function (ref) { const r = JSON.parse(await window.__srvGet(ref.key)); return { exists: () => !!r.d, data: () => r.d }; },
      runTransaction: async function (db, fn) {
        for (let i = 0; i < 6; i++) {
          const sets = {}, seen = {};
          const tx = { get: async (ref) => { const r = JSON.parse(await window.__srvGet(ref.key)); seen[ref.key] = r.v; return { exists: () => !!r.d, data: () => r.d }; }, set: (ref, v) => { sets[ref.key] = v; } };
          const out = await fn(tx);
          if (await window.__srvCommit(sets, seen)) return out;
        }
        throw new Error('contention');
      }
    });
    ['saveCarState', 'saveToFirebase', 'saveMapKey', 'saveListKey'].forEach((k) => { window[k] = function () { return Promise.resolve(true); }; });
    window.showToast = function () {};
  });
}
const openLedger = (p) => p.evaluate(async () => { switchTab('admin'); _lgLoaded = false; switchAdminTab('ledger'); for (let i = 0; i < 40 && !_lgLoaded; i++) await new Promise((r) => setTimeout(r, 50)); renderLedger(); });
const paste = (p, txt) => p.evaluate((txt) => { lgPasteOpen(); const ta = document.getElementById('lg-paste'); ta.value = txt; ta.dispatchEvent(new Event('input', { bubbles: true })); }, txt);
const val = (p, k) => p.evaluate((k) => { const e = document.getElementById('lg-' + k); return e ? e.value : '(없음)'; }, k);
const note = (p) => p.evaluate(() => (document.getElementById('lg-paste-note') || {}).textContent || '');
const nRows = (p) => p.evaluate(() => lgLive(lgAll()).length);
const save = async (p) => { await p.evaluate(() => lgSaveModal()); await p.waitForTimeout(300); };

(async () => {
  const b = await chromium.launch();
  try {
    const X = await page(b, fileNew, '', 2); await asCargo(X.p);
    await openLedger(X.p);
    console.log('════ ⓐ 붙이기 → 채움 · 저장 전 0건');
    await X.p.evaluate(() => lgOpen());
    ck('새 건 창: 붙이기 단추 있음 · 글 칸 숨김 · 부가세 별도 · 받은 곳 안 고름', await X.p.evaluate(() => [!!document.getElementById('lg-paste-box'), document.getElementById('lg-paste-area').style.display, document.getElementById('lg-vat').value, document.getElementById('lg-src').value === ''].join(' ')), 'true none add true');
    const T1 = '[오더] 상차: 인천 서구 가좌동 / 하차: 시흥 정왕동\n운임 150,000원 부가세 포함\n화물: 식자재 / 1톤\n연락처 010-1234-5678 담당 홍길동\n비고 ' + MARK;
    await paste(X.p, T1);
    ck('칸: 운임 150,000 · 싣는 곳 · 내리는 곳 · 부가세 포함 · 화물 · 무게', [await val(X.p, 'fare'), await val(X.p, 'from'), await val(X.p, 'to'), await val(X.p, 'vat'), await val(X.p, 'goods'), await val(X.p, 'weight')].join('|'), '150,000|인천 서구 가좌동|시흥 정왕동|inc|식자재|1톤');
    ck('채운 칸 초록 · 「더 적기」 펼침 · 「6칸 채웠어요」', await X.p.evaluate(() => [getComputedStyle(document.getElementById('lg-fare')).backgroundColor, document.querySelector('#ledger-modal details').open, /6칸 채웠어요/.test(document.getElementById('lg-paste-note').textContent)].join(' ')), 'rgb(236, 253, 243) true true');
    ck('메모·맡긴 곳엔 전화·사람 이름·마커 0', [await val(X.p, 'memo'), await val(X.p, 'client')].join('|'), '|');
    ck('저장 전 장부 0건(저절로 저장 0)', await nRows(X.p), 0);
    if (SHOT) await X.p.screenshot({ path: SHOT + '/99A_붙이기_360.png' });
    await save(X.p);
    ck('저장 → 1건 · 값 그대로', await X.p.evaluate(() => { const r = lgLive(lgAll())[0]; return [lgLive(lgAll()).length, r.fare, r.from, r.to, r.vat, r.goods, r.weight].join('|'); }), '1|150000|인천 서구 가좌동|시흥 정왕동|inc|식자재|1톤');
    ck('창 닫힘 · 메모리(__lgPasteNow·_lgPasteRest) 0', await X.p.evaluate(() => [!document.getElementById('ledger-modal'), window.__lgPasteNow === null, _lgPasteRest === null].join(' ')), 'true true true');
    await X.p.evaluate(() => { const id = Object.keys(lgAll())[0]; lgOpen(id); });
    ck('고치기 창엔 붙이기 칸 없음', await X.p.evaluate(() => !document.getElementById('lg-paste-box')), true);
    await X.p.evaluate(() => closeLedgerModal());

    console.log('\n════ ⓓ 부가세·받은 곳 = 가장 최근 건');
    await X.p.evaluate(() => lgOpen());
    ck('새 건 처음 값 부가세 = 포함(최근 건)', await val(X.p, 'vat'), 'inc');
    await X.p.evaluate(() => { document.getElementById('lg-fare').value = '90,000'; document.getElementById('lg-src').value = 'call'; document.getElementById('lg-vat').value = 'free'; });
    await save(X.p);
    await X.p.evaluate(() => lgOpen());
    ck('다음 새 건 = 면세 · 개별 콜', [await val(X.p, 'vat'), await val(X.p, 'src')].join('|'), 'free|call');
    await paste(X.p, '인천→부천 12만 부가세 별도 오늘');
    ck('안 고친 처음 값(면세·오늘)은 붙인 글이 바꿈 → 별도 · 다시 지우면 면세로', [await val(X.p, 'vat'), await X.p.evaluate(() => (lgPasteClear(), document.getElementById('lg-vat').value)), await X.p.evaluate(() => document.getElementById('lg-date').value === todayStr())].join('|'), 'add|free|true');

    console.log('\n════ ⓑ 덮지 않기 · 고르기 · 묻기');
    await X.p.evaluate(() => { document.getElementById('lg-fare').value = '100,000'; document.getElementById('lg-to').value = '부평'; document.getElementById('lg-vat').value = 'inc'; });
    await paste(X.p, '인천 남동 → 부천 오정 12만 부가세 별도');
    ck('사람이 적은 운임·내리는 곳·부가세는 그대로 · 싣는 곳만 채움', [await val(X.p, 'fare'), await val(X.p, 'to'), await val(X.p, 'vat'), await val(X.p, 'from')].join('|'), '100,000|부평|inc|인천 남동');
    const n1 = await note(X.p);
    ck('「바꿀까요?」 셋(운임·내리는 곳·부가세)', (n1.match(/바꿀까요/g) || []).length, 3);
    await X.p.evaluate(() => lgPasteUse('fare'));
    ck('「바꾸기」 → 운임 120,000', await val(X.p, 'fare'), '120,000');
    await X.p.evaluate(() => closeLedgerModal());
    await X.p.evaluate(() => lgOpen());
    await paste(X.p, '인천 부천 12만 13만');
    ck('운임 둘 → 칸 비움 · 고르기 단추 둘', [await val(X.p, 'fare'), await X.p.evaluate(() => document.querySelectorAll('#lg-paste-note button[onclick^="lgPastePick"]').length)].join('|'), '|2');
    await X.p.evaluate(() => lgPastePick(1));
    ck('고르기 → 130,000', await val(X.p, 'fare'), '130,000');
    await paste(X.p, '운임 15 인천→김포');
    ck('「운임 15」 → 칸 비움 · 「15만원인가요?」', [await val(X.p, 'fare'), /150,000원인가요/.test(await note(X.p))].join('|'), '|true');
    await X.p.evaluate(() => lgPasteAsk(0));
    ck('「네」 → 150,000', await val(X.p, 'fare'), '150,000');
    await paste(X.p, '');
    ck('붙인 글을 지우면 붙여 채운 칸도 비움(싣는 곳·내리는 곳·운임)', [await val(X.p, 'from'), await val(X.p, 'to'), await val(X.p, 'fare'), await note(X.p)].join('|'), '|||');
    await X.p.evaluate(() => closeLedgerModal());

    console.log('\n════ ⓒ 여러 건');
    const before = await nRows(X.p);
    await X.p.evaluate(() => lgOpen());
    await paste(X.p, '1) 내일 인천→부천 12만 ' + MARK + '\n2) 인천→김포 9만 왕복');
    ck('「2건으로 보여요」 · 첫 건 = 12만 · 부천 · 내일', [/2건으로 보여요/.test(await note(X.p)), await val(X.p, 'fare'), await val(X.p, 'to'), await X.p.evaluate(() => document.getElementById('lg-date').value === lgDayAdd(todayStr(), 1))].join('|'), 'true|120,000|부천|true');
    await save(X.p);
    ck('저장 → 다음 건 창 · 9만 · 김포 · 왕복 메모 · 「다음 건이에요」', await X.p.evaluate(() => [!!document.getElementById('ledger-modal'), document.getElementById('lg-fare').value, document.getElementById('lg-to').value, document.getElementById('lg-memo').value, /다음 건이에요/.test(document.getElementById('lg-paste-box').textContent)].join('|')), 'true|90,000|김포|왕복|true');
    ck('다음 건 창에 붙인 글 0(칸 값만 넘김)', await X.p.evaluate((mk) => document.getElementById('ledger-modal').innerHTML.indexOf(mk) < 0 && (document.getElementById('lg-paste') || {}).value === '', MARK), true);
    await save(X.p);
    ck('둘 다 저장(+2) · 셋째 창 없음', [(await nRows(X.p)) - before, await X.p.evaluate(() => !document.getElementById('ledger-modal'))].join(' '), '2 true');

    console.log('\n════ ⓕ 태그·긴 글·누름 수');
    await X.p.evaluate(() => lgOpen());
    await paste(X.p, '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script> "인천"→\'부천\' 12만 <b>굵게</b>');
    await X.p.waitForTimeout(200);
    ck('실행 0 · 칸 = 인천·부천·120,000 · 안내 글에 태그 0', [await X.p.evaluate(() => window.__xss === undefined), await val(X.p, 'from'), await val(X.p, 'to'), await val(X.p, 'fare'), await X.p.evaluate(() => /<img|<script|<b>/i.test(document.getElementById('lg-paste-note').innerHTML))].join('|'), 'true|인천|부천|120,000|false');
    const big = ('상품 목록 안내 ' + MARK + ' 0000 ').repeat(800) + '\n인천→부천 12만';
    const ms = await X.p.evaluate((big) => { const t0 = performance.now(); lgPasteOpen(); const ta = document.getElementById('lg-paste'); ta.value = big; ta.dispatchEvent(new Event('input', { bubbles: true })); return performance.now() - t0; }, big);
    ck('아주 긴 글(' + big.length + '자) → 1초 안 · 오류 0', [ms < 1000, X.p.__errs.length].join(' '), 'true 0');
    await X.p.evaluate(() => closeLedgerModal());
    /* 누름 수 — 실제로 눌러 센다: 「📋 오더 글 붙이기」 → (글 칸 길게 눌러 붙이기 = 1) → 「저장」 */
    await X.p.evaluate(() => lgOpen());
    let taps = 0;
    await X.p.click('#lg-paste-box button'); taps++;
    await X.p.fill('#lg-paste', '상)인천 남동공단 하)부천 오정동 12만5천'); taps++;   /* 붙이기 한 번 */
    await X.p.click('#lg-save'); taps++; await X.p.waitForTimeout(300);
    ck('누름 수: 붙이기 단추 1 · 붙이기 1 · 저장 1 = 3 · 저장됨 125,000', [taps, await X.p.evaluate(() => lgLive(lgAll()).some((r) => r.fare === 125000 && r.from === '인천 남동공단'))].join(' '), '3 true');

    console.log('\n════ ⓔ 원문 흔적 0');
    const trace = await X.p.evaluate(async (mk) => {
      let ls = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((k + localStorage.getItem(k)).indexOf(mk) >= 0) ls++; }
      let ss = 0; for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i); if ((k + sessionStorage.getItem(k)).indexOf(mk) >= 0) ss++; }
      let idb = 0, dbs = [];
      try { dbs = await indexedDB.databases(); } catch (e) {}
      for (const d of dbs) {
        await new Promise((res) => { const rq = indexedDB.open(d.name); rq.onerror = () => res(); rq.onsuccess = () => { const db = rq.result; const names = Array.from(db.objectStoreNames); if (!names.length) { db.close(); return res(); } const tx = db.transaction(names, 'readonly'); let left = names.length; names.forEach((n) => { const g = tx.objectStore(n).getAll(); g.onsuccess = () => { if (JSON.stringify(g.result).indexOf(mk) >= 0) idb++; if (--left === 0) { db.close(); res(); } }; g.onerror = () => { if (--left === 0) { db.close(); res(); } }; }); }; });
      }
      const mem = JSON.stringify([window.__lgPasteNow, _lgPasteRest]).indexOf(mk) >= 0;
      return [ls, ss, idb, dbs.length, mem].join(' ');
    }, MARK);
    ck('기기 칸·세션 칸·IndexedDB 에 마커 0 · 메모리 0 (IndexedDB 수는 참고)', trace.replace(/^(\d+ \d+ \d+) \d+ /, '$1 _ '), '0 0 0 _ false');
    ck('가짜 서버(장부 문서)에 마커 0 · 장부 문서 있음', [JSON.stringify(SERVER).indexOf(MARK) < 0, Object.keys(SERVER).some((k) => /ledger_/.test(k))].join(' '), 'true true');
    ck('바깥 요청 주소·몸통에 마커 0 · 콘솔에 마커 0', [NET.filter((x) => x.indexOf(MARK) >= 0 || x.indexOf(encodeURIComponent(MARK)) >= 0).length, X.p.__cons.filter((x) => x.indexOf(MARK) >= 0).length].join(' '), '0 0');
    ck('저장된 장부 줄에 마커·전화번호 0', await X.p.evaluate((mk) => { const s = JSON.stringify(lgAll()); return [s.indexOf(mk) < 0, !/010-?1234/.test(s)].join(' '); }, MARK), 'true true');
    ck('페이지 오류 0', X.p.__errs.length + (X.p.__errs.length ? ' ' + X.p.__errs.join(' | ') : ''), '0');
    await X.ctx.close();

    console.log('\n════ ⓖ 다른 업종 = v460 바이트');
    for (const biz of ['logistics', 'academy', 'public', 'delivery']) {
      const N = await page(b, fileNew, '?org=' + biz + '_demo'), O = await page(b, fileOld, '?org=' + biz + '_demo');
      const g = (P) => P.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} Date.now = () => 1798000000000; loginDemo(); switchTab('admin'); return getOrderedAdminTabs().map((t) => t.id).join(',') + '|' + document.getElementById('admin-nav').innerHTML; });
      const a1 = await g(N), a0 = await g(O);
      ck('  ' + biz + ' 탭 줄 = v460 · 장부·붙이기 0', [a1 === a0, /ledger|lg-paste/.test(a1)].join(' '), 'true false');
      await N.ctx.close(); await O.ctx.close();
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 400) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
