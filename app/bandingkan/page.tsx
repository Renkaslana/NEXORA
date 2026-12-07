import { Suspense } from "react";
import { CompareView } from "@/components/compare/compare-view";
import { FlowHeader } from "@/components/layout/flow-header";
import { seoMetadata } from "@/lib/seo";

// /bandingkan?ids=a,b,c — Komparasi 2–3 laptop (PRD §8, §18). Query string agar bisa dibagikan.
// Mendukung ?mock=error (PRD §26).
export const metadata = seoMetadata({
  title: "Bandingkan Laptop",
  description: "Bandingkan spesifikasi, harga, dan skor SAW antar laptop pilihan mahasiswa di SPECO.",
  path: "/bandingkan",
});

export default function BandingkanPage() {
  return (
    <Suspense fallback={<FlowHeader />}>
      <CompareView />
    </Suspense>
  );
}
