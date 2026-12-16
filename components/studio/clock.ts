/**
 * Jam studio (BLUEPRINT_V3 §3, TECHNICAL_IMPLEMENTATION §4).
 *
 * Objek mutable, bukan state React: satu timeline GSAP menulis `p`, `useFrame` hanya membaca.
 * Dengan begitu scroll tidak memicu render ulang React sama sekali.
 */

export const SCENES = [
  { id: "hero", label: "Temukan laptop yang tepat", from: 0, to: 0.1 },
  { id: "kebutuhan", label: "Memahami kebutuhan", from: 0.1, to: 0.36 },
  { id: "rekomendasi", label: "Rekomendasi", from: 0.36, to: 0.52 },
  { id: "bandingkan", label: "Bandingkan", from: 0.52, to: 0.68 },
  { id: "anggaran", label: "Kalibrasi anggaran", from: 0.68, to: 0.86 },
  { id: "final", label: "Mulai rekomendasi", from: 0.86, to: 1 },
] as const

export type SceneId = (typeof SCENES)[number]["id"]

/**
 * Titik label snap: posisi "diam" tiap section (BLUEPRINT_V3 §3), saat transisinya sudah selesai dan teksnya
 * terlihat penuh. Jangan taruh tepat di batas: di sana teks lama sudah pudar dan yang baru belum masuk.
 */
export const SCENE_LABELS: Record<SceneId, number> = {
  hero: 0,
  kebutuhan: 0.27,
  rekomendasi: 0.45,
  bandingkan: 0.61,
  anggaran: 0.78,
  final: 1,
}

export interface StudioClock {
  /** Progres global 0–1. */
  p: number
  scene: SceneId
  /** Progres di dalam adegan aktif 0–1. */
  local: number
}

export const studioClock: StudioClock = { p: 0, scene: "hero", local: 0 }

type Listener = (clock: StudioClock) => void
const listeners = new Set<Listener>()

/** Didengar oleh Canvas (`invalidate`, karena frameloop "demand") dan HUD QA. Bukan untuk state React per frame. */
export function onClock(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setClock(p: number) {
  const clamped = Math.min(1, Math.max(0, p))
  studioClock.p = clamped
  const scene = SCENES.find((s) => clamped < s.to) ?? SCENES[SCENES.length - 1]
  studioClock.scene = scene.id
  studioClock.local = (clamped - scene.from) / (scene.to - scene.from)
  for (const listener of listeners) listener(studioClock)
}
