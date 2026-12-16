import type { Timeline } from "./tracks"

/**
 * Keyframe desktop (PRODUCTION_BLUEPRINT §5). Adegan 1–2 memakai nilai yang sudah diverifikasi lewat render M1A
 * (scripts/blender/build_speco_laptop.py, tabel CAMERAS). Sisanya dari blueprint dan akan disetel di M2–M6.
 */
const RAIL_DISTANCE = 2.2

export const desktopTimeline: Timeline = {
  railDistance: RAIL_DISTANCE,
  camera: [
    { p: 0.0, position: [0.4, 0.32, 1.3], target: [-0.03, 0.17, 0], fov: 20, note: "Hero" },
    { p: 0.1, position: [0.36, 0.33, 1.18], target: [-0.04, 0.16, 0], fov: 20, note: "Hero selesai, dolly kecil" },
    { p: 0.16, position: [-0.24, 0.34, 1.12], target: [-0.08, 0.1, 0], fov: 22, note: "Meja putar di +10°" },
    { p: 0.34, position: [-0.52, 0.34, 1.0], target: [-0.17, 0.1, 0], fov: 22, note: "Empat ukuran lengkap" },
    { p: 0.44, position: [-0.52, 0.34, 1.0], target: [-0.17, 0.1, 0], fov: 22, note: "Profil (diam)" },
    { p: 0.52, position: [1.6, 0.55, 2.9], target: [0.6, 0, 0], fov: 24, note: "Showroom terbuka" },
    { p: 0.66, position: [3.4, 0.62, 2.9], target: [2.4, 0, 0], fov: 24, note: "Ujung bangku" },
    { p: 0.7, position: [0, 1.1, 1.6], target: [0, 0, 0.05], fov: 24, note: "Naik bertahap" },
    { p: 0.74, position: [0, 1.9, 1.05], target: [0, 0, 0.05], fov: 24, note: "Bandingkan" },
    { p: 0.86, position: [0, 1.8, 0.95], target: [0, 0, 0.1], fov: 24, note: "Akhir bandingkan" },
    { p: 0.92, position: [0, RAIL_DISTANCE, 0.31], target: [0, 0, 0.31], fov: 24, note: "Tepat di atas rel" },
    { p: 1.0, position: [0, RAIL_DISTANCE, 0.31], target: [0, 0, 0.31], fov: 24, note: "Ajakan" },
  ],
  turntableYaw: [
    [0, -18],
    [0.1, -18],
    [0.16, 10],
    [0.44, 10],
    [0.49, -18],
    [1, -18],
  ],
  lidAngle: [
    [0, 104],
    [0.9, 104],
    [0.94, 0],
    [1, 0],
  ],
  screenMix: [
    [0, 0],
    [0.12, 0],
    [0.15, 1],
    [0.45, 1],
    [0.48, 0],
    [1, 0],
  ],
}
