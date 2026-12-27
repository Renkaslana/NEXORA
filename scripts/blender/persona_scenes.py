"""Empat dunia persona untuk landing ("Satu laptop, banyak dunia", contoh gambar diam 27 Des 2026).

Laptop, pose, dan kamera sama di semua persona; yang berganti hanya dunianya. Jalankan dari root repo:

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup \
      --python scripts/blender/persona_scenes.py -- [--persona gamer,kreator,mahasiswa,kantor] \
      [--devices desktop,mobile] [--samples 96] [--scale 100]

Hasil: scripts/blender/out/persona/<persona>-<perangkat>.png. Koordinat di berkas ini: Blender (Z atas, depan = −Y).
"""

import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_speco_laptop as B  # noqa: E402

OUT = B.ROOT / "scripts" / "blender" / "out" / "persona"
PERSONAS = B.arg("--persona", "gamer,kreator,mahasiswa,kantor").split(",")
RES = {"desktop": (1920, 1200), "mobile": (900, 1948)}
# (posisi, target, fov vertikal) koordinat three. Laptop di kanan (desktop) atau separuh bawah (HP).
CAMERA = {
    "desktop": ((0.25, 0.235, 1.10), (-0.128, 0.152, 0), 26),
    "mobile": ((0.19, 0.40, 1.95), (0.015, 0.265, 0), 29),
}
# landing_scenes.py menambah bagiannya sendiri di sini: nama -> perangkat -> (posisi, target, fov, f-stop).
VIEWS = {}
BOOST = {}  # terang layar saat diam (bawaan 1.5); turun ke 1 saat kamera masuk
STILL = set()  # bagian yang kameranya tidak hanyut saat diam (ada garis web yang harus menempel di gambar)
FINAL = ""  # bagian yang layarnya bukan dunia lain: kamera masuk ke teksturnya sendiri sampai penuh
START = {}  # kamera awal untuk bingkai LEAD: nama -> perangkat -> (posisi, target); melebur ke kamera biasa di bingkai 0
LEAD = {}  # bagian yang punya bingkai pembuka sebelum bingkai 0 (--buka): nama -> jumlah; diamnya di bingkai -jumlah
NOW, DEVICE = "", "desktop"  # adegan dan perangkat yang sedang dibangun
YAW = -24
# Sekuens gerak (--anim): tiap persona = diam bergerak pelan (HOLD), lalu kamera terbang masuk ke layar (EXIT). Layar
# laptop sejak awal menampilkan dunia berikutnya, dan bingkai terakhir terbang menyambung ke bingkai 0 dunia itu.
ORDER = ["gamer", "kreator", "mahasiswa", "kantor"]
HOLD, EXIT = 24, 48
ANIM = []  # fungsi(f, o) yang memperbarui kain, air, debu, kertas. f = bingkai adegan; o = fase putaran 0..2π
# Putaran saat berhenti (--loop): kamera diam di bingkai REST, fase o berputar penuh dalam LOOP bingkai. Semua gerak
# memakai kelipatan bulat o, jadi bingkai terakhir menyambung ke yang pertama, dan o = 0 sama dengan bingkai REST.
REST, LOOP = 5, 48


# ------------------------------------------------------------------ alat bantu

def shader(name):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return m, nt, nt.nodes.new("ShaderNodeOutputMaterial")


def emission(name, color, strength, both=True):
    m, nt, out = shader(name)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = B.srgb(color)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return m


def tune(key, color, rough=None, metal=None):
    b = next(n for n in B.MATS[key].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = B.srgb(color)
    if rough is not None:
        b.inputs["Roughness"].default_value = rough
    if metal is not None:
        b.inputs["Metallic"].default_value = metal


def mesh_obj(name, verts, faces, material, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate()
    for p in me.polygons:
        p.use_smooth = smooth
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def box(name, size, loc, material, rot=(0, 0, 0), bevel=0.002):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 4
    o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def cylinder(name, r, h, loc, material, bevel=0.003, seg=96, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=seg, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, 4, "ANGLE"
    o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def tube(name, pts, radius, material, taper=True):
    """Garis halus lewat titik-titik; radius menipis di kedua ujung."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.resolution_u = 12
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    n = len(pts) - 1
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
        sp.points[i].radius = math.sin(math.pi * min(1, max(0, i / n))) ** 0.7 + 0.02 if taper else 1
    sp.use_endpoint_u = True
    sp.order_u = 4
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    cu.materials.append(material)
    return o


def area(name, loc, size, power, color, target=(0, 0, 0.12), glossy=True, spread=180):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = "RECTANGLE"
    ld.size, ld.size_y = size
    ld.energy = power
    ld.color = B.srgb(color)[:3]
    ld.spread = math.radians(spread)
    o = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_glossy = glossy
    o.visible_camera = False
    return o


def spot(name, loc, target, power, color, angle=50, blend=1.0, radius=0.1):
    ld = bpy.data.lights.new(name, "SPOT")
    ld.energy, ld.color = power, B.srgb(color)[:3]
    ld.spot_size, ld.spot_blend, ld.shadow_soft_size = math.radians(angle), blend, radius
    o = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_glossy = False
    return o


def world(color, strength):
    w = bpy.data.worlds.new("world")
    bpy.context.scene.world = w
    bg = w.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = B.srgb(color)
    bg.inputs["Strength"].default_value = strength


def paper(name, loc, rot, material, w=0.12, h=0.168, curl=0.02, phase=0.0):
    verts, faces, n = [], [], 14
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n - 0.5, j / n - 0.5
            verts.append((u * w, v * h, curl * math.sin(u * 3 + phase) + curl * 0.8 * math.cos(v * 4 + phase)))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    o = mesh_obj(name, verts, faces, material)
    uv = o.data.uv_layers.new(name="UVMap")
    for loop in o.data.loops:
        j, i = divmod(loop.vertex_index, n + 1)
        uv.data[loop.index].uv = (i / n, j / n)
    s = o.modifiers.new("tebal", "SOLIDIFY")
    s.thickness = 0.0004
    o.location, o.rotation_euler = loc, rot
    return o


def lined_paper(name, base, line):
    """Kertas bergaris tulisan: garis dihitung dari UV, tanpa berkas gambar."""
    m = B.mat(name, base, rough=0.9)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    img = bpy.data.images.new(name, 256, 360)
    a, b = B.srgb(base), B.srgb(line)
    rnd = random.Random(len(name))
    px = []
    ends = [rnd.uniform(0.6, 0.88) for _ in range(40)]
    for y in range(360):
        row, off = divmod(y, 20)
        for x in range(256):
            ink = off in (8, 9, 10) and 0.12 < x / 256 < ends[row] and 1 < row < 16
            px.extend(b if ink else a)
    img.pixels = px
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return m


# ------------------------------------------------------------------ panggung gelap bersama

def fbm(h, w, seed, beta=1.9, stretch=(1.0, 1.0)):
    """Noise awan lewat spektrum 1/f^beta, dinormalkan 0..1."""
    rng = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(h)[:, None] * h * stretch[1], np.fft.rfftfreq(w)[None] * w * h / w * stretch[0]
    r = np.hypot(fx, fy)
    r[0, 0] = 1
    n = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((h, w))) / r ** beta, s=(h, w))
    n = (n - n.mean()) / n.std()
    return np.clip(0.5 + n * 0.22, 0, 1).astype(np.float32)


def lin(hexa):
    return np.array(B.srgb(hexa)[:3], np.float32)


def image_from(name, rgb, data=False):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, float_buffer=True, is_data=data)
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = rgb
    img.pixels.foreach_set(px.ravel())
    img.update()
    return img


def backdrop(inner, mid, outer, strength, center=(0.10, 0.27), radius=0.46, shaft=0.5, seed=1, y=1.5):
    """Kabut bercahaya di belakang laptop: terang di balik layar, gelap total ke tepi (tempat teks)."""
    W, H, w, h = 1400, 900, 5.6, 3.6
    X, Z = np.meshgrid(np.linspace(-w / 2, w / 2, W, dtype=np.float32), np.linspace(-1.0, h - 1.0, H, dtype=np.float32))
    n1, n2 = fbm(H, W, seed), fbm(H, W, seed + 9, 1.6, (1.0, 0.45))
    d = np.hypot((X - center[0]) / 1.12, Z - center[1]) + (n1 - 0.5) * 0.42
    core = np.exp(-(np.clip(d, 0, None) / (radius * 0.52)) ** 2)
    halo = np.exp(-(np.clip(d, 0, None) / radius) ** 1.7)
    cloud = 0.30 + 0.95 * n2 ** 1.3
    # berkas cahaya dari kanan atas menuju laptop
    ax, az = 0.52, 0.854
    across = (X - center[0]) * az - (Z - center[1]) * ax
    along = (X - center[0]) * ax + (Z - center[1]) * az
    beam = np.exp(-(across / (0.10 + 0.16 * np.clip(along, 0, 3))) ** 2) * np.clip(along * 1.6, 0, 1) * np.exp(-np.clip(along, 0, 9) * 0.55)
    rgb = lin(outer) * (halo * cloud)[..., None] + lin(mid) * (halo ** 1.8 * cloud)[..., None] * 0.9 + lin(inner) * (core * (0.5 + 0.5 * n2))[..., None]
    rgb = rgb + lin(outer) * (np.exp(-(np.clip(d, 0, None) / 1.5) ** 2) * (0.25 + 0.6 * n2) * 0.16)[..., None]  # sisa kabut tipis di sisi teks
    rgb = rgb + lin(mid) * (beam * shaft * (0.55 + 0.6 * n2))[..., None]
    m, nt, out = shader("kabut")
    em, tex = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeTexImage")
    tex.image = image_from("kabut", rgb)
    tex.extension = "EXTEND"
    em.inputs["Strength"].default_value = strength
    nt.links.new(tex.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    zc = h / 2 - 1.0
    o = mesh_obj("kabut", [(-w / 2, y, zc - h / 2), (w / 2, y, zc - h / 2), (w / 2, y, zc + h / 2), (-w / 2, y, zc + h / 2)], [(0, 1, 2, 3)], m, False)
    uv = o.data.uv_layers.new(name="UVMap")
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    return o


def water(tint="#050506", center=(0, 0), rings=1.0, rough=0.045):
    """Lantai air hitam: riak melingkar dari laptop yang melemah ke luar, ditambah gelombang halus tak beraturan."""
    m = B.mat("air", tint, rough=rough, coat=0.0)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["IOR"].default_value = 1.6
    w, n = 4.4, 1400
    ax = np.linspace(-w / 2, w / 2, n, dtype=np.float32)
    X, Y = np.meshgrid(ax, ax)
    c, sn = math.cos(math.radians(YAW)), math.sin(math.radians(YAW))
    xr, yr = (X - center[0]) * c + (Y - center[1]) * sn, -(X - center[0]) * sn + (Y - center[1]) * c
    # jarak dari jejak laptop (persegi panjang membulat), jadi riaknya mengikuti badan laptop lalu makin bundar
    r = np.hypot(np.clip(np.abs(xr) - 0.10, 0, None), np.clip(np.abs(yr) - 0.06, 0, None))
    warp = (fbm(n, n, 7, 2.2) - 0.5) * 0.05
    amp = np.exp(-np.clip(r - 0.05, 0, None) * 4.2) * rings
    swell = (fbm(n, n, 8, 2.0) - 0.5) * 0.012

    def surface(f, o=0.0):  # riak berjalan ke luar
        k = 0.5 + 0.5 * np.sin((r + warp) * 2 * math.pi / 0.052 - f * 0.20 - 2 * o)
        return np.repeat(((k ** 1.6 * amp * 0.0022 + swell) * 60 + 0.5)[..., None], 3, 2)

    img = image_from("riak", surface(0), True)

    tex, bp = nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeBump")
    tex.image, tex.extension, tex.interpolation = img, "EXTEND", "Cubic"

    def step(f, o=0.0):  # gambar baru tiap langkah: piksel yang diganti di tempat tidak dimuat ulang oleh Cycles
        old = tex.image
        tex.image = image_from("riak", surface(f, o), True)
        bpy.data.images.remove(old)
    ANIM.append(step)
    bp.inputs["Strength"].default_value = 1.0
    bp.inputs["Distance"].default_value = 1 / 60
    nt.links.new(tex.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], bsdf.inputs["Normal"])
    s = w / 2
    o = mesh_obj("air", [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)], m, False)
    uv = o.data.uv_layers.new(name="UVMap")
    for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = q
    return o


def silk_material(name, edge, body, strength, density=0.10, power=2.6):
    """Kain cahaya: hampir tembus saat dilihat lurus, menyala di lipatan (sudut miring)."""
    m, nt, out = shader(name)
    lw, pw, add = nt.nodes.new("ShaderNodeLayerWeight"), nt.nodes.new("ShaderNodeMath"), nt.nodes.new("ShaderNodeMath")
    lw.inputs["Blend"].default_value = 0.5
    pw.operation, add.operation = "POWER", "MULTIPLY_ADD"
    pw.inputs[1].default_value = power
    att = nt.nodes.new("ShaderNodeVertexColor")
    att.layer_name = "tepi"
    mixc = nt.nodes.new("ShaderNodeMix")
    mixc.data_type = "RGBA"
    mixc.inputs[6].default_value, mixc.inputs[7].default_value = B.srgb(body), B.srgb(edge)
    em, tr, mx = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeMixShader")
    em.inputs["Strength"].default_value = strength
    fade = nt.nodes.new("ShaderNodeMath")
    fade.operation = "MULTIPLY"
    nt.links.new(lw.outputs["Facing"], pw.inputs[0])
    nt.links.new(pw.outputs[0], add.inputs[0])
    add.inputs[1].default_value, add.inputs[2].default_value = 0.85, density
    nt.links.new(add.outputs[0], fade.inputs[0])
    nt.links.new(att.outputs["Color"], fade.inputs[1])
    nt.links.new(pw.outputs[0], mixc.inputs[0])
    nt.links.new(mixc.outputs[2], em.inputs["Color"])
    nt.links.new(fade.outputs[0], mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    return m


def silk(name, pts, width, material, seed=0, folds=3.0, depth=0.05, nu=420, nv=110, flow=0.055, laps=1, sway=0.0):
    """Lembar kain mengikuti titik kendali (Catmull-Rom), berlipat ke arah kedalaman, memudar di semua tepinya."""
    P = np.array(pts, np.float32)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    n = len(P) - 3
    u = np.linspace(0, 1, nu)
    seg = np.minimum((u * n).astype(int), n - 1)
    t = (u * n - seg)[:, None]
    p0, p1, p2, p3 = P[seg], P[seg + 1], P[seg + 2], P[seg + 3]
    C = 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)
    T = np.gradient(C, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    S = np.cross(T, (0, 1, 0))
    S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-6
    v = np.linspace(-1, 1, nv)
    U, V = np.meshgrid(u, v, indexing="ij")
    w = np.interp(u, np.linspace(0, 1, len(width)), width)[:, None]
    ph = seed * 1.7

    def shape(q, o=0.0):  # lipatan mengalir sepanjang kain, lembarnya ikut berayun
        a = q * flow
        f = (np.sin(V * folds * 2.1 + U * 5.0 + ph - a - o) + 0.55 * np.sin(V * folds * 4.3 - U * 7.5 + ph * 2.3 + a * 0.7 + o) + 0.25 * np.sin(V * folds * 8.1 + U * 11 + ph - a * 1.4 - 2 * o))
        lat = V * w + 0.10 * w * np.sin(V * folds * 3.0 + U * 6 + ph - a - o) + 0.16 * w * np.sin(U * 4.2 + ph - a * 0.8 - o) - 0.16 * w * np.sin(U * 4.2 + ph)
        lat = lat + sway * w * (np.sin(U * 5.0 + V * 0.8 + ph - o) - np.sin(U * 5.0 + V * 0.8 + ph))  # nol di o = 0: sekuens tidak berubah
        pos = C[:, None] + S[:, None] * lat[..., None]
        pos[..., 1] += f * depth * (0.4 + w / max(width))
        return pos.reshape(-1, 3).astype(np.float32)

    verts = shape(0)
    faces = [(i * nv + j, i * nv + j + 1, (i + 1) * nv + j + 1, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv - 1)]
    o = mesh_obj(name, verts.tolist(), faces, material)
    smooth = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    a = smooth(U / 0.22) * smooth((1 - U) / 0.22) * smooth((1 - np.abs(V)) / 0.45)
    col = o.data.color_attributes.new("tepi", "FLOAT_COLOR", "POINT")
    buf = np.ones((nu * nv, 4), np.float32)
    buf[:, :3] = a.reshape(-1, 1)
    col.data.foreach_set("color", buf.ravel())
    o.visible_shadow = False

    def step(q, w=0.0):
        o.data.vertices.foreach_set("co", shape(q, w * laps).ravel())
        o.data.update()
    ANIM.append(step)
    return o


def dust(color, strength, n, seed, spread=(0.32, 0.12, 0.22), center=(0.12, 0.42, 0.30), size=(0.0003, 0.0011)):
    rnd = random.Random(seed)
    m = emission("debu", color, strength)
    for _ in range(n):
        r = size[0] + (size[1] - size[0]) * rnd.random() ** 3
        bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=3, location=tuple(rnd.gauss(c, s) for c, s in zip(center, spread)))
        o = bpy.context.active_object
        o.name = "k_bola"
        if o.location.z < 0.01:
            o.location.z = 0.01 + rnd.random() * 0.2
        o.data.materials.append(m)
        base, sway, up = o.location.copy(), rnd.uniform(0, 6.28), rnd.uniform(0.0004, 0.0016)
        ANIM.append(lambda q, w=0.0, o=o, b=base, a=sway, v=up: setattr(o, "location", b + Vector((
            0.006 * (math.sin(a + q * 0.06 + w) - math.sin(a)), 0, v * q + 0.007 * (math.sin(a * 2 + w) - math.sin(a * 2))))))


def anodise():
    """Butiran halus dan kilap tak rata pada aluminium, supaya tidak terlihat seperti plastik licin."""
    for key, scale in (("alu", 900), ("alu_pad", 1400), ("alu_dark", 900), ("key", 1600)):
        nt = B.MATS[key].node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        geo = nt.nodes.new("ShaderNodeTexCoord")
        fine, broad = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeTexNoise")
        fine.inputs["Scale"].default_value, broad.inputs["Scale"].default_value = scale, 14
        broad.inputs["Detail"].default_value = 6
        for t in (fine, broad):
            nt.links.new(geo.outputs["Object"], t.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = 0.10, 0.0002
        nt.links.new(fine.outputs[0], bp.inputs["Height"])
        nt.links.new(bp.outputs[0], bsdf.inputs["Normal"])
        base = bsdf.inputs["Roughness"].default_value
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = base - 0.05, base + 0.09
        nt.links.new(broad.outputs[0], mr.inputs["Value"])
        nt.links.new(mr.outputs[0], bsdf.inputs["Roughness"])


def light_only(names):
    """Lampu studio hanya mengenai laptop dan properti; lantai tidak memantulkan bentuk lampunya."""
    sc = bpy.context.scene
    col = bpy.data.collections.new("penerima")
    skip = ("air", "meja", "kabut", "kain", "uap", "k_bola", "bokeh")
    for o in sc.objects:
        if o.type in ("MESH", "CURVE") and not o.name.startswith(skip):
            col.objects.link(o)
    for o in sc.objects:
        if o.type == "LIGHT" and o.name.startswith(names):
            o.light_linking.receiver_collection = col


def rim(color, key="#ffffff", back=30, side=10, front=5, top=8):
    """Cahaya produk: garis tepi berwarna dari belakang, lampu strip untuk kilap bingkai, isi depan tipis."""
    area("rim_belakang", (0.15, 0.75, 0.62), (1.1, 0.16), back, color, target=(0, 0, 0.12))
    area("rim_kiri", (-0.75, 0.30, 0.42), (0.07, 0.8), side, color)
    area("rim_kanan", (0.80, 0.02, 0.40), (0.07, 0.8), side, key)
    area("atas", (-0.05, -0.05, 1.15), (0.55, 0.30), top, key, target=(0, -0.03, 0))
    area("depan", (-0.65, -1.15, 0.55), (0.5, 0.35), front, key, target=(0, -0.05, 0.08), glossy=False)


def pulse(name, amount, shift=(0, 0, 0)):
    """Putaran: lampu bergeser dan bernapas, jadi kilap di badan laptop ikut berjalan. Nol di o = 0."""
    o = bpy.data.objects[name]
    loc, power = o.location.copy(), o.data.energy

    def step(f, w=0.0):
        o.location = loc + Vector(shift) * math.sin(w)
        o.data.energy = power * (1 + amount * (1 - math.cos(w)) / 2)
    ANIM.append(step)


def dark_laptop():
    for k, c, r in (("alu", "#3a3b3f", 0.30), ("alu_pad", "#313236", 0.24), ("alu_dark", "#1d1e21", 0.36)):
        tune(k, c, r)
    tune("key", "#0b0b0d", 0.46)


# ------------------------------------------------------------------ dunia

def gamer(place):
    """Bara: kabut merah di balik layar, kain api tembus, lantai air memantulkan semuanya."""
    dark_laptop()
    place(z=0.004, explode=0, screen="screen-gamer.png", glow=1.7)
    backdrop("#ff8a3c", "#ff3a0a", "#8c0f02", 0.62, seed=3, shaft=0.55)
    water("#060303")
    hot = silk_material("bara", "#ffb066", "#ff2c04", 2.0, 0.05, 2.4)
    silk("kain", [(0.05, 0.30, 0.02), (0.24, 0.34, 0.16), (0.34, 0.36, 0.36), (0.50, 0.34, 0.52), (0.72, 0.36, 0.86)], (0.03, 0.10, 0.13, 0.11, 0.14), hot, 1, 2.6, sway=0.30)
    silk("kain", [(-0.36, 0.40, 0.03), (-0.20, 0.42, 0.13), (-0.06, 0.44, 0.33), (0.06, 0.44, 0.52), (0.02, 0.46, 0.80)], (0.02, 0.05, 0.08, 0.07, 0.05), silk_material("bara2", "#ff7a30", "#d01a02", 1.3, 0.03, 2.8), 4, 2.2, sway=0.35)
    dust("#ff7a2a", 9, 110, 5)
    rim("#ff4a14", "#ffd2b4", 40, 14, 14, 10)
    pulse("rim_kanan", 0.5, (0, -0.22, 0.10))
    pulse("rim_belakang", 0.35, (-0.30, 0, 0))
    world("#120302", 0.25)


def kreator(place):
    """Pigmen: kain magenta, jingga, dan biru bertemu di balik layar."""
    dark_laptop()
    place(z=0.004, explode=0, screen="screen-kreator.png", glow=1.7)
    backdrop("#ffa07a", "#e8245c", "#6a0820", 0.50, seed=12, shaft=0.35)
    water("#050306")
    mag, org, blu = (silk_material(*a) for a in (("magenta", "#ff9db4", "#ff1450", 1.5, 0.10, 2.0), ("jingga", "#ffe0a8", "#ff6a08", 1.7, 0.08, 2.1), ("biru", "#8fd0ff", "#0a62d8", 1.4, 0.08, 2.1)))
    silk("kain", [(-0.30, 0.34, 0.05), (-0.08, 0.36, 0.26), (0.16, 0.36, 0.42), (0.40, 0.34, 0.44), (0.80, 0.34, 0.66)], (0.03, 0.10, 0.15, 0.13, 0.16), mag, 2, 2.6, 0.06)
    silk("kain", [(0.02, 0.26, 0.03), (0.26, 0.28, 0.10), (0.42, 0.28, 0.24), (0.50, 0.30, 0.42), (0.82, 0.30, 0.50)], (0.02, 0.07, 0.10, 0.09, 0.12), org, 5, 2.4, 0.05)
    silk("kain", [(-0.46, 0.44, 0.04), (-0.26, 0.46, 0.18), (-0.10, 0.48, 0.44), (0.10, 0.48, 0.58), (0.30, 0.48, 0.86)], (0.03, 0.08, 0.10, 0.09, 0.10), blu, 8, 2.4, 0.05)
    dust("#ffd0dc", 6, 60, 8)
    rim("#ff4a6a", "#ffe9e4", 36, 14, 14, 10)
    world("#0e0408", 0.25)


def cloth(name, color):
    """Sampul buku kain: anyaman halus."""
    m = B.mat(name, color, rough=0.82)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    a, b = nt.nodes.new("ShaderNodeTexWave"), nt.nodes.new("ShaderNodeTexWave")
    a.bands_direction, b.bands_direction = "X", "Y"
    add = nt.nodes.new("ShaderNodeMath")
    for t in (a, b):
        t.inputs["Scale"].default_value = 260
        t.inputs["Distortion"].default_value = 1.2
        nt.links.new(tc.outputs["Object"], t.inputs["Vector"])
    nt.links.new(a.outputs[1], add.inputs[0])
    nt.links.new(b.outputs[1], add.inputs[1])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = 0.35, 0.0004
    nt.links.new(add.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], bsdf.inputs["Normal"])
    return m


def book(loc, size, angle, cover, pages, foil):
    """Buku bersampul keras: punggung membulat, blok halaman masuk ke dalam, alur engsel, garis foil."""
    w, d, h = size
    M = Matrix.Translation(loc) @ Matrix.Rotation(math.radians(angle), 4, "Z")
    parts = []
    t = 0.0028
    parts.append(box("b_bawah", (w, d, t), (0, 0, t / 2), cover, bevel=0.0009))
    parts.append(box("b_atas", (w, d, t), (0, 0, h - t / 2), cover, bevel=0.0009))
    n, r = 20, h / 2
    prof = [(-d / 2 - math.sin(math.pi * i / n) * 0.007, h * i / n) for i in range(n + 1)]
    v = [(x, y, z) for y, z in prof for x in (-w / 2, w / 2)]
    parts.append(mesh_obj("b_punggung", v, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)], cover))
    s = parts[-1].modifiers.new("tebal", "SOLIDIFY")
    s.thickness, s.offset = 0.0022, -1
    sheets = max(18, int((h - 2 * t) / 0.0007))
    rnd = random.Random(int(w * 1e4))
    vs, fs = [], []
    for i in range(sheets):  # halaman satu per satu: tepinya tidak rata sempurna
        z0 = t + (h - 2 * t) * i / sheets
        z1 = z0 + (h - 2 * t) / sheets * 0.82
        e, g = 0.004 + rnd.random() * 0.0007, 0.004 + rnd.random() * 0.0007
        k = len(vs)
        for z in (z0, z1):
            vs += [(-w / 2 + e, -d / 2 + 0.002, z), (w / 2 - e, -d / 2 + 0.002, z), (w / 2 - e, d / 2 - g, z), (-w / 2 + e, d / 2 - g, z)]
        fs += [(k, k + 3, k + 2, k + 1), (k + 4, k + 5, k + 6, k + 7)] + [(k + a, k + (a + 1) % 4, k + 4 + (a + 1) % 4, k + 4 + a) for a in range(4)]
    parts.append(mesh_obj("b_isi", vs, fs, pages, False))
    for x in (-w * 0.36, -w * 0.33, w * 0.33, w * 0.36):
        parts.append(box("b_foil", (0.0012, 0.0006, h * 0.86), (x, -d / 2 - 0.0066, h / 2), foil, bevel=0))
    for o in parts:
        o.matrix_world = M @ o.matrix_world


def wood(name, dark, light):
    m = B.mat(name, dark, rough=0.24, coat=0.35)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    geo, mp = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.1, 15, 1)
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(4))
    n1, n2 = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeTexNoise")
    for n, sc, det, dis in ((n1, 2.2, 8, 1.4), (n2, 26, 4, 0.3)):
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Distortion"].default_value = sc, det, dis
        nt.links.new(mp.outputs[0], n.inputs["Vector"])
    nt.links.new(geo.outputs["Position"], mp.inputs["Vector"])
    mixn, ramp = nt.nodes.new("ShaderNodeMath"), nt.nodes.new("ShaderNodeValToRGB")
    mixn.operation = "MULTIPLY_ADD"
    mixn.inputs[1].default_value = 0.35
    nt.links.new(n2.outputs[0], mixn.inputs[0])
    nt.links.new(n1.outputs[0], mixn.inputs[2])
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.48, B.srgb(dark)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.84, B.srgb(light)
    nt.links.new(mixn.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bsdf.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = 0.25, 0.0006
    nt.links.new(mixn.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], bsdf.inputs["Normal"])
    return m


def bokeh(colors, n, seed, x=(-1.6, 2.2), z=(0.05, 1.0), y=(3.0, 5.0), strength=6):
    rnd = random.Random(seed)
    ms = [emission(f"bokeh_{i}", c, strength) for i, c in enumerate(colors)]
    for _ in range(n):
        bpy.ops.mesh.primitive_ico_sphere_add(radius=rnd.uniform(0.004, 0.011), subdivisions=2, location=(rnd.uniform(*x), rnd.uniform(*y), rnd.uniform(*z)))
        bpy.context.active_object.data.materials.append(rnd.choice(ms))


def mahasiswa(place):
    """Malam belajar: meja kayu, cahaya lampu keemasan, buku kain dan pena; kertas tipis terangkat di belakang."""
    place(z=0.0022, explode=0, screen="screen-mahasiswa.png", glow=1.15)
    backdrop("#ffd08a", "#f09a30", "#5e2c06", 0.42, seed=21, shaft=0.75)
    box("meja", (4.4, 2.2, 0.04), (0, 0.35, -0.02), wood("kayu", "#1c0d06", "#5a3216"), bevel=0.002)
    pages, foil = B.mat("halaman", "#e9dcc0", rough=0.9), B.mat("foil", "#d9a441", rough=0.25, metal=1.0)
    book((0.300, 0.215, 0), (0.235, 0.165, 0.036), -14, cloth("kain_hijau", "#17352c"), pages, foil)
    book((0.295, 0.220, 0.036), (0.215, 0.150, 0.028), -7, cloth("kain_merah", "#6a1f14"), pages, foil)
    book((0.303, 0.218, 0.064), (0.200, 0.140, 0.022), -19, cloth("kain_krem", "#b98a3c"), pages, foil)
    # buku catatan dan pena di kiri depan laptop
    note = B.mat("kulit", "#1a100b", rough=0.5)
    a = math.radians(-10)
    box("catatan", (0.125, 0.175, 0.011), (-0.235, -0.115, 0.0055), note, (0, 0, a), 0.003)
    box("karet", (0.004, 0.1755, 0.0114), (-0.187, -0.1235, 0.0056), B.mat("karet", "#c8641e", rough=0.6), (0, 0, a), 0.0005)
    ink, gold = B.mat("pena", "#08080a", rough=0.08, coat=1.0), foil
    for loc, r, h, m in (((0, 0, 0), 0.0052, 0.088, ink), ((0, 0, 0.0445), 0.0055, 0.003, gold), ((0, 0, 0.066), 0.0047, 0.040, ink), ((0, 0, -0.046), 0.0045, 0.004, gold)):
        q = Matrix.Rotation(math.radians(58), 3, "Z") @ Matrix.Rotation(math.radians(90), 3, "X")
        c = Vector((-0.245, -0.112, 0.0166)) + q @ Vector(loc)
        cylinder("pena", r, h, c, m, bevel=0.0012, rot=q.to_euler())
    sheets = [lined_paper("m_kertas", "#fff6e2", "#a8977c"), lined_paper("m_kertas_b", "#fdeccb", "#a08a5a")]
    for i, (l, r) in enumerate([((0.10, 0.42, 0.44), (1.2, 0.35, 0.4)), ((0.34, 0.50, 0.40), (1.35, -0.35, -0.3)), ((0.50, 0.38, 0.30), (1.1, 0.6, 0.6)), ((-0.12, 0.50, 0.36), (1.3, 0.2, 0.5))]):
        o = paper("m_lembar", l, r, sheets[i % 2], w=0.105, h=0.148, curl=0.017, phase=i * 1.3)

        def step(q, w=0.0, o=o, i=i, r=Vector(r)):
            o.location.z = o.get("z_dasar", o.location.z) + 0.0007 * q + 0.006 * math.sin(w + i) - 0.006 * math.sin(i)
            o.rotation_euler = (r.x + 0.10 * math.sin(q * 0.05 + i + w), r.y + 0.12 * math.sin(q * 0.045 + i * 2 + w), r.z + 0.006 * q * (1 if i % 2 else -1))
        ANIM.append(step)
    dust("#ffcf8a", 4, 90, 6)
    rim("#ffb050", "#fff0d8", 26, 8, 6, 9)
    spot("lampu", (0.62, 0.55, 0.95), (0.05, 0.0, 0.0), 42, "#ffbe6a", 62, 0.8, 0.05)
    world("#140a04", 0.35)


def kantor(place):
    """Biru malam: meja batu hitam, cahaya kota jauh, secangkir kopi, gelombang cahaya biru."""
    place(z=0.0022, explode=0, screen="screen-kantor.png", glow=1.25)
    backdrop("#a8ccff", "#2f6bff", "#0a1c70", 0.50, seed=31, shaft=0.45, y=5.6).scale = (3.2, 1, 2.2)
    m = B.mat("batu", "#07090e", rough=0.10, coat=0.5)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    geo, nz, ramp = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeValToRGB")
    nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value, nz.inputs["Distortion"].default_value = 3.2, 9, 1.8
    nt.links.new(geo.outputs["Position"], nz.inputs["Vector"])
    nt.links.new(nz.outputs[0], ramp.inputs[0])
    e = ramp.color_ramp.elements  # urat tipis: puncak sempit di tengah nilai noise
    e[0].position, e[0].color = 0.485, B.srgb("#07090e")
    e[1].position, e[1].color = 0.515, B.srgb("#07090e")
    e.new(0.5).color = B.srgb("#4a5672")
    nt.links.new(ramp.outputs[0], bsdf.inputs["Base Color"])
    box("meja", (4.4, 2.0, 0.04), (0, 0.25, -0.02), m, bevel=0.002)
    bokeh(["#ffc27a", "#ffe2b8", "#7fa8ff", "#ff9a4a"], 170, 14, x=(-0.9, 3.0), z=(0.0, 0.85))
    wave = silk_material("gelombang", "#cfe2ff", "#2360ff", 1.8, 0.04, 2.6)
    silk("kain", [(-0.40, 0.42, 0.03), (-0.10, 0.44, 0.12), (0.22, 0.40, 0.20), (0.46, 0.40, 0.42), (0.86, 0.40, 0.62)], (0.02, 0.06, 0.10, 0.11, 0.12), wave, 3, 2.4, 0.045)
    # cangkir: dinding sungguhan (profil putar), bukan silinder pejal
    ceramic = B.mat("keramik", "#15171c", rough=0.28, coat=0.5)
    prof = [(0.0, 0.0), (0.026, 0.0), (0.029, 0.002), (0.0335, 0.016), (0.0375, 0.045), (0.0390, 0.076), (0.0386, 0.0772), (0.0376, 0.0765), (0.0360, 0.045), (0.032, 0.017), (0.025, 0.006), (0.0, 0.005)]
    seg = 96
    vs = [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z) for r, z in prof for k in range(seg)]
    fs = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k) for i in range(len(prof) - 1) for k in range(seg)]
    cup = Vector((-0.235, -0.055, 0.006))
    o = mesh_obj("cangkir", vs, fs, ceramic)
    o.modifiers.new("halus", "SUBSURF").render_levels = 1
    o.location = cup
    cylinder("kopi", 0.0368, 0.001, cup + Vector((0, 0, 0.066)), B.mat("kopi", "#170a04", rough=0.06), bevel=0)
    h = tube("gagang", [(-0.034, 0, 0.062), (-0.056, 0, 0.064), (-0.064, 0, 0.044), (-0.054, 0, 0.026), (-0.032, 0, 0.022)], 0.0042, ceramic, taper=False)
    h.location = cup
    cylinder("tatakan", 0.066, 0.005, (cup.x, cup.y, 0.0028), ceramic, bevel=0.002)
    steam = silk_material("uap", "#dfeaff", "#8fb0ff", 0.5, 0.02, 2.2)
    silk("uap", [cup + Vector(q) for q in ((0, 0, 0.07), (0.012, 0.01, 0.12), (-0.012, 0.01, 0.18), (0.010, 0.01, 0.25))], (0.010, 0.018, 0.020, 0.014), steam, 2, 1.6, 0.008, 160, 40, 0.11, 2)
    a = math.radians(12)
    box("catatan", (0.13, 0.19, 0.012), (-0.10, -0.235, 0.006), B.mat("kulit", "#0f1422", rough=0.45), (0, 0, a), 0.003)
    cylinder("pena", 0.0042, 0.135, (-0.095, -0.232, 0.0163), B.MATS["steel"], bevel=0.0012, rot=(math.radians(90), 0, math.radians(38)))
    rim("#4a80ff", "#e6eeff", 30, 9)
    area("hangat", (0.7, 0.35, 0.3), (0.12, 0.5), 5, "#ffb060")
    world("#040a1c", 0.35)


WORLDS = {"gamer": gamer, "kreator": kreator, "mahasiswa": mahasiswa, "kantor": kantor}
EXPOSURE = {"gamer": 0.2, "kreator": 0.2, "mahasiswa": 0.2, "kantor": 0.2}


def build(persona):
    global NOW
    NOW = persona
    B.reset()
    B.MATS.clear()
    ANIM.clear()
    M = B.build_materials()
    laptop, lid, cover, internals = B.build_laptop(M)
    cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    sc = bpy.context.scene
    sc.collection.objects.link(cam)
    sc.camera = cam
    B.setup_render()

    def place(explode, screen, glow, hover=0.0, z=None):
        base = {"gamer": 0.03, "kreator": 0.04}.get(persona, 0)
        B.pose_v3(laptop, lid, cover, internals, hover=0, yaw=YAW, explode=explode, screen=screen)
        laptop.location.z = z if z is not None else base + hover
        bsdf = next(n for n in M["screen"].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Emission Strength"].default_value = glow

    WORLDS[persona](place)
    anodise()
    light_only(("rim", "atas", "depan", "hangat"))
    sc.cycles.transparent_max_bounces = 32
    sc.cycles.denoising_use_gpu = True
    sc.view_settings.exposure = EXPOSURE[persona]
    return cam


def clear_text_area(cam, device):
    """HP: teks menempati 10-37% atas bingkai. Kertas diturunkan ke belakang layar, bola di area itu disembunyikan."""
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    for o in sc.objects:
        if o.name.startswith(("m_lembar", "m_catatan", "m_pensil")) and o.location.z > 0.1:
            if "z_awal" not in o:
                o["z_awal"] = o.location.z
            o.location.z = o["z_awal"] - (0.15 if device == "mobile" else 0)
            o["z_dasar"] = o.location.z
        elif o.name.startswith("k_bola"):
            v = world_to_camera_view(sc, cam, o.location)
            o.hide_render = device == "mobile" and 1 - v.y < 0.40


def view(device):
    return VIEWS[NOW][device] if NOW in VIEWS else (*CAMERA[device], {"kantor": 1.6}.get(NOW, 3.2))


def focus():
    """Titik fokus saat diam: laptop utama."""
    return bpy.data.objects["laptop"].location + Vector((0, 0, 0.1)) if NOW in VIEWS else Vector((0, 0, 0.15))


def aim(cam, device, persona):
    pos, target, fov, stop = view(device)
    B.set_camera(cam, pos, target, fov)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = (B.three_to_blender(pos) - focus()).length
    cam.data.dof.aperture_fstop = stop


def gate_path(persona, device):
    return OUT / "gerbang" / f"{persona}-{device}.exr"


def render_gate(persona, device):
    """Bingkai 0 sebuah dunia selebar layar laptop (16:10), linear, untuk dipasang di layar dunia sebelumnya."""
    cam = build(persona)
    screen_world(persona, device)
    aim(cam, device, persona)
    clear_text_area(cam, device)
    for step in ANIM:
        step(0)
    fly(cam, device, 0)
    sc = bpy.context.scene
    h = RES[device][1]
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = round(h * 0.301 / 0.188), h, 100
    sc.render.image_settings.file_format, sc.render.image_settings.color_depth = "OPEN_EXR", "16"
    sc.render.filepath = str(gate_path(persona, device))
    bpy.ops.render.render(write_still=True)


def screen_world(persona, device):
    """Pasang dunia berikutnya di layar. Isinya tidak pernah berubah; hanya terangnya turun ke nilai asli saat masuk."""
    if persona == ORDER[-1]:
        return lambda f: None
    nt = B.MATS["screen"].node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    tex, em = nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeEmission")
    tex.image = bpy.data.images.load(str(gate_path(ORDER[ORDER.index(persona) + 1], device)))
    tex.extension = "EXTEND"
    nt.links.new(tex.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])

    def update(f):
        em.inputs["Strength"].default_value = 1 + (BOOST.get(persona, 1.5) - 1) * (1 - smooth(away(f) / 0.8))
    update(0)
    return update


def away(f):
    """0 = di dunia ini, 1 = layar memenuhi bingkai."""
    return min(1, max(0, (f - HOLD) / EXIT))


def smooth(x):
    x = min(1, max(0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def fly(cam, device, f):
    """HOLD: kamera mendekat pelan. EXIT: berbelok ke depan layar lalu masuk sampai layar tepat memenuhi bingkai."""
    p0, p1, fov, _ = view(device)
    a, b = B.three_to_blender(p0), B.three_to_blender(p1)
    if f < 0 and device in START.get(NOW, {}):
        s0, s1 = START[NOW][device]
        x = smooth(1 + f / LEAD[NOW])
        a, b = B.three_to_blender(s0).lerp(a, x), B.three_to_blender(s1).lerp(b, x)
    drift = 0 if NOW in STILL else f / HOLD
    # laju halus tanpa henti: hanyut pelan terus berjalan, terbang ditambahkan di atasnya
    pos = a + (b - a) * 0.045 * drift + Vector((-0.018 * drift, 0, 0))
    q0 = (b - pos).to_track_quat("-Z", "Y")
    e = smooth(away(f))
    if e > 0:
        scr = bpy.data.objects["screen"]
        co = [scr.matrix_world @ v.co for v in scr.data.vertices]  # 0,1 = atas kiri-kanan; 3,2 = bawah
        c = sum(co, Vector()) / 4
        up, right = (co[0] - co[3]).normalized(), (co[1] - co[0]).normalized()
        n = right.cross(up).normalized()
        dist = (co[0] - co[3]).length / 2 / math.tan(math.radians(fov) / 2)
        end = c + n * dist
        q1 = Matrix((right, up, n)).transposed().to_quaternion()
        q = q0.slerp(q1, smooth(away(f) * 1.15))
        # jarak ke layar disusutkan secara geometris supaya laju membesarnya rata
        d0, d1 = (pos - c).length, dist
        v = (pos - c).normalized().lerp(n, smooth(away(f) * 1.15)).normalized()
        cam.location = c + v * (d0 * (d1 / d0) ** e) if e < 1 else end
        # layar bergeser dari sisi bingkai ke tengah: koreksi arah mengikuti sisa sudut awal
        cam.rotation_mode = "QUATERNION"
        cam.rotation_quaternion = q
        cam.data.dof.focus_distance = (cam.location - c).length
    else:
        cam.location = pos
        cam.rotation_mode = "QUATERNION"
        cam.rotation_quaternion = q0
        cam.data.dof.focus_distance = (pos - focus()).length


def shutter(cam, device, f):
    """Kabur gerak kamera saat terbang (rana 0,5 bingkai), seperti kamera sungguhan. Saat diam tidak dipakai."""
    sc = bpy.context.scene
    cam.animation_data_clear()
    sc.render.use_motion_blur = f > HOLD
    if f > HOLD:
        sc.render.motion_blur_shutter = 0.5
        for t, q in ((1, f - 1), (2, f), (3, f + 1)):
            fly(cam, device, q)
            for path in ("location", "rotation_quaternion"):
                cam.keyframe_insert(path, frame=t)
        sc.frame_set(2)
    fly(cam, device, f)


def render_to(path, size):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.resolution_percentage = B.SCALE
    st = sc.render.image_settings
    st.file_format = "PNG"
    st.color_depth = "8"
    st.compression = 10
    sc.render.filepath = str(path)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)
    print("PERSONA", Path(path).stem, flush=True)


def rest_frame(persona):
    return -LEAD[persona] if persona in LEAD else REST


def lead():
    """Bingkai sebelum bingkai 0 bagian pertama: out/<...>/buka/<perangkat>/0000.png."""
    want = B.arg("--frames", "")
    global DEVICE
    for device in B.DEVICES:
        DEVICE = device
        dst = OUT / B.arg("--ke", "buka") / device
        dst.mkdir(parents=True, exist_ok=True)
        n = LEAD[ORDER[0]]
        cam = build(ORDER[0])
        aim(cam, device, ORDER[0])
        clear_text_area(cam, device)
        show = screen_world(ORDER[0], device)
        for j in [int(x) for x in want.split(",")] if want else range(n):
            for step in ANIM:
                step(j - n)
            show(j - n)
            shutter(cam, device, j - n)
            render_to(dst / f"{j:04d}.png", RES[device])


def anim():
    """Sekuens: out/persona/seq/<perangkat>/0000.png. --frames a-b,c membatasi nomor bingkai (untuk uji)."""
    want = B.arg("--frames", "")
    picks = None
    if want:
        picks = set()
        for part in want.split(","):
            lo, _, hi = part.partition("-")
            picks.update(range(int(lo), int(hi or lo) + 1))
    global DEVICE
    span = HOLD + EXIT
    for device in B.DEVICES:
        DEVICE = device
        dst = OUT / B.arg("--ke", "seq") / device
        dst.mkdir(parents=True, exist_ok=True)
        if "--gerbang" in sys.argv:  # dari belakang: layar tiap dunia memuat dunia sesudahnya
            for persona in reversed(ORDER[1:]):
                render_gate(persona, device)
        for k, persona in enumerate(ORDER):
            if persona not in PERSONAS:
                continue
            last = k == len(ORDER) - 1
            frames = [f for f in range(span + 1 if persona == FINAL else HOLD + 1 if last else span) if picks is None or k * span + f in picks]
            if not frames:
                continue
            cam = build(persona)
            aim(cam, device, persona)
            clear_text_area(cam, device)
            bpy.context.view_layer.update()
            show = screen_world(persona, device)
            for f in frames:
                for step in ANIM:
                    step(f)
                show(f)
                shutter(cam, device, f)
                render_to(dst / f"{k * span + f:04d}.png", RES[device])


def loop():
    """Putaran saat berhenti: out/persona/loop/<perangkat>/<dunia * LOOP + bingkai>.png."""
    want = B.arg("--frames", "")
    picks = [int(x) for x in want.split(",")] if want else range(LOOP)
    global DEVICE
    for device in B.DEVICES:
        DEVICE = device
        dst = OUT / "loop" / device
        dst.mkdir(parents=True, exist_ok=True)
        for k, persona in enumerate(ORDER):
            if persona not in PERSONAS:
                continue
            cam = build(persona)
            aim(cam, device, persona)
            clear_text_area(cam, device)
            screen_world(persona, device)
            fly(cam, device, rest_frame(persona))
            for j in picks:
                for step in ANIM:
                    step(rest_frame(persona), 2 * math.pi * j / LOOP)
                render_to(dst / f"{k * LOOP + j:04d}.png", RES[device])


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    if "--anim" in sys.argv:
        return anim()
    if "--buka" in sys.argv:
        return lead()
    if "--loop" in sys.argv:
        return loop()
    global DEVICE
    for persona in PERSONAS:
        for device in B.DEVICES:
            DEVICE = device
            cam = build(persona)
            screen_world(persona, device)
            aim(cam, device, persona)
            clear_text_area(cam, device)
            f = -LEAD.get(persona, 0)
            if f:
                for step in ANIM:
                    step(f)
            fly(cam, device, f)
            render_to(OUT / f"{persona}-{device}.png", RES[device])


if __name__ == "__main__":  # landing_scenes.py mengimpor berkas ini
    main()
