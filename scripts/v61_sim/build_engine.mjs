import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const BUNDLE_PATH = resolve(__dirname, '.bundle', 'engine.mjs');

export async function buildEngineBundle() {
  const t0 = performance.now();
  mkdirSync(dirname(BUNDLE_PATH), { recursive: true });
  await build({
    entryPoints: [resolve(__dirname, 'engine_exports.ts')],
    outfile: BUNDLE_PATH,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    sourcemap: false,
    logLevel: 'silent',
  });
  return {
    bundlePath: BUNDLE_PATH,
    ms: Math.round((performance.now() - t0) * 10) / 10,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = await buildEngineBundle();
  console.log(`Bundled Mythborne engine -> ${res.bundlePath} in ${res.ms}ms`);
}
