"""Clean, isolated, quiet-window live performance benchmark for Mythborne V6.0 vs V6.1 A/B runs.

Zero screenshots or CDP tracing overhead during measured runs. Each case runs in a fresh isolated
Chrome profile against a local HTTP server serving the target Vite production build.

Examples:
  # Run V6.0 baseline in a quiet window (no parallel CPU simulations):
  python scripts/v61_perf/bench_live.py output/v6/v60-web --label v6.0 --out output/v61/perf/bench_v60.json

  # Run V6.1 candidate and print side-by-side A/B comparison:
  python scripts/v61_perf/bench_live.py dist --label v6.1 --out output/v61/perf/bench_v61.json --compare output/v61/perf/bench_v60.json
"""
from __future__ import annotations

import argparse
import gzip
import json
import statistics
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from v3_film import local_web

DEFAULT_CASES = '1366x768@1,390x844@2,1366x768@3,390x844@1r,844x390@2,320x568@3'

MONITOR_JS = r"""(seed) => {
  const a = window.__MYTHBORNE__;
  const origStart = a.startBattle.bind(a);
  const g = a.gl;

  const rep = window.__BENCH__ = {
    seed,
    startBattleMs: 0,
    uploadsAtBattleStart: 0,
    residentBytesAtStart: 0,
    artworkBytesAtStart: 0,
    raf: [],
    cpu: [],
    longtasks: [],
    uploadEvents: [],
    evictions: 0,
    actions: 0,
    first10Raf: [],
    first10Cpu: [],
    settlementCpuMs: 0,
    start: 0,
    end: 0,
    stage: null,
    enemies: [],
    layout: [],
    result: null,
  };

  // Count evictions lightly (O(1) overhead)
  const origUpload = g.upload.bind(g);
  g.upload = function(key, name, img, evictable) {
    const before = g.recent.size;
    const out = origUpload(key, name, img, evictable);
    if (evictable && g.recent.size < before + 1) {
      rep.evictions += (before + 1 - g.recent.size);
    }
    return out;
  };

  a.startBattle = (stage) => {
    const t0 = performance.now();
    const out = origStart(stage, seed);
    rep.startBattleMs = +(performance.now() - t0).toFixed(2);
    rep.uploadsAtBattleStart = g.uploads;
    rep.residentBytesAtStart = g.residentBytes;
    rep.artworkBytesAtStart = g.artworkBytes;
    return out;
  };

  const obs = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (rep.start && !rep.end) {
        rep.longtasks.push([+(e.startTime - rep.start).toFixed(1), +e.duration.toFixed(1)]);
      }
    }
  });
  try { obs.observe({ entryTypes: ['longtask'] }); } catch {}

  let prev = 0;
  let prevAction = null;
  let lastUploads = -1;
  const origLoop = a.loop.bind(a);
  a.loop = (now) => {
    if (a.screen !== 'battle' || rep.end) return origLoop(now);
    const t0 = performance.now();
    if (prev) {
      const dt = now - prev;
      rep.raf.push(+dt.toFixed(2));
      if (rep.first10Raf.length < 10) rep.first10Raf.push(+dt.toFixed(2));
    } else {
      rep.start = t0;
      rep.stage = a.battleState.stageId;
      rep.enemies = a.battleState.units.filter(u => u.team === 'enemy').map(u => [u.deityId, u.slot, u.maxHp]);
    }
    prev = now;
    const curr = a.fx.actionFrame?.action;
    if (curr && curr !== prevAction) { rep.actions++; prevAction = curr; }
    const out = origLoop(now);
    const cpu = +(performance.now() - t0).toFixed(2);
    rep.cpu.push(cpu);
    if (rep.first10Cpu.length < 10) rep.first10Cpu.push(cpu);
    if (g.uploads !== lastUploads) {
      lastUploads = g.uploads;
      rep.uploadEvents.push([rep.raf.length, g.uploads, g.artworkBytes, g.residentBytes]);
    }
    if (a.battleResult && !rep.end) {
      rep.end = performance.now();
      rep.settlementCpuMs = cpu;
      rep.layout = [g.qualityTier, g.fboW, g.fboH, a.settings.battleSpeed, a.battleResult.winner, a.battleResult.rounds, g.gl.getError()];
      rep.result = a.battleResult;
    }
    return out;
  };
  return true;
}"""


def pct(sorted_vals: list[float], q: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, max(0, int(len(sorted_vals) * q)))
    return round(sorted_vals[idx], 2)


def summarize_series(vals: list[float]) -> dict:
    s = sorted(vals)
    if not s:
        return {}
    return {
        'n': len(s),
        'avg': round(sum(s) / len(s), 2),
        'p50': pct(s, 0.50),
        'p95': pct(s, 0.95),
        'p99': pct(s, 0.99),
        'p999': pct(s, 0.999),
        'max': round(s[-1], 2),
        'over16_7': sum(1 for x in s if x > 16.7),
        'over33_4': sum(1 for x in s if x > 33.4),
        'over50': sum(1 for x in s if x > 50.0),
    }


def inspect_bundle(web_dir: Path) -> dict:
    assets_dir = web_dir / 'assets'
    js_files = sorted(assets_dir.glob('*.js')) if assets_dir.is_dir() else []
    css_files = sorted(assets_dir.glob('*.css')) if assets_dir.is_dir() else []

    def measure(files: list[Path]):
        items = []
        for f in files:
            data = f.read_bytes()
            items.append({
                'name': f.name,
                'rawBytes': len(data),
                'gzipBytes': len(gzip.compress(data, compresslevel=9)),
            })
        return items

    js = measure(js_files)
    css = measure(css_files)
    entry_js = next((x for x in js if x['name'].startswith('index-')), js[0] if js else None)
    entry_css = next((x for x in css if x['name'].startswith('index-')), css[0] if css else None)
    return {
        'jsChunkCount': len(js),
        'cssChunkCount': len(css),
        'entryJsRawBytes': entry_js['rawBytes'] if entry_js else 0,
        'entryJsGzipBytes': entry_js['gzipBytes'] if entry_js else 0,
        'totalJsRawBytes': sum(x['rawBytes'] for x in js),
        'totalJsGzipBytes': sum(x['gzipBytes'] for x in js),
        'entryCssRawBytes': entry_css['rawBytes'] if entry_css else 0,
        'entryCssGzipBytes': entry_css['gzipBytes'] if entry_css else 0,
        'totalCssRawBytes': sum(x['rawBytes'] for x in css),
        'totalCssGzipBytes': sum(x['gzipBytes'] for x in css),
        'jsFiles': js,
        'cssFiles': css,
    }


def run_case(browser, origin: str, size: str, speed: int, reduced: bool, seed: int) -> dict:
    w, h = map(int, size.split('x'))
    ctx = browser.new_context(viewport={'width': w, 'height': h}, has_touch=w < 600)
    p = ctx.new_page()
    errors: list[str] = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text[:400]) if m.type == 'error' else None)
    p.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    p.set_default_timeout(35000)

    def ready():
        p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open", timeout=40000)

    def click(sel: str):
        b = p.locator(sel + ':visible').first
        (b.tap if w < 600 else b.click)()

    try:
        t0 = time.perf_counter()
        p.goto(origin, wait_until='domcontentloaded')
        ready()
        boot_wall_ms = round((time.perf_counter() - t0) * 1000, 1)
        boot_stats = p.evaluate("""() => {
          const a = window.__MYTHBORNE__;
          const nav = performance.getEntriesByType('navigation')[0];
          return {
            coldStartMs: a.coldStartMs,
            domInteractiveMs: nav ? +nav.domInteractive.toFixed(1) : 0,
            bootUploads: a.gl.uploads,
            bootTextureMiB: a.gl.getPerfSnapshot().textureMiB,
            renderer: a.gl.getPerfSnapshot().renderer,
          };
        }""")

        # Import endgame save into empty slot 1
        click('[data-open-modal=settings]')
        click('[data-manage]')
        assert '空白存档' in p.locator('.profile').nth(1).inner_text()
        with p.expect_file_chooser() as fc:
            click('[data-import="1"]')
        fc.value.set_files(str(ROOT / 'docs' / 'Mythborne-V5-Endgame.json'))
        click('[data-accept]')
        p.wait_for_function("window.__MYTHBORNE__.save.slotIndex === 1")
        orig = p.evaluate("({version:window.__MYTHBORNE__.save.version,team:window.__MYTHBORNE__.save.formation,rounds:window.__MYTHBORNE__.save.totalBattles,floor:window.__MYTHBORNE__.save.endlessFloor})")

        click('[data-open-modal=settings]')
        click('[data-set-qual=high]')
        click(f'[data-pref-speed="{speed}"]')
        if p.evaluate('window.__MYTHBORNE__.settings.reducedMotion') != reduced:
            click('#set-reduced')
        click('[data-close-modal]')
        click('[data-nav=campaign]')
        p.wait_for_function("window.__MYTHBORNE__.sound.getBgmMode()==='audio' && window.__MYTHBORNE__.sound.buffers.size===24 && window.__MYTHBORNE__.sound.legends?.duration>=45.7")
        p.wait_for_timeout(500)

        p.evaluate(MONITOR_JS, seed)
        click('#btn-launch-battle')
        p.wait_for_function("!!window.__BENCH__.end", timeout=360000)

        rep = p.evaluate("window.__BENCH__")
        perf = p.evaluate("window.__MYTHBORNE__.gl.getPerfSnapshot()")

        # Reload persistence check
        p.reload(wait_until='domcontentloaded')
        ready()
        reloaded = p.evaluate("({version:window.__MYTHBORNE__.save.version,team:window.__MYTHBORNE__.save.formation,rounds:window.__MYTHBORNE__.save.totalBattles,floor:window.__MYTHBORNE__.save.endlessFloor,slot:window.__MYTHBORNE__.save.slotIndex})")
        expected_reload = dict(orig, slot=1, rounds=orig['rounds'] + 1, floor=orig['floor'] + int(rep['result']['winner'] == 'player'))
        assert rep['stage'] == 'endless-20' and len(rep['enemies']) == 6
        assert not errors and rep['layout'][-1] == 0, f'errors={errors} layout={rep["layout"]}'
        assert reloaded == expected_reload, f'reload mismatch: {reloaded} vs {expected_reload}'

        raf_s = summarize_series(rep['raf'])
        raf_after_f0 = summarize_series(rep['raf'][1:])
        cpu_s = summarize_series(rep['cpu'])
        mid_uploads = (rep['uploadEvents'][-1][1] - rep['uploadsAtBattleStart']) if rep['uploadEvents'] else 0

        return {
            'case': f'{size}@{speed}{"r" if reduced else ""}',
            'bootWallMs': boot_wall_ms,
            **boot_stats,
            'startBattleMs': rep['startBattleMs'],
            'frame0RafMs': rep['raf'][0] if rep['raf'] else 0,
            'frame0CpuMs': rep['cpu'][0] if rep['cpu'] else 0,
            'first5RafMs': rep['first10Raf'][:5],
            'raf': raf_s,
            'rafSteadyState': raf_after_f0,
            'cpu': cpu_s,
            'settlementCpuMs': rep['settlementCpuMs'],
            'longtasks': rep['longtasks'],
            'uploadsAtStart': rep['uploadsAtBattleStart'],
            'midBattleUploads': mid_uploads,
            'totalUploads': perf['uploads'],
            'evictions': rep['evictions'],
            'peakTextureMiB': perf['peakTextureMiB'],
            'textureMiB': perf['textureMiB'],
            'jsHeapMB': perf['jsHeapMB'],
            'actions': rep['actions'],
            'layout': rep['layout'],
            'errors': errors,
            'result': rep['result'],
        }
    finally:
        ctx.close()


def run_soak(browser, origin: str, battles: int = 5) -> list[dict]:
    ctx = browser.new_context(viewport={'width': 1366, 'height': 768})
    p = ctx.new_page()
    cdp = ctx.new_cdp_session(p)
    cdp.send('Performance.enable')
    p.set_default_timeout(35000)
    snaps = []
    try:
        p.goto(origin, wait_until='domcontentloaded')
        p.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open", timeout=40000)
        p.locator('[data-open-modal=settings]:visible').first.click()
        p.locator('[data-manage]:visible').first.click()
        with p.expect_file_chooser() as fc:
            p.locator('[data-import="1"]:visible').first.click()
        fc.value.set_files(str(ROOT / 'docs' / 'Mythborne-V5-Endgame.json'))
        p.locator('[data-accept]:visible').first.click()
        p.wait_for_function("window.__MYTHBORNE__.save.slotIndex === 1")
        p.evaluate("window.__MYTHBORNE__.setBattleSpeed(3)")
        p.locator('[data-nav=campaign]:visible').first.click()
        p.wait_for_timeout(300)

        for i in range(1, battles + 1):
            p.evaluate("() => { const a = window.__MYTHBORNE__; a.startBattle(a.campaign.current(a.save), 3201); }")
            p.wait_for_function("!!window.__MYTHBORNE__.battleResult", timeout=60000)
            if i % 2 == 0:
                for scr in ('campaign', 'roster', 'treasures', 'packs', 'campaign'):
                    p.evaluate(f"window.__MYTHBORNE__.navigate('{scr}')")
                    p.wait_for_timeout(100)
            cdp.send('HeapProfiler.collectGarbage')
            p.wait_for_timeout(100)
            m = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
            js = p.evaluate("""() => {
              const a = window.__MYTHBORNE__, g = a.gl;
              return {
                textures: g.textures.size, uploads: g.uploads,
                artworkMiB: +(g.artworkBytes/1048576).toFixed(2),
                peakMiB: +(g.highWater/1048576).toFixed(2),
                glError: g.gl.getError(),
                voices: a.sound.activeVoices.length,
              };
            }""")
            snaps.append({
                'battle': i,
                'heapMB': round(m.get('JSHeapUsedSize', 0) / 1048576, 2),
                'nodes': int(m.get('Nodes', 0)),
                'listeners': int(m.get('JSEventListeners', 0)),
                **js,
            })
        return snaps
    finally:
        ctx.close()


def print_comparison(base: dict, curr: dict):
    print(f"\n=== A/B COMPARISON: {base.get('label','base')} -> {curr.get('label','curr')} ===")
    b0, c0 = base['bundle'], curr['bundle']
    print(f"Entry JS raw:  {b0['entryJsRawBytes']/1024:.1f} KiB -> {c0['entryJsRawBytes']/1024:.1f} KiB ({(c0['entryJsRawBytes']-b0['entryJsRawBytes'])/1024:+.1f} KiB)")
    print(f"Entry JS gzip: {b0['entryJsGzipBytes']/1024:.1f} KiB -> {c0['entryJsGzipBytes']/1024:.1f} KiB ({(c0['entryJsGzipBytes']-b0['entryJsGzipBytes'])/1024:+.1f} KiB)")
    print(f"Entry CSS raw: {b0['entryCssRawBytes']/1024:.1f} KiB -> {c0['entryCssRawBytes']/1024:.1f} KiB ({(c0['entryCssRawBytes']-b0['entryCssRawBytes'])/1024:+.1f} KiB)")
    print("\n| Case | Frame0 rAF (ms) | Steady Max rAF (ms) | rAF P99 (ms) | CPU Max (ms) | Mid Uploads | Evictions | Peak Tex MiB |")
    print("|---|---:|---:|---:|---:|---:|---:|---:|")
    bmap = {x['case']: x for x in base['summary']}
    for c in curr['summary']:
        b = bmap.get(c['case'])
        if not b:
            continue
        print(
            f"| {c['case']} | {b['frame0RafMs']} -> {c['frame0RafMs']} "
            f"| {b['steadyMaxRafMs']} -> {c['steadyMaxRafMs']} "
            f"| {b['rafP99Ms']} -> {c['rafP99Ms']} "
            f"| {b['cpuMaxMs']} -> {c['cpuMaxMs']} "
            f"| {b['midBattleUploads']} -> {c['midBattleUploads']} "
            f"| {b['evictions']} -> {c['evictions']} "
            f"| {b['peakTextureMiB']} -> {c['peakTextureMiB']} |"
        )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('web', type=Path, help='Vite production build directory (e.g. output/v6/v60-web or dist)')
    ap.add_argument('--label', default='run', help='Label for this benchmark run (e.g. v6.0 or v6.1)')
    ap.add_argument('--out', type=Path, required=True, help='Output JSON path')
    ap.add_argument('--compare', type=Path, help='Optional baseline JSON to print A/B delta table')
    ap.add_argument('--cases', default=DEFAULT_CASES)
    ap.add_argument('--repeats', type=int, default=1, help='Repeats per case (median reported in summary)')
    ap.add_argument('--seed', type=int, default=3201)
    ap.add_argument('--soak', type=int, default=5, help='Consecutive battles for soak check (0 to skip)')
    args = ap.parse_args()

    bundle = inspect_bundle(args.web.resolve())
    raw_runs = []
    first_result = None

    with local_web(args.web.resolve()) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--enable-webgl', '--ignore-gpu-blocklist'])
        try:
            for case in args.cases.split(','):
                size, tag = case.split('@')
                speed = int(tag[0])
                reduced = tag.endswith('r')
                for r in range(args.repeats):
                    rec = run_case(browser, url, size, speed, reduced, args.seed)
                    if first_result is None:
                        first_result = rec['result']
                    else:
                        assert rec['result'] == first_result, f'{case} result diverged from baseline battle result!'
                    rec_clean = {k: v for k, v in rec.items() if k != 'result'}
                    rec_clean['repeat'] = r
                    raw_runs.append(rec_clean)
                    print(
                        f"[{args.label}] {rec['case']} (r{r}) | boot={rec['bootWallMs']}ms "
                        f"startBattle={rec['startBattleMs']}ms f0_raf={rec['frame0RafMs']}ms "
                        f"steady_max={rec['rafSteadyState']['max']}ms p99={rec['raf']['p99']}ms "
                        f"cpu_max={rec['cpu']['max']}ms midUpl={rec['midBattleUploads']} "
                        f"evict={rec['evictions']} texPeak={rec['peakTextureMiB']}MiB",
                        flush=True,
                    )
            soak_snaps = run_soak(browser, url, args.soak) if args.soak > 0 else []
        finally:
            browser.close()

    # Aggregate median across repeats per case
    summary = []
    for case in args.cases.split(','):
        group = [x for x in raw_runs if x['case'] == case]
        summary.append({
            'case': case,
            'repeats': len(group),
            'bootWallMs': round(statistics.median(x['bootWallMs'] for x in group), 1),
            'coldStartMs': round(statistics.median(x['coldStartMs'] for x in group), 1),
            'startBattleMs': round(statistics.median(x['startBattleMs'] for x in group), 2),
            'frame0RafMs': round(statistics.median(x['frame0RafMs'] for x in group), 2),
            'steadyMaxRafMs': round(statistics.median(x['rafSteadyState']['max'] for x in group), 2),
            'rafMaxMs': round(statistics.median(x['raf']['max'] for x in group), 2),
            'rafP99Ms': round(statistics.median(x['raf']['p99'] for x in group), 2),
            'cpuMaxMs': round(statistics.median(x['cpu']['max'] for x in group), 2),
            'settlementCpuMs': round(statistics.median(x['settlementCpuMs'] for x in group), 2),
            'longtaskCount': max(len(x['longtasks']) for x in group),
            'midBattleUploads': int(statistics.median(x['midBattleUploads'] for x in group)),
            'evictions': int(statistics.median(x['evictions'] for x in group)),
            'peakTextureMiB': round(statistics.median(x['peakTextureMiB'] for x in group), 2),
        })

    payload = {
        'label': args.label,
        'webDir': str(args.web.resolve()),
        'timestamp': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'seed': args.seed,
        'bundle': bundle,
        'summary': summary,
        'runs': raw_runs,
        'soak': soak_snaps,
        'gameplayParityVerified': True,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
    print(f"\nSaved benchmark report -> {args.out}")

    if args.compare and args.compare.is_file():
        print_comparison(json.loads(args.compare.read_text(encoding='utf8')), payload)


if __name__ == '__main__':
    main()
