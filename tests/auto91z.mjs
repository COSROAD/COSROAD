/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-Z(v419) — 학원·공공 「도착 5분 전 자동 출발 알림」의 「⏰ 출발/귀가」 = 그날 처음 출발 알림을 누른 때 (스텁 · 실서버 0 · 티맵 0 · 발송 0)
   ① 한 벌 autoAtOk(같은 날 · 1분 넘게 뒤 아님 · 6시간 안)
   ② 학원·공공 × 등원(pick)·귀가(drop) — autodep at = 누른 때 → 둘째·셋째 자동 알림 본문 시각 = 누른 때
   ③ at 없음 · 6시간 넘게 앞 · 1분 넘게 뒤 · 어제 → 종전(보내는 때) ④ 다시 누름(at 없음) → 앞서 둔 at 그대로
   ⑤ 물류·택배 autodep 받지 않음 · 앱 완료 때 다음 곳(departChainNext)은 at 없음(바이트 그대로)
   ⑥ 대조 — 737dca4 판 api/live·lib 는 보내는 때 시각 */
import fs from 'fs';
import cp from 'child_process';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(62) + String(got).slice(0, 80) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const READ = (f) => LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8'));
const OLDDIR = process.env.COS_91Z_OLDDIR || '';   /* 대조 — 옛 판 api·lib 를 푼 폴더 */
const U2 = (p) => (OLDDIR ? pathToFileURL(OLDDIR + '/' + p).href : U(p));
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
const LV = await import(U2('lib/live-core.js'));
const LIVE_API = (await import(U2('api/live.js'))).default;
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
const DC = await import(U2('lib/depart-core.js'));
process.env.ALIGO_KEY = 'k'; process.env.ALIGO_USER_ID = 'u'; process.env.ALIGO_SENDER_KEY = 's'; process.env.ALIGO_SENDER = '0320000000';
const SENT = [];   /* 알리고 흉내 — 받는 번호·템플릿 */
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt) => {
  const body = String((opt && opt.body) || '');
  const rcv = (/receiver_1=([0-9-]+)/.exec(body) || /receiver=([0-9-]+)/.exec(body) || [])[1] || '';
  const tpl = (/tpl_code=([A-Z0-9_]+)/.exec(body) || [])[1] || 'SMS';
  const _q = new URLSearchParams(body), _msg = String(_q.get('message_1') || _q.get('msg') || '');
  SENT.push({ to: rcv.replace(/-/g, ''), tpl: tpl, at: T, hm: ((/⏰ (?:출발|귀가): (\d\d:\d\d)/.exec(_msg) || /- (?:출발|귀가): (\d\d:\d\d)/.exec(_msg) || [])[1] || '') });
  const isAt = /alimtalk/.test(String(url));
  return { ok: true, status: 200, text: async () => JSON.stringify(isAt ? { code: 0, message: 'ok' } : { result_code: 1 }), json: async () => (isAt ? { code: 0, message: 'ok' } : { result_code: 1 }) };
};
const who = (to) => { const m = M.find((x) => x.phone.replace(/-/g, '') === to); return m ? String(m.id) : '?'; };
const sentIds = () => SENT.map((x) => who(x.to)).join(',');
const runDoc = (car) => S.docs['carLive/' + ORG + '_' + (car || 'car1')];
const hm = (min) => { const k = new Date(T + min * 60000 + 9 * 3600e3); return String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'); };
const start = async (leg, tok) => (await call(LIVE_API, { action: 'start', leg: leg || 'pick', order: ['1', '2', '3'] }, tok || 'DRV')).body;
const eta = async (key, map) => (await call(LIVE_API, { action: 'eta', org: ORG, carId: 'car1', key: key, eta: map, order: ['1', '2', '3'] })).body;
const autodep = async (key, sent, at) => { const b = { action: 'autodep', org: ORG, carId: 'car1', key: key, ids: ['1', '2', '3'], sent: sent || ['1'] }; if (at !== undefined) b.at = at; return (await call(LIVE_API, b)).body; };
const push = async (key, min) => { T += (min || 0) * 60000 + 5000; return (await call(LIVE_API, { action: 'push', org: ORG, carId: 'car1', key: key, lat: 37.451, lon: 126.701, acc: 10 })).body; };
const bizSeed = (biz, cs) => { seed(cs); S.docs['users/OWNER'].bizType = biz; S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '시험', bizType: biz, tel: '032-111-2222' }) }; };


const kHM = (ms) => { const k = new Date(ms + 9 * 3600e3); return String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'); };
/* 한 장면 — 업종·다리·누른 때(at) → 둘째·셋째 자동 알림 본문 시각 */
async function scene(biz, leg, at, again) {
  bizSeed(biz); T = NOW; SENT.length = 0;
  const s = await start(leg);
  await eta(s.key, { 1: hm(2), 2: hm(10), 3: hm(20) });
  await autodep(s.key, ['1'], at);
  if (again) await autodep(s.key, ['1']);   /* 다시 누름 — at 없이(새로고침 뒤 「이미 갔어요」) */
  await push(s.key); await push(s.key, 4); await push(s.key, 1); await push(s.key, 10);
  return { sent: SENT.map((x) => who(x.to) + '@' + x.hm), at: (runDoc() && runDoc().adep && runDoc().adep.at) || 0, sendHm: SENT.map((x) => kHM(x.at)) };
}
if (!OLDDIR) {
  console.log('════ ① 한 벌 autoAtOk');
  ck('★ 같은 날 · 20분 전 → 그 값 · 6시간 1분 전 → 0 · 2분 뒤 → 0', [DC.autoAtOk(NOW - 20 * 60000, NOW) === NOW - 20 * 60000, DC.autoAtOk(NOW - 361 * 60000, NOW), DC.autoAtOk(NOW + 2 * 60000, NOW)].join(','), 'true,0,0');
  ck('  KST 어제(같은 6시간 안이어도) → 0 · 숫자 아님 → 0', [DC.autoAtOk(Date.UTC(2026, 11, 1, 14, 59, 0), Date.UTC(2026, 11, 1, 15, 30, 0)), DC.autoAtOk('x', NOW)].join(','), '0,0');
}
const AT = NOW - 20 * 60000, ATHM = kHM(AT);   /* 누른 때 14:40 · 자동 알림은 15:05·15:15 무렵 */
console.log(NL + '════ ② 학원·공공 × 등원·귀가 — 자동 알림 「⏰」 = 누른 때 ' + ATHM);
const tab = [];
for (const [biz, leg] of [['academy', 'pick'], ['academy', 'drop'], ['public', 'pick'], ['public', 'drop']]) {
  const r = await scene(biz, leg, AT);
  tab.push([biz, leg, r.sent.join(' '), '보낸 때 ' + r.sendHm.join(',')]);
  ck('★ [' + biz + ' · ' + leg + '] 둘째·셋째 자동 = 누른 때 ' + ATHM + '(보낸 때 아님)', r.sent.join(' '), '2@' + ATHM + ' 3@' + ATHM);
  if (!OLDDIR) ck('  운행 문서 adep.at = 누른 때', r.at === AT, true);
}
console.log(NL + '════ ③ 범위 밖·없음 → 종전(보내는 때)');
for (const [why, at] of [['at 없음', undefined], ['6시간 넘게 앞', NOW - 7 * 3600e3], ['1분 넘게 뒤', NOW + 5 * 60000]]) {
  const r = await scene('academy', 'pick', at);
  ck((OLDDIR ? '' : '★ ') + '[academy · pick] ' + why + ' → 보내는 때', r.sent.join(' '), '2@' + r.sendHm[0] + ' 3@' + r.sendHm[1]);
}
console.log(NL + '════ ④ 다시 누름(at 없음) → 앞서 둔 at 그대로');
{
  const r = await scene('public', 'pick', AT, true);
  ck('★ [public · pick] 다시 누른 뒤에도 = ' + ATHM, r.sent.join(' '), '2@' + ATHM + ' 3@' + ATHM);
}
if (!OLDDIR) {
  console.log(NL + '════ ⑤ 물류·택배 그대로');
  for (const biz of ['logistics', 'delivery']) {
    bizSeed(biz); T = NOW; SENT.length = 0;
    const s = await start('depart');
    const ad = await autodep(s.key, ['1'], AT);
    ck('★ ' + biz + ' — autodep 받지 않음(off:biz) · adep 0', ad.off + ' ' + ('adep' in runDoc()), 'biz false');
  }
  ck('  앱 완료 때 다음 곳 = departSend(ids, leg, car) — at 없음(91-X 그대로)', /var r = await departSend\(ids, leg, car\);/.test(APP), true);
  ck('  앱 liveAutoDep — 오늘 _departAt 일 때만 at', /if\(_departAt && localDateStr\(new Date\(_departAt\)\) === todayStr\(\)\) _b\.at = _departAt;/.test(APP), true);
}
console.log(NL + '■ 표(업종 · 다리 · 받은 곳@본문 시각 · 실제 보낸 때)');
tab.forEach((r) => console.log('  ' + r.join(' | ')));
globalThis.fetch = realFetch;
console.log(NL + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 Firestore·가짜 알리고 — 실서비스 Firestore 0 · 진짜 발송 0 · 키 값 0');
process.exit(fail ? 1 : 0);
