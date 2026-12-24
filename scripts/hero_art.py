"""Native-size artwork for the two-hero trial. Original artists remain available."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "art" / "hero-trial"
PORTRAITS = {"nezha", "nezha_awakened", "sun_wukong", "sun_wukong_awakened"}
SPRITES = {
    f"prop_{hero}_{layer}{form}"
    for hero in ("nezha", "wukong")
    for layer in ("avatar", "grip")
    for form in ("", "_awakened")
}


def load(key):
    height = 168 if key.startswith("prop_nezha_") else 224
    with Image.open(ROOT / (key + ".png")) as source:
        if source.size != (192, height):
            raise ValueError(f"Unexpected atlas cell size for {key}: {source.size}")
        return source.convert("RGBA")
