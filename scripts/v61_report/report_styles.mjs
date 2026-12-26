/**
 * Mythborne V6.1 Observatory Stylesheet — 玄墨漆金 · 朱砂碧玉
 * Deliberate lacquer-and-gilt astronomical/tactical design system.
 */

export function buildStyles(fontBase64) {
  return `
${fontBase64 ? `@font-face {
  font-family: 'MaShanZheng';
  src: url('data:font/woff2;base64,${fontBase64}') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}` : ''}

:root {
  --ink-abyss: #0b1215;
  --lacquer: #111c21;
  --lacquer-soft: #142228;
  --slate: #17252c;
  --slate-hi: #1d3039;
  --parchment: #f0e6d2;
  --parchment-dim: #d2c6b0;
  --silk: #9ab0b8;
  --silk-dim: #6f868f;
  --gilt: #e5b961;
  --gilt-soft: rgba(229, 185, 97, 0.16);
  --gilt-line: rgba(229, 185, 97, 0.28);
  --jade: #4fd4b5;
  --jade-soft: rgba(79, 212, 181, 0.15);
  --cinnabar: #e85d4a;
  --cinnabar-soft: rgba(232, 93, 74, 0.16);
  --prism: #7ce8ff;
  --prism-soft: rgba(124, 232, 255, 0.15);
  --hair: rgba(240, 230, 210, 0.10);
  --hair-strong: rgba(229, 185, 97, 0.24);
  --radius-sm: 4px;
  --radius: 8px;
  --radius-lg: 12px;
  --rail-w: 244px;
  --font-display: 'MaShanZheng', 'STKaiti', 'KaiTi', serif;
  --font-body: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, -apple-system, sans-serif;
  --font-mono: ui-monospace, "Cascadia Code", "Consolas", monospace;
}

*, *::before, *::after { box-sizing: border-box; }
html {
  scroll-behavior: smooth;
  background: var(--ink-abyss);
  color: var(--parchment);
  font-family: var(--font-body);
  font-size: 14px;
  line-height: 1.62;
  -webkit-font-smoothing: antialiased;
}
body {
  margin: 0;
  background:
    radial-gradient(1200px 620px at 82% -10%, rgba(79, 212, 181, 0.065), transparent 65%),
    radial-gradient(900px 540px at 12% 18%, rgba(229, 185, 97, 0.055), transparent 60%),
    var(--ink-abyss);
  color: var(--parchment);
  overflow-x: hidden;
}

.num, td.num, th.num, .kpi-val, .metric-val {
  font-variant-numeric: tabular-nums;
}

/* Focus & Accessibility */
:focus-visible {
  outline: 2px solid var(--gilt);
  outline-offset: 2px;
}
button {
  font-family: inherit;
  cursor: pointer;
  color: inherit;
  background: none;
  border: 0;
}
input, select, textarea {
  font-family: inherit;
  color: var(--parchment);
}
code, pre { font-family: var(--font-mono); overflow-wrap: anywhere; }

/* Layout Shell */
.obs-shell {
  display: grid;
  grid-template-columns: var(--rail-w) minmax(0, 1fr);
  min-height: 100vh;
}

/* Sticky Chapter Rail */
.obs-rail {
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
  background: linear-gradient(180deg, #0d161a 0%, #0a1114 100%);
  border-right: 1px solid var(--hair-strong);
  padding: 20px 14px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  z-index: 40;
}
.rail-brand {
  padding: 12px 12px 14px;
  border: 1px solid var(--gilt-line);
  border-radius: var(--radius);
  background: linear-gradient(145deg, rgba(229, 185, 97, 0.09), rgba(17, 28, 33, 0.92));
  position: relative;
}
.rail-brand::after {
  content: '实证';
  position: absolute;
  top: 10px;
  right: 10px;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(232, 93, 74, 0.7);
  color: var(--cinnabar);
  background: rgba(232, 93, 74, 0.12);
  font-family: var(--font-display);
  font-size: 13px;
  border-radius: 3px;
  transform: rotate(-6deg);
}
.rail-title {
  font-family: var(--font-display);
  font-size: 26px;
  line-height: 1.1;
  color: var(--gilt);
  letter-spacing: 0.04em;
}
.rail-sub {
  margin-top: 5px;
  font-size: 12px;
  color: var(--silk);
}
.rail-nav {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.rail-link {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border-radius: 6px;
  color: var(--silk);
  text-decoration: none;
  font-size: 13px;
  border-left: 2px solid transparent;
  transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}
.rail-link:hover {
  background: rgba(240, 230, 210, 0.05);
  color: var(--parchment);
}
.rail-link.active {
  background: linear-gradient(90deg, rgba(229, 185, 97, 0.15), rgba(229, 185, 97, 0.02));
  color: var(--gilt);
  border-left-color: var(--gilt);
  font-weight: 600;
}
.rail-seal {
  font-family: var(--font-display);
  font-size: 15px;
  width: 22px;
  text-align: center;
  color: var(--gilt);
  opacity: 0.85;
  flex-shrink: 0;
}
.rail-meta {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--hair);
  font-size: 11.5px;
  color: var(--silk-dim);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.rail-meta strong { color: var(--parchment-dim); font-weight: 600; }

/* Main Content Canvas */
.obs-main {
  min-width: 0;
  max-width: 1380px;
  width: 100%;
  margin: 0 auto;
  padding: 26px 32px 84px;
}

/* Chapter Section Framing */
.chapter {
  margin-top: 48px;
  scroll-margin-top: 24px;
}
.chapter:first-child { margin-top: 0; }
.chapter-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding-bottom: 14px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--hair-strong);
  position: relative;
}
.chapter-head::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: -1px;
  width: 120px;
  height: 2px;
  background: linear-gradient(90deg, var(--gilt), transparent);
}
.chapter-title-wrap {
  display: flex;
  align-items: center;
  gap: 14px;
}
.chapter-seal {
  width: 42px;
  height: 42px;
  border-radius: 6px;
  border: 1px solid var(--gilt-line);
  background: linear-gradient(145deg, rgba(229, 185, 97, 0.16), rgba(17, 28, 33, 0.9));
  color: var(--gilt);
  font-family: var(--font-display);
  font-size: 24px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.chapter-h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 31px;
  font-weight: 400;
  line-height: 1.15;
  color: var(--parchment);
  letter-spacing: 0.03em;
}
.chapter-desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--silk);
  max-width: 72ch;
}

/* Hero Proclamation Banner */
.hero-banner {
  position: relative;
  border: 1px solid var(--gilt-line);
  border-radius: var(--radius-lg);
  padding: 28px 30px 24px;
  background:
    radial-gradient(640px 260px at 90% 10%, rgba(229, 185, 97, 0.14), transparent 68%),
    radial-gradient(500px 240px at 14% 95%, rgba(79, 212, 181, 0.09), transparent 65%),
    linear-gradient(155deg, #132127 0%, #0d161a 60%, #101b20 100%);
  overflow: hidden;
}
.hero-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 24px;
}
.hero-h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(34px, 4.2vw, 50px);
  font-weight: 400;
  line-height: 1.12;
  color: var(--gilt);
  letter-spacing: 0.04em;
}
.hero-lead {
  margin: 10px 0 0;
  font-size: 14.5px;
  color: var(--parchment-dim);
  max-width: 68ch;
}
.hero-seal-box {
  text-align: right;
  padding: 12px 16px;
  border: 1px solid rgba(79, 212, 181, 0.32);
  background: rgba(11, 18, 21, 0.65);
  border-radius: var(--radius);
  min-width: 240px;
}
.hero-total-num {
  font-size: 32px;
  font-weight: 700;
  color: var(--jade);
  line-height: 1.1;
}
.hero-total-sub {
  font-size: 12px;
  color: var(--silk);
  margin-top: 4px;
}
.battle-tier-bar {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding-top: 16px;
  border-top: 1px solid var(--hair);
}
.tier-item {
  padding: 9px 12px;
  background: rgba(11, 18, 21, 0.54);
  border: 1px solid var(--hair);
  border-radius: 6px;
}
.tier-item-label { font-size: 11.5px; color: var(--silk); }
.tier-item-val { font-size: 17px; font-weight: 700; color: var(--parchment); margin-top: 2px; }
.tier-item-note { font-size: 11px; color: var(--silk-dim); margin-top: 2px; }

/* Panels & Surfaces */
.panel {
  background: var(--lacquer);
  border: 1px solid var(--hair);
  border-radius: var(--radius);
  padding: 18px 20px;
  min-width: 0;
  max-width: 100%;
}
.panel-gilt { border-color: var(--gilt-line); }
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.panel-title {
  margin: 0;
  font-size: 15.5px;
  font-weight: 600;
  color: var(--parchment);
}
.panel-sub { font-size: 12px; color: var(--silk); margin: 2px 0 0; }

.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.grid-12-8 { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 16px; }
.grid-8-12 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr); gap: 16px; }
.stack { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.stack > * { min-width: 0; }

/* KPI Delta Ribbon (Structured Tabular Strip, not generic SaaS grid) */
.kpi-ledger {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  border: 1px solid var(--hair-strong);
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--lacquer);
}
.kpi-cell {
  padding: 14px 15px;
  border-right: 1px solid var(--hair);
  border-bottom: 1px solid var(--hair);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kpi-cell:nth-child(5n) { border-right: 0; }
.kpi-ledger-4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.kpi-ledger-4 .kpi-cell:nth-child(5n) { border-right: 1px solid var(--hair); }
.kpi-ledger-4 .kpi-cell:nth-child(4n) { border-right: 0; }
.kpi-label { font-size: 12px; color: var(--silk); }
.kpi-val { font-size: 20px; font-weight: 700; color: var(--parchment); line-height: 1.2; }
.kpi-flow { font-size: 12px; color: var(--silk-dim); }
.kpi-delta {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  font-size: 11.5px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 99px;
}
.delta-good { background: var(--jade-soft); color: var(--jade); }
.delta-warn { background: var(--gilt-soft); color: var(--gilt); }
.delta-bad { background: var(--cinnabar-soft); color: var(--cinnabar); }
.delta-info { background: var(--prism-soft); color: var(--prism); }

/* Controls, Filter Bars, Segmented Switches */
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.seg-group {
  display: inline-flex;
  background: var(--ink-abyss);
  border: 1px solid var(--hair);
  border-radius: 6px;
  padding: 2px;
  gap: 2px;
  flex-wrap: wrap;
}
.seg-btn {
  padding: 5px 11px;
  border-radius: 4px;
  font-size: 12.5px;
  color: var(--silk);
  transition: background 0.14s, color 0.14s;
}
.seg-btn:hover { color: var(--parchment); }
.seg-btn.active {
  background: var(--slate-hi);
  color: var(--gilt);
  font-weight: 600;
  box-shadow: inset 0 0 0 1px var(--gilt-line);
}
.pill-btn {
  padding: 5px 11px;
  border-radius: 99px;
  font-size: 12px;
  border: 1px solid var(--hair);
  background: var(--slate);
  color: var(--silk);
}
.pill-btn:hover { border-color: var(--gilt-line); color: var(--parchment); }
.pill-btn.active {
  border-color: var(--gilt);
  background: var(--gilt-soft);
  color: var(--gilt);
  font-weight: 600;
}
.input-ctrl, .select-ctrl {
  background: var(--ink-abyss);
  border: 1px solid var(--hair);
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 12.5px;
  color: var(--parchment);
}
.input-ctrl:focus, .select-ctrl:focus {
  border-color: var(--gilt);
  outline: none;
}

/* Badges & Tags */
.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid transparent;
  white-space: nowrap;
}
.b-origin { background: rgba(229, 185, 97, 0.17); color: #f3cd7a; border-color: rgba(229, 185, 97, 0.42); }
.b-prism { background: rgba(124, 232, 255, 0.15); color: #8eeeff; border-color: rgba(124, 232, 255, 0.36); }
.b-gold { background: rgba(79, 212, 181, 0.14); color: #7ce5c9; border-color: rgba(79, 212, 181, 0.34); }
.b-p0, .b-cinnabar { background: rgba(232, 93, 74, 0.18); color: #ff8e7e; border-color: rgba(232, 93, 74, 0.44); }
.b-p1 { background: rgba(232, 140, 74, 0.18); color: #ffb37a; border-color: rgba(232, 140, 74, 0.42); }
.b-p2 { background: rgba(154, 176, 184, 0.14); color: var(--silk); border-color: rgba(154, 176, 184, 0.32); }
.b-jade { background: var(--jade-soft); color: var(--jade); border-color: rgba(79, 212, 181, 0.36); }
.b-muted { background: rgba(240, 230, 210, 0.06); color: var(--silk); border-color: var(--hair); }

/* Data Tables */
.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--hair);
  border-radius: var(--radius);
  background: var(--lacquer);
}
table.obs-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}
table.obs-table th {
  text-align: left;
  padding: 9px 11px;
  background: #0e181d;
  color: var(--silk);
  font-weight: 600;
  border-bottom: 1px solid var(--hair-strong);
  white-space: nowrap;
}
table.obs-table td {
  padding: 8px 11px;
  border-bottom: 1px solid var(--hair);
  vertical-align: middle;
}
table.obs-table tbody tr:hover { background: rgba(229, 185, 97, 0.045); }
table.obs-table th.num, table.obs-table td.num { text-align: right; }

/* Section 2: 26-Hero Codex Plates */
.hero-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 12px;
}
.hero-plate {
  text-align: left;
  padding: 0;
  border-radius: var(--radius);
  background: var(--lacquer);
  border: 1px solid var(--hair);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.hero-plate:hover {
  border-color: var(--gilt);
  transform: translateY(-2px);
}
.hero-plate.changed { border-color: rgba(79, 212, 181, 0.34); }
.hero-plate-top {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 10px;
  padding: 10px 10px 8px;
  align-items: center;
}
.hero-thumb {
  width: 76px;
  height: 89px;
  border-radius: 5px;
  object-fit: cover;
  border: 1px solid var(--gilt-line);
  background: #0a1013;
  display: block;
}
.hero-name-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
}
.hero-name { font-size: 15px; font-weight: 700; color: var(--parchment); }
.hero-rank { font-size: 11px; color: var(--gilt); font-weight: 700; }
.hero-subtitle { font-size: 11.5px; color: var(--silk); margin: 2px 0 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hero-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.hero-plate-metrics {
  padding: 8px 10px 10px;
  border-top: 1px solid var(--hair);
  background: rgba(11, 18, 21, 0.45);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.wr-bar-row { display: flex; justify-content: space-between; font-size: 12px; align-items: baseline; }
.bar-track {
  height: 5px;
  border-radius: 99px;
  background: rgba(240, 230, 210, 0.09);
  overflow: hidden;
}
.bar-fill { height: 100%; border-radius: 99px; }
.hero-mini-stats {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--silk);
}

/* Section 3: Battlefield 2x3 Sandtable Lineup Cards */
.lineup-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.lineup-card {
  background: var(--lacquer);
  border: 1px solid var(--hair);
  border-radius: var(--radius);
  padding: 16px 18px;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 18px;
}
.lineup-card.rank-top3 { border-color: var(--gilt-line); }
.lineup-head {
  grid-column: 1 / -1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--hair);
}
.lineup-rank-badge {
  font-family: var(--font-display);
  font-size: 22px;
  color: var(--gilt);
  min-width: 34px;
}
.sandtable {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sand-row {
  display: grid;
  grid-template-columns: 44px repeat(3, minmax(0, 1fr));
  gap: 8px;
  align-items: center;
}
.sand-row-lbl {
  font-size: 11px;
  color: var(--silk-dim);
  text-align: center;
  border: 1px solid var(--hair);
  border-radius: 4px;
  padding: 3px 0;
  background: rgba(11, 18, 21, 0.6);
}
.seat-slot {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 7px;
  border-radius: 6px;
  background: var(--slate);
  border: 1px solid var(--hair);
  text-align: left;
  transition: border-color 0.14s;
}
.seat-slot:hover { border-color: var(--gilt); }
.seat-slot img {
  width: 34px;
  height: 40px;
  border-radius: 4px;
  object-fit: cover;
  border: 1px solid var(--gilt-line);
  flex-shrink: 0;
}
.seat-pos { font-size: 10px; color: var(--silk-dim); line-height: 1.1; }
.seat-name { font-size: 12px; font-weight: 600; color: var(--parchment); line-height: 1.25; }
.loadout-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
  align-items: center;
}
.relic-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px 3px 4px;
  border-radius: 99px;
  background: rgba(11, 18, 21, 0.72);
  border: 1px solid var(--gilt-line);
  font-size: 11.5px;
  color: var(--parchment-dim);
}
.relic-chip img { width: 20px; height: 20px; object-fit: contain; }
.scroll-chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(124, 232, 255, 0.08);
  border: 1px solid rgba(124, 232, 255, 0.24);
  font-size: 11px;
  color: var(--prism);
}
.bracket-bars {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  margin-top: 6px;
}
.bracket-cell {
  background: rgba(11, 18, 21, 0.55);
  border: 1px solid var(--hair);
  border-radius: 5px;
  padding: 6px 7px;
  text-align: center;
}
.bracket-lbl { font-size: 10.5px; color: var(--silk-dim); }
.bracket-val { font-size: 13.5px; font-weight: 700; margin: 2px 0 4px; }

/* Section 4: Interactive Matrices & Heatmaps */
.matrix-scroll {
  overflow: auto;
  max-width: 100%;
  border: 1px solid var(--hair);
  border-radius: var(--radius);
  background: #0a1013;
  padding: 10px;
}
.syn-grid {
  border-collapse: separate;
  border-spacing: 2px;
  font-size: 10.5px;
  margin: 0 auto;
}
.syn-grid th {
  font-weight: 500;
  color: var(--silk);
  padding: 2px 4px;
  white-space: nowrap;
}
.syn-grid th.col-hdr {
  writing-mode: vertical-rl;
  text-orientation: upright;
  height: 54px;
  vertical-align: bottom;
  font-size: 10.5px;
  padding: 2px 1px;
}
.syn-cell {
  width: 24px;
  height: 24px;
  text-align: center;
  border-radius: 3px;
  cursor: pointer;
  font-size: 9.5px;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.92);
  transition: transform 0.08s;
}
.syn-cell:hover { transform: scale(1.22); position: relative; z-index: 3; outline: 1px solid var(--gilt); }
.syn-cell.diag { background: rgba(240, 230, 210, 0.05) !important; color: var(--silk-dim); cursor: default; }
.syn-hl { outline: 1px solid rgba(229, 185, 97, 0.55); }

.heat-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 3px;
  font-size: 11.5px;
}
.heat-table th { color: var(--silk); font-weight: 600; padding: 5px 6px; text-align: center; }
.heat-table th.row-lbl { text-align: left; white-space: nowrap; }
.heat-td {
  text-align: center;
  padding: 6px 4px;
  border-radius: 4px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  cursor: pointer;
}
.heat-td:hover { outline: 1px solid var(--gilt); }

/* Floating Tooltip */
.obs-tooltip {
  position: fixed;
  z-index: 900;
  pointer-events: none;
  background: rgba(11, 18, 21, 0.96);
  border: 1px solid var(--gilt);
  border-radius: 6px;
  padding: 9px 12px;
  font-size: 12px;
  color: var(--parchment);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55);
  max-width: 290px;
  display: none;
}

/* SVG Chart Containers */
.chart-box {
  width: 100%;
  overflow-x: auto;
}
.chart-svg {
  width: 100%;
  height: auto;
  display: block;
}

/* Section 7: Authentic V6.1 richText.css highlight tokens */
.kw-scale { color: #72f0dc; font-weight: 700; }
.kw-num { color: #f4dfa6; font-weight: 600; }
.kw-aid { color: #7ee5a5; font-weight: 600; }
.kw-ctrl { color: #ff9a8b; font-weight: 600; }
.kw-true { color: #ffe7a2; font-weight: 600; }
.kw-elem-fire { color: #ff9473; font-weight: 600; }
.kw-elem-water { color: #79ccff; font-weight: 600; }
.kw-elem-thunder { color: #b8d4ff; font-weight: 600; }
.kw-elem-metal { color: #f6d87e; font-weight: 600; }
.kw-elem-wood { color: #7ae3a4; font-weight: 600; }
.kw-elem-earth { color: #e5b47c; font-weight: 600; }
.kw-note { color: #b2c4b9; opacity: 0.78; font-size: 0.93em; font-weight: 400; }

.richtext-stage {
  background: #0d2324;
  border: 1px solid rgba(221, 186, 120, 0.32);
  border-radius: var(--radius);
  padding: 16px 18px;
  font-size: 14px;
  line-height: 1.72;
  color: var(--parchment);
}
.copy-diff-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
}
.copy-box {
  padding: 11px 13px;
  border-radius: 6px;
  font-size: 12.5px;
  line-height: 1.62;
  white-space: pre-line;
}
.copy-before { background: rgba(232, 93, 74, 0.08); border: 1px solid rgba(232, 93, 74, 0.28); color: #e4c9c3; }
.copy-after { background: rgba(79, 212, 181, 0.08); border: 1px solid rgba(79, 212, 181, 0.30); color: var(--parchment); }

/* Section 8: Interactive Before/After Drag Comparison Slider */
.ba-stage {
  position: relative;
  width: 100%;
  max-width: 860px;
  margin: 0 auto;
  border-radius: var(--radius);
  overflow: hidden;
  border: 1px solid var(--gilt-line);
  background: #080d10;
  user-select: none;
  touch-action: pan-y;
}
.ba-img {
  display: block;
  width: 100%;
  height: auto;
  max-height: 540px;
  object-fit: contain;
  background: #080d10;
}
.ba-after-wrap {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.ba-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--gilt);
  box-shadow: 0 0 12px rgba(229, 185, 97, 0.85);
  cursor: ew-resize;
  z-index: 5;
}
.ba-knob {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--ink-abyss);
  border: 2px solid var(--gilt);
  color: var(--gilt);
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 13px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65);
}
.ba-tag {
  position: absolute;
  top: 10px;
  padding: 3px 10px;
  border-radius: 4px;
  font-size: 11.5px;
  font-weight: 600;
  background: rgba(11, 18, 21, 0.84);
  border: 1px solid var(--hair-strong);
  z-index: 4;
}
.ba-tag.left { left: 10px; color: var(--cinnabar); }
.ba-tag.right { right: 10px; color: var(--jade); }

/* Slide-Over Hero Detail Inspector Drawer */
.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(5, 9, 11, 0.72);
  backdrop-filter: blur(4px);
  z-index: 800;
  display: none;
  justify-content: flex-end;
}
.drawer-backdrop.open { display: flex; }
.drawer-panel {
  width: min(560px, 100vw);
  height: 100vh;
  overflow-y: auto;
  background: linear-gradient(180deg, #121f25 0%, #0b1215 100%);
  border-left: 1px solid var(--gilt-line);
  padding: 22px 22px 36px;
  box-shadow: -16px 0 48px rgba(0, 0, 0, 0.65);
}
.drawer-close {
  padding: 5px 11px;
  border-radius: 6px;
  border: 1px solid var(--hair-strong);
  background: var(--slate);
  color: var(--parchment);
  font-size: 12.5px;
}
.drawer-close:hover { border-color: var(--gilt); color: var(--gilt); }

/* Fullscreen Lightbox */
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 950;
  background: rgba(4, 8, 10, 0.92);
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  gap: 12px;
}
.lightbox.open { display: flex; }
.lightbox img {
  max-width: min(94vw, 1280px);
  max-height: 82vh;
  border-radius: var(--radius);
  border: 1px solid var(--gilt-line);
  object-fit: contain;
}

/* Code / Command Copy Cards */
.cmd-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  background: #0a1013;
  border: 1px solid var(--hair);
  border-radius: 6px;
}
.cmd-code {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--prism);
  overflow-x: auto;
  white-space: nowrap;
}
.copy-btn {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 11.5px;
  border: 1px solid var(--gilt-line);
  background: var(--gilt-soft);
  color: var(--gilt);
}
.copy-btn:hover { background: rgba(229, 185, 97, 0.28); }

/* Accordion / Details */
details.bug-row {
  background: var(--lacquer);
  border: 1px solid var(--hair);
  border-radius: 6px;
  padding: 10px 14px;
}
details.bug-row[open] { border-color: var(--gilt-line); }
details.bug-row summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
details.bug-row summary::-webkit-details-marker { display: none; }
.bug-body {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--hair);
  font-size: 12.5px;
  color: var(--parchment-dim);
  display: grid;
  gap: 6px;
}

/* Responsive Breakpoints (1920 -> 1440 -> 1280 -> 768 -> 390) */
@media (max-width: 1120px) {
  .obs-shell { grid-template-columns: minmax(0, 1fr); }
  .obs-rail {
    position: sticky;
    top: 0;
    height: auto;
    min-width: 0;
    width: 100%;
    max-width: 100vw;
    flex-direction: row;
    align-items: center;
    padding: 8px 12px;
    border-right: 0;
    border-bottom: 1px solid var(--hair-strong);
    gap: 10px;
    overflow-x: auto;
    overflow-y: hidden;
  }
  .rail-brand {
    padding: 4px 10px;
    flex-shrink: 0;
    border: 0;
    background: transparent;
  }
  .rail-brand::after, .rail-sub, .rail-meta { display: none; }
  .rail-title { font-size: 20px; white-space: nowrap; }
  .rail-nav { flex-direction: row; gap: 4px; flex-wrap: nowrap; }
  .rail-link { padding: 6px 9px; white-space: nowrap; border-left: 0; border-bottom: 2px solid transparent; }
  .rail-link.active { border-bottom-color: var(--gilt); }
  .obs-main { padding: 18px 18px 64px; }
  .kpi-ledger, .kpi-ledger-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kpi-cell:nth-child(5n), .kpi-ledger-4 .kpi-cell:nth-child(4n) { border-right: 1px solid var(--hair); }
  .kpi-cell:nth-child(2n) { border-right: 0; }
}

@media (max-width: 860px) {
  .hero-top { grid-template-columns: minmax(0, 1fr); }
  .grid-2, .grid-3, .grid-12-8, .grid-8-12, .lineup-card, .copy-diff-grid { grid-template-columns: minmax(0, 1fr); }
  .battle-tier-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hero-seal-box { text-align: left; width: 100%; }
}

@media (max-width: 540px) {
  .obs-main { padding: 14px 12px 56px; }
  .hero-banner { padding: 18px 16px; }
  .chapter-h2 { font-size: 25px; }
  .battle-tier-bar { grid-template-columns: minmax(0, 1fr); }
  .sand-row { grid-template-columns: minmax(0, 1fr); }
  .sand-row-lbl { text-align: left; padding: 3px 8px; }
  .bracket-bars { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .hero-grid { grid-template-columns: minmax(0, 1fr); }
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  * { transition: none !important; animation: none !important; }
}
`;
}
