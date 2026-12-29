/* 코스로드96-A(v453) 스텁 — 개인화물 운행 장부 셈·합치기 (index.html 의 장부 한 벌을 그대로 떠서 돌린다 · 서버 0)
   ① 셈: 부가세 별도·포함·면세 · 뗀 돈 · 든 돈 · 남은 돈 · 받을 돈(일부·받음) · 합계
   ② 두 기기 — 건마다 at 큰 쪽 · 서로 다른 건은 둘 다 남음 · 지움 표시는 되살아나지 않음
   ③ 달 넘김 — 날짜를 다른 달로 고치면 옛 달에 지움 표시 · 월말 자정·해 넘김 경계
   ④ 받을 날 지남(일 수) · 맡긴 곳별 묶음 · 세무 줄(과세·면세·지출) · 3,000건 셈 시간·한 달 문서 크기
   ⑤ 끊긴 곳 → 대기열 → 이어지면 올림(가짜 트랜잭션) · 보낸 뒤 또 고친 건은 대기열에 남음 */
const fs = require('fs');
const vm = require('vm');
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const SRC = fs.readFileSync(COS_ROOT + '/index.html', 'utf8').replace(/\r\n/g, '\n');
const a = SRC.indexOf('/* ══ ★★ 96-A('), b = SRC.indexOf('// ===== 데모 계정용 샘플 데이터');
const MOD = SRC.slice(a, b);
/* 96-B — 깨진 문서 가드는 이력(92-V)과 같은 한 벌 dlvParseSnap 을 쓴다 → 그 함수도 떠 온다 */
const PARSE = (() => { const i = SRC.indexOf('function dlvParseSnap('); const e = SRC.indexOf('\n}\n', i); return SRC.slice(i, e + 3); })();
function env(o) {
  const store = {};
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const fsDocs = o.fsDocs || {}; if (!fsDocs.__v) Object.defineProperty(fsDocs, '__v', { value: {}, enumerable: false });
  let online = o.online !== false;
  const ctx = {
    console, Date, Math, JSON, crypto: require('crypto').webcrypto, Object, Array, String, Number, isFinite, Promise, setTimeout,
    localStorage: ls, window: { addEventListener: () => {}, _db: {}, _firestore: null },
    todayStr: () => o.today || '2026-12-29',
    localDateStr: (d) => d.toISOString().slice(0, 10),
    getFbOrgId: () => 'logistics_T', isDemoMode: () => false, isReadOnlyMode: () => false, okToWriteNow: () => true,
    isCargo: () => true, demoBlockNotice: () => {}, members: [], orgSettings: {}, fmtNum: (n) => String(n),
    loadCarlog: () => ({ records: o.carlog || [] }), dlvDoneMap: () => o.done || {},
    dlvReadDoc: async (key) => { if (!online) return { ok: false }; const d = fsDocs[key]; return d ? { ok: true, exists: true, val: JSON.parse(d.value) } : { ok: true, exists: false, val: null }; }
  };
  ctx.window._firestore = {
    doc: (db, ...p) => ({ key: p[p.length - 1] }),
    /* Firestore 와 같게 — 읽은 문서가 그 사이 바뀌었으면 다시 돈다(낙관적 동시성 · 공식 문서 「transaction … re-run」) */
    runTransaction: async (db, fn) => {
      if (!online) throw new Error('offline');
      for (let tries = 0; tries < 5; tries++) {
        const sets = {}, seen = {};
        const tx = { get: async (ref) => { seen[ref.key] = fsDocs.__v[ref.key] || 0; await new Promise((r) => setTimeout(r, 1)); return { exists: () => !!fsDocs[ref.key], data: () => fsDocs[ref.key] }; }, set: (ref, v) => { sets[ref.key] = v; } };
        const r = await fn(tx);
        if (Object.keys(seen).some((k) => (fsDocs.__v[k] || 0) !== seen[k])) continue;
        Object.keys(sets).forEach((k) => { fsDocs[k] = sets[k]; fsDocs.__v[k] = (fsDocs.__v[k] || 0) + 1; });
        return r;
      }
      throw new Error('contention');
    }
  };
  vm.createContext(ctx);
  vm.runInContext(PARSE + MOD, ctx);
  ctx.__fs = fsDocs; ctx.__ls = store; ctx.__set = (v) => { online = v; };
  return ctx;
}
(async () => {
  console.log('\n① 셈');
  const E = env({});
  const r1 = { fare: 100000, vat: 'add', fee: 10000, ins: 1000, toll: 3000, park: 2000, wait: 0, etc: 500 };
  ck('별도: 받을 총액 = 운임 + 10%', E.lgGross(r1), 110000);
  ck('포함·면세: 운임 그대로', [E.lgGross({ fare: 100000, vat: 'inc' }), E.lgGross({ fare: 100000, vat: 'free' })].join(','), '100000,100000');
  ck('뗀 돈 = 수수료 + 산재', E.lgTaken(r1), 11000);
  ck('든 돈 = 통행료·주차·대기·기타', E.lgSpent(r1), 5500);
  ck('남은 돈 = 총액 − 뗀 − 든', E.lgLeft(r1), 93500);
  ck('받을 돈: 안 받음 = 총액 − 뗀 돈', E.lgOwed(Object.assign({}, r1, { recv: { st: 'none' } })), 99000);
  ck('  일부 30,000 받음', E.lgOwed(Object.assign({}, r1, { recv: { st: 'part', amt: 30000 } })), 69000);
  ck('  다 받음 = 0', E.lgOwed(Object.assign({}, r1, { recv: { st: 'all' } })), 0);
  ck('  일부가 더 많아도 0 아래로 안 감', E.lgOwed(Object.assign({}, r1, { recv: { st: 'part', amt: 999999 } })), 0);
  ck('별도 10% 반올림(33,333 → 3,333)', E.lgGross({ fare: 33333, vat: 'add' }), 36666);
  const s = E.lgSum([r1, { fare: 50000, vat: 'inc' }]);
  ck('합계 건수·운임·남은 돈', [s.n, s.gross, s.left].join(','), '2,160000,143500');
  ck('글자·빈 값은 0', E.lgGross({ fare: 'x' }) + E.lgSpent({ toll: null }), 0);

  console.log('\n② 두 기기 합치기');
  const A = { x: { id: 'x', at: 5, fare: 1 }, y: { id: 'y', at: 1, fare: 2 } };
  const B = { x: { id: 'x', at: 7, fare: 9 }, z: { id: 'z', at: 2, fare: 3 } };
  const M = E.lgMergeRows(A, B);
  ck('서로 다른 건 둘 다(x·y·z)', Object.keys(M).sort().join(','), 'x,y,z');
  ck('같은 건은 나중 at(9)', M.x.fare, 9);
  ck('옛 at 은 못 이김', E.lgMergeRows(B, { x: { id: 'x', at: 3, fare: 0 } }).x.fare, 9);
  const D = E.lgMergeRows({ q: { id: 'q', at: 9, del: 1, date: '2026-12-01' } }, { q: { id: 'q', at: 4, fare: 5, date: '2026-12-01' } });
  ck('지움 표시가 옛 판에 안 되살아남', E.lgLive(D).length, 0);

  console.log('\n③ 달 넘김 · 월말 자정 · 해 넘김');
  {
    const X = env({});
    await X.lgPut({ id: 'm1', date: '2026-12-31', fare: 1000, vat: 'add' });
    ck('12-31 건 → 12월 문서', !!X.__fs.ledger_202612 && !X.__fs.ledger_202701, true);
    await X.lgPut(Object.assign({}, X.lgAll().m1, { date: '2027-01-01' }));
    const dec = JSON.parse(X.__fs.ledger_202612.value).rows, jan = JSON.parse(X.__fs.ledger_202701.value).rows;
    ck('01-01 로 고침 → 1월 문서에 그 건', !!jan.m1 && jan.m1.date, '2027-01-01');
    ck('  12월에는 지움 표시(옛 건은 12월 판 그대로 → 지움 표시가 가림)', E.lgLive(X.lgMergeRows(dec, jan)).map((r) => r.id + ':' + r.date).join(','), 'm1:2027-01-01');
    ck('목록 문서에 두 달', JSON.parse(X.__fs.ledgerIdx.value).months.join(','), '202612,202701');
    ck('12월 합계 0 · 1월 1건', [X.lgMonthList('2026-12').length, X.lgMonthList('2027-01').length].join(','), '0,1');
    const Y = env({});
    await Y.lgPull(); ck('다른 기기가 받아도 1건(1월)', Y.lgLive(Y.lgAll()).length + '', '0');
    const Z = env({ fsDocs: X.__fs }); await Z.lgPull();
    ck('같은 서버를 받으면 1월 1건만', Z.lgLive(Z.lgAll()).map((r) => r.date).join(','), '2027-01-01');
  }

  console.log('\n④ 받을 날 · 맡긴 곳별 · 세무 줄 · 차계부');
  {
    const list = [{ id: 1, client: 'A', fare: 100000, vat: 'add', due: '2026-12-20', date: '2026-12-10' }, { id: 2, client: 'A', fare: 50000, vat: 'inc', due: '2026-12-29', date: '2026-12-11' },
      { id: 3, client: 'B', fare: 70000, vat: 'free', due: '2026-12-01', recv: { st: 'all' }, date: '2026-12-12' }, { id: 4, client: '', fare: 10000, vat: 'add', date: '2026-12-12', fee: 1000 }];
    const od = E.lgOverdue(list, '2026-12-29');
    ck('받을 날 지난 못 받은 건(12-20 → 9일) · 오늘·받은 건 빼고', od.map((o) => o.r.id + ':' + o.days).join(','), '1:9');
    const g = E.lgByClient(list);
    ck('맡긴 곳별 — 못 받은 돈 큰 차례', g.map((x) => x.client + ':' + x.owed).join(','), 'A:160000,(맡긴 곳 없음):10000,B:0');
    const T = env({}); for (const r of list) await T.lgPut(Object.assign({}, r, { id: 'r' + r.id }));
    const tr = T.lgTaxRows('2026-12');
    ck('세무 줄 — 과세 수입(별도·포함) · 면세 수입 · 지출', tr.map((x) => x.kind + '/' + x.part + ':' + x.amount).join(','), 'income/tax:171000,income/free:70000,expense/cost:1000');
    const C = env({ carlog: [{ type: 'fuel', date: '2026-12-05', amount: 80000 }, { type: 'repair', date: '2026-12-20', amount: 30000 }, { type: 'acc', date: '2026-12-21', amount: 999 }, { type: 'other', date: '2026-12-21', amount: 5 }, { type: 'fuel', date: '2026-11-30', amount: 7 }] });
    ck('차계부 기름값·정비비(그 달 · 사고·그 밖 빼고)', C.lgCarlogCost('2026-12-01', '2026-12-31'), 110000);
  }

  console.log('\n⑤ 끊긴 곳 → 대기열 → 이어지면 올림');
  {
    const X = env({ online: false });
    await X.lgPut({ id: 'o1', date: '2026-12-29', fare: 5000, vat: 'add' });
    ck('끊김: 서버 0 · 대기열 1', [Object.keys(X.__fs).length, Object.keys(JSON.parse(X.__ls['tkd_ledger_q__logistics_T'])).length].join(','), '0,1');
    ck('  이 기기 장부에는 있음', X.lgLive(X.lgAll()).length, 1);
    X.__set(true); const ok = await X.lgFlush();
    ck('이어짐: 올림 성공 · 대기열 0', [ok, Object.keys(JSON.parse(X.__ls['tkd_ledger_q__logistics_T'])).length].join(','), 'true,0');
    /* 두 기기 동시 — 각자 다른 건 */
    const shared = {};
    const P1 = env({ fsDocs: shared }), P2 = env({ fsDocs: shared });
    await Promise.all([P1.lgPut({ id: 'p1', date: '2026-12-29', fare: 1, vat: 'add' }), P2.lgPut({ id: 'p2', date: '2026-12-29', fare: 2, vat: 'add' })]);
    ck('두 기기 동시 — 서버에 둘 다', Object.keys(JSON.parse(shared.ledger_202612.value).rows).sort().join(','), 'p1,p2');
  }

  console.log('\n⑦ 96-A 덧붙임 — 받은 곳 · 아이디 · 바깥 번호');
  {
    const L = [{ id: 'a', fare: 100000, vat: 'add', src: 'office' }, { id: 'b', fare: 50000, vat: 'inc', src: 'call' }, { id: 'c', fare: 30000, vat: 'free', src: 'direct' }, { id: 'd', fare: 20000, vat: 'add', src: '' }, { id: 'e', fare: 10000, vat: 'add' }, { id: 'f', fare: 5000, vat: 'add', src: 'weird' }];
    const g = E.lgBySrc(L);
    ck('받은 곳별 = 사무실·콜·직접·안 고름(빈칸·옛 건·모르는 값)', g.map((x) => x.src + ':' + x.n + ':' + x.gross).join(','), 'office:1:110000,call:1:50000,direct:1:30000,:3:38500');
    ck('  넷을 더하면 전체와 같음(건수·운임·남은 돈)', [g.reduce((s, x) => s + x.n, 0), g.reduce((s, x) => s + x.gross, 0), g.reduce((s, x) => s + x.left, 0)].join(','), [E.lgSum(L).n, E.lgSum(L).gross, E.lgSum(L).left].join(','));
    const ids = new Set(); for (let i = 0; i < 20000; i++) ids.add(E.lgNewId());
    ck('아이디 2만 개 겹침 0', ids.size, 20000);
  }
  console.log('\n⑥ 3,000건 · 한 달 문서 크기');
  {
    const X = env({}); const all = {};
    for (let i = 0; i < 3000; i++) { const mo = 1 + (i % 12); all['b' + i] = { id: 'b' + i, date: '2026-' + String(mo).padStart(2, '0') + '-' + String(1 + (i % 28)).padStart(2, '0'), client: '바른로지스(알선)', from: '인천 서구 봉수대로 100', to: '인천 연수구 송도과학로 30', goods: '식자재', weight: '1톤', fare: 150000 + i, vat: 'add', fee: 15000, toll: 3200, due: '2026-12-31', recv: { st: 'part', amt: 1000, date: '2026-12-01' }, memo: '', at: i }; }
    X.__ls['tkd_ledger__logistics_T'] = JSON.stringify(all);
    const t0 = Date.now(); const s3 = X.lgSum(X.lgLive(X.lgAll())); const ms = Date.now() - t0;
    ck('3,000건 합계 셈 1초 안', ms < 1000, true);
    ck('  건수', s3.n, 3000);
    const per = JSON.stringify({ v: 1, rows: Object.fromEntries(Object.entries(all).filter(([k, r]) => r.date.slice(0, 7) === '2026-01')) }).length;
    ck('한 달(250건) 문서 < 1MiB/8', per < 131072, true);
    const one = JSON.stringify(all.b0).length;
    console.log('     (한 건 ' + one + '바이트 · 1MiB 한 달 문서 ≈ ' + Math.floor(1048576 / one) + '건)');
  }
  console.log('\n⑦ 96-B — 대기료는 더 받는 돈 · 깨진 문서는 안 씀');
  {
    const r = { fare: 100000, vat: 'add', wait: 10000, hand: 2000, toll: 3000, park: 1000, etc: 500, fee: 5000 };
    ck('받을 총액 = (운임 + 대기료 + 수작업비) × 1.1', E.lgGross(r), 123200);
    ck('든 돈 = 통행료 + 주차 + 기타(대기료 0)', E.lgSpent(r), 4500);
    ck('남은 돈 = 총액 − 뗀 돈 − 든 돈', E.lgLeft(r), 113700);
    ck('면세 · 대기료도 부가세 0', E.lgGross({ fare: 100000, vat: 'free', wait: 10000 }), 110000);
    ck('포함 · 대기료 그대로', E.lgGross({ fare: 110000, vat: 'incl', wait: 10000 }), 120000);
    const X = env({ fsDocs: { ledger_202612: { value: '{"v":1,"rows":' } } });
    await X.lgPut({ id: 'c1', date: '2026-12-29', fare: 1000, vat: 'add' });
    ck('깨진 그 달 문서는 그대로', X.__fs.ledger_202612.value, '{"v":1,"rows":');
    ck('  그 건은 대기열에 남음', Object.keys(X.lgQueue()).join(','), 'c1');
    const Y = env({ fsDocs: { ledgerIdx: { value: '{"months":5}' } } });
    await Y.lgPut({ id: 'c2', date: '2026-12-29', fare: 1000, vat: 'add' });
    ck('목록 문서 꼴이 틀림 → 그 달도 안 씀 · 대기열', [!!Y.__fs.ledger_202612, Object.keys(Y.lgQueue()).join(',')].join(' '), 'false c2');
  }
  console.log('\n⑧ 96-C — 명세서 받은 돈은 이어진 장부 건에서');
  {
    const X = env({});
    await X.lgPut({ id: 'p1', date: '2026-12-21', fare: 100000, vat: 'add', fee: 10000, inv: 'iv1', recv: { st: 'part', amt: 30000 } });
    await X.lgPut({ id: 'p2', date: '2026-12-21', fare: 50000, vat: 'free', inv: 'iv1', recv: { st: 'none' } });
    await X.lgPut({ id: 'p3', date: '2026-12-21', fare: 9000, vat: 'add', inv: 'iv2', recv: { st: 'all' } });
    const iv1 = { id: 'iv1', kind: 'sale', total: 160000 }, iv2 = { id: 'iv2', kind: 'sale', total: 9900 }, iv3 = { id: 'iv3', kind: 'sale', total: 5000 };
    ck('못 받은 돈 = (110,000−10,000−30,000) + 50,000', X.lgInvUnpaid(iv1), 120000);
    ck('수금액 = 합계 − 못 받은 돈(뗀 돈은 받은 것으로)', X.lgInvCollected(iv1), 40000);
    ck('다 받음 → 못 받은 돈 0 · 수금 = 합계', [X.lgInvUnpaid(iv2), X.lgInvCollected(iv2)].join(','), '0,9900');
    ck('장부에 없는 명세서 → 0 · 0', [X.lgInvUnpaid(iv3), X.lgInvCollected(iv3)].join(','), '0,0');
    ck('매입 명세서는 장부 셈 안 함', X.lgInvOn({ id: 'iv1', kind: 'purchase' }), false);
    await X.lgPut(Object.assign({}, X.lgAll().p2, { del: 1 }));
    ck('장부 건 지움 → 그만큼 빠짐', X.lgInvUnpaid(iv1), 70000);
  }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
