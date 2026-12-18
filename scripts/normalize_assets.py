"""Normalize asset photography to one 4:3 framing and rebuild stale thumbnails."""
import os

from PIL import Image, ImageOps

ROOT = r"C:\Users\anupb\.gemini\antigravity\scratch\buildbench\public\assets"
CARD = (1200, 900)
THUMB = (320, 320)

# thumbnails must come from the corrected main photo, not the old scrape
THUMB_SOURCE = {
    "components/arduino_uno_thumb.jpg": "components/arduino_uno.jpg",
    "components/breadboard_thumb.jpg": "components/solderless_breadboard.jpg",
    "components/hcsr04_thumb.jpg": "components/hc_sr04.jpg",
    "components/sg90_thumb.jpg": "components/sg90_servo.jpg",
}


def crop_fill(im, size):
    im = ImageOps.exif_transpose(im).convert("RGB")
    return ImageOps.fit(im, size, method=Image.LANCZOS, centering=(0.5, 0.5))


def main():
    changed = 0
    for sub in ("components", "discovery", "projects", "hero", "simulation"):
        folder = os.path.join(ROOT, sub)
        if not os.path.isdir(folder):
            continue
        for name in sorted(os.listdir(folder)):
            if not name.lower().endswith((".jpg", ".jpeg")):
                continue
            rel = f"{sub}/{name}"
            if rel in THUMB_SOURCE or name.endswith("_thumb.jpg"):
                continue
            path = os.path.join(folder, name)
            with Image.open(path) as im:
                out = crop_fill(im, CARD)
            out.save(path, "JPEG", quality=84, optimize=True, progressive=True)
            changed += 1

    for thumb_rel, source_rel in THUMB_SOURCE.items():
        src = os.path.join(ROOT, source_rel.replace("/", os.sep))
        dst = os.path.join(ROOT, thumb_rel.replace("/", os.sep))
        with Image.open(src) as im:
            out = crop_fill(im, THUMB)
        out.save(dst, "JPEG", quality=88, optimize=True)
        print("thumb", thumb_rel, "<-", source_rel)

    print("normalized", changed, "card photos")


if __name__ == "__main__":
    main()
