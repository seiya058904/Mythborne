#!/usr/bin/env python3
"""Multi-viewport live Chrome UI & interactive flow QA inspector for Mythborne V6.0 baseline.

Follows AGENTS.md:
- Isolated browser context per viewport (no persistent profile).
- Imports docs/Mythborne-V5-Endgame.json ONLY into empty Slot 1.
- Never modifies src/, public/, docs/, or output/v6/.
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
SHOT_DIR = OUT_DIR / 'v60_baseline' / 'ui'

VIEWPORTS = [
    ('1920x1080', 1920, 1080, 1, False),
    ('1366x768', 1366, 768, 1, False),
    ('768x1024', 768, 1024, 1, True),
    ('390x844', 390, 844, 2, True),
    ('320x568', 320, 568, 2, True),
    ('844x390', 844, 390, 2, True),
]

AUDIT_JS = r"""() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const app = window.__MYTHBORNE__;
  const glErr = app?.gl?.gl ? app.gl.gl.getError() : -1;
  const docEl = document.documentElement;
  const horizOverflow = Math.max(docEl.scrollWidth - vw, document.body.scrollWidth - vw);

  const isVisible = el => {
    if (!el || !el.isConnected) return false;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.02) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    // Check ancestors
    let p = el.parentElement;
    while (p && p !== document.body) {
      const pst = getComputedStyle(p);
      if (pst.display === 'none' || pst.visibility === 'hidden' || parseFloat(pst.opacity) < 0.02) return false;
      p = p.parentElement;
    }
    return true;
  };

  const scrollAncestor = el => {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const st = getComputedStyle(p);
      if (/(auto|scroll)/.test(st.overflowY) && p.scrollHeight > p.clientHeight + 2) return { el: p, axis: 'y' };
      if (/(auto|scroll)/.test(st.overflowX) && p.scrollWidth > p.clientWidth + 2) return { el: p, axis: 'x' };
      p = p.parentElement;
    }
    return null;
  };

  const labelOf = el => {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? '#' + el.id : '';
    const cls = typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
      : '';
    const txt = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28);
    return `${tag}${id}${cls}[${txt}]`;
  };

  // Interactive controls audit
  const controls = Array.from(document.querySelectorAll('button, a, input, select, [role="button"]'))
    .filter(el => isVisible(el) && !el.closest('#opening'));

  const offscreen = [];
  const textOverflow = [];
  const tinyTargets = [];
  const rects = [];

  for (const el of controls) {
    const r = el.getBoundingClientRect();
    const sc = scrollAncestor(el);
    // If element is inside a scrollable container, check if it's currently scrolled within that container's visible bounds
    let inScrollView = true;
    if (sc) {
      const sr = sc.el.getBoundingClientRect();
      if (r.bottom <= sr.top + 1 || r.top >= sr.bottom - 1 || r.right <= sr.left + 1 || r.left >= sr.right - 1) {
        inScrollView = false;
      }
    }
    if (inScrollView) {
      // Check viewport clipping (allow 1.5px rounding tolerance; ignore intentionally rotated/fanned hand cards slight bottom tuck)
      const isHandCard = !!el.closest('.hand-fan-stage');
      if (!isHandCard) {
        const clipL = r.left < -2;
        const clipR = r.right > vw + 2;
        const clipT = r.top < -2;
        const clipB = !sc && r.bottom > vh + 2;
        if (clipL || clipR || clipT || clipB) {
          offscreen.push({
            el: labelOf(el),
            rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)],
            vw, vh, inScroll: !!sc
          });
        }
      }
      if (r.width < 22 || r.height < 20) {
        tinyTargets.push({ el: labelOf(el), w: Math.round(r.width), h: Math.round(r.height) });
      }
      // Check text overflow inside control
      const st = getComputedStyle(el);
      if (el.tagName !== 'INPUT' && el.tagName !== 'SELECT') {
        const sw = el.scrollWidth - el.clientWidth;
        const sh = el.scrollHeight - el.clientHeight;
        if ((sw > 4 && !/(visible)/.test(st.overflowX)) || (sh > 5 && !/(visible)/.test(st.overflowY))) {
          textOverflow.push({
            el: labelOf(el),
            dx: Math.round(sw), dy: Math.round(sh),
            w: Math.round(r.width), h: Math.round(r.height),
            overflow: `${st.overflowX}/${st.overflowY}`
          });
        }
      }
      if (!isHandCard && !el.closest('#battle-units-layer')) {
        rects.push({ el, label: labelOf(el), r, modal: !!el.closest('.paper-modal') });
      }
    }
  }

  // Check overlapping visible controls (same layer: modal vs non-modal)
  const overlaps = [];
  const hasModal = !!document.querySelector('.paper-modal');
  const activeRects = hasModal ? rects.filter(x => x.modal) : rects;
  for (let i = 0; i < activeRects.length; i++) {
    for (let j = i + 1; j < activeRects.length; j++) {
      const a = activeRects[i], b = activeRects[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (ix > 4 && iy > 4) {
        overlaps.push({ a: a.label, b: b.label, ix: Math.round(ix), iy: Math.round(iy) });
      }
    }
  }

  // Check visible text nodes / headings / badges for clipped text (outside controls too)
  const clippedText = [];
  for (const el of document.querySelectorAll('h1, h2, h3, h4, .battle-unit-ov .bu-legend, .battle-unit-ov .bu-hp-num, .battle-unit-ov .bu-statuses, .boss-top-banner, .war-wing, .measure, .nav-tab, .squad-seal, .profile-rank, .destiny-count')) {
    if (!isVisible(el)) continue;
    const st = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 4 && st.overflowX !== 'visible' && st.overflowX !== 'auto' && st.overflowX !== 'scroll') {
      clippedText.push({
        el: labelOf(el), dx: Math.round(el.scrollWidth - el.clientWidth),
        w: Math.round(el.clientWidth), textOverflow: st.textOverflow
      });
    }
  }

  // Broken images
  const brokenImages = [];
  for (const img of document.querySelectorAll('img')) {
    if (!isVisible(img)) continue;
    if (!img.complete || img.naturalWidth === 0) {
      brokenImages.push(img.getAttribute('src') || img.alt || 'img');
    }
  }

  // Battle-specific layout overlap audit
  const battleAudit = {};
  if (app?.screen === 'battle') {
    const plates = Array.from(document.querySelectorAll('#battle-units-layer .battle-unit-ov')).filter(isVisible)
      .map(el => ({ id: el.dataset.uid || el.textContent?.trim().slice(0, 14), r: el.getBoundingClientRect() }));
    const plateOverlaps = [];
    for (let i = 0; i < plates.length; i++) {
      for (let j = i + 1; j < plates.length; j++) {
        const ix = Math.min(plates[i].r.right, plates[j].r.right) - Math.max(plates[i].r.left, plates[j].r.left);
        const iy = Math.min(plates[i].r.bottom, plates[j].r.bottom) - Math.max(plates[i].r.top, plates[j].r.top);
        if (ix > 3 && iy > 3) plateOverlaps.push({ a: plates[i].id, b: plates[j].id, ix: Math.round(ix), iy: Math.round(iy) });
      }
    }
    const handCards = Array.from(document.querySelectorAll('#hand-fan-stage .hand-card')).filter(isVisible);
    const handCardRects = handCards.map(el => el.getBoundingClientRect());
    const handPlateOverlaps = [];
    for (const pl of plates) {
      for (let k = 0; k < handCardRects.length; k++) {
        const hr = handCardRects[k];
        const ix = Math.min(pl.r.right, hr.right) - Math.max(pl.r.left, hr.left);
        const iy = Math.min(pl.r.bottom, hr.bottom) - Math.max(pl.r.top, hr.top);
        if (ix > 6 && iy > 6) {
          handPlateOverlaps.push({ unit: pl.id, cardIdx: k, ix: Math.round(ix), iy: Math.round(iy) });
        }
      }
    }
    const header = document.querySelector('.war-court');
    const headerOverlaps = [];
    if (header) {
      const hItems = Array.from(header.children).filter(isVisible).map(el => ({ cls: el.className || el.id, r: el.getBoundingClientRect() }));
      for (let i = 0; i < hItems.length; i++) {
        for (let j = i + 1; j < hItems.length; j++) {
          const ix = Math.min(hItems[i].r.right, hItems[j].r.right) - Math.max(hItems[i].r.left, hItems[j].r.left);
          const iy = Math.min(hItems[i].r.bottom, hItems[j].r.bottom) - Math.max(hItems[i].r.top, hItems[j].r.top);
          if (ix > 2 && iy > 2) headerOverlaps.push({ a: hItems[i].cls, b: hItems[j].cls, ix: Math.round(ix), iy: Math.round(iy) });
        }
      }
    }
    const wings = Array.from(document.querySelectorAll('.war-wing')).filter(isVisible).map(el => ({ id: el.id, r: el.getBoundingClientRect() }));
    const wingPlateOverlaps = [];
    for (const wg of wings) {
      for (const pl of plates) {
        const ix = Math.min(wg.r.right, pl.r.right) - Math.max(wg.r.left, pl.r.left);
        const iy = Math.min(wg.r.bottom, pl.r.bottom) - Math.max(wg.r.top, pl.r.top);
        if (ix > 4 && iy > 4) wingPlateOverlaps.push({ wing: wg.id, unit: pl.id, ix: Math.round(ix), iy: Math.round(iy) });
      }
    }
    const handCount = handCards.length;
    const actionScroll = document.querySelector('#action-scroll');
    const actionScrollVisible = actionScroll ? isVisible(actionScroll) : false;
    battleAudit.plateCount = plates.length;
    battleAudit.handCount = handCount;
    battleAudit.actionScrollVisible = actionScrollVisible;
    battleAudit.plateOverlaps = plateOverlaps;
    battleAudit.handPlateOverlaps = handPlateOverlaps;
    battleAudit.headerOverlaps = headerOverlaps;
    battleAudit.wingPlateOverlaps = wingPlateOverlaps;
  }

  return {
    vw, vh, screen: app?.screen, glErr,
    horizOverflow: Math.round(horizOverflow),
    offscreen: offscreen.slice(0, 12),
    textOverflow: textOverflow.slice(0, 12),
    clippedText: clippedText.slice(0, 12),
    overlaps: overlaps.slice(0, 12),
    tinyTargets: tinyTargets.slice(0, 8),
    brokenImages,
    battleAudit,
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


def tap_or_click(page, selector: str, is_touch: bool, timeout: int = 8000):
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
    page.wait_for_timeout(450)


def run_viewport(browser, origin: str, vp_name: str, w: int, h: int, dpr: int, is_touch: bool):
    vp_dir = SHOT_DIR / vp_name
    vp_dir.mkdir(parents=True, exist_ok=True)
    ctx = browser.new_context(
        viewport={'width': w, 'height': h},
        device_scale_factor=dpr,
        has_touch=is_touch,
    )
    page = ctx.new_page()
    page.set_default_timeout(20000)

    console_errors = []
    page_errors = []
    http_errors = []
    page.on('console', lambda m: console_errors.append(m.text[:400]) if m.type == 'error' else None)
    page.on('pageerror', lambda e: page_errors.append(str(e)[:400]))
    page.on('response', lambda r: http_errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)

    records = []

    def snap(step: str, wait_ms: int = 380):
        page.wait_for_timeout(wait_ms)
        audit = page.evaluate(AUDIT_JS)
        img_path = vp_dir / f'{step}.jpg'
        page.screenshot(path=str(img_path), type='jpeg', quality=90)
        rel = str(img_path.relative_to(ROOT)).replace('\\', '/')
        rec = {'step': step, 'screenshot': rel, 'audit': audit}
        records.append(rec)
        flags = []
        if audit['glErr']: flags.append(f"GL={audit['glErr']}")
        if audit['horizOverflow'] > 1: flags.append(f"HORIZ+{audit['horizOverflow']}")
        if audit['offscreen']: flags.append(f"OFF={len(audit['offscreen'])}")
        if audit['overlaps']: flags.append(f"OVL={len(audit['overlaps'])}")
        if audit['textOverflow']: flags.append(f"TXTOV={len(audit['textOverflow'])}")
        if audit['clippedText']: flags.append(f"CLIP={len(audit['clippedText'])}")
        if audit['brokenImages']: flags.append(f"IMG={len(audit['brokenImages'])}")
        ba = audit.get('battleAudit') or {}
        if ba.get('plateOverlaps'): flags.append(f"PL_OVL={len(ba['plateOverlaps'])}")
        if ba.get('handPlateOverlaps'): flags.append(f"HAND_OVL={len(ba['handPlateOverlaps'])}")
        if ba.get('headerOverlaps'): flags.append(f"HDR_OVL={len(ba['headerOverlaps'])}")
        if ba.get('wingPlateOverlaps'): flags.append(f"WNG_OVL={len(ba['wingPlateOverlaps'])}")
        print(f"  [{vp_name}] {step:28s} {' '.join(flags) if flags else 'OK'}", flush=True)
        return audit

    compact_collection = (w <= 900) or (h <= 555 and w > h)
    compact_campaign = (w <= 959)

    try:
        # --- 1. Fresh Save (Slot 0) ---
        page.goto(origin, wait_until='domcontentloaded')
        wait_ready(page)
        snap('01_home_fresh', 600)

        # Open Roster on fresh save to test active Growth Panel (Lv 1-2 hero!)
        tap_or_click(page, '[data-nav="roster"]', is_touch)
        page.wait_for_timeout(450)
        # Click first owned hero on shelf (e.g. zhu_bajie or first button.specimen:not(.unowned))
        if compact_collection:
            tap_or_click(page, '.specimen:not(.unowned)', is_touch)
            page.wait_for_timeout(300)
        tap_or_click(page, '[data-book-tab="grow"]', is_touch)
        snap('02_growth_fresh', 450)

        # Open Settings modal
        tap_or_click(page, '[data-open-modal="settings"]', is_touch)
        snap('03_settings_modal', 350)

        # Open Save Management modal -> verify Slot 1 is empty
        tap_or_click(page, '[data-manage]', is_touch)
        snap('04_slots_modal', 350)
        slot1_text = page.locator('.profile').nth(1).inner_text()
        assert '空白存档' in slot1_text, f'Expected empty slot 1, got: {slot1_text}'

        # Import Endgame Save ONLY into empty Slot 1
        with page.expect_file_chooser() as fc:
            tap_or_click(page, '[data-import="1"]', is_touch)
        fc.value.set_files(str(ROOT / 'docs' / 'Mythborne-V5-Endgame.json'))
        page.wait_for_timeout(350)
        snap('04b_import_confirm', 300)
        tap_or_click(page, '[data-accept]', is_touch)
        page.wait_for_function('window.__MYTHBORNE__.save.slotIndex === 1', timeout=10000)
        page.wait_for_timeout(450)

        # --- 2. Endgame Save (Slot 1) ---
        # Navigate back to Home/Sanctum if not already there
        if page.evaluate('window.__MYTHBORNE__.screen !== "title"'):
            tap_or_click(page, '[data-nav="title"]', is_touch)
            page.wait_for_timeout(450)
        snap('05_home_endgame', 600)

        # Power Breakdown modal
        tap_or_click(page, '[data-open-modal="power"]', is_touch)
        snap('06_power_modal', 400)
        tap_or_click(page, '[data-close-modal]', is_touch)
        page.wait_for_timeout(250)

        # Hero Roster / Catalogue
        tap_or_click(page, '[data-nav="roster"]', is_touch)
        page.wait_for_timeout(450)
        snap('07_roster_shelf', 450)

        def pick_hero(hero_id: str):
            # On compact view, if currently viewing detail, return to shelf first
            if compact_collection and page.locator('.collection.view-detail').count() > 0:
                tap_or_click(page, '[data-book="back"]', is_touch)
                page.wait_for_timeout(250)
            tap_or_click(page, f'[data-candidate="{hero_id}"]', is_touch)
            page.wait_for_timeout(350)

        # Nuwa detail (awakened)
        pick_hero('nuwa')
        snap('08_hero_nuwa_detail', 400)

        # Sun Wukong detail + Growth tab (maxed Lv 50)
        pick_hero('sun_wukong')
        snap('09_hero_wukong_detail', 350)
        tap_or_click(page, '[data-book-tab="grow"]', is_touch)
        snap('09b_hero_wukong_grow_max', 350)
        tap_or_click(page, '[data-book-tab="detail"]', is_touch)
        page.wait_for_timeout(200)

        # Laojun detail + Ascension Preview (unawakened, ready to ascend with daoSource=99!)
        pick_hero('laojun')
        snap('10a_hero_laojun_detail', 350)
        tap_or_click(page, '[data-destiny="laojun"]', is_touch)
        snap('10b_laojun_ascension', 500)
        tap_or_click(page, '[data-rite-act="back"]', is_touch)
        page.wait_for_timeout(350)

        # Yunxiao detail + Hero Comparison view (pin Yunxiao, compare with Nuwa)
        pick_hero('yunxiao')
        snap('11a_hero_yunxiao_detail', 350)
        tap_or_click(page, '[data-book="pin"]', is_touch)
        page.wait_for_timeout(250)
        pick_hero('nuwa')
        tap_or_click(page, '[data-book-tab="compare"]', is_touch)
        snap('11b_hero_compare', 350)
        # Clear pin
        tap_or_click(page, '[data-book="pin"]', is_touch)
        page.wait_for_timeout(200)

        # Treasures Bookshelf
        tap_or_click(page, '[data-nav="treasures"]', is_touch)
        page.wait_for_timeout(450)
        if compact_collection:
            snap('12a_treasures_shelf', 350)
            tap_or_click(page, '.specimen:not(.unowned)', is_touch)
            page.wait_for_timeout(300)
        snap('12_treasures_detail', 400)

        # Campaign & Formation Setup
        tap_or_click(page, '[data-nav="campaign"]', is_touch)
        page.wait_for_timeout(550)
        if compact_campaign:
            tap_or_click(page, '[data-pane-to="squad"]', is_touch)
            page.wait_for_timeout(300)
        snap('13_campaign_formation', 450)

        # Campaign Enemy Scouting
        if compact_campaign:
            tap_or_click(page, '[data-pane-to="enemy"]', is_touch)
            page.wait_for_timeout(300)
        tap_or_click(page, '.enemy-grid button[data-scout]', is_touch)
        snap('14_campaign_scout', 400)

        # Campaign Deck tab & Scroll Bookshelf
        if compact_campaign:
            tap_or_click(page, '[data-pane-to="squad"]', is_touch)
            page.wait_for_timeout(250)
        tap_or_click(page, '[data-camp-tab="deck"]', is_touch)
        snap('15_campaign_deck', 380)

        # Open Scroll Bookshelf via clicking first scroll card in deck
        tap_or_click(page, '.card-row[data-kind="scroll"] .scroll-rack button', is_touch)
        page.wait_for_timeout(450)
        snap('16_scrolls_bookshelf', 400)

        # Gacha / Vault screen + Odds
        tap_or_click(page, '[data-nav="packs"]', is_touch)
        page.wait_for_timeout(500)
        snap('17a_vault', 450)
        if page.locator('[data-rules]:visible').count() > 0:
            tap_or_click(page, '[data-rules]', is_touch)
            snap('17b_vault_odds', 350)
            if page.locator('.vault-odds [data-rules]:visible').count() > 0:
                tap_or_click(page, '.vault-odds [data-rules]', is_touch)
                page.wait_for_timeout(250)

        # --- 3. Live Battle (Manual 7-Card Hand Fan + Orders Modal + Auto + Settlement) ---
        tap_or_click(page, '[data-nav="campaign"]', is_touch)
        page.wait_for_timeout(450)
        # Ensure Manual Mode (autoPlayCards = false) via real toggle button
        is_auto = page.evaluate('window.__MYTHBORNE__.settings.autoPlayCards')
        if is_auto:
            tap_or_click(page, '[data-plan="mode"]', is_touch)
            page.wait_for_timeout(200)
        # Deterministic combat seed only (like qa_v6_live.py)
        page.evaluate("""() => {
          const a = window.__MYTHBORNE__;
          const orig = a.startBattle.bind(a);
          a.startBattle = s => orig(s, 3201);
        }""")
        tap_or_click(page, '#btn-launch-battle', is_touch)
        # Wait for arrival to finish & Round 1 planning ready
        page.wait_for_function("""() => {
          const a = window.__MYTHBORNE__;
          return a.screen === 'battle' && a.battleState && !a.choreo.isBusy() &&
            document.querySelectorAll('#hand-fan-stage .hand-card').length >= 4;
        }""", timeout=25000)
        page.wait_for_timeout(500)
        snap('18a_battle_manual_r1', 350)

        # Execute Round 1 at speed 3 without playing cards so Round 2 naturally draws to 7-card hand!
        page.evaluate('window.__MYTHBORNE__.settings.battleSpeed = 3')
        tap_or_click(page, '#btn-execute-arena', is_touch)
        page.wait_for_function("""() => {
          const a = window.__MYTHBORNE__;
          return a.battleState && a.battleState.round >= 2 && !a.choreo.isBusy() &&
            document.querySelectorAll('#hand-fan-stage .hand-card').length >= 6;
        }""", timeout=35000)
        page.evaluate('window.__MYTHBORNE__.settings.battleSpeed = 1')
        page.wait_for_timeout(500)
        # Focus middle hand card so preview callout & lifted fan state are checked too
        hand_cards = page.locator('#hand-fan-stage .hand-card')
        cnt = hand_cards.count()
        snap('18b_battle_manual_7cards', 400)
        if cnt >= 3:
            try:
                if not is_touch:
                    hand_cards.nth(cnt // 2).hover(timeout=3000)
                else:
                    hand_cards.nth(cnt // 2).focus(timeout=3000)
                snap('18c_battle_card_hover', 350)
            except Exception:
                pass

        # Battle Status Scroll Modal (Orders)
        tap_or_click(page, '#btn-war-room', is_touch)
        snap('19_battle_orders_modal', 400)
        tap_or_click(page, '[data-close-modal]', is_touch)
        page.wait_for_timeout(300)

        # Battle Unit Inspect Modal (click first visible player unit plate)
        try:
            tap_or_click(page, '#battle-units-layer .battle-unit-ov.player', is_touch)
            snap('19b_battle_inspect_modal', 350)
            tap_or_click(page, '[data-close-modal]', is_touch)
            page.wait_for_timeout(250)
        except Exception:
            pass

        # Toggle Auto Play ON and capture live auto battle HUD + Action Scroll
        tap_or_click(page, '#btn-toggle-auto', is_touch)
        page.wait_for_timeout(1200)
        # Wait until action scroll or action is active (or up to 4s)
        try:
            page.wait_for_function("""() => {
              const s = document.querySelector('#action-scroll');
              return s && !s.hidden && getComputedStyle(s).display !== 'none';
            }""", timeout=6000)
        except Exception:
            pass
        snap('20_battle_auto_hud', 300)

        # Speed up to 3x to finish battle and inspect Settlement Report (7 metrics tabs)
        if page.locator('[data-set-speed="3"]:visible').count() > 0:
            tap_or_click(page, '[data-set-speed="3"]', is_touch)
        else:
            page.evaluate('window.__MYTHBORNE__.setBattleSpeed?.(3) ?? (window.__MYTHBORNE__.settings.battleSpeed = 3)')
        page.wait_for_function('!!window.__MYTHBORNE__.battleResult && !!document.querySelector(".settlement")', timeout=90000)
        page.wait_for_timeout(900)
        snap('21a_settlement_dealt', 450)

        # Scroll ledger into view if compact/short, then click all 7 metric tabs
        metrics_found = page.evaluate("""() =>
          Array.from(document.querySelectorAll('.settlement [data-measure]')).map(b => b.dataset.measure)
        """)
        if page.locator('[data-result-jump="ledger"]:visible').count() > 0:
            try:
                tap_or_click(page, '[data-result-jump="ledger"]', is_touch)
                page.wait_for_timeout(350)
            except Exception:
                pass
        metric_audits = {}
        for m in metrics_found:
            tap_or_click(page, f'[data-measure="{m}"]', is_touch)
            page.wait_for_timeout(160)
            metric_audits[m] = page.evaluate(AUDIT_JS)
        snap('21b_settlement_control_tab', 300)

        return {
            'viewport': vp_name,
            'size': [w, h, dpr, is_touch],
            'console_errors': console_errors,
            'page_errors': page_errors,
            'http_errors': http_errors,
            'metrics_tabs': metrics_found,
            'metric_tab_issues': {
                k: {
                    'offscreen': len(v['offscreen']),
                    'overlaps': len(v['overlaps']),
                    'textOverflow': len(v['textOverflow']),
                    'clippedText': len(v['clippedText']),
                }
                for k, v in metric_audits.items()
                if v['offscreen'] or v['overlaps'] or v['textOverflow'] or v['clippedText']
            },
            'steps': records,
        }
    except Exception as exc:
        err_shot = vp_dir / 'ERROR.jpg'
        try:
            page.screenshot(path=str(err_shot), type='jpeg', quality=90)
        except Exception:
            pass
        print(f"  [{vp_name}] FAILED: {exc}", flush=True)
        traceback.print_exc()
        return {
            'viewport': vp_name,
            'error': str(exc),
            'console_errors': console_errors,
            'page_errors': page_errors,
            'http_errors': http_errors,
            'steps': records,
        }
    finally:
        ctx.close()


def main():
    assert (WEB_DIR / 'index.html').is_file(), f'Missing build at {WEB_DIR}'
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SHOT_DIR.mkdir(parents=True, exist_ok=True)

    only = set(sys.argv[1:]) if len(sys.argv) > 1 else None
    results = []
    with local_web(WEB_DIR) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel='chrome',
            headless=True,
            args=['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--mute-audio'],
        )
        try:
            for vp in VIEWPORTS:
                if only and vp[0] not in only:
                    continue
                print(f'=== Viewport {vp[0]} (dpr={vp[3]}, touch={vp[4]}) ===', flush=True)
                res = run_viewport(browser, origin, *vp)
                results.append(res)
                print(
                    f"  Done {vp[0]}: steps={len(res.get('steps', []))} "
                    f"console={len(res.get('console_errors', []))} "
                    f"pageerr={len(res.get('page_errors', []))} "
                    f"http={len(res.get('http_errors', []))} "
                    f"metrics={res.get('metrics_tabs')}",
                    flush=True,
                )
        finally:
            browser.close()

    out_json = OUT_DIR / 'ui_audit_raw.json'
    merged = {}
    if out_json.is_file():
        try:
            for item in json.loads(out_json.read_text(encoding='utf8')):
                if isinstance(item, dict) and 'viewport' in item:
                    merged[item['viewport']] = item
        except Exception:
            pass
    for item in results:
        merged[item['viewport']] = item
    order = [vp[0] for vp in VIEWPORTS]
    ordered = [merged[k] for k in order if k in merged] + [v for k, v in merged.items() if k not in order]
    out_json.write_text(json.dumps(ordered, ensure_ascii=False, indent=2), encoding='utf8')
    print(f'Wrote {out_json} ({len(ordered)} viewports)', flush=True)


if __name__ == '__main__':
    main()
