/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드90-G(v368) 실제 크롬 — 작은 일 묶음
   ① 업종 넷 × 390·PC: 요약 「도착」 — 물류·택배는 최적화 전 「—」 → 최적화 뒤 마지막 곳 도착 예정 · 학원·공공은 코스 도착 그대로
      운행 안내 글 — 물류·택배는 반 이름·「업체 도착」 줄 없음 · 곳 수·출발·마지막 곳 도착 예정 · 학원·공공 그대로
   ② 시험 업체(logistics_test 등) — 위치 켜짐 → 「📩 … 출발 알림 보내기」 · 정식 업체 → 「실시간 위치가 켜지면」 그대로
   ③ 기사 403 device — 카카오톡 안 화면이면 한 줄 더 · 보통 브라우저면 없음 · 출석 기기도 같음 · 로그인 안내 한 줄
   ④ 머리줄 — 처음 「COSROAD」였다가 서버 업체 이름을 받으면 그 이름으로(관리자) · 기사 사본 길도
   ⑤ 마스터 승인 줄 — 390 에서 단추가 정보 아래로(정보 폭 넉넉) · PC 는 한 줄 · 업체 아이디 보임 · 넘침 0
   ★ 바깥 요청 차단 · 실서버 0 */
const { chromium } = require('playwright');
const NL = String.fromCharCode(10);
let bad = 0, n = 0;
const say = (ok, label, got) => { n++; if (!ok) bad++; console.log('  ' + (ok ? 'o' : 'X') + ' ' + String(label).padEnd(64) + (got == null ? '' : String(got).slice(0, 110))); };
const UA_KAKAO = 'Mozilla/5.0 (Linux; Android 14; SM-S918N Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 KAKAOTALK/10.9.1';
const UA_PLAIN = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

function seed(org, biz) {
  const M = [{ id: 1, name: '가', carId: 'car1', days: ['월', '화', '수', '목', '금', '토', '일'], phone: '010-1111-0001', on: true, location: 'A', lat: 37.45, lon: 126.70, courseId: 'c1' },
             { id: 2, name: '나', carId: 'car1', days: ['월', '화', '수', '목', '금', '토', '일'], phone: '010-1111-0002', on: true, location: 'B', lat: 37.46, lon: 126.71, courseId: 'c1' }];
  const CO = [{ id: 'c1', name: '오전반', depart: '10:00', arrive: '00:30' }];
  const CARS = [{ id: 'car1', name: '1호차', driver: '문기사', phone: '010-9999-0000' }];
  const ORGSET = { name: '(주) 프리존', bizType: biz, destName: '(주) 프리존', destLat: 37.44, destLon: 126.65 };
  return `(function(){
  window.__srv={}; window.__srv['${org}']={ 'data/members': ${JSON.stringify(M)}, 'data/cars': ${JSON.stringify(CARS)}, 'data/courses': ${JSON.stringify(biz === 'delivery' ? [] : CO)},
    'data/org': ${JSON.stringify(ORGSET)}, 'data/orgDriver': ${JSON.stringify(ORGSET)}, 'data/migration': { carState:true, at:1 },
    'data/staff': [], 'data/staffAtt': {}, 'data/notices': [], 'data/payments': {}, 'data/driverPay': {}, 'data/payrollManual': {},
    'carState/car1': { ride:{}, rideOff:{}, carlog:{records:[],plans:{}}, delivDone:{}, dropDone:{}, att:{} } };
  window._db={}; window._fbReady=true;
  function boxOf(o){ window.__srv[o]=window.__srv[o]||{}; return window.__srv[o]; }
  function pathOf(a){ return Array.prototype.slice.call(a,1); }
  function dec(d){ return (d && d.value!==undefined)? JSON.parse(d.value) : d; }
  function snapOf(b,k){ var h=Object.prototype.hasOwnProperty.call(b,k); return { exists:function(){return h;}, id:k.split('/').pop(), data:function(){return {value:JSON.stringify(b[k])};} }; }
  window._firestore={ doc:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/')}; },
    collection:function(){ var p=pathOf(arguments); return {org:p[1], key:p.slice(2).join('/'), col:true}; },
    getDoc:async function(ref){ return snapOf(boxOf(ref.org), ref.key); },
    getDocs:async function(ref){ var b=boxOf(ref.org), pre=ref.key+'/'; var ks=Object.keys(b).filter(function(k){ return k.indexOf(pre)===0; });
      return { forEach:function(cb){ ks.forEach(function(k){ cb(snapOf(b,k)); }); }, docs:[], size:ks.length, empty:!ks.length }; },
    setDoc:async function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); }, updateDoc:async function(){}, deleteDoc:async function(){},
    deleteField:function(){}, serverTimestamp:function(){ return Date.now(); },
    runTransaction:async function(db,fn){ return await fn({ get:async function(ref){ return snapOf(boxOf(ref.org), ref.key); }, set:function(ref,d){ boxOf(ref.org)[ref.key]=dec(d); }, update:function(){}, delete:function(){} }); },
    onSnapshot:function(){ return function(){}; }, query:function(){ return arguments[0]; }, where:function(){ return {}; }, orderBy:function(){ return {}; }, limit:function(){ return {}; } };
  window.alert=function(m){ (window.__a=window.__a||[]).push(String(m)); }; window.confirm=function(){return true;}; window.open=function(){return null;};
})();`;
}
async function boot(b, opt) {
  const ctx = await b.newContext({ viewport: { width: opt.w || 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: opt.ua || UA_PLAIN, timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 140)));
  if (opt.seed !== false) await p.addInitScript(seed(opt.org || 'academy_acme', opt.biz || 'academy'));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  if (opt.device) await p.route('https://cosroad.vercel.app/api/driver-auth', (r) => r.fulfill({ status: 403, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: false, why: 'device', message: '이 차량은 다른 기기나 다른 브라우저에서 먼저 로그인돼 있어요.' }) }));
  await p.goto('file:///' + COS_ROOT + '/index.html' + (opt.q || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderAdminTab === 'function' && typeof orgHeaderSync === 'function', {}, { timeout: 25000 });
  p.__ctx = ctx;
  return p;
}
async function asAdmin(p, org, biz) {
  await p.evaluate(async ({ org, biz }) => {
    window.showToast = function () {}; if (typeof retOn === 'function') window.retOn = function () { return false; };   /* ★ 91-R: 이 묶음은 90-G 「도착 = 마지막 곳」(회사로 끔) 길을 잰다 · 회사로 켬은 run91q·run91r */
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    const ap = document.getElementById('main-app'); if (ap) ap.style.display = 'block';
    window._userBizType = biz; currentMode = 'admin';
    window._userPaidUntil = Date.now() + 9e9; window._userUid = 'OWNER'; window._userOrgId = org;
    try { initApp(); } catch (e) {}
    for (let i = 0; i < 80 && !window._firstSyncOk; i++) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 300));
  }, { org, biz });
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

(async () => {
  const b = await chromium.launch();

  console.log('════ ① 도착 칸 · 운행 안내 글 · ② 시험 업체 위치');
  for (const biz of ['academy', 'public', 'logistics', 'delivery']) {
    for (const w of [390, 1280]) {
      for (const org of [biz + '_test', 'freezon']) {
        const p = await boot(b, { org, biz, w });
        await asAdmin(p, org, biz);
        const tag = (w === 390 ? '390' : 'PC ') + ' ' + biz.slice(0, 5) + ' ' + org.padEnd(15);
        const logi = biz === 'logistics' || biz === 'delivery';
        const r = await p.evaluate(() => {
          currentTab = 'drive'; currentCarId = 'car1'; try { currentCourseId = (courses[0] || {}).id || ''; } catch (e) {}
          etaMap = {}; renderDrive();
          const arr0 = Array.from(document.querySelectorAll('.summary-item')).map((x) => x.innerText.replace(/\s+/g, ' ')).find((t) => /도착/.test(t)) || '';
          etaMap = { 1: '10:12', 2: '10:34' }; renderDrive();
          const arr1 = Array.from(document.querySelectorAll('.summary-item')).map((x) => x.innerText.replace(/\s+/g, ' ')).find((t) => /도착/.test(t)) || '';
          showSharePanel();
          const sc = document.getElementById('share-content'); const txt = sc ? sc.innerText : '';
          const send = !!(sc && /출발 알림 보내기/.test(sc.innerText)); const wait = !!(sc && /실시간 위치가 켜지면/.test(sc.innerText));
          try { closeShare && closeShare(); } catch (e) {}
          return { arr0, arr1, txt, send, wait, on: LIVE_APP_ON };
        });
        if (logi) {
          say(/^— 도착$/.test(r.arr0.trim()) && /^10:34 도착$/.test(r.arr1.trim()), tag + ' ★ 요약 도착 — 최적화 전 「—」 → 마지막 곳 10:34', r.arr0 + ' → ' + r.arr1);
          say(!/오전반|도착예정: 00:30|00:30/.test(r.txt) && /2곳/.test(r.txt) && /마지막 곳 도착 예정: 10:34/.test(r.txt) && / \d\d:\d\d 출발/.test(r.txt) && !/10:00 출발/.test(r.txt), tag + ' ★ 안내 글 — 반 이름·00:30 0 · 2곳 · 출발(91-X 연 때 · 코스 10:00 아님) · 마지막 곳 10:34', r.txt.split('\n').slice(0, 3).join(' / '));
        } else {
          say(/^00:30 도착$/.test(r.arr1.trim()), tag + '   학원·공공 요약 도착 = 코스 도착 그대로', r.arr1);
          say(/오전반 \(\d\d:\d\d 출발\)/.test(r.txt) && !/오전반 \(10:00 출발\)/.test(r.txt) && /도착예정: 00:30/.test(r.txt), tag + '   학원·공공 안내 글 — 출발 = 연 때(91-X) · 도착 = 코스 그대로(계획 업체 칸 없음)', r.txt.split('\n').slice(0, 3).join(' / '));
        }
        const test = /_test$/.test(org);
        say(r.on === test && (test ? r.send : r.wait), tag + ' ★ ' + (test ? '시험 업체 → 위치 켜짐 · 출발 알림 보내기' : '정식 업체 → 꺼짐 · 「위치가 켜지면」'), 'on=' + r.on + ' send=' + r.send + ' wait=' + r.wait);
        say(p.__errs.length === 0 && (await overflow(p)) <= 0, tag + '   넘침 0 · 오류 0', p.__errs.join('|'));
        await p.__ctx.close();
      }
    }
  }

  console.log(NL + '════ ③ 기사 403 device — 인앱 한 줄 · 로그인 안내 한 줄');
  for (const [ua, nm, want] of [[UA_KAKAO, '카톡 안', true], [UA_PLAIN, '크롬', false]]) {
    for (const kind of ['driver', 'kiosk']) {
      const p = await boot(b, { ua, device: true, seed: false });
      const e = await p.evaluate(async (k) => {
        window._auth = {}; window._authFns = { signInWithCustomToken: async () => ({}) };
        const set = (id, v) => { const x = document.getElementById(id); if (x) x.value = v; };
        if (k === 'kiosk') { set('ksk-orgcode', '752975'); set('ksk-code', '123456'); await loginKiosk(); }
        else { set('drv-orgcode', '752975'); set('drv-pin', '1234'); await loginDriverPin(); }
        return document.getElementById('login-err').textContent;
      }, kind);
      say(/먼저 로그인돼 있어요/.test(e) && (/카카오톡·네이버 앱 안에서 연 화면도 다른 브라우저로 봐요/.test(e) === want), '★ ' + nm + ' ' + kind + ' 403 device → 인앱 한 줄 ' + (want ? '있음' : '없음'), e.slice(-60));
      await p.__ctx.close();
    }
  }
  {
    const p = await boot(b, { seed: false });
    const h = await p.evaluate(() => document.body.innerText.indexOf('카카오톡·네이버 앱 안에서 연 화면은 다른 브라우저로 봐요') >= 0);
    say(h, '  로그인 화면 안내 한 줄', h);
    await p.__ctx.close();
  }

  console.log(NL + '════ ④ 머리줄 업체 이름');
  {
    const p = await boot(b, { seed: false });
    const r = await p.evaluate(() => {
      try { localStorage.removeItem('tkd_org'); } catch (e) {}
      orgSettings = loadOrgSettings(); orgHeaderSync();
      const a = document.getElementById('org-name-display').textContent;
      _mpSaveLocal('org', { name: '(주) 프리존', icon: '🚚' });
      const b2 = document.getElementById('org-name-display').textContent, ic = document.getElementById('org-icon').textContent;
      return { a, b: b2, ic };
    });
    say(r.a === 'COSROAD' && r.b === '(주) 프리존' && r.ic === '🚚', '★ 처음 COSROAD → 서버 업체 이름을 받으면 「(주) 프리존」·아이콘(관리자 길)', JSON.stringify(r));
    await p.__ctx.close();
  }

  console.log(NL + '════ ⑤ 마스터 승인 줄 — 390 · PC');
  for (const w of [390, 1280]) {
    const p = await boot(b, { seed: false, w });
    const g = await p.evaluate(() => {
      document.body.innerHTML = '<div id="master-root" style="max-width:680px;margin:0 auto;padding:20px;font-family:inherit;"></div>';
      signupUsers = [{ _uid: 'u1', orgId: 'logistics_test', orgName: '(주) 프리존', bizType: 'logistics', approved: true, paidUntil: Date.now() + 30 * 864e5, phone: '01012345678', signupMethod: 'phone', testAccess: true, joinedAt: Date.now() - 864e5 }];
      try { drawMasterPanel(); } catch (e) { return { err: String(e.message) }; }
      const row = document.querySelector('.mst-row'); if (!row) return { err: 'no row' };
      const info = row.children[0].getBoundingClientRect(), btns = row.querySelector('.mst-btns').getBoundingClientRect();
      return { iw: Math.round(info.width), below: btns.top >= info.bottom - 1, same: Math.abs(btns.top - info.top) < 40, id: /아이디 logistics_test/.test(row.innerText), ov: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    if (w === 390) say(!g.err && g.iw >= 200 && g.below && g.id && g.ov <= 0, '★ 390 — 정보 칸 폭 넉넉(' + g.iw + 'px) · 단추 줄은 아래 · 아이디 보임 · 넘침 0', JSON.stringify(g));
    else say(!g.err && g.id && g.ov <= 0, '  PC — 아이디 보임 · 넘침 0', JSON.stringify(g));
    say(p.__errs.length === 0, '  오류 0', p.__errs.join('|'));
    await p.__ctx.close();
  }

  await b.close();
  console.log(NL + (bad ? '실패 ' + bad + '건 · 통과 ' + (n - bad) : '✔ ' + n + '/' + n + ' 전부 통과') + ' — 실제 크롬');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('Error: ' + (e && e.stack || e)); process.exit(1); });
