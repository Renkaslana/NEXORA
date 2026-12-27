"""PNG sekuens Blender (scripts/blender/out/seq-*) → WebP di public/studio/seq/<nama>/.

  python scripts/studio/convert-sequence.py [kualitas=72] [folder tujuan=seq] [awalan sumber=seq]
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
Q = int(sys.argv[1]) if len(sys.argv) > 1 else 72
DEST = sys.argv[2] if len(sys.argv) > 2 else "seq"
PREFIX = sys.argv[3] if len(sys.argv) > 3 else "seq"
total = 0


def convert(png: Path, dst: Path) -> int:
    out = dst / (png.stem + ".webp")
    Image.open(png).convert("RGB").save(out, "WEBP", quality=Q, method=6)
    return out.stat().st_size


for src in sorted((ROOT / "scripts" / "blender" / "out").glob(f"{PREFIX}-*")):
    if not src.is_dir():
        continue
    name = src.name[len(PREFIX) + 1 :]  # seq-desktop → desktop, seq-desktop-dial → desktop-dial
    dst = ROOT / "public" / "studio" / DEST / name
    dst.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(6) as pool:
        total += sum(pool.map(lambda png: convert(png, dst), sorted(src.glob("*.png"))))
    print(name, len(list(dst.glob("*.webp"))), "frame")
print(f"total {total / 1e6:.1f} MB")
