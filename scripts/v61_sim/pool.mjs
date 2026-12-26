import { Worker } from 'node:worker_threads';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const MAX_WORKERS = 12;

export class SimWorkerPool {
  constructor(bundlePath, size = MAX_WORKERS) {
    this.size = Math.max(1, Math.min(MAX_WORKERS, size));
    this.bundlePath = bundlePath;
    this.workers = [];
    this.idle = [];
    this.queue = [];
    this.pending = new Map();
    this.nextJobId = 1;

    const workerScript = resolve(__dirname, 'worker.mjs');
    for (let i = 0; i < this.size; i++) {
      const w = new Worker(workerScript, { workerData: { bundlePath } });
      w.on('message', (msg) => {
        const entry = this.pending.get(msg.jobId);
        this.pending.delete(msg.jobId);
        this.idle.push(w);
        this._drain();
        if (entry) {
          if (msg.ok) entry.resolve(msg.results);
          else entry.reject(new Error(msg.error));
        }
      });
      w.on('error', (err) => {
        console.error(`Worker ${i} error:`, err);
      });
      this.workers.push(w);
      this.idle.push(w);
    }
  }

  _drain() {
    while (this.idle.length > 0 && this.queue.length > 0) {
      const w = this.idle.pop();
      const job = this.queue.shift();
      this.pending.set(job.jobId, job);
      w.postMessage({ jobId: job.jobId, type: job.type, payload: job.payload });
    }
  }

  runJob(type, payload) {
    return new Promise((resolveFn, rejectFn) => {
      const jobId = this.nextJobId++;
      this.queue.push({ jobId, type, payload, resolve: resolveFn, reject: rejectFn });
      this._drain();
    });
  }

  /** Split an array of tasks evenly across all workers and run eval_batch in parallel */
  async evalBatch(tasks, chunkSize = null) {
    if (tasks.length === 0) return [];
    const targetChunks = this.size * 3;
    const step = chunkSize ?? Math.max(1, Math.ceil(tasks.length / targetChunks));
    const promises = [];
    for (let i = 0; i < tasks.length; i += step) {
      promises.push(this.runJob('eval_batch', { tasks: tasks.slice(i, i + step) }));
    }
    const parts = await Promise.all(promises);
    return parts.flat();
  }

  /** Split candidate evaluations evenly across workers */
  async evoEvalBatch(candidates, tests, options = {}) {
    if (candidates.length === 0) return [];
    const step = Math.max(1, Math.ceil(candidates.length / (this.size * 2)));
    const promises = [];
    for (let i = 0; i < candidates.length; i += step) {
      promises.push(
        this.runJob('evo_eval_batch', {
          candidates: candidates.slice(i, i + step),
          tests,
          ...options,
        }),
      );
    }
    const parts = await Promise.all(promises);
    return parts.flat();
  }

  /** Run Monte Carlo chunks across all workers and merge accumulators */
  async runMonteCarlo(totalCount, config) {
    const numChunks = this.size * 4;
    const base = Math.floor(totalCount / numChunks);
    const rem = totalCount % numChunks;
    const promises = [];
    let offset = 0;
    for (let c = 0; c < numChunks; c++) {
      const cnt = base + (c < rem ? 1 : 0);
      if (cnt <= 0) continue;
      const chunkPayload = {
        ...config,
        count: cnt,
        chunkSeed: (config.baseSeed ?? 20260601) + c * 1000003,
      };
      if (config.forcedPairs) {
        chunkPayload.forcedPairs = config.forcedPairs.slice(offset, offset + cnt);
        if (chunkPayload.forcedPairs.length === 0) chunkPayload.forcedPairs = config.forcedPairs;
      }
      offset += cnt;
      promises.push(this.runJob('mc_chunk', chunkPayload));
    }
    const chunks = await Promise.all(promises);
    return mergeMcChunks(chunks);
  }

  async close() {
    await Promise.all(this.workers.map((w) => w.terminate()));
    this.workers = [];
    this.idle = [];
  }
}

export function mergeMcChunks(chunks) {
  const merged = {
    count: 0,
    totalWins: 0,
    totalRounds: 0,
    totalTimeouts: 0,
    byFloor: {},
    heroes: {},
    pairs: {},
    treasures: {},
    scrolls: {},
    resonances: {},
  };

  for (const ch of chunks) {
    merged.count += ch.count;
    merged.totalWins += ch.totalWins;
    merged.totalRounds += ch.totalRounds;
    merged.totalTimeouts += ch.totalTimeouts;

    for (const [fk, fv] of Object.entries(ch.byFloor)) {
      if (!merged.byFloor[fk]) merged.byFloor[fk] = { n: 0, wins: 0, rounds: 0, timeouts: 0 };
      merged.byFloor[fk].n += fv.n;
      merged.byFloor[fk].wins += fv.wins;
      merged.byFloor[fk].rounds += fv.rounds;
      merged.byFloor[fk].timeouts += fv.timeouts;
    }

    for (const [hid, hv] of Object.entries(ch.heroes)) {
      let dst = merged.heroes[hid];
      if (!dst) {
        dst = {
          n: 0, wins: 0, timeouts: 0, rounds: 0, alive: 0, hpPct: 0,
          dealt: 0, taken: 0, healed: 0, shielded: 0, guarded: 0, assist: 0, control: 0, exCasts: 0,
          frontN: 0, frontWins: 0, backN: 0, backWins: 0,
          heartlinkChosen: 0, nuwaWithN: 0, byFloor: {},
        };
        merged.heroes[hid] = dst;
      }
      dst.n += hv.n;
      dst.wins += hv.wins;
      dst.timeouts += hv.timeouts;
      dst.rounds += hv.rounds;
      dst.alive += hv.alive;
      dst.hpPct += hv.hpPct;
      dst.dealt += hv.dealt;
      dst.taken += hv.taken;
      dst.healed += hv.healed;
      dst.shielded += hv.shielded;
      dst.guarded += hv.guarded;
      dst.assist += hv.assist;
      dst.control += hv.control;
      dst.exCasts += hv.exCasts;
      dst.frontN += hv.frontN;
      dst.frontWins += hv.frontWins;
      dst.backN += hv.backN;
      dst.backWins += hv.backWins;
      dst.heartlinkChosen += hv.heartlinkChosen;
      dst.nuwaWithN += hv.nuwaWithN;
      for (const [fk, fv] of Object.entries(hv.byFloor)) {
        if (!dst.byFloor[fk]) dst.byFloor[fk] = { n: 0, w: 0 };
        dst.byFloor[fk].n += fv.n;
        dst.byFloor[fk].w += fv.w;
      }
    }

    for (const [pk, pv] of Object.entries(ch.pairs)) {
      if (!merged.pairs[pk]) merged.pairs[pk] = { n: 0, wins: 0, rounds: 0 };
      merged.pairs[pk].n += pv.n;
      merged.pairs[pk].wins += pv.wins;
      merged.pairs[pk].rounds += pv.rounds;
    }

    for (const mapName of ['treasures', 'scrolls', 'resonances']) {
      for (const [k, v] of Object.entries(ch[mapName])) {
        if (!merged[mapName][k]) merged[mapName][k] = { n: 0, wins: 0, rounds: 0 };
        merged[mapName][k].n += v.n;
        merged[mapName][k].wins += v.wins;
        merged[mapName][k].rounds += v.rounds;
      }
    }
  }
  return merged;
}
