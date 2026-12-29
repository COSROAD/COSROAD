/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드90-J(v372) — 맨 앞·맨 끝 고정 + 나머지 자동 · 위치 화면 번호 = 정한 차례 (스텁 · 진짜 T맵 0 · 실서버 0)
   ① 저장 꼴 — carState/{차량}.routeFix["코스|요일|구간"] = {first,last} · 쪼개기·합치기·차이표·얹기·없는 칸만 · 없으면 칸 0
   ② 차례 — 맨 앞·맨 끝 · 나머지 차례 그대로 · 고정 곳 빠짐 · 전체 순서가 있으면 그것이 먼저 · 저장 때 서로 지움(앱 글)
   ③ 최적화 요청 꼴 — 없음/맨 끝만/맨 앞만/둘 다/고정뿐 × 출발·도착·경유 · 결과 순서 · T맵 호출 수 · sequential 한 번 더 · 실패
   ④ 서버 — cleanOrder · stopsView(순서 있을 때·없을 때) · live start/eta 가 order 칸 · view 번호 · 순서 없으면 종전 그대로
   ⑤ 소스 — 규칙 0줄 · 새 env 0 · api 14 · rc-quick 0줄 · 버전 */
import fs from 'fs';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(62) + String(got).slice(0, 70) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const { thisRef } = await import(U('tests/thisref.js')).then((m) => m.default || m);
const THIS_REF = thisRef(372);
const APP = THIS_REF ? gshow(THIS_REF, 'index.html') : LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const BASE = 'aeb34c6';

/* ── 가짜 firebase-admin (live77g3 와 같은 틀) ── */
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
const NOW = Date.UTC(2026, 11, 2, 6, 0, 0); Date.now = () => NOW;    /* 2026-12-02 15:00 KST · 수 */
const KDATE = '2026-12-02', DAY = '수';
const S = { docs: {}, tokens: {}, seq: 0 };
const snap = (path) => { const has = Object.prototype.hasOwnProperty.call(S.docs, path); return { exists: has, id: path.slice(path.lastIndexOf('/') + 1), data: () => (has ? JSON.parse(JSON.stringify(S.docs[path])) : undefined), ref: ref(path) }; };
function ref(path) {
  return { _p: path, id: path.slice(path.lastIndexOf('/') + 1), get: async () => snap(path),
    set: async (d, opt) => { S.docs[path] = (opt && opt.merge) ? Object.assign({}, S.docs[path] || {}, d) : JSON.parse(JSON.stringify(d)); },
    update: async (d) => { S.docs[path] = Object.assign({}, S.docs[path] || {}, d); }, delete: async () => { delete S.docs[path]; }, collection: (c) => col(path + '/' + c) };
}
function col(prefix) {
  const rowsOf = (pred) => Object.keys(S.docs).filter((p) => p.indexOf(prefix + '/') === 0 && p.slice(prefix.length + 1).indexOf('/') < 0 && pred(S.docs[p]));
  const q = (pred, lim) => ({ where: (f, op, v) => q((d) => pred(d) && d && (op === '<' ? d[f] < v : op === '<=' ? d[f] <= v : d[f] === v), lim), orderBy: () => q(pred, lim), limit: (n) => q(pred, n),
    get: async () => { let rows = rowsOf(pred); if (lim) rows = rows.slice(0, lim); const docs = rows.map(snap); return { forEach: (f) => docs.forEach(f), docs, size: docs.length, empty: !docs.length }; } });
  const base = q(() => true); base.doc = (id) => ref(prefix + '/' + id);
  base.add = async (d) => { const id = 'auto' + (++S.seq); S.docs[prefix + '/' + id] = JSON.parse(JSON.stringify(d)); return ref(prefix + '/' + id); };
  return base;
}
FB.db = { collection: (c) => col(c), runTransaction: async (fn) => { const w = []; const tx = { get: async (r) => snap(r._p), set: (r, d) => { w.push([r._p, d]); }, update: (r, d) => { w.push([r._p, Object.assign({}, S.docs[r._p] || {}, d)]); } }; const out = await fn(tx); w.forEach(([p, d]) => { S.docs[p] = JSON.parse(JSON.stringify(d)); }); return out; } };
FB.auth = { verifyIdToken: async (t) => { if (!S.tokens[t]) throw new Error('bad'); return S.tokens[t]; } };
const LV = await import(U('lib/live-core.js'));
const LIVE_API = (await import(U('api/live.js'))).default;
async function call(api, body, tok) {
  const r = { code: 200, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.end = () => r; r.setHeader = (k, v) => { r.headers[k] = v; };
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.4', 'user-agent': 'Mozilla/5.0 (X11)' }, body };
  if (tok) req.headers.authorization = 'Bearer ' + tok;
  await api(req, r); return r;
}
const ORG = '_test';
const M = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, carId: 'car1', days: [DAY], phone: '010-1111-000' + i, location: 'L' + i, lat: 37.45 + i / 1000, lon: 126.70 + i / 1000 }));
function seed() {
  S.docs = {};
  S.docs['users/OWNER'] = { orgId: ORG, bizType: 'academy', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['admins/OWNER'] = { role: 'master' };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]) };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: 'academy', tel: '032-111-2222' }) };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
  S.tokens.DRV = { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
}

/* ── 앱 글 떠 오기 ── */
function fnSrc(name) { const re = new RegExp('^(?:async )?function ' + name + '\\(', 'm'); const m = re.exec(APP); if (!m) throw new Error('no ' + name); const a = m.index; return APP.slice(a, APP.indexOf(NL + '}', a) + 2); }
const NAMES = ['emptyCarState', '_csJson', '_csMapDiff', '_csMapApply', '_csAttDiff', '_csAttApply', '_csRecDiff', '_csRecApply', 'carStatePatch', 'carStatePatchEmpty', 'carStateApply',
  'mergeCarState', 'splitCarState', 'driverCarStateLocal', '_addsOnlyMap', '_addsOnlyRec', '_addsOnlyCell', '_addsOnlyCs', 'routeOrderSort', 'routeOrderNow', 'routeOrderSlot', 'routeLegKey',
  'loadRouteOrder', 'saveRouteOrderLocal', 'routeOrderKey', 'rideCell', 'routeFixKey', 'loadRouteFix', 'saveRouteFixLocal', 'routeFixNow', 'routeFixApply', 'routeFixOptimize', 'etaPlanFromOptimize', 'nearestNeighbor', 'dist'];
const ENV = new Function('LS', 'FETCH', NAMES.map(fnSrc).join(NL) + NL +
  "var cars=[{id:'car1'},{id:'car2'}]; var members=[]; var currentCarId='car1', currentCourseId='c1', currentDay='화', driveLeg='pickup', _biz='academy';" + NL +
  "var optimizedOrder=null, _etaPlan=null, etaMap={}, ETA_STOP_SEC=60, ST=[]; var orgSettings={destLat:37.44,destLon:126.65,destName:'업체'};" + NL +
  "function getFbOrgId(){ return 'org1'; } function isLogiBiz(){ return _biz==='logistics'||_biz==='delivery'; } function attKey(c,d){ return c+'_'+d; }" + NL +
  "var localStorage={ getItem:function(k){ return k in LS ? LS[k] : null; }, setItem:function(k,v){ LS[k]=String(v); } };" + NL +
  "var fetch=FETCH; var document={ getElementById:function(){ return null; } };" + NL +
  "function etaRecalc(){} function renderDrive(){} function optBtnLabel(){} function liveEta(){} function showStatus(m){ ST.push(m); } var console={ error:function(){}, log:function(){} };" + NL +
  "function loadRideState(){return {};} function loadCarlog(){return {records:[],plans:{}};} function loadDeliveryDone(){return {};} function loadDropoffDone(){return {};}" + NL +
  "function loadDeliveryAt(){return {};} function loadDropoffAt(){return {};} function loadDriverAtt(){return {};} function _pickCarOf(){return '';} function _dropCarOf(){return '';} function _isStaffAttKey(){return false;}" + NL +
  "return { " + NAMES.map((n) => n + ':' + n).join(',') + ", st:function(){ return { order: optimizedOrder && optimizedOrder.map(function(s){ return String(s.id); }).join(','), plan: _etaPlan && JSON.stringify(_etaPlan.sec), status: ST.slice() }; }, reset:function(){ optimizedOrder=null; _etaPlan=null; ST=[]; } };");

console.log('════ ① 저장 꼴 — routeFix');
{
  const LS = {}; const E = ENV(LS, null);
  ck('  고정 없으면 차량 문서에 routeFix 칸 0', 'routeFix' in (E.splitCarState().byCar.car1 || {}), false);
  E.saveRouteFixLocal({ 'car1|c1|화|pickup': { first: '3', last: '' }, 'car2|-|수|go': { first: '', last: '9' }, 'carX|c1|화|pickup': { first: '1' } });
  ck('  폰 칸 = tkd_route_fix_<업체>', Object.keys(LS).join(','), 'tkd_route_fix_org1');
  const sp = E.splitCarState().byCar;
  ck('★ 쪼개기 — 차량 문서 routeFix 한 칸 · 없는 차량 몫 안 만듦', JSON.stringify(sp.car1.routeFix) + ' ' + JSON.stringify(sp.car2.routeFix) + ' ' + ('carX' in sp), '{"c1|화|pickup":{"first":"3","last":""}} {"-|수|go":{"first":"","last":"9"}} false');
  ck('★ 합치기 — 그대로', JSON.stringify(E.mergeCarState(sp, {}).routeFix), JSON.stringify({ 'car1|c1|화|pickup': { first: '3', last: '' }, 'car2|-|수|go': { first: '', last: '9' } }));
  ck('  기사 폰 몫', JSON.stringify(E.driverCarStateLocal('car2').routeFix), '{"-|수|go":{"first":"","last":"9"}}');
  const p = E.carStatePatch({}, { routeFix: { 'c1|화|pickup': { first: '3', last: '' } } }, false);
  const out = E.carStateApply({ routeOrder: { 'c1|목|pickup': ['7'] }, routeFix: { 'c1|월|pickup': { first: '1', last: '' } } }, p);
  ck('★ 얹기 — 그 칸만(다른 요일 고정·전체 순서 그대로)', JSON.stringify(out.routeFix) + ' ' + JSON.stringify(out.routeOrder), '{"c1|월|pickup":{"first":"1","last":""},"c1|화|pickup":{"first":"3","last":""}} {"c1|목|pickup":["7"]}');
  const o0 = E.carStateApply({ ride: {} }, E.carStatePatch({}, {}, false));
  ck('  바뀐 것 없으면 칸 0', 'routeFix' in o0, false);
  ck('  첫 동기화 「없는 칸만」', JSON.stringify(E._addsOnlyCs({ routeFix: { a: { first: '1' } } }, E.carStatePatch({}, { routeFix: { a: { first: '2' }, b: { last: '3' } } }, false)).routeFix.set), '{"b":{"last":"3"}}');
}

console.log(NL + '════ ② 차례 — 맨 앞·맨 끝');
{
  const LS = {}; const E = ENV(LS, null);
  const L = (ids) => ids.map((id) => ({ id, name: 'n' + id }));
  const ids = (l) => l.map((s) => s.id).join(',');
  E.saveRouteFixLocal({ 'car1|c1|화|pickup': { first: '3', last: '1' } });
  ck('★ 둘 다 — 3 맨 앞 · 1 맨 끝 · 나머지 차례 그대로', ids(E.routeOrderSort(L([1, 2, 3, 4, 5]))), '3,2,4,5,1');
  E.saveRouteFixLocal({ 'car1|c1|화|pickup': { first: '4', last: '' } });
  ck('  맨 앞만', ids(E.routeOrderSort(L([1, 2, 3, 4]))), '4,1,2,3');
  E.saveRouteFixLocal({ 'car1|c1|화|pickup': { first: '', last: '2' } });
  ck('  맨 끝만', ids(E.routeOrderSort(L([1, 2, 3, 4]))), '1,3,4,2');
  ck('★ 고정 곳이 그날 빠짐 → 그 고정만 건너뜀', ids(E.routeOrderSort(L([1, 3, 4]))), '1,3,4');
  E.saveRouteFixLocal({});
  ck('  없음 → 그대로', ids(E.routeOrderSort(L([1, 2, 3]))), '1,2,3');
  E.saveRouteFixLocal({ 'car1|c1|화|pickup': { first: '3', last: '' } }); E.saveRouteOrderLocal({ 'car1|c1|화|pickup': ['2', '1', '3'] });
  ck('  (둘 다 남아 있으면) 전체 순서가 먼저', ids(E.routeOrderSort(L([1, 2, 3]))), '2,1,3');
  ck('★ 저장 때 서로 지움 — 전체 순서 저장이 고정을 · 고정 저장이 전체 순서를', /if\(_rfAll\[slot\]\)\{ delete _rfAll\[slot\]; saveRouteFixLocal\(_rfAll\); \}/.test(APP) && /var ro = loadRouteOrder\(\); if\(ro\[slot\]\)\{ delete ro\[slot\]; saveRouteOrderLocal\(ro\); \}/.test(fnSrc('routeFixSave')), true);
  ck('  ↺ 자동 순서로 = 둘 다 지움(확인 창)', /delete rf\[routeOrderSlot\(\)\]/.test(fnSrc('routeOrderClearAsk')) && /showConfirmModal/.test(fnSrc('routeOrderClearAsk')), true);
}

console.log(NL + '════ ③ 최적화 요청 꼴 · T맵 호출 수 (가짜 응답)');
{
  const P = (id, d) => ({ id: id, name: 'p' + id, lat: 37.44 + d, lon: 126.65 + d });
  const A5 = [P(1, 0.01), P(2, 0.02), P(3, 0.05), P(4, 0.03), P(5, 0.04)];   /* 가장 먼 곳 = 3 */
  const mk = (fail) => { const calls = []; const f = async (u, init) => { const b = JSON.parse(init.body); calls.push(b);
      if (fail && fail(b)) return { json: async () => ({ ok: false, message: 'T맵 오류' }) };
      const n = b.vias.length; const order = b.action === 'optimize' ? b.vias.map((v, i) => i).reverse() : b.vias.map((v, i) => i);
      return { json: async () => ({ ok: true, order, stops: order.map((i, k) => ({ i, sec: 100 * (k + 1) })), endSec: 100 * (n + 1) }) }; }; f.calls = calls; return f; };
  const run = async (fix, list, fail) => { const F = mk(fail); const E = ENV({}, F); E.reset(); const r = await E.routeFixOptimize(list, list, fix); return { r, F, st: E.st() }; };
  const v = (b) => b.action + ' ' + b.sname + '→' + b.ename + ' [' + b.vias.map((x) => x.name).join(',') + ']';
  let x = await run({ first: '', last: '' }, A5);
  ck('  고정 없음 → 거짓(종전 최적화 그대로) · 호출 0', x.r + ' ' + x.F.calls.length, 'false 0');
  x = await run({ first: '9', last: '8' }, A5);
  ck('  고정 곳이 모두 그날 빠짐 → 거짓 · 호출 0', x.r + ' ' + x.F.calls.length, 'false 0');
  x = await run({ first: '', last: '2' }, A5);
  ck('★ 맨 끝만 — optimize 업체→p2 [나머지] · 호출 1', x.F.calls.map(v).join(' | '), 'optimize 업체(출발)→p2 [p1,p3,p4,p5]');
  ck('  결과 = T맵 가운데 + p2 · 도착 예정 = 그 응답(업체 출발)', x.st.order + ' ' + (x.st.plan ? 'eta' : 'none'), '5,4,3,1,2 eta');
  x = await run({ first: '4', last: '' }, A5);
  ck('★ 맨 앞만 — optimize p4→가장 먼 p3 [나머지] + sequential 업체→p3 · 호출 2', x.F.calls.map(v).join(' | '), 'optimize p4→p3 [p1,p2,p5] | sequential 업체(출발)→p3 [p4,p5,p2,p1]');
  ck('  결과 = p4 + 가운데 + p3 · 도착 예정 = sequential(전 구간)', x.st.order + ' ' + (x.st.plan ? 'eta' : 'none'), '4,5,2,1,3 eta');
  x = await run({ first: '4', last: '1' }, A5);
  ck('★ 둘 다 — optimize p4→p1 [나머지] + sequential · 호출 2', x.F.calls.map(v).join(' | '), 'optimize p4→p1 [p2,p3,p5] | sequential 업체(출발)→p1 [p4,p5,p3,p2]');
  ck('  결과 = p4 · 가운데 · p1', x.st.order, '4,5,3,2,1');
  x = await run({ first: '4', last: '1' }, [P(4, 0.01), P(1, 0.02), P(2, 0.03)]);
  ck('★ 가운데 1곳 → 최적화 없이 sequential 1번', x.F.calls.map(v).join(' | ') + ' / ' + x.st.order, 'sequential 업체(출발)→p1 [p4,p2] / 4,2,1');
  x = await run({ first: '4', last: '1' }, [P(4, 0.01), P(1, 0.02)]);
  ck('  남은 곳 = 고정 둘뿐 → sequential 1번', x.F.calls.map(v).join(' | ') + ' / ' + x.st.order, 'sequential 업체(출발)→p1 [p4] / 4,1');
  x = await run({ first: '4', last: '' }, A5, (b) => b.action === 'sequential');
  ck('★ sequential 실패 → 순서 그대로 · 도착 예정 비움 · 안내', x.st.order + ' ' + (x.st.plan ? 'eta' : 'none') + ' ' + /순서는 그대로/.test(x.st.status.join()), '4,5,2,1,3 none true');
  x = await run({ first: '4', last: '1' }, A5, (b) => b.action === 'optimize');
  ck('  optimize 실패 → 맨 앞·끝 그대로 · 가운데 직선 · 도착 예정 비움', x.st.order.split(',')[0] + '…' + x.st.order.split(',').pop() + ' ' + (x.st.plan ? 'eta' : 'none') + ' ' + /맨 앞·맨 끝은 그대로/.test(x.st.status.join()), '4…1 none true');
  ck('  앱 — 정한 순서 없고 고정 있으면 routeFixOptimize · 아니면 종전 optimize', /if\(_fx && await routeFixOptimize\(_all, active, _fx\)\) return;/.test(fnSrc('optimizeRoute')), true);
}

console.log(NL + '════ ④ 서버 — 위치 화면 번호');
{
  ck('  cleanOrder — 아이디만 · 겹친 것·나쁜 꼴 뺌 · 배열 아니면 빈', JSON.stringify(LV.cleanOrder(['3', 1, '3', 'a b', '', '2'])) + ' ' + JSON.stringify(LV.cleanOrder('x')), '["3","1","2"] []');
  const st = [{ id: '1', lat: 37.451, lon: 126.701 }, { id: '2', lat: 37.452, lon: 126.702 }, { id: '3', lat: 37.453, lon: 126.703 }];
  const OLD = await import(U('lib/live-core.js') + '?x');   /* 같은 판 — 순서 없을 때 종전과 같은지는 아래 81530c7 대조 */
  ck('★ 순서 목록 [3,1,2] · 도착 예정 없음 → 2번(나) 이 3번째', LV.stopsView(st, '2', 'drop', {}, {}, KDATE, ['3', '1', '2']).myN, 3);
  ck('  목록 밖 곳은 뒤에(종전 차례)', LV.stopsView(st, '1', 'drop', {}, { 2: '15:10', 1: '15:20' }, KDATE, ['3']).myN, 3);
  ck('  목록 없음 → 종전(도착 예정 차례)', LV.stopsView(st, '2', 'drop', {}, { 3: '15:10', 2: '15:20', 1: '15:30' }, KDATE).myN, 2);
  const oldSrc = gshow(BASE, 'lib/live-core.js');
  fs.mkdirSync(COS_ROOT + '/tests/.tmp90j', { recursive: true });
  fs.writeFileSync(COS_ROOT + '/tests/.tmp90j/lc_old.mjs', oldSrc.replace(/from '\.\/([a-z0-9-]+\.js)'/g, (m, f) => "from '" + U('lib/' + f) + "'"));
  const LO = await import(U('tests/.tmp90j/lc_old.mjs'));
  const cases = [[{}, ''], [{ 3: '15:10', 2: '15:20', 1: '15:30' }, ''], [{ 1: '15:10' }, '']];
  ck('★★ 순서 없을 때 stopsView = ' + BASE + ' 판과 같음(세 경우 × 세 명)', cases.every(([e]) => ['1', '2', '3'].every((mid) => JSON.stringify(LV.stopsView(st, mid, 'drop', {}, e, KDATE)) === JSON.stringify(LO.stopsView(st, mid, 'drop', {}, e, KDATE)))), true);
  fs.rmSync(COS_ROOT + '/tests/.tmp90j', { recursive: true, force: true });
  /* api/live start · eta · view */
  seed();
  let r = await call(LIVE_API, { action: 'start', leg: 'drop', eta: {}, order: ['3', '1', '2'] }, 'DRV');
  const runDoc = () => S.docs['carLive/' + ORG + '_car1'] || {};
  ck('★ start — 운행 문서 order 칸 = 보낸 차례(아이디만)', r.body.ok + ' ' + JSON.stringify(runDoc().order), 'true ["3","1","2"]');
  const key = r.body.key;
  const iv = await LV.issueView(FB, ORG, M[1], 'drop', { now: NOW });
  let v = (await call(LIVE_API, { action: 'view', t: iv.token })).body;
  ck('★ view — 도착 예정 없어도 나(2) = 3번째 · 앞에 2곳', v.myN + '/' + v.ahead, '3/2');
  ck('  view 글에 아이디·다른 아이 이름 0(내 아이 이름은 종전대로)', /"id"|n1|n3/.test(JSON.stringify(v)), false);
  r = await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key, eta: {}, order: ['2', '3', '1'] });
  v = (await call(LIVE_API, { action: 'view', t: iv.token })).body;
  ck('★ eta — order 바꿈 → 나(2) = 1번째', JSON.stringify(runDoc().order) + ' ' + v.myN, '["2","3","1"] 1');
  await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key, eta: { 3: '15:10', 2: '15:20', 1: '15:30' } });
  ck('  eta 에 order 를 안 보내면 그대로 둠', JSON.stringify(runDoc().order), '["2","3","1"]');
  await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key, eta: { 3: '15:10', 2: '15:20', 1: '15:30' }, order: [] });
  v = (await call(LIVE_API, { action: 'view', t: iv.token })).body;
  ck('  빈 목록을 보내면 비움 → 종전(도착 예정 차례) 나(2) = 2번째', JSON.stringify(runDoc().order) + ' ' + v.myN, '[] 2');
  seed();
  await call(LIVE_API, { action: 'start', leg: 'drop', eta: {} }, 'DRV');
  ck('  start 에 order 없으면 칸 자체가 없음(종전 문서 꼴)', 'order' in runDoc(), false);
}

console.log(NL + '════ ⑤ 소스 약속');
{
  ck('★ 규칙 ' + BASE + ' 과 같음', LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8')).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === gshow(BASE, 'firestore.rules'), true);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
  /* ★ 90-L(v377): rc-quick 에 도로 선(geo)을 더했다 — 이 칸은 90-J 회차 약속이라 그 커밋 판으로 잰다 */
  ck('  rc-quick 0줄(sequential·optimize 그대로 씀)', (THIS_REF ? gshow(THIS_REF, 'api/rc-quick.js') : LF(fs.readFileSync(COS_ROOT + '/api/rc-quick.js', 'utf8'))) === gshow(BASE, 'api/rc-quick.js'), true);
  const envs = (s) => Array.from(new Set(s.match(/process\.env\.[A-Z_]+/g) || [])).sort().join(',');
  ck('  새 env 0(live.js · live-core)', envs(LF(fs.readFileSync(COS_ROOT + '/api/live.js', 'utf8')) + LF(fs.readFileSync(COS_ROOT + '/lib/live-core.js', 'utf8'))) === envs(gshow(BASE, 'api/live.js') + gshow(BASE, 'lib/live-core.js')), true);
  ck('  api 함수 14', fs.readdirSync(COS_ROOT + '/api').filter((f) => /\.js$/.test(f)).length, 14);
  ck('  앱 — 위치 올리기 start·eta 에 order(liveOrderIds)', /order: liveOrderIds\(\), native:/.test(APP) && /eta: etaMap\|\|\{\}, order: liveOrderIds\(\) \}/.test(APP), true);
  ck('  앱 — 머리 새 단추 0(고르기 둘은 편집 안)', (fnSrc('routeHeadExtraHtml').match(/<button/g) || []).length, 2);
  const nm = {}; const re = /^(?:async )?function ([A-Za-z_$][\w$]*)\(/gm; let m; while ((m = re.exec(APP))) nm[m[1]] = (nm[m[1]] || 0) + 1;
  ck('  맨 위 같은 이름 함수 0', Object.keys(nm).filter((k) => nm[k] > 1).join(','), '');
  ck('  APP_VERSION = version.json = 372', ((/const APP_VERSION = (\d+);/.exec(APP) || [])[1]) + '/' + JSON.parse(THIS_REF ? gshow(THIS_REF, 'version.json') : fs.readFileSync(COS_ROOT + '/version.json', 'utf8')).version, '372/372');
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
