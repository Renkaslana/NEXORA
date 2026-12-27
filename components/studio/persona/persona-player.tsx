"use client"

import { useEffect, useRef, type RefObject } from "react"

/**
 * Pemutar sekuens persona. Harus cocok dengan HOLD, EXIT, ORDER di scripts/blender/persona_scenes.py:
 * tiap dunia = HOLD bingkai diam bergerak pelan + EXIT bingkai terbang masuk ke layar; dunia terakhir hanya HOLD + 1.
 */
export const HOLD = 24
export const SPAN = HOLD + 32
const WORLD_COUNT = 4
const LAST = SPAN * (WORLD_COUNT - 1) + HOLD
const BASE = "/studio/persona/seq"

/** Titik henti sebuah dunia, sebagai bagian 0–1 dari seluruh scroll. */
const REST = 5
export const worldFrame = (i: number) => (i * SPAN + (i === 0 ? 0 : REST)) / LAST

export interface PlayerState {
  /** Dunia yang dituju (navigasi). */
  world: number
  /** Dunia yang teksnya tampil; -1 saat kamera terbang. */
  text: number
}

const IDLE_MS = 180
/** Laju kejar per detik, dan batas atasnya supaya lompatan navigasi tetap terbaca sebagai terbang. */
const FOLLOW = 9
const MAX_FPS = 40
const STRIDES = [8, 4, 2, 1]
/** Bingkai kelipatan ini selalu siap sebagai cadangan; sisanya didekode di sekitar posisi lalu dilepas lagi. */
const ANCHOR = 8
const AHEAD = 22
const BEHIND = 5
const KEEP = 30

export function PersonaPlayer({
  root,
  worlds,
  onState,
}: {
  root: RefObject<HTMLDivElement | null>
  worlds: number
  onState: (s: PlayerState) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext("2d")
    const wrap = root.current
    if (!el || !ctx || !wrap) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const wide = window.matchMedia("(min-width: 768px)")
    const abort = new AbortController()
    const { signal } = abort
    // Berkas disimpan terkompresi; hanya bingkai di sekitar posisi yang didekode (di luar thread utama), supaya
    // memori tidak penuh dan gambar tidak didekode mendadak di tengah gerak.
    let files: (Blob | null)[] = []
    let frames: (ImageBitmap | null)[] = []
    const decoding = new Set<number>()
    let batch = 0
    let raf = 0
    let last = 0
    let pos = -1
    let target = 0
    let speed = MAX_FPS
    let dir = 1
    let touching = false
    let idle: ReturnType<typeof setTimeout> | undefined
    let sent = ""

    const report = (f: number, goal: number) => {
      // Di tengah terbang, dunia terdekat dari tujuan yang ditandai.
      const world = Math.min(worlds - 1, Math.floor((goal + SPAN - HOLD - 10) / SPAN))
      const k = Math.min(worlds - 1, Math.floor((f + 4) / SPAN))
      const text = f - k * SPAN <= HOLD - 1 || k === worlds - 1 ? k : -1
      const key = `${world}/${text}`
      if (key === sent) return
      sent = key
      onState({ world, text })
    }

    const nearest = (i: number) => {
      for (let d = 0; d <= LAST; d++) {
        if (frames[i - d]) return i - d
        if (frames[i + d]) return i + d
      }
      return -1
    }

    const decode = async (i: number) => {
      const file = files[i]
      if (!file || frames[i] || decoding.has(i)) return
      const id = batch
      decoding.add(i)
      const img = await createImageBitmap(file).catch(() => null)
      if (id !== batch || signal.aborted) return img?.close()
      decoding.delete(i)
      frames[i] = img
      if (Math.abs(i - pos) < ANCHOR) request()
      else pump()
    }

    /** Dekode bingkai terdekat ke arah gerak dulu, lepas yang sudah jauh. */
    const pump = () => {
      const at = Math.round(pos)
      const way = target >= pos ? 1 : -1
      for (let i = 0; i <= LAST; i++) {
        if (i % ANCHOR && frames[i] && Math.abs(i - at) > KEEP) {
          frames[i]!.close()
          frames[i] = null
        }
      }
      for (let d = 0; d <= AHEAD && decoding.size < 6; d++) {
        void decode(at + d * way)
        if (d <= BEHIND) void decode(at - d * way)
      }
    }

    const draw = (img: ImageBitmap, alpha: number) => {
      const s = Math.max(el.width / img.width, el.height / img.height)
      const w = img.width * s
      const h = img.height * s
      ctx.globalAlpha = alpha
      ctx.drawImage(img, (el.width - w) / 2, (el.height - h) / 2, w, h)
    }

    const paint = () => {
      const lo = Math.floor(pos)
      const a = nearest(lo)
      if (a < 0) return
      draw(frames[a]!, 1)
      const next = frames[lo + 1]
      if (a === lo && next && pos > lo) draw(next, pos - lo)
      el.dataset.ready = "true"
    }

    const tick = (now: number) => {
      raf = 0
      // last = 0: baru bergerak lagi setelah diam, anggap satu bingkai layar.
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60
      last = now
      const gap = target - pos
      const step = gap * (1 - Math.exp(-dt * FOLLOW))
      pos += Math.sign(step) * Math.min(Math.abs(step), speed * dt)
      // Berhenti tepat di satu bingkai utuh: campuran dua bingkai tampak berbayang saat diam.
      const rest = Math.round(target)
      if (Math.abs(gap) < 0.6) pos += (rest - pos) * (1 - Math.exp(-dt * 14))
      const done = Math.abs(gap) < 0.6 && Math.abs(rest - pos) < 0.02
      if (done) pos = rest
      pump()
      paint()
      report(pos, target)
      if (done) last = 0
      else request()
    }
    const request = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const goal = () => {
      const p = -wrap.getBoundingClientRect().top / (wrap.offsetHeight - window.innerHeight)
      return Math.min(1, Math.max(0, p)) * LAST
    }

    /** Scroll berhenti di tengah terbang: selesaikan ke dunia yang sedang dituju, jangan menggantung. */
    const finish = () => {
      if (touching) return
      const k = Math.floor(target / SPAN)
      const f = target - k * SPAN
      if (k >= worlds - 1 || f <= HOLD) return
      const to = f > HOLD + (dir > 0 ? 5 : 27) ? worldFrame(k + 1) : (k * SPAN + HOLD - 4) / LAST
      const top = wrap.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top + (wrap.offsetHeight - window.innerHeight) * to, behavior: "instant" })
    }

    const onScroll = () => {
      const g = goal()
      if (g !== target) dir = g > target ? 1 : -1
      target = g
      if (reduced) {
        const k = Math.min(worlds - 1, Math.floor((g + SPAN - HOLD) / SPAN))
        report(k * SPAN, k * SPAN)
        return
      }
      // Lompatan lebih dari satu dunia dipercepat supaya tidak lebih dari kira-kira dua detik.
      speed = Math.max(MAX_FPS, Math.abs(target - pos) / 1.8)
      request()
      clearTimeout(idle)
      idle = setTimeout(finish, IDLE_MS)
    }

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      el.width = Math.round(el.clientWidth * dpr)
      el.height = Math.round(el.clientHeight * dpr)
      if (pos >= 0) paint()
    }

    const loadAll = async () => {
      const id = ++batch
      const device = wide.matches ? "desktop" : "mobile"
      frames.forEach((f) => f?.close())
      decoding.clear()
      files = Array(LAST + 1).fill(null)
      frames = Array(LAST + 1).fill(null)
      const seen = new Set<number>()
      const start = Math.round(goal())
      for (const stride of STRIDES) {
        const list: number[] = []
        for (let i = 0; i <= LAST; i += stride) if (!seen.has(i)) list.push(i)
        list.forEach((i) => seen.add(i))
        list.sort((a, b) => Math.abs(a - start) - Math.abs(b - start))
        const next = list.values()
        await Promise.all(
          Array.from({ length: 8 }, async () => {
            for (const i of next) {
              if (signal.aborted || id !== batch) return
              const res = await fetch(`${BASE}/${device}/${String(i).padStart(4, "0")}.webp`, { signal }).catch(() => null)
              if (!res?.ok) continue
              const file = await res.blob().catch(() => null)
              if (signal.aborted || id !== batch) return
              files[i] = file
              if (i % ANCHOR === 0 || Math.abs(i - pos) <= AHEAD) void decode(i)
            }
          }),
        )
      }
    }

    target = goal()
    pos = Math.round(target)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true, signal })
    if (!reduced) {
      const size = new ResizeObserver(resize)
      size.observe(el)
      signal.addEventListener("abort", () => size.disconnect())
      window.addEventListener("touchstart", () => (touching = true), { passive: true, signal })
      const release = () => {
        touching = false
        clearTimeout(idle)
        idle = setTimeout(finish, IDLE_MS)
      }
      window.addEventListener("touchend", release, { passive: true, signal })
      window.addEventListener("touchcancel", release, { passive: true, signal })
      wide.addEventListener("change", loadAll, { signal })
      void loadAll()
    }
    return () => {
      abort.abort()
      clearTimeout(idle)
      cancelAnimationFrame(raf)
      frames.forEach((f) => f?.close())
    }
  }, [root, worlds, onState])

  return <canvas ref={canvas} aria-hidden="true" className="ps-canvas" />
}
