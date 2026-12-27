"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import type { LandingProfile, LandingProfileId } from "@/lib/api"
import "./persona-stage.css"

/**
 * Contoh "Satu laptop, banyak dunia": laptop dan kamera sama di tiap persona, dunianya yang berganti.
 *
 * Satu sumber urutan: posisi scroll. Klik nama, tombol panah, dan geser di HP semuanya menggulir ke adegannya.
 * Transisi "masuk ke layar": gambar yang ditinggalkan membesar ke arah layar laptop lalu memudar, dan dunia
 * berikutnya sudah siap di bawahnya, jadi layar tidak pernah kosong. Teks memakai waktu sendiri, tidak ditarik scroll.
 */
const WORLDS: { id: LandingProfileId; line: string; ink: "light" | "dark"; dot: string }[] = [
  { id: "gamer", line: "Game berat, frame rate tinggi. Kartu grafis dan pendingin yang menentukan.", ink: "light", dot: "#ff3d12" },
  { id: "kreator", line: "Edit video dan desain. Layar akurat, dan GPU yang ikut bekerja.", ink: "light", dot: "#e6296f" },
  { id: "mahasiswa", line: "Skripsi, banyak tab, sesekali coding. RAM lega dan baterai seharian.", ink: "dark", dot: "#f0b429" },
  { id: "kantor", line: "Laporan seharian, rapat tanpa jeda. Baterai dan keyboard yang utama.", ink: "light", dot: "#4f7cff" },
]

const src = (id: string, device: "desktop" | "mobile") => `/studio/persona/${id}-${device}.webp`

export function PersonaStage({ profiles }: { profiles: LandingProfile[] }) {
  const root = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const el = root.current
      if (!el) return
      const p = -el.getBoundingClientRect().top / (el.offsetHeight - window.innerHeight)
      setActive(Math.round(Math.min(1, Math.max(0, p)) * (WORLDS.length - 1)))
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  const goTo = useCallback((i: number) => {
    const el = root.current
    if (!el || i < 0 || i >= WORLDS.length) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const range = el.offsetHeight - window.innerHeight
    // Langsung ke posisinya: transisi antar-dunia sudah berjalan sendiri, jadi tidak perlu melewati dunia lain.
    window.scrollTo({ top: top + (range * i) / (WORLDS.length - 1), behavior: "instant" })
  }, [])

  const ink = WORLDS[active].ink
  return (
    <div ref={root} style={{ height: `${WORLDS.length * 100}svh` }}>
      <div
        className="ps-stage"
        data-ink={ink}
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
            <source media="(min-width: 768px)" srcSet={src(w.id, "desktop")} />
            {/* Sudah WebP per perangkat; pengoptimal gambar hanya menambah kompresi kedua. */}
            <img src={src(w.id, "mobile")} alt="" fetchPriority={i === 0 ? "high" : "auto"} />
          </picture>
        ))}

        {WORLDS.map((w, i) => {
          const profile = profiles.find((p) => p.id === w.id)
          if (!profile) return null
          const n = profile.needs
          const specs = [
            { value: `${n.ramGb} GB`, label: "RAM" },
            n.vramGb > 0 ? { value: `${n.vramGb} GB`, label: "Memori grafis" } : { value: `${n.batteryWh} Wh`, label: "Baterai" },
            { value: `${n.storageGb} GB`, label: "SSD" },
          ]
          return (
            <section
              key={w.id}
              aria-label={`Laptop untuk ${profile.label}`}
              inert={i !== active}
              className="ps-copy"
              data-active={i === active}
            >
              <h2 className="ps-title">
                <span className="ps-mask">
                  <span>{profile.label}</span>
                </span>
              </h2>
              <p className="ps-line">{w.line}</p>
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
        })}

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
      </div>
    </div>
  )
}
