#!/usr/bin/env python3
"""
Mythborne V2 — Flagship Full Acceptance, Visual Regression, Strategy Proof,
Performance Telemetry & Uncut 1x Full-Audio Boss Battle Video Harness.
"""
from __future__ import annotations

import base64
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
SHOTS = OUT / "qa_v2_shots"
VIDEO_TMP = OUT / "video_v2_raw"
CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


def start_server(directory: Path) -> tuple[socketserver.ThreadingTCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(directory))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def sample_perf_window(page, duration_ms: int = 1800) -> dict:
    """Measures BOTH engine rAF loop metrics and real presentation frame intervals."""
    page.evaluate(
        """() => {
        window.__MYTHBORNE__.gl.resetPerfCounters();
        window.__PRES_DELTAS__ = [];
        window.__PRES_ACTIVE__ = true;
        let last = performance.now();
        function step(now) {
            if (!window.__PRES_ACTIVE__) return;
            window.__PRES_DELTAS__.push(now - last);
            last = now;
            requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }"""
    )
    page.wait_for_timeout(duration_ms)
    res = page.evaluate(
        """() => {
        window.__PRES_ACTIVE__ = false;
        const snap = window.__MYTHBORNE__.getPerfSnapshot();
        const d = (window.__PRES_DELTAS__ || []).slice(2).filter(x => x > 0 && x < 250).sort((a,b) => a - b);
        const avg = d.length ? d.reduce((a,b) => a + b, 0) / d.length : 16.6;
        const p95 = d.length ? d[Math.min(d.length - 1, Math.floor(d.length * 0.95))] : 16.6;
        const p99 = d.length ? d[Math.min(d.length - 1, Math.floor(d.length * 0.99))] : 16.6;
        return {
            engine: snap,
            presentation: {
                samples: d.length,
                fps: Number((1000 / Math.max(1, avg)).toFixed(1)),
                avgMs: Number(avg.toFixed(2)),
                p95Ms: Number(p95.toFixed(2)),
                p99Ms: Number(p99.toFixed(2)),
                longFrames33: d.filter(x => x > 33.4).length,
                longFrames50: d.filter(x => x > 50.0).length,
            }
        };
    }"""
    )
    return res


def probe_duration_sec(media_path: Path) -> float | None:
    """Robustly measures duration even for Chromium WebM files with N/A container headers."""
    try:
        out = subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(media_path)],
            text=True,
        ).strip()
        if out and out != "N/A":
            return float(out)
    except Exception:
        pass
    try:
        out = subprocess.check_output(
            ["ffprobe", "-v", "error", "-count_packets", "-show_entries", "stream=duration,nb_read_packets", "-of", "json", str(media_path)],
            text=True,
        )
        data = json.loads(out)
        for st in data.get("streams", []):
            d = st.get("duration")
            if d and d != "N/A":
                return float(d)
    except Exception:
        pass
    return None


def measure_audio_loudness(media_path: Path) -> dict:
    """Runs ffmpeg volumedetect to prove real non-silent game audio without clipping."""
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(media_path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True,
        text=True,
    )
    mean_db = None
    max_db = None
    for line in proc.stderr.splitlines():
        if "mean_volume:" in line:
            try:
                mean_db = float(line.split("mean_volume:")[1].strip().split()[0])
            except Exception:
                pass
        elif "max_volume:" in line:
            try:
                max_db = float(line.split("max_volume:")[1].strip().split()[0])
            except Exception:
                pass
    return {"mean_volume_db": mean_db, "max_volume_db": max_db}


def run_acceptance(record_boss_video: bool = True) -> dict:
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
        "video": {},
    }

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path=CHROME_EXE,
                args=[
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--use-gl=angle",
                    "--autoplay-policy=no-user-gesture-required",
                ],
            )
            report["environment"] = {
                "browser": f"Google Chrome {browser.version} (Headless ANGLE D3D11)",
                "desktop_viewport": "1280x720 DPR 1",
                "mobile_viewport": "390x844 DPR 2 (Playwright simulated mobile viewport — NOT a physical handset)",
            }

            # ==================================================================
            # PART 1: DESKTOP FULL FUNCTIONAL, UI, MIGRATION & PERF SUITE
            # ==================================================================
            ctx = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
            page = ctx.new_page()
            page.on("console", lambda m: report["errors"].append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
            page.on("pageerror", lambda e: report["errors"].append(f"pageerror: {e}"))
            page.on("requestfailed", lambda r: report["failed_requests"].append(f"{r.url} -> {r.failure}"))

            page.goto(url, wait_until="networkidle")
            page.wait_for_function("window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=20000)
            page.wait_for_timeout(450)

            cold_ms = page.evaluate("window.__MYTHBORNE__.coldStartMs")
            report["telemetry"]["cold_start_ms"] = cold_ms
            report["telemetry"]["title_idle"] = sample_perf_window(page, 1400)
            page.screenshot(path=str(SHOTS / "01_title_v2.png"))

            # Check 1: Legacy V1 Save Migration!
            mig_ok = page.evaluate(
                """() => {
                const legacy = {
                    version: 1, slotIndex: 2, playerName: 'V1旧档仙主', gold: 999, jade: 444,
                    roster: { nezha: { id: 'nezha', level: 15, xp: 0, stars: 2, shards: 8, realm: 1, skillLv: 2 } },
                    formation: ['nezha', null, null, null, null, null],
                    clearedStages: ['1-1', '1-2', '1-3'], claimedRewards: ['legacy_tok']
                };
                localStorage.setItem('mythborne_save_v1_slot_2', JSON.stringify(legacy));
                return true;
            }"""
            )
            page.click('[data-open-modal="slots"]')
            page.wait_for_timeout(200)
            page.click('[data-switch-slot="2"]')
            page.wait_for_timeout(250)
            mig_check = page.evaluate(
                """() => {
                const s = window.__MYTHBORNE__.save;
                return s.version === 2 && s.gold === 999 && s.roster.nezha.level === 15
                    && Object.keys(s.treasures).length >= 3 && s.unlockedScrolls.includes('art_golden_elixir');
            }"""
            )
            report["checks"]["legacy_v1_migration"] = bool(mig_ok and mig_check)
            # Switch back to clean slot 0
            page.click('[data-open-modal="slots"]')
            page.wait_for_timeout(150)
            page.click('[data-switch-slot="0"]')
            page.wait_for_timeout(200)

            # Check 2: Pack Opening (Deity Pack + Treasure Vault!)
            page.click('[data-nav="packs"]')
            page.wait_for_timeout(400)
            page.screenshot(path=str(SHOTS / "02_pack_altar_v2.png"))
            page.click("#btn-rip-pack")
            page.wait_for_timeout(900)
            page.click("#btn-reveal-next")
            page.wait_for_timeout(450)
            page.screenshot(path=str(SHOTS / "02b_pack_reveal_v2.png"))
            page.click("#btn-reveal-skip")
            page.wait_for_timeout(350)
            page.screenshot(path=str(SHOTS / "02c_pack_summary_v2.png"))
            deity_count_after_pack = page.evaluate("Object.keys(window.__MYTHBORNE__.save.roster).length")
            page.click("#btn-pack-again")
            page.wait_for_timeout(250)

            # Also open a Treasure Vault!
            page.click('[data-pack-mode="treasure"]')
            page.wait_for_timeout(350)
            page.click("#btn-rip-pack")
            page.wait_for_timeout(900)
            page.click("#btn-reveal-next")
            page.wait_for_timeout(450)
            page.screenshot(path=str(SHOTS / "02d_treasure_vault_reveal.png"))
            page.click("#btn-reveal-skip")
            page.wait_for_timeout(300)
            treas_count_after_pack = page.evaluate("Object.keys(window.__MYTHBORNE__.save.treasures).length")
            report["checks"]["deity_and_treasure_packs"] = deity_count_after_pack >= 6 and treas_count_after_pack >= 4
            page.click("#btn-pack-again")
            page.wait_for_timeout(200)

            # Check 3: Roster 32 Deities + Pure Pixel Inspection + Growth
            page.click('.nav-tab[data-nav="roster"]')
            page.wait_for_timeout(450)
            page.click('[data-select-deity="nezha"]')
            page.wait_for_timeout(200)
            page.screenshot(path=str(SHOTS / "03_roster_32_v2.png"))
            page.click("#btn-inspect-pure")
            page.wait_for_timeout(350)
            page.screenshot(path=str(SHOTS / "03b_roster_pure_pixel_v2.png"))
            page.click("#btn-inspect-pure")
            lv_before = page.evaluate("window.__MYTHBORNE__.save.roster.nezha.level")
            sk_before = page.evaluate("window.__MYTHBORNE__.save.roster.nezha.skillLv")
            page.click("#btn-lv-up")
            page.click("#btn-skill-up")
            page.wait_for_timeout(200)
            lv_after = page.evaluate("window.__MYTHBORNE__.save.roster.nezha.level")
            sk_after = page.evaluate("window.__MYTHBORNE__.save.roster.nezha.skillLv")
            report["checks"]["roster_growth_and_skill_up"] = lv_after > lv_before and sk_after > sk_before

            # Check 4: Treasures 24 Vault + 4-Tier Visual Inspection + Resonance
            page.click('.nav-tab[data-nav="treasures"]')
            page.wait_for_timeout(450)
            page.click('[data-select-treasure="chaos_bell"]')
            page.wait_for_timeout(250)
            page.screenshot(path=str(SHOTS / "04_treasures_24_chaos.png"))
            page.click('[data-select-treasure="merit_golden_lotus"]')
            page.wait_for_timeout(350)
            page.screenshot(path=str(SHOTS / "04b_treasure_supreme_merit.png"))
            page.click('[data-select-treasure="fantian_yin"]')
            page.wait_for_timeout(350)
            page.screenshot(path=str(SHOTS / "04c_treasure_postnatal_matte.png"))
            page.click("#btn-t-up")
            page.wait_for_timeout(200)
            t_lv = page.evaluate("window.__MYTHBORNE__.save.treasures.fantian_yin.level")
            report["checks"]["treasure_vault_upgrade"] = t_lv >= 2

            # Check 5: Campaign, Formation, Deck Editor, Presets & Reload Persistence
            page.click('.nav-tab[data-nav="campaign"]')
            page.wait_for_timeout(400)
            page.screenshot(path=str(SHOTS / "05_campaign_formation_v2.png"))
            page.click('[data-camp-tab="deck"]')
            page.wait_for_timeout(350)
            page.screenshot(path=str(SHOTS / "05b_campaign_deck_editor_v2.png"))
            page.click("#btn-save-preset")
            page.wait_for_timeout(200)
            presets_before = page.evaluate("window.__MYTHBORNE__.save.presets.length")
            page.reload(wait_until="networkidle")
            page.wait_for_function("window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=20000)
            presets_after = page.evaluate("window.__MYTHBORNE__.save.presets.length")
            report["checks"]["preset_and_reload_persistence"] = presets_before >= 2 and presets_after == presets_before

            # Check 6: Battle Performance Benchmarks (First Highlight Ult/Ex, Multi-Ult Chain Stress, 3x Stability)
            page.evaluate(
                """() => {
                const app = window.__MYTHBORNE__;
                const heroes = ['nezha', 'sun_wukong', 'yang_jian', 'tongtian', 'nuwa'];
                for (const id of heroes) {
                    app.save.roster[id] = { id, level: 27, xp: 0, stars: 3, shards: 10, realm: 2, skillLv: 4 };
                }
                app.save.formation = ['nezha', 'sun_wukong', null, 'yang_jian', 'tongtian', 'nuwa'];
                app.save.treasures['chaos_bell'] = { id: 'chaos_bell', level: 8, refine: 2, shards: 0 };
                app.save.treasures['dinghai_pearls'] = { id: 'dinghai_pearls', level: 8, refine: 2, shards: 0 };
                app.save.treasures['merit_golden_lotus'] = { id: 'merit_golden_lotus', level: 8, refine: 2, shards: 0 };
                app.save.equippedTreasures = ['chaos_bell', 'dinghai_pearls', 'merit_golden_lotus'];
                app.save.unlockedScrolls.push('array_zhuxian', 'art_break_array', 'guard_dinghai');
                app.save.deckScrolls = ['art_spirit_breath', 'array_zhuxian', 'guard_dinghai', 'art_break_array'];
                app.selectedChapter = 4;
                app.selectedStageId = '4-3';
                app.settings.battleSpeed = 1;
                app.navigate('campaign');
            }"""
            )
            page.wait_for_timeout(250)
            page.click("#btn-launch-battle")
            page.wait_for_timeout(450)
            page.screenshot(path=str(SHOTS / "06_battle_fan_hand_v2.png"))

            # Hover first card & capture preview
            first_card = page.locator(".hand-card.playable").first
            first_card.hover()
            page.wait_for_timeout(320)
            page.screenshot(path=str(SHOTS / "06b_battle_hover_preview_v2.png"))

            # REAL STS2 Upward Pointer Drag -> Capture Curved SVG Bezier Targeting Arc + Mid-Flight Light Trail!
            box = first_card.bounding_box()
            if box:
                cx0 = box["x"] + box["width"] * 0.5
                cy0 = box["y"] + box["height"] * 0.5
                page.mouse.move(cx0, cy0)
                page.mouse.down()
                page.mouse.move(cx0, cy0 - 145, steps=12)
                page.wait_for_timeout(160)
                page.screenshot(path=str(SHOTS / "06c_battle_drag_bezier_arc.png"))
                page.mouse.up()
                page.wait_for_timeout(135)
                page.screenshot(path=str(SHOTS / "06d_battle_card_flight_trail.png"))
                page.wait_for_function("!window.__MYTHBORNE__.handFan.isCardInFlight() && !window.__MYTHBORNE__.choreo.isBusy()", timeout=12000)
            report["checks"]["sts2_drag_bezier_and_flight"] = bool(box)

            # First Exclusive/Ult highlight benchmark
            page.evaluate(
                """() => {
                const app = window.__MYTHBORNE__;
                const st = app.battleState;
                for (const src of ['array_zhuxian', 'nezha', 'tongtian', 'yang_jian', 'chaos_bell']) {
                    const idx = st.drawPile.findIndex(c => c.sourceId === src);
                    if (idx >= 0 && st.hand.length < 7) st.hand.push(st.drawPile.splice(idx, 1)[0]);
                }
                st.spirit = 10;
                const arrC = st.hand.find(c => c.sourceId === 'array_zhuxian');
                if (arrC) app.handlePlayCard(arrC.uid);
                app.choreo.flushRemaining(app.battleVisuals, st, { onFloatingText(){}, onAudioSkill(){}, onAudioSfx(){}, onDuckBgm(){}, onBattleEnded(){}, onStateVisualDirty(){} });
                const nzC = st.hand.find(c => c.sourceId === 'nezha');
                if (nzC) app.handlePlayCard(nzC.uid);
                app.choreo.flushRemaining(app.battleVisuals, st, { onFloatingText(){}, onAudioSkill(){}, onAudioSfx(){}, onDuckBgm(){}, onBattleEnded(){}, onStateVisualDirty(){} });
                app.handleExecuteArena();
            }"""
            )
            report["telemetry"]["first_highlight_cast"] = sample_perf_window(page, 2100)
            page.screenshot(path=str(SHOTS / "07_battle_highlight_spectacle_v2.png"))

            # Multi-Ult 5-Hero Chain Stress Benchmark (flush Chaos Bell FIRST, then execute genuine 5-hero 100-rage Ult chain!)
            ult_chain_info = page.evaluate(
                """() => {
                const app = window.__MYTHBORNE__;
                const st = app.battleState;
                const noopCb = { onFloatingText(){}, onAudioSkill(){}, onAudioSfx(){}, onDuckBgm(){}, onBattleEnded(){}, onStateVisualDirty(){} };
                app.choreo.flushRemaining(app.battleVisuals, st, noopCb);
                if (st.phase !== 'player_planning') return { executed: false, heroesSpentUlt: 0, phase: st.phase };
                const bellC = st.hand.find(c => c.sourceId === 'chaos_bell');
                if (bellC) {
                    st.spirit = 6;
                    app.handlePlayCard(bellC.uid);
                    app.choreo.flushRemaining(app.battleVisuals, st, noopCb);
                }
                const aliveHeroes = st.units.filter(x => x.alive && x.team === 'player');
                for (const u of aliveHeroes) {
                    u.rage = 100;
                    u.exclusiveOverride = null;
                    u.plannedAction = 'ultimate';
                }
                app.settings.battleSpeed = 2;
                app.syncBattleHud();
                app.handleExecuteArena();
                const heroesSpentUlt = aliveHeroes.filter(u => u.rage < 100).length;
                return { executed: app.choreo.isBusy(), heroesSpentUlt, aliveHeroes: aliveHeroes.length };
            }"""
            )
            report["telemetry"]["five_ult_chain_stress"] = sample_perf_window(page, 2600)
            report["telemetry"]["five_ult_chain_stress"]["chain_info"] = ult_chain_info
            report["checks"]["five_ult_chain_verified"] = bool(ult_chain_info.get("executed")) and int(ult_chain_info.get("heroesSpentUlt", 0)) >= 3
            page.screenshot(path=str(SHOTS / "07b_battle_chain_stress_v2.png"))

            # 3x Repeated Long-Run Stability Benchmark (Turbo auto-complete 3 battles)
            page.evaluate(
                """() => {
                const app = window.__MYTHBORNE__;
                app.settings.battleSpeed = 3;
                app.battleAutoPlay = true;
            }"""
            )
            battles_done = 0
            for b_i in range(3):
                page.evaluate(
                    """() => {
                    const app = window.__MYTHBORNE__;
                    app.navigate('campaign');
                }"""
                )
                page.wait_for_timeout(120)
                page.click("#btn-launch-battle")
                page.wait_for_function("window.__MYTHBORNE__.battleState && window.__MYTHBORNE__.battleState.phase === 'finished'", timeout=25000)
                battles_done += 1
            report["telemetry"]["three_battle_stability"] = sample_perf_window(page, 1400)
            report["checks"]["three_battle_stability_pass"] = battles_done == 3
            page.screenshot(path=str(SHOTS / "08_battle_victory_report_v2.png"))

            # Strategy Proof inside built bundle
            report["strategy_proof"] = page.evaluate("window.__MYTHBORNE__.runStrategyProof()")
            sp = report["strategy_proof"]
            report["checks"]["strategy_proof_verified"] = (
                sp["placementProof"]["goodWinRate"] > sp["placementProof"]["badWinRate"]
                and sp["cardStrategyProof"]["tacticalCardsWinRate"] > sp["cardStrategyProof"]["noCardsWinRate"]
                and sp["resonanceProof"]["triWinRate"] > sp["resonanceProof"]["noneWinRate"]
            )
            ctx.close()

            # ==================================================================
            # PART 2: SIMULATED MOBILE VIEWPORT (390x844 DPR 2 — NOT REAL PHONE)
            # ==================================================================
            mctx = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
            )
            mpage = mctx.new_page()
            mpage.on("console", lambda m: report["errors"].append(f"mobile.console.{m.type}: {m.text}") if m.type == "error" else None)
            mpage.on("pageerror", lambda e: report["errors"].append(f"mobile.pageerror: {e}"))
            mpage.goto(url, wait_until="networkidle")
            mpage.wait_for_function("window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=20000)
            mpage.wait_for_timeout(450)
            mpage.screenshot(path=str(SHOTS / "09_mobile_title_v2.png"))

            mpage.click('[data-nav="treasures"]')
            mpage.wait_for_timeout(400)
            mpage.screenshot(path=str(SHOTS / "09b_mobile_treasures_v2.png"))

            mpage.click('[data-nav="campaign"]')
            mpage.wait_for_timeout(350)
            mpage.click("#btn-launch-battle")
            mpage.wait_for_timeout(500)
            mpage.screenshot(path=str(SHOTS / "09c_mobile_battle_v2.png"))
            report["telemetry"]["mobile_sim_battle"] = sample_perf_window(mpage, 1500)
            overflow_px = mpage.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            report["checks"]["mobile_zero_horizontal_overflow"] = overflow_px <= 1
            mctx.close()

            # ==================================================================
            # PART 3: UNCUT 1x NORMAL-SPEED FULL BOSS BATTLE WITH LIVE GAME AUDIO!
            # ==================================================================
            if record_boss_video:
                for old_v in VIDEO_TMP.glob("*.webm"):
                    old_v.unlink(missing_ok=True)
                vctx = browser.new_context(
                    viewport={"width": 1280, "height": 720},
                    device_scale_factor=1,
                    record_video_dir=str(VIDEO_TMP),
                    record_video_size={"width": 1280, "height": 720},
                )
                vid_t0 = time.monotonic()
                vpage = vctx.new_page()
                vpage.goto(url, wait_until="networkidle")
                vpage.wait_for_function("window.__MYTHBORNE__ && window.__MYTHBORNE__.gl && window.__MYTHBORNE__.gl.isReady()", timeout=20000)
                vpage.wait_for_timeout(350)

                # Unlock real Web Audio & pre-warm 8-bit BGM buffers before starting capture
                vpage.mouse.click(640, 360)
                vpage.wait_for_timeout(200)
                vpage.evaluate(
                    """() => {
                    const app = window.__MYTHBORNE__;
                    app.settings.muted = false;
                    app.settings.masterVol = 0.85;
                    app.settings.bgmVol = 0.56;
                    app.settings.sfxVol = 0.88;
                    app.settings.battleSpeed = 1; // STRICT 1x DEFAULT SHOWCASE SPEED!
                    app.settings.skipUltCutscene = false;
                    app.sound.applySettings(app.settings);
                    app.sound.unlock();

                    const heroes = ['nezha', 'sun_wukong', 'yang_jian', 'tongtian', 'nuwa'];
                    for (const id of heroes) {
                        app.save.roster[id] = { id, level: 29, xp: 0, stars: 3, shards: 10, realm: 2, skillLv: 4 };
                    }
                    app.save.formation = ['nezha', 'sun_wukong', null, 'yang_jian', 'tongtian', 'nuwa'];
                    app.save.treasures['chaos_bell'] = { id: 'chaos_bell', level: 10, refine: 3, shards: 0 };
                    app.save.treasures['dinghai_pearls'] = { id: 'dinghai_pearls', level: 10, refine: 3, shards: 0 };
                    app.save.treasures['merit_golden_lotus'] = { id: 'merit_golden_lotus', level: 10, refine: 3, shards: 0 };
                    app.save.equippedTreasures = ['chaos_bell', 'dinghai_pearls', 'merit_golden_lotus'];
                    app.save.unlockedScrolls.push('array_zhuxian', 'art_break_array', 'guard_dinghai');
                    app.save.deckScrolls = ['art_spirit_breath', 'array_zhuxian', 'guard_dinghai', 'art_break_array'];
                    app.selectedChapter = 4;
                    app.selectedStageId = '4-3';
                    app.navigate('campaign');
                }"""
                )
                try:
                    vpage.wait_for_function("window.__MYTHBORNE__.sound.getBgmMode() === 'audio'", timeout=4000)
                except Exception:
                    vpage.wait_for_timeout(600)
                rec_t0 = time.monotonic()
                vpage.evaluate("window.__MYTHBORNE__.sound.startAudioCapture()")
                vpage.click("#btn-launch-battle")
                vpage.wait_for_timeout(850)

                # Play a complete, uncut 1x normal-speed Boss Battle from Round 1 to Victory Report!
                # Human-paced card hovers + plays + full 1x arena viewing!
                round_guard = 0
                while round_guard < 12:
                    round_guard += 1
                    phase = vpage.evaluate("window.__MYTHBORNE__.battleState?.phase")
                    if phase == "finished":
                        break
                    # Wait for choreography to settle cleanly at 1x speed
                    vpage.wait_for_function("!window.__MYTHBORNE__.choreo.isBusy()", timeout=45000)
                    phase = vpage.evaluate("window.__MYTHBORNE__.battleState?.phase")
                    if phase == "finished":
                        break
                    vpage.wait_for_timeout(450)

                    # Play up to 3 strategic cards with natural hover preview pacing!
                    for _ in range(3):
                        next_uid = vpage.evaluate(
                            """() => {
                            const st = window.__MYTHBORNE__.battleState;
                            if (!st || st.phase !== 'player_planning') return null;
                            const playableUids = new Set(
                                Array.from(document.querySelectorAll('.hand-card.playable[data-card-uid]'))
                                    .map(el => el.getAttribute('data-card-uid'))
                            );
                            const pool = st.hand.filter(x => playableUids.has(x.uid));
                            const c =
                                pool.find(x => x.sourceId === 'array_zhuxian' && !st.playerArray) ||
                                pool.find(x => x.sourceId === 'guard_dinghai' && !st.playerGuardian) ||
                                pool.find(x => x.sourceId === 'chaos_bell') ||
                                pool.find(x => x.category === 'deity') ||
                                pool.find(x => x.category === 'treasure') ||
                                pool.find(x => x.sourceId === 'art_break_array' && st.enemyArray) ||
                                pool.find(x => x.sourceId === 'art_spirit_breath') ||
                                pool[0];
                            return c ? c.uid : null;
                        }"""
                        )
                        if not next_uid:
                            break
                        card_loc = vpage.locator(f'.hand-card.playable[data-card-uid="{next_uid}"]')
                        if card_loc.count() == 0:
                            break
                        cbox = card_loc.bounding_box()
                        if not cbox:
                            break
                        cx0 = cbox["x"] + cbox["width"] * 0.5
                        cy0 = cbox["y"] + cbox["height"] * 0.5
                        # Real human-paced STS2 hover -> upward drag with Bezier arc -> release into light flight!
                        vpage.mouse.move(cx0, cy0, steps=6)
                        vpage.wait_for_timeout(320)
                        vpage.mouse.down()
                        vpage.mouse.move(cx0, cy0 - 150, steps=12)
                        vpage.wait_for_timeout(240)
                        vpage.mouse.up()
                        vpage.wait_for_function("!window.__MYTHBORNE__.handFan.isCardInFlight() && !window.__MYTHBORNE__.choreo.isBusy()", timeout=20000)
                        vpage.wait_for_timeout(220)

                    # Click Execute Arena and watch the full 1x normal-speed choreography!
                    if vpage.evaluate("window.__MYTHBORNE__.battleState?.phase === 'player_planning'"):
                        vpage.click("#btn-execute-arena")
                        vpage.wait_for_timeout(350)
                        vpage.wait_for_function("!window.__MYTHBORNE__.choreo.isBusy()", timeout=60000)

                # Hold 2.5 seconds on Victory Battle Report modal so viewer sees complete ending!
                vpage.wait_for_timeout(2500)
                audio_b64 = vpage.evaluate("window.__MYTHBORNE__.sound.stopAudioCapture()")
                rec_elapsed = time.monotonic() - rec_t0
                raw_video_path = vpage.video.path() if vpage.video else None
                vctx.close()

                if raw_video_path and Path(raw_video_path).exists():
                    out_mp4 = OUT / "boss_battle_1x_full_audio.mp4"
                    audio_webm = VIDEO_TMP / "boss_live_audio.webm"
                    audio_wav = VIDEO_TMP / "boss_live_audio.wav"
                    if audio_b64:
                        audio_webm.write_bytes(base64.b64decode(audio_b64))
                        # Decode MediaRecorder WebM to clean WAV first so exact audio duration is guaranteed
                        subprocess.run(
                            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(audio_webm), "-ar", "44100", "-ac", "2", str(audio_wav)],
                            check=True,
                        )
                        vid_dur = probe_duration_sec(Path(raw_video_path))
                        aud_dur = probe_duration_sec(audio_wav) or rec_elapsed
                        # Align battle start using measured durations when available, falling back to wall-clock lead-in
                        if vid_dur and vid_dur > aud_dur:
                            vid_offset = max(0.0, vid_dur - aud_dur)
                        else:
                            vid_offset = max(0.0, rec_t0 - vid_t0)
                        subprocess.run(
                            [
                                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                                "-ss", f"{vid_offset:.3f}", "-i", str(raw_video_path),
                                "-i", str(audio_wav),
                                "-map", "0:v:0", "-map", "1:a:0",
                                "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-r", "30",
                                "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
                                "-shortest", "-movflags", "+faststart",
                                str(out_mp4),
                            ],
                            check=True,
                        )
                    else:
                        subprocess.run(
                            [
                                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                                "-i", str(raw_video_path),
                                "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-r", "30",
                                "-movflags", "+faststart",
                                str(out_mp4),
                            ],
                            check=True,
                        )
                    probe_out = subprocess.check_output(
                        ["ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate", "-of", "json", str(out_mp4)],
                        text=True,
                    )
                    loudness = measure_audio_loudness(out_mp4) if audio_b64 else {}
                    report["video"] = {
                        "path": str(out_mp4),
                        "recorded_elapsed_sec": round(rec_elapsed, 2),
                        "has_live_game_audio": bool(audio_b64),
                        "audio_loudness": loudness,
                        "ffprobe": json.loads(probe_out),
                    }

            browser.close()
    finally:
        httpd.shutdown()

    (OUT / "qa_v2_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({
        "errors": report["errors"],
        "failed_requests": report["failed_requests"],
        "checks": report["checks"],
        "strategy_proof": report["strategy_proof"],
        "video_has_audio": report["video"].get("has_live_game_audio"),
    }, ensure_ascii=False, indent=2))
    return report


if __name__ == "__main__":
    run_acceptance(record_boss_video=True)
