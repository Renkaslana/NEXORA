import { DIAL_Y } from "../scene/dial-constants"
import type { Timeline } from "./tracks"

/**
 * Keyframe desktop (BLUEPRINT_V3 §3). Section 01–02 disetel di irisan vertikal; section 03–06 masih kamera
 * sementara (mundur pelan) sampai adegannya dibangun.
 * Pedestal dua tingkat setinggi PEDESTAL_TOP, laptop melayang `hover` meter di atasnya.
 */
export const desktopTimeline: Timeline = {
  designAspect: 1440 / 900,
  camera: [
    { p: 0.0, position: [0.32, 0.27, 1.04], target: [-0.2, 0.23, 0], fov: 34, note: "Hero: laptop di kanan, teks di kiri" },
    { p: 0.1, position: [0.29, 0.28, 0.98], target: [-0.18, 0.23, 0], fov: 34, note: "Hero selesai, dolly kecil" },
    { p: 0.13, position: [0.12, 0.34, 0.92], target: [-0.04, 0.22, 0], fov: 28, note: "Mendekat ke layar" },
    { p: 0.18, position: [-0.1, 0.76, 1.6], target: [0.0, 0.26, 0], fov: 24, note: "Naik ke atas-depan, urai mulai" },
    { p: 0.3, position: [-0.1, 0.76, 1.6], target: [0.0, 0.26, 0], fov: 24, note: "Empat lapisan diam" },
    { p: 0.36, position: [0.0, 0.44, 1.3], target: [0.0, 0.16, 0], fov: 24, note: "Rakit kembali" },
    { p: 0.42, position: [0.3, 0.62, 3.0], target: [0.0, 0.26, 0], fov: 24, note: "Mundur, pedestal membelah" },
    { p: 0.45, position: [0.0, 0.6, 2.9], target: [0.0, 0.25, 0], fov: 24, note: "Rekomendasi: tiga pedestal" },
    { p: 0.5, position: [-0.06, 0.6, 2.8], target: [0.0, 0.25, 0], fov: 24, note: "Truck pelan" },
    { p: 0.52, position: [-0.1, 0.62, 2.7], target: [-0.08, 0.25, 0], fov: 24, note: "Mulai merapat" },
    { p: 0.56, position: [-0.02, 0.95, 2.6], target: [0.0, 0.27, 0.05], fov: 24, note: "Naik 14°" },
    { p: 0.61, position: [0.02, 1.95, 2.3], target: [0.05, 0.3, 0.1], fov: 24, note: "Bandingkan: 40° dari atas" },
    { p: 0.66, position: [0.0, 1.95, 2.25], target: [0.04, 0.3, 0.1], fov: 24, note: "Bandingkan diam" },
    { p: 0.72, position: [0.12, 0.7, 2.7], target: [0.0, 0.26, 0], fov: 24, note: "Turun, pedestal kembali satu" },
    { p: 0.76, position: [0.0, 0.58, 2.95], target: [0.0, DIAL_Y, 0], fov: 24, note: "Instrumen berdiri" },
    { p: 0.86, position: [0.0, 0.58, 2.9], target: [0.0, DIAL_Y, 0], fov: 24, note: "Anggaran diam" },
    { p: 0.91, position: [0.0, 0.5, 1.9], target: [0.0, 0.24, 0], fov: 24, note: "Turun ke laptop, pedestal naik" },
    { p: 0.95, position: [0.42, 0.48, 1.78], target: [-0.08, 0.22, 0], fov: 24, note: "Orbit pelan 20°" },
    { p: 1.0, position: [0.78, 0.56, 2.25], target: [-0.2, 0.2, 0], fov: 24, note: "Final: mundur, laptop di kanan" },
  ],
  yaw: [
    [0, -22],
    [0.1, -22],
    [0.16, 0],
    [0.86, 0],
    [0.94, -22],
    [1, -22],
  ],
  // Section 05: laptop menutup dan turun ke pedestal supaya instrumen jadi pusat; dibuka lagi di section 06.
  lidAngle: [
    [0, 108],
    [0.68, 108],
    [0.74, 0],
    [0.86, 0],
    [0.94, 108],
    [1, 108],
  ],
  rise: [
    [0, 0],
    [0.87, 0],
    [0.93, 1],
    [1, 1],
  ],
  dial: [
    [0, 0],
    [0.7, 0],
    [0.76, 1],
    [0.86, 1],
    [0.91, 0],
    [1, 0],
  ],
  screenMix: [
    [0, 0],
    [0.2, 0],
    [0.23, 1],
    [0.34, 1],
    [0.37, 0],
    [1, 0],
  ],
  hover: [
    [0, 0.06],
    [0.1, 0.06],
    [0.16, 0.08],
    [0.36, 0.06],
    [0.68, 0.06],
    [0.74, 0.004],
    [0.86, 0.004],
    [0.94, 0.06],
    [1, 0.06],
  ],
  split: [
    [0, 0],
    [0.37, 0],
    [0.45, 1],
    [0.66, 1],
    [0.72, 0],
    [1, 0],
  ],
  // Tetap 1 sampai pedestal samping kembali masuk (split → 0), supaya pedestal kanan tidak terbang balik.
  compare: [
    [0, 0],
    [0.52, 0],
    [0.58, 1],
    [0.74, 1],
    [0.745, 0],
    [1, 0],
  ],
  explode: [
    [0, 0],
    [0.16, 0],
    [0.24, 1],
    [0.3, 1],
    [0.36, 0],
    [1, 0],
  ],
}
