// 在 Node 里直接运行模拟核心，不需要浏览器。sim.js 不含任何画面代码，所以可以这样用。
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/sim.js', import.meta.url), 'utf8');
// override 例：'TERR=.7;MEAT=74;' 用来临时试参数，不改源码
export function loadSim(override = '') {
  const code = override ? src.replace(/let GROW=.*;.*/, m => m + '\n' + override) : src;
  return new Function(code + ';return{World,SCENES,GENES,G,NG,SP,CAUSE,TPD,TPS}')();
}
export const scene = (M, n) => JSON.parse(JSON.stringify(M.SCENES[n - 1].o));
export const newWorld = (M, seed, n = 1) => new M.World(Object.assign({ seed, scenario: n }, scene(M, n)));
export const hash = w => { let h = 0; for (const a of w.animals) h = (Math.imul(h, 31) + Math.round(a.x * 1e6) + Math.round(a.E * 1e6)) | 0; return [h, w.animals.length, w.plants.length, w.rs].join(':'); };
let bad = 0;
export function check(name, ok, info = '') { console.log(`${ok ? '  通过' : '✗ 失败'}  ${name}${info !== '' ? '　' + info : ''}`); if (!ok) bad++; return ok; }
export function done() { console.log(bad ? `\n${bad} 项失败` : '\n全部通过'); process.exitCode = bad ? 1 : 0; }
