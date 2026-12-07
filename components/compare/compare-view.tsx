"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { cn } from "cn"
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowCounterClockwise"
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft"
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight"
import { ArrowsLeftRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowsLeftRight"
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check"
import { MedalIcon } from "@phosphor-icons/react/dist/ssr/Medal"
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus"
import { TrophyIcon } from "@phosphor-icons/react/dist/ssr/Trophy"
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"
import { FlowHeader } from "@/components/layout/flow-header"
import { LaptopRender } from "@/components/ui/laptop-render"
import { allDetailLaptops } from "@/lib/detail-catalog"
import { compareHref } from "@/lib/routes"
import { Button } from "@/components/ui/button"
import { Chip, StatusChip } from "@/components/ui/chip"
import { Skeleton } from "@/components/ui/skeleton"
import { StateMessage } from "@/components/ui/state-message"
import { firstMissingStep, stepHref } from "@/components/wizard/steps"
import { getLaptops, getRecommendations, getRequirements, parseMockMode, type MockMode, type RecommendationSet } from "@/lib/api"
import { buildCompareRows, compareVerdict, type CompareCell, type CompareRow } from "@/lib/compare-rows"
import { formatRupiah } from "@/lib/format"
import { useApi } from "@/lib/use-api"
import { MAX_COMPARE, rehydrateCompare, useCompareStore } from "@/store/compare"
import { rehydrateProfile, useProfileHydrated, useProfileStore } from "@/store/profile"
import { profileKey, useResultsStore } from "@/store/results"
import { rehydrateSaved, useSavedHydrated, useSavedStore } from "@/store/saved"
import type { Laptop, RecommendationResult, RequirementProfile, UserProfile } from "@/types"

// Komparasi /bandingkan?ids=a,b,c (PRD §18, §14, §26). Kolom pertama selalu "Kebutuhanmu".
// Desktop: tabel dengan header laptop sticky. Mobile: mode kartu per kriteria (opsi PRD §18).

const RESULTS_HREF = "/rekomendasi/hasil"

interface CompareData {
  laptops: Laptop[]
  profile: UserProfile | null
  set: RecommendationSet | null
  requirement: RequirementProfile | null
}

const nameOf = (l: Laptop) => `${l.brand} ${l.model}`

function CellBadges({ cell }: { cell: CompareCell }) {
  return (
    <span className="flex flex-wrap gap-1">
      {cell.status === "met" && <StatusChip status="met" />}
      {cell.status === "short" && <StatusChip status="short" />}
      {cell.status === "near" && <Chip tone="warning">≈ Mendekati</Chip>}
      {cell.best && (
        <Chip tone="primary">
          <MedalIcon weight="bold" className="size-3.5" aria-hidden="true" />
          Unggul
        </Chip>
      )}
    </span>
  )
}

function CompareSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <Skeleton className="h-24 rounded-card bg-surface" />
      <Skeleton className="h-96 rounded-card bg-surface" />
    </div>
  )
}

// ---------------------------------------------------------------- Isi

function CompareBody({ data, ids, announce }: { data: CompareData; ids: string[]; announce: (m: string) => void }) {
  const router = useRouter()
  const removeFromTray = useCompareStore((s) => s.remove)
  const savedHydrated = useSavedHydrated()
  const decision = useSavedStore((s) => s.decision)
  const decide = useSavedStore((s) => s.decide)
  const clearDecision = useSavedStore((s) => s.clearDecision)
  const [onlyDiff, setOnlyDiff] = React.useState(false)

  const { laptops, profile, set, requirement } = data
  const results = new Map<string, RecommendationResult>(
    (set?.items ?? []).filter((i) => ids.includes(i.laptop.id)).map((i) => [i.laptop.id, i.result])
  )
  const rows = buildCompareRows({ laptops, requirement, profile, results })
  const shownRows = onlyDiff ? rows.filter((r) => !r.same) : rows
  const verdict = compareVerdict(rows, laptops, results)
  const chosen = savedHydrated && decision && laptops.some((l) => l.id === decision.laptopId) ? decision.laptopId : null

  const remove = (id: string) => {
    removeFromTray(id)
    const next = ids.filter((x) => x !== id)
    const removed = laptops.find((l) => l.id === id)
    announce(`${removed ? nameOf(removed) : "Laptop"} dihapus dari komparasi.`)
    router.replace(compareHref(next))
  }
  const choose = (l: Laptop) => {
    decide(l.id, ids)
    announce(`Kamu memilih ${nameOf(l)}. Keputusan tersimpan di perangkat ini.`)
  }

  // Di bidang kobalt: "signal" = kuning (banner rekomendasi), "quiet" = garis putih, kuning setelah dipilih (header tabel).
  const chooseButton = (l: Laptop, className?: string, onCobalt?: "signal" | "quiet") => (
    <Button
      size="sm"
      variant={
        onCobalt === "signal"
          ? chosen === l.id
            ? "inverse"
            : "signal"
          : onCobalt === "quiet"
            ? chosen === l.id
              ? "signal"
              : "inverse"
            : chosen === l.id
              ? "primary"
              : "secondary"
      }
      aria-pressed={chosen === l.id}
      onClick={() => (chosen === l.id ? clearDecision() : choose(l))}
      className={className}
    >
      {chosen === l.id ? <CheckIcon weight="bold" aria-hidden="true" /> : <TrophyIcon weight="bold" aria-hidden="true" />}
      {chosen === l.id ? "Pilihanmu" : "Pilih laptop ini"}
    </Button>
  )

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-card border border-border bg-surface px-4 py-3 type-small text-text-muted">
        <span>
          <strong className="num font-semibold text-text">{laptops.length}</strong> laptop dipilih
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="num font-semibold text-text">{rows.length}</strong> kriteria dibandingkan
        </span>
        <span aria-hidden="true">·</span>
        <span>{profile ? "Profil kebutuhan aktif" : "Profil kebutuhan belum diisi"}</span>
      </div>

      {/* ------------------------------------------------------------ Paling cocok untukmu */}
      {verdict && (
        <section aria-labelledby="verdict-title" data-tone="cobalt" className="flex flex-col gap-3 rounded-[20px] bg-cobalt-600 p-5 text-white md:flex-row md:items-center md:gap-6 md:p-6">
          <TrophyIcon weight="fill" className="size-8 shrink-0 text-signal" aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-1">
            <h2 id="verdict-title" className="type-h3 text-white">
              Paling cocok untukmu: {nameOf(verdict.winner)}
            </h2>
            <p className="type-body text-cobalt-100">{verdict.text}</p>
          </div>
          {chooseButton(verdict.winner, "self-start md:self-center", "signal")}
        </section>
      )}
      {!profile && (
        <p className="rounded-card bg-surface p-4 type-small font-normal text-text">
          Kolom “Kebutuhanmu” masih kosong.{" "}
          <Link href={stepHref("budget")} className="text-primary hover:underline">
            Isi Wizard
          </Link>{" "}
          untuk melihat mana yang memenuhi kebutuhanmu.
        </p>
      )}

      {chosen && (
        <p role="status" className="flex items-start gap-3 rounded-card bg-success/8 px-4 py-3 type-small text-text">
          <CheckIcon weight="bold" className="size-4 shrink-0 text-success" aria-hidden="true" />
          <span>
            Keputusanmu: <strong className="font-semibold">{nameOf(laptops.find((l) => l.id === chosen)!)}</strong>. Tersimpan
            di perangkat ini.
          </span>
        </p>
      )}

      {/* ------------------------------------------------------------ Kontrol */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="size-5 accent-primary" />
          <span className="type-small text-text">
            Tampilkan hanya perbedaan <span className="text-text-muted">(sembunyikan nilai yang sama)</span>
          </span>
        </label>
        {laptops.length < MAX_COMPARE && (
          <Button asChild variant="secondary" size="sm">
            <Link href="/katalog">
              <PlusIcon weight="bold" aria-hidden="true" /> Tambah dari katalog
            </Link>
          </Button>
        )}
      </div>

      {/* ------------------------------------------------------------ Desktop: tabel */}
      <div className="hidden md:block">
        <table className="w-full table-fixed border-separate border-spacing-0 type-small">
          <caption className="sr-only">Perbandingan {laptops.map(nameOf).join(", ")} dengan kebutuhanmu</caption>
          {/* R4: header sticky di bidang kobalt; pilihan laptop memakai tombol kuning. */}
          <thead data-tone="cobalt" className="sticky top-0 z-10 text-white">
            <tr>
              <th scope="col" className="w-[14%] rounded-tl-[16px] bg-cobalt-600 p-3 text-left align-bottom font-medium text-cobalt-100">
                Spesifikasi
              </th>
              <th scope="col" className="w-[18%] bg-cobalt-700 p-3 text-left align-bottom">
                <span className="type-small text-white">Kebutuhanmu</span>
              </th>
              {laptops.map((l, i) => (
                <th
                  key={l.id}
                  scope="col"
                  className={cn(
                    "bg-cobalt-600 p-3 text-left align-top font-normal",
                    i === laptops.length - 1 && "rounded-tr-[16px]"
                  )}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <LaptopRender
                        image={l.image}
                        customSrc={l.imageUrl}
                        decorative
                        label={false}
                        className="w-16 shrink-0 rounded-control"
                        sizes="80px"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(l.id)}
                        aria-label={`Hapus ${nameOf(l)} dari komparasi`}
                        className="text-white hover:bg-cobalt-700 active:bg-cobalt-800"
                      >
                        <XIcon weight="bold" aria-hidden="true" />
                      </Button>
                    </div>
                    <Link href={`/laptop/${l.slug}`} className="type-small font-semibold text-white hover:underline">
                      {nameOf(l)}
                    </Link>
                    <span className="num type-micro text-cobalt-100">{formatRupiah(l.priceIdr)}</span>
                    {chooseButton(l, "self-start", "quiet")}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shownRows.map((row) => (
              <tr key={row.id}>
                <th scope="row" className="border-b border-border p-3 text-left align-top font-medium text-text">
                  {row.label}
                </th>
                <td className="border-b border-border bg-surface p-3 align-top text-text-muted">{row.need}</td>
                {row.cells.map((cell) => (
                  <td key={cell.laptopId} className={cn("border-b border-border p-3 align-top", chosen === cell.laptopId && "bg-primary-soft/60")}>
                    <span className={cn("flex flex-col gap-1.5", row.id === "kecocokan" && "type-h3")}>
                      <span className={cn(row.id === "kecocokan" ? "num text-text" : "text-text")}>{cell.text}</span>
                      <CellBadges cell={cell} />
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ------------------------------------------------------------ Mobile: kartu per kriteria */}
      <div className="flex flex-col gap-4 md:hidden">
        <ul className="flex flex-col gap-2" aria-label="Laptop yang dibandingkan">
          {laptops.map((l, i) => (
            <li key={l.id} className="flex items-center gap-3 rounded-card border border-border p-3">
              <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-surface type-small text-text" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Link href={`/laptop/${l.slug}`} className="truncate type-small font-semibold text-text hover:underline">
                  {nameOf(l)}
                </Link>
                {chooseButton(l, "self-start")}
              </div>
              <Button variant="ghost" size="icon" onClick={() => remove(l.id)} aria-label={`Hapus ${nameOf(l)} dari komparasi`}>
                <XIcon weight="bold" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
        {shownRows.map((row: CompareRow) => (
          <section key={row.id} aria-labelledby={`m-${row.id}`} className="flex flex-col gap-3 rounded-card bg-surface p-4">
            <div className="flex flex-col gap-0.5">
              <h3 id={`m-${row.id}`} className="type-body font-semibold text-text">
                {row.label}
              </h3>
              <p className="type-small font-normal text-text-muted">Kebutuhanmu: {row.need}</p>
            </div>
            <ul className="flex flex-col gap-2">
              {row.cells.map((cell, i) => (
                <li key={cell.laptopId} className="flex flex-col gap-1.5 rounded-control bg-bg p-3">
                  <p className="type-small text-text">
                    <span className="num mr-2 text-text-muted">{String.fromCharCode(65 + i)}</span>
                    <span className="font-medium">{nameOf(laptops[i])}:</span> {cell.text}
                  </p>
                  <CellBadges cell={cell} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {onlyDiff && shownRows.length < rows.length && (
        <p className="type-small font-normal text-text-muted" aria-live="polite">
          {rows.length - shownRows.length} baris dengan nilai sama disembunyikan.
        </p>
      )}
      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
        <p className="type-small text-text-muted">
          <strong className="font-semibold text-text">Cara membaca:</strong> “Unggul” menandai nilai terbaik di
          baris itu. ✓ berarti memenuhi kebutuhanmu, ✕ berarti kurang, dan “≈ Mendekati” berarti masih dalam
          toleransi 10% dari budget.
        </p>
        <Button asChild variant="secondary" size="sm" className="self-start">
          <Link href="/katalog">
            Bandingkan laptop lain <ArrowRightIcon weight="bold" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Pemuatan

function CompareLoader({ ids, mock, onRetry, announce }: { ids: string[]; mock: MockMode | null; onRetry: () => void; announce: (m: string) => void }) {
  const [load] = React.useState(() => async (): Promise<CompareData> => {
    const current = useProfileStore.getState().profile
    const profile = firstMissingStep(current) ? null : current
    const { key, data } = useResultsStore.getState()
    const cached = profile && key === profileKey(profile) ? data : null
    const [laptops, set, requirement] = await Promise.all([
      getLaptops(ids, { mock }),
      profile ? (cached ? Promise.resolve(cached) : getRecommendations(profile)) : Promise.resolve(null),
      profile ? getRequirements(profile) : Promise.resolve(null),
    ])
    return { laptops, profile, set, requirement }
  })
  const state = useApi(load)

  if (state.status === "loading") {
    return (
      <>
        <span className="sr-only" role="status">
          Memuat komparasi…
        </span>
        <CompareSkeleton />
      </>
    )
  }
  if (state.status === "error") {
    return (
      <StateMessage icon={WarningCircleIcon} tone="danger" title="Gagal memuat komparasi" body="Terjadi kesalahan saat memuat data laptop. Pilihanmu tetap tersimpan.">
        <Button onClick={onRetry}>
          <ArrowCounterClockwiseIcon weight="bold" aria-hidden="true" /> Coba lagi
        </Button>
        <Button asChild variant="secondary">
          <Link href={RESULTS_HREF}>Kembali ke hasil</Link>
        </Button>
      </StateMessage>
    )
  }
  if (state.data.laptops.length < 2) return <EmptyCompare />
  return <CompareBody data={state.data} ids={state.data.laptops.map((l) => l.id)} announce={announce} />
}

function EmptyCompare() {
  const catalog = allDetailLaptops.filter((laptop) => laptop.id.startsWith("cat-")).slice(0, 4)
  const presets = [catalog.slice(0, 2), catalog.slice(2, 4)].filter((pair) => pair.length === 2)
  const steps = [
    `Buka katalog dan pilih dua sampai ${MAX_COMPARE} laptop`,
    "Lihat perbedaan spesifikasi, harga, dan skor SAW",
    "Tandai satu laptop sebagai pilihanmu",
  ]

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 rounded-[24px] border border-border bg-surface p-6 md:p-8">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
          <ArrowsLeftRightIcon weight="bold" className="size-6" aria-hidden="true" />
        </span>
        <div>
          <h2 className="type-h3 text-text">Pilih minimal dua laptop</h2>
          <p className="type-body mt-1 text-text-muted">
            Bandingkan spesifikasi, harga, dan skor kecocokan SAW secara berdampingan. Maksimal {MAX_COMPARE} laptop
            dalam satu perbandingan.
          </p>
        </div>
      </div>

      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map((text, index) => (
          <li key={text} className="flex items-start gap-3 rounded-card border border-border bg-bg p-3">
            <span className="num grid size-7 shrink-0 place-items-center rounded-full bg-primary text-white type-small font-semibold">
              {index + 1}
            </span>
            <span className="type-small text-text">{text}</span>
          </li>
        ))}
      </ol>

      {presets.length > 0 && (
        <div className="rounded-card border border-border bg-bg p-4">
          <p className="type-small font-semibold text-text">Contoh perbandingan cepat</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {presets.map((pair) => (
              <Link
                key={pair.map((laptop) => laptop.id).join("-")}
                href={compareHref(pair.map((laptop) => laptop.id))}
                className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface p-3 type-small text-text hover:border-primary"
              >
                <span className="min-w-0">
                  <span className="block truncate">{nameOf(pair[0])}</span>
                  <span className="text-text-muted">vs</span>
                  <span className="block truncate">{nameOf(pair[1])}</span>
                </span>
                <ArrowRightIcon weight="bold" className="size-4 shrink-0 text-primary" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/katalog">
            Jelajahi katalog laptop <ArrowRightIcon weight="bold" aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/rekomendasi/budget">Mulai kuis rekomendasi</Link>
        </Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Halaman

export function CompareView() {
  const params = useSearchParams();
  const mock = parseMockMode(params.get("mock"));
  const ids = [...new Set((params.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, MAX_COMPARE);
  const hydrated = useProfileHydrated();
  const [attempt, setAttempt] = React.useState(0);
  const [message, setMessage] = React.useState<string | null>(null);
  const announce = React.useCallback((m: string) => setMessage(m), []);

  React.useEffect(() => {
    rehydrateProfile();
    rehydrateSaved();
    rehydrateCompare();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text antialiased">
      <FlowHeader tone="cobalt" />
      <main className="page-container flex w-full flex-1 flex-col gap-6 pt-6 pb-20 md:pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/katalog" className="inline-flex min-h-10 items-center gap-1.5 rounded-control type-small font-medium text-primary hover:underline">
            <ArrowLeftIcon weight="bold" className="size-4" aria-hidden="true" /> Kembali ke katalog
          </Link>
          <span className="type-small text-text-muted">Langkah 2 dari 3 · Bandingkan</span>
        </div>

        <div className="flex flex-col gap-2">
          <span className="w-fit rounded-full bg-primary-soft px-3 py-1 type-small font-medium text-primary">
            Komparasi head-to-head
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-text md:text-4xl">
            Bandingkan spesifikasi laptop
          </h1>
          <p className="type-body max-w-2xl text-text-muted">
            Lihat perbedaan spesifikasi, harga, dan skor kecocokan SAW secara berdampingan sebelum mengambil keputusan.
          </p>
        </div>

        {!hydrated ? (
          <CompareSkeleton />
        ) : ids.length < 2 ? (
          <EmptyCompare />
        ) : (
          <CompareLoader key={`${ids.join(",")}-${mock}-${attempt}`} ids={ids} mock={mock} onRetry={() => setAttempt((a) => a + 1)} announce={announce} />
        )}
        <p className="sr-only" aria-live="polite">
          {message}
        </p>
      </main>
    </div>
  );
}
