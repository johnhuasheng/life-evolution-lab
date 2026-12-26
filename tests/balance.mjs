// 生态平衡长跑。用法：npm run balance -- 天数 场景编号 地图数 "临时参数" 起始种子
//   例：npm run balance -- 160 1 10
//   例：npm run balance -- 150 1 12 "TERR=.7;MEAT=74;" 9001
// 注意：调参后一定要换一组没用过的起始种子再验证，否则只是碰巧适合那几张地图。
import { loadSim, newWorld } from './harness.mjs';
const [, , D = 160, sc = 1, n = 6, ov = '', s0 = 4001] = process.argv, M = loadSim(ov);
let eh = 0, ec = 0, end = 0; const t0 = Date.now();
console.log('列：种子 | 草食灭绝日 | 赤狼灭绝日 | 平均 草食/赤狼 | 最高代 | 走势 草食/赤狼/野兔/棕熊');
for (let k = 0; k < n; k++) {
  const seed = +s0 + k * 53, w = newWorld(M, seed, +sc); let xh = 0, xc = 0, sh = 0, sC = 0, line = '', c = 0, h = 0;
  for (let d = 1; d <= D; d++) {
    for (let i = 0; i < M.TPD; i++) w.step();
    h = c = 0; let r = 0, b = 0; for (const a of w.animals) a.sp === 1 ? c++ : a.sp === 3 ? r++ : a.sp === 4 ? b++ : h++;
    if (!h && !xh) xh = d; if (!c && !xc) xc = d; sh += h; sC += c; if (d % Math.ceil(D / 12) === 0) line += ` ${h}/${c}/${r}/${b}`;
  }
  if (xh) eh++; if (xc) ec++; if (h && c) end++;
  console.log(`${seed} | ${xh || '无'} | ${xc || '无'} | ${(sh / D) | 0}/${(sC / D).toFixed(1)} | ${w.maxGen} |${line}`);
}
console.log(`\n曾经灭绝：草食 ${eh}/${n}，赤狼 ${ec}/${n}。结束时两者都在：${end}/${n}。用时 ${((Date.now() - t0) / 1000) | 0} 秒`);
