// 把 src/ 里的文件拼成一个可以直接双击打开的 dist/evolution.html
// 用法：npm run build   持续构建：npm run watch
import { readFileSync, writeFileSync, mkdirSync, watch } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = fileURLToPath(new URL('..', import.meta.url));
const PARTS = ['sim', 'render', 'ranger', 'story', 'ui'];       // 顺序就是加载顺序，不能随意调换
export function build() {
  const code = Object.fromEntries(PARTS.map(p => [p, readFileSync(`${root}src/${p}.js`, 'utf8').replace(/\r\n/g, '\n')]));
  // 所有脚本共用一个全局作用域：合在一起做语法检查，能查出重名的 const / class
  new vm.Script(PARTS.map(p => code[p]).join('\n;\n'), { filename: '全部脚本.js' });
  let html = readFileSync(`${root}src/shell.html`, 'utf8').replace(/\r\n/g, '\n');
  for (const p of PARTS) {
    const mark = `/*${p.toUpperCase()}*/`;
    if (!html.includes(mark)) throw new Error(`shell.html 里找不到 ${mark}`);
    html = html.replace(mark, () => code[p]);
  }
  mkdirSync(`${root}dist`, { recursive: true });
  writeFileSync(`${root}dist/evolution.html`, html);
  console.log(`已生成 dist/evolution.html（${Math.round(Buffer.byteLength(html) / 1024)} KB）`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  build();
  if (process.argv.includes('--watch')) {
    let t; console.log('正在监视 src/，改动后自动重新生成，按 Ctrl+C 停止');
    watch(`${root}src`, () => { clearTimeout(t); t = setTimeout(() => { try { build(); } catch (e) { console.error('构建失败：', e.message); } }, 120); });
  }
}
