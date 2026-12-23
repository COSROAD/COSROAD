/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드91-U(v414) — 「경로 차종」 화물이면 티맵 1100 거절 → 서버 한 벌 `tmapRouteFetchSafe`(승용 꼴로 한 번만 다시) (스텁 · 실제 티맵 0)
   ⓪ 재현 — f21f8cc 서버: t1 로 보낸 sequential 이 1100 → 그대로 ok:false(다시 셈 0)
   ① 한 벌 — 화물 4xx → 승용 한 번 다시(부름 2 · 둘째 본문 searchOption 0·carType 1 · 화물 칸 0) · 화물 성공 → 1번 · 승용 거절 → 다시 0 · 화물 5xx → 다시 0 · 다시도 거절 → 2번에서 끝
   ② rc-quick — 다시 셈 성공이면 응답 vehFallback:'car' + [TMAP_REJECT] 한 줄(retried car · retryOk) · 그 밖 응답에 칸 0 · 키 0
   ③ 로드잡(veh 없음) — 부름 1 · 티맵 본문 바이트 = f21f8cc 판 · 응답 바이트 같음
   ④ 위치 서버 다시 받기도 같은 한 벌(live-reroute 가 tmapRouteFetchSafe 를 부름 · 옛 tmapRouteFetch 직접 부름 0) */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(68) + String(got).slice(0, 130) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
const KEY = 'test-key-91u-SECRETVALUE';
process.env.RC_TMAP_KEY = KEY; process.env.TMAP_KEY = KEY;
/* 가짜 티맵 — 규칙: MODE.truck(화물 칸 있음) · MODE.car(없음) 각각 'ok' | 400 | 500 */
const MODE = { truck: 400, car: 'ok' }; const SENT = [];
globalThis.fetch = async (url, opt) => {
  const raw = String(opt.body); const q = JSON.parse(raw); SENT.push({ url: String(url), raw, q });
  const m = q.truckType ? MODE.truck : MODE.car;
  if (m !== 'ok') { const t = JSON.stringify({ error: { id: String(m), category: 'tmap', code: m === 400 ? '1100' : '1005', message: m === 400 ? '요청 데이터 오류입니다. (지정된 데이터 양식이 틀립니다.)' : '시스템 오류' } }); return { ok: false, status: m, text: async () => t, json: async () => JSON.parse(t) }; }
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [126.6, 37.4] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: '' } }];
  (q.viaPoints || []).forEach((v, i) => F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [Number(v.viaX), Number(v.viaY)] }, properties: { index: String(i + 1), viaPointId: String(i + 1), pointType: 'B' + (i + 1), arriveTime: '' } }));
  const j = { type: 'FeatureCollection', properties: { totalDistance: '1000', totalTime: '300' }, features: F }; const t = JSON.stringify(j);
  return { ok: true, status: 200, text: async () => t, json: async () => j };
};
const LOG = []; const _ce = console.error, _cl = console.log, _cw = console.warn;
const grab = (k) => function () { LOG.push(k + ' ' + Array.prototype.map.call(arguments, (x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); };
const mkCall = (RC) => async (body) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {}; r.send = (x) => { r.body = x; return r; };
  console.error = grab('E'); console.log = grab('L'); console.warn = grab('W');
  try { await RC({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '9.8.7.' + (SENT.length % 200) }, body }, r); } finally { console.error = _ce; console.log = _cl; console.warn = _cw; }
  return r; };
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91u-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive f21f8cc api lib | tar -x -C "' + OLDR + '"');
const TR = await import(pathToFileURL(COS_ROOT + '/lib/tmap-route.js').href);
/* ★ 92-A: 「화물 5xx → 다시 셈 0」 은 91-U(v414) 판의 약속이었다 → 그 줄만 624ed6a 판 lib 로 잰다(지금은 5xx 도 다시 셈 — live92a) */
const OLD414 = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c91u414-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive 624ed6a api lib | tar -x -C "' + OLD414 + '"');
const TR414 = await import(pathToFileURL(OLD414 + '/lib/tmap-route.js').href);
/* ★ 92-C: 화물 거절 뒤 사다리(꼴 1·2)가 생겨 부름 수가 늘었다 → ①② (91-U 약속: 화물 거절 → 승용 한 번 · 부름 2)는 624ed6a 판 lib·api 로 잰다 · ③④ 는 지금 판 */
const call414 = mkCall((await import(pathToFileURL(OLD414 + '/api/rc-quick.js').href)).default);
const call = mkCall((await import(pathToFileURL(COS_ROOT + '/api/rc-quick.js').href)).default);
const call0 = mkCall((await import(pathToFileURL(OLDR + '/api/rc-quick.js').href)).default);
/* 운영 06:20 거절과 같은 꼴(경유 2 · sequential · t1) */
const Q = { sx: 126.678401915338, sy: 37.4205390860174, sname: '지금 위치', ex: 126.647760738992, ey: 37.3673025200552, ename: '스마트상사',
  vias: [{ name: '(주) 트라고', lat: 37.3666557816038, lon: 126.64843206299 }, { name: '쿠팡 인천센터', lat: 37.4396186745083, lon: 126.61695212921977 }] };
const T1 = { k: 't1', w: 174, h: 197, load: 1000, total: 2885, len: 518 };

console.log('════ ⓪ 재현 — f21f8cc 서버 · t1 sequential');
{
  MODE.truck = 400; MODE.car = 'ok'; SENT.length = 0;
  const r = await call0(Object.assign({ action: 'sequential', veh: T1 }, Q));
  ck('★ 옛 판 — 화물 1100 → ok:false · 다시 셈 0(부름 1)', r.body.ok + ' ' + SENT.length, 'false 1');
}

console.log('\n════ ① 한 벌 tmapRouteFetchSafe');
{
  const st = TR.tmapStartTime(Date.now());
  const run = async (veh, mt, mc, M) => { MODE.truck = mt; MODE.car = mc; SENT.length = 0; const x = await (M || TR414).tmapRouteFetchSafe(KEY, true, Object.assign({ veh }, Q), st); return { x, n: SENT.length, last: SENT[SENT.length - 1] && SENT[SENT.length - 1].q }; };
  let a = await run(T1, 400, 'ok');
  ck('★ 화물 4xx → 승용 한 번 다시 · 부름 2 · 둘째 = searchOption 0·carType 1·화물 칸 0 · fellBack', [a.n, a.last.searchOption, a.last.carType, 'truckType' in a.last, a.x.fellBack, a.x.r.ok, a.x.first.r.status].join(' '), '2 0 1 false true true 400');
  for (const k of ['t25', 't5']) { a = await run({ k }, 400, 'ok'); ck('  ' + k + ' 도 같은 길(부름 2 · fellBack)', a.n + ' ' + a.x.fellBack, '2 true'); }
  a = await run(T1, 'ok', 'ok'); ck('  화물 성공 → 부름 1 · fellBack 0', a.n + ' ' + a.x.fellBack, '1 false');
  a = await run({ k: 'car' }, 'ok', 400); ck('  승용 거절 → 다시 셈 0(부름 1)', a.n + ' ' + a.x.fellBack + ' ' + a.x.r.status, '1 false 400');
  a = await run(T1, 500, 'ok', TR414); ck('  화물 5xx(시스템 오류) → 다시 셈 0 (v414 판)',a.n + ' ' + a.x.fellBack, '1 false');
  a = await run(T1, 400, 400); ck('  다시 셈도 거절 → 2번에서 끝(fellBack · 결과 거절)', a.n + ' ' + a.x.fellBack + ' ' + a.x.r.status, '2 true 400');
  a = await run(null, 400, 'ok'); ck('  veh 없음(로드잡) → 화물 아님 · 부름 1', a.n + ' ' + a.x.fellBack, '1 false');
}

console.log('\n════ ② rc-quick');
{
  MODE.truck = 400; MODE.car = 'ok'; SENT.length = 0; LOG.length = 0;
  let r = await call414(Object.assign({ action: 'sequential', veh: T1 }, Q));
  const rl = LOG.find((l) => l.indexOf('[TMAP_REJECT] ') >= 0); const x = rl ? JSON.parse(rl.slice(rl.indexOf('[TMAP_REJECT] ') + 14)) : null;
  ck('★ t1 → 승용으로 다시 셈 성공 · 응답 ok + vehFallback car · 부름 2', r.body.ok + ' ' + r.body.vehFallback + ' ' + SENT.length, 'true car 2');
  ck('★ [TMAP_REJECT] — 첫 거절(화물 칸 · 1100 · 400) · retried car · retryOk', x && [x.veh.k, x.sent.searchOption, x.sent.truckType, x.code, x.status, x.retried, x.retryOk].join(' '), 't1 17 1 1100 400 car true');
  ck('  키 값 기록 0', LOG.some((l) => l.indexOf(KEY) >= 0 || l.indexOf('SECRETVALUE') >= 0), false);
  MODE.truck = 400; MODE.car = 400; SENT.length = 0; LOG.length = 0;
  r = await call414(Object.assign({ action: 'optimize', veh: T1 }, Q));
  const rl2 = LOG.filter((l) => l.indexOf('[TMAP_REJECT] ') >= 0);
  ck('  optimize · 둘 다 거절 → ok:false(종전 꼴) · 기록 둘(첫 거절 + 마지막)', r.body.ok + ' ' + r.body.message + ' ' + rl2.length, 'false T맵 오류 (400) 400 2');
  MODE.truck = 'ok'; MODE.car = 'ok'; SENT.length = 0;
  r = await call414(Object.assign({ action: 'sequential', veh: T1 }, Q));
  ck('  화물 성공 → vehFallback 칸 0 · 부름 1', ('vehFallback' in r.body) + ' ' + SENT.length, 'false 1');
}

console.log('\n════ ③ 로드잡(veh 없음) — 바이트 그대로');
{
  MODE.truck = 400; MODE.car = 'ok';
  SENT.length = 0; const r1 = await call(Object.assign({ action: 'optimize' }, Q)); const b1 = SENT.map((x) => x.raw.replace(/"startTime":"\d+"/, '')).join('|'), n1 = SENT.length;
  SENT.length = 0; const r0 = await call0(Object.assign({ action: 'optimize' }, Q)); const b0 = SENT.map((x) => x.raw.replace(/"startTime":"\d+"/, '')).join('|');
  ck('★ 티맵 본문 = f21f8cc 판(startTime 칸 빼고 바이트) · 부름 1', (b1 === b0) + ' ' + n1, 'true 1');
  ck('  응답 바이트 같음', JSON.stringify(r1.body) === JSON.stringify(r0.body), true);
}

console.log('\n════ ④ 위치 서버 다시 받기');
{
  const LR = LF(fs.readFileSync(COS_ROOT + '/lib/live-reroute.js', 'utf8'));
  ck('★ live-reroute 가 같은 한 벌(tmapRouteFetchSafe) · 옛 직접 부름 0 · 다시 셈 기록 한 줄', /await tmapRouteFetchSafe\(key, true,/.test(LR) && !/await tmapRouteFetch\(/.test(LR) && /\[REROUTE_VEH_FALLBACK\]/.test(LR), true);
  const RQ = LF(fs.readFileSync(COS_ROOT + '/api/rc-quick.js', 'utf8'));
  ck('  rc-quick 도 한 벌 · 옛 직접 부름 0', /await tmapRouteFetchSafe\(TMAP, seq,/.test(RQ) && !/await tmapRouteFetch\(/.test(RQ), true);
}
fs.rmSync(OLDR, { recursive: true, force: true }); fs.rmSync(OLD414, { recursive: true, force: true });
console.log('────────────────────────────────────────');
console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
