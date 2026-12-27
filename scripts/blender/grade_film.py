"""Olah render tajam landing (render_tajam.sh) menjadi dua tingkat gambar web.

Jalankan dari root repo:  python scripts/blender/grade_film.py [--cek] [--lanjut]
-> public/studio/film/{tajam,ringan}/{terbang,atas,bawah}/{seq,loop}/<perangkat>/ dan film/diam/<bagian>-<perangkat>.webp
terbang = pembuka (0-71) lalu persona sampai Kantor (72-288). Tingkat ringan tidak punya loop. --cek: olah yang sudah ada saja.
--lanjut: lewati gambar yang sudah lebih baru dari render mentahnya (sisa berkas kerja = terputus, diolah ulang).
"""

import shutil
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
CHECK, RESUME = "--cek" in sys.argv, "--lanjut" in sys.argv
ARGV = sys.argv
sys.argv = [sys.argv[0], "--landing", "--hanya=tidak-ada"]  # hanya pinjam fungsinya, tanpa mengolah gambar lain
import grade_persona as G  # noqa: E402

sys.argv = ARGV  # proses pekerja membaca argumen yang sama

OUT, DST = Path("scripts/blender/out"), Path("public/studio/film")
TAKE = OUT / "landing/take/tajam"
SPAN, LOOP_FLY, LOOP = 72, 48, 24  # sama dengan persona_scenes.py dan landing_take.py
FADE = (4, 23)  # ruang Kantor dilebur sebelum laptop mulai terurai (bingkai 22), jadi tidak ada bayangan ganda
# batas redup atas (HP), bawah (HP), kekuatan pendar di tiap ujung
LOOK = {"atas": ((0.49, None, 1.0), (0.27, 0.86, 0.5)), "bawah": ((0, None, 0.5), (0.50, 0.80, 0.5))}
QUALITY = {"tajam": 74, "ringan": 62}
LIGHT = {"desktop": (960, 600), "mobile": (540, 1168)}
STILLS = {"pembuka": 0, "gamer": 77, "kreator": 149, "mahasiswa": 221, "kantor": 288}


def smooth(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def rgb(f):
    return np.asarray(Image.open(f).convert("RGB"), np.float32)


def fly(kind, device, n):
    if kind == "loop":
        k, j = divmod(n, LOOP_FLY)
        f = OUT / "landing/tajam-loop" / device / f"{j:04d}.png" if k == 0 else OUT / "persona/tajam-loop" / device / f"{n - LOOP_FLY:04d}.png"
        return f, G.look(G.NAMES[k])
    f = OUT / "landing/tajam" / device / f"{n:04d}.png" if n < SPAN else OUT / "persona/tajam" / device / f"{n - SPAN:04d}.png"
    return f, G.look_at(n)


def take(part, kind, device, n):
    k = n // LOOP if kind == "loop" else int(n > SPAN / 2)
    g = k * SPAN if kind == "loop" else n
    if kind == "loop":
        f = TAKE / f"{('kantor', 'bedah')[k] if part == 'atas' else 'cta'}-loop" / device / f"{n % LOOP:04d}.png"
    else:
        f = TAKE / ("bedah" if part == "atas" else "cta") / device / f"{n:04d}.png"
    edge, foot, glow = LOOK[part][k]
    return f, (edge, foot, None, glow, 1 - smooth((abs(g - k * SPAN) - 12) / 18))


def one(job):
    part, kind, device, n = job
    f, look = fly(kind, device, n) if part == "terbang" else take(part, kind, device, n)
    room = TAKE / "kantor" / device / f.name if kind == "seq" and part == "atas" and n < FADE[1] else None
    if CHECK and not (f.exists() and (room is None or room.exists())):
        return None
    tmp = OUT / "tajam-olah" / part / kind / device / f"{n:04d}.png"
    tiers = ("tajam", "ringan") if kind == "seq" else ("tajam",)
    outs = {t: DST / t / part / kind / device / f"{n:04d}.webp" for t in tiers}
    if RESUME and not tmp.exists() and all(o.exists() and o.stat().st_mtime > f.stat().st_mtime for o in outs.values()):
        return device, {t: o.stat().st_size for t, o in outs.items()}
    tmp.parent.mkdir(parents=True, exist_ok=True)
    img = rgb(f)
    if room:
        a = rgb(room)
        img = a + (img - a) * smooth((n - FADE[0]) / (FADE[1] - FADE[0]))
    full = Image.fromarray((img + 0.5).astype(np.uint8))
    size = {}
    for tier in tiers:
        (full if tier == "tajam" else full.resize(LIGHT[device], Image.LANCZOS)).save(tmp, compress_level=1)
        out = outs[tier].parent
        out.mkdir(parents=True, exist_ok=True)
        G.grade(tmp, out, device == "mobile", QUALITY[tier], *look)
        size[tier] = outs[tier].stat().st_size
    tmp.unlink()
    return device, size


def main():
    jobs = [(p, "seq", d, n) for d in ("desktop", "mobile") for p, last in (("terbang", 4 * SPAN), ("atas", SPAN), ("bawah", SPAN)) for n in range(last + 1)]
    # Kantor berputar di "atas"; CTA hanya berputar di akhir
    jobs += [(p, "loop", d, n) for d in ("desktop", "mobile") for p, a, b in (("terbang", 0, 4 * LOOP_FLY), ("atas", 0, 2 * LOOP), ("bawah", LOOP, 2 * LOOP)) for n in range(a, b)]
    with ProcessPoolExecutor(6) as pool:
        done = [r for r in pool.map(one, jobs, chunksize=8) if r]
    (DST / "diam").mkdir(parents=True, exist_ok=True)
    for name, n in STILLS.items():
        for d in ("desktop", "mobile"):
            f = DST / "tajam/terbang/seq" / d / f"{n:04d}.webp"
            if f.exists():
                shutil.copyfile(f, DST / "diam" / f"{name}-{d}.webp")
    for d in ("desktop", "mobile"):
        for t in ("tajam", "ringan"):
            s = [x[t] for e, x in done if e == d and t in x]
            print(d, t, len(s), "gambar", round(sum(s) / 1e6, 1), "MB")
    print(len(done), "dari", len(jobs))


if __name__ == "__main__":
    main()
