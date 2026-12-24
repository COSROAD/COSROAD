/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드92-C — 화물 셈 거절 까닭 가리기 「꼴 사다리」(임시) (스텁 · 실제 티맵 0)
   가짜 티맵이 본문 꼴로 답을 정한다: f0 = so 17 · truck 숫자(지금) · f1 = so 17 · truck 문자열 · f2 = so 0 · truck 문자열 · car = 화물 칸 없음
   ⓪ 재현 — 89b9948 lib: 화물 거절 → 바로 승용(부름 2 · 사다리 0)
   ① 차례 0 거절 → 1 됨 / 0·1 거절 → 2 됨 / 모두 거절 → 승용 / 승용도 거절 / 처음 됨 — 부름 수 · 본문 꼴 · used · fellBack
   ② rc-quick — 사다리로 되면 vehFallback 0(「승용 기준 셈」 안 붙음) · 승용으로 가면 vehFallback car + [TMAP_REJECT] · [TMAP_TRUCK_TRY] 한 줄 꼴 · 키·이름·좌표 0
   ③ 승용·승합·veh 없음 — 부름 수 1 · 본문 바이트 = 89b9948 판
   ④ 망 오류 — 첫 요청 던짐 = 그대로 던짐(다시 0) · 사다리 중 던짐 = 기록하고 다음 차례
   ⑤ 시간 — 첫 요청부터 9초 넘으면 남은 화물 꼴 건너뛰고 승용(skip:'time')
   ⑥ 위치 서버(live-reroute)도 같은 한 벌 · 기록 줄은 tmap-route 안 한 자리 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { registerHooks } from 'module';
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 150) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
globalThis.__FB = { db: null, auth: null };
const STUB = {
  'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
  'firebase-admin/auth': 'export const getAuth=()=>globalThis.__FB.auth;',
  'firebase-admin/firestore': 'export const getFirestore=()=>globalThis.__FB.db; export const FieldValue={};'
};
registerHooks({ resolve(spec, ctx, next) { if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true }; return next(spec, ctx); } });
const KEY = 'test-key-92c-SECRETVALUE';
process.env.RC_TMAP_KEY = KEY; process.env.TMAP_KEY = KEY;
/* 꼴 가리기 */
const formOf = (q) => {
  if (!('truckType' in q)) return 'car';
  const str = typeof q.truckWidth === 'string' && typeof q.truckType === 'string';
  if (q.searchOption === '17' && !str) return 'f0';
  if (q.searchOption === '17' && str) return 'f1';
  if (q.searchOption === '0' && str) return 'f2';
  return 'other';
};
const MODE = { f0: 500, f1: 'ok', f2: 'ok', car: 'ok', other: 400, throwAt: null, stepMs: 0 }; const SENT = [];
let VCLOCK = 0; const _now = Date.now; Date.now = () => _now() + VCLOCK;
const errBody = (m) => JSON.stringify({ error: { id: String(m), category: 'tmap', code: m === 400 ? '1100' : '1005', message: m === 400 ? '요청 데이터 오류입니다. (지정된 데이터 양식이 틀립니다.)' : '시스템오류 입니다.' } });
globalThis.fetch = async (url, opt) => {
  const raw = String(opt.body); const q = JSON.parse(raw); const f = formOf(q); SENT.push({ url: String(url), raw, q, f });
  VCLOCK += MODE.stepMs;
  if (MODE.throwAt === f) throw new Error('fetch failed');
  const m = MODE[f];
  if (m !== 'ok') { const t = errBody(m); return { ok: false, status: m, text: async () => t, json: async () => JSON.parse(t) }; }
  const F = [{ type: 'Feature', geometry: { type: 'Point', coordinates: [126.6, 37.4] }, properties: { index: '0', viaPointId: '', pointType: 'S', arriveTime: '' } }];
  (q.viaPoints || []).forEach((v, i) => F.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [Number(v.viaX), Number(v.viaY)] }, properties: { index: String(i + 1), viaPointId: String(i + 1), pointType: 'B' + (i + 1), arriveTime: '' } }));
  const j = { type: 'FeatureCollection', properties: { totalDistance: '1000', totalTime: '300' }, features: F }; const t = JSON.stringify(j);
  return { ok: true, status: 200, text: async () => t, json: async () => j };
};
const LOG = []; const _ce = console.error, _cl = console.log, _cw = console.warn;
const grab = (k) => function () { LOG.push(k + ' ' + Array.prototype.map.call(arguments, (x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')); };
const quiet = async (fn) => { console.error = grab('E'); console.log = grab('L'); console.warn = grab('W'); try { return await fn(); } finally { console.error = _ce; console.log = _cl; console.warn = _cw; } };
const mkCall = (RC) => async (body) => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (x) => { r.body = x; return r; }; r.end = () => r; r.setHeader = () => {}; r.send = (x) => { r.body = x; return r; };
  await quiet(() => RC({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '9.8.5.' + (SENT.length % 200) }, body }, r)); return r; };
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c92c-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive 89b9948 api lib | tar -x -C "' + OLDR + '"');
/* ★ 92-D: 사다리를 걷어 냈다 → 이 묶음(92-C 약속)은 ffe1d59 판 lib·api 로 잰다 */
const C92 = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c92cK-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive ffe1d59 api lib vercel.json | tar -x -C "' + C92 + '"');
const TR = await import(pathToFileURL(C92 + '/lib/tmap-route.js').href);
const TR0 = await import(pathToFileURL(OLDR + '/lib/tmap-route.js').href);
const call = mkCall((await import(pathToFileURL(C92 + '/api/rc-quick.js').href)).default);
const call0 = mkCall((await import(pathToFileURL(OLDR + '/api/rc-quick.js').href)).default);
const Q = { sx: 126.6788865, sy: 37.4204971, sname: '지금 위치', ex: 126.61695212921977, ey: 37.4396186745083, ename: '쿠팡 인천센터',
  vias: [{ name: '(주) 트라고', lat: 37.3666557816038, lon: 126.64843206299 }, { name: '컬리 평택센터', lat: 37.0516949264385, lon: 126.933986410377 },
    { name: '컬리 김포물류센터', lat: 37.5902992394306, lon: 126.790908857807 }, { name: '새마유통', lat: 37.4205390860174, lon: 126.678401915338 },
    { name: '스마트상사', lat: 37.3673025200552, lon: 126.647760738992 }] };
const T1 = { k: 't1', w: 174, h: 197, load: 1000, total: 2885, len: 518 };
const st = TR.tmapStartTime(Date.now());
const set = (o) => { Object.assign(MODE, { f0: 500, f1: 'ok', f2: 'ok', car: 'ok', other: 400, throwAt: null, stepMs: 0 }, o); SENT.length = 0; LOG.length = 0; VCLOCK = 0; };
const run = async (M, veh, o) => { set(o); let x = null, thrown = ''; await quiet(async () => { try { x = await M.tmapRouteFetchSafe(KEY, true, Object.assign({ veh }, Q), st); } catch (e) { thrown = String(e && e.message); } });
  return { x, n: SENT.length, forms: SENT.map((s) => s.f).join(','), thrown, log: LOG.find((l) => l.indexOf('[TMAP_TRUCK_TRY]') >= 0) || '' }; };

console.log('════ ⓪ 재현 — 89b9948 lib');
{
  const a = await run(TR0, T1, {});
  ck('★ 옛 판 — f0 거절 → 바로 승용(부름 2 · 사다리 0)', [a.n, a.forms, a.x.fellBack].join(' '), '2 f0,car true');
}

console.log('\n════ ① 사다리');
{
  let a = await run(TR, T1, { f0: 500, f1: 'ok' });
  ck('★ 0 거절(500) → 1 됨 · 부름 2 · used 1 · fellBack false', [a.n, a.forms, a.x.used, a.x.fellBack, a.x.r.ok].join(' '), '2 f0,f1 1 false true');
  const b1 = SENT[1].q;
  ck('  꼴 1 본문 — so "17" · carType "1" · truck 여섯 칸 문자열 · 값 같음', [b1.searchOption, b1.carType, b1.truckType, b1.truckWidth, b1.truckHeight, b1.truckWeight, b1.truckTotalWeight, b1.truckLength].map((v) => typeof v + ':' + v).join(' '),
    'string:17 string:1 string:1 string:174 string:197 string:1000 string:2885 string:518');
  ck('  꼴 1 본문 칸 차례 = 꼴 0 과 같음(값만 다름)', Object.keys(SENT[1].q).join(',') === Object.keys(SENT[0].q).join(','), true);
  ck('  기록 한 줄 꼴', a.log.replace(/ms=\d+/, 'ms=N'), 'L [TMAP_TRUCK_TRY] veh=t1 nVias=5 product=routeSequential30 tries=[{"n":0,"st":500,"code":"1005"},{"n":1,"st":200,"code":""}] used=1 ms=N');
  a = await run(TR, T1, { f0: 400, f1: 400, f2: 'ok' });
  ck('★ 0·1 거절(400) → 2 됨 · 부름 3 · used 2', [a.n, a.forms, a.x.used, a.x.fellBack].join(' '), '3 f0,f1,f2 2 false');
  ck('  꼴 2 본문 — so "0" · truck 문자열', [SENT[2].q.searchOption, typeof SENT[2].q.truckLength, SENT[2].q.truckLength].join(' '), '0 string 518');
  a = await run(TR, T1, { f0: 500, f1: 500, f2: 400, car: 'ok' });
  ck('★ 모두 거절 → 승용 · 부름 4 · used car · fellBack true', [a.n, a.forms, a.x.used, a.x.fellBack].join(' '), '4 f0,f1,f2,car car true');
  ck('  기록 tries 넷 + used "car"', a.log.replace(/ms=\d+/, 'ms=N'), 'L [TMAP_TRUCK_TRY] veh=t1 nVias=5 product=routeSequential30 tries=[{"n":0,"st":500,"code":"1005"},{"n":1,"st":500,"code":"1005"},{"n":2,"st":400,"code":"1100"},{"n":"car","st":200,"code":""}] used="car" ms=N');
  a = await run(TR, T1, { f0: 500, f1: 500, f2: 500, car: 500 });
  ck('  승용도 거절 → 부름 4 · 결과 500', [a.n, a.x.used, a.x.r.status].join(' '), '4 car 500');
  a = await run(TR, T1, { f0: 'ok' });
  ck('★ 처음 됨 → 부름 1 · 기록 0', [a.n, String(a.x.used), a.log === ''].join(' '), '1 null true');
  for (const k of ['t25', 't5']) { a = await run(TR, { k }, { f0: 500, f1: 'ok' }); ck('  ' + k + ' 도 같은 사다리(부름 2 · used 1)', a.n + ' ' + a.x.used, '2 1'); }
}

console.log('\n════ ② rc-quick');
{
  set({ f0: 500, f1: 'ok' }); let r = await call(Object.assign({ action: 'sequential', veh: T1 }, Q));
  ck('★ 사다리로 됨 → ok · vehFallback 칸 0(「승용 기준 셈」 안 붙음) · [TMAP_REJECT] 0', [r.body.ok, 'vehFallback' in r.body, LOG.filter((l) => l.indexOf('[TMAP_REJECT]') >= 0).length].join(' '), 'true false 0');
  ck('  [TMAP_TRUCK_TRY] 한 줄', LOG.filter((l) => l.indexOf('[TMAP_TRUCK_TRY]') >= 0).length, 1);
  set({ f0: 500, f1: 500, f2: 500, car: 'ok' }); r = await call(Object.assign({ action: 'optimize', veh: T1 }, Q));
  const rj = LOG.find((l) => l.indexOf('[TMAP_REJECT] ') >= 0); const x = rj ? JSON.parse(rj.slice(rj.indexOf('[TMAP_REJECT] ') + 14)) : null;
  ck('★ 승용으로 감 → vehFallback car · [TMAP_REJECT] 첫 거절(f0 칸 · retried car)', [r.body.ok, r.body.vehFallback, x && x.sent.searchOption, x && typeof x.sent.truckWidth, x && x.retried, x && x.retryOk].join(' '), 'true car 17 number car true');
  ck('  기록에 키·이름·좌표 0', LOG.some((l) => l.indexOf('[TMAP_TRUCK_TRY]') >= 0 && (/SECRETVALUE|트라고|쿠팡|126\.|37\./.test(l))), false);
  ck('  어느 기록에도 키 0', LOG.some((l) => l.indexOf(KEY) >= 0 || l.indexOf('SECRETVALUE') >= 0), false);
}

console.log('\n════ ③ 승용·승합·veh 없음 — 바이트 그대로');
for (const [lab, veh] of [['승용', { k: 'car' }], ['승합', { k: 'van' }], ['veh 없음(로드잡)', undefined]]) {
  for (const cm of [500, 400, 'ok']) {
    set({ car: cm }); const body = Object.assign({ action: 'sequential' }, Q); if (veh) body.veh = veh;
    const r1 = await call(body); const b1 = SENT.map((s) => s.raw.replace(/"startTime":"\d+"/, '')).join('|'), n1 = SENT.length;
    set({ car: cm }); const r0 = await call0(body); const b0 = SENT.map((s) => s.raw.replace(/"startTime":"\d+"/, '')).join('|');
    ck('  ' + lab + ' · T맵 ' + cm + ' — 부름 1 · 본문·응답 바이트 = 89b9948', [n1, b1 === b0, JSON.stringify(r1.body) === JSON.stringify(r0.body)].join(' '), '1 true true');
  }
}

console.log('\n════ ④ 망 오류');
{
  let a = await run(TR, T1, { throwAt: 'f0' });
  ck('★ 첫 요청 던짐 → 그대로 던짐 · 부름 1', [a.n, a.x === null, a.thrown].join(' '), '1 true fetch failed');
  a = await run(TR, T1, { f0: 500, throwAt: 'f1', f2: 'ok' });
  ck('  사다리 중 던짐(꼴 1) → 기록 net · 다음 꼴 2 됨', [a.n, a.forms, a.x.used, /"n":1,"st":0,"code":"net"/.test(a.log)].join(' '), '3 f0,f1,f2 2 true');
}

console.log('\n════ ⑤ 시간 상한(9초)');
{
  const a = await run(TR, T1, { f0: 500, f1: 500, f2: 'ok', stepMs: 5000 });
  ck('★ 꼴 1 뒤 10초 → 꼴 2 건너뜀 → 승용(부름 3)', [a.n, a.forms, a.x.used, /"n":2,"skip":"time"/.test(a.log)].join(' '), '3 f0,f1,car car true');
  ck('  상수 — 9초 · 꼴 둘(1·2) · 함수 상한 15초 안', [TR.LADDER_BUDGET_MS, TR.TRUCK_LADDER.map((f) => f.n).join(''), JSON.parse(fs.readFileSync(C92 + '/vercel.json', 'utf8')).functions['api/*.js'].maxDuration].join(' '), '9000 12 15');
}

console.log('\n════ ⑥ 위치 서버 · 한 자리');
{
  const LR = LF(fs.readFileSync(C92 + '/lib/live-reroute.js', 'utf8'));
  const TS = LF(fs.readFileSync(C92 + '/lib/tmap-route.js', 'utf8'));
  const RQ = LF(fs.readFileSync(C92 + '/api/rc-quick.js', 'utf8'));
  ck('★ live-reroute 가 같은 한 벌(tmapRouteFetchSafe) → 같은 기록 줄', /await tmapRouteFetchSafe\(key, true,/.test(LR), true);
  ck('  [TMAP_TRUCK_TRY] 는 tmap-route 한 자리 · rc-quick·live-reroute 0', [TS.split("console.log('[TMAP_TRUCK_TRY]").length - 1, RQ.indexOf('TMAP_TRUCK_TRY') < 0, LR.indexOf('TMAP_TRUCK_TRY') < 0].join(' '), '1 true true');
  ck('  임시 표시 주석(걷어 낼 것)', /92-C 가리기\(임시/.test(TS) && /걷어 낸다/.test(TS), true);
}
Date.now = _now;
fs.rmSync(OLDR, { recursive: true, force: true }); fs.rmSync(C92, { recursive: true, force: true });
console.log('────────────────────────────────────────');
console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
