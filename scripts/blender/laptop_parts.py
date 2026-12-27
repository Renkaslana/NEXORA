"""Isi laptop versi rinci untuk adegan bedah (landing_take.py): mengganti komponen sederhana build_internals().

Dipanggil sesudah laptop dibangun, saat laptop di titik asal. Nama objek tetap sama dengan B.LAYERS_V3, ditambah
modul kecil (wifi, sel CMOS, kabel). Sisi komponen papan induk dan pendingin menghadap -Z, seperti laptop asli.
"""

import math
import random

import bpy
import build_speco_laptop as B
import landing_scenes as L
from mathutils import Matrix, Vector

OLD = ("mainboard", "cpu_die", "gpu_die", "cooling", "fan_L_blades", "fan_R_blades", "ram_0", "ram_1", "ssd", "battery", "wifi", "speaker_L", "speaker_R")
BLADES = 29
FAN = (0.104, 0.069)  # pusat kipas (x dicerminkan)


def materials():
    M = B.MATS
    for key, args in {
        "pcb": ("#14402f", 0.42, 0.0), "trace": ("#2f7257", 0.4, 0.2), "silk": ("#d9e2dc", 0.7, 0.0),
        "ic": ("#17181a", 0.38, 0.0), "ic_mark": ("#8c9096", 0.7, 0.0), "tin": ("#b9bdc3", 0.28, 1.0),
        "mlcc": ("#a88a63", 0.5, 0.0), "choke": ("#4a4d52", 0.5, 0.3), "conn": ("#d8d4c8", 0.55, 0.0),
        "slot": ("#101113", 0.55, 0.0), "gold": ("#e0ac3f", 0.25, 1.0), "die": ("#5d6b86", 0.1, 0.75),
        "pkg": ("#1f5a43", 0.4, 0.0), "copper": ("#d98248", 0.34, 0.9), "fin": ("#c9cdd3", 0.3, 1.0),
        "shell": ("#1b1c1f", 0.42, 0.3), "blade": ("#2c2e32", 0.38, 0.1), "cell": ("#25272c", 0.7, 0.0),
        "wrap": ("#0e0f11", 0.75, 0.0), "paper": ("#e6e7e4", 0.7, 0.0), "ink": ("#060607", 1.0, 0.0),
        "wire_r": ("#b5281f", 0.5, 0.0), "wire_k": ("#121214", 0.5, 0.0), "wire_y": ("#d6a21f", 0.5, 0.0),
        "orange": ("#ff6a1a", 0.5, 0.0), "ribs": ("#8d9299", 0.55, 0.5), "tray": ("#80858c", 0.55, 0.45),
    }.items():
        M[key] = B.mat(f"isi_{key}", args[0], rough=args[1], metal=args[2])


def part(name, *keys):
    return B.Part(name, [B.MATS[k] for k in keys])


def text(parent, body, size, at, key="ink", down=True, turn=0.0):
    """Tulisan kecil. down = di sisi -Z (lapisan yang nanti dibalik), jadi terbaca benar sesudah dibalik."""
    cu = bpy.data.curves.new("tulisan", "FONT")
    cu.body, cu.size, cu.align_x, cu.align_y = body, size, "CENTER", "CENTER"
    cu.font = bpy.data.fonts.load(str(L.FONT), check_existing=True)
    cu.offset = size * 0.022  # sedikit lebih tebal supaya terbaca dari jauh
    o = bpy.data.objects.new("tulisan", cu)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    mesh.materials.clear()
    mesh.materials.append(B.MATS[key])
    t = bpy.data.objects.new("tulisan", mesh)
    bpy.context.scene.collection.objects.link(t)
    t.parent = parent
    t.matrix_basis = Matrix.Translation((at[0], at[1], at[2] + (-0.0002 if down else 0.0002))) @ (Matrix.Rotation(math.pi, 4, "Y") if down else Matrix()) @ Matrix.Rotation(turn, 4, "Z")
    return t


def wire(parent, pts, r, key, flat=1.0):
    cu = bpy.data.curves.new("kabel", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", r, 5, True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    z0 = pts[0][2]
    for p, (x, y, z) in zip(sp.points, pts):
        p.co = (x, y, (z - z0) / flat, 1)
    sp.use_endpoint_u, sp.order_u, sp.resolution_u = True, 3, 16
    cu.materials.append(B.MATS[key])
    o = bpy.data.objects.new("kabel", cu)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    o.location, o.scale = (0, 0, z0), (1, 1, flat)
    return o


def plate(name, outline, holes, z0, z1, key, parent):
    """Pelat dari garis tepi 2D dengan lubang bulat (x, y, r)."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.fill_mode = "2D", "BOTH"
    cu.extrude, cu.bevel_depth = abs(z1 - z0) / 2 - 0.00012, 0.00012
    rings = [outline] + [[(x + r * math.cos(-math.tau * i / 40), y + r * math.sin(-math.tau * i / 40)) for i in range(40)] for x, y, r in holes]
    for ring in rings:
        sp = cu.splines.new("POLY")
        sp.points.add(len(ring) - 1)
        for p, (x, y) in zip(sp.points, ring):
            p.co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    cu.materials.append(B.MATS[key])
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    o.location = (0, 0, (z0 + z1) / 2)
    return o


def mainboard(root, under):
    rnd = random.Random(11)
    p = part("mainboard", "pcb", "trace", "silk", "ic", "ic_mark", "tin", "mlcc", "choke", "conn", "slot", "gold", "pkg", "die")
    s = under  # permukaan komponen; makin ke -Z makin menonjol

    def on(w, d, h, x, y, key, base=0.0, bevel=0.0):
        p.box((w, d, h), (x, y, s - base - h / 2), key, bevel=bevel, seg=1)

    used = []

    def free(x, y, w, d, pad=0.0008):
        if any(abs(x - a) < (w + c) / 2 + pad and abs(y - b) < (d + e) / 2 + pad for a, b, c, e in used):
            return False
        used.append((x, y, w, d))
        return True

    def ic(x, y, w, d, h=0.0011, pins=True):
        used.append((x, y, w + 0.002, d + 0.002))
        on(w, d, h, x, y, "ic", 0.0001, 0.0002)
        on(w * 0.55, 0.0004, 0.00004, x, y + d * 0.14, "ic_mark", h + 0.0001)
        on(w * 0.36, 0.0004, 0.00004, x, y - d * 0.06, "ic_mark", h + 0.0001)
        if pins:
            n = max(3, int(d / 0.0011))
            for i in range(n):
                yy = y - d / 2 + d * (i + 0.5) / n
                for sx in (-1, 1):
                    on(0.0011, 0.0004, 0.0003, x + sx * (w / 2 + 0.0004), yy, "tin")

    # prosesor dan grafis: paket hijau, keping mengilap, kapasitor kecil di sekelilingnya
    for x, w, dies in ((-0.032, 0.030, ((0, 0, 0.0135, 0.0095),)), (0.036, 0.032, ((0, 0, 0.0145, 0.0145),))):
        y = 0.070
        used.append((x, y, w + 0.004, w + 0.004))
        on(w, w, 0.0010, x, y, "pkg", 0.0002, 0.0002)
        for dx, dy, a, b in dies:
            on(a, b, 0.0007, x + dx, y + dy, "die", 0.0012, 0.0001)
        for i in range(10):
            t = (i - 4.5) * w / 11
            for q, r in ((t, w * 0.42), (t, -w * 0.42), (w * 0.42, t), (-w * 0.42, t)):
                if rnd.random() < 0.8:
                    on(0.0011, 0.0006, 0.0004, x + q, y + r, "mlcc", 0.0012)
        for sx in (-1, 1):  # lubang sekrup pendingin
            for sy in (-1, 1):
                p.cyl(0.0021, 0.0003, (x + sx * (w / 2 + 0.0032), y + sy * (w / 2 + 0.0008), s - 0.00015), "gold", seg=20)
                used.append((x + sx * (w / 2 + 0.0032), y + sy * (w / 2 + 0.0008), 0.0044, 0.0044))
    for x, y in ((0.0125, 0.079), (0.0125, 0.064), (0.0595, 0.079), (0.0595, 0.064)):  # memori grafis
        ic(x, y, 0.0085, 0.0115, 0.0010, False)
    for i in range(6):  # induktor dan transistor catu daya
        x = -0.056 + i * 0.0088
        if free(x, 0.0945, 0.0068, 0.0062):
            on(0.0068, 0.0062, 0.0026, x, 0.0945, "choke", 0, 0.0005)
            on(0.0036, 0.0005, 0.00004, x, 0.0945, "ic_mark", 0.0026)
    for i in range(5):
        x = 0.016 + i * 0.0088
        if free(x, 0.0945, 0.0068, 0.0062):
            on(0.0068, 0.0062, 0.0026, x, 0.0945, "choke", 0, 0.0005)
            on(0.0036, 0.0005, 0.00004, x, 0.0945, "ic_mark", 0.0026)
    ic(-0.0045, 0.046, 0.011, 0.011)  # pengendali
    ic(-0.060, 0.047, 0.0075, 0.0055)
    ic(0.058, 0.046, 0.0065, 0.0050)
    for x in (-0.0385, 0.0385):  # slot RAM dengan penjepit logam
        used.append((x, 0.019, 0.074, 0.034))
        on(0.0715, 0.0048, 0.0034, x, 0.0345, "slot", 0, 0.0004)
        for i in range(34):
            on(0.0009, 0.0006, 0.0003, x - 0.0335 + i * 0.00203, 0.0375, "gold")
        for sx in (-1, 1):
            on(0.0012, 0.024, 0.0022, x + sx * 0.0362, 0.020, "tin", 0, 0.0002)
    used.append((0.106, 0.021, 0.046, 0.026))
    on(0.0052, 0.023, 0.0030, 0.0815, 0.021, "slot", 0, 0.0004)  # slot SSD M.2
    p.cyl(0.0024, 0.0026, (0.1275, 0.021, s - 0.0013), "gold", seg=20)
    used.append((-0.106, 0.021, 0.034, 0.026))
    on(0.0048, 0.021, 0.0028, -0.0885, 0.021, "slot", 0, 0.0004)  # slot Wi-Fi
    for sx, specs in ((-1, ((0.029, "usb"), (0.012, "usb"))), (1, ())):  # rumah port logam di tepi
        for y, _ in specs:
            used.append((sx * 0.131, y, 0.014, 0.015))
            on(0.012, 0.0135, 0.0052, sx * 0.1310, y, "tin", 0, 0.0005)
            on(0.0004, 0.0115, 0.0034, sx * 0.1372, y, "slot", 0.0009)
    for x, y, w in ((0.0, 0.0985, 0.012), (-0.066, 0.0600, 0.0045), (0.069, 0.056, 0.0045)):  # konektor pita
        if free(x, y, w, 0.0036):
            on(w, 0.0036, 0.0016, x, y, "conn", 0, 0.0003)
            on(w * 0.9, 0.0009, 0.0005, x, y - 0.0016, "slot", 0.0014)
    for x, y in ((-0.066, 0.097), (0.066, 0.097), (-0.131, 0.0045), (0.131, 0.0045), (0.0, 0.0405)):  # dudukan sekrup
        used.append((x, y, 0.006, 0.006))
        p.cyl(0.0026, 0.0002, (x, y, s - 0.0001), "gold", seg=24)
        p.cyl(0.0015, 0.0006, (x, y, s - 0.0003), "tin", seg=20)
    for _ in range(26):  # cip kecil acak
        x, y, w, d = rnd.uniform(-0.066, 0.066), rnd.uniform(0.041, 0.097), rnd.uniform(0.0022, 0.0045), rnd.uniform(0.0018, 0.0038)
        if free(x, y, w, d):
            on(w, d, 0.0008, x, y, "ic", 0, 0.0001)
    for _ in range(420):  # kapasitor dan resistor berjajar
        n = rnd.choice((2, 3, 4, 5))
        up = rnd.random() < 0.5
        x, y = rnd.uniform(-0.067, 0.067), rnd.uniform(0.040, 0.099)
        w, d = (0.0013, 0.0016 * n) if up else (0.0016 * n, 0.0013)
        if not free(x, y, w, d, 0.0004):
            continue
        key = rnd.choice(("mlcc", "mlcc", "ic"))
        for i in range(n):
            t = (i - (n - 1) / 2) * 0.0016
            a, b = (x, y + t) if up else (x + t, y)
            q, r = (0.0012, 0.0007) if up else (0.0007, 0.0012)
            on(q, r, 0.00055, a, b, key)
            for e in (-1, 1):
                on(*((0.0003, 0.00072) if up else (0.00072, 0.0003)), 0.0006, a + (e * 0.0006 if up else 0), b + (0 if up else e * 0.0006), "tin")
    for _ in range(150):  # jalur tembaga di bawah lapisan hijau
        x, y = rnd.uniform(-0.064, 0.064), rnd.uniform(0.042, 0.098)
        n, step, ln = rnd.choice((3, 4, 6)), 0.0007, rnd.uniform(0.005, 0.016)
        up = rnd.random() < 0.5
        for i in range(n):
            a, b = (x + i * step, y) if up else (x, y + i * step)
            if abs(a) + (0 if up else ln / 2) > 0.068 or not 0.040 < b < 0.1:
                continue
            on(*((0.00022, ln) if up else (ln, 0.00022)), 0.00003, a, min(b, 0.1 - ln / 2) if up else b, "trace")
    board = p.finish(root)
    out = [(-0.135, 0.002), (0.135, 0.002), (0.135, 0.0345), (0.074, 0.0345), (0.071, 0.0375), (0.071, 0.101), (-0.071, 0.101), (-0.071, 0.0375), (-0.074, 0.0345), (-0.135, 0.0345)]
    plate("papan", out, [], under + 0.0012, under, "pcb", board)
    text(board, "SPECO", 0.0052, (0.0, 0.0535, s - 0.00006), "silk")
    for name in ("cpu_die", "gpu_die"):  # tetap ada untuk letak garis penunjuk
        e = part(name, "die")
        e.box((0.0100, 0.0070, 0.0002), (-0.032 if name == "cpu_die" else 0.036, 0.070, s - 0.0020), "die")
        e.finish(root)


def cooling(root, under):
    p = part("cooling", "copper", "tin", "shell", "fin", "slot", "gold")
    z = under - 0.0026
    for x, w in ((-0.032, 0.030), (0.036, 0.032)):  # pelat tembaga, braket baja, sekrup berpegas
        p.box((w, w * 0.92, 0.0016), (x, 0.070, z), "copper", bevel=0.0006, seg=2)
        for sy in (-1, 1):
            p.box((w + 0.011, 0.0042, 0.0008), (x, 0.070 + sy * (w / 2 + 0.0008), z - 0.0007), "tin", bevel=0.0003, seg=1)
            for sx in (-1, 1):
                at = (x + sx * (w / 2 + 0.0032), 0.070 + sy * (w / 2 + 0.0008))
                p.cyl(0.0023, 0.0022, (*at, z - 0.0018), "gold", seg=20, bevel=0.0002)
                p.box((0.0030, 0.0005, 0.0003), (*at, z - 0.0029), "slot")
    h = 0.0066
    for sx in (-1, 1):
        cx, cy = sx * FAN[0], FAN[1]
        for i in range(60):  # dinding rumah kipas, terbuka ke sirip di belakang
            a = math.tau * i / 60
            if math.pi * 0.28 < a < math.pi * 0.72:
                continue
            p.box((0.0010, 0.0034, h), (cx + math.cos(a) * 0.0300, cy + math.sin(a) * 0.0300, under - h / 2), "shell", rot=Matrix.Rotation(a, 3, "Z"))
        for i in range(27):  # sirip pembuang panas
            p.box((0.00055, 0.0105, 0.0060), (cx + (i - 13) * 0.0020, cy + 0.0355, under - 0.0033), "fin")
        for dz in (0.0002, 0.0064):
            p.box((0.054, 0.0105, 0.0004), (cx, cy + 0.0355, under - dz), "fin")
        for a in (-2.5, -0.65):  # telinga sekrup
            q = (cx + math.cos(a) * 0.0335, cy + math.sin(a) * 0.0335)
            p.cyl(0.0036, 0.0010, (*q, under - 0.0012), "shell", seg=24)
            p.cyl(0.0017, 0.0010, (*q, under - 0.0019), "tin", seg=18)
    cool = p.finish(root)
    ring = lambda r, x, y: [(x + r * math.cos(math.tau * i / 64), y + r * math.sin(math.tau * i / 64)) for i in range(64)]  # noqa: E731
    for sx in (-1, 1):
        cx, cy = sx * FAN[0], FAN[1]
        plate("alas_kipas", ring(0.0304, cx, cy), [], under, under - 0.0006, "shell", cool)
        plate("tutup_kipas", ring(0.0308, cx, cy), [(cx, cy, 0.0225)], under - h, under - h - 0.0006, "shell", cool)
        # tiga pipa panas pipih: dari pelat, menyamping, lalu membelok ke sirip
        for k, dy in enumerate((-0.0072, 0.0004, 0.0080)):
            y0, y1 = 0.070 + dy, cy + 0.0322 + k * 0.0034
            x0 = -0.032 if sx < 0 else 0.036
            wire(cool, [(x0 - sx * 0.052, y0, z - 0.0022), (x0, y0, z - 0.0022), (sx * 0.060, y0, z - 0.0022), (sx * 0.0705, y0 + 0.004, z - 0.0022),
                        (sx * 0.0745, (y0 + y1) / 2 + 0.004, z - 0.0026), (sx * 0.079, y1, z - 0.0046), (sx * 0.092, y1, z - 0.0050), (sx * 0.130, y1, z - 0.0050)], 0.0031, "copper", 0.42)
        for k, key in enumerate(("wire_k", "wire_r", "wire_y")):  # kabel kipas
            wire(cool, [(sx * 0.090, 0.0415 + k * 0.001, under - 0.002), (sx * 0.080, 0.037 + k * 0.001, under - 0.0015), (sx * 0.070, 0.044 + k * 0.001, under - 0.0015), (sx * 0.064, 0.050 + k * 0.001, under - 0.001)], 0.00048, key)
    for name, sx in (("fan_L_blades", -1), ("fan_R_blades", 1)):
        b = part(name, "blade", "tin", "paper")
        b.cyl(0.0092, 0.0056, (0, 0, 0), "blade", seg=40, bevel=0.0006)
        b.cyl(0.0062, 0.0002, (0, 0, -0.0029), "tin", seg=36)
        for i in range(BLADES):
            a = math.tau * i / BLADES
            for j in range(4):  # bilah melengkung dari empat ruas
                r, t = 0.0108 + j * 0.0044, a + j * 0.085
                rot = Matrix.Rotation(t + 0.42, 3, "Z")
                b.box((0.0050, 0.00055, 0.0050), (math.cos(t) * r, math.sin(t) * r, 0), "blade", rot=rot)
        b.finish(root, location=(sx * FAN[0], FAN[1], under - 0.0035))


def modules(root, under):
    for name, x in (("ram_0", -0.0385), ("ram_1", 0.0385)):
        r = part(name, "pcb", "ic", "ic_mark", "gold", "paper", "mlcc", "tin")
        r.box((0.0676, 0.030, 0.0011), (0, 0, 0), "pcb", bevel=0.0003, seg=1)
        for i in range(4):
            for y in (0.0068, -0.0052):
                q = -0.0245 + i * 0.0163
                r.box((0.0115, 0.0088, 0.0010), (q, -y, -0.00105), "ic", bevel=0.0002, seg=1)
                r.box((0.0060, 0.0004, 0.00004), (q, -y + 0.001, -0.00157), "ic_mark")
        for i in range(62):  # kaki emas dengan takik
            if i in (24, 25):
                continue
            r.box((0.00066, 0.0026, 0.0001), (-0.0322 + i * 0.001056, 0.0134, -0.0006), "gold")
        for i in range(24):
            r.box((0.0009, 0.0005, 0.0004), (-0.029 + i * 0.0025, 0.0112, -0.0007), "mlcc")
        r.box((0.030, 0.0125, 0.00012), (0.0, -0.0010, -0.00165), "paper")
        o = r.finish(root, location=(x, 0.0180, under - 0.0032))
        text(o, "RAM", 0.0078, (0.0, -0.0010, -0.00175))
    s = part("ssd", "pcb", "ic", "ic_mark", "gold", "paper", "mlcc", "orange")
    s.box((0.0420, 0.0220, 0.0011), (0, 0, 0), "pcb", bevel=0.0003, seg=1)
    s.box((0.0090, 0.0090, 0.0010), (-0.0120, 0.0040, -0.00105), "ic", bevel=0.0002, seg=1)
    s.box((0.0130, 0.0170, 0.0012), (0.0100, 0, -0.00115), "ic", bevel=0.0002, seg=1)
    for i in range(18):
        s.box((0.0024, 0.0007, 0.0001), (-0.0198, -0.0090 + i * 0.00106, -0.0006), "gold")
    for i in range(9):
        s.box((0.0005, 0.0010, 0.0004), (-0.0160 + i * 0.0014, -0.0070, -0.0007), "mlcc")
    s.box((0.0330, 0.0135, 0.00012), (0.0035, 0.0010, -0.00182), "paper")
    s.box((0.0330, 0.0018, 0.00006), (0.0035, 0.0068, -0.00190), "orange")
    o = s.finish(root, location=(0.1045, 0.0210, under - 0.0030))
    text(o, "SSD", 0.0082, (0.0035, 0.0002, -0.00192))
    w = part("wifi", "pcb", "tin", "gold", "paper", "slot")
    w.box((0.0300, 0.0220, 0.0010), (0, 0, 0), "pcb", bevel=0.0003, seg=1)
    w.box((0.0210, 0.0180, 0.0016), (-0.0020, 0, -0.0013), "tin", bevel=0.0004, seg=2)
    for i in range(16):
        w.box((0.0022, 0.0007, 0.0001), (0.0138, -0.0082 + i * 0.0011, -0.00055), "gold")
    for y in (-0.0055, 0.0055):
        w.cyl(0.0014, 0.0008, (-0.0136, y, -0.0009), "gold", seg=18)
    w.box((0.0165, 0.0085, 0.0001), (-0.0020, 0, -0.00214), "paper")
    o = w.finish(root, location=(-0.1045, 0.0210, under - 0.0030))
    text(o, "Wi-Fi", 0.0058, (-0.0020, 0, -0.00222))


def lower(root):
    """Baterai, speaker, dan rangka dalam tutup bawah: dilihat dari atas (+Z)."""
    z = B.COVER_T + 0.0075
    b = part("battery", "cell", "wrap", "paper", "orange", "slot", "tin", "conn")
    b.box((0.2360, 0.0760, 0.0040), (0, 0, -0.0014), "wrap", bevel=0.0012, seg=3)
    for i in range(3):  # tiga sel
        x = (i - 1) * 0.0775
        b.box((0.0745, 0.0660, 0.0062), (x, -0.0025, 0), "cell", bevel=0.0018, seg=4)
        b.box((0.0745, 0.0030, 0.0002), (x, 0.0265, 0.0032), "slot")
    b.box((0.2300, 0.0065, 0.0050), (0, 0.0340, 0), "wrap", bevel=0.0008, seg=2)
    b.box((0.0950, 0.0350, 0.00015), (-0.0560, -0.0050, 0.00320), "paper")
    b.box((0.0950, 0.0036, 0.00006), (-0.0560, 0.0107, 0.00330), "orange")
    for i in range(5):  # baris keterangan (garis, bukan data karangan)
        b.box((0.034 - (i % 2) * 0.009, 0.0007, 0.00004), (-0.0320 - (i % 2) * 0.0045, 0.0040 - i * 0.0042, 0.00330), "slot")
    b.box((0.0170, 0.0060, 0.0030), (0.0200, 0.0400, 0.0010), "conn", bevel=0.0004, seg=1)
    for x in (-0.114, -0.038, 0.038, 0.114):
        b.cyl(0.0024, 0.0008, (x, 0.0345, 0.0029), "tin", seg=20)
    o = b.finish(root, location=(0, -0.0560, z))
    text(o, "BATERAI", 0.0086, (-0.0790, -0.0045, 0.00330), "ink", down=False)
    for k, key in enumerate(("wire_k", "wire_r", "wire_k", "wire_r", "wire_y")):
        q = 0.0150 + k * 0.0024
        wire(o, [(q, 0.0370, 0.0022), (q, 0.0430, 0.0040), (q + 0.004, 0.0500, 0.0020), (q + 0.006, 0.0580, 0.0010)], 0.0007, key)
    for name, sx in (("speaker_L", -1), ("speaker_R", 1)):
        s = part(name, "shell", "slot", "tin", "orange")
        s.box((0.0240, 0.0560, 0.0060), (0, 0, 0), "shell", bevel=0.0016, seg=3)
        s.box((0.0165, 0.0300, 0.0006), (0, -0.0060, 0.0030), "slot", bevel=0.0010, seg=2)
        for i in range(7):
            s.box((0.0145, 0.0011, 0.0006), (0, -0.0170 + i * 0.0037, 0.0034), "tin", bevel=0.0002, seg=1)
        for y in (-0.0245, 0.0225):
            s.cyl(0.0022, 0.0006, (0, y, 0.0032), "tin", seg=20)
        o = s.finish(root, location=(sx * 0.1355, -0.0560, z - 0.0004))
        for k, key in enumerate(("wire_k", "wire_r")):
            wire(o, [(-sx * (0.002 + k * 0.0014), 0.0270, 0.001), (-sx * (0.002 + k * 0.0014), 0.0420, 0.000), (-sx * 0.010, 0.0560 + k * 0.0014, -0.001), (-sx * 0.0300, 0.0580 + k * 0.0014, -0.001)], 0.0006, key)
    # rangka dalam tutup bawah: rusuk, tiang sekrup, dan kisi udara di bawah kipas
    r = part("rangka", "ribs", "tin", "slot", "gold", "tray")
    t = B.COVER_T
    for y in (0.1035, -0.1060):
        r.box((0.3000, 0.0018, 0.0036), (0, y, t + 0.0018), "ribs", bevel=0.0004, seg=1)
    for x in (-0.1545, 0.1545):
        r.box((0.0018, 0.2060, 0.0036), (x, 0, t + 0.0018), "ribs", bevel=0.0004, seg=1)
    for x, y, w, d in ((0, 0.0030, 0.300, 0.0012), (-0.066, 0.054, 0.0012, 0.098), (0.066, 0.054, 0.0012, 0.098), (0, 0.054, 0.130, 0.0012)):
        r.box((w, d, 0.0022), (x, y, t + 0.0011), "ribs", bevel=0.0003, seg=1)
    for x in (-0.1470, -0.050, 0.050, 0.1470):
        for y in (-0.1000, 0.0980):
            r.cyl(0.0034, 0.0046, (x, y, t + 0.0023), "ribs", seg=24)
            r.cyl(0.0018, 0.0003, (x, y, t + 0.0047), "gold", seg=18)
    for sx in (-1, 1):
        for i in range(17):
            for y in (0.040, 0.066):
                r.box((0.0022, 0.0200, 0.0003), (sx * FAN[0] + (i - 8) * 0.0040, y, t + 0.0002), "slot", bevel=0.0006, seg=2)
    r.box((B.W - 0.006, B.D - 0.006, 0.0002), (0, 0, t + 0.00005), "tray")  # sisi dalam tutup: lebih kusam dari sisi luar
    r.finish(root)


def build():
    materials()
    for n in OLD:
        bpy.data.objects.remove(bpy.data.objects[n])
    root = bpy.data.objects["internals"]
    under = B.BASE_H - 0.003 - 0.0012
    mainboard(root, under)
    cooling(root, under)
    modules(root, under)
    lower(root)
    bpy.context.view_layer.update()
