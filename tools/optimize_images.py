#!/usr/bin/env python3
"""Shrink and clean photos in assets/uploads/ (run by the GitHub Action).

- Photos larger than 2000px on the long side are resized.
- Hidden details are removed (EXIF, including GPS location from phone cameras).
- The file name and format stay the same, so links in content.json and posts keep working.
Needs Pillow:  pip install pillow
"""
import os
import sys

from PIL import Image, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "uploads")
MAX_SIDE = 2000
BIG = 600 * 1024  # files above this size are re-saved even if not too wide


def process(path):
    size = os.path.getsize(path)
    with Image.open(path) as im:
        fmt = im.format
        has_meta = bool(im.info.get("exif")) or bool(im.getexif())
        too_big = max(im.size) > MAX_SIDE
        if not (has_meta or too_big or size > BIG) or getattr(im, "is_animated", False):
            return False
        im = ImageOps.exif_transpose(im)  # keep the photo the right way up
        if too_big:
            im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        icc = im.info.get("icc_profile")
        if fmt == "JPEG":
            im = im.convert("RGB")
            im.save(path, "JPEG", quality=84, optimize=True, progressive=True, icc_profile=icc)
        elif fmt == "PNG":
            im.save(path, "PNG", optimize=True, icc_profile=icc)
        elif fmt == "WEBP":
            im.save(path, "WEBP", quality=84, icc_profile=icc)
        else:
            return False
    print("optimized %s: %d KB -> %d KB" % (os.path.relpath(path), size // 1024, os.path.getsize(path) // 1024))
    return True


if __name__ == "__main__":
    if not os.path.isdir(ROOT):
        sys.exit(0)
    for folder, _, files in os.walk(ROOT):
        for f in files:
            if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
                try:
                    process(os.path.join(folder, f))
                except Exception as e:  # a broken file should not stop the rest
                    print("skipped %s: %s" % (f, e))
