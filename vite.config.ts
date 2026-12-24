import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Public-distribution hygiene plugin:
 * When MYTHBORNE_PUBLIC_BUILD=1 is set, strips local personal-use BGM tracks
 * from dist/assets/bgm/ so public builds never redistribute uncleared audio
 * (SoundEngine seamlessly falls back to original procedural Chinese pentatonic BGM).
 */
function isolateLocalBgmForPublicBuild(): Plugin {
  return {
    name: 'isolate-local-bgm-public-build',
    closeBundle() {
      if (process.env.MYTHBORNE_PUBLIC_BUILD !== '1') return;
      const bgmDistDir = path.resolve(__dirname, 'dist', 'assets', 'bgm');
      if (fs.existsSync(bgmDistDir)) {
        for (const f of fs.readdirSync(bgmDistDir)) {
          fs.unlinkSync(path.join(bgmDistDir, f));
        }
        fs.rmdirSync(bgmDistDir);
      }
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __MYTHBORNE_PUBLIC_BUILD__: JSON.stringify(process.env.MYTHBORNE_PUBLIC_BUILD === '1'),
  },
  plugins: [isolateLocalBgmForPublicBuild()],
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 4096,
    sourcemap: false,
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
