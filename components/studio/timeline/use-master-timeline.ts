"use client"

import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { type RefObject, useCallback, useLayoutEffect, useRef } from "react"
import { SCENE_LABELS, SCENES, type SceneId, setClock } from "../clock"
import { getLenis } from "../sequence/smooth-scroll"

const FADE = 0.025

/**
 * Satu-satunya sumber waktu landing (PRODUCTION_BLUEPRINT §6): satu timeline GSAP yang di-scrub oleh scroll,
 * menulis `studioClock` dan menganimasikan teks adegan (`[data-scene="<id>"]` di dalam kontainer).
 *
 * Kontainer setinggi 1000 svh dengan panggung `position: sticky` di dalamnya. Ini setara `pin: true`,
 * tetapi tanpa pin-spacer yang mengubah DOM milik React.
 */
export function useMasterTimeline(
  container: RefObject<HTMLElement | null>,
  { enabled, snap = true }: { enabled: boolean; /** Mati saat Lenis aktif: snap GSAP dan inersia Lenis saling tarik. */ snap?: boolean },
) {
  const triggerRef = useRef<ScrollTrigger | null>(null)

  useLayoutEffect(() => {
    const el = container.current
    if (!enabled || !el) return
    gsap.registerPlugin(ScrollTrigger)
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const ctx = gsap.context(() => {
      const clock = { p: 0 }
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          // Lenis sudah memberi inersia; scrub panjang di atasnya membuat gerak terasa tertinggal.
          scrub: snap ? 0.8 : 0.2,
          invalidateOnRefresh: true,
          snap: reduced || !snap
            ? undefined
            : { snapTo: "labelsDirectional", delay: 0.4, inertia: false, duration: { min: 0.3, max: 1.2 }, ease: "power1.inOut" },
        },
      })

      tl.to(clock, { p: 1, duration: 1, onUpdate: () => setClock(clock.p) }, 0)
      for (const [id, at] of Object.entries(SCENE_LABELS)) tl.addLabel(id, at)

      SCENES.forEach((scene, index) => {
        const copy = el.querySelector<HTMLElement>(`[data-scene="${scene.id}"]`)
        if (!copy) return
        if (index > 0) {
          tl.fromTo(copy, { autoAlpha: 0, y: 32 }, { autoAlpha: 1, y: 0, duration: FADE, ease: "power2.out" }, scene.from)
        }
        if (index < SCENES.length - 1) {
          tl.to(copy, { autoAlpha: 0, y: -32, duration: FADE, ease: "power2.in" }, scene.to - FADE)
        }
      })

      triggerRef.current = tl.scrollTrigger ?? null
      setClock(0)
    }, el)

    return () => {
      triggerRef.current = null
      ctx.revert()
    }
  }, [container, enabled, snap])

  /** "Lewati ke budget" dan navigasi adegan: lompat ke label tanpa memaksa pengguna menonton. */
  const scrollToScene = useCallback((id: SceneId) => {
    const st = triggerRef.current
    if (!st) return
    const lenis = getLenis()
    if (lenis) {
      lenis.scrollTo(st.labelToScroll(id), { duration: 1.6 })
      return
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: st.labelToScroll(id), behavior: reduced ? "auto" : "smooth" })
  }, [])

  return { scrollToScene }
}
