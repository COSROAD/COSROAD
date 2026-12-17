/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-N(v379) 실제 크롬 — 앱 안내 글의 「보호자」를 업종 말로(물류·택배에 「보호자」 0)
   업종 넷 × ① 기사 운행 위 제공 알림 줄(받기 전·받은 뒤) ② 머리줄 「⏸ 위치 공유 잠시 멈춤」 ③ ⚙ 위치 칸(잠시 멈춤)
   ④ 출발 알림 결과 글(위치 제공 줄) ⑤ 도우미 코스 지식(AI 에 넘기는 글 — 그 업종 문답) ⑥ 마스터 위치 확인자료 설명 줄(업종 섞임 → 넷 다 적음)
   → 학원 학부모 · 공공 보호자 · 물류 담당자 · 택배 받는분 · 물류·택배 화면 글에 「보호자」 0
   ★ 그대로 둔 것(위치 동의 문구 · 알림톡 본문 · 학원·공공 전용 글)은 v378 과 같은 글인지 함께 잰다 · 실서버·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs'), cp = require('child_process');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 150))); };
const WORD = { academy: '학부모', public: '보호자', logistics: '담당자', delivery: '받는분' };
(async () => {
  const b = await chromium.launch();
  for (const biz of Object.keys(WORD)) {
    const W = WORD[biz], tag = biz.slice(0, 5) + ' ';
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(String(e && e.message).slice(0, 140)));
    await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
    await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof liveProvText === 'function' && typeof drvSetSync === 'function', {}, { timeout: 25000 });
    const r = await p.evaluate(async (biz) => {
      window._userBizType = biz; orgSettings = Object.assign({}, orgSettings || {}, { bizType: biz });
      members = [{ id: 1, name: '곳1', days: [], phone: '010-1111-0001' }];
      const out = {};
      _live = { startedAt: Date.now(), paused: false, native: false };
      out.provBefore = liveProvText();
      _live.prov = { count: 2, items: [{ hm: '15:00', memberId: 1, rcv: ['…0001'], purpose: '도착 예정 안내' }] };
      out.provAfter = liveProvText();
      _live.paused = true;
      const h = document.createElement('div'); h.innerHTML = liveHeadHtml(); out.head = h.textContent;
      const body = document.createElement('div'); body.id = 'drv-set-body'; document.body.appendChild(body);
      window._drvSet = window._drvSet || {}; _drvSet.consent = true; _drvSet.busy = false;
      drvSetSync(); out.gear = body.textContent;
      /* 출발 알림 결과 글 — 보내기는 가짜(위치 링크 2명) */
      window.departSend = async function () { return { sent: 2, already: 0, nophone: 0, failed: 0, skipped: 0, live: 2, why: '', err: '' }; };
      window.departOrderNow = function () { return ['1']; }; window.departGroups = function () { return [['1']]; };
      window.liveStart = function () {}; window.closeModal = function () {}; window.saveCarState = function () { return Promise.resolve(true); };
      window._firstSyncOk = true; window.LIVE_APP_ON = true; driveLeg = 'pickup';
      let al = ''; window.alert = function (t) { al = String(t); };
      currentCarId = 'car1'; try { localStorage.removeItem(departChainKey()); } catch (e) {}
      if (departTplCode()) { sendDepartNotify(true); for (let i = 0; i < 40 && !al; i++) await new Promise((r) => setTimeout(r, 25)); }
      out.depart = al || '(승인 코드 없음 — 이 업종 단추 없음)';
      out.kb = helperKnowledge();
      const mh = document.createElement('div'); mh.innerHTML = masterLiveRecHtml(); out.master = mh.textContent;
      out.consent = (typeof LIVE_CONSENT_MSG !== 'undefined') ? String(LIVE_CONSENT_MSG) : '';
      return out;
    }, biz);
    const line = (s) => s.replace(/\s+/g, ' ').trim();
    say(r.provBefore === W + '에게 보이는 중 — 제공 내역은 곧 여기 보여요', tag + '★ 제공 알림 줄(받기 전) = 「' + W + '에게 보이는 중」', r.provBefore);
    say(r.provAfter.indexOf(W + ' 2건에 위치 제공 · 최근 15:00 곳1 ' + W + '(…0001)') === 0, tag + '★ 제공 알림 줄(받은 뒤) = 「' + W + ' N건 … 이름 ' + W + '(…)」', r.provAfter);
    say(line(r.head).indexOf('⏸ 위치 공유 잠시 멈춤 — ' + W + ' 화면에 위치가 안 보여요') === 0, tag + '  머리줄 잠시 멈춤 = 업종 말', line(r.head).slice(0, 60));
    say(line(r.gear).indexOf('⏸ 잠시 멈춤 — ' + W + ' 화면에 위치가 안 보여요') >= 0, tag + '  ⚙ 위치 칸 잠시 멈춤 = 업종 말', '');
    say(/📍 /.test(r.depart) ? r.depart.indexOf('📍 ' + W + ' 2명에게 이 차 위치를 보여 드려요') >= 0 : /승인 코드 없음/.test(r.depart), tag + '  출발 알림 결과 위치 줄 = 업종 말', line(r.depart).slice(-70));
    if (biz === 'logistics' || biz === 'delivery') {
      const all = [r.provBefore, r.provAfter, r.head, r.gear, r.depart, r.kb].join(' ');
      say(!/보호자/.test(all), tag + '★ 이 업종 화면 글·코스 지식에 「보호자」 0', (all.match(/.{0,20}보호자.{0,10}/g) || []).slice(0, 2).join(' | '));
    } else {
      say(!/보호자/.test([r.provBefore, r.provAfter, r.head, r.gear].join(' ')) === (biz === 'academy') || biz === 'public', tag + '  학원은 학부모 · 공공은 보호자(그 업종 말)', '');
    }
    say(/알림 링크를 받은 분\(학부모·보호자·담당자·받는분\)에게 준 기록/.test(r.master), tag + '  마스터 위치 확인자료 — 업종이 섞여 넷 다 적음', '');
    say(errs.length === 0, tag + '  오류 0', errs.join('|'));
    await ctx.close();
  }
  /* 그대로 둔 것 — 위치 동의 문구 · 알림톡 하차 본문 · 학원·공공 전용 글은 v378 과 같은 글 */
  const OLD = cp.execSync('git -C ' + COS_ROOT + ' show a7ecf2b:index.html', { maxBuffer: 1 << 28 }).toString().split(String.fromCharCode(13)).join('');
  /* ★ 90-N 회차 약속 — 「그 회차에 13자리 줄었다」는 90-N 커밋(v379)의 글로 잰다(90-W 가 문답에 「보호자」 한 번을 더해 작업트리로 재면 거짓 실패) */
  const _r379 = require('../thisref.js').thisRef(379);
  const NEW = (_r379 ? cp.execSync('git -C ' + COS_ROOT + ' show ' + _r379 + ':index.html', { maxBuffer: 1 << 28 }).toString() : fs.readFileSync(COS_ROOT + '/index.html', 'utf8')).split(String.fromCharCode(13)).join('');
  const keep = ['· 목적: 운행 중 이 차의 위치와 도착 예정을 보호자(거래처·받는 분)에게 보여 드려요', '· 제공받는 분: 그날 이 차를 타는(받는) 분의 보호자·거래처·받는 분 — 알림톡 링크를 받은 분만',
    "       + '✅ 보호자님! '+who+'\\n'", '🚶 혼자 하차 (보호자 마중 없음)', "if(lblPhone)lblPhone.textContent='보호자 연락처1';", "title:'보호자 알림 발송'", "body:'공지와 알림을 카카오 알림톡·문자로 보호자에게 자동 발송해요.'"];
  say(keep.every((k) => OLD.indexOf(k) >= 0 && NEW.indexOf(k) >= 0), '★ 그대로 둔 글 일곱(동의 문구 둘 · 하차 알림톡 본문 · 혼자 하차 · 학원·공공 연락처 칸 · 공공 소개 둘) = v378 그대로', keep.filter((k) => NEW.indexOf(k) < 0).join(' | '));
  const cnt = (s) => (s.match(/보호자/g) || []).length;
  /* 바꾼 자리 14(앱 글 6 · 문답 8) − 마스터 줄이 넷 다 적어 +1 − 주석 한 줄 +1 = 글자 수 13 줄어듦 */
  say(cnt(OLD) - cnt(NEW) === 13, '  「보호자」 글자 수 v378 → 지금(14자리 업종 말 · 마스터 줄 넷 다 적음)', cnt(OLD) + ' → ' + cnt(NEW));
  await b.close();
  console.log(NL + (bad ? 'X 실패 ' + bad + '건 / ' + n : '✔ ' + n + '/' + n + ' 전부 통과'));
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('X 터짐', e && e.stack); process.exit(1); });
