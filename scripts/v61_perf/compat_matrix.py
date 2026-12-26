"""Cross-browser, multi-viewport, offline file://, WebAudio, persistence & reduced-motion
compatibility matrix for Mythborne V6.0/V6.1.

Tests all locally installed browser engines:
  - Google Chrome (channel='chrome')
  - Playwright Chromium (latest installed under %LOCALAPPDATA%\\ms-playwright)
  - Playwright Firefox (latest installed under %LOCALAPPDATA%\\ms-playwright)
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from v3_film import local_web

DEFAULT_WEB = ROOT / 'output' / 'v6' / 'v60-web'
DEFAULT_OFFLINE = ROOT / 'output' / 'v6' / 'v60' / 'offline' / 'index.html'
DEFAULT_OUT = ROOT / 'output' / 'v61' / 'perf' / 'compat_matrix_v60.json'

DESKTOP_VIEWPORTS = [(1920, 1080), (1366, 768), (2560, 1440)]
MOBILE_VIEWPORTS = [(390, 844), (320, 568), (844, 390), (768, 1024)]


def find_playwright_binary(prefix: str, exe_name: str) -> str | None:
    base = Path(os.environ.get('LOCALAPPDATA', '')) / 'ms-playwright'
    if not base.is_dir():
        return None
    dirs = sorted([d for d in base.iterdir() if d.is_dir() and d.name.startswith(prefix)], reverse=True)
    for d in dirs:
        for p in d.rglob(exe_name):
            if p.is_file():
                return str(p)
    return None


def check_layout(page, label: str, w: int, h: int) -> dict:
    return page.evaluate("""([label, vw, vh]) => {
      const docOverflowX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const docOverflowY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const canvas = document.querySelector('#stage-canvas');
      const cr = canvas ? canvas.getBoundingClientRect() : null;
      const checks = { label, vw, vh, docOverflowX, docOverflowY, canvasOk: !!(cr && cr.width >= vw - 2 && cr.height >= vh - 2) };
      if (label === 'battle') {
        const dock = document.querySelector('.battle-hand-dock');
        const court = document.querySelector('.war-court');
        const units = document.querySelectorAll('.battle-unit-ov');
        const dr = dock?.getBoundingClientRect();
        const wr = court?.getBoundingClientRect();
        checks.battleUnits = units.length;
        checks.warCourtInView = !!(wr && wr.top >= -2 && wr.bottom <= vh + 2);
        checks.handDockInView = !!(dr && dr.bottom <= vh + 4 && dr.left >= -4 && dr.right <= vw + 4);
      }
      return checks;
    }""", [label, w, h])


def run_viewport_case(browser, engine_name: str, origin: str, w: int, h: int, is_mobile: bool,
                      reduced_motion: bool = False, do_full_battle: bool = False, is_file: bool = False) -> dict:
    t0 = time.perf_counter()
    ctx_kwargs = {
        'viewport': {'width': w, 'height': h},
        'has_touch': is_mobile and engine_name != 'firefox-pw',  # Firefox desktop Playwright has limited touch emulation
        'is_mobile': False,
        'offline': is_file,
        'reduced_motion': 'reduce' if reduced_motion else 'no-preference',
    }
    ctx = browser.new_context(**ctx_kwargs)
    page = ctx.new_page()
    page.set_default_timeout(35000)

    errors: list[str] = []
    console_warns: list[str] = []
    ext_requests: list[str] = []

    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    page.on('console', lambda m: (
        errors.append(f'console.error: {m.text[:300]}') if m.type == 'error'
        else console_warns.append(m.text[:200]) if m.type == 'warning' else None
    ))
    page.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    if is_file:
        def on_req(req):
            u = req.url
            if not (u.startswith('file://') or u.startswith('blob:') or u.startswith('data:')):
                ext_requests.append(u)
        page.on('request', on_req)

    def tap_or_click(sel: str):
        loc = page.locator(sel + ':visible').first
        if ctx_kwargs['has_touch']:
            loc.tap()
        else:
            loc.click()

    # CSP-safe wait (Playwright wait_for_function uses eval, blocked by standalone CSP)
    def observe(expr: str, timeout_s: float = 40.0):
        deadline = time.monotonic() + timeout_s
        while not page.evaluate(f"() => Boolean({expr})"):
            if time.monotonic() > deadline:
                raise TimeoutError(f'observe timeout ({timeout_s}s): {expr}')
            page.wait_for_timeout(60)

    res = {
        'engine': engine_name,
        'mode': 'file://' if is_file else 'http',
        'viewport': f'{w}x{h}',
        'touch': ctx_kwargs['has_touch'],
        'reducedMotion': reduced_motion,
        'fullBattle': do_full_battle,
        'ok': False,
    }
    try:
        page.goto(origin, wait_until='domcontentloaded')
        observe("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open", 45.0)
        res['readyMs'] = round((time.perf_counter() - t0) * 1000, 1)

        # Inspect WebGL2, CSS features, initial state
        env = page.evaluate("""() => {
          const a = window.__MYTHBORNE__;
          const g = a.gl;
          return {
            renderer: g.getPerfSnapshot().renderer,
            glError: g.gl.getError(),
            qualityTier: g.qualityTier,
            dpr: g.dpr,
            canvasW: g.canvas.width,
            canvasH: g.canvas.height,
            supportsHas: CSS.supports('selector(:has(*))'),
            supportsColorMix: CSS.supports('color', 'color-mix(in srgb, red, blue)'),
            supportsDvh: CSS.supports('height', '100dvh'),
            supportsInert: 'inert' in HTMLElement.prototype,
            supportsDialog: typeof HTMLDialogElement !== 'undefined' && 'showModal' in HTMLDialogElement.prototype,
            supportsCreateImageBitmap: typeof createImageBitmap === 'function',
            offlineAssetsCount: window.__MYTHBORNE_ASSETS__ ? Object.keys(window.__MYTHBORNE_ASSETS__).length : 0,
            reducedSetting: a.settings.reducedMotion,
          };
        }""")
        res['env'] = env
        res['layouts'] = [check_layout(page, 'title', w, h)]

        # Unlock audio via user interaction -> navigate to campaign
        tap_or_click('[data-nav=campaign]')
        observe("window.__MYTHBORNE__.screen === 'campaign'", 15.0)
        page.wait_for_timeout(350)
        res['layouts'].append(check_layout(page, 'campaign', w, h))

        # Check WebAudio unlock + SFX + BGM
        audio_ok = False
        try:
            observe(
                "window.__MYTHBORNE__.sound.ctx && window.__MYTHBORNE__.sound.buffers.size === 24 && !!window.__MYTHBORNE__.sound.legends && window.__MYTHBORNE__.sound.getBgmMode() === 'audio'",
                15.0,
            )
            audio_ok = True
        except Exception:
            audio_ok = False
        res['audio'] = page.evaluate("""() => {
          const s = window.__MYTHBORNE__.sound;
          return {
            ctxState: s.ctx?.state || 'none',
            bgmMode: s.getBgmMode(),
            sfxLoaded: s.buffers.size,
            legendsDur: s.legends ? +s.legends.duration.toFixed(2) : 0,
          };
        }""")
        res['audioLoadedAll'] = audio_ok

        # Check reducedMotion app setting if requested
        if reduced_motion:
            tap_or_click('[data-open-modal=settings]')
            if not page.evaluate("() => window.__MYTHBORNE__.settings.reducedMotion"):
                tap_or_click('#set-reduced')
            tap_or_click('[data-close-modal]')
            res['reducedMotionActive'] = page.evaluate("() => window.__MYTHBORNE__.settings.reducedMotion && document.body.classList.contains('calm')")

        # Check roster & packs briefly on non-battle-only cases
        if not do_full_battle:
            for nav in ('roster', 'treasures', 'packs', 'campaign'):
                tap_or_click(f'[data-nav={nav}]')
                observe(f"window.__MYTHBORNE__.screen === '{nav}'", 15.0)
                page.wait_for_timeout(150)
                res['layouts'].append(check_layout(page, nav, w, h))

        # Enter battle (set 3x speed for fast deterministic completion)
        tap_or_click('[data-open-modal=settings]')
        tap_or_click('[data-pref-speed="3"]')
        tap_or_click('[data-close-modal]')

        page.evaluate("""() => {
          const a = window.__MYTHBORNE__;
          const orig = a.startBattle.bind(a);
          a.startBattle = (st) => orig(st, 1024);
        }""")
        tap_or_click('#btn-launch-battle')
        observe("window.__MYTHBORNE__.screen === 'battle'", 15.0)
        page.wait_for_timeout(300)
        res['layouts'].append(check_layout(page, 'battle', w, h))

        if do_full_battle:
            observe("!!window.__MYTHBORNE__.battleResult", 60.0)
            res['battleResult'] = page.evaluate("""() => ({
              winner: window.__MYTHBORNE__.battleResult.winner,
              rounds: window.__MYTHBORNE__.battleResult.rounds,
              glError: window.__MYTHBORNE__.gl.gl.getError(),
              totalBattles: window.__MYTHBORNE__.save.totalBattles,
            })""")
            # Persistence check across reload
            before_battles = res['battleResult']['totalBattles']
            page.reload(wait_until='domcontentloaded')
            observe("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open", 45.0)
            after_battles = page.evaluate("() => window.__MYTHBORNE__.save.totalBattles")
            res['persistenceOk'] = (after_battles == before_battles and after_battles >= 1)
        else:
            res['battleGlError'] = page.evaluate("() => window.__MYTHBORNE__.gl.gl.getError()")

        res['errors'] = errors
        res['externalRequests'] = ext_requests
        res['warningCount'] = len(console_warns)
        res['ok'] = (
            len(errors) == 0
            and len(ext_requests) == 0
            and env['glError'] == 0
            and res.get('battleGlError', 0) == 0
            and (res.get('battleResult', {}).get('glError', 0) == 0)
            and (not do_full_battle or res.get('persistenceOk', False))
        )
    except Exception as exc:
        res['exception'] = repr(exc)
        res['errors'] = errors
        res['externalRequests'] = ext_requests
    finally:
        ctx.close()
        res['elapsedMs'] = round((time.perf_counter() - t0) * 1000, 1)
    return res


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--web', type=Path, default=DEFAULT_WEB)
    ap.add_argument('--offline', type=Path, default=DEFAULT_OFFLINE)
    ap.add_argument('--out', type=Path, default=DEFAULT_OUT)
    args = ap.parse_args()

    chromium_bin = find_playwright_binary('chromium-', 'chrome.exe')
    firefox_bin = find_playwright_binary('firefox-', 'firefox.exe')

    results = {
        'environment': {
            'chromeChannel': 'chrome',
            'playwrightChromium': chromium_bin,
            'playwrightFirefox': firefox_bin,
            'edgeInstalled': False,
            'adbDevices': 0,
        },
        'cases': [],
    }

    offline_uri = args.offline.resolve().as_uri()

    with local_web(args.web.resolve()) as url, sync_playwright() as pw:
        # 1. Google Chrome 159: full viewport matrix + reduced-motion + offline file://
        chrome = pw.chromium.launch(channel='chrome', args=['--enable-webgl', '--ignore-gpu-blocklist'])
        try:
            for w, h in DESKTOP_VIEWPORTS:
                r = run_viewport_case(chrome, 'chrome-159', url, w, h, False,
                                      do_full_battle=(w == 1366))
                results['cases'].append(r)
                print(f"[chrome-159] http {w}x{h} ok={r['ok']} ready={r.get('readyMs')}ms err={len(r.get('errors',[]))}", flush=True)
            for w, h in MOBILE_VIEWPORTS:
                r = run_viewport_case(chrome, 'chrome-159', url, w, h, True,
                                      do_full_battle=(w == 390))
                results['cases'].append(r)
                print(f"[chrome-159] http {w}x{h} touch ok={r['ok']} ready={r.get('readyMs')}ms err={len(r.get('errors',[]))}", flush=True)
            # Reduced motion check
            r = run_viewport_case(chrome, 'chrome-159', url, 1366, 768, False, reduced_motion=True, do_full_battle=True)
            results['cases'].append(r)
            print(f"[chrome-159] http 1366x768 reduced-motion ok={r['ok']} err={len(r.get('errors',[]))}", flush=True)
            # Offline file:// check
            r = run_viewport_case(chrome, 'chrome-159', offline_uri, 1366, 768, False, do_full_battle=True, is_file=True)
            results['cases'].append(r)
            print(f"[chrome-159] file:// 1366x768 offline ok={r['ok']} extReq={len(r.get('externalRequests',[]))} persist={r.get('persistenceOk')} err={len(r.get('errors',[]))}", flush=True)
        finally:
            chrome.close()

        # 2. Playwright Chromium 1254: desktop + mobile + offline file://
        if chromium_bin:
            ch = pw.chromium.launch(executable_path=chromium_bin, args=['--enable-webgl', '--ignore-gpu-blocklist'])
            try:
                for (w, h, mob, is_f) in [(1366, 768, False, False), (390, 844, True, False), (1366, 768, False, True)]:
                    r = run_viewport_case(ch, 'chromium-pw', offline_uri if is_f else url, w, h, mob,
                                          do_full_battle=True, is_file=is_f)
                    results['cases'].append(r)
                    print(f"[chromium-pw] {'file://' if is_f else 'http'} {w}x{h} ok={r['ok']} err={len(r.get('errors',[]))}", flush=True)
            finally:
                ch.close()

        # 3. Playwright Firefox 1572: desktop + mobile + reduced-motion + offline file://
        if firefox_bin:
            ff = pw.firefox.launch(
                executable_path=firefox_bin,
                firefox_user_prefs={'network.proxy.type': 0},
            )
            try:
                for (w, h, red, is_f) in [(1366, 768, False, False), (390, 844, False, False), (1366, 768, True, False), (1366, 768, False, True)]:
                    r = run_viewport_case(ff, 'firefox-pw', offline_uri if is_f else url, w, h, False,
                                          reduced_motion=red, do_full_battle=(w == 1366), is_file=is_f)
                    results['cases'].append(r)
                    print(f"[firefox-pw] {'file://' if is_f else 'http'} {w}x{h} red={red} ok={r['ok']} err={len(r.get('errors',[]))} exc={r.get('exception','')}", flush=True)
            finally:
                ff.close()

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(results, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
    passed = sum(1 for c in results['cases'] if c['ok'])
    print(f"\nCompat matrix complete: {passed}/{len(results['cases'])} passed -> {args.out}")


if __name__ == '__main__':
    main()
