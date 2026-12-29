/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-L(v407) — 운행 중 도착 예정 = 지금 + T맵 남은 구간 시간(서버 한 벌) (스텁 · 실서버 0 · 실제 티맵 0 · 발송 0)
   ① 사장님 장면 16:22 — 쿠팡 12분 · 새마유통 그 뒤 29분 → 16:34 · 17:03 · 가면서 줄어듦 · 서 있으면 그만큼 뒤로
   ② push 마다 셈 · 티맵 새 호출 0 · 300m 벗어남 → 새 선 기준 ③ 받는 분 view minLeft · 90-P autoDue · runeta(기사·관리자) 같은 값
   ④ 차례가 바뀌면 rsec 도 버림 · 재료 없으면 null ⑤ 앱 etaRecalc — 서버 값 있으면 그 값 · 없으면 계획(「도착 = 지금」 0 · 「(계획)」)
   ⑥ 90-V3 「늦으면 민다」 셈 없앰(소스) ⑦ 운행 중 「도착 예정 셈」 = reroute ⑧ 규칙 0줄 */
import fs from 'fs';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 100) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const APP = LF(require('child_process').execSync('git -C ' + COS_ROOT + ' show 07e3679:index.html', { encoding: 'utf8', maxBuffer: 64 << 20 }));   /* ★ 회차 기록 — 이 회차 커밋(07e3679)의 앱 글(뒤 회차가 같은 줄을 고쳐도 안 깨진다) */

const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
const NOW = Date.UTC(2026, 11, 2, 7, 22, 0);    /* 2026-12-02 16:22 KST · 수 */
let T = NOW; Date.now = () => T;
const DAY = '수';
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
const RR = await import(U('lib/live-reroute.js'));
const LIVE = (await import(U('api/live.js'))).default;
const call = async (body, tok) => { const r = { code: 200, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {};
  const req = { method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.' + ((++S.seq) % 250), 'user-agent': 'Mozilla/5.0 (X11)' }, body }; if (tok) req.headers.authorization = 'Bearer ' + tok; await LIVE(req, r); return r.body; };
/* 가짜 티맵 — 구간마다 정한 주행 초(DRIVE)로 arriveTime 을 만든다(공식 꼴 · 머문 시간 0) · 진짜 호출 0 */
const CALLS = []; let DRIVE = [720, 1680, 600];
const SEG = (a, b, k) => { const o = []; for (let i = 0; i <= k; i++) o.push([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k]); return o; };
const ymd = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return '' + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()); };
globalThis.fetch = async (url, opt) => {
  const q = JSON.parse(String(opt.body)); CALLS.push({ url: String(url), q: q });
  const st = String(q.startTime) + '00', t0 = Date.UTC(+st.slice(0, 4), +st.slice(4, 6) - 1, +st.slice(6, 8), +st.slice(8, 10), +st.slice(10, 12), 0);
  const pts = [[Number(q.startY), Number(q.startX)]].concat(q.viaPoints.map((v) => [Number(v.viaY), Number(v.viaX)])).concat([[Number(q.endY), Number(q.endX)]]);
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[0][1], pts[0][0]] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: ymd(t0) } }];
  let cum = 0;
  for (let i = 1; i < pts.length; i++) {
    cum += DRIVE[i - 1] || 600;
    const last = i === pts.length - 1, id = last ? '' : String(i), pt = last ? 'E' : 'B' + i;
    F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [pts[i][1], pts[i][0]] }, properties: { index: String(i), viaPointId: id, pointType: pt, arriveTime: ymd(t0 + cum * 1000), deliveryTime: '0', waitTime: '0' } });
    F.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: SEG(pts[i - 1], pts[i], 20).map((p) => [p[1], p[0]]) }, properties: { index: String(i), viaPointId: id, pointType: pt, distance: '1000' } });
  }
  const j = { type: 'FeatureCollection', properties: { totalDistance: '3000', totalTime: String(cum) }, features: F };
  return { ok: true, status: 200, text: async () => JSON.stringify(j), json: async () => j };
};
process.env.RC_TMAP_KEY = 'test-key-x';
const ORG = '_test';
/* 곳 셋 — 북쪽으로 일직선(쿠팡 = 1 · 새마유통 = 2 · 3) */
const P0 = [37.4500, 126.7000];
const PT = { 1: [37.4600, 126.7000], 2: [37.4800, 126.7000], 3: [37.4900, 126.7000] };
const M = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-1111-000' + i, location: 'L' + i, lat: PT[i][0], lon: PT[i][1] }));
function seed() {
  S.docs = {};
  S.docs['users/OWNER'] = { orgId: ORG, bizType: 'logistics', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['admins/OWNER'] = { role: 'master' };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]) };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: 'logistics' }) };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
  S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify({ ride: {}, rideOff: {}, delivDone: {}, dropDone: {}, carlog: { records: [], plans: {} }, att: {} }) };
  S.tokens.DRV = { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  S.tokens.OWN = { uid: 'OWNER', firebase: { sign_in_provider: 'password' } };
  S.tokens.OTHER = { uid: 'OTHER', firebase: { sign_in_provider: 'password' } };
  S.docs['users/OTHER'] = { orgId: 'other_org', bizType: 'logistics', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
}
const run = () => S.docs['carLive/' + ORG + '_car1'];
const hm = (ms) => { const d = new Date(ms + 9 * 3600e3); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
const push = async (key, p, dt) => { T += (dt || 15000); return call({ action: 'push', org: ORG, carId: 'car1', key: key, lat: p[0], lon: p[1], acc: 10 }); };
const mid = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

console.log('════ ① 사장님 장면 — 16:22 · 쿠팡 12분 · 새마유통 그 뒤 29분(머묾 1분 포함)');
let K = null;
{
  seed(); T = NOW; CALLS.length = 0; DRIVE = [720, 1680, 600];
  const s0 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV'); K = s0.key;
  await call({ action: 'reroute', org: ORG, carId: 'car1', key: K });
  T = NOW - 15000; await push(K, P0);   /* 16:22 첫 위치 → 다시 받기 */
  const rs = run().rsec;
  ck('★ 다시 받은 길 — 구간 누적 초(rsec) 운행 문서에(T맵 값 · 머묾 60초)', JSON.stringify(rs), '{"1":720,"2":2460,"3":3120}');
  T = NOW - 15000; await push(K, P0, 15000);   /* 같은 자리 16:22 */
  ck('★ 16:22 — 쿠팡 16:34 · 새마유통 17:03', hm(run().reta['1']) + ' · ' + hm(run().reta['2']), '16:34 · 17:03');
  await push(K, mid(P0, PT[1], 0.5), 15000);
  ck('★ 쿠팡까지 절반 — 남은 6분(지금 + 6분)', Math.round((run().reta['1'] - T) / 60000), 6);
  const before = run().reta['2'];
  await push(K, mid(P0, PT[1], 0.5), 60000);
  ck('★ 1분 그대로 서 있음(정체) — 예정이 1분 뒤로', Math.round((run().reta['2'] - before) / 1000), 60);
  ck('  티맵 호출 — 출발 알림 1번뿐(push 셈은 새 호출 0)', CALLS.length, 1);
  await push(K, PT[1], 15000);
  ck('★ 쿠팡 도착 — 쿠팡 예정 = 지금 · 새마유통 = 지금 + 1분 머묾 + 28분', Math.round((run().reta['1'] - T) / 1000) + ' · ' + Math.round((run().reta['2'] - T) / 60000), '0 · 29');
  await push(K, mid(PT[1], PT[2], 0.5), 15000);
  ck('  쿠팡 지나 새마유통 절반 — 쿠팡은 더 안 냄 · 남은 14분', (run().reta['1'] === undefined) + ' · ' + Math.round((run().reta['2'] - T) / 60000), 'true · 14');
}

console.log('\n════ ② 300m 벗어남 → 새 선 기준 시간');
{
  const off = [37.4700, 126.7100];   /* 동쪽 약 880m */
  { const st = JSON.parse(S.docs['orgs/' + ORG + '/carState/car1'].value); st.delivDone = { 1: LV.kstDateStr(T) }; S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify(st) }; }   /* 쿠팡 납품완료 */
  const c0 = CALLS.length;
  DRIVE = [300, 600];
  await push(K, off, 200000); await push(K, off, 15000);
  ck('★ 연속 2번 벗어남 → 다시 받기(티맵 +1) · 새 rsec', (CALLS.length - c0) + ' · ' + JSON.stringify(run().rsec), '1 · {"2":300,"3":960}');
  await push(K, off, 15000);
  ck('★ 새 선 기준 — 새마유통 지금 + 5분', Math.round((run().reta['2'] - T) / 60000), 5);
}

console.log('\n════ ③ 받는 분 · runeta(기사·관리자) · 90-P 같은 값');
{
  const tok = (await LV.issueView(FB, ORG, M[1], 'depart', { now: T })).token;
  const v = await call({ action: 'view', t: tok });
  const want = Math.ceil((run().reta['2'] - T) / 60000);
  ck('★ 받는 분 화면 minLeft = 서버 값', v.minLeft, want);
  const d = await call({ action: 'runeta' }, 'DRV');
  ck('★ runeta(기사) — live · 같은 reta', d.live + ' · ' + (d.reta['2'] === run().reta['2']), 'true · true');
  const a = await call({ action: 'runeta', org: ORG, carId: 'car1' }, 'OWN');
  ck('★ runeta(관리자 · 그 업체) — 같은 값', a.live + ' · ' + (a.reta['2'] === run().reta['2']), 'true · true');
  const x = await call({ action: 'runeta', org: ORG, carId: 'car1' }, 'OTHER');
  ck('  다른 업체 관리자 — 거부 · 값 0', (x.ok === false) + ' · ' + (x.reta === undefined), 'true · true');
  const n = await call({ action: 'runeta', org: ORG, carId: 'car1' });
  ck('  로그인 없음 — 거부', n.ok === false && n.why === 'login', true);
  const DC = await import(U('lib/depart-core.js'));
  const due = DC.autoDue({ day: LV.kstDateStr(T), ids: ['2'] }, [], {}, run().reta['2'] - 4 * 60000, run().reta);
  ck('  90-P autoDue — 서버 reta 로 「5분 전」 판정', JSON.stringify(due), '["2"]');
}

console.log('\n════ ④ 차례 바뀜 · 재료 없음');
{
  await call({ action: 'eta', org: ORG, carId: 'car1', key: K, eta: {}, order: ['3', '2', '1'] });
  ck('★ 차례가 바뀌면 rsec·reta 버림(다시 받기 전까지 앱은 계획)', (run().rsec === null) + ' · ' + (run().reta === null), 'true · true');
  ck('  runEtaNow — 재료 없으면 null', RR.runEtaNow({ rgeoIds: ['1'], rgeo: [''] }, 37.45, 126.7, T), null);
}

console.log('\n════ ⑤ 앱 etaRecalc — 서버 값 / 계획(「도착 = 지금」 0)');
{
  const s = APP.indexOf('var _srvEta = null'), e = APP.indexOf('/* 15초마다(보일 때)', s);
  const tail = APP.indexOf('function etaTagText(){') >= 0 ? APP.indexOf('function etaTagText(){') : APP.indexOf('function etaTag(){', e);   /* ★ 91-O 보정: 꼬리 글 한 벌(etaTagText)이 etaTag 바로 위 */
  const etaTag = APP.slice(tail, APP.indexOf(NL, APP.indexOf('function etaTag(){', tail)));
  const body = APP.slice(s, e);
  const env = new Function('members', 'isStopCompleted', 'viewingToday', 'todayStr', 'etaBaseMs', 'liveEta',
    'var currentCarId="car1", currentCourseId="c1", currentDay="수", driveLeg="go", optimizedOrder=null, _etaPlan=null, etaMap={}; ' + body + NL + etaTag + NL
    + 'return { set: function(o){ _srvEta = o.srv || null; _etaPlan = o.plan || null; optimizedOrder = o.plan ? o.plan.order : null; }, run: function(){ etaRecalc(); return { map: etaMap, src: _etaSrc, tag: etaTag() }; } };');
  const NOWL = new Date(2026, 11, 2, 16, 22, 0).getTime(); const realNow = Date.now; Date.now = () => NOWL;
  const base = new Date(2026, 11, 2, 16, 0, 0).getTime();
  const E = env([{ id: 1 }, { id: 2 }, { id: 3 }], (id) => id === 1, () => true, () => '2026-12-02', () => base, () => {});
  const plan = { order: [], sec: { 1: 600, 2: 1800, 3: 2400 }, slot: 'car1|c1|수|go', day: '2026-12-02' };
  E.set({ plan: plan });
  let r = E.run();
  ck('★ 위치 공유 없음 — 계획 그대로(16:30 · 16:40) · 늦어도 「지금」으로 안 밂 · (계획)', JSON.stringify(r.map) + ' ' + r.src + ' ' + /\(계획\)/.test(r.tag), '{"2":"16:30","3":"16:40"} plan true');
  E.set({ plan: plan, srv: { car: 'car1', at: NOWL - 5000, reta: { 2: NOWL + 12 * 60000, 3: NOWL + 41 * 60000 } } });
  r = E.run();
  ck('★ 위치 공유 중 — 서버 값(16:34 · 17:03) · 꼬리 0', JSON.stringify(r.map) + ' ' + r.src + ' ' + JSON.stringify(r.tag), '{"2":"16:34","3":"17:03"} live ""');
  E.set({ plan: plan, srv: { car: 'car1', at: NOWL - 120000, reta: { 2: NOWL + 12 * 60000 } } });
  ck('  서버 값이 90초 넘게 오래됨 → 계획', E.run().src, 'plan');
  Date.now = realNow;
}

console.log('\n════ ⑥ 소스 — 90-V3 「늦으면 민다」 셈 없앰 · 운행 중 도착 예정 셈 = reroute');
{
  const CODE = APP.replace(/\/\*[\s\S]*?\*\//g, '');   /* 쪽지(설명 글)는 빼고 코드만 */
  ck('  _etaShiftMs·etaDoneAtMs·_etaDoneAt 0(코드)', /_etaShiftMs|etaDoneAtMs|_etaDoneAt\b/.test(CODE), false);
  ck('  routeSeqEta — 운행 중이면 reroute 로', /async function routeSeqEta\(all, active\)\{\n  \/\* ★★ 91-L[^\n]*\n  if\(currentMode==='driver' && _live && !_live\.paused && viewingToday\(\)\)\{\n    try\{\n      var _rr = await liveApi\(\{ action:'reroute'/.test(APP), true);
  ck('  15초 읽기 타이머 · runeta', /setInterval\(srvEtaPoll, SRV_ETA_MS\)/.test(APP) && /action:'runeta'/.test(APP), true);
  ck('  규칙 0줄', (fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8').split(String.fromCharCode(13) + String.fromCharCode(10)).join(String.fromCharCode(10)).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === cp.execSync('git -C ' + COS_ROOT + ' show ' + '1133391' + ':firestore.rules').toString()) ? 0 : 1, 0);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
}

console.log(NL + '────────────────────────────────────────' + NL + '  ' + (fail ? '✘ ' : '✔ ') + pass + '/' + (pass + fail) + (fail ? ' 실패 ' + fail : ' 전부 통과'));
process.exit(fail ? 1 : 0);
