import { DIAL_Y } from "../scene/dial-constants"
import { desktopTimeline } from "./keyframes.desktop"
import type { Timeline } from "./tracks"

/**
 * Keyframe HP (BLUEPRINT_V3 §7): bingkai potret, laptop di tengah bawah, teks di atas.
 * Gerak objek (yaw, tutup, layar, melayang, urai) sama dengan desktop; hanya kamera yang berbeda.
 */
export const mobileTimeline: Timeline = {
  ...desktopTimeline,
  designAspect: 390 / 844,
  camera: [
    { p: 0.0, position: [0.14, 0.7, 2.3], target: [0.0, 0.4, 0], fov: 30, note: "Hero" },
    { p: 0.1, position: [0.12, 0.68, 2.2], target: [0.0, 0.39, 0], fov: 30, note: "Hero selesai" },
    { p: 0.13, position: [0.04, 0.5, 1.7], target: [0.0, 0.36, 0], fov: 30, note: "Mendekat ke layar" },
    { p: 0.18, position: [0.0, 1.22, 2.45], target: [0.0, 0.64, 0], fov: 30, note: "Urai" },
    { p: 0.3, position: [0.0, 1.22, 2.45], target: [0.0, 0.64, 0], fov: 30, note: "Empat lapisan diam" },
    { p: 0.36, position: [0.0, 0.62, 2.0], target: [0.0, 0.12, 0], fov: 30, note: "Rakit kembali" },
    { p: 0.42, position: [0.2, 1.5, 4.4], target: [0.0, 0.36, 0], fov: 30, note: "Mundur, pedestal membelah" },
    { p: 0.45, position: [0.0, 1.45, 4.2], target: [0.0, 0.34, 0], fov: 30, note: "Rekomendasi" },
    { p: 0.5, position: [0.0, 1.45, 4.2], target: [0.0, 0.34, 0], fov: 30, note: "Rekomendasi diam" },
    { p: 0.52, position: [-0.2, 1.3, 3.6], target: [-0.29, 0.3, 0], fov: 30, note: "Mulai merapat" },
    { p: 0.56, position: [-0.29, 1.4, 3.0], target: [-0.29, 0.3, 0.05], fov: 30, note: "Naik" },
    { p: 0.61, position: [-0.29, 2.72, 3.16], target: [-0.29, 0.02, 0.1], fov: 30, note: "Bandingkan dari atas" },
    { p: 0.66, position: [-0.29, 2.72, 3.16], target: [-0.29, 0.02, 0.1], fov: 30, note: "Bandingkan diam" },
    { p: 0.72, position: [0.1, 1.1, 3.4], target: [0.0, 0.34, 0], fov: 30, note: "Turun" },
    { p: 0.76, position: [0.0, 0.7, 4.3], target: [0.0, DIAL_Y - 0.1, 0], fov: 30, note: "Instrumen berdiri" },
    { p: 0.86, position: [0.0, 0.7, 4.3], target: [0.0, DIAL_Y - 0.1, 0], fov: 30, note: "Anggaran diam" },
    { p: 0.91, position: [0.0, 0.9, 2.9], target: [0.0, 0.4, 0], fov: 30, note: "Pedestal naik" },
    { p: 0.95, position: [0.5, 0.88, 2.8], target: [0.0, 0.4, 0], fov: 30, note: "Orbit pelan" },
    { p: 1.0, position: [0.85, 0.95, 3.2], target: [0.0, 0.42, 0], fov: 30, note: "Final: mundur" },
  ],
}
