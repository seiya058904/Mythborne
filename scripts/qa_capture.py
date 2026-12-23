#!/usr/bin/env python3
"""
Visual inspection & smoke-verification harness for Mythborne production build (dist/).
Starts a temporary local static HTTP server on dist/, launches Chromium with WebGL2,
captures screenshots across all key screens + mid-Ultimate VFX + simulated mobile viewport,
and reports console errors, HTTP failures, and WebGL renderer info.
"""
from __future__ import annotations

import functools
import http.server
import socketserver
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT = ROOT / "output" / "qa_shots"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


def start_server(directory: Path) -> tuple[socketserver.ThreadingTCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(directory))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def run_capture() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    httpd, port = start_server(DIST)
    url = f"http://127.0.0.1:{port}/index.html"
    errors: list[str] = []
    failed_reqs: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                args=[
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--use-gl=angle",
                ],
            )
            ctx = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
            page = ctx.new_page()
            page.on("console", lambda m: print(f"[CONSOLE {m.type}] {m.text}") or (errors.append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None))
            page.on("pageerror", lambda e: print(f"[PAGEERROR] {e}") or errors.append(f"PAGEERROR: {e}"))
            page.on("requestfailed", lambda r: print(f"[REQFAIL] {r.url} {r.failure}") or failed_reqs.append(f"REQFAIL: {r.url}"))

            page.goto(url, wait_until="networkidle")
            page.wait_for_function("() => window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=15000)
            time.sleep(0.6)

            perf_boot = page.evaluate("() => window.__MYTHBORNE__.getPerfSnapshot()")
            print("[BOOT PERF]", perf_boot)

            # 1. Title screen (hover over right showcase card to show 3D tilt & sheen!)
            page.mouse.move(980, 310)
            time.sleep(0.35)
            page.screenshot(path=str(OUT / "01_title.png"))

            # 2. Pack Opening Altar
            page.click('[data-act="nav"][data-val="packs"]')
            time.sleep(0.35)
            page.mouse.move(680, 290)
            time.sleep(0.25)
            page.screenshot(path=str(OUT / "02_pack_altar.png"))

            # Rip primordial pack & capture dramatic revealed card tilted in 3D!
            page.click('[data-act="rip-pack"]')
            time.sleep(1.3)
            # Flip current card if still charging
            if page.locator('[data-act="advance-reveal"]').is_visible():
                page.click('[data-act="advance-reveal"]')
            time.sleep(0.45)
            page.mouse.move(700, 285)
            time.sleep(0.3)
            page.screenshot(path=str(OUT / "03_pack_reveal.png"))

            # Skip to summary and inspect summary fan
            if page.locator('[data-act="skip-reveal"]').is_visible():
                page.click('[data-act="skip-reveal"]')
                time.sleep(0.35)
                page.screenshot(path=str(OUT / "03b_pack_summary.png"))

            # 3. Roster & 3D Card Showcase (inspect Sun Wukong / Pangu / Nezha!)
            page.click('[data-act="nav"][data-val="roster"]')
            time.sleep(0.3)
            page.click('[data-act="select-deity"][data-val="pangu"]')
            time.sleep(0.25)
            page.mouse.move(790, 310)
            time.sleep(0.3)
            page.screenshot(path=str(OUT / "04_roster_inspect.png"))

            # 4. Campaign & Formation Board
            page.click('[data-act="nav"][data-val="campaign"]')
            time.sleep(0.35)
            page.screenshot(path=str(OUT / "05_campaign_formation.png"))

            # 5. Live Battle (Chapter 3 Heavenly Gate + Chapter 1 East Sea + Signature Ult VFX!)
            page.click('[data-act="start-battle"]')
            time.sleep(0.8)
            page.screenshot(path=str(OUT / "06_battle_mid.png"))

            # Trigger Nezha's signature Huntian Silk Ultimate directly on live battlefield to inspect VFX!
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              const st = app.battleState;
              const nz = st.units.find(u => u.team === 'player' && u.deityId === 'nezha');
              if (nz) {
                nz.rage = 100;
                st.activeUid = nz.uid;
                st.phase = 'awaiting_input';
                app.renderUi();
              }
            }""")
            time.sleep(0.15)
            page.click('[data-act="battle-skill"][data-val="ultimate"]')
            time.sleep(0.1)
            # Pick first valid enemy target
            page.locator('.unit-overlay.valid-target').first.click()
            time.sleep(0.24)
            page.screenshot(path=str(OUT / "07_battle_ult_nezha.png"))

            # Also showcase Pangu's Kaitian Axe spatial-refraction rift on Primordial Chaos stage (5-3)!
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              app.save.roster.pangu = { id: 'pangu', level: 35, xp: 0, stars: 4, shards: 0, realm: 3, skillLv: 4 };
              app.save.roster.sun_wukong = { id: 'sun_wukong', level: 35, xp: 0, stars: 4, shards: 0, realm: 3, skillLv: 4 };
              app.save.roster.nuwa = { id: 'nuwa', level: 35, xp: 0, stars: 4, shards: 0, realm: 3, skillLv: 4 };
              app.save.roster.tongtian = { id: 'tongtian', level: 35, xp: 0, stars: 4, shards: 0, realm: 3, skillLv: 4 };
              app.save.roster.nezha = { id: 'nezha', level: 35, xp: 0, stars: 4, shards: 0, realm: 3, skillLv: 4 };
              app.save.formation = ['pangu', 'sun_wukong', null, 'tongtian', 'nezha', 'nuwa'];
            }""")
            page.click('[data-act="nav"][data-val="campaign"]')
            page.click('[data-act="pick-chapter"][data-val="5"]')
            page.click('[data-act="pick-stage"][data-val="5-3"]')
            page.click('[data-act="start-battle"]')
            time.sleep(0.7)
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              app.flushBattleEventsInstant();
              const st = app.battleState;
              const pg = st.units.find(u => u.team === 'player' && u.deityId === 'pangu');
              if (pg) {
                pg.rage = 100;
                st.activeUid = pg.uid;
                st.phase = 'awaiting_input';
                app.renderUi();
              }
            }""")
            time.sleep(0.1)
            page.click('[data-act="battle-skill"][data-val="ultimate"]')
            time.sleep(0.24)
            page.screenshot(path=str(OUT / "07b_battle_ult_pangu_boss5.png"))

            # 6. Simulated Mobile Viewport (390x844) Check!
            m_ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            mpage = m_ctx.new_page()
            mpage.on("console", lambda m: errors.append(f"MOB_CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)
            mpage.on("pageerror", lambda e: errors.append(f"MOB_PAGEERROR: {e}"))
            mpage.goto(url, wait_until="networkidle")
            mpage.wait_for_function("() => window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=15000)
            time.sleep(0.4)
            mpage.screenshot(path=str(OUT / "08_mobile_title.png"))
            mpage.click('[data-act="nav"][data-val="campaign"]')
            time.sleep(0.25)
            mpage.click('[data-act="start-battle"]')
            time.sleep(0.8)
            mpage.screenshot(path=str(OUT / "09_mobile_battle.png"))

            browser.close()
    finally:
        httpd.shutdown()

    print(f"[QA] Errors: {len(errors)}, Failed Reqs: {len(failed_reqs)}")
    for e in errors:
        print("  !", e)
    for r in failed_reqs:
        print("  !", r)


if __name__ == "__main__":
    run_capture()
