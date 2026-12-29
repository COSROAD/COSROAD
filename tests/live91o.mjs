/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-O 보정(v409) — 위치 공유 = 구간마다 30분 · 완료 때 다시 30분 · 끝나면 받는 분 「공유 끝 · 도착 예정」 (스텁 · 실서버 0 · 실제 티맵 0 · 발송 0)
   ⓪ 재현 — f0ddd67(고치기 전) 서버: 12-21 운행은 시작 + 2시간에 410 · 그 뒤 완료해도 다시 켤 길 0 · 받는 분 = ended(「위치 보기가 끝났어요」)
   ① 숫자 한 곳 — LEG_MS 30분 · 그날 자정 상한 · RUN_EXT_FROM 장치 0 · push 는 끝을 안 민다 · 30분 지나면 push 410
   ② 끝 — 앱 stop why:'time'(또는 옛 앱: 까닭 없음 + 끝 지남) = 구간 끝(endWhy leg · 열쇠 해시·차례·도착 예정·90-P 칸 남김 · 좌표·도로 선 0)
       · user·out·done·logout = 종전 끝 · 받는 분 = shareoff(도착 예정 HH:MM · 전화) / 종전 끝 = ended
   ③ leg — 열려 있으면 지금 + 30분 · 구간 끝이면 같은 runId 다시 · 종전 끝·다른 날·열쇠 틀림 = 404/403 · 다시 연 뒤 push → 받는 분 live
   ④ 이어 가기(resume)는 끝을 안 민다 · 90-P 자동 칸(adep·asent)은 다시 연 뒤에도 그대로 · 마지막 완료 → 닫힘(done) 뒤 leg 404
   ⑤ 앱 — 완료 네 자리에 liveLegOn · 410·stopped = time · 끝 까닭 띠 · 공유 없을 때 지금 기준 도착 예정(꼬리 「(HH:MM 셈)」) ⑥ 글 · 규칙 0줄 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (root, p) => pathToFileURL(root + '/' + p).href;
const APP = LF(require('child_process').execSync('git -C ' + COS_ROOT + ' show 11cff7c:index.html', { encoding: 'utf8', maxBuffer: 64 << 20 }));   /* ★ 회차 기록 — 이 회차 커밋(11cff7c)의 앱 글(뒤 회차가 같은 줄을 고쳐도 안 깨진다) */
const BASE = 'f0ddd67';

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
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91o-').replace(/\\/g, '/');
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

console.log('════ ⓪ 재현 — 고치기 전(f0ddd67) · 12-21 운행');
{
  seed(); T = NOW;
  const s0 = await call0({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV'); const K = s0.b.key;
  ck('  옛 판 — 끝 시각 = 시작 + 2시간(시행일 12-24 전)', Math.round((run().expiresAt - T) / MIN), 120);
  const tok = (await LV0.issueView(FB, ORG, M[1], 'depart', { now: T })).token;
  await push(call0, K, P0); T = NOW + 121 * MIN;
  const r410 = await push(call0, K, P0);
  ck('★ 옛 판 — 2시간 뒤 push 410(앱은 말없이 끔 — 띠 0)', r410.code, 410);
  await call0({ action: 'stop', org: ORG, carId: 'car1', key: K });
  const v = await call0({ action: 'view', t: tok });
  ck('★ 옛 판 — 받는 분 = expired(링크 2시간 만료 「링크가 만료되었거나…」 · 도착 예정 0)', v.b.state + ' · ' + (v.b.eta || '-'), 'expired · -');
  ck('  옛 판 — 다시 켜는 창구(leg) 없음', (await call0({ action: 'leg', org: ORG, carId: 'car1', key: K })).b.why, 'action');
}

console.log('\n════ ① 숫자 한 곳 · push 는 끝을 안 민다');
let K = null, RUNID = null, TOKV = null;
{
  ck('  LEG_MS = 30분 · RUN_EXT_FROM·runExtOn·RUN_MS·VIEW_MS 0', LV.LEG_MS / MIN + ' ' + ['RUN_EXT_FROM', 'runExtOn', 'RUN_MS', 'VIEW_MS'].filter((k) => k in LV).length, '30 0');
  const late = Date.UTC(2026, 11, 21, 14, 50, 0);   /* 23:50 KST */
  ck('  23:50 시작 — 자정(23:59:59.999)을 넘기지 않음', LV.runExpireAt(late, late) === LV.kstDayEnd(late), true);
  ck('  12-24 뒤에도 같은 규칙(30분)', Math.round((LV.runExpireAt(Date.UTC(2026, 11, 25, 3, 0, 0)) - Date.UTC(2026, 11, 25, 3, 0, 0)) / MIN), 30);
  seed(); T = NOW;
  const s0 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'] }, 'DRV'); K = s0.b.key; RUNID = s0.b.runId;
  ck('★ 출발 알림(start) — 끝 = 지금 + 30분 · legAt', Math.round((s0.b.expiresAt - T) / MIN) + ' ' + (run().legAt === T), '30 true');
  TOKV = (await LV.issueView(FB, ORG, M[1], 'depart', { now: T })).token;
  ck('  받는 분 링크 = 그날 자정까지(위치는 운행 상태로)', S.docs['liveView/' + TOKV].expiresAt === LV.kstDayEnd(T), true);
  await call({ action: 'reroute', org: ORG, carId: 'car1', key: K });
  await push(call, K, P0); const e0 = run().expiresAt;
  T = NOW + 29 * MIN; const p29 = await push(call, K, P0, 1);
  ck('★ 29분 push — 끝 그대로(밀지 않음) · 응답 expiresAt 같음', (run().expiresAt === e0) + ' ' + (p29.b.expiresAt === e0), 'true true');
  const v1 = await call({ action: 'view', t: TOKV });
  ck('  29분 — 받는 분 live', v1.b.state, 'live');
  T = NOW + 31 * MIN; const p31 = await push(call, K, P0, 1);
  ck('★ 31분 push — 410(구간 30분 끝)', p31.code + ' ' + p31.b.why, '410 expired');
  const v2 = await call({ action: 'view', t: TOKV });
  ck('★ 31분(앱이 stop 보내기 전) — 받는 분 shareoff · 도착 예정 HH:MM · 차 0 · 전화', v2.b.state + ' · ' + /^\d\d:\d\d$/.test(v2.b.eta) + ' · ' + !v2.b.car + ' · ' + (v2.b.driverTel || ''), 'shareoff · true · true · 010-9999-0000');
}

console.log('\n════ ② 끝 — 앱 stop why:time = 구간 끝 · 그 밖 = 종전 끝');
{
  const st = await call({ action: 'stop', org: ORG, carId: 'car1', key: K, why: 'time' });
  const c = run();
  ck('★ stop(time) — endWhy leg · 열쇠 해시 · 차례 남김 · 좌표·도로 선 0', [c.ended, c.endWhy, !!c.keyHash, (c.order || []).join(','), String(c.lat), c.rgeo === undefined, c.rline === undefined].join(' '), 'true leg true 1,2,3 null true true');
  ck('  도착 예정 칸 남김(받는 분 「도착 예정」)', !!(c.reta && Object.keys(c.reta).length) || !!Object.keys(c.eta || {}).length, true);
  const v = await call({ action: 'view', t: TOKV });
  ck('★ 받는 분 — shareoff · 도착 예정 HH:MM', v.b.state + ' ' + /^\d\d:\d\d$/.test(v.b.eta), 'shareoff true');
  ck('  그 뒤 push — 404(끝남)', (await push(call, K, P0)).code, 404);
}

console.log('\n════ ③ leg — 같은 runId 다시 · 공유 중이면 끝만 다시');
{
  done('1'); T = NOW + 45 * MIN;
  const lg = await call({ action: 'leg', org: ORG, carId: 'car1', key: K });
  ck('★ 완료 뒤 leg — 다시 열림(revived) · 같은 runId · 끝 = 지금 + 30분', [lg.code, lg.b.revived, lg.b.runId === RUNID, Math.round((lg.b.expiresAt - T) / MIN)].join(' '), '200 true true 30');
  ck('  다시 연 문서 — 끝남 표시 0 · 좌표 0(다음 push 부터)', [String(run().ended), String(run().endWhy), String(run().lat)].join(' '), 'undefined undefined null');
  ck('  받는 분 — 위치 오기 전 wait', (await call({ action: 'view', t: TOKV })).b.state, 'wait');
  const tm0 = TM; await push(call, K, P0, 1000);
  ck('★ 다시 연 뒤 push — 받는 분 live · 도로 선 다시 받기(티맵 +1)', (await call({ action: 'view', t: TOKV })).b.state + ' ' + (TM - tm0), 'live 1');
  T += 20 * MIN; await push(call, K, P0, 1);
  const lg2 = await call({ action: 'leg', org: ORG, carId: 'car1', key: K });
  ck('★ 공유 중 leg — 끝만 지금 + 30분(revived 거짓) · push 응답 끝도 그 값', [lg2.b.revived, Math.round((lg2.b.expiresAt - T) / MIN)].join(' ') + ' ' + ((await push(call, K, P0)).b.expiresAt === lg2.b.expiresAt), 'false 30 true');
  ck('  열쇠 틀림 — 403', (await call({ action: 'leg', org: ORG, carId: 'car1', key: 'x'.repeat(32) })).code, 403);
}

console.log('\n════ ④ 종전 끝 · 옛 앱 · 다른 날 · 이어 가기 · 90-P · 마지막 완료');
{
  /* user 끄기 → 종전 끝 · leg 404 */
  await call({ action: 'stop', org: ORG, carId: 'car1', key: K, why: 'user' });
  ck('★ 끄기(user) — 종전 끝(endWhy 없음) · leg 404 · 받는 분 ended', [run().ended, run().endWhy || '-', (await call({ action: 'leg', org: ORG, carId: 'car1', key: K })).code, (await call({ action: 'view', t: TOKV })).b.state].join(' '), 'true - 404 ended');
  /* 옛 앱(까닭 없음) — 끝 지났으면 구간 끝 · 안 지났으면 종전 끝 */
  seed(); T = NOW; let s1 = await call({ action: 'start', leg: 'depart', order: ['1', '2'] }, 'DRV');
  T += 31 * MIN; await call({ action: 'stop', org: ORG, carId: 'car1', key: s1.b.key });
  ck('  옛 앱 stop(까닭 없음 · 끝 지남) — 구간 끝(leg)', run().endWhy, 'leg');
  seed(); T = NOW; s1 = await call({ action: 'start', leg: 'depart', order: ['1', '2'] }, 'DRV');
  T += 5 * MIN; await call({ action: 'stop', org: ORG, carId: 'car1', key: s1.b.key });
  ck('  옛 앱 stop(까닭 없음 · 끝 전) — 종전 끝', run().ended + ' ' + (run().endWhy || '-'), 'true -');
  for (const w of ['out', 'done', 'logout', 'leg']) {
    seed(); T = NOW; s1 = await call({ action: 'start', leg: 'depart', order: ['1', '2'] }, 'DRV'); T += 40 * MIN;
    await call({ action: 'stop', org: ORG, carId: 'car1', key: s1.b.key, why: w });
    ck('  stop(' + w + ') — 끝이 지났어도 종전 끝(다시 열기 0)', (run().endWhy || '-'), '-');
  }
  /* 다른 날 — leg 404 */
  seed(); T = NOW; s1 = await call({ action: 'start', leg: 'depart', order: ['1', '2'] }, 'DRV');
  T += 31 * MIN; await call({ action: 'stop', org: ORG, carId: 'car1', key: s1.b.key, why: 'time' });
  T = NOW + 24 * 3600 * 1000;
  ck('  다음 날 leg — 404(그날만 다시 연다)', (await call({ action: 'leg', org: ORG, carId: 'car1', key: s1.b.key })).code, 404);
  /* 이어 가기(resume)는 끝을 안 민다 */
  seed(); T = NOW; s1 = await call({ action: 'start', leg: 'depart', order: ['1', '2'] }, 'DRV'); const e1 = run().expiresAt;
  T += 20 * MIN; const rs = await call({ action: 'resume', op: 'go' }, 'DRV');
  ck('★ 이어 가기 — 끝 그대로(구간 30분)', (rs.b.expiresAt === e1) + ' ' + (run().expiresAt === e1), 'true true');
  /* 90-P 자동 칸 — 구간 끝·다시 연 뒤에도 그대로 */
  S.docs['carLive/' + ORG + '_car1'] = Object.assign(run(), { adep: { day: LV.kstDateStr(T), ids: ['2'] }, asent: ['1'] });
  T += 11 * MIN; await call({ action: 'stop', org: ORG, carId: 'car1', key: rs.b.key, why: 'time' });
  ck('  구간 끝 — 90-P 칸(adep·asent) 남김', JSON.stringify([run().adep && run().adep.ids, run().asent]), '[["2"],["1"]]');
  await call({ action: 'leg', org: ORG, carId: 'car1', key: rs.b.key });
  ck('★ 다시 연 뒤 — 90-P 칸 그대로(학원·공공 자동 출발 알림 이어 감)', JSON.stringify([run().adep && run().adep.ids, run().asent, run().ended || false]), '[["2"],["1"],false]');
  /* 마지막 완료 — push 가 닫음(done) 뒤 leg 404 */
  done('1'); done('2'); T += 2 * MIN; await push(call, rs.b.key, P0, 1);
  ck('★ 남은 곳 0 — push 가 닫음(endWhy done) · leg 404', run().endWhy + ' ' + (await call({ action: 'leg', org: ORG, carId: 'car1', key: rs.b.key })).code, 'done 404');
}

console.log('\n════ ⑤ 앱 — 완료 네 자리 · 끝 까닭 · 지금 기준 도착 예정');
{
  const fn = (n) => { const i = APP.indexOf('function ' + n + '('); return APP.slice(i, APP.indexOf(NL + '}', i) + 2); };
  ck('★ 완료 넷(픽업·하차·납품·배송) — 다음 곳 출발 알림 자리에 liveLegOn', [/if\(_boarded\) liveLegOn\(_m\.id, 'pick'\);/.test(fn('toggleStudent')), /liveLegOn\(memberId, 'drop'\);/.test(fn('sendDropoffDone')), /liveLegOn\(memberId, 'depart'\);/.test(fn('sendDeliveryDone'))].join(' '), 'true true true');
  ck('  liveLegOn — 그날 출발 알림 차례 있을 때 · 남은 곳 있을 때만', /if\(!rec \|\| rec\.day !== todayStr\(\)\) return;/.test(fn('liveLegOn')) && /if\(liveRemainN\(\) <= 0\) return;/.test(fn('liveLegOn')), true);
  ck('  410 = time · 앱 stopped = time · stop 에 까닭', /r\.code===410\) stopLive\('time'\)/.test(APP) && /ev==='stopped' \? 'time'/.test(APP) && /action:'stop', org: L\.org, carId: L\.carId, key: L\.key, why: why/.test(APP), true);
  /* 띠 — 떠서 돌려 본다 */
  const s = APP.indexOf('var LIVE_LEG_MS'), e = APP.indexOf('var ETA_NOW_MAX', s);
  const B = new Function('ctx', 'var currentMode = "driver", LIVE_APP_ON = true; function todayStr(){ return "2026-12-21"; } function viewingToday(){ return true; } function getActiveStudents(){ return ctx.rem; } function isStopCompleted(){ return false; } function cardGroup(){ return "rem"; } function _mById(){ return null; } function liveCan(){ return false; }\n'
    + APP.slice(s, e) + '\nreturn { note: function(w){ liveEndNote({ org:"o", carId:"car1", leg:"depart", key:"k", runId:"r" }, w); }, band: liveEndBandHtml };');
  const ctx = { rem: [{ id: 2 }] }, L = B(ctx);
  const band = (w) => { L.note(w); return L.band().replace(/<[^>]+>/g, '|').replace(/\|+/g, '|'); };
  ck('★ 띠 — 30분(time) · [지금 다시 켜기]', band('time'), '|📍 위치 공유가 끝났어요(30분) — 다음 완료 때 다시 켜져요|지금 다시 켜기|');
  ck('  띠 — 끄기(user) · 단추', band('user'), '|📍 위치 공유를 껐어요 — 다음 완료 때 다시 켜져요|지금 다시 켜기|');
  ck('  띠 — 퇴근(out) · 모든 곳(done) · 단추 0', band('out') + band('done'), '|📍 퇴근해서 위치 공유가 끝났어요||📍 모든 곳을 마쳐 위치 공유가 끝났어요|');
  ck('  띠 — 단계 바꿈·로그아웃 0', band('leg') + '/' + band('logout'), '/');
  ctx.rem = []; ck('  남은 곳 0 — 단추 0', band('time'), '|📍 위치 공유가 끝났어요(30분) — 다음 완료 때 다시 켜져요|');
  /* 꼬리 · 기준 시각 */
  const t1 = APP.indexOf('function etaTagText(){'), t2 = APP.indexOf(NL, APP.indexOf('function etaTag(){'));
  const TG = new Function('var _etaSrc, _etaPlan; function etaHM(ms){ var d=new Date(ms); return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }\n' + APP.slice(t1, t2) + '\nreturn function(src, base){ _etaSrc = src; _etaPlan = base ? { base: base } : null; return etaTagText(); };')();
  ck('★ 꼬리 — 계획 「(계획)」 · 지금 기준 「(HH:MM 셈)」 · 운행 중 서버 값 0', [TG('plan'), TG('calc', new Date(2026, 11, 21, 17, 25).getTime()), TG('live')].join('|'), '(계획)|(17:25 셈)|');
  ck('  etaBaseMs — 지금 기준 셈 시각 먼저 · etaRecalc 가 calc 로(1분 다시 셈도)', /if\(_etaPlan && Number\(_etaPlan\.base\) > 0 && _etaPlan\.day === todayStr\(\)\) return Number\(_etaPlan\.base\);/.test(APP) && /if\(_etaPlan && Number\(_etaPlan\.base\) > 0\) _etaSrc = 'calc';/.test(APP), true);
  ck('  최적화 입구 — 공유 없는 운행 중이면 etaCalcNow(1곳도) · 앞·끝 고정은 90-J 그대로', APP.indexOf('if(etaNowWanted() && active.length >= 1 && !routeFixNow() && await etaCalcNow(_all, active)) return;') >= 0, true);
  ck('  etaCalcNow — T맵 1번 · 출발 = 지금 위치(→ 마지막 완료 곳) · 정한 순서·1곳 = sequential · 그 밖 = optimize · routeLast 안 씀', (function(){ var b = fn('etaCalcNow'); return b.indexOf("action: seq ? 'sequential' : 'optimize'") >= 0 && b.indexOf('var seq = !!routeOrderNow() || active.length < 2') >= 0 && b.indexOf('etaPosOnce(); if(!from) from = etaLastDonePlace();') >= 0 && !/routeLastSet|routeGeoTake/.test(b); })(), true);
}

console.log('\n════ ⑥ 글 · 규칙');
{
  const files = ['index.html', 'home.html', 'location-terms.html', 'privacy.html', 'android/app/src/main/res/values/strings.xml', 'tests/fixtures/location77g3.md'];
  const left = files.filter((f) => /마지막 거래처 완료\(또는 퇴근·공유 끄기\)까지|그날 첫 거래처 출발부터/.test(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
  ck('★ 옛 글(「첫 거래처 출발부터 마지막 거래처 완료」) 0곳', left.join(',') || '0', '0');
  const n30 = files.filter((f) => /그 구간 30분/.test(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
  ck('  새 글(「그 구간 30분」) — 여섯 곳 모두', n30.length, 6);
  const LT = require('child_process').execSync('git -C ' + COS_ROOT + ' show 11cff7c:location-terms.html', { encoding: 'utf8' });   /* ★ 회차 기록 — 91-P 가 날짜를 넣었다 */
  ck('  약관 부칙·맨 아래 시행일 칸 비움(사장님 판단)', /이 약관은 ____년 __월 __일부터 시행합니다/.test(LT) && /공고일: ____년 __월 __일 \/ 시행일: ____년 __월 __일/.test(LT), true);
  ck('  firestore.rules — f0ddd67 와 0줄 다름', (fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8').split(String.fromCharCode(13) + String.fromCharCode(10)).join(String.fromCharCode(10)).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === cp.execSync('git -C ' + COS_ROOT + ' show ' + BASE + ':firestore.rules').toString()) ? 0 : 1, 0);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
}

console.log(NL + '────────────────────────────────────────' + NL + '  ' + (fail ? '✘ ' : '✔ ') + pass + '/' + (pass + fail) + (fail ? ' 실패 ' + fail : ' 전부 통과'));
process.exit(fail ? 1 : 0);
