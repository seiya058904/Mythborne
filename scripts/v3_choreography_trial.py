"""Record a continuous, in-client Wukong trial and its victory ceremony.

The input profile is an eligible (not ascended) local QA fixture. This is
not a new-player playthrough. Uses v3_film's isolated browser, public asset
checks, capture and media analysis. No edits to the simulation or its clock.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlparse

from v3_film import CODECS, OUTPUT, ROOT, analyze, local_web, sync_playwright, verify_web

HERO = "sun_wukong"
STAGE = "trial-" + HERO
KEY = "mythborne_save_v1_slot_0"


def write(path, data):
    with path.open("x", encoding="utf-8") as handle:
        json.dump(data, handle, ensure_ascii=False, indent=2 if path.name != "timeline.json" else None)


def setup(page, origin, save, seed):
    # A reload must read the live persisted award. Never overwrite a slot
    # when the tab already contains a save.
    page.add_init_script(
        f"if(location.origin==={json.dumps(origin)} && localStorage.getItem('{KEY}')===null) "
        f"localStorage.setItem('{KEY}',{json.dumps(json.dumps(save))});"
    )
    page.goto(origin, wait_until="domcontentloaded")
    page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open")
    init = (ROOT / "scripts/v3_film_capture.js").read_text(encoding="utf-8")
    info = page.evaluate(init, dict(seed=seed, stage=STAGE, width=1920, height=1080, fps=60,
                                    bitrate=25_000_000, codec=CODECS["vp9"], probe=True))
    if not info["supported"] or info["saveVersion"] != save["version"]:
        raise RuntimeError(f"Unsupported build or codec: {info}")
    page.keyboard.press("Shift")  # unlock Web Audio, without entering a different screen
    page.wait_for_function(
        "window.__MYTHBORNE__.sound.getBgmMode()==='fallback' && window.__MYTHBORNE__.sound.buffers.size===24"
    )
    page.evaluate("() => document.fonts.ready.then(()=>true)")
    profile = page.evaluate("window.__MYTHBORNE__.save")
    if (profile["formation"] != save["formation"] or HERO not in profile["formation"] or
            profile["roster"][HERO].get("awakened") or profile["slotIndex"] != 0):
        raise RuntimeError("Expected the deployed, initial Wukong in slot 0")
    return profile


def mark(page, name):
    page.evaluate("name=>film.mark(name)", name)
    print("Observed", name, flush=True)


def tap(page, selector, name, duration):
    el = page.locator(selector)
    el.wait_for(state="visible")
    el.hover()
    page.wait_for_timeout(175)
    el.click()
    page.mouse.move(6, 6, steps=4)
    mark(page, name)
    page.wait_for_timeout(duration)


def prime_roster(page, initial):
    """An optional preflight cold visit. Never prime a fight or an award."""
    readings = page.evaluate("""() => {
      window.coldRoster = [];
      const sample = t => {
        window.coldRoster.push(t);
        window.rosterRaf = requestAnimationFrame(sample);
      };
      window.rosterRaf = requestAnimationFrame(sample);
      return performance.now();
    }""")
    tap(page, "[data-nav=roster]:visible", "cold-roster", 1550)
    points = page.evaluate("""() => {
      cancelAnimationFrame(window.rosterRaf);
      return window.coldRoster;
    }""")
    delta = [round(b-a, 2) for a, b in zip(points, points[1:])]
    tap(page, ".wordmark[data-nav=title]", "cold-return", 1030)
    if page.evaluate("window.__MYTHBORNE__.save") != initial:
        raise RuntimeError("Opening the roster changed the preflight profile")
    return dict(start=readings, points=points, maxMs=max(delta), long=[ms for ms in delta if ms > 50])


def choose(page):
    page.wait_for_timeout(1130)
    tap(page, "[data-nav=roster]:visible", "roster", 990)
    tap(page, f"[data-candidate={HERO}]", "wukong", 1250)
    tap(page, ".book-tabs [data-book-tab=grow]", "training", 1280)
    tap(page, f".invest[data-destiny={HERO}]", "plan", 1690)
    gate = page.evaluate("""() => {
      const {gate, gain, stage, id, mode} = window.__MYTHBORNE__.rite;
      return {gate, gain, stage:stage.id, id, mode,
        title:document.querySelector('.destiny-record h1').innerText,
        display:document.querySelector('.destiny-count').innerText,
        details:document.querySelector('.destiny-stats').innerText};
    }""")
    print("Trial", gate, flush=True)
    if gate["gate"]["state"] != "ready" or gate["stage"] != STAGE or gate["mode"] != "preview":
        raise RuntimeError("Profile is not eligible for this trial")
    for form in ["old", "new"]:
        if page.locator(f"[data-form={form}]").get_attribute("aria-pressed") != "true":
            tap(page, f"[data-form={form}]", f"plan-{form}", 1340)
    return gate


def fight(page, seed):
    tap(page, "[data-rite-act=next]", "trial", 220)
    page.wait_for_function("!!window.__MYTHBORNE__.battleResult", timeout=490000)
    mark(page, "end-fight")
    result = page.evaluate("""() => {
      const {battleState:s,battleResult:r,rite,save,gl} = window.__MYTHBORNE__;
      return {battle:{stage:s.stageId,seed:s.seed,round:s.round,winner:s.winner,cards:s.totalCardsPlayed,
        settled:!!r,glError:gl.gl.getError(),battles:save.totalBattles,wins:save.totalWins,
        endHp:s.units.map(u=>[u.uid,u.hp]),rngState:s.rngState},
        mode:rite?.mode,gain:rite?.gain,hero:save.roster.sun_wukong};
    }""")
    print("Victory", result, flush=True)
    battle = result["battle"]
    if (battle["stage"] != STAGE or battle["winner"] != "player" or battle["seed"] != seed or
            result["mode"] != "earned" or not result["hero"].get("awakened")):
        raise RuntimeError("Expected a genuine winning trial and the earned ceremony")
    return result


def ceremony(page, replay=False):
    page.wait_for_function("window.__MYTHBORNE__.rite?.age>=3.4")
    page.wait_for_timeout(1720 if not replay else 820)
    seen = page.evaluate("""() => {
      const {rite}=window.__MYTHBORNE__;
      return {age:rite.age,mode:rite.mode,skipped:rite.jump,
        title:document.querySelector('.glory-title').innerText,
        power:document.querySelector('.heaven-power').innerText};
    }""")
    if seen["skipped"] or seen["mode"] != ("replay" if replay else "earned"):
        raise RuntimeError(f"Unexpected ceremony mode: {seen}")
    tap(page, "[data-rite-act=accept]", "back-preview" if replay else "collected", 1450)
    return seen


def verify_power(gain, award):
    # The odometer exposes one line per digit. Read the settled DOM, not
    # just the values that the engine intended to present.
    digits = re.sub(r"[\s,，]", "", award["power"])
    for prefix in ("Power", "Team"):
        before, after = gain["old" + prefix], gain["new" + prefix]
        if after <= before or f"{after}+{after - before}" not in digits:
            raise RuntimeError(f"Unreadable or incorrect {prefix} in {award}")


def chapters(summary):
    """Anchor navigation to observed events, never to predicted turn timing."""
    steps = {label: ms for ms, label in summary["milestones"]}
    moves = [(ms, kind) for ms, who, kind, _ in summary["actions"] if who == HERO]
    points = [(steps["plan"] + 200, "应劫条件与战力"),
              (steps["launch"] - 140, "踏碎凌霄 · 应劫开战")]
    for kind, title in [("exclusive", "大闹天宫 · 身外化身"), ("ultimate", "法天象地 · 擎天一棒")]:
        first = next((ms for ms, move in moves if move == kind), None)
        if first is not None:
            points.append((first - 160, title))
    last = next((ms for ms, kind in reversed(moves) if kind == "ultimate"), None)
    if last is not None and last > max(t for t, _ in points) + 5000:
        final = [hit for hit in summary["contacts"] if hit[0] >= last and hit[1] == HERO]
        if len(final) == 3 and all(hit[2] == "ultimate" and hit[5] for hit in final):
            points.append((last - 160, "大圣三棒连暴"))
    if summary["contacts"]:
        points.append((summary["contacts"][-1][0] - 720, "最后一击"))
    points.extend([(steps["end-fight"] - 140, "证道 · 斗战胜佛"),
                   (steps["ascended"] - 140, "形态对照与重温")])
    return [[round(t / 1000, 2), title] for t, title in sorted(points)]


def revisit(page):
    tap(page, f".destiny-link[data-destiny={HERO}]", "ascended", 1120)
    if not page.locator(".achieved").is_visible():
        raise RuntimeError("Wukong does not show the completed trial")
    for form in ["old", "new"]:
        if page.locator(f"[data-form={form}]").get_attribute("aria-pressed") != "true":
            tap(page, f"[data-form={form}]", f"earned-{form}", 1190)
    tap(page, "[data-rite-act=next]", "replay", 240)
    seen = ceremony(page, True)
    tap(page, "[data-rite-act=back]", "return-roster", 1810)
    return seen


def record(opts):
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", opts.take):
        raise ValueError("Use a fresh short take identifier")
    if not 0 < opts.seed < 2**31:
        raise ValueError("Expected a positive signed 32-bit seed")
    source = opts.fixture.resolve(strict=True)
    web = opts.web.resolve(strict=True)
    fingerprint = verify_web(web)
    if not source.is_relative_to(ROOT / "output/v3") or source.suffix != ".json":
        raise ValueError("Use a dedicated QA fixture in output/v3")
    raw = source.read_bytes()
    fixture = json.loads(raw.decode("utf-8-sig"))
    out = OUTPUT / opts.take
    out.mkdir(exist_ok=False, parents=True)
    movie = out / "master.webm"
    errors = []
    with local_web(web) as origin, sync_playwright() as pw:
        args = ["--enable-webgl", "--ignore-gpu-blocklist", "--auto-accept-this-tab-capture"]
        browser = pw.chromium.launch(channel="chrome", headless=True, args=args)
        try:
            context = browser.new_context(viewport={"width": 1920, "height": 1080},
                locale="zh-CN", device_scale_factor=1, service_workers="block", accept_downloads=True)
            context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
            page = context.new_page()
            page.set_default_timeout(14000)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("response", lambda r: errors.append(f"{r.status} {urlparse(r.url).path}") if r.status >= 400 else None)
            page.on("console", lambda m: errors.append(m.text[:400]) if m.type == "error" else None)
            initial = setup(page, origin, fixture, opts.seed)
            if len(context.pages) != 1 or page.url != origin + "/" or errors:
                raise RuntimeError(f"Unexpected browser or console errors: {errors}")
            cold = prime_roster(page, initial) if opts.prime_roster else None
            if cold:
                write(out / "cold-roster.json", cold)
                print("Preflight roster rAF gaps above 50ms", cold["long"], flush=True)
            capture = page.evaluate("() => film.acquire()")
            print("Capture", capture["capture"], flush=True)
            page.wait_for_timeout(3700)
            page.evaluate("() => film.prime()")
            page.evaluate("() => film.start()")
            gate = choose(page)
            win = fight(page, opts.seed)
            if gate["gain"] != win["gain"]:
                raise RuntimeError("Preview and real award differ")
            earned = ceremony(page)
            replay = revisit(page)
            with page.expect_download(timeout=60000) as download:
                log = page.evaluate("() => film.finish()")
            movie_data = download.value
            if movie_data.suggested_filename != movie.name or not movie_data.url.startswith("blob:" + origin + "/"):
                raise RuntimeError("Unexpected recording output")
            movie_data.save_as(movie)
            if movie.stat().st_size != log["bytes"]:
                raise RuntimeError("Incomplete download")
            # Leaving the battle clears app.battleState. Use the snapshot
            # captured at the very end of the actual fight above.
            log.update(browser=browser.version, buildSha256=fingerprint, seed=opts.seed, initial=initial,
                       rosterPrimed=opts.prime_roster,
                       fixtureSha256=hashlib.sha256(raw).hexdigest(), battle=win["battle"], gate=gate,
                       earned=earned, replay=replay)
            write(out / "fixture.json", fixture)
            stored = page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady() && !document.querySelector('#opening')?.open")
            reloaded = page.evaluate("window.__MYTHBORNE__.save")
            log["persisted"] = {"stored": stored["roster"][HERO], "loaded": reloaded["roster"][HERO]}
            log["errors"].extend(errors)
            write(out / "timeline.json", log)
            if (stored["roster"][HERO] != win["hero"] or reloaded["roster"][HERO] != win["hero"] or
                    stored["totalWins"] != initial["totalWins"] + 1 or reloaded["totalWins"] != stored["totalWins"]):
                raise RuntimeError("Trial state changed after replay or reload")
        except Exception:
            print("Page errors", errors, flush=True)
            if "page" in locals():
                page.screenshot(path=out / "review.png")
            raise
        finally:
            browser.close()
    summary = analyze(movie, log)
    summary.update({k: log[k] for k in ("buildSha256", "fixtureSha256", "seed", "gate", "earned", "replay",
                                      "persisted", "rosterPrimed")})
    summary["milestones"] = [[round(m["ms"] - log["recording"]), m["name"]] for m in log["marks"]
                             if log["recording"] <= m["ms"] <= log["end"]]
    write(out / "summary.json", summary)
    verify_power(win["gain"], earned)
    verify_power(win["gain"], replay)
    if log["errors"] or win["battle"]["glError"]:
        raise RuntimeError("Inspect the recorded error log")
    write(out / "chapters.json", chapters(summary))
    print("Verified", opts.take, round(log["duration"] / 1000, 2), "seconds", summary["sound"], flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--web", required=True, type=Path)
    parser.add_argument("--fixture", type=Path, default=ROOT / "output/v3/trial_wukong.json")
    parser.add_argument("--take", required=True)
    parser.add_argument("--seed", type=int, default=2719)
    parser.add_argument("--prime-roster", action="store_true",
                        help="measure a separate first roster visit before recording and verify no save change")
    record(parser.parse_args())
