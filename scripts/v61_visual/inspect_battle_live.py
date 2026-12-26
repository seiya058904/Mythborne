#!/usr/bin/env python3
"""Run real live 1x and 2x battles on the V6.0 production build across diverse lineups
covering all 26 heroes & key bosses across desktop, mobile portrait, and mobile landscape.

Captures live mid-action frames (cut-ins, impacts, crowded buff/HP states, action scroll,
Boss Phase 2) and runs automated DOM/WebGL/overlap checks on every captured frame.
"""
from __future__ import annotations

import json
import sys
import traceback
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
WEB_DIR = ROOT / 'output' / 'v6' / 'v60-web'
OUT_DIR = ROOT / 'output' / 'v61' / 'visual'
BATTLE_DIR = OUT_DIR / 'v60_baseline' / 'battle' / 'live'

SCENARIOS = [
    {
        'name': 'live_t1_1366_1x_luohou',
        'size': (1366, 768, 1, False),
        'speed': 1,
        'team': ['pangu', 'sun_wukong', 'nezha', 'yang_jian', 'nuwa', 'tongtian'],
        'stage_hint': 'endless',
        'seed': 3201,
    },
    {
        'name': 'live_t2_390_2x_aobing',
        'size': (390, 844, 2, True),
        'speed': 2,
        'team': ['xingtian', 'ao_bing', 'wen_zhong', 'hou_yi', 'yunxiao', 'laojun'],
        'stage_hint': 'endless',
        'seed': 3202,
    },
    {
        'name': 'live_t3_1366_2x_niumowang',
        'size': (1366, 768, 1, False),
        'speed': 2,
        'team': ['niu_mowang', 'hong_haier', 'yuanshi', 'fuxi', 'guanyin', 'baize'],
        'stage_hint': 'endless',
        'seed': 3203,
    },
    {
        'name': 'live_t4_844x390_2x_lijing',
        'size': (844, 390, 2, True),
        'speed': 2,
        'team': ['zhu_bajie', 'sha_wujing', 'tang_sanzang', 'zhao_gongming', 'tieshan', 'leizhenzi'],
        'stage_hint': 'endless',
        'seed': 3204,
    },
    {
        'name': 'live_t5_390_1x_wenzhong',
        'size': (390, 844, 2, True),
        'speed': 1,
        'team': ['jiang_ziya', 'shen_gongbao', 'pangu', 'sun_wukong', 'nuwa', 'tongtian'],
        'stage_hint': 'endless',
        'seed': 3205,
    },
]

LIVE_AUDIT_JS = r"""() => {
  const app = window.__MYTHBORNE__;
  const vw = window.innerWidth, vh = window.innerHeight;
  const glErr = app?.gl?.gl ? app.gl.gl.getError() : -1;
  const st = app?.battleState;
  const action = app?.fx?.actionFrame?.action;
  const banner = app?.choreo?.activeBanner;
  const isVisible = el => {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };

  // Check unit plates, buff badge overflow, HP bar clipping
  const plates = Array.from(document.querySelectorAll('#battle-units-layer .battle-unit-ov, #battle-units-layer .unit-plate'))
    .filter(isVisible);
  const plateClip = [];
  const buffOverflow = [];
  const plateRects = [];
  for (const el of plates) {
    const r = el.getBoundingClientRect();
    const uid = el.dataset.uid || el.dataset.battleUnit || el.textContent?.trim().slice(0, 12);
    plateRects.push({ uid, r });
    if (r.left < -2 || r.right > vw + 2 || r.top < -2 || r.bottom > vh + 2) {
      plateClip.push({ uid, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
    }
    for (const sub of el.querySelectorAll('.bu-statuses, .bu-hp-num, .bu-legend, .bu-signs, .bu-plate')) {
      if (!isVisible(sub)) continue;
      const cs = getComputedStyle(sub);
      if (sub.scrollWidth > sub.clientWidth + 4 && cs.overflowX !== 'visible') {
        buffOverflow.push({ uid, cls: sub.className, dx: Math.round(sub.scrollWidth - sub.clientWidth), text: sub.textContent?.trim().slice(0, 24) });
      }
    }
  }
  const plateOverlaps = [];
  for (let i = 0; i < plateRects.length; i++) {
    for (let j = i + 1; j < plateRects.length; j++) {
      const a = plateRects[i], b = plateRects[j];
      const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (ix > 4 && iy > 4) plateOverlaps.push({ a: a.uid, b: b.uid, ix: Math.round(ix), iy: Math.round(iy) });
    }
  }

  // Floating text overlap check
  const floats = Array.from(document.querySelectorAll('#fx-text-layer .float-text')).filter(isVisible).map(el => ({
    txt: el.textContent?.trim().slice(0, 20),
    r: el.getBoundingClientRect(),
    op: parseFloat(getComputedStyle(el).opacity),
  })).filter(f => f.op >= 0.25);
  const floatOverlaps = [];
  for (let i = 0; i < floats.length; i++) {
    for (let j = i + 1; j < floats.length; j++) {
      const ix = Math.min(floats[i].r.right, floats[j].r.right) - Math.max(floats[i].r.left, floats[j].r.left);
      const iy = Math.min(floats[i].r.bottom, floats[j].r.bottom) - Math.max(floats[i].r.top, floats[j].r.top);
      if (ix > 4 && iy > 4) floatOverlaps.push({ a: floats[i].txt, b: floats[j].txt, ix: Math.round(ix), iy: Math.round(iy) });
    }
  }

  // Cut-in letters check if banner active
  let cutIn = null;
  if (banner?.casterUid) {
    const host = document.querySelector('#cinematic-banner-host .cut-in');
    const letters = Array.from(host?.querySelectorAll('.cut-title span') || []);
    const escaped = letters.filter(el => {
      const r = el.getBoundingClientRect();
      return r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1;
    }).map(el => el.textContent);
    cutIn = {
      title: banner.title,
      awakened: !!banner.awakened,
      bossPhase: banner.bossPhase || 1,
      escapedLetters: escaped,
      cinema: !!host?.classList.contains('cinema'),
    };
  }

  // Boss banner check
  const bossBanner = document.querySelector('#boss-banner');
  let bossInfo = null;
  if (bossBanner && isVisible(bossBanner)) {
    const br = bossBanner.getBoundingClientRect();
    const hdr = document.querySelector('.battle-heading')?.getBoundingClientRect();
    const ctl = document.querySelector('.battle-controls')?.getBoundingClientRect();
    const ovHdr = hdr ? Math.max(0, Math.min(br.right, hdr.right) - Math.max(br.left, hdr.left)) * Math.max(0, Math.min(br.bottom, hdr.bottom) - Math.max(br.top, hdr.top)) : 0;
    const ovCtl = ctl ? Math.max(0, Math.min(br.right, ctl.right) - Math.max(br.left, ctl.left)) * Math.max(0, Math.min(br.bottom, ctl.bottom) - Math.max(br.top, ctl.top)) : 0;
    bossInfo = {
      text: bossBanner.textContent?.replace(/\s+/g, ' ').trim().slice(0, 40),
      ovHdr: Math.round(ovHdr),
      ovCtl: Math.round(ovCtl),
    };
  }

  // Action scroll overlap with plates
  const scrollEl = document.querySelector('#action-scroll');
  const scrollOverlaps = [];
  if (scrollEl && isVisible(scrollEl)) {
    const sr = scrollEl.getBoundingClientRect();
    for (const p of plateRects) {
      const ix = Math.min(sr.right, p.r.right) - Math.max(sr.left, p.r.left);
      const iy = Math.min(sr.bottom, p.r.bottom) - Math.max(sr.top, p.r.top);
      if (ix > 4 && iy > 4) scrollOverlaps.push({ uid: p.uid, ix: Math.round(ix), iy: Math.round(iy) });
    }
  }

  const bosses = (st?.units || []).filter(u => u.isBoss).map(u => ({ id: u.deityId, phase: u.bossPhase, hp: u.hp, maxHp: u.maxHp }));
  return {
    ended: !!app?.battleResult,
    round: st?.round || 0,
    glErr,
    actor: action ? `${action.cast.deityId}:${action.cast.skillKind}:${action.phase}` : null,
    cutIn,
    bosses,
    bossInfo,
    plateClip,
    buffOverflow,
    plateOverlaps,
    floatOverlaps,
    scrollOverlaps,
    floatCount: floats.length,
  };
}"""


@contextmanager
def local_web(web: Path):
    class LoopbackServer(ThreadingHTTPServer):
        request_queue_size = 64

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    with LoopbackServer(('127.0.0.1', 0), partial(Handler, directory=str(web))) as server:
        origin = f'http://127.0.0.1:{server.server_port}'
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield origin
        finally:
            server.shutdown()
            worker.join()


def tap_or_click(page, selector: str, is_touch: bool):
    loc = page.locator(selector).locator('visible=true').first
    loc.wait_for(state='visible', timeout=12000)
    if is_touch:
        try:
            loc.tap(timeout=10000)
            return
        except Exception:
            pass
    loc.click(timeout=10000)


def main():
    BATTLE_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    # We keep a single isolated context across sequential Endless 20..24? No, each scenario
    # uses its OWN fresh isolated context (so viewport & DPR are clean!) and we import Endgame into
    # empty Slot 1, then advance endlessFloor? Wait: AGENTS.md says keep rehearsal clean and isolated.
    # For scenarios 0..4 we can test Endless 20 (Luohou) plus Campaign boss stages or Endless floors!
    # In fact, advancing slot 1 in-memory only for the current scenario's endlessFloor (20..24)
    # tests ALL 5 Endless Boss companies (Luohou, Aobing, Niumowang, Lijing, Wenzhong) at full high-level HP!
    only = set(sys.argv[1:]) if len(sys.argv) > 1 else None

    with local_web(WEB_DIR) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel='chrome',
            headless=True,
            args=['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--mute-audio'],
        )
        try:
            for idx, sc in enumerate(SCENARIOS):
                if only and sc['name'] not in only:
                    continue
                w, h, dpr, is_touch = sc['size']
                sc_dir = BATTLE_DIR / sc['name']
                sc_dir.mkdir(parents=True, exist_ok=True)
                print(f"=== {sc['name']} ({w}x{h} @{sc['speed']}x) ===", flush=True)

                ctx = browser.new_context(
                    viewport={'width': w, 'height': h},
                    device_scale_factor=dpr,
                    has_touch=is_touch,
                )
                page = ctx.new_page()
                page.set_default_timeout(20000)
                errors = []
                page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
                page.on('console', lambda m: errors.append(f'console: {m.text[:300]}') if m.type == 'error' else None)
                page.on('response', lambda r: errors.append(f'http {r.status}: {r.url}') if r.status >= 400 else None)

                shots = []
                try:
                    page.goto(origin, wait_until='domcontentloaded')
                    page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open", timeout=35000)
                    page.wait_for_timeout(400)

                    # Import Endgame into empty Slot 1 via real UI
                    tap_or_click(page, '[data-open-modal="settings"]', is_touch)
                    tap_or_click(page, '[data-manage]', is_touch)
                    assert '空白存档' in page.locator('.profile').nth(1).inner_text()
                    with page.expect_file_chooser() as fc:
                        tap_or_click(page, '[data-import="1"]', is_touch)
                    fc.value.set_files(str(ROOT / 'docs' / 'Mythborne-V5-Endgame.json'))
                    tap_or_click(page, '[data-accept]', is_touch)
                    page.wait_for_function('window.__MYTHBORNE__.save.slotIndex === 1', timeout=10000)

                    # Configure speed, auto-play, high quality, lineup, and endless floor (20..24)
                    # Note: slot 1 is isolated in-memory browser context, never persists to real player profile!
                    floor = 20 + idx
                    page.evaluate("""([team, speed, floor, seed]) => {
                      const a = window.__MYTHBORNE__;
                      a.settings.quality = 'high';
                      a.settings.battleSpeed = speed;
                      a.settings.autoPlayCards = true;
                      a.settings.skipUltCutscene = false;
                      a.settings.reducedMotion = false;
                      a.save.formation = team;
                      a.save.endlessFloor = floor;
                      const orig = a.startBattle.bind(a);
                      a.startBattle = s => orig(s, seed);
                      a.renderUi();
                    }""", [sc['team'], sc['speed'], floor, sc['seed']])

                    tap_or_click(page, '[data-nav="campaign"]', is_touch)
                    page.wait_for_timeout(550)
                    tap_or_click(page, '#btn-launch-battle', is_touch)
                    page.wait_for_function('window.__MYTHBORNE__.screen === "battle" && !!window.__MYTHBORNE__.battleState', timeout=15000)

                    # Sample real-time battle frames across ~20 seconds (capturing cut-ins, impacts, Phase 2, action scroll)
                    seen_events = set()
                    shot_idx = 0
                    max_samples = 90
                    for step in range(max_samples):
                        page.wait_for_timeout(240)
                        info = page.evaluate(LIVE_AUDIT_JS)
                        if info['ended']:
                            break
                        # Decide whether this frame is high-value to save
                        tag = None
                        if info['cutIn']:
                            key = ('cut', info['cutIn']['title'], info['cutIn']['bossPhase'])
                            if key not in seen_events:
                                seen_events.add(key)
                                tag = f"cut_{info['cutIn']['bossPhase']}"
                        elif info['bosses'] and any(b['phase'] == 2 for b in info['bosses']) and 'boss_p2' not in seen_events:
                            seen_events.add('boss_p2')
                            tag = 'boss_phase2'
                        elif info['floatOverlaps'] or info['plateOverlaps'] or info['scrollOverlaps'] or info['buffOverflow'] or info['plateClip']:
                            # Always capture any detected anomaly!
                            if f'anom_{shot_idx}' not in seen_events and len(shots) < 18:
                                tag = 'anomaly'
                        elif info['actor'] and info['floatCount'] >= 2:
                            key = ('act', info['actor'].split(':')[0], info['round'])
                            if key not in seen_events and len(shots) < 14:
                                seen_events.add(key)
                                tag = f"r{info['round']}_{info['actor'].split(':')[0]}"
                        elif step in (8, 22, 40) and len(shots) < 14:
                            tag = f"mid_r{info['round']}"

                        if tag:
                            shot_idx += 1
                            fname = f"{shot_idx:02d}_{tag}.jpg"
                            fpath = sc_dir / fname
                            page.screenshot(path=str(fpath), type='jpeg', quality=90)
                            shots.append({
                                'file': str(fpath.relative_to(ROOT)).replace('\\', '/'),
                                'tag': tag,
                                'audit': info,
                            })
                            flags = []
                            if info['glErr']: flags.append(f"GL={info['glErr']}")
                            if info['plateClip']: flags.append(f"PCLIP={len(info['plateClip'])}")
                            if info['buffOverflow']: flags.append(f"BUFFOV={len(info['buffOverflow'])}")
                            if info['plateOverlaps']: flags.append(f"POVL={len(info['plateOverlaps'])}")
                            if info['floatOverlaps']: flags.append(f"FOVL={len(info['floatOverlaps'])}")
                            if info['scrollOverlaps']: flags.append(f"SOVL={len(info['scrollOverlaps'])}")
                            if info['cutIn'] and info['cutIn']['escapedLetters']: flags.append('CUT_ESC')
                            print(f"  [{sc['name']}] {fname:26s} actor={info['actor']} boss={info['bosses']} {' '.join(flags) if flags else 'OK'}", flush=True)

                    # Finish battle quickly at speed 3 to verify clean completion & settlement
                    page.evaluate('window.__MYTHBORNE__.settings.battleSpeed = 3')
                    try:
                        page.wait_for_function('!!window.__MYTHBORNE__.battleResult', timeout=60000)
                        outcome = page.evaluate('({winner: window.__MYTHBORNE__.battleResult.winner, rounds: window.__MYTHBORNE__.battleResult.rounds, stage: window.__MYTHBORNE__.battleState.stageId})')
                    except Exception:
                        outcome = {'timeout': True}

                    results.append({
                        'scenario': sc['name'],
                        'floor': floor,
                        'team': sc['team'],
                        'size': sc['size'],
                        'speed': sc['speed'],
                        'outcome': outcome,
                        'errors': errors,
                        'shots': shots,
                    })
                    print(f"  Done {sc['name']}: outcome={outcome} shots={len(shots)} errors={len(errors)}", flush=True)
                except Exception as exc:
                    traceback.print_exc()
                    results.append({'scenario': sc['name'], 'error': str(exc), 'errors': errors, 'shots': shots})
                finally:
                    ctx.close()
        finally:
            browser.close()

    out_json = OUT_DIR / 'battle_live_audit.json'
    out_json.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf8')
    print(f'Wrote {out_json}', flush=True)


if __name__ == '__main__':
    main()
