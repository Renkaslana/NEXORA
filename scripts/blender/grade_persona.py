"""Sentuhan akhir gambar persona: pendar lensa halus dari area terang, vinyet, butiran film (mencegah pita gradasi).

Jalankan dari root repo:  python scripts/blender/grade_persona.py
scripts/blender/out/persona/*.png -> public/studio/persona/*.webp
Dengan --seq atau --loop [kualitas]: out/persona/<seq|loop>/<perangkat>/*.png -> public/studio/persona/<seq|loop>/<perangkat>/
"""

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

SRC, DST = Path("scripts/blender/out/persona"), Path("public/studio/persona")


def grade(f, dst, mobile, quality):
    img = np.asarray(Image.open(f).convert("RGB"), np.float32) / 255
    h, w = img.shape[:2]
    lum = img.max(-1, keepdims=True)
    hot = img ** 2.2 * np.clip((lum - 0.55) / 0.45, 0, 1) ** 1.5
    bloom = sum(k * cv2.GaussianBlur(hot, (0, 0), h * s) for s, k in ((0.006, 0.16), (0.02, 0.12), (0.06, 0.10)))
    out = 1 - (1 - np.clip(img ** 2.2, 0, 1)) * (1 - np.clip(bloom, 0, 1))
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot((x / w - 0.58) / 0.75, (y / h - 0.5) / 0.75)
    out *= (1 - 0.30 * np.clip(d - 0.45, 0, 1) ** 1.5)[..., None]
    if mobile:  # HP: teks ada di 9-36% atas, latarnya diredupkan halus supaya kontras aman
        m = np.clip((0.49 - y / h) / 0.10, 0, 1)
        m = (m * m * (3 - 2 * m))[..., None]
        lum = out @ np.array([0.2126, 0.7152, 0.0722], np.float32)[:, None]
        out *= 1 - m + m * 0.8 / (1 + lum / 0.32)  # terang ditekan: teks putih tetap di atas 4,5:1
        lum = out @ np.array([0.2126, 0.7152, 0.0722], np.float32)[:, None]
        out = np.clip(lum + (out - lum) * (1 + 0.2 * m), 0, 1)  # penekanan terang membuat warna keabu-abuan
    out = out ** (1 / 2.2)
    out += np.random.default_rng(1).normal(0, 0.0055, (h, w, 1)).astype(np.float32)
    img8 = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))
    img8.save(dst / f"{f.stem}.webp", quality=quality, method=6)


folder = next((x for x in ("seq", "loop") if f"--{x}" in sys.argv), None)
if folder:
    q = int(sys.argv[-1]) if sys.argv[-1].isdigit() else 76
    jobs = [(f, DST / folder / d, d == "mobile", q) for d in ("desktop", "mobile") for f in sorted((SRC / folder / d).glob("*.png"))]
else:
    jobs = [(f, DST, f.stem.endswith("mobile"), 88) for f in sorted(SRC.glob("*-*.png"))]
for d in {j[1] for j in jobs}:
    d.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(4) as pool:
    list(pool.map(lambda j: grade(*j), jobs))
print(len(jobs), "gambar", round(sum((j[1] / f"{j[0].stem}.webp").stat().st_size for j in jobs) / 1e6, 1), "MB")
