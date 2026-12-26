"""Deep Chrome CDP Trace + Subsystem CPU/WebGL/DOM Profiler + 10-Battle Soak Probe for Mythborne V6.0.

DO NOT modify src/. Instruments window.__MYTHBORNE__ at runtime against output/v6/v60-web.
All wall-clock rAF timings captured while other agents run are explicitly tagged [under parallel load].
"""
from __future__ import annotations

import json
import sys
import time
from collections import defaultdict
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from v3_film import local_web

WEB = ROOT / 'output' / 'v6' / 'v60-web'
OUT = ROOT / 'output' / 'v61' / 'perf'
OUT.mkdir(parents=True, exist_ok=True)

PROBE_JS = r"""(seed) => {
  const a = window.__MYTHBORNE__;
  const glEng = a.gl;
  const gl = glEng.gl;

  const P = window.__V61_PERF__ = {
    frames: [],
    uploads: [],
    evictions: [],
    glCalls: { texImage2D: [], generateMipmap: [], finish: [], compileShader: [], linkProgram: [] },
    events: [],
    battleStartBreakdown: {},
    settlementBreakdown: {},
    subsystems: {},
  };

  const addSub = (name, ms) => {
    let s = P.subsystems[name];
    if (!s) s = P.subsystems[name] = { count: 0, totalMs: 0, maxMs: 0, over2ms: 0, over5ms: 0, samples: [] };
    s.count++;
    s.totalMs += ms;
    if (ms > s.maxMs) s.maxMs = ms;
    if (ms >= 2) s.over2ms++;
    if (ms >= 5) { s.over5ms++; s.samples.push([P.frames.length, +ms.toFixed(2)]); }
  };

  // Wrap WebGL2 costly calls
  for (const fn of ['texImage2D', 'generateMipmap', 'finish', 'compileShader', 'linkProgram']) {
    const orig = gl[fn].bind(gl);
    gl[fn] = function(...args) {
      const t0 = performance.now();
      const r = orig(...args);
      const dt = performance.now() - t0;
      if (dt >= 0.2 || fn === 'texImage2D' || fn === 'generateMipmap' || fn === 'finish') {
        const src = fn === 'texImage2D' ? args.at(-1) : null;
        const dims = src && src.width ? `${src.width}x${src.height}` : (fn === 'texImage2D' && typeof args[3] === 'number' ? `${args[3]}x${args[4]}` : '');
        P.glCalls[fn].push({ frame: P.frames.length, t: +(t0).toFixed(1), ms: +dt.toFixed(3), dims });
      }
      return r;
    };
  }

  // Wrap GlEngine.upload & raster & drawCameos
  const origUpload = glEng.upload.bind(glEng);
  glEng.upload = function(key, name, img, evictable) {
    const beforeRecent = glEng.recent.size;
    const beforeBytes = glEng.artworkBytes;
    const t0 = performance.now();
    const res = origUpload(key, name, img, evictable);
    const dt = performance.now() - t0;
    const evicted = Math.max(0, beforeRecent + (evictable ? 1 : 0) - glEng.recent.size);
    P.uploads.push({
      frame: P.frames.length, t: +t0.toFixed(1), key, name,
      w: img?.width || 0, h: img?.height || 0, evictable,
      evicted, ms: +dt.toFixed(3),
      bytesAfter: glEng.artworkBytes, residentAfter: glEng.residentBytes,
    });
    if (evicted > 0) P.evictions.push({ frame: P.frames.length, name, evicted, residentAfter: glEng.residentBytes });
    return res;
  };

  const origRaster = glEng.raster.bind(glEng);
  glEng.raster = function(img, x, y, w, h, ratio) {
    const t0 = performance.now();
    const r = origRaster(img, x, y, w, h, ratio);
    addSub('gl.raster', performance.now() - t0);
    return r;
  };

  const origCameos = glEng.drawCameos.bind(glEng);
  glEng.drawCameos = function(...args) {
    const t0 = performance.now();
    const r = origCameos(...args);
    addSub('gl.drawCameos', performance.now() - t0);
    return r;
  };

  // Wrap MythborneApp methods
  const wrapMethod = (obj, name, label) => {
    const orig = obj[name].bind(obj);
    obj[name] = function(...args) {
      const t0 = performance.now();
      const r = orig(...args);
      addSub(label, performance.now() - t0);
      return r;
    };
  };
  wrapMethod(a, 'updateState', 'app.updateState');
  wrapMethod(a, 'renderWebGL', 'app.renderWebGL');
  wrapMethod(a, 'syncBattleHud', 'app.syncBattleHud');
  wrapMethod(a, 'syncBattleOverlayPositions', 'app.syncBattleOverlayPositions');
  wrapMethod(a, 'renderUi', 'app.renderUi');
  wrapMethod(a.handFan, 'render', 'handFan.render');
  wrapMethod(a.presentation, 'sync', 'presentation.sync');
  wrapMethod(a.presentation, 'callout', 'presentation.callout');
  wrapMethod(a.scroll, 'sync', 'battleScroll.sync');
  wrapMethod(a.choreo, 'update', 'choreo.update');
  wrapMethod(a.fx, 'submitOverlayFx', 'fx.submitOverlayFx');
  wrapMethod(a.fx, 'submitGroundLayer', 'fx.submitGroundLayer');

  // Override startBattle to fix seed & record startup breakdown
  const origStart = a.startBattle.bind(a);
  a.startBattle = (stage) => {
    const t0 = performance.now();
    performance.mark('v61_startBattle_begin');
    const r = origStart(stage, seed);
    const dt = performance.now() - t0;
    performance.mark('v61_startBattle_end');
    performance.measure('v61_startBattle', 'v61_startBattle_begin', 'v61_startBattle_end');
    P.battleStartBreakdown = {
      totalStartBattleMs: +dt.toFixed(2),
      tStart: +t0.toFixed(1),
      domNodesAfterStart: document.querySelectorAll('*').length,
      uploadsAtStart: glEng.uploads,
      artworkBytesAtStart: glEng.artworkBytes,
      residentBytesAtStart: glEng.residentBytes,
      recentKeys: [...glEng.recent.keys()],
      permanentCount: glEng.textures.size - glEng.recent.size,
      galleryPanes: glEng.gallery.panes.size,
      galleryVisible: glEng.gallery.visible.size,
      handCanvases: document.querySelectorAll('#hand-fan-stage canvas').length,
    };
    return r;
  };

  // Wrap loop
  let prev = 0;
  let battleStarted = false;
  let battleEnded = false;
  const origLoop = a.loop.bind(a);
  a.loop = (now) => {
    if (a.screen !== 'battle' || battleEnded) return origLoop(now);
    const t0 = performance.now();
    const rafMs = prev ? now - prev : 0;
    prev = now;
    if (!battleStarted) {
      battleStarted = true;
      performance.mark('v61_battle_frame0_begin');
    }
    const uplBefore = P.uploads.length;
    const r = origLoop(now);
    const cpuMs = performance.now() - t0;
    const uplAfter = P.uploads.length;
    const frameIdx = P.frames.length;
    if (frameIdx === 0) performance.mark('v61_battle_frame0_end');
    if (frameIdx === 1) performance.mark('v61_battle_frame1_end');
    P.frames.push({
      i: frameIdx,
      now: +now.toFixed(2),
      rafMs: +rafMs.toFixed(2),
      cpuMs: +cpuMs.toFixed(2),
      uplDelta: uplAfter - uplBefore,
      action: a.fx.actionFrame?.action?.cast?.deityId || null,
      banner: a.choreo.activeBanner?.tag || null,
      busy: a.choreo.isBusy(),
      ended: !!a.battleResult,
    });
    if (a.battleResult && !battleEnded) {
      battleEnded = true;
      P.settlementBreakdown = {
        frameIdx,
        cpuMs: +cpuMs.toFixed(2),
        domNodes: document.querySelectorAll('*').length,
        uploadsTotal: glEng.uploads,
        artworkBytes: glEng.artworkBytes,
        residentBytes: glEng.residentBytes,
        recentKeys: [...glEng.recent.keys()],
        perf: glEng.getPerfSnapshot(),
      };
    }
    return r;
  };
  return true;
}"""


def summarize_trace(trace_events: list[dict], start_ts_us: float, end_ts_us: float) -> dict:
    """Extract all events overlapping [start_ts_us, end_ts_us] grouped by thread/category/name."""
    by_name = defaultdict(lambda: {'count': 0, 'dur_ms': 0.0, 'max_ms': 0.0})
    notable = []
    threads = {}
    for ev in trace_events:
        if ev.get('ph') == 'M' and ev.get('name') == 'thread_name':
            threads[(ev.get('pid'), ev.get('tid'))] = ev.get('args', {}).get('name', '?')

    for ev in trace_events:
        ph = ev.get('ph')
        ts = ev.get('ts', 0)
        dur = ev.get('dur', 0)
        if ph != 'X' or dur <= 0:
            continue
        if ts + dur < start_ts_us or ts > end_ts_us:
            continue
        dur_ms = dur / 1000.0
        name = ev.get('name', '?')
        tname = threads.get((ev.get('pid'), ev.get('tid')), f"{ev.get('pid')}:{ev.get('tid')}")
        key = f"[{tname}] {name}"
        rec = by_name[key]
        rec['count'] += 1
        rec['dur_ms'] += dur_ms
        if dur_ms > rec['max_ms']:
            rec['max_ms'] = dur_ms
        if dur_ms >= 3.0 and name not in ('ThreadControllerImpl::RunTask', 'RunTask', 'MessageLoop::RunTask', 'TaskQueueManager::ProcessTaskFromWorkQueue'):
            args_brief = {}
            args = ev.get('args', {})
            if isinstance(args, dict):
                data = args.get('data', args)
                if isinstance(data, dict):
                    for k in ('url', 'functionName', 'type', 'frame', 'layerId', 'width', 'height', 'imageType', 'mimeType', 'reason'):
                        if k in data:
                            args_brief[k] = str(data[k])[:100]
            notable.append({
                'offset_ms': round((ts - start_ts_us) / 1000.0, 2),
                'dur_ms': round(dur_ms, 2),
                'thread': tname,
                'cat': ev.get('cat', ''),
                'name': name,
                'args': args_brief,
            })

    notable.sort(key=lambda x: -x['dur_ms'])
    top_agg = sorted(
        ({'key': k, 'count': v['count'], 'dur_ms': round(v['dur_ms'], 2), 'max_ms': round(v['max_ms'], 2)}
         for k, v in by_name.items()),
        key=lambda x: -x['dur_ms']
    )[:40]
    return {'top_aggregated': top_agg, 'top_single_events': notable[:60]}


def run_trace_probe():
    with local_web(WEB.resolve()) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--enable-webgl', '--ignore-gpu-blocklist'])
        try:
            ctx = browser.new_context(viewport={'width': 1366, 'height': 768})
            page = ctx.new_page()
            cdp = ctx.new_cdp_session(page)
            page.set_default_timeout(32000)

            # 1) Measure cold startup
            t_nav = time.perf_counter()
            page.goto(url, wait_until='domcontentloaded')
            page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open")
            cold_ready_ms = (time.perf_counter() - t_nav) * 1000
            startup_info = page.evaluate("""() => {
              const a = window.__MYTHBORNE__;
              const g = a.gl;
              return {
                renderer: g.getPerfSnapshot().renderer,
                uploads: g.uploads,
                texturesCount: g.textures.size,
                recentCount: g.recent.size,
                sourcesCount: g.sources.size,
                artworkBytes: g.artworkBytes,
                residentBytes: g.residentBytes,
                domNodes: document.querySelectorAll('*').length,
                jsHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize/1048576).toFixed(2) : null,
                perfEntries: performance.getEntriesByType('navigation').map(n => ({
                  domInteractive: +n.domInteractive.toFixed(1),
                  loadEventEnd: +n.loadEventEnd.toFixed(1),
                  transferSize: n.transferSize,
                })),
              };
            }""")

            # Import endgame save into slot 1, set high quality & 1x speed
            page.locator('[data-open-modal=settings]:visible').first.click()
            page.locator('[data-manage]:visible').first.click()
            with page.expect_file_chooser() as fc:
                page.locator('[data-import="1"]:visible').first.click()
            fc.value.set_files(str(ROOT / 'docs' / 'Mythborne-V5-Endgame.json'))
            page.locator('[data-accept]:visible').first.click()
            page.wait_for_function("window.__MYTHBORNE__.save.slotIndex === 1")
            page.locator('[data-open-modal=settings]:visible').first.click()
            page.locator('[data-set-qual=high]:visible').first.click()
            page.locator('[data-pref-speed="1"]:visible').first.click()
            page.locator('[data-close-modal]:visible').first.click()
            page.locator('[data-nav=campaign]:visible').first.click()
            page.wait_for_function("window.__MYTHBORNE__.sound.getBgmMode()==='audio' && window.__MYTHBORNE__.sound.buffers.size===24")
            page.wait_for_timeout(600)

            pre_battle_info = page.evaluate("""() => {
              const g = window.__MYTHBORNE__.gl;
              return {
                uploads: g.uploads,
                texturesCount: g.textures.size,
                recentKeys: [...g.recent.keys()],
                residentBytes: g.residentBytes,
                artworkBytes: g.artworkBytes,
                bgmBuffers: [...window.__MYTHBORNE__.sound.bgmBuffers.keys()],
              };
            }""")

            # Inject probe
            page.evaluate(PROBE_JS, 3201)

            # Start Chrome trace right BEFORE clicking Launch Battle
            trace_chunks = []
            trace_done = False

            def on_data(params):
                trace_chunks.extend(params.get('value', []))

            def on_complete(_params):
                nonlocal trace_done
                trace_done = True

            cdp.on('Tracing.dataCollected', on_data)
            cdp.on('Tracing.tracingComplete', on_complete)
            cdp.send('Tracing.start', {
                'categories': ','.join([
                    'devtools.timeline', 'blink.user_timing', 'v8.execute',
                    'gpu', 'cc', 'webgl', 'disabled-by-default-devtools.timeline.frame',
                    'disabled-by-default-devtools.timeline',
                ]),
                'transferMode': 'ReportEvents',
            })

            page.locator('#btn-launch-battle:visible').first.click()
            # Capture first ~2.5 seconds (battle start + arrival + first card + first cast)
            page.wait_for_timeout(2500)
            cdp.send('Tracing.end')
            deadline = time.time() + 15
            while not trace_done and time.time() < deadline:
                page.wait_for_timeout(50)

            # Wait for the full battle to complete
            page.wait_for_function("!!window.__MYTHBORNE__.battleResult", timeout=240000)
            page.wait_for_timeout(300)
            perf_data = page.evaluate("window.__V61_PERF__")

            # Analyze trace around v61_startBattle_begin -> v61_battle_frame1_end (+500ms)
            marks = {}
            for ev in trace_chunks:
                if ev.get('name') in ('v61_startBattle_begin', 'v61_startBattle_end', 'v61_battle_frame0_begin', 'v61_battle_frame0_end', 'v61_battle_frame1_end'):
                    marks[ev['name']] = ev['ts']

            trace_summary = {'marks_us': marks}
            if 'v61_startBattle_begin' in marks and 'v61_battle_frame1_end' in marks:
                t_sb0 = marks['v61_startBattle_begin']
                t_sb1 = marks.get('v61_startBattle_end', t_sb0 + 50000)
                t_f0_end = marks.get('v61_battle_frame0_end', t_sb1 + 20000)
                t_f1_end = marks['v61_battle_frame1_end']
                trace_summary['phase_durations_ms'] = {
                    'startBattle_js_ms': round((t_sb1 - t_sb0) / 1000, 2),
                    'startBattle_end_to_frame0_begin_ms': round((marks.get('v61_battle_frame0_begin', t_sb1) - t_sb1) / 1000, 2),
                    'frame0_js_ms': round((t_f0_end - marks.get('v61_battle_frame0_begin', t_sb1)) / 1000, 2),
                    'frame0_end_to_frame1_end_ms': round((t_f1_end - t_f0_end) / 1000, 2),
                    'total_click_to_frame1_ms': round((t_f1_end - t_sb0) / 1000, 2),
                }
                trace_summary['window_startBattle_to_frame1'] = summarize_trace(trace_chunks, t_sb0 - 2000, t_f1_end + 5000)
                trace_summary['window_frame0_gap_only'] = summarize_trace(trace_chunks, t_f0_end - 1000, t_f1_end + 1000)
                trace_summary['window_full_2500ms'] = summarize_trace(trace_chunks, t_sb0, t_sb0 + 2500000)

            # Now run a 10-battle + multi-screen soak test at 3x speed in the same context
            soak = []
            page.evaluate("() => { window.__MYTHBORNE__.setBattleSpeed(3); }")

            cdp.send('Performance.enable')

            def snap_mem(label: str):
                metrics = {m['name']: m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
                js_info = page.evaluate("""() => {
                  const a = window.__MYTHBORNE__;
                  const g = a.gl;
                  return {
                    screen: a.screen,
                    textures: g.textures.size,
                    recent: g.recent.size,
                    sources: g.sources.size,
                    uploads: g.uploads,
                    artworkMiB: +(g.artworkBytes/1048576).toFixed(2),
                    residentMiB: +(g.residentBytes/1048576).toFixed(2),
                    peakMiB: +(g.highWater/1048576).toFixed(2),
                    galleryPanes: g.gallery.panes.size,
                    galleryVisible: g.gallery.visible.size,
                    brushes: a.presentation.brushes.size,
                    studies: a.presentation.studies.size,
                    soundVoices: a.sound.activeVoices.length,
                    soundBuffers: a.sound.buffers.size,
                    bgmBuffers: a.sound.bgmBuffers.size,
                    domNodes: document.querySelectorAll('*').length,
                    jsHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize/1048576).toFixed(2) : null,
                  };
                }""")
                soak.append({
                    'label': label,
                    'cdpNodes': metrics.get('Nodes'),
                    'cdpListeners': metrics.get('JSEventListeners'),
                    'cdpJSHeapMB': round(metrics.get('JSHeapUsedSize', 0) / 1048576, 2),
                    **js_info,
                })

            snap_mem('after_battle_0_settlement')

            for run_idx in range(1, 11):
                # Alternate between rematch and full screen cycle
                if run_idx % 3 == 0:
                    page.evaluate("() => { window.__MYTHBORNE__.navigate('campaign'); }")
                    page.wait_for_timeout(150)
                    for scr in ('roster', 'treasures', 'packs', 'title', 'campaign'):
                        page.evaluate(f"() => {{ window.__MYTHBORNE__.navigate('{scr}'); }}")
                        page.wait_for_timeout(150)
                    page.evaluate("() => { const a = window.__MYTHBORNE__; a.startBattle(a.campaign.current(a.save)); }")
                else:
                    page.evaluate("() => { const a = window.__MYTHBORNE__; a.startBattle(a.battleStage); }")
                page.wait_for_function("!!window.__MYTHBORNE__.battleResult", timeout=60000)
                page.wait_for_timeout(150)
                if run_idx in (1, 3, 5, 7, 10):
                    cdp.send('HeapProfiler.collectGarbage')
                    page.wait_for_timeout(100)
                    snap_mem(f'after_battle_{run_idx}_gc')

            result = {
                'note': 'Timing numbers collected [under parallel load] from other subagent simulations; Chrome trace structure, call-site attribution, WebGL upload counts, and memory soak metrics are structurally authoritative.',
                'coldReadyMs': round(cold_ready_ms, 1),
                'startupInfo': startup_info,
                'preBattleInfo': pre_battle_info,
                'battleStartBreakdown': perf_data['battleStartBreakdown'],
                'settlementBreakdown': perf_data['settlementBreakdown'],
                'subsystems': perf_data['subsystems'],
                'uploadCountDuringBattle': len(perf_data['uploads']),
                'evictionCountDuringBattle': len(perf_data['evictions']),
                'uploadsSummary': perf_data['uploads'],
                'evictionsSummary': perf_data['evictions'],
                'glCallsCounts': {k: len(v) for k, v in perf_data['glCalls'].items()},
                'glCallsSlowest': {
                    k: sorted(v, key=lambda x: -x['ms'])[:15]
                    for k, v in perf_data['glCalls'].items()
                },
                'topRafSpikes': sorted(perf_data['frames'], key=lambda f: -f['rafMs'])[:25],
                'topCpuSpikes': sorted(perf_data['frames'], key=lambda f: -f['cpuMs'])[:25],
                'first15Frames': perf_data['frames'][:15],
                'traceSummary': trace_summary,
                'soak10Battles': soak,
            }

            out_file = OUT / 'profile_trace_v60.json'
            out_file.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n', encoding='utf8')

            print('=== COLD STARTUP [under parallel load] ===')
            print(f'coldReadyMs={cold_ready_ms:.1f}ms | uploads={startup_info["uploads"]} | artworkMiB={startup_info["artworkBytes"]/1048576:.2f} | dom={startup_info["domNodes"]} | heap={startup_info["jsHeapMB"]}MB')
            print('\n=== PRE-BATTLE STATE ===')
            print(pre_battle_info)
            print('\n=== BATTLE START BREAKDOWN ===')
            print(json.dumps(perf_data['battleStartBreakdown'], indent=2))
            print('\n=== TRACE PHASE DURATIONS (CLICK -> FRAME 1) ===')
            print(json.dumps(trace_summary.get('phase_durations_ms', {}), indent=2))
            print('\n=== TOP SINGLE EVENTS IN FRAME 0 GAP ===')
            for ev in trace_summary.get('window_frame0_gap_only', {}).get('top_single_events', [])[:20]:
                print(f"  +{ev['offset_ms']:6.2f}ms | {ev['dur_ms']:6.2f}ms | [{ev['thread']}] {ev['name']} {ev['args']}")
            print('\n=== TOP SINGLE EVENTS IN STARTBATTLE->FRAME1 ===')
            for ev in trace_summary.get('window_startBattle_to_frame1', {}).get('top_single_events', [])[:20]:
                print(f"  +{ev['offset_ms']:6.2f}ms | {ev['dur_ms']:6.2f}ms | [{ev['thread']}] {ev['name']} {ev['args']}")
            print('\n=== FIRST 10 BATTLE FRAMES ===')
            for f in perf_data['frames'][:10]:
                print(' ', f)
            print('\n=== TOP 10 rAF SPIKES ===')
            for f in result['topRafSpikes'][:10]:
                print(' ', f)
            print('\n=== SUBSYSTEM CPU TOTALS & MAX ===')
            for k, v in sorted(perf_data['subsystems'].items(), key=lambda kv: -kv[1]['maxMs']):
                print(f"  {k:32s} calls={v['count']:5d} total={v['totalMs']:7.1f}ms avg={v['totalMs']/max(1,v['count']):.3f}ms max={v['maxMs']:6.2f}ms >=5ms:{v['over5ms']}")
            print('\n=== MID-BATTLE UPLOADS & EVICTIONS ===')
            print(f"  uploads={len(perf_data['uploads'])}, evictions={len(perf_data['evictions'])}")
            for u in sorted(perf_data['uploads'], key=lambda x: -x['ms'])[:15]:
                print(f"  frame={u['frame']:5d} {u['ms']:5.2f}ms {u['w']}x{u['h']} evict={u['evicted']} res={u['residentAfter']/1048576:.1f}MiB {u['name']}")
            print('\n=== 10-BATTLE SOAK ===')
            for s in soak:
                print(f"  {s['label']:28s} heap={s['cdpJSHeapMB']:5.2f}MB nodes={s['cdpNodes']:4d} list={s['cdpListeners']:4d} tex={s['textures']:3d} upl={s['uploads']:4d} art={s['artworkMiB']:6.2f}MiB panes={s['galleryPanes']:2d} voices={s['soundVoices']}")
            print(f'\nWrote {out_file}')
            ctx.close()
        finally:
            browser.close()


if __name__ == '__main__':
    run_trace_probe()
