/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드91-X(v417) — 출발 알림톡 「⏰ 출발」 = 앱이 「보내기」를 누른 때(departAt)
   ① 서버(send-alimtalk mode:'depart') — 업종 넷 × 단계: departAt(지금 − 5분) → 본문 그 HH:MM · 없음·30분 넘게 앞·1분 넘게 뒤·다른 날 → 종전(보내는 때)
   ② 템플릿 글자 그대로 — 바뀐 것은 「⏰ 출발:」 뒤 값뿐(같은 자료로 departAt 있음·없음 본문 차이가 그 다섯 글자뿐)
   ③ 날짜·하루 한 번은 종전 now — departAt 이 있어도 두 번째 = 이미 받음
   ④ 앱 — departSend 가 첫 곳에 departAt(_departAt)을 싣고 다음 곳(완료 때)은 안 싣는다(소스)
   ⑤ 대조 — 28e861d 판 api 는 departAt 을 버린다(본문 = 보내는 때)
   ★ 가짜 Firestore·가짜 알리고 — 실서비스 Firestore 0 · 진짜 발송 0 · 키 값 0. */
const fs = require('fs');
const cp = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(62) + String(got).slice(0, 60) + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => String(x).replace(/\r\n/g, '\n');
const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
const REF_OLD = '28e861d';

(async () => {
  const SE = require('./sendenv.js');
  const NOW = Date.UTC(2026, 11, 2, 6, 0, 0);            /* KST 2026-12-02 15:00 · 수 */
  const DAYMS = 86400000, MIN = 60000;
  const D7 = ['월', '화', '수', '목', '금', '토', '일'];
  function seedS(biz) {
    const ORG = biz + '_acme';
    const S = SE.makeState({ now: NOW });
    S.liveOn = true;
    S.atReply = { code: 0, message: '성공', info: {} };
    S.smsReply = { result_code: 1, message: 'success', success_cnt: 1 };
    const MEM = [{ id: 1, name: '가하은', carId: 'car1', days: D7, phone: '010-1111-0001', location: '행복아파트 정문', lat: 37.45, lon: 126.7, invoice: '123', courier: '04' }];
    S.docs['users/OWNER'] = { orgId: ORG, bizType: biz, approved: true, withdrawn: false, paidUntil: NOW + 30 * DAYMS, plan: 'paid' };
    S.docs['users/drv_' + ORG + '_car1'] = { role: 'driver', driverOrg: ORG, ownerUid: 'OWNER', carId: 'car1' };
    S.docs['orgs/' + ORG + '/drivers/drv_' + ORG + '_car1'] = { carId: 'car1', ownerUid: 'OWNER', liveConsentAt: NOW };
    S.docs['orgs/' + ORG + '/data/members'] = { value: JSON.stringify(MEM) };
    S.docs['orgs/' + ORG + '/data/cars'] = { value: JSON.stringify([{ id: 'car1', name: '1호차', phone: '010-9999-0000' }]) };
    S.docs['orgs/' + ORG + '/data/orgDriver'] = { value: JSON.stringify({ name: '가온', bizType: biz, tel: '032-111-2222' }) };
    S.tokens = { drv: { uid: 'drv_' + ORG + '_car1', driver: true, org: ORG, carId: 'car1', firebase: { sign_in_provider: 'custom' } } };
    S.ORG = ORG;
    return S;
  }
  const bodyOf = (S) => { const x = S.aligo[S.aligo.length - 1]; if (!x) return ''; return String(x.form.get('message_1') || x.form.get('msg') || ''); };
  const timeOf = (t) => { const m = /(?:⏰ |- )(?:출발|귀가): (\d\d:\d\d)/.exec(t); return m ? m[1] : ''; };
  const dep = (src, S, leg, at) => { const b = { mode: 'depart', org: S.ORG, leg: leg, ids: ['1'] }; if (at !== undefined) b.departAt = at; return SE.call(src, S, b, 'drv'); };
  const CASES = [['academy', 'pick'], ['academy', 'drop'], ['public', 'pick'], ['public', 'drop'], ['logistics', 'depart'], ['delivery', 'depart']];

  console.log(NL + '════ ① 서버 — 「⏰ 출발」 = 누른 때');
  for (const [biz, leg] of CASES) {
    const tag = '[' + biz + ' · ' + leg + ']';
    const S = seedS(biz);
    const r = await dep(SE.SRC.alim, S, leg, NOW - 5 * MIN);
    const t1 = bodyOf(S);
    ck('★ ' + tag + ' departAt = 지금 − 5분 → 본문 14:55', r.code + '/' + r.body.sent + '/' + timeOf(t1), '200/1/14:55');
    const r2 = await dep(SE.SRC.alim, S, leg, NOW - 5 * MIN);
    ck('  ' + tag + ' 두 번째 = 이미 받음(하루 한 번은 종전 now)', r2.body.already + '/' + r2.body.sent, '1/0');
    /* ② 글자 — departAt 없는 판과 견줘 바뀐 곳은 시각 다섯 글자뿐 */
    const S0 = seedS(biz); await dep(SE.SRC.alim, S0, leg); const t0 = bodyOf(S0);
    ck('  ' + tag + ' departAt 없음 → 종전 보내는 때 15:00', timeOf(t0), '15:00');
    ck('  ' + tag + ' 템플릿 글자 그대로(시각만 다름)', t0.replace('15:00', '14:55') === t1 && t0.length === t1.length, true);
    for (const [why, at] of [['30분 넘게 앞', NOW - 31 * MIN], ['1분 넘게 뒤', NOW + 2 * MIN], ['다른 날', NOW - 16 * 3600 * 1000], ['숫자 아님', 'x']]) {
      const S3 = seedS(biz); await dep(SE.SRC.alim, S3, leg, at);
      ck('  ' + tag + ' ' + why + ' → 버리고 15:00', timeOf(bodyOf(S3)), '15:00');
    }
  }

  console.log(NL + '════ ④ 앱 — 첫 곳만 departAt');
  ck('departSend(ids, leg, carId, at) — at 이 있을 때만 departAt', /async function departSend\(ids, leg, carId, at\)\{[\s\S]{0,400}?if\(Number\(at\) > 0\) _b\.departAt = Number\(at\);/.test(APP), true);
  ck('첫 곳 보내기 = departSend(…, _departAt)', /sum = await departSend\(ids, leg, currentCarId, _departAt\);/.test(APP), true);
  ck('다음 곳(완료 때) = departSend(ids, leg, car) 그대로(at 0)', /var r = await departSend\(ids, leg, car\);/.test(APP), true);

  console.log(NL + '════ ⑤ 대조 — ' + REF_OLD + ' 판 api');
  const OLD = LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + REF_OLD + ':api/send-alimtalk.js', { maxBuffer: 16 << 20 }));
  {
    const S = seedS('logistics');
    await dep(OLD, S, 'depart', NOW - 5 * MIN);
    ck('★ 옛 판은 departAt 을 버린다 → 15:00(고치기 전 재현)', timeOf(bodyOf(S)), '15:00');
  }

  console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 가짜 Firestore·가짜 알리고 — 실서비스 Firestore 0 · 진짜 발송 0 · 키 값 0');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('ERR', (e && e.stack) || e); process.exit(1); });
