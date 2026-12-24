"""Measure active WebGL texture dimensions in two approved public builds.

    python scripts/qa_v3_art_textures.py --base output/v3/v2/dist --web dist

This is a diagnostic readback, never a frame-time run. The texture count and
dimensions are measured. Bytes are calculated from those sizes at RGBA8 and
exclude row/tile alignment, copies, compositor, DOM, audio and driver storage.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import struct

from playwright.sync_api import sync_playwright

from qa_v3_art import CHROME, OUT
from v3_film import ROOT, local_web, verify_web


# Each sampler occupies one row of a private framebuffer. Pixel n gives the
# size of mip n. Sample only levels through 1x1 for mipmapped textures. The
# scene's render target is measured separately at a common CSS width and DPR.
PROBE = r"""() => {
  const a=window.__MYTHBORNE__, e=a.gl, gl=e.gl;
  const before=gl.getError();
  const assets=[...e.textures.entries()].sort(([k],[v])=>k.localeCompare(v));
  assets.push(['_sceneTarget',e.sceneTex]);
  const n=assets.length, columns=16;
  const shader=e.linkProgram(`#version 300 es
    const vec2 p[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));
    void main(){gl_Position=vec4(p[gl_VertexID],0.,1.);}`,
    `#version 300 es
    precision highp float;
    precision highp int;
    uniform highp sampler2D atlas;
    uniform bool mips;
    out vec4 color;
    void main(){
      ivec2 base=textureSize(atlas,0);
      int level=int(gl_FragCoord.x);
      int limit=mips?int(floor(log2(float(max(base.x,base.y)))+.0001)):0;
      ivec2 side=textureSize(atlas,min(level,limit));
      ivec4 bytes=ivec4(side.x&255,side.x>>8,side.y&255,side.y>>8);
      color=level<=limit?vec4(bytes)/255.:vec4(0.);
    }`);
  const target=gl.createTexture(), fbo=gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,target);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,columns,n);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete texture probe');
  gl.useProgram(shader);
  gl.bindVertexArray(null);
  for(const cap of [gl.BLEND,gl.DITHER,gl.DEPTH_TEST,gl.SCISSOR_TEST])gl.disable(cap);
  gl.uniform1i(gl.getUniformLocation(shader,'atlas'),0);
  const mipLocation=gl.getUniformLocation(shader,'mips');
  const samplers=assets.map(([key,texture],i)=>{
    if(!gl.isTexture(texture))throw Error('Invalid texture '+key);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    const filter=gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER);
    const mipmaps=filter!==gl.NEAREST && filter!==gl.LINEAR;
    gl.uniform1i(mipLocation,Number(mipmaps));
    gl.viewport(0,i,columns,1);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return {key,filter,mipmaps,levels:[]};
  });
  const data=new Uint8Array(columns*n*4);
  gl.readPixels(0,0,columns,n,gl.RGBA,gl.UNSIGNED_BYTE,data);
  for(const [i,row] of samplers.entries())for(let j=0;j<columns;j++){
    const k=(i*columns+j)*4, w=data[k]+data[k+1]*256, h=data[k+2]+data[k+3]*256;
    if(w||h)row.levels.push([w,h]);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,e.canvas.width,e.canvas.height);
  gl.useProgram(null);
  gl.deleteFramebuffer(fbo);
  gl.deleteTexture(target);
  gl.deleteProgram(shader);
  return {samplers,before,error:gl.getError(),canvas:[e.canvas.width,e.canvas.height],
          renderer:e.getPerfSnapshot().renderer,maximum:gl.getParameter(gl.MAX_TEXTURE_SIZE)};
}"""


def texture_path(web: Path, key: str) -> tuple[Path, str]:
    if key.startswith("scene_"):
        return web / "assets" / "scenes" / (key[6:] + ".png"), "landscapes"
    path = web / "assets" / (key + ".png")
    if path.is_file():
        if key.startswith("cards_"):
            return path, "portraits"
        if key.startswith("pack_"):
            return path, "packs"
        return path, "otherAtlases"
    group = "packs" if key in ("caskets", "invocations") else "ui"
    return web / "assets" / "ui" / (key + ".png"), group


def quantify(web: Path, result: dict) -> None:
    assert result["before"] == result["error"] == 0
    assert result["canvas"] == [1280, 720]
    rows = result.pop("samplers")
    totals = {"count": 0, "files": 0, "level0": 0, "mips": 0, "rgba8": 0}
    groups = result["groups"] = {}
    files = result["assets"] = {}
    for entry in rows:
        key = entry.pop("key")
        if key == "_sceneTarget":
            assert entry["levels"] == [result["canvas"]]
            result["sceneTargetRgba8"] = 4 * result["canvas"][0] * result["canvas"][1]
            continue
        path, group = texture_path(web, key)
        with path.open("rb") as fp:
            header = fp.read(24)
        assert header[:8] == b"\x89PNG\r\n\x1a\n", key
        w, h = struct.unpack(">II", header[16:])
        chain = [[w,h]]
        while entry["mipmaps"] and max(w, h) > 1:
            w, h = max(1, w//2), max(1, h//2)
            chain.append([w,h])
        assert chain == entry["levels"], (key, chain, entry["levels"])
        if entry["mipmaps"]:
            group = "weapons"
        stats = groups.setdefault(group, dict.fromkeys(totals, 0))
        base = 4 * chain[0][0] * chain[0][1]
        total = sum(4*x*y for x,y in chain)
        record = dict(count=1, files=path.stat().st_size, level0=base, mips=total-base, rgba8=total)
        for name, value in record.items():
            totals[name] += value
            stats[name] += value
        files[key] = dict(entry, group=group, path=path.relative_to(web).as_posix(), **record)
    assert totals["count"] == len(files) == len(rows)-1
    result["largestAssetSide"] = max(max(row["levels"][0]) for row in files.values())
    assert result["largestAssetSide"] <= result["maximum"]
    result["textures"] = totals
    result["texturesAndTargetRgba8"] = totals["rgba8"] + result["sceneTargetRgba8"]


def measure(browser, web: Path) -> dict:
    digest = verify_web(web)
    errors = []
    with local_web(web) as origin:
        context = browser.new_context(
            viewport={"width":1280,"height":720}, device_scale_factor=1,
            locale="zh-CN", service_workers="block", accept_downloads=False,
        )
        try:
            context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
            page = context.new_page()
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
            page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
            page.goto(origin, wait_until="networkidle")
            page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady()")
            result = page.evaluate(PROBE)
        finally:
            context.close()
    assert not errors, errors
    result["buildSha256"] = digest
    quantify(web, result)
    assert digest == verify_web(web)
    return result


def main() -> None:
    if not __debug__:
        raise SystemExit("Enable Python assertions to run this audit.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--web", type=Path, required=True)
    parser.add_argument("--base", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=OUT / datetime.now(timezone.utc).strftime("textures-%Y%m%d-%H%M%S"))
    args = parser.parse_args()
    base, web, out = ((ROOT / p).resolve() for p in (args.base, args.web, args.out))
    if not out.is_relative_to((ROOT / "output").resolve()) or any(out.is_relative_to(p) for p in (base, web)):
        parser.error("Use a new output directory outside the distributions.")
    out.mkdir(parents=True, exist_ok=False)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True, executable_path=str(CHROME) if CHROME.exists() else None,
            args=["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle"],
        )
        report = {"chrome": browser.version}
        for version, path in (("base", base), ("current", web)):
            result = measure(browser, path)
            report[version] = result
            print(version, result["buildSha256"], result["textures"], flush=True)
        browser.close()
    assert report["base"]["renderer"] == report["current"]["renderer"]
    (out / "textures.json").write_text(json.dumps(report, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
