/**
 * Analyze the exact module dependency graph from bundle_v60.json to compute
 * precise byte savings for dead-code removal, shader compaction, and dynamic-import splits.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'output/v61/perf/bundle_v60.json'), 'utf8'));

const byId = new Map(bundle.modules.map(m => [m.id, m]));
const scale = bundle.builtChunks[0].rawBytes / bundle.totalRenderedModuleBytes; // minified/rendered ratio

function reachable(seeds, blocked = new Set()) {
  const seen = new Set();
  const stack = [...seeds];
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id) || blocked.has(id)) continue;
    seen.add(id);
    const mod = byId.get(id);
    if (!mod) continue;
    for (const dep of mod.importedIds) {
      if (!seen.has(dep) && !blocked.has(dep)) stack.push(dep);
    }
  }
  return seen;
}

function sumBytes(ids) {
  let rendered = 0, gz = 0;
  for (const id of ids) {
    const m = byId.get(id);
    if (!m) continue;
    rendered += m.renderedBytes;
    gz += m.gzipEstimateBytes;
  }
  return {
    count: ids.size,
    renderedKiB: +(rendered / 1024).toFixed(1),
    estMinifiedKiB: +(rendered * scale / 1024).toFixed(1),
    estGzipSumKiB: +(gz / 1024).toFixed(1),
  };
}

console.log(`Minification ratio (chunk raw / sum rendered): ${scale.toFixed(3)} (${(bundle.builtChunks[0].rawBytes/1024).toFixed(1)} KiB raw / ${(bundle.totalRenderedModuleBytes/1024).toFixed(1)} KiB rendered)`);

// Check importers of key heavy subtrees
const targets = [
  'src/render/choreographer.ts',
  'src/render/fxSystem.ts',
  'src/render/battleSky.ts',
  'src/render/battleVision.ts',
  'src/engine/battleEngine.ts',
  'src/engine/autoPlanner.ts',
  'src/ui/battleHud.ts',
  'src/ui/battlePresentation.ts',
  'src/ui/battleScroll.ts',
  'src/ui/handFan.ts',
  'src/ui/cardFlight.ts',
  'src/ui/settlement.ts',
  'src/ui/collection.ts',
  'src/ui/ascension.ts',
  'src/ui/campaign.ts',
  'src/ui/vault.ts',
  'src/ui/vaultScene.ts',
  'src/ui/panels.ts',
  'src/audio/soundEngine.ts',
];

console.log('\n=== IMPORTERS OF KEY HEAVY MODULES ===');
for (const t of targets) {
  const m = byId.get(t);
  if (!m) continue;
  console.log(`  ${t} (${(m.renderedBytes/1024).toFixed(1)} KiB) <- [${m.importers.join(', ')}]`);
}

// Simulate cutting dynamic-import boundaries cleanly from src/ui/app.ts
// Scenario 1: Split non-title screens (collection+ascension, vault, campaign, settlement)
const s1Cut = new Set([
  'src/ui/collection.ts', 'src/ui/ascension.ts', 'src/ui/artRoom.ts',
  'src/ui/vault.ts', 'src/ui/vaultScene.ts',
  'src/ui/campaign.ts',
  'src/ui/settlement.ts',
]);
const s1Core = reachable(['src/main.ts'], s1Cut);
const s1Lazy = new Set([...byId.keys()].filter(id => !s1Core.has(id)));

// Scenario 2: Scenario 1 + Battle Stage (choreographer + battle renderers + battle UI + handFan + cardFlight + battlePresentation + battleScroll + battleHud)
// Note: fxSystem is used lightly for title ambient motes/overlay; if battleActionFx/battleSpellFx/battleImpact/etc. are split via battleStage, or choreo+battle* is split:
const s2Cut = new Set([
  ...s1Cut,
  'src/render/choreographer.ts',
  'src/render/battleVision.ts',
  'src/render/battlePrelude.ts',
  'src/render/battleActionFx.ts',
  'src/render/battleImpact.ts',
  'src/render/battleSeals.ts',
  'src/render/battleArrayFx.ts',
  'src/render/battleResponseFx.ts',
  'src/render/battleRelic.ts',
  'src/render/battleSpellFx.ts',
  'src/ui/battleHud.ts',
  'src/ui/battlePresentation.ts',
  'src/ui/battleScroll.ts',
  'src/ui/battleArrival.ts',
  'src/ui/battleIntent.ts',
  'src/ui/handFan.ts',
  'src/ui/cardFlight.ts',
]);
const s2Core = reachable(['src/main.ts'], s2Cut);
const s2Lazy = new Set([...byId.keys()].filter(id => !s2Core.has(id)));

// Scenario 3: Scenario 2 + decouple battleEngine simulation & autoPlanner from catalogue/campaign read-only helpers
const s3Cut = new Set([
  ...s2Cut,
  'src/engine/battleEngine.ts',
  'src/engine/autoPlanner.ts',
  'src/render/battleSky.ts',
]);
const s3Core = reachable(['src/main.ts'], s3Cut);
const s3Lazy = new Set([...byId.keys()].filter(id => !s3Core.has(id)));

console.log('\n=== SPLIT SCENARIO PROJECTIONS ===');
console.log('Current (all eager):', sumBytes(new Set(byId.keys())));
console.log('S1 (lazy screens: collection/ascension/vault/campaign/settlement):');
console.log('  Core:', sumBytes(s1Core), '| Lazy:', sumBytes(s1Lazy));
console.log('S2 (S1 + lazy battle stage: choreo + battle*Fx + battleHud/Presentation/HandFan/CardFlight):');
console.log('  Core:', sumBytes(s2Core), '| Lazy:', sumBytes(s2Lazy));
console.log('S3 (S2 + extract light helpers from battleEngine & lazy battleEngine + autoPlanner + battleSky):');
console.log('  Core:', sumBytes(s3Core), '| Lazy:', sumBytes(s3Lazy));

console.log('\n--- Modules remaining in S2 Core (>10 KiB rendered) ---');
for (const id of [...s2Core].sort((a, b) => (byId.get(b)?.renderedBytes || 0) - (byId.get(a)?.renderedBytes || 0))) {
  const m = byId.get(id);
  if (m && m.renderedBytes >= 10240) {
    console.log(`  ${(m.renderedBytes/1024).toFixed(1).padStart(6)} KiB | ${id}`);
  }
}

console.log('\n--- Modules moved to S2 Lazy (top 20) ---');
for (const id of [...s2Lazy].sort((a, b) => (byId.get(b)?.renderedBytes || 0) - (byId.get(a)?.renderedBytes || 0)).slice(0, 20)) {
  const m = byId.get(id);
  if (m) console.log(`  ${(m.renderedBytes/1024).toFixed(1).padStart(6)} KiB | ${id}`);
}

// Check what CSS moves out of initial bundle in S2
const cssMap = new Map(bundle.sourceCssBreakdown.map(c => [c.file, c]));
const eagerCss = ['src/ui/styles.css', 'src/ui/imperial.css', 'src/ui/sanctum.css', 'src/ui/panels.css', 'src/ui/powerDisplay.css', 'src/ui/powerDigits.css'];
let eagerCssBytes = 0, lazyCssBytes = 0;
for (const [f, c] of cssMap) {
  if (eagerCss.includes(f)) eagerCssBytes += c.rawBytes;
  else lazyCssBytes += c.rawBytes;
}
console.log(`\nCSS split estimate: eager ${(eagerCssBytes/1024).toFixed(1)} KiB vs lazy ${(lazyCssBytes/1024).toFixed(1)} KiB (of ${((eagerCssBytes+lazyCssBytes)/1024).toFixed(1)} KiB total)`);
