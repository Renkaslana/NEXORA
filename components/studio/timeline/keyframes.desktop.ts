import { DIAL_Y, DIAL_Z } from "../scene/dial-constants"
import type { Timeline } from "./tracks"

/**
 * Keyframe desktop (BLUEPRINT_V3 §3), ditata ulang 26 Des 2026 supaya kecepatan layar merata.
 * Pedestal dua tingkat setinggi PEDESTAL_TOP, laptop melayang `hover` meter di atasnya.
 */
export const desktopTimeline: Timeline = {
  designAspect: 1440 / 900,
  // Sedikit kunci, jarak p panjang: kamera bergerak satu busur per transisi, tanpa mendekat lalu mundur lagi.
  camera: [
    { p: 0.0, position: [0.32, 0.27, 1.04], target: [-0.2, 0.23, 0], fov: 34, note: "Hero: laptop di kanan, teks di kiri" },
    { p: 0.06, position: [0.31, 0.28, 1.05], target: [-0.19, 0.23, 0], fov: 33.6, note: "Hero selesai" },
    { p: 0.2, position: [-0.1, 0.76, 1.6], target: [0.0, 0.26, 0], fov: 24, note: "Busur ke depan-atas, urai mulai" },
    { p: 0.3, position: [-0.08, 0.75, 1.58], target: [0.0, 0.26, 0], fov: 24, note: "Empat lapisan, hanyut pelan" },
    { p: 0.44, position: [0.0, 0.58, 2.62], target: [0.0, 0.26, 0], fov: 24, note: "Mundur, pedestal samping masuk" },
    { p: 0.5, position: [-0.04, 0.58, 2.6], target: [0.0, 0.26, 0], fov: 24, note: "Rekomendasi: tiga pedestal" },
    { p: 0.61, position: [0.02, 1.95, 2.3], target: [0.05, 0.3, 0.1], fov: 24, note: "Bandingkan: 40° dari atas" },
    { p: 0.655, position: [0.01, 1.94, 2.28], target: [0.05, 0.3, 0.1], fov: 24, note: "Bandingkan, hanyut pelan" },
    { p: 0.76, position: [0.0, 0.5, 2.4], target: [0.0, DIAL_Y, DIAL_Z], fov: 24, note: "Instrumen berdiri" },
    { p: 0.86, position: [0.0, 0.5, 2.4], target: [0.0, DIAL_Y, DIAL_Z], fov: 24, note: "Anggaran diam" },
    { p: 1.0, position: [0.56, 0.5, 1.6], target: [-0.17, 0.25, 0], fov: 24, note: "Final: mendekat sambil mengorbit" },
  ],
  yaw: [
    [0, -22],
    [0.06, -22],
    [0.2, 0],
    [0.87, 0],
    [0.98, -22],
    [1, -22],
  ],
  // Section 05: laptop menutup dan turun ke pedestal supaya instrumen jadi pusat; dibuka lagi di section 06.
  lidAngle: [
    [0, 108],
    [0.66, 108],
    [0.75, 0],
    [0.87, 0],
    [0.97, 108],
    [1, 108],
  ],
  rise: [
    [0, 0],
    [0.9, 0],
    [0.98, 1],
    [1, 1],
  ],
  dial: [
    [0, 0],
    [0.68, 0],
    [0.76, 1],
    [0.86, 1],
    [0.93, 0],
    [1, 0],
  ],
  screenMix: [
    [0, 0],
    [0.17, 0],
    [0.22, 1],
    [0.33, 1],
    [0.38, 0],
    [1, 0],
  ],
  hover: [
    [0, 0.06],
    [0.06, 0.06],
    [0.18, 0.08],
    [0.4, 0.06],
    [0.66, 0.06],
    [0.75, 0.004],
    [0.87, 0.004],
    [0.97, 0.06],
    [1, 0.06],
  ],
  split: [
    [0, 0],
    [0.35, 0],
    [0.46, 1],
    [0.655, 1],
    [0.75, 0],
    [1, 0],
  ],
  // Tetap 1 sampai pedestal samping keluar bingkai (split → 0), supaya pedestal kanan tidak terbang balik.
  compare: [
    [0, 0],
    [0.5, 0],
    [0.6, 1],
    [0.755, 1],
    [0.76, 0],
    [1, 0],
  ],
  explode: [
    [0, 0],
    [0.12, 0],
    [0.24, 1],
    [0.3, 1],
    [0.4, 0],
    [1, 0],
  ],
}
