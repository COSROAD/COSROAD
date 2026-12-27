/* 94-C 에뮬레이터 측정용 정적 서버(측정 도구 · 돌림판 밖) — node srv94c.js <저장소 경로> 8994 — 작업 폴더의 index.html·version.json 등만 · 바깥 요청 0 */
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], PORT = Number(process.argv[3] || 8994);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  if (p === '/blank') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end('<!doctype html><meta charset="utf-8"><title>blank</title>'); return; }   /* 시험판 APK 의 빈 시작 쪽(여기서 CDP 로 붙는다) */
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end('no'); return; }
  s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s);
}).listen(PORT, '0.0.0.0', () => console.log('srv ' + PORT));
