"use client"

import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import Lenis from "lenis"
import { useEffect } from "react"

let active: Lenis | null = null

/** Lenis yang sedang aktif (untuk lompat ke adegan), atau null kalau scroll bawaan. */
export function getLenis() {
  return active
}

/**
 * Scroll berinersia (Lenis) yang digerakkan ticker GSAP supaya ScrollTrigger dan sekuens tidak berselisih
 * (DECISIONS "Landing jadi sekuens render Blender"). Mati untuk prefers-reduced-motion.
 */
export function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    gsap.registerPlugin(ScrollTrigger)
    const lenis = new Lenis({ autoRaf: false, lerp: 0.09, wheelMultiplier: 0.9 })
    active = lenis
    lenis.on("scroll", ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
      active = null
    }
  }, [enabled])
}
