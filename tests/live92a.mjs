/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드92-A(v420) — 화물 셈이 T맵 5xx(1005 시스템오류)로 거절돼도 승용으로 한 번 다시 셈 (스텁 · 실제 티맵 0)
   ⓪ 재현 — 69fc421 lib: 화물 t1 · 경유 5 · 500/1005 → 다시 셈 0(부름 1 · 실패)
   ① 한 벌 tmapRouteFetchSafe — 화물 × 400/1100 · 500/1005 · 본문 error(200) → 승용 한 번 다시(부름 2) · 승용·veh 없음 5xx → 다시 0 · 망 오류(던짐) → 다시 0 · 다시도 5xx → 2번에서 끝
   ② rc-quick — 운영 00:28 꼴(sequential · 경유 5 · t1 · 500/1005) → ok + vehFallback car + [TMAP_REJECT] 첫 거절(1005 · 500 · retried car · retryOk) · 키 0
   ③ 로드잡(veh 없음) 5xx → 부름 1 · 응답 바이트 = 69fc421 판
   ④ 위치 서버 다시 받기(live-reroute)도 같은 한 벌을 부른다(직접 부름 0)
   ⑤ 빈 요일 — 서버 ridesDropToday: days [] = 안 탐 · days 없음(옛 자료) = 종전대로 탐 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(70) + String(got).slice(0, 130) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
const KEY = 'test-key-92a-SECRETVALUE';
process.env.RC_TMAP_KEY = KEY; process.env.TMAP_KEY = KEY;
/* 가짜 티맵 — MODE.truck(화물 칸 있음) · MODE.car(없음) 각각 'ok' | 400 | 500 | 'body'(200 + 본문 error) | 'throw'(망 오류) */
const MODE = { truck: 500, car: 'ok' }; const SENT = [];
const errBody = (m) => JSON.stringify({ error: { id: String(m === 'body' ? 500 : m), category: 'tmap', code: m === 400 ? '1100' : '1005', message: m === 400 ? '요청 데이터 오류입니다.' : '시스템오류 입니다.' } });
globalThis.fetch = async (url, opt) => {
  const raw = String(opt.body); const q = JSON.parse(raw); SENT.push({ url: String(url), raw, q });
  const m = q.truckType ? MODE.truck : MODE.car;
  if (m === 'throw') throw new Error('fetch failed');
  if (m === 'body') { const t = errBody(m); return { ok: true, status: 200, text: async () => t, json: async () => JSON.parse(t) }; }
  if (m !== 'ok') { const t = errBody(m); return { ok: false, status: m, text: async () => t, json: async () => JSON.parse(t) }; }
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [126.6, 37.4] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: '' } }];
  (q.viaPoints || []).forEach((v, i) => F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [Number(v.viaX), Number(v.viaY)] }, properties: { index: String(i + 1), viaPointId: String(i + 1), pointType: 'B' + (i + 1), arriveTime: '' } }));
  const j = { type: 'FeatureCollection', properties: { totalDistance: '1000', totalTime: '300' }, features: F }; const t = JSON.stringify(j);
  return { ok: true, status: 200, text: async () => t, json: async () => j };
};
const LOG = []; const _ce = console.error, _cl = console.log, _cw = console.warn;
const grab = (k) => function () { LOG.push(k + ' ' + Array.prototype.map.call(arguments, (x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); };
const mkCall = (RC) => async (body) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {}; r.send = (x) => { r.body = x; return r; };
  console.error = grab('E'); console.log = grab('L'); console.warn = grab('W');
  try { await RC({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '9.8.6.' + (SENT.length % 200) }, body }, r); } finally { console.error = _ce; console.log = _cl; console.warn = _cw; }
  return r; };
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c92a-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive 69fc421 api lib | tar -x -C "' + OLDR + '"');
const TR = await import(pathToFileURL(COS_ROOT + '/lib/tmap-route.js').href);
const TR0 = await import(pathToFileURL(OLDR + '/lib/tmap-route.js').href);
const call = mkCall((await import(pathToFileURL(COS_ROOT + '/api/rc-quick.js').href)).default);
const call0 = mkCall((await import(pathToFileURL(OLDR + '/api/rc-quick.js').href)).default);
/* ★ 92-C: 화물 거절 뒤 사다리(꼴 1·2)가 생겨 부름 수가 늘었다 → ①②(92-A 약속: 5xx 도 승용 한 번 · 부름 2)는 6a198ad 판 lib·api 로 잰다 · ③④⑤ 는 지금 판 */
const OLD92A = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c92a2-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive 6a198ad api lib | tar -x -C "' + OLD92A + '"');
const TR92A = await import(pathToFileURL(OLD92A + '/lib/tmap-route.js').href);
const call92a = mkCall((await import(pathToFileURL(OLD92A + '/api/rc-quick.js').href)).default);
/* 운영 12-23 00:28:45 UTC 꼴 — sequential · 지금 위치 → 쿠팡 인천센터 · 경유 5 · t1 */
const Q = { sx: 126.6788865, sy: 37.4204971, sname: '지금 위치', ex: 126.61695212921977, ey: 37.4396186745083, ename: '쿠팡 인천센터',
  vias: [{ name: '(주) 트라고', lat: 37.3666557816038, lon: 126.64843206299 }, { name: '컬리 평택센터', lat: 37.0516949264385, lon: 126.933986410377 },
    { name: '컬리 김포물류센터', lat: 37.5902992394306, lon: 126.790908857807 }, { name: '새마유통', lat: 37.4205390860174, lon: 126.678401915338 },
    { name: '스마트상사', lat: 37.3673025200552, lon: 126.647760738992 }] };
const T1 = { k: 't1', w: 174, h: 197, load: 1000, total: 2885, len: 518 };
const st = TR.tmapStartTime(Date.now());
const run = async (M, veh, mt, mc) => { MODE.truck = mt; MODE.car = mc; SENT.length = 0; let x = null, thrown = '';
  try { x = await M.tmapRouteFetchSafe(KEY, true, Object.assign({ veh }, Q), st); } catch (e) { thrown = String(e && e.message); }
  return { x, n: SENT.length, thrown, last: SENT[SENT.length - 1] && SENT[SENT.length - 1].q }; };

console.log('════ ⓪ 재현 — 69fc421 lib · 화물 500/1005');
{
  const a = await run(TR0, T1, 500, 'ok');
  ck('★ 옛 판 — 화물 500 → 다시 셈 0(부름 1 · fellBack false · 결과 500)', [a.n, a.x.fellBack, a.x.r.status].join(' '), '1 false 500');
  MODE.truck = 500; MODE.car = 'ok'; SENT.length = 0;
  const r = await call0(Object.assign({ action: 'sequential', veh: T1 }, Q));
  ck('★ 옛 판 rc-quick — ok:false · 「T맵 오류 (500) 500」 · 부름 1', [r.body.ok, r.body.message, SENT.length].join(' | '), 'false | T맵 오류 (500) 500 | 1');
}

console.log('\n════ ① 한 벌 tmapRouteFetchSafe');
{
  let a = await run(TR92A, T1, 500, 'ok');
  ck('★ 화물 500/1005 → 승용 한 번 다시 · 부름 2 · 둘째 searchOption 0·carType 1·화물 칸 0', [a.n, a.last.searchOption, a.last.carType, 'truckType' in a.last, a.x.fellBack, a.x.r.ok, a.x.first.r.status, a.x.first.j.error.code].join(' '), '2 0 1 false true true 500 1005');
  a = await run(TR92A, T1, 400, 'ok'); ck('★ 화물 400/1100 → 그대로 다시(91-U 길 · 부름 2)', [a.n, a.x.fellBack, a.x.first.r.status].join(' '), '2 true 400');
  a = await run(TR92A, T1, 'body', 'ok'); ck('  화물 200 + 본문 error → 다시(부름 2)', a.n + ' ' + a.x.fellBack, '2 true');
  for (const k of ['t25', 't5']) { a = await run(TR92A, { k }, 500, 'ok'); ck('  ' + k + ' 500 도 같은 길(부름 2)', a.n + ' ' + a.x.fellBack, '2 true'); }
  a = await run(TR92A, T1, 'ok', 'ok'); ck('  화물 성공 → 부름 1 · fellBack 0', a.n + ' ' + a.x.fellBack, '1 false');
  a = await run(TR92A, { k: 'car' }, 'ok', 500); ck('★ 승용 5xx → 다시 0(부름 1 · 결과 500)', [a.n, a.x.fellBack, a.x.r.status].join(' '), '1 false 500');
  a = await run(TR92A, { k: 'van' }, 'ok', 500); ck('  승합 5xx → 다시 0(부름 1)', a.n + ' ' + a.x.fellBack, '1 false');
  a = await run(TR92A, null, 500, 500); ck('★ veh 없음(로드잡) 5xx → 다시 0(부름 1)', a.n + ' ' + a.x.fellBack, '1 false');
  a = await run(TR92A, T1, 'throw', 'ok'); ck('★ 망 오류·시간 초과(던짐) → 다시 0 · 부르는 쪽이 받음', a.n + ' ' + (a.x === null) + ' ' + a.thrown, '1 true fetch failed');
  a = await run(TR92A, T1, 500, 500); ck('  다시도 5xx → 2번에서 끝(fellBack · 결과 500)', [a.n, a.x.fellBack, a.x.r.status].join(' '), '2 true 500');
}

console.log('\n════ ② rc-quick — 운영 00:28 꼴');
{
  MODE.truck = 500; MODE.car = 'ok'; SENT.length = 0; LOG.length = 0;
  const r = await call92a(Object.assign({ action: 'sequential', veh: T1 }, Q));
  const rl = LOG.filter((l) => l.indexOf('[TMAP_REJECT] ') >= 0);
  const x = rl[0] ? JSON.parse(rl[0].slice(rl[0].indexOf('[TMAP_REJECT] ') + 14)) : null;
  ck('★ 승용으로 다시 셈 성공 · 응답 ok + vehFallback car · 부름 2', [r.body.ok, r.body.vehFallback, SENT.length].join(' '), 'true car 2');
  ck('★ [TMAP_REJECT] 첫 거절 한 줄 — t1 · 17 · 1005 · 500 · retried car · retryOk · 경유 5', x && [rl.length, x.veh.k, x.sent.searchOption, x.code, x.status, x.retried, x.retryOk, x.nVias].join(' '), '1 t1 17 1005 500 car true 5');
  ck('  키 값 기록 0', LOG.some((l) => l.indexOf(KEY) >= 0 || l.indexOf('SECRETVALUE') >= 0), false);
  MODE.truck = 500; MODE.car = 500; SENT.length = 0; LOG.length = 0;
  const r2 = await call92a(Object.assign({ action: 'optimize', veh: T1 }, Q));
  ck('  둘 다 5xx → ok:false(종전 꼴) · 기록 둘(첫 거절 + 마지막 retried car)', [r2.body.ok, r2.body.message, LOG.filter((l) => l.indexOf('[TMAP_REJECT] ') >= 0).length].join(' | '), 'false | T맵 오류 (500) 500 | 2');
}

console.log('\n════ ③ 로드잡(veh 없음) 5xx — 바이트 그대로');
{
  MODE.truck = 500; MODE.car = 500;
  SENT.length = 0; const r1 = await call(Object.assign({ action: 'optimize' }, Q)); const b1 = SENT.map((x) => x.raw.replace(/"startTime":"\d+"/, '')).join('|'), n1 = SENT.length;
  SENT.length = 0; const r0 = await call0(Object.assign({ action: 'optimize' }, Q)); const b0 = SENT.map((x) => x.raw.replace(/"startTime":"\d+"/, '')).join('|');
  ck('★ 티맵 본문 = 69fc421 판 · 부름 1', (b1 === b0) + ' ' + n1, 'true 1');
  ck('  응답 바이트 같음', JSON.stringify(r1.body) === JSON.stringify(r0.body), true);
  MODE.truck = 'ok'; MODE.car = 'ok';
  SENT.length = 0; const r3 = await call(Object.assign({ action: 'optimize' }, Q)); SENT.length = 0; const r4 = await call0(Object.assign({ action: 'optimize' }, Q));
  ck('  성공 응답도 바이트 같음', JSON.stringify(r3.body) === JSON.stringify(r4.body), true);
}

console.log('\n════ ④ 위치 서버 다시 받기');
{
  const LR = LF(fs.readFileSync(COS_ROOT + '/lib/live-reroute.js', 'utf8'));
  ck('★ live-reroute 가 같은 한 벌(tmapRouteFetchSafe) · 직접 부름 0', /await tmapRouteFetchSafe\(key, true,/.test(LR) && !/await tmapRouteFetch\(/.test(LR), true);
  const TS = LF(fs.readFileSync(COS_ROOT + '/lib/tmap-route.js', 'utf8'));
  ck('  4xx 만 보던 조건(st < 500) 없음', /st >= 400 && st < 500/.test(TS), false);
}

console.log('\n════ ⑤ 빈 요일 — 서버 판정');
{
  const DP = await import(pathToFileURL(COS_ROOT + '/lib/day-plan.js').href);
  const fn = DP.ridesDropToday;
  if (typeof fn !== 'function') { ck('ridesDropToday 있음', false, true); }
  else {
    const day = DP.todayDay(), date = '2026-12-23';
    const base = { id: 1, carId: 'car1', courseId: 'c1' };
    for (const biz of ['academy', 'public']) {
      ck('★ ' + biz + ' days [] → 안 탐', fn(Object.assign({ days: [] }, base), day, null, date, biz), false);
      ck('  ' + biz + ' days 에 오늘 → 탐', fn(Object.assign({ days: [day] }, base), day, null, date, biz), true);
      ck('  ' + biz + ' days 없음(옛 자료) → 종전대로 탐', fn(Object.assign({}, base), day, null, date, biz), true);
    }
  }
}
fs.rmSync(OLDR, { recursive: true, force: true }); fs.rmSync(OLD92A, { recursive: true, force: true });
console.log('────────────────────────────────────────');
console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
