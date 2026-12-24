// Historical progression study at 5bac559. See docs/v3-strategy.md.
// This legacy entry point intentionally runs the original script and engine together.
import { execFileSync } from 'node:child_process';
import { runner, studyRoot } from './v3_strategy_archive.mjs';

execFileSync(process.execPath, [runner, 'scripts/v3_strategy_economy.ts'], {
  cwd: studyRoot(), stdio: 'inherit', windowsHide: true,
});
