// 用默认浏览器打开成品：npm run open
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const f = fileURLToPath(new URL('../dist/evolution.html', import.meta.url));
const [c, a] = process.platform === 'win32' ? ['explorer.exe', [f]] : process.platform === 'darwin' ? ['open', [f]] : ['xdg-open', [f]];
spawn(c, a, { detached: true, stdio: 'ignore' }).unref(); console.log('已在浏览器里打开', f);
