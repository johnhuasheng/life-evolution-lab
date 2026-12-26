// 快速核心测试（约 10 秒）：确定性、存档、旧存档兼容、十二个场景都能跑
import { readFileSync } from 'node:fs';
import { loadSim, newWorld, hash, check, done } from './harness.mjs';
const M = loadSim(), run = (w, n) => { for (let i = 0; i < n; i++) w.step(); return w; };
const a = run(newWorld(M, 7), 8000), b = run(newWorld(M, 7), 8000);
check('同一种子得到同一结果', hash(a) === hash(b), hash(a));
const json = JSON.stringify(a.save()), c = M.World.load(JSON.parse(json));
check('读档后与原世界一致', hash(a) === hash(c), `存档 ${json.length >> 10} KB`);
run(a, 6000); run(c, 6000);
check('读档后继续 6000 步仍一致', hash(a) === hash(c));
check('存档里没有混入渲染用的临时字段', !/"_(?!lk")[a-z]+":/i.test(json));
for (const f of ['save-v1.json', 'save-v4.json']) {
  const o = JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8')), w = M.World.load(o), n = w.animals.length;
  run(w, 2400);
  check(`旧存档 ${f} 能读取并继续运行`, n > 0 && w.animals.every(q => q.g.length === M.NG * 2 && Number.isFinite(q.E) && Number.isFinite(q.x)), `${n} → ${w.animals.length} 只`);
}
M.SCENES.forEach((s, i) => { const w = run(newWorld(M, 31, i + 1), 480 * 4); check(`场景 ${i + 1} ${s.n}`, w.animals.every(q => Number.isFinite(q.x) && Number.isFinite(q.hp)), `${w.animals.length} 只动物`); });
done();
