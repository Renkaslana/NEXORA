import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FlowHeader } from "@/components/layout/flow-header";
import { DetailView } from "@/components/laptop/detail-view";
import { getLaptopSlugs } from "@/lib/api";
import { allDetailLaptops } from "@/lib/detail-catalog";
import { formatRupiahShort } from "@/lib/format";
import { seoMetadata } from "@/lib/seo";

// /laptop/[slug] — Detail Laptop (PRD §8, §19). Mendukung ?mock=error (PRD §26).

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return getLaptopSlugs().map((slug) => ({ slug }));
}

// Judul dan canonical unik per laptop. generateMetadata mengorbankan prefetch, tetapi diperlukan
// agar 462 halaman tidak dianggap duplikat oleh Google.
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const laptop = allDetailLaptops.find((item) => item.slug === slug);
  const path = `/laptop/${slug}`;

  if (!laptop) {
    return seoMetadata({
      title: "Laptop tidak ditemukan",
      description: "Halaman laptop yang dicari tidak tersedia di katalog SPECO.",
      path,
    });
  }

  const name = `${laptop.brand} ${laptop.model}`;
  return seoMetadata({
    title: `${name} - Spesifikasi & Rekomendasi`,
    description: `${name} sekitar ${formatRupiahShort(laptop.priceIdr)}, ${laptop.cpu.name}, RAM ${laptop.ram.gb} GB, layar ${laptop.display.inch} inci ${laptop.display.panel}. Lihat skor SAW, kelebihan, dan trade-off di SPECO.`,
    path,
    image: laptop.imageUrl || undefined,
  });
}

export default function LaptopPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<FlowHeader />}>
      <LaptopDetail params={params} />
    </Suspense>
  );
}

async function LaptopDetail({ params }: { params: Params }) {
  const { slug } = await params;
  if (!getLaptopSlugs().includes(slug)) notFound();

  const laptop = allDetailLaptops.find((item) => item.slug === slug);
  const jsonLd = laptop
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: `${laptop.brand} ${laptop.model}`,
        sku: laptop.id,
        brand: { "@type": "Brand", name: laptop.brand },
        description: laptop.pros.join(". "),
        image: laptop.imageUrl ? [laptop.imageUrl] : undefined,
        offers:
          laptop.priceIdr > 0
            ? {
                "@type": "Offer",
                priceCurrency: "IDR",
                price: laptop.priceIdr,
                availability: "https://schema.org/InStock",
              }
            : undefined,
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}
      <DetailView slug={slug} />
    </>
  );
}
