"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { onClock, SCENES, type SceneId } from "@/components/studio/clock"
import { type StudioQuality, useStudioQuality } from "@/components/studio/quality"
import { desktopTimeline } from "@/components/studio/timeline/keyframes.desktop"
import { mobileTimeline } from "@/components/studio/timeline/keyframes.mobile"
import { useMasterTimeline } from "@/components/studio/timeline/use-master-timeline"

const StudioCanvas = dynamic(() => import("@/components/studio/studio-canvas"), { ssr: false })

const MOBILE = "(max-width: 767px)"
function useIsMobile() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(MOBILE)
      m.addEventListener("change", cb)
      return () => m.removeEventListener("change", cb)
    },
    () => window.matchMedia(MOBILE).matches,
    () => false,
  )
}

/** Teks adegan sementara (M1B). Teks final dan readout dibangun di M1C–M6. */
const COPY: Record<SceneId, { title: string; body: string }> = {
  hero: { title: "Laptop yang kamu ukur.", body: "Ceritakan harimu. SPECO menerjemahkannya jadi spek minimum." },
  ukur: { title: "Setiap spek diukur terhadap harimu.", body: "RAM, baterai, bobot, dan port, dalam bahasa harimu." },
  profil: { title: "Kamu yang mana?", body: "Pilih profil, jarum kebutuhan ikut bergeser." },
  showroom: { title: "Laptop yang lolos ukur.", body: "Kartu produk asli sejajar dengan meja di bangku." },
  bandingkan: { title: "Dua laptop, satu skala.", body: "Ukuran layar dan bodi dibandingkan apa adanya." },
  ajakan: { title: "Mulai dari budget.", body: "Rel ukur ini menjadi slider budget yang sesungguhnya." },
}

export function StudioDemo() {
  const quality = useStudioQuality()
  const isMobile = useIsMobile()
  if (quality === null) return <StaticHero isMobile={isMobile} />
  if (quality === "static") return <StaticStudio isMobile={isMobile} />
  return <LiveStudio quality={quality} isMobile={isMobile} />
}

function StaticHero({ isMobile }: { isMobile: boolean }) {
  return (
    <div className="relative h-svh overflow-hidden">
      <Image
        src={isMobile ? "/studio/hero-mobile.webp" : "/studio/hero-desktop.webp"}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
    </div>
  )
}

function LiveStudio({ quality, isMobile }: { quality: Exclude<StudioQuality, "static">; isMobile: boolean }) {
  const container = useRef<HTMLDivElement>(null)
  const fps = useRef<HTMLSpanElement>(null)
  const pText = useRef<HTMLSpanElement>(null)
  const [scene, setScene] = useState<SceneId>("hero")
  const [ready, setReady] = useState(false)
  const { scrollToScene } = useMasterTimeline(container, { enabled: true })
  const timeline = isMobile ? mobileTimeline : desktopTimeline

  useEffect(
    () =>
      onClock((c) => {
        if (pText.current) pText.current.textContent = c.p.toFixed(3)
        setScene((prev) => (prev === c.scene ? prev : c.scene))
      }),
    [],
  )
  const onReady = useCallback(() => setReady(true), [])
  const onFps = useCallback((n: number | null) => {
    if (fps.current) fps.current.textContent = n === null ? "diam" : String(n)
  }, [])

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 md:px-8">
        <span className="font-semibold tracking-tight">SPECO</span>
        <button
          type="button"
          onClick={() => scrollToScene("ajakan")}
          className="inline-flex h-11 items-center rounded-full bg-lab-ink px-5 text-sm font-medium text-white transition-transform hover:bg-black active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pointer"
        >
          Lewati ke budget
        </button>
      </header>

      <div ref={container} className="relative" style={{ height: "1000svh" }}>
        <div className="sticky top-0 h-svh overflow-hidden">
          {/* Render diam di posisi yang sama sampai Canvas + GLB siap: tidak ada pergeseran tata letak. */}
          <Image
            src={isMobile ? "/studio/hero-mobile.webp" : "/studio/hero-desktop.webp"}
            alt=""
            fill
            priority
            sizes="100vw"
            className={`object-cover transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`}
          />
          <div className="absolute inset-0">
            <StudioCanvas timeline={timeline} quality={quality} onReady={onReady} onFps={onFps} />
          </div>

          {SCENES.map((s, i) => (
            <section
              key={s.id}
              data-scene={s.id}
              aria-label={s.label}
              className="pointer-events-none absolute inset-x-0 top-[12svh] px-5 md:top-[9svh] md:px-[5.5vw]"
              style={i === 0 ? undefined : { visibility: "hidden" }}
            >
              <h2
                className={
                  i === 0
                    ? "max-w-[16ch] text-[13vw] leading-[0.98] font-bold tracking-[-0.035em] md:max-w-none md:text-[min(6.4vw,104px)]"
                    : "max-w-[16ch] text-[9vw] leading-[1.02] font-bold tracking-[-0.03em] md:max-w-[13ch] md:text-[min(3.6vw,56px)]"
                }
              >
                {COPY[s.id].title}
              </h2>
              <p className="mt-4 max-w-[34ch] text-base text-lab-soft md:text-lg">{COPY[s.id].body}</p>
            </section>
          ))}

          <dl
            aria-label="Diagnostik studio"
            className="absolute right-3 bottom-3 z-20 grid grid-cols-[auto_auto] gap-x-3 rounded-lg bg-white/90 px-3 py-2 font-lab-mono text-xs tabular-nums md:right-6 md:bottom-6"
          >
            <dt className="text-lab-soft">p</dt>
            <dd>
              <span ref={pText}>0.000</span>
            </dd>
            <dt className="text-lab-soft">adegan</dt>
            <dd>{scene}</dd>
            <dt className="text-lab-soft">fps</dt>
            <dd>
              <span ref={fps}>–</span>
            </dd>
            <dt className="text-lab-soft">mode</dt>
            <dd>
              {quality} · {isMobile ? "HP" : "desktop"}
            </dd>
          </dl>
        </div>
      </div>

      <section className="flex min-h-svh flex-col items-start justify-center gap-4 px-5 md:px-[5.5vw]">
        <h2 className="text-4xl font-bold tracking-tight md:text-6xl">Sesudah landing</h2>
        <p className="max-w-[52ch] text-lab-soft">
          Penanda akhir uji M1B: panggung berhenti menempel dan halaman lanjut seperti biasa. Di M6, posisi ini
          menjadi serah terima ke slider budget yang asli.
        </p>
      </section>
    </>
  )
}

/** Mode static (reduced motion, Save-Data, tanpa WebGL2): tanpa Canvas, tanpa pin, teks sama. */
function StaticStudio({ isMobile }: { isMobile: boolean }) {
  const frames: Partial<Record<SceneId, string>> = {
    hero: isMobile ? "/studio/hero-mobile.webp" : "/studio/hero-desktop.webp",
    ukur: isMobile ? "/studio/ukur-mobile.webp" : "/studio/ukur-desktop.webp",
  }
  return (
    <>
      {SCENES.map((s) => (
        <section key={s.id} aria-label={s.label} className="relative flex min-h-svh flex-col overflow-hidden">
          {frames[s.id] ? (
            <Image src={frames[s.id]!} alt="" fill sizes="100vw" className="object-cover" priority={s.id === "hero"} />
          ) : null}
          <div className="relative px-5 pt-[12svh] md:px-[5.5vw] md:pt-[9svh]">
            <h2 className="max-w-[16ch] text-[13vw] leading-[0.98] font-bold tracking-[-0.035em] md:max-w-none md:text-[min(6.4vw,104px)]">
              {COPY[s.id].title}
            </h2>
            <p className="mt-4 max-w-[38ch] text-base text-lab-soft md:text-lg">{COPY[s.id].body}</p>
            {!frames[s.id] ? (
              <p className="mt-6 text-sm text-lab-soft">Render diam adegan ini dibuat di M7.</p>
            ) : null}
          </div>
        </section>
      ))}
    </>
  )
}
