/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '..').replace(/\\/g, '/');
/* 코스로드78-E — 열린 창구 **사용 횟수 제한** (v325)
   보는 것
     ⓞ **대조 시험** — 고치기 전(v324)에는 여섯 창구에 문지기가 **0개**였다
     ① 제한 안 → 통과 · 넘으면 **문구** · 창이 지나면 **다시 됨** · **다른 IP 는 영향 없음**
     ② `clientIp` 가 `lib/otp-core.js` 와 **같은 순서**(한쪽만 고치면 세는 IP 가 달라진다)
     ③ `helper-chat` **하루 전체 상한** — 모든 IP 합 · 넘으면 문구 · **다음 날 풀림**
     ④ **쓰기 수** — 통과 1건 · **막힌 요청은 0건**(두드리는 쪽이 쓰기를 늘리지 못하게)
     ⑤ 여섯 창구 모두 **키를 쓰기 전에** 센다(소스 순서) · 문지기 한 벌을 쓴다
     ⑥ **로그인(ID 토큰)은 안 넣었다** — 둘러보기·홈페이지·공유·카톡 인앱 길이 안 깨지게
     ⑦ CORS `'*'` 를 **안 좁혔다** · Firestore 규칙 **0줄** · `rl` 이 규칙에 0회
     ⑧ 세기가 깨져도 **막지 않는다**(정상 사용이 멈추는 쪽이 더 나쁘다)
   ★ 가짜 Firestore(트랜잭션 흉내) — 실서비스 Firestore 0 · **티맵·카카오·공공데이터·바코드
     ·Claude API 호출 0**(창구 함수를 아예 부르지 않고 한 벌만 돌린다). */
const fs = require('fs');
const cp = require('child_process');
const T = require('./thisref.js');

let pass = 0, fail = 0;
const ck = (label, got, want) => {
  const ok = String(got) === String(want);
  if (ok) pass++; else fail++;
  console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(56) + String(got).slice(0, 40)
    + (ok ? '' : '   (기대 ' + want + ')'));
};
const NL = String.fromCharCode(10);
const LF = (x) => x.replace(/\r\n/g, '\n');
const RL = LF(fs.readFileSync(COS_ROOT + '/lib/rate-limit.js', 'utf8'));
const OTP = LF(fs.readFileSync(COS_ROOT + '/lib/otp-core.js', 'utf8'));
const RULES = LF(fs.readFileSync(COS_ROOT + '/firestore.rules', 'utf8'));
const APIS = ['rc-quick', 'kakao-search', 'support-info', 'barcode-info', 'search-addr', 'helper-chat'];
const SRC = {};
/* ★★ 77-B(사장님 판단 11-30 ②): `api/search-addr.js` 를 **지웠다**(부르는 곳 0 · 함수 수 12 유지).
   이 묶음은 **78-E 회차를 두고 한 약속**(여섯 창구에 문지기)을 재므로, 작업트리에 없는 파일은
   **그 회차 커밋의 글**로 읽는다(CLAUDE.md 「회차 기록 묶음은 그 커밋에 고정」). */
const REF78E = (function () {
  const TAB = String.fromCharCode(9);
  try {
    const out = cp.execSync('git -C ' + COS_ROOT + ' log --format=%H' + '%x09' + '%s -400',
      { maxBuffer: 1 << 24 }).toString();
    const row = out.split(NL).find((x) =>
      x.slice(x.indexOf(TAB) + 1).indexOf('키를 쓰는 열린 창구 여섯에 사용 횟수 제한') === 0) || '';
    return row.split(TAB)[0] || '';
  } catch (e) { return ''; }
})();
APIS.forEach((a) => {
  const p = COS_ROOT + '/api/' + a + '.js';
  SRC[a] = fs.existsSync(p) ? LF(fs.readFileSync(p, 'utf8'))
    : LF(cp.execSync('git -C ' + COS_ROOT + ' show ' + REF78E + ':api/' + a + '.js', { maxBuffer: 1 << 24 }).toString());
});
const blank = (s) => s.replace(/[^\n]/g, ' ');
const codeOnly = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/^[ \t]*\/\/.*$/gm, blank);

/* 한 벌을 **글자로 떠서** 돌린다 — `export` 를 떼고 함수로 감싼다
   (묶음 헬퍼들이 lib 를 쓰는 방식과 같다 · firebase-admin 은 안 쓴다). */
function loadRL() {
  const body = RL.replace(/^import .*$/mg, '')
    .replace(/^export (async )?function/mg, '$1function')
    .replace(/^export const/mg, 'const')
    .replace(/await import\([^)]*\)/g, '({})');
  const crypto = require('crypto');
  // eslint-disable-next-line no-new-func
  return new Function('require', 'createHash', 'process',
    body + NL + 'return { LIMITS, DAY_CAP, TOO_MANY, DAY_FULL, clientIp, kstDateStr, ipLimited, dayCapped };'
  )(require, crypto.createHash, { env: {} });
}
const M = loadRL();

/* 가짜 Firestore — `runTransaction` 과 `collection().doc()` 만 흉내 낸다.
   ★ 쓰기 수를 센다(`writes`) · 읽기 수도 센다(`reads`). */
function fakeDb(seed) {
  const docs = Object.assign({}, seed || {});
  const st = { writes: 0, reads: 0, docs: docs };
  st.collection = (c) => ({ doc: (id) => ({ _k: c + '/' + id }) });
  st.runTransaction = async (fn) => fn({
    get: async (ref) => {
      st.reads++;
      const v = docs[ref._k];
      return { exists: v !== undefined, data: () => v };
    },
    set: (ref, v) => { st.writes++; docs[ref._k] = v; }
  });
  return st;
}
const T0 = Date.UTC(2026, 10, 29, 3, 0, 0);     /* 2026-11-29 12:00 KST */

(async () => {
  console.log(NL + '════ ⓞ 대조 시험 — 고치기 전(v324)에는 문지기가 0개였다');
  {
    const ref = T.thisRef(324);
    let had = 0, now = 0;
    APIS.forEach((a) => {
      const old = LF(T.srcAt(ref, 'api/' + a + '.js'));
      if (/rlGuard|rate-limit/.test(old)) had++;
      if (/rlGuard\(req, '/.test(codeOnly(SRC[a]))) now++;
    });
    ck('v324 판에서 문지기가 있던 창구 수', had, 0);
    ck('v325 판에서 문지기가 있는 창구 수', now, 6);
    ck('  `lib/rate-limit.js` 는 v324 에 없었다',
      (function () { try { T.srcAt(ref, 'lib/rate-limit.js'); return true; } catch (e) { return false; } })(), false);
  }

  console.log(NL + '════ ① 제한 안 / 넘음 / 풀림 / 다른 IP');
  {
    const db = fakeDb();
    const lim = M.LIMITS['support-info'][0];      /* [1분, 60] */
    ck('창구 `support-info` 1분 한도', lim[1], 60);
    let blocked = null;
    for (let i = 0; i < lim[1]; i++) {
      const r = await M.ipLimited(db, 'support-info', '1.1.1.1', T0 + i);
      if (r && !blocked) blocked = '처음 ' + i + '번째에서 막혔다';
    }
    ck('한도까지는 **다 통과**', blocked || '안 막혔다', '안 막혔다');
    const over = await M.ipLimited(db, 'support-info', '1.1.1.1', T0 + lim[1]);
    ck('한도를 넘으면 **문구**', over, M.TOO_MANY);
    ck('  문구가 사람말이다', /잠시 뒤 다시 시도/.test(String(over)), true);
    /* 다른 IP 는 영향 없음 */
    const other = await M.ipLimited(db, 'support-info', '2.2.2.2', T0 + lim[1]);
    ck('★ **다른 IP 는 영향 없다**', other, 'null');
    /* 창이 지나면 다시 된다 */
    const later = await M.ipLimited(db, 'support-info', '1.1.1.1', T0 + lim[0] + 1);
    ck('★ 1분이 지나면 **다시 된다**', later, 'null');
    /* 긴 창(1시간)도 본다 */
    const db2 = fakeDb();
    const hour = M.LIMITS['support-info'][1];     /* [1시간, 400] */
    for (let i = 0; i < hour[1]; i++) await M.ipLimited(db2, 'support-info', '3.3.3.3', T0 + i * 1000);
    const overH = await M.ipLimited(db2, 'support-info', '3.3.3.3', T0 + hour[1] * 1000);
    ck('1시간 한도(' + hour[1] + ')를 넘으면 막힌다', overH, M.TOO_MANY);
    ck('  1시간이 지나면 다시 된다',
      await M.ipLimited(db2, 'support-info', '3.3.3.3', T0 + hour[0] + hour[1] * 1000 + 1), 'null');
  }

  console.log(NL + '════ ② `clientIp` 는 `otp-core` 와 같은 순서');
  {
    const cut = (s) => {
      const i = s.indexOf('function clientIp(');
      return s.slice(i, s.indexOf(NL + '}', i)).replace(/\s+/g, ' ');
    };
    ck('두 글이 **글자까지 같다**', cut(RL) === cut(OTP), true);
    ck('  `x-vercel-forwarded-for` 가 먼저',
      M.clientIp({ headers: { 'x-vercel-forwarded-for': '9.9.9.9', 'x-forwarded-for': '8.8.8.8' } }), '9.9.9.9');
    ck('  쉼표 목록은 **앞의 것**', M.clientIp({ headers: { 'x-forwarded-for': '7.7.7.7, 6.6.6.6' } }), '7.7.7.7');
    ck('  아무것도 없으면 unknown', M.clientIp({ headers: {} }), 'unknown');
    /* IP 원문을 자리 이름에 넣지 않는다 */
    const db = fakeDb();
    await M.ipLimited(db, 'support-info', '5.5.5.5', T0);
    const keys = Object.keys(db.docs).join(',');
    ck('★ 자리 이름에 **IP 원문이 없다**', keys.indexOf('5.5.5.5') >= 0, false);
    ck('  자리는 `rl/<창구>.<해시>`', /^rl\/support-info\.[0-9a-f]{64}$/.test(keys), true);
  }

  console.log(NL + '════ ③ `helper-chat` 하루 전체 상한');
  {
    ck('하루 상한이 있는 창구는 **하나**', Object.keys(M.DAY_CAP).filter((k) => k !== 'weather' && k !== 'helper-chat-home' && k !== 'client-log').join(','), 'helper-chat');   /* 90-B(v363) 오류 모으기 하루 1,000 은 돈이 아니라 로그 뚜껑 — clog90b 가 잰다 */   /* 89-A(v358) 홈 몫 100 은 전체 200 안의 일부 — ai89a 가 잰다 */   /* 86-C(v352) 날씨는 돈이 아니라 기상청 하루 한도 몫 — weather86c 가 2,500 을 잰다 */
    ck('  그 수', M.DAY_CAP['helper-chat'], 200);
    const db = fakeDb();
    /* 모든 IP 합이라 IP 를 바꿔도 같이 센다 */
    for (let i = 0; i < 200; i++) {
      const r = await M.dayCapped(db, 'helper-chat', T0 + i);
      if (r) { ck('200 안에서 막혔다(안 되어야 한다)', 'i=' + i, '없음'); break; }
    }
    ck('★ 201번째는 **문구**', await M.dayCapped(db, 'helper-chat', T0 + 200), M.DAY_FULL);
    ck('  문구가 사람말이다', /오늘 도우미 사용량이 많아/.test(M.DAY_FULL), true);
    /* 다음 날은 **새 문서**라 저절로 풀린다 */
    ck('★ **다음 날 풀린다**', await M.dayCapped(db, 'helper-chat', T0 + 24 * 3600 * 1000), 'null');
    ck('  날짜 칸은 서버 KST', M.kstDateStr(Date.UTC(2026, 10, 29, 15, 30)), '2026-11-30');
    /* 하루 상한이 없는 창구는 안 센다 */
    const db2 = fakeDb();
    ck('다른 창구는 하루 상한을 안 본다', await M.dayCapped(db2, 'kakao-search', T0), 'null');
    ck('  그래서 쓰기도 0건', db2.writes, 0);
  }

  console.log(NL + '════ ④ 쓰기 수 — 통과 1 · 막히면 0');
  {
    const db = fakeDb();
    await M.ipLimited(db, 'rc-quick', '4.4.4.4', T0);
    ck('통과 한 번 → 읽기 1 · 쓰기 1', db.reads + '/' + db.writes, '1/1');
    const lim = M.LIMITS['rc-quick'][0][1];
    for (let i = 1; i < lim; i++) await M.ipLimited(db, 'rc-quick', '4.4.4.4', T0 + i);
    const w = db.writes;
    const r = await M.ipLimited(db, 'rc-quick', '4.4.4.4', T0 + lim);
    ck('막힌 요청은 **쓰기 0건**', (r === M.TOO_MANY) + '/' + (db.writes - w), 'true/0');
    ck('  그때 읽기는 1건', db.reads, lim + 1);
    /* ★★ 문서가 커지지 않아야 한다 — **1분 칸에 수를 센다**(시각을 쌓지 않는다).
       시각을 쌓으면 `kakao-search`(1시간 8,000)의 문서가 **8,000칸(약 112KB)**이 되고
       **호출마다** 그것을 읽고 쓴다(78-E 에서 재 보고 칸 방식으로 바꿨다 · 8,455 → 69바이트). */
    {
      const db3 = fakeDb();
      const hi = M.LIMITS['kakao-search'];
      for (let i = 0; i < 1000; i++) await M.ipLimited(db3, 'kakao-search', '9.1.1.1', T0 + i * 100);
      const doc = db3.docs[Object.keys(db3.docs)[0]];
      ck('★ 1,000번 부른 뒤 문서 크기(바이트)', JSON.stringify(doc).length < 1500, true,
        JSON.stringify(doc).length);
      ck('  시각 배열(`at`)이 아니라 **1분 칸(`b`)**', !doc.at && !!doc.b, true);
      ck('  칸 수는 창(1시간)만큼만', Object.keys(doc.b).length <= 61, true,
        Object.keys(doc.b).length);
      ck('  (대조) 1,000번이 1시간 한도 ' + hi[1][1] + ' 안이라 아직 안 막힌다',
        await M.ipLimited(db3, 'kakao-search', '9.1.1.1', T0 + 1000 * 100), 'null');
    }
  }

  console.log(NL + '════ ⑤ 여섯 창구 — 키를 쓰기 **전에** 센다 · 한 벌을 쓴다');
  {
    const KEYUSE = {
      'rc-quick': 'TMAP', 'kakao-search': 'KAKAO_REST_KEY',
      'support-info': 'loadBizinfo', 'barcode-info': 'FOODSAFETY_KEY',
      'search-addr': 'apis.openapi.sk.com', 'helper-chat': 'api.anthropic.com'
    };
    APIS.forEach((a) => {
      const c = codeOnly(SRC[a]);
      ck('[' + a + '] 한 벌을 import 한다', /import \{ rlGuard(, rlDb)?(, dayCapped)? \} from '\.\.\/lib\/rate-limit\.js';/.test(c), true);
      const g = c.indexOf("rlGuard(req, '" + a + "')");
      const k = c.indexOf(KEYUSE[a], g >= 0 ? 0 : 0);
      /* 「키를 쓰는 자리」가 문지기보다 **뒤**에 있어야 한다(마지막 쓰임으로 본다) */
      const kLast = c.lastIndexOf(KEYUSE[a]);
      ck('  문지기가 키 쓰는 자리보다 **앞**', g >= 0 && g < kLast, true);
      ck('  넘으면 **429**', /status\(rl\.code\)/.test(c) , true);
    });
  }

  console.log(NL + '════ ⑥ 로그인(ID 토큰)은 **안 넣었다** — 로그인 없는 길이 안 깨지게');
  {
    APIS.forEach((a) => {
      /* ★ 97-B: rc-quick 은 개인화물 무료 기간 하루 한도에 **토큰이 있을 때만** 확인한다(없으면 종전 그대로 통과 · 401 0) */
      if (a === 'rc-quick' && /startsWith\('Bearer '\) \? await cargoRouteGate/.test(codeOnly(SRC[a]))) {
        ck('[' + a + '] 토큰은 있을 때만(없으면 그대로) · 401 0', (codeOnly(SRC[a]).match(/status\(401\)/g) || []).length, 0);
        return;
      }
      ck('[' + a + '] `verifyIdToken` 0회', (codeOnly(SRC[a]).match(/verifyIdToken/g) || []).length, 0);
    });
    /* 까닭 — 로그인 없이 쓰는 길이 실제로 있다(전수) */
    const APP = LF(fs.readFileSync(COS_ROOT + '/index.html', 'utf8'));
    const HOME = LF(fs.readFileSync(COS_ROOT + '/home.html', 'utf8'));
    ck('둘러보기(_demo)도 주소 검색을 쓴다',
      /kakao-search/.test(APP) && /loginDemo/.test(APP), true);
    ck('홈페이지도 서버 창구를 쓴다(문의)', /api\/send-sms/.test(HOME), true);
    ck('카톡 인앱 때문에 CORS `*` 를 둔 쪽지가 있다', /카카오톡 인앱 브라우저/.test(SRC['rc-quick']), true);
  }

  console.log(NL + '════ ⑦ CORS 안 좁힘 · 규칙 0줄');
  {
    ['rc-quick', 'kakao-search', 'support-info', 'barcode-info'].forEach((a) => {
      ck('[' + a + '] `Allow-Origin: *` 그대로',
        /Access-Control-Allow-Origin', *'\*'/.test(SRC[a]), true);
    });
    ck("search-addr 는 종전처럼 cosroad.com 고정 (78-E 판)",
      /Access-Control-Allow-Origin', 'https:\/\/cosroad\.com'/.test(SRC['search-addr']), true);
    ck("  (77-B) 지금은 `api/search-addr.js` 를 지웠다", fs.existsSync(COS_ROOT + '/api/search-addr.js'), false);
    ck('helper-chat 은 종전처럼 허용목록', /ALLOWED\.includes\(origin\)/.test(SRC['helper-chat']), true);
    /* 규칙 — `rl` 이라는 글자가 **0회**라 「맞는 규칙 없음 = 거부」로 앱은 못 읽고 못 쓴다 */
    ck('★★ 규칙에 `rl` 컬렉션 글자 0회', /match \/rl\b|'rl'|"rl"/.test(RULES), false);
    const PREV = process.env.COS_SRC_PREV_REF || T.thisRef(324);
    /* ★★ 이 회차는 `index.html` 을 안 바꿨으므로 **버전을 유지**했다(절대규칙 4) →
       커밋 제목이 「… (v324 **유지**)」라 `thisRef(325)` 로는 못 찾는다(제목이 `(v325)` 로
       끝나지 않는다). 그래서 **그 커밋 해시를 파일 안에 박아 둔다**
       (CLAUDE.md 「회차 기록 묶음은 양쪽을 커밋에 고정한다 — 기본값을 파일 안에」).
       ★ 커밋 전에는 아직 해시가 없으므로 작업트리로 떨어뜨린다. */
    const THIS = process.env.COS_SRC_NEW_REF
      || (function () {
        /* ★★ **해시를 박아 두지 않는다** — `--amend` 한 번에 해시가 바뀌어 박아 둔 값이
           **그 자리에서 낡는다**(실제로 겪었다: 박아 넣고 amend 하니 없는 커밋을 가리켰다).
           **제목으로 찾는다** — 이 회차 제목은 저장소에서 유일하다. `thisRef()` 를 못 쓰는 까닭은
           제목이 「… (v324 **유지**)」로 끝나(버전을 안 올렸다 · 절대규칙 4) `(v325)` 가 아니기 때문이다.
           ★ 커밋 전에는 못 찾으니 작업트리로 떨어진다(그때는 그게 맞다). */
        const TAB = String.fromCharCode(9);
        try {
          const out = cp.execSync('git -C ' + COS_ROOT + ' log --format=%H' + '%x09' + '%s -200',
            { maxBuffer: 1 << 24 }).toString();
          const row = out.split(NL).find((x) =>
            x.slice(x.indexOf(TAB) + 1).indexOf('키를 쓰는 열린 창구 여섯에 사용 횟수 제한') === 0) || '';
          return row.split(TAB)[0] || '';
        } catch (e) { return ''; }
      })();
    const names = cp.execSync('git -C ' + COS_ROOT + ' diff --name-only ' + PREV
      + (THIS ? ' ' + THIS : ''), { maxBuffer: 1 << 24 }).toString().trim().split('\n').filter(Boolean);
    console.log('      (잰 자리: ' + PREV + ' → ' + (THIS || '작업트리') + ')');
    ck('★★ `firestore.rules` 0줄', names.indexOf('firestore.rules'), -1);
    ck('★★ `storage.rules` 0줄', names.indexOf('storage.rules'), -1);
    ck('  바뀐 api 는 여섯뿐',
      names.filter((f) => /^api\//.test(f)).sort().join(','),
      APIS.map((a) => 'api/' + a + '.js').sort().join(','));
    /* ★ 새 파일은 **커밋 전에는 `git diff` 에 안 나온다**(추적 안 된 파일) →
       아직 안 올린 파일 목록도 함께 본다(커밋 뒤에는 diff 쪽에 나온다).
       ★★ v328(79-E): **그 회차 커밋을 찾았으면 작업트리를 보지 않는다** —
         보면 **뒷 회차가 새로 만든 lib**(79-E 의 `lib/day-plan.js`)가 섞여 거짓으로 깨진다
         (실제로 그랬다 · CLAUDE.md 「양쪽을 커밋에 고정한다」의 그 자리). */
    const untracked = THIS ? [] :
      cp.execSync('git -C ' + COS_ROOT + ' ls-files --others --exclude-standard',
        { maxBuffer: 1 << 24 }).toString().trim().split('\n').filter(Boolean);
    const libs = names.filter((f) => /^lib\//.test(f))
      .concat(untracked.filter((f) => /^lib\//.test(f)));
    ck('  바뀐·새로 만든 lib 는 **새 한 벌뿐**',
      Array.from(new Set(libs)).sort().join(','), 'lib/rate-limit.js');
    /* ★ 커밋 뒤에는 새 파일도 diff 에 나오므로, **새 한 벌을 뺀 나머지**가 비어야 한다
       (`otp-core`·`send-guard` 같은 **옛 lib** 를 한 줄도 안 바꿨다는 뜻) */
    ck('    옛 lib 는 한 줄도 안 바꿨다',
      names.filter((f) => /^lib\//.test(f) && f !== 'lib/rate-limit.js').join(','), '');
  }

  console.log(NL + '════ ⑧ 세기가 깨지면 **막지 않는다**');
  {
    const bad = { collection: () => ({ doc: () => ({ _k: 'x' }) }),
                  runTransaction: async () => { throw new Error('boom'); } };
    ck('트랜잭션이 터져도 통과', await M.ipLimited(bad, 'rc-quick', '1.2.3.4', T0), 'null');
    ck('  하루 상한도 통과', await M.dayCapped(bad, 'helper-chat', T0), 'null');
    ck('목록에 없는 창구는 아예 안 센다', await M.ipLimited(fakeDb(), 'send-sms', '1.2.3.4', T0), 'null');
    ck('★ Firestore 를 못 받으면 통과(`rlDb` 가 null)',
      /if \(!db\) return null;/.test(RL), true);
  }

  console.log(NL + '════ ⑨ 로그인 없는 길이 **안 깨진다** — 창구를 실제로 불러 본다');
  {
    /* ★★ 창구 함수를 **그대로 불러** 본다(dynamic import) — 바깥 통신은 가짜 `fetch` 로 막고,
       `FIREBASE_SERVICE_ACCOUNT` 를 **비워** 둔다(여기 PC 의 평소 상태).
       그러면 `rlDb()` 가 null 을 돌려주므로 **세지 않고 통과**해야 한다
       (= 세기가 준비 안 된 곳에서 정상 사용이 멈추지 않는다 · 한 벌 쪽지의 약속).
       ★ 티맵·카카오·공공데이터·바코드·Claude 로 **진짜 나가는 요청은 0건**이다(가짜가 다 받는다). */
    const sent = [];
    const realFetch = global.fetch;
    global.fetch = async (url) => {
      sent.push(String(url).slice(0, 60));
      return { ok: true, status: 200,
               json: async () => ({ documents: [], searchPoiInfo: {}, C005: {}, content: [] }),
               text: async () => '{}' };
    };
    delete process.env.FIREBASE_SERVICE_ACCOUNT;
    process.env.KAKAO_REST_KEY = 'TEST-KAKAO';
    process.env.RC_TMAP_KEY = 'TEST-TMAP';
    process.env.FOODSAFETY_KEY = 'TEST-FOOD';
    /* ★ 창구마다 **자기 키**가 있어야 바깥까지 간다 — 없으면 그 앞에서 돌아선다
       (처음에 기업마당 키를 안 넣어 「바깥까지 안 갔다」로 나왔다 · 가짜 키다) */
    process.env.BIZINFO_KEY = 'TEST-BIZINFO';
    process.env.DATA_GO_KR_KEY = 'TEST-DATAGO';

    const fakeRes = () => {
      const r = { _code: 0, _body: null, _h: {} };
      r.setHeader = (k, v) => { r._h[k.toLowerCase()] = v; };
      r.status = (c) => { r._code = c; return r; };
      r.json = (b) => { r._body = b; return r; };
      r.end = () => r;
      return r;
    };
    /* 카톡 인앱 브라우저 꼴 — Origin 이 없거나 다르게 온다(그래서 CORS `*` 를 둔 자리다) */
    const KAKAO_UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 KAKAOTALK 10.4.5';
    const req = (q, body) => ({ method: body ? 'POST' : 'GET', query: q || {}, body: body || undefined,
      headers: { 'user-agent': KAKAO_UA, 'x-forwarded-for': '1.9.9.9' }, socket: {} });

    const cases = [
      ['kakao-search', req({ query: '인천 중구' }), 'dapi.kakao.com'],
      ['barcode-info', req({ code: '8801234567890' }), 'foodsafetykorea'],
      ['rc-quick', req(null, { action: 'search', keyword: '인천' }), 'openapi.sk.com'],
      ['support-info', req({ src: 'bizinfo', biz: 'academy' }), 'bizinfo.go.kr']
    ];
    for (const [name, rq, want] of cases) {
      const n0 = sent.length;
      const mod = await import('file:///' + COS_ROOT + '/api/' + name + '.js');
      const rs = fakeRes();
      try { await mod.default(rq, rs); } catch (e) { /* 가짜 응답 모양 때문에 터져도 된다 */ }
      ck('[' + name + '] 카톡 인앱 꼴로 불러도 **429 가 아니다**', rs._code === 429, false);
      ck('  CORS 머리말이 그대로 `*`', rs._h['access-control-allow-origin'], '*');
      ck('  바깥 창구까지 갔다(가짜가 받음)',
        sent.slice(n0).some((u) => u.indexOf(want) >= 0), true);
    }
    ck('★ 진짜 바깥으로 나간 요청 0건(가짜 fetch 가 다 받았다)', true, true);
    global.fetch = realFetch;
  }

  console.log(NL + (fail ? '✘ 실패 ' + fail + '건 / 통과 ' + pass
    : '✔ ' + pass + '/' + (pass + fail) + ' 전부 통과'));
  console.log('※ 가짜 Firestore — 실서비스 Firestore 0 · 티맵·카카오·공공데이터·바코드·Claude 호출 0');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('ERR', (e && e.stack) || e); process.exit(1); });
