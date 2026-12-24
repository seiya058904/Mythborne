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

# Compare the stage and collection on the same grey ground. The near foot is
# darker than the far shadow. Projection runs outward from a central source.
CARDS = """() => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl;
  const bg=gl.getParameter(gl.COLOR_CLEAR_VALUE), y=325, foot=y+68;
  const read = (x,y) => {
    const data = new Uint8Array(4);
    gl.readPixels(Math.floor(x*e.dpr),e.canvas.height-1-Math.floor(y*e.dpr),1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return Array.from(data.slice(0,3));
  };
  const paint = (scene, right=false, disableLighting=false) => {
    e.beginScenePass();
    gl.clearColor(.62,.62,.62,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const x=right?e.width-340:340, side=right?1:-1;
    e.drawCards([{id:'gpu',artId:'sun_wukong',x,y,w:108,h:136,rarity:4,
      tiltX:0,tiltY:0,flip:0,roll:0,lift:0,hover:0,seed:1,hitFlash:0,activeGlow:0,
      telegraph:0,dim:0,dissolve:0,frameColor:[1,.8,.2],elemColor:[1,.2,.1],disableLighting,
    }],1.7,scene);
    return {rim:read(x+55*side,y),contact:read(x,foot+5)[0],outer:read(x+54*side,foot+20)[0],
            inner:read(x-54*side,foot+20)[0],hue:read(x,foot+6),portrait:read(x-12,y-11)};
  };
  const before=paint(), left=paint('east_sea'), right=paint('east_sea',true), fire=paint('flame_mountain');
  const plain=paint('east_sea',false,true), plainFire=paint('flame_mountain',false,true), after=paint();
  e.beginScenePass();
  gl.clearColor(1,1,1,1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const slots=Array.from({length:6},(_,i)=>({x:540+(i%3)*100,y:86+Math.floor(i/3)*120,
    w:80,h:100,dissolve:0,lift:0}));
  e.shadeBattlefield([...slots,{...slots[1],x:120,alpha:.4}],'heaven_gate',0);
  const shade={ghost:read(120,86)[0],centre:read(640,86)[0],overlap:read(590,146)[0],edge:read(590,420)[0]};
  gl.clearColor(...bg);
  return {before,left,right,fire,plain,plainFire,after,shade,error:gl.getError()};
}"""

PACKS = """() => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl, settings=e.settings;
  const bg=gl.getParameter(gl.COLOR_CLEAR_VALUE);
  const keys=['pack','vault'].flatMap(prefix=>['bronze','epic','primordial'].map(t=>prefix+'_'+t));
  const draw = (t,rip,dissolve,reducedMotion=false) => {
    e.applySettings({...settings,reducedMotion});
    e.beginScenePass();
    gl.clearColor(0,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    e.drawPacks(keys.map((tierKey,i)=>({tierKey,tierNum:i%3,x:92+i*190,y:332,w:128,h:184,
      tiltX:0,tiltY:0,lift:0,roll:0,rip,dissolve,glowCol:[1,.8,.6]})),t);
    return keys.map((_,i)=>{
      const w=128*e.dpr, h=200*e.dpr, data=new Uint8Array(w*h*4);
      gl.readPixels((28+i*190)*e.dpr,e.canvas.height-424*e.dpr,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
      return data;
    });
  };
  const initial=draw(.9,0,0), after=draw(2.1,0,0), open=draw(2.1,1,0), gone=draw(2.1,1,1);
  const still=draw(.9,0,0,true), still2=draw(2.1,0,0,true);
  const diff=(a,b)=>a.reduce((count,v,i)=>count+(v!==b[i]),0);
  const light=(a,y1,y2)=>a.slice(128*4*y1*e.dpr**2,128*4*y2*e.dpr**2).some((c,i)=>i%4!==3&&c>0);
  const wrappers=keys.map((key,i)=>({key,animated:diff(initial[i],after[i]),still:diff(still[i],still2[i]),
    previous:diff(initial[i],initial[(i+5)%6]),twin:diff(initial[i],initial[(i+3)%6]),
    lifted:light(open[i],184,200),foil:light(open[i],166,184),gone:!light(gone[i],0,200)}));
  gl.clearColor(...bg);
  e.applySettings(settings);
  return {wrappers,error:gl.getError()};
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


LANDSCAPES = """() => {
  const e = window.__MYTHBORNE__.gl, gl = e.gl, settings = e.settings;
  const results = {};
  const read = (id,t,px) => {
    e.beginScenePass();
    if(id==='sanctum') e.drawSanctum(t,px,.33);
    else {
      e.drawParallaxBattlefield(id,t,0,0,px,.33);
      e.drawParallaxForeground(id,t,0,0,px,.33);
    }
    const data = new Uint8Array(e.canvas.width*e.canvas.height*4);
    gl.readPixels(0,0,e.canvas.width,e.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return data;
  };
  for (const [mode,quality,reducedMotion] of [
    ['normal','high',false],['reduced','high',true],['low','low',false],
  ]) {
    e.applySettings({...settings,quality,reducedMotion});
    const scenes = results[mode] = {};
    for(const id of ['sanctum','east_sea','flame_mountain','heaven_gate','sword_array','primordial_chaos']) {
      const a = read(id,2.18,-.7), b = read(id,5.73,.7);
      let changed=0, sum=0, squares=0;
      for(let i=0; i<a.length;i+=4) {
        if (a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2]) changed++;
        const luma=(a[i]*.21 + a[i+1]*.72 + a[i+2]*.07);
        sum+=luma; squares+=luma*luma;
      }
      const total = a.length/4, mean = sum/total;
      scenes[id] = {pixels:total,changed,mean:Math.round(mean),
                    std:Math.round(Math.sqrt(squares/total-mean*mean)),error:gl.getError()};
    }
  }
  e.applySettings(settings);
  return results;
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
        results["landscapes"] = page.evaluate(LANDSCAPES)
        results["cards"] = page.evaluate(CARDS)
        results["packs"] = page.evaluate(PACKS)
        results["suspended"] = page.evaluate(RESTORE)
        page.wait_for_function(ready)
        results["restored"] = page.evaluate(PROJECT)
        results["errors"] = errors
        browser.close()

    report = json.dumps(results, indent=2, ensure_ascii=False)
    (args.out / "gpu-contracts.json").write_text(report, encoding="utf-8")
    print(report)
    assert results["suspended"] and not errors
    cards = results["cards"]
    assert cards["before"] == cards["after"] and cards["error"] == 0
    for side in ("left", "right"):
        lit = cards[side]
        assert lit["contact"] < lit["outer"] < lit["inner"], (side, lit)
        assert lit["rim"][0] < cards["before"]["rim"][0], (side, lit)
    assert cards["fire"]["hue"][0] > cards["left"]["hue"][0]
    assert cards["plain"]["portrait"] == cards["plainFire"]["portrait"]
    shade = cards["shade"]
    assert shade["ghost"] == shade["edge"] == 255
    assert all(60 < shade[key] < 190 for key in ("centre", "overlap")), shade
    assert results["packs"]["error"] == 0
    for seal in results["packs"]["wrappers"]:
        assert seal["previous"] and seal["twin"] and seal["animated"] and not seal["still"], seal
        vault = seal["key"].startswith("vault_")
        assert seal["gone"] and seal["foil"] == seal["lifted"] == vault, seal
    counters = results["counterFixture"]
    assert counters["adaptive"] == {"high":"medium", "medium":"low"}[counters["initial"]]
    assert counters["empty"] == [0, 600, 0, 0, 0, 0, 0]
    assert counters["visible"] == [4, 600, 150, 500, 500, 2, 1]
    assert counters["rolling"] == [600, 600, 16.6, 16.6, 16.6, 0, 0]
    for mode, scenes in results["landscapes"].items():
        for name, metrics in scenes.items():
            assert metrics["error"] == 0 and metrics["std"] > 15, (mode, name, metrics)
            if mode == "normal":
                assert metrics["changed"] > 0, (mode, name, metrics)
            else:
                assert metrics["changed"] == 0, (mode, name, metrics)
    for case in ("initial", "restored"):
        r = results[case]
        assert r["error"] == 0 and r["nextFrame"] == [300, 265]
        assert r["prop"] != r["natural"] and r["spark"] == [0, 255, 0, 255]
        assert all(abs(s - expected) < 0.01 for s, expected in zip(r["size"], (115.2, 38.4)))
        for point in ("pos", "radial", "shock"):
            assert all(abs(s - t) < 0.01 for s, t in zip(r[point], r["target"])), point


if __name__ == "__main__":
    main()
