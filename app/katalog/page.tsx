import { Suspense } from "react";
import { CatalogBrowser, CatalogFallback, type CatalogItem } from "@/components/laptop/catalog-browser";
import { Navbar } from "@/components/layout/navbar";
import { allDetailLaptops } from "@/lib/detail-catalog";
import { seoMetadata } from "@/lib/seo";

export const metadata = seoMetadata({
  title: "Katalog 450 Laptop Mahasiswa",
  description:
    "Jelajahi seluruh katalog laptop SPECO berdasarkan merek. Buka detail untuk melihat spesifikasi, skor SAW, kelebihan, dan kekurangan.",
  path: "/katalog",
});

const items: CatalogItem[] = allDetailLaptops.map((l) => ({
  slug: l.slug,
  brand: l.brand,
  model: l.model,
  priceIdr: l.priceIdr,
  cpu: l.cpu.name,
  gpu: l.gpu.name,
  ramGb: l.ram.gb,
  storageGb: l.storage.gb,
}));

export default function KatalogPage() {
  const brandCount = new Set(items.map((l) => l.brand)).size;

  return (
    <div className="flex min-h-full flex-col">
      <Navbar />
      <main className="page-container flex-1 py-10">
        <h1 className="text-3xl font-extrabold tracking-tight text-text">Katalog laptop SPECO</h1>
        <p className="type-body mt-2 max-w-2xl text-text-muted">
          {items.length} perangkat dari {brandCount} merek. Setiap halaman detail memuat spesifikasi, perkiraan harga,
          dan penjelasan skor rekomendasi SAW.
        </p>
        <Suspense fallback={<CatalogFallback items={items} />}>
          <CatalogBrowser items={items} />
        </Suspense>
      </main>
    </div>
  );
}
