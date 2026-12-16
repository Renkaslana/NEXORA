/**
 * Jam studio (PRODUCTION_BLUEPRINT §6, TECHNICAL_IMPLEMENTATION §4).
 *
 * Objek mutable, bukan state React: satu timeline GSAP menulis `p`, `useFrame` hanya membaca.
 * Dengan begitu scroll tidak memicu render ulang React sama sekali.
 */

export const SCENES = [
  { id: "hero", label: "Hero", from: 0, to: 0.1 },
  { id: "ukur", label: "Diukur terhadap harimu", from: 0.1, to: 0.34 },
  { id: "profil", label: "Profil", from: 0.34, to: 0.44 },
  { id: "showroom", label: "Showroom", from: 0.44, to: 0.66 },
  { id: "bandingkan", label: "Bandingkan", from: 0.66, to: 0.86 },
  { id: "ajakan", label: "Ajakan", from: 0.86, to: 1 },
] as const

export type SceneId = (typeof SCENES)[number]["id"]

/**
 * Titik label snap: posisi "diam" tiap adegan, saat transisinya sudah selesai dan teksnya terlihat penuh.
 * Jangan taruh tepat di batas adegan: di sana teks adegan lama sudah pudar dan yang baru belum masuk.
 */
export const SCENE_LABELS: Record<SceneId, number> = {
  hero: 0,
  ukur: 0.31,
  profil: 0.4,
  showroom: 0.59,
  bandingkan: 0.8,
  ajakan: 1,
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
