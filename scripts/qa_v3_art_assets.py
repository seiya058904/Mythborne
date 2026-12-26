"""Audit V3 pixel atlases. Optionally rebuild the game art under output/.

The normal run is read-only. The staging run does not start the game, use a GPU,
write public/, fetch references, or touch any audio or UI artwork.
"""
from __future__ import annotations

import argparse
from contextlib import ExitStack
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
from platform import python_version
from unittest.mock import patch

import numpy as np
import PIL
from PIL import Image

import build_deities as portraits
import build_props as props
import build_scenes_and_packs as scenery
import build_treasures as treasures

ROOT = Path(__file__).resolve().parents[1]
LIVE = ROOT / "public" / "assets"
ART = ROOT / "output" / "v3" / "art"
REALMS = ["east_sea", "flame_mountain", "heaven_gate", "sword_array", "primordial_chaos", "sanctum"]
CASES = [family + "_" + tier for family in ("pack", "vault") for tier in ("bronze", "epic", "primordial")]


def rgba(path: Path) -> np.ndarray:
    with Image.open(path) as img:
        return np.asarray(img.convert("RGBA"))


def atlas(name: str) -> tuple[dict[str, np.ndarray], dict[str, np.ndarray]]:
    """Check every UV, including transparent margins and icon rows."""
    data = json.loads((LIVE / f"{name}_atlas.json").read_text(encoding="utf-8"))
    width, height = data["width"], data["height"]
    assert max(width, height) <= 2048, name
    art = rgba(LIVE / f"{name}_atlas.png")
    mask = None if name == "props" else rgba(LIVE / f"{name}_mask_atlas.png")
    assert art.shape == (height, width, 4), name
    assert mask is None or art.shape == mask.shape, name
    occupied = np.zeros((height, width), bool)
    frames, materials = {}, {}
    for key, f in data["frames"].items():
        x, y, w, h = (f[k] for k in ("x", "y", "w", "h"))
        assert 0 < x < x + w < width and 0 < y < y + h < height, key
        uv = [round(f[k] * size) for k, size in (
            ("u0", width), ("v0", height), ("u1", width), ("v1", height))]
        assert uv == [x, y, x + w, y + h], (key, uv)
        assert not occupied[y-1:y+h+1, x-1:x+w+1].any(), f"overlapping cell {key}"
        cell = np.s_[y:y+h, x:x+w]
        occupied[cell] = True
        frames[key] = art[cell]
        assert frames[key][:, :, 3].any(), f"empty cell {key}"
        if mask is not None:
            materials[key] = mask[cell]
    if name == "treasures":
        grounds = json.loads((ROOT / "src/ui/cardGrounds.json").read_text(encoding="utf-8"))
        assert (width, height) == (grounds["width"], grounds["height"])
        assert set(grounds["scenes"]) == {"postnatal", "innate", "supreme", "chaos", "art", "array", "guardian"}
        for key, f in grounds["scenes"].items():
            x, y, w, h = (f[k] for k in ("x", "y", "w", "h"))
            assert 0 < x < x + w < width and 0 < y < y + h < height, key
            assert not occupied[y-1:y+h+1, x-1:x+w+1].any(), f"overlapping scene {key}"
            cell = np.s_[y:y+h, x:x+w]
            assert np.array_equal(art[cell], np.asarray(treasures.paint_ground(key, w, h))), key
            occupied[cell] = True
    assert not art[:, :, 3][~occupied].any(), name
    return frames, materials


def check_portraits() -> dict:
    frames, materials = atlas("cards")
    assert len(portraits.ASCENSIONS) == 26 and len(portraits.CAMPAIGN) == 11
    assert set(frames) == set(portraits.ILLUMINATED)
    assert len({frame.tobytes() for frame in frames.values()}) == len(frames) == 63
    silhouette = LIVE / "cards_figure_atlas.png"
    with silhouette.open("rb") as f:
        # Bit depth and colour type in the PNG IHDR.
        assert f.read(26)[24:] == bytes((1, 3)), "expected 1-bit indexed silhouettes"
    depth = rgba(LIVE / "cards_mask_atlas.png")[:, :, 3]
    figure = rgba(silhouette)
    # CSS uses the binary silhouettes. WebGL uses a .35 cut on a normalised
    # channel. A literal value of 89 would disagree between these two paths.
    solid = depth >= 89
    assert np.array_equal(solid, depth >= 90), "ambiguous portrait cut"
    assert np.array_equal(figure[:, :, 3], solid.astype("uint8") * 255)
    assert np.all(figure[solid, :3] == 255)
    sides = {}
    for key, frame in frames.items():
        assert frame.shape == (224, 192, 4) and np.all(frame[:, :, 3] == 255), key
        sides[key] = materials[key][:, :, 3] >= 89
        assert sides[key].any() and not sides[key].all(), key
    # A palette or border swap cannot pass a shape comparison. This is a
    # regression tripwire, not an artistic quality score.
    changes = {}
    for key in portraits.ASCENSIONS:
        a, b = sides[key], sides[key + "_awakened"]
        changed = int(np.count_nonzero(a ^ b))
        assert changed > a.size // 50, (key, changed)
        changes[key] = {"outlineXor": changed, "union": int(np.count_nonzero(a | b))}
    return {"unique": len(frames), "solidPixels": int(solid.sum()), "pairs": changes}


def check_props() -> dict:
    frames, _ = atlas("props")
    assert set(frames) == {key for key, _ in props.ALL_PROPS}

    def shapes(prefix: str, size: int, count: int) -> int:
        items = [frame for key, frame in frames.items() if key.startswith(prefix)]
        assert len(items) == count and all(img.shape == (size, size, 4) for img in items)
        assert len({img.tobytes() for img in items}) == count
        return len(items)

    # These contacts are defined in native image pixels, before the effect
    # director rotates a weapon or places a second hand layer above its shaft.
    anchors = {
        "jingu_bang": [(12, 16), (95, 16)], "tri_glaive": [(16, 24), (94, 24)],
        "fire_spear": [(16, 24), (94, 24)], "godslayer": [(16, 24), (94, 24)],
        "pangu_axe": [(12, 69), (90, 35)], "xingtian_axe": [(10, 61), (75, 27)],
        "houyi_bow": [(18, 11), (18, 69), (46, 40)],
        "ice_dragon": [(123, 48)], "samadhi_dragon": [(123, 48)],
        "earth_serpent": [(94, 25)], "pangu_grip_awakened": [(137, 98)],
        "yuanshi_grip_awakened": [(124, 106)], "yangjian_grip": [(119, 121)],
        "yangjian_avatar": [(84, 54)], "yangjian_avatar_awakened": [(84, 54)],
        "yuanshi_avatar_awakened": [(38, 91)], "tongtian_avatar_awakened": [(53, 110), (145, 105)],
        "nezha_grip": [(129, 108), (63, 106)], "wukong_grip": [(138, 100)],
    }
    for mount in ("mo_qilin", "snow_bull", "black_tiger", "black_panther"):
        anchors[mount] = [(58, 29), (123, 31)]
    for name in ("jingu_bang", "tri_glaive", "fire_spear", "yangjian_grip", "nezha_grip", "wukong_grip"):
        anchors[name + "_awakened"] = anchors[name]
    missing = []
    for name, points in anchors.items():
        alpha = frames["prop_" + name][:, :, 3]
        for x, y in points:
            if alpha[y-2:y+3, x-2:x+3].max(initial=0) < 128:
                missing.append((name, x, y))
    assert not missing, missing
    for key, front in frames.items():
        if "_grip" not in key:
            continue
        body = frames[key.replace("_grip", "_avatar")]
        # Check every weapon contact and allow one RGB rounding step at the edge.
        for x, y in anchors[key.removeprefix("prop_")]:
            assert front[y, x, 3] >= 240 and np.array_equal(front[y, x], body[y, x]), key
        solid = front[:, :, 3] >= 240
        delta = front[solid, :3].astype(int) - body[solid, :3]
        assert np.abs(delta).max() <= 1, key
    return {"count": len(frames), "anchors": sum(map(len, anchors.values())),
            "glyphs": shapes("prop_scroll_", 48, 18), "arrays": shapes("prop_array_", 128, 5)}


def check_treasures() -> dict:
    frames, _ = atlas("treasures")
    assert len(frames) == 48 and len(treasures.ALL_TREASURES) == 24
    for key, *_ in treasures.ALL_TREASURES:
        icon = frames[key + "_icon"]
        assert frames[key].shape == (112, 96, 4) and icon.shape == (64, 64, 4)
        assert np.array_equal(icon, rgba(LIVE / "treasures" / f"{key}.png")), key
    return {"cards": 24, "icons": 24}


def check_scenery() -> dict:
    # The material tails contain extra artwork. A texture optimizer must
    # not crop them to the sky height or premultiply them with the alpha.
    layer_heights = {
        "east_sea": (282, 684), "flame_mountain": (258, 672), "heaven_gate": (394, 661),
        "sword_array": (251, 634), "primordial_chaos": (648, 660), "sanctum": (432, 432),
    }
    sizes = {}
    for realm in REALMS:
        hall = realm == "sanctum"
        width, height = (768, 432) if hall else (1152, 648)
        far, ink = layer_heights[realm]
        for kind, rows in (("far", far), ("mid", height), ("fg", height), ("ink", ink)):
            name = f"{realm}_{kind}"
            with Image.open(LIVE / "scenes" / f"{name}.png") as image:
                assert image.size == (width, rows), (name, image.size)
                rgb = kind == "far" or (hall and kind == "ink")
                assert image.mode == ("RGB" if rgb else "RGBA"), (name, image.mode)
                if kind in ("mid", "fg"):
                    assert image.getchannel("A").getextrema() == (0, 255), name
                sizes[name] = list(image.size)
    return sizes


def expected_files() -> set[str]:
    files = {f"{name}_atlas.{ext}" for name in ("props", "cards", "treasures") for ext in ("png", "json")}
    files.update(("cards_mask_atlas.png", "cards_figure_atlas.png", "treasures_mask_atlas.png"))
    files.update(f"treasures/{key}.png" for key, *_ in treasures.ALL_TREASURES)
    files.update(f"scenes/{name}_{layer}.png" for name in REALMS for layer in ("far", "mid", "fg", "ink"))
    files.update(("scenes/life.png", "scenes/altar.png"))
    files.update(f"{name}{suffix}.png" for name in ["card_back", *CASES] for suffix in ("", "_mask"))
    return files


def rebuild(out: Path) -> dict:
    """Redirect all four original builders and the landscape writer to fresh paths."""
    fresh, preview = out / "assets", out / "proof"
    with ExitStack() as edits:
        for module in (portraits, props, treasures, scenery):
            edits.enter_context(patch.multiple(module, OUT_ASSETS=fresh, PREVIEW_DIR=preview))
        edits.enter_context(patch.object(treasures, "OUT_ICONS", fresh / "treasures"))
        edits.enter_context(patch.object(scenery, "OUT_SCENES", fresh / "scenes"))
        edits.enter_context(patch.multiple(scenery.landscapes, OUT=fresh / "scenes", PROOF=preview))
        for module in (portraits, props, treasures, scenery):
            module.build_all()
    expected = expected_files()
    actual = {p.relative_to(fresh).as_posix() for p in fresh.rglob("*") if p.is_file()}
    assert expected == actual, expected ^ actual
    sizes, hashes, different = {}, {}, []
    for name in sorted(expected):
        a, b = LIVE / name, fresh / name
        live = a.read_bytes()
        sizes[name] = len(live)
        hashes[name] = hashlib.sha256(live).hexdigest()
        if live == b.read_bytes():
            continue
        # Platform-specific PNG compression and line endings do not affect content.
        different.append(name)
        if a.suffix == ".json":
            assert json.loads(a.read_text(encoding="utf-8")) == json.loads(b.read_text(encoding="utf-8")), name
        else:
            assert np.array_equal(rgba(a), rgba(b)), name
    return {"files": len(expected), "sameBytes": len(expected)-len(different),
            "samePixelsOrJsonOnly": different, "bytes": sum(sizes.values()), "sizes": sizes, "sha256": hashes}


def main() -> None:
    if not __debug__:
        raise SystemExit("Enable Python assertions to run this audit.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rebuild", action="store_true", help="Also compare isolated renders against public/assets.")
    parser.add_argument("--out", type=Path, help="Write evidence to a new directory under output/.")
    args = parser.parse_args()
    out = args.out
    if args.rebuild and out is None:
        out = ART / datetime.now(timezone.utc).strftime("reproduction-%Y%m%d-%H%M%S")
    if out is not None:
        out = out.resolve()
        if not out.is_relative_to((ROOT / "output").resolve()):
            raise SystemExit("Evidence must be inside the project output directory.")
        out.mkdir(parents=True, exist_ok=False)
    report = {
        "python": python_version(), "numpy": np.__version__, "pillow": PIL.__version__,
        "portraits": check_portraits(), "props": check_props(), "treasures": check_treasures(),
        "scenery": check_scenery(),
    }
    if args.rebuild:
        report["reproduction"] = rebuild(out)
    if out is not None:
        (out / "art-assets.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
