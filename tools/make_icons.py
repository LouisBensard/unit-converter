"""Draw the app icon: an equals sign whose two bars are arrows, one each way.

Writes icons/icon.svg and the PNG icons from the same shapes.

Usage:
    python3 tools/make_icons.py    (needs Pillow)
"""

from __future__ import annotations

import logging
from pathlib import Path

from PIL import Image, ImageDraw

logger = logging.getLogger(__name__)

ICONS = Path(__file__).resolve().parent.parent / "site" / "icons"
SUPERSAMPLE = 8

BACKGROUND = "#ff6a3d"
CREAM = "#fff6ee"
PLUM = "#2b1025"

# On a 512 grid. Each arrow is one thick line with round ends: the bar, then half an arrow head.
STROKE = 62
ARROWS = [
    ([(112, 204), (400, 204), (312, 116)], CREAM),
    ([(400, 308), (112, 308), (200, 396)], PLUM),
]


def svg() -> str:
    lines = "".join(
        f'<polyline points="{" ".join(f"{x},{y}" for x, y in points)}" stroke="{color}"/>' for points, color in ARROWS
    )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
        f'<rect width="512" height="512" rx="116" fill="{BACKGROUND}"/>'
        f'<g fill="none" stroke-width="{STROKE}" stroke-linecap="round" stroke-linejoin="round">{lines}</g></svg>\n'
    )


def render(size: int, rounded: bool, inner_scale: float) -> Image.Image:
    """Draw at `size` pixels. Phones round the corners themselves, so home screen icons fill the square."""
    big = size * SUPERSAMPLE
    unit = big / 512
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle([0, 0, big - 1, big - 1], radius=116 * unit if rounded else 0, fill=BACKGROUND)

    half = STROKE / 2 * unit * inner_scale
    for points, color in ARROWS:
        scaled = [tuple((256 + (v - 256) * inner_scale) * unit for v in point) for point in points]
        for start, end in zip(scaled, scaled[1:]):
            draw.line([start, end], fill=color, width=round(half * 2))
        for x, y in scaled:
            draw.ellipse([x - half, y - half, x + half, y + half], fill=color)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    ICONS.mkdir(parents=True, exist_ok=True)
    (ICONS / "icon.svg").write_text(svg())
    outputs = {
        "icon-192.png": (192, True, 1.0),
        "icon-512.png": (512, True, 1.0),
        "icon-maskable-512.png": (512, False, 0.82),
        "apple-touch-icon.png": (180, False, 1.0),
    }
    for name, (size, rounded, inner) in outputs.items():
        icon = render(size, rounded, inner)
        # iOS paints transparent pixels black, so the full-square icons carry no transparency.
        (icon if rounded else icon.convert("RGB")).save(ICONS / name)
        logger.info(f"Wrote {name}")


if __name__ == "__main__":
    main()
