"""Sentuhan akhir gambar persona: pendar lensa halus dari area terang, vinyet, butiran film (mencegah pita gradasi).

Jalankan dari root repo:  python scripts/blender/grade_persona.py
scripts/blender/out/persona/*.png -> public/studio/persona/*.webp
Dengan --seq atau --loop [kualitas]: out/persona/<seq|loop>/<perangkat>/*.png -> public/studio/persona/<seq|loop>/<perangkat>/
Dengan --landing: out/landing/*.png -> public/studio/landing/*.webp
"""

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

SRC, DST = Path("scripts/blender/out/persona"), Path("public/studio/persona")


def grade(f, dst, mobile, quality, edge=0.49, foot=None, head=None, glow=1.0, text=1.0):
    img = np.asarray(Image.open(f).convert("RGB"), np.float32) / 255
    h, w = img.shape[:2]
    lum = img.max(-1, keepdims=True)
    hot = img ** 2.2 * np.clip((lum - 0.55) / 0.45, 0, 1) ** 1.5
    bloom = sum(k * cv2.GaussianBlur(hot, (0, 0), h * s) for s, k in ((0.006, 0.16), (0.02, 0.12), (0.06, 0.10)))
    bloom *= glow
    out = 1 - (1 - np.clip(img ** 2.2, 0, 1)) * (1 - np.clip(bloom, 0, 1))
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot((x / w - 0.58) / 0.75, (y / h - 0.5) / 0.75)
    out *= (1 - 0.30 * np.clip(d - 0.45, 0, 1) ** 1.5)[..., None]
    if mobile:  # HP: teks ada di 9-36% atas, latarnya diredupkan halus supaya kontras aman
        m = np.clip((edge - y / h) / 0.10, 0, 1)
        m = (m * m * (3 - 2 * m))[..., None] * text
        lum = out @ np.array([0.2126, 0.7152, 0.0722], np.float32)[:, None]
        out *= 1 - m + m * 0.8 / (1 + lum / 0.32)  # terang ditekan: teks putih tetap di atas 4,5:1
        lum = out @ np.array([0.2126, 0.7152, 0.0722], np.float32)[:, None]
        out = np.clip(lum + (out - lum) * (1 + 0.2 * m), 0, 1)  # penekanan terang membuat warna keabu-abuan
    if head and not mobile:  # desktop: teks di tengah atas, terang kabut dan kain ditekan sampai putih lolos AA
        m = np.clip((head - y / h) / 0.07, 0, 1)
        m = (m * m * (3 - 2 * m))[..., None]
        lum = out @ np.array([0.2126, 0.7152, 0.0722], np.float32)[:, None]
        out *= 1 - m + m * 0.85 / (1 + lum / 0.22)
    if foot and mobile:  # teks juga ada di bawah, di atas pantulan layar
        m = np.clip((y / h - foot) / 0.06, 0, 1)[..., None]
        out *= 1 - 0.80 * m * m * (3 - 2 * m)
    if f.stem.startswith("anggaran"):  # ujung jauh permukaan air dilebur ke hitam, tanpa garis cakrawala
        a, b = (0.205, 0.17) if mobile else (0.0, 0.22)
        m = np.clip((y / h - a) / b, 0, 1)[..., None]
        out *= m * m * (3 - 2 * m)
    out = out ** (1 / 2.2)
    out += np.random.default_rng(1).normal(0, 0.0055, (h, w, 1)).astype(np.float32)
    img8 = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))
    img8.save(dst / f"{f.stem}.webp", quality=quality, method=6)


def text_on(i):
    """Sekuens: peredupan di belakang teks hanya saat teks tampil, tidak saat layar memenuhi bingkai.
    HOLD 24 dan SPAN 72 harus sama dengan persona_scenes.py."""
    f = i % 72
    x = min(1, max(0, min(f - 24, 72 - f) / 10))
    return 1 - x * x * (3 - 2 * x)


folder = next((x for x in ("seq", "loop") if f"--{x}" in sys.argv), None)
if folder:
    q = int(sys.argv[-1]) if sys.argv[-1].isdigit() else 76
    jobs = [(f, DST / folder / d, d == "mobile", q, 0.49, None, None, 1.0, text_on(int(f.stem)) if folder == "seq" else 1.0) for d in ("desktop", "mobile") for f in sorted((SRC / folder / d).glob("*.png"))]
elif "--landing" in sys.argv:  # bagian di luar persona; laptopnya lebih tinggi di gambar, batas redup ikut naik
    LAND = {"bandingkan": 0.36, "anggaran": 0.32}
    jobs = [(f, DST.parent / "landing", f.stem.endswith("mobile"), 88, LAND.get(f.stem.split("-")[0], 0.49), {"rekomendasi": 0.735, "bandingkan": 0.62, "penutup": 0.72}.get(f.stem.split("-")[0]),
             {"pembuka": 0.24}.get(f.stem.split("-")[0]),
             0.25 if f.stem.startswith("penutup") else 1.0) for f in sorted((SRC.parent / "landing").glob("*-*.png"))]
else:
    jobs = [(f, DST, f.stem.endswith("mobile"), 88) for f in sorted(SRC.glob("*-*.png"))]
for d in {j[1] for j in jobs}:
    d.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(4) as pool:
    list(pool.map(lambda j: grade(*j), jobs))
print(len(jobs), "gambar", round(sum((j[1] / f"{j[0].stem}.webp").stat().st_size for j in jobs) / 1e6, 1), "MB")
