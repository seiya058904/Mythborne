"""Audit all public/assets image & audio sizes, decoded RGBA memory, and GlEngine texture budget."""
from __future__ import annotations
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'public' / 'assets'
OUT = ROOT / 'output' / 'v61' / 'perf' / 'assets_audit.json'
OUT.parent.mkdir(parents=True, exist_ok=True)


def image_dimensions(p: Path) -> tuple[int, int]:
    data = p.read_bytes()
    ext = p.suffix.lower()
    if ext == '.png':
        if data[:8] != b'\x89PNG\r\n\x1a\n':
            return (0, 0)
        w, h = struct.unpack('>II', data[16:24])
        return (w, h)
    if ext == '.webp':
        # RIFF....WEBP then VP8 / VP8L / VP8X
        if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
            return (0, 0)
        chunk = data[12:16]
        if chunk == b'VP8X':
            w = 1 + int.from_bytes(data[24:27], 'little')
            h = 1 + int.from_bytes(data[27:30], 'little')
            return (w, h)
        if chunk == b'VP8L':
            b0, b1, b2, b3 = data[21:25]
            w = 1 + (((b1 & 0x3F) << 8) | b0)
            h = 1 + (((b3 & 0x0F) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6))
            return (w, h)
        if chunk == b'VP8 ':
            # Keyframe header at byte 20 + 6
            w = struct.unpack('<H', data[26:28])[0] & 0x3FFF
            h = struct.unpack('<H', data[28:30])[0] & 0x3FFF
            return (w, h)
    return (0, 0)


def mip_bytes(w: int, h: int, mip: bool) -> int:
    if not w or not h:
        return 0
    total = 0
    cw, ch = w, h
    while True:
        total += cw * ch * 4
        if not mip or (cw == 1 and ch == 1):
            break
        cw = max(1, cw >> 1)
        ch = max(1, ch >> 1)
    return total


# Mirror glEngine.ts classification
BATTLE_SHEETS = {
    'incarnations': (6, 6, 2), 'epiphanies': (5, 6, 2), 'brushfire': (6, 3, 4),
    'heavens': (2, 4, 3), 'origins': (2, 4, 3), 'immortality': (2, 4, 3),
    'abyss': (2, 4, 3), 'firmament': (2, 4, 3), 'gestures': (1, 4, 2),
    'brocade': (1, 4, 6), 'streaks': (1, 12, 7), 'sacraments': (6, 4, 1),
    'strikes': (4, 4, 2), 'assault': (4, 4, 2), 'companions': (4, 3, 1),
    'offerings': (4, 4, 2), 'tablets': (5, 6, 2), 'instruments': (4, 4, 2),
    'hunters': (4, 4, 2), 'terraces': (3, 4, 2), 'leaves': (6, 4, 1),
}
ARMOURY_SHEETS = {'axes', 'glaives', 'swords', 'poles', 'arsenal', 'tempest', 'edicts'}
DEFERRED_UI = {'portal', 'skyarchive', 'caskets', 'ascension', 'invocations', 'votives'}
PERMANENT_CORE = {
    'scenes/life.png', 'cards_atlas.png', 'ui/aureoles.png',
    'cards_mask_atlas.png', 'fx_atlas.png', 'card_back.png', 'card_back_mask.png',
    'treasures_atlas.png', 'treasures_mask_atlas.png', 'props_atlas.png',
}


def classify(rel: str, w: int, h: int) -> dict:
    name = Path(rel).stem
    if rel in PERMANENT_CORE:
        return {'bucket': 'gl_permanent', 'mip': False, 'vram_high': mip_bytes(w, h, False)}
    if rel.startswith('ui/') and rel.endswith('.webp') and name in BATTLE_SHEETS:
        cols, rows, mat = BATTLE_SHEETS[name]
        if mat in (1, 2, 3):
            cw, ch = w // cols, h // rows
            mip = mat <= 2
            return {
                'bucket': 'gl_evictable_cell',
                'material': mat,
                'cells': cols * rows,
                'cell_dims': [cw, ch],
                'mip': mip,
                'cell_vram': mip_bytes(cw, ch, mip),
                'decoded_bitmap_ram': w * h * 4,
            }
        else:
            mip = (name == 'brocade')
            return {'bucket': 'gl_permanent', 'material': mat, 'mip': mip, 'vram_high': mip_bytes(w, h, mip)}
    if rel.startswith('ui/') and rel.endswith('.png') and name in ARMOURY_SHEETS:
        rw, rh = round(w * 0.745), round(h * 0.745)
        return {'bucket': 'gl_permanent_armoury', 'mip': True, 'vram_high': mip_bytes(rw, rh, True)}
    if rel.startswith('ui/') and rel.endswith('.png') and name in DEFERRED_UI:
        return {'bucket': 'gl_evictable_panel', 'mip': False, 'vram_high': mip_bytes(w, h, False)}
    if rel.startswith('scenes/') and rel != 'scenes/life.png':
        return {'bucket': 'gl_evictable_scene', 'mip': False, 'vram_high': mip_bytes(w, h, False)}
    if rel.startswith('ui/oaths/'):
        return {'bucket': 'gl_evictable_oath', 'mip': True, 'vram_high': mip_bytes(w, h, True)}
    if rel.endswith(('.png', '.webp')):
        return {'bucket': 'css_only_image', 'mip': False, 'decoded_ram': w * h * 4}
    return {'bucket': 'non_image'}


items = []
for p in sorted(ASSETS.rglob('*')):
    if not p.is_file():
        continue
    rel = p.relative_to(ASSETS).as_posix()
    size = p.stat().st_size
    w, h = image_dimensions(p) if p.suffix.lower() in ('.png', '.webp') else (0, 0)
    info = classify(rel, w, h)
    items.append({'path': rel, 'diskBytes': size, 'w': w, 'h': h, **info})

# Summarize
summary = {}
for it in items:
    b = it['bucket']
    s = summary.setdefault(b, {'count': 0, 'diskBytes': 0, 'vramHigh': 0, 'decodedRam': 0})
    s['count'] += 1
    s['diskBytes'] += it['diskBytes']
    s['vramHigh'] += it.get('vram_high', 0)
    s['decodedRam'] += it.get('decoded_bitmap_ram', it.get('decoded_ram', 0))

OUT.write_text(json.dumps({'summary': summary, 'items': items}, indent=2, ensure_ascii=False) + '\n', encoding='utf8')

print('=== ASSET BUCKET SUMMARY ===')
for b, s in sorted(summary.items(), key=lambda kv: -(kv[1]['vramHigh'] + kv[1]['decodedRam'])):
    print(f"  {b:22s} count={s['count']:3d} | disk={s['diskBytes']/1048576:6.2f} MiB | vramHigh={s['vramHigh']/1048576:6.2f} MiB | decodedRAM={s['decodedRam']/1048576:6.2f} MiB")

print('\n=== TOP GL_PERMANENT TEXTURES (VRAM High) ===')
for it in sorted([x for x in items if x['bucket'].startswith('gl_permanent')], key=lambda x: -x.get('vram_high', 0)):
    print(f"  {it['path']:32s} {it['w']:4d}x{it['h']:<4d} mip={str(it['mip']):5s} vram={it['vram_high']/1048576:6.2f} MiB  disk={it['diskBytes']/1024:7.1f} KiB")

print('\n=== GL_EVICTABLE SCENES & PANELS ===')
for it in sorted([x for x in items if x['bucket'] in ('gl_evictable_scene', 'gl_evictable_panel')], key=lambda x: -x.get('vram_high', 0))[:15]:
    print(f"  {it['path']:32s} {it['w']:4d}x{it['h']:<4d} vram={it['vram_high']/1048576:6.2f} MiB  disk={it['diskBytes']/1024:7.1f} KiB")

print('\n=== GL_EVICTABLE BATTLE SHEETS (Decoded ImageBitmap RAM & per-cell VRAM) ===')
for it in sorted([x for x in items if x['bucket'] == 'gl_evictable_cell'], key=lambda x: -x.get('decoded_bitmap_ram', 0)):
    print(f"  {it['path']:26s} {it['w']:4d}x{it['h']:<4d} bitmapRAM={it['decoded_bitmap_ram']/1048576:6.2f} MiB | cell {it['cell_dims'][0]}x{it['cell_dims'][1]} vram={it['cell_vram']/1024:6.1f} KiB")

print('\n=== TOP CSS-ONLY IMAGES (decoded RGBA RAM) ===')
for it in sorted([x for x in items if x['bucket'] == 'css_only_image'], key=lambda x: -x.get('decoded_ram', 0))[:15]:
    print(f"  {it['path']:32s} {it['w']:4d}x{it['h']:<4d} ram={it['decoded_ram']/1048576:6.2f} MiB  disk={it['diskBytes']/1024:7.1f} KiB")
