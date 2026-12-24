"""Exercise the actual WebGL2 renderer in a running development or preview build."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent.parent / "output" / "v3" / "art"
CHROME = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")


# Check both the actual GPU uniforms and pixels in the framebuffer. A sprite
# and a particle aimed at the same target must land there, even under shake.
PROJECT = """() => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl;
  const [x, y, zoom, shakeX, shakeY, offsetX, offsetY] = [300, 265, 1.2, -4, 7, 88, -52];
  const target = [(x-e.width/2)*zoom + e.width/2 + offsetX + shakeX,
                  (y-e.height/2)*zoom + e.height/2 + offsetY + shakeY];
  const read = ([sx, sy]) => {
    const data = new Uint8Array(4);
    gl.readPixels(Math.floor(sx*e.dpr), e.canvas.height-1-Math.floor(sy*e.dpr), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return Array.from(data);
  };
  const uniform = (name) => {
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    return Array.from(gl.getUniform(program, gl.getUniformLocation(program, name)));
  };
  e.beginScenePass();
  e.drawParallaxBattlefield('east_sea', 2.1, shakeX, shakeY, 0, 0, zoom, offsetX, offsetY);
  const natural = read(target);
  e.drawProps([{propId:'prop_jingu_bang',x,y,w:96,h:32,rot:0,tint:[1,1,1,1]}]);
  const prop = read(target), pos = uniform('u_pos'), size = uniform('u_size');
  e.beginFxBatch();
  e.pushFxQuad(x,y,6,6,[0,1,0,1],0,0,0,0,false);
  e.flushFxBatch(0,false);
  const spark = read(target);
  e.drawPostProcess([{x,y,t:0.25,strength:1}],[x,y],0.45,0,[1,1,1]);
  const radial = uniform('u_radialOrigin'), shock = uniform('u_waves[0]');
  const metric = (p) => [p[0]*e.width,(1-p[1])*e.height];
  e.beginScenePass();
  e.drawProps([{propId:'prop_jingu_bang',x,y,w:96,h:32,rot:0,tint:[1,1,1,1]}]);
  return {target,natural,pos,size,prop,spark,radial:metric(radial),shock:metric(shock),
          nextFrame:uniform('u_pos'),error:gl.getError()};
}"""

RESTORE = """async () => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl;
  const ext = gl.getExtension('WEBGL_lose_context');
  if (!ext) throw Error('WEBGL_lose_context extension unavailable');
  const lost = new Promise(r => e.canvas.addEventListener('webglcontextlost', () => r(!e.isReady()), {once:true}));
  ext.loseContext();
  const suspended = await lost;
  await new Promise(r => setTimeout(r, 200));
  ext.restoreContext();
  return suspended;
}"""


# Synthetic foreground intervals verify counter semantics, not frame rate.
COUNTERS = """() => {
  const e = window.__MYTHBORNE__.gl, settings = e.settings;
  e.applySettings({...settings, quality:'low'});
  e.applySettings({...settings, quality:'auto'});
  const initial = e.qualityTier;
  for (let i=0;i<90;i++) e.recordFrameMs(40);
  e.applySettings({...settings, quality:'auto', muted: !settings.muted});
  const adaptive = e.qualityTier;
  e.applySettings({...settings, quality:'high'});
  e.resetPerfCounters();
  const read = () => {
    const {sampleCount,windowLimit,avgMs,p95Ms,p99Ms,longFrames33,longFrames50} = e.getPerfSnapshot();
    return [sampleCount,windowLimit,avgMs,p95Ms,p99Ms,longFrames33,longFrames50];
  };
  const empty = read();
  document.dispatchEvent(new Event('visibilitychange'));
  e.recordFrameMs(5000);
  for (const ms of [-5,0,NaN,Infinity,500,50,33.4,16.6]) e.recordFrameMs(ms);
  const visible = read();
  for(let i=0;i<599;i++) e.recordFrameMs(16.6);
  const rolling = read();
  e.applySettings(settings);
  e.resetPerfCounters();
  return {initial,adaptive,empty,visible,rolling};
}"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:4173/")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    errors: list[str] = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True, executable_path=str(CHROME) if CHROME.exists() else None,
            args=["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.goto(args.url, wait_until="networkidle")
        ready = "window.__MYTHBORNE__?.gl?.isReady()"
        page.wait_for_function(ready)
        results = {"browser": browser.version, "renderer": page.evaluate("window.__MYTHBORNE__.getPerfSnapshot().renderer")}
        results["initial"] = page.evaluate(PROJECT)
        results["counterFixture"] = page.evaluate(COUNTERS)
        results["suspended"] = page.evaluate(RESTORE)
        page.wait_for_function(ready)
        results["restored"] = page.evaluate(PROJECT)
        results["errors"] = errors
        browser.close()

    report = json.dumps(results, indent=2, ensure_ascii=False)
    (args.out / "gpu-contracts.json").write_text(report, encoding="utf-8")
    print(report)
    assert results["suspended"] and not errors
    counters = results["counterFixture"]
    assert counters["adaptive"] == {"high":"medium", "medium":"low"}[counters["initial"]]
    assert counters["empty"] == [0, 600, 0, 0, 0, 0, 0]
    assert counters["visible"] == [4, 600, 150, 500, 500, 2, 1]
    assert counters["rolling"] == [600, 600, 16.6, 16.6, 16.6, 0, 0]
    for case in ("initial", "restored"):
        r = results[case]
        assert r["error"] == 0 and r["nextFrame"] == [300, 265]
        assert r["prop"] != r["natural"] and r["spark"] == [0, 255, 0, 255]
        assert all(abs(s - expected) < 0.01 for s, expected in zip(r["size"], (115.2, 38.4)))
        for point in ("pos", "radial", "shock"):
            assert all(abs(s - t) < 0.01 for s, t in zip(r[point], r["target"])), point


if __name__ == "__main__":
    main()
