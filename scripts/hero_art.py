"""Native cells for portraits and the independently animated battle figures."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "art"
ACTORS = {
    "nezha": (192, 168),
    "wukong": (192, 224),
    "yangjian": (168, 188),
    "pangu": (192, 224),
    "yuanshi": (168, 188),
    "tongtian": (192, 192),
}


def load(key):
    # Keep the four approved trial portraits and their actor layers intact.
    original = key.startswith(("nezha", "sun_wukong", "prop_nezha_", "prop_wukong_"))
    folder = ROOT / ("hero-trial" if original else "deities")
    expected = ACTORS[key.split("_")[1]] if key.startswith("prop_") else (192, 224)
    with Image.open(folder / (key + ".png")) as source:
        if source.size != expected:
            raise ValueError(f"Unexpected cell size for {key}: {source.size}, expected {expected}")
        return source.convert("RGBA")
