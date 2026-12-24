/** The pre-unification benchmark imports removed material/XP APIs. Keep the
 * reference implementation out of the game and current save model. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const revision = '5bac559aba9e169ab494b6c2b88e07dd80a32ab5';
const repo = fileURLToPath(new URL('..', import.meta.url));
export const runner = resolve(repo, 'node_modules/vite-node/vite-node.mjs');

export function studyRoot() {
  const root = resolve(repo, 'output/v3/tactics/archive-5bac559');
  const git = (...args) => execFileSync('git', args, { cwd: repo, windowsHide: true });
  const files = git('ls-tree', '-r', '--name-only', revision, '--', 'src/data', 'src/engine', 'src/types.ts', 'scripts')
    .toString('utf8').split(/\r?\n/);
  for (const name of files) {
    if (!/^(src\/(types|(?:data|engine)\/\w+)\.ts|scripts\/v3_strategy\w*\.(ts|mjs))$/.test(name)) continue;
    const target = resolve(root, name);
    const body = git('show', revision + ':' + name);
    if (existsSync(target) && readFileSync(target).equals(body)) continue;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, body);
  }
  console.log('Historical progression only (5bac559):', resolve(root, 'output/v3/tactics'));
  return root;
}
