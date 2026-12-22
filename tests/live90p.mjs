/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드90-O(v380) — 위치 화면 도로 선을 차 위치에서 다시 받기 (스텁 · 실서버 0 · 티맵 0 · 발송 0)
   ① 한 벌(칸 고르기·남은 선·거리) ② 가: 출발 알림 때 reroute(위치 없으면 첫 위치 때 · 차 GPS 출발 · 끝난 곳 뺌 · 10분 안 0 · 보기 새 길)
   ③ GPS 없음·티맵 실패·멈춤 → 종전 선 ④ 나: 300m 연속 2번 · 3분 · 하루 10번 · 날 바뀜 · 멈춤
   ⑤ 선 없음·차례 다름·다른 차량·그 사이 칸 바뀜·eta 로 선 심기 ⑥ 티맵 호출 수 표 ⑦ 앱 ⑧ 소스 약속
   ★ 90-O2: 다시 받은 길은 운행 문서(carLive.rgeo)에만 — 차량 기록 routeLast.geo 바이트 그대로 · 보기는 rgeo 먼저 · 운행이 닫히면 0 */
import fs from 'fs';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(62) + String(got).slice(0, 80) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const { thisRef } = await import(U('tests/thisref.js')).then((m) => m.default || m);
const THIS_REF = thisRef(381);
const READ = (f) => (THIS_REF ? gshow(THIS_REF, f) : LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')));
const APP = READ('index.html');
const BASE = '87410a4';

/* ── 가짜 firebase-admin (route90j 와 같은 틀) ── */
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
const M = [1, 2, 3].map((i) => ({ id: i, name: 'n' + i, carId: 'car1', courseId: 'c1', days: [DAY], phone: '010-1111-000' + i, location: 'L' + i, lat: 37.45 + i / 1000, lon: 126.70 + i / 1000 }));
function seed(cs1, cs2) {
  S.docs = {};
  S.docs['users/OWNER'] = { orgId: ORG, bizType: 'academy', approved: true, withdrawn: false, paidUntil: NOW + 30 * 864e5, plan: 'paid' };
  S.docs['admins/OWNER'] = { role: 'master' };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(M) };
  S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }, { id: 'car2', name: '2호차' }]) };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: 'academy', tel: '032-111-2222' }) };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW - 1000 };
  S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
  S.tokens.DRV = { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } };
  if (cs1) S.docs['orgs/' + ORG + '/carState/car1'] = { value: JSON.stringify(cs1) };
  if (cs2) S.docs['orgs/' + ORG + '/carState/car2'] = { value: JSON.stringify(cs2) };
}




/* ── 90-P 틀 ── */
let T = NOW; Date.now = () => T;
const DC = await import(U('lib/depart-core.js'));
process.env.ALIGO_KEY = 'k'; process.env.ALIGO_USER_ID = 'u'; process.env.ALIGO_SENDER_KEY = 's'; process.env.ALIGO_SENDER = '0320000000';
const SENT = [];   /* 알리고 흉내 — 받는 번호·템플릿 */
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt) => {
  const body = String((opt && opt.body) || '');
  const rcv = (/receiver_1=([0-9-]+)/.exec(body) || /receiver=([0-9-]+)/.exec(body) || [])[1] || '';
  const tpl = (/tpl_code=([A-Z0-9_]+)/.exec(body) || [])[1] || 'SMS';
  SENT.push({ to: rcv.replace(/-/g, ''), tpl: tpl, at: T });
  const isAt = /alimtalk/.test(String(url));
  return { ok: true, status: 200, text: async () => JSON.stringify(isAt ? { code: 0, message: 'ok' } : { result_code: 1 }), json: async () => (isAt ? { code: 0, message: 'ok' } : { result_code: 1 }) };
};
const who = (to) => { const m = M.find((x) => x.phone.replace(/-/g, '') === to); return m ? String(m.id) : '?'; };
const sentIds = () => SENT.map((x) => who(x.to)).join(',');
const runDoc = (car) => S.docs['carLive/' + ORG + '_' + (car || 'car1')];
const hm = (min) => { const k = new Date(T + min * 60000 + 9 * 3600e3); return String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'); };
const start = async (leg, tok) => (await call(LIVE_API, { action: 'start', leg: leg || 'pick', order: ['1', '2', '3'] }, tok || 'DRV')).body;
const eta = async (key, map) => (await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key: key, eta: map, order: ['1', '2', '3'] })).body;
const autodep = async (key, sent) => (await call(LIVE_API, { action: 'autodep', org: ORG, carId: 'car1', key: key, ids: ['1', '2', '3'], sent: sent || ['1'] })).body;
const push = async (key, min) => { T += (min || 0) * 60000 + 5000; return (await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: key, lat: 37.451, lon: 126.701, acc: 10 })).body; };
const bizSeed = (biz, cs) => { seed(cs); S.docs['users/OWNER'].bizType = biz; S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: biz, tel: '032-111-2222' }) }; };

console.log('════ ① 한 벌 — 5분 판단(autoDue)');
{
  const d = { day: KDATE, ids: ['1', '2', '3'] };
  ck('★ 6분 남음 → 0 · 5분 → 그 곳 · 지났어도 → 그 곳', [DC.autoDue(d, [], { 2: hm(6) }, T).join(), DC.autoDue(d, [], { 2: hm(5) }, T).join(), DC.autoDue(d, [], { 2: hm(-3) }, T).join()].join('|'), '|2|2');
  ck('  이미 보낸 곳 · 다른 날 차례 · 도착 예정 없음 → 0', [DC.autoDue(d, ['2'], { 2: hm(1) }, T).length, DC.autoDue({ day: '2026-12-01', ids: ['2'] }, [], { 2: hm(1) }, T).length, DC.autoDue(d, [], {}, T).length].join(','), '0,0,0');
  ck('  같은 장소(같은 도착 예정) 둘 → 함께', DC.autoDue(d, [], { 2: hm(3), 3: hm(3) }, T).join(), '2,3');
}

console.log(NL + '════ ② 학원 등원 — 첫 곳은 단추 · 나머지는 도착 5분 전 자동');
{
  bizSeed('academy'); T = NOW; SENT.length = 0;
  const s = await start('pick');
  await eta(s.key, { 1: hm(2), 2: hm(10), 3: hm(20) });
  const ad = await autodep(s.key, ['1']);
  ck('  autodep — 차례·보낸 곳 운행 문서에', ad.ok + ' ' + JSON.stringify(runDoc().adep.ids) + ' ' + JSON.stringify(runDoc().asent), 'true ["1","2","3"] ["1"]');
  await push(s.key);
  ck('★ 첫 곳(1)은 이미 보냄 · 2는 10분 남음 → 0', SENT.length, 0);
  let r = await push(s.key, 4);
  ck('★ 6분 남음 → 0', SENT.length, 0);
  r = await push(s.key, 1);
  ck('★ 5분 남음 → 2에게 자동 1번(위치 판 알림톡 UO_4687)', sentIds() + ' ' + SENT[0].tpl, '2 UO_4687');
  ck('  응답 auto = [2](앱 토스트)', JSON.stringify(r.auto), '["2"]');
  ck('  보낸 곳 asent · 하루 한 번 표시(departSent)', JSON.stringify(runDoc().asent) + ' ' + (S.docs['departSent/' + ORG].ids['2'] === true), '["1","2"] true');
  await push(s.key); await push(s.key);
  ck('★ 다음 위치에도 다시 0(같은 곳 두 번 0)', SENT.length, 1);
  r = await push(s.key, 10);
  ck('★ 마지막 곳(3) 5분 전 → 1', sentIds(), '2,3');
  await push(s.key, 5);
  ck('  마지막 뒤 → 0', SENT.length, 2);
}

console.log(NL + '════ ③ 같은 장소 · 이미 받음 · 끝난 곳 · 멈춤 · 도착 예정 없음');
{
  bizSeed('academy'); T = NOW; SENT.length = 0;
  let s = await start('pick');
  await eta(s.key, { 2: hm(4), 3: hm(4) }); await autodep(s.key);
  let r = await push(s.key);
  ck('★ 같은 장소 둘(같은 도착 예정) → 한 번에 둘', sentIds() + ' ' + JSON.stringify(r.auto), '2,3 ["2","3"]');
  bizSeed('academy'); T = NOW; SENT.length = 0;
  s = await start('pick');
  S.docs['departSent/' + ORG] = { day: KDATE, ids: { 2: true } };
  await eta(s.key, { 2: hm(3) }); await autodep(s.key);
  r = await push(s.key);
  ck('★ 이미 받은 분(완료 때 90-M 으로 먼저 감) → 알림 0 · 토스트 0', SENT.length + ' ' + (r.auto === undefined), '0 true');
  bizSeed('academy', { ride: { 2: { on: false, offDay: KDATE } } }); T = NOW; SENT.length = 0;
  s = await start('pick');
  await eta(s.key, { 2: hm(3) }); await autodep(s.key);
  await push(s.key);
  ck('★ 이미 끝난 곳(태움) → 0', SENT.length, 0);
  bizSeed('academy'); T = NOW; SENT.length = 0;
  s = await start('pick');
  await eta(s.key, { 2: hm(3) }); await autodep(s.key);
  await call(LIVE_API, { action: 'pause', org: ORG, carId: 'car1', key: s.key, paused: true });
  await push(s.key);
  ck('★ 잠시 멈춤 → 0', SENT.length, 0);
  bizSeed('academy'); T = NOW; SENT.length = 0;
  s = await start('pick');
  await autodep(s.key);
  await push(s.key); await push(s.key, 30);
  ck('★ 도착 예정 없음 → 자동 0(완료 때 90-M 그대로)', SENT.length, 0);
  bizSeed('academy'); T = NOW; SENT.length = 0;
  s = await start('pick');
  await eta(s.key, { 2: hm(3) });
  await push(s.key);
  ck('★ 출발 알림 단추를 안 누른 날(autodep 0) → 0', SENT.length, 0);
}

console.log(NL + '════ ④ 공공 · 하원 — 하원 PIN 받은 분 제외');
{
  bizSeed('public'); T = NOW; SENT.length = 0;
  let s = await start('drop');
  await eta(s.key, { 2: hm(3), 3: hm(3) }); await autodep(s.key);
  S.docs['leaveSent/' + ORG] = { day: KDATE, ids: { 3: true } };
  const r = await push(s.key);
  ck('★ 공공 하원 — 2만(3은 하원 PIN 귀가 받음) · 귀가 위치 판 UO_4333', sentIds() + ' ' + SENT.map((x) => x.tpl).join() + ' ' + JSON.stringify(r.auto), '2 UO_4333 ["2"]');
}

console.log(NL + '════ ⑤ 물류·택배 = 0 · 다른 차량 섞임 0');
{
  for (const biz of ['logistics', 'delivery']) {
    bizSeed(biz); T = NOW; SENT.length = 0;
    const s = await start('depart');
    await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key: s.key, eta: { 2: hm(3) }, order: ['1', '2', '3'] });
    const ad = await autodep(s.key);
    await push(s.key);
    ck('★ ' + biz + ' — autodep 받지 않음(off:biz) · 자동 0', ad.off + ' ' + ('adep' in runDoc()) + ' ' + SENT.length, 'biz false 0');
  }
  M[1].carId = 'car2'; bizSeed('academy'); M[1].carId = 'car1'; T = NOW; SENT.length = 0;
  const s = await start('pick');
  await eta(s.key, { 2: hm(3) }); await autodep(s.key);
  await push(s.key);
  ck('★ 그 차 «회원» 아님(2 가 car2) → 0(그 차 «회원» 만 · 규칙 한 벌)', SENT.length, 0);
}

console.log(NL + '════ ⑥ 알림톡 받는 사람·때 표(학원 등원 한 운행)');
{
  bizSeed('academy'); T = NOW; SENT.length = 0;
  const s = await start('pick');
  await eta(s.key, { 1: hm(1), 2: hm(8), 3: hm(16) }); await autodep(s.key, ['1']);
  for (let k = 0; k < 20; k++) await push(s.key, 1);
  const tab = SENT.map((x) => who(x.to) + '@' + new Date(x.at + 9 * 3600e3).toISOString().slice(11, 16)).join(' · ');
  console.log('    표: 단추 1(15:00) · 자동 ' + tab);
  ck('★ 자동 = 2(도착 15:08 → 15:03 쯤) · 3(15:16 → 15:11 쯤) 각 한 번', SENT.map((x) => who(x.to)).join(','), '2,3');
}

console.log(NL + '════ ⑦ 앱 · 소스 약속');
{
  const fn = (name) => { const re = new RegExp('^(?:async )?function ' + name + '\\(', 'm'); const m = re.exec(APP); if (!m) throw new Error('no ' + name); return APP.slice(m.index, APP.indexOf(NL + '}', m.index) + 2); };
  ck('★ 5분 상수 — 앱 DEPART_AUTO_MIN = 서버 DEPART_AUTO_MIN', ((/var DEPART_AUTO_MIN = (\d+);/.exec(APP) || [])[1]) + '=' + DC.DEPART_AUTO_MIN, '5=5');
  const sent = []; const run = (biz) => new Function('_live', 'liveApi', 'getBizType', fn('departAutoBiz') + fn('liveAutoDep') + '; liveAutoDep(["1","2"],["1"]);')({ org: 'o', carId: 'c', key: 'k' }, (b) => sent.push(b.action + ':' + b.ids.join('')), () => biz);
  ['academy', 'public', 'logistics', 'delivery'].forEach(run);
  ck('★ 앱 autodep — 학원·공공만 부름(물류·택배 0)', sent.join(' '), 'autodep:12 autodep:12');
  const sd = fn('sendDepartNotify');
  ck('  확인 창 글 — 학원·공공 「도착 5분 전에 자동」 · 물류·택배 「완료를 누를 때마다」', /나머지는 도착 '\+DEPART_AUTO_MIN\+'분 전에 자동으로 가요\(도착 예정이 없으면 완료 때\)/.test(sd) && /나머지는 완료를 누를 때마다 다음 곳에 차례로 가요/.test(sd), true);
  ck('  liveStart 뒤 liveReroute + liveAutoDep(rec.ord, rec.sent)', /if\(ok\)\{ liveReroute\(\); liveAutoDep\(rec\.ord, rec\.sent\); \}/.test(sd), true);
  const toasts = []; new Function('_mById', 'vs', 'showToast', 'fmtNum', 'DEPART_AUTO_MIN', fn('liveAutoToast') + '; liveAutoToast(["2"]); liveAutoToast([]); liveAutoToast(undefined);')((id) => ({ name: '나' + id }), (x) => x, (t) => toasts.push(t), String, 5);
  ck('  토스트 「📩 ○○ 도착 5분 전 — 출발 알림을 보냈어요」 · 빈 목록 0', toasts.join('|'), '📩 나2 도착 5분 전 — 출발 알림을 보냈어요');
  const SA = LF(fs.readFileSync(COS_ROOT + '/api/send-alimtalk.js', 'utf8')), DCS = LF(fs.readFileSync(COS_ROOT + '/lib/depart-core.js', 'utf8'));
  ck('★ 보내기 한 벌 — 위치 판 알림톡 만드는 줄은 lib/depart-core.js 하나(앱 단추·서버 자동이 같이 부름)', (SA.match(/tplLiveFor\(biz, leg\)/g) || []).length + ' ' + (DCS.match(/tplLiveFor\(biz, leg\)/g) || []).length + ' ' + /departSendCore\(A, org, carId, leg, ids, now, info(, shownAt)?\)/.test(SA), '0 1 true');
  /* ★ 90-V2 부터 share/view.js 가 바뀌므로 그 회차 커밋(THIS_REF)으로 잰다 */
  ck('  규칙 0줄 · 보기 화면 0줄 · api 14', READ('firestore.rules') === gshow('87410a4', 'firestore.rules') && READ('share/view.js') === gshow('87410a4', 'share/view.js') && fs.readdirSync(COS_ROOT + '/api').filter((f) => /\.js$/.test(f)).length === 14, true);
  ck('  APP_VERSION = version.json = 381', ((/const APP_VERSION = (\d+);/.exec(APP) || [])[1]) + '/' + JSON.parse(READ('version.json')).version, '381/381');
}
globalThis.fetch = realFetch;
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
