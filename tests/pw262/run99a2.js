/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드99-A2(v462) 실제 크롬 — 「오더 글 붙이기」 고침 다섯 (360px · 가짜 Firestore · 바깥 차단 · 실서버·발송 0)
   ① 한 오더 안 빈 줄 → 한 건 · 곳이 두 덩어리에 흩어지면 「한 건인가요, 2건인가요?」 → 고른 대로
   ② 붙여 쓴 날짜(내일상차) → 날짜 · 내리는 날만(익일착) → 날짜 칸 처음 값 + 「날짜를 확인해 주세요」
   ③ 부가세 미포함 → 별도 · 뜻 모르는 부가세 글 → 고르기(고르기 전 저장 막음) · 여러 건 다음 건에도
   ④ 날짜·부가세·받은 곳이 처음 값이면 노랑 점선 + 「처음 값이에요」
   ⑤ 「5톤 카고」 → 무게 안 채움 · 원문 흔적 0 · 다른 업종 탭 줄 = v461 바이트 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN99A2_OLD || require('../thisref.js').thisRef(461) || 'a8eb7d7';
const NEW_REF = process.env.COS_RUN99A2_NEW || require('../thisref.js').thisRef(462) || '';
const fileNew = COS_ROOT + '/_run99a2_new.html', fileOld = COS_ROOT + '/_run99a2_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const SHOT = process.env.COS_RUN99A2_SHOT || '';
const MARK = '쿠쿠마커칠칠삼이';
const SERVER = {}; let VER = {}; const NET = [];
async function page(b, file, q, scale) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: scale || 1, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = []; p.__cons = []; p.__alerts = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  p.on('console', (m) => p.__cons.push(m.text()));
  p.on('dialog', (d) => { p.__alerts.push(d.message()); d.accept(); });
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
    window._userBizType = 'logistics'; window._userBizSub = 'cargo'; window._userOrgId = 'logistics_t99a2'; window._firstSyncOk = true;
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
const look = (p, k) => p.evaluate((k) => { const e = document.getElementById('lg-' + k); const cs = getComputedStyle(e); return cs.backgroundColor === 'rgb(236, 253, 243)' ? '초록' : cs.backgroundColor === 'rgb(255, 250, 235)' && cs.borderTopStyle === 'dashed' ? '처음값' : cs.backgroundColor === 'rgb(254, 243, 242)' ? '고르세요' : '보통'; }, k);
const nRows = (p) => p.evaluate(() => lgLive(lgAll()).length);
const save = async (p) => { await p.evaluate(() => lgSaveModal()); await p.waitForTimeout(300); };
const fresh = async (p) => { await p.evaluate(() => { closeLedgerModal(); lgOpen(); }); };

(async () => {
  const b = await chromium.launch();
  try {
    const X = await page(b, fileNew, '', 2); await asCargo(X.p);
    await openLedger(X.p);
    console.log('════ ④ 처음 값 표시');
    await fresh(X.p);
    await paste(X.p, '인천→부천 12만 ' + MARK);
    ck('날짜·부가세·받은 곳 = 처음값(노랑 점선) · 운임·곳 = 초록', [await look(X.p, 'date'), await look(X.p, 'vat'), await look(X.p, 'src'), await look(X.p, 'fare'), await look(X.p, 'from')].join(' '), '처음값 처음값 처음값 초록 초록');
    ck('「처음 값(붙인 글에 없음): 날짜·부가세·받은 곳」', (await note(X.p)).indexOf('🟡 처음 값(붙인 글에 없음): 날짜·부가세·받은 곳 — 노랑 점선') >= 0, true);
    if (SHOT) await X.p.screenshot({ path: SHOT + '/99A2_처음값_360.png' });
    await paste(X.p, '오늘 인천→부천 12만 부가세 별도');
    ck('붙인 글이 날짜·부가세를 채우면 초록 · 받은 곳만 처음값', [await look(X.p, 'date'), await look(X.p, 'vat'), await look(X.p, 'src')].join(' '), '초록 초록 처음값');
    await X.p.evaluate(() => { const e = document.getElementById('lg-src'); e.value = 'call'; e.dispatchEvent(new Event('change')); });
    ck('받은 곳을 손으로 고르면 표시 걷힘', await look(X.p, 'src'), '보통');
    await paste(X.p, '');
    ck('글을 지우면 표시 모두 걷힘', [await look(X.p, 'date'), await look(X.p, 'vat'), await look(X.p, 'fare')].join(' '), '보통 보통 보통');

    console.log('\n════ ② 날짜');
    await fresh(X.p);
    await paste(X.p, '내일상차 인천→부천 12만');
    ck('「내일상차」 → 날짜 내일(초록) · 싣는 곳 인천(화살표 글 그대로 아님)', [await X.p.evaluate(() => document.getElementById('lg-date').value === lgDayAdd(todayStr(), 1)), await look(X.p, 'date'), await val(X.p, 'from'), await val(X.p, 'to')].join('|'), 'true|초록|인천|부천');
    await paste(X.p, '익일착 인천→부천 12만');
    const n2 = await note(X.p);
    ck('「익일착」 → 날짜 오늘 그대로(처음값) · 「날짜를 확인해 주세요 — 내리는 날만」', [await X.p.evaluate(() => document.getElementById('lg-date').value === todayStr()), await look(X.p, 'date'), /날짜를 확인해 주세요 — 붙인 글에는 내리는 날\(\d+\/\d+\)만 있어요/.test(n2)].join('|'), 'true|처음값|true');
    await paste(X.p, '오늘상차 내일하차 인천→부천 12만');
    ck('「오늘상차 내일하차」 → 오늘 · 알림 0', [await X.p.evaluate(() => document.getElementById('lg-date').value === todayStr()), await look(X.p, 'date'), /⚠/.test(await note(X.p))].join('|'), 'true|초록|false');

    console.log('\n════ ③ 부가세');
    await fresh(X.p);
    await paste(X.p, '인천→부천 12만 부가세 미포함');
    ck('「미포함」 → 별도(초록)', [await val(X.p, 'vat'), await look(X.p, 'vat')].join(' '), 'add 초록');
    await fresh(X.p);
    await paste(X.p, '인천→부천 12만 부가세 10%');
    ck('뜻 모르는 부가세 글 → 고르세요(분홍) · 단추 셋', [await look(X.p, 'vat'), await X.p.evaluate(() => document.querySelectorAll('#lg-paste-vatpick button').length)].join(' '), '고르세요 3');
    const before = await nRows(X.p); X.p.__alerts.length = 0;
    await save(X.p);
    ck('고르기 전 저장 → 막음 · 「부가세를 골라 주세요」 · 0건', [(await nRows(X.p)) - before, X.p.__alerts.some((a) => /부가세를 골라 주세요/.test(a)), await X.p.evaluate(() => !!document.getElementById('ledger-modal'))].join(' '), '0 true true');
    await X.p.evaluate(() => lgPasteVat('inc'));
    ck('「부가세 포함」 고름 → 초록 · 단추 걷힘', [await val(X.p, 'vat'), await look(X.p, 'vat'), await X.p.evaluate(() => !document.getElementById('lg-paste-vatpick'))].join(' '), 'inc 초록 true');
    await save(X.p);
    ck('저장 → 1건 · 부가세 포함', [(await nRows(X.p)) - before, await X.p.evaluate(() => lgLive(lgAll()).some((r) => r.fare === 120000 && r.vat === 'inc'))].join(' '), '1 true');
    await fresh(X.p);
    await paste(X.p, '인천→부천 12만 VAT 문의');
    await X.p.evaluate(() => { const e = document.getElementById('lg-vat'); e.value = 'free'; e.dispatchEvent(new Event('change')); });
    ck('손으로 부가세를 고르면 고르기 풀림', [await X.p.evaluate(() => !document.getElementById('lg-vat').getAttribute('data-need')), await X.p.evaluate(() => !document.getElementById('lg-paste-vatpick'))].join(' '), 'true true');
    await X.p.evaluate(() => closeLedgerModal());

    console.log('\n════ ① 빈 줄 · 한 건 / n건');
    await fresh(X.p);
    await paste(X.p, '상차: 인천 남동 / 하차: 부천 오정\n\n운임 12만원');
    ck('곳 덩어리 + 운임 덩어리 → 한 건(3칸) · 건 안내 0', [await val(X.p, 'from'), await val(X.p, 'to'), await val(X.p, 'fare'), /건으로 보여요|건인가요/.test(await note(X.p))].join('|'), '인천 남동|부천 오정|120,000|false');
    await fresh(X.p);
    await paste(X.p, '인천→부천\n\n김포→일산 15만');
    ck('곳이 두 덩어리 → 「한 건인가요, 2건인가요?」 · 칸 0', [/한 건인가요, 2건인가요\?/.test(await note(X.p)), await val(X.p, 'from'), await val(X.p, 'fare')].join('|'), 'true||');
    if (SHOT) await X.p.screenshot({ path: SHOT + '/99A2_몇건_360.png' });
    await X.p.evaluate(() => lgPasteApply('many'));
    ck('「2건」 → 첫 건 인천→부천(운임 비움) · 「2건으로 보여요」', [await val(X.p, 'from'), await val(X.p, 'to'), await val(X.p, 'fare'), /2건으로 보여요/.test(await note(X.p))].join('|'), '인천|부천||true');
    await X.p.evaluate(() => lgPasteApply('one'));
    ck('「한 건」 → 인천→부천 150,000 · 건 안내 0', [await val(X.p, 'from'), await val(X.p, 'to'), await val(X.p, 'fare'), /건으로 보여요/.test(await note(X.p))].join('|'), '인천|부천|150,000|false');
    await X.p.evaluate(() => closeLedgerModal());
    await fresh(X.p);
    await paste(X.p, '1) 인천→부천 12만 부가세 별도\n2) 인천→김포 9만 VAT 문의 익일착');
    await save(X.p);
    ck('다음 건 창 — 부가세 고르세요 · 날짜 처음값 · 「날짜를 확인해 주세요」', await X.p.evaluate(() => [document.getElementById('lg-fare').value, !!document.getElementById('lg-vat').getAttribute('data-need'), document.querySelectorAll('#lg-paste-vatpick button').length, /날짜를 확인해 주세요/.test(document.getElementById('lg-paste-box').textContent), document.getElementById('lg-paste-box').textContent.indexOf("처음 값(붙인 글에 없음)") >= 0].join('|')), '90,000|true|3|true|true');
    await X.p.evaluate(() => lgPasteVat('add')); await save(X.p);
    ck('둘째 건 저장(부가세 별도)', await X.p.evaluate(() => lgLive(lgAll()).some((r) => r.fare === 90000 && r.vat === 'add' && r.to === '김포')), true);

    console.log('\n════ ⑤ 차 크기 톤 · 흔적 0');
    await fresh(X.p);
    await paste(X.p, '5톤 카고 인천→부천 25만 ' + MARK);
    ck('「5톤 카고」 → 무게 비움 · 운임 250,000', [await val(X.p, 'weight'), await val(X.p, 'fare')].join('|'), '|250,000');
    await paste(X.p, '1톤 탑차 / 무게 500kg / 인천→부천 9만');
    ck('「무게 500kg」은 채움', await val(X.p, 'weight'), '500kg');
    await X.p.evaluate(() => closeLedgerModal());
    const tr = await X.p.evaluate(async (mk) => {
      let ls = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((k + localStorage.getItem(k)).indexOf(mk) >= 0) ls++; }
      let idb = 0; let dbs = []; try { dbs = await indexedDB.databases(); } catch (e) {}
      for (const d of dbs) await new Promise((res) => { const rq = indexedDB.open(d.name); rq.onerror = () => res(); rq.onsuccess = () => { const db = rq.result; const names = Array.from(db.objectStoreNames); if (!names.length) { db.close(); return res(); } const tx = db.transaction(names, 'readonly'); let left = names.length; names.forEach((n) => { const g = tx.objectStore(n).getAll(); g.onsuccess = () => { if (JSON.stringify(g.result).indexOf(mk) >= 0) idb++; if (--left === 0) { db.close(); res(); } }; g.onerror = () => { if (--left === 0) { db.close(); res(); } }; }); }; });
      return [ls, idb, JSON.stringify([window.__lgPasteNow, _lgPasteRest]).indexOf(mk) >= 0].join(' ');
    }, MARK);
    ck('기기 칸·IndexedDB 마커 0 · 메모리 0', tr, '0 0 false');
    ck('가짜 서버·바깥 요청·콘솔 마커 0', [JSON.stringify(SERVER).indexOf(MARK) < 0, NET.filter((x) => x.indexOf(MARK) >= 0 || x.indexOf(encodeURIComponent(MARK)) >= 0).length, X.p.__cons.filter((x) => x.indexOf(MARK) >= 0).length].join(' '), 'true 0 0');
    ck('페이지 오류 0', X.p.__errs.length + (X.p.__errs.length ? ' ' + X.p.__errs.join(' | ') : ''), '0');
    await X.ctx.close();

    console.log('\n════ 다른 업종 = v461 바이트');
    for (const biz of ['logistics', 'academy', 'public', 'delivery']) {
      const N = await page(b, fileNew, '?org=' + biz + '_demo'), O = await page(b, fileOld, '?org=' + biz + '_demo');
      const g = (P) => P.p.evaluate(() => { try { localStorage.clear(); } catch (e) {} loginDemo(); switchTab('admin'); return getOrderedAdminTabs().map((t) => t.id).join(',') + '|' + document.getElementById('admin-nav').innerHTML; });
      const a1 = await g(N), a0 = await g(O);
      ck('  ' + biz + ' 탭 줄 = v461 · 장부·붙이기 0', [a1 === a0, /ledger|lg-paste/.test(a1)].join(' '), 'true false');
      await N.ctx.close(); await O.ctx.close();
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 400) : e); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
