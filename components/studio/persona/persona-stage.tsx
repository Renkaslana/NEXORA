"use client"

import { PauseIcon, PlayIcon } from "@phosphor-icons/react"
import Link from "next/link"
import { useCallback, useRef, useState } from "react"
import type { LandingProfile, LandingProfileId } from "@/lib/api"
import { HOLD, PersonaPlayer, SPAN, worldFrame, type PlayerState } from "./persona-player"
import "./persona-stage.css"

/**
 * Contoh "Satu laptop, banyak dunia": laptop dan kamera sama di tiap persona, dunianya yang berganti.
 *
 * Satu sumber urutan: posisi scroll. Klik nama, tombol panah, dan geser di HP semuanya menggulir ke adegannya.
 * Gerak: sekuens render Blender (persona-player). Layar laptop berubah menjadi dunia berikutnya, kamera terbang masuk,
 * dan bingkai terakhirnya sama dengan bingkai pertama dunia itu. Teks memakai waktu sendiri, tidak ditarik scroll.
 * prefers-reduced-motion atau sekuens belum siap: gambar diam per dunia yang berganti dengan pudar.
 */
export const WORLDS: { id: LandingProfileId; line: string; dot: string }[] = [
  { id: "gamer", line: "Game berat, frame rate tinggi.", dot: "#ff3d12" },
  { id: "kreator", line: "Edit video dan desain, warna yang akurat.", dot: "#e6296f" },
  { id: "mahasiswa", line: "Skripsi, banyak tab, sesekali coding.", dot: "#f0b429" },
  { id: "kantor", line: "Laporan seharian, rapat tanpa jeda.", dot: "#4f7cff" },
]

/** Tinggi scroll per dunia: diam lalu terbang. */
const SPAN_SVH = SPAN * 3
const LAST = SPAN * (WORLDS.length - 1) + HOLD

const src = (id: string, device: "desktop" | "mobile") => `/studio/persona/${id}-${device}.webp`

export function PersonaCopy({ world, profile, active }: { world: (typeof WORLDS)[number]; profile?: LandingProfile; active: boolean }) {
  if (!profile) return null
  const n = profile.needs
  const specs = [
    { value: `${n.ramGb} GB`, label: "RAM" },
    n.vramGb > 0 ? { value: `${n.vramGb} GB`, label: "Memori grafis" } : { value: `${n.batteryWh} Wh`, label: "Baterai" },
    { value: `${n.storageGb} GB`, label: "SSD" },
  ]
  return (
    <section aria-label={`Laptop untuk ${profile.label}`} inert={!active} className="ps-copy" data-active={active}>
      <h2 className="ps-title">
        <span className="ps-mask">
          <span>{profile.label}</span>
        </span>
      </h2>
      <p className="ps-line">{world.line}</p>
      <p className="ps-note">Kebutuhan minimum (nilai contoh)</p>
      <dl className="ps-specs">
        {specs.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/rekomendasi/budget" className="ps-cta">
        Cari laptop {profile.label}
      </Link>
    </section>
  )
}

export function PersonaStage({ profiles }: { profiles: LandingProfile[] }) {
  const root = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [state, setState] = useState<PlayerState>({ world: 0, text: 0, end: false })
  const { world: active, text } = state
  const [paused, setPaused] = useState(false)

  const goTo = useCallback((i: number) => {
    const el = root.current
    if (!el || i < 0 || i >= WORLDS.length) return
    const top = el.getBoundingClientRect().top + window.scrollY
    // Posisi scroll pindah seketika; pemutar yang mengejarnya dengan laju sendiri, jadi terbangnya selalu terlihat.
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * worldFrame(i, LAST), behavior: "instant" })
  }, [])

  return (
    <div ref={root} style={{ height: `${100 + (WORLDS.length - 1) * SPAN_SVH}svh` }}>
      <div
        className="ps-stage"
        onTouchStart={(e) => {
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        }}
        onTouchEnd={(e) => {
          const from = touch.current
          touch.current = null
          if (!from) return
          const dx = e.changedTouches[0].clientX - from.x
          const dy = e.changedTouches[0].clientY - from.y
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(active + (dx < 0 ? 1 : -1))
        }}
      >
        {WORLDS.map((w, i) => (
          <picture
            key={w.id}
            className="ps-world"
            data-state={i < active ? "past" : i === active ? "active" : "next"}
            style={{ zIndex: WORLDS.length - i }}
          >
            <source media="(min-width: 768px) and (min-aspect-ratio: 1/1)" srcSet={src(w.id, "desktop")} />
            {/* Sudah WebP per perangkat; pengoptimal gambar hanya menambah kompresi kedua. */}
            <img src={src(w.id, "mobile")} alt="" fetchPriority={i === 0 ? "high" : "auto"} />
          </picture>
        ))}

        <PersonaPlayer root={root} base="/studio/persona" worlds={WORLDS.length} last={LAST} paused={paused} onState={setState} />

        {WORLDS.map((w, i) => (
          <PersonaCopy key={w.id} world={w} profile={profiles.find((p) => p.id === w.id)} active={i === text} />
        ))}

        <nav aria-label="Pilih persona" className="ps-nav">
          {WORLDS.map((w, i) => (
            <button
              key={w.id}
              type="button"
              onClick={() => goTo(i)}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
                const next = i + step
                if (!step || next < 0 || next >= WORLDS.length) return
                e.preventDefault()
                goTo(next)
                ;(e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus({ preventScroll: true })
              }}
              aria-current={i === active ? "true" : undefined}
            >
              <span aria-hidden className="ps-dot" style={{ background: w.dot }} />
              {profiles.find((p) => p.id === w.id)?.label}
            </button>
          ))}
        </nav>
        <button type="button" className="ps-pause" onClick={() => setPaused((v) => !v)} aria-label={paused ? "Putar gerak latar" : "Jeda gerak latar"}>
          {paused ? <PlayIcon size={18} weight="fill" /> : <PauseIcon size={18} weight="fill" />}
        </button>
      </div>
    </div>
  )
}
