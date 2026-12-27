"use client"

import { useEffect, useRef } from "react"
import { currentTier } from "../take/film"

/** Bingkai layar yang lebih lama dari ini (ms) terasa tersendat. */
const SLOW_MS = 34
/** Muat awal tidak ikut dihitung. */
const WARMUP_MS = 3000

type Row = { frames: number; time: number; slow: number; worst: number }

/** Alat ukur untuk uji di HP sungguhan: buka /dev/landing?ukur. Satu tangkapan layar di akhir berisi semua angkanya. */
export function FilmMeter() {
  const box = useRef<HTMLPreElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el || !new URLSearchParams(window.location.search).has("ukur")) return
    el.hidden = false
    performance.setResourceTimingBufferSize(5000)
    const rows = new Map<string, Row>()
    const start = performance.now()
    let raf = 0
    let last = 0
    let name = "Pindah"
    let shown = 0

    const write = () => {
      const labels = [...document.querySelectorAll(".ls-stage [data-active=true]")].map((e) => e.getAttribute("aria-label"))
      const web = document.querySelector(".al-web")?.getBoundingClientRect()
      const covered = web && web.top < window.innerHeight / 2 && web.bottom > window.innerHeight / 2
      name = labels.includes("Mulai") ? "Mulai" : covered ? "Anggaran" : (labels[0]?.replace("Laptop untuk ", "") ?? "Pindah")
      const film = performance.getEntriesByType("resource").filter((e) => e.name.includes("/film/")) as PerformanceResourceTiming[]
      const mb = film.reduce((sum, e) => sum + e.encodedBodySize, 0) / 1e6
      const lines = [...rows].map(([k, r]) => `${k.padEnd(10)}${String(Math.round((1000 * r.frames) / r.time)).padStart(4)} fps ${String(r.slow).padStart(3)}x  maks ${Math.round(r.worst)}`)
      el.textContent = [`${currentTier()}  ${film.length} gbr  ${mb.toFixed(1)} MB`, `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio.toFixed(2)}`, ...lines].join("\n")
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const gap = last ? now - last : 0
      last = now
      if (now - shown > 500) {
        shown = now
        write()
      }
      if (!gap || now - start < WARMUP_MS) return
      const r = rows.get(name) ?? { frames: 0, time: 0, slow: 0, worst: 0 }
      r.frames += 1
      r.time += gap
      if (gap > SLOW_MS) r.slow += 1
      r.worst = Math.max(r.worst, gap)
      rows.set(name, r)
    }
    // Pindah aplikasi atau layar mati bukan sendatan.
    const reset = () => {
      last = 0
    }
    document.addEventListener("visibilitychange", reset)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener("visibilitychange", reset)
    }
  }, [])

  return (
    <pre
      ref={box}
      hidden
      aria-hidden
      style={{ top: "38svh" }}
      className="pointer-events-none fixed left-2 z-[100] rounded-md bg-black/80 px-2 py-1.5 font-mono text-[11px] leading-[1.35] text-white"
    />
  )
}
