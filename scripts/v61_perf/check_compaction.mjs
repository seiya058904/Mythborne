/**
 * Measure exact byte savings from:
 * 1) GLSL string minification across ALL shader-bearing modules in src/render/
 * 2) Dead/dev-only code in production bundle (runStrategyProof, simulateFullBattle, etc.)
 * 3) SoundEngine / data / duplicate strings audit
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const glslFiles = [
  'src/render/shaders.ts',
  'src/render/battleSky.ts',
  'src/render/realmShaders.ts',
  'src/render/portraitShader.ts',
  'src/render/celestialSilk.ts',
  'src/render/reliquary.ts',
  'src/render/woodcuts.ts',
  'src/render/cardMount.ts',
];

function compactGlslTemplate(code) {
  // Strip GLSL // comments, collapse spaces/indent while keeping #version / #define newlines intact
  return code.replace(/`([^`]*)`/g, (match, inner) => {
    if (!/(#version 300 es|\bvec[234]\b|\bfloat\b|\buniform\b)/.test(inner)) return match;
    const lines = inner
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .map(l => l.replace(/\/\/[^\n]*/g, '').trim())
      .filter(Boolean)
      .map(l => l.startsWith('#') ? l : l.replace(/\s+/g, ' ').replace(/\s*([=+\-*/(),;{}<>!&|?:])\s*/g, '$1'));
    // Preserve newline after preprocessor lines and before preprocessor lines
    let out = '';
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (l.startsWith('#')) {
        if (out && !out.endsWith('\n')) out += '\n';
        out += l + '\n';
      } else {
        out += l + '\n';
      }
    }
    return '`' + out.trimEnd() + '`';
  });
}

let totalRaw = 0, totalComp = 0, totalGzBefore = 0, totalGzAfter = 0;
console.log('=== GLSL COMPACTION ACROSS ALL RENDER MODULES ===');
for (const rel of glslFiles) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const comp = compactGlslTemplate(src);
  const b0 = Buffer.from(src, 'utf8');
  const b1 = Buffer.from(comp, 'utf8');
  const g0 = zlib.gzipSync(b0, { level: 9 }).length;
  const g1 = zlib.gzipSync(b1, { level: 9 }).length;
  totalRaw += b0.length; totalComp += b1.length;
  totalGzBefore += g0; totalGzAfter += g1;
  console.log(`  ${rel.padEnd(30)} raw ${(b0.length/1024).toFixed(1)} -> ${(b1.length/1024).toFixed(1)} KiB (save ${((b0.length-b1.length)/1024).toFixed(1)} KiB) | gz ${(g0/1024).toFixed(1)} -> ${(g1/1024).toFixed(1)} KiB`);
}
console.log(`  TOTAL GLSL-BEARING FILES:      raw ${(totalRaw/1024).toFixed(1)} -> ${(totalComp/1024).toFixed(1)} KiB (save ${((totalRaw-totalComp)/1024).toFixed(1)} KiB raw, ${((totalGzBefore-totalGzAfter)/1024).toFixed(1)} KiB gzip)`);

// Check exact size of runStrategyProof in app.ts and simulateFullBattle in battleEngine.ts
const appSrc = fs.readFileSync(path.join(ROOT, 'src/ui/app.ts'), 'utf8');
const proofStart = appSrc.indexOf('public runStrategyProof');
const proofSlice = appSrc.slice(proofStart);
const beSrc = fs.readFileSync(path.join(ROOT, 'src/engine/battleEngine.ts'), 'utf8');
const simStart = beSrc.indexOf('export function simulateFullBattle');
const simSlice = beSrc.slice(simStart);
console.log(`\n=== DEV/TEST-ONLY CODE IN PROD BUNDLE ===`);
console.log(`  app.ts::runStrategyProof():      ${proofSlice.length} bytes source`);
console.log(`  battleEngine.ts::simulateFullBattle(): ${simSlice.length} bytes source`);

// Check deities.ts & treasures.ts lore / string share
const deitiesSrc = fs.readFileSync(path.join(ROOT, 'src/data/deities.ts'), 'utf8');
const loreMatches = [...deitiesSrc.matchAll(/lore:\s*'([^']*)'/g)];
const descMatches = [...deitiesSrc.matchAll(/desc:\s*'([^']*)'/g)];
console.log(`\n=== DATA STRINGS (src/data/deities.ts: ${(Buffer.byteLength(deitiesSrc)/1024).toFixed(1)} KiB) ===`);
console.log(`  lore strings (${loreMatches.length}): ${(loreMatches.reduce((s,m)=>s+Buffer.byteLength(m[1]),0)/1024).toFixed(1)} KiB`);
console.log(`  desc strings (${descMatches.length}): ${(descMatches.reduce((s,m)=>s+Buffer.byteLength(m[1]),0)/1024).toFixed(1)} KiB`);
