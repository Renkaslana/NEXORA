"use client"

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import Link from "next/link"
import { useRef, type ReactNode } from "react"
import { getBudgetInsight, getShowroomCompare, getShowroomPicks, getWizardOptions } from "@/lib/api"
import { formatRupiah, formatRupiahShort } from "@/lib/format"
import { useProfileStore } from "@/store/profile"
import { BudgetSlider, compareRows, LaptopName } from "../landing/landing-sections"

const RANGE = getWizardOptions().budgetRange
/** Kolom laptop di gambar deret-*.webp; yang menyala mengikuti bagian katalog yang masuk anggaran. */
const COLS = { desktop: 12, mobile: 6 }

/** Naik dan muncul sekali saat masuk layar. */
function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={still ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function AnggaranWeb() {
  const budget = useProfileStore((s) => s.profile.budget.max)
  const insight = getBudgetInsight(budget)
  const share = insight.laptopCount / insight.catalogSize
  const wall = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  // Gambar membuka dari kartu menjadi selebar layar selagi digulir.
  const { scrollYProgress } = useScroll({ target: wall, offset: ["start 95%", "end 90%"] })
  const clipPath = useTransform(scrollYProgress, [0, 1], still ? ["inset(0% 0% round 0px)", "inset(0% 0% round 0px)"] : ["inset(12% 14% round 28px)", "inset(0% 0% round 0px)"])
  const scale = useTransform(scrollYProgress, [0, 1], [still ? 1 : 1.12, 1])
  return (
    <section aria-label="Anggaran" className="al-budget">
      <div className="al-budget-top">
        <Rise>
          <h2 className="ls-title">Tentukan batasmu</h2>
          <p className="ls-body">Geser anggaranmu. Laptop yang masuk anggaran menyala.</p>
        </Rise>
        <Rise delay={0.12} className="al-control">
          <p className="ls-small" id="al-budget-label">
            Anggaran maksimum
          </p>
          <p className="ls-amount">{formatRupiah(budget)}</p>
          <BudgetSlider labelId="al-budget-label" className="al-slider" />
          <div className="ls-range">
            <span>{formatRupiahShort(RANGE.min)}</span>
            <span>{formatRupiahShort(RANGE.max)}</span>
          </div>
          <p className="ls-found" aria-live="polite">
            {insight.laptopCount} dari {insight.catalogSize} laptop di katalog masuk anggaran ini.
          </p>
        </Rise>
      </div>
      <motion.div ref={wall} className="al-wall" style={{ clipPath }}>
        <motion.div style={{ scale }}>
          {(["desktop", "mobile"] as const).map((d) => {
            const on = insight.laptopCount === 0 ? 0 : Math.max(1, Math.round(share * COLS[d]))
            return (
              <div key={d} className={`al-wall-${d}`}>
                {/* Sudah WebP per perangkat; pengoptimal gambar hanya menambah kompresi kedua. */}
                <img src={`/studio/take/gambar/deret-${d}.webp`} alt="" loading="lazy" />
                <img src={`/studio/take/gambar/deret-${d}-nyala.webp`} alt="" style={{ clipPath: `inset(0 ${100 - (on / COLS[d]) * 100}% 0 0)` }} />
              </div>
            )
          })}
        </motion.div>
      </motion.div>
    </section>
  )
}

export function PilihanWeb() {
  const picks = getShowroomPicks("kantor", 2)
  const [a, b] = getShowroomCompare(picks.map((p) => p.slug))
  if (!a || !b) return null
  const rows = compareRows(a, b)
  return (
    <section aria-label="Pilihan" className="al-pick">
      <Rise className="al-pick-head">
        <h2 className="ls-title">Satu yang paling cocok</h2>
        <p className="ls-body">Lengkap dengan alasannya, dan pembanding terdekatnya. Contoh untuk profil Kantor.</p>
      </Rise>
      <div className="al-pair">
        {[a, b].map((l, i) => (
          <Rise key={l.slug} delay={i * 0.12} className="al-laptop">
            <img src={`/studio/take/gambar/${i ? "pesaing" : "pilihan"}.webp`} alt="" loading="lazy" />
            <h3>
              <Link href={`/laptop/${l.slug}`}>
                <LaptopName name={l.name} />
              </Link>
            </h3>
            <p>
              Memenuhi {picks[i].needsMet} dari {picks[i].needsTotal} kebutuhan
            </p>
          </Rise>
        ))}
      </div>
      <Rise className="al-table">
        <table>
          <caption className="sr-only">
            Perbandingan {a.name} dan {b.name}
          </caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{a.name}</th>
              <td />
              <th scope="col">{b.name}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                {(["a", "b"] as const).flatMap((side, i) => [
                  i ? (
                    <th key="label" scope="row">
                      {r.label}
                    </th>
                  ) : null,
                  <td key={side} data-win={r.win === side}>
                    {r[side]}
                    {r.win === side ? <span className="sr-only"> (lebih unggul)</span> : null}
                  </td>,
                ])}
              </tr>
            ))}
          </tbody>
        </table>
      </Rise>
    </section>
  )
}
