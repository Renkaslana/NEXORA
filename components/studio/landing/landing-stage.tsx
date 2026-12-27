"use client"

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import { useCallback, useRef, useState } from "react"
import type { LandingProfile } from "@/lib/api"
import { PersonaPlayer, SPAN, worldFrame, type PlayerState } from "../persona/persona-player"
import { PersonaCopy, WORLDS } from "../persona/persona-stage"
import { Bawah, Bedah, FRAMES_SVH, PauseButton, START } from "../take/alur-stage"
import { AnggaranWeb } from "../take/alur-web"
import { TakePlayer, type TakeState } from "../take/take-player"
import { LandingNav } from "./landing-nav"
import { Pembuka } from "./landing-sections"

/**
 * Seluruh landing: laptop pembuka membuka lalu kamera terbang dari dunia ke dunia sampai Kantor (PersonaPlayer),
 * laptop Kantor dibedah (TakePlayer), halaman anggaran naik menutupinya, lalu CTA di gerbang senja.
 * Kedua pemutar berbagi satu panggung sticky dan serah-terima di bingkai yang sama, jadi tidak ada sambungan terlihat.
 */
const SECTIONS = ["pembuka", ...WORLDS.map((w) => w.id)]
const LABELS: Record<string, string> = { pembuka: "Pembuka", gamer: "Gamer", kreator: "Kreator", mahasiswa: "Mahasiswa", kantor: "Kantor" }
const KANTOR = SECTIONS.length - 1
const LAST = SPAN * KANTOR
const FLIGHT_SVH = LAST * 2

export function LandingStage({ profiles }: { profiles: LandingProfile[] }) {
  const flight = useRef<HTMLDivElement>(null)
  const teardown = useRef<HTMLDivElement>(null)
  const web = useRef<HTMLDivElement>(null)
  const below = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [{ world, text, end }, setState] = useState<PlayerState>({ world: 0, text: 0, end: false })
  const [take, setTake] = useState<TakeState>(START)
  const [paused, setPaused] = useState(false)
  const persona = world - 1
  const second = take.away || (end && text === KANTOR)
  const at = take.away ? (take.text === 0 ? "kantor" : "") : SECTIONS[text]
  const inPersona = persona >= 0 && (!take.away || take.text === 0)
  const office = profiles.find((p) => p.id === "kantor")

  // Panggung mundur dan meredup saat halaman anggaran naik menutupinya.
  const still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: web, offset: ["start end", "start start"] })
  const scale = useTransform(scrollYProgress, [0, 1], [1, still ? 1 : 0.92])
  const shade = useTransform(scrollYProgress, [0, 1], [0, 0.6])

  // Posisi scroll pindah seketika; pemutar yang mengejarnya dengan laju sendiri, jadi terbangnya selalu terlihat.
  const jump = (top: number) => window.scrollTo({ top, behavior: "instant" })
  const topOf = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY
  const goTo = useCallback((i: number) => {
    const el = flight.current
    if (!el || i < 0 || i >= SECTIONS.length) return
    jump(topOf(el) + (el.offsetHeight - window.innerHeight) * worldFrame(i, LAST))
  }, [])
  const goLater = (to: "bedah" | "anggaran" | "mulai") => {
    // Akhir bagian CTA, bukan akhir halaman: di bawahnya masih ada footer.
    if (to === "mulai" && below.current) jump(topOf(below.current) + below.current.offsetHeight - window.innerHeight)
    else if (to === "anggaran" && web.current) jump(topOf(web.current))
    else if (teardown.current) jump(topOf(teardown.current) + (window.innerHeight * FRAMES_SVH) / 100)
  }

  return (
    <>
      <LandingNav web={web} />
      <div className="relative" style={{ height: `${200 + FLIGHT_SVH + FRAMES_SVH}svh` }}>
        <div ref={flight} aria-hidden className="ls-range-mark" style={{ top: 0, height: `${100 + FLIGHT_SVH}svh` }} />
        <div ref={teardown} aria-hidden className="ls-range-mark" style={{ top: `${FLIGHT_SVH}svh`, height: `${200 + FRAMES_SVH}svh` }} />
        {/* Tujuan tautan "Cara Kerja": bagian isi laptop, dengan kamera sudah berhenti. */}
        <div id="cara-kerja" aria-hidden className="ls-range-mark" style={{ top: `${FLIGHT_SVH + FRAMES_SVH}svh` }} />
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
              <button key={id} type="button" onClick={() => goTo(i)} aria-current={at === id ? "true" : undefined}>
                {LABELS[id]}
              </button>
            ))}
            <button type="button" onClick={() => goLater("bedah")}>
              Isi laptop
            </button>
            <button type="button" onClick={() => goLater("anggaran")}>
              Anggaran
            </button>
            <button type="button" onClick={() => goLater("mulai")}>
              Mulai
            </button>
          </nav>

          <motion.div className="al-inner" style={{ scale }}>
            {SECTIONS.map((id, i) =>
              // Gambar diam sebagai alas dan untuk reduced motion: hanya bagian yang dekat yang dimuat.
              Math.abs(i - world) <= 1 ? (
                <picture
                  key={id}
                  className="ps-world"
                  data-state={i < world ? "past" : i === world ? "active" : "next"}
                  // Selalu di bawah kanvas (z 8): di atasnya, gambar diam menutupi animasi.
                  style={{ zIndex: i < world ? 3 : i === world ? 2 : 1 }}
                >
                  <source media="(min-width: 768px) and (min-aspect-ratio: 1/1)" srcSet={`/studio/film/diam/${id}-desktop.webp`} />
                  {/* Sudah WebP per perangkat; pengoptimal gambar hanya menambah kompresi kedua. */}
                  <img src={`/studio/film/diam/${id}-mobile.webp`} alt="" fetchPriority={i === 0 ? "high" : "auto"} />
                </picture>
              ) : null,
            )}

            <PersonaPlayer root={flight} base="/studio/film/{tier}/terbang" worlds={SECTIONS.length} last={LAST} opening paused={paused} held={take.away} onState={setState} />
            <div className="ls-second" data-show={second}>
              <TakePlayer root={teardown} base="/studio/film/{tier}/atas" stations={2} after={100} whole paused={paused} held={!end} onState={setTake} />
            </div>

            <div aria-hidden className="ls-ignite" />
            <Pembuka active={at === "pembuka"} />
            {WORLDS.map((w) => (
              <PersonaCopy key={w.id} world={w} profile={profiles.find((p) => p.id === w.id)} active={at === w.id} />
            ))}
            {office ? <Bedah active={take.away && take.text === 1} rest={take.rest} needs={office.needs} /> : null}

            <nav aria-label="Pilih persona" className="ps-nav" data-show={inPersona} inert={!inPersona}>
              {WORLDS.map((w, i) => (
                <button key={w.id} type="button" onClick={() => goTo(i + 1)} aria-current={i === persona ? "true" : undefined}>
                  <span aria-hidden className="ps-dot" style={{ background: w.dot }} />
                  {LABELS[w.id]}
                </button>
              ))}
            </nav>
            <PauseButton paused={paused} onToggle={() => setPaused((v) => !v)} />
          </motion.div>
          <motion.div aria-hidden className="al-shade" style={{ opacity: shade }} />
        </div>
      </div>
      <div ref={web} className="al-web">
        <AnggaranWeb />
      </div>
      <div ref={below} className="al-below">
        <Bawah />
      </div>
    </>
  )
}
