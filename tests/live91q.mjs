/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-Q(v411) — 회사 최종 도착지 · 요일 탭 오늘 · 달력 공휴일 빨강 · 입력창 자리 · 입력창 끌기 새로고침 (스텁 · 실서버 0 · 실제 티맵 0)
   ⓪ 재현 — 8aa2044(91-P) 서버: 앱이 회사로를 보내도 다시 받는 길 끝 = 마지막 곳
   ① 서버 — ret 켬 = 끝 회사(최종 도착지 → 업체 주소) · 남은 곳 모두 경유 · reta.__org · 받는 분 0 · 끔 = 종전 · 구간 끝도 ret 남김
   ② 앱 — 끝점 한 벌 · 네 곳 · 회사 줄 · 끄기↔켜기 · 도착 칸 · T맵 · 차량 기록 칸 · 설정
   ③ 요일 탭 · 달력 색(실제로 돌림) · 입력 중 다시 그리기 · 품목 칸 nearest · 웹·APK 끌기 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 110) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (root, p) => pathToFileURL(root + '/' + p).href;
const APP = LF(cp.execSync('git -C ' + COS_ROOT + ' show 4dfb39f:index.html', { encoding: 'utf8', maxBuffer: 64 << 20 }));   /* ★ 회차 기록 — 이 회차 커밋(4dfb39f)의 앱 글 */
const BASE = '8aa2044';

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
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91q-').replace(/\\/g, '/');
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

const HOME = LF(fs.readFileSync(COS_ROOT + '/home.html', 'utf8'));
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); if (i < 0) return ''; let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } return ''; };
/* 티맵 요청의 도착점을 엿본다(가짜 티맵 그대로 · 진짜 호출 0) */
const LASTQ = []; const _f0 = globalThis.fetch; globalThis.fetch = async (url, opt) => { try { LASTQ.push(JSON.parse(String(opt.body))); } catch (e) {} return _f0(url, opt); };
const CO = [37.5000, 126.6000], FIN = [37.4300, 126.6400];
const seedOrg = (extra) => { const od = JSON.parse(S.docs['orgs/' + ORG + '/data/orgDriver'].value); Object.assign(od, { destName: '본사', destLat: CO[0], destLon: CO[1] }, extra || {}); S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify(od) }; };
const endOf = (q) => q ? [Number(q.endY), Number(q.endX)].join(',') : '';

console.log('════ ⓪ 재현 — 고치기 전(8aa2044) · 물류 다시 받기 도착점');
{
  seed(); seedOrg(); T = NOW; LASTQ.length = 0;
  const s0 = await call0({ action: 'start', leg: 'depart', order: ['1', '2', '3'], ret: true }, 'DRV');
  await call0({ action: 'reroute', org: ORG, carId: 'car1', key: s0.b.key }); await push(call0, s0.b.key, P0);
  ck('★ 옛 판 — 앱이 회사로를 보내도 도착 = 마지막 곳(3) · 업체 도착 예정 칸 0', endOf(LASTQ[LASTQ.length - 1]) + ' ' + !!(run().reta || {}).__org, PT[3].join(',') + ' false');
}

console.log('\n════ ① 서버 — 회사로(ret) 켬이면 다시 받는 길 끝 = 회사 · 남은 곳 모두 경유');
{
  seed(); seedOrg(); T = NOW; LASTQ.length = 0;
  const s0 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'], ret: true }, 'DRV');
  ck('  운행 문서 ret 칸', run().ret, true);
  await call({ action: 'reroute', org: ORG, carId: 'car1', key: s0.b.key }); await push(call, s0.b.key, P0);
  const q = LASTQ[LASTQ.length - 1] || {};
  ck('★ 도착 = 업체 주소(최종 도착지 없음) · 경유 = 남은 곳 셋', endOf(q) + ' ' + (q.viaPoints || []).length, CO.join(',') + ' 3');
  ck('★ 회사 도착 예정(reta.__org) · 회사 구간 선(rdest)', !!(run().reta || {}).__org + ' ' + !!run().rdest, 'true true');
  const tok = (await LV.issueView(FB, ORG, M[2], 'depart', { now: T })).token;
  const v = await call({ action: 'view', t: tok });
  ck('  받는 분 — 회사 구간 0(번호·지점에 회사 없음)', (v.b.stops || []).length + ' ' + JSON.stringify(v.b).indexOf('__org'), '3 -1');
  /* 끔 → eta 로 바꿈 → 다음 다시 받기 = 마지막 곳 */
  await call({ action: 'eta', org: ORG, carId: 'car1', key: s0.b.key, eta: {}, ret: false });
  ck('  eta ret:false → 운행 문서 ret 거짓', run().ret, false);
  seed(); seedOrg(); T = NOW; LASTQ.length = 0;
  const s1 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'], ret: false }, 'DRV');
  await call({ action: 'reroute', org: ORG, carId: 'car1', key: s1.b.key }); await push(call, s1.b.key, P0);
  ck('★ 끔 — 종전(도착 = 마지막 곳 3 · 경유 둘)', endOf(LASTQ[LASTQ.length - 1]) + ' ' + (LASTQ[LASTQ.length - 1].viaPoints || []).length, PT[3].join(',') + ' 2');
  seed(); seedOrg({ finalName: '차고', finalLat: FIN[0], finalLon: FIN[1] }); T = NOW; LASTQ.length = 0;
  const s2 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'], ret: true }, 'DRV');
  await call({ action: 'reroute', org: ORG, carId: 'car1', key: s2.b.key }); await push(call, s2.b.key, P0);
  ck('★ 최종 도착지가 있으면 그곳(차고)', endOf(LASTQ[LASTQ.length - 1]), FIN.join(','));
  seed(); seedOrg(); T = NOW; LASTQ.length = 0;
  const s3 = await call({ action: 'start', leg: 'depart', order: ['1', '2', '3'], ret: true }, 'DRV');
  await call({ action: 'reroute', org: ORG, carId: 'car1', key: s3.b.key }); await push(call, s3.b.key, CO);
  ck('★ 차가 회사 자리(100m 안) — 끝 = 마지막 곳(출발 = 도착 거부 피함)', endOf(LASTQ[LASTQ.length - 1]), PT[3].join(','));
  T = NOW + 31 * MIN; await call({ action: 'stop', org: ORG, carId: 'car1', key: s3.b.key, why: 'time' });
  ck('  구간 끝(legEndDoc)도 ret 남김(다시 켜면 그대로)', run().ret, true);
}

console.log('\n════ ② 앱 — 끝점 한 벌 · 회사 줄 · 끄기↔켜기 · 차량 기록 칸');
{
  ck('  끝점 한 벌 routeEnd — 등원(학원·공공) = 업체 주소 · 그 밖 = retOn 이면 회사', /if\(!isLogiBiz\(\) && driveLeg === 'pickup'\)/.test(fnOf(APP, 'routeEnd')) && /return retOn\(\) \? retDest\(\) : null;/.test(fnOf(APP, 'routeEnd')), true);
  ck('  회사 = 최종 도착지 → 업체 주소', fnOf(APP, 'retDest').indexOf('o.finalLat') < fnOf(APP, 'retDest').indexOf('o.destLat'), true);
  ck('★ 네 곳이 끝점만 바꿈(최적화·정한 순서·앞끝 고정·지금 기준 셈)', [
    /const _end = routeEndOrg\(\);/.test(fnOf(APP, 'optimizeRoute')), /const _end = routeEndOrg\(\);/.test(fnOf(APP, 'routeSeqEta')),
    /var co = routeEndOrg\(\);/.test(fnOf(APP, 'routeFixOptimize')), /var co = routeEndFrom\(from\);/.test(fnOf(APP, 'etaCalcNow'))].join(' '), 'true true true true');
  ck('★ 끝점이 그 요청 출발지와 100m 안이면 안 씀(티맵 출발 = 도착 거부 022004) — 업체 출발 셋 = routeEndOrg · 지금 기준 = 폰 자리', /retNear\(e, st\)\) \? null : e/.test(fnOf(APP, 'routeEndFrom')) && /< 100/.test(fnOf(APP, 'retNear')), true);
  { const RN = new Function(fnOf(APP, 'retNear') + '\nreturn retNear;')(); ck('  retNear — 같은 곳 참 · 50m 참 · 200m 거짓', [RN({ lat: 37.44, lon: 126.65 }, { lat: 37.44, lon: 126.65 }), RN({ lat: 37.44, lon: 126.65 }, { lat: 37.4404, lon: 126.65 }), RN({ lat: 37.44, lon: 126.65 }, { lat: 37.4418, lon: 126.65 })].join(' '), 'true true false'); }
  ck('  끝점이면 결과 차례에 회사 안 들어감(카드·번호 0)', /\.concat\(_end \? \[\] : \[far\]\)/.test(fnOf(APP, 'optimizeRoute')) && /\.concat\(co \? \[\] : \[far\]\)/.test(fnOf(APP, 'etaCalcNow')), true);
  const rd = fnOf(APP, 'renderDrive');
  ck('★ 순서 목록 끝·카드 끝 고정 줄 · 편집 중 0', /if\(!_roEdit\) html\+=retRowHtml\(false\);/.test(rd) && /html\+=retRowHtml\(true\);/.test(rd), true);
  ck('  회사 줄 — 끄기↔켜기 같은 함수(retToggle) · 수에 안 셈(요약 그대로)', /retToggle\(false\)/.test(fnOf(APP, 'retRowHtml')) && /retToggle\(true\)/.test(fnOf(APP, 'retRowHtml')), true);
  ck('  위 「도착」 = 회사 도착(물류·택배) · 학원 계열은 etaSummaryArr 가 끝점', APP.indexOf("${isLogiBiz()?((retOn()&&etaArrCo())||logiLastEta()||'—')") >= 0 && /if\(routeEnd\(\)\)\{ var c = etaArrCo\(\);/.test(fnOf(APP, 'etaSummaryArr')), true);
  ck('★ 마지막 곳 완료 뒤 T맵 = 회사', /var _co = \(doneCnt>0 && retOn\(\)\) \? retDest\(\) : null;/.test(fnOf(APP, 'openTmap')), true);
  ck('  위치 서버에 ret(start·eta)', /ret: retOn\(\)/.test(APP) && /order: _ord, ret: _ret/.test(APP), true);
  ck('  차량 기록 retOff 아홉 자리', [/a\.retOff = a\.retOff\|\|\{\}/, /ro2\[String\(cid\)\+'\|'\+k\]=v/, /etaCalc: ec, retOff: ro2 \}/, /retOff: +_csMapDiff/, /'etaCalc','retOff'\]\.forEach/, /out\.retOff = _csMapApply/, /mine\.retOff = mine\.retOff\|\|\{\}/, /retOff: _addsOnlyMap/, /saveRetOffLocal\(\(mg&&mg\.retOff\)\|\|\{\}\)/].filter((re) => !re.test(APP)).length, 0);
  ck('  기사 읽기 요약(orgDriver)에 최종 도착지 셋 · 로그아웃 짝', /'finalName','finalLat','finalLon'\]/.test(APP) && /localStorage\.removeItem\(retOffKey\(\)\)/.test(fnOf(APP, 'logout')), true);
  ck('  설정 — 최종 도착지 칸 · 같은 검색(searchDestAddr(\'final\')) · 주소 비우면 좌표 비움', /id="final-addr"/.test(APP) && /searchDestAddr\('final'\)/.test(APP) && /finalLat:\(gv\('final-addr'\)\?/.test(APP), true);
}

console.log('\n════ ③ 요일 탭 · 달력 색 · 입력창 · 끌기 새로고침');
{
  ck('★ 요일 탭 — 탭 줄 자기 가로 스크롤만(위아래 0) · 그릴 때·보일 때·고를 때', /row\.scrollLeft=/.test(fnOf(APP, 'dayTabReveal')) && !/scrollIntoView\(/.test(fnOf(APP, 'dayTabReveal')) && /dayTabReveal\(\);\}/.test(APP) && (APP.match(/requestAnimationFrame\(dayTabReveal\)/g) || []).length === 2, true);
  ck('★ 달력 색 한 벌 — 일·공휴일(법정 TAX_HOLIDAYS + 임시) 빨강 · 토 파랑', /payLegalHoliday\(ds\)/.test(fnOf(APP, 'calHoliday')) && /payrollHolidays\(/.test(fnOf(APP, 'calHoliday')) && /return CAL_RED;/.test(fnOf(APP, 'calDayColor')) && /return CAL_BLUE;/.test(fnOf(APP, 'calDayColor')), true);
  ck('  달력 다섯(근태·«출결»·수납·세무·거래명세서)이 한 벌을 씀', (APP.match(/calDayColor\(ds,'#344054'\)/g) || []).length, 5);
  ck('  운행기록부 표·엑셀 — 공휴일도 빨강(문서 색)', /dayHol\.push\(calHoliday\(ds\)\)/.test(APP) && /\(dow===0 \|\| \(D\.dayHol && D\.dayHol\[di\]\)\)/.test(APP) && /\(dow===0 \|\| \(D\.dayHol && D\.dayHol\[idx\]\)\)/.test(APP), true);
  /* 달력 색 함수 실제로 돌려 보기 */
  const env = new Function('TAX_HOLIDAYS', 'HOL', fnOf(APP, 'payLegalHoliday') + '\nfunction payrollHolidays(ym){ return HOL[ym] || []; }\nvar CAL_RED="#F04438", CAL_BLUE="#1570EF";\n' + fnOf(APP, 'calHoliday') + '\n' + fnOf(APP, 'calDayColor') + '\nreturn calDayColor;');
  const cd = env({ 2026: ['12-25', '01-01'] }, { '2026-12': ['2026-12-31'] });
  ck('★ 12-25(금·성탄) 빨강 · 12-27(일) 빨강 · 12-26(토) 파랑 · 12-31(임시) 빨강 · 12-24(목) 기본', [cd('2026-12-25', 'B'), cd('2026-12-27', 'B'), cd('2026-12-26', 'B'), cd('2026-12-31', 'B'), cd('2026-12-24', 'B')].join(' '), '#F04438 #F04438 #1570EF #F04438 B');
  ck('  표 없는 해 — 일·토만(2031-01-01 수 = 기본)', cd('2031-01-01', 'B') + ' ' + cd('2031-01-05', 'B'), 'B #F04438');
  ck('★ 입력 중 운행 화면 다시 그리기 미룸(누른 뒤 1초 · 고르기 칸 · 운행 화면 밖은 바로) · 포커스 빠지면 한 번', /if\(rdDefer\(\)\) return;/.test(fnOf(APP, 'renderDrive')) && /Date\.now\(\) - _rdTapAt < 1000/.test(fnOf(APP, 'rdDefer')) && /'SELECT'/.test(fnOf(APP, 'rdDefer')) && /ds\.contains\(ae\)/.test(fnOf(APP, 'rdDefer')), true);
  ck('  품목 칸 포커스 — 가운데로 옮기지 않고 nearest', /scrollIntoView\(\{block:'nearest'\}\)/.test(fnOf(APP, 'invFocusScroll')) && !/block:'center'/.test(fnOf(APP, 'invFocusScroll')), true);
  ck('★ 웹 — 입력창 포커스·손댄 동안만 overscroll contain · 밖은 그대로', /overscrollBehaviorY='contain'/.test(APP) && /overscrollBehaviorY='';/.test(APP), true);
  const KT = LF(fs.readFileSync(COS_ROOT + '/android/app/src/main/java/com/cosroad/app/MainActivity.kt', 'utf8'));
  ck('★ APK — 입력창에서 시작한 끌기 = 당기기 무시(setScrollUp true) · 당겨서 새로고침 그대로', /tn==='TEXTAREA' \|\| tn==='SELECT'/.test(KT) && /N\.setScrollUp\(up\);/.test(KT) && /SwipeRefreshLayout/.test(KT), true);
  const G = LF((() => { const r = require('./thisref.js').thisRef(411); return r ? cp.execSync('git show ' + r + ':android/app/build.gradle.kts', { cwd: COS_ROOT }).toString() : fs.readFileSync(COS_ROOT + '/android/app/build.gradle.kts', 'utf8'); })());   /* ★ 01-01-5: 그 회차(v411) 커밋 — 뒤 판(0.6)에 거짓으로 안 깨지게 */
  ck('  APK 0.5(versionCode 6)', /versionCode = 6/.test(G) && /versionName = "0\.5/.test(G), true);
}

fs.rmSync(OLDR, { recursive: true, force: true });
console.log('────────────────────────────────────────');
console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
