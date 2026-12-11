"""Generate warm-toned PNG icons for GitHub Warm Theme at 16, 48, and 128 px."""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ICONS_DIR = ROOT / "public" / "icons"


def draw_icon(size: int) -> Image.Image:
    # Render at 4x scale and downsample for crisp anti-aliased edges.
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Outer warm terracotta/parchment badge
    pad = max(2, s // 16)
    radius = s // 4
    draw.rounded_rectangle(
        [pad, pad, s - pad - 1, s - pad - 1],
        radius=radius,
        fill="#F7F3EB",
        outline="#B66B45",
        width=max(scale, s // 14),
    )

    # Inner warm sun/ember arc + code brackets motif
    cx = s // 2
    cy = s // 2

    # Warm terracotta circle core
    r_dot = int(s * 0.24)
    draw.ellipse(
        [cx - r_dot, cy - r_dot, cx + r_dot, cy + r_dot],
        fill="#B66B45",
    )

    # Soft ivory highlight crescent inside circle
    r_inner = int(s * 0.11)
    offset = int(s * 0.05)
    draw.ellipse(
        [
            cx - r_inner - offset,
            cy - r_inner - offset,
            cx + r_inner - offset,
            cy + r_inner - offset,
        ],
        fill="#FBF8F2",
    )

    # Left & right subtle bracket strokes for larger icons
    if size >= 48:
        stroke = max(scale, s // 18)
        bx_left = int(s * 0.20)
        bx_right = int(s * 0.80)
        by_top = int(s * 0.34)
        by_bot = int(s * 0.66)
        tip = int(s * 0.07)

        draw.line(
            [(bx_left + tip, by_top), (bx_left, cy), (bx_left + tip, by_bot)],
            fill="#38332D",
            width=stroke,
            joint="curve",
        )
        draw.line(
            [(bx_right - tip, by_top), (bx_right, cy), (bx_right - tip, by_bot)],
            fill="#38332D",
            width=stroke,
            joint="curve",
        )

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    for size in (16, 48, 128):
        out = ICONS_DIR / f"icon-{size}.png"
        draw_icon(size).save(out, format="PNG")
        print(f"Generated {out} ({size}x{size})")


if __name__ == "__main__":
    main()
