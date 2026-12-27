"""Draf paruh kedua landing (/dev/alur): Kantor lalu laptopnya dibedah, dan CTA tempat lapisannya terpasang lagi.

Di antara keduanya ada bagian web biasa (anggaran, pilihan) yang memakai gambar diam dari --bagian gambar.

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup \\
      --python scripts/blender/landing_take.py -- [--bagian kantor,bedah,cta,gambar] [--devices desktop,mobile] \\
      [--frames 0-72] [--loop] [--samples 16] [--scale 35]

kantor = ruang Kantor dengan kamera dan laptop yang sama (bingkai 0-24), dilebur ke bedah oleh grade_take.py.
Hasil: scripts/blender/out/landing/take/<bagian>/<perangkat>/, putaran di <bagian>-loop/, gambar diam di gambar/,
dan titik komponen untuk garis penunjuk di titik.json.
"""

import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_speco_laptop as B  # noqa: E402
import landing_scenes as L  # noqa: E402
import laptop_parts as K  # noqa: E402
import persona_scenes as P  # noqa: E402

OUT = L.OUT / "take"
SPAN, LOOP, KANTOR_END = 72, 24, 25
STEPS = []  # fungsi(g, o)
# (posisi, target, f-stop) three di bingkai 0 dan SPAN
BEDAH = {
    "desktop": ((*P.CAMERA["desktop"][:2], 1.6), ((-0.055, 0.92, 1.75), (-0.055, 0.352, 0), 11)),
    "mobile": ((*P.CAMERA["mobile"][:2], 1.6), ((0.0, 1.103, 2.03), (0.0, 0.443, 0), 11)),
}
CTA = {
    "desktop": (((0.12, 0.64, 1.75), (-0.13, 0.27, 0), 5.6), ((-0.24, 0.28, 1.50), (-0.215, 0.225, 0), 5.6)),
    "mobile": (((0.25, 0.86, 2.75), (0.0, 0.36, 0), 5.6), ((-0.18, 0.40, 1.95), (0.0, 0.30, 0), 5.6)),
}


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


def fly(cam, views, g):
    (p0, q0, s0), (p1, q1, s1) = views[P.DEVICE]
    # Bedah: kamera mundur lebih dulu supaya layar laptop yang naik tidak pernah keluar bingkai.
    e = ease(min(1, g / 58)) if views is BEDAH else ease(g / SPAN)
    pos, tgt = ([a + (b - a) * e for a, b in zip(u, v)] for u, v in ((p0, p1), (q0, q1)))
    B.set_camera(cam, pos, tgt, P.CAMERA[P.DEVICE][2])
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = s0 * (s1 / s0) ** e
    cam.data.dof.focus_distance = (B.three_to_blender(pos) - Vector((0, 0, 0.1 + 0.12 * (e if views is BEDAH else 1 - e)))).length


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


def ripples(shown):
    """Air hitam dengan riak dari laptop. shown(g) = kuat riak."""
    air = P.water("#050506")
    del P.ANIM[-1]
    tex = next(n for n in air.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE")
    n, w = 1100, 4.4
    ax = np.linspace(-w / 2, w / 2, n, dtype=np.float32)
    X, Y = np.meshgrid(ax, ax)
    warp, swell = (P.fbm(n, n, 7, 2.2) - 0.5) * 0.05, (P.fbm(n, n, 8, 2.0) - 0.5) * 0.012
    c, s = math.cos(math.radians(P.YAW)), math.sin(math.radians(P.YAW))
    r = np.hypot(np.clip(np.abs(X * c + Y * s) - 0.10, 0, None), np.clip(np.abs(Y * c - X * s) - 0.06, 0, None))
    fade = np.exp(-np.clip(r - 0.05, 0, None) * 4.2)

    def step(g, o):
        k = 0.5 + 0.5 * np.sin((r + warp) * 2 * math.pi / 0.052 - g * 0.20 - 2 * o)
        old = tex.image
        tex.image = P.image_from("riak", np.repeat(((k ** 1.6 * fade * shown(g) * 0.0022 + swell) * 60 + 0.5)[..., None], 3, 2), True)
        bpy.data.images.remove(old)
    STEPS.append(step)


# (objek, naik, maju, condong ke penonton) saat terurai penuh. Condong supaya isi tiap lapisan terlihat dari depan.
STACK = [
    (B.LAYERS_V3[0][0], 0.405, 0.0, 0, False),
    (["cooling", "fan_L_blades", "fan_R_blades"], 0.300, 0.075, 40, True),
    (["mainboard", "cpu_die", "gpu_die", "ram_0", "ram_1", "ssd", "wifi"], 0.196, 0.055, 40, True),
    (["battery", "speaker_L", "speaker_R"], 0.092, 0.012, 22, False),
    (["bottom_cover", "rangka"], 0.050, 0.0, 22, False),
]
LOOSE = {"ram_0": 0.016, "ram_1": 0.016, "ssd": 0.016, "wifi": 0.016}  # modul lepas dari slotnya


def layers(size=1.0):
    """Pengurai lapisan: fungsi(e, o), e = 0 utuh, 1 terurai penuh; o = fase putaran kipas. size = tinggi tumpukan."""
    laptop, internals = bpy.data.objects["laptop"], bpy.data.objects["internals"]
    keep = laptop.matrix_basis.copy()
    laptop.matrix_basis = Matrix()
    K.build()
    plan = [([bpy.data.objects[n] for n in names], *rest) for names, *rest in STACK]
    base = {o: o.matrix_basis.copy() for objs, *_ in plan for o in objs}
    mid = [B.layer_center([o.name for o in objs]) for objs, *_ in plan]
    mid[3] = mid[4]  # baterai condong pada poros yang sama dengan tutup bawah, jadi tetap sejajar
    laptop.matrix_basis = keep

    def set_to(e, o=0.0):
        span = 1 - 0.06 * (len(plan) - 1)
        for i, (objs, up, front, tilt, flip) in enumerate(plan):
            t = P.smooth((e - i * 0.06) / span)
            m = Matrix.Translation(mid[i] + B.three_to_blender((0, up * size, front)) * t) @ Matrix.Rotation(math.radians(tilt) * t, 4, "X")
            if flip:
                m = m @ Matrix.Rotation(math.pi, 4, "Y")
            m = m @ Matrix.Translation(-mid[i])
            for q in objs:
                b = base[q]
                if "blades" in q.name:  # dua jarak bilah tiap putaran, jadi gambar terakhir menyambung ke yang pertama
                    b = b @ Matrix.Rotation(-2 * o / K.BLADES, 4, "Z")
                q.matrix_basis = m @ Matrix.Translation((0, 0, -LOOSE.get(q.name, 0) * P.smooth((t - 0.45) / 0.55))) @ b
        for q in [internals, *internals.children_recursive]:
            q.hide_render = e < 0.02
    return set_to


def turn(laptop, g, o=0.0):
    """Laptop terangkat dan berputar sampai tepat menghadap penonton. Dipakai juga oleh ruang Kantor sampai dilebur."""
    laptop.location = (0, 0, 0.0022 + 0.035 * P.smooth((g - 8) / 50) + 0.004 * math.sin(o))
    laptop.rotation_euler = (0, 0, math.radians(P.YAW * (1 - ease(g / SPAN))))


def bedah(place):
    place(z=0.0022, explode=0, screen="screen-kantor.png", glow=1.25)
    ripples(lambda g: key(g, (20, 1.0), (SPAN, 1.6)))
    laptop, set_to = bpy.data.objects["laptop"], layers()

    def step(g, o):
        set_to(min(1, max(0, (g - 22) / (SPAN - 24))), o)
        turn(laptop, g, o)
    STEPS.append(step)
    group(0, [(24, 1), (60, 0)], lambda: P.rim("#4a80ff", "#e6eeff", 30, 9))

    def studio():
        P.backdrop("#ffb27a", "#d2470c", "#4a1503", 0.34, center=(0.0, 0.46), radius=0.44, seed=71, shaft=0.3)
        P.area("rim_belakang", (0.0, 0.85, 0.95), (1.4, 0.2), 12, "#ffb58a", target=(0, 0, 0.25))
        P.area("rim_kiri", (-0.95, 0.0, 0.55), (0.14, 1.2), 13, "#ffffff", target=(0, 0, 0.25))
        P.area("rim_kanan", (0.95, 0.0, 0.55), (0.14, 1.2), 13, "#ffe6d6", target=(0, 0, 0.25))
        P.area("depan", (-0.45, -1.25, 1.15), (0.9, 0.6), 30, "#ffffff", target=(0, 0, 0.18), glossy=False)
        P.area("kilap", (0.0, -0.80, 1.20), (1.3, 0.5), 30, "#fff8f2", target=(0, 0, 0.18))
        P.dust("#ffd2b4", 3, 22, 23, spread=(0.4, 0.15, 0.16), center=(0.05, 0.45, 0.34), size=(0.0003, 0.0009))
    group(SPAN, [(18, 0), (60, 1)], studio)
    P.world("#0a0706", 0.35)


# ------------------------------------------------------------------ CTA: gerbang senja

def sunset():
    """Langit senja di balik gerbang: awan disinari dari bawah, pegunungan berlapis."""
    H, W = 900, 1500
    v, u = np.linspace(1, 0, H, dtype=np.float32)[:, None], np.linspace(0, 1, W, dtype=np.float32)[None]
    stops = [(0.0, "#ffd49a"), (0.22, "#ffb070"), (0.42, "#e8876a"), (0.64, "#94688a"), (1.0, "#3b4470")]
    sky = np.stack([np.interp(v[:, 0], [a for a, _ in stops], [P.lin(c)[k] for _, c in stops]) for k in range(3)], -1)[:, None].repeat(W, 1).astype(np.float32)
    n = 0.62 * P.fbm(H, W, 5, 1.9, (1.0, 0.34)) + 0.38 * P.fbm(H, W, 6, 1.5, (1.0, 0.5))
    n = (n - n.min()) / (n.max() - n.min())
    c = np.clip((n - 0.47) / 0.22, 0, 1)[..., None]
    c = c * c * (3 - 2 * c) * np.clip((v - 0.16) / 0.15, 0, 1)[..., None]
    lit = np.clip((n - np.roll(n, 14, 0)) * 9 + 0.5, 0, 1)[..., None]  # sisi bawah awan terang
    cloud = P.lin("#7a5674") * (1 - lit) + P.lin("#ffb482") * lit
    rgb = sky * (1 - 0.82 * c) + cloud * 0.82 * c
    rgb += P.lin("#ffcf8a") * (np.exp(-((u - 0.60) / 0.16) ** 2 - ((v - 0.20) / 0.10) ** 2) * 0.55)[..., None]
    for k, (base, amp, col) in enumerate(((0.33, 0.20, "#b0706a"), (0.275, 0.16, "#6d4a60"), (0.215, 0.11, "#33283a"))):
        line = P.fbm(64, W, 41 + k * 7, 1.75)[20]
        line = base + amp * (line - line.mean()) / (line.max() - line.min()) * 1.2
        m = np.clip((line[None] - v) * H / 2, 0, 1)[..., None]
        rgb = rgb * (1 - m) + P.lin(col) * m
    return P.image_from("senja", np.flipud(rgb).copy())


def text_on_drum(text, size, r, z, material):
    cu = bpy.data.curves.new("nama", "FONT")
    cu.body, cu.size, cu.extrude, cu.align_x, cu.align_y = text, size, 0.0006, "CENTER", "CENTER"
    cu.font = bpy.data.fonts.load(str(L.FONT))
    cu.space_character = 1.1
    o = bpy.data.objects.new("nama_teks", cu)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    for q in mesh.vertices:
        a, d = q.co.x / r, r + q.co.z
        q.co = (d * math.sin(a), -d * math.cos(a), z + q.co.y)
    mesh.materials.clear()
    mesh.materials.append(material)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("nama", mesh))


def cta(place):
    place(z=0, explode=0, screen="screen-wallpaper.png", glow=1.5)
    laptop, set_to = bpy.data.objects["laptop"], layers(0.72)
    top = 0.088
    metal = B.mat("tumpuan", "#77787c", rough=0.26, metal=1.0)
    P.cylinder("tumpuan_atas", 0.285, 0.058, (0, 0, 0.059), metal, bevel=0.004, seg=192)
    P.cylinder("tumpuan_bawah", 0.36, 0.030, (0, 0, 0.015), metal, bevel=0.004, seg=192)
    led = P.emission("garis", "#ff7a1a", 1.7)
    for r, z in ((0.287, 0.0345), (0.362, 0.006)):
        P.tube("garis", [(r * math.cos(math.tau * i / 160), r * math.sin(math.tau * i / 160), z) for i in range(161)], 0.0018, led, taper=False)
    text_on_drum("SPECO", 0.026, 0.2856, 0.062, B.mat("nama", "#f4eee8", rough=0.5, emit="#fff4ea", emit_strength=0.5))
    bpy.ops.mesh.primitive_plane_add(size=14)
    floor = bpy.context.active_object
    floor.name = "lantai"
    floor.data.materials.append(B.mat("lantai", "#1b1a1c", rough=0.22, coat=0.4))
    # dinding gelap berlubang gerbang; bingkai logam dan garis cahaya di tepi dalamnya
    x, y, r, legs = (0.17, -0.62, 0.50, 0.24) if P.DEVICE == "desktop" else (0.0, -0.62, 0.52, 0.26)
    wall, satin = B.mat("dinding", "#2b2a2d", rough=0.55, metal=0.3), B.mat("gerbang", "#8d8a8a", rough=0.28, metal=1.0)
    strip = P.emission("garis_gerbang", "#ffb074", 2.2)
    for name, a, b, depth, dz, m in (("dinding", 6, r + 0.10, 0.3, -0.3, wall), ("gerbang", r + 0.13, r, 0.34, -0.26, satin), ("garis_gerbang", r + 0.004, r - 0.004, 0.02, 0.05, strip)):
        v, f = B.extrude_outline(B.arch_outline(a, b, legs, 96), depth)
        B.obj_from_three(name, [(p + x, q, w + y + dz) for p, q, w in v], f, m, smooth=False)
    m, nt, out = P.shader("senja")
    em, tex = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeTexImage")
    tex.image = sunset()
    em.inputs["Strength"].default_value = 0.95
    nt.links.new(tex.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    w, h, d = 4.4, 2.64, 3.2
    sky = P.mesh_obj("langit", [(-w / 2, d, -0.45), (w / 2, d, -0.45), (w / 2, d, h - 0.45), (-w / 2, d, h - 0.45)], [(0, 1, 2, 3)], m, False)
    uv = sky.data.uv_layers.new(name="UVMap")
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    P.area("rim_senja", (0.35, 0.95, 0.85), (1.0, 0.5), 30, "#ff9a5a", target=(0, 0, 0.15))
    P.area("rim_kiri", (-1.0, -0.1, 0.7), (0.12, 1.0), 13, "#ffd9bd", target=(0, 0, 0.15))
    P.area("rim_kanan", (1.1, -0.35, 0.6), (0.12, 1.0), 15, "#ffb27e", target=(0, 0, 0.15))
    P.area("depan", (-0.4, -1.5, 1.2), (1.2, 0.8), 34, "#ffffff", target=(0, 0, 0.12), glossy=False)
    group(SPAN, [(0, 1), (SPAN, 1)], lambda: P.dust("#ffd9b0", 2.5, 26, 33, spread=(0.4, 0.2, 0.15), center=(0.1, 0.25, 0.42), size=(0.0003, 0.0009)))
    lamps = [(bpy.data.objects[n].data, bpy.data.objects[n].data.energy) for n in ("rim_senja", "rim_kiri", "rim_kanan")]

    def step(g, o):
        set_to(1 - key(g, (4, 0), (SPAN - 10, 1)))
        laptop.location = (0, 0, top + 0.0022 + 0.05 * (1 - P.smooth((g - 14) / (SPAN - 16))))
        laptop.rotation_euler = (0, 0, math.radians(-32 + 10 * ease(g / SPAN)))
        for i, (q, e) in enumerate(lamps):
            q.energy = e * (1 + 0.22 * math.sin(o + i * 2.1))
        tex.texture_mapping.translation.x = 0.004 * math.sin(o)
    STEPS.append(step)
    P.world("#2a2022", 0.35)


# ------------------------------------------------------------------ gambar diam untuk bagian web

def still(path, size, transparent=False):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = *size, 100
    sc.render.film_transparent = transparent
    st = sc.render.image_settings
    st.file_format, st.color_mode, st.color_depth = "PNG", "RGBA" if transparent else "RGB", "8"
    sc.render.filepath = str(path)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)
    print("PERSONA", Path(path).stem, flush=True)


SCREENS = ["screen-kantor.png", "screen-kreator.png", "screen-mahasiswa.png", "screen-gamer.png", "screen-wallpaper.png"]


def shelf(place):
    """Deretan laptop terbuka di ruang gelap; layarnya menyala atau mati."""
    place(z=0, explode=0, screen=SCREENS[0], glow=0)
    bpy.ops.mesh.primitive_plane_add(size=30)
    bpy.context.active_object.name = "meja"
    bpy.context.active_object.data.materials.append(B.mat("meja", "#0c0c0e", rough=0.9))
    P.area("besar", (-3.5, -1.0, 3.0), (2, 3), 700, "#fff2e6", target=(0, 0, 0))
    P.area("isi", (3.5, 1.5, 2.5), (2, 2), 420, "#c9d6ff", target=(0, 0, 0))
    P.world("#6a6d75", 0.7)


def product(place):
    place(z=0, explode=0, screen="screen-kantor.png", glow=1.3)
    P.area("rim_belakang", (0.1, 0.9, 0.9), (1.4, 0.3), 26, "#ffffff", target=(0, 0, 0.1))
    P.area("rim_kiri", (-0.95, 0.1, 0.5), (0.3, 1.0), 14, "#ffffff")
    P.area("rim_kanan", (0.95, 0.0, 0.5), (0.3, 1.0), 12, "#ffffff")
    P.area("depan", (-0.4, -1.3, 0.9), (0.9, 0.6), 14, "#ffffff", glossy=False)
    P.world("#ffffff", 0.5)


def pictures():
    dst = OUT / "gambar"
    dst.mkdir(parents=True, exist_ok=True)
    tilt, px, py = 38, 0.40, 0.46  # kamera ortografis lurus dari depan: tiap kolom tetap tegak, jadi bisa dipotong per kolom
    for device, cols, rows in (("desktop", 12, 5), ("mobile", 6, 7)):
        for lit in (False, True):
            P.DEVICE = "desktop"
            cam = P.build("shelf")
            laptop = bpy.data.objects["laptop"]
            laptop.rotation_euler = (0, 0, 0)
            for i in range(cols * (rows + 2)):  # dua baris tambahan mengisi tepi atas dan bawah gambar
                loc = ((i % cols - (cols - 1) / 2) * px, (i // cols - (rows + 1) / 2) * py, 0)
                L.clone(f"l{i}", loc, 0, SCREENS[(i * 2 + i // cols * (2 if cols == 12 else 4)) % 5], 1.25 if lit else 0.0)
            for o in [laptop, *laptop.children_recursive]:
                o.hide_render = True
            cam.data.type, cam.data.sensor_fit, cam.data.ortho_scale = "ORTHO", "HORIZONTAL", cols * px
            cam.data.dof.use_dof = False
            a = math.radians(tilt)
            cam.rotation_mode, cam.rotation_euler = "XYZ", (math.pi / 2 - a, 0, 0)
            cam.location = (0, -6 * math.cos(a), 0.09 + 6 * math.sin(a))
            w = 1920 if device == "desktop" else 900
            still(dst / f"deret-{device}{'-nyala' if lit else ''}.png", (w, round(w * rows * py * math.sin(a) / (cols * px))))
    for name, image, dark, yaw in (("pilihan", "screen-kantor.png", False, 24), ("pesaing", "screen-kreator.png", True, -24)):
        cam = P.build("product")
        if dark:
            P.dark_laptop()
        B.set_screen(image)
        bpy.data.objects["laptop"].rotation_euler = (0, 0, math.radians(yaw))
        B.set_camera(cam, (0, 0.24, 1.25), (0, 0.095, 0), 17)
        still(dst / f"{name}.png", (1100, 760), True)


# ------------------------------------------------------------------ jalankan

def office(place):
    P.kantor(place)
    STEPS.extend(lambda g, o, f=f: f(g, o) for f in list(P.ANIM))

    def step(g, o):
        turn(bpy.data.objects["laptop"], g)
    STEPS.append(step)


def points(cam, device):
    """Letak komponen di gambar penuh saat terurai, untuk garis penunjuk di web."""
    sc = bpy.context.scene
    w, h = P.RES[device]
    out = {}
    for name, part in (("kipas", "fan_L_blades"), ("prosesor", "cpu_die"), ("ram", "ram_0"), ("ssd", "ssd"), ("wifi", "wifi"), ("baterai", "battery"), ("speaker", "speaker_L"), ("speaker_r", "speaker_R"), ("kipas_r", "fan_R_blades"), ("ram_r", "ram_1")):
        o = bpy.data.objects[part]
        v = world_to_camera_view(sc, cam, o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8))
        out[name] = [round(v.x * w), round((1 - v.y) * h)]
    f = OUT / "titik.json"
    data = json.loads(f.read_text()) if f.exists() else {}
    data[device] = out
    f.write_text(json.dumps(data))
    print("TITIK", device, out, flush=True)


def main():
    P.VIEWS.update(bedah=L.CAMERA["penutup"], cta=L.CAMERA["penutup"], shelf=L.CAMERA["penutup"], product=L.CAMERA["penutup"])
    P.WORLDS.update(bedah=bedah, cta=cta, kantor=office, shelf=shelf, product=product)
    P.EXPOSURE.update(bedah=0.2, cta=0.2, shelf=0.0, product=0.0)
    want = B.arg("--bagian", "kantor,bedah,cta,gambar").split(",")
    if "gambar" in want and "--loop" not in sys.argv:
        pictures()
    picks = set()
    for part in B.arg("--frames", f"0-{SPAN}").split(","):
        lo, _, hi = part.partition("-")
        picks.update(range(int(lo), int(hi or lo) + 1))
    for device in B.DEVICES:
        for name in [n for n in ("kantor", "bedah", "cta") if n in want]:
            if "--loop" in sys.argv:
                jobs = [(0 if name == "kantor" else SPAN, 2 * math.pi * j / LOOP, j) for j in range(LOOP)]
            else:
                jobs = [(g, 0.0, g) for g in sorted(picks) if name != "kantor" or g < KANTOR_END]
            P.DEVICE = device
            STEPS.clear()
            cam = P.build(name)
            dst = OUT / (f"{name}-loop" if "--loop" in sys.argv else name) / device
            dst.mkdir(parents=True, exist_ok=True)
            for g, o, n in jobs:
                for step in STEPS:
                    step(g, o)
                fly(cam, CTA if name == "cta" else BEDAH, g)
                P.render_to(dst / f"{n:04d}.png", P.RES[device])
                if name == "bedah" and g == SPAN and o == 0:
                    points(cam, device)


if __name__ == "__main__":
    main()
