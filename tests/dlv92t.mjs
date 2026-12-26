/* 코스로드92-T — 택배 「오늘 하루 배송」 판정 한 벌: 앱 dlvOn ↔ 서버 lib/day-plan.js dlvOn · 서버 명단 고르기(stopListOf)
   ① 같은 자료로 앱·서버 판정을 전부 맞댄다(날짜 × 오늘 × 완료 기록 × 업종 × dlv 있음/없음)
   ② stopListOf — 택배 + date 주면 하루 배송 판정 · date 안 주면(옛 부름) 종전 요일 · 다른 업종은 종전
   ③ issueView·rerouteCar 가 날짜·완료 기록을 넘기는지(글자) · 물류·학원·공공 갈래 그대로
   ★ 가짜 Firestore 0 · 실제 호출 0 (stopListOf 는 list 를 주면 읽지 않는다) */
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const COS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..').replace(/\\/g, '/');
const DP = await import(pathToFileURL(COS_ROOT + '/lib/day-plan.js').href);
const LV = await import(pathToFileURL(COS_ROOT + '/lib/live-core.js').href);
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 120) + (ok ? '' : '   (기대 ' + want + ')')); };
const LF = (x) => x.replace(/\r\n/g, '\n');
const SRC = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));

/* 앱 함수 셋을 떠서 돌린다 */
const grab = (name) => { const m = new RegExp('function ' + name + '\\(([^)]*)\\)\\{[\\s\\S]*?\\n\\}', 'm').exec(SRC) || new RegExp('function ' + name + '\\(([^)]*)\\)\\{[^\\n]*\\}').exec(SRC); return m ? m[0] : ''; };
const ymd = /var DLV_YMD = (\/[^;]+\/);/.exec(SRC);
const appSrc = 'var DLV_YMD=' + (ymd ? ymd[1] : '/x/') + ';' + grab('dlvDoneOk') + grab('dlvOn') + ';return {dlvOn:dlvOn, dlvDoneOk:dlvDoneOk};';
const APP = new Function(appSrc)();

console.log('════ ① 앱 ↔ 서버 판정 같음');
{
  const dates = ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-31', '2027-01-01', '2027-01-02'];
  const dones = ['', '2026-12-26', '2026-12-27', '2026-12-26~u', '2026-12-25', '2027-01-01', 'x'];
  const mems = [{ dlv: '2026-12-26', days: ['토'] }, { dlv: '2026-12-31', days: ['목'] }, { days: ['토', '일'] }, { dlv: 'bad', days: ['토'] }, { dlv: '2026-12-26' }, {}];
  const bizs = ['delivery', 'logistics', 'academy'];
  let n = 0, diff = 0, ex = '';
  for (const m of mems) for (const b of bizs) for (const d of dates) for (const t of dates) for (const dn of dones) for (const day of ['토', '일', '목']) {
    n++; const a = APP.dlvOn(m, b, d, t, dn, day), s = DP.dlvOn(m, b, d, t, dn, day);
    if (a !== s) { diff++; if (!ex) ex = JSON.stringify([m, b, d, t, dn, day, a, s]); }
  }
  ck('★ 칸 수 · 다른 칸', n + ' · ' + diff + (ex ? ' ' + ex : ''), '13608 · 0');
  const D = DP.dlvOn;
  ck('  12-26 배송 · 12-26 완료 → 12-26 보임 · 12-27 · 01-02(토) 안 보임', [D({ dlv: '2026-12-26', days: ['토'] }, 'delivery', '2026-12-26', '2026-12-26', '2026-12-26', '토'), D({ dlv: '2026-12-26', days: ['토'] }, 'delivery', '2026-12-27', '2026-12-27', '2026-12-26', '일'), D({ dlv: '2026-12-26', days: ['토'] }, 'delivery', '2027-01-02', '2027-01-02', '2026-12-26', '토')].join(','), 'true,false,false');
  ck('  못 한 것 → 다음 날 오늘 명단 · 그 다음 날 완료 뒤 안 보임', [D({ dlv: '2026-12-26' }, 'delivery', '2026-12-27', '2026-12-27', '', '일'), D({ dlv: '2026-12-26' }, 'delivery', '2026-12-29', '2026-12-29', '2026-12-27', '월'), D({ dlv: '2026-12-26' }, 'delivery', '2026-12-27', '2026-12-29', '2026-12-27', '일')].join(','), 'true,false,true');
  ck('  되돌림(~u)은 안 끝난 것 · 해 넘김 12-31 → 01-01', [D({ dlv: '2026-12-26' }, 'delivery', '2026-12-26', '2026-12-26', '2026-12-26~u', '토'), D({ dlv: '2026-12-31' }, 'delivery', '2027-01-01', '2027-01-01', '', '금')].join(','), 'true,true');
  ck('  앞으로 올 날(오늘 아님) — 하루 배송 그날만', [D({ dlv: '2026-12-30' }, 'delivery', '2026-12-30', '2026-12-26', '', '수'), D({ dlv: '2026-12-30' }, 'delivery', '2026-12-27', '2026-12-26', '', '일')].join(','), 'true,false');
  ck('  물류는 dlv 가 있어도 요일(종전)', D({ dlv: '2026-12-26', days: ['월'] }, 'logistics', '2026-12-26', '2026-12-26', '', '토'), false);
}

console.log('\n════ ② 서버 명단 고르기 stopListOf');
{
  const list = [
    { id: 1, carId: 'car1', days: ['토'], dlv: '2026-12-26', lat: 37.4, lon: 126.6, location: 'L' },
    { id: 2, carId: 'car1', days: ['토', '일'], lat: 37.4, lon: 126.6, location: 'L' },
    { id: 3, carId: 'car1', days: ['금'], dlv: '2026-12-25', lat: 37.4, lon: 126.6, location: 'L' },
    { id: 4, carId: 'car1', days: ['토'], dlv: '2026-12-19', lat: 37.4, lon: 126.6, location: 'L' },
  ];
  const ids = async (biz, day, date, done) => (await LV.stopListOf(null, 'o', 'car1', 'depart', biz, day, list, date, done)).map((x) => x.id).join(',');
  ck('★ 택배 12-26(토) · 3번 못 한 것(12-25) 넘어옴 · 4번 12-19 완료라 안 나옴', await ids('delivery', '토', '2026-12-26', { 4: '2026-12-19' }), '1,2,3');
  ck('  택배 01-02(토) · 1번 12-26 완료 → 안 나옴', await ids('delivery', '토', '2027-01-02', { 1: '2026-12-26', 3: '2026-12-26', 4: '2026-12-19' }), '2');
  ck('  (대조) date 안 줌(옛 부름) = 종전 요일', await ids('delivery', '토', '', {}), '1,2,4');
  ck('  물류 = 종전 요일(date 를 줘도)', await ids('logistics', '토', '2026-12-26', {}), '1,2,4');
}

console.log('\n════ ③ 부르는 곳 둘 · 바뀐 곳');
{
  const LC = LF(fs.readFileSync(COS_ROOT + '/lib/live-core.js', 'utf8')), RR = LF(fs.readFileSync(COS_ROOT + '/lib/live-reroute.js', 'utf8'));
  ck('  issueView — 택배만 그 차 완료 기록 읽고 날짜 넘김', /biz === 'delivery'\) \{\n\s+try \{ const cs = await orgRef\(A, org\)\.collection\('carState'\)/.test(LC) && /stopListOf\(A, org, carId, leg, biz, day, o\.list, biz === 'delivery' \? date : '', dlvDone\)/.test(LC), true);
  ck('  rerouteCar — 이미 읽은 차량 기록의 완료로(읽기 추가 0)', /stopListOf\(A, org, carId, leg, info\.biz, day, null, info\.biz === 'delivery' \? date : '', st\.delivDone \|\| \{\}\)/.test(RR), true);
  ck('  앱 CAR_DATA_MEMBER_KEYS 에 dlv', /'aloneDrop','dlv'\]/.test(SRC), true);
}
console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 0 · 실제 호출 0 — 판정 함수만 돌렸다');
