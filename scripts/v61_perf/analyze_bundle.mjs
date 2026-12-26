/**
 * Exact bundle breakdown for Mythborne V6.0 (unmodified Vite config, in-memory build).
 * Outputs output/v61/perf/bundle_v60.json without touching dist/ or vite.config.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(ROOT, 'output', 'v61', 'perf');
fs.mkdirSync(OUT_DIR, { recursive: true });

function gzipBytes(buf) {
  return zlib.gzipSync(buf, { level: 9 }).length;
}

function brotliBytes(buf) {
  return zlib.brotliCompressSync(buf, {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
  }).length;
}

function rel(id) {
  if (!id) return id;
  const clean = id.replace(/^\0/, '');
  if (path.isAbsolute(clean)) {
    const r = path.relative(ROOT, clean).replaceAll('\\', '/');
    return r;
  }
  return clean;
}

function groupOf(r) {
  if (r.startsWith('src/render/')) return 'src/render';
  if (r.startsWith('src/ui/')) return 'src/ui';
  if (r.startsWith('src/data/')) return 'src/data';
  if (r.startsWith('src/engine/')) return 'src/engine';
  if (r.startsWith('src/audio/')) return 'src/audio';
  if (r.startsWith('src/')) return 'src/root';
  if (r.startsWith('node_modules/')) return 'node_modules';
  return 'virtual/other';
}

// Categorize modules by screen/feature ownership for code-splitting ROI analysis
function featureDomain(r) {
  if (/^src\/ui\/(artRoom|bookShelf|collection|catalogue|growthPanel|growthEffect|growthRun|ascension|insignia)\./.test(r) ||
      /^src\/render\/(riteMantle|celestialSilk|ceremonialWeapons|reliquary)\./.test(r)) {
    return 'collection_growth_ascension';
  }
  if (/^src\/ui\/(vault|vaultScene)\./.test(r) || /^src\/data\/packs\./.test(r)) {
    return 'vault_packs';
  }
  if (/^src\/ui\/(campaign|pavilion|landscapes|scrollPairs)\./.test(r)) {
    return 'campaign_pavilion';
  }
  if (/^src\/ui\/(sanctum|showpiece)\./.test(r)) {
    return 'title_sanctum';
  }
  if (/^src\/ui\/(settlement)\./.test(r)) {
    return 'battle_settlement';
  }
  if (/^src\/ui\/(battle|handFan|cardFlight|sealRipple)/.test(r) ||
      /^src\/render\/(battle|choreographer|oathGesture|strikeJoints|woodcuts|cardHunt|cardMount|cardStage|cardWards)/.test(r)) {
    return 'battle_presentation_choreo';
  }
  if (/^src\/render\/(glEngine|shaders|realmShaders|portrait|fxSystem|studies)/.test(r)) {
    return 'core_webgl_engine';
  }
  if (/^src\/audio\//.test(r)) return 'audio';
  if (/^src\/engine\//.test(r)) return 'engine_rules';
  if (/^src\/data\//.test(r)) return 'game_data';
  return 'app_shell';
}

const moduleGraph = new Map();
let capturedBundle = null;

const inspectorPlugin = {
  name: 'v61-bundle-inspector',
  generateBundle(_options, bundle) {
    capturedBundle = bundle;
    for (const id of this.getModuleIds()) {
      const info = this.getModuleInfo(id);
      if (!info) continue;
      moduleGraph.set(id, {
        id: rel(id),
        importedIds: info.importedIds.map(rel),
        dynamicallyImportedIds: info.dynamicallyImportedIds.map(rel),
        importers: info.importers.map(rel),
        isEntry: info.isEntry,
      });
    }
  },
};

console.log('Running in-memory Vite production build (write: false)...');
const t0 = performance.now();
await build({
  root: ROOT,
  configFile: path.join(ROOT, 'vite.config.ts'),
  logLevel: 'warn',
  plugins: [inspectorPlugin],
  build: {
    write: false,
    reportCompressedSize: false,
  },
});
console.log(`Build finished in ${(performance.now() - t0).toFixed(0)} ms`);

const chunks = [];
const cssAssets = [];
const otherAssets = [];
const modules = [];

for (const [fileName, item] of Object.entries(capturedBundle)) {
  if (item.type === 'chunk') {
    const buf = Buffer.from(item.code, 'utf8');
    chunks.push({
      fileName,
      isEntry: item.isEntry,
      rawBytes: buf.length,
      gzipBytes: gzipBytes(buf),
      brotliBytes: brotliBytes(buf),
      moduleCount: Object.keys(item.modules).length,
    });

    for (const [modId, mod] of Object.entries(item.modules)) {
      const r = rel(modId);
      const renderedCode = mod.code || '';
      const renderedBuf = Buffer.from(renderedCode, 'utf8');
      const g = moduleGraph.get(modId);
      let sourceBytes = 0;
      if (!modId.startsWith('\0') && fs.existsSync(modId)) {
        sourceBytes = fs.statSync(modId).size;
      }
      modules.push({
        id: r,
        chunk: fileName,
        group: groupOf(r),
        domain: featureDomain(r),
        sourceBytes,
        originalLength: mod.originalLength,
        renderedBytes: renderedBuf.length,
        renderedLength: mod.renderedLength,
        gzipEstimateBytes: renderedBuf.length ? gzipBytes(renderedBuf) : 0,
        removedExports: mod.removedExports || [],
        renderedExports: mod.renderedExports || [],
        importers: g ? g.importers : [],
        importedIds: g ? g.importedIds : [],
      });
    }
  } else if (item.type === 'asset') {
    const buf = typeof item.source === 'string' ? Buffer.from(item.source, 'utf8') : Buffer.from(item.source);
    if (fileName.endsWith('.css')) {
      // Inspect CSS components: data URIs vs rules
      const text = buf.toString('utf8');
      const dataUris = [...text.matchAll(/data:([^;]+);base64,([A-Za-z0-9+/=]+)/g)];
      const dataUriBytes = dataUris.reduce((s, m) => s + m[0].length, 0);
      cssAssets.push({
        fileName,
        rawBytes: buf.length,
        gzipBytes: gzipBytes(buf),
        brotliBytes: brotliBytes(buf),
        inlineDataUriCount: dataUris.length,
        inlineDataUriBytes: dataUriBytes,
      });
    } else {
      otherAssets.push({
        fileName,
        rawBytes: buf.length,
      });
    }
  }
}

modules.sort((a, b) => b.renderedBytes - a.renderedBytes);

// Analyze source CSS files individually
const cssFiles = [];
function walkCss(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkCss(full);
    else if (ent.name.endsWith('.css')) {
      const buf = fs.readFileSync(full);
      cssFiles.push({
        file: rel(full),
        rawBytes: buf.length,
        gzipBytes: gzipBytes(buf),
      });
    }
  }
}
walkCss(path.join(ROOT, 'src'));
cssFiles.sort((a, b) => b.rawBytes - a.rawBytes);

// Also inspect string/shader/SVG/data bloat inside top modules
const totalRendered = modules.reduce((s, m) => s + m.renderedBytes, 0);
const byGroup = {};
const byDomain = {};
for (const m of modules) {
  byGroup[m.group] = byGroup[m.group] || { modules: 0, renderedBytes: 0, gzipSumBytes: 0 };
  byGroup[m.group].modules++;
  byGroup[m.group].renderedBytes += m.renderedBytes;
  byGroup[m.group].gzipSumBytes += m.gzipEstimateBytes;

  byDomain[m.domain] = byDomain[m.domain] || { modules: 0, renderedBytes: 0, gzipSumBytes: 0, files: [] };
  byDomain[m.domain].modules++;
  byDomain[m.domain].renderedBytes += m.renderedBytes;
  byDomain[m.domain].gzipSumBytes += m.gzipEstimateBytes;
  byDomain[m.domain].files.push({ id: m.id, renderedBytes: m.renderedBytes });
}
for (const d of Object.values(byDomain)) {
  d.files.sort((a, b) => b.renderedBytes - a.renderedBytes);
}

// Check shader string whitespace / comment compaction potential
const shaderFiles = ['src/render/shaders.ts', 'src/render/realmShaders.ts', 'src/render/portraitShader.ts', 'src/render/celestialSilk.ts'];
const shaderStats = [];
for (const sf of shaderFiles) {
  const full = path.join(ROOT, sf);
  const src = fs.readFileSync(full, 'utf8');
  const mod = modules.find(m => m.id === sf);
  // Estimate comment + leading/trailing indentation + blank line removal in GLSL template literals
  const stripped = src
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]*/g, '\n')
    .replace(/\n+/g, '\n');
  shaderStats.push({
    file: sf,
    renderedBytes: mod?.renderedBytes ?? 0,
    sourceBytes: Buffer.byteLength(src, 'utf8'),
    compactedEstimateBytes: Buffer.byteLength(stripped, 'utf8'),
    rawSavingsEstimate: (mod?.renderedBytes ?? 0) - Buffer.byteLength(stripped, 'utf8'),
  });
}

// Check inline SVGs in src/
const svgMatches = [];
for (const m of modules) {
  if (!m.id.startsWith('src/')) continue;
  const full = path.join(ROOT, m.id);
  if (!fs.existsSync(full)) continue;
  const txt = fs.readFileSync(full, 'utf8');
  const svgs = [...txt.matchAll(/<svg[\s\S]*?<\/svg>/g)];
  if (svgs.length) {
    svgMatches.push({
      file: m.id,
      count: svgs.length,
      totalSvgBytes: svgs.reduce((s, x) => s + Buffer.byteLength(x[0], 'utf8'), 0),
    });
  }
}
svgMatches.sort((a, b) => b.totalSvgBytes - a.totalSvgBytes);

// Check actual dist vs v60-web bundle sizes for sanity
const v60WebJs = fs.readdirSync(path.join(ROOT, 'output/v6/v60-web/assets')).find(f => /^index-.*\.js$/.test(f));
const v60WebCss = fs.readdirSync(path.join(ROOT, 'output/v6/v60-web/assets')).find(f => /^index-.*\.css$/.test(f));
const v60WebActual = {
  jsFile: v60WebJs,
  jsRawBytes: fs.statSync(path.join(ROOT, 'output/v6/v60-web/assets', v60WebJs)).size,
  jsGzipBytes: gzipBytes(fs.readFileSync(path.join(ROOT, 'output/v6/v60-web/assets', v60WebJs))),
  cssFile: v60WebCss,
  cssRawBytes: fs.statSync(path.join(ROOT, 'output/v6/v60-web/assets', v60WebCss)).size,
  cssGzipBytes: gzipBytes(fs.readFileSync(path.join(ROOT, 'output/v6/v60-web/assets', v60WebCss))),
};

// Check asset directory totals by extension
const assetSummary = {};
for (const a of otherAssets) {
  const ext = path.extname(a.fileName) || 'none';
  assetSummary[ext] = assetSummary[ext] || { count: 0, totalBytes: 0 };
  assetSummary[ext].count++;
  assetSummary[ext].totalBytes += a.rawBytes;
}

const report = {
  generatedAt: new Date().toISOString(),
  v60WebActual,
  builtChunks: chunks,
  builtCss: cssAssets,
  sourceCssBreakdown: cssFiles,
  totalRenderedModuleBytes: totalRendered,
  byGroup,
  byDomain,
  shaderCompactionEstimate: shaderStats,
  inlineSvgBreakdown: svgMatches,
  otherAssetsSummary: assetSummary,
  modules,
};

const outPath = path.join(OUT_DIR, 'bundle_v60.json');
fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log('\n=== V6.0 BUNDLE SUMMARY ===');
console.log('Main JS chunk:', chunks[0]);
console.log('Main CSS asset:', cssAssets[0]);
console.log('v60-web actual:', v60WebActual);
console.log('\n--- By Group ---');
for (const [k, v] of Object.entries(byGroup).sort((a, b) => b[1].renderedBytes - a[1].renderedBytes)) {
  console.log(`  ${k.padEnd(16)} ${String(v.modules).padStart(3)} mods | ${(v.renderedBytes/1024).toFixed(1).padStart(7)} KiB (${(100*v.renderedBytes/totalRendered).toFixed(1)}%)`);
}
console.log('\n--- By Feature Domain ---');
for (const [k, v] of Object.entries(byDomain).sort((a, b) => b[1].renderedBytes - a[1].renderedBytes)) {
  console.log(`  ${k.padEnd(28)} ${String(v.modules).padStart(3)} mods | ${(v.renderedBytes/1024).toFixed(1).padStart(7)} KiB (${(100*v.renderedBytes/totalRendered).toFixed(1)}%)`);
}
console.log('\n--- Top 30 Modules (renderedBytes) ---');
for (const m of modules.slice(0, 30)) {
  console.log(`  ${(m.renderedBytes/1024).toFixed(2).padStart(7)} KiB | gz~${(m.gzipEstimateBytes/1024).toFixed(2).padStart(6)} KiB | ${m.id}`);
}
console.log('\n--- Source CSS Files ---');
for (const c of cssFiles.slice(0, 15)) {
  console.log(`  ${(c.rawBytes/1024).toFixed(2).padStart(7)} KiB | gz ${(c.gzipBytes/1024).toFixed(2).padStart(6)} KiB | ${c.file}`);
}
console.log('\n--- Shader Compaction Estimate ---');
for (const s of shaderStats) {
  console.log(`  ${s.file}: rendered ${(s.renderedBytes/1024).toFixed(1)} KiB, raw save ~${(s.rawSavingsEstimate/1024).toFixed(1)} KiB`);
}
console.log('\n--- Inline SVGs ---');
for (const s of svgMatches.slice(0, 10)) {
  console.log(`  ${s.file}: ${s.count} svgs, ${(s.totalSvgBytes/1024).toFixed(2)} KiB`);
}
console.log(`\nWrote ${outPath}`);
