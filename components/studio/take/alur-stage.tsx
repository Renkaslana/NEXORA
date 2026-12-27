"use client"

import { PauseIcon, PlayIcon } from "@phosphor-icons/react"
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import Link from "next/link"
import { useRef, useState, type ReactNode } from "react"
import type { LandingProfile } from "@/lib/api"
import "../landing/landing-sections.css"
import { PersonaCopy, WORLDS } from "../persona/persona-stage"
import "../persona/persona-stage.css"
import { AnggaranWeb, PilihanWeb } from "./alur-web"
import "./alur.css"
import { SPAN, TakePlayer, type TakeState } from "./take-player"
import { TEARDOWN_POINTS } from "./teardown-points"

/**
 * Draf paruh kedua landing: laptop Kantor dibedah menjadi kebutuhan, bagian web biasa (anggaran, pilihan) naik
 * menutupinya, lalu terbuka lagi ke CTA 3D tempat lapisan yang sama terpasang kembali. Gambar: landing_take.py.
 */
const FRAMES_SVH = SPAN * 2
const KANTOR = WORLDS.find((w) => w.id === "kantor")!
const START: TakeState = { text: -1, rest: false }

function PauseButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="ps-pause" onClick={onToggle} aria-label={paused ? "Putar gerak latar" : "Jeda gerak latar"}>
      {paused ? <PlayIcon size={18} weight="fill" /> : <PauseIcon size={18} weight="fill" />}
    </button>
  )
}

type Part = { id: keyof typeof TEARDOWN_POINTS; label: string; value: string; why: string }

function partsOf(needs: LandingProfile["needs"]): Part[] {
  return [
    { id: "prosesor", label: "Grafis", value: needs.vramGb > 0 ? `${needs.vramGb} GB` : "Bawaan prosesor", why: needs.vramGb > 0 ? "game dan render" : "dokumen dan rapat" },
    { id: "ram", label: "RAM", value: `${needs.ramGb} GB`, why: "banyak aplikasi terbuka" },
    { id: "ssd", label: "SSD", value: `${needs.storageGb} GB`, why: "berkas kerja" },
    { id: "baterai", label: "Baterai", value: `${needs.batteryWh} Wh`, why: "rapat tanpa colokan" },
  ]
}

/** Tinggi label (piksel gambar) dan titik belok garisnya, disusun supaya tidak ada garis yang bersilangan. */
const LINES: Record<Part["id"], { y: number; bend: number }> = {
  prosesor: { y: 630, bend: 1365 },
  ram: { y: 745, bend: 1221 },
  ssd: { y: 860, bend: 1190 },
  baterai: { y: 975, bend: 1064 },
}

function Bedah({ active, rest, needs }: { active: boolean; rest: boolean; needs: LandingProfile["needs"] }) {
  const parts = partsOf(needs)
  return (
    <section aria-label="Isi laptop" inert={!active} data-active={active} className="ls-scene al-bedah">
      <svg aria-hidden viewBox="0 0 1920 1200" preserveAspectRatio="xMidYMid slice" className="al-lines" data-show={active && rest}>
        {parts.map((p, i) => {
          const [x, y] = TEARDOWN_POINTS[p.id]
          const l = LINES[p.id]
          return (
            <g key={p.id} style={{ "--i": i } as React.CSSProperties}>
              <polyline pathLength={1} points={`${x},${y} ${l.bend},${l.y} 1470,${l.y}`} />
              <circle cx={x} cy={y} r={7} />
              <text x={1486} y={l.y + 2} className="al-value">
                {p.value}
              </text>
              <text x={1486} y={l.y + 36} className="al-label">
                {p.label}, {p.why}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="ls-copy">
        <h2 className="ls-title">Kebutuhanmu menentukan isinya</h2>
        <p className="ls-body">SPECO menerjemahkan caramu bekerja menjadi komponen. Contoh: profil Kantor.</p>
      </div>
      <dl className="al-parts">
        {parts.map((p) => (
          <div key={p.id}>
            <dt>{p.label}</dt>
            <dd>{p.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Cta({ active }: { active: boolean }) {
  return (
    <section aria-label="Mulai" inert={!active} data-active={active} className="ls-scene al-cta">
      <div className="ls-copy">
        <h2 className="ls-title">Siap menemukan laptop idealmu?</h2>
        <p className="ls-body">Jawab lima pertanyaan. SPECO menyusun laptop yang cocok dengan kebutuhan dan anggaranmu, beserta alasannya.</p>
        <div className="ls-actions">
          <Link href="/rekomendasi/budget" className="ls-cta">
            Mulai rekomendasi
          </Link>
          <Link href="/katalog" className="ls-link">
            Jelajahi katalog
          </Link>
        </div>
      </div>
    </section>
  )
}

function Atas({ profile, children }: { profile: LandingProfile; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const cover = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<TakeState>(START)
  const [paused, setPaused] = useState(false)
  const still = useReducedMotion()
  // Panggung mundur dan meredup saat bagian anggaran naik menutupinya.
  const { scrollYProgress } = useScroll({ target: cover, offset: ["start end", "start start"] })
  const scale = useTransform(scrollYProgress, [0, 1], [1, still ? 1 : 0.92])
  const shade = useTransform(scrollYProgress, [0, 1], [0, 0.6])
  return (
    <>
      <div ref={root} style={{ height: `${200 + FRAMES_SVH}svh` }}>
        <div className="ps-stage ls-stage">
          <motion.div className="al-inner" style={{ scale }}>
            <TakePlayer root={root} base="/studio/take/atas" stations={2} after={100} paused={paused} onState={setState} />
            <PersonaCopy world={KANTOR} profile={profile} active={state.text === 0} />
            <Bedah active={state.text === 1} rest={state.rest} needs={profile.needs} />
            <PauseButton paused={paused} onToggle={() => setPaused((v) => !v)} />
          </motion.div>
          <motion.div aria-hidden className="al-shade" style={{ opacity: shade }} />
        </div>
      </div>
      <div ref={cover} className="al-web">
        {children}
      </div>
    </>
  )
}

function Bawah() {
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<TakeState>(START)
  const [paused, setPaused] = useState(false)
  return (
    <div ref={root} className="al-below" style={{ height: `${200 + FRAMES_SVH}svh` }}>
      <div className="ps-stage ls-stage">
        <TakePlayer root={root} base="/studio/take/bawah" stations={2} before={100} firstLoop={1} paused={paused} onState={setState} />
        <Cta active={state.text === 1} />
        <PauseButton paused={paused} onToggle={() => setPaused((v) => !v)} />
      </div>
    </div>
  )
}

export function AlurStage({ profiles }: { profiles: LandingProfile[] }) {
  const profile = profiles.find((p) => p.id === "kantor")
  if (!profile) return null
  return (
    <>
      <Atas profile={profile}>
        <AnggaranWeb />
        <PilihanWeb />
      </Atas>
      <Bawah />
    </>
  )
}
