/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드100-A3 ㉡(v471) 실제 크롬 — 개인정보처리방침 변경(공고 2027-01-01(01-01-2 에 1-4 → 1-1) · 시행 2027-01-16 · 결과_100A2 6절 「나」)
   ① 새 글·종전 사본(noindex · 띠 · 12-29 시행 글 그대로) ② 공고 한 줄 앱 = 홈(바이트) ③ 12-31 23:59 안 보임 · 1/1 0시 보임 · 1/16 내림(앱 관리자 · 홈 띠) · 네 업종 */
const { chromium } = require('playwright');
const fs = require('fs');
let pass = 0, fail = 0;
const ck = (label, got, want) => { const ok = String(got) === String(want); if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + String(label).padEnd(64) + String(got).slice(0, 170) + (ok ? '' : '  (기대 ' + want + ')')); };
const LFx = (s) => s.split('\r\n').join('\n');
const rd = (p) => LFx(fs.readFileSync(COS_ROOT + '/' + p, 'utf8'));
(async () => {
  const b = await chromium.launch();
  try {
    console.log('════ ① 글');
    const PV = rd('privacy.html'), OLD = rd('privacy_20261229.html');
    ck('새 처리방침: 차량 운행 기록 · 사업 지출·증빙 기록 · 목적 둘 · 공고 1/1 · 시행 1/16 · 종전 링크', [/차량 운행 기록 \(기관이 남기는 차계부·운행기록부\)/.test(PV), /사업 지출·증빙 기록 \(개인화물 이용자가 신고 정리 자료로 적을 때\)/.test(PV), /거래 상대\(산 곳\) 상호·사업자등록번호\(선택\)/.test(PV), /차량 운행기록부 작성\(계기판 사진 포함\)/.test(PV), /스스로 신고할 때 쓸 정리 자료 제공\(신고를 대신하지 않음\)/.test(PV), /공고일: 2027년 1월 1일 \/ 시행일: 2027년 1월 16일 \(최초 시행 2026년 8월 1일\)/.test(PV), /href="privacy_20261229.html"/.test(PV)].join(' '), 'true true true true true true true');
    ck('종전 사본: noindex · 「종전 개인정보처리방침」 띠 · 12-22/12-29 글 그대로 · 새 칸 없음', [/noindex/.test(OLD), /종전 개인정보처리방침<\/b>\(2026년 12월 29일 시행\)/.test(OLD), /공고일: 2026년 12월 22일 \/ 시행일: 2026년 12월 29일/.test(OLD), !/사업 지출·증빙 기록/.test(OLD)].join(' '), 'true true true true');
    ck('종전 사본 = 바꾸기 전 privacy.html(띠·제목·noindex 말고 같음)', OLD.replace(/<title>[^<]*<\/title>\n<meta name="robots" content="noindex">/, '<title>COSROAD 개인정보처리방침</title>').replace(/<div style="background:#FFF7ED[^\n]*<\/div>\n/, '') === LFx(require('child_process').execSync('git show 01935b4:privacy.html', { cwd: COS_ROOT }).toString()), true);
    console.log('\n════ ② 공고 한 줄 앱 = 홈');
    const APP = rd('index.html'), HOME = rd('home.html');
    const ln = (s) => (s.split('\n').find((l) => l.indexOf("id:'prv0116'") >= 0) || '').trim();
    ck('prv0116 줄 앱 = 홈 · from 2027-01-01 · until 2027-01-16 · 관리자', [ln(APP) !== '' && ln(APP) === ln(HOME), /from:'2027-01-01', until:'2027-01-16', roles:\['admin'\]/.test(ln(APP))].join(' '), 'true true');
    console.log('\n════ ③ 언제 보이나');
    for (const [when, want] of [['2026-12-31T23:59:00+09:00', 'false'], ['2027-01-01T00:00:00+09:00', 'true'], ['2027-01-15T23:59:00+09:00', 'true'], ['2027-01-16T00:00:00+09:00', 'false']]) {
      const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
      const p = await ctx.newPage(); await p.clock.install({ time: new Date(when) });
      await p.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
      await p.goto('file:///' + COS_ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => typeof legalNoticesFor === 'function', {}, { timeout: 25000 });
      const app = await p.evaluate(() => { window.isDemoMode = () => false; return legalNoticesFor('admin').some((n) => n.id === 'prv0116') + ' ' + legalNoticesFor('driver').some((n) => n.id === 'prv0116'); });
      const hp = await ctx.newPage(); await hp.clock.install({ time: new Date(when) });
      await hp.route('**', (r) => (r.request().url().startsWith('file://') ? r.continue() : r.abort()));
      await hp.goto('file:///' + COS_ROOT + '/home.html', { waitUntil: 'load' });
      const home = await hp.evaluate(() => { const b = document.getElementById('legal-band-body'); return !!(b && /개인정보처리방침 변경 안내/.test(b.innerHTML)); });
      ck(when.slice(0, 16) + ' 앱 관리자 · 기사(안 보임) · 홈 띠', app + ' ' + home, want + ' false ' + want);
      await ctx.close();
    }
  } catch (e) { fail++; console.log('✘ 예외', e && e.stack ? e.stack.slice(0, 500) : e); }
  finally { await b.close(); }
  console.log(fail ? '✘ 실패 ' + fail : '✔ ' + pass + '/' + pass + ' 전부 통과');
  process.exit(fail ? 1 : 0);
})();
