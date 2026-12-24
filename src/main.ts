import './ui/styles.css';
import './ui/imperial.css';
import { MythborneApp } from './ui/app';

const app = new MythborneApp();
void app.init();

// Clean deterministic inspection hook for automated verification & perf telemetry
(window as unknown as { __MYTHBORNE__: MythborneApp }).__MYTHBORNE__ = app;
