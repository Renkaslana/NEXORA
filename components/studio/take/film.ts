"use client"

/**
 * Dua tingkat gambar untuk panggung landing (scripts/blender/grade_film.py):
 * - tajam: 1.600 px (HP 900 px), bagian yang diam terus bergerak halus.
 * - ringan: gambar kecil saat bergerak, lalu satu gambar tajam tanpa putaran saat kamera berhenti.
 * Mulai dari tebakan perangkat, lalu turun sendiri bila geraknya tersendat atau unduhannya lambat. Tidak pernah naik
 * lagi di sesi yang sama supaya tidak bolak-balik. Untuk QA: ?kualitas=ringan atau ?kualitas=tajam (dikunci).
 */
export type Tier = "tajam" | "ringan"

const KEY = "speco-kualitas-film"
/** Penanda tingkat di alamat dasar pemutar. Alamat tanpa penanda hanya punya satu tingkat. */
const SLOT = "{tier}"
/** Turun bila sebanyak ini dari WINDOW bingkai layar terakhir lebih lama dari SLOW_MS. */
const WINDOW = 45
const SLOW_MS = 30
const SLOW_LIMIT = 15
/** Contoh unduhan pertama, dan laju terendah (byte per detik) untuk gambar tajam. */
const SAMPLE = 14
const MIN_RATE = 450_000

let tier: Tier | null = null
let locked = false
const listeners = new Set<() => void>()
const gaps: number[] = []
const net = { n: 0, bytes: 0, start: 0 }

type Hints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } }

function guess(): Tier {
  const forced = new URLSearchParams(window.location.search).get("kualitas")
  if (forced === "tajam" || forced === "ringan") {
    locked = true
    return forced
  }
  try {
    if (sessionStorage.getItem(KEY) === "ringan") return "ringan"
  } catch {}
  const { deviceMemory = 8, hardwareConcurrency: cores = 8, connection } = navigator as Hints
  if (connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? "")) return "ringan"
  return deviceMemory < 4 || cores < 4 ? "ringan" : "tajam"
}

export const currentTier = () => (tier ??= guess())
export const tiered = (base: string) => base.includes(SLOT)
export const filmBase = (base: string, t: Tier = currentTier()) => base.replace(SLOT, t)

export function onTierChange(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

function drop() {
  if (locked || currentTier() === "ringan") return
  tier = "ringan"
  try {
    sessionStorage.setItem(KEY, tier)
  } catch {}
  listeners.forEach((fn) => fn())
}

/** Jarak antar-bingkai layar (ms) saat kamera bergerak. */
export function reportGap(ms: number) {
  if (locked || document.hidden || ms > 500) return
  gaps.push(ms)
  if (gaps.length > WINDOW) gaps.shift()
  if (gaps.length === WINDOW && gaps.filter((g) => g > SLOW_MS).length >= SLOW_LIMIT) drop()
}

/** Unduh satu gambar; null bila gagal. */
export async function grab(url: string, signal: AbortSignal): Promise<Blob | null> {
  net.start ||= performance.now()
  const res = await fetch(url, { signal }).catch(() => null)
  const file = res?.ok ? await res.blob().catch(() => null) : null
  if (file && net.n < SAMPLE) {
    net.n += 1
    net.bytes += file.size
    if (net.n === SAMPLE && net.bytes / ((performance.now() - net.start) / 1000) < MIN_RATE) drop()
  }
  return file
}

/** Ukuran kanvas: setajam gambarnya, tidak lebih. */
export function canvasScale(el: HTMLElement) {
  const side = currentTier() === "tajam" ? 1950 : 1700
  return Math.min(2.5, window.devicePixelRatio || 1, side / Math.max(el.clientWidth, el.clientHeight, 1))
}
