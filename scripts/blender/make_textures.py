"""Tekstur untuk laptop uji SPECO (M1A, docs/redesign/PRODUCTION_BLUEPRINT.md §3).

Jalankan dari root repo:  python scripts/blender/make_textures.py
Menghasilkan scripts/blender/textures/screen-budget.png (UI wizard di layar laptop, 16:10).
Font Geist diambil dari salinan yang dibawa paket `next` (OFL), jadi tidak perlu unduhan.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "scripts" / "blender" / "textures"
FONT_DIR = ROOT / "node_modules" / "next" / "dist" / "esm" / "next-devtools" / "server" / "font"

ALU = (246, 246, 247)
DEEP = (223, 224, 227)
INK = (18, 19, 20)
SOFT = (83, 86, 91)
POINTER = (255, 79, 0)


def geist(size: int, weight: int = 400) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(FONT_DIR / "geist-latin.woff2"), size)
    f.set_variation_by_axes([weight])
    return f


def mono(size: int, weight: int = 500) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(FONT_DIR / "geist-mono-latin.woff2"), size)
    try:
        f.set_variation_by_axes([weight])
    except OSError:
        pass
    return f


def screen_budget(w: int = 2560, h: int = 1600) -> Image.Image:
    img = Image.new("RGB", (w, h), ALU)
    d = ImageDraw.Draw(img)
    s = w / 1280  # desain dibuat di 1280×800 lalu diskalakan

    def S(v: float) -> int:
        return round(v * s)

    # bilah atas
    d.text((S(48), S(36)), "SPECO", font=geist(S(20), 700), fill=INK)
    d.text((S(1232), S(38)), "Langkah 1 dari 5", font=geist(S(15), 500), fill=SOFT, anchor="ra")
    # progres langkah
    for i in range(5):
        x0 = S(48 + i * 240)
        d.rounded_rectangle((x0, S(84), x0 + S(228), S(88)), radius=S(2), fill=INK if i == 0 else DEEP)

    # pertanyaan
    d.text((S(48), S(170)), "Budget kamu berapa?", font=geist(S(64), 700), fill=INK)
    d.text((S(52), S(262)), "Geser atau ketik. Bisa diubah lagi nanti.", font=geist(S(22), 400), fill=SOFT)

    # nilai
    d.text((S(48), S(352)), "Rp12.000.000", font=mono(S(56), 500), fill=INK)

    # slider
    y = S(500)
    x0, x1 = S(56), S(1224)
    d.rounded_rectangle((x0, y - S(4), x1, y + S(4)), radius=S(4), fill=DEEP)
    tx = x0 + (x1 - x0) * (12 - 3) / 27
    d.rounded_rectangle((x0, y - S(4), tx, y + S(4)), radius=S(4), fill=INK)
    for i in range(55):
        xx = x0 + (x1 - x0) * i / 54
        d.line((xx, y + S(18), xx, y + S(18) + (S(10) if i % 10 == 0 else S(5))), fill=SOFT, width=max(1, S(1)))
    for i, label in enumerate(["3 jt", "8 jt", "13 jt", "18 jt", "23 jt", "28 jt"]):
        xx = x0 + (x1 - x0) * (i * 5) / 27
        d.text((xx, y + S(40)), label, font=mono(S(15), 400), fill=SOFT, anchor="ma")
    d.ellipse((tx - S(18), y - S(18), tx + S(18), y + S(18)), fill=(255, 255, 255), outline=POINTER, width=S(5))

    # pil preset
    px = S(48)
    for i, label in enumerate(["< Rp6 jt", "Rp6–8 jt", "Rp8–10 jt", "Rp10–15 jt", "Rp15 jt+"]):
        f = geist(S(18), 500)
        tw = d.textlength(label, font=f)
        sel = i == 3
        d.rounded_rectangle((px, S(610), px + tw + S(40), S(656)), radius=S(23), fill=INK if sel else (255, 255, 255))
        d.text((px + S(20), S(633)), label, font=f, fill=(255, 255, 255) if sel else INK, anchor="lm")
        px += tw + S(52)

    # tombol
    d.rounded_rectangle((S(1052), S(700), S(1232), S(752)), radius=S(26), fill=INK)
    d.text((S(1142), S(726)), "Lanjut", font=geist(S(20), 600), fill=(255, 255, 255), anchor="mm")
    return img


def screen_ram(w: int = 2560, h: int = 1600) -> Image.Image:
    """Adegan 2: RAM dijelaskan lewat aplikasi harian, bukan lewat komponen. Angka contoh."""
    img = Image.new("RGB", (w, h), ALU)
    d = ImageDraw.Draw(img)
    s = w / 1280

    def S(v: float) -> int:
        return round(v * s)

    d.text((S(48), S(36)), "SPECO", font=geist(S(20), 700), fill=INK)
    d.text((S(1232), S(38)), "Contoh hari Mahasiswa", font=geist(S(15), 500), fill=SOFT, anchor="ra")
    d.text((S(48), S(110)), "Yang jalan bersamaan", font=geist(S(52), 700), fill=INK)
    d.text((S(52), S(186)), "RAM 16 GB, terpakai 10,6 GB. Sisa cukup untuk tab tambahan.", font=geist(S(22), 400), fill=SOFT)
    apps = [("Chrome · 30 tab", 4.6), ("Sistem", 3.2), ("Zoom", 1.8), ("Word", 0.6), ("Spotify", 0.4)]
    x0, x1 = S(48), S(1232)
    y = S(268)
    total = 16.0
    # bilah bertumpuk
    d.rounded_rectangle((x0, y, x1, y + S(40)), radius=S(8), fill=DEEP)
    cx = x0
    shades = [INK, (64, 66, 70), (110, 113, 118), (150, 153, 158), (180, 183, 187)]
    for (name, gb), col in zip(apps, shades):
        wv = (x1 - x0) * gb / total
        d.rectangle((cx, y, cx + wv - S(3), y + S(40)), fill=col)
        cx += wv
    used_x = cx
    d.line((used_x, y - S(14), used_x, y + S(54)), fill=POINTER, width=S(4))
    d.text((used_x + S(10), y - S(20)), "10,6 GB", font=mono(S(18), 500), fill=INK)
    d.text((x1, y + S(56)), "16 GB", font=mono(S(18), 500), fill=SOFT, anchor="ra")
    # daftar
    ly = S(380)
    for (name, gb), col in zip(apps, shades):
        d.rounded_rectangle((x0, ly + S(8), x0 + S(22), ly + S(30)), radius=S(4), fill=col)
        d.text((x0 + S(40), ly + S(19)), name, font=geist(S(26), 500), fill=INK, anchor="lm")
        d.text((S(720), ly + S(19)), f"{gb:.1f} GB".replace(".", ","), font=mono(S(24), 500), fill=INK, anchor="rm")
        d.line((x0, ly + S(54), S(720), ly + S(54)), fill=DEEP, width=S(2))
        ly += S(70)
    # panel kanan
    d.rounded_rectangle((S(800), S(380), S(1232), S(720)), radius=S(16), fill=(255, 255, 255))
    d.text((S(832), S(412)), "Kebutuhan minimum harimu", font=geist(S(20), 500), fill=SOFT)
    d.text((S(832), S(448)), "16 GB", font=mono(S(64), 500), fill=INK)
    d.text((S(832), S(548)), "8 GB akan penuh saat Zoom", font=geist(S(20), 400), fill=SOFT)
    d.text((S(832), S(578)), "dan 30 tab berjalan bersama.", font=geist(S(20), 400), fill=SOFT)
    d.rounded_rectangle((S(832), S(640), S(1000), S(688)), radius=S(24), fill=INK)
    d.text((S(916), S(664)), "Cocok", font=geist(S(20), 600), fill=(255, 255, 255), anchor="mm")
    return img


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    screen_budget().save(OUT / "screen-budget.png", optimize=True)
    screen_ram().save(OUT / "screen-ram.png", optimize=True)
    print("ok", OUT / "screen-budget.png")
