"""Controlled DOM overlap audit for the 3x one-player endurance case.

Generate a fresh fixture with node_modules/.bin/vite-node scripts/v3_film_ordeal.js.
This playback advances the browser state manually. Counts concern 3x layout
only and do not measure recording performance, real FPS or other team members.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from v3_choreography import ROOT, source_browser

PREPARE = """async fixture => {
  const app = window.__MYTHBORNE__;
  app.loop = () => {};
  // The callback queued by the running page may still be bound to its
  // old function. Drain it before the first sampled turn.
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  app.settings.autoPlayCards = true;
  app.settings.battleSpeed = 3;
  app.settings.reducedMotion = false;
  const { buildEndlessStage } = await import('/src/data/campaign.ts');
  await document.fonts.ready;
  app.startBattle(buildEndlessStage(3), fixture.seed);
  app.battleAutoPlay = true;
  // Keep CSS layout deterministic while advancing the simulation manually.
  const style = document.createElement('style');
  style.textContent = '.bu-statuses,.bu-signs,.battle-unit-ov,.bu-plate{transition:none!important}';
  document.head.append(style);
  window.data = { frame:0, overlaps:[], duplicates:[], status:[], shown:0, rounds:{}, peak:0 };
}"""

RUN = r"""() => {
  const app = window.__MYTHBORNE__, out = window.data;
  const overlap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 &&
                            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
  while (!app.battleResult && out.frame < 7900) {
    out.frame++;
    app.time += 1/60;
    app.updateState(1/60);
    if (out.frame % 4 || app.battleResult) continue;
    const player = app.battleState.units.find(u => u.team === 'player');
    const round = app.battleState.round;
    const boxes = [...document.querySelectorAll('.float-text')]
      .filter(el => el.dataset.target === player.uid && Number(el.style.opacity) > .25)
      .map(el => [el, el.getBoundingClientRect()])
      .filter(([,rect]) => rect.width > 1 && rect.height > 1);
    if (!boxes.length) continue;
    out.shown++;
    out.peak = Math.max(out.peak, boxes.length);
    const plates = [...document.querySelectorAll('.bu-statuses i')]
      .filter(el => Number(getComputedStyle(el.parentNode).opacity) > .38);
    let issue = false;
    for (const [index, [item, rect]] of boxes.entries()) {
      for (const [other, otherRect] of boxes.slice(index+1)) {
        const row = [out.frame, round, item.textContent, other.textContent];
        if (overlap(rect, otherRect)) {
          out.overlaps.push(row);
          issue = true;
        }
        const label = item.querySelector('span')?.textContent;
        if (label && label === other.querySelector('span')?.textContent) out.duplicates.push(row);
      }
      for (const badge of plates) {
        if (!overlap(rect, badge.getBoundingClientRect())) continue;
        out.status.push([out.frame, round, item.textContent, badge.textContent]);
        if (item.matches('.ft-minor')) issue = true;
      }
    }
    if ((issue || boxes.length > 3) && !out.rounds[round] && [3,5,10,15,20,23].includes(round)) {
      out.rounds[round] = out.frame;
      app.renderWebGL();
      return round;
    }
  }
  return null;
}"""


def run(options):
    match = re.fullmatch(r"([0-9]+)x([0-9]+)", options.size)
    if not match or not re.fullmatch("[A-Za-z0-9_-]+", options.tag):
        raise ValueError("Use WIDTHxHEIGHT and a fresh short tag")
    width, height = map(int, match.groups())
    source = options.fixture.resolve(strict=True)
    if not source.is_relative_to(ROOT / "output/v3") or source.suffix != ".json":
        raise ValueError("Expected a dedicated QA profile under output/v3")
    fixture = json.loads(source.read_text(encoding="utf-8-sig"))
    deployed = [hero for hero in fixture["save"]["formation"] if hero]
    if fixture["stage"] != "endless-3" or deployed != ["baize"]:
        raise ValueError("Expected the single-Baize endurance fixture")
    out = ROOT / "output/v3/choreo" / options.tag / options.size
    out.mkdir(exist_ok=False, parents=True)
    errors = []
    with source_browser() as (browser, url):
        page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        profile = json.dumps(json.dumps(fixture["save"]))
        page.add_init_script(f"localStorage.setItem('mythborne_save_v1_slot_0',{profile});")
        page.goto(url, wait_until="networkidle")
        page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady()")
        page.evaluate(PREPARE, fixture)
        while label := page.evaluate(RUN):
            page.screenshot(path=out / f"round-{label}.png")
        data = page.evaluate("""()=>{
          const { battleState:s, battleResult:b } = window.__MYTHBORNE__;
          return { ...data, round:s?.round, result:b?.winner, seed:s?.seed, cards:s?.totalCardsPlayed };
        }""")
    report = dict(**data, errors=errors)
    (out / "audit.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print({k: len(v) if isinstance(v, list) else v for k, v in report.items()})
    expected = fixture["expected"]
    if (errors or not data["shown"] or data["peak"] < 2 or
            data["round"] != expected["rounds"] or data["result"] != expected["winner"] or
            data["cards"] != expected["cards"] or data["seed"] != fixture["seed"]):
        raise RuntimeError("The tested game differed from its capture fixture")
    # Allow fleeting edge collisions, but catch broad regressions and reintroduced
    # repeated captions. A sample can contain multiple pairs, so report counts.
    if (len(data["overlaps"]) + len(data["status"]) > data["shown"] * .02 or data["duplicates"]):
        raise RuntimeError("Review the visible 3x overlap incidents in audit.json")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--size", default="1280x720")
    parser.add_argument("--tag", required=True)
    parser.add_argument("--fixture", type=Path, default=ROOT / "output/v3/films/ordeal-input/cap.json")
    run(parser.parse_args())
