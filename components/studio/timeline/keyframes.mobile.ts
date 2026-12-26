import { DIAL_Y, DIAL_Z } from "../scene/dial-constants"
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
    { p: 0.06, position: [0.135, 0.71, 2.3], target: [0.0, 0.4, 0], fov: 30, note: "Hero selesai" },
    { p: 0.2, position: [0.0, 1.22, 2.45], target: [0.0, 0.64, 0], fov: 30, note: "Urai" },
    { p: 0.3, position: [0.0, 1.21, 2.45], target: [0.0, 0.64, 0], fov: 30, note: "Empat lapisan" },
    { p: 0.44, position: [0.0, 1.35, 3.9], target: [0.0, 0.34, 0], fov: 30, note: "Mundur, pedestal samping masuk" },
    { p: 0.5, position: [-0.02, 1.35, 3.88], target: [0.0, 0.34, 0], fov: 30, note: "Rekomendasi" },
    { p: 0.61, position: [-0.29, 2.72, 3.16], target: [-0.29, 0.02, 0.1], fov: 30, note: "Bandingkan dari atas" },
    { p: 0.655, position: [-0.29, 2.71, 3.15], target: [-0.29, 0.02, 0.1], fov: 30, note: "Bandingkan" },
    { p: 0.76, position: [0.0, DIAL_Y + 0.2, 4.3 + DIAL_Z + 0.08], target: [0.0, DIAL_Y - 0.1, DIAL_Z + 0.08], fov: 30, note: "Instrumen berdiri" },
    { p: 0.86, position: [0.0, DIAL_Y + 0.2, 4.3 + DIAL_Z + 0.08], target: [0.0, DIAL_Y - 0.1, DIAL_Z + 0.08], fov: 30, note: "Anggaran diam" },
    { p: 1.0, position: [0.7, 0.9, 2.7], target: [0.0, 0.42, 0], fov: 30, note: "Final: mendekat sambil mengorbit" },
  ],
}
