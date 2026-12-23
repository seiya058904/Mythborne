#!/usr/bin/env python3
"""
Formal Production Build Acceptance, Strategy Proof, Performance Telemetry &
Continuous Playtest Video Recording Harness for Mythborne (dist/).
"""
from __future__ import annotations

import functools
import http.server
import json
import socketserver
import subprocess
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT = ROOT / "output"
SHOTS = OUT / "qa_shots"
VIDEO_TMP = OUT / "video_raw"
CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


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


def run_acceptance() -> None:
    SHOTS.mkdir(parents=True, exist_ok=True)
    VIDEO_TMP.mkdir(parents=True, exist_ok=True)
    httpd, port = start_server(DIST)
    url = f"http://127.0.0.1:{port}/index.html"

    report: dict = {
        "errors": [],
        "failed_requests": [],
        "checks": {},
        "telemetry": {},
        "strategy_proof": {},
    }

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path=CHROME_EXE,
                args=["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle"],
            )
            browser_version = browser.version
            report["environment"] = {
                "browser": f"Google Chrome {browser_version} (Headless ANGLE D3D11)",
                "desktop_viewport": "1280x720 (real GPU Chromium)",
                "mobile_viewport": "390x844 DPR 2 (Playwright simulated mobile viewport — NOT physical phone)",
            }

            # ==================================================================
            # PART 1: CONTINUOUS REAL PLAYTHROUGH VIDEO + FULL FUNCTIONAL QA
            # ==================================================================
            ctx = browser.new_context(
                viewport={"width": 1280, "height": 720},
                device_scale_factor=1,
                record_video_dir=str(VIDEO_TMP),
                record_video_size={"width": 1280, "height": 720},
            )
            page = ctx.new_page()
            page.on("console", lambda m: report["errors"].append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)
            page.on("pageerror", lambda e: report["errors"].append(f"PAGEERROR: {e}"))
            page.on("requestfailed", lambda r: report["failed_requests"].append(f"REQFAIL: {r.url}"))

            # Clean fresh save boot!
            page.goto(url, wait_until="networkidle")
            page.evaluate("() => localStorage.clear()")
            page.reload(wait_until="networkidle")
            page.wait_for_function("() => window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=15000)
            time.sleep(0.9)

            boot_perf = page.evaluate("() => window.__MYTHBORNE__.getPerfSnapshot()")
            report["telemetry"]["cold_start"] = boot_perf
            print("[1] Cold Start:", boot_perf)

            # Tilt title showcase card & capture v2 title
            for mx, my in ((920, 290), (1040, 350), (960, 410)):
                page.mouse.move(mx, my)
                time.sleep(0.22)
            page.screenshot(path=str(SHOTS / "01_title_v2.png"))

            # Navigate to Pack Altar & rip Primordial Pack!
            page.click('[data-act="nav"][data-val="packs"]')
            time.sleep(0.5)
            page.mouse.move(660, 300)
            time.sleep(0.25)
            page.click('[data-act="rip-pack"]')
            time.sleep(1.35)
            # Reveal first card with smooth 3D flip + tilt, then capture reveal & summary!
            if page.locator('[data-act="advance-reveal"]').is_visible():
                page.click('[data-act="advance-reveal"]')
                time.sleep(0.55)
                page.mouse.move(720, 290)
                time.sleep(0.3)
                page.screenshot(path=str(SHOTS / "03_pack_reveal_v2.png"))
                page.mouse.move(570, 370)
                time.sleep(0.25)
                page.click('[data-act="advance-reveal"]')
                time.sleep(0.5)
            if page.locator('[data-act="skip-reveal"]').is_visible():
                page.click('[data-act="skip-reveal"]')
                time.sleep(0.65)
            page.screenshot(path=str(SHOTS / "03b_pack_summary_v2.png"))

            owned_after_pack = page.evaluate("() => Object.keys(window.__MYTHBORNE__.save.roster).length")
            report["checks"]["fresh_pack_open"] = owned_after_pack > 4
            print(f"[2] Owned deities after starter primordial pack: {owned_after_pack}/16")

            # Roster: 3D Inspect + Flip Back + Pure Pixel check + Level Up + Skill Up!
            page.click('[data-act="nav"][data-val="roster"]')
            time.sleep(0.45)
            page.click('[data-act="select-deity"][data-val="nezha"]')
            time.sleep(0.3)
            page.mouse.move(790, 290)
            time.sleep(0.3)
            page.screenshot(path=str(SHOTS / "04_roster_inspect_v2.png"))
            page.click('[data-act="toggle-pure-art"]')
            time.sleep(0.25)
            page.screenshot(path=str(SHOTS / "04b_roster_pure_pixel.png"))
            page.click('[data-act="toggle-pure-art"]')
            time.sleep(0.2)
            page.click('[data-act="flip-inspect"]')
            time.sleep(0.48)
            page.screenshot(path=str(SHOTS / "10_card_back_inspect.png"))
            page.click('[data-act="flip-inspect"]')
            time.sleep(0.35)
            lv_before = page.evaluate("() => window.__MYTHBORNE__.save.roster.nezha.level")
            page.click('[data-act="grow-lv"]')
            time.sleep(0.25)
            page.click('[data-act="grow-skill"]')
            time.sleep(0.3)
            lv_after = page.evaluate("() => window.__MYTHBORNE__.save.roster.nezha.level")
            sk_after = page.evaluate("() => window.__MYTHBORNE__.save.roster.nezha.skillLv")
            report["checks"]["growth_level_and_skill"] = lv_after == lv_before + 1 and sk_after == 2
            print(f"[3] Growth verified: Nezha Lv {lv_before}->{lv_after}, SkillLv={sk_after}")

            # Formation Edit & Persistence across hard browser Reload!
            page.click('[data-act="nav"][data-val="campaign"]')
            time.sleep(0.4)
            page.screenshot(path=str(SHOTS / "05_campaign_formation_v2.png"))
            # Swap slot 0 and slot 2
            form_before = page.evaluate("() => [...window.__MYTHBORNE__.save.formation]")
            page.click('[data-act="click-form-slot"][data-val="0"]')
            page.click('[data-act="click-form-slot"][data-val="2"]')
            time.sleep(0.25)
            form_swapped = page.evaluate("() => [...window.__MYTHBORNE__.save.formation]")
            page.reload(wait_until="networkidle")
            page.wait_for_function("() => window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=15000)
            form_reloaded = page.evaluate("() => [...window.__MYTHBORNE__.save.formation]")
            report["checks"]["save_reload_persistence"] = form_swapped == form_reloaded and form_swapped != form_before
            print(f"[4] Reload persistence verified: {report['checks']['save_reload_persistence']}")

            # Enter Battle 1-1 -> Measure FIRST ULTIMATE Performance + Play to Victory!
            page.click('[data-act="nav"][data-val="campaign"]')
            time.sleep(0.3)
            page.locator('.formation-panel [data-act="start-battle"]').click()
            time.sleep(0.55)

            # Reset perf counters right before FIRST Ultimate cast (Nezha Huntian Silk!)
            # Decouple screenshot from perf sampling window so Playwright screenshot encode never inflates longFrames50!
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              app.battleAuto = false;
              app.flushBattleEventsInstant();
              app.gl.resetPerfCounters();
              const nz = app.battleState.units.find(u => u.team === 'player' && u.deityId === 'nezha');
              if (nz) { nz.rage = 100; app.battleState.activeUid = nz.uid; app.battleState.phase = 'awaiting_input'; app.renderUi(); }
            }""")
            time.sleep(0.08)
            page.click('[data-act="battle-skill"][data-val="ultimate"]')
            time.sleep(0.08)
            page.locator('.unit-overlay.valid-target').first.click()
            time.sleep(0.95)
            first_ult_perf = page.evaluate("() => window.__MYTHBORNE__.getPerfSnapshot()")
            report["telemetry"]["first_ultimate"] = first_ult_perf
            print("[5] First Ultimate Perf:", first_ult_perf)
            # Capture crisp Nezha Ultimate climax screenshot separately!
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              app.flushBattleEventsInstant();
              const nz = app.battleState.units.find(u => u.team === 'player' && u.deityId === 'nezha');
              if (nz && app.battleState.phase !== 'finished') {
                nz.rage = 100;
                app.battleState.activeUid = nz.uid;
                app.battleState.phase = 'awaiting_input';
                app.renderUi();
              }
            }""")
            if page.locator('[data-act="battle-skill"][data-val="ultimate"]').is_enabled():
                page.click('[data-act="battle-skill"][data-val="ultimate"]')
                time.sleep(0.06)
                page.locator('.unit-overlay.valid-target').first.click()
                time.sleep(0.2)
                page.screenshot(path=str(SHOTS / "07_battle_ult_nezha_polished.png"))
                time.sleep(0.4)

            # Turn on 2x speed + Auto to smoothly finish Battle 1-1 on video, then test Skip + Victory!
            page.click('[data-act="cycle-speed"]')
            page.click('[data-act="toggle-auto"]')
            for _ in range(25):
                if page.locator('[data-act="next-stage"]').is_visible():
                    break
                time.sleep(0.25)
            if not page.locator('[data-act="next-stage"]').is_visible():
                page.click('[data-act="skip-anim"]')
                time.sleep(0.3)
            win_visible = page.locator('[data-act="next-stage"]').is_visible()
            report["checks"]["battle_1_1_clear"] = win_visible
            print(f"[6] Battle 1-1 Victory modal visible: {win_visible}")

            # Verify Defeat -> Retry flow on an underleveled tough boss (5-3 with Lv3 squad -> defeat -> click Retry!)
            page.locator('.modal-card [data-act="nav"][data-val="campaign"]').click()
            page.click('[data-act="pick-chapter"][data-val="5"]')
            page.click('[data-act="pick-stage"][data-val="5-3"]')
            page.locator('.formation-panel [data-act="start-battle"]').click()
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              app.battleAuto = false;
              app.flushBattleEventsInstant();
              // Fast-forward defeat at Lv3 vs Lv33 Boss 5-3
              while (app.battleState && app.battleState.phase !== 'finished') {
                const st = app.battleState;
                const actor = st.units.find(u => u.uid === st.activeUid);
                if (!actor) break;
                const tgt = st.units.find(u => u.alive && u.team === 'enemy');
                if (!tgt) break;
                app.selectBattleSkill('basic');
                app.clickBattleUnit(tgt.uid);
                app.flushBattleEventsInstant();
              }
            }""")
            time.sleep(0.35)
            defeat_retry_visible = page.locator('[data-act="retry-battle"]').is_visible()
            page.click('[data-act="retry-battle"]')
            time.sleep(0.3)
            restarted_round = page.evaluate("() => window.__MYTHBORNE__.battleState?.round")
            report["checks"]["defeat_and_retry"] = defeat_retry_visible and restarted_round == 1
            print(f"[7] Defeat & Retry verified: {report['checks']['defeat_and_retry']}")

            # ==================================================================
            # PART 2: FULL-BOARD CHAIN ULTIMATES PERF STRESS + BOSS 5-3 CLEAR
            # ==================================================================
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              const ids = ['pangu', 'sun_wukong', 'tongtian', 'yuanshi', 'nuwa'];
              for (const id of ids) {
                app.save.roster[id] = { id, level: 36, xp: 0, stars: 4, shards: 0, realm: 3, skillLv: 4 };
              }
              app.save.formation = ['pangu', 'sun_wukong', null, 'tongtian', 'yuanshi', 'nuwa'];
            }""")
            page.click('[data-act="nav"][data-val="campaign"]')
            page.click('[data-act="pick-chapter"][data-val="5"]')
            page.click('[data-act="pick-stage"][data-val="5-3"]')
            page.locator('.formation-panel [data-act="start-battle"]').click()
            time.sleep(0.45)

            # Capture tactical battle HUD on Boss 5-3: Boss Top Banner + Boss Telegraph Danger Lock + Hover Target Preview + Unit Inspector!
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              app.battleAuto = false;
              app.flushBattleEventsInstant();
              const st = app.battleState;
              const boss = st.units.find(u => u.team === 'enemy' && u.isBoss);
              const pg = st.units.find(u => u.team === 'player' && u.deityId === 'pangu');
              if (boss) {
                boss.telegraph = {
                  skillName: '十二品灭世黑莲',
                  desc: '锁定前排核心蓄力！下回合引爆灭世黑莲，破盾或控制打断！',
                  targetSlots: [0, 1],
                  turnsLeft: 1,
                  counterHint: '使用破盾、眩晕或云霄混元金斗打断！',
                  vfx: 'boss_chaos_lotus',
                  power: 2.35,
                };
              }
              if (pg) { pg.rage = 100; st.activeUid = pg.uid; st.phase = 'awaiting_input'; }
              app.renderUi();
            }""")
            time.sleep(0.15)
            if page.locator('.boss-hud-strip').is_visible():
                page.click('.boss-hud-strip')
            time.sleep(0.12)
            page.locator('.unit-overlay.valid-target').first.hover()
            time.sleep(0.2)
            page.screenshot(path=str(SHOTS / "06_battle_tactical_v2.png"))
            # Close inspector and capture Pangu Creation Rift Ultimate on Boss 5-3!
            page.keyboard.press("Escape")
            time.sleep(0.12)
            page.click('[data-act="battle-skill"][data-val="ultimate"]')
            time.sleep(0.08)
            page.click('[data-act="battle-skill"][data-val="ultimate"]')
            time.sleep(0.2)
            page.screenshot(path=str(SHOTS / "07b_battle_ult_pangu_boss5.png"))
            time.sleep(0.5)

            # Fire 5 Signature Ultimates back-to-back (Pangu + Wukong + Tongtian + Yuanshi + Nuwa) to stress particles, beams, rings & shockwaves!
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              app.battleAuto = false;
              app.flushBattleEventsInstant();
              app.gl.resetPerfCounters();
              const st = app.battleState;
              const allies = st.units.filter(u => u.team === 'player');
              const enemies = st.units.filter(u => u.team === 'enemy');
              const ePos = enemies.map((e, i) => ({ x: 420 + (i % 3) * 210, y: i < 2 ? 150 : 280 }));
              const aPos = allies.map((a, i) => ({ x: 420 + (i % 3) * 210, y: i < 2 ? 430 : 540 }));
              app.fx.playSignatureVfx('pangu_axe', aPos[0], ePos, true);
              app.fx.playSignatureVfx('wukong_cudgel', aPos[1], [ePos[0], ePos[2]], true);
              app.fx.playSignatureVfx('tongtian_swords', aPos[2], ePos, true);
              app.fx.playSignatureVfx('yuanshi_banner', aPos[3], ePos, true);
              app.fx.playSignatureVfx('nuwa_stones', aPos[4], aPos, true);
            }""")
            time.sleep(1.5)
            chain_perf = page.evaluate("() => window.__MYTHBORNE__.getPerfSnapshot()")
            report["telemetry"]["full_board_chain_ults"] = chain_perf
            print("[8] Full-Board 5-Ult Chain Perf:", chain_perf)

            # Complete Boss 5-3 Victory + Verify Endless Trial Unlock!
            page.evaluate("""() => {
              const app = window.__MYTHBORNE__;
              app.settings.battleSpeed = 3;
              while (app.battleState && app.battleState.phase !== 'finished') {
                const st = app.battleState;
                const actor = st.units.find(u => u.uid === st.activeUid);
                if (!actor) break;
                const tgt = st.units.find(u => u.alive && u.team === 'enemy');
                if (!tgt) break;
                const kind = actor.rage >= 100 ? 'ultimate' : actor.skillCd <= 0 ? 'skill' : 'basic';
                app.selectBattleSkill(kind);
                if (app.battleState.activeUid === actor.uid) app.clickBattleUnit(tgt.uid);
                app.flushBattleEventsInstant();
              }
            }""")
            time.sleep(0.5)
            cleared_5_3 = page.evaluate("() => window.__MYTHBORNE__.save.clearedStages.includes('5-3')")
            report["checks"]["final_boss_5_3_clear"] = cleared_5_3
            page.screenshot(path=str(SHOTS / "11_victory_boss5.png"))
            print(f"[9] Final Boss 5-3 Clear verified: {cleared_5_3}")

            # ==================================================================
            # PART 3: REPEATED BATTLES MEMORY & STABILITY TEST (3 RUNS)
            # ==================================================================
            page.evaluate("() => window.__MYTHBORNE__.gl.resetPerfCounters()")
            for r_i in range(3):
                modal_nav = page.locator('.modal-card [data-act="nav"][data-val="campaign"]')
                if modal_nav.is_visible():
                    modal_nav.click()
                else:
                    page.click('[data-act="nav"][data-val="campaign"]')
                page.click('[data-act="pick-chapter"][data-val="1"]')
                page.click('[data-act="pick-stage"][data-val="1-3"]')
                page.locator('.formation-panel [data-act="start-battle"]').click()
                time.sleep(0.35)
                page.evaluate("""() => {
                  const app = window.__MYTHBORNE__;
                  while (app.battleState && app.battleState.phase !== 'finished') {
                    const st = app.battleState;
                    const actor = st.units.find(u => u.uid === st.activeUid);
                    if (!actor) break;
                    const tgt = st.units.find(u => u.alive && u.team === 'enemy');
                    if (!tgt) break;
                    app.selectBattleSkill(actor.rage >= 100 ? 'ultimate' : 'basic');
                    if (app.battleState.activeUid === actor.uid) app.clickBattleUnit(tgt.uid);
                    app.flushBattleEventsInstant();
                  }
                }""")
                time.sleep(0.25)
            rep_perf = page.evaluate("() => window.__MYTHBORNE__.getPerfSnapshot()")
            report["telemetry"]["repeated_battles_3x"] = rep_perf
            print("[10] Repeated Battles 3x Perf:", rep_perf)

            # Run Live Production-Bundle 10-Seed Strategy Proof!
            strat = page.evaluate("() => window.__MYTHBORNE__.runStrategyProof()")
            report["strategy_proof"] = strat
            report["checks"]["strategy_proof_verified"] = bool(strat and strat.get("verifiedAdvantage"))
            print("[10b] Live Bundle Strategy Proof:", strat)

            video_path = page.video.path() if page.video else None
            ctx.close()

            # ==================================================================
            # PART 4: SIMULATED MOBILE VIEWPORT (390x844 DPR 2) QA & PERF
            # ==================================================================
            m_ctx = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
            )
            mpage = m_ctx.new_page()
            mpage.on("console", lambda m: report["errors"].append(f"MOB_CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)
            mpage.on("pageerror", lambda e: report["errors"].append(f"MOB_PAGEERROR: {e}"))
            mpage.goto(url, wait_until="networkidle")
            mpage.wait_for_function("() => window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=15000)
            time.sleep(0.45)
            mpage.screenshot(path=str(SHOTS / "08_mobile_title_v2.png"))
            mpage.click('[data-act="nav"][data-val="roster"]')
            time.sleep(0.4)
            mpage.screenshot(path=str(SHOTS / "08b_mobile_roster_v2.png"))
            mpage.click('[data-act="nav"][data-val="campaign"]')
            time.sleep(0.25)
            mpage.locator('.mobile-quick-fight').click()
            time.sleep(0.85)
            mpage.screenshot(path=str(SHOTS / "09_mobile_battle_polished.png"))
            mob_perf = mpage.evaluate("() => window.__MYTHBORNE__.getPerfSnapshot()")
            report["telemetry"]["mobile_simulated_390x844"] = mob_perf
            print("[11] Mobile Simulated Perf:", mob_perf)
            m_ctx.close()
            browser.close()

            # Convert recorded raw WebM to crisp compact MP4 with ffmpeg!
            if video_path and Path(video_path).exists():
                mp4_out = OUT / "playtest_recording.mp4"
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-i",
                        str(video_path),
                        "-c:v",
                        "libx264",
                        "-pix_fmt",
                        "yuv420p",
                        "-crf",
                        "24",
                        "-movflags",
                        "+faststart",
                        str(mp4_out),
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    check=False,
                )
                if mp4_out.exists():
                    report["playtest_video"] = str(mp4_out)
                    print(f"[VIDEO] Saved continuous playtest recording: {mp4_out} ({mp4_out.stat().st_size // 1024} KB)")
    finally:
        httpd.shutdown()

    with open(OUT / "qa_report.json", "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(f"[DONE] Errors={len(report['errors'])}, FailedReqs={len(report['failed_requests'])}, Checks={report['checks']}")


if __name__ == "__main__":
    run_acceptance()
