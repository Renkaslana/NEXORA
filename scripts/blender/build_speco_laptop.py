"""Laptop uji SPECO, prosedural (M1A, docs/redesign/PRODUCTION_BLUEPRINT.md §2–§5).

Jalankan dari root repo (Blender 5.2, tanpa jendela):

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup \
      --python scripts/blender/build_speco_laptop.py -- [--frames hero,teardown] [--devices desktop,mobile] \
      [--samples 128] [--scale 100] [--no-export]

Hasil:
  docs/redesign/m1a/<frame>-<device>.png    render diam untuk ditinjau
  public/models/speco-laptop.glb            model untuk web (pose tertutup-terbuka, tanpa studio)
  scripts/blender/out/speco-laptop.blend    file Blender untuk dibuka/diubah manual (tidak di-commit)

Satuan: meter. Blender Z ke atas, depan laptop = −Y. Konversi ke three.js (Y ke atas):
three (x, y, z) = blender (x, z, −y). Keyframe kamera di blueprint ditulis dalam koordinat three.

Hierarki node (nama dipakai web, jangan diganti tanpa memperbarui blueprint):
  laptop
  ├─ chassis_top   (cangkang atas berongga, terbuka di bawah)
  ├─ keyboard_plate, keyboard, trackpad, ports
  ├─ hinge_L, hinge_R
  ├─ lid (pivot di sumbu engsel) ─ lid_shell, display_panel, screen, webcam
  ├─ bottom_cover  (+ kaki karet, sekrup, ventilasi)
  └─ internals ─ mainboard, cpu_die, gpu_die, cooling, fan_L_blades, fan_R_blades,
                 ram_0, ram_1, ssd, battery, wifi, speaker_L, speaker_R
"""

import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
TEX = ROOT / "scripts" / "blender" / "textures"
GLB_PATH = ROOT / "public" / "models" / "speco-laptop.glb"
BLEND_PATH = ROOT / "scripts" / "blender" / "out" / "speco-laptop.blend"

# ------------------------------------------------------------------ argumen

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default):
    if name in argv:
        return argv[argv.index(name) + 1]
    return default


FRAMES = arg("--frames", "hero3,kebutuhan3").split(",")
DEVICES = arg("--devices", "desktop,mobile").split(",")
SAMPLES = int(arg("--samples", "128"))
SCALE = int(arg("--scale", "100"))
EXPORT = "--no-export" not in argv
# --live: dipakai scripts/blender/live.py di Blender GUI. Bangun adegan + kamera saja (tanpa render/ekspor/simpan),
# lalu viewport menampilkan hasil rendered supaya Fahren bisa memantau.
LIVE = "--live" in argv
LIVE_VIEW = arg("--view", "hero3:desktop")
# --sequence: render sekuens scroll. --range a:b (frame), --step n (tiap n frame, untuk uji cepat).
SEQUENCE = "--sequence" in argv
SEQ_RANGE = arg("--range", "")
SEQ_STEP = int(arg("--step", "1"))
SEQ_AT = arg("--at", "")  # indeks frame tertentu, dipisah koma (uji tampilan)
SEQ_PREFIX = arg("--prefix", "seq")  # nama folder keluaran di scripts/blender/out
SEQ_RES = {"desktop": (1600, 1000), "mobile": (720, 1558)}
# --dial: sekuens instrumen anggaran (kamera diam section 05), satu frame per nilai slider.
DIAL = "--dial" in argv
DIAL_FRAMES, DIAL_P = 28, 0.81
# Frame v3 (hero3, kebutuhan3) ke docs/redesign/v3, frame lama ke docs/redesign/m1a.
RENDER_DIR = ROOT / "docs" / "redesign" / arg("--out", "v3")

# ------------------------------------------------------------------ dimensi (blueprint §2)

W, D = 0.312, 0.221  # bodi 14″
BASE_H = 0.017
LID_T = 0.006
COVER_T = 0.0015
SHELL_T = 0.0015
HINGE_Y = D / 2 - 0.006
PLATE_R, PLATE_H = 0.26, 0.028
# Pedestal v3: sama persis dengan components/studio/scene/pedestal.tsx (PROFILE, [jari-jari, tinggi])
PEDESTAL_PROFILE = [
    (0, 0), (0.296, 0), (0.3, 0.004), (0.3, 0.01), (0.297, 0.0108), (0.297, 0.0122), (0.3, 0.013),
    (0.3, 0.018), (0.296, 0.022), (0.26, 0.022), (0.26, 0.04), (0.256, 0.044), (0, 0.044),
]
PEDESTAL_TOP, PEDESTAL_TOP_R = 0.044, 0.26

# ------------------------------------------------------------------ util


def srgb(hex_):
    hex_ = hex_.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(hex_[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def reset():
    if not LIVE:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        return
    # Mode live: jangan reset tata letak jendela Blender; cukup hapus isi adegan.
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras,
                 bpy.data.images, bpy.data.worlds, bpy.data.curves):
        ids = list(coll)
        if ids:
            bpy.data.batch_remove(ids)


def mat(name, color, rough=0.5, metal=0.0, coat=0.0, emit=None, emit_strength=0.0, image=None):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True  # tidak wajib lagi di Blender 5, tetap aman
    except Exception:
        pass
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

    def setin(key, val):
        if key in bsdf.inputs:
            bsdf.inputs[key].default_value = val

    setin("Base Color", srgb(color))
    setin("Roughness", rough)
    setin("Metallic", metal)
    setin("Coat Weight", coat)
    setin("Coat Roughness", 0.03)
    if image:
        img = bpy.data.images.load(str(image))
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        tex.interpolation = "Cubic"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        setin("Emission Strength", emit_strength)
    elif emit:
        setin("Emission Color", srgb(emit))
        setin("Emission Strength", emit_strength)
    m.diffuse_color = srgb(color)
    return m


class Part:
    """Satu mesh yang dibangun dari banyak primitif (bmesh), dengan banyak material."""

    def __init__(self, name, materials):
        self.name = name
        self.bm = bmesh.new()
        self.materials = materials
        self.index = {m.name: i for i, m in enumerate(materials)}

    def _new(self, before, matname):
        new = [f for f in self.bm.faces if f not in before]
        key = MATS[matname].name if matname in MATS else matname
        mi = self.index[key]
        for f in new:
            f.material_index = mi
        return new

    def box(self, size, center, matname, bevel=0.0, seg=3, rot=None):
        bm = self.bm
        before = set(bm.faces)
        res = bmesh.ops.create_cube(bm, size=1.0)
        verts = res["verts"]
        sx, sy, sz = size
        bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=verts)
        if bevel > 0:
            edges = list({e for v in verts for e in v.link_edges})
            bmesh.ops.bevel(bm, geom=edges, offset=min(bevel, min(size) * 0.49), segments=seg, affect="EDGES", profile=0.5)
            verts = list({v for f in bm.faces if f not in before for v in f.verts})
        if rot is not None:
            bmesh.ops.rotate(bm, verts=verts, cent=Vector((0, 0, 0)), matrix=rot)
        bmesh.ops.translate(bm, vec=Vector(center), verts=verts)
        return self._new(before, matname)

    def cyl(self, r, h, center, matname, seg=40, axis="Z", bevel=0.0):
        bm = self.bm
        before = set(bm.faces)
        res = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
        verts = res["verts"]
        if bevel > 0:
            edges = [e for e in {e for v in verts for e in v.link_edges} if not e.is_manifold or abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
            rim = [e for e in edges if all(abs(abs(v.co.z) - h / 2) < 1e-6 for v in e.verts) and e.calc_length() > 0]
            # hanya tepi lingkaran atas & bawah
            rim = [e for e in rim if abs(e.verts[0].co.xy.length - r) < 1e-5]
            bmesh.ops.bevel(bm, geom=rim, offset=bevel, segments=3, affect="EDGES", profile=0.5)
            verts = list({v for f in bm.faces if f not in before for v in f.verts})
        if axis == "X":
            bmesh.ops.rotate(bm, verts=verts, cent=Vector((0, 0, 0)), matrix=Matrix.Rotation(math.radians(90), 3, "Y"))
        elif axis == "Y":
            bmesh.ops.rotate(bm, verts=verts, cent=Vector((0, 0, 0)), matrix=Matrix.Rotation(math.radians(90), 3, "X"))
        bmesh.ops.translate(bm, vec=Vector(center), verts=verts)
        return self._new(before, matname)

    def finish(self, parent=None, location=(0, 0, 0), smooth=False):
        mesh = bpy.data.meshes.new(self.name)
        self.bm.normal_update()
        self.bm.to_mesh(mesh)
        self.bm.free()
        for m in self.materials:
            mesh.materials.append(m)
        if smooth:
            for p in mesh.polygons:
                p.use_smooth = True
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = parent
        obj.location = location
        return obj


def empty(name, parent=None, location=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.05
    bpy.context.scene.collection.objects.link(e)
    e.parent = parent
    e.location = location
    return e


# ------------------------------------------------------------------ material

MATS = {}


def build_materials():
    M = MATS
    M["alu"] = mat("aluminium", "#c9ccd1", rough=0.32, metal=1.0)
    M["alu_pad"] = mat("aluminium_trackpad", "#cdd0d4", rough=0.2, metal=1.0)
    M["alu_dark"] = mat("aluminium_dark", "#8d9198", rough=0.38, metal=1.0)
    M["key"] = mat("key", "#1d1e20", rough=0.62)
    M["kb_plate"] = mat("keyboard_plate", "#0d0e0f", rough=0.85)
    M["glass"] = mat("glass_black", "#060607", rough=0.04, coat=1.0)
    # Layar anti-silau (lighting pass): softbox studio tidak boleh memudarkan isi UI.
    M["screen"] = mat("screen", "#060607", rough=0.45, coat=0.0, image=TEX / "screen-budget.png", emit_strength=2.4)
    M["rubber"] = mat("rubber", "#1a1a1b", rough=0.92)
    M["port"] = mat("port", "#141516", rough=0.6)
    M["pcb"] = mat("pcb", "#0f2a22", rough=0.45)
    M["chip"] = mat("chip", "#151617", rough=0.45)
    M["gold"] = mat("gold", "#d4a03a", rough=0.28, metal=1.0)
    M["copper"] = mat("copper", "#b87333", rough=0.25, metal=1.0)
    M["fan"] = mat("fan_housing", "#2a2c2f", rough=0.55)
    M["blade"] = mat("fan_blade", "#1c1d1f", rough=0.5)
    M["battery"] = mat("battery", "#2b2d31", rough=0.55)
    M["label"] = mat("label", "#c4c7cc", rough=0.7)
    M["silicon"] = mat("silicon", "#3a3f4a", rough=0.18, metal=0.6)
    M["steel"] = mat("steel", "#9a9ea5", rough=0.3, metal=1.0)
    M["plate"] = mat("turntable", "#fafafa", rough=0.45)
    M["tick"] = mat("turntable_tick", "#9a9ea5", rough=0.5)
    M["cove"] = mat("studio_cove", "#f1f0ec", rough=0.9)
    M["pedestal"] = mat("pedestal", "#a4a8aa", rough=0.2, metal=1.0)  # dipoles, sama dengan web (lighting pass)
    bsdf = next(n for n in M["pedestal"].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if "Anisotropic" in bsdf.inputs:  # serat melingkar (tangen bawaan radial di sumbu Z)
        bsdf.inputs["Anisotropic"].default_value = 0.6
    M["ped_tick"] = mat("pedestal_tick", "#6f767a", rough=0.5)
    M["signal"] = mat("signal_orange", "#ff6a1a", rough=0.4)
    # Ruang arsitektur kini terlihat oleh sinar pantul; kaca dan layar dibuat anti-silau seperti di web
    # (envMapIntensity 0,15), kalau tidak dinding terang memudarkan wallpaper.
    for key, level in (("glass", 0.12), ("screen", 0.05)):
        b = next(n for n in M[key].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        if "Specular IOR Level" in b.inputs:
            b.inputs["Specular IOR Level"].default_value = level
        if "Coat Weight" in b.inputs:
            b.inputs["Coat Weight"].default_value = 0.0
    return M


# ------------------------------------------------------------------ laptop

def build_chassis(M, parent):
    """Cangkang atas: kotak berbevel, rongga dari bawah (dinding SHELL_T), dek atas 3 mm."""
    p = Part("chassis_top", [M["alu"]])
    bm = p.bm
    h = BASE_H - COVER_T
    res = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((W, D, h)), verts=res["verts"])
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.0045, segments=5, affect="EDGES", profile=0.5)
    bottom = min(bm.faces, key=lambda f: f.calc_center_median().z)
    inset = bmesh.ops.inset_region(bm, faces=[bottom], thickness=SHELL_T + 0.0035, depth=0)
    inner = bottom
    bmesh.ops.translate(bm, vec=Vector((0, 0, h - 0.003)), verts=list(inner.verts))
    bmesh.ops.translate(bm, vec=Vector((0, 0, COVER_T + h / 2)), verts=list(bm.verts))
    return p.finish(parent)


def build_keyboard(M, parent):
    top = BASE_H
    plate = Part("keyboard_plate", [M["kb_plate"]])
    kb_w, kb_d, kb_y = 0.272, 0.104, 0.036
    plate.box((kb_w + 0.006, kb_d + 0.006, 0.0004), (0, kb_y, top + 0.0002), "kb_plate", bevel=0.0015)
    # Kisi speaker di kiri-kanan keyboard + celah udara di depan engsel.
    for sx in (-1, 1):
        for cx in range(4):
            for cy in range(44):
                plate.cyl(0.00062, 0.0003, (sx * (0.1435 + cx * 0.0021), kb_y - 0.048 + cy * 0.0022, top + 0.0001), "kb_plate", seg=8)
    plate.box((0.12, 0.0022, 0.0004), (0, HINGE_Y - 0.007, top + 0.0001), "kb_plate", bevel=0.0002)
    plate_obj = plate.finish(parent)

    keys = Part("keyboard", [M["key"]])
    rows = [
        ([1] * 15, 0.55),
        ([1] * 13 + [2], 1),
        ([1.5] + [1] * 12 + [1.5], 1),
        ([1.75] + [1] * 11 + [2.25], 1),
        ([2.25] + [1] * 10 + [2.75], 1),
        ([1, 1, 1, 1.25, 5.75, 1.25, 1, 1, 1], 1),
    ]
    gap = 0.0026
    row_h = 0.0178
    total_h = sum(r[1] for r in rows) * row_h
    y = kb_y + total_h / 2
    for units, hscale in rows:
        unit = (kb_w + gap) / sum(units)
        h = row_h * hscale
        x = -kb_w / 2
        for u in units:
            kw = unit * u - gap
            keys.box((kw, h - gap, 0.0011), (x + kw / 2, y - h / 2, top + 0.0009), "key", bevel=0.0012, seg=3)
            x += unit * u
        y -= h
    keys_obj = keys.finish(parent)

    pad = Part("trackpad", [M["alu_pad"]])
    pad.box((0.122, 0.076, 0.0006), (0, -0.064, top + 0.0001), "alu_pad", bevel=0.003, seg=4)
    pad_obj = pad.finish(parent)

    ports = Part("ports", [M["port"]])
    zc = COVER_T + (BASE_H - COVER_T) * 0.45
    for sx in (-1, 1):
        x = sx * (W / 2 + 0.0002)
        specs = [(0.009, 0.0032), (0.009, 0.0032), (0.0125, 0.0046)] if sx < 0 else [(0.0125, 0.0046), (0.0055, 0.0055)]
        yy = -0.02
        for dy, dz in specs:
            ports.box((0.0012, dy, dz), (x, yy, zc), "port", bevel=0.0008, seg=2)
            yy += dy + 0.009
    ports_obj = ports.finish(parent)
    return plate_obj, keys_obj, pad_obj, ports_obj


def build_hinges(M, parent):
    out = []
    for name, sx in (("hinge_L", -1), ("hinge_R", 1)):
        p = Part(name, [M["alu_dark"]])
        p.cyl(0.0034, 0.058, (sx * 0.095, HINGE_Y, BASE_H - 0.0012), "alu_dark", seg=28, axis="X")
        out.append(p.finish(parent, smooth=True))
    return out


def build_lid(M, parent):
    lid = empty("lid", parent, (0, HINGE_Y, BASE_H))
    # Geometri dalam koordinat lokal engsel: saat tertutup, tutup terbentang ke −Y di atas dek.
    ly0 = -(D - (D / 2 - HINGE_Y)) + 0.0005  # ujung depan
    ly1 = (D / 2 - HINGE_Y)  # tepi belakang
    shell = Part("lid_shell", [M["alu"]])
    shell.box((W, ly1 - ly0, LID_T), (0, (ly0 + ly1) / 2, LID_T / 2 + 0.0002), "alu", bevel=0.0028, seg=5)
    shell.finish(lid)

    panel = Part("display_panel", [M["glass"]])
    panel.box((W - 0.004, (ly1 - ly0) - 0.006, 0.0006), (0, (ly0 + ly1) / 2 - 0.001, 0.0001), "glass", bevel=0.0018)
    panel.finish(lid)

    # Layar aktif 16:10 dengan UV benar (atas gambar = tepi jauh dari engsel)
    sw, sh = 0.301, 0.188
    y_top = ly0 + 0.0075
    y_bot = y_top + sh
    mesh = bpy.data.meshes.new("screen")
    z = -0.0003
    verts = [(-sw / 2, y_top, z), (sw / 2, y_top, z), (sw / 2, y_bot, z), (-sw / 2, y_bot, z)]
    mesh.from_pydata(verts, [], [(3, 2, 1, 0)])
    uv = mesh.uv_layers.new(name="UVMap")
    # sudut: kiri-atas, kanan-atas, kanan-bawah, kiri-bawah (dilihat pengguna)
    coords = {0: (0, 1), 1: (1, 1), 2: (1, 0), 3: (0, 0)}
    for loop in mesh.loops:
        uv.data[loop.index].uv = coords[loop.vertex_index]
    mesh.materials.append(M["screen"])
    scr = bpy.data.objects.new("screen", mesh)
    bpy.context.scene.collection.objects.link(scr)
    scr.parent = lid

    cam = Part("webcam", [M["glass"]])
    cam.cyl(0.0014, 0.0004, (0, ly0 + 0.0038, -0.0002), "glass", seg=20)
    cam.finish(lid)
    return lid


def build_bottom_cover(M, parent):
    p = Part("bottom_cover", [M["alu"], M["rubber"], M["steel"], M["port"]])
    p.box((W - 0.002, D - 0.002, COVER_T), (0, 0, COVER_T / 2), "alu", bevel=0.0009, seg=3)
    # kaki karet memanjang
    for y in (-0.085, 0.088):
        p.box((0.24, 0.007, 0.0022), (0, y, -0.0009), "rubber", bevel=0.0011, seg=3)
    # sekrup
    for x in (-0.145, -0.05, 0.05, 0.145):
        for y in (-0.1, 0.1):
            p.cyl(0.0021, 0.0004, (x, y, -0.0001), "steel", seg=16)
    # ventilasi (bilah gelap) di bawah kipas
    for sx in (-1, 1):
        for i in range(14):
            p.box((0.0024, 0.032, 0.0003), (sx * (0.06 + i * 0.0045), 0.055, -0.0001), "port", bevel=0.0006, seg=2)
    return p.finish(parent)


def build_internals(M, parent):
    """Komponen menggantung di bawah papan induk (sisi komponen menghadap tutup bawah), seperti laptop asli."""
    rnd = random.Random(7)
    root = empty("internals", parent)
    z_top = BASE_H - 0.003  # langit-langit rongga (bawah dek)
    zb_ = z_top - 0.0006  # pusat papan
    under = zb_ - 0.0006  # sisi bawah papan

    board = Part("mainboard", [M["pcb"], M["chip"], M["gold"]])
    board.box((0.27, 0.098, 0.0012), (0, 0.052, zb_), "pcb", bevel=0.0008, seg=2)
    for _ in range(54):
        w_, d_ = rnd.uniform(0.003, 0.011), rnd.uniform(0.003, 0.009)
        x, y = rnd.uniform(-0.13, 0.13), rnd.uniform(0.008, 0.096)
        if abs(y - 0.072) < 0.02 or (abs(x) < 0.085 and y < 0.04):
            continue  # ruang pendingin, RAM, SSD
        board.box((w_, d_, 0.0008), (x, y, under - 0.0004), "chip", bevel=0.0003, seg=1)
    for x in (-0.04, 0.04):  # slot SO-DIMM
        board.box((0.071, 0.005, 0.0018), (x, 0.0055, under - 0.0009), "chip", bevel=0.0004, seg=1)
    board.box((0.006, 0.024, 0.0016), (0.018, 0.035, under - 0.0008), "chip")  # slot M.2
    board.finish(root)

    cpu = Part("cpu_die", [M["silicon"]])
    cpu.box((0.024, 0.024, 0.0009), (-0.03, 0.072, under - 0.00045), "silicon", bevel=0.0004, seg=1)
    cpu.finish(root)
    gpu = Part("gpu_die", [M["silicon"]])
    gpu.box((0.028, 0.028, 0.0009), (0.035, 0.072, under - 0.00045), "silicon", bevel=0.0004, seg=1)
    gpu.finish(root)

    cool = Part("cooling", [M["copper"], M["fan"]])
    zc = under - 0.0018
    cool.box((0.03, 0.03, 0.0014), (-0.03, 0.072, zc + 0.0003), "copper", bevel=0.0005, seg=2)
    cool.box((0.034, 0.034, 0.0014), (0.035, 0.072, zc + 0.0003), "copper", bevel=0.0005, seg=2)
    for dy in (-0.006, 0.006):  # dua heatpipe pipih
        cool.box((0.21, 0.007, 0.0022), (0, 0.072 + dy, zc - 0.001), "copper", bevel=0.0011, seg=3)
    fan_h = 0.0062
    for sx in (-1, 1):
        cx, cy = sx * 0.105, 0.07
        cool.cyl(0.031, 0.0006, (cx, cy, under - 0.0003), "fan", seg=48)  # pelat belakang
        for i in range(36):  # dinding rumah kipas (terbuka di sisi tutup)
            a = math.tau * i / 36
            if 0.2 < (a % math.tau) < 0.9:
                continue  # mulut keluaran udara ke sirip
            rot = Matrix.Rotation(a, 3, "Z")
            cool.box((0.0012, 0.0058, fan_h), (cx + math.cos(a) * 0.0305, cy + math.sin(a) * 0.0305, under - fan_h / 2), "fan", rot=rot)
        cool.box((0.018, 0.012, 0.0055), (sx * 0.137, 0.088, under - 0.003), "copper", bevel=0.0005, seg=2)  # sirip
    cool_obj = cool.finish(root)

    blades = []
    for name, sx in (("fan_L_blades", -1), ("fan_R_blades", 1)):
        b = Part(name, [M["blade"]])
        b.cyl(0.0085, 0.0052, (0, 0, 0), "blade", seg=28)
        for i in range(13):
            a = math.tau * i / 13
            rot = Matrix.Rotation(a, 3, "Z") @ Matrix.Rotation(math.radians(18), 3, "X")
            off = Vector((math.cos(a) * 0.018, math.sin(a) * 0.018, 0))
            b.box((0.019, 0.0009, 0.0044), tuple(off), "blade", rot=rot)
        blades.append(b.finish(root, location=(sx * 0.105, 0.07, under - 0.0034)))

    def module(name, size, chips, chip_side=-1):
        m = Part(name, [M["pcb"], M["chip"], M["gold"], M["label"]])
        sz = size[2]
        m.box(size, (0, 0, 0), "pcb", bevel=0.0004, seg=1)
        for cx, cy, cw, cd in chips:
            m.box((cw, cd, 0.0009), (cx, cy, chip_side * (sz / 2 + 0.00045)), "chip", bevel=0.0002, seg=1)
        return m

    for name, x in (("ram_0", -0.04), ("ram_1", 0.04)):
        r = module(name, (0.0696, 0.030, 0.001), [(-0.024 + i * 0.016, 0.003, 0.0105, 0.0125) for i in range(4)])
        r.box((0.06, 0.003, 0.00025), (0, -0.0135, -0.0006), "gold")
        r.finish(root, location=(x, 0.022, under - 0.0028))

    s = module("ssd", (0.022, 0.080, 0.0012), [(0, -0.022, 0.012, 0.012), (0, 0.004, 0.014, 0.016), (0, 0.026, 0.009, 0.009)])
    s.box((0.019, 0.004, 0.0003), (0, -0.039, -0.0007), "gold")
    s.box((0.016, 0.03, 0.0002), (0, 0.004, -0.0018), "label")
    s.finish(root, location=(0.018, 0.0, under - 0.0024))  # pangkal di slot M.2, menjulur ke depan

    bat = Part("battery", [M["battery"], M["label"]])
    bat.box((0.232, 0.074, 0.0062), (0, 0, 0), "battery", bevel=0.0012, seg=3)
    bat.box((0.07, 0.03, 0.0002), (-0.05, 0.004, -0.0032), "label")
    bat.finish(root, location=(0, -0.058, COVER_T + 0.0004 + 0.0031 + 0.004))

    wifi = Part("wifi", [M["pcb"], M["steel"]])
    wifi.box((0.022, 0.03, 0.0009), (0, 0, 0), "pcb")
    wifi.box((0.018, 0.022, 0.0012), (0, 0.002, -0.001), "steel", bevel=0.0004, seg=1)
    wifi.finish(root, location=(-0.105, 0.012, under - 0.0012))

    for name, sx in (("speaker_L", -1), ("speaker_R", 1)):
        sp = Part(name, [M["fan"]])
        sp.box((0.03, 0.016, 0.0055), (0, 0, 0), "fan", bevel=0.0012, seg=3)
        sp.finish(root, location=(sx * 0.137, -0.085, COVER_T + 0.0034))
    return root, cool_obj, blades


def build_laptop(M):
    laptop = empty("laptop")
    build_chassis(M, laptop)
    build_keyboard(M, laptop)
    build_hinges(M, laptop)
    lid = build_lid(M, laptop)
    cover = build_bottom_cover(M, laptop)
    internals, cooling, blades = build_internals(M, laptop)
    return laptop, lid, cover, internals


# ------------------------------------------------------------------ studio

def build_studio(M):
    # cove: lantai → lengkung → dinding (profil YZ diekstrusi sepanjang X)
    prof = [(y, 0.0) for y in (-6.0, -2.0, 0.0, 1.2)]
    r = 1.4
    for i in range(1, 17):
        a = math.radians(90 * i / 16)
        prof.append((1.2 + math.sin(a) * r, r - math.cos(a) * r))
    prof += [(1.2 + r, z) for z in (2.0, 4.0, 6.0)]
    mesh = bpy.data.meshes.new("studio_cove")
    verts, faces = [], []
    xs = (-8.0, 8.0)
    for y, z in prof:
        verts += [(xs[0], y, z), (xs[1], y, z)]
    for i in range(len(prof) - 1):
        a = i * 2
        faces.append((a, a + 1, a + 3, a + 2))
    mesh.from_pydata(verts, [], faces)
    for p_ in mesh.polygons:
        p_.use_smooth = True
    mesh.materials.append(M["cove"])
    cove = bpy.data.objects.new("studio_cove", mesh)
    bpy.context.scene.collection.objects.link(cove)

    return cove, build_pedestal(M)


# ------------------------------------------------------------------ arsitektur (polish 17 Des 2026)
# Salinan components/studio/scene/architecture.tsx. Geometri dibangun di koordinat three, lalu dikonversi.

def obj_from_three(name, verts3, faces, material, smooth=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(three_to_blender(v)) for v in verts3], [], faces)
    mesh.validate()
    for p_ in mesh.polygons:
        p_.use_smooth = smooth
    mesh.materials.append(material)
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def xform3(verts, pos=(0, 0, 0), rot_y=0.0, scale=(1, 1, 1)):
    c, s_ = math.cos(rot_y), math.sin(rot_y)
    out = []
    for x, y, z in verts:
        x, y, z = x * scale[0], y * scale[1], z * scale[2]
        x, z = x * c + z * s_, -x * s_ + z * c
        out.append((x + pos[0], y + pos[1], z + pos[2]))
    return out


def extrude_outline(outline, depth):
    """Poligon XY (berlawanan jarum jam) diekstrusi simetris di sumbu Z."""
    n = len(outline)
    verts = [(x, y, depth / 2) for x, y in outline] + [(x, y, -depth / 2) for x, y in outline]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, n + i, n + j, j))
    return verts, faces


def arch_outline(outer, inner, legs, seg=64):
    pts = [(outer, 0.0), (outer, legs)]
    pts += [(math.cos(math.pi * i / seg) * outer, legs + math.sin(math.pi * i / seg) * outer) for i in range(1, seg)]
    pts += [(-outer, legs), (-outer, 0.0), (-inner, 0.0), (-inner, legs)]
    pts += [(math.cos(math.pi * (1 - i / seg)) * inner, legs + math.sin(math.pi * (1 - i / seg)) * inner) for i in range(1, seg)]
    pts += [(inner, legs), (inner, 0.0)]
    return pts


def portal_outline(radius, legs, seg=64):
    pts = [(radius, 0.0), (radius, legs)]
    pts += [(math.cos(math.pi * i / seg) * radius, legs + math.sin(math.pi * i / seg) * radius) for i in range(1, seg)]
    pts += [(-radius, legs), (-radius, 0.0)]
    return pts


def torus3(R, r, arc=math.tau, seg=128, tube=12):
    """TorusGeometry three: lingkaran besar di bidang XY, sumbu Z."""
    closed = abs(arc - math.tau) < 1e-6
    n = seg if closed else seg + 1
    verts, faces = [], []
    for i in range(n):
        u = arc * i / seg
        for j in range(tube):
            v = math.tau * j / tube
            verts.append(((R + r * math.cos(v)) * math.cos(u), (R + r * math.cos(v)) * math.sin(u), r * math.sin(v)))
    for i in range(seg):
        i2 = (i + 1) % n
        for j in range(tube):
            j2 = (j + 1) % tube
            faces.append((i * tube + j, i2 * tube + j, i2 * tube + j2, i * tube + j2))
    return verts, faces


def rot_x3(verts, a):
    c, s_ = math.cos(a), math.sin(a)
    return [(x, y * c - z * s_, y * s_ + z * c) for x, y, z in verts]


def build_architecture(M):
    satin = mat("arch_satin", "#a9acad", rough=0.3, metal=0.85)
    wall = mat("arch_wall", "#dcdbd8", rough=0.92)
    strip = mat("arch_strip", "#ffffff", rough=0.6, emit="#fffaf2", emit_strength=3.0)
    portal = mat("arch_portal", "#f4f3ef", rough=0.95, emit="#fff3e6", emit_strength=0.22)
    # Lantai poles seperti referensi: pantulan pedestal dan gerbang terbaca jelas tapi sedikit buram.
    floor = mat("arch_floor", "#8b8d8d", rough=0.12, metal=0.0, coat=0.5)

    # lantai mengilap, satu bidang
    bpy.ops.mesh.primitive_plane_add(size=40)
    bpy.context.active_object.name = "arch_floor"
    bpy.context.active_object.data.materials.append(floor)

    # dinding belakang: potongan silinder r 7,5, tinggi 7, θ 0,55π..1,45π, digeser (0, 3,5, 0,6)
    verts, faces, seg = [], [], 96
    for i in range(seg + 1):
        th = math.pi * 0.55 + math.pi * 0.9 * i / seg
        for y in (0.0, 7.0):
            verts.append((7.5 * math.sin(th), y, 7.5 * math.cos(th) + 0.6))
    for i in range(seg):
        a = i * 2
        faces.append((a, a + 2, a + 3, a + 1))
    obj_from_three("arch_backwall", verts, faces, wall)
    # Lis cahaya tersembunyi di kaki dinding: pita terang yang menyapu dinding dari bawah dan terpantul di lantai,
    # memberi gradasi terang-gelap seperti referensi (bukan dinding abu-abu rata).
    v, f = [], []
    for i in range(seg + 1):
        th = math.pi * 0.55 + math.pi * 0.9 * i / seg
        for y in (0.0, 0.08):
            v.append((7.38 * math.sin(th), y, 7.38 * math.cos(th) + 0.6))
    for i in range(seg):
        a = i * 2
        f.append((a, a + 2, a + 3, a + 1))
    obj_from_three("arch_wall_cove", v, f, mat("arch_cove", "#ffffff", emit="#fff6ea", emit_strength=8.0), smooth=False)

    for k, (pos, rot, outer, inner, legs) in enumerate([
        ((0.9, 0, -4.2), 0.0, 2.3, 1.95, 0.5),
        ((-5.2, 0, -5.6), 0.55, 1.8, 1.5, 0.6),
    ]):
        v, f = extrude_outline(arch_outline(outer, inner, legs), 0.42)
        obj_from_three(f"arch_frame_{k}", xform3(v, pos, rot), f, satin)
        v, f = extrude_outline(arch_outline(inner + 0.022, inner, legs), 0.05)
        v = [(x, y, z + 0.2) for x, y, z in v]
        obj_from_three(f"arch_strip_{k}", xform3(v, pos, rot), f, strip)
        if k == 0:
            continue  # gerbang utama terbuka: dinding, lis cahaya, dan gradasinya terlihat di baliknya
        v, f = extrude_outline(portal_outline(inner, legs), 0.01)
        v = [(x, y, z - 0.6) for x, y, z in v]
        obj_from_three(f"arch_portal_{k}", xform3(v, pos, rot), f, portal, smooth=False)

    # rusuk melengkung
    v0, f0 = torus3(3.4, 0.09, math.pi / 2, 64, 12)
    for k, (x, z) in enumerate([(4.4, -1.6), (4.0, -2.6), (3.6, -3.6), (3.2, -4.6)]):
        obj_from_three(f"arch_rib_{k}", xform3(v0, (x - 3.4, 0, z), 0, (1, 1, 3.2)), f0, satin)

    # cincin langit-langit + lis cahaya di bawahnya
    v, f = torus3(3.0, 0.14, math.tau, 160, 16)
    v = [(x, y, z * 1.6) for x, y, z in v]
    obj_from_three("arch_ceiling", xform3(rot_x3(v, math.pi / 2), (0.4, 1.95, -3.7)), f, satin)
    v, f = torus3(3.0, 0.03, math.tau, 160, 8)
    v = [(x, y, z + 0.2) for x, y, z in v]
    obj_from_three("arch_ceiling_light", xform3(rot_x3(v, math.pi / 2), (0.4, 1.95, -3.7)), f, strip)

    # Cahaya jendela tinggi di kanan belakang (referensi: siang lembut masuk di balik gerbang).
    bpy.ops.mesh.primitive_plane_add(size=1)
    win = bpy.context.active_object
    win.name = "arch_window"
    win.scale = (2.6, 3.2, 1)
    win.location = three_to_blender((4.6, 1.7, -4.2))
    win.rotation_euler = (math.radians(90), 0, math.radians(-58))
    win.data.materials.append(mat("arch_window", "#ffffff", rough=1.0, emit="#fff8ef", emit_strength=6.0))
    win.visible_camera = False  # hanya cahaya baurnya; bidang dan pantulannya di lantai tidak tampak
    win.visible_glossy = False

    # Lampu lantai kecil hangat di kaki gerbang kanan: titik cahaya yang terpantul di lantai poles.
    lamp = mat("arch_lamp", "#ffd9b0", rough=0.4, emit="#ffb46b", emit_strength=18.0)
    for k, (x, z) in enumerate([(3.1, -4.0), (3.9, -3.1), (-1.5, -4.4)]):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=0.05, vertices=24)
        o = bpy.context.active_object
        o.name = f"arch_lamp_{k}"
        o.location = three_to_blender((x, 0.025, z))
        o.data.materials.append(lamp)

    # cincin oranye solid di alur pedestal (pedestal.tsx): torus r 0,2982, tabung 0,0021, tinggi 0,0115
    orange = mat("pedestal_orange", "#2a0c00", rough=0.6, emit="#ff7a00", emit_strength=1.5)
    v, f = torus3(0.2985, 0.0032, math.tau, 192, 10)
    obj_from_three("pedestal_orange", [(x, z + 0.0115, -y) for x, y, z in v], f, orange)


def build_pedestal(M):
    """Pedestal logam dua tingkat v3 (BLUEPRINT_V3 §2): profil lathe + cincin skala + satu tik oranye di depan."""
    bm = bmesh.new()
    seg = 128
    rings = []
    for r, z in PEDESTAL_PROFILE:
        ring = []
        for i in range(seg):
            a = math.tau * i / seg
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            try:
                bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("pedestal")
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(M["pedestal"])
    for p_ in mesh.polygons:
        p_.use_smooth = True
    ped = bpy.data.objects.new("pedestal", mesh)
    bpy.context.scene.collection.objects.link(ped)
    try:
        ped.modifiers.new("halus", "WEIGHTED_NORMAL")
    except Exception:
        pass

    ticks = Part("pedestal_ticks", [M["ped_tick"], M["signal"]])
    for i in range(72):
        a = math.tau * i / 72
        long_ = i % 6 == 0
        length = 0.012 if long_ else 0.006
        rr = PEDESTAL_TOP_R - 0.01 - length / 2
        rot = Matrix.Rotation(a, 3, "Z")
        ticks.box((length, 0.0009, 0.0004), (math.cos(a) * rr, math.sin(a) * rr, PEDESTAL_TOP + 0.0002), "ped_tick", rot=rot)
    # depan web (+z three) = −y Blender
    ticks.box((0.0018, 0.02, 0.0006), (0, -(PEDESTAL_TOP_R - 0.02), PEDESTAL_TOP + 0.0003), "signal")
    ticks.finish()
    return ped


def lights():
    def area(name, loc, size, power, color="#ffffff", target=(0, 0, 0.05)):
        ld = bpy.data.lights.new(name, "AREA")
        ld.shape = "RECTANGLE"
        ld.size, ld.size_y = size
        ld.energy = power
        ld.color = srgb(color)[:3]
        o = bpy.data.objects.new(name, ld)
        bpy.context.scene.collection.objects.link(o)
        o.location = loc
        d = Vector(target) - Vector(loc)
        o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        # Pantulan bentuk lampu di lantai poles = persegi putih; pantulan logam sudah diisi reflection_studio.
        o.visible_glossy = False
        return o

    area("key", (-1.8, -1.6, 2.4), (1.6, 1.6), 230, "#fffaf4")
    area("top", (0.2, 0.2, 2.2), (2.2, 1.4), 60)
    area("fill", (2.4, -1.2, 0.9), (2.0, 2.0), 18)
    # Mencuci dinding belakang supaya teks gelap di atasnya terbaca, tanpa menerangi pedestal.
    area("wall_wash", (-1.5, -0.5, 4.2), (6.0, 1.0), 720, "#f4f6ff", target=(-2.0, 6.5, 1.2))
    area("rim", (0.6, 1.6, 0.9), (1.4, 0.6), 150, "#ffe9d2")
    w = bpy.data.worlds.new("world")
    bpy.context.scene.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = srgb("#f1f0ec")
        bg.inputs["Strength"].default_value = 0.08


def reflection_studio(cove):
    """Salinan studio pantulan web (components/studio/scene/environment.tsx, lighting pass 17 Des 2026).

    Di web, cubemap pantulan hanya berisi latar abu-abu + softbox Lightformer, tanpa lengkung studio. Di sini
    sama: lengkung tidak terlihat oleh sinar pantul, dan latar + panel hanya terlihat oleh sinar pantul (tidak
    menerangi permukaan, tidak tampak di kamera). Posisi dalam koordinat three, dikonversi ke Blender.
    """
    K = 0.85  # environmentIntensity web
    if cove is not None:
        cove.visible_glossy = False

    def emission_mat(name, color, strength):
        m = bpy.data.materials.new(name)
        nt = m.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = srgb(color)
        em.inputs["Strength"].default_value = strength * K
        # Lantai poles tidak boleh memantulkan panel studio (jadi persegi terang mengambang): asal sinar pantul =
        # posisi + arah balik × panjang sinar; kalau asalnya di lantai (z ≈ 0), panel tembus pandang.
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        path = nt.nodes.new("ShaderNodeLightPath")
        back = nt.nodes.new("ShaderNodeVectorMath")
        back.operation = "SCALE"
        nt.links.new(geo.outputs["Incoming"], back.inputs[0])
        nt.links.new(path.outputs["Ray Length"], back.inputs["Scale"])
        origin = nt.nodes.new("ShaderNodeVectorMath")
        nt.links.new(geo.outputs["Position"], origin.inputs[0])
        nt.links.new(back.outputs[0], origin.inputs[1])
        xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(origin.outputs[0], xyz.inputs[0])
        above = nt.nodes.new("ShaderNodeMath")
        above.operation = "GREATER_THAN"
        above.inputs[1].default_value = 0.0015
        nt.links.new(xyz.outputs["Z"], above.inputs[0])
        clear = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(above.outputs[0], mix.inputs[0])
        nt.links.new(clear.outputs[0], mix.inputs[1])
        nt.links.new(em.outputs[0], mix.inputs[2])
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(mix.outputs[0], out.inputs["Surface"])
        return m

    def glossy_only(o):
        o.visible_camera = False
        o.visible_diffuse = False
        o.visible_shadow = False
        o.visible_transmission = False
        o.visible_volume_scatter = False
        o.visible_glossy = True

    bpy.ops.mesh.primitive_uv_sphere_add(radius=30, segments=32, ring_count=16)
    sphere = bpy.context.active_object
    sphere.name = "reflection_backdrop"
    sphere.data.materials.append(emission_mat("reflection_backdrop", "#868a8c", 1.0))
    glossy_only(sphere)

    panels = [
        # nama, posisi three, ukuran [lebar, tinggi], warna, intensitas
        ("softbox_top", (0, 6, 0.5), (9, 5), "#fff4e8", 2.6),
        ("strip_left", (-5, 1.6, 1.5), (1.4, 6), "#fff6ee", 3.2),
        ("strip_right", (5, 1.4, 0.5), (1, 6), "#ffffff", 1.6),
        ("strip_front", (0, 0.9, 6), (12, 0.5), "#ffffff", 2.4),
        ("band_dark", (0, 0.05, 5.9), (12, 1.1), "#2a2d30", 1.0),
        ("wall_back", (0, 2.2, -6), (16, 3.2), "#f6f4ef", 1.7),
        ("floor_bounce", (0, -3, 0), (20, 20), "#f1f0ec", 0.9),
    ]
    for name, pos3, (w, h), color, power in panels:
        bpy.ops.mesh.primitive_plane_add(size=1)
        o = bpy.context.active_object
        o.name = name
        o.scale = (w, h, 1)
        o.location = three_to_blender(pos3)
        if name in ("softbox_top", "floor_bounce"):
            o.rotation_euler = (0, 0, 0)  # datar; emisi dua sisi
        else:
            d = Vector((0, 0, o.location.z)) - o.location
            o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        o.data.materials.append(emission_mat(name, color, power))
        glossy_only(o)


# ------------------------------------------------------------------ pose & kamera

def three_to_blender(v):
    x, y, z = v
    return Vector((x, -z, y))


def set_camera(cam, pos3, target3, fov_v):
    cam.location = three_to_blender(pos3)
    d = three_to_blender(target3) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.sensor_fit = "VERTICAL"
    cam.data.angle = math.radians(fov_v)
    cam.data.clip_start = 0.01


def pose_hero(laptop, lid, cover, internals):
    if "screen" in bpy.data.materials:
        set_screen("screen-budget.png")
    laptop.location = (0, 0, PLATE_H)
    laptop.rotation_euler = (0, 0, math.radians(-18))
    lid.rotation_euler = (math.radians(-104), 0, 0)
    cover.location = (0, 0, 0)
    for o in internals.children:
        o["rest"] = tuple(o.location) if "rest" not in o else o["rest"]
        o.location = Vector(o["rest"])
        o.rotation_euler = (0, 0, 0)


def pose_measure(laptop, lid, cover, internals):
    """Adegan 2 (p 0,34): laptop utuh, meja putar memutar sisi kiri (port) ke kamera."""
    pose_hero(laptop, lid, cover, internals)
    laptop.rotation_euler = (0, 0, math.radians(10))
    set_screen("screen-ram.png")


def set_screen(name):
    m = bpy.data.materials["screen"]
    tex = next(n for n in m.node_tree.nodes if n.type == "TEX_IMAGE")
    tex.image = bpy.data.images.load(str(TEX / name), check_existing=True)


def pose_teardown(laptop, lid, cover, internals):
    """Akhir adegan 2 (p 0,34): terbalik, tumpukan aksonometrik, jarak maks 12 cm."""
    closed_h = BASE_H + LID_T + 0.0004
    laptop.location = (0, 0, PLATE_H + closed_h)
    laptop.rotation_euler = (0, math.radians(180), math.radians(-12))
    lid.rotation_euler = (0, 0, 0)
    up = -1  # sumbu lokal −Z = ke atas dunia saat terbalik
    cover.location = (0.0, 0.25, up * 0.11)  # ke belakang + atas: tumpukan aksonometrik  # x lokal ter-mirror: ke kiri layar
    lift = {
        "cooling": 0.06, "fan_L_blades": 0.06, "fan_R_blades": 0.06,
        "ram_0": 0.04, "ram_1": 0.04, "battery": 0.028,
    }
    for o in internals.children:
        rest = Vector(o.get("rest", tuple(o.location)))
        o["rest"] = tuple(rest)
        o.location = rest + Vector((0, 0, up * lift.get(o.name, 0.0)))
        o.rotation_euler = (0, 0, 0)
    for name in ("ram_0", "ram_1"):
        o = bpy.data.objects[name]
        o.rotation_euler = (math.radians(-25), 0, 0)  # diungkit di slot
        o.location += Vector((0, -0.012, 0))
    ssd = bpy.data.objects["ssd"]
    ssd.rotation_euler = (0, math.radians(20), 0)
    ssd.location = Vector(ssd["rest"]) + Vector((-0.05, 0, up * 0.022))


# Urai vertikal v3 = components/studio/scene/test-laptop.tsx (LAYERS). lift dalam koordinat three (x, y, z).
LAYERS_V3 = [
    (["chassis_top", "keyboard_plate", "keyboard", "trackpad", "ports", "hinge_L", "hinge_R", "lid"], (0, 0.2, -0.13), False),
    (["cooling", "fan_L_blades", "fan_R_blades"], (0, 0.135, -0.075), True),
    (["mainboard", "cpu_die", "gpu_die", "ram_0", "ram_1", "ssd", "wifi"], (0, 0.075, -0.03), True),
    (["battery", "speaker_L", "speaker_R"], (0, 0.03, 0.01), False),
]


def layer_center(names):
    pts = []
    for n in names:
        o = bpy.data.objects[n]
        objs = [o, *o.children_recursive]
        for ob in objs:
            if ob.type == "MESH":
                pts += [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return (lo + hi) / 2


def pose_v3(laptop, lid, cover, internals, hover, yaw, explode, screen):
    pose_hero(laptop, lid, cover, internals)
    for o in [*internals.children, *laptop.children]:
        if "rest_basis" in o:
            o.matrix_basis = Matrix(o["rest_basis"])
    lid.rotation_euler = (0, 0, 0)
    laptop.location = (0, 0, 0)
    laptop.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    for names, lift, flip in LAYERS_V3:
        c = layer_center(names)  # laptop di titik asal: dunia = lokal laptop
        lb = three_to_blender(lift) * explode
        for n in names:
            o = bpy.data.objects[n]
            if "rest_basis" not in o:
                o["rest_basis"] = [list(r) for r in o.matrix_basis]
            base = Matrix(o["rest_basis"])
            if n == "lid":
                base = base @ Matrix.Rotation(math.radians(-108), 4, "X")
            if flip and explode > 0:
                # parent (internals) di identitas, jadi basis = lokal laptop. Balik π di sumbu depan-belakang.
                m = Matrix.Translation(c + lb) @ Matrix.Rotation(math.pi, 4, "Y") @ Matrix.Translation(-c) @ base
            else:
                m = Matrix.Translation(lb) @ base
            o.matrix_basis = m
    internals.hide_render = explode <= 0
    for ch in internals.children:
        ch.hide_render = explode <= 0
    laptop.location = (0, 0, PEDESTAL_TOP + hover)
    laptop.rotation_euler = (0, 0, math.radians(yaw))
    set_screen(screen)


def pose_hero3(laptop, lid, cover, internals):
    """Section 01, p 0 (keyframes.desktop.ts): melayang 6 cm, yaw −22°, tutup 108°."""
    pose_v3(laptop, lid, cover, internals, hover=0.06, yaw=-22, explode=0, screen="screen-wallpaper.png")


def pose_kebutuhan3(laptop, lid, cover, internals):
    """Section 02, label p 0,27: empat lapisan terpisah penuh, layar RAM."""
    pose_v3(laptop, lid, cover, internals, hover=0.07, yaw=0, explode=1, screen="screen-ram.png")


CAMERAS = {
    # v3: sama dengan components/studio/timeline/keyframes.desktop.ts / keyframes.mobile.ts
    ("hero3", "desktop"): ((0.32, 0.27, 1.04), (-0.2, 0.23, 0), 34, (16, 10)),
    ("hero3", "mobile"): ((0.14, 0.7, 2.3), (0.0, 0.4, 0), 30, (9, 19.5)),
    ("kebutuhan3", "desktop"): ((-0.1, 0.76, 1.6), (0.0, 0.26, 0), 24, (16, 10)),
    ("kebutuhan3", "mobile"): ((0.0, 1.02, 2.3), (0.0, 0.52, 0), 30, (9, 19.5)),
    ("hero", "desktop"): ((0.40, 0.32, 1.30), (-0.03, 0.17, 0), 20, (16, 9)),
    ("hero", "mobile"): ((0.10, 0.46, 1.60), (0.0, 0.17, 0), 30, (9, 19.5)),
    ("measure", "desktop"): ((-0.52, 0.34, 1.00), (-0.12, 0.10, 0.0), 22, (16, 9)),
    ("measure", "mobile"): ((-0.40, 0.48, 1.74), (0.0, 0.15, 0.0), 30, (9, 19.5)),
    ("teardown", "desktop"): ((-0.46, 1.02, 0.80), (-0.01, 0.07, -0.11), 22, (16, 9)),
    ("teardown", "mobile"): ((-0.10, 1.40, 0.70), (0.0, 0.07, -0.10), 30, (9, 19.5)),
}


# ------------------------------------------------------------------ sekuens scroll (17 Des 2026)
# Landing = sekuens frame render. Gerak dibaca dari scripts/blender/out/timeline-{perangkat}.json, hasil
# scripts/studio/export-timeline.mjs atas kode timeline web, jadi gerak render = gerak web.

STAGGER = 0.12
SIDE_X, SIDE_Z, SIDE_SCALE, SIDE_HOVER, ENTER_X = 0.6, -0.18, 0.86, 0.06, 1.5
EXIT_X, EXIT_Z = 1.3, 0.5
RAIL_FROM, RAIL_TO, RAIL_Z = -0.95, 0.35, 0.42
RISE_HEIGHT = 0.05
DIAL_Y, DIAL_Z, DIAL_SCALE, DIAL_SWEEP = 0.37, -0.4, 1.25, math.pi * 1.5
# Geser gerbang utama per perangkat: di desktop tiangnya harus lewat di antara teks kiri dan objek tengah.
GATE_SHIFT = {"desktop": 0.55, "mobile": -0.8}
DIAL_HIDDEN_Y = -0.45  # instrumen naik dari lantai di belakang pedestal
BUDGET_DEFAULT = (8_000_000 - 3_000_000) / (30_000_000 - 3_000_000)


def clamp01(t):
    return min(1.0, max(0.0, t))


def ease_out3(t):
    return 1 - (1 - t) ** 3


def ease_out2(t):
    return 1 - (1 - t) ** 2


def smooth(t):
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def converter(name, parent=None):
    """Empty yang memetakan koordinat three (Y atas) ke Blender (Z atas): rotasi +90° di X."""
    e = empty(name, parent)
    e.rotation_euler = (math.radians(90), 0, 0)
    return e


def screen_crossfade():
    """Layar utama: wallpaper ↔ layar RAM dicampur halus (web menukar seketika; sekuens memudar)."""
    m = bpy.data.materials["screen"]
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    a = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    a.image = bpy.data.images.load(str(TEX / "screen-wallpaper.png"), check_existing=True)
    b = nt.nodes.new("ShaderNodeTexImage")
    b.image = bpy.data.images.load(str(TEX / "screen-ram.png"), check_existing=True)
    b.interpolation = "Cubic"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.name = "screen_mix"
    nt.links.new(a.outputs["Color"], mix.inputs["A"])
    nt.links.new(b.outputs["Color"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Emission Color"])
    return mix


def build_dial(M, parent):
    """Instrumen anggaran (components/studio/scene/budget-dial.tsx), dibangun di bidang XY three."""
    root = empty("dial_root", parent)
    tick_ring = empty("dial_ticks", root)
    gray = M["ped_tick"]
    sat = mat("dial_satin", "#c9cccd", rough=0.3, metal=1.0)
    alu = mat("dial_alu", "#d1d3d2", rough=0.28, metal=1.0)
    housing = mat("dial_housing", "#9ea4a7", rough=0.35, metal=1.0)
    bolt = mat("dial_bolt", "#7d8487", rough=0.4, metal=1.0)
    fill = mat("dial_fill", "#3a3d40", rough=0.55)
    disc = mat("dial_disc", "#24272a", rough=0.7)
    orange = bpy.data.materials.get("pedestal_orange") or mat(
        "pedestal_orange", "#ff6a1a", rough=0.35, emit="#ff6a1a", emit_strength=1.2)

    def box_verts(size, pos=(0, 0, 0), rot_z=0.0):
        sx, sy, sz = (v / 2 for v in size)
        c, s_ = math.cos(rot_z), math.sin(rot_z)
        out = []
        for x, y, z in [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
                        (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)]:
            out.append((x * c - y * s_ + pos[0], x * s_ + y * c + pos[1], z + pos[2]))
        return out

    BOX_F = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]

    def child(name, verts, faces, material, par, smooth_=True):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        for p_ in mesh.polygons:
            p_.use_smooth = smooth_
        mesh.materials.append(material)
        o = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(o)
        o.parent = par
        return o

    def boxes(name, specs, material, par):
        verts, faces = [], []
        for size, pos, rz in specs:
            base = len(verts)
            verts += box_verts(size, pos, rz)
            faces += [tuple(base + i for i in f) for f in BOX_F]
        return child(name, verts, faces, material, par, smooth_=False)

    def disc_mesh(name, r, z, material, par, seg=128):
        verts = [(0, 0, z)] + [(math.cos(math.tau * i / seg) * r, math.sin(math.tau * i / seg) * r, z) for i in range(seg)]
        faces = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
        return child(name, verts, faces, material, par)

    def torus_child(name, R, r, z, material, par, seg=160, tube=16):
        v, f = torus3(R, r, math.tau, seg, tube)
        return child(name, [(x, y, zz + z) for x, y, zz in v], f, material, par)

    specs = []
    for i in range(72):
        a = math.tau * i / 72
        length = 0.012 if i % 6 == 0 else 0.006
        rr = PEDESTAL_TOP_R - 0.01 - length / 2
        specs.append(((length, 0.0009, 0.0004), (math.cos(a) * rr, math.sin(a) * rr, 0.0002), a))
    boxes("dial_tick_marks", specs, gray, tick_ring)
    boxes("dial_needle", [((0.0018, 0.02, 0.0012), (0, -(PEDESTAL_TOP_R - 0.02), 0.0012), 0)], M["signal"], root)

    parts = empty("dial_parts", root)
    disc_mesh("dial_fill", 0.272, -0.008, fill, parts)
    # Dua belas pelat logam melingkar dengan celah oranye di antaranya, dan cincin bergerigi di tepi luar.
    verts, faces, half, n = [], [], math.tau / 24 - 0.012, 12
    for k in range(12):
        a0 = math.tau * k / 12
        base = len(verts)
        for i in range(n + 1):
            a = a0 - half + 2 * half * i / n
            for r, z in ((0.203, -0.008), (0.203, -0.0022), (0.2045, -0.0008), (0.2575, -0.0008), (0.259, -0.0022), (0.259, -0.008)):
                verts.append((math.cos(a) * r, math.sin(a) * r, z))
        for i in range(n):
            for j in range(5):
                p0 = base + i * 6 + j
                faces.append((p0, p0 + 6, p0 + 7, p0 + 1))
        faces += [tuple(base + j for j in range(6)), tuple(base + n * 6 + j for j in reversed(range(6)))]
    child("dial_plates", verts, faces, sat, parts, smooth_=False)
    boxes("dial_knurl", [((0.007, 0.0045, 0.02), (math.cos(a) * 0.307, math.sin(a) * 0.307, -0.03), a)
                         for a in (math.tau * i / 144 for i in range(144))], housing, parts)
    disc_mesh("dial_disc", 0.175, -0.002, disc, parts)
    torus_child("dial_outer", 0.285, 0.011, -0.002, alu, parts)
    boxes("dial_spokes", [((0.055, 0.006, 0.0004), (math.cos(a) * 0.231, math.sin(a) * 0.231, -0.0045), a)
                          for a in (math.tau * (i + 0.5) / 12 for i in range(12))], orange, parts)
    torus_child("dial_housing", 0.288, 0.022, -0.03, housing, parts)
    torus_child("dial_orange_in", 0.178, 0.0028, -0.0015, orange, parts, tube=12)
    torus_child("dial_orange_out", 0.27, 0.0022, -0.001, orange, parts, seg=192, tube=12)
    clamps, bolts = [], []
    for i in range(6):
        a = math.tau * i / 6 + math.pi / 6
        cx, cy = math.cos(a) * 0.288, math.sin(a) * 0.288
        clamps.append(((0.062, 0.066, 0.056), (cx + math.cos(a) * 0.004, cy + math.sin(a) * 0.004, -0.006), a))
        bx, by = cx + math.cos(a) * 0.006, cy + math.sin(a) * 0.006
        bolts.append(((0.017, 0.017, 0.006), (bx, by, 0.023), a + math.pi / 4))
    boxes("dial_clamps", clamps, sat, parts)
    boxes("dial_clamp_bolts", bolts, bolt, parts)
    mid = empty("dial_mid", parts)
    torus_child("dial_mid_ring", 0.192, 0.006, 0, mat("dial_mid", "#c4c7c8", rough=0.32, metal=1.0), mid, seg=128)
    boxes("dial_mid_bolts", [((0.012, 0.012, 0.004), (math.cos(a) * 0.192, math.sin(a) * 0.192, 0.006), 0)
                             for a in (math.tau * i / 3 + math.pi / 2 for i in range(3))], bolt, mid)
    return root, tick_ring, parts, mid


def build_rail(M, parent):
    """Rel ukur section 04 (showroom.tsx MeasuringRail). Pivot di ujung kiri, diskala dari kiri ke kanan."""
    pivot = empty("rail_pivot", parent)
    pivot.location = (RAIL_FROM, 0, RAIL_Z)
    length = RAIL_TO - RAIL_FROM
    body = Part("rail", [mat("rail_alu", "#d1d3d2", rough=0.3, metal=1.0), mat("rail_tick", "#24272a", rough=0.6)])
    body.box((length, 0.012, 0.05), (length / 2, 0.006, 0), "rail_alu")
    n = round(length * 100) + 1
    for i in range(n):
        depth = 0.03 if i % 10 == 0 else 0.018 if i % 5 == 0 else 0.01
        body.box((0.0012, 0.0004, depth), (i * 0.01, 0.0121, -0.02 + depth / 2), "rail_tick")
    o = body.finish()
    o.parent = pivot
    return pivot


def build_plinth(parent):
    r = PEDESTAL_PROFILE[1][0] + 0.004 + 0.07
    h = RISE_HEIGHT
    prof = [(0, 0), (r, 0), (r, h - 0.012), (r - 0.003, h - 0.01), (r, h - 0.008), (r, h - 0.002), (r - 0.002, h), (0, h)]
    verts, faces, seg = [], [], 128
    for rr, y in prof:
        for i in range(seg):
            a = math.tau * i / seg
            verts.append((math.cos(a) * rr, y, math.sin(a) * rr))
    for k in range(len(prof) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i))
    mesh = bpy.data.meshes.new("plinth")
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    for p_ in mesh.polygons:
        p_.use_smooth = True
    mesh.materials.append(mat("plinth", "#c9cccc", rough=0.34, metal=1.0))
    o = bpy.data.objects.new("plinth", mesh)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    return o


class Sequence:
    """Semua objek bergerak landing + cara menerapkan satu frame timeline."""

    def __init__(self, M, laptop, lid, cover, internals):
        self.M = M
        self.laptop, self.lid, self.internals = laptop, lid, internals
        # pose_hero membuka tutup; basis istirahat untuk urai harus tutup tertutup (sudut diterapkan per frame).
        lid.rotation_euler = (0, 0, 0)
        for o in bpy.data.objects:
            if "rest_basis" in o:
                del o["rest_basis"]
        self.mix = screen_crossfade()
        three = converter("three_root")
        self.three = three
        self.lift = empty("rise_lift", three)  # semua yang diangkat alas final, koordinat three
        self.plinth = build_plinth(three)
        self.dial_conv = empty("dial_holder", self.lift)
        self.dial, self.dial_ticks, self.dial_parts, self.dial_mid = build_dial(M, self.dial_conv)
        self.rail = build_rail(M, three)
        # Objek asli Blender (pedestal utama, tik, cincin oranye) ikut naik: anak dari pengangkat dengan
        # konversi balik (−90° X) supaya koordinat lokalnya tetap Blender.
        back = empty("rise_back", self.lift)
        back.rotation_euler = (math.radians(-90), 0, 0)
        for name in ("pedestal", "pedestal_ticks", "pedestal_orange"):
            bpy.data.objects[name].parent = back
        self.ped_ticks = bpy.data.objects["pedestal_ticks"]
        self.main_holder = empty("main_holder", self.lift)
        main_back = empty("main_back", self.main_holder)
        main_back.rotation_euler = (math.radians(-90), 0, 0)
        laptop.parent = main_back
        laptop.location = (0, 0, 0)
        # Dua pedestal samping + laptop pembanding (layar mati).
        off = mat("screen_off", "#0b0c0d", rough=0.08, coat=1.0)
        self.sides = []
        for k in range(2):
            ped_holder = empty(f"side_{k}", three)
            ped_back = empty(f"side_{k}_back", ped_holder)
            ped_back.rotation_euler = (math.radians(-90), 0, 0)
            ped_back.scale = (SIDE_SCALE,) * 3
            ped = build_pedestal(M)
            ped.parent = ped_back
            ticks = bpy.data.objects[[o.name for o in bpy.data.objects if o.name.startswith("pedestal_ticks")][-1]]
            ticks.parent = ped_back
            lap, slid, _, sint = build_laptop(M)
            for o in lap.children_recursive:
                if o.name.startswith("screen"):
                    o.data.materials.clear()
                    o.data.materials.append(off)
            sint.hide_render = True
            for ch in sint.children_recursive:
                ch.hide_render = True
            slid.rotation_euler = (math.radians(-108), 0, 0)
            lap_holder = empty(f"side_{k}_laptop", ped_holder)
            lap_back = empty(f"side_{k}_laptop_back", lap_holder)
            lap_back.rotation_euler = (math.radians(-90), 0, 0)
            lap.parent = lap_back
            self.sides.append((ped_holder, lap_holder))

    def apply(self, f, budget=BUDGET_DEFAULT):
        laptop, lid, internals = self.laptop, self.lid, self.internals
        # Lapisan urai: stagger + easeOut kuadrat seperti test-laptop.tsx.
        for o in [*internals.children, *laptop.children]:
            if "rest_basis" in o:
                o.matrix_basis = Matrix(o["rest_basis"])
        main_parent = laptop.parent
        laptop.parent = None
        laptop.location = (0, 0, 0)
        laptop.rotation_euler = (0, 0, 0)
        bpy.context.view_layer.update()
        e = f["explode"]
        span = 1 - STAGGER * (len(LAYERS_V3) - 1)
        for idx, (names, lift, flip) in enumerate(LAYERS_V3):
            t = ease_out2(clamp01((e - idx * STAGGER) / span))
            c = layer_center(names)
            lb = three_to_blender(lift) * t
            for n in names:
                o = bpy.data.objects[n]
                if "rest_basis" not in o:
                    o["rest_basis"] = [list(r) for r in o.matrix_basis]
                base = Matrix(o["rest_basis"])
                if n == "lid":
                    base = base @ Matrix.Rotation(math.radians(-f["lidAngle"]), 4, "X")
                if flip and e > 0.001:
                    o.matrix_basis = Matrix.Translation(c + lb) @ Matrix.Rotation(math.pi, 4, "Y") @ Matrix.Translation(-c) @ base
                else:
                    o.matrix_basis = Matrix.Translation(lb) @ base
        hidden = e <= 0.001
        internals.hide_render = hidden
        for ch in internals.children_recursive:
            ch.hide_render = hidden
        laptop.parent = main_parent
        laptop.location = (0, 0, 0)
        # Laptop utama melayang + yaw; pengangkat final.
        rise = smooth(f["rise"])
        self.lift.location = (0, RISE_HEIGHT * rise, 0)
        self.plinth.hide_render = rise <= 0.001
        self.plinth.location = (0, RISE_HEIGHT * rise - RISE_HEIGHT, 0)
        self.main_holder.location = (0, PEDESTAL_TOP + f["hover"], 0)
        self.main_holder.rotation_euler = (0, math.radians(f["yaw"]), 0)
        self.mix.inputs["Factor"].default_value = smooth(clamp01(f["screenMix"]))
        # Showroom + perbandingan (showroom.tsx).
        s, c = f["split"], f["compare"]
        for k, (ped, lap) in enumerate(self.sides):
            d = -1 if k == 0 else 1
            outside = (1 - s) * ENTER_X  # masuk/keluar bingkai bersama laptopnya
            if k == 0:
                ped.location = (-SIDE_X - outside, 0, SIDE_Z * (1 - c))
            else:
                ped.location = (SIDE_X + outside + c * EXIT_X, 0, SIDE_Z - c * EXIT_Z)
            vis = s > 0.001 and (k == 0 or c < 0.98)
            for o in [ped, *ped.children_recursive]:
                o.hide_render = not vis
            lap.location = (0, PEDESTAL_TOP * SIDE_SCALE + SIDE_HOVER, 0)
            lap.rotation_euler = (0, -d * math.radians(18) * (1 - c), 0)
        self.rail.scale = (max(0.001, c * s), 1, 1)
        for o in [self.rail, *self.rail.children_recursive]:
            o.hide_render = c * s <= 0.001
        # Instrumen anggaran (budget-dial.tsx).
        dv = f["dial"]
        show = dv > 0.001
        for o in [self.dial, *self.dial.children_recursive]:
            o.hide_render = not show
        self.dial.location = (0, lerp(DIAL_HIDDEN_Y, DIAL_Y, dv), DIAL_Z)
        self.dial.scale = (DIAL_SCALE,) * 3
        angle = budget * DIAL_SWEEP
        self.dial_ticks.rotation_euler = (0, 0, angle)
        self.dial_mid.rotation_euler = (0, 0, -angle * 0.5)
        # Kamera.
        cam = bpy.context.scene.camera
        set_camera(cam, f["position"], f["target"], f["fov"])
        for o in bpy.data.objects:
            o.hide_viewport = o.hide_render
        bpy.context.view_layer.update()


def place_gate(device):
    for name in ("arch_frame_0", "arch_strip_0"):
        bpy.data.objects[name].location.x = GATE_SHIFT[device]


def load_timeline(device):
    import json
    return json.loads((ROOT / "scripts" / "blender" / "out" / f"timeline-{device}.json").read_text())


POSES = {
    "hero": pose_hero, "measure": pose_measure, "teardown": pose_teardown,
    "hero3": pose_hero3, "kebutuhan3": pose_kebutuhan3,
}


def setup_render():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "OPTIX"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "OPTIX"
        sc.cycles.device = "GPU"
    except Exception as e:
        print("GPU tidak tersedia, pakai CPU:", e)
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    sc.view_settings.exposure = 0.3
    sc.render.film_transparent = False
    sc.render.use_persistent_data = True  # adegan tidak dibangun ulang tiap frame sekuens
    sc.render.image_settings.file_format = "PNG"


def render(frame, device, cam):
    pos, target, fov, (aw, ah) = CAMERAS[(frame, device)]
    set_camera(cam, pos, target, fov)
    sc = bpy.context.scene
    base = 1920 if device == "desktop" else 1080
    if aw >= ah:
        sc.render.resolution_x, sc.render.resolution_y = base, round(base * ah / aw)
    else:
        sc.render.resolution_y = round(base * ah / aw) if base == 1080 else base
        sc.render.resolution_x = round(sc.render.resolution_y * aw / ah)
    sc.render.resolution_percentage = SCALE
    out = RENDER_DIR / f"{frame}-{device}.png"
    sc.render.filepath = str(out)
    bpy.ops.render.render(write_still=True)
    print("RENDERED", out)


def export_glb(laptop):
    bpy.ops.object.select_all(action="DESELECT")
    for o in [laptop, *laptop.children_recursive]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = laptop
    GLB_PATH.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_PATH),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_extras=True,
    )
    print("EXPORTED", GLB_PATH)


def run_sequence(laptop, lid, cover, internals):
    seq = Sequence(MATS, laptop, lid, cover, internals)
    sc = bpy.context.scene
    if LIVE:
        _, device, idx = LIVE_VIEW.split(":")
        data = load_timeline(device)
        sc.render.resolution_x, sc.render.resolution_y = SEQ_RES[device]
        sc.cycles.preview_samples = 48
        sc.cycles.use_preview_denoising = True
        place_gate(device)
        seq.apply(data["frames"][int(idx)])
        print("LIVE READY", LIVE_VIEW)
        return
    if DIAL:
        for device in DEVICES:
            place_gate(device)
            frames = load_timeline(device)["frames"]
            f = min(frames, key=lambda fr: abs(fr["p"] - DIAL_P))
            out_dir = ROOT / "scripts" / "blender" / "out" / f"{SEQ_PREFIX}-{device}-dial"
            out_dir.mkdir(parents=True, exist_ok=True)
            sc.render.resolution_x, sc.render.resolution_y = SEQ_RES[device]
            sc.render.resolution_percentage = SCALE
            for i in range(DIAL_FRAMES):
                seq.apply(f, budget=i / (DIAL_FRAMES - 1))
                sc.render.filepath = str(out_dir / f"{i:02d}.png")
                bpy.ops.render.render(write_still=True)
                print("DIAL", device, i, flush=True)
        return
    for device in DEVICES:
        place_gate(device)
        data = load_timeline(device)
        frames = data["frames"]
        a, b = (int(x) for x in SEQ_RANGE.split(":")) if SEQ_RANGE else (0, len(frames) - 1)
        out_dir = ROOT / "scripts" / "blender" / "out" / f"{SEQ_PREFIX}-{device}"
        out_dir.mkdir(parents=True, exist_ok=True)
        sc.render.resolution_x, sc.render.resolution_y = SEQ_RES[device]
        sc.render.resolution_percentage = SCALE
        picks = [int(x) for x in SEQ_AT.split(",")] if SEQ_AT else range(a, b + 1, SEQ_STEP)
        for i in picks:
            seq.apply(frames[i])
            sc.render.filepath = str(out_dir / f"{i:04d}.png")
            bpy.ops.render.render(write_still=True)
            print("FRAME", device, i, flush=True)


def main():
    reset()
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    BLEND_PATH.parent.mkdir(parents=True, exist_ok=True)
    M = build_materials()
    laptop, lid, cover, internals = build_laptop(M)
    build_pedestal(M)
    build_architecture(M)
    lights()
    reflection_studio(None)
    cam_data = bpy.data.cameras.new("camera")
    cam = bpy.data.objects.new("camera", cam_data)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    setup_render()

    pose_hero(laptop, lid, cover, internals)
    if SEQUENCE or LIVE_VIEW.startswith("seq:"):
        run_sequence(laptop, lid, cover, internals)
        return
    if LIVE:
        frame, device = LIVE_VIEW.split(":")
        POSES[frame](laptop, lid, cover, internals)
        pos, target, fov, (aw, ah) = CAMERAS[(frame, device)]
        set_camera(cam, pos, target, fov)
        sc = bpy.context.scene
        sc.render.resolution_x, sc.render.resolution_y = (1600, 1000) if aw >= ah else (900, 1950)
        sc.cycles.preview_samples = 48
        sc.cycles.use_preview_denoising = True
        bpy.context.view_layer.update()
        print("LIVE READY", LIVE_VIEW)
        return
    for frame in FRAMES:
        POSES[frame](laptop, lid, cover, internals)
        bpy.context.view_layer.update()
        for device in DEVICES:
            render(frame, device, cam)

    # Ekspor dalam pose istirahat: di titik asal, tutup tertutup (web yang mengatur sudut).
    for o in [*internals.children, *laptop.children]:
        if "rest_basis" in o:
            o.matrix_basis = Matrix(o["rest_basis"])
        o.hide_render = False
    internals.hide_render = False
    pose_hero(laptop, lid, cover, internals)
    laptop.location = (0, 0, 0)
    laptop.rotation_euler = (0, 0, 0)
    lid.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    if EXPORT:
        export_glb(laptop)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
    print("SAVED", BLEND_PATH)


# persona_scenes.py mengimpor berkas ini sebagai modul; Blender dan live.py menjalankannya langsung.
if __name__ != "build_speco_laptop":
    main()
