"use client"

import Link from "next/link"
import { Fragment, type ReactNode } from "react"
import { Wordmark } from "@/components/layout/navbar"
import { Slider } from "@/components/ui/slider"
import { getWizardOptions } from "@/lib/api"
import { rupiahToWords } from "@/lib/format"
import { useProfileStore } from "@/store/profile"
import "./landing-sections.css"

/** Nama laptop hanya boleh patah di spasi, bukan di tanda hubung ("D-Tech"). */
export function LaptopName({ name }: { name: string }) {
  return name.split(" ").map((w, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="whitespace-nowrap">{w}</span>
    </Fragment>
  ))
}

/**
 * Bagian landing di luar persona: lapisan teks dan kontrol di atas satu kanvas (landing-stage.tsx). Laptop di gambar
 * adalah ilustrasi, jadi nama produk selalu ditulis terpisah dari gambarnya.
 */
function Scene({ id, label, active, children }: { id: string; label: string; active: boolean; children: ReactNode }) {
  return (
    <section aria-label={label} inert={!active} data-active={active} className={`ls-scene ls-${id}`}>
      {children}
    </section>
  )
}

export function Pembuka({ active }: { active: boolean }) {
  return (
    <Scene id="pembuka" label="Pembuka" active={active}>
      <header className="ls-header">
        <Wordmark tone="cobalt" />
        <nav aria-label="Utama">
          <Link href="/katalog">Katalog</Link>
          <Link href="/bandingkan">Bandingkan</Link>
        </nav>
      </header>
      <div className="ls-copy">
        <h1 className="ls-title">Temukan laptop yang tepat untukmu</h1>
        <p className="ls-body">Ceritakan kebutuhanmu. SPECO mencari laptop yang sesuai dengan aktivitas dan anggaranmu.</p>
        <div className="ls-actions">
          <Link href="/rekomendasi/budget" className="ls-cta">
            Mulai cari laptop
          </Link>
          <Link href="/katalog" className="ls-link">
            Jelajahi katalog
          </Link>
        </div>
      </div>
    </Scene>
  )
}

const RANGE = getWizardOptions().budgetRange

export function BudgetSlider({ labelId, className }: { labelId: string; className: string }) {
  const budget = useProfileStore((s) => s.profile.budget.max)
  const setBudget = useProfileStore((s) => s.setBudget)
  return (
    <Slider
      aria-labelledby={labelId}
      className={className}
      min={RANGE.min}
      max={RANGE.max}
      step={RANGE.step}
      value={[budget]}
      onValueChange={([v]) => setBudget(v)}
      thumbLabel="Anggaran maksimum"
      getValueText={rupiahToWords}
    />
  )
}
