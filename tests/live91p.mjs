/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-P(v410) — 91-O 보정 마무리: 약관 날짜(공고 12-21 · 시행 12-28) · 「지금 기준」 셈 값을 차량 기록에(관리자도 같은 값) · 받는 분 공유 끝 「(○○분 전 예정)」 (스텁 · 실서버 0 · 실제 티맵 0)
   ⓪ 재현 — 11cff7c(91-O 보정) 서버: 공유 끝 응답에 예정을 셈한 때가 없다(화면은 오래된 예정인지 모른다)
   ① 서버 — push 가 셈한 도로 예정(reta) → retaAt · 구간 끝(legEndDoc)이 남김 · shareoff 응답 etaAt = 그 시각
   ② 앱 예정(eta)만 있을 때 → etaAt = 받은 때 · 예정이 없으면 etaAt 0
   ③ 날짜 — 위치 약관·처리방침·원문 사본·공고(앱·홈 같은 글) · 빈 칸 0 · 이용약관 공고 그대로
   ④ 앱 — 차량 기록 칸 etaCalc 아홉 자리 · 셈 뒤 저장 · 꼬리 한 벌 · 로그아웃 짝 · 화면 꼬리 5분 문턱 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (root, p) => pathToFileURL(root + '/' + p).href;
const APP = LF(cp.execSync('git -C ' + COS_ROOT + ' show 8aa2044:index.html', { encoding: 'utf8', maxBuffer: 64 << 20 }));   /* ★ 회차 기록 — 이 회차 커밋(8aa2044)의 앱 글 */
const BASE = '11cff7c';

const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
process.env.RC_TMAP_KEY = 'test-key-x';
const NOW = Date.UTC(2026, 11, 21, 7, 0, 0);    /* 2026-12-21 16:00 KST · 월 */
let T = NOW; Date.now = () => T;
const DAY = '월';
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
/* 가짜 티맵 — 구간마다 600초 · 진짜 호출 0 */
let TM = 0;
const SEG = (a, b, k) => { const o = []; for (let i = 0; i <= k; i++) o.push([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k]); return o; };
const ymd = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return '' + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()); };
globalThis.fetch = async (url, opt) => {
  TM++;
  const q = JSON.parse(String(opt.body));
  const st = String(q.startTime) + '00', t0 = Date.UTC(+st.slice(0, 4), +st.slice(4, 6) - 1, +st.slice(6, 8), +st.slice(8, 10), +st.slice(10, 12), 0);
  const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: ymd(t0) } }];
  let cum = 0;
  for (let i = 1; i < pts.length; i++) {
    cum += 600;
    const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
    F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: ymd(t0 + cum * 1000), deliveryTime: '0', waitTime: '0' } });
    F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(pts[i - 1], pts[i], 20).map((p) => [p[1], p[0]]) }, properties: { index: String(i), viaPointId: id, pointType: pt, distance: '1000' } });
  }
  const j = { type: 'FeatureCollection', properties: { totalDistance: '3000', totalTime: String(cum) }, features: F };
  return { ok: true, status: 200, text: async () => JSON.stringify(j), json: async () => j };
};
/* 지금 판 · 고치기 전 판(f0ddd67) 둘 다 불러 같은 장면을 돌린다 */
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91p-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive ' + BASE + ' api lib | tar -x -C "' + OLDR + '"');
const LV = await import(U(COS_ROOT, 'lib/live-core.js'));
const LIVE = (await import(U(COS_ROOT, 'api/live.js'))).default;
const LV0 = await import(U(OLDR, 'lib/live-core.js'));
const LIVE0 = (await import(U(OLDR, 'api/live.js'))).default;
const mkCall = (H) => async (body, tok) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.' + ((++S.seq) % 250), 'user-agent': 'Mozilla/5.0 (X11)' }, body }; if (tok) req.headers.authorization = 'Bearer ' + tok; await H(req, r); return { code: r.code, b: r.body || {} }; };
const call = mkCall(LIVE), call0 = mkCall(LIVE0);
const ORG = 'logistics_test';
const P0 = [37.4500, 126.7000], PT = { 1: [37.4600, 126.7000], 2: [37.4800, 126.7000], 3: [37.4900, 126.7000] };
const M = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-1111-000' + i, location: 'L' + i, lat: PT[i][0], lon: PT[i][1] }));
function seed() {
  S.docs = {}; TM = 0;
  S.docs['users/OWNER'] = { orgId: ORG, bizType: 'logistics', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['admins/OWNER'] = { role: 'master' };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]) };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: 'logistics', tel: '032-000-0000' }) };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
  S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify({ ride: {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {} }) };
  S.tokens.DRV = { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
}
const run = () => S.docs['carLive/' + ORG + '_car1'] || {};
const MIN = 60000;
const push = (C, key, p, dt) => { T += (dt || 15000); return C({ action: 'push', org: ORG, carId: 'car1', key: key, lat: p[0], lon: p[1], acc: 10 }); };
const done = (id) => { const st = JSON.parse(S.docs['orgs/' + ORG + '/carState/car1'].value); st.delivDone = Object.assign(st.delivDone || {}, { [id]: LV.kstDateStr(T) }); S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify(st) }; };

const HOME = LF(cp.execSync('git -C ' + COS_ROOT + ' show 8aa2044:home.html', { encoding: 'utf8', maxBuffer: 64 << 20 }));
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); if (i < 0) return ''; let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } return ''; };

console.log('════ ⓪ 재현 — 고치기 전(11cff7c) · 공유 끝 응답');
{
  seed(); T = NOW;
  const s0 = await call0({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV'); const K0 = s0.b.key;
  const tok = (await LV0.issueView(FB, ORG, M[1], 'depart', { now: T })).token;
  await call0({ action: 'reroute', org: ORG, carId: 'car1', key: K0 }); await push(call0, K0, P0);
  T = NOW + 31 * MIN; await call0({ action: 'stop', org: ORG, carId: 'car1', key: K0, why: 'time' });
  const v = await call0({ action: 'view', t: tok });
  ck('★ 옛 판 — shareoff 인데 예정을 셈한 때 칸 없음(화면은 30분 넘은 예정인지 모름)', v.b.state + ' · ' + ('etaAt' in v.b), 'shareoff · false');
}

console.log('\n════ ① 서버 — 도로 예정(reta)을 셈한 때 → 공유 끝 응답 etaAt');
{
  seed(); T = NOW;
  const s0 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV'); const K = s0.b.key;
  const tok = (await LV.issueView(FB, ORG, M[1], 'depart', { now: T })).token;
  await call({ action: 'reroute', org: ORG, carId: 'car1', key: K });
  await push(call, K, P0); const tPush = T;
  ck('★ push 가 예정을 다시 셈 — retaAt = 그 push 때', run().retaAt === tPush && Object.keys(run().reta || {}).length > 0, true);
  T = NOW + 31 * MIN; await call({ action: 'stop', org: ORG, carId: 'car1', key: K, why: 'time' });
  ck('★ 구간 끝(legEndDoc) — reta·retaAt 남김', (run().endWhy === 'leg') + ' ' + (run().retaAt === tPush), 'true true');
  const v = await call({ action: 'view', t: tok });
  ck('★ 받는 분 shareoff — etaAt = 셈한 때(ms) · 예정 HH:MM', v.b.state + ' ' + (v.b.etaAt === tPush) + ' ' + /^\d\d:\d\d$/.test(v.b.eta), 'shareoff true true');
  ck('  그 꼬리(받는 분 폰 셈) — 31분 뒤 보면 「(30분 전 예정)」 거리', Math.floor((T - v.b.etaAt) / MIN) >= 5, true);
  /* 다시 켜면 live — etaAt 칸은 live 응답에 없다(꼬리는 공유 끝에서만) */
  await call({ action: 'leg', org: ORG, carId: 'car1', key: K }); await push(call, K, P0);
  const v2 = await call({ action: 'view', t: tok });
  ck('  다시 켜면 live · etaAt 칸 0', v2.b.state + ' ' + ('etaAt' in v2.b), 'live false');
}

console.log('\n════ ② 앱 예정(eta)만 있을 때 · 예정 없을 때');
{
  seed(); T = NOW;
  const s0 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV'); const K = s0.b.key;
  const tok = (await LV.issueView(FB, ORG, M[1], 'depart', { now: T })).token;
  T += 2 * MIN; const tEta = T;
  await call({ action: 'eta', org: ORG, carId: 'car1', key: K, eta: { 1: '16:20', 2: '16:30', 3: '16:40' } });
  ck('  eta 받음 — etaAt = 받은 때', run().etaAt === tEta, true);
  T = NOW + 31 * MIN; await call({ action: 'stop', org: ORG, carId: 'car1', key: K, why: 'time' });
  const v = await call({ action: 'view', t: tok });
  ck('★ 도로 예정 없음 → 앱 예정(그 곳 = 2번 16:30) · etaAt = 받은 때', v.b.state + ' ' + v.b.eta + ' ' + (v.b.etaAt === tEta), 'shareoff 16:30 true');
  seed(); T = NOW;
  const s1 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV');
  const tok1 = (await LV.issueView(FB, ORG, M[1], 'depart', { now: T })).token;
  T = NOW + 31 * MIN; await call({ action: 'stop', org: ORG, carId: 'car1', key: s1.b.key, why: 'time' });
  const v1 = await call({ action: 'view', t: tok1 });
  ck('  예정이 아예 없음 → eta 빈 값 · etaAt 0(꼬리 0)', v1.b.state + ' [' + v1.b.eta + '] ' + v1.b.etaAt, 'shareoff [] 0');
}

console.log('\n════ ③ 날짜 — 공고 2026-12-22 · 시행 2026-12-29(91-R 에 하루 밂 · 작업트리 글)');
{
  const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8')), HOME = LF(fs.readFileSync(COS_ROOT + '/home.html', 'utf8'));
  const LT = LF(fs.readFileSync(COS_ROOT + '/location-terms.html', 'utf8')), PV = LF(fs.readFileSync(COS_ROOT + (fs.existsSync(COS_ROOT + '/privacy_20261229.html') ? '/privacy_20261229.html' : '/privacy.html'), 'utf8'))   /* ★ 100-A3: 12-29 시행 판은 종전 사본으로 옮겨 감 */, FX = LF(fs.readFileSync(COS_ROOT + '/tests/fixtures/location77g3.md', 'utf8'));
  ck('★ 위치 약관 부칙 — 12-29 시행 · 공고 12-22', LT.indexOf('이 약관은 2026년 12월 29일부터 시행합니다. (공고일 2026년 12월 22일 · 최초 시행 2026년 12월 15일') >= 0, true);
  ck('  위치 약관 맨 아래', LT.indexOf('공고일: 2026년 12월 22일 / 시행일: 2026년 12월 29일 (최초 시행 2026년 12월 15일)') >= 0, true);
  ck('  처리방침 맨 아래', PV.indexOf('공고일: 2026년 12월 22일 / 시행일: 2026년 12월 29일 (최초 시행 2026년 8월 1일)') >= 0, true);
  ck('  원문 사본(fixtures) 부칙 = 약관', FX.indexOf('이 약관은 2026년 12월 29일부터 시행합니다. (공고일 2026년 12월 22일 ·') >= 0, true);
  ck('★ 빈 날짜 칸(____) 0 — 다섯 파일', [LT, PV, FX, APP, HOME].filter((x) => x.indexOf('____년') >= 0).length, 0);
  const ln = (src) => (src.split(NL).find((l) => l.indexOf("{ id:'loc1229'") >= 0) || '').trim();
  ck('★ 공고 — id loc1229 · until 12-29 · 제목 날짜 · 「12월 24일 시행분을 고쳐 12월 29일」 한 줄', /until:'2026-12-29'/.test(ln(APP)) && /2026년 12월 29일 시행 \(공고 2026년 12월 22일\)/.test(ln(APP)) && /12월 29일부터 시행/.test(ln(APP)) && /12월 24일 시행분을 고쳐/.test(ln(APP)), true);
  ck('  12-24·12-28 공고 띠는 바뀜(loc1224·loc1228 0) · 위치 공고 띠 하나', (APP.indexOf("id:'loc1224'") < 0 && APP.indexOf("id:'loc1228'") < 0) + ' ' + (APP.split("roles:['admin','driver']").length - 1), 'true 1');
  ck('★ 앱 공고 = 홈 공고(바이트)', ln(APP) !== '' && ln(APP) === ln(HOME), true);
  ck('  이용약관(01-16) 공고 그대로', /\{ id:'trm0116', until:'2027-01-16'/.test(APP) && /\{ id:'trm0116', until:'2027-01-16'/.test(HOME), true);
}

console.log('\n════ ④ 앱 — 「지금 기준」 셈 값을 차량 기록에(관리자도 같은 값)');
{
  const cnt = (re) => (APP.match(re) || []).length;
  ck('  차량 기록 아홉 자리(쪼개기·합치기·돌려줌·차이·빈 판정·얹기·기사 사본·남은 기록·기기 칸)', [
    /a\.etaCalc = a\.etaCalc\|\|\{\}/, /ec\[String\(cid\)\+'\|'\+k\]=v/, /departChain: dc, etaCalc: ec \}/, /etaCalc: +_csMapDiff\(base\.etaCalc, +now\.etaCalc\)/,
    /'departChain','etaCalc'\]\.forEach/, /out\.etaCalc = _csMapApply/, /mine\.etaCalc = mine\.etaCalc\|\|\{\}/, /etaCalc: _addsOnlyMap\(s\.etaCalc/, /saveEtaCalcLocal\(\(mg&&mg\.etaCalc\)\|\|\{\}\)/].filter((re) => !re.test(APP)).length, 0);
  ck('★ 셈 성공 뒤 저장 — etaCalcNow 안 etaCalcPut(base) · 실패 길에는 없음', /etaRecalc\(\); etaCalcPut\(base\); renderDrive\(\);/.test(fnOf(APP, 'etaCalcNow')) && cnt(/etaCalcPut\(/g) === 2, true);
  ck('  기기 칸 — 오늘 것만(다른 날 버림) · 업체 꼬리', /v\.day===t/.test(fnOf(APP, 'saveEtaCalcLocal')) && /'tkd_eta_calc_'\+getFbOrgId\(\)/.test(APP), true);
  const rc = fnOf(APP, 'etaRecalc');
  ck('★ 고르는 차례 — 서버 값(공유 중) → 셈 기록(이 폰 계획이 더 새것이 아닐 때) → 계획', rc.indexOf('etaSrvOk()') < rc.indexOf('etaCalcRec()') && rc.indexOf('etaCalcRec()') < rc.indexOf('if(!etaPlanOk()) return;') && /Number\(_etaPlan\.base\) >= Number\(_cr\.at\)/.test(rc), true);
  ck('  꼬리 한 벌 — 셈한 때(_etaCalcAt) 「(HH:MM 셈)」', /if\(_etaSrc === 'calc' && _etaCalcAt > 0\) return '\('\+etaHM\(_etaCalcAt\)\+' 셈\)';/.test(fnOf(APP, 'etaTagText')), true);
  ck('  관리자·다른 기기 — 계획이 없어도 그리기 전에 셈 기록으로', /if\(etaCalcRec\(\) && !etaSrvOk\(\)\) etaRecalc\(\);/.test(fnOf(APP, 'renderDrive')), true);
  ck('  로그아웃 짝 — 기기 칸 지움', /localStorage\.removeItem\(etaCalcKey\(\)\)/.test(fnOf(APP, 'logout')), true);
  const VJ = LF(fs.readFileSync(COS_ROOT + '/share/view.js', 'utf8'));
  ck('★ 받는 분 화면 — 셈한 지 5분 이상이면 「(N분 전 예정)」 · 모르면 꼬리 0', /agoM = \(j\.eta && Number\(j\.etaAt\) > 0\)/.test(VJ) && /agoM >= 5 \?/.test(VJ) && /분 전 예정\)/.test(VJ), true);
  ck('  규칙 0줄(firestore.rules 에 etaCalc·etaAt 글자 0)', /etaCalc|etaAt/.test(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8')), false);
}

fs.rmSync(OLDR, { recursive: true, force: true });
console.log('────────────────────────────────────────');
console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
