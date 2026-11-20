"""Generates the small image fixtures in tests/fixtures/.

Dev-only helper: the generated files are committed, so this script is only needed to
regenerate them. Requires Python 3.10+ and Pillow (`pip install pillow`).

    python scripts/generate-fixtures.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "tests" / "fixtures"


def two_tone(size: tuple[int, int], top: str, bottom: str, mode: str = "RGB") -> Image.Image:
    """Top half one colour, bottom half another: makes orientation visible."""
    image = Image.new(mode, size, bottom)
    ImageDraw.Draw(image).rectangle((0, 0, size[0], size[1] // 2 - 1), fill=top)
    return image


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    # Opaque PNG, landscape.
    two_tone((200, 100), "#4f46e5", "#f59e0b").save(OUT / "landscape.png", optimize=True)

    # PNG with transparency: transparent background, opaque circle, semi-transparent square.
    alpha = Image.new("RGBA", (120, 120), (0, 0, 0, 0))
    draw = ImageDraw.Draw(alpha)
    draw.ellipse((10, 10, 110, 110), fill=(139, 92, 246, 255))
    draw.rectangle((40, 40, 80, 80), fill=(255, 255, 255, 128))
    alpha.save(OUT / "transparent.png", optimize=True)

    # JPEGs, landscape and portrait.
    two_tone((300, 200), "#10b981", "#ef4444").save(OUT / "photo-landscape.jpg", quality=90)
    two_tone((100, 150), "#0ea5e9", "#facc15").save(OUT / "photo-portrait.jpg", quality=90)

    # JPEG stored 160x80 with EXIF orientation 6 (rotate 90° CW): upright it is 80x160.
    exif = Image.Exif()
    exif[0x0112] = 6
    two_tone((160, 80), "#dc2626", "#2563eb").save(
        OUT / "exif-rotated.jpg", quality=90, exif=exif.tobytes()
    )

    # WEBP: lossy opaque and lossless with alpha.
    two_tone((150, 100), "#f97316", "#14b8a6").save(OUT / "lossy.webp", quality=80)
    alpha.save(OUT / "lossless.webp", lossless=True)

    # Animated WEBP (2 frames): only the first frame is used.
    frames = [Image.new("RGB", (64, 64), colour) for colour in ("#22c55e", "#a855f7")]
    frames[0].save(
        OUT / "animated.webp", save_all=True, append_images=frames[1:], duration=200, loop=0
    )

    # Unsupported format.
    Image.new("RGB", (32, 32), "#64748b").save(OUT / "unsupported.gif")

    # Corrupt JPEG: a valid header followed by garbage.
    valid = (OUT / "photo-landscape.jpg").read_bytes()
    (OUT / "corrupt.jpg").write_bytes(valid[:20] + bytes(range(256)) * 4)

    # Text file renamed to .png, and an empty file.
    (OUT / "not-an-image.png").write_bytes(b"This is plain text, not a PNG image.\n")
    (OUT / "empty.png").write_bytes(b"")


if __name__ == "__main__":
    main()
