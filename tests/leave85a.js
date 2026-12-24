/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드85-A — 하원 알림 흐름 (v347 · 사장님 12-03 19:41·19:48 · 학원·공공 같음)
   · 하원은 모두 PIN · **그날 차량 타는** «회원» 은 PIN 때 안 보내고 기사 「🏠 귀가 출발 알림」 때 ·
     **안 타는** «회원» 은 PIN 즉시.
   보는 것
     ⓞ 고치기 전(83-B 커밋) 재현 — 타는 «회원» 하원 PIN → 알림 **1건**(결함)
     ① 「탄다」 판정 한 벌 — 서버 `DP.ridesDropToday` ↔ 앱 `ridesDropToday` 같은 자료로 맞대기
     ② 하원 PIN — 학원·공공 × (타는 · 안 탐(차 없음) · 오늘 하원 뺌 · 어제 뺌 · 요일별 다른 차) · 기기·판 두 창구
     ③ 출발 알림(depart · 하원) — 위치 꺼짐에도 받는다(UN_7423·UN_7424) · 켬 흉내 = UO_4332·UO_4333 ·
        그 뒤 PIN → 0 · 등원·물류·택배는 꺼짐이면 live_off 그대로
     ④ 출발 알림 안 누르고 하차완료 → 하차 알림 1 · 출발 알림 뒤 하차완료 → 건너뜀(종전 79-E)
     ⑤ 앱 — 카드 단추(학원·공공 📞·완료만) · 단추 색·창 · PIN 결과 글 · 문답 · 버전
   ★ 가짜 firebase-admin · 가짜 알리고 — 실서비스 Firestore 0 · 진짜 발송 0 · 키 값 0 */
const crypto = require('crypto');
const fs = require('fs');
const cp = require('child_process');
const E = require('./drvenv.js');
const SE = require('./sendenv.js');
const T = require('./thisref.js');
const { SRC, makeState, call } = E;

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(60) + String(got).slice(0, 46)
    + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => String(x).split(String.fromCharCode(13) + NL).join(NL);
const sha = (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const SECRET = 'SEKRIT-TEST';
const OWNER = 'OWNER1', KCODE = '777777';
const DAY = 86400000;
const NOW = Date.UTC(2026, 10, 4, 11, 20, 0);          /* KST 2026-11-04 20:20 · 수 */
const KDATE = '2026-11-04', KDAY = '수', YDATE = '2026-11-03';
const OLD_REF = process.env.COS_SRC_OLD_REF || T.thisRef(346) || '4dd7641';   /* 83-B = 고치기 전 */
const THIS = T.thisRef(347);
const gitShow = (ref, p) => LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + ref + ':' + p, { maxBuffer: 1 << 26 }).toString());

/* 씨앗 — 1 타는(기본 1호차) · 2 차 없음(걸어서) · 3 오늘 하원 뺌 · 4 수요일만 3호차 · 5 어제 뺌 */
const MEM = [
  { id: 1, name: '가하은', carId: 'car1', phone: '010-1111-0001', location: '집1', lat: 37.4, lon: 126.6 },
  { id: 2, name: '나도윤', carId: '', phone: '010-1111-0002', location: '집2', lat: 37.4, lon: 126.6 },
  { id: 3, name: '다가을', carId: 'car1', phone: '010-1111-0003', location: '집3', lat: 37.4, lon: 126.6 },
  { id: 4, name: '라온', carId: 'car1', phone: '010-1111-0004', location: '집4', lat: 37.4, lon: 126.6,
    byDay: { 수: { carIdDrop: 'car3' } } },
  { id: 5, name: '마루', carId: 'car1', phone: '010-1111-0005', location: '집5', lat: 37.4, lon: 126.6 }
];
const RIDE_OFF = { car1: { rideOff: { 3: { offOn: false, offOnDay: KDATE }, 5: { offOn: false, offOnDay: YDATE },
                                      4: { offOn: false, offOnDay: KDATE } } } };   /* 4 는 기본 차에서 뺐지만 오늘은 3호차 */

/* ── 하원 PIN 환경(drvenv) ─────────────────────────────────────────────── */
function pinState(biz, over) {
  over = over || {};
  const ORG = biz + '_owner1';
  const hashOf = (v) => sha(v + '|' + ORG + '|' + SECRET);
  const S = makeState({ now: NOW });
  S.ORG = ORG;
  S.docs['users/' + OWNER] = { orgId: ORG, approved: true, withdrawn: false, paidUntil: NOW + 30 * DAY,
    plan: 'paid', bizType: biz };
  S.docs['kioskCodes/' + ORG] = { org: ORG, codeHash: hashOf(KCODE), updatedAt: 1 };
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(MEM), updatedAt: 1 };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '가온', bizType: biz }), updatedAt: 1 };
  MEM.forEach((m) => {
    S.docs['memberPins/' + ORG + '_' + m.id] = { org: ORG, memberId: String(m.id), pinHash: hashOf('100' + m.id), updatedAt: 1 };
  });
  S.docs['orgs/' + ORG + '/data/org'] = { value: JSON.stringify({ name: '가온', leaveNotify: over.leaveOn !== false }), updatedAt: 1 };
  const at = {}; at[KDATE] = {}; MEM.forEach((m) => { at[KDATE][m.id] = '08:10'; });
  S.docs['orgs/' + ORG + '/data/attendanceTime'] = { value: JSON.stringify(at), updatedAt: 1 };
  const cs = over.carState || RIDE_OFF;
  Object.keys(cs).forEach((cid) => { S.docs['orgs/' + ORG + '/carState/' + cid] = { value: JSON.stringify(cs[cid]), updatedAt: 1 }; });
  if (over.leaveSent) S.docs['leaveSent/' + ORG] = { day: KDATE, ids: over.leaveSent, updatedAt: 1 };
  S.tokens = { ownerTok: { uid: OWNER, firebase: { sign_in_provider: 'password' } },
               kioskTok: { uid: 'ksk_' + ORG, kiosk: true, org: ORG } };
  S.env = { FIREBASE_SERVICE_ACCOUNT: '{"project_id":"x"}', OTP_SECRET: SECRET,
            ALIGO_KEY: 'K', ALIGO_USER_ID: 'U', ALIGO_SENDER_KEY: 'SK', ALIGO_SENDER: '0212345678' };
  S.boxes = [];
  S.fetch = async (url, init) => {
    const u = String(url), body = String((init && init.body) || '');
    const isAt = /kakaoapi\.aligo\.in|\/a\/alimtalk/.test(u);
    S.boxes.push({ at: isAt, tpl: (/tpl_code=([^&]*)/.exec(body) || [, ''])[1] });
    return { json: async () => (isAt ? { code: 0, message: '성공' } : { result_code: 1, message: 'success' }) };
  };
  return S;
}
const kiosk = (src, S, id) => call(src, S, { action: 'kioskCheckin', pin: '100' + id }, 'kioskTok', '1.2.3.4');
const pad = (src, S, id) => call(src, S, { action: 'pinCheckin', org: S.ORG, pin: '100' + id, member: true }, 'ownerTok', '1.2.3.4');

/* ── 알림톡 창구 환경(sendenv) ─────────────────────────────────────────── */
function sendState(biz, over) {
  over = over || {};
  const ORG = biz + '_owner1';
  const S = SE.makeState({ now: NOW });
  S.ORG = ORG;
  S.liveOn = !!over.liveOn;
  S.atReply = { code: 0, message: '성공', info: {} };
  S.smsReply = { result_code: 1, message: 'success', success_cnt: 1 };
  const car = over.carId || 'car1';
  S.docs['users/' + OWNER] = { orgId: ORG, bizType: biz, approved: true, withdrawn: false, paidUntil: NOW + 30 * DAY, plan: 'paid' };
  S.docs['users/drv_' + ORG + '_' + car] = { role: 'driver', driverOrg: ORG, ownerUid: OWNER, carId: car };
  S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_' + car] = Object.assign({ carId: car, ownerUid: OWNER }, over.consent ? { liveConsentAt: NOW } : {});
  S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(MEM) };
  S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차' }, { id: 'car3', name: '3호차' }]) };
  S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '가온', bizType: biz }) };
  if (over.leaveSent) S.docs['leaveSent/' + ORG] = { day: KDATE, ids: over.leaveSent, updatedAt: 1 };
  Object.keys(RIDE_OFF).forEach((cid) => { S.docs['orgs/' + ORG + '/carState/' + cid] = { value: JSON.stringify(RIDE_OFF[cid]), updatedAt: 1 }; });
  S.tokens = { drv: { uid: 'drv_' + ORG + '_' + car, driver: true, org: ORG, carId: car, firebase: { sign_in_provider: 'custom' } } };
  return S;
}
const isAtU = (x) => /alimtalk/.test(x.url);
const depart = (S, leg, ids) => SE.call(SE.SRC.alim, S, { mode: 'depart', org: S.ORG, leg: leg, ids: ids }, 'drv');

/* ── 「탄다」 판정 한 벌 ───────────────────────────────────────────────── */
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const blank = (s) => s.replace(/[^\n]/g, ' ');
const CODE = APP.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/^[ \t]*\/\/.*$/gm, blank);
function grab(src, n) {
  const a = src.indexOf('function ' + n + '(');
  if (a < 0) throw new Error(n + ' 를 못 찾음');
  const b = src.indexOf(NL + '}', a);
  return src.slice(a, b + 2);
}
function appApi(biz, today) {
  const names = ['byDayUsable', 'byDayOf', 'dayCarOf', 'dropCarOf', 'ridesDropToday'];
  let body = '';
  names.forEach((n) => { body += grab(CODE, n) + NL; });
  const pre = 'var ROLLOVER_SINCE=' + JSON.stringify((/const ROLLOVER_SINCE = '([0-9-]+)'/.exec(APP) || [])[1] || '') + ';' + NL
    + 'function getBizType(){ return ' + JSON.stringify(biz) + '; }' + NL
    + 'function todayStr(){ return ' + JSON.stringify(today) + '; }' + NL;
  return new Function(pre + body + NL + 'return {' + names.join(',') + '};')();
}
const DPSRC = LF(fs.readFileSync(COS_ROOT + '/lib/day-plan.js', 'utf8'));
const DP = new Function(DPSRC.replace(/^export /mg, '') + NL + 'return { ridesDropToday, rideOffToday, ROLLOVER_SINCE };')();

(async () => {

console.log('════ ⓞ 고치기 전(83-B ' + OLD_REF + ') 재현 — 타는 «회원» 하원 PIN');
{
  const oldDrv = gitShow(OLD_REF, 'api/driver-auth.js');
  for (const biz of ['academy', 'public']) {
    const S = pinState(biz);
    const r = await kiosk(oldDrv, S, 1);
    ck('[전] ' + biz + ' 타는 «회원»(1호차) 하원 PIN → 알림 1건(결함)', r.body.leg + '/' + S.boxes.length, 'out/1');
  }
  ck('  옛 판에는 「타는 «회원»」 갈래가 없다', /riderToday|ridesDropToday/.test(oldDrv), false);
  const oldAl = gitShow(OLD_REF, 'api/send-alimtalk.js');
  ck('  옛 판 출발 알림은 위치 꺼짐이면 **모든 단계** 거절', /if \(!LV\.LIVE_ON\) return res\.status\(403\)/.test(oldAl), true);
}

console.log(NL + '════ ① 「탄다」 판정 한 벌 — 서버 `DP.ridesDropToday` ↔ 앱 `ridesDropToday`');
{
  const cells = { 없음: null, 오늘뺌: { offOn: false, offOnDay: KDATE }, 어제뺌: { offOn: false, offOnDay: YDATE },
    날짜없는뺌: { offOn: false }, 켬: { offOn: true } };
  const dates = [KDATE, '2026-12-01', '2026-12-02'];
  let n = 0, same = 0;
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    for (const date of dates) {
      const A = appApi(biz, date);
      for (const m of MEM) for (const day of ['월', '수']) for (const ck2 of Object.keys(cells)) {
        const cell = cells[ck2];
        const mm = Object.assign({}, m);
        if (cell) { mm.offOn = cell.offOn; if (cell.offOnDay) mm.offOnDay = cell.offOnDay; }
        const a = A.ridesDropToday(mm, day);
        const s = DP.ridesDropToday(m, day, cell, date, biz);
        n++; if (a === s) same++;
      }
    }
  }
  ck('★ 업종 넷 × 날 셋 × «회원» 다섯 × 요일 둘 × 토글 다섯 — 앱 = 서버', same + '/' + n, n + '/' + n);
  ck('  앱 `ROLLOVER_SINCE` = 서버', (/const ROLLOVER_SINCE = '([0-9-]+)'/.exec(APP) || [])[1], DP.ROLLOVER_SINCE);
  ck('  타는 «회원» → 참', DP.ridesDropToday(MEM[0], KDAY, null, KDATE, 'academy'), true);
  ck('  차 없음 → 거짓', DP.ridesDropToday(MEM[1], KDAY, null, KDATE, 'academy'), false);
  ck('  오늘 뺌 → 거짓', DP.ridesDropToday(MEM[0], KDAY, cells.오늘뺌, KDATE, 'public'), false);
  ck('  어제 뺌 → 참(오늘은 다시 탄다)', DP.ridesDropToday(MEM[0], KDAY, cells.어제뺌, KDATE, 'public'), true);
  ck('  물류·택배는 늘 거짓', DP.ridesDropToday(MEM[0], KDAY, null, KDATE, 'logistics') + '/' + DP.ridesDropToday(MEM[0], KDAY, null, KDATE, 'delivery'), 'false/false');
}

console.log(NL + '════ ② 하원 PIN — 학원·공공 × 경우 (기기 · 관리자 판)');
const tbl = [];
for (const biz of ['academy', 'public']) {
  const wantTpl = biz === 'public' ? 'UN_7424' : 'UN_7423';
  const cases = [
    [1, '타는 «회원»(1호차)', 0, 'rider'],
    [2, '차 없음(걸어서)', 1, ''],
    [3, '오늘 하원 뺌', 1, ''],
    [5, '어제 뺌 → 오늘은 탄다', 0, 'rider'],
    [4, '수요일만 3호차(기본 차에서 뺐어도 탄다)', 0, 'rider']
  ];
  for (const [id, label, want, why] of cases) {
    for (const [way, fn] of [['기기', kiosk], ['판', pad]]) {
      const S = pinState(biz);
      const r = await fn(SRC.drv, S, id);
      const tpls = S.boxes.filter((b) => b.at).map((b) => b.tpl).join(',');
      ck('[' + biz + '·' + way + '] ' + label + ' → 알림 ' + want + (why ? ' · ' + why : ''),
        r.body.leg + '/' + S.boxes.length + '/' + (r.body.leaveWhy || ''), 'out/' + want + '/' + why);
      if (want) ck('  템플릿 ' + wantTpl + ' · leaveSent 1', tpls + '/' + r.body.leaveSent, wantTpl + '/1');
      if (way === '기기') tbl.push([biz, label, want ? '즉시 ' + wantTpl : '안 감(출발 알림 때)']);
    }
  }
  /* 수요일만 3호차 — 그날 3호차 문서에서 오늘 뺐으면 안 탄다 */
  const S4 = pinState(biz, { carState: Object.assign({}, RIDE_OFF, { car3: { rideOff: { 4: { offOn: false, offOnDay: KDATE } } } }) });
  const r4 = await kiosk(SRC.drv, S4, 4);
  ck('[' + biz + '] 수요일 3호차 문서에서 오늘 뺌 → 즉시 1', r4.body.leg + '/' + S4.boxes.length, 'out/1');
  /* 하원 알림을 꺼 둔 업체 — 안 타는 «회원» 도 0 · 타는 «회원» 은 까닭 rider */
  const S5 = pinState(biz, { leaveOn: false });
  const r5 = await kiosk(SRC.drv, S5, 2);
  ck('[' + biz + '] 하원 알림 꺼짐 — 안 타는 «회원» 도 0(종전)', S5.boxes.length + '/' + (r5.body.leaveWhy || ''), '0/');
  const S6 = pinState(biz, { leaveOn: false });
  const r6 = await kiosk(SRC.drv, S6, 1);
  ck('[' + biz + '] 하원 알림 꺼짐 — 타는 «회원» 은 rider(출발 알림 길)', S6.boxes.length + '/' + r6.body.leaveWhy, '0/rider');
  /* 출발 알림이 먼저 갔으면(표시) 안 타는 «회원» 도 0 — 하루 한 번 */
  const S7 = pinState(biz, { leaveSent: { 2: true } });
  await kiosk(SRC.drv, S7, 2);
  ck('[' + biz + '] 그날 이미 귀가 알림이 갔으면 0', S7.boxes.length, 0);
}
{
  /* ★ 타는 «회원» 은 표시를 안 찍는다 — 출발 알림이 그 아이에게 보낼 수 있어야 한다 */
  const S = pinState('academy'); await kiosk(SRC.drv, S, 1);
  ck('  타는 «회원» PIN 뒤 `leaveSent` 문서 없음', !!S.docs['leaveSent/' + S.ORG], false);
}

console.log(NL + '════ ③ 출발 알림(하원) — 위치 꺼짐에도 받는다');
for (const biz of ['academy', 'public']) {
  const wantTpl = biz === 'public' ? 'UN_7424' : 'UN_7423';
  const liveTpl = biz === 'public' ? 'UO_4333' : 'UO_4332';
  const S = sendState(biz);
  const r = await depart(S, 'drop', ['1', '5', '2', '3']);
  const at = S.aligo.filter(isAtU);
  ck('★ [' + biz + '] 꺼짐 · 하원 출발 알림 → 200 · 보냄 2(타는 1·5) · 다른 차 2', r.code + '/' + r.body.sent + '/' + r.body.skipped, '200/2/2');
  ck('  위치 없는 귀가 알림톡 ' + wantTpl + ' · 단추 없음', at.map((x) => x.form.get('tpl_code')).join(',') + '/' + at.every((x) => x.form.get('button_1') === null), wantTpl + ',' + wantTpl + '/true');
  ck('  까닭 off · 위치 판 0', r.body.why + '/' + r.body.live, 'off/0');
  ck('  하루 한 번 표시가 찍혔다', JSON.stringify((S.docs['leaveSent/' + S.ORG] || {}).ids || {}), '{"1":true,"5":true}');
  const r2 = await depart(S, 'drop', ['1', '5']);
  ck('  같은 날 다시 → 이미 받음 2 · 발송 0', r2.body.already + '/' + r2.body.sent, '2/0');
  /* 그 뒤 하원 PIN → 0 (표시를 PIN 쪽 환경에 옮겨 잰다) */
  const P = pinState(biz, { leaveSent: S.docs['leaveSent/' + S.ORG].ids, carState: {} });
  const rp = await kiosk(SRC.drv, P, 1);
  ck('  그 뒤 타는 «회원» 하원 PIN → 0', rp.body.leg + '/' + P.boxes.length, 'out/0');
  /* 수요일 3호차 기사 — 4번만 그날 3호차 */
  const S3 = sendState(biz, { carId: 'car3' });
  const r3 = await depart(S3, 'drop', ['4', '1']);
  ck('  [' + biz + '] 3호차 기사 → 그날 3호차인 4번만 1', r3.body.sent + '/' + r3.body.skipped, '1/1');
  /* 켬 흉내 + 동의 → 위치 판 */
  const L = sendState(biz, { liveOn: true, consent: true });
  const rl = await depart(L, 'drop', ['1']);
  ck('  [' + biz + '] 위치 켬(흉내)·동의 → 위치 판 ' + liveTpl, rl.body.live + '/' + L.aligo.filter(isAtU).map((x) => x.form.get('tpl_code')).join(','), '1/' + liveTpl);
  tbl.push([biz, '출발 알림(꺼짐/켬)', wantTpl + ' / ' + liveTpl]);
}
for (const [biz, leg] of [['academy', 'pick'], ['public', 'pick'], ['logistics', 'depart'], ['delivery', 'depart']]) {
  const S = sendState(biz);
  const before = Object.keys(S.docs).length;
  const r = await depart(S, leg, ['1']);
  ck('★ [' + biz + ' · ' + leg + '] 위치 꺼짐 → 403 live_off 그대로 · 발송 0 · 새 문서 0',
    r.code + '/' + r.body.code + '/' + S.aligo.length + '/' + (Object.keys(S.docs).length === before), '403/live_off/0/true');
}
{
  const S = sendState('logistics');
  const r = await depart(S, 'drop', ['1']);
  ck('  물류에 하원 단계를 적어 보내도 → 400(단계 없음)', r.code + '/' + S.aligo.length, '400/0');
}

console.log(NL + '════ ④ 출발 알림 안 누르고 하차완료 → 하차 알림 1 (79-E 그대로)');
for (const biz of ['academy', 'public']) {
  const body = { org: biz + '_owner1', receiver: '010-1111-0001', tpl_code: biz === 'public' ? 'UJ_4932' : 'UO_4686',
    name: '가하은', message: '하차했습니다', biz: biz, memberId: '1' };
  const S = sendState(biz);
  const r = await SE.call(SE.SRC.alim, S, body, 'drv');
  ck('[' + biz + '] 출발 알림 안 누름 → 하차 알림 1', r.code + '/' + S.aligo.length + '/' + (r.body.skipped || ''), '200/1/');
  const S2 = sendState(biz, { leaveSent: { 1: true } });
  const r2 = await SE.call(SE.SRC.alim, S2, body, 'drv');
  ck('[' + biz + '] 출발 알림이 갔으면 → 건너뜀(skipped left)', r2.body.skipped + '/' + S2.aligo.length, 'left/0');
}

console.log(NL + '════ ⑤ 앱 — 카드 단추 · 출발 알림 단추 · PIN 글 · 문답');
{
  const card = grab(CODE, 'renderDrive');
  ck('★ 카드 📞 — 학원·공공은 늘(`_acadPub||!LIVE_APP_ON`)', /\$\{s\.phone&&\(_acadPub\|\|!LIVE_APP_ON\)\?`<a href="tel:/.test(card), true);
  ck('  📞² 도 같다', /\$\{s\.phone2&&\(_acadPub\|\|!LIVE_APP_ON\)\?`<a href="tel:/.test(card), true);
  ck('★ 「곧도착」·「곧 도착+문자」 — 학원·공공 0(`!_acadPub`) · 물류·택배는 77-D 그대로', /\$\{s\.phone&&!_done&&!_acadPub&&!LIVE_APP_ON\?`<span onclick="event\.stopPropagation\(\);\$\{_drop\?'sendDropoffSoon':'sendArrivalSoon'\}/.test(card), true);
  ck('★ 하원 💬(하차완료 짝) — 뺐다(85-A 보완 · 하원 카드는 학원·공공에만 있다)', /sendDropoffDone\(\$\{s\.id\}\)" style="[^"]*">💬</.test(card), false);
  ck('  하원 「🏠 하차완료」는 남았다', /sendDropoffDone\(\$\{s\.id\}\)" style="[^"]*">🏠 하차완료</.test(card), true);
  /* ★ 92-G: 💬 는 위치 꺼짐 + 연락처 있음일 때만 — `(LIVE_APP_ON||!memberHasContact(s))?` 도 같은 뜻으로 받는다 */
  ck('  물류·택배 💬 는 77-D 그대로(`LIVE_APP_ON?`)', /\$\{\(?LIVE_APP_ON(\|\|!memberHasContact\(s\)\))?\?'':`<span onclick="event\.stopPropagation\(\);sendDeliveryDone/.test(card), true);
  ck('  `_acadPub` = 학원·공공', /const _acadPub=\(getBizType\(\)==='academy'\|\|getBizType\(\)==='public'\);/.test(card), true);
  ck('  `sendDropoffSoon` — 카드에서 부르는 길은 학원·공공(하원)뿐이라 이제 0 · 함수는 남김(묶음 다섯이 그 본문을 지킨다)',
    /function sendDropoffSoon\(/.test(CODE), true);
  const look = grab(CODE, 'shareBtnLook');
  ck('★ 단추 열림 = 위치 켬 또는 하원 단계(학원·공공)', /var live = !!LIVE_APP_ON \|\| drop;/.test(look), true);
  ck('  하원 단계 판정은 `isDropLeg()`(학원·공공만)', /var b = getBizType\(\), drop = isDropLeg\(\)/.test(look) && /function isDropLeg\(\)\{ return driveLeg==='dropoff' && \(getBizType\(\)==='academy'\|\|getBizType\(\)==='public'\); \}/.test(CODE), true);
  const sd = grab(CODE, 'sendDepartNotify');
  ck('★ 보내기 — 하원 단계는 위치 꺼짐에도 지나간다', /if\(!LIVE_APP_ON && !isDropLeg\(\)\)\{/.test(sd), true);
  /* ★ 90-M(v378): 그 거름은 차례 한 벌 `departOrderNow` 로 옮겼다(단추·완료가 같이 쓴다) — 뜻(하원 단계는 타는 «회원» 만)은 그대로 */
  ck('  하원 단계는 타는 «회원» 만 보낸다(`ridesDropToday`)', /if\(isDropLeg\(\)\) ids = ids\.filter\([^\n]*ridesDropToday\(mm, todayDay\(\)\)/.test(sd)
    || (/var ord = departOrderNow\(\)/.test(sd) && /return !isDropLeg\(\) \|\| ridesDropToday\(m, todayDay\(\)\);/.test(grab(CODE, 'departOrderNow'))), true);
  ck('  위치 꺼짐이면 「위치 없이」 줄을 안 적는다', /var note = \(LIVE_APP_ON && sum\.sent > sum\.live\)/.test(sd), true);
  /* PIN 결과 글 — `_padView` 를 돌려 본다 */
  const PV = new Function('var LEAVE_GAP_MIN=30; function fmtNum(n){return String(n);}' + NL + grab(CODE, '_padView') + NL + 'return _padView;')();
  ck('★ 타는 «회원» 하원 글', PV('out', true, '가', '08:10', '17:05', 0, { leaveWhy: 'rider', leaveSent: 0 }).sub, '17:05 하원 · 🚐 차량 하원 — 귀가 알림은 기사님 출발 때 가요');
  ck('★ 안 타는 «회원» 하원 글(보냄)', PV('out', true, '가', '08:10', '17:05', 0, { leaveWhy: '', leaveSent: 1 }).sub, '17:05 하원 · 귀가 알림을 보냈어요');
  ck('  알림 꺼짐·옛 서버(칸 없음) → 종전 글', PV('out', true, '가', '08:10', '17:05', 0, { leaveSent: 0 }).sub + '|' + PV('out', true, '가', '08:10', '17:05', 0, null).sub, '17:05 하원|17:05 하원');
  ck('  등원 글은 그대로', PV('in', false, '가', '08:10', '', 0, { leaveWhy: 'rider' }).sub, '08:10 도착');
  /* 문답 */
  const qa = (t) => { const i = APP.indexOf("t:'" + t + "'"); return i < 0 ? '' : APP.slice(i, APP.indexOf("'}", i)); };
  ck('★ 문답 「하원(귀가) 알림 켜기·끄기」 — 타는/안 타는 차이', /차량을 안 타는 «회원»/.test(qa('하원(귀가) 알림 켜기·끄기')) && /그날 차량을 타는 «회원»/.test(qa('하원(귀가) 알림 켜기·끄기')), true);
  ck('  문답 「출발 알림 보내기」 — 하원 귀가 출발 알림 지금부터', /하원 단계의 「🏠 귀가 출발 알림」은 지금부터 열려요/.test(qa('출발 알림 보내기 (옛 「📍 공유」)')), true);
  ck('  문답 「운행 중 완료·알림」 — 학원·공공 곧도착·하원 💬 없앰', /「곧도착」·「곧 도착\+문자」와 하원 카드의 💬 는 없앴어요/.test(qa('운행 중 완료·알림')), true);
  ck('  문답 수 그대로(88 → 88)', (LF(T.srcAt(THIS) || APP).match(/\{role:'(?:admin|driver|all)', keys:\[/g) || []).length,
    (LF(T.srcAt(OLD_REF)).match(/\{role:'(?:admin|driver|all)', keys:\[/g) || []).length);
  const ver = (/const APP_VERSION = (\d+);/.exec(LF(T.srcAt(THIS) || APP)) || [])[1];
  ck('`APP_VERSION` 347 = version.json', ver + '=' + JSON.parse(T.srcAt(THIS, 'version.json') || fs.readFileSync(COS_ROOT + '/version.json', 'utf8')).version, '347=347');
}

console.log(NL + '════ 흐름 표');
tbl.forEach((r) => console.log('  ' + r.join(' │ ')));

console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
console.log('※ 가짜 firebase-admin · 가짜 알리고 — 실서비스 Firestore 0 · 진짜 발송 0');
process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
