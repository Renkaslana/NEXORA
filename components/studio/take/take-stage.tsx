"use client"

import { PauseIcon, PlayIcon } from "@phosphor-icons/react"
import { useRef, useState } from "react"
import type { LandingProfile } from "@/lib/api"
import { Anggaran, Bandingkan, Mulai, Penutup, Rekomendasi } from "../landing/landing-sections"
import { PersonaCopy, WORLDS } from "../persona/persona-stage"
import "../persona/persona-stage.css"
import { SPAN, TakePlayer, type TakeState } from "./take-player"
import "./take-stage.css"

/**
 * Draf paruh kedua landing. Urutannya mengikuti cara kerja SPECO: kebutuhan, anggaran, satu yang cocok beserta
 * alasannya, bandingkan, lalu mulai. Urutan harus sama dengan stasiun di scripts/blender/landing_take.py.
 */
const SECTIONS = [
  { id: "kantor", label: "Kantor" },
  { id: "anggaran", label: "Anggaran" },
  { id: "rekomendasi", label: "Rekomendasi" },
  { id: "bandingkan", label: "Bandingkan" },
  { id: "penutup", label: "Mulai" },
  { id: "mulai", label: "Pertanyaan pertama" },
]
const FRAME_SVH = 1.8
const KANTOR = WORLDS.find((w) => w.id === "kantor")!

export function TakeStage({ profiles }: { profiles: LandingProfile[] }) {
  const root = useRef<HTMLDivElement>(null)
  const [{ text, rest }, setState] = useState<TakeState>({ text: -1, rest: false })
  const [paused, setPaused] = useState(false)
  const at = SECTIONS[text]?.id

  const goTo = (i: number) => {
    const el = root.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * i) / (SECTIONS.length - 1), behavior: "instant" })
  }

  return (
    <div ref={root} style={{ height: `${100 + (SECTIONS.length - 1) * SPAN * FRAME_SVH}svh` }}>
      <div className="ps-stage ls-stage tk-stage" data-rest={rest}>
        <nav aria-label="Lompat ke bagian" className="ls-jump">
          {SECTIONS.map((s, i) => (
            <button key={s.id} type="button" onClick={() => goTo(i)} aria-current={i === text ? "true" : undefined}>
              {s.label}
            </button>
          ))}
        </nav>
        <TakePlayer root={root} stations={SECTIONS.length} paused={paused} onState={setState} />
        <PersonaCopy world={KANTOR} profile={profiles.find((p) => p.id === "kantor")} active={at === "kantor"} />
        <Anggaran active={at === "anggaran"} />
        <Rekomendasi active={at === "rekomendasi"} />
        <Bandingkan active={at === "bandingkan"} />
        <Penutup active={at === "penutup"} />
        <Mulai active={at === "mulai"} />
        {at === "mulai" ? null : (
          <button type="button" className="ps-pause" onClick={() => setPaused((v) => !v)} aria-label={paused ? "Putar gerak latar" : "Jeda gerak latar"}>
            {paused ? <PlayIcon size={18} weight="fill" /> : <PauseIcon size={18} weight="fill" />}
          </button>
        )}
      </div>
    </div>
  )
}
