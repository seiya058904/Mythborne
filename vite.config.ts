import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { SFX_KEYS } from './src/audio/samples';
import samples from './scripts/sfx_sha256.json';
import studies from './src/render/studies.json';

// Vite still resolves /assets CSS and icon references relative to the HTML.
// Never copy the public tree wholesale, even temporarily, to a distribution.
function gameAssets(): Plugin {
  return {
    name: 'mythborne-assets',
    apply: 'build',
    generateBundle() {
      const root = path.resolve(__dirname, 'public', 'assets');
      const files = [
        'ui/incarnations.webp', 'ui/brushfire.webp', 'ui/heavens.webp', 'ui/sacraments.webp',
        'ui/firmament.webp','ui/gestures.webp','ui/streaks.webp','ui/brocade.webp',
        'ui/impact-seals.webp', 'ui/fanfare.webp',
        'ui/terraces.webp',
        'ui/hunters.webp',
        'ui/instruments.webp',
        'ui/leaves.webp',
        'ui/endpapers.webp', 'ui/vestments.webp',
        'ui/tablets.webp',
        'ui/offerings.webp', 'ui/arsenal.png',
        'ui/strikes.webp', 'ui/assault.webp', 'ui/poles.png', 'ui/companions.webp', 'ui/epiphanies.webp',
        'ui/origins.webp', 'ui/immortality.webp', 'ui/abyss.webp',
        'ui/omensEast.webp', 'ui/omensWest.webp', 'ui/immortals.webp', 'ui/daoyuan.webp', 'ui/visions.png', 'ui/realms.png', 'bgm/bgm_menu.m4a', 'bgm/bgm_battle.m4a', 'ui/regalia.png', 'ui/waves.png', 'ui/icons.png', 'ui/scroll.png', 'ui/washes.png', 'ui/dais.png', 'ui/omens.png', 'ui/jewels.png', 'ui/register.png', 'ui/dragoncase.png', 'ui/aureoles.png', 'ui/ascension.png', 'ui/cirrus.png', 'ui/ming.png', 'ui/portal.png', 'ui/lacquer.png', 'ui/medallions.png', 'ui/skyarchive.png', 'ui/invocations.png', 'ui/caskets.png', 'ui/oracle.png', 'ui/clasps.png', 'ui/writ.png', 'ui/votives.png', 'ui/cinnabar.png', 'ui/pillars.png', 'ui/axes.png', 'ui/dawn.png', 'ui/enamel.png', 'ui/glaives.png', 'ui/tempest.png', 'ui/inks.png', 'ui/edicts.png', 'ui/swords.png', 'ui/crest.png', 'ui/decrees.png',
        'card_back.png', 'card_back_mask.png', 'cards_mask_atlas.png', 'cards_figure_atlas.png', 'treasures_mask_atlas.png',
        'scenes/altar.png', 'scenes/life.png', 'type/ma-shan-zheng.woff2', 'type/ma-shan-zheng-extended.woff2', 'type/OFL.txt',
      ];
      for (const atlas of ['cards', 'treasures', 'fx', 'props']) {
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
  plugins: [gameAssets()],
  build: {
    target: 'es2022',
    copyPublicDir: false,
    outDir: 'dist',
    assetsInlineLimit: 4096,
    sourcemap: false,
  },
  server: { port: 5173, strictPort: false },
});
