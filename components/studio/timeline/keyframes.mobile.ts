import { desktopTimeline } from "./keyframes.desktop"
import type { Timeline } from "./tracks"

/**
 * Keyframe HP: tabel sendiri, bukan skala dari desktop (PRODUCTION_BLUEPRINT §5).
 * Bingkai tegak 9:19,5 → fov lebih lebar dan kamera lebih jauh. Hero & ukur disetel di M1B agar laptop
 * utuh di lebar 390 px (sedikit lebih jauh dari render M1A, yang memotong tepi laptop).
 */
const RAIL_DISTANCE = 3.2

export const mobileTimeline: Timeline = {
  ...desktopTimeline,
  railDistance: RAIL_DISTANCE,
  camera: [
    { p: 0.0, position: [0.12, 0.52, 2.0], target: [0.01, 0.15, 0], fov: 30, note: "Hero" },
    { p: 0.1, position: [0.1, 0.51, 1.94], target: [0.01, 0.15, 0], fov: 30, note: "Hero selesai" },
    { p: 0.16, position: [-0.22, 0.47, 1.7], target: [0, 0.15, 0], fov: 30, note: "Meja putar di +10°" },
    { p: 0.34, position: [-0.42, 0.5, 1.8], target: [-0.06, 0.14, 0], fov: 30, note: "Empat ukuran lengkap" },
    { p: 0.44, position: [-0.42, 0.5, 1.8], target: [-0.06, 0.14, 0], fov: 30, note: "Profil (diam)" },
    { p: 0.52, position: [0.9, 1.3, 3.6], target: [0.6, 0, 0], fov: 30, note: "Showroom terbuka" },
    { p: 0.66, position: [2.2, 1.3, 3.6], target: [1.9, 0, 0], fov: 30, note: "Ujung bangku" },
    { p: 0.7, position: [0, 1.6, 2.2], target: [0, 0, 0.05], fov: 30, note: "Naik bertahap" },
    { p: 0.74, position: [0, 2.6, 1.0], target: [0, 0, 0.05], fov: 30, note: "Bandingkan (±70°)" },
    { p: 0.86, position: [0, 2.5, 0.95], target: [0, 0, 0.1], fov: 30, note: "Akhir bandingkan" },
    { p: 0.92, position: [0, RAIL_DISTANCE, 0.31], target: [0, 0, 0.31], fov: 30, note: "Tepat di atas rel" },
    { p: 1.0, position: [0, RAIL_DISTANCE, 0.31], target: [0, 0, 0.31], fov: 30, note: "Ajakan" },
  ],
}
