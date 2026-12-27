"""Sentuhan akhir gambar persona: pendar lensa halus dari area terang, vinyet, butiran film (mencegah pita gradasi).

Jalankan dari root repo:  python scripts/blender/grade_persona.py
scripts/blender/out/persona/*.png -> public/studio/persona/*.webp
"""

from pathlib import Path

import cv2
import numpy as np
from PIL import Image

SRC, DST = Path("scripts/blender/out/persona"), Path("public/studio/persona")

for f in sorted(SRC.glob("*-*.png")):
    img = np.asarray(Image.open(f).convert("RGB"), np.float32) / 255
    h, w = img.shape[:2]
    lum = img.max(-1, keepdims=True)
    hot = img ** 2.2 * np.clip((lum - 0.55) / 0.45, 0, 1) ** 1.5
    bloom = sum(k * cv2.GaussianBlur(hot, (0, 0), h * s) for s, k in ((0.006, 0.16), (0.02, 0.12), (0.06, 0.10)))
    out = 1 - (1 - np.clip(img ** 2.2, 0, 1)) * (1 - np.clip(bloom, 0, 1))
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot((x / w - 0.58) / 0.75, (y / h - 0.5) / 0.75)
    out *= (1 - 0.30 * np.clip(d - 0.45, 0, 1) ** 1.5)[..., None]
    if f.stem.endswith("mobile"):  # HP: teks ada di 9-36% atas, latarnya diredupkan halus supaya kontras aman
        m = np.clip((0.49 - y / h) / 0.10, 0, 1)
        m = (m * m * (3 - 2 * m))[..., None]
        lum = out @ np.array([0.2126, 0.7152, 0.0722], np.float32)[:, None]
        out *= 1 - m + m * 0.8 / (1 + lum / 0.17)  # terang ditekan mendekati batas 0,14: teks putih tetap di atas 4,5:1
        lum = out @ np.array([0.2126, 0.7152, 0.0722], np.float32)[:, None]
        out = np.clip(lum + (out - lum) * (1 + 0.7 * m), 0, 1)  # penekanan terang membuat warna keabu-abuan
    out = out ** (1 / 2.2)
    out += np.random.default_rng(1).normal(0, 0.0055, (h, w, 1)).astype(np.float32)
    img8 = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))
    img8.save(DST / f"{f.stem}.webp", quality=88, method=6)
