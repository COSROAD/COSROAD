/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
import { fileURLToPath as _cosF, pathToFileURL } from 'url';
import { dirname as _cosD, resolve as _cosR } from 'path';
const COS_ROOT = _cosR(_cosD(_cosF(import.meta.url)), '..').replace(/\\/g, '/');
/* 코스로드90-I(v371) — 경유지 순서 직접 정하기 (스텁 · 진짜 T맵 0 · 실서버 0)
   ① 서버 rc-quick `sequential` — routeSequential30/100/200 주소 · 요청 칸 = 최적화와 같은 꼴 · 보낸 차례 그대로 ·
      응답(공식 문서 꼴) → stops·endSec · 200곳 넘으면 400 · `optimize` 응답은 81117da 판과 바이트 같음(같은 가짜 응답)
   ② 차량 기록 한 벌 — routeOrder 가 쪼개기·합치기·차이표·얹기·「없는 칸만」을 지난다 · 없으면 옛 문서 꼴 그대로(칸 0)
   ③ 차례 셈 — 정한 차례 · 빠진 곳 건너뜀 · 새 곳 끝에 · 저장 때 빠진/완료 자리는 그대로
   ④ 소스 약속 — 규칙 0줄 · 새 env 0 · api 함수 수 그대로 · 버전 */
import fs from 'fs';
import os from 'os';
import cp from 'child_process';
import { join } from 'path';
import { registerHooks } from 'module';

let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 70) + (ok ? '' : '   (기대 ' + want + ')')); };
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const U = (p) => pathToFileURL(COS_ROOT + '/' + p).href;
const { thisRef } = await import(U('tests/thisref.js')).then((m) => m.default || m);
const THIS_REF = thisRef(371);
const gshow = (ref, f) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + f, { maxBuffer: 1 << 26 }).toString());
const APP = THIS_REF ? gshow(THIS_REF, 'index.html') : LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));

/* 가짜 firebase-admin — 횟수 세기는 Firestore 가 없으면 통과(fail-open) */
registerHooks({ resolve(spec, ctx, next) {
  const STUB = { 'firebase-admin/app': 'export const initializeApp=()=>{}; export const getApps=()=>[1]; export const cert=(x)=>x;',
                 'firebase-admin/firestore': 'export const getFirestore=()=>{ throw new Error("no fs in test"); }; export const FieldValue={};' };
  if (STUB[spec]) return { url: 'data:text/javascript,' + encodeURIComponent(STUB[spec]), shortCircuit: true };
  return next(spec, ctx);
} });
process.env.FIREBASE_SERVICE_ACCOUNT = '{"project_id":"x"}';
process.env.RC_TMAP_KEY = 'x';
const NOW = Date.UTC(2026, 11, 9, 1, 0, 0); Date.now = () => NOW;

async function call(h, body) {
  const r = { code: 0, body: null, headers: {} };
  r.setHeader = (k, v) => { r.headers[k] = v; }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.end = () => r;
  await h({ method: 'POST', headers: { origin: 'https://cosroad.com', 'x-forwarded-for': '1.2.3.4' }, socket: { remoteAddress: '1.2.3.4' }, body }, r);
  return r;
}

console.log('════ ① 서버 rc-quick sequential');
const TMP = fs.mkdtempSync(join(os.tmpdir(), 'r90i-'));
const NEW_RQ = (await import(U('api/rc-quick.js') + '?v=90i')).default;
const OLD_SRC = gshow('81117da', 'api/rc-quick.js').replace("from '../lib/rate-limit.js'", "from '" + U('lib/rate-limit.js') + "'");
fs.writeFileSync(join(TMP, 'rq_old.mjs'), OLD_SRC);
const OLD_RQ = (await import(pathToFileURL(join(TMP, 'rq_old.mjs')).href)).default;
{
  const k = new Date(NOW + 9 * 3600 * 1000); const p2 = (n) => (n < 10 ? '0' : '') + n;
  const st = '' + k.getUTCFullYear() + p2(k.getUTCMonth() + 1) + p2(k.getUTCDate()) + p2(k.getUTCHours()) + p2(k.getUTCMinutes());
  const t0 = Date.UTC(+st.slice(0, 4), +st.slice(4, 6) - 1, +st.slice(6, 8), +st.slice(8, 10), +st.slice(10, 12), 0);
  const at = (sec) => { const d = new Date(t0 + sec * 1000); return '' + d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + p2(d.getUTCSeconds()); };
  /* 「다중 경유지 안내 30」 Response Sample 꼴 그대로(index·viaPointId·arriveTime·deliveryTime·waitTime·pointType) — 보낸 차례 1 → 2 → 3 → 도착 */
  const pt = (idx, id, type, sec, dl) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [126.7, 37.4] },
    properties: { index: String(idx), viaPointId: id, viaPointName: '[0] x', arriveTime: at(sec), completeTime: at(sec + (dl || 0)), distance: '100', deliveryTime: String(dl || 0), waitTime: '0', pointType: type } });
  const REPLY = { type: 'FeatureCollection', properties: { totalDistance: '7000', totalTime: '1500', totalFare: '0' },
    features: [pt(0, '', 'S', 0), pt(1, '1', 'B1', 240, 600), { type: 'Feature', geometry: { type: 'LineString', coordinates: [] }, properties: { index: 2 } },
               pt(3, '2', 'B2', 1200, 600), pt(4, '3', 'B3', 2100, 600), pt(5, '', 'E', 3000)] };
  const sent = []; const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, init) => { sent.push({ u: String(u), b: JSON.parse(init.body) }); return { ok: true, status: 200, text: async () => JSON.stringify(REPLY) }; };
  const vias = [{ name: 'v1', lat: 37.41, lon: 126.66 }, { name: 'v2', lat: 37.42, lon: 126.67 }, { name: 'v3', lat: 37.43, lon: 126.68 }];
  const body = { sx: 126.65, sy: 37.44, sname: 'A', ex: 126.8, ey: 37.5, ename: 'far', vias };
  const rs = await call(NEW_RQ, Object.assign({ action: 'sequential' }, body));
  ck('★ 주소 = routeSequential30 (공식 Resource URI)', sent[0].u, 'https://apis.openapi.sk.com/tmap/routes/routeSequential30?version=1');
  ck('  요청 칸 — 출발·도착·startTime·viaPoints 꼴 = 최적화와 같음', Object.keys(sent[0].b).sort().join(','), 'carType,endName,endPoiId,endX,endY,reqCoordType,resCoordType,searchOption,startName,startTime,startX,startY,viaPoints');
  ck('★ 경유지 = 보낸 차례 그대로(viaPointId 1·2·3 · 좌표 v1·v2·v3)', sent[0].b.viaPoints.map((v) => v.viaPointId + ':' + v.viaX).join(' '), '1:126.660000 2:126.670000 3:126.680000');
  ck('★ stops — 보낸 차례 · 앞 지점 머문 시간 뺀 주행 초', JSON.stringify(rs.body.stops), '[{"i":0,"sec":240},{"i":1,"sec":600},{"i":2,"sec":900}]');
  ck('  endSec · order(보낸 차례 0,1,2)', rs.body.endSec + ' ' + JSON.stringify(rs.body.order), '1200 [0,1,2]');
  const many = (n) => Array.from({ length: n }, (_, i) => ({ name: 'v' + i, lat: 37.4 + i / 1e4, lon: 126.6 + i / 1e4 }));
  sent.length = 0; await call(NEW_RQ, Object.assign({ action: 'sequential' }, body, { vias: many(31) }));
  ck('  31곳 → routeSequential100', /routeSequential100\?/.test(sent[0].u), true);
  sent.length = 0; await call(NEW_RQ, Object.assign({ action: 'sequential' }, body, { vias: many(150) }));
  ck('  150곳 → routeSequential200', /routeSequential200\?/.test(sent[0].u), true);
  sent.length = 0; const r201 = await call(NEW_RQ, Object.assign({ action: 'sequential' }, body, { vias: many(201) }));
  ck('  201곳 → 400 · 티맵 호출 0', r201.code + '/' + sent.length, '400/0');
  sent.length = 0; const r101 = await call(NEW_RQ, Object.assign({ action: 'optimize' }, body, { vias: many(101) }));
  ck('  최적화는 종전대로 101곳 400', r101.code + '/' + sent.length, '400/0');
  sent.length = 0;
  const on = await call(NEW_RQ, Object.assign({ action: 'optimize' }, body));
  const oo = await call(OLD_RQ, Object.assign({ action: 'optimize' }, body));
  ck('★★ optimize 응답 — 81117da 판과 바이트 같음(같은 가짜 응답)', JSON.stringify(on.body) === JSON.stringify(oo.body) && on.code === oo.code, true);
  ck('  optimize 주소·본문도 같음', sent[0].u === sent[1].u && JSON.stringify(sent[0].b) === JSON.stringify(sent[1].b) && /routeOptimization10\?/.test(sent[0].u), true);
  globalThis.fetch = realFetch;
}

console.log(NL + '════ ② 차량 기록 한 벌 — routeOrder');
function fnSrc(name) { const re = new RegExp('^(?:async )?function ' + name + '\\(', 'm'); const m = re.exec(APP); if (!m) throw new Error('no ' + name); const a = m.index; return APP.slice(a, APP.indexOf(NL + '}', a) + 2); }
const NAMES = ['emptyCarState', '_csJson', '_csMapDiff', '_csMapApply', '_csAttDiff', '_csAttApply', '_csRecDiff', '_csRecApply', 'carStatePatch', 'carStatePatchEmpty', 'carStateApply',
  'mergeCarState', 'splitCarState', 'driverCarStateLocal', '_addsOnlyMap', '_addsOnlyRec', '_addsOnlyCell', '_addsOnlyCs', 'routeOrderSort', 'routeOrderFreshN', 'routeOrderNow', 'routeOrderSlot', 'routeLegKey', 'loadRouteOrder', 'saveRouteOrderLocal', 'routeOrderKey', 'rideCell'];
const ENV = new Function('LS', NAMES.map(fnSrc).join(NL) + NL +
  "var CAR_STATE_PARTS=[]; var cars=[{id:'car1'},{id:'car2'}]; var members=[]; var currentCarId='car1', currentCourseId='c1', currentDay='화', driveLeg='pickup', _biz='academy';" + NL +
  "function getFbOrgId(){ return 'org1'; } function isLogiBiz(){ return _biz==='logistics'||_biz==='delivery'; } function attKey(c,d){ return c+'_'+d; }" + NL +
  "var localStorage={ getItem:function(k){ return k in LS ? LS[k] : null; }, setItem:function(k,v){ LS[k]=String(v); } };" + NL +
  "function loadRideState(){return {};} function loadCarlog(){return {records:[],plans:{}};} function loadDeliveryDone(){return {};} function loadDropoffDone(){return {};}" + NL +
  "function loadDeliveryAt(){return {};} function loadDropoffAt(){return {};} function loadDriverAtt(){return {};} function _pickCarOf(){return '';} function _dropCarOf(){return '';} function _isStaffAttKey(){return false;}" + NL +
  "return { " + NAMES.map((n) => n + ':' + n).join(',') + ", set:function(o){ if('day' in o) currentDay=o.day; if('leg' in o) driveLeg=o.leg; if('biz' in o) _biz=o.biz; if('car' in o) currentCarId=o.car; if('course' in o) currentCourseId=o.course; } };");
{
  const LS = {}; const E = ENV(LS);
  ck('  저장 없으면 차량 문서에 routeOrder 칸 0(옛 꼴)', 'routeOrder' in (E.splitCarState().byCar.car1 || {}), false);
  E.saveRouteOrderLocal({ 'car1|c1|화|pickup': ['3', '1', '2'], 'car2|-|수|go': ['9', '8'], 'carX|c1|화|pickup': ['1'] });
  ck('  폰 칸 이름 = tkd_route_order_<업체>', Object.keys(LS).join(','), 'tkd_route_order_org1');
  const sp = E.splitCarState().byCar;
  ck('★ 쪼개기 — 차량 문서로(없는 차량 carX 몫은 안 만듦)', JSON.stringify(sp.car1.routeOrder) + ' ' + JSON.stringify(sp.car2.routeOrder) + ' ' + ('carX' in sp), '{"c1|화|pickup":["3","1","2"]} {"-|수|go":["9","8"]} false');
  ck('★ 합치기 — 그대로 되돌아옴', JSON.stringify(E.mergeCarState(sp, {}).routeOrder), JSON.stringify({ 'car1|c1|화|pickup': ['3', '1', '2'], 'car2|-|수|go': ['9', '8'] }));
  ck('  기사 폰(자기 차량 하나) 몫', JSON.stringify(E.driverCarStateLocal('car2').routeOrder), '{"-|수|go":["9","8"]}');
  const base = { ride: {}, rideOff: {}, carlog: { records: [], plans: {} }, delivDone: {}, dropDone: {}, att: { '2026-12-09': { in: '08:00' } } };
  const now = JSON.parse(JSON.stringify(base)); now.routeOrder = { 'c1|화|pickup': ['3', '1', '2'] };
  const p = E.carStatePatch(base, now, false);
  ck('★ 차이표 — 그 칸 하나 · 비지 않음', JSON.stringify(p.routeOrder) + ' ' + E.carStatePatchEmpty(p), '{"set":{"c1|화|pickup":["3","1","2"]},"del":[]} false');
  const srv = { ride: { 5: { on: true } }, att: { '2026-12-09': { in: '08:00' } }, routeOrder: { 'c1|목|pickup': ['7'] } };
  const out = E.carStateApply(JSON.parse(JSON.stringify(srv)), p);
  ck('★ 얹기 — 다른 칸(남이 정한 목요일 순서·출근·탑승) 그대로', JSON.stringify(out.routeOrder) + ' ' + JSON.stringify(out.att) + ' ' + JSON.stringify(out.ride), '{"c1|목|pickup":["7"],"c1|화|pickup":["3","1","2"]} {"2026-12-09":{"in":"08:00"}} {"5":{"on":true}}');
  const p0 = E.carStatePatch(base, JSON.parse(JSON.stringify(base)), false);
  const o0 = E.carStateApply({ ride: {}, att: {} }, p0);
  ck('  바뀐 것 없으면 routeOrder 칸을 안 만든다(옛 문서 꼴)', ('routeOrder' in o0) + ' ' + E.carStatePatchEmpty(p0), 'false true');
  const del = E.carStatePatch({ routeOrder: { 'c1|화|pickup': ['1'] } }, { routeOrder: {} }, false);
  ck('  「↺ 자동 순서로」 = 그 칸 지움', JSON.stringify(E.carStateApply({ routeOrder: { 'c1|화|pickup': ['1'], 'c1|수|pickup': ['2'] } }, del).routeOrder), '{"c1|수|pickup":["2"]}');
  const ad = E._addsOnlyCs({ routeOrder: { 'c1|화|pickup': ['1'] } }, E.carStatePatch({}, { routeOrder: { 'c1|화|pickup': ['2'], 'c1|수|pickup': ['3'] } }, false));
  ck('  첫 동기화 「없는 칸만」 — 서버에 있는 칸은 안 덮음', JSON.stringify(ad.routeOrder.set), '{"c1|수|pickup":["3"]}');
}

console.log(NL + '════ ③ 차례 셈 — 그 칸(차량·코스·요일·구간)');
{
  const LS = {}; const E = ENV(LS);
  const L = (ids) => ids.map((id) => ({ id: id, name: 'n' + id }));
  ck('  정한 순서 없으면 그대로', E.routeOrderSort(L([1, 2, 3])).map((s) => s.id).join(','), '1,2,3');
  E.saveRouteOrderLocal({ 'car1|c1|화|pickup': ['3', '1', '2'] });
  ck('★ 정한 차례', E.routeOrderSort(L([1, 2, 3])).map((s) => s.id).join(','), '3,1,2');
  ck('★ 그날 빠진 곳(1) 건너뜀', E.routeOrderSort(L([2, 3])).map((s) => s.id).join(','), '3,2');
  ck('★ 새 곳(4·5)은 끝에 · 원래 차례', E.routeOrderSort(L([5, 1, 2, 3, 4])).map((s) => s.id).join(',') + ' 새 ' + E.routeOrderFreshN(L([5, 1, 2, 3, 4])), '3,1,2,5,4 새 2');
  E.set({ day: '수' }); ck('  다른 요일 칸 — 그대로', E.routeOrderSort(L([1, 2, 3])).map((s) => s.id).join(','), '1,2,3');
  E.set({ day: '화', leg: 'dropoff' }); ck('  하차 칸 — 따로', E.routeOrderSort(L([1, 2, 3])).map((s) => s.id).join(','), '1,2,3');
  E.set({ leg: 'pickup', car: 'car2' }); ck('  다른 차량 칸 — 따로', E.routeOrderSort(L([1, 2, 3])).map((s) => s.id).join(','), '1,2,3');
  E.set({ car: 'car1', course: 'c2' }); ck('  다른 코스 칸 — 따로', E.routeOrderSort(L([1, 2, 3])).map((s) => s.id).join(','), '1,2,3');
  E.set({ biz: 'logistics', course: 'c9', leg: 'pickup' }); E.saveRouteOrderLocal({ 'car1|-|화|go': ['2', '1'] });
  ck('★ 물류는 코스를 안 가름(「-」) · 구간 go', E.routeOrderSlot() + ' → ' + E.routeOrderSort(L([1, 2])).map((s) => s.id).join(','), 'car1|-|화|go → 2,1');
  /* 저장 셈(routeEditSave 와 같은 식) — 빠진·완료 곳은 제 자리 · 지금 고른 곳만 새 차례 */
  const merge = (prev, edit) => { const act = {}; edit.forEach((x) => { act[x] = 1; }); const full = prev.slice(); edit.forEach((x) => { if (full.indexOf(x) < 0) full.push(x); }); let k = 0; return full.map((x) => (act[x] ? edit[k++] : x)); };
  ck('★ 저장 — 완료한 곳(1)은 제 자리 · 남은 곳만 움직임', merge(['1', '2', '3', '4'], ['4', '2', '3']).join(','), '1,4,2,3');
  ck('  저장 — 새 곳(5)이 끼면 끝에서 자리 잡음', merge(['1', '2'], ['5', '2', '1']).join(','), '5,2,1');
  ck('  그 셈이 앱 글과 같은 식', /var k = 0; full = full\.map\(function\(id\)\{ return act\[id\] \? _roEdit\[k\+\+\] : id; \}\);/.test(APP), true);
}

console.log(NL + '════ ④ 소스 약속');
{
  ck('★ 규칙(firestore.rules) 81117da 과 같음 — 기사는 자기 carState 에 이미 쓴다', LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8')).replace(/'paidAt',\n\s*'withdrawn','withdrawnAt','withdrawTerms'(?:,[^\n]*\n\s*'bizSub','freeStart','freeMonths','approvedBy')?\]\)\)[^\n]*/, "'paidAt']))") === gshow('81117da', 'firestore.rules'), true);   /* ★ 93-B 가 더한 탈퇴 세 칸 줄은 빼고 잰다 — 이 회차의 「규칙 0줄」 약속(t93b 가 새 줄을 잰다) */
  const envs = (s) => Array.from(new Set(s.match(/process\.env\.[A-Z_]+/g) || [])).sort().join(',');
  ck('  새 env 0 (rc-quick)', envs(LF(fs.readFileSync(COS_ROOT + '/api/rc-quick.js', 'utf8'))) === envs(gshow('81117da', 'api/rc-quick.js')), true);
  ck('  api 함수 수 그대로(새 파일 0)', fs.readdirSync(COS_ROOT + '/api').filter((f) => /\.js$/.test(f)).length, 14);
  ck('  앱 — 정한 순서면 sequential · 실패해도 직선 정렬 안 함', /action:'sequential'/.test(fnSrc('routeSeqEta')) && !/nearestNeighbor/.test(fnSrc('routeSeqEta')), true);
  ck('  앱 — 지우기는 확인 창(showConfirmModal)', /function routeOrderClearAsk\(\)\{\s*showConfirmModal\(/.test(APP), true);
  ck('  앱 — 끌어 옮기기 0(▲▼만)', /draggable|dragstart/.test(APP.slice(APP.indexOf('function routeOrderKey('), APP.indexOf('function routeEditRowsHtml(') + 3000)), false);
  const nm = {}; const re = /^(?:async )?function ([A-Za-z_$][\w$]*)\(/gm; let m; while ((m = re.exec(APP))) nm[m[1]] = (nm[m[1]] || 0) + 1;
  ck('  맨 위 같은 이름 함수 0', Object.keys(nm).filter((k) => nm[k] > 1).join(','), '');
  ck('  APP_VERSION = version.json = 371', ((/const APP_VERSION = (\d+);/.exec(APP) || [])[1]) + '/' + JSON.parse(THIS_REF ? gshow(THIS_REF, 'version.json') : fs.readFileSync(COS_ROOT + '/version.json', 'utf8')).version, '371/371');
}

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 · 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
process.exit(fail ? 1 : 0);
