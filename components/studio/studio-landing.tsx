"use client"

import Link from "next/link"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { PillGroup } from "@/components/instrument"
import { onClock, SCENES, type SceneId } from "@/components/studio/clock"
import { type StudioQuality, useStudioQuality } from "@/components/studio/quality"
import { desktopTimeline } from "@/components/studio/timeline/keyframes.desktop"
import { mobileTimeline } from "@/components/studio/timeline/keyframes.mobile"
import { seqFrameSrc, SequencePlayer } from "./sequence/sequence-player"
import { useSmoothScroll } from "./sequence/smooth-scroll"
import { useMasterTimeline } from "@/components/studio/timeline/use-master-timeline"
import { LaptopRender } from "@/components/ui/laptop-render"
import { getBudgetInsight, getLandingProfiles, getShowroomCompare, getShowroomPicks, getWizardOptions, type LandingProfile, type LandingProfileId, type ShowroomPick } from "@/lib/api"
import { formatRupiah, formatRupiahShort, rupiahToWords } from "@/lib/format"
import { Footer } from "@/components/layout/footer"
import { Wordmark } from "@/components/layout/navbar"
import { Slider } from "@/components/ui/slider"
import { useProfileStore } from "@/store/profile"

const StudioCanvas = dynamic(() => import("@/components/studio/studio-canvas"), { ssr: false })

const MOBILE = "(max-width: 767px)"
function useIsMobile() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(MOBILE)
      m.addEventListener("change", cb)
      return () => m.removeEventListener("change", cb)
    },
    () => window.matchMedia(MOBILE).matches,
    () => false,
  )
}

/** Copy dari brief sinematik (BLUEPRINT_V3 §3). Section 03–06 masih teks saja sampai adegannya dibangun. */
function Title({ id }: { id: SceneId }) {
  const { title, accent } = COPY[id]
  if (!accent) return <>{title}</>
  return (
    <>
      {title}
      {accent === "." ? "" : " "}
      <span className="text-pointer-display">{accent}</span>
    </>
  )
}

/** `accent`: bagian judul berwarna oranye (seperti referensi); untuk hero hanya titiknya. */
/**
 * Lebar judul di panggung per section. 03 dan 04 dilonggarkan supaya barisnya lebih sedikit: di layar pendek
 * (1366×768) baris tambahan mendorong teks isi menimpa layar laptop kiri.
 */
const STAGE_TITLE: Partial<Record<SceneId, { box: string; title: string; body: string }>> = {
  rekomendasi: { box: "md:max-w-[34vw]", title: "md:max-w-[20ch] md:text-balance", body: "xl:max-w-[min(38ch,24vw)]" },
  bandingkan: { box: "md:max-w-[46vw]", title: "md:max-w-[18ch]", body: "" },
}
const STAGE_TITLE_BASE = { box: "md:max-w-[30vw]", title: "", body: "xl:max-w-[min(38ch,24vw)]" }

const COPY: Record<SceneId, { title: string; accent?: string; body: string }> = {
  hero: {
    title: "Temukan laptop yang tepat untukmu",
    accent: ".",
    body: "Ceritakan kebutuhanmu. SPECO membantu menemukan rekomendasi laptop yang sesuai dengan aktivitas dan anggaranmu.",
  },
  kebutuhan: {
    title: "Setiap aktivitas membutuhkan",
    accent: "performa berbeda.",
    body: "SPECO memahami bagaimana kamu menggunakan laptop, lalu menerjemahkannya menjadi kebutuhan spesifikasi yang relevan.",
  },
  rekomendasi: {
    title: "Bukan semua laptop cocok",
    accent: "untuk semua orang.",
    body: "Rekomendasi disusun dari kebutuhan, aktivitas, dan anggaranmu.",
  },
  bandingkan: {
    title: "Kenali perbedaannya",
    accent: "sebelum memilih.",
    body: "Bandingkan performa, spesifikasi, harga, dan keunggulan tiap laptop berdampingan.",
  },
  anggaran: {
    title: "Setiap anggaran",
    accent: "punya kemungkinan.",
    body: "Tentukan batas anggaranmu, SPECO mencari kombinasi spesifikasi terbaik di bawahnya.",
  },
  final: {
    title: "Siap menemukan",
    accent: "laptop idealmu?",
    body: "Sekarang waktunya menemukan laptop yang benar-benar cocok dengan kebutuhanmu.",
  },
}

const PROFILES = getLandingProfiles()

/** Kebutuhan profil dalam bahasa harian (tanpa persentase, BLUEPRINT_V3 §3 section 02). */
function needRows(profile: LandingProfile) {
  const n = profile.needs
  return [
    {
      id: "ram",
      label: "RAM",
      value: `${n.ramGb} GB`,
      meaning: n.ramGb >= 16 ? "Banyak tab dan aplikasi tetap lancar bersamaan" : "Cukup untuk dokumen, browser, dan video",
    },
    {
      id: "grafis",
      label: "Grafis",
      value: n.vramGb > 0 ? `${n.vramGb} GB VRAM` : "Terintegrasi",
      meaning: n.vramGb > 0 ? "Kartu grafis terpisah untuk render dan game" : "Tidak perlu kartu grafis terpisah",
    },
    {
      id: "penyimpanan",
      label: "Penyimpanan",
      value: `${n.storageGb} GB SSD`,
      meaning: n.storageGb >= 512 ? "Ruang untuk proyek dan aplikasi besar" : "Cukup bila file utama di cloud",
    },
    {
      id: "baterai",
      label: "Baterai",
      value: `${n.batteryWh} Wh`,
      meaning: n.batteryWh >= 50 ? "Seharian di kampus atau kantor" : "Setengah hari tanpa colokan",
    },
  ]
}

/** Teks di atas render abu-abu terang: lebih pekat dari token halaman putih supaya lolos AA (4,5:1; judul 3:1). */
const STAGE_INK = "[&_.text-lab-soft]:text-[#3f4347] [&_.text-pointer-display]:text-[#c03f00]"

const primaryButton =
  "inline-flex h-12 items-center gap-2 rounded-full bg-pointer px-6 text-[15px] font-semibold text-lab-ink transition-[background-color,transform] duration-150 hover:bg-pointer-hover active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lab-ink motion-reduce:transition-none"
const secondaryLink =
  "inline-flex h-12 items-center gap-2 rounded-full px-2 text-[15px] font-medium text-lab-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pointer"

/**
 * Landing sinematik SPECO (BLUEPRINT_V3). Dipakai di `/` dan di `/dev/studio` (dengan `debug`: HUD diagnostik).
 * Uji mode lewat `?kualitas=high|low|static`.
 */
export function StudioLanding({ debug = false }: { debug?: boolean }) {
  const quality = useStudioQuality()
  const isMobile = useIsMobile()
  if (quality === null) return <StaticHero isMobile={isMobile} />
  if (quality === "static") return <StaticStudio isMobile={isMobile} />
  return <LiveStudio quality={quality} isMobile={isMobile} debug={debug} />
}

const navLink =
  "hidden h-11 items-center rounded-full px-3 text-sm font-medium text-lab-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-pointer md:inline-flex"

/** Header landing: logo, tautan utama, dan (live) tombol lewati yang hilang setelah sampai anggaran. */
function SiteHeader({ fixed, hidden, onSkip }: { fixed: boolean; hidden?: boolean; onSkip?: () => void }) {
  return (
    <header
      inert={hidden}
      className={`${fixed ? "fixed" : "absolute"} inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-5 py-3 transition-[opacity,translate] duration-300 motion-reduce:transition-none md:px-[5.5vw] ${hidden ? "-translate-y-4 opacity-0" : ""}`}
    >
      <Wordmark />
      <nav aria-label="Utama" className="flex items-center gap-1">
        <Link href="/katalog" className={navLink}>
          Katalog
        </Link>
        <Link href="/bandingkan" className={navLink}>
          Bandingkan
        </Link>
        {onSkip ? (
          <button
            type="button"
            onClick={onSkip}
            className="ml-2 inline-flex h-11 items-center rounded-full bg-lab-ink px-5 text-sm font-medium text-white transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pointer"
          >
            Lewati ke anggaran
          </button>
        ) : (
          <Link
            href="/rekomendasi/budget"
            className="ml-2 inline-flex h-11 items-center rounded-full bg-lab-ink px-5 text-sm font-medium text-white transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pointer"
          >
            Mulai Rekomendasi
          </Link>
        )}
      </nav>
    </header>
  )
}

/** Sebelum mode kualitas diketahui (hidrasi): render diam hero, posisi sama dengan Canvas nanti. */
function StaticHero({ isMobile }: { isMobile: boolean }) {
  return (
    <div className="relative h-svh overflow-hidden">
      <Image
        src={seqFrameSrc(isMobile ? "mobile" : "desktop", 0)}
        alt=""
        fill
        priority
        unoptimized
        sizes="100vw"
        className="object-cover"
      />
    </div>
  )
}

function HeroCopy() {
  return (
    <>
      <h1 className="max-w-[13ch] text-[11.5vw] leading-[1] font-bold tracking-[-0.035em] md:text-[min(5.4vw,88px)]">
        <Title id="hero" />
      </h1>
      <p className="mt-5 max-w-[40ch] text-base text-lab-soft md:text-lg">{COPY.hero.body}</p>
      <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href="/rekomendasi/budget" className={primaryButton}>
          Mulai Cari Laptop <span aria-hidden>→</span>
        </Link>
        <Link href="/katalog" className={secondaryLink}>
          Jelajahi Katalog <span aria-hidden>→</span>
        </Link>
      </div>
    </>
  )
}

function ProfilePicker({ profileId, onProfile }: { profileId: LandingProfileId; onProfile: (id: LandingProfileId) => void }) {
  const profile = PROFILES.find((p) => p.id === profileId) ?? PROFILES[0]
  return (
    <div className="pointer-events-auto mt-4 md:mt-7">
      <p className="mb-2 md:mb-3 font-lab-mono text-xs text-lab-soft">Kamu lebih sering memakai laptop untuk</p>
      <PillGroup label="Aktivitas utama" options={PROFILES} value={profile.id} onValueChange={onProfile} />
      <p className="mt-2 max-w-[44ch] text-sm md:mt-3 text-lab-soft" aria-live="polite">
        {profile.line}
      </p>
    </div>
  )
}

function NeedsList({ profileId }: { profileId: LandingProfileId }) {
  const profile = PROFILES.find((p) => p.id === profileId) ?? PROFILES[0]
  return (
    <dl
      aria-label={`Kebutuhan minimum untuk ${profile.label}`}
      className="absolute top-[17svh] right-[5.5vw] hidden w-[min(25vw,340px)] md:block"
    >
      {needRows(profile).map((row) => (
        <div key={row.id} className="border-t border-lab-ink/15 py-3.5 first:border-t-0">
          <dt className="flex items-baseline justify-between gap-3">
            <span className="text-[15px] font-semibold">{row.label}</span>
            <span className="font-lab-mono text-sm tabular-nums">{row.value}</span>
          </dt>
          <dd className="mt-1 text-sm text-lab-soft">{row.meaning}</dd>
        </div>
      ))}
      <p className="pt-2 font-lab-mono text-[11px] text-lab-soft">Nilai contoh untuk profil {profile.label}.</p>
    </dl>
  )
}

/** Urutan di bangku: kiri, tengah (paling banyak memenuhi kebutuhan), kanan. */
function benchOrder(profileId: LandingProfileId): ShowroomPick[] {
  const [best, second, third] = getShowroomPicks(profileId, 3)
  return [second, best, third].filter(Boolean)
}

/** Skala laptop uji samping dari ukuran layar asli (laptop uji = 14″). */
function sideScales(picks: ShowroomPick[]): [number, number] {
  const s = (p?: ShowroomPick) => Math.min(1.25, Math.max(0.8, (p?.screenInch ?? 14) / 14))
  return [s(picks[0]), s(picks[2])]
}

function ShowroomCards({ profileId }: { profileId: LandingProfileId }) {
  const profile = PROFILES.find((p) => p.id === profileId) ?? PROFILES[0]
  const picks = benchOrder(profileId)
  return (
    <div className="pointer-events-auto absolute inset-x-5 bottom-[6svh] md:inset-x-[5.5vw] md:bottom-[7svh]">
      <p className="mb-3 font-lab-mono text-xs text-lab-soft">
        Contoh untuk profil {profile.label} · dari katalog, belum dari jawabanmu
      </p>
      <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {picks.map((pick, i) => {
          const center = i === 1
          return (
            <li key={pick.slug} className="w-[78vw] shrink-0 snap-center md:w-auto">
              <Link
                href={`/laptop/${pick.slug}`}
                className={`group flex items-center gap-4 rounded-2xl bg-plate p-3 pr-4 transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pointer motion-reduce:transition-none ${center ? "ring-2 ring-pointer" : "ring-1 ring-lab-ink/10"}`}
              >
                <LaptopRender
                  image={pick.image}
                  customSrc={pick.imageUrl?.startsWith("http") ? pick.imageUrl : undefined}
                  sizes="96px"
                  className="h-16 w-24 shrink-0 overflow-hidden rounded-lg"
                />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold group-hover:underline">{pick.name}</p>
                  <p className="truncate text-xs text-lab-soft">{pick.specs.join(" · ")}</p>
                  <p className="mt-1 flex items-baseline gap-2">
                    <span className="font-lab-mono text-sm tabular-nums">{formatRupiah(pick.priceIdr)}</span>
                    <span className="text-xs text-lab-soft">
                      memenuhi {pick.needsMet}/{pick.needsTotal} kebutuhan
                    </span>
                  </p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Section 04: laptop kiri dan tengah dari bangku, sama dengan dua laptop yang dirapatkan di 3D. */
function CompareTable({ profileId }: { profileId: LandingProfileId }) {
  const picks = benchOrder(profileId)
  const [a, b] = getShowroomCompare([picks[0]?.slug, picks[1]?.slug].filter(Boolean) as string[])
  if (!a || !b) return null
  const cheaper = a.priceIdr === b.priceIdr ? null : a.priceIdr < b.priceIdr ? a.slug : b.slug
  const lighter = a.weightKg === b.weightKg ? null : a.weightKg < b.weightKg ? a.slug : b.slug
  const note = (slug: string, winner: string | null, text: string) =>
    winner === slug ? <span className="ml-1.5 text-xs text-pointer-text">{text}</span> : null
  // core: tetap tampil di HP (tabel ringkas agar 3D tidak tertutup); sisanya mulai md.
  const rows: { label: string; core?: true; cell: (l: typeof a) => React.ReactNode }[] = [
    { label: "Harga", core: true, cell: (l) => <>{formatRupiah(l.priceIdr)}{note(l.slug, cheaper, "lebih murah")}</> },
    { label: "Prosesor", core: true, cell: (l) => l.cpu },
    { label: "Grafis", cell: (l) => l.gpu },
    { label: "RAM", core: true, cell: (l) => `${l.ramGb} GB` },
    { label: "Penyimpanan", cell: (l) => l.storage },
    { label: "Layar", cell: (l) => l.display },
    { label: "Bobot", core: true, cell: (l) => <>{l.weightKg.toLocaleString("id-ID")} kg{note(l.slug, lighter, "lebih ringan")}</> },
    { label: "Keunggulan", cell: (l) => l.pro ?? "–" },
  ]
  return (
    <div className="pointer-events-auto absolute inset-x-5 bottom-[4svh] rounded-2xl bg-plate/95 p-3 text-[13px] md:inset-x-auto md:top-[13svh] md:right-[5.5vw] md:bottom-auto md:max-h-none md:w-[40vw] md:overflow-visible xl:w-[min(34vw,460px)] xl:bg-transparent xl:p-0">
      <table className="w-full table-fixed border-collapse md:text-sm">
        <caption className="sr-only">
          Perbandingan {a.name} dan {b.name}
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-[26%]" />
            {[a, b].map((l) => (
              <th key={l.slug} scope="col" className="pb-2 pl-3 text-left align-bottom text-[13px] leading-snug font-semibold md:pb-3 md:text-[15px]">
                <Link href={`/laptop/${l.slug}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-pointer">
                  {l.name}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className={`border-t border-lab-ink/12 ${row.core ? "" : "hidden md:table-row"}`}>
              <th scope="row" className="py-1.5 pr-2 text-left align-top text-xs font-medium text-lab-soft md:py-2.5">
                {row.label}
              </th>
              {[a, b].map((l) => (
                <td key={l.slug} className={`py-1.5 pl-3 align-top md:py-2.5 ${row.label === "Harga" ? "font-lab-mono tabular-nums" : ""} ${row.label === "Keunggulan" ? "text-xs text-lab-soft" : ""}`}>
                  {row.cell(l)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 font-lab-mono text-[11px] text-lab-soft md:mt-3">Data katalog. Rel di depan laptop: satu skala, tik tiap 1 cm.</p>
    </div>
  )
}

const BUDGET_RANGE = getWizardOptions().budgetRange

/** Posisi anggaran di rentang slider (0–1), untuk memutar cincin instrumen. */
function budgetFraction(value: number) {
  return (value - BUDGET_RANGE.min) / (BUDGET_RANGE.max - BUDGET_RANGE.min)
}

/** Angka di piringan grafit instrumen. Kamera membidik pusat instrumen, jadi pusat layar = pusat piringan. */
function DialReadout({ budget, mobileOffset }: { budget: number; mobileOffset?: boolean }) {
  return (
    <div
      aria-hidden
      className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-white ${mobileOffset ? "top-[45.3%] md:top-1/2" : "top-1/2"}`}
    >
      <p className="font-lab-mono text-[11px] text-white/70">maks.</p>
      <p className="text-[9vw] leading-none font-bold tracking-[-0.03em] tabular-nums md:text-[min(3.2vw,48px)]">
        {formatRupiahShort(budget)}
      </p>
    </div>
  )
}

/** Kontrol asli section 05: slider Radix menulis store profil (dibawa ke wizard) dan memutar instrumen. */
function BudgetPanel({ budget, onBudget }: { budget: number; onBudget: (v: number) => void }) {
  const insight = getBudgetInsight(budget)
  return (
    <div className="pointer-events-auto absolute inset-x-5 bottom-[5svh] rounded-2xl bg-plate p-4 md:inset-x-auto md:top-[34svh] md:right-[5.5vw] md:bottom-auto md:w-[min(26vw,360px)] md:p-5">
      <label htmlFor="anggaran-maks" className="text-[15px] font-semibold">
        Batas anggaranmu
      </label>
      <p className="mt-1 font-lab-mono text-2xl tabular-nums">{formatRupiah(budget)}</p>
      <Slider
        id="anggaran-maks"
        className="mt-4 [&_[data-slot=slider-range]]:bg-pointer [&_[data-slot=slider-thumb]]:border-lab-ink [&_[data-slot=slider-thumb]]:bg-white [&_[data-slot=slider-track]]:bg-lab-ink/15"
        min={BUDGET_RANGE.min}
        max={BUDGET_RANGE.max}
        step={BUDGET_RANGE.step}
        value={[budget]}
        onValueChange={([v]) => onBudget(v)}
        thumbLabel="Batas anggaran maksimum"
        getValueText={rupiahToWords}
      />
      <div className="mt-2 flex justify-between font-lab-mono text-[11px] text-lab-soft">
        <span>{formatRupiahShort(BUDGET_RANGE.min)}</span>
        <span>{formatRupiahShort(BUDGET_RANGE.max)}</span>
      </div>
      <p className="mt-4 text-sm" aria-live="polite">
        <span className="font-semibold">{insight.laptopCount}</span> dari {insight.catalogSize} laptop di katalog
        ada di bawah batas ini.
      </p>
      <p className="mt-1 hidden text-sm text-lab-soft md:block">Umumnya: {insight.typicalSpec}</p>
      <Link href="/rekomendasi/budget" className={`${primaryButton} mt-5 w-full justify-center`}>
        Temukan Laptop <span aria-hidden>→</span>
      </Link>
    </div>
  )
}

/** Section 06: satu CTA utama, satu tautan sekunder (BLUEPRINT_V3 §3, 06). */
function FinalActions() {
  return (
    <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
      <Link href="/rekomendasi/budget" className={primaryButton}>
        Mulai Rekomendasi <span aria-hidden>→</span>
      </Link>
      <Link href="/katalog" className={secondaryLink}>
        Jelajahi Katalog <span aria-hidden>→</span>
      </Link>
    </div>
  )
}

function LiveStudio({
  quality,
  isMobile,
  debug,
}: {
  quality: Exclude<StudioQuality, "static">
  isMobile: boolean
  debug: boolean
}) {
  const container = useRef<HTMLDivElement>(null)
  const fps = useRef<HTMLSpanElement>(null)
  const pText = useRef<HTMLSpanElement>(null)
  const [scene, setScene] = useState<SceneId>("hero")
  const [ready, setReady] = useState(false)
  const [profileId, setProfileId] = useState<LandingProfileId>("mahasiswa")
  // Mesin visual: sekuens render Blender (bawaan) atau adegan three.js lama (?mesin=3d, untuk perbandingan QA).
  const [engine] = useState<"seq" | "3d">(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mesin") === "3d" ? "3d" : "seq",
  )
  useSmoothScroll(engine === "seq")
  const { scrollToScene } = useMasterTimeline(container, { enabled: true, snap: engine !== "seq" })
  const timeline = isMobile ? mobileTimeline : desktopTimeline
  const sides = sideScales(benchOrder(profileId))
  const budget = useProfileStore((st) => st.profile.budget.max)
  const setBudget = useProfileStore((st) => st.setBudget)

  useEffect(
    () =>
      onClock((c) => {
        if (pText.current) pText.current.textContent = c.p.toFixed(3)
        setScene((prev) => (prev === c.scene ? prev : c.scene))
      }),
    [],
  )
  // Render diam dilepas dari DOM setelah Canvas selesai memudar masuk (700 ms), supaya tidak pernah tembus.
  const [fallbackGone, setFallbackGone] = useState(false)
  const onReady = useCallback(() => {
    setReady(true)
    window.setTimeout(() => setFallbackGone(true), 800)
  }, [])
  // Panggung selesai menempel = header dan indeks disembunyikan agar tidak menimpa section 06 yang tergulung naik.
  const end = useRef<HTMLDivElement>(null)
  const [pastStage, setPastStage] = useState(false)
  useEffect(() => {
    const el = end.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setPastStage(e.isIntersecting || e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const onFps = useCallback((n: number | null) => {
    if (fps.current) fps.current.textContent = n === null ? "diam" : String(n)
  }, [])

  return (
    <>
      {/* Setelah sampai anggaran, "lewati" tidak berguna lagi: diganti CTA ke wizard. */}
      <SiteHeader
        fixed
        hidden={pastStage}
        onSkip={scene === "anggaran" || scene === "final" ? undefined : () => scrollToScene("anggaran")}
      />

      <nav
        aria-label="Bagian halaman"
        inert={pastStage}
        className={`fixed top-1/2 right-[1.6vw] z-30 hidden -translate-y-1/2 flex-col gap-1 transition-opacity duration-300 xl:flex ${pastStage ? "opacity-0" : ""}`}
      >
        {SCENES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => scrollToScene(s.id)}
            aria-current={scene === s.id ? "step" : undefined}
            className="group flex h-9 items-center justify-end gap-2 rounded-full px-2 font-lab-mono text-xs focus-visible:outline-2 focus-visible:outline-pointer"
          >
            <span className="sr-only">{s.label}</span>
            <span
              aria-hidden
              className={`hidden min-[1400px]:inline ${scene === s.id ? "text-lab-ink" : "text-lab-soft group-hover:text-lab-ink"}`}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span
              aria-hidden
              className={`h-px transition-[width,background-color] duration-300 ${scene === s.id ? "w-6 bg-pointer" : "w-3 bg-steel"}`}
            />
          </button>
        ))}
      </nav>

      <div ref={container} className="relative" style={{ height: "1000svh" }}>
        <div className={`sticky top-0 h-svh overflow-hidden ${STAGE_INK}`}>
          {/* Render diam Blender di sudut kamera yang sama (p 0) sampai Canvas + GLB siap, lalu Canvas memudar
              masuk di atasnya. Teks dan tombol sudah terbaca sejak awal. */}
          {fallbackGone ? null : (
            <Image
              src={seqFrameSrc(isMobile ? "mobile" : "desktop", 0)}
              alt=""
              fill
              priority
              unoptimized
              sizes="100vw"
              className="object-cover"
            />
          )}
          <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
            {engine === "seq" ? (
              <SequencePlayer device={isMobile ? "mobile" : "desktop"} budget={budgetFraction(budget)} onReady={onReady} />
            ) : (
              <StudioCanvas timeline={timeline} quality={quality} sides={sides} budget={budgetFraction(budget)} onReady={onReady} onFps={onFps} />
            )}
          </div>

          {SCENES.map((s, i) => (
            <section
              key={s.id}
              data-scene={s.id}
              aria-label={s.label}
              className="pointer-events-none absolute inset-0"
              style={i === 0 ? undefined : { visibility: "hidden" }}
            >
              {s.id === "hero" ? (
                <div className="absolute inset-x-5 top-[12svh] md:inset-x-auto md:top-[25svh] md:left-[5.5vw]">
                  <HeroCopy />
                </div>
              ) : (
                <div className={`absolute inset-x-5 top-[10svh] md:inset-x-auto md:top-[12svh] md:left-[5.5vw] ${(STAGE_TITLE[s.id] ?? STAGE_TITLE_BASE).box}`}>
                  <h2
                    className={`max-w-[16ch] text-[8.6vw] leading-[1.04] font-bold tracking-[-0.03em] md:text-[min(3.4vw,52px,5.2svh)] ${(STAGE_TITLE[s.id] ?? STAGE_TITLE_BASE).title}`}
                  >
                    <Title id={s.id} />
                  </h2>
                  <p
                    className={`mt-3 max-w-[38ch] text-base text-lab-soft md:mt-4 md:text-[15px] xl:text-base ${(STAGE_TITLE[s.id] ?? STAGE_TITLE_BASE).body}`}
                  >{COPY[s.id].body}</p>
                  {s.id === "kebutuhan" ? <ProfilePicker profileId={profileId} onProfile={setProfileId} /> : null}
                  {s.id === "final" ? <FinalActions /> : null}
                </div>
              )}
              {s.id === "kebutuhan" ? <NeedsList profileId={profileId} /> : null}
              {s.id === "rekomendasi" ? <ShowroomCards profileId={profileId} /> : null}
              {s.id === "bandingkan" ? <CompareTable profileId={profileId} /> : null}
              {s.id === "anggaran" ? (
                <>
                  <DialReadout budget={budget} mobileOffset />
                  <BudgetPanel budget={budget} onBudget={setBudget} />
                </>
              ) : null}
            </section>
          ))}

          {debug ? (
          <dl
            aria-label="Diagnostik studio"
            className="absolute bottom-3 left-3 z-20 grid grid-cols-[auto_auto] gap-x-3 rounded-lg bg-white/90 px-3 py-2 font-lab-mono text-[11px] tabular-nums md:bottom-4 md:left-auto md:right-4"
          >
            <dt className="text-lab-soft">p</dt>
            <dd>
              <span ref={pText}>0.000</span>
            </dd>
            <dt className="text-lab-soft">adegan</dt>
            <dd>{scene}</dd>
            <dt className="text-lab-soft">fps</dt>
            <dd>
              <span ref={fps}>–</span>
            </dd>
            <dt className="text-lab-soft">mode</dt>
            <dd>
              {quality} · {isMobile ? "HP" : "desktop"}
            </dd>
          </dl>
          ) : null}
        </div>
      </div>

      {/* Panggung berhenti menempel; halaman berakhir di footer biasa (BLUEPRINT_V3 §3, 06). */}
      <div ref={end} aria-hidden className="h-px" />
      <Footer />
    </>
  )
}

/** Mode static (reduced motion, Save-Data, tanpa WebGL2): tanpa Canvas, tanpa pin, teks sama. */
function StaticStudio({ isMobile }: { isMobile: boolean }) {
  const [profileId, setProfileId] = useState<LandingProfileId>("mahasiswa")
  const budget = useProfileStore((st) => st.profile.budget.max)
  const setBudget = useProfileStore((st) => st.setBudget)
  const frames: Partial<Record<SceneId, string>> = {
    hero: seqFrameSrc(isMobile ? "mobile" : "desktop", 0),
    kebutuhan: seqFrameSrc(isMobile ? "mobile" : "desktop", 0.27),
  }
  return (
    <>
      <SiteHeader fixed={false} />
      {SCENES.map((s) => (
        <section key={s.id} aria-label={s.label} className={`relative flex min-h-svh flex-col overflow-hidden ${STAGE_INK}`}>
          {frames[s.id] ? (
            <Image src={frames[s.id]!} alt="" fill unoptimized sizes="100vw" className="object-cover" priority={s.id === "hero"} />
          ) : null}
          <div className="relative px-5 pt-[12svh] md:px-[5.5vw] md:pt-[25svh]">
            {s.id === "hero" ? (
              <HeroCopy />
            ) : (
              <>
                <h2 className="max-w-[16ch] text-[8.6vw] leading-[1.04] font-bold tracking-[-0.03em] md:text-[min(3.4vw,52px)]">
                  <Title id={s.id} />
                </h2>
                <p className="mt-4 max-w-[38ch] text-base text-lab-soft">{COPY[s.id].body}</p>
                {s.id === "kebutuhan" ? <ProfilePicker profileId={profileId} onProfile={setProfileId} /> : null}
                {s.id === "final" ? <FinalActions /> : null}
              </>
            )}
          </div>
          {s.id === "kebutuhan" ? <NeedsList profileId={profileId} /> : null}
          {s.id === "rekomendasi" ? <ShowroomCards profileId={profileId} /> : null}
          {s.id === "bandingkan" ? <CompareTable profileId={profileId} /> : null}
          {s.id === "anggaran" ? <BudgetPanel budget={budget} onBudget={setBudget} /> : null}
        </section>
      ))}
      <Footer />
    </>
  )
}
