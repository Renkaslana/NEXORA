"use client"

import { PauseIcon, PlayIcon } from "@phosphor-icons/react"
import { useCallback, useRef, useState } from "react"
import type { LandingProfile } from "@/lib/api"
import { PersonaPlayer, SPAN, worldFrame, type PlayerState } from "../persona/persona-player"
import { PersonaCopy, WORLDS } from "../persona/persona-stage"
import { Anggaran, Bandingkan, Mulai, Pembuka, Penutup, Rekomendasi } from "./landing-sections"

/**
 * Seluruh landing dalam satu panggung: layar tiap laptop berisi bagian berikutnya dan kamera terbang masuk ke sana.
 * Urutan harus sama dengan ORDER di scripts/blender/landing_scenes.py; "mulai" adalah layar terakhir yang sudah penuh.
 */
const SECTIONS = ["pembuka", ...WORLDS.map((w) => w.id), "rekomendasi", "bandingkan", "anggaran", "penutup", "mulai"]
const LABELS: Record<string, string> = {
  pembuka: "Pembuka",
  gamer: "Gamer",
  kreator: "Kreator",
  mahasiswa: "Mahasiswa",
  kantor: "Kantor",
  rekomendasi: "Rekomendasi",
  bandingkan: "Bandingkan",
  anggaran: "Anggaran",
  penutup: "Mulai",
  mulai: "Pertanyaan pertama",
}
/** Bingkai laptop pembuka yang membuka mengikuti scroll; sama dengan LEAD di landing_scenes.py. */
const LEAD = 72
const LAST = LEAD + SPAN * (SECTIONS.length - 1)
const FRAME_SVH = 2

export function LandingStage({ profiles }: { profiles: LandingProfile[] }) {
  const root = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [{ world, text }, setState] = useState<PlayerState>({ world: 0, text: 0 })
  const [paused, setPaused] = useState(false)
  const persona = world - 1
  const inPersona = persona >= 0 && persona < WORLDS.length
  const at = SECTIONS[text]

  const goTo = useCallback((i: number) => {
    const el = root.current
    if (!el || i < 0 || i >= SECTIONS.length) return
    const top = el.getBoundingClientRect().top + window.scrollY
    // Posisi scroll pindah seketika; pemutar yang mengejarnya dengan laju sendiri, jadi terbangnya selalu terlihat.
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * worldFrame(i, LAST, LEAD), behavior: "instant" })
  }, [])

  return (
    <div ref={root} style={{ height: `${100 + LAST * FRAME_SVH}svh` }}>
      <div
        className="ps-stage ls-stage"
        onTouchStart={(e) => {
          touch.current = inPersona ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
        }}
        onTouchEnd={(e) => {
          const from = touch.current
          touch.current = null
          if (!from) return
          const dx = e.changedTouches[0].clientX - from.x
          const dy = e.changedTouches[0].clientY - from.y
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(world + (dx < 0 ? 1 : -1))
        }}
      >
        <nav aria-label="Lompat ke bagian" className="ls-jump">
          {SECTIONS.map((id, i) => (
            <button key={id} type="button" onClick={() => goTo(i)} aria-current={i === world ? "true" : undefined}>
              {LABELS[id]}
            </button>
          ))}
        </nav>

        {SECTIONS.slice(0, -1).map((id, i) =>
          // Gambar diam sebagai alas dan untuk reduced motion: hanya bagian yang dekat yang dimuat.
          Math.abs(i - world) <= 1 ? (
            <picture
              key={id}
              className="ps-world"
              data-state={i < world ? "past" : i === world ? "active" : "next"}
              // Selalu di bawah kanvas (z 8): di atasnya, gambar diam menutupi animasi.
              style={{ zIndex: i < world ? 3 : i === world ? 2 : 1 }}
            >
              <source media="(min-width: 768px) and (min-aspect-ratio: 1/1)" srcSet={`/studio/landing/${id}-desktop.webp`} />
              {/* Sudah WebP per perangkat; pengoptimal gambar hanya menambah kompresi kedua. */}
              <img src={`/studio/landing/${id}-mobile.webp`} alt="" fetchPriority={i === 0 ? "high" : "auto"} />
            </picture>
          ) : null,
        )}

        <PersonaPlayer root={root} base="/studio/landing" worlds={SECTIONS.length} last={LAST} lead={LEAD} paused={paused} onState={setState} />

        <div aria-hidden className="ls-ignite" />
        <Pembuka active={at === "pembuka"} />
        {WORLDS.map((w) => (
          <PersonaCopy key={w.id} world={w} profile={profiles.find((p) => p.id === w.id)} active={at === w.id} />
        ))}
        <Rekomendasi active={at === "rekomendasi"} />
        <Bandingkan active={at === "bandingkan"} />
        <Anggaran active={at === "anggaran"} />
        <Penutup active={at === "penutup"} />
        <Mulai active={at === "mulai"} />

        <nav aria-label="Pilih persona" className="ps-nav" data-show={inPersona} inert={!inPersona}>
          {WORLDS.map((w, i) => (
            <button key={w.id} type="button" onClick={() => goTo(i + 1)} aria-current={i === persona ? "true" : undefined}>
              <span aria-hidden className="ps-dot" style={{ background: w.dot }} />
              {LABELS[w.id]}
            </button>
          ))}
        </nav>
        {at === "mulai" ? null : (
          <button type="button" className="ps-pause" onClick={() => setPaused((v) => !v)} aria-label={paused ? "Putar gerak latar" : "Jeda gerak latar"}>
            {paused ? <PlayIcon size={18} weight="fill" /> : <PauseIcon size={18} weight="fill" />}
          </button>
        )}
      </div>
    </div>
  )
}
