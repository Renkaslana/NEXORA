"""Seluruh landing sebagai satu gerak: pembuka, empat persona, rekomendasi, bandingkan, anggaran, penutup.

Layar tiap laptop sejak awal menampilkan bagian berikutnya dan kamera terbang masuk ke sana (lihat persona_scenes.py).
Tanpa pilihan: gambar diam. --anim [--gerbang]: sekuens. --loop: putaran saat berhenti.
--buka: laptop pembuka yang membuka, sebelum bingkai 0 sekuens.

Panggung, bahan, dan cahaya diambil dari persona_scenes.py supaya semuanya satu dunia. Jalankan dari root repo:

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup \
      --python scripts/blender/landing_scenes.py -- [--bagian pembuka,anggaran] [--devices desktop,mobile] \
      [--samples 96] [--scale 100]

Hasil: scripts/blender/out/landing/{<bagian>-<perangkat>.png, seq/, loop/}, dan busur.json (titik busur anggaran di gambar).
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


PLINTH = 0.046  # tinggi alas laptop pembuka
LEAD = 72  # bingkai laptop membuka sebelum bingkai 0; sama dengan LEAD di landing-stage.tsx
CLOSED = 3.6  # sudut tutup saat halaman dibuka: tampak tertutup, celahnya cukup untuk cahaya
LEAK = 0.36
FONT = B.ROOT / "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf"
START = {"desktop": ((0.05, 0.42, 0.88), (-0.135, 0.095, 0)), "mobile": ((0.10, 0.74, 1.75), (0.0, 0.195, 0))}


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


def pose(loc=(0, 0), yaw=None):
    o = bpy.data.objects["laptop"]
    o.location.x, o.location.y = loc
    if yaw is not None:
        o.rotation_euler = (0, 0, math.radians(yaw))


# ------------------------------------------------------------------ bagian

def pembuka(place):
    """Laptop tertutup di alas logam bundar, cahaya bara (warna dunia Gamer) bocor dari celah layarnya."""
    P.dark_laptop()
    place(z=PLINTH + 0.0022, explode=0, screen="screen-gamer.png", glow=2.6)
    pose(yaw=-28)
    metal = B.mat("alas", "#26262a", rough=0.30, metal=1.0)
    P.cylinder("alas", 0.232, PLINTH - 0.010, (0, 0, PLINTH / 2 + 0.005), metal, bevel=0.004, seg=192)
    P.cylinder("alas_kaki", 0.222, 0.012, (0, 0, 0.004), metal, bevel=0.001, seg=192)
    ring = [(0.2325 * math.cos(math.tau * i / 128), 0.2325 * math.sin(math.tau * i / 128), 0.0135) for i in range(129)]
    P.tube("garis_alas", ring, 0.0019, P.emission("garis_alas", "#ff5a0c", 1.5), taper=False)

    lid, laptop = bpy.data.objects["lid"], bpy.data.objects["laptop"]
    # logo timbul di punggung tutup, terbaca dari depan saat laptop tertutup
    cu = bpy.data.curves.new("logo", "FONT")
    cu.body, cu.size, cu.extrude, cu.offset, cu.align_x, cu.align_y = "SPECO", 0.036, 0.0003, 0.0003, "CENTER", "CENTER"
    cu.font = bpy.data.fonts.load(str(FONT))
    cu.space_character = 1.12
    text = bpy.data.objects.new("logo_teks", cu)
    bpy.context.scene.collection.objects.link(text)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(text.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(text)
    logo = bpy.data.objects.new("logo", mesh)
    bpy.context.scene.collection.objects.link(logo)
    mesh.materials.clear()
    mesh.materials.append(B.mat("logo", "#f4eee8", rough=0.55))
    logo.parent = lid
    logo.location = (0, -0.105, B.LID_T + 0.0004)
    open_ = lid.matrix_basis.copy()
    leak = P.area("celah", (0, 0, 0), (0.27, 0.13), LEAK, "#ff3c0a")  # di bawah tutup, menyinari papan ketik
    leak.parent = laptop
    leak.location = (0, -0.035, B.BASE_H + 0.0035)
    leak.rotation_euler = (0, 0, 0)

    def step(f, o=0.0):  # tutup membuka mengikuti scroll dan selesai sebelum kamera terbang (HOLD)
        x = min(1, max(0, (f + LEAD - 3) / (LEAD + P.HOLD - 5)))
        a = CLOSED + (108 - CLOSED) * x * x * (3 - 2 * x)
        lid.matrix_basis = open_ @ Matrix.Rotation(math.radians(108 - a), 4, "X")
        leak.data.energy = LEAK * (1 + 0.8 * (1 - math.cos(o)) / 2) * (1 - P.smooth(x * 2.2))
        leak.location.z = B.BASE_H + 0.0035 + 0.10 * P.smooth(x * 1.5)
        bpy.context.view_layer.update()
    step(0)
    P.ANIM.append(step)
    P.backdrop("#ff8a3c", "#ff3a0a", "#8c0f02", 0.55, center=(0.22, 0.20), seed=3, shaft=0.5)
    P.water("#060303", rings=0.8)
    hot = P.silk_material("bara", "#ffb066", "#ff2c04", 1.7, 0.05, 2.4)
    P.silk("kain", [(-0.16, 0.42, 0.02), (0.04, 0.44, 0.12), (0.20, 0.46, 0.30), (0.42, 0.44, 0.40), (0.62, 0.45, 0.62), (0.80, 0.46, 0.95)], (0.05, 0.10, 0.12, 0.13, 0.12, 0.15), hot, 1, 2.6, 0.05, sway=0.30)
    P.dust("#ff7a2a", 8, 60, 12, spread=(0.24, 0.10, 0.18), center=(0.26, 0.40, 0.30))
    P.rim("#ff4a14", "#ffd2b4", 24, 13, 8, 9)
    P.pulse("rim_kanan", 0.5, (0, -0.24, 0.08))
    P.pulse("rim_belakang", 0.35, (-0.30, 0, 0))
    P.world("#120302", 0.25)


def rekomendasi(place):
    """Deretan laptop dari semua dunia tadi, dihubungkan satu kain biru. Satu maju dan disorot hangat."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-kantor.png", glow=1.7)
    pose((0, -0.30), 0)
    P.backdrop("#9dbcff", "#2a55c0", "#0a1746", 0.55, center=(0, 0.02), radius=0.34, seed=52, shaft=0.0)
    P.water("#040507", center=(0, -0.30), rings=1.2)
    for i, (x, y, yaw, img, glow) in enumerate((
        (-0.43, 0.20, 20, "screen-mahasiswa.png", 0.30), (0.43, 0.20, -20, "screen-kreator.png", 0.55),
        (-0.84, 0.50, 30, "screen-gamer.png", 0.35), (0.84, 0.50, -30, "screen-wallpaper.png", 0.55),
    )):
        clone(f"lp{i}", (x, y, 0.004), yaw, img, glow)
    band = P.silk_material("pita", "#c4d8ff", "#1f58f0", 1.0, 0.03, 2.6)
    P.silk("kain", [(-1.50, 0.85, 0.40), (-0.85, 0.80, 0.22), (-0.30, 0.74, 0.17), (0.25, 0.74, 0.24), (0.80, 0.80, 0.20), (1.50, 0.85, 0.42)], (0.12, 0.09, 0.07, 0.08, 0.09, 0.12), band, 4, 2.4, 0.05, nu=560)
    P.area("rim_belakang", (0, 0.95, 0.62), (2.2, 0.14), 30, "#7fa4ff", target=(0, 0.1, 0.12))
    P.area("rim_kiri", (-1.35, 0.1, 0.45), (0.08, 0.9), 14, "#6f95ff", target=(-0.4, 0.2, 0.12))
    P.area("rim_kanan", (1.35, 0.1, 0.45), (0.08, 0.9), 14, "#6f95ff", target=(0.4, 0.2, 0.12))
    P.spot("sorot", (0.10, -0.12, 1.5), (0, -0.32, 0.05), 120, "#fff0dc", 16, 0.6, 0.03)
    # cahaya hangat khusus laptop pilihan, supaya bedanya terlihat pada logam tanpa memantul di laptop lain
    warm = P.area("khusus", (0, 0.02, 0.62), (0.34, 0.08), 26, "#ffd0a0", target=(0, -0.3, 0.14))
    only = bpy.data.collections.new("pilihan")
    for o in bpy.data.objects["laptop"].children_recursive:
        only.objects.link(o)
    warm.light_linking.receiver_collection = only
    P.dust("#cfe0ff", 3, 18, 13, spread=(0.4, 0.1, 0.06), center=(0, 0.35, 0.22), size=(0.0003, 0.0008))
    P.world("#050914", 0.3)


def bandingkan(place):
    """Dua laptop saling berhadapan: sisi sejuk dan sisi hangat. Ruang di antaranya untuk tabel."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-kreator.png", glow=1.5)
    wide = P.DEVICE == "desktop"
    x, yaw = (0.455, 30) if wide else (0.158, 16)
    pose((x, 0), -yaw)
    clone("kiri", (-x, 0, 0.004), yaw, "screen-kantor.png", 1.4, paint=body("perak", "#b9bdc4", 0.26))
    P.water("#040405", center=(x, 0))
    P.area("rim_belakang", (0, 0.85, 0.60), (1.7, 0.12), 14, "#f2f4ff", target=(0, 0, 0.12))
    P.area("rim_kiri", (-x - 0.62, 0.32, 0.42), (0.08, 0.8), 18, "#5d8cff", target=(-x, 0, 0.1))
    P.area("rim_kanan", (x + 0.62, 0.32, 0.42), (0.08, 0.8), 18, "#ff6a3c", target=(x, 0, 0.1))
    P.area("atas", (0, -0.05, 1.2), (1.3, 0.25), 8, "#ffffff", target=(0, 0, 0))
    cool = P.silk_material("sejuk", "#bcd6ff", "#1f5cf0", 1.05, 0.04, 2.7)
    warm = P.silk_material("hangat_kain", "#ffc08a", "#ff3a12", 1.0, 0.04, 2.8)
    # desktop: kain berakhir di balik laptopnya, tengah tetap gelap untuk tabel
    xs = (0.96, 0.84, 0.72, 0.58, 0.40) if wide else (0.44, 0.34, 0.21, 0.09, 0.01)
    zs = ((0.44, 0.84), (0.44, 0.64), (0.42, 0.45), (0.42, 0.25), (0.44, 0.05)) if wide else ((0.44, 0.62), (0.44, 0.44), (0.42, 0.30), (0.42, 0.14), (0.44, 0.03))
    for side, m, sd in ((-1, cool, 3), (1, warm, 3)):
        P.silk("kain", [(side * a, y, z) for a, (y, z) in zip(xs, zs)], (0.10, 0.13, 0.12, 0.08, 0.03), m, sd, 2.4, 0.05)
    P.dust("#ffe4d2", 3, 14, 14, spread=(0.5, 0.1, 0.05), center=(0, 0.4, 0.12), size=(0.0003, 0.0007))
    P.world("#07070a", 0.3)


def anggaran(place):
    """Riak lantai menjadi busur pengatur anggaran: garis ukur mengelilingi laptop."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-wallpaper.png", glow=1.7)
    cx, cy, r = DIAL[P.DEVICE]
    pose((cx, cy + 0.02), -14)
    sky = P.backdrop("#ffb27a", "#ff6a1a", "#7a2606", 1.7, center=(0.0, 0.88), radius=0.56, seed=71, shaft=0.0)
    sky.visible_camera = False  # hanya terlihat sebagai pantulan: riak airnya sendiri yang menyala, tanpa garis cakrawala
    P.water("#050404", center=(cx, cy), rings=2.6)
    base, major = P.emission("skala", "#8f8a86", 0.55), P.emission("skala_besar", "#f4ece4", 1.3)
    n = 80
    for i in range(n + 1):
        a = ARC[0] + (ARC[1] - ARC[0]) * i / n
        big = i % 10 == 0
        ln = 0.024 if big else 0.012
        q = r + 0.016 + ln / 2
        P.box("skala", (ln, 0.0016 if big else 0.0009, 0.0008), (cx + q * math.cos(a), cy + q * math.sin(a), 0.0022), major if big else base, (0, 0, a), 0)
    P.tube("jalur", [(cx + r * math.cos(a), cy + r * math.sin(a), 0.002) for a in (ARC[0] + (ARC[1] - ARC[0]) * i / 48 for i in range(49))], 0.0011, base, taper=False)
    for k, (rr, st) in enumerate(((r + 0.075, 0.5), (r + 0.16, 0.16))):
        P.tube("jalur", [(cx + rr * math.cos(a), cy + rr * math.sin(a), 0.002) for a in (math.tau * i / 96 for i in range(97))], 0.0010, P.emission(f"riak_{k}", "#ff7a2a", st), taper=False)
    P.rim("#ff8a4a", "#fff0e2", 20, 10, 5, 5)
    P.world("#0b0604", 0.3)
    f = OUT / "busur.json"
    data = json.loads(f.read_text()) if f.exists() else {}
    data[P.DEVICE] = dial_points(P.DEVICE)
    f.write_text(json.dumps(data))


def penutup(place):
    """Layar menampilkan pertanyaan pertama wizard dan menerangi ruangan: jalan keluar ke halaman yang terang."""
    P.dark_laptop()
    place(z=0.004, explode=0, screen="screen-tanya.png" if P.DEVICE == "desktop" else "screen-tanya-hp.png", glow=1.15)
    pose(yaw=0)
    P.backdrop("#ffffff", "#c3cbd8", "#39404c", 0.60, center=(0, 0.08), radius=0.25, seed=81, shaft=0.0)
    P.water("#050506", rings=1.2)
    light = P.silk_material("cahaya", "#ffffff", "#8fa0b8", 1.0, 0.03, 2.7)
    for side in (-1, 1):
        P.silk("kain", [(0.05 * side, 0.42, 0.04), (0.30 * side, 0.44, 0.12), (0.52 * side, 0.44, 0.30), (0.70 * side, 0.44, 0.46), (1.05 * side, 0.44, 0.72)], (0.02, 0.06, 0.10, 0.11, 0.15), light, 3, 2.4, 0.05)
    P.rim("#ffffff", "#ffffff", 40, 12, 5, 8)
    P.dust("#ffffff", 2.5, 14, 16, spread=(0.3, 0.1, 0.05), center=(0, 0.35, 0.14), size=(0.0003, 0.0007))
    P.world("#0a0b0d", 0.35)
    glow = next(n for n in B.MATS["screen"].node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Strength"]

    def step(f, o=0.0):  # layar naik ke putih halaman web saat memenuhi bingkai
        glow.default_value = 1.15 + 0.47 * P.smooth(P.away(f))
    P.ANIM.append(step)


SECTIONS = {f.__name__: f for f in (pembuka, rekomendasi, bandingkan, anggaran, penutup)}


def dial_points(device):
    """Titik busur dalam piksel gambar penuh, untuk garis dan pegangan interaktif di web."""
    cx, cy, r = DIAL[device]
    sc = bpy.context.scene
    cam = sc.camera
    pos, target, fov, _ = CAMERA["anggaran"][device]
    B.set_camera(cam, pos, target, fov)
    sc.render.resolution_x, sc.render.resolution_y = RES[device]
    bpy.context.view_layer.update()
    pts = []
    for i in range(41):
        a = ARC[0] + (ARC[1] - ARC[0]) * i / 40
        v = world_to_camera_view(sc, cam, Vector((cx + r * math.cos(a), cy + r * math.sin(a), 0.002)))
        pts.append([round(v.x * RES[device][0], 1), round((1 - v.y) * RES[device][1], 1)])
    return pts


def main():
    P.OUT = OUT
    P.ORDER = ["pembuka", *P.ORDER, "rekomendasi", "bandingkan", "anggaran", "penutup"]
    P.PERSONAS = B.arg("--bagian", ",".join(P.ORDER)).split(",")
    P.WORLDS.update(SECTIONS)
    P.EXPOSURE.update({k: 0.2 for k in SECTIONS})
    P.VIEWS.update(CAMERA)
    P.BOOST.update(pembuka=3.0, rekomendasi=2.2, bandingkan=2.6)
    P.STILL.add("anggaran")
    P.FINAL = "penutup"
    P.LEAD["pembuka"] = LEAD
    P.START["pembuka"] = START
    OUT.mkdir(parents=True, exist_ok=True)
    P.main()


if __name__ == "__main__":
    main()
