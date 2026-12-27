"""Lima bagian landing di luar persona: pembuka, rekomendasi, bandingkan, anggaran, penutup (gambar diam).

Panggung, bahan, dan cahaya diambil dari persona_scenes.py supaya semuanya satu dunia. Jalankan dari root repo:

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup \
      --python scripts/blender/landing_scenes.py -- [--bagian pembuka,anggaran] [--devices desktop,mobile] \
      [--samples 96] [--scale 100]

Hasil: scripts/blender/out/landing/<bagian>-<perangkat>.png, dan busur.json (titik busur anggaran di gambar).
"""

import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_speco_laptop as B  # noqa: E402
import persona_scenes as P  # noqa: E402

OUT = B.ROOT / "scripts" / "blender" / "out" / "landing"
RES = P.RES
# (posisi, target, fov vertikal, f-stop) koordinat three.
CAMERA = {
    "pembuka": {"desktop": ((0.16, 0.20, 1.12), (-0.150, 0.125, 0), 26, 4), "mobile": ((0.16, 0.36, 1.95), (0.0, 0.235, 0), 29, 4)},
    "rekomendasi": {"desktop": ((0, 0.40, 1.95), (0, 0.205, 0), 26, 2.8), "mobile": ((0, 0.52, 2.35), (0, 0.225, 0), 29, 2.8)},
    "bandingkan": {"desktop": ((0, 0.36, 1.95), (0, 0.175, 0), 26, 5.6), "mobile": ((0, 0.62, 2.95), (0, 0.045, 0), 29, 5.6)},
    "anggaran": {"desktop": ((0.02, 0.86, 1.42), (-0.24, 0.045, 0), 26, 8), "mobile": ((0.0, 1.05, 2.05), (0, 0.10, 0), 29, 8)},
    "penutup": {"desktop": ((0, 0.20, 1.45), (0, 0.205, 0), 26, 5.6), "mobile": ((0, 0.30, 2.05), (0, 0.235, 0), 29, 5.6)},
}
DIAL = {"desktop": (0.0, 0.0, 0.30), "mobile": (0.0, 0.0, 0.265)}  # pusat x, y dan jari-jari busur anggaran
ARC = (math.radians(200), math.radians(340))  # setengah depan saja: tidak pernah tertutup layar laptop
device_now = "desktop"


# ------------------------------------------------------------------ laptop tambahan

def body(suffix, color, rough):
    """Salinan bahan badan laptop dengan warna sendiri."""
    out = {}
    for key, k in (("alu", 1.0), ("alu_pad", 0.92), ("alu_dark", 0.6)):
        m = B.MATS[key].copy()
        m.name = f"{B.MATS[key].name}_{suffix}"
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        c = B.srgb(color)
        b.inputs["Base Color"].default_value = (c[0] * k, c[1] * k, c[2] * k, 1)
        b.inputs["Roughness"].default_value = rough
        out[B.MATS[key].name] = m
    return out


def screen_mat(name, image, glow):
    m = B.MATS["screen"].copy()
    m.name = name
    nt = m.node_tree
    next(n for n in nt.nodes if n.type == "TEX_IMAGE").image = bpy.data.images.load(str(B.TEX / image), check_existing=True)
    next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Strength"].default_value = glow
    return m


def clone(name, loc, yaw, image, glow, scale=1.0, paint=None):
    """Laptop kedua dan seterusnya: mesh sama, layar dan warna badan sendiri."""
    src = bpy.data.objects["laptop"]
    swap = dict(paint or {})
    swap[B.MATS["screen"].name] = screen_mat(f"layar_{name}", image, glow)
    pairs = {}

    def walk(o, parent):
        if o.hide_render or o.name == "internals":
            return
        c = o.copy()
        c.name = f"{name}_{o.name}"
        if o.type == "MESH" and any(m and m.name in swap for m in o.data.materials):
            c.data = o.data.copy()
            for i, m in enumerate(o.data.materials):
                if m and m.name in swap:
                    c.data.materials[i] = swap[m.name]
        bpy.context.scene.collection.objects.link(c)
        c.parent = parent
        if parent:
            c.matrix_parent_inverse = o.matrix_parent_inverse
        c.matrix_basis = o.matrix_basis
        pairs[o] = c
        for ch in o.children:
            walk(ch, c)

    walk(src, None)
    root = pairs[src]
    root.location = loc
    root.rotation_euler = (0, 0, math.radians(yaw))
    root.scale = (scale,) * 3
    return root


def pose(loc=(0, 0), yaw=None, lid=108):
    o = bpy.data.objects["laptop"]
    o.location.x, o.location.y = loc
    if yaw is not None:
        o.rotation_euler = (0, 0, math.radians(yaw))
    if lid != 108:
        h = bpy.data.objects["lid"]
        h.matrix_basis = h.matrix_basis @ Matrix.Rotation(math.radians(108 - lid), 4, "X")


# ------------------------------------------------------------------ bagian

def pembuka(place):
    """Ruang hampir gelap: laptop baru terbuka sedikit, cahaya hangat bocor dari celah layarnya."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-gamer.png", glow=2.6)
    pose(lid=34, yaw=-28)
    P.backdrop("#c9b8aa", "#5b5a60", "#1a1c22", 0.40, center=(0.14, 0.24), seed=41, shaft=0.7)
    P.water("#040405")
    veil = P.silk_material("tirai", "#f3e6da", "#7d7f88", 0.75, 0.03, 2.6)
    P.silk("kain", [(-0.42, 0.46, 0.05), (-0.16, 0.48, 0.20), (0.12, 0.48, 0.30), (0.38, 0.46, 0.46), (0.84, 0.46, 0.58)], (0.02, 0.07, 0.11, 0.10, 0.13), veil, 3, 2.4, 0.05)
    P.dust("#ffb27a", 5, 40, 12)
    P.rim("#aeb9cc", "#ffffff", 34, 12, 4, 7)
    P.world("#07080a", 0.3)


def rekomendasi(place):
    """Deretan laptop dari semua dunia tadi. Satu disorot, yang lain tinggal garis tepinya."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-kantor.png", glow=1.9)
    pose((0, -0.20), 0)
    P.backdrop("#9db8e8", "#2c4a8c", "#0a1230", 0.42, center=(0, 0.24), radius=0.60, seed=52, shaft=0.0)
    P.water("#040507", center=(0, -0.20))
    for i, (x, y, yaw, img) in enumerate((
        (-0.42, 0.24, 18, "screen-mahasiswa.png"), (0.42, 0.24, -18, "screen-kreator.png"),
        (-0.84, 0.56, 28, "screen-gamer.png"), (0.84, 0.56, -28, "screen-wallpaper.png"),
    )):
        clone(f"lp{i}", (x, y, 0.004), yaw, img, 0.26 if i < 2 else 0.14)
    P.area("rim_belakang", (0, 0.95, 0.62), (2.2, 0.14), 26, "#7fa4ff", target=(0, 0.1, 0.12))
    P.area("rim_kiri", (-1.35, 0.1, 0.45), (0.08, 0.9), 12, "#6f95ff", target=(-0.4, 0.2, 0.12))
    P.area("rim_kanan", (1.35, 0.1, 0.45), (0.08, 0.9), 12, "#6f95ff", target=(0.4, 0.2, 0.12))
    P.spot("sorot", (0.10, -0.05, 1.5), (0, -0.22, 0.05), 90, "#fff0dc", 17, 0.6, 0.03)
    P.area("rim_hangat", (0, 0.12, 0.62), (0.34, 0.08), 16, "#ffd9b0", target=(0, -0.2, 0.12))
    P.dust("#cfe0ff", 4, 30, 13, center=(0, 0.3, 0.3))
    P.world("#050914", 0.3)


def bandingkan(place):
    """Dua laptop saling berhadapan: sisi sejuk dan sisi hangat. Ruang di antaranya untuk tabel."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-kreator.png", glow=1.5)
    wide = device_now == "desktop"
    x, yaw = (0.455, 30) if wide else (0.158, 16)
    pose((x, 0), -yaw)
    clone("kiri", (-x, 0, 0.004), yaw, "screen-kantor.png", 1.4, paint=body("perak", "#b9bdc4", 0.26))
    P.backdrop("#8a7f86", "#3a3036", "#161216", 0.30, center=(0, 0.2), radius=0.5, seed=61, shaft=0.0)
    P.water("#040405", center=(x, 0))
    P.area("rim_belakang", (0, 0.85, 0.60), (1.7, 0.12), 14, "#f2f4ff", target=(0, 0, 0.12))
    P.area("rim_kiri", (-x - 0.62, 0.32, 0.42), (0.08, 0.8), 18, "#5d8cff", target=(-x, 0, 0.1))
    P.area("rim_kanan", (x + 0.62, 0.32, 0.42), (0.08, 0.8), 18, "#ff6a3c", target=(x, 0, 0.1))
    P.area("atas", (0, -0.05, 1.2), (1.3, 0.25), 8, "#ffffff", target=(0, 0, 0))
    cool = P.silk_material("sejuk", "#bcd6ff", "#1f5cf0", 1.05, 0.04, 2.7)
    warm = P.silk_material("hangat_kain", "#ffc08a", "#ff3a12", 1.0, 0.04, 2.8)
    # desktop: kain berakhir di balik laptopnya, tengah tetap gelap untuk tabel
    xs = (1.20, 1.00, 0.80, 0.60, 0.38) if wide else (0.44, 0.34, 0.21, 0.09, 0.01)
    for side, m, sd in ((-1, cool, 3), (1, warm, 6)):
        P.silk("kain", [(side * a, y, z) for a, (y, z) in zip(xs, ((0.44, 0.62), (0.44, 0.44), (0.42, 0.30), (0.42, 0.14), (0.44, 0.03)))], (0.12, 0.12, 0.10, 0.06, 0.02), m, sd, 2.4, 0.05)
    P.dust("#ffe4d2", 3, 24, 14, center=(0, 0.4, 0.3))
    P.world("#07070a", 0.3)


def anggaran(place):
    """Riak lantai menjadi busur pengatur anggaran: garis ukur mengelilingi laptop."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-wallpaper.png", glow=1.7)
    cx, cy, r = DIAL[device_now]
    pose((cx, cy + 0.02), -14)
    P.water("#050404", rings=1.5)
    base, major = P.emission("skala", "#8f8a86", 0.55), P.emission("skala_besar", "#f4ece4", 1.3)
    n = 80
    for i in range(n + 1):
        a = ARC[0] + (ARC[1] - ARC[0]) * i / n
        big = i % 10 == 0
        ln = 0.024 if big else 0.012
        q = r + 0.016 + ln / 2
        P.box("skala", (ln, 0.0016 if big else 0.0009, 0.0008), (cx + q * math.cos(a), cy + q * math.sin(a), 0.0022), major if big else base, (0, 0, a), 0)
    P.tube("jalur", [(cx + r * math.cos(a), cy + r * math.sin(a), 0.002) for a in (ARC[0] + (ARC[1] - ARC[0]) * i / 48 for i in range(49))], 0.0011, base, taper=False)
    # riak bercahaya: lingkaran penuh yang makin redup ke luar, busur ukur adalah lingkaran pertamanya
    for k, (rr, st) in enumerate(((r + 0.075, 0.55), (r + 0.135, 0.34), (r + 0.215, 0.20), (r + 0.32, 0.11), (r + 0.46, 0.06))):
        m = P.emission(f"riak_{k}", "#ff7a2a", st)
        P.tube("jalur", [(cx + rr * math.cos(a), cy + rr * math.sin(a), 0.002) for a in (math.tau * i / 96 for i in range(97))], 0.0010 + k * 0.0003, m, taper=False)
    heat = P.silk_material("hawa", "#ffb070", "#ff4a0c", 0.6, 0.02, 2.8)
    P.silk("kain", [(-0.30, 0.34, 0.01), (-0.10, 0.40, 0.09), (0.14, 0.42, 0.16), (0.40, 0.38, 0.24), (0.80, 0.34, 0.34)], (0.02, 0.05, 0.08, 0.08, 0.10), heat, 5, 2.4, 0.04)
    P.rim("#ff8a4a", "#fff0e2", 34, 12, 6, 12)
    P.dust("#ffc89a", 4, 24, 15)
    P.world("#0b0604", 0.3)


def penutup(place):
    """Layar putih menerangi ruangan: jalan keluar ke halaman pertanyaan yang terang."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-terang.png", glow=3.2)
    pose(yaw=0)
    P.backdrop("#ffffff", "#b9c0cc", "#3a404b", 0.50, center=(0, 0.17), radius=0.42, seed=81, shaft=0.0)
    P.water("#050506")
    P.rim("#ffffff", "#ffffff", 40, 12, 5, 8)
    light = P.silk_material("cahaya", "#ffffff", "#aab6c8", 0.95, 0.03, 2.5)
    for side, sd in ((-1, 2), (1, 7)):
        P.silk("kain", [(0.05 * side, 0.42, 0.04), (0.26 * side, 0.44, 0.14), (0.44 * side, 0.44, 0.32), (0.62 * side, 0.44, 0.44), (1.0 * side, 0.44, 0.66)], (0.02, 0.06, 0.10, 0.10, 0.14), light, sd, 2.4, 0.05)
    P.dust("#ffffff", 2.5, 24, 16, center=(0, 0.35, 0.28), size=(0.0003, 0.0008))
    P.world("#0a0b0d", 0.35)


SECTIONS = {f.__name__: f for f in (pembuka, rekomendasi, bandingkan, anggaran, penutup)}


def dial_points(cam, device):
    """Titik busur dalam piksel gambar penuh, untuk garis dan pegangan interaktif di web."""
    cx, cy, r = DIAL[device]
    bpy.context.view_layer.update()
    pts = []
    for i in range(41):
        a = ARC[0] + (ARC[1] - ARC[0]) * i / 40
        v = world_to_camera_view(bpy.context.scene, cam, Vector((cx + r * math.cos(a), cy + r * math.sin(a), 0.002)))
        pts.append([round(v.x * RES[device][0], 1), round((1 - v.y) * RES[device][1], 1)])
    return pts


def main():
    global device_now
    OUT.mkdir(parents=True, exist_ok=True)
    P.WORLDS.update(SECTIONS)
    P.EXPOSURE.update({k: 0.2 for k in SECTIONS})
    for name in B.arg("--bagian", ",".join(SECTIONS)).split(","):
        for device in B.DEVICES:
            device_now = device
            cam = P.build(name)
            pos, target, fov, stop = CAMERA[name][device]
            B.set_camera(cam, pos, target, fov)
            cam.data.dof.use_dof = True
            cam.data.dof.focus_distance = (B.three_to_blender(pos) - bpy.data.objects["laptop"].location - Vector((0, 0, 0.1))).length
            cam.data.dof.aperture_fstop = stop
            sc = bpy.context.scene
            sc.render.resolution_x, sc.render.resolution_y = RES[device]
            if name == "anggaran":
                f = OUT / "busur.json"
                data = json.loads(f.read_text()) if f.exists() else {}
                data[device] = dial_points(cam, device)
                f.write_text(json.dumps(data))
            P.render_to(OUT / f"{name}-{device}.png", RES[device])


if __name__ == "__main__":
    main()
