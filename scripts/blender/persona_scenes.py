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
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_speco_laptop as B  # noqa: E402

OUT = B.ROOT / "scripts" / "blender" / "out" / "persona"
PERSONAS = B.arg("--persona", "gamer,kreator,mahasiswa,kantor").split(",")
RES = {"desktop": (1920, 1200), "mobile": (900, 1948)}
# (posisi, target, fov vertikal) koordinat three. Laptop di kanan (desktop) atau separuh bawah (HP).
CAMERA = {
    "desktop": ((0.27, 0.34, 1.16), (-0.165, 0.205, 0), 28),
    "mobile": ((0.20, 0.58, 1.95), (0.02, 0.335, 0), 30),
}
YAW = -24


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


def ribbon(name, path, width, material, twist=0.0, thick=0.003, n=90):
    """Pita: path(t) → posisi, width(t) → lebar, dipuntir sepanjang lintasan."""
    pts = [Vector(path(i / n)) for i in range(n + 1)]
    verts, faces = [], []
    for i, p in enumerate(pts):
        t = i / n
        tan = (pts[min(n, i + 1)] - pts[max(0, i - 1)]).normalized()
        side = tan.cross(Vector((0, 1, 0)))
        side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
        side = Matrix.Rotation(twist * t, 3, tan) @ side
        w = width(t) / 2
        for k in range(5):
            verts.append(p + side * w * (k / 2 - 1))
    for i in range(n):
        for k in range(4):
            a = i * 5 + k
            faces.append((a, a + 1, a + 6, a + 5))
    o = mesh_obj(name, verts, faces, material)
    s = o.modifiers.new("tebal", "SOLIDIFY")
    s.thickness, s.offset = thick, 0
    b = o.modifiers.new("halus", "SUBSURF")
    b.levels = b.render_levels = 2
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


def room(wall, floor, wall_y=2.0, r=0.8):
    """Lantai dan dinding menyambung lewat lengkung, tanpa garis sudut."""
    prof = [(-6, 0), (wall_y - r, 0)]
    prof += [(wall_y - r + math.sin(math.radians(a)) * r, r - math.cos(math.radians(a)) * r) for a in range(6, 91, 6)]
    prof += [(wall_y, 5)]
    verts = [(x, y, z) for y, z in prof for x in (-9, 9)]
    faces = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(prof) - 1)]
    o = mesh_obj("ruang", verts, faces, wall)
    o.data.materials.append(floor)
    o.data.polygons[0].material_index = 1
    return o


def wet_floor(name, color, rough, bump=0.0, scale=9.0):
    m = B.mat(name, color, rough=rough, coat=0.0)
    if bump:
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        tex = nt.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = scale
        tex.inputs["Detail"].default_value = 3
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        nt.links.new(geo.outputs["Position"], tex.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.01
        nt.links.new(tex.outputs[0], bp.inputs["Height"])
        nt.links.new(bp.outputs[0], bsdf.inputs["Normal"])
    return m


# ------------------------------------------------------------------ dunia

def gamer(place):
    """Hitam pekat, laptop terbuka: kipas dan heatpipe terlihat, panas mengalir keluar sebagai garis bara."""
    for k, c, r in (("alu", "#4a4c52", 0.32), ("alu_pad", "#3c3e44", 0.24), ("alu_dark", "#1a1b1e", 0.35)):
        tune(k, c, r)
    tune("key", "#0e0e10", 0.5)
    tune("fan", "#3a3c41", 0.35, 0.8)
    tune("battery", "#2a2c31", 0.4)
    place(hover=0.03, explode=0.62, screen="screen-gamer.png", glow=1.5)
    room(B.mat("g_wall", "#1a1211", rough=0.85), wet_floor("g_floor", "#050404", 0.09, bump=0.35, scale=5))
    ped = cylinder("g_alas", 0.27, 0.03, (0, 0, 0.015), B.mat("g_alas", "#303136", rough=0.25, metal=1.0))
    ped.name = "alas"
    v, f = B.torus3(0.272, 0.0026, seg=192)
    mesh_obj("g_cincin", [(x, y, z + 0.012) for x, y, z in v], f, emission("g_cincin", "#ff2e02", 2.6))
    hot, mid, dim = emission("g_bara", "#ff5a08", 3.2), emission("g_merah", "#ff1e02", 1.6), emission("g_redup", "#d01000", 0.7)
    rnd = random.Random(12)
    # Panas: tiga aliran pita tipis dari sirip belakang, naik lalu condong ke kanan, tiap aliran searah.
    for k, (x0, lean, h, n) in enumerate([(-0.12, 0.16, 0.62, 15), (0.13, 0.30, 0.52, 17), (0.15, 0.52, 0.34, 13)]):
        for i in range(n):
            f = i / (n - 1) - 0.5
            pts = []
            for j in range(13):
                t = j / 12
                wave = math.sin(t * 6.2 + k * 1.7 + f * 1.3)
                pts.append((x0 + lean * t ** 1.5 + 0.055 * t * wave + f * 0.13 * t,
                            0.13 + 0.30 * t + f * 0.10 * t,
                            0.13 + h * t + f * 0.05 * math.sin(t * 5 + k)))
            tube("g_panas", pts, rnd.uniform(0.0004, 0.0012), rnd.choice((hot, mid, mid, dim, dim)))
    for _ in range(90):  # percik
        t = rnd.random()
        bpy_loc = (rnd.gauss(0.15 + 0.4 * t, 0.22), rnd.uniform(-0.25, 0.7), 0.05 + 0.75 * t + rnd.gauss(0, 0.05))
        s = rnd.uniform(0.0008, 0.0024)
        box("g_percik", (s, s, s * rnd.uniform(1, 5)), bpy_loc, hot, rot=(rnd.random(), rnd.random(), rnd.random()), bevel=0)
    spot("g_dinding", (0.5, 0.4, 0.15), (0.35, 2.0, 0.6), 1100, "#ff2606", angle=125)
    area("g_kiri", (-1.0, 0.35, 0.65), (0.25, 1.4), 26, "#ff3a10", glossy=False)
    area("g_kanan", (1.1, 0.1, 0.7), (0.2, 1.4), 24, "#ff6a24")
    area("g_atas", (0.1, -0.2, 1.7), (0.9, 0.5), 75, "#ffe2d2", glossy=False)
    area("g_depan", (-0.9, -1.3, 0.55), (0.9, 0.5), 85, "#ffe6da", glossy=False)
    for k, (x, y, z, w) in enumerate([(-0.9, -0.5, 1.5, 0.5), (0.2, 0.9, 1.3, 1.6)]):  # kilap pada logam gelap, dari atas
        area(f"g_kilap_{k}", (x, y, z), (w, 0.25), 14, "#ffb090")
    ld = bpy.data.lights.new("g_inti", "POINT")
    ld.energy, ld.color, ld.shadow_soft_size = 3.5, B.srgb("#ff5a1e")[:3], 0.04
    o = bpy.data.objects.new("g_inti", ld)
    o.location = (0, 0.03, 0.115)
    bpy.context.scene.collection.objects.link(o)
    world("#1a0a06", 0.15)


def kreator(place):
    """Studio grafit: warna mengalir keluar dari layar sebagai pita cat."""
    place(hover=0.05, explode=0, screen="screen-kreator.png", glow=1.7)
    room(B.mat("k_wall", "#34353b", rough=0.9), wet_floor("k_floor", "#1c1d21", 0.16))
    cylinder("alas", 0.27, 0.04, (0, 0, 0.02), B.mat("k_alas", "#e9e7e2", rough=0.35))
    cols = ["#e6296f", "#ffb703", "#2563eb", "#ff4b2e", "#00a896"]
    paints = [B.mat(f"k_cat_{i}", c, rough=0.16, coat=1.0) for i, c in enumerate(cols)]
    for i, m in enumerate(paints):
        f = i / 4 - 0.5

        def path(t, f=f):  # memancar dari belakang layar, mekar ke kanan atas sambil bergelombang
            fan = 0.35 + 0.65 * min(1, t * 1.6)
            return (-0.04 + 0.74 * t + 0.02 * i,
                    0.15 + 0.12 * math.sin(t * 3.0) + f * 0.12,
                    0.20 + 0.36 * t + 0.10 * math.sin(t * 5.6 - 0.4 + i * 0.35) - f * 0.27 * fan)
        ribbon("k_pita", path, lambda t, i=i: (0.040, 0.066, 0.034, 0.058, 0.046)[i] * min(1, 0.04 + t * 2.6) ** 0.8, m, twist=0.55 * math.sin(i * 1.9), thick=0.004)
    rnd = random.Random(4)
    for _ in range(46):
        t = rnd.random()
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.003 + 0.014 * rnd.random() ** 3, segments=32, ring_count=16,
                                             location=(rnd.gauss(0.2, 0.28), rnd.uniform(0.12, 0.6), 0.1 + 0.65 * t))
        o = bpy.context.active_object
        o.name = "k_bola"
        o.data.materials.append(rnd.choice(paints))
        bpy.ops.object.shade_smooth()
    spot("k_dinding", (0.4, 0.2, 1.4), (0.45, 2.0, 0.55), 130, "#fff1e2", angle=95)
    area("k_kunci", (-1.0, -1.1, 1.5), (0.9, 0.9), 46, "#fff6ec", glossy=False)
    area("k_kiri", (-1.1, 0.2, 0.7), (0.25, 1.3), 12, "#ffffff", glossy=False)
    area("k_kanan", (1.2, -0.1, 0.8), (0.3, 1.4), 22, "#ffffff")
    area("k_belakang", (0.2, 1.1, 1.2), (1.2, 0.3), 22, "#ffffff", glossy=False)
    world("#3a3b42", 0.35)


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


def mahasiswa(place):
    """Pagi hangat: laptop di atas tumpukan buku, kertas dan catatan melayang, bayangan jendela di dinding."""
    books = [("#2f5d50", 0.40, 0.29, 0.034, 5), ("#d9572b", 0.375, 0.275, 0.026, -4), ("#f0b429", 0.36, 0.262, 0.022, 3)]
    pages = B.mat("m_halaman", "#f4ead4", rough=0.9)
    z = 0.0
    for i, (c, w, d, h, r) in enumerate(books):
        cover = B.mat(f"m_sampul_{i}", c, rough=0.6)
        rot = (0, 0, math.radians(YAW + r))
        m = Matrix.Rotation(rot[2], 3, "Z")
        box("m_bawah", (w, d, 0.003), (0, 0, z + 0.0015), cover, rot, 0.001)
        box("m_isi", (w - 0.012, d - 0.012, h - 0.006), m @ Vector((0, 0, z + h / 2)), pages, rot, 0.001)
        box("m_atas", (w, d, 0.003), (0, 0, z + h - 0.0015), cover, rot, 0.001)
        box("m_punggung", (w, 0.003, h), m @ Vector((0, -d / 2 + 0.0015, z + h / 2)), cover, rot, 0.001)
        z += h
    place(z=z + 0.0022, explode=0, screen="screen-mahasiswa.png", glow=1.7)
    room(B.mat("m_wall", "#f2d9a8", rough=0.95), B.mat("m_floor", "#e9c98d", rough=0.55), wall_y=1.5, r=0.12)
    sheet = [lined_paper("m_kertas", "#fffaf0", "#8d8577"), lined_paper("m_kertas_b", "#fff3d6", "#a08a5a")]
    notes = [B.mat("m_catatan_0", "#ffd43b", rough=0.9), B.mat("m_catatan_1", "#ff8a5b", rough=0.9), B.mat("m_catatan_2", "#8fc9b0", rough=0.9)]
    P = [((0.33, 0.12, 0.45), (1.1, 0.35, 0.3)), ((0.10, 0.38, 0.55), (1.4, -0.3, -0.25)), ((0.46, 0.30, 0.30), (1.2, 0.6, 0.7)),
         ((-0.13, 0.34, 0.44), (1.3, 0.2, 0.5)), ((0.52, 0.05, 0.56), (0.8, 0.5, -0.5))]
    for i, (l, r) in enumerate(P):
        paper("m_lembar", l, r, sheet[i % 2], curl=0.014, phase=i * 1.3)
    N = [((0.27, 0.2, 0.42), (1.2, 0.3, 0.4)), ((-0.10, 0.25, 0.40), (1.3, -0.5, 0.2)), ((0.42, 0.02, 0.44), (1.0, 0.7, 0.1)),
         ((0.22, 0.30, 0.58), (1.5, 0.2, 0.6)), ((0.34, -0.16, 0.20), (0.5, 0.4, 0.9))]
    for i, (l, r) in enumerate(N):
        paper("m_catatan", l, r, notes[i % 3], w=0.055, h=0.055, curl=0.006, phase=i)
    wood = B.mat("m_pensil", "#f08a24", rough=0.45)
    for l, r in (((0.30, -0.24, 0.006), (math.radians(90), 0, math.radians(62))), ((-0.02, 0.30, 0.50), (0.9, 0.5, 0.4))):
        cylinder("m_pensil", 0.0045, 0.15, l, wood, bevel=0, seg=6, rot=r)
    sun = bpy.data.lights.new("m_matahari", "SUN")
    sun.energy, sun.color, sun.angle = 5.2, B.srgb("#ffd9a0")[:3], math.radians(0.9)
    so = bpy.data.objects.new("m_matahari", sun)
    bpy.context.scene.collection.objects.link(so)
    d = Vector((0.85, 1.0, -0.72)).normalized()
    so.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    frame = B.mat("m_kusen", "#000000", rough=1.0)  # kusen di luar bingkai: hanya bayangannya yang terlihat
    c = Vector((0.35, 1.5, 0.85)) - d * 3.2
    q = d.to_track_quat("-Z", "Y").to_matrix()
    bars = [((0.05, 3.0), (x, 0)) for x in (-0.95, -0.32, 0.32, 0.95)] + [((3.0, 0.05), (0, y)) for y in (-0.6, 0.05, 0.7)]
    bars += [((3.0, 1.6), (0, 1.75)), ((1.6, 5.0), (-2.05, 0))]
    for (w, h), (x, y) in bars:
        o = box("m_kusen", (w, h, 0.01), c + q @ Vector((x, y, 0)), frame, q.to_euler(), 0)
        o.visible_camera = o.visible_glossy = o.visible_diffuse = False
    area("m_isi", (-1.4, -1.6, 1.6), (2.0, 2.0), 30, "#fff0d8", glossy=False)
    area("m_kiri", (-1.2, 0.1, 0.8), (0.4, 1.4), 7, "#fff4e0", glossy=False)
    area("m_kanan", (1.3, -0.4, 0.8), (0.4, 1.4), 9, "#ffffff")
    world("#ffe9c4", 0.45)


def kantor(place):
    """Biru senja: meja rapi di depan jendela kota yang menyala, satu lampu hangat."""
    place(z=0.0022, explode=0, screen="screen-kantor.png", glow=2.2)
    desk = wet_floor("o_meja", "#141c33", 0.22)
    box("o_meja", (3.4, 1.15, 0.04), (0, 0.05, -0.02), desk, bevel=0.004)
    # langit senja: gradasi vertikal pada bidang jauh
    m, nt, out = shader("o_langit")
    tc, sep, ramp, em = (nt.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeSeparateXYZ", "ShaderNodeValToRGB", "ShaderNodeEmission"))
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Y"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    em.inputs["Strength"].default_value = 0.7
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.415, B.srgb("#a04a2a")
    e[1].position, e[1].color = 0.80, B.srgb("#0b1a4a")
    for pos, col in ((0.445, "#5c3a62"), (0.49, "#2a4188")):
        k = e.new(pos)
        k.color = B.srgb(col)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 30, 2), rotation=(math.radians(90), 0, 0))
    sky = bpy.context.active_object
    sky.scale = (70, 40, 1)
    sky.data.materials.append(m)
    rnd = random.Random(21)
    tower = B.mat("o_gedung", "#101a38", rough=0.8)
    lit = [emission("o_jendela_a", "#ffc27a", 5), emission("o_jendela_b", "#ffe2b8", 4), emission("o_jendela_c", "#8fb4ff", 3)]
    wins = {i: ([], []) for i in range(3)}
    x = -13.0
    while x < 13:
        w, y = rnd.uniform(0.7, 1.7), rnd.uniform(12, 19)
        # Sisi kiri (di balik teks desktop) rendah dan gelap supaya tulisan terbaca.
        quiet = x < -5.6
        h = rnd.uniform(0.5, 1.5) if quiet else rnd.uniform(1.0, 2.6) if x < -0.8 else rnd.uniform(1.4, 3.2)
        top = -4 + h + 2.2
        box("o_gedung", (w, w, h + 6), (x, y, top - (h + 6) / 2), tower, bevel=0)
        for r in range(int((h + 3) / 0.24)):
            for c in range(int(w / 0.2)):
                if rnd.random() > 0.34 or quiet:
                    continue
                k = rnd.choice((0, 0, 1, 2))
                vs, fs = wins[k]
                b = len(vs)
                cx, cz, yy = x - w / 2 + 0.12 + c * 0.2, top - 0.18 - r * 0.24, y - w / 2 - 0.01
                vs += [(cx - .05, yy, cz - .06), (cx + .05, yy, cz - .06), (cx + .05, yy, cz + .06), (cx - .05, yy, cz + .06)]
                fs.append((b, b + 1, b + 2, b + 3))
        x += w + rnd.uniform(0.05, 0.5)
    for k, (vs, fs) in wins.items():
        mesh_obj("o_jendela", vs, fs, lit[k], smooth=False)
    frame = B.mat("o_kusen", "#0a1024", rough=0.4)
    for xx in (-1.7, 0.62):
        box("o_kusen", (0.035, 0.05, 4), (xx, 1.3, 1.5), frame, bevel=0.003)
    # cangkir, buku catatan, pena, lampu
    ceramic = B.mat("o_keramik", "#f3f1ec", rough=0.22, coat=0.6)
    cylinder("o_cangkir", 0.036, 0.078, (-0.235, -0.03, 0.039), ceramic, bevel=0.004)
    cylinder("o_kopi", 0.0325, 0.002, (-0.235, -0.03, 0.0775), B.mat("o_kopi", "#1f0f07", rough=0.12), bevel=0)
    v, f = B.torus3(0.022, 0.0052, seg=64)
    h = mesh_obj("o_gagang", [(a, b * 1.15, c) for a, b, c in v], f, ceramic)
    h.location, h.rotation_euler = (-0.277, -0.03, 0.04), (math.radians(90), 0, 0)
    nb = (0, 0, math.radians(14))
    box("o_buku", (0.135, 0.19, 0.014), (-0.13, -0.24, 0.007), B.mat("o_buku", "#e0752d", rough=0.6), nb, 0.003)
    cylinder("o_pena", 0.0042, 0.135, (-0.125, -0.24, 0.0185), B.MATS["steel"], bevel=0.001, rot=(math.radians(90), 0, math.radians(38)))
    brass = B.mat("o_kuningan", "#b98a48", rough=0.25, metal=1.0)
    cylinder("o_lampu_kaki", 0.07, 0.012, (0.235, 0.24, 0.006), brass)
    cylinder("o_lampu_tiang", 0.0055, 0.36, (0.235, 0.24, 0.19), brass, bevel=0)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.043, segments=64, ring_count=32, location=(0.235, 0.24, 0.385))
    globe = bpy.context.active_object
    globe.data.materials.append(emission("o_lampu", "#ffb060", 3.5))
    bpy.ops.object.shade_smooth()
    area("o_kunci", (-1.1, -1.2, 1.4), (1.0, 1.0), 20, "#9db8ff", glossy=False)
    area("o_kiri", (-1.2, 0.3, 0.7), (0.3, 1.4), 15, "#5f8bff", glossy=False)
    area("o_belakang", (0.0, 1.1, 1.0), (2.0, 0.4), 26, "#5a80ff", glossy=False)
    area("o_hangat", (0.75, -0.2, 0.75), (0.25, 0.6), 7, "#ffb468")
    world("#16245a", 0.55)


WORLDS = {"gamer": gamer, "kreator": kreator, "mahasiswa": mahasiswa, "kantor": kantor}
EXPOSURE = {"gamer": 0.35, "kreator": 0.15, "mahasiswa": -0.1, "kantor": 0.25}


def build(persona):
    B.reset()
    B.MATS.clear()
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
        elif o.name.startswith("k_bola"):
            v = world_to_camera_view(sc, cam, o.location)
            o.hide_render = device == "mobile" and 1 - v.y < 0.40


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for persona in PERSONAS:
        cam = build(persona)
        sc = bpy.context.scene
        for device in B.DEVICES:
            pos, target, fov = CAMERA[device]
            B.set_camera(cam, pos, target, fov)
            cam.data.dof.use_dof = True
            cam.data.dof.focus_distance = (B.three_to_blender(pos) - Vector((0, 0, 0.15))).length
            cam.data.dof.aperture_fstop = {"kantor": 2.2, "mahasiswa": 5.6}.get(persona, 4.5)
            sc.render.resolution_x, sc.render.resolution_y = RES[device]
            sc.render.resolution_percentage = B.SCALE
            sc.render.filepath = str(OUT / f"{persona}-{device}.png")
            clear_text_area(cam, device)
            bpy.context.view_layer.update()
            bpy.ops.render.render(write_still=True)
            print("PERSONA", persona, device, flush=True)


main()
