"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useDeferredValue, useEffect, useRef, useState } from "react"
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"
import { Button } from "@/components/ui/button"
import { StateMessage } from "@/components/ui/state-message"
import { formatRupiahShort } from "@/lib/format"

/** Data secukupnya untuk daftar dan pencarian; spek lengkap ada di halaman detail. */
export interface CatalogItem {
  slug: string
  brand: string
  model: string
  priceIdr: number
  cpu: string
  gpu: string
  ramGb: number
  storageGb: number
}

/** Jeda sebelum kata cari ditulis ke alamat halaman: Safari membatasi seberapa sering alamat boleh diubah. */
const URL_DELAY_MS = 300
const byName = (a: string, b: string) => a.localeCompare(b, "id")

/** "16 GB" dan "16gb" dianggap sama; tanda baca diabaikan ("i5-1235U" = "i5 1235u"). */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/(\d)\s+(gb|tb)\b/g, "$1$2")
    .split(/[^a-z0-9.]+/)
    .filter(Boolean)
}

function textOf(l: CatalogItem): string {
  const storage = l.storageGb >= 1000 ? `${l.storageGb}gb ${Math.round(l.storageGb / 1000)}tb` : `${l.storageGb}gb`
  return ` ${words(`${l.brand} ${l.model} ${l.cpu} ${l.gpu} ram ${l.ramGb}gb ssd ${storage}`).join(" ")}`
}

/** Setiap kata harus menjadi awal salah satu kata di data laptop, urutannya bebas ("6gb" tidak cocok dengan "16gb"). */
function search(items: CatalogItem[], query: string): CatalogItem[] {
  const wanted = words(query)
  return wanted.length ? items.filter((l) => wanted.every((w) => textOf(l).includes(` ${w}`))) : items
}

function brandAnchor(brand: string): string {
  return `brand-${brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}`
}

function CatalogList({ items }: { items: CatalogItem[] }) {
  const brands = [...new Set(items.map((l) => l.brand))].sort(byName)
  return (
    <>
      <nav aria-label="Lompat ke merek" className="mt-6 flex flex-wrap gap-2">
        {brands.map((brand) => (
          <a
            key={brand}
            href={`#${brandAnchor(brand)}`}
            className="rounded-full border border-border px-3 py-1.5 type-small text-text hover:bg-muted"
          >
            {brand}
          </a>
        ))}
      </nav>
      <div className="mt-10 flex flex-col gap-10">
        {brands.map((brand) => {
          const own = items.filter((l) => l.brand === brand)
          return (
            <section key={brand} id={brandAnchor(brand)} aria-labelledby={`${brandAnchor(brand)}-title`} className="scroll-mt-20">
              <h2 id={`${brandAnchor(brand)}-title`} className="text-xl font-semibold text-text">
                {brand} <span className="type-small font-normal text-text-muted">({own.length})</span>
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {own.map((l) => (
                  <li key={l.slug}>
                    <Link
                      href={`/laptop/${l.slug}`}
                      className="block rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted"
                    >
                      <span className="block type-body font-medium text-text">{l.model}</span>
                      <span className="mt-1 block type-small text-text-muted">
                        {formatRupiahShort(l.priceIdr)} · {l.cpu} · RAM {l.ramGb} GB
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </>
  )
}

function CatalogView({ items, query, onQuery }: { items: CatalogItem[]; query: string; onQuery: (q: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const shown = useDeferredValue(query)
  const found = search(items, shown)
  const active = shown.trim() !== ""
  const clear = () => {
    onQuery("")
    input.current?.focus()
  }

  return (
    <>
      <form role="search" className="mt-6 max-w-xl" onSubmit={(e) => (e.preventDefault(), input.current?.blur())}>
        <label htmlFor="cari-laptop" className="type-small font-semibold text-text">
          Cari laptop
        </label>
        <div className="relative mt-2">
          <MagnifyingGlassIcon aria-hidden size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-text-muted" />
          <input
            ref={input}
            id="cari-laptop"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            aria-describedby="cari-contoh"
            className="h-12 w-full rounded-control border border-border-strong bg-bg pr-12 pl-11 type-body text-text focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={clear}
              aria-label="Hapus pencarian"
              className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-control text-text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-primary"
            >
              <XIcon aria-hidden size={18} />
            </button>
          ) : null}
        </div>
        <p id="cari-contoh" className="mt-2 type-small font-normal text-text-muted">
          Merek, seri, prosesor, kartu grafis, atau memori. Contoh: asus ryzen 7 16gb
        </p>
      </form>
      <p role="status" className={active ? "mt-6 type-body font-semibold text-text" : "sr-only"}>
        {active ? `${found.length} laptop cocok` : ""}
      </p>
      {found.length ? (
        <CatalogList items={found} />
      ) : (
        <StateMessage
          icon={MagnifyingGlassIcon}
          title="Tidak ada laptop yang cocok"
          body="Coba kurangi kata kunci atau periksa ejaannya."
          className="mt-4"
        >
          <Button onClick={clear}>Hapus pencarian</Button>
          <Button asChild variant="ghost">
            <Link href="/rekomendasi/budget">Mulai Rekomendasi</Link>
          </Button>
        </StateMessage>
      )}
    </>
  )
}

/** Daftar katalog dengan pencarian. Kata cari disimpan di `?cari=` supaya tetap ada saat kembali dari halaman detail. */
export function CatalogBrowser({ items }: { items: CatalogItem[] }) {
  const params = useSearchParams()
  const [query, setQuery] = useState(params.get("cari") ?? "")

  useEffect(() => {
    const timer = setTimeout(() => {
      const url = new URL(window.location.href)
      const next = query.trim()
      if ((url.searchParams.get("cari") ?? "") === next) return
      if (next) url.searchParams.set("cari", next)
      else url.searchParams.delete("cari")
      url.hash = ""
      window.history.replaceState(null, "", url)
    }, URL_DELAY_MS)
    return () => clearTimeout(timer)
  }, [query])

  return <CatalogView items={items} query={query} onQuery={setQuery} />
}

const ignore = () => {}

/** Isi awal di HTML, untuk mesin pencari dan sebelum JavaScript siap: tampilan yang sama tanpa kata cari. */
export function CatalogFallback({ items }: { items: CatalogItem[] }) {
  return <CatalogView items={items} query="" onQuery={ignore} />
}
