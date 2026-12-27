"""Olah draf landing_take.py: lebur ruang Kantor ke panggung air, redupkan latar teks, simpan WebP.

Jalankan dari root repo:  python scripts/blender/grade_take.py
scripts/blender/out/landing/take/ -> public/studio/take/{seq,loop}/<perangkat>/
"""

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.argv = [sys.argv[0], "--landing", "--hanya=tidak-ada"]  # hanya pinjam fungsinya, tanpa mengolah gambar lain
import grade_persona as G  # noqa: E402

SRC, DST = Path("scripts/blender/out/landing/take"), Path("public/studio/take")
SPAN, LOOP = 72, 24  # sama dengan landing_take.py
FADE = (4, 23)  # ruang Kantor dilebur sebelum laptop mulai terurai (bingkai 22), jadi tidak ada bayangan ganda
# batas redup atas (HP), bawah (HP), kekuatan pendar di tiap ujung
LOOK = {"atas": ((0.49, None, 1.0), (0.27, 0.86, 0.5)), "bawah": ((0, None, 0.5), (0.50, 0.80, 0.5))}


def smooth(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def rgb(f):
    return np.asarray(Image.open(f).convert("RGB"), np.float32)


def one(job):
    part, kind, device, n = job
    k = n // LOOP if kind == "loop" else int(n > SPAN / 2)
    if kind == "loop":
        g = k * SPAN
        f = SRC / f"{('kantor', 'bedah')[k] if part == 'atas' else 'cta'}-loop" / device / f"{n % LOOP:04d}.png"
    else:
        g = n
        f = SRC / ("bedah" if part == "atas" else "cta") / device / f"{n:04d}.png"
    tmp = SRC / "lebur" / part / kind / device / f"{n:04d}.png"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    img = rgb(f)
    if kind == "seq" and part == "atas" and n < FADE[1]:
        room = rgb(SRC / "kantor" / device / f.name)
        img = room + (img - room) * smooth((n - FADE[0]) / (FADE[1] - FADE[0]))
    Image.fromarray((img + 0.5).astype(np.uint8)).save(tmp, compress_level=1)
    edge, foot, glow = LOOK[part][k]
    text = 1 - smooth((abs(g - k * SPAN) - 12) / 18)
    out = DST / part / kind / device
    out.mkdir(parents=True, exist_ok=True)
    G.grade(tmp, out, device == "mobile", 78, edge, foot, None, glow, text)
    return (out / f"{tmp.stem}.webp").stat().st_size


jobs = [("atas", "seq", d, n) for d in ("desktop", "mobile") for n in range(SPAN + 1)]
jobs += [("bawah", "seq", d, n) for d in ("desktop", "mobile") for n in range(SPAN + 1)]
jobs += [("atas", "loop", d, n) for d in ("desktop", "mobile") for n in range(2 * LOOP)]
# CTA hanya berputar di akhir; bingkai 0 memakai gambar diamnya
jobs += [("bawah", "loop", d, n) for d in ("desktop", "mobile") for n in range(LOOP, 2 * LOOP)]
with ThreadPoolExecutor(6) as pool:
    sizes = list(pool.map(one, jobs))
(DST / "gambar").mkdir(parents=True, exist_ok=True)
for f in sorted((SRC / "gambar").glob("*.png")):
    img = Image.open(f)
    if img.mode == "RGBA":
        img = img.crop(img.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    img.save(DST / "gambar" / f"{f.stem}.webp", quality=84, method=6)
print(len(sizes), "gambar", round(sum(sizes) / 1e6, 1), "MB")
