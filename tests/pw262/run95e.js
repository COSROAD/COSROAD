/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드95-E(v451) 실제 크롬 — 최종 도착지 네 업종(사장님 12-28 21:51 「택배에는 최종 도착이 학원으로 잡혀있어요」)
   장면 넷 × 업종 넷 × (학원·공공 등원·하원) × 기사·관리자 — 옛 판(00c66e0 = 95-C) 재현 → 새 판
   ⓐ 주소를 안 넣은 업체(옛 처음 값 학원·인천 좌표가 저장된 채) ⓑ 주소만 넣고 이름은 다른 업종의 옛 처음 값 ⓒ 이름 칸이 빔 ⓓ 최종 도착지만 따로 넣고 이름 빔
   + 최적화 요청에 37.4467 0 · 출발점(관리자 = 멈춤 · 기사 = 폰 위치) · 설정 칸 글 · 저장 막음 · 바르게 넣은 업체는 요청·화면 바이트 같음 · 둘러보기 그대로 · 이용안내 글
   ★ 바깥 요청 전부 차단 · 가짜 rc-quick · 실서버·티맵·발송 0 */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(66) + String(got).slice(0, 170) + (ok ? '' : '   (기대 ' + want + ')')); };
const OLD_REF = process.env.COS_RUN95E_OLD || require('../thisref.js').thisRef(450) || '00c66e0';
const fileNew = COS_ROOT + '/_run95e_new.html', fileOld = COS_ROOT + '/_run95e_old.html';
fs.writeFileSync(fileNew, fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const CO = [37.44, 126.65], GAR = [37.43, 126.62], PHONE = [37.50, 126.72];
const SCEN = {
  none: { destName: '학원', destLat: 37.4467, destLon: 126.6516 },                     /* 옛 처음 값이 저장된 채(주소 안 넣음) */
  nameOld: { destName: '학원', destLat: CO[0], destLon: CO[1], destAddr: '인천 연수구 1' },
  nameCenter: { destName: '센터', destLat: CO[0], destLon: CO[1], destAddr: '인천 연수구 1' },
  nameEmpty: { destName: '', destLat: CO[0], destLon: CO[1], destAddr: '인천 연수구 1' },
  finalOnly: { destName: '본사', destLat: CO[0], destLon: CO[1], destAddr: '인천 연수구 1', finalName: '', finalAddr: '인천 남동구 2', finalLat: GAR[0], finalLon: GAR[1] },
  good: { destName: '본사', destLat: CO[0], destLon: CO[1], destAddr: '인천 연수구 1', finalName: '차고', finalAddr: '인천 남동구 2', finalLat: GAR[0], finalLon: GAR[1] }
};
async function boot(b, o) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul', geolocation: { latitude: PHONE[0], longitude: PHONE[1], accuracy: 20 }, permissions: o.geo === false ? [] : ['geolocation'] });
  const p = await ctx.newPage(); p.__errs = [];
  p.on('pageerror', (e) => p.__errs.push(String(e && e.message).slice(0, 160)));
  await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
  await p.goto('file:///' + (o.old ? fileOld : fileNew), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof renderDrive === 'function', {}, { timeout: 25000 });
  await p.evaluate((a) => {
    const biz = a.biz, lg = biz === 'logistics' || biz === 'delivery';
    const ls = document.getElementById('login-screen'); if (ls) ls.classList.add('hide');
    document.getElementById('main-app').style.display = 'block';
    window._userBizType = biz; window._firstSyncOk = true;
    orgSettings = Object.assign({ name: '시험', icon: '🚐', bizType: biz }, a.org);
    if (a.mode === 'driver') { currentMode = 'driver'; window._isDriverAcct = true; window._driverCarId = 'car1'; window._driverOrg = biz + '_t95e'; }
    else { currentMode = 'admin'; window._userOrgId = biz + '_t95e'; }
    currentCarId = 'car1'; currentCourseId = lg ? '' : 'c1'; currentDay = todayDay(); driveLeg = a.leg || 'pickup';
    cars = [{ id: 'car1', name: '1호차', driver: '김', phone: '010-9000-0001' }];
    courses = lg ? [] : [{ id: 'c1', name: 'A', depart: '10:00', arrive: '17:00' }];
    const D = todayDay();
    members = [1, 2, 3].map((i) => ({ id: i, name: '곳' + i, days: [D], courseId: lg ? '' : 'c1', carId: 'car1', phone: '010-1111-000' + i, on: true, offOn: true,
      location: 'L' + i, lat: 37.45 + i / 100, lon: 126.70 + i / 100, dropLocation: 'L' + i, dropLat: 37.45 + i / 100, dropLon: 126.70 + i / 100 }));
    const og = getFbOrgId(); localStorage.setItem('tkd_members__' + og, JSON.stringify(members)); localStorage.setItem('tkd_cars__' + og, JSON.stringify(cars)); localStorage.setItem('tkd_courses__' + og, JSON.stringify(courses));
    try { localStorage.removeItem(retOffKey()); localStorage.removeItem(etaPlanKey()); } catch (e) {}
    window.__toasts = []; window.showToast = function (t) { window.__toasts.push(String(t)); }; window.alert = function (t) { (window.__al = window.__al || []).push(String(t)); };
    window.__st = []; const ss = window.showStatus; window.showStatus = function (m, t) { window.__st.push(String(m)); try { return ss(m, t); } catch (e) {} };
    window.saveCarState = function () { return Promise.resolve(true); };
    window.__rq = [];
    const rf = window.fetch;
    window.fetch = async function (u, opt) {
      if (/rc-quick/.test(String(u))) {
        const q = JSON.parse(opt.body); window.__rq.push(q);
        if (q.action === 'route') return { ok: true, json: async () => ({ ok: true, timeSec: 900, distanceM: 5000 }) };
        const n = (q.vias || []).length;
        return { ok: true, json: async () => ({ ok: true, order: q.action === 'optimize' ? q.vias.map((_, i) => i) : undefined, stops: q.vias.map((_, i) => ({ i: i, sec: 600 * (i + 1) })), endSec: 600 * (n + 1) }) };
      }
      return rf(u, opt);
    };
    document.getElementById('drive-screen').style.display = 'flex';
    renderDrive();
  }, o);
  return { ctx, p };
}
const view = (p) => p.evaluate(() => {
  const rp = document.querySelector('.route-preview');
  return { route: rp ? rp.textContent.replace(/\s+/g, ' ') : '', ret: [...document.querySelectorAll('.route-preview .ret-row')].map((e) => e.textContent.replace(/\s+/g, ' ')).join(' / '), html: rp ? rp.innerHTML : '' };
});
const opt = async (p) => { await p.evaluate(async () => { window.__rq.length = 0; window.__st.length = 0; if (isLogiBiz()) _departAt = Date.now(); await optimizeRoute(); }); await new Promise((r) => setTimeout(r, 400));
  return p.evaluate(() => ({ rq: window.__rq.filter((x) => x.action !== 'route'), all: JSON.stringify(window.__rq), st: window.__st.join(' / ') })); };
const BIZ = ['academy', 'public', 'logistics', 'delivery'];
const legsOf = (biz) => (biz === 'academy' || biz === 'public') ? ['pickup', 'dropoff'] : ['pickup'];
const legTxt = (biz, leg) => (biz === 'logistics' || biz === 'delivery') ? '' : (leg === 'pickup' ? '등원' : '하원');

(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ⓞ 옛 판(' + OLD_REF.slice(0, 7) + ') 재현 — 컨트롤 표');
    for (const biz of BIZ) {
      const leg = (biz === 'academy' || biz === 'public') ? 'dropoff' : 'pickup';
      const X = await boot(b, { old: true, biz, leg, mode: 'admin', org: SCEN.none });
      const v = await view(X.p); const q = await opt(X.p);
      ck('  (재현) ' + biz + ' 주소 안 넣음 — 최종 도착 「학원」(공공 학원) · 최적화 요청에 37.4467', [/학원/.test(v.ret), /37\.4467/.test(q.all)].join(' '), 'true true');
      await X.ctx.close();
    }
    for (const biz of ['logistics', 'delivery']) {
      const X = await boot(b, { old: true, biz, mode: 'admin', org: SCEN.nameOld });
      ck('  (재현) ' + biz + ' 주소만 넣고 이름 「학원」 — 최종 도착 「학원」', /🏢 학원/.test((await view(X.p)).ret), true);
      await X.ctx.close();
    }
    {
      const X = await boot(b, { old: true, biz: 'delivery', mode: 'admin', org: SCEN.finalOnly });
      ck('  (재현) 최종 도착지만 넣고 이름 빔 — 업체 도착지 이름(본사)에 차고 좌표', /🏢 본사/.test((await view(X.p)).ret), true);
      await X.ctx.close();
    }

    console.log('\n════ ⓐ 주소를 안 넣은 업체 — 새 판');
    for (const biz of BIZ) for (const leg of legsOf(biz)) for (const mode of ['admin', 'driver']) {
      const tag = biz + ' ' + legTxt(biz, leg) + ' ' + mode;
      const X = await boot(b, { biz, leg, mode, org: SCEN.none });
      const v = await view(X.p); const q = await opt(X.p);
      const pick = (biz === 'academy' || biz === 'public') && leg === 'pickup';
      const miss = pick ? /도착지 주소가 없어요/.test(v.route) : /최종 도착지가 없어요/.test(v.ret);
      const tail = mode === 'admin' ? /주소 넣기/.test(v.route) : /관리자에게 알려 주세요/.test(v.route);
      ck('★ ' + tag + ' — 「' + (pick ? '도착지 주소' : '최종 도착지') + '가 없어요」 · ' + (mode === 'admin' ? '「주소 넣기」' : '「관리자에게」') + (biz === 'academy' ? '' : ' · 「학원」 0'), [miss, tail, biz === 'academy' ? false : /학원/.test(v.route)].join(' '), 'true true false');   /* 학원 업종의 「학원」은 그 업종 이름이라 그대로 */
      if (mode === 'admin') ck('  ' + tag + ' — 최적화: 멈춤(요청 0) · 까닭', [q.rq.length, /업체 주소/.test(q.st)].join(' '), '0 true');
      else ck('  ' + tag + ' — 최적화: 출발 = 폰 위치 · 37.4467 0 · 끝 = 마지막 곳(업체·회사 0)', [q.rq.length > 0, q.rq[0] && Number(q.rq[0].sy) === PHONE[0], /37\.4467/.test(q.all), q.rq[0] && /^곳/.test(String(q.rq[0].ename || ''))].join(' '), 'true true false true');
      ck('  ' + tag + ' — 페이지 오류 0', X.p.__errs.join(' | '), '');
      await X.ctx.close();
    }
    {
      const X = await boot(b, { biz: 'delivery', mode: 'driver', org: SCEN.none, geo: false });
      await X.p.evaluate(() => { window.etaPosOnce = async () => null; });
      const q = await opt(X.p);
      ck('★ 기사 · 폰 위치도 없음 — 요청 0 · 까닭(위치를 켜고)', [q.rq.length, /위치를 켜고/.test(q.st)].join(' '), '0 true');
      await X.ctx.close();
    }

    console.log('\n════ ⓑⓒ 이름 — 업종별 처음 이름 · 다른 업종의 옛 처음 값은 그 업종 이름');
    const WANT = { academy: '학원', public: '센터', logistics: '회사', delivery: '터미널' };
    for (const sc of ['nameOld', 'nameCenter', 'nameEmpty']) for (const biz of BIZ) {
      const leg = (biz === 'academy' || biz === 'public') ? 'dropoff' : 'pickup';
      const X = await boot(b, { biz, leg, mode: 'admin', org: SCEN[sc] });
      const v = await view(X.p);
      const want = (sc === 'nameCenter' && biz === 'academy') ? '센터' : WANT[biz];   /* 학원 업종의 「센터」는 사람이 넣은 이름으로 본다 */
      ck('★ ' + sc + ' ' + biz + ' — 최종 도착 「🏢 ' + want + '」', /🏢 (\S+)/.exec(v.ret) ? /🏢 (\S+)/.exec(v.ret)[1] : v.ret, want);
      await X.ctx.close();
    }
    {
      const X = await boot(b, { biz: 'delivery', mode: 'admin', org: SCEN.finalOnly });
      ck('★ ⓓ 최종 도착지만 넣고 이름 빔 — 「🏢 차고지」(업체 도착지 이름을 안 빌림)', /🏢 (\S+)/.exec((await view(X.p)).ret)[1], '차고지');
      await X.ctx.close();
    }

    console.log('\n════ 바르게 넣은 업체 — 요청·화면 바이트 같음(옛 판과)');
    for (const biz of BIZ) for (const leg of legsOf(biz)) for (const mode of ['admin', 'driver']) {
      const A = await boot(b, { old: true, biz, leg, mode, org: SCEN.good }), B = await boot(b, { biz, leg, mode, org: SCEN.good });
      const va = await view(A.p), vb = await view(B.p);
      const qa = await opt(A.p), qb = await opt(B.p);
      const norm = (s) => s.replace(/"t":\d+/g, '');
      ck('  ' + biz + ' ' + legTxt(biz, leg) + ' ' + mode + ' — 화면·최적화 요청 같음', [va.html === vb.html, norm(qa.all) === norm(qb.all)].join(' '), 'true true');
      await A.ctx.close(); await B.ctx.close();
    }

    console.log('\n════ 설정 칸 · 저장');
    for (const biz of BIZ) {
      const X = await boot(b, { biz, mode: 'admin', org: SCEN.none });
      const r = await X.p.evaluate(() => { const el = document.createElement('div'); el.innerHTML = renderSettings(); document.body.appendChild(el);
        const lab = [...el.querySelectorAll('label.form-label')].map((l) => l.textContent).filter((t) => /도착지|회사/.test(t)).join(' | ');
        return { lab, res: (el.querySelector('#dest-addr-result') || {}).textContent || '', name: (el.querySelector('#dest-name') || {}).value, lat: (el.querySelector('#dest-lat') || {}).value }; });
      const lg = biz === 'logistics' || biz === 'delivery';
      ck('★ ' + biz + ' 설정 — ' + (lg ? '「회사(…) 이름·주소 — 출발하고 돌아오는 곳」' : '「도착지 이름·주소」') + ' · 「아직 주소를 안 넣었어요」 · 이름 칸 ' + (biz === 'academy' ? '「학원」' : '빈칸') + ' · 좌표 칸 빔',
        [lg ? /회사\(.+\) 이름/.test(r.lab) && /출발하고 돌아오는 곳/.test(r.lab) : /도착지 이름/.test(r.lab), /아직 주소를 안 넣었어요/.test(r.res), r.name, r.lat].join(' | '), [true, true, biz === 'academy' ? '학원' : '', ''].join(' | '));
      await X.ctx.close();
    }
    {
      const X = await boot(b, { biz: 'delivery', mode: 'admin', org: SCEN.good });
      const r = await X.p.evaluate(() => { const el = document.createElement('div'); el.id = '__set'; el.innerHTML = renderSettings(); document.body.appendChild(el);
        document.getElementById('final-addr').value = '새 차고 주소'; document.getElementById('final-lat').value = ''; document.getElementById('final-lon').value = '';
        window.__al = []; const before = JSON.stringify(orgSettings); saveOrgInfo(); return [window.__al.join('/').indexOf('「📍 검색」해야 쓰여요') >= 0, JSON.stringify(orgSettings) === before].join(' '); });
      ck('★ 최종 도착지 주소를 적고 검색 안 함 → 저장 안 함 · 「주소를 검색해야 쓰여요」', r, 'true true');
      await X.ctx.close();
    }

    console.log('\n════ 기사 요약(orgDriver) destSet · 둘러보기 · 이용안내');
    {
      const X = await boot(b, { biz: 'delivery', mode: 'admin', org: SCEN.good });
      const r = await X.p.evaluate(() => [String(buildOrgDriver({ destLat: 37.4467, destLon: 126.6516, destAddr: '인천 미추홀구 3' }).destSet), String(buildOrgDriver({ destLat: 37.4467, destLon: 126.6516 }).destSet), String(buildOrgDriver({ destLat: 37.44, destLon: 126.65, destAddr: 'x' }).destSet),
        orgDestSet({ destLat: 37.4467, destLon: 126.6516, destSet: true }), orgDestSet({ destLat: 37.4467, destLon: 126.6516 })].join(' '));
      ck('★ 옛 처음 좌표에 정말 주소를 넣은 업체만 요약에 destSet:true(그 밖 칸 0) · 기사 판정이 그것을 봄', r, 'true undefined undefined true false');
      const g = await X.p.evaluate(() => { currentTab = 'guide'; const c = document.getElementById('admin-content') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'admin-content' })); const out = {};
        for (const bz of ['academy', 'public', 'logistics', 'delivery']) { window._userBizType = bz; orgSettings.bizType = bz; renderGuide(); out[bz] = c.textContent; } return out; });
      ck('★ 이용안내 — 물류 「납품 자동 처리」 0 · 「납품완료」 단추 · 물류·택배 PIN = 출퇴근 · 「집 출발」 패밀리링크 꼬리표 0 · 「즉시 문자 자동 발송」 0', [/납품 자동 처리|배송 자동 처리/.test(g.logistics + g.delivery), /납품완료/.test(g.logistics), /PIN으로 기사·직원 출퇴근/.test(g.logistics) && /PIN으로 기사·직원 출퇴근/.test(g.delivery), /패밀리링크로 동선/.test(g.academy), /즉시 문자 자동 발송/.test(Object.values(g).join(' '))].join(' '), 'false true true false false');   /* 학원·공공 「구글 패밀리링크 연동」 칸은 실제 기능이라 그대로 */
      await X.ctx.close();
    }
    for (const biz of BIZ) {
      const html = async (old) => { const X = await boot(b, { old, biz, mode: 'admin', org: {} }); const h = await X.p.evaluate(() => { window._userOrgId = '_demo'; orgSettings = loadOrgSettings(); orgSettings.bizType = _userBizType; renderDrive(); return [orgSettings.destLat, orgSettings.destLon, wxCoords() ? 'wx' : '-', (document.querySelector('.route-preview') || {}).textContent || ''].join('|'); }); await X.ctx.close(); return h; };
      const a = await html(true), c = await html(false);
      ck('  둘러보기 ' + biz + ' — 샘플 자리·날씨 그대로(37.4467)', [c.split('|')[0], c.split('|')[2]].join(' '), '37.4467 wx');
    }
    {
      const X = await boot(b, { biz: 'delivery', mode: 'admin', org: {} });
      const r = await X.p.evaluate(() => { localStorage.removeItem('tkd_org'); const o = loadOrgSettings(); return [o.destLat === undefined, o.destName].join(' '); });
      ck('★ 새 업체 처음 값 — 좌표 0 · 이름 빈칸', r, 'true ');
      await X.ctx.close();
    }
  } catch (e) { fail++; console.log('  ✘ 예외 ' + (e && e.stack || e)); }
  finally { await b.close(); try { fs.unlinkSync(fileNew); fs.unlinkSync(fileOld); } catch (e) {} }
  console.log('\n' + (fail ? '✘ 실패 ' + fail + ' / ' + (pass + fail) : '✔ ' + pass + '/' + pass + ' 전부 통과'));
  console.log('※ 가짜 rc-quick · 바깥 요청 차단 — 실서버·티맵·발송 0');
})();
