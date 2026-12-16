"""Sesi Blender live untuk dipantau Fahren.

Jalankan (GUI, bukan -b):
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --factory-startup --python scripts/blender/live.py

Membangun adegan dari build_speco_laptop.py dalam mode --live, mengalihkan viewport ke kamera + tampilan rendered,
lalu tiap detik memeriksa apakah build_speco_laptop.py atau out/live-view.txt berubah. Kalau berubah, adegan
dibangun ulang otomatis. live-view.txt berisi satu baris "frame:perangkat", misalnya "hero3:desktop".
"""

import runpy
import sys
import traceback
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
BUILD = HERE / "build_speco_laptop.py"
VIEW_FILE = HERE / "out" / "live-view.txt"
LOG = HERE / "out" / "live-status.txt"
state = {"stamp": None, "shown": False}


def log(msg):
    with LOG.open("a", encoding="utf-8") as f:
        f.write(msg + "\n")
    print(msg, flush=True)


def stamp():
    v = VIEW_FILE.stat().st_mtime if VIEW_FILE.exists() else 0
    return (BUILD.stat().st_mtime, v)


def show_camera_rendered():
    shown = False
    for window in bpy.context.window_manager.windows:
        for area in window.screen.areas:
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            space.shading.type = "RENDERED"
            space.overlay.show_overlays = False
            region = space.region_3d
            region.view_perspective = "CAMERA"
            space.lock_camera = False
            area.tag_redraw()
            shown = True
    return shown


def rebuild():
    view = VIEW_FILE.read_text().strip() if VIEW_FILE.exists() else "hero3:desktop"
    sys.argv = [str(BUILD), "--", "--live", "--view", view, "--no-export"]
    try:
        runpy.run_path(str(BUILD), run_name="__main__")
        state["shown"] = False
        log(f"OK dibangun ulang {view}")
    except Exception:
        log("GAGAL\n" + traceback.format_exc())


def tick():
    s = stamp()
    if s != state["stamp"]:
        state["stamp"] = s
        rebuild()
    if not state["shown"]:
        try:
            state["shown"] = show_camera_rendered()
        except Exception:
            log("GAGAL viewport\n" + traceback.format_exc())
    return 1.0


VIEW_FILE.parent.mkdir(parents=True, exist_ok=True)
LOG.write_text("", encoding="utf-8")
bpy.context.preferences.view.show_splash = False
bpy.app.timers.register(tick, first_interval=0.5, persistent=True)
