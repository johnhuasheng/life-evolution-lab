// 自然选择是否真实：比较有天敌（场景 1）与没有天敌（场景 3）时草鹿各基因的平均变化
import { loadSim, newWorld } from './harness.mjs';
const M = loadSim(), D = +process.argv[2] || 130, N = +process.argv[3] || 6;
const go = sc => { const R = []; for (let k = 0; k < N; k++) { const w = newWorld(M, 501 + k * 13, sc); for (let i = 0; i < D * M.TPD; i++) w.step(); const m = w.meanGenes(0); if (m) R.push(m.map((v, i) => (v - w.founderMean[0][i]) * 100)); } return M.GENES.map((_, i) => { const v = R.map(r => r[i]), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1)); return `${m >= 0 ? '+' : ''}${m.toFixed(1)} ± ${(sd / Math.sqrt(v.length)).toFixed(1)}`; }); };
const a = go(1), b = go(3); console.table(M.GENES.map((g, i) => ({ 基因: g, 有天敌: a[i], 无天敌: b[i] })));
