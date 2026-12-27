"use client"

import { ArrowRightIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react"
import { motion, useReducedMotion } from "motion/react"
import Link from "next/link"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { getBudgetInsight, getBudgetPicks, getWizardOptions, type ShowroomPick } from "@/lib/api"
import { formatRupiah, formatRupiahShort } from "@/lib/format"
import { useProfileStore } from "@/store/profile"
import { BudgetSlider, LaptopName } from "../landing/landing-sections"

const RANGE = getWizardOptions().budgetRange
const PRESETS = [5_000_000, 8_000_000, 10_000_000, 15_000_000, 20_000_000]

/** Naik dan muncul sekali saat masuk layar. */
function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={still ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}

function Card({ laptop, index }: { laptop: ShowroomPick; index: number }) {
  return (
    <li className="al-card">
      {/* Render ilustrasi sesuai warna laptop: foto di katalog banyak yang tertukar antar-model. */}
      <img src={`/studio/take/gambar/kartu-${laptop.image.color}-${index % 3}.webp`} alt="" loading="lazy" width={640} height={440} />
      <div>
        <h3>
          <Link href={`/laptop/${laptop.slug}`}>
            <LaptopName name={laptop.name} />
          </Link>
        </h3>
        <p className="al-price">{formatRupiah(laptop.priceIdr)}</p>
        <p className="al-specs">
          {laptop.specs[0]}, {laptop.specs[1]}
        </p>
        <p className="al-met">
          Memenuhi {laptop.needsMet} dari {laptop.needsTotal} kebutuhan Kantor
        </p>
      </div>
    </li>
  )
}

function Shelf({ picks }: { picks: ShowroomPick[] }) {
  const list = useRef<HTMLUListElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const key = picks.map((p) => p.slug).join()

  useEffect(() => {
    const el = list.current
    if (!el) return
    const check = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft > el.scrollWidth - el.clientWidth - 8 })
    el.scrollTo({ left: 0 })
    check()
    el.addEventListener("scroll", check, { passive: true })
    const size = new ResizeObserver(check)
    size.observe(el)
    return () => {
      el.removeEventListener("scroll", check)
      size.disconnect()
    }
  }, [key])

  const move = (dir: number) => {
    const el = list.current
    const card = el?.firstElementChild
    if (el && card) el.scrollBy({ left: dir * (card.clientWidth + 16), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  return (
    <div className="al-shelf">
      <ul ref={list}>
        {picks.map((p, i) => (
          <Card key={p.slug} laptop={p} index={i} />
        ))}
      </ul>
      {edge.start && edge.end ? null : (
        <div className="al-arrows">
          <button type="button" onClick={() => move(-1)} disabled={edge.start} aria-label="Laptop sebelumnya">
            <CaretLeftIcon size={20} weight="bold" />
          </button>
          <button type="button" onClick={() => move(1)} disabled={edge.end} aria-label="Laptop berikutnya">
            <CaretRightIcon size={20} weight="bold" />
          </button>
        </div>
      )}
    </div>
  )
}

export function AnggaranWeb() {
  const budget = useProfileStore((s) => s.profile.budget.max)
  const setBudget = useProfileStore((s) => s.setBudget)
  const { laptopCount } = getBudgetInsight(budget)
  const picks = getBudgetPicks("kantor", budget)
  return (
    <section aria-label="Anggaran" className="al-budget">
      <div className="al-budget-top">
        <Rise>
          <h2 className="ls-title">Tentukan batas anggaranmu</h2>
          <p className="ls-body">Geser sesuai dana yang kamu siapkan. Pilihan laptop di bawah langsung menyesuaikan.</p>
        </Rise>
        <Rise delay={0.1} className="al-control">
          <p className="ls-small" id="al-budget-label">
            Anggaran maksimum
          </p>
          <p className="ls-amount">{formatRupiah(budget)}</p>
          <BudgetSlider labelId="al-budget-label" className="al-slider" />
          <div className="ls-range">
            <span>{formatRupiahShort(RANGE.min)}</span>
            <span>{formatRupiahShort(RANGE.max)}</span>
          </div>
          <div className="al-presets" role="group" aria-label="Pilihan cepat anggaran">
            {PRESETS.map((v) => (
              <button key={v} type="button" aria-pressed={budget === v} onClick={() => setBudget(v)}>
                {formatRupiahShort(v)}
              </button>
            ))}
          </div>
        </Rise>
      </div>
      <Rise delay={0.15}>
        <div className="al-count">
          <p aria-live="polite">
            <strong>{laptopCount} laptop</strong> masuk anggaranmu
          </p>
          <Link href="/katalog">
            Lihat semua <ArrowRightIcon size={16} weight="bold" aria-hidden />
          </Link>
        </div>
        <Shelf picks={picks} />
      </Rise>
    </section>
  )
}
