"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { onClock, studioClock } from "../clock"
import { SEQ_P } from "./seq-manifest"

/**
 * Pemutar sekuens render Blender (DECISIONS "Landing jadi sekuens render Blender"). Scroll → `studioClock.p` →
 * frame. Dua frame tetangga dicampur (alpha) supaya gerak tetap halus di antara frame. Frame dimuat bertahap:
 * tiap 16 frame dulu, lalu 8, 4, 2, 1, jadi seluruh scroll langsung bisa diputar kasar dan makin halus.
 *
 * Instrumen anggaran: selama kamera diam di section 05, frame diambil dari sekuens kecil yang dirender per nilai
 * anggaran, jadi piringan ikut berputar saat slider digeser.
 */

export const SEQ = {
  frames: 241,
  dialFrames: 28,
  /** Rentang p saat instrumen berdiri dan kamera diam (keyframes: dial = 1 antara 0,76 dan 0,86). */
  dialHold: [0.76, 0.86] as const,
  /** Render akhir. Harus cocok dengan seq-manifest.ts. */
  base: "/studio/seq",
}

/** Berkas frame terdekat dengan p: gambar awal sebelum pemutar siap, dan mode static. */
export function seqFrameSrc(device: "desktop" | "mobile", p: number) {
  return `${SEQ.base}/${device}/${pad(Math.round(frameAt(SEQ_P[device], p)), 4)}.webp`
}

const STRIDES = [16, 8, 4, 2, 1]
/** Setelah scroll diam selama ini, campuran dua frame dirapatkan ke satu frame utuh supaya gambar diam tajam. */
const IDLE_MS = 120
const SETTLE_MS = 240
const pad = (n: number, w: number) => String(n).padStart(w, "0")

/** p → posisi frame pecahan; jarak p antar-frame tidak seragam (lihat seq-manifest). */
function frameAt(ps: readonly number[], p: number) {
  let lo = 0
  let hi = ps.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (ps[mid] <= p) lo = mid
    else hi = mid
  }
  return lo + Math.min(1, Math.max(0, (p - ps[lo]) / (ps[hi] - ps[lo])))
}

type Frames = (HTMLImageElement | null)[]

function load(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image()
    img.decoding = "async"
    img.onload = () => img.decode().then(() => resolve(img), () => resolve(img))
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, alpha: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * s
  const dh = img.naturalHeight * s
  ctx.globalAlpha = alpha
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
}

export function SequencePlayer({
  device,
  budget,
  onReady,
}: {
  device: "desktop" | "mobile"
  /** 0–1: posisi anggaran di rentang slider. */
  budget: number
  onReady?: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const frames = useRef<Frames>([])
  const dial = useRef<Frames>([])
  const budgetRef = useRef(budget)
  const draw = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    budgetRef.current = budget
    draw.current()
  }, [budget])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext("2d")
    if (!el || !ctx) return
    let cancelled = false
    let raf = 0
    let movedAt = -Infinity
    let paintedAt = 0
    /** 0 = campuran penuh (bergerak), 1 = satu frame utuh (diam). */
    let settle = 1
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    frames.current = Array(SEQ.frames).fill(null)
    dial.current = Array(SEQ.dialFrames).fill(null)

    const nearest = (list: Frames, i: number, dir: 1 | -1) => {
      for (let k = i; k >= 0 && k < list.length; k += dir) if (list[k]) return k
      return -1
    }

    const paint = () => {
      cancelAnimationFrame(raf)
      raf = 0
      const now = performance.now()
      const idle = now - movedAt >= IDLE_MS
      const step = reduced ? 1 : Math.min(50, now - paintedAt) / SETTLE_MS
      settle = Math.min(1, Math.max(0, settle + (idle ? step : -step)))
      paintedAt = now
      if (settle < 1) request()
      const w = el.width
      const h = el.height
      const p = studioClock.p
      const [a, b] = SEQ.dialHold
      if (p >= a && p <= b) {
        const d = dial.current[Math.round(Math.min(1, Math.max(0, budgetRef.current)) * (SEQ.dialFrames - 1))]
        if (d) {
          drawCover(ctx, d, w, h, 1)
          return
        }
      }
      const x = frameAt(SEQ_P[device], p)
      const lo = nearest(frames.current, Math.floor(x), -1)
      const hi = nearest(frames.current, Math.ceil(x), 1)
      if (lo < 0 && hi < 0) return
      // Campur hanya frame bersebelahan. Selama pemuatan bertahap tetangga bisa jauh; mencampur dua pose yang
      // berbeda jauh menghasilkan bayangan ganda, jadi pakai frame terdekat saja.
      if (lo < 0 || hi < 0 || hi - lo !== 1) {
        const pick = lo < 0 ? hi : hi < 0 ? lo : x - lo <= hi - x ? lo : hi
        drawCover(ctx, frames.current[pick]!, w, h, 1)
        return
      }
      drawCover(ctx, frames.current[lo]!, w, h, 1)
      const t = x - lo
      const alpha = t + (Math.round(t) - t) * settle
      if (alpha > 0) drawCover(ctx, frames.current[hi]!, w, h, alpha)
    }
    const request = () => {
      if (!raf) raf = requestAnimationFrame(paint)
    }
    draw.current = request

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      el.width = Math.round(el.clientWidth * dpr)
      el.height = Math.round(el.clientHeight * dpr)
      request()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    // Jam sudah berdetak di dalam rAF (ticker GSAP), jadi gambar langsung. Menunda ke rAF berikutnya membuat
    // permintaan kedua diabaikan dan sekuens hanya tergambar tiap dua frame layar.
    const off = onClock(() => {
      movedAt = performance.now()
      paint()
    })

    const src = (i: number) => `${SEQ.base}/${device}/${pad(i, 4)}.webp`
    ;(async () => {
      const first = await load(src(0))
      if (cancelled) return
      frames.current[0] = first
      request()
      onReady?.()
      const seen = new Set([0])
      for (const stride of STRIDES) {
        const batch: number[] = []
        for (let i = 0; i < SEQ.frames; i += stride) if (!seen.has(i)) batch.push(i)
        if (stride === 4) {
          // Sekuens instrumen dimuat setelah gambaran kasar seluruh scroll sudah ada.
          await Promise.all(
            Array.from({ length: SEQ.dialFrames }, async (_, i) => {
              dial.current[i] = await load(`${SEQ.base}/${device}-dial/${pad(i, 2)}.webp`)
            }),
          )
        }
        for (let k = 0; k < batch.length; k += 6) {
          const chunk = batch.slice(k, k + 6)
          const imgs = await Promise.all(chunk.map((i) => load(src(i))))
          if (cancelled) return
          chunk.forEach((i, j) => {
            frames.current[i] = imgs[j]
            seen.add(i)
          })
          request()
        }
      }
    })()

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      off()
      draw.current = () => {}
    }
  }, [device, onReady])

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
}
