/* 코스로드89-B — 코스 지식 문서 서버 사본 만들기 (lib/helper-kb.js 를 새로 쓴다)
   돌리는 법(저장소 루트에서):  node lib/build-helper-kb.js
   ─ 앱 index.html 의 HELP_QA·helperTerm·helperKnowledge 와 홈 home.html 의 HELP_QA·homeKnowledge 를
     **그대로 떠서 돌린다** — 화면이 보내던 글과 바이트까지 같게(묶음 tests/kb89b.js 가 매번 맞댄다).
   ─ 앱 문답표·홈 문답표를 고치면 **이것을 다시 돌려 lib/helper-kb.js 를 함께 커밋**한다.
     안 돌리면 묶음이 「화면 문답표 ↔ 서버 지식 어긋남」으로 실패한다.
   ★ 이 파일은 서버가 부르지 않는다(api/helper-chat.js 는 결과 파일 lib/helper-kb.js 만 import 한다). */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const NL = String.fromCharCode(10);
const LF = (s) => String(s).split(String.fromCharCode(13) + NL).join(NL);

function between(s, startMark, endMark, label) {
  const a = s.indexOf(startMark);
  if (a < 0) throw new Error(label + ' 시작을 못 찾음');
  const b = s.indexOf(endMark, a + startMark.length);
  if (b < 0) throw new Error(label + ' 끝을 못 찾음');
  return s.slice(a, b);
}
function fnSrc(s, name) {
  const a = s.indexOf('function ' + name + '(');
  if (a < 0) throw new Error(name + ' 를 못 찾음');
  const b = s.indexOf(NL + '}', a);
  return s.slice(a, b + 2);
}
/* 앱 — 업종 넷 */
function appKb(app) {
  const qa = between(app, 'var HELP_QA=[', 'var helperOpen=false', 'HELP_QA');
  const terms = between(app, 'var BIZ_TERMS = {', NL + 'function ', 'BIZ_TERMS');   /* BIZ_TERMS·BIZ_LABELS 줄까지 */
  const body = 'var SHARE_DAYS=30;' + NL + terms + NL + fnSrc(app, 'T') + NL + qa + NL
    + fnSrc(app, 'helperTerm') + NL
    + (app.indexOf('function helperQaBizOk(') >= 0 ? fnSrc(app, 'helperQaBizOk') + NL : '')   /* ★ 89-C: 업종 거름(그 업종 문답만) */
    + 'var _helperKnowCache = null, _helperKnowBiz = \'\';' + NL
    + fnSrc(app, 'helperKnowledge') + NL
    + 'return helperKnowledge();';
  const out = {};
  ['academy', 'public', 'logistics', 'delivery', 'cargo'].forEach((biz) => {   /* ★★ 97-A: 개인화물 = 저장 업종 logistics + 갈래 cargo */
    const cg = biz === 'cargo';
    out[biz] = new Function('getBizType', 'isCargo', body)(function () { return cg ? 'logistics' : biz; }, function () { return cg; });
  });
  return out;
}
/* 홈 */
function homeKb(home) {
  const qa = between(home, 'var HELP_QA=[', NL + 'function helperNorm', 'home HELP_QA');
  const body = qa + NL + 'var _homeKnow=\'\';' + NL + fnSrc(home, 'homeKnowledge') + NL + 'return homeKnowledge();';
  return new Function(body)();
}
function buildKb(appSrc, homeSrc) {
  const app = LF(appSrc == null ? fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') : appSrc);
  const home = LF(homeSrc == null ? fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8') : homeSrc);
  const kb = appKb(app);
  kb.home = homeKb(home);
  return kb;
}
function fileText(kb) {
  return '/* ★ 자동으로 만든 파일 — 손으로 고치지 말 것 · 만드는 법: node lib/build-helper-kb.js (89-B)' + NL
    + '   코스 AI 지식 문서 서버 사본 — 화면은 이름(kb)만 보내고 서버가 이 글을 쓴다(남이 넣은 글로 우리 키를 못 쓰게).' + NL
    + '   원본 = index.html HELP_QA(업종 넷 · helperKnowledge) · home.html HELP_QA(homeKnowledge). */' + NL
    + 'export const KB = {' + NL
    + Object.keys(kb).map((k) => '  ' + k + ': ' + JSON.stringify(kb[k])).join(',' + NL) + NL
    + '};' + NL;
}
module.exports = { buildKb, fileText };
if (require.main === module) {
  const kb = buildKb();
  const f = path.join(ROOT, 'lib', 'helper-kb.js');
  fs.writeFileSync(f, fileText(kb));
  console.log('lib/helper-kb.js · ' + Object.keys(kb).map((k) => k + ' ' + kb[k].length + '자').join(' · '));
}
