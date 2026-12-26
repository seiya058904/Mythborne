import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { SFX_KEYS } from './src/audio/samples';
import samples from './scripts/sfx_sha256.json';
import studies from './src/render/studies.json';

const GLSL_FILES = new Set([
  'shaders.ts',
  'battleShaders.ts',
  'battleSky.ts',
  'realmShaders.ts',
  'portraitShader.ts',
  'celestialSilk.ts',
  'reliquary.ts',
  'woodcuts.ts',
  'cardMount.ts',
]);

function compactGlslStaticSegment(segment: string): string {
  const noBlocks = segment.replace(/\/\*[\s\S]*?\*\//g, '\n');
  const lines = noBlocks.split('\n');
  const out: string[] = [];
  for (const raw of lines) {
    const trimmed = raw.replace(/\/\/[^\n]*/g, '').trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('#')) {
      out.push(trimmed);
      continue;
    }
    const compact = trimmed
      .replace(/[ \t]+/g, ' ')
      .replace(/ ?([(),;{}?:=*\/<>&|!]) ?/g, '$1')
      // Avoid collapsing `a - -b` into `a--b` or `a + +b` into `a++b`.
      .replace(/([^+\s]) \+ ([^+\s])/g, '$1+$2')
      .replace(/([^-\s]) - ([^-\s])/g, '$1-$2');
    out.push(compact);
  }
  const leading = segment.startsWith('\n') ? '\n' : '';
  const trailing = segment.endsWith('\n') ? '\n' : '';
  return leading + out.join('\n') + trailing;
}

function compactTemplateLiteral(source: string): string {
  // Walk template literals manually so `${...}` JS expressions are never touched.
  let out = '';
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    if (ch === "'" || ch === '"') {
      const q = ch;
      out += ch;
      i++;
      while (i < n) {
        out += source[i];
        if (source[i] === '\\' && i + 1 < n) {
          out += source[i + 1];
          i += 2;
          continue;
        }
        if (source[i] === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      const nl = source.indexOf('\n', i);
      if (nl < 0) {
        out += source.slice(i);
        break;
      }
      out += source.slice(i, nl + 1);
      i = nl + 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end < 0) {
        out += source.slice(i);
        break;
      }
      out += source.slice(i, end + 2);
      i = end + 2;
      continue;
    }
    if (ch !== '`') {
      out += ch;
      i++;
      continue;
    }
    // Collect parts of this template literal (static segments & `${...}` spans)
    const start = i;
    i++;
    const parts: Array<{ expr: boolean; text: string }> = [];
    let segStart = i;
    let combinedStatic = '';
    while (i < n) {
      if (source[i] === '\\' && i + 1 < n) {
        i += 2;
        continue;
      }
      if (source[i] === '`') {
        const seg = source.slice(segStart, i);
        parts.push({ expr: false, text: seg });
        combinedStatic += seg;
        i++;
        break;
      }
      if (source[i] === '$' && source[i + 1] === '{') {
        const seg = source.slice(segStart, i);
        parts.push({ expr: false, text: seg });
        combinedStatic += seg;
        const exprStart = i;
        i += 2;
        let depth = 1;
        while (i < n && depth > 0) {
          if (source[i] === '\\' && i + 1 < n) {
            i += 2;
            continue;
          }
          if (source[i] === '{') depth++;
          else if (source[i] === '}') depth--;
          i++;
        }
        parts.push({ expr: true, text: source.slice(exprStart, i) });
        segStart = i;
        continue;
      }
      i++;
    }
    const isGlsl =
      combinedStatic.includes('\n') &&
      /(#version 300 es|\bvec[234]\b|\bfloat\b|\buniform\b|\bmat[234]\b|\bvoid\b)/.test(combinedStatic);
    if (!isGlsl) {
      out += source.slice(start, i);
    } else {
      out += '`';
      for (const part of parts) {
        out += part.expr ? part.text : compactGlslStaticSegment(part.text);
      }
      out += '`';
    }
  }
  return out;
}

function minifyGlsl(): Plugin {
  return {
    name: 'mythborne-minify-glsl',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      const cleanId = id.split('?')[0].replace(/\\/g, '/');
      if (!cleanId.includes('/src/render/')) return null;
      if (!GLSL_FILES.has(path.posix.basename(cleanId))) return null;
      const compacted = compactTemplateLiteral(code);
      return compacted === code ? null : { code: compacted, map: null };
    },
  };
}

// Vite still resolves /assets CSS and icon references relative to the HTML.
// Never copy the public tree wholesale, even temporarily, to a distribution.
function gameAssets(): Plugin {
  return {
    name: 'mythborne-assets',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'THIRD_PARTY_LICENSES.md',
        source: fs.readFileSync(path.resolve(__dirname, 'THIRD_PARTY_LICENSES.md')) });
      const root = path.resolve(__dirname, 'public', 'assets');
      const files = [
        'ui/incarnations.webp', 'ui/brushfire.webp', 'ui/sacraments.webp', 'ui/genesis.webp', 'ui/empyrean.webp', 'ui/pilgrimage.webp', 'ui/tutelary.webp', 'ui/realms.webp', 'ui/omens.webp', 'ui/genesis-sky.webp',
        'ui/streaks.webp','ui/brocade.webp',
        'ui/impact-seals.webp', 'ui/fanfare.webp',
        'ui/moon-terrace.webp', 'ui/preference-scroll.webp',
        'ui/hunters.webp',
        'ui/instruments.webp',
        'ui/leaves.webp',
        'ui/endpapers.webp', 'ui/vestments.webp',
        'ui/tablets.webp',
        'ui/offerings.webp', 'ui/arsenal.png',
        'ui/strikes.webp', 'ui/assault.webp', 'ui/poles.png', 'ui/companions.webp', 'ui/epiphanies.webp',
        'ui/omensEast.webp', 'ui/omensWest.webp', 'ui/immortals.webp', 'ui/daoyuan.webp', 'ui/visions.png', 'ui/realms.png', 'bgm/bgm_menu.m4a', 'bgm/bgm_battle.m4a', 'ui/regalia.png', 'ui/waves.png', 'ui/icons.png', 'ui/scroll.png', 'ui/washes.png', 'ui/dais.png', 'ui/omens.png', 'ui/jewels.png', 'ui/register.png', 'ui/dragoncase.png', 'ui/aureoles.png', 'ui/ascension.png', 'ui/cirrus.png', 'ui/ming.png', 'ui/portal.png', 'ui/lacquer.png', 'ui/medallions.png', 'ui/skyarchive.png', 'ui/invocations.png', 'ui/caskets.png', 'ui/oracle.png', 'ui/clasps.png', 'ui/writ.png', 'ui/votives.png', 'ui/cinnabar.png', 'ui/pillars.png', 'ui/axes.png', 'ui/dawn.png', 'ui/enamel.png', 'ui/glaives.png', 'ui/tempest.png', 'ui/inks.png', 'ui/edicts.png', 'ui/swords.png', 'ui/crest.png', 'ui/decrees.png',
        'ui/celestials.webp', 'ui/north-sea.webp', 'ui/celestial-sky.webp', 'ui/celestial-dawn.webp',
        'cards_prime_mask_atlas.png', 'cards_prime_figure_atlas.png', 'ui/zenith.webp', 'ui/zenith-sky.webp',
        'card_back.png', 'card_back_mask.png', 'cards_mask_atlas.png', 'cards_figure_atlas.png', 'treasures_mask_atlas.png',
        'scenes/altar.png', 'scenes/life.png', 'type/ma-shan-zheng.woff2', 'type/ma-shan-zheng-extended.woff2', 'type/OFL.txt',
      ];
      for (const atlas of ['cards', 'cards_prime', 'treasures', 'fx', 'props']) {
        files.push(`${atlas}_atlas.png`, `${atlas}_atlas.json`);
      }
      for (const scene of ['east_sea', 'flame_mountain', 'heaven_gate', 'primordial_chaos', 'sanctum', 'sword_array']) {
        for (const layer of ['far', 'mid', 'fg', 'ink']) files.push(`scenes/${scene}_${layer}.png`);
      }
      for (const item of ['pack', 'vault']) {
        for (const tier of ['bronze', 'epic', 'primordial']) {
          files.push(`${item}_${tier}.png`, `${item}_${tier}_mask.png`);
        }
      }
      files.push('sfx/legends.m4a');
      for (const key of SFX_KEYS) files.push(`sfx/${key}.m4a`);
      for (const id of Object.keys(studies)) {
        if (!/^[a-z_]+$/.test(id)) this.error(`Invalid illustration ID ${id}`);
        files.push(`ui/oaths/${id}.webp`);
      }

      for (const name of files) {
        const input = path.join(root, name);
        if (!fs.lstatSync(input).isFile() || fs.realpathSync(input) !== input) {
          this.error(`Refusing linked or non-file asset ${name}`);
        }
        const source = fs.readFileSync(input);
        if (name.startsWith('sfx/')) {
          const hash = createHash('sha256').update(source).digest('hex');
          if (hash !== samples[path.basename(name) as keyof typeof samples]) {
            this.error(`Unreviewed sample ${name}. Check the source and license first.`);
          }
        }
        this.emitFile({type: 'asset', fileName: `assets/${name}`, source});
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [minifyGlsl(), gameAssets()],
  // Offline field guides include video data. They are not game entry points.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    target: 'es2022',
    copyPublicDir: false,
    outDir: 'dist',
    assetsInlineLimit: 4096,
    sourcemap: false,
    // Reuse the same read-only catalogues in the main UI and the lazy battle modules.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/src\/data\/(deities|ascendantSkills|scaledText|treasures|packs|scrolls)\.ts$/.test(id)) return 'catalogues';
        },
      },
    },
  },
  server: { port: 5173, strictPort: false },
});
