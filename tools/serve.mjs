// 本地预览。只提供 dist/evolution.html 这一个文件，不暴露其他内容。
//   npm run serve   只在本机可访问
//   npm run phone   同一 Wi-Fi 下的手机也能打开，用来真机测试
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
const file = fileURLToPath(new URL('../dist/evolution.html', import.meta.url)), lan = process.argv.includes('--lan'), port = +process.env.PORT || 5178;
createServer((q, r) => {
  if (q.url.split('?')[0] !== '/') { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(readFileSync(file));
}).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`电脑打开：http://localhost:${port}`);
  if (lan) for (const l of Object.values(networkInterfaces())) for (const a of l) if (a.family === 'IPv4' && !a.internal) console.log(`手机打开：http://${a.address}:${port}`);
  console.log('按 Ctrl+C 停止');
});
