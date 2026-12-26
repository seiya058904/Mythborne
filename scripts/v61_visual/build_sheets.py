#!/usr/bin/env python3
"""Build labeled high-resolution PIL contact sheets for rapid visual QA scanning,
so every hero, boss, and UI viewport can be visually inspected thoroughly before zooming into full-res frames.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]


def make_sheet(items: list[tuple[str, Path]], out_path: Path, cols: int = 3, tile_w: int = 560, tile_h: int = 320):
    if not items:
        return
    rows = (len(items) + cols - 1) // cols
    pad = 10
    header_h = 26
    canvas = Image.new('RGB', (cols * (tile_w + pad) + pad, rows * (tile_h + header_h + pad) + pad), (18, 22, 26))
    draw = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 15)
    except Exception:
        font = ImageFont.load_default()

    for idx, (label, path) in enumerate(items):
        if not path.is_file():
            continue
        r, c = divmod(idx, cols)
        x = pad + c * (tile_w + pad)
        y = pad + r * (tile_h + header_h + pad)
        draw.rectangle([x, y, x + tile_w, y + header_h], fill=(32, 38, 46))
        draw.text((x + 6, y + 4), label[:68], fill=(242, 226, 184), font=font)
        with Image.open(path) as im:
            im = im.convert('RGB')
            im.thumbnail((tile_w, tile_h), Image.Resampling.LANCZOS)
            ox = x + (tile_w - im.width) // 2
            oy = y + header_h + (tile_h - im.height) // 2
            canvas.paste(im, (ox, oy))
        draw.rectangle([x, y, x + tile_w, y + header_h + tile_h], outline=(70, 82, 95), width=1)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format='JPEG', quality=90)
    print(f'Saved sheet {out_path.relative_to(ROOT)} ({len(items)} tiles, {canvas.width}x{canvas.height})', flush=True)


def build_ui_sheets(ui_root: Path, sheets_dir: Path):
    for vp_dir in sorted(p for p in ui_root.iterdir() if p.is_dir()):
        shots = sorted(p for p in vp_dir.glob('*.jpg') if p.name != 'ERROR.jpg')
        if not shots:
            continue
        # Portrait viewports get taller tiles
        with Image.open(shots[0]) as sample:
            portrait = sample.height > sample.width
        tw, th, cols = (320, 620, 4) if portrait else (540, 320, 3)
        # Split into sheets of max 12 (or 8 for portrait) so every tile stays crisp and readable
        batch = 8 if portrait else 9
        for i in range(0, len(shots), batch):
            chunk = [(f"{vp_dir.name} / {p.stem}", p) for p in shots[i:i + batch]]
            make_sheet(chunk, sheets_dir / f'ui_{vp_dir.name}_p{i // batch + 1}.jpg', cols=cols, tile_w=tw, tile_h=th)


def build_cast_sheets(cast_dir: Path, sheets_dir: Path, prefix: str = 'cast'):
    jsons = sorted(cast_dir.glob('*.json'))
    if not jsons:
        return
    # Group 3 frames per hero: cut, hit1/swing1, after1/wave -> 1 hero per row (3 cols), 4 heroes per sheet (12 tiles)
    rows_items = []
    for jf in jsons:
        data = json.loads(jf.read_text(encoding='utf8'))
        name = data['profile']['name']
        frames = data['frames']
        by_cue = {f.get('cue'): f for f in frames if f.get('cue')}
        ov_cnt = sum(bool(f.get('overlap')) for f in frames)
        pick = []
        for candidates in (['cut', 'intro', 'rise'], ['swing1', 'hit1', 'rush1'], ['after1', 'wave', 'recover', 'hit2']):
            chosen = next((by_cue[c] for c in candidates if c in by_cue), None)
            if not chosen and frames:
                chosen = frames[min(len(pick), len(frames) - 1)]
            if chosen:
                tag = f"{name} [{chosen.get('cue') or chosen['tick']}]" + (f" OV={ov_cnt}" if ov_cnt else "")
                pick.append((tag, cast_dir / chosen['file']))
        while len(pick) < 3 and frames:
            pick.append((f"{name} [end]", cast_dir / frames[-1]['file']))
        rows_items.append(pick[:3])

    # Detect aspect from first frame
    first_img = rows_items[0][0][1]
    with Image.open(first_img) as sample:
        portrait = sample.height > sample.width
    tw, th = (340, 680) if portrait else (560, 315)
    per_sheet = 3 if portrait else 4
    for i in range(0, len(rows_items), per_sheet):
        flat = [item for row in rows_items[i:i + per_sheet] for item in row]
        make_sheet(flat, sheets_dir / f'{prefix}_g{i // per_sheet + 1}.jpg', cols=3, tile_w=tw, tile_h=th)


def build_live_sheets(live_dir: Path, sheets_dir: Path):
    for sc_dir in sorted(p for p in live_dir.iterdir() if p.is_dir()):
        shots = sorted(sc_dir.glob('*.jpg'))
        if not shots:
            continue
        with Image.open(shots[0]) as sample:
            portrait = sample.height > sample.width
        tw, th, cols = (320, 620, 4) if portrait else (560, 315, 3)
        batch = 8 if portrait else 9
        for i in range(0, len(shots), batch):
            chunk = [(f"{sc_dir.name} / {p.stem}", p) for p in shots[i:i + batch]]
            make_sheet(chunk, sheets_dir / f'{sc_dir.name}_p{i // batch + 1}.jpg', cols=cols, tile_w=tw, tile_h=th)


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    vis = ROOT / 'output' / 'v61' / 'visual'
    sheets = vis / 'sheets'
    if mode in ('ui', 'all'):
        ui_root = vis / 'v60_baseline' / 'ui'
        if ui_root.is_dir():
            build_ui_sheets(ui_root, sheets)
    if mode in ('cast', 'all'):
        for sub, pref in [
            (vis / 'v60_baseline' / 'battle' / 'cast_26' / '1280x720', 'cast26_1280'),
            (vis / 'v60_baseline' / 'battle' / 'cast_boss_p2' / '1280x720', 'boss_p2_1280'),
            (vis / 'v60_baseline' / 'battle' / 'cast_portrait' / '390x844', 'cast_390'),
        ]:
            if sub.is_dir():
                build_cast_sheets(sub, sheets, prefix=pref)
    if mode in ('live', 'all'):
        live_root = vis / 'v60_baseline' / 'battle' / 'live'
        if live_root.is_dir():
            build_live_sheets(live_root, sheets)
