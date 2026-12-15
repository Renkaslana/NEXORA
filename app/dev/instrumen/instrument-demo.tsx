"use client"

import * as React from "react"
import { BigNumber, PillGroup, Readout, Scale } from "@/components/instrument"
import type { LandingProfile, LandingProfileId, ShowroomPick } from "@/lib/api"
import { formatRupiah } from "@/lib/format"

interface Props {
  profiles: LandingProfile[]
  picks: Record<LandingProfileId, ShowroomPick[]>
  budgetRange: { min: number; max: number; step: number }
}

type SortId = "cocok" | "termurah" | "teringan"

// Laptop uji contoh untuk adegan Profil: nilainya tetap, jarum kebutuhan yang bergerak per profil.
const TEST_LAPTOP = { ramGb: 16, vramGb: 4, storageGb: 512, batteryWh: 56 }

export function InstrumentDemo({ profiles, picks, budgetRange }: Props) {
  const [profileId, setProfileId] = React.useState<LandingProfileId>(profiles[0].id)
  const [sort, setSort] = React.useState<SortId>("cocok")
  const profile = profiles.find((p) => p.id === profileId) ?? profiles[0]

  const sorted = React.useMemo(() => {
    const list = [...picks[profileId]]
    if (sort === "termurah") list.sort((a, b) => a.priceIdr - b.priceIdr)
    if (sort === "teringan") list.sort((a, b) => a.weightKg - b.weightKg)
    return list
  }, [picks, profileId, sort])

  const rows = [
    { label: "RAM", max: 32, need: profile.needs.ramGb, has: TEST_LAPTOP.ramGb, unit: "GB" },
    { label: "GPU (VRAM)", max: 8, need: profile.needs.vramGb, has: TEST_LAPTOP.vramGb, unit: "GB" },
    { label: "Penyimpanan", max: 2048, need: profile.needs.storageGb, has: TEST_LAPTOP.storageGb, unit: "GB" },
    { label: "Baterai", max: 100, need: profile.needs.batteryWh, has: TEST_LAPTOP.batteryWh, unit: "Wh" },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
      <p className="text-sm text-lab-soft">Dev · M0 Bangku Uji</p>
      <h1 className="mt-2 text-[clamp(2.5rem,6.4vw,6.5rem)] font-bold leading-[1.02] tracking-[-0.02em]">
        Laptop yang kamu ukur.
      </h1>
      <p className="mt-4 max-w-[60ch] text-lg text-lab-soft">
        Token aluminium, Geist + Geist Mono, dan primitif instrumen. Pilih profil untuk melihat jarum kebutuhan dan
        pilihan showroom berubah. Nilai kebutuhan adalah contoh, menunggu angka resmi.
      </p>

      <section aria-labelledby="profil-h" className="mt-14">
        <h2 id="profil-h" className="text-3xl font-semibold tracking-tight">
          {profile.label}: {profile.software}
        </h2>
        <p className="mt-2 max-w-[60ch] text-lab-soft">{profile.line}</p>
        <PillGroup
          className="mt-6"
          label="Pilih profil"
          options={profiles.map((p) => ({ id: p.id, label: p.label }))}
          value={profileId}
          onValueChange={setProfileId}
        />

        <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {rows.map((r) => (
            <Scale
              key={r.label}
              label={r.label}
              min={0}
              max={r.max}
              format={(v) => (r.label.startsWith("GPU") && v === 0 ? "Terintegrasi" : `${v} ${r.unit}`)}
              markers={[
                { value: r.need, label: "Kebutuhan", tone: "pointer" },
                { value: r.has, label: "Laptop uji", tone: "ink" },
              ]}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="angka-h" className="mt-16 grid gap-10 rounded-3xl bg-plate p-6 sm:p-10 md:grid-cols-[1.2fr_1fr]">
        <h2 id="angka-h" className="sr-only">
          Angka dan readout
        </h2>
        <div className="flex flex-col gap-8">
          <BigNumber label="Laptop di katalog" value={450} size="xl" />
          <BigNumber label="Budget contoh" value={12_000_000} format={(v) => formatRupiah(Math.round(v / 500_000) * 500_000)} size="md" />
        </div>
        <div className="flex flex-col gap-6">
          <Readout label="Layar" value="14″ · 2,8K OLED" />
          <Readout label="Bobot" value="1,24 kg" />
          <Readout label="RAM" value="16 GB · 2 slot" hint="Bisa ditambah sampai 32 GB." dimmed />
        </div>
      </section>

      <section aria-labelledby="showroom-h" className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="showroom-h" className="text-3xl font-semibold tracking-tight">
              Showroom: {profile.label}
            </h2>
            <p className="mt-1 text-sm text-lab-soft">
              <code className="font-lab-mono">getShowroomPicks(&quot;{profileId}&quot;, 8)</code> · {sorted.length} laptop
            </p>
          </div>
          <PillGroup
            label="Urutkan"
            scrollable={false}
            options={[
              { id: "cocok", label: "Cocok" },
              { id: "termurah", label: "Termurah" },
              { id: "teringan", label: "Teringan" },
            ]}
            value={sort}
            onValueChange={(v) => setSort(v as SortId)}
          />
        </div>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sorted.map((l) => (
            <li key={l.slug} className="flex flex-col rounded-2xl bg-plate p-4">
              <p className="font-medium leading-snug">{l.name}</p>
              <p className="mt-1 font-lab-mono text-xs text-lab-soft">{l.specs.join(" · ")}</p>
              <div className="mt-auto flex items-baseline justify-between pt-4">
                <span className="font-lab-mono tabular-nums">{formatRupiah(l.priceIdr)}</span>
                <span className={l.needsMet === 4 ? "text-sm text-pointer-text" : "text-sm text-lab-soft"}>
                  {l.needsMet}/{l.needsTotal} kebutuhan
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="slider-h" className="mt-16">
        <h2 id="slider-h" className="text-3xl font-semibold tracking-tight">
          Rel ukur = skala slider
        </h2>
        <p className="mt-1 text-sm text-lab-soft">
          Rentang {formatRupiah(budgetRange.min)}–{formatRupiah(budgetRange.max)}, langkah {formatRupiah(budgetRange.step)}. Tick rel
          3D nanti dibuat dari angka yang sama.
        </p>
        <Scale
          className="mt-6"
          label="Budget"
          min={budgetRange.min}
          max={budgetRange.max}
          ticks={(budgetRange.max - budgetRange.min) / budgetRange.step}
          format={formatRupiah}
          markers={[{ value: 12_000_000, label: "Budget", tone: "pointer" }]}
        />
      </section>
    </div>
  )
}
