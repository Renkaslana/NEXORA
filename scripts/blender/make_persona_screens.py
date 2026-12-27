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


def silk(stops, seed, light=(-0.45, -0.6, 0.66)):
    """Kain satin gelap: medan tinggi yang dilipat, diterangi seperti kain sungguhan (difus + kilap)."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32) / H
    a = 0.55
    u, v = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
    p = rng.uniform(0, 6.28, 6)
    v2 = v + 0.16 * np.sin(u * 2.6 + p[0]) + 0.07 * np.sin(u * 5.3 + v * 3 + p[1])
    h = 0.075 * np.sin(v2 * 8.5 + p[2]) + 0.034 * np.sin(v2 * 17 + u * 2.4 + p[3]) + 0.012 * np.sin(v2 * 37 - u * 4 + p[4])
    gy, gx = np.gradient(h, 1 / H)
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    lv = np.array(light) / np.linalg.norm(light)
    dif = np.clip(n @ lv, 0, 1)
    half = lv + np.array((0, 0, 1))
    spec = np.clip(n @ (half / np.linalg.norm(half)), 0, 1) ** 26
    t = np.clip(0.5 + 0.42 * np.sin(u * 2.1 + v2 * 1.7 + p[5]), 0, 1) * (len(stops) - 1)
    k = np.minimum(t.astype(int), len(stops) - 2)
    c = (np.array(stops, np.float32) / 255) ** 2.2
    f = (t - k)[..., None]
    col = c[k] * (1 - f) + c[k + 1] * f
    img = col * (0.04 + 1.05 * dif[..., None] ** 2.2) + (0.35 * col + 0.12) * spec[..., None]
    img *= (1 - 0.55 * np.clip(np.hypot(x - 0.8, y - 0.5) / 0.95, 0, 1) ** 2)[..., None]
    return Image.fromarray((np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))


def mahasiswa():
    """Dokumen tulisan panjang dengan catatan di pinggir."""
    img = Image.new("RGB", (W, H), (26, 20, 15))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, W, 64), fill=(36, 28, 21))
    for i in range(5):
        d.rounded_rectangle((40 + i * 150, 22, 150 + i * 150, 42), 10, fill=(78, 63, 48))
    d.rectangle((430, 120, 1400, H), fill=(244, 233, 211))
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
    for k, (yy, c) in enumerate([(300, (222, 170, 70)), (560, (196, 98, 54)), (820, (120, 160, 136))]):
        d.rounded_rectangle((1470, yy, 1780, yy + 190), 14, fill=c)
        for i in range(3):
            d.rounded_rectangle((1500, yy + 40 + i * 38, 1500 + (240, 210, 150)[i], yy + 52 + i * 38), 6, fill=tuple(int(v * 0.6) for v in c))
    return img


def kantor():
    """Kalender kerja sepekan."""
    img = Image.new("RGB", (W, H), (12, 18, 36))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 330, H), fill=(18, 28, 56))
    for i in range(8):
        d.rounded_rectangle((50, 160 + i * 78, 50 + (190, 150, 210, 130)[i % 4], 182 + i * 78), 10, fill=(74, 96, 150))
    days = ["Sen", "Sel", "Rab", "Kam", "Jum"]
    cw = (W - 330) / 5
    blue, deep, amber = (64, 112, 230), (36, 62, 138), (246, 170, 70)
    blocks = [(0, 1, 2, blue), (0, 5, 1.5, deep), (1, 2, 1, amber), (1, 4, 3, blue), (2, 0.5, 2, deep), (2, 4, 1, blue),
              (3, 1, 3, blue), (3, 6, 1.5, amber), (4, 2, 2, deep), (4, 5, 2, blue)]
    for i, n in enumerate(days):
        x = 330 + i * cw
        d.text((x + 28, 60), n, font=geist(52, 600), fill=(214, 226, 250))
        d.line((x, 150, x, H), fill=(32, 46, 82), width=3)
    for i in range(9):
        d.line((330, 170 + i * 120, W, 170 + i * 120), fill=(26, 38, 70), width=3)
    for c, r, h, col in blocks:
        x, y = 330 + c * cw, 170 + r * 120
        d.rounded_rectangle((x + 12, y + 8, x + cw - 12, y + h * 120 - 8), 16, fill=col)
        d.rounded_rectangle((x + 36, y + 36, x + cw - 110, y + 54), 9, fill=(255, 255, 255))
    return img


def tanya():
    """Pertanyaan pertama wizard, disederhanakan: jembatan dari landing gelap ke halaman yang terang."""
    img = Image.new("RGB", (W, H), (250, 250, 249))
    d = ImageDraw.Draw(img)
    for i in range(5):
        d.rounded_rectangle((660 + i * 124, 250, 764 + i * 124, 262), 6, fill=(255, 106, 26) if i == 0 else (222, 222, 218))
    f = geist(104, 600)
    t = "Berapa anggaranmu?"
    d.text(((W - d.textlength(t, font=f)) / 2, 380), t, font=f, fill=(17, 17, 17))
    d.rounded_rectangle((460, 690, 1460, 710), 10, fill=(222, 222, 218))
    d.rounded_rectangle((460, 690, 860, 710), 10, fill=(255, 106, 26))
    d.ellipse((824, 664, 896, 736), fill=(255, 255, 255), outline=(255, 106, 26), width=10)
    d.rounded_rectangle((780, 860, 1140, 970), 55, fill=(17, 17, 17))
    f = geist(44, 600)
    d.text(((W - d.textlength("Lanjut", font=f)) / 2, 886), "Lanjut", font=f, fill=(255, 255, 255))
    return img


def tanya_hp():
    """Pertanyaan yang sama untuk HP: hanya 554 piksel tengah yang terlihat saat layar memenuhi bingkai tegak."""
    img = Image.new("RGB", (W, H), (250, 250, 249))
    d = ImageDraw.Draw(img)
    for i in range(5):
        d.rounded_rectangle((734 + i * 92, 260, 818 + i * 92, 270), 5, fill=(255, 106, 26) if i == 0 else (222, 222, 218))
    f = geist(72, 600)
    for i, t in enumerate(("Berapa", "anggaranmu?")):
        d.text(((W - d.textlength(t, font=f)) / 2, 370 + i * 80), t, font=f, fill=(17, 17, 17))
    d.rounded_rectangle((734, 690, 1186, 704), 7, fill=(222, 222, 218))
    d.rounded_rectangle((734, 690, 915, 704), 7, fill=(255, 106, 26))
    d.ellipse((891, 673, 939, 721), fill=(255, 255, 255), outline=(255, 106, 26), width=8)
    d.rounded_rectangle((734, 860, 1186, 940), 40, fill=(17, 17, 17))
    f = geist(34, 600)
    d.text(((W - d.textlength("Lanjut", font=f)) / 2, 879), "Lanjut", font=f, fill=(255, 255, 255))
    return img


if __name__ == "__main__":
    silk([(120, 8, 2), (255, 58, 8), (190, 18, 4), (255, 132, 36)], 5).save(OUT / "screen-gamer.png")
    silk([(255, 140, 30), (236, 24, 84), (255, 92, 48), (190, 16, 70)], 9).save(OUT / "screen-kreator.png")
    mahasiswa().save(OUT / "screen-mahasiswa.png")
    kantor().save(OUT / "screen-kantor.png")
    tanya().save(OUT / "screen-tanya.png")
    tanya_hp().save(OUT / "screen-tanya-hp.png")
    print("ok", math.prod((W, H)))
