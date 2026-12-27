"""Isi layar laptop untuk adegan persona (contoh "Satu laptop, banyak dunia", 27 Des 2026).

Jalankan dari root repo:  python scripts/blender/make_persona_screens.py
Tanpa merek aplikasi dan tanpa angka karangan: bentuk saja, supaya terbaca sebagai jenis pekerjaannya.
"""

import math
import random

import numpy as np
from PIL import Image, ImageDraw
from make_textures import OUT, geist

W, H = 1920, 1200


def bands(bg, colors, seed, tilt=0.45):
    """Pita bergelombang dengan sisi terang, segaya screen-wallpaper.png."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    u, v = x / W, y / H
    img = np.ones((H, W, 3), np.float32) * (np.array(bg, np.float32) / 255) ** 2.2
    for k, c in enumerate(colors):
        ph = rng.uniform(0, 6.28)
        mid = 1.02 - (k + 0.5) / len(colors) * 0.95 - tilt * (u - 0.5) + 0.10 * np.sin(u * 5.2 + ph) + 0.05 * np.sin(u * 9 + ph * 2)
        width = 0.075 + 0.05 * np.sin(u * 3.1 + ph)
        d = (v - mid) / width
        a = np.clip((1 - np.abs(d)) * 14, 0, 1)
        shade = 0.25 + 0.95 * np.clip(0.5 - d * 0.5, 0, 1) ** 1.6
        col = (np.array(c, np.float32) / 255) ** 2.2
        img = img * (1 - a[..., None]) + (col * shade[..., None]) * a[..., None]
    return Image.fromarray((np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))


def mahasiswa():
    """Dokumen tulisan panjang dengan catatan di pinggir."""
    img = Image.new("RGB", (W, H), (232, 226, 214))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, W, 64), fill=(250, 247, 240))
    for i in range(5):
        d.rounded_rectangle((40 + i * 150, 22, 150 + i * 150, 42), 10, fill=(205, 198, 184))
    d.rectangle((430, 120, 1400, H), fill=(255, 254, 251))
    d.text((530, 200), "Bab 1", font=geist(40, 500), fill=(120, 112, 98))
    d.text((530, 256), "Pendahuluan", font=geist(92, 700), fill=(34, 32, 28))
    rnd = random.Random(3)
    y = 420
    for _ in range(5):
        for i in range(rnd.randint(4, 6)):
            w = 770 if i else 700
            d.rounded_rectangle((530, y, 530 + w * rnd.uniform(0.9, 1), y + 14), 7, fill=(196, 191, 181))
            y += 36
        y += 34
    d.rectangle((530, 488, 1130, 512), fill=(255, 214, 92))
    for k, (yy, c) in enumerate([(300, (255, 214, 92)), (560, (246, 150, 96)), (820, (150, 196, 170))]):
        d.rounded_rectangle((1470, yy, 1780, yy + 190), 14, fill=c)
        for i in range(3):
            d.rounded_rectangle((1500, yy + 40 + i * 38, 1500 + (240, 210, 150)[i], yy + 52 + i * 38), 6, fill=tuple(int(v * 0.6) for v in c))
    return img


def kantor():
    """Kalender kerja sepekan."""
    img = Image.new("RGB", (W, H), (240, 243, 249))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 330, H), fill=(22, 36, 74))
    for i in range(8):
        d.rounded_rectangle((50, 160 + i * 78, 50 + (190, 150, 210, 130)[i % 4], 182 + i * 78), 10, fill=(74, 96, 150))
    days = ["Sen", "Sel", "Rab", "Kam", "Jum"]
    cw = (W - 330) / 5
    blue, deep, amber = (64, 112, 230), (28, 52, 120), (246, 170, 70)
    blocks = [(0, 1, 2, blue), (0, 5, 1.5, deep), (1, 2, 1, amber), (1, 4, 3, blue), (2, 0.5, 2, deep), (2, 4, 1, blue),
              (3, 1, 3, blue), (3, 6, 1.5, amber), (4, 2, 2, deep), (4, 5, 2, blue)]
    for i, n in enumerate(days):
        x = 330 + i * cw
        d.text((x + 28, 60), n, font=geist(52, 600), fill=(22, 36, 74))
        d.line((x, 150, x, H), fill=(208, 215, 230), width=3)
    for i in range(9):
        d.line((330, 170 + i * 120, W, 170 + i * 120), fill=(220, 226, 238), width=3)
    for c, r, h, col in blocks:
        x, y = 330 + c * cw, 170 + r * 120
        d.rounded_rectangle((x + 12, y + 8, x + cw - 12, y + h * 120 - 8), 16, fill=col)
        d.rounded_rectangle((x + 36, y + 36, x + cw - 110, y + 54), 9, fill=(255, 255, 255))
    return img


if __name__ == "__main__":
    bands((10, 6, 6), [(120, 14, 8), (255, 74, 12), (200, 22, 10), (255, 150, 40), (90, 10, 10)], 5).save(OUT / "screen-gamer.png")
    bands((22, 22, 26), [(232, 44, 120), (255, 92, 56), (255, 196, 32), (24, 184, 170), (30, 96, 226)], 11).save(OUT / "screen-kreator.png")
    mahasiswa().save(OUT / "screen-mahasiswa.png")
    kantor().save(OUT / "screen-kantor.png")
    print("ok", math.prod((W, H)))
