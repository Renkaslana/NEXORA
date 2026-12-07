import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { allDetailLaptops } from "@/lib/detail-catalog";
import { formatRupiahShort } from "@/lib/format";
import { seoMetadata } from "@/lib/seo";

export const metadata = seoMetadata({
  title: "Katalog 450 Laptop Mahasiswa",
  description:
    "Jelajahi seluruh katalog laptop SPECO berdasarkan merek. Buka detail untuk melihat spesifikasi, skor SAW, kelebihan, dan kekurangan.",
  path: "/katalog",
});

function brandAnchor(brand: string): string {
  return `brand-${brand.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}`;
}

export default function KatalogPage() {
  const brands = [...new Set(allDetailLaptops.map((laptop) => laptop.brand))].sort((a, b) => a.localeCompare(b));

  return (
    <div className="flex min-h-full flex-col">
      <Navbar />
      <main className="page-container flex-1 py-10">
        <h1 className="text-3xl font-extrabold tracking-tight text-text">Katalog laptop SPECO</h1>
        <p className="type-body mt-2 max-w-2xl text-text-muted">
          {allDetailLaptops.length} perangkat dari {brands.length} merek. Setiap halaman detail memuat spesifikasi,
          perkiraan harga, dan penjelasan skor rekomendasi SAW.
        </p>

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
            const items = allDetailLaptops.filter((laptop) => laptop.brand === brand);
            return (
              <section key={brand} id={brandAnchor(brand)} aria-labelledby={`${brandAnchor(brand)}-title`}>
                <h2 id={`${brandAnchor(brand)}-title`} className="text-xl font-semibold text-text">
                  {brand} <span className="type-small font-normal text-text-muted">({items.length})</span>
                </h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((laptop) => (
                    <li key={laptop.id}>
                      <Link
                        href={`/laptop/${laptop.slug}`}
                        className="block rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted"
                      >
                        <span className="block type-body font-medium text-text">{laptop.model}</span>
                        <span className="mt-1 block type-small text-text-muted">
                          {formatRupiahShort(laptop.priceIdr)} · {laptop.cpu.name} · RAM {laptop.ram.gb} GB
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
