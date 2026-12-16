# M1A — titik cek visual

Dua frame diam (PRODUCTION_BLUEPRINT §5 adegan 1 & 2), desktop dan HP, dirender dari
`scripts/blender/build_speco_laptop.py` (Blender 5.2, Cycles/OptiX, 192 sampel).

| File | Frame |
| --- | --- |
| `hero-desktop.jpg`, `hero-mobile.jpg` | Adegan 1, p 0: tutup 104°, yaw −18° |
| `measure-desktop.jpg`, `measure-mobile.jpg` | Adegan 2, p 0,34: laptop utuh diukur terhadap harimu (yaw +10°) |
| `teardown-desktop.jpg`, `teardown-mobile.jpg` | Arsip: versi bongkar, dibatalkan 16 Des 2026 (terbaca seperti jasa servis) |

Bangun ulang semuanya (model, render, `public/models/speco-laptop.glb`):

```powershell
python scripts/blender/make_textures.py
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup --python scripts/blender/build_speco_laptop.py -- --frames hero,measure --samples 192
```

Kamera di skrip memakai koordinat three.js (Y ke atas), sama dengan tabel keyframe blueprint.
Nilai kamera di sini menggantikan nilai awal blueprint untuk hero dan bongkar.
