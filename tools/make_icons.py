"""Tạo icon app (lưới 5x5 nhiều màu) vào thư mục icons/.

Chạy tay:  pip install pillow && python tools/make_icons.py
GitHub Actions cũng chạy file này lúc deploy nếu repo chưa có icon.
Muốn dùng icon riêng: bỏ file PNG của bạn vào icons/ (cùng tên) là xong — script sẽ không ghi đè.
"""
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "icons")
COLS = ["#1e9bff", "#ff7a1a", "#a020f0", "#22c55e", "#ef4444", "#eab308"]
MASK = ["11011", "10110", "01101", "11011", "10111"]
SIZES = {"icon-512.png": 512, "icon-192.png": 192, "apple-touch-icon.png": 180}


def make(size: int, path: str) -> None:
    img = Image.new("RGB", (size, size), "#0b0b0d")
    d = ImageDraw.Draw(img)
    n = 5
    pad = size * 0.18
    area = size - 2 * pad
    gap = area * 0.06
    cell = (area - gap * (n - 1)) / n
    for r in range(n):
        for c in range(n):
            col = COLS[(r + c) % len(COLS)] if MASK[r][c] == "1" else "#26262b"
            x = pad + c * (cell + gap)
            y = pad + r * (cell + gap)
            d.rounded_rectangle([x, y, x + cell, y + cell], radius=cell * 0.22, fill=col)
    img.save(path)


def main() -> None:
    force = "--force" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    for name, size in SIZES.items():
        path = os.path.join(OUT, name)
        if os.path.exists(path) and not force:
            print(f"giữ nguyên {name}")
            continue
        make(size, path)
        print(f"đã tạo {name}")


if __name__ == "__main__":
    main()
