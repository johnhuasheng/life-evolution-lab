// 模拟核心速度。改动 decide / stepAnimal 前后各跑一次做对比。
import { loadSim } from './harness.mjs';
const M = loadSim(), w = new M.World({ seed: 4372, counts: { herb: 300, carn: 15, plants: 1400 } }); let n = 0; const t = performance.now();
for (let i = 0; i < 4800; i++) { w.step(); n += w.animals.length; }
const ms = performance.now() - t; console.log(`平均 ${(n / 4800) | 0} 只动物，${(ms / 4800).toFixed(3)} 毫秒/步，${(1000 * ms / n).toFixed(2)} 微秒/只·步。50× 需要每秒 1000 步，约占 ${(ms / 4.8 / 10).toFixed(0)}% 单核`);
