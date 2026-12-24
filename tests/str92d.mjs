/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드92-D — 화물 truck 여섯 칸 문자열 고정 · 92-C 사다리 걷어 냄 (스텁 · 실제 티맵 0)
   가짜 티맵 = 운영 12-24 기록대로: 화물 칸이 숫자면 400/1100 · 문자열이면 200
   ⓪ 대조 89b9948 — 화물 숫자 → 거절 → 승용(부름 2 · vehFallback car)
   ① 화물 셋 본문 = 여섯 칸 문자열 · so "17" · carType 표 그대로 · 칸 차례 = 89b9948
   ② 처음에 됨 → 부름 1 · vehFallback 0 / 문자열도 거절 → 승용 1번(부름 2 · [TMAP_REJECT])
   ③ 승용·승합·veh 없음 = 89b9948 본문·응답 바이트 · 부름 1
   ④ 위치 서버 다시 받기(live-reroute)도 같은 한 벌 → 같은 본문
   ⑤ 92-C 임시분 남은 글자 0(lib·api) */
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
const KEY = 'test-key-92d-SECRETVALUE';
process.env.RC_TMAP_KEY = KEY; process.env.TMAP_KEY = KEY;
const MODE = { strOk: true, car: 'ok' }; const SENT = [];
const errBody = (m) => JSON.stringify({ error: { id: String(m), category: 'tmap', code: m === 400 ? '1100' : '1005', message: m === 400 ? '요청 데이터 오류입니다. (지정된 데이터 양식이 틀립니다.)' : '시스템오류 입니다.' } });
globalThis.fetch = async (url, opt) => {
  const raw = String(opt.body); const q = JSON.parse(raw); SENT.push({ url: String(url), raw, q });
  let m;
  if ('truckType' in q) m = (typeof q.truckWidth === 'number' || typeof q.truckType === 'number') ? 400 : (MODE.strOk ? 'ok' : 500);
  else m = MODE.car;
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
  try { await RC({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '9.8.4.' + (SENT.length % 200) }, body }, r); } finally { console.error = _ce; console.log = _cl; console.warn = _cw; }
  return r; };
const OLDR = fs.mkdtempSync(os.tmpdir().replace(/\\/g, '/') + '/c92d-').replace(/\\/g, '/');
cp.execSync('git -C ' + COS_ROOT + ' archive 89b9948 api lib | tar -x -C "' + OLDR + '"');
const TR = await import(pathToFileURL(COS_ROOT + '/lib/tmap-route.js').href);
const RV = await import(pathToFileURL(COS_ROOT + '/lib/route-veh.js').href);
const RV0 = await import(pathToFileURL(OLDR + '/lib/route-veh.js').href);
const call = mkCall((await import(pathToFileURL(COS_ROOT + '/api/rc-quick.js').href)).default);
const call0 = mkCall((await import(pathToFileURL(OLDR + '/api/rc-quick.js').href)).default);
const Q = { sx: 126.6788865, sy: 37.4204971, sname: '지금 위치', ex: 126.61695212921977, ey: 37.4396186745083, ename: '쿠팡 인천센터',
  vias: [{ name: '(주) 트라고', lat: 37.3666557816038, lon: 126.64843206299 }, { name: '컬리 평택센터', lat: 37.0516949264385, lon: 126.933986410377 },
    { name: '컬리 김포물류센터', lat: 37.5902992394306, lon: 126.790908857807 }, { name: '새마유통', lat: 37.4205390860174, lon: 126.678401915338 },
    { name: '스마트상사', lat: 37.3673025200552, lon: 126.647760738992 }] };
const T1 = { k: 't1', w: 174, h: 197, load: 1000, total: 2885, len: 518 };
const set = (o) => { Object.assign(MODE, { strOk: true, car: 'ok' }, o || {}); SENT.length = 0; LOG.length = 0; };

console.log('════ ⓪ 대조 89b9948');
{
  set(); const r = await call0(Object.assign({ action: 'sequential', veh: T1 }, Q));
  ck('★ 옛 판 — 화물 숫자 → 400 → 승용(부름 2 · vehFallback car)', [SENT.length, r.body.ok, r.body.vehFallback].join(' '), '2 true car');
}

console.log('\n════ ① 화물 셋 본문');
for (const k of ['t1', 't25', 't5']) {
  const b = RV.vehBody({ k }), b0 = RV0.vehBody({ k });
  const six = ['truckType', 'truckWidth', 'truckHeight', 'truckWeight', 'truckTotalWeight', 'truckLength'];
  ck('★ ' + k + ' — 여섯 칸 문자열 · 값 = 옛 숫자', six.every((f) => typeof b[f] === 'string' && b[f] === String(b0[f])), true);
  ck('  ' + k + ' — so "17" · carType 그대로 · 칸 차례 = 89b9948', [b.searchOption, b.carType === b0.carType, Object.keys(b).join(',') === Object.keys(b0).join(',')].join(' '), '17 true true');
}
{
  const b = RV.vehBody(T1);
  ck('  t1 고친 값(174·197·1000·2885·518)도 문자열', [b.truckType, b.truckWidth, b.truckHeight, b.truckWeight, b.truckTotalWeight, b.truckLength].map((v) => typeof v + ':' + v).join(' '), 'string:1 string:174 string:197 string:1000 string:2885 string:518');
}

console.log('\n════ ② rc-quick');
{
  set(); let r = await call(Object.assign({ action: 'sequential', veh: T1 }, Q));
  ck('★ 문자열 → 처음에 됨 · 부름 1 · vehFallback 0 · [TMAP_REJECT] 0', [SENT.length, r.body.ok, 'vehFallback' in r.body, LOG.filter((l) => l.indexOf('[TMAP_REJECT]') >= 0).length].join(' '), '1 true false 0');
  ck('  보낸 본문 화물 칸 문자열 · so 17', [typeof SENT[0].q.truckWidth, SENT[0].q.searchOption].join(' '), 'string 17');
  set(); r = await call(Object.assign({ action: 'optimize', veh: { k: 't5' } }, Q));
  ck('  optimize · t5 도 부름 1', [SENT.length, r.body.ok, SENT[0].url.indexOf('routeOptimization') >= 0].join(' '), '1 true true');
  set({ strOk: false }); r = await call(Object.assign({ action: 'sequential', veh: T1 }, Q));
  ck('★ 문자열도 거절(500) → 승용 1번 · 부름 2 · vehFallback car · [TMAP_REJECT] retried car', [SENT.length, r.body.ok, r.body.vehFallback, /"retried":"car"/.test(LOG.join('|'))].join(' '), '2 true car true');
  ck('  기록에 키 0', LOG.some((l) => l.indexOf(KEY) >= 0 || l.indexOf('SECRETVALUE') >= 0), false);
}

console.log('\n════ ③ 승용·승합·veh 없음 — 바이트 그대로');
for (const [lab, veh] of [['승용', { k: 'car' }], ['승합', { k: 'van' }], ['veh 없음(로드잡)', undefined]]) {
  for (const cm of ['ok', 500]) {
    set({ car: cm }); const body = Object.assign({ action: 'sequential' }, Q); if (veh) body.veh = veh;
    const r1 = await call(body); const b1 = SENT.map((s) => s.raw.replace(/"startTime":"\d+"/, '')).join('|'), n1 = SENT.length;
    set({ car: cm }); const r0 = await call0(body); const b0 = SENT.map((s) => s.raw.replace(/"startTime":"\d+"/, '')).join('|');
    ck('  ' + lab + ' · T맵 ' + cm + ' — 부름 1 · 본문·응답 = 89b9948', [n1, b1 === b0, JSON.stringify(r1.body) === JSON.stringify(r0.body)].join(' '), '1 true true');
  }
}

console.log('\n════ ④ 위치 서버 다시 받기');
{
  const LR = LF(fs.readFileSync(COS_ROOT + '/lib/live-reroute.js', 'utf8'));
  ck('★ live-reroute 는 같은 한 벌(tmapRouteFetchSafe) → 같은 vehBody 본문', /await tmapRouteFetchSafe\(key, true,/.test(LR) && /from '\.\/tmap-route\.js'/.test(LR), true);
  set(); const st = TR.tmapStartTime(Date.now());
  const x = await TR.tmapRouteFetchSafe(KEY, true, Object.assign({ veh: T1 }, Q), st);
  ck('  그 함수로 화물 — 부름 1 · fellBack false · 본문 문자열', [SENT.length, x.fellBack, typeof SENT[0].q.truckLength].join(' '), '1 false string');
}

console.log('\n════ ⑤ 92-C 임시분 남은 글자');
{
  const files = ['lib/tmap-route.js', 'lib/route-veh.js', 'lib/live-reroute.js', 'api/rc-quick.js', 'api/live.js'];
  const words = [/TRUCK_LADDER/, /LADDER_BUDGET_MS/, /vehForm/, /q\.form/, /TMAP_TRUCK_TRY/, /\btries:/, /\bused:/];
  const hits = [];
  files.forEach((f) => { const s = LF(fs.readFileSync(COS_ROOT + '/' + f, 'utf8')); words.forEach((w) => { if (w.test(s)) hits.push(f + ':' + w.source); }); });
  ck('★ 남은 글자 0', hits.join(' '), '');
  const TS = LF(fs.readFileSync(COS_ROOT + '/lib/tmap-route.js', 'utf8')), T0 = LF(fs.readFileSync(OLDR + '/lib/tmap-route.js', 'utf8'));
  ck('  lib/tmap-route.js = 89b9948 판(92-A 꼴) 바이트 같음', TS === T0, true);
}
fs.rmSync(OLDR, { recursive: true, force: true });
console.log('────────────────────────────────────────');
console.log(fail ? '  ✘ ' + pass + '/' + (pass + fail) + ' 실패 ' + fail : '  ✔ ' + pass + '/' + pass + ' 전부 통과');
process.exit(fail ? 1 : 0);
