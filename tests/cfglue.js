/* 공용 헬퍼(묶음 아님 · 돌림판에 적지 않는다) — 97-B `lib/cargo-free.js` 를 묶음 헬퍼(sendenv·env261·drvenv)에 붙이는 한 벌
   ★ 그 파일은 crypto·lib/period.js 를 import 한다 — 다른 lib 와 이름이 겹치지 않게 **괄호 안에 가둬** 붙인다(period 도 그 안에 한 벌)
   ★ import 줄이 없는 옛 판(97-B 전)에는 아무것도 안 붙인다(전/후 비교 그대로) · 줄 끝 CRLF 를 LF 로 맞춰 읽는다 */
const fs = require('fs');
const RE = /^import \{([^}]*)\} from '\.\.\/lib\/cargo-free\.js';.*$/m;
module.exports = function cfGlue(root, src) {
  src = String(src);
  if (!RE.test(src)) return { pre: '', src: src };
  const rd = (p) => fs.readFileSync(root + '/' + p, 'utf8').replace(/\r\n/g, '\n');
  const per = rd('lib/period.js').replace(/^export /mg, '');
  const raw = rd('lib/cargo-free.js');
  const names = [];
  raw.replace(/^export (?:async )?function ([A-Za-z0-9_]+)/mg, (m, n) => { names.push(n); return m; });
  raw.replace(/^export const ([A-Za-z0-9_]+)/mg, (m, n) => { names.push(n); return m; });
  const body = raw.replace(/^import \{([^}]*)\} from 'crypto';$/m, "const {$1} = require('crypto');")
                  .replace(/^import \{[^}]*\} from '\.\/period\.js';$/m, '/* lib/period.js 는 이 괄호 안에 붙였다 */')
                  .replace(/^export /mg, '');
  const pre = 'const CF = (function(){\n' + per + '\n' + body + '\nreturn { ' + names.map((n) => n + ': ' + n).join(', ') + ' };\n})();\n';
  return { pre: pre, src: src.replace(RE, (m, n) => 'const {' + n + '} = CF;') };
};
