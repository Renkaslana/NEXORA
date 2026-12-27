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
FADE = (22, 46)  # ruang Kantor dilebur di rentang ini, saat kamera sedang mundur
NAMES = ["kantor", "anggaran", "rekomendasi", "bandingkan", "penutup", "mulai"]


def smooth(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def look(g):
    k = min(5, round(g / SPAN))
    edge, foot, head, _ = G.LOOK.get(NAMES[k], (0.49, None, None, 1.0))
    text = 1 - smooth((abs(g - k * SPAN) - 14) / 16) if k < 5 else 0
    glow = 1 - 0.75 * smooth((g - 250) / 38) - 0.25 * smooth((g - 288) / 60)
    horizon = smooth((g - 30) / 24) * (1 - smooth((g - 92) / 16))
    return edge, foot, head, glow, text, horizon, smooth((g - 324) / 24)


def one(job):
    kind, device, n = job
    g = n if kind == "seq" else n // LOOP * SPAN
    f = SRC / kind / device / f"{n:04d}.png"
    if kind == "seq" and n < FADE[1]:
        room = SRC / "kantor" / device / f.name
        w = smooth((n - FADE[0]) / (FADE[1] - FADE[0]))
        if w == 0:
            f = room
        else:
            a, b = (np.asarray(Image.open(q).convert("RGB"), np.float32) for q in (room, f))
            f = SRC / "lebur" / device / f.name
            f.parent.mkdir(parents=True, exist_ok=True)
            Image.fromarray((a + (b - a) * w + 0.5).astype(np.uint8)).save(f)
    out = DST / kind / device
    out.mkdir(parents=True, exist_ok=True)
    G.grade(f, out, device == "mobile", 74, *look(g))
    return (out / f"{f.stem}.webp").stat().st_size


jobs = [(k, d, n) for d in ("desktop", "mobile") for k, m in (("seq", 361), ("loop", 5 * LOOP)) for n in range(m)]
with ThreadPoolExecutor(6) as pool:
    sizes = list(pool.map(one, jobs))
print(len(sizes), "gambar", round(sum(sizes) / 1e6, 1), "MB")
