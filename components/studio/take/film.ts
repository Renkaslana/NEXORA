"use client"

/**
 * Dua tingkat gambar untuk panggung landing (scripts/blender/grade_film.py):
 * - tajam: 1.600 px (HP 900 px).
 * - ringan: gambar kecil dan separuh jumlahnya saat kamera bergerak (STRIDE).
 * Saat kamera berhenti keduanya memutar latar yang sama tajamnya; hanya mode hemat data yang memakai satu gambar diam.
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
const SLOW_LIMIT = 12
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
export const isLight = (base: string) => tiered(base) && currentTier() === "ringan"
/** Hemat data: tanpa putaran latar, cukup satu gambar tajam. */
export const saver = () => Boolean((navigator as Hints).connection?.saveData)
/** Tingkat ringan hanya memakai tiap bingkai ke-STRIDE; di antaranya dilebur. */
export const STRIDE = 2
/** Latar yang berputar hanya 5-10 gambar per detik; melukisnya lebih sering dari ini cuma membuat perangkat panas. */
export const REST_MS = 1000 / 45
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
  const side = el.clientWidth > el.clientHeight ? 1612 : currentTier() === "tajam" ? 1948 : 1700
  return Math.min(2.5, window.devicePixelRatio || 1, side / Math.max(el.clientWidth, el.clientHeight, 1))
}
