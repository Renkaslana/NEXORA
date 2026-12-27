"""Draf paruh kedua landing: satu pengambilan gambar panjang tanpa potongan, dari Kantor sampai pertanyaan pertama.

Cerita = cara kerja SPECO: kebutuhan (kantor), batas (anggaran), satu yang cocok (rekomendasi), bandingkan, mulai.
Satu laptop, satu ruang, satu kamera. Kamera tiba di stasiun k tepat pada bingkai k * SPAN.

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup \
      --python scripts/blender/landing_take.py -- [--devices desktop,mobile] [--frames 0-360] [--loop] [--kantor] \
      [--samples 16] [--scale 35]

--kantor: ruang Kantor dengan kamera dan laptop yang sama (bingkai 0-47), dilebur ke ruang ini oleh grade_take.py.
Hasil: scripts/blender/out/landing/take/{seq,kantor,loop}/<perangkat>/
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_speco_laptop as B  # noqa: E402
import landing_scenes as L  # noqa: E402
import persona_scenes as P  # noqa: E402

OUT = L.OUT / "take"
SPAN, LOOP, KANTOR_END = 72, 24, 48
KANTOR, ANGGARAN, REKOMENDASI, BANDINGKAN, PENUTUP, MULAI = (SPAN * k for k in range(6))
STEPS = []  # fungsi(g, o)

VIEW = {d: [
    (*P.CAMERA[d][:2], 1.6),
    (*L.CAMERA["anggaran"][d][:2], 8),
    ((0, 0.40, 1.65), (0, 0.205, -0.30), 2.8) if d == "desktop" else ((0, 0.52, 2.05), (0, 0.225, -0.30), 2.8),
    (*L.CAMERA["bandingkan"][d][:2], 5.6),
    (*L.CAMERA["penutup"][d][:2], 5.6),
] for d in ("desktop", "mobile")}
# lengkung tambahan di tengah tiap perpindahan (three): mundur, turun memutar, menyamping, turun
BOW = [(0.10, 0.10, 0.45), (0.38, 0.0, 0.15), (-0.30, 0.03, 0.10), (0.22, -0.05, 0.15)]


def ease(x):
    """Melambat di stasiun tetapi tidak pernah benar-benar berhenti."""
    return 0.06 * x + 0.94 * P.smooth(x)


def key(g, *pts):
    """Nilai pada bingkai g dari titik (bingkai, nilai), dilunakkan di antaranya."""
    if g <= pts[0][0]:
        return pts[0][1]
    for (a, u), (b, v) in zip(pts, pts[1:]):
        if g <= b:
            x = (g - a) / (b - a)
            return u + (v - u) * x * x * (3 - 2 * x)
    return pts[-1][1]


def path(g):
    """Letak laptop utama: x, y, yaw."""
    x, yaw = (0.455, 30) if P.DEVICE == "desktop" else (0.158, 16)
    k = min(3, int(g // SPAN))
    e = ease(min(1, g / SPAN - k))
    s = [(0, 0, P.YAW), (0, 0, -14), (0, 0, 0), (-x, 0, yaw), (0, 0, 0)]
    return [a + (b - a) * e for a, b in zip(s[k], s[k + 1])]


def move(cam, g):
    o = bpy.data.objects["laptop"]
    x, y, yaw = path(g)
    o.location = (x, y, 0.0022)
    o.rotation_euler = (0, 0, math.radians(yaw))
    bpy.context.view_layer.update()
    fov = P.CAMERA[P.DEVICE][2]
    if g > PENUTUP:
        was, P.NOW = P.NOW, "penutup"
        P.fly(cam, P.DEVICE, P.HOLD + P.EXIT * (g - PENUTUP) / SPAN)
        P.NOW = was
        return
    k = min(3, int(g // SPAN))
    t = g / SPAN - k
    e = ease(t)
    (p0, q0, s0), (p1, q1, s1) = VIEW[P.DEVICE][k:k + 2]
    bow = P.smooth(t) * (1 - P.smooth(t)) * 4
    pos = [a + (b - a) * e + c * bow for a, b, c in zip(p0, p1, BOW[k])]
    tgt = [a + (b - a) * e for a, b in zip(q0, q1)]
    cam.rotation_mode = "XYZ"
    B.set_camera(cam, pos, tgt, fov)
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = s0 * (s1 / s0) ** e
    cam.data.dof.focus_distance = (B.three_to_blender(pos) - o.location - Vector((0, 0, 0.1))).length


# ------------------------------------------------------------------ kelompok yang menyala dan padam bersama

def gain(m):
    """Pengatur terang sebuah bahan bercahaya: fungsi(w), w = 0 tidak terlihat sama sekali."""
    nt = m.node_tree
    em = next(n for n in nt.nodes if n.type == "EMISSION")
    base = em.inputs["Strength"].default_value
    mix = next((n for n in nt.nodes if n.type == "MIX_SHADER"), None)
    if mix:  # kain: tembus pandangnya yang diatur
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        nt.links.new(mix.inputs[0].links[0].from_socket, mul.inputs[0])
        nt.links.new(mul.outputs[0], mix.inputs[0])
        return lambda w: setattr(mul.inputs[1], "default_value", w)
    if m.name.startswith("kabut"):  # kabut ditambahkan, tidak menutupi kabut lain di belakangnya
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        add, tr = nt.nodes.new("ShaderNodeAddShader"), nt.nodes.new("ShaderNodeBsdfTransparent")
        nt.links.new(em.outputs[0], add.inputs[0])
        nt.links.new(tr.outputs[0], add.inputs[1])
        nt.links.new(add.outputs[0], out.inputs["Surface"])
    return lambda w: setattr(em.inputs["Strength"], "default_value", base * w)


def group(center, keys, make):
    """Jalankan make(); semua lampu dan bahan bercahaya barunya mengikuti keys. center = bingkai saat ia di posisi asli."""
    sc = bpy.context.scene
    old, n = set(sc.objects), len(P.ANIM)
    make()
    new = [o for o in sc.objects if o not in old]
    lamps = [(o.data, o.data.energy) for o in new if o.type == "LIGHT"]
    mats = [gain(m) for m in {o.data.materials[0] for o in new if o.type != "LIGHT"}]
    anim = P.ANIM[n:]
    del P.ANIM[n:]

    def step(g, o):
        w = key(g, *keys)
        for q in new:
            q.hide_render = w < 0.004 or q.get("buang", False)
        if w < 0.004:
            return
        for d, e in lamps:
            d.energy = e * w
        for f in mats:
            f(w)
        for f in anim:
            f(g - center, o)
    STEPS.append(step)
    return new


def ripples():
    """Air hitam; riaknya selalu berpusat di laptop utama."""
    air = P.water("#050506")
    del P.ANIM[-1]
    tex = next(n for n in air.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE")
    n, w = 1100, 4.4
    ax = np.linspace(-w / 2, w / 2, n, dtype=np.float32)
    X, Y = np.meshgrid(ax, ax)
    warp, swell = (P.fbm(n, n, 7, 2.2) - 0.5) * 0.05, (P.fbm(n, n, 8, 2.0) - 0.5) * 0.012

    def step(g, o):
        x, y, yaw = path(g)
        c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
        xr, yr = (X - x) * c + (Y - y) * s, -(X - x) * s + (Y - y) * c
        r = np.hypot(np.clip(np.abs(xr) - 0.10, 0, None), np.clip(np.abs(yr) - 0.06, 0, None))
        amp = np.exp(-np.clip(r - 0.05, 0, None) * 4.2) * key(g, (20, 1.0), (ANGGARAN, 2.6), (REKOMENDASI, 1.2))
        k = 0.5 + 0.5 * np.sin((r + warp) * 2 * math.pi / 0.052 - g * 0.20 - 2 * o)
        old = tex.image
        tex.image = P.image_from("riak", np.repeat(((k ** 1.6 * amp * 0.0022 + swell) * 60 + 0.5)[..., None], 3, 2), True)
        bpy.data.images.remove(old)
    STEPS.append(step)


def glow_of(m):
    return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Strength"]


def screen():
    """Layar laptop utama: kalender, lalu pertanyaan pertama wizard menjelang akhir."""
    m = B.MATS["screen"]
    nt = m.node_tree
    a = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    b, mix = nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeMix")
    b.image = bpy.data.images.load(str(B.TEX / ("screen-tanya.png" if P.DEVICE == "desktop" else "screen-tanya-hp.png")))
    b.extension, b.interpolation = a.extension, a.interpolation
    if a.inputs["Vector"].links:
        nt.links.new(a.inputs["Vector"].links[0].from_socket, b.inputs["Vector"])
    mix.data_type = "RGBA"
    for ln in list(a.outputs["Color"].links):
        nt.links.new(mix.outputs[2], ln.to_socket)
    nt.links.new(a.outputs["Color"], mix.inputs[6])
    nt.links.new(b.outputs["Color"], mix.inputs[7])
    glow = glow_of(m)

    def step(g, o):
        mix.inputs[0].default_value = key(g, (BANDINGKAN + 26, 0), (BANDINGKAN + 54, 1))
        glow.default_value = key(g, (0, 1.25), (ANGGARAN, 1.5), (BANDINGKAN, 1.4), (PENUTUP, 1.15), (PENUTUP + 20, 1.15), (MULAI, 1.62))
    STEPS.append(step)


def others():
    """Laptop lain: muncul dari air sesudah anggaran, meredup, lalu tenggelam. Satu maju menjadi pesaing."""
    dark = L.body("gelap", "#3a3b3f", 0.30)
    x, yaw = (0.455, -30) if P.DEVICE == "desktop" else (0.158, -16)
    for i, (px, py, a, img, dim) in enumerate((
        (0.43, 0.50, -20, "screen-kreator.png", 0.55), (-0.43, 0.50, 20, "screen-mahasiswa.png", 0.30),
        (-0.84, 0.80, 30, "screen-gamer.png", 0.35), (0.84, 0.80, -30, "screen-wallpaper.png", 0.55),
    )):
        root = L.clone(f"lp{i}", (px, py, 0.004), a, img, 1.0, paint=dark)
        glow = glow_of(bpy.data.materials[f"layar_lp{i}"])
        t = ANGGARAN + 12 + 5 * i
        rival = i == 0
        parts = [root, *root.children_recursive]

        def step(g, o, root=root, glow=glow, t=t, rival=rival, dim=dim, px=px, py=py, a=a, i=i, parts=parts):
            up = key(g, (t, 0), (t + 34, 1))
            down = key(g, (BANDINGKAN + 8, 0), (BANDINGKAN + 52, 1)) if rival else key(g, (REKOMENDASI + 12, 0), (REKOMENDASI + 46, 1))
            z = up * (1 - down)
            m = key(g, (REKOMENDASI + 8, 0), (BANDINGKAN - 6, 1)) if rival else 0
            root.location = (px + (x - px) * m, py - py * m + 0.25 * down * rival, 0.004 - 0.30 * (1 - z))
            root.rotation_euler.z = math.radians(a + (yaw - a) * m)
            glow.default_value = z * (key(g, (REKOMENDASI - 26, 1.3), (REKOMENDASI - 4, dim), (REKOMENDASI + 12, dim), (BANDINGKAN - 8, 1.5)) if rival else key(g, (REKOMENDASI - 26, 1.3), (REKOMENDASI - 4, dim)))
            for q in parts:
                q.hide_render = z < 0.002
        STEPS.append(step)


def take(place):
    desk = P.DEVICE == "desktop"
    place(z=0.0022, explode=0, screen="screen-kantor.png", glow=1.25)
    ripples()
    others()  # sebelum screen(): salinannya memakai bahan layar yang belum diubah
    screen()

    # Kantor: cahaya yang sama dengan ruang Kantor, supaya leburannya tidak terlihat
    group(0, [(24, 1), (64, 0)], lambda: P.rim("#4a80ff", "#e6eeff", 30, 9))

    def anggaran():
        P.backdrop("#ffb27a", "#ff6a1a", "#7a2606", 1.7, center=(0, 0.88), radius=0.56, seed=71, shaft=0.0).visible_camera = False
        cx, cy, r = L.DIAL[P.DEVICE]
        lo, hi = L.ARC
        base, major = P.emission("skala", "#8f8a86", 0.55), P.emission("skala_besar", "#f4ece4", 1.3)
        for i in range(81):
            a, big = lo + (hi - lo) * i / 80, i % 10 == 0
            ln = 0.024 if big else 0.012
            q = r + 0.016 + ln / 2
            P.box("skala", (ln, 0.0016 if big else 0.0009, 0.0008), (cx + q * math.cos(a), cy + q * math.sin(a), 0.0022), major if big else base, (0, 0, a), 0)
        P.tube("jalur", [(cx + r * math.cos(a), cy + r * math.sin(a), 0.002) for a in (lo + (hi - lo) * i / 48 for i in range(49))], 0.0011, base, taper=False)
        P.rim("#ff8a4a", "#fff0e2", 20, 10, 5, 5)
    group(ANGGARAN, [(26, 0), (62, 1), (ANGGARAN + 12, 1), (ANGGARAN + 40, 0)], anggaran)

    def rings():
        r = L.DIAL[P.DEVICE][2]
        for k, (rr, st) in enumerate(((r + 0.075, 0.5), (r + 0.16, 0.16))):
            P.tube(f"cincin{k}", [(rr * math.cos(a), rr * math.sin(a), 0.002) for a in (math.tau * i / 96 for i in range(97))], 0.0010, P.emission(f"riak_{k}", "#ff7a2a", st), taper=False)
    made = group(ANGGARAN, [(22, 0), (56, 1), (ANGGARAN + 12, 1), (ANGGARAN + 48, 0)], rings)

    def grow(g, o):  # riak laptop melebar menjadi cincin anggaran, lalu terus melebar sampai hilang
        s = key(g, (18, 0.35), (ANGGARAN - 4, 1), (ANGGARAN + 4, 1), (ANGGARAN + 52, 1.9))
        for q in made:
            q.scale = (s, s, 1)
    STEPS.append(grow)

    def rekomendasi():
        P.backdrop("#9dbcff", "#2a55c0", "#0a1746", 0.55, center=(0, 0.02), radius=0.34, seed=52, shaft=0.0)
        band = P.silk_material("pita", "#c4d8ff", "#1f58f0", 1.0, 0.03, 2.6)
        P.silk("kain", [(-1.50, 1.15, 0.40), (-0.85, 1.10, 0.22), (-0.30, 1.04, 0.17), (0.25, 1.04, 0.24), (0.80, 1.10, 0.20), (1.50, 1.15, 0.42)], (0.12, 0.09, 0.07, 0.08, 0.09, 0.12), band, 4, 2.4, 0.05, nu=560)
        P.area("rim_belakang", (0, 1.25, 0.62), (2.2, 0.14), 30, "#7fa4ff", target=(0, 0.4, 0.12))
        P.area("rim_kiri", (-1.35, 0.4, 0.45), (0.08, 0.9), 14, "#6f95ff", target=(-0.4, 0.5, 0.12))
        P.area("rim_kanan", (1.35, 0.4, 0.45), (0.08, 0.9), 14, "#6f95ff", target=(0.4, 0.5, 0.12))
        P.dust("#cfe0ff", 3, 18, 13, spread=(0.4, 0.1, 0.06), center=(0, 0.65, 0.22), size=(0.0003, 0.0008))
    group(REKOMENDASI, [(ANGGARAN + 22, 0), (REKOMENDASI - 14, 1), (REKOMENDASI + 12, 1), (REKOMENDASI + 46, 0)], rekomendasi)

    def pilihan():  # sorot hangat: jatuh pada satu laptop sesudah semuanya terlihat
        P.spot("sorot", (0.10, 0.18, 1.5), (0, -0.02, 0.05), 100, "#fff0dc", 16, 0.6, 0.03)
        warm = P.area("khusus", (0, 0.32, 0.62), (0.34, 0.08), 22, "#ffd0a0", target=(0, 0, 0.14))
        only = bpy.data.collections.new("pilihan")
        for o in bpy.data.objects["laptop"].children_recursive:
            only.objects.link(o)
        warm.light_linking.receiver_collection = only
    group(REKOMENDASI, [(REKOMENDASI - 34, 0), (REKOMENDASI - 4, 1), (REKOMENDASI + 10, 1), (REKOMENDASI + 44, 0)], pilihan)

    def bandingkan():
        x = 0.455 if desk else 0.158
        P.area("rim_belakang", (0, 0.85, 0.60), (1.7, 0.12), 14, "#f2f4ff", target=(0, 0, 0.12))
        P.area("rim_kiri", (-x - 0.62, 0.32, 0.42), (0.08, 0.8), 18, "#5d8cff", target=(-x, 0, 0.1))
        P.area("rim_kanan", (x + 0.62, 0.32, 0.42), (0.08, 0.8), 18, "#ff6a3c", target=(x, 0, 0.1))
        P.area("atas", (0, -0.05, 1.2), (1.3, 0.25), 8, "#ffffff", target=(0, 0, 0))
        cool = P.silk_material("sejuk", "#bcd6ff", "#1f5cf0", 1.05, 0.04, 2.7)
        warm = P.silk_material("hangat_kain", "#ffc08a", "#ff3a12", 1.0, 0.04, 2.8)
        xs = (0.96, 0.84, 0.72, 0.58, 0.40) if desk else (0.44, 0.34, 0.21, 0.09, 0.01)
        zs = ((0.44, 0.84), (0.44, 0.64), (0.42, 0.45), (0.42, 0.25), (0.44, 0.05)) if desk else ((0.44, 0.62), (0.44, 0.44), (0.42, 0.30), (0.42, 0.14), (0.44, 0.03))
        for side, m, sd in ((-1, cool, 3), (1, warm, 3)):
            P.silk("kain", [(side * a, y, z) for a, (y, z) in zip(xs, zs)], (0.10, 0.13, 0.12, 0.08, 0.03), m, sd, 2.4, 0.05)
    group(BANDINGKAN, [(REKOMENDASI + 26, 0), (BANDINGKAN - 10, 1), (BANDINGKAN + 12, 1), (BANDINGKAN + 44, 0)], bandingkan)

    def penutup():
        P.backdrop("#ffffff", "#c3cbd8", "#39404c", 0.60, center=(0, 0.08), radius=0.25, seed=81, shaft=0.0)
        light = P.silk_material("cahaya", "#ffffff", "#8fa0b8", 1.0, 0.03, 2.7)
        for side in (-1, 1):
            P.silk("kain", [(0.05 * side, 0.42, 0.04), (0.30 * side, 0.44, 0.12), (0.52 * side, 0.44, 0.30), (0.70 * side, 0.44, 0.46), (1.05 * side, 0.44, 0.72)], (0.02, 0.06, 0.10, 0.11, 0.15), light, 3, 2.4, 0.05)
        P.rim("#ffffff", "#ffffff", 40, 12, 5, 8)
        P.dust("#ffffff", 2.5, 14, 16, spread=(0.3, 0.1, 0.05), center=(0, 0.35, 0.14), size=(0.0003, 0.0007))
    group(PENUTUP, [(BANDINGKAN + 26, 0), (PENUTUP - 10, 1)], penutup)
    P.world("#07080c", 0.3)


def office(place):
    P.kantor(place)
    STEPS.extend(lambda g, o, f=f: f(g, o) for f in list(P.ANIM))


def build(name, device):
    P.DEVICE = device
    STEPS.clear()
    cam = P.build(name)
    sc = bpy.context.scene
    if device == "mobile":  # HP: tidak ada debu di belakang teks (atas bingkai)
        for o in [o for o in sc.objects if o.name.startswith("k_bola")]:
            for g in ((0,) if name == "ruang" else (REKOMENDASI, PENUTUP)):
                move(cam, g)
                sc.render.resolution_x, sc.render.resolution_y = P.RES[device]
                bpy.context.view_layer.update()
                if 1 - world_to_camera_view(sc, cam, o.location).y < 0.40:
                    o["buang"] = True
                    o.hide_render = True
    return cam


def main():
    P.VIEWS.update(L.CAMERA)
    P.VIEWS["take"] = L.CAMERA["penutup"]
    P.STILL.add("penutup")
    P.WORLDS.update(take=take, ruang=office)
    P.EXPOSURE.update(take=0.2, ruang=0.2)
    picks = set()
    for part in B.arg("--frames", "0-360").split(","):
        lo, _, hi = part.partition("-")
        picks.update(range(int(lo), int(hi or lo) + 1))
    loops = "--loop" in sys.argv
    for device in B.DEVICES:
        for name in ("ruang", "take"):
            if loops:
                jobs = [(k * SPAN, 2 * math.pi * j / LOOP, "loop", k * LOOP + j) for k in ((0,) if name == "ruang" else (1, 2, 3, 4)) for j in range(LOOP)]
            else:
                jobs = [(g, 0.0, "kantor" if name == "ruang" else "seq", g) for g in sorted(picks) if (name == "ruang") == ("--kantor" in sys.argv) and (name == "take" or g < KANTOR_END)]
            if not jobs:
                continue
            cam = build(name, device)
            for g, o, kind, n in jobs:
                for step in STEPS:
                    step(g, o)
                move(cam, g)
                dst = OUT / kind / device
                dst.mkdir(parents=True, exist_ok=True)
                P.render_to(dst / f"{n:04d}.png", P.RES[device])


if __name__ == "__main__":
    main()
