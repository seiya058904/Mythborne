#!/usr/bin/env python3
"""
Extract selected CC0-1.0 pixel-art FX spritesheets and SFX from OpenDuelyst
into a compact, self-contained Mythborne FX texture atlas + audio folder.
Source: https://github.com/open-duelyst/duelyst (CC0-1.0 Universal)
"""
from __future__ import annotations

import json
import plistlib
import re
import shutil
from pathlib import Path
from PIL import Image

DUELYST_DIR = Path(r"D:\xia zai\AI project\Mythborne-Refs\duelyst\app\resources")
OUT_ASSETS = Path(r"D:\xia zai\AI project\Mythborne\public\assets")
# Correct project path:
PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUT_ASSETS = PROJECT_ROOT / "public" / "assets"
OUT_SFX = OUT_ASSETS / "sfx"

FX_SELECTIONS = [
    ("lotus_flame", "fx_f2_eightgates_bluelotus", 16, 128),
    ("blade_storm", "fx_bladestorm", 16, 128),
    ("cross_slash", "fx_crossslash", 14, 128),
    ("fire_slash", "fx_fireslash", 14, 128),
    ("phoenix_fire", "fx_f2_phoenixfire", 14, 128),
    ("fire_impact", "fx_fireimpact", 14, 112),
    ("thunder_burst", "fx_explosionyellowelectrical", 14, 128),
    ("sun_bloom", "fx_f1_sunbloom", 14, 128),
    ("water_splash", "fx_bluewatersplash", 14, 112),
    ("cleanse_wave", "fx_cleanse", 14, 112),
    ("buff_aura", "fx_buff", 12, 96),
    ("fire_tornado", "fx_firetornado", 14, 128),
    ("beam_laser", "fx_beamlaser", 12, 128),
    ("chain_lightning", "fx_chainlightning", 12, 96),
]

SFX_SELECTIONS = {
    "ui_select": "sfx_ui_select.m4a",
    "ui_hover": "sfx_ui_menu_hover.m4a",
    "ui_tab": "sfx_ui_tab_in.m4a",
    "ui_swoosh": "sfx_ui_panel_swoosh_enter.m4a",
    "ui_error": "sfx_ui_error.m4a",
    "your_turn": "sfx_ui_yourturn_1.m4a",
    "pack_hum": "sfx_ui_booster_humming_head.m4a",
    "pack_explode": "sfx_ui_booster_packexplode.m4a",
    "reveal_0": "sfx_loot_crate_card_reward_reveal_0.m4a",
    "reveal_1": "sfx_loot_crate_card_reward_reveal_1.m4a",
    "reveal_2": "sfx_loot_crate_card_reward_reveal_2.m4a",
    "reveal_3": "sfx_loot_crate_card_reward_reveal_3.m4a",
    "reveal_4": "sfx_loot_crate_card_reward_reveal_4.m4a",
    "atk_swing": "sfx_f1_general_attack_swing.m4a",
    "atk_impact": "sfx_f1_general_attack_impact.m4a",
    "hit_heavy": "sfx_f1general_hit_1.m4a",
    "skill_thunder": "sfx_spell_heavenstrike.m4a",
    "skill_fire": "sfx_spell_phoenixfire.m4a",
    "skill_blade": "sfx_spell_bladebreaker.m4a",
    "skill_shield": "sfx_spell_forcebarrier.m4a",
    "skill_heal": "sfx_spell_heal.m4a",
    "skill_cosmic": "sfx_spell_starsfury.m4a",
    "skill_void": "sfx_spell_voidpulse.m4a",
    "skill_water": "sfx_spell_spiraltechnique.m4a",
}

RECT_RE = re.compile(r"\{\{(\-?\d+),(\-?\d+)\},\{(\d+),(\d+)\}\}")


def parse_rect(s: str) -> tuple[int, int, int, int]:
    m = RECT_RE.search(s)
    if not m:
        raise ValueError(f"Cannot parse plist rect: {s}")
    return int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4))


def extract_fx_atlas() -> None:
    OUT_ASSETS.mkdir(parents=True, exist_ok=True)
    clips: dict[str, list[dict]] = {}
    crops: list[tuple[str, int, Image.Image]] = []

    for clip_id, base_name, max_frames, max_dim in FX_SELECTIONS:
        plist_path = DUELYST_DIR / "fx" / f"{base_name}.plist"
        png_path = DUELYST_DIR / "fx" / f"{base_name}.png"
        if not plist_path.exists() or not png_path.exists():
            print(f"[WARN] Missing FX: {base_name}")
            continue

        with open(plist_path, "rb") as f:
            pl = plistlib.load(f)
        sheet = Image.open(png_path).convert("RGBA")
        frames_dict = pl.get("frames", {})
        sorted_keys = sorted(frames_dict.keys())

        # Subsample evenly if sheet has > max_frames
        if len(sorted_keys) > max_frames:
            idxs = [
                round(i * (len(sorted_keys) - 1) / (max_frames - 1))
                for i in range(max_frames)
            ]
            # deduplicate while preserving order
            seen = set()
            chosen = []
            for idx in idxs:
                if idx not in seen:
                    seen.add(idx)
                    chosen.append(sorted_keys[idx])
            sorted_keys = chosen

        clip_frames: list[Image.Image] = []
        for k in sorted_keys:
            fd = frames_dict[k]
            x, y, w, h = parse_rect(fd["frame"])
            rotated = bool(fd.get("rotated", False))
            if rotated:
                crop = sheet.crop((x, y, x + h, y + w)).transpose(Image.ROTATE_90)
            else:
                crop = sheet.crop((x, y, x + w, y + h))
            # Skip completely empty trailing frames if not first
            bbox = crop.getbbox()
            if bbox is None and len(clip_frames) > 0:
                continue
            # Scale down strictly with NEAREST if frame is huge (> max_dim)
            cw, ch = crop.size
            if max(cw, ch) > max_dim:
                scale = max_dim / max(cw, ch)
                nw = max(8, int(round(cw * scale)))
                nh = max(8, int(round(ch * scale)))
                crop = crop.resize((nw, nh), Image.NEAREST)
            clip_frames.append(crop)

        for fi, im in enumerate(clip_frames):
            crops.append((clip_id, fi, im))
        clips[clip_id] = [{} for _ in clip_frames]

    # Simple shelf-packing into a power-of-two friendly atlas width (1024)
    ATLAS_W = 1024
    PAD = 2
    # Sort shelves by height descending for dense packing
    indexed = sorted(crops, key=lambda item: (-item[2].height, -item[2].width))
    placements: list[tuple[str, int, int, int, int, int, Image.Image]] = []
    cur_x = PAD
    cur_y = PAD
    row_h = 0

    for clip_id, fi, im in indexed:
        w, h = im.size
        if cur_x + w + PAD > ATLAS_W:
            cur_x = PAD
            cur_y += row_h + PAD
            row_h = 0
        placements.append((clip_id, fi, cur_x, cur_y, w, h, im))
        cur_x += w + PAD
        row_h = max(row_h, h)

    atlas_h = cur_y + row_h + PAD
    # Round height up to next multiple of 64
    atlas_h = ((atlas_h + 63) // 64) * 64
    atlas = Image.new("RGBA", (ATLAS_W, atlas_h), (0, 0, 0, 0))

    for clip_id, fi, x, y, w, h, im in placements:
        atlas.paste(im, (x, y))
        clips[clip_id][fi] = {
            "x": x,
            "y": y,
            "w": w,
            "h": h,
            "u0": round(x / ATLAS_W, 6),
            "v0": round(y / atlas_h, 6),
            "u1": round((x + w) / ATLAS_W, 6),
            "v1": round((y + h) / atlas_h, 6),
        }

    atlas_path = OUT_ASSETS / "fx_atlas.png"
    meta_path = OUT_ASSETS / "fx_atlas.json"
    atlas.save(atlas_path, optimize=True)
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "width": ATLAS_W,
                "height": atlas_h,
                "clips": clips,
            },
            f,
            indent=2,
        )
    print(f"[OK] Packed {len(placements)} FX frames across {len(clips)} clips into {atlas_path.name} ({ATLAS_W}x{atlas_h}, {atlas_path.stat().st_size // 1024} KB)")


def extract_sfx() -> None:
    OUT_SFX.mkdir(parents=True, exist_ok=True)
    copied = 0
    total_bytes = 0
    for out_key, src_name in SFX_SELECTIONS.items():
        src = DUELYST_DIR / "sfx" / src_name
        dst = OUT_SFX / f"{out_key}.m4a"
        if not src.exists():
            print(f"[WARN] Missing SFX: {src_name}")
            continue
        shutil.copy2(src, dst)
        copied += 1
        total_bytes += dst.stat().st_size
    print(f"[OK] Copied {copied} CC0 SFX files ({total_bytes // 1024} KB total)")


if __name__ == "__main__":
    extract_fx_atlas()
    extract_sfx()
