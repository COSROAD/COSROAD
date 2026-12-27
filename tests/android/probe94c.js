/* 측정 도구 보조 — WebView 페이지에 붙어 식 하나를 평가해 찍는다(묶음 아님) */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const list = (await (await fetch('http://127.0.0.1:9333/json')).json()).filter((x) => x.type === 'page');
  console.log(list.map((x) => x.url).join('\n'));
  const ws = new WebSocket(list[0].webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); console.log(JSON.stringify(d.result && d.result.result && d.result.result.value)); ws.close(); };
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2], returnByValue: true } }));
  await sleep(2000);
})();
