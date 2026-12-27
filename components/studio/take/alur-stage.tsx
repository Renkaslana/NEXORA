"use client"

import { PauseIcon, PlayIcon } from "@phosphor-icons/react"
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import Link from "next/link"
import { useRef, useState, type ReactNode } from "react"
import type { LandingProfile } from "@/lib/api"
import "../landing/landing-sections.css"
import { PersonaCopy, WORLDS } from "../persona/persona-stage"
import "../persona/persona-stage.css"
import { AnggaranWeb } from "./alur-web"
import "./alur.css"
import { Gate } from "./gate"
import { SPAN, TakePlayer, type TakeState } from "./take-player"
import { TEARDOWN_POINTS, type PartId } from "./teardown-points"

/**
 * Draf paruh kedua landing: laptop Kantor dibedah menjadi kebutuhan, bagian web biasa (anggaran) naik
 * menutupinya, lalu halaman itu sendiri menyempit menjadi gerbang senja tempat lapisan yang sama terpasang kembali. Gambar: landing_take.py.
 */
export const FRAMES_SVH = SPAN * 2
const KANTOR = WORLDS.find((w) => w.id === "kantor")!
export const START: TakeState = { text: -1, rest: false, away: false }

export function PauseButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="ps-pause" onClick={onToggle} aria-label={paused ? "Putar gerak latar" : "Jeda gerak latar"}>
      {paused ? <PlayIcon size={18} weight="fill" /> : <PauseIcon size={18} weight="fill" />}
    </button>
  )
}

type Part = { id: PartId; name: string; value?: string; why: string }

/** Isi laptop. Yang punya `value` berasal dari kebutuhan profil; sisanya hanya menjelaskan fungsinya. */
function partsOf(needs: LandingProfile["needs"]): Part[] {
  return [
    { id: "kipas", name: "Pendingin", why: "kipas dan pipa tembaga" },
    { id: "ssd", name: "SSD", value: `${needs.storageGb} GB`, why: "berkas kerja" },
    { id: "speaker", name: "Speaker", why: "suara rapat" },
    { id: "prosesor", name: "Prosesor", value: needs.vramGb > 0 ? `grafis ${needs.vramGb} GB` : "grafis bawaan", why: needs.vramGb > 0 ? "game dan render" : "dokumen dan rapat" },
    { id: "wifi", name: "Wi-Fi", why: "koneksi nirkabel" },
    { id: "ram", name: "RAM", value: `${needs.ramGb} GB`, why: "banyak aplikasi terbuka" },
    { id: "baterai", name: "Baterai", value: `${needs.batteryWh} Wh`, why: "rapat tanpa colokan" },
  ]
}

/**
 * Jalur garis dari komponen ke labelnya (piksel gambar, x lalu y bergantian), lewat celah antar-lapisan supaya tidak
 * melintasi komponen lain. Titik terakhir = tempat label; label di kiri rata kanan di desktop.
 */
const PATHS: Record<"desktop" | "mobile", Record<PartId, number[]>> = {
  desktop: {
    kipas: [700, 613],
    ssd: [700, 771],
    speaker: [700, 943],
    prosesor: [1132, 666, 1440, 666],
    wifi: [1440, 771],
    ram: [1131, 819, 1383, 819, 1440, 876],
    baterai: [1172, 983, 1440, 983],
  },
  mobile: {
    kipas: [172, 1141],
    ssd: [172, 1336],
    speaker: [172, 1548],
    prosesor: [556, 1216, 728, 1216],
    wifi: [728, 1336],
    ram: [555, 1385, 685, 1385, 728, 1428],
    baterai: [564, 1588, 728, 1588],
  },
}

function Callouts({ device, parts, show }: { device: "desktop" | "mobile"; parts: Part[]; show: boolean }) {
  const wide = device === "desktop"
  return (
    <svg aria-hidden viewBox={wide ? "0 0 1920 1200" : "0 0 900 1948"} preserveAspectRatio="xMidYMid slice" className={`al-lines al-lines-${device}`} data-show={show}>
      {parts.map((p, i) => {
        const [x, y] = TEARDOWN_POINTS[device][p.id]
        const path = PATHS[device][p.id]
        const [ex, ey] = path.slice(-2)
        const left = ex < x
        const tx = ex + (left ? -16 : 16)
        const detail = wide ? p.why : p.value?.replace("grafis ", "")
        return (
          <g key={p.id} style={{ "--i": i } as React.CSSProperties} textAnchor={left ? "end" : "start"}>
            <polyline pathLength={1} points={[x, y, ...path].join(" ")} />
            <circle cx={x} cy={y} r={wide ? 6 : 7} />
            <text x={tx} y={ey + (wide ? 2 : 11)} className="al-value">
              {!wide && p.id === "kipas" ? "Kipas" : p.name}
              {wide && p.value ? <tspan className="al-number">{` ${p.value}`}</tspan> : null}
            </text>
            {detail ? (
              <text x={tx} y={ey + (wide ? 34 : 47)} className="al-label">
                {detail}
              </text>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

export function Bedah({ active, rest, needs }: { active: boolean; rest: boolean; needs: LandingProfile["needs"] }) {
  const parts = partsOf(needs)
  return (
    <section aria-label="Isi laptop" inert={!active} data-active={active} className="ls-scene al-bedah">
      <Callouts device="desktop" parts={parts} show={active && rest} />
      <Callouts device="mobile" parts={parts} show={active && rest} />
      <div className="ls-copy">
        <h2 className="ls-title">Kebutuhanmu menentukan isinya</h2>
        <p className="ls-body">SPECO menerjemahkan caramu bekerja menjadi komponen. Contoh: profil Kantor.</p>
      </div>
      <dl className="sr-only">
        {parts.map((p) => (
          <div key={p.id}>
            <dt>{p.name}</dt>
            <dd>{p.value ? `${p.value}, ${p.why}` : p.why}</dd>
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
            <TakePlayer root={root} base="/studio/film/{tier}/atas" stations={2} after={100} whole paused={paused} onState={setState} />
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

/** Jatah scroll (svh) halaman persik menutup menjadi gerbang, sebelum bingkai CTA pertama. */
const GATE_SVH = 90

export function Bawah() {
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<TakeState>(START)
  const [paused, setPaused] = useState(false)
  return (
    <div ref={root} style={{ height: `${200 + GATE_SVH + FRAMES_SVH}svh` }}>
      <div className="ps-stage ls-stage">
        <TakePlayer root={root} base="/studio/film/{tier}/bawah" stations={2} before={100 + GATE_SVH} firstLoop={1} settle={false} paused={paused} onState={setState} />
        <Cta active={state.text === 1} />
        <PauseButton paused={paused} onToggle={() => setPaused((v) => !v)} />
        <Gate root={root} gateSvh={GATE_SVH} />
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
      </Atas>
      <div className="al-below">
        <Bawah />
      </div>
    </>
  )
}
