"use client"

import Link from "next/link"
import { Fragment, type ReactNode } from "react"
import { Wordmark } from "@/components/layout/navbar"
import { Slider } from "@/components/ui/slider"
import { type CompareLaptop, getBudgetInsight, getShowroomCompare, getShowroomPicks, getWizardOptions } from "@/lib/api"
import { formatRupiah, formatRupiahShort, rupiahToWords } from "@/lib/format"
import { useProfileStore } from "@/store/profile"
import { DIAL_ARC } from "./dial-arc"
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

/** Contoh memakai profil Kantor: laptop di tengah adalah dunia terakhir yang baru saja dilihat pengunjung. */
const PROFILE = "kantor"

export function Rekomendasi({ active }: { active: boolean }) {
  const [best] = getShowroomPicks(PROFILE, 1)
  return (
    <Scene id="rekomendasi" label="Rekomendasi" active={active}>
      <div className="ls-copy ls-center">
        <h2 className="ls-title">Satu yang paling cocok</h2>
        <p className="ls-body">Disusun dari kebutuhan, aktivitas, dan anggaranmu.</p>
      </div>
      {best ? (
        <div className="ls-pick">
          <div>
            <p className="ls-small">Contoh untuk profil Kantor</p>
            <p className="ls-name">{best.name}</p>
            <p className="ls-price">{formatRupiah(best.priceIdr)}</p>
          </div>
          <div>
            <p className="ls-small">
              Memenuhi {best.needsMet} dari {best.needsTotal} kebutuhan
            </p>
            <p className="ls-specs">{best.specs.join(", ")}</p>
            <Link href={`/laptop/${best.slug}`} className="ls-link">
              Lihat alasannya
            </Link>
          </div>
        </div>
      ) : null}
    </Scene>
  )
}

/** Baris perbandingan dua laptop; `win` hanya diisi bila salah satunya jelas lebih unggul. */
export function compareRows(a: CompareLaptop, b: CompareLaptop): { label: string; extra?: true; a: string; b: string; win?: "a" | "b" }[] {
  return [
    { label: "Harga", a: formatRupiah(a.priceIdr), b: formatRupiah(b.priceIdr), win: a.priceIdr === b.priceIdr ? undefined : a.priceIdr < b.priceIdr ? "a" : "b" },
    { label: "Prosesor", a: a.cpu, b: b.cpu },
    { label: "RAM", a: `${a.ramGb} GB`, b: `${b.ramGb} GB`, win: a.ramGb === b.ramGb ? undefined : a.ramGb > b.ramGb ? "a" : "b" },
    { label: "Penyimpanan", extra: true, a: a.storage, b: b.storage },
    { label: "Layar", extra: true, a: a.display, b: b.display },
    {
      label: "Bobot",
      a: `${a.weightKg.toLocaleString("id-ID")} kg`,
      b: `${b.weightKg.toLocaleString("id-ID")} kg`,
      win: a.weightKg === b.weightKg ? undefined : a.weightKg < b.weightKg ? "a" : "b",
    },
  ]
}

export function Bandingkan({ active }: { active: boolean }) {
  const [a, b] = getShowroomCompare(getShowroomPicks(PROFILE, 2).map((p) => p.slug))
  if (!a || !b) return null
  const rows = compareRows(a, b)
  const cell = (text: string, win: boolean) => (
    <td data-win={win}>
      {text}
      {win ? <span className="sr-only"> (lebih unggul)</span> : null}
    </td>
  )
  return (
    <Scene id="bandingkan" label="Bandingkan" active={active}>
      <div className="ls-copy ls-center">
        <h2 className="ls-title">Lihat bedanya</h2>
        <p className="ls-body">Harga, performa, dan bobot, berdampingan.</p>
      </div>
      <div className="ls-compare">
        <table>
          <caption className="sr-only">
            Perbandingan {a.name} dan {b.name}
          </caption>
          <thead>
            <tr>
              <th scope="col">
                <Link href={`/laptop/${a.slug}`}><LaptopName name={a.name} /></Link>
              </th>
              <td />
              <th scope="col">
                <Link href={`/laptop/${b.slug}`}><LaptopName name={b.name} /></Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className={r.extra ? "ls-extra" : undefined}>
                {cell(r.a, r.win === "a")}
                <th scope="row">{r.label}</th>
                {cell(r.b, r.win === "b")}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Scene>
  )
}

const RANGE = getWizardOptions().budgetRange

/** Garis isi dan pegangan di atas busur render. Gambar dan SVG dipotong dengan cara yang sama (cover, tengah). */
function DialOverlay({ device, t }: { device: "desktop" | "mobile"; t: number }) {
  const { width, height, points } = DIAL_ARC[device]
  const at = t * (points.length - 1)
  const i = Math.min(points.length - 2, Math.floor(at))
  const f = at - i
  const tip = [points[i][0] + (points[i + 1][0] - points[i][0]) * f, points[i][1] + (points[i + 1][1] - points[i][1]) * f]
  const line = [...points.slice(0, i + 1), tip].map((p) => p.join(",")).join(" ")
  return (
    <svg aria-hidden viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" className={`ls-dial ls-dial-${device}`}>
      <polyline points={line} fill="none" stroke="#ff6a1a" strokeWidth={device === "desktop" ? 7 : 8} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={tip[0]} cy={tip[1]} r={device === "desktop" ? 15 : 18} fill="#fff" stroke="#ff6a1a" strokeWidth={6} />
    </svg>
  )
}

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

export function Anggaran({ active }: { active: boolean }) {
  const budget = useProfileStore((s) => s.profile.budget.max)
  const insight = getBudgetInsight(budget)
  const t = (budget - RANGE.min) / (RANGE.max - RANGE.min)
  return (
    <Scene id="anggaran" label="Anggaran" active={active}>
      <DialOverlay device="desktop" t={t} />
      <DialOverlay device="mobile" t={t} />
      <div className="ls-copy">
        <h2 className="ls-title">Tentukan batasmu</h2>
        <p className="ls-body">SPECO mencari spesifikasi terbaik di bawah anggaranmu.</p>
      </div>
      <div className="ls-budget">
        <p className="ls-small" id="ls-budget-label">
          Anggaran maksimum
        </p>
        <p className="ls-amount">{formatRupiah(budget)}</p>
        <BudgetSlider labelId="ls-budget-label" className="ls-slider" />
        <div className="ls-range">
          <span>{formatRupiahShort(RANGE.min)}</span>
          <span>{formatRupiahShort(RANGE.max)}</span>
        </div>
        <p className="ls-found" aria-live="polite">
          {insight.laptopCount} dari {insight.catalogSize} laptop di katalog masuk anggaran ini.
        </p>
      </div>
    </Scene>
  )
}

export function Penutup({ active }: { active: boolean }) {
  return (
    <Scene id="penutup" label="Mulai" active={active}>
      <div className="ls-copy ls-center">
        <h2 className="ls-title">Sekarang giliranmu</h2>
        <p className="ls-body">Jawab lima pertanyaan, lihat laptop yang cocok beserta alasannya.</p>
        <div className="ls-actions">
          <Link href="/rekomendasi/budget" className="ls-cta">
            Mulai rekomendasi
          </Link>
          <Link href="/katalog" className="ls-link">
            Jelajahi katalog
          </Link>
        </div>
      </div>
    </Scene>
  )
}

/** Akhir perjalanan: layar terakhir memenuhi halaman, isinya menjadi pertanyaan sungguhan. Ukurannya mengikuti gambar. */
export function Mulai({ active }: { active: boolean }) {
  const budget = useProfileStore((s) => s.profile.budget.max)
  return (
    <section aria-label="Pertanyaan pertama" inert={!active} data-active={active} className="ls-ask">
      <div aria-hidden className="ls-steps">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} />
        ))}
      </div>
      <h2 id="ls-ask-label">Berapa anggaranmu?</h2>
      <p className="ls-ask-amount">{formatRupiah(budget)}</p>
      <BudgetSlider labelId="ls-ask-label" className="ls-slider ls-ask-slider" />
      <Link href="/rekomendasi/budget" className="ls-ask-next">
        Lanjut
      </Link>
    </section>
  )
}
