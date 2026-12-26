#!/usr/bin/env python3
"""V6.1 Final Live Visual Re-Verification script against output/v61/release/v61-web.

Mirrors output/v61/visual/v60_baseline/ filenames inside output/v61/visual/v61_after/
for 1:1 Before/After comparison on all 14 VIS-* fixes, plus captures the new V6.1
3-Mode Empirical Lineup Recommender (fresh + endgame + Adopt/Undo 14-slot proof)
and V6.1 Copy / richText semantic highlighting.
"""
from __future__ import annotations

import json
import subprocess
import sys
import traceback
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
WEB_DIR = ROOT / 'output' / 'v61' / 'release' / 'v61-web'
OUT_DIR = ROOT / 'output' / 'v61' / 'visual'
AFTER_DIR = OUT_DIR / 'v61_after'
UI_AFTER = AFTER_DIR / 'ui'
LIVE_AFTER = AFTER_DIR / 'battle' / 'live'

# Import existing AUDIT_JS and LIVE_AUDIT_JS for 1:1 automated DOM metrics comparison
sys.path.insert(0, str(Path(__file__).resolve().parent))
from inspect_ui import AUDIT_JS
from inspect_battle_live import LIVE_AUDIT_JS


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


def tap_or_click(page, selector: str, is_touch: bool, timeout: int = 10000):
    loc = page.locator(selector).locator('visible=true').first
    loc.wait_for(state='visible', timeout=timeout)
    try:
        loc.scroll_into_view_if_needed(timeout=3000)
    except Exception:
        pass
    if is_touch:
        try:
            loc.tap(timeout=timeout)
            return
        except Exception:
            pass
    loc.click(timeout=timeout)


def wait_ready(page):
    page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open", timeout=35000)
    page.wait_for_timeout(400)


def import_endgame_slot1(page, is_touch: bool):
    tap_or_click(page, '[data-open-modal="settings"]', is_touch)
    tap_or_click(page, '[data-manage]', is_touch)
    slot1_text = page.locator('.profile').nth(1).inner_text()
    assert '空白存档' in slot1_text, f'Expected empty slot 1, got: {slot1_text}'
    with page.expect_file_chooser() as fc:
        tap_or_click(page, '[data-import="1"]', is_touch)
    fc.value.set_files(str(ROOT / 'docs' / 'Mythborne-V5-Endgame.json'))
    tap_or_click(page, '[data-accept]', is_touch)
    page.wait_for_function('window.__MYTHBORNE__.save.slotIndex === 1', timeout=12000)


def run_battle_captures(page, is_touch: bool, snap, capture_hover=False, capture_orders=False, capture_settlement=False):
    # Ensure Manual Mode
    if page.evaluate('window.__MYTHBORNE__.settings.autoPlayCards'):
        tap_or_click(page, '[data-plan="mode"]', is_touch)
        page.wait_for_timeout(180)
    page.evaluate("""() => {
      const a = window.__MYTHBORNE__;
      const orig = a.startBattle.bind(a);
      a.startBattle = s => orig(s, 3201);
    }""")
    tap_or_click(page, '#btn-launch-battle', is_touch)
    page.wait_for_function("""() => {
      const a = window.__MYTHBORNE__;
      return a.screen === 'battle' && a.battleState && !a.choreo.isBusy() &&
        document.querySelectorAll('#hand-fan-stage .hand-card').length >= 4;
    }""", timeout=25000)
    # Run Round 1 at speed 3 to reach Round 2 with 7 cards
    page.evaluate('window.__MYTHBORNE__.settings.battleSpeed = 3')
    tap_or_click(page, '#btn-execute-arena', is_touch)
    page.wait_for_function("""() => {
      const a = window.__MYTHBORNE__;
      return a.battleState && a.battleState.round >= 2 && !a.choreo.isBusy() &&
        document.querySelectorAll('#hand-fan-stage .hand-card').length >= 6;
    }""", timeout=35000)
    page.evaluate('window.__MYTHBORNE__.settings.battleSpeed = 1')
    page.wait_for_timeout(350)
    snap('18b_battle_manual_7cards', 300)

    if capture_hover:
        cards = page.locator('#hand-fan-stage .hand-card')
        cnt = cards.count()
        if cnt >= 3:
            if not is_touch:
                cards.nth(cnt // 2).hover(timeout=3000)
            else:
                cards.nth(cnt // 2).focus(timeout=3000)
            snap('18c_battle_card_hover', 300)

    if capture_orders:
        tap_or_click(page, '#btn-war-room', is_touch)
        snap('19_battle_orders_modal', 300)
        tap_or_click(page, '[data-close-modal]', is_touch)
        page.wait_for_timeout(200)
        try:
            tap_or_click(page, '#battle-units-layer .battle-unit-ov.player', is_touch)
            snap('19b_battle_inspect_modal', 300)
            tap_or_click(page, '[data-close-modal]', is_touch)
            page.wait_for_timeout(200)
        except Exception:
            pass

    # Auto play capture
    tap_or_click(page, '#btn-toggle-auto', is_touch)
    page.wait_for_timeout(1400)
    snap('20_battle_auto_hud', 200)

    if capture_settlement:
        if page.locator('[data-set-speed="3"]:visible').count() > 0:
            tap_or_click(page, '[data-set-speed="3"]', is_touch)
        else:
            page.evaluate('window.__MYTHBORNE__.setBattleSpeed?.(3) ?? (window.__MYTHBORNE__.settings.battleSpeed = 3)')
        page.wait_for_function('!!window.__MYTHBORNE__.battleResult && !!document.querySelector(".settlement")', timeout=90000)
        page.wait_for_timeout(700)
        snap('21a_settlement_dealt', 350)


def verify_recommender_and_undo(page, is_touch: bool, vp_name: str, snap, compact_campaign: bool, fresh: bool):
    """Capture 3-mode Empirical Lineup Recommender + prove Adopt & Undo restores exact 14 slots."""
    tap_or_click(page, '[data-nav="campaign"]', is_touch)
    page.wait_for_timeout(450)
    if compact_campaign:
        tap_or_click(page, '[data-pane-to="squad"]', is_touch)
        page.wait_for_timeout(250)

    if fresh:
        tap_or_click(page, '#btn-auto-form', is_touch)
        page.wait_for_timeout(300)
        tap_or_click(page, '[data-rec-mode="meta_top"]', is_touch)
        page.wait_for_timeout(300)
        snap('rec_fresh_meta_top', 300)
        info = page.evaluate("""() => ({
          modeText: document.querySelector('[data-rec-mode="meta_top"]')?.textContent?.trim(),
          hasToggle: !!document.querySelector('.rec-view-toggle'),
          subCount: document.querySelectorAll('.rec-sub, .rec-subs li, [class*="sub"]').length,
          bodySnippet: document.querySelector('.strategy-board')?.innerText?.slice(0, 320)
        })""")
        tap_or_click(page, '[data-plan="cancel"]', is_touch)
        page.wait_for_timeout(200)
        return info

    # Endgame save: capture all 3 modes + Adopt & Undo exact 14-slot verification
    before_14 = page.evaluate("""() => {
      const s = window.__MYTHBORNE__.save;
      return {
        formation: [...s.formation],
        treasures: [...s.equippedTreasures],
        scrolls: [...s.deckScrolls],
      };
    }""")
    tap_or_click(page, '#btn-auto-form', is_touch)
    page.wait_for_timeout(350)
    snap('rec_endgame_best_owned', 300)

    tap_or_click(page, '[data-rec-mode="stage_counter"]', is_touch)
    page.wait_for_timeout(300)
    snap('rec_endgame_stage_counter', 300)

    tap_or_click(page, '[data-rec-mode="meta_top"]', is_touch)
    page.wait_for_timeout(300)
    snap('rec_endgame_meta_top', 300)
    meta_snippet = page.evaluate("document.querySelector('.strategy-board')?.innerText?.slice(0, 360)")

    # Adopt the recommendation (ensure adopt button is enabled; if identical on first card, try 2nd variant or best_owned)
    adopt_btn = page.locator('[data-plan="adopt"]:visible').first
    if adopt_btn.is_disabled():
        # Switch to another tab/variant that differs from current endgame lineup
        for mode in ('best_owned', 'stage_counter', 'meta_top'):
            tap_or_click(page, f'[data-rec-mode="{mode}"]', is_touch)
            page.wait_for_timeout(200)
            if not page.locator('[data-plan="adopt"]:visible').first.is_disabled():
                break
            alts = page.locator('[data-rec-idx]:visible')
            for idx in range(alts.count()):
                alts.nth(idx).click()
                page.wait_for_timeout(150)
                if not page.locator('[data-plan="adopt"]:visible').first.is_disabled():
                    break
            if not page.locator('[data-plan="adopt"]:visible').first.is_disabled():
                break

    adopt_undo_check = {'before': before_14, 'adoptedChanged': False, 'undoExact14': False}
    if not page.locator('[data-plan="adopt"]:visible').first.is_disabled():
        tap_or_click(page, '[data-plan="adopt"]', is_touch)
        page.wait_for_timeout(350)
        after_adopt = page.evaluate("""() => {
          const s = window.__MYTHBORNE__.save;
          return { formation: [...s.formation], treasures: [...s.equippedTreasures], scrolls: [...s.deckScrolls] };
        }""")
        adopt_undo_check['afterAdopt'] = after_adopt
        adopt_undo_check['adoptedChanged'] = (after_adopt != before_14)
        # Click Undo!
        tap_or_click(page, '[data-plan="undo"]', is_touch)
        page.wait_for_timeout(350)
        after_undo = page.evaluate("""() => {
          const s = window.__MYTHBORNE__.save;
          return { formation: [...s.formation], treasures: [...s.equippedTreasures], scrolls: [...s.deckScrolls] };
        }""")
        adopt_undo_check['afterUndo'] = after_undo
        adopt_undo_check['undoExact14'] = (after_undo == before_14)
        print(f"  [{vp_name}] Recommender Adopt+Undo: changed={adopt_undo_check['adoptedChanged']} exact14={adopt_undo_check['undoExact14']}", flush=True)
    else:
        tap_or_click(page, '[data-plan="cancel"]', is_touch)
        print(f"  [{vp_name}] Recommender Adopt skipped (all presets identical)", flush=True)

    return {'metaSnippet': meta_snippet, 'adoptUndo': adopt_undo_check}


def run_ui_pass(browser, origin: str) -> dict:
    report = {'viewports': {}}
    specs = [
        ('1920x1080', 1920, 1080, 1, False),
        ('1366x768', 1366, 768, 1, False),
        ('768x1024', 768, 1024, 1, True),
        ('390x844', 390, 844, 2, True),
        ('320x568', 320, 568, 2, True),
        ('844x390', 844, 390, 2, True),
    ]

    for vp_name, w, h, dpr, is_touch in specs:
        vp_dir = UI_AFTER / vp_name
        vp_dir.mkdir(parents=True, exist_ok=True)
        print(f'=== V6.1 UI Re-Verify {vp_name} ===', flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=is_touch)
        page = ctx.new_page()
        page.set_default_timeout(20000)

        errors = []
        page.on('console', lambda m: errors.append(f'console: {m.text[:300]}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}') )
        page.on('response', lambda r: errors.append(f'http {r.status}: {r.url}') if r.status >= 400 else None)

        steps = []
        extras = {}
        compact_col = (w <= 900) or (h <= 555 and w > h)
        compact_camp = (w <= 959)

        def snap(step: str, wait_ms: int = 300):
            page.wait_for_timeout(wait_ms)
            audit = page.evaluate(AUDIT_JS)
            path = vp_dir / f'{step}.jpg'
            page.screenshot(path=str(path), type='jpeg', quality=91)
            rel = str(path.relative_to(ROOT)).replace('\\', '/')
            steps.append({'step': step, 'screenshot': rel, 'audit': audit})
            flags = []
            if audit['glErr']: flags.append(f"GL={audit['glErr']}")
            if audit['horizOverflow'] > 1: flags.append(f"HORIZ+{audit['horizOverflow']}")
            if audit['offscreen']: flags.append(f"OFF={len(audit['offscreen'])}")
            if audit['overlaps']: flags.append(f"OVL={len(audit['overlaps'])}")
            print(f"  [{vp_name}] {step:28s} {' '.join(flags) if flags else 'OK'}", flush=True)
            return audit

        try:
            page.goto(origin, wait_until='domcontentloaded')
            wait_ready(page)

            # Fresh save checks
            if vp_name in ('1366x768', '844x390'):
                snap('01_home_fresh', 450)
            if vp_name == '320x568':
                tap_or_click(page, '[data-nav="roster"]', is_touch)
                page.wait_for_timeout(350)
                tap_or_click(page, '.specimen:not(.unowned)', is_touch)
                page.wait_for_timeout(250)
                tap_or_click(page, '[data-book-tab="grow"]', is_touch)
                snap('02_growth_fresh', 350)
            if vp_name in ('1366x768', '390x844', '320x568'):
                extras['recFresh'] = verify_recommender_and_undo(page, is_touch, vp_name, snap, compact_camp, fresh=True)

            # Import Endgame into empty Slot 1 (go home if on 320/390 to catch import toast right on Home!)
            if vp_name in ('320x568', '390x844') and page.evaluate('window.__MYTHBORNE__.screen !== "title"'):
                tap_or_click(page, '[data-nav="title"]', is_touch)
                page.wait_for_timeout(300)
            import_endgame_slot1(page, is_touch)

            if vp_name in ('320x568', '390x844'):
                # Capture immediately while "已载入本地存档 2" toast is visible to verify VIS-011 top placement!
                snap('05_home_endgame', 180)
            elif vp_name == '1920x1080':
                if page.evaluate('window.__MYTHBORNE__.screen !== "title"'):
                    tap_or_click(page, '[data-nav="title"]', is_touch)
                snap('05_home_endgame', 400)
                tap_or_click(page, '[data-open-modal="power"]', is_touch)
                snap('06_power_modal', 350)
                tap_or_click(page, '[data-close-modal]', is_touch)
                page.wait_for_timeout(200)

            # Roster / Hero detail / Ascension / Compare checks
            if vp_name in ('1366x768', '768x1024', '390x844', '320x568'):
                tap_or_click(page, '[data-nav="roster"]', is_touch)
                page.wait_for_timeout(400)
                if vp_name in ('390x844', '320x568'):
                    snap('07_roster_shelf', 300)

                def pick_hero(hid: str):
                    if compact_col and page.locator('.collection.view-detail').count() > 0:
                        tap_or_click(page, '[data-book="back"]', is_touch)
                        page.wait_for_timeout(200)
                    tap_or_click(page, f'[data-candidate="{hid}"]', is_touch)
                    page.wait_for_timeout(300)

                if vp_name in ('1366x768', '390x844', '320x568'):
                    pick_hero('nuwa')
                    snap('08_hero_nuwa_detail', 350)
                    extras['nuwaCopy'] = page.evaluate("""() => ({
                      hasRichSpans: document.querySelectorAll('.dossier .reading [class*="rt-"], .dossier .reading .num, .dossier .reading em, .dossier .reading strong').length,
                      readingHtmlSample: document.querySelector('.dossier .reading')?.innerHTML?.slice(0, 600),
                      readingText: document.querySelector('.dossier .reading')?.innerText?.slice(0, 420),
                    })""")

                if vp_name in ('768x1024', '390x844', '320x568'):
                    pick_hero('laojun')
                    tap_or_click(page, '[data-destiny="laojun"]', is_touch)
                    snap('10b_laojun_ascension', 450)
                    tap_or_click(page, '[data-rite-act="back"]', is_touch)
                    page.wait_for_timeout(300)

                if vp_name == '390x844':
                    pick_hero('yunxiao')
                    tap_or_click(page, '[data-book="pin"]', is_touch)
                    page.wait_for_timeout(200)
                    pick_hero('nuwa')
                    tap_or_click(page, '[data-book-tab="compare"]', is_touch)
                    snap('11b_hero_compare', 180)
                    tap_or_click(page, '[data-book="pin"]', is_touch)
                    page.wait_for_timeout(150)

            # Vault "返回启卷" check
            if vp_name in ('1366x768', '390x844'):
                tap_or_click(page, '[data-nav="packs"]', is_touch)
                page.wait_for_timeout(450)
                if page.locator('[data-rules]:visible').count() > 0:
                    tap_or_click(page, '[data-rules]', is_touch)
                    page.wait_for_timeout(250)
                extras['vaultRulesBtn'] = page.evaluate("document.querySelector('.vault-odds [data-rules]')?.textContent?.trim()")
                snap('17b_vault_odds', 300)

            # Campaign Formation + Recommender 3 Modes + Adopt/Undo
            if vp_name in ('1366x768', '390x844', '320x568'):
                extras['recEndgame'] = verify_recommender_and_undo(page, is_touch, vp_name, snap, compact_camp, fresh=False)
                snap('13_campaign_formation', 300)
            else:
                tap_or_click(page, '[data-nav="campaign"]', is_touch)
                page.wait_for_timeout(450)
                if compact_camp:
                    tap_or_click(page, '[data-pane-to="squad"]', is_touch)
                    page.wait_for_timeout(250)
                if vp_name in ('1920x1080', '844x390'):
                    snap('13_campaign_formation', 350)

            # Live Battle + Settlement captures
            run_battle_captures(
                page, is_touch, snap,
                capture_hover=(vp_name in ('1920x1080', '1366x768')),
                capture_orders=(vp_name == '1366x768'),
                capture_settlement=(vp_name in ('1920x1080', '390x844', '844x390')),
            )

            report['viewports'][vp_name] = {'errors': errors, 'steps': steps, 'extras': extras}
            print(f"  Done {vp_name}: steps={len(steps)} errors={len(errors)}", flush=True)
        except Exception as exc:
            traceback.print_exc()
            try:
                page.screenshot(path=str(vp_dir / 'ERROR.jpg'), type='jpeg', quality=90)
            except Exception:
                pass
            report['viewports'][vp_name] = {'error': str(exc), 'errors': errors, 'steps': steps, 'extras': extras}
        finally:
            ctx.close()

    return report


def run_live_vis002_pass(browser, origin: str) -> list[dict]:
    """Re-run the 3 exact VIS-002 live collision battles on V6.1 web build."""
    scenarios = [
        {
            'name': 'live_t3_1366_2x_niumowang',
            'size': (1366, 768, 1, False),
            'speed': 2,
            'floor': 22,
            'team': ['niu_mowang', 'hong_haier', 'yuanshi', 'fuxi', 'guanyin', 'baize'],
            'seed': 3203,
        },
        {
            'name': 'live_t4_844x390_2x_lijing',
            'size': (844, 390, 2, True),
            'speed': 2,
            'floor': 23,
            'team': ['zhu_bajie', 'sha_wujing', 'tang_sanzang', 'zhao_gongming', 'tieshan', 'leizhenzi'],
            'seed': 3204,
        },
        {
            'name': 'live_t5_390_1x_wenzhong',
            'size': (390, 844, 2, True),
            'speed': 1,
            'floor': 24,
            'team': ['jiang_ziya', 'shen_gongbao', 'pangu', 'sun_wukong', 'nuwa', 'tongtian'],
            'seed': 3205,
        },
    ]
    out = []
    for sc in scenarios:
        w, h, dpr, is_touch = sc['size']
        sc_dir = LIVE_AFTER / sc['name']
        sc_dir.mkdir(parents=True, exist_ok=True)
        print(f"=== V6.1 Live VIS-002 Re-Verify {sc['name']} ===", flush=True)
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=is_touch)
        page = ctx.new_page()
        page.set_default_timeout(20000)
        errors = []
        page.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)

        shots = []
        fovl_frames = 0
        try:
            page.goto(origin, wait_until='domcontentloaded')
            wait_ready(page)
            import_endgame_slot1(page, is_touch)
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
            }""", [sc['team'], sc['speed'], sc['floor'], sc['seed']])
            tap_or_click(page, '[data-nav="campaign"]', is_touch)
            page.wait_for_timeout(450)
            tap_or_click(page, '#btn-launch-battle', is_touch)
            page.wait_for_function('window.__MYTHBORNE__.screen === "battle" && !!window.__MYTHBORNE__.battleState', timeout=15000)

            shot_idx = 0
            for step in range(85):
                page.wait_for_timeout(240)
                info = page.evaluate(LIVE_AUDIT_JS)
                if info['ended']:
                    break
                has_ovl = bool(info['floatOverlaps'])
                if has_ovl:
                    fovl_frames += 1
                # Capture busy multi-callout action frames + any remaining overlap frames
                should_snap = (
                    (has_ovl and shot_idx < 14)
                    or (info['floatCount'] >= 3 and step % 2 == 0 and shot_idx < 12)
                    or (step in (12, 26, 42) and shot_idx < 12)
                )
                if should_snap:
                    shot_idx += 1
                    tag = 'fovl' if has_ovl else f"r{info['round']}_busy_{info['floatCount']}"
                    fname = f'{shot_idx:02d}_{tag}.jpg'
                    fpath = sc_dir / fname
                    page.screenshot(path=str(fpath), type='jpeg', quality=90)
                    shots.append({
                        'file': str(fpath.relative_to(ROOT)).replace('\\', '/'),
                        'tag': tag,
                        'floatCount': info['floatCount'],
                        'floatOverlaps': info['floatOverlaps'],
                        'actor': info['actor'],
                    })
                    print(f"  [{sc['name']}] {fname:24s} actor={info['actor']} floats={info['floatCount']} FOVL={len(info['floatOverlaps'])}", flush=True)

            out.append({'scenario': sc['name'], 'fovlFrames': fovl_frames, 'errors': errors, 'shots': shots})
            print(f"  Done {sc['name']}: shots={len(shots)} fovlFrames={fovl_frames} errors={len(errors)}", flush=True)
        except Exception as exc:
            traceback.print_exc()
            out.append({'scenario': sc['name'], 'error': str(exc), 'errors': errors, 'shots': shots})
        finally:
            ctx.close()
    return out


def run_stage_reverify():
    """Targeted qa_v6_stage.py captures for VIS-012 (boss_aobing P2) and VIS-014 (exclusive cut-in subtitles)."""
    cmds = [
        [
            sys.executable, str(ROOT / 'scripts' / 'qa_v6_stage.py'),
            '--size', '1280x720', '--out', str(AFTER_DIR / 'battle' / 'cast_boss_p2'),
            '--actors', 'boss_aobing', '--kinds', 'ultimate', '--phase', '2', '--cues', 'wave',
        ],
        [
            sys.executable, str(ROOT / 'scripts' / 'qa_v6_stage.py'),
            '--size', '390x844', '--out', str(AFTER_DIR / 'battle' / 'cast_portrait'),
            '--actors', 'boss_aobing', '--kinds', 'ultimate', '--phase', '2', '--cues', 'wave',
        ],
        [
            sys.executable, str(ROOT / 'scripts' / 'qa_v6_stage.py'),
            '--size', '390x844', '--out', str(AFTER_DIR / 'battle' / 'cast_ex_390'),
            '--actors', 'ao_bing,guanyin,shen_gongbao', '--kinds', 'exclusive', '--forms', '1', '--cues', 'cut',
        ],
    ]
    for cmd in cmds:
        print('>>>', ' '.join(cmd[2:]), flush=True)
        subprocess.run(cmd, cwd=ROOT, check=True)


def main():
    assert (WEB_DIR / 'index.html').is_file(), f'Missing V6.1 web build at {WEB_DIR}'
    AFTER_DIR.mkdir(parents=True, exist_ok=True)
    with local_web(WEB_DIR) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel='chrome',
            headless=True,
            args=['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--mute-audio'],
        )
        try:
            ui_report = run_ui_pass(browser, origin)
            live_report = run_live_vis002_pass(browser, origin)
        finally:
            browser.close()

    run_stage_reverify()

    full = {'ui': ui_report, 'live': live_report}
    out_json = OUT_DIR / 'v61_reverify_raw.json'
    out_json.write_text(json.dumps(full, ensure_ascii=False, indent=2), encoding='utf8')
    print(f'Wrote {out_json}', flush=True)


if __name__ == '__main__':
    main()
