"""Generate 440x280 Chrome Web Store small promo tile PNG."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "store-assets"
ICON_PATH = ROOT / "public" / "icons" / "icon-128.png"


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    w, h = 440, 280
    img = Image.new("RGBA", (w, h), "#F7F3EB")
    draw = ImageDraw.Draw(img)

    # Subtle secondary header strip & warm border
    draw.rectangle([0, 0, w, 58], fill="#F0EADF")
    draw.line([(0, 58), (w, 58)], fill="#E4DBCE", width=2)

    # Decorative warm card preview on right
    draw.rounded_rectangle([240, 82, 412, 246], radius=12, fill="#FBF8F2", outline="#E4DBCE", width=2)
    draw.rounded_rectangle([258, 102, 394, 114], radius=5, fill="#38332D")
    draw.rounded_rectangle([258, 126, 362, 134], radius=4, fill="#756C61")
    draw.rounded_rectangle([258, 148, 394, 214], radius=8, fill="#F1EBDD", outline="#E4DBCE", width=1)
    draw.rounded_rectangle([270, 162, 314, 170], radius=4, fill="#B66B45")
    draw.rounded_rectangle([322, 162, 376, 170], radius=4, fill="#38332D")
    draw.rounded_rectangle([270, 182, 356, 190], radius=4, fill="#66845D")
    draw.rounded_rectangle([270, 198, 336, 206], radius=4, fill="#B68A48")

    # Swatch bar at bottom of card
    swatches = ["#F7F3EB", "#F0EADF", "#FBF8F2", "#F1EBDD", "#B66B45", "#66845D"]
    for idx, color in enumerate(swatches):
        x0 = 258 + idx * 23
        draw.rounded_rectangle([x0, 224, x0 + 18, 234], radius=3, fill=color, outline="#C4B7A5", width=1)

    # Place extension icon
    if ICON_PATH.exists():
        icon = Image.open(ICON_PATH).convert("RGBA").resize((56, 56), Image.Resampling.LANCZOS)
        img.paste(icon, (28, 90), icon)

    font_title = ImageFont.load_default()
    font_sub = ImageFont.load_default()
    for candidate in (
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
    ):
        if Path(candidate).exists():
            font_title = ImageFont.truetype(candidate, 22)
            font_sub = ImageFont.truetype(candidate, 13)
            break

    draw.text((28, 18), "Warm Paper for GitHub", fill="#38332D", font=font_sub)
    draw.text((28, 160), "GitHub Warm", fill="#38332D", font=font_title)
    draw.text((28, 186), "Theme", fill="#B66B45", font=font_title)
    draw.text((28, 222), "Soft ivory & espresso surfaces", fill="#685F55", font=font_sub)

    out_path = OUT_DIR / "promo-small-440x280.png"
    img.convert("RGB").save(out_path, format="PNG")
    print(f"Generated {out_path} ({w}x{h})")


if __name__ == "__main__":
    main()
