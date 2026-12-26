#!/usr/bin/env python3
"""
Extract and optimize Mythborne V6.1 real visual assets into compact WebP data URIs
for 100% offline self-contained embedding in Mythborne-V6.1-Research-Report.html.

Assets extracted:
  1. 26 playable heroes (initial + awakened = 52) + 5 bosses from cards_atlas.png (192x224 WebP)
  2. 24 treasures from public/assets/treasures/*.png (64x64 WebP)
  3. Curated visual QA Before (V6.0) + auto-detected After (V6.1) + UI showcase screenshots
"""

import base64
import io
import json
import os
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CACHE_DIR = Path(__file__).resolve().parent / "_asset_cache"
CACHE_DIR.mkdir(parents=True, exist_ok=True)

HERO_IDS = [
    "pangu", "nuwa", "fuxi", "yuanshi", "tongtian", "laojun",
    "sun_wukong", "nezha", "yang_jian", "xingtian", "hou_yi", "baize",
    "hong_haier", "tieshan", "yunxiao", "zhao_gongming", "guanyin",
    "wen_zhong", "niu_mowang", "tang_sanzang",
    "zhu_bajie", "sha_wujing", "ao_bing", "jiang_ziya", "shen_gongbao", "leizhenzi",
]
BOSS_IDS = ["boss_aobing", "boss_niumowang", "boss_lijing", "boss_wenzhong", "boss_luohou"]


def pil_to_webp_uri(img: Image.Image, quality: int = 78, method: int = 5) -> tuple[str, int]:
    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=quality, method=method)
    raw = buf.getvalue()
    uri = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
    return uri, len(raw)


def extract_portraits() -> dict:
    atlas_img_path = ROOT / "public" / "assets" / "cards_atlas.png"
    atlas_json_path = ROOT / "public" / "assets" / "cards_atlas.json"
    oaths_dir = ROOT / "public" / "assets" / "ui" / "oaths"

    atlas = Image.open(atlas_img_path)
    meta = json.loads(atlas_json_path.read_text(encoding="utf-8"))
    frames = meta.get("frames", meta)

    out = {"heroes": {}, "bosses": {}, "stats": {"count": 0, "totalBytes": 0}}

    def grab(key: str, fallback_name: str, q: int = 70) -> tuple[str, int]:
        if key in frames:
            f = frames[key]
            crop = atlas.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"])).convert("RGB")
            crop = crop.resize((168, 196), Image.Resampling.LANCZOS)
            return pil_to_webp_uri(crop, quality=q)
        fb = oaths_dir / f"{fallback_name}.webp"
        if fb.exists():
            im = Image.open(fb).convert("RGBA")
            im.thumbnail((224, 224), Image.Resampling.LANCZOS)
            return pil_to_webp_uri(im, quality=q)
        return "", 0

    for hid in HERO_IDS:
        u_init, b_init = grab(hid, hid, q=70)
        u_awak, b_awak = grab(f"{hid}_awakened", f"{hid}_awakened", q=70)
        out["heroes"][hid] = {"initial": u_init, "awakened": u_awak}
        out["stats"]["count"] += (1 if u_init else 0) + (1 if u_awak else 0)
        out["stats"]["totalBytes"] += b_init + b_awak

    for bid in BOSS_IDS:
        u_boss, b_boss = grab(bid, bid, q=68)
        out["bosses"][bid] = u_boss
        out["stats"]["count"] += 1 if u_boss else 0
        out["stats"]["totalBytes"] += b_boss

    (CACHE_DIR / "portraits.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out["stats"]


def extract_treasures() -> dict:
    tdir = ROOT / "public" / "assets" / "treasures"
    out = {"treasures": {}, "stats": {"count": 0, "totalBytes": 0}}
    for png in sorted(tdir.glob("*.png")):
        im = Image.open(png).convert("RGBA")
        uri, sz = pil_to_webp_uri(im, quality=86, method=6)
        out["treasures"][png.stem] = uri
        out["stats"]["count"] += 1
        out["stats"]["totalBytes"] += sz

    (CACHE_DIR / "treasures.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out["stats"]


def compress_screenshot(src: Path, max_w: int = 920, max_h: int = 680, quality: int = 74) -> tuple[str, int, int, int]:
    im = Image.open(src).convert("RGB")
    orig_w, orig_h = im.size
    im.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
    w, h = im.size
    uri, sz = pil_to_webp_uri(im, quality=quality, method=5)
    return uri, sz, w, h


def find_after_match(before_rel: str, after_root: Path) -> Path | None:
    if not after_root.exists():
        return None
    # Map output/v61/visual/v60_baseline/<subpath> -> output/v61/visual/v61_after/<subpath>
    norm = before_rel.replace("\\", "/")
    marker = "v60_baseline/"
    if marker in norm:
        sub = norm.split(marker, 1)[1]
        cand = after_root / sub
        if cand.exists():
            return cand
        # Try same filename inside same viewport folder
        cand_png = cand.with_suffix(".png")
        if cand_png.exists():
            return cand_png
        cand_webp = cand.with_suffix(".webp")
        if cand_webp.exists():
            return cand_webp
    # Fallback search by basename + viewport directory name
    p = Path(norm)
    vp = p.parent.name
    stem = p.stem
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        hits = list(after_root.rglob(f"{vp}/{stem}{ext}"))
        if hits:
            return hits[0]
    return None


def extract_screenshots() -> dict:
    manifest_path = ROOT / "output" / "v61" / "visual" / "v60_baseline" / "curated_manifest.json"
    after_root = ROOT / "output" / "v61" / "visual" / "v61_after"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}

    # Curated primary visual comparison cases (10 key distinct defects + showcase)
    selected_keys = [
        ("VIS-001", "1366x768"),
        ("VIS-001", "320x568"),
        ("VIS-002", "844x390"),
        ("VIS-002", "1366x768"),
        ("VIS-003", "320x568"),
        ("VIS-004", "1366x768"),
        ("VIS-005", "768x1024"),
        ("VIS-006", "390x844"),
        ("VIS-007", "1366x768"),
        ("VIS-008", "390x844"),
        ("VIS-009", "390x844"),
        ("VIS-010", "844x390"),
        ("VIS-011", "320x568"),
        ("VIS-012", "1280x720"),
        ("VIS-014", "390x844"),
    ]
    live_after_overrides = {
        ("VIS-002", "844x390"): after_root / "battle" / "live" / "live_t4_844x390_2x_lijing" / "04_r1_busy_10.jpg",
        ("VIS-002", "1366x768"): after_root / "battle" / "live" / "live_t3_1366_2x_niumowang" / "03_r1_busy_10.jpg",
        ("VIS-012", "1280x720"): after_root / "battle" / "cast_boss_p2" / "1280x720" / "boss_aobing-ultimate-0-0374-wave.jpg",
    }

    comparisons = []
    total_bytes = 0
    after_found = 0
    seen = set()

    for item in manifest.get("curatedComparisons", []):
        pair_key = (item.get("issueId"), item.get("viewport"))
        if pair_key not in selected_keys or pair_key in seen:
            continue
        seen.add(pair_key)
        b_rel = item["before"]
        b_path = ROOT / b_rel
        if not b_path.exists():
            continue
        b_uri, b_sz, bw, bh = compress_screenshot(b_path, max_w=820, max_h=580, quality=66)
        total_bytes += b_sz

        a_path = live_after_overrides.get(pair_key)
        if not (a_path and a_path.exists()):
            a_path = find_after_match(b_rel, after_root)
        a_uri = ""
        a_rel = ""
        if a_path and a_path.exists():
            a_uri, a_sz, _, _ = compress_screenshot(a_path, max_w=820, max_h=580, quality=68)
            total_bytes += a_sz
            a_rel = str(a_path.relative_to(ROOT)).replace("\\", "/")
            after_found += 1

        comparisons.append({
            "issueId": item["issueId"],
            "title": item["title"],
            "viewport": item["viewport"],
            "beforePath": b_rel,
            "afterPath": a_rel,
            "width": bw,
            "height": bh,
            "beforeUri": b_uri,
            "afterUri": a_uri,
        })

    # Explicitly extract signature V6.1 feature showcase shots (Recommender 3 modes + richText + Status Inspect + Power Ledger)
    feature_map = [
        ("rec_best", "V6.1 推荐引擎 · 当前最优 (1366×768)", after_root / "ui" / "1366x768" / "rec_endgame_best_owned.jpg"),
        ("rec_counter", "V6.1 推荐引擎 · 关卡针对 (1366×768)", after_root / "ui" / "1366x768" / "rec_endgame_stage_counter.jpg"),
        ("rec_meta", "V6.1 推荐引擎 · 全图鉴巅峰榜 (1366×768)", after_root / "ui" / "1366x768" / "rec_endgame_meta_top.jpg"),
        ("copy_nuwa", "V6.1 richText 语义高亮 · 女娲详情 (1366×768)", after_root / "ui" / "1366x768" / "08_hero_nuwa_detail.jpg"),
        ("copy_inspect", "V6.1 战斗战阵详情与状态提示 (1366×768)", after_root / "ui" / "1366x768" / "19b_battle_inspect_modal.jpg"),
        ("copy_power", "V6.1 战力明细与新术语口径 (1920×1080)", after_root / "ui" / "1920x1080" / "06_power_modal.jpg"),
    ]
    feature_shots = {}
    for key, label, fp in feature_map:
        if fp.exists():
            uri, sz, w, h = compress_screenshot(fp, max_w=820, max_h=540, quality=68)
            total_bytes += sz
            feature_shots[key] = {
                "key": key,
                "label": label,
                "path": str(fp.relative_to(ROOT)).replace("\\", "/"),
                "width": w,
                "height": h,
                "uri": uri,
            }

    # Include 3 signature showcase baselines for Executive / Recommender / Copy context
    showcase = {}
    sb = manifest.get("showcaseBaselines", {})
    for sk in ("campaignDesktop", "battleManualDesktop", "settlementDesktop"):
        rel = sb.get(sk)
        if not rel:
            continue
        p = ROOT / rel
        a_p = find_after_match(rel, after_root)
        chosen = a_p if (a_p and a_p.exists()) else p
        if chosen.exists():
            uri, sz, w, h = compress_screenshot(chosen, max_w=860, max_h=540, quality=66)
            total_bytes += sz
            showcase[sk] = {
                "path": str(chosen.relative_to(ROOT)).replace("\\", "/"),
                "isV61": bool(a_p and a_p.exists()),
                "width": w,
                "height": h,
                "uri": uri,
            }

    out = {
        "hasV61AfterDir": after_root.exists(),
        "afterMatchesFound": after_found,
        "comparisons": comparisons,
        "featureShots": feature_shots,
        "showcase": showcase,
        "stats": {
            "comparisonCount": len(comparisons),
            "afterMatchesFound": after_found,
            "featureCount": len(feature_shots),
            "showcaseCount": len(showcase),
            "totalBytes": total_bytes,
        },
    }
    (CACHE_DIR / "screenshots.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out["stats"]


def main():
    p_stats = extract_portraits()
    t_stats = extract_treasures()
    s_stats = extract_screenshots()
    summary = {
        "portraits": p_stats,
        "treasures": t_stats,
        "screenshots": s_stats,
        "grandTotalRawBytes": p_stats["totalBytes"] + t_stats["totalBytes"] + s_stats["totalBytes"],
    }
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
