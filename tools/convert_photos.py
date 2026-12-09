#!/usr/bin/env python3
"""把相册里的照片（HEIC / JPG / PNG）转成网页用的 JPG。

用法:
    pip install pillow pillow-heif
    python3 tools/convert_photos.py <照片目录> [输出目录，默认 images/]

- 自动按手机拍摄方向旋转
- 长边缩到 1600 像素，体积小、加载快
- 去掉 EXIF 信息（包括拍摄地点 GPS），保护隐私
- 输出文件名为小写的原文件名，如 IMG_1234.HEIC -> img_1234.jpg
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    print("提示：没装 pillow-heif，HEIC 照片会被跳过（pip install pillow-heif）")

EXTS = {".heic", ".heif", ".jpg", ".jpeg", ".png", ".webp"}
MAX_SIDE = 1600


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    src = Path(sys.argv[1]).expanduser()
    out = Path(sys.argv[2] if len(sys.argv) > 2 else "images")
    out.mkdir(parents=True, exist_ok=True)
    for p in sorted(src.iterdir()):
        if p.suffix.lower() not in EXTS:
            continue
        dst = out / (p.stem.lower() + ".jpg")
        try:
            im = Image.open(p)
            im = ImageOps.exif_transpose(im).convert("RGB")
            im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
            im.save(dst, "JPEG", quality=82, optimize=True, progressive=True)
            print(f"{p.name} -> {dst}")
        except Exception as e:  # noqa: BLE001
            print(f"跳过 {p.name}: {e}")


if __name__ == "__main__":
    main()
