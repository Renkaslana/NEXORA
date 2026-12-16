import { desktopTimeline } from "./keyframes.desktop"
import type { Timeline } from "./tracks"

/**
 * Keyframe HP (BLUEPRINT_V3 §7): bingkai potret, laptop di tengah bawah, teks di atas.
 * Gerak objek (yaw, tutup, layar, melayang, urai) sama dengan desktop; hanya kamera yang berbeda.
 */
export const mobileTimeline: Timeline = {
  ...desktopTimeline,
  camera: [
    { p: 0.0, position: [0.14, 0.7, 2.3], target: [0.0, 0.4, 0], fov: 30, note: "Hero" },
    { p: 0.1, position: [0.12, 0.68, 2.2], target: [0.0, 0.39, 0], fov: 30, note: "Hero selesai" },
    { p: 0.13, position: [0.04, 0.5, 1.7], target: [0.0, 0.36, 0], fov: 30, note: "Mendekat ke layar" },
    { p: 0.18, position: [0.0, 1.02, 2.3], target: [0.0, 0.52, 0], fov: 30, note: "Urai" },
    { p: 0.3, position: [0.0, 1.02, 2.3], target: [0.0, 0.52, 0], fov: 30, note: "Empat lapisan diam" },
    { p: 0.36, position: [0.0, 0.62, 2.0], target: [0.0, 0.12, 0], fov: 30, note: "Rakit kembali" },
    { p: 0.42, position: [0.2, 1.5, 4.4], target: [0.0, 0.36, 0], fov: 30, note: "Mundur, pedestal membelah" },
    { p: 0.45, position: [0.0, 1.45, 4.2], target: [0.0, 0.34, 0], fov: 30, note: "Rekomendasi" },
    { p: 0.5, position: [0.0, 1.45, 4.2], target: [0.0, 0.34, 0], fov: 30, note: "Rekomendasi diam" },
    { p: 0.52, position: [0.0, 0.9, 3.2], target: [0.0, 0.08, 0], fov: 30, note: "Sementara" },
    { p: 1.0, position: [0.0, 0.7, 2.4], target: [0.0, 0.12, 0], fov: 30, note: "Sementara" },
  ],
}
