import { expect, it } from 'vitest';
import { buildEndlessStage } from '../../data/campaign';
import { recommendLineups } from '../campaignPlan';
import { createFullEndgameSave } from './campaignPlan.fixture';

const budgetMs = 15;
const sampleCount = 41;

function summarize(samples: number[]) {
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    n: samples.length,
    median: sorted[Math.floor(samples.length / 2)],
    p95: sorted[Math.ceil(samples.length * 0.95) - 1],
    max: sorted.at(-1),
    overBudget: samples.filter(ms => ms >= budgetMs).length,
  };
}

it('keeps the three lineup tabs below 15 ms at P95', () => {
  const samples: number[] = [];
  for (let i = 0; i < sampleCount; i++) {
    // Match the original first-tab warmup. A fresh roster prevents the other
    // two tabs from inheriting the previous sample's search cache.
    const endgame = createFullEndgameSave();
    const stage = buildEndlessStage(55);
    recommendLineups(endgame, stage, 'best_owned');
    const t0 = performance.now();
    recommendLineups(endgame, stage, 'best_owned');
    recommendLineups(endgame, stage, 'stage_counter');
    recommendLineups(endgame, stage, 'meta_top');
    samples.push(performance.now() - t0);
  }
  const stats = summarize(samples);
  console.info('Lineup timings (ms)', JSON.stringify({ ...stats, samples }));
  expect(stats.p95).toBeLessThan(budgetMs);
});

it('tolerates two isolated stalls but fails on the third at the budget boundary', () => {
  const samples = Array<number>(sampleCount).fill(5);
  samples[0] = samples[1] = 21.261604;
  expect(summarize(samples)).toMatchObject({ p95: 5, max: 21.261604, overBudget: 2 });
  samples[2] = budgetMs;
  expect(summarize(samples)).toMatchObject({ p95: budgetMs, overBudget: 3 });
});
