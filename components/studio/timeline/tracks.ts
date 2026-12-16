/**
 * Data timeline studio: keyframe kamera dan objek sebagai data murni (BLUEPRINT_V3 §3).
 * Koordinat three.js, meter, Y ke atas. Pedestal utama di (0, 0, 0), laptop melayang di atasnya (BLUEPRINT_V3).
 */

export type Vec3 = readonly [number, number, number]

export interface CameraKey {
  p: number
  position: Vec3
  target: Vec3
  /** fov vertikal, derajat. */
  fov: number
  /** Catatan untuk tabel QA. */
  note: string
}

/** Kunci skalar: [p, nilai]. Antar-kunci memakai sine.inOut. */
export type ScalarKeys = readonly (readonly [number, number])[]

export interface Timeline {
  camera: readonly CameraKey[]
  /** Yaw laptop di atas pedestal, derajat (positif = berlawanan jarum jam dilihat dari atas). */
  yaw: ScalarKeys
  /** Sudut tutup laptop, derajat (0 = tertutup). */
  lidAngle: ScalarKeys
  /** 0 = layar langkah budget, 1 = layar "Yang jalan bersamaan". */
  screenMix: ScalarKeys
  /** Tinggi laptop melayang di atas pedestal, meter. */
  hover: ScalarKeys
  /** Urai vertikal section 02: 0 = utuh, 1 = keempat lapisan terpisah penuh. */
  explode: ScalarKeys
  /** Section 03: 0 = satu pedestal, 1 = dua pedestal samping sudah meluncur keluar dan laptopnya mendarat. */
  split: ScalarKeys
  /** Section 04: 0 = tiga pedestal, 1 = pedestal kiri sejajar pedestal utama di depan rel ukur, kanan keluar. */
  compare: ScalarKeys
  /** Section 05: 0 = cincin skala rata di pedestal, 1 = berdiri dan membesar jadi instrumen anggaran. */
  dial: ScalarKeys
  /** Section 06: 0 = lantai, 1 = pedestal naik satu tingkat di atas alas baru (pedestal final). */
  rise: ScalarKeys
  /** Rasio layar tempat keyframe kamera disetel. Layar lebih sempit: fov vertikal diperlebar agar lebar bingkai
   * horizontal sama (laptop tidak terpotong dan tidak menabrak teks). */
  designAspect: number
}

export const sineInOut = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2

/** Indeks segmen dan t lokal (sudah di-ease) untuk p di antara kunci yang terurut. */
export function segmentAt(ps: readonly number[], p: number): { i: number; t: number } {
  const last = ps.length - 1
  if (p <= ps[0]) return { i: 0, t: 0 }
  if (p >= ps[last]) return { i: last - 1, t: 1 }
  let i = 0
  while (i < last - 1 && p > ps[i + 1]) i++
  const span = ps[i + 1] - ps[i]
  const t = span <= 0 ? 1 : (p - ps[i]) / span
  return { i, t: sineInOut(t) }
}

export function evalScalar(keys: ScalarKeys, p: number): number {
  const { i, t } = segmentAt(
    keys.map((k) => k[0]),
    p,
  )
  return keys[i][1] + (keys[i + 1][1] - keys[i][1]) * t
}
