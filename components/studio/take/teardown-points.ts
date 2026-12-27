/**
 * Letak komponen saat laptop terurai penuh, dari scripts/blender/landing_take.py (out/landing/take/titik.json).
 * Piksel gambar penuh: desktop 1920 x 1200, HP 900 x 1948. Perbarui bila kamera atau tumpukannya berubah.
 */
export const TEARDOWN_POINTS = {
  desktop: { kipas: [891, 613], ssd: [885, 771], speaker: [847, 943], prosesor: [1075, 723], wifi: [1180, 771], ram: [1087, 775], baterai: [1130, 941] },
  mobile: { kipas: [269, 1141], ssd: [261, 1336], speaker: [215, 1548], prosesor: [498, 1274], wifi: [625, 1336], ram: [510, 1340], baterai: [520, 1544] },
} as const

export type PartId = keyof (typeof TEARDOWN_POINTS)["desktop"]
