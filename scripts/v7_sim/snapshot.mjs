// Build an immutable engine snapshot; no V6.1 bundles or research files are touched.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { build, version } from 'esbuild';
import { REPO_ROOT } from '../v61_sim/helpers.mjs';

const baseline = '4227c1a558d5a84e549d14af4eaa7e0a65f24ab4';
const [name, mode] = process.argv.slice(2);
if (!/^[a-z0-9_-]+$/.test(name ?? '') || !['baseline', 'mechanics', 'full'].includes(mode)) {
  throw new Error('Usage: node scripts/v7_sim/snapshot.mjs NAME baseline|mechanics|full');
}
const dir = resolve(REPO_ROOT, 'output/v7/sim', name);
const sha = buf => createHash('sha256').update(buf).digest('hex');
const files = {};
const result = await build({
  ...(mode === 'full' ? { stdin: {
    resolveDir: REPO_ROOT,
    contents: "export * from './scripts/v61_sim/engine_exports.ts'; export { tuckCard } from './src/engine/battleEngine.ts'; export { PLAYS_PER_ROUND } from './src/engine/handRules.ts';",
  } } : { entryPoints: [resolve(REPO_ROOT, 'scripts/v61_sim/engine_exports.ts')] }),
  bundle: true, format: 'esm', platform: 'node', target: 'node24', write: false,
  plugins: [{
    name: 'pin-sources',
    setup(b) {
      // The old planner prices reserves against its original 25-round horizon.
      // Keep that import private to the planner, never the live combat engine.
      if (mode === 'mechanics') b.onResolve({ filter: /^\.\/limits$/ }, ({ importer, resolveDir }) => {
        if (importer === resolve(REPO_ROOT, 'src/engine/autoPlanner.ts')) {
          return { path: resolve(resolveDir, 'limits.ts'), namespace: 'v61-planner' };
        }
      });
      b.onLoad({ filter: /\.ts$/ }, ({ path, namespace }) => {
        const key = relative(REPO_ROOT, path).replaceAll('\\', '/');
        const plannerOnly = namespace === 'v61-planner';
        const oldPlanner = mode === 'mechanics' && key === 'src/engine/autoPlanner.ts';
        const pinned = mode === 'baseline' || plannerOnly || oldPlanner;
        const contents = pinned
          ? execFileSync('git', ['show', baseline + ':' + key], { cwd: REPO_ROOT })
          : readFileSync(path);
        files[plannerOnly ? key + '#v61-planner' : key] = { sha256: sha(contents), origin: pinned ? baseline : 'workspace' };
        if (oldPlanner) {
          // Revival now moves cards out of a separate pile. The old projection
          // needs an empty pile, just like its empty draw and discard piles.
          const source = contents.toString('utf8');
          const adapted = source.replace('exhaustPile: [],', 'exhaustPile: [], sealedPile: [],');
          if (adapted === source) throw new Error('Missing legacy planner pile initializer');
          files[key].adaptedSha256 = sha(adapted);
          return { contents: adapted, loader: 'ts' };
        }
        return { contents, loader: 'ts' };
      });
    },
  }],
});
const bundle = result.outputFiles[0].contents;
const meta = { name, mode, baseline, date: new Date().toISOString(), node: process.version, esbuild: version,
  bundleSha256: sha(bundle), files };
mkdirSync(dir, { recursive: true });
writeFileSync(resolve(dir, 'engine.mjs'), bundle, { flag: 'wx' });
writeFileSync(resolve(dir, 'snapshot.json'), JSON.stringify(meta, null, 2), { flag: 'wx' });
console.log(name, mode, meta.bundleSha256, Object.keys(files).length, 'inputs');
