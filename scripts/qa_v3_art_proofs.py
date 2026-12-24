"""Render reproducible art proofs using the public build's own card and stage shaders.

A fixture supplies the turn, pose and showcase dimensions. These are canvas
readbacks for comparing art, not screenshots of the UI or performance samples.
No live player profile, saved roster mutation or music is required.
"""
from __future__ import annotations

import argparse
from base64 import b64decode, b64encode
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import struct

from playwright.sync_api import sync_playwright

from qa_v3_art import CHROME, OUT, verify_gpu
from v3_film import ROOT, local_web, verify_web

REALMS = {
    "east_sea": "东海龙宫", "flame_mountain": "火焰妖山", "heaven_gate": "南天金阙",
    "sword_array": "诛仙古阵", "primordial_chaos": "混沌太虚", "sanctum": "天宫山门",
}
TRIO = ["nezha", "sun_wukong", "yang_jian"]


# Build the real item's finish, rank, pigments and UV key via the game's
# showcase factory. Bind a private roster to each call, including enemies.
PROOF = r"""({kind,keys,plain}) => {
  const a=window.__MYTHBORNE__, e=a.gl, shots=[];
  const item=(id,x,y,w,h,tx=0,ty=0)=>{
    const hero=id.replace(/_awakened$/,''), awakened=id!==hero;
    const book={screen:'roster',save:{roster:{[hero]:{awakened}}}};
    const type=kind==='treasure'?'treasure':'deity';
    const c=a.makeShowcaseCardItem.call(book,type,hero,x,y,w,h,tx,ty,0,plain);
    if(c.artId!==id || Boolean(c.disableLighting)!==plain) throw Error('wrong portrait '+id+' '+c.artId);
    if(!shots.some(s=>s.artId===id)) shots.push({artId:id,finish:c.finish,rank:c.rarity,mode:c.cardMode});
    // Keep the outer silhouettes registered across the split viewer.
    // The miniature on the right still gets the game's tilted relief.
    return {...c,lift:0,hover:tx ? 0.85 : 0};
  };
  e.beginScenePass();
  if(kind==='scene'){
    const name=keys[0];
    if(name==='sanctum') e.drawSanctum(3,0,0,'title');
    else {
      e.drawParallaxBattlefield(name,3,0,0,0,0);
      e.drawParallaxForeground(name,3,0,0,0,0);
    }
  } else if(kind==='figures'){
    e.drawPanel('ascension',630,455,1550,910,1);
    const figures=[];
    for(const [i,id] of keys.entries()){
      const x=210+420*i+(3-keys.length)*210;
      for(const [key,y] of [[id,230],[id+'_awakened',680]]){
        e.drawAureole('lotus',x,y-32,360,.16,.72);
        figures.push({...item(key,x,y,350,408),figureOnly:true});
      }
    }
    e.drawCards(figures,2.15);
  } else {
    if(kind==='deity') e.drawParallaxBattlefield('east_sea',3,0,0,0,0);
    else e.drawSanctum(3,0,0,'roster');
    const large=[],small=[];
    for (const [i,id] of keys.entries()) {
      const x=210+420*i+(3-keys.length)*210;
      const card=(cx,cy,w,tx=0,ty=0)=>{
        const h=Math.round(w*(kind==='deity'?136/108:112/96));
        return item(id,cx,cy,w,h,tx,ty);
      };
      large.push(card(x,242,350),card(x+71,603,188,.16,-.09),card(x-101,603,77));
      small.push(card(x-120,813,80),card(x-5,813,110),card(x+129,813,130));
    }
    e.drawCards(large,2.4);
    e.drawCards(small,2.4,kind==='deity'?'east_sea':undefined);
  }
  e.drawPostProcess([], [0,0],0,0,[1,1,1]);
  return {png:e.canvas.toDataURL('image/png'),shots,err:e.gl.getError()};
}"""


def capture(origin: str, out: Path, log: dict) -> None:
    errors, sheets = log["errors"], log["sheets"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True, executable_path=str(CHROME) if CHROME.exists() else None,
            args=["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle"],
        )
        log["chrome"] = browser.version
        context = browser.new_context(
            viewport={"width": 1260, "height": 910}, locale="zh-CN",
            device_scale_factor=1, service_workers="block", accept_downloads=False,
        )
        context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        page.goto(origin, wait_until="networkidle")
        page.wait_for_function("window.__MYTHBORNE__?.gl?.isReady()")
        log["renderer"] = page.evaluate("window.__MYTHBORNE__.getPerfSnapshot().renderer")
        gods, treasures = page.evaluate("""()=>{
            const e=window.__MYTHBORNE__.gl;
            e.applySettings({...e.settings,quality:'high', reducedMotion:false});
            return [Object.keys(e.cardFrames),Object.keys(e.treasureFrames).filter(k=>e.treasureFrames[k].w===96)];
        }""")
        heroes = TRIO + [key for key in gods if key+"_awakened" in gods and key not in TRIO]
        assert (len(gods), len(heroes), len(treasures)) == (63, 26, 24)
        assert all(k in gods and k + "_awakened" in gods for k in heroes)
        finishes = Counter()

        def shot(name: str, kind: str, keys: list[str], plain=False) -> None:
            frame = page.evaluate(PROOF, {"kind": kind, "keys": keys, "plain": plain})
            assert frame["err"] == 0 and not errors, (name, frame["err"], errors)
            png = b64decode(frame["png"].split(",", 1)[1], validate=True)
            assert png[:8] == b"\x89PNG\r\n\x1a\n" and len(png) > 4096, name
            w, h = struct.unpack(">II", png[16:24])
            assert (w, h) == tuple(page.viewport_size[k] for k in ("width", "height"))
            if kind == "figures" and not plain:
                finishes.update(c["finish"] for c in frame["shots"] if c["artId"].endswith("_awakened"))
            path = out / f"{name}.png"
            path.write_bytes(png)
            sheets[path.name] = {
                "kind": kind, "width": w, "height": h, "columns": keys, "items": frame["shots"],
                "sha256": hashlib.sha256(png).hexdigest(),
            }

        for kind, ids in (("deity", gods), ("treasure", treasures), ("figures", heroes)):
            for start in range(0, len(ids), 3):
                stem = f"{kind}-{start//3+1:02}"
                batch = ids[start:start+3]
                shot(stem+"-lit", kind, batch)
                shot(stem+"-plain", kind, batch, True)
                assert sheets[stem+"-lit.png"]["sha256"] != sheets[stem+"-plain.png"]["sha256"], stem
            print(f"{kind} {len(ids)} cases, {len(sheets)} PNGs rendered", flush=True)
        log["awakenedFinishes"] = dict(finishes)
        assert finishes == {"standard": 6, "iridescent": 14, "primordial": 6}, finishes
        for width, height in ((1280, 720), (390, 844)):
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_function("""()=>{
                const e=window.__MYTHBORNE__.gl;
                return e.width===innerWidth && e.height===innerHeight;
            }""", timeout=5000)
            for scene in REALMS:
                shot(f"{width}-{scene}", "scene", [scene])
        assert len(sheets) == len({s["sha256"] for s in sheets.values()}) == 88
        context.close()
        browser.close()
        assert not errors, errors


def desk_pages(log: dict) -> dict:
    """Pair only actual readbacks and use the project's current display names."""
    tables = ROOT / "src/data"
    names = {}
    for table in ("deities", "ascendantSkills", "treasures"):
        source = (tables / f"{table}.ts").read_text(encoding="utf-8")
        names.update(re.findall(r"\bid:\s*'([^']+)',\s*name:\s*'([^']+)'", source))
    paths = (tables / "apotheosis.ts").read_text(encoding="utf-8")
    titles = dict(re.findall(r"^\s+(\w+): path\('([^']+)'", paths, re.MULTILINE))

    def caption(kind: str, key: str) -> list[str]:
        if kind == "scene":
            return [REALMS[key]]
        if kind == "figures":
            return [names[key], titles[key]]
        if key.endswith("_awakened"):
            base = key.removesuffix("_awakened")
            return [titles[base], names[base]]
        if key.startswith("boss_"):
            return [names[key], "首领"]
        return [names[key]]

    pages = {kind: [] for kind in ("figures", "deity", "treasure", "scene")}
    for name, first in log["sheets"].items():
        if name.endswith("-plain.png") or name.startswith("390-"):
            continue
        raw = name.replace("-lit.png", "-plain.png").replace("1280-", "390-")
        second = log["sheets"][raw]
        for field in ("kind", "columns", "items"):
            assert first[field] == second[field], (name, field)
        kind = first["kind"]
        labels = [caption(kind, key) for key in first["columns"]]
        pages[kind].append({
            "names": labels, "lit": name, "raw": raw,
            "a": [first["width"], first["height"]],
            "b": [second["width"], second["height"]],
        })
    assert [len(rows) for rows in pages.values()] == [9, 21, 8, 6]
    return pages


def write_desk(web: Path, out: Path, log: dict) -> None:
    # Keep the local file usable without CORS exceptions or a web server.
    font_dir = web / "assets/type"
    license_text = (font_dir / "OFL.txt").read_text(encoding="utf-8")
    fonts = [f"/*\n{license_text}\n*/"]
    for family, suffix in (("Shan", ""), ("ShanPlus", "-extended")):
        raw = (font_dir / f"ma-shan-zheng{suffix}.woff2").read_bytes()
        data = b64encode(raw).decode("ascii")
        fonts.append(f"@font-face{{font-family:{family};src:url(data:font/woff2;base64,{data});font-display:swap}}")
    html = Path(__file__).with_suffix(".html").read_text(encoding="utf-8")
    target = Path(os.path.relpath(ROOT / "output/v3/index.html", out)).as_posix()
    payload = json.dumps(desk_pages(log), ensure_ascii=False).replace("<", "\\u003c")
    page = html.replace("/*RETURN*/", target).replace("/*PROOFS*/", payload).replace("/*LOCAL_TYPE*/", "\n".join(fonts))
    (out / "index.html").write_text(page, encoding="utf-8")


def check_desk(out: Path) -> None:
    """Inspect the double-clickable file, including local decoding and narrow layouts."""
    review = out / datetime.now(timezone.utc).strftime("viewer-%H%M%S")
    review.mkdir(exist_ok=False)
    desk = out / "index.html"
    log = {"htmlSha256": hashlib.sha256(desk.read_bytes()).hexdigest(), "errors": [], "sizes": {}}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True, executable_path=str(CHROME) if CHROME.exists() else None,
        )
        log["chrome"] = browser.version
        page = None

        def ready():
            return page.evaluate("""async()=>{
                const images=[...document.querySelectorAll('#mount img:not([hidden])')];
                await Promise.all(images.map(el=>el.decode()));
                const img=images[0], box=img.getBoundingClientRect(), html=document.documentElement;
                const rows=[...document.querySelectorAll('#names>*,#index button,.pager,.modes')];
                return {overflow:Math.max(html.scrollWidth-innerWidth,...rows.map(r=>r.scrollWidth-r.clientWidth)),
                  box:[Math.round(box.width),Math.round(box.height)], count:images.length,
                  native:[img.naturalWidth,img.naturalHeight]};
            }""")

        try:
            for w, h in ((1440, 900), (390, 844), (320, 568), (568, 320)):
                tag = f"{w}x{h}"
                sample = log["sizes"][tag] = {}
                phone = w <= 568
                if page is not None:
                    page.close()
                page = browser.new_page(
                    locale="zh-CN", service_workers="block", viewport={"width": w, "height": h},
                    device_scale_factor=1, is_mobile=phone, has_touch=phone,
                )
                page.set_default_timeout(3500)
                page.on("pageerror", lambda error: log["errors"].append(str(error)))
                page.on("console", lambda msg: log["errors"].append(msg.text) if msg.type == "error" else None)
                page.route(re.compile("^https?://"), lambda route: route.abort())
                page.goto(desk.as_uri(), wait_until="load")
                assert page.evaluate("""async()=>{
                    await Promise.all(['Shan','ShanPlus'].map(name=>document.fonts.load('24px '+name)));
                    return [...document.fonts].every(f=>f.status==='loaded');
                }""")
                sample["initial"] = ready()
                page.screenshot(path=review / f"{tag}-pairs.png")
                split, slider = page.locator("#split"), page.locator("#swipe")
                focus = page.locator("#names button").nth(1)
                if phone:
                    split.tap()
                    width, height = sample["initial"]["box"]
                    slider.tap(position={"x": round(width*.28), "y": round(height*.35)})
                    assert 20 <= int(slider.input_value()) <= 36, slider.input_value()
                else:
                    split.click()
                    slider.press("ArrowRight")
                    assert slider.input_value() == "51"
                sample["slider"] = ready()
                assert sample["slider"]["count"] == 2
                if phone:
                    focus.tap()
                else:
                    focus.click()
                sample["detail"] = ready()
                assert abs(sample["detail"]["box"][1]*420/910-sample["detail"]["box"][0]) < 1
                page.screenshot(path=review / f"{tag}-detail.png")
                page.locator("#all").click()
                page.locator("#previous").click()
                assert page.locator("#pages").inner_text() == "09 / 09"
                assert page.locator("#names button").count() == 2
                page.locator("#next").click()
                assert page.locator("#pages").inner_text() == "01 / 09"
                for kind in ("deity", "treasure"):
                    page.locator(f"[data-kind={kind}]").click()
                    page.locator("#raw").click()
                    page.locator("#index button").nth(6).click()
                    sample[kind] = ready()
                    assert sample[kind]["native"] == [1260, 910]
                page.locator("[data-kind=scene]").click()
                page.locator("#raw").click()
                sample["vertical"] = ready()
                assert sample["vertical"]["native"] == [390, 844]
                page.locator("#lit").click()
                sample["wide"] = ready()
                assert sample["wide"]["native"] == [1280, 720]
                assert all(row["overflow"] <= 1 for row in sample.values()), sample
            log["decoded"] = page.evaluate("""async()=>{
                const seen=new Set();
                for(const tab of document.querySelectorAll('nav button')){
                  tab.click();
                  for(const row of document.querySelectorAll('#index button')){
                    row.click();
                    for(const button of ['lit','raw']){
                      document.getElementById(button).click();
                      const img=document.getElementById('light');
                      await img.decode();
                      seen.add(img.getAttribute('src'));
                    }
                  }
                }
                return seen.size;
            }""")
            assert log["decoded"] == 88 and not log["errors"], log["errors"]
            print(f"{log['decoded']} PNGs opened from local desk at {review.name}")
        except Exception as exc:
            log["errors"].append(repr(exc)[:500])
            raise
        finally:
            browser.close()
            (review / "desk.json").write_text(json.dumps(log, indent=2, ensure_ascii=False), encoding="utf-8")


def main() -> None:
    if not __debug__:
        raise SystemExit("Enable Python assertions to run the art proofs.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--web", type=Path, required=True, help="Public Vite distribution.")
    parser.add_argument("--out", type=Path, default=OUT / datetime.now(timezone.utc).strftime("proofs-%Y%m%d-%H%M%S"))
    args = parser.parse_args()
    web, out = (ROOT / args.web).resolve(), (ROOT / args.out).resolve()
    if not out.is_relative_to((ROOT / "output").resolve()) or out.is_relative_to(web):
        parser.error("Use a new output directory outside the distribution.")
    log = {"buildSha256": verify_web(web), "errors": [], "sheets": {}, "completed": False}
    out.mkdir(parents=True, exist_ok=False)
    print(f"Public build {log['buildSha256']}", flush=True)
    try:
        with local_web(web) as origin:
            results = verify_gpu(origin, out)
            log["gpuContracts"] = hashlib.sha256((out / "gpu-contracts.json").read_bytes()).hexdigest()
            print(f"GPU contracts verified on {results['renderer']}", flush=True)
            capture(origin, out, log)
            assert results["renderer"] == log["renderer"] and results["browser"] == log["chrome"]
        write_desk(web, out, log)
        assert log["buildSha256"] == verify_web(web)
        log["completed"] = True
    except Exception as exc:
        log["errors"].append(repr(exc)[:500])
        raise
    finally:
        (out / "proofs.json").write_text(json.dumps(log, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"{len(log['sheets'])} distinct proofs in {out}")
    check_desk(out)


if __name__ == "__main__":
    main()
