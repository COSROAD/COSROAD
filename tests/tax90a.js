/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드90-A(v360) 긴급 — 수금이 말없이 안 되던 결함(세무 달 모양 깨짐)
   ① 재현: 그 달이 {expense:[…]}(income 없음)일 때 앞 판(v359) addIncomeRecord → TypeError(reading 'push') / 지금은 정상
   ② loadTaxData 모양 고침 — income·expense 가 배열이 아니면 [] · 다른 칸 그대로 · 달이 아닌 값은 손대지 않음
   ③ 빈 배열은 서버로 안 간다 — 고친 값과 원래 값의 mapFlat 이 같다 · 차이표 0
   ④ 두 기기 흉내 — A 지출만 → 서버에 한쪽 달 생김(재현) → B 가 그 위에 수입 → 서버 달에 둘 다 · A 지출 그대로
   ⑤ 같은 꼴 전수 — 세무 달을 만드는 자리 넷이 모두 taxMonth · 옛 `if(!data[key]) data[key]={income:[],expense:[]}` 0 ·
      쓰는 자리 넷(수금·납부·결제수단 납부·직접 입력)이 「세무 먼저 → 저장」 + try/catch 알림
   ⑥ taxGapCheck — 납부는 있는데 세무 수입 줄이 없는 건수만(학원 · 물류) · 읽기만(저장 0)
   ⑦ MAP_KEYS 일곱 — 한쪽만 와서 터질 꼴은 tax 뿐(MAP_ROWS) · 나머지 읽기는 이미 빈 묶음으로 받친다
   ★ 바깥 호출 0 · 가짜 localStorage */
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(58) + String(got).slice(0, 80) + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const OLD = LF(execSync('git show 6e7ad83:index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }).toString());
const TR = require('./thisref.js');
const THIS_REF = TR.thisRef(360);

function fnSrc(s, name) { const a = s.indexOf('function ' + name + '('); if (a < 0) return ''; return s.slice(a, s.indexOf(NL + '}', a) + 2); }
function varLine(s, name) { const a = s.indexOf('var ' + name + ' '); return a < 0 ? '' : s.slice(a, s.indexOf(';', a) + 1); }   /* 여러 줄 문장(MAP_DEPTH)도 ; 까지 */
/* 세무 한 벌 + 동기화 한 벌을 떠서 가짜 localStorage 로 돌린다 */
function env(src, store) {
  const names = ['taxMonth', 'loadTaxData', 'taxRow', 'taxAddRows', 'addIncomeRecord', 'addExpenseRecord', 'taxGapCheck', 'payTaxRowIsMember', 'payPaidAmt', 'chargeOf', 'monthlyHistOf', 'ymKey', 'ymNow',
    '_mapRows', '_rowsAllHaveId', 'ensureListIds', 'ensureTaxIds', 'mapFlat', 'mapDiff', 'mapPatchEmpty', 'mapApply', '_mpDepth', '_lsIdOf', '_csJson'];
  const body = ['MAP_KEYS', 'MAP_SEP', 'MAP_DEPTH', 'MAP_ROWS'].map((n) => varLine(src, n)).join(NL) + NL
    + names.map((n) => fnSrc(src, n)).join(NL) + NL;
  const saved = [];
  const fn = new Function('localStorage', 'saved', 'members', 'bizType',
    'function todayStr(){ return "2026-12-07"; } function T(x){ return x; } function getBizType(){ return bizType; }' + NL
    + 'function loadPayments(){ return JSON.parse(localStorage.getItem("tkd_payments")||"{}"); }' + NL
    + 'function saveTaxData(d){ if(typeof ensureTaxIds==="function") ensureTaxIds(d); localStorage.setItem("tkd_tax", JSON.stringify(d)); saved.push("tax"); }' + NL
    + body + NL + 'return { ' + names.filter((n) => fnSrc(src, n)).join(',') + ' };');
  return (members, bizType) => fn(store, saved, members || [], bizType || 'academy');
}
function store(init) { const m = Object.assign({}, init || {}); return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, _m: m }; }
const ROW = (id, name, amt) => ({ id: id, name: name, amount: amt, category: '매입 대금', date: '2026-12-05' });

console.log('════ ① 재현 · 고친 뒤');
{
  const st = store({ tkd_tax: JSON.stringify({ '2026_12': { expense: [ROW('t1', '쌀가게 (현금)', 50000)] } }) });
  const O = env(OLD, st)();
  let err = '';
  try { O.addIncomeRecord(2026, 12, '김밥천국 (현금)', 30000, '매출 대금', { invId: 'i1', payIdx: 0, memberId: 3 }, null, '2026-12-07'); } catch (e) { err = e.constructor.name + ': ' + e.message; }
  ck('★ 앞 판(v359) — income 없는 달에 수금 → TypeError(push)', /TypeError: Cannot read properties of undefined \(reading 'push'\)/.test(err), true);
  ck('  앞 판 — 그때 세무 저장 0(말없이 멈춤)', JSON.parse(st.getItem('tkd_tax'))['2026_12'].income === undefined, true);
  let err2 = '';
  try { O.addExpenseRecord(2026, 11, 'x', 1, 'y', null, null, '2026-11-01'); } catch (e) { err2 = e.message; }
  const st2 = store({ tkd_tax: JSON.stringify({ '2026_11': { income: [] } }) });
  try { env(OLD, st2)().addExpenseRecord(2026, 11, 'x', 1, 'y', null, null, '2026-11-01'); err2 = ''; } catch (e) { err2 = e.message; }
  ck('  앞 판 — 지출 쪽도 같은 꼴(expense 없는 달 → push)', /reading 'push'/.test(err2), true);
  const st3 = store({ tkd_tax: JSON.stringify({ '2026_12': { expense: [ROW('t1', '쌀가게 (현금)', 50000)] } }) });
  const N = env(APP, st3)();
  let e3 = ''; try { N.addIncomeRecord(2026, 12, '김밥천국 (현금)', 30000, '매출 대금', { invId: 'i1', payIdx: 0, memberId: 3 }, null, '2026-12-07'); } catch (e) { e3 = e.message; }
  const m12 = JSON.parse(st3.getItem('tkd_tax'))['2026_12'];
  ck('★ 지금 — 같은 달에 수금 → 오류 0 · 수입 줄 1 · 지출 그대로', (e3 || 'ok') + '/' + m12.income.length + '/' + m12.expense.length + '/' + m12.expense[0].name, 'ok/1/1/쌀가게 (현금)');
  ck('  수입 줄 모양 종전 그대로(link·과세·날짜 · id 붙음)', [m12.income[0].source, m12.income[0].linkInvId, m12.income[0].linkPayIdx, m12.income[0].taxType, m12.income[0].date, !!m12.income[0].id].join(','), 'payment,i1,0,과세,2026-12-07,true');
  const st4 = store({ tkd_tax: JSON.stringify({ '2026_11': { income: [] } }) });
  let e4 = ''; try { env(APP, st4)().addExpenseRecord(2026, 11, 'x', 1, 'y', null, null, '2026-11-01'); } catch (e) { e4 = e.message; }
  ck('  지금 — expense 없는 달에 지출 → 오류 0', e4 || 'ok', 'ok');
}

console.log(NL + '════ ② loadTaxData 모양');
{
  const st = store({ tkd_tax: JSON.stringify({ a: { expense: [1] }, b: { income: [2] }, c: {}, d: { income: null, expense: 'x', memo: '메모' }, e: 5 }) });
  const d = env(APP, st)().loadTaxData();
  ck('★ 한쪽만·둘 다 없음·null·글자 → 모두 배열', ['a', 'b', 'c', 'd'].map((k) => Array.isArray(d[k].income) + '' + Array.isArray(d[k].expense)).join(','), 'truetrue,truetrue,truetrue,truetrue');
  ck('  있던 줄 그대로 · 다른 칸 그대로', JSON.stringify([d.a.expense, d.b.income, d.d.memo]), '[[1],[2],"메모"]');
  ck('  달이 아닌 값(숫자)은 손대지 않음', d.e, 5);
  ck('  깨진 글·없는 값 → {}', JSON.stringify(env(APP, store({ tkd_tax: '{깨짐' }))().loadTaxData()) + JSON.stringify(env(APP, store({}))().loadTaxData()), '{}{}');
}

console.log(NL + '════ ③ 빈 배열은 서버로 안 간다');
{
  const raw = { '2026_12': { expense: [ROW('t1', 'a', 1)] }, '2026_11': { income: [{ id: 'r1', name: 'b', amount: 2 }] } };
  const N = env(APP, store({ tkd_tax: JSON.stringify(raw) }))();
  const filled = N.loadTaxData();
  ck('★ 고친 값과 원래 값의 펼침(mapFlat)이 같다', JSON.stringify(N.mapFlat(filled, 'tax')) === JSON.stringify(N.mapFlat(raw, 'tax')), true);
  ck('  원래 값을 기준본으로 두면 차이표 0(쓰기 0)', N.mapPatchEmpty(N.mapDiff(raw, filled, 'tax')), true);
}

console.log(NL + '════ ④ 두 기기 흉내');
{
  const N = env(APP, store({}))();
  /* A: 빈 서버 위에 지출 한 줄 */
  const A0 = {}, A1 = { '2026_12': { income: [], expense: [ROW('ea', '쌀가게', 50000)] } };
  const srv1 = N.mapApply({}, N.mapDiff(A0, A1, 'tax'));
  ck('  재현 — 서버 달은 한쪽(지출)만 생긴다(mapApply 줄 갈래)', JSON.stringify(Object.keys(srv1['2026_12'])), '["expense"]');
  /* B: 그 서버 값을 받아 읽고 수입을 더한다 */
  const stB = store({ tkd_tax: JSON.stringify(srv1) });
  const B = env(APP, stB)();
  let eb = ''; try { B.addIncomeRecord(2026, 12, '김밥천국', 30000, '매출 대금', { invId: 'i9', payIdx: 0, memberId: 1 }, null, '2026-12-07'); } catch (e) { eb = e.message; }
  const Bl = JSON.parse(stB.getItem('tkd_tax'));
  const p = B.mapDiff(srv1, Bl, 'tax');
  const srv2 = B.mapApply(srv1, p);
  ck('★ B 수금 오류 0 · 차이표 = 수입 줄 하나만(빈 배열 0)', (eb || 'ok') + '/' + Object.keys(p.put).length + '/' + p.drop.length + '/' + Object.keys(p.put)[0].split(String.fromCharCode(1))[1], 'ok/1/0/income');
  ck('★ 서버 달에 수입·지출 둘 다 · A 지출 그대로', srv2['2026_12'].income.length + '/' + srv2['2026_12'].expense.length + '/' + srv2['2026_12'].expense[0].id, '1/1/ea');
}

console.log(NL + '════ ⑤ 같은 꼴 전수');
{
  ck('★ 옛 `if(!data[key]) data[key]={income:[],expense:[]}` 0', (APP.match(/if\(!data\[key\]\) data\[key\]=\{income:\[\],expense:\[\]\}/g) || []).length, 0);
  ck('  앞 판에는 셋 + 결제수단 납부 하나(재현)', (OLD.match(/if\(!data\[key\]\) data\[key\]=\{income:\[\],expense:\[\]\}/g) || []).length + '/' + /if\(!taxData\[taxKey\]\) taxData\[taxKey\] = \{income:\[\],expense:\[\]\};/.test(OLD), '3/true');
  ck('  taxMonth 정의 1 + 쓰는 자리 넷(loadTaxData·묶어 쓰기·결제수단 납부·직접 입력)', (APP.match(/taxMonth\((d|data|taxData), /g) || []).length, 6);   /* ★ 96-A: 운행 장부 「세무로 가져오기」 도 taxMonth 로(같은 꼴) */
  const body = (n) => fnSrc(APP, n);
  const order = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b); return i >= 0 && j > i; };
  ck('★ 수금 — 세무 줄 모아 먼저 쓰고 → 명세서 저장 · try/catch 알림', order(body('logiCollect'), 'try{ taxAddRows(_taxRows); saveInvoicesList(list); }', "catch(e){ alert('저장하지 못했어요") && !/addIncomeRecord|addExpenseRecord/.test(body('logiCollect')), true);
  ck('★ 납부 — 세무 먼저 → 납부 저장 · try/catch', /try\{ taxAddRows\(_rows\); savePayments\(data\); \}/.test(body('confirmPayment')) && /alert\('저장하지 못했어요/.test(body('confirmPayment')), true);
  ck('  앞 판 납부는 납부 저장이 먼저였다(반쪽 재현)', order(fnSrc(OLD, 'confirmPayment'), 'savePayments(data);', 'addIncomeRecord('), true);
  ck('★ 결제수단 고르기 납부 — 세무 저장 뒤 납부 저장 · try/catch', order(body('payMarkPaid') || body('selectPayMethod'), 'saveTaxData(taxData);', 'savePayments(data);')   /* ★ 92-L: 두 납부 길이 payMarkPaid 한 벌 */ && /\}catch\(e\)\{ alert\('저장하지 못했어요/.test(body('selectPayMethod')), true);
  ck('  앞 판 결제수단 납부도 납부가 먼저였다', order(fnSrc(OLD, 'selectPayMethod'), 'savePayments(data);', 'saveTaxData(taxData);'), true);
  ck('★ 세무 직접 입력(수입·지출) — taxMonth · try/catch', /var mv = taxMonth\(data, key\);/.test(body('addTaxRecordUnified')) && /\}catch\(e\)\{ alert\('저장하지 못했어요/.test(body('addTaxRecordUnified')), true);
  /* ★ 92-L: 이 칸은 그 회차(90-A)의 약속 — 그 커밋 글로 잰다(92-L 이 납부처리 한 벌 갈래에 같은 알림 하나를 더했다) */
  ck('  알림 글 — 「저장하지 못했어요 — 새로고침 후 다시 해 주세요.(오류: …)」', ((THIS_REF ? LF(TR.srcAt(THIS_REF)) : APP).match(/'저장하지 못했어요 — 새로고침 후 다시 해 주세요\.\\n\(오류: '\+\(\(e&&e\.message\)\|\|e\)\+'\)'/g) || []).length, 4);
}

console.log(NL + '════ ⑥ taxGapCheck — 읽기만 · 건수만');
{
  const st = store({
    tkd_payments: JSON.stringify({ '1_2026_11': { paid: true }, '2_2026_11': { paid: true }, '3_2026_11': { paid: true }, '4_2026_11': { paid: false }, '5_2026_11': { paid: true } }),
    tkd_tax: JSON.stringify({ '2026_11': { income: [{ id: 'a', name: '가하은 수강료(현금)', linkMemberId: 1, linkYear: 2026, linkMonth: 11 }, { id: 'b', name: '나도윤 수강료(카드)' }] } })
  });
  const mem = [{ id: 1, name: '가하은', monthly: 100000 }, { id: 2, name: '나도윤', monthly: 100000 }, { id: 3, name: '다가을', monthly: 100000 }, { id: 4, name: '라라', monthly: 1 }, { id: 5, name: '마루', monthly: 0 }];
  const before = JSON.stringify(st._m);
  const r = env(APP, st)(mem, 'academy').taxGapCheck();
  ck('★ 학원 — 납부 4(금액 있는 셋) 중 세무 줄 없음 1(다가을)', r.checked + '/' + r.gaps, '3/1');
  ck('  읽기만 — 저장 0', JSON.stringify(st._m) === before, true);
  const st2 = store({ tkd_payments: JSON.stringify({ '7_2026_12': { paid: true, collected: 30000 }, '8_2026_12': { paid: true, collected: 0 } }), tkd_tax: JSON.stringify({ '2026_12': { expense: [] } }) });
  const r2 = env(APP, st2)([{ id: 7, name: '김밥천국' }, { id: 8, name: '쌀가게' }], 'logistics').taxGapCheck();
  ck('  물류 — 수금 있는 1 중 세무 줄 없음 1 · 한쪽 달이어도 오류 0', r2.checked + '/' + r2.gaps, '1/1');
}

console.log(NL + '════ ⑦ MAP_KEYS 같은 꼴 표');
{
  const keys = (varLine(APP, 'MAP_KEYS').match(/'[^']+'/g) || []).map((x) => x.slice(1, -1));
  ck('  MAP_KEYS 일곱', keys.join(','), 'payments,tax,driverPay,drivelogManual,payrollManual,org,taxSched');
  ck('★ 줄(배열)로 쪼개는 키 = tax 하나(한쪽만 와서 터질 꼴)', varLine(APP, 'MAP_ROWS'), "var MAP_ROWS = { tax: ['income', 'expense'] };");
  ck('  payrollManual — 읽을 때 holidays·cars 채움', /if\(!d\.holidays \|\| typeof d\.holidays!=='object'\) d\.holidays=\{\};/.test(fnSrc(APP, 'loadPayrollManual')) && /if\(!d\.cars \|\| typeof d\.cars!=='object'\) d\.cars=\{\};/.test(fnSrc(APP, 'loadPayrollManual')), true);
  ck('  taxSched — 읽는 자리마다 done·custom 받침', /\(loadTaxSched\(\)\.custom\) \|\| \{\}/.test(APP) && /\(loadTaxSched\(\)\.done\) \|\| \{\}/.test(APP) && /d\.done = d\.done \|\| \{\};/.test(APP) && /d\.custom = d\.custom \|\| \{\};/.test(APP), true);
  ck('  drivelogManual·payrollManual.cars — 차량·달 둘 다 받침', /var c=\(d\[carId\] && typeof d\[carId\]==='object'\) \? d\[carId\] : \{\};/.test(fnSrc(APP, 'driveLogManualGet')) && /var c=\(d\.cars\[carId\] && typeof d\.cars\[carId\]==='object'\) \? d\.cars\[carId\] : \{\};/.test(fnSrc(APP, 'payrollManualGet')), true);
  ck('  payrollManual.otOk — 쓰기 전 채움 · 읽기 받침', /if\(!d\.otOk \|\| typeof d\.otOk!=='object' \|\| Array\.isArray\(d\.otOk\)\) d\.otOk=\{\};/.test(APP) && /\(?d\.otOk && typeof d\.otOk==='object'\)?( &&| \?) d\.otOk\[/.test(APP), true);   /* 90-F(v367) 가 같은 받침을 삼항 꼴로 썼다 — 두 꼴 다 받침 */
}

const AT = THIS_REF ? LF(TR.srcAt(THIS_REF)) : APP;
const VER = THIS_REF ? JSON.parse(String(execSync('git show ' + THIS_REF + ':version.json', { cwd: COS_ROOT }))).version : JSON.parse(fs.readFileSync(COS_ROOT + '/version.json', 'utf8')).version;
ck('  APP_VERSION = version.json = 360 (그 회차 커밋)', (/const APP_VERSION = (\d+);/.exec(AT) || [])[1] + '/' + VER, '360/360');
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 localStorage — 실서버 0');
process.exit(fail ? 1 : 0);
