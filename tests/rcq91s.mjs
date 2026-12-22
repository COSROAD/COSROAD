/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-S 정정3(v413 · 서버만) — rc-quick 거절 기록 더하기 (스텁 · 실제 티맵 0)
   운영에서 티맵 1100(「요청 데이터 오류 — 지정된 데이터 양식이 틀립니다」)이 났는데 기록에 좌표·경유 이름만 있어 무엇이 틀렸는지 가릴 수 없었다 →
   거절 때 [TMAP_REJECT] 한 줄: action · sname · ename · 앱이 보낸 veh · 경유 수 · **티맵에 실제로 간 차종 칸(searchOption·carType …)** · 상품 · startTime · 코드
   ① 그 한 줄이 있고 칸이 맞다(optimize · sequential · veh 있음/없음) ② 키 값(RC_TMAP_KEY)은 기록 어디에도 0
   ③ 앱에 주는 답은 그대로(ok:false · message · 상세) ④ 성공이면 그 줄 0 ⑤ 기록의 「실제로 간 차종 칸」 = 티맵에 실제로 간 본문의 그 칸 */
import fs from 'fs';
import { registerHooks } from 'module';
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 140) + (ok ? '' : '   (기대 ' + want + ')')); };
const FB = globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
const KEY = 'test-key-91s-SECRETVALUE';
process.env.RC_TMAP_KEY = KEY; process.env.TMAP_KEY = KEY;
/* 가짜 티맵 — 운영 거절 꼴(400 · error.code 1100) 또는 성공 */
let MODE = 'reject'; const SENT = [];
globalThis.fetch = async (url, opt) => {
  const raw = String(opt.body); SENT.push({ url: String(url), q: JSON.parse(raw), headers: opt.headers });
  if (MODE === 'reject') { const t = JSON.stringify({ error: { id: '400', category: 'tmap', code: '1100', message: '요청 데이터 오류입니다. (지정된 데이터 양식이 틀립니다.)' } }); return { ok: false, status: 400, text: async () => t, json: async () => JSON.parse(t) }; }
  const j = { type: 'FeatureCollection', properties: { totalDistance: '1000', totalTime: '300' }, features: [] }; const t = JSON.stringify(j);
  return { ok: true, status: 200, text: async () => t, json: async () => j };
};
/* 기록 엿보기 */
const LOG = []; const _ce = console.error, _cl = console.log, _cw = console.warn;
const grab = (k) => function () { LOG.push(k + ' ' + Array.prototype.map.call(arguments, (x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); };
const RC = (await import(pathToFileURL(COS_ROOT + '/api/rc-quick.js').href)).default;
const call = async (body) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {}; r.send = (x) => { r.body = x; return r; };
  console.error = grab('E'); console.log = grab('L'); console.warn = grab('W');
  try { await RC({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '9.9.9.' + (SENT.length % 200) }, body: body }, r); } finally { console.error = _ce; console.log = _cl; console.warn = _cw; }
  return r; };
/* 운영 기록 그대로의 요청 */
const Q = { sx: 126.6788953669, sy: 37.4205124958959, sname: '프리존(출발)', ex: 126.61695212921977, ey: 37.4396186745083, ename: '끝 곳',
  vias: [['(주) 트라고', 37.4561, 126.7021], ['컬리 평택센터', 37.0123, 127.0567], ['컬리 김포물류센터', 37.6312, 126.6098], ['새마유통', 37.4205124958959, 126.6788953669], ['스마트상사', 37.4012, 126.7333]].map((v) => ({ name: v[0], lat: v[1], lon: v[2] })) };
const rej = () => { const l = LOG.find((x) => x.indexOf('[TMAP_REJECT] ') >= 0); return l ? JSON.parse(l.slice(l.indexOf('[TMAP_REJECT] ') + 14)) : null; };

console.log('════ ① 거절 기록 한 줄 — 칸');
{
  LOG.length = 0; SENT.length = 0;
  const r = await call(Object.assign({ action: 'optimize', veh: { k: 'car' } }, Q));
  const x = rej(); const sent = SENT[0].q;
  ck('★ [TMAP_REJECT] 칸 — action·sname·ename·veh·경유 수·상품·코드·status', x && [x.action, x.sname, x.ename, JSON.stringify(x.veh), x.nVias, x.product, x.code, x.status].join(' '), 'optimize 프리존(출발) 끝 곳 {"k":"car"} 5 routeOptimization10 1100 400');
  ck('★ 실제로 간 차종 칸 = 티맵에 간 본문 그 칸(승용 = 0·1)', x && (x.sent.searchOption + '/' + x.sent.carType) + ' = ' + sent.searchOption + '/' + sent.carType, '0/1 = 0/1');
  ck('  startTime = 티맵에 간 본문 startTime', x && x.startTime === sent.startTime, true);
  ck('★ 앱에 주는 답 그대로(ok:false · message · 상세)', r.code + ' ' + r.body.ok + ' ' + r.body.message + ' ' + (r.body['상세'] && r.body['상세'].code), '200 false T맵 오류 (400) 400 1100');
  LOG.length = 0; SENT.length = 0;
  await call(Object.assign({ action: 'sequential' }, Q));
  const y = rej();
  ck('  sequential · veh 안 보냄(로드잡 꼴) → veh null · 실제 0·4 · 상품 routeSequential30', y && [y.action, String(y.veh), y.sent.searchOption + '/' + y.sent.carType, y.product].join(' '), 'sequential null 0/4 routeSequential30');
  ck('★ 키 값은 기록 어디에도 0', LOG.some((l) => l.indexOf(KEY) >= 0 || l.indexOf('SECRETVALUE') >= 0), false);
  ck('  키는 티맵 요청 머리에만(appKey)', SENT[0].headers && SENT[0].headers.appKey === KEY, true);
}
console.log('\n════ ② 성공이면 그 줄 0');
{
  MODE = 'ok'; LOG.length = 0;
  const r = await call(Object.assign({ action: 'optimize', veh: { k: 'car' } }, Q));
  ck('  성공 — [TMAP_REJECT] 0 · ok', LOG.some((l) => l.indexOf('[TMAP_REJECT]') >= 0) + ' ' + r.body.ok, 'false true');
}
console.log('────────────────────────────────────────');
console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
