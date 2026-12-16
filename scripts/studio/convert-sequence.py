"""PNG sekuens Blender (scripts/blender/out/seq-*) → WebP di public/studio/seq/<nama>/.

  python scripts/studio/convert-sequence.py [kualitas=72]
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
Q = int(sys.argv[1]) if len(sys.argv) > 1 else 72
total = 0
for src in sorted((ROOT / "scripts" / "blender" / "out").glob("seq-*")):
    name = src.name[4:]  # seq-desktop → desktop, seq-desktop-dial → desktop-dial
    dst = ROOT / "public" / "studio" / "seq" / name
    dst.mkdir(parents=True, exist_ok=True)
    for png in sorted(src.glob("*.png")):
        out = dst / (png.stem + ".webp")
        Image.open(png).convert("RGB").save(out, "WEBP", quality=Q, method=6)
        total += out.stat().st_size
    print(name, len(list(dst.glob("*.webp"))), "frame")
print(f"total {total / 1e6:.1f} MB")
