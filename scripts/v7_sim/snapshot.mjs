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
  entryPoints: [resolve(REPO_ROOT, 'scripts/v61_sim/engine_exports.ts')],
  bundle: true, format: 'esm', platform: 'node', target: 'node24', write: false,
  plugins: [{
    name: 'pin-sources',
    setup(b) {
      b.onLoad({ filter: /\.ts$/ }, ({ path }) => {
        const key = relative(REPO_ROOT, path).replaceAll('\\', '/');
        const pinned = mode === 'baseline' || (mode === 'mechanics' && key === 'src/engine/autoPlanner.ts');
        const contents = pinned
          ? execFileSync('git', ['show', baseline + ':' + key], { cwd: REPO_ROOT })
          : readFileSync(path);
        files[key] = { sha256: sha(contents), origin: pinned ? baseline : 'workspace' };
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
