import { Suspense } from "react";
import { FlowHeader } from "@/components/layout/flow-header";
import { ResultsView } from "@/components/results/results-view";
import { seoMetadata } from "@/lib/seo";

// /rekomendasi/hasil — Hasil Rekomendasi (PRD §8, §17). Mendukung ?mock=error|empty (PRD §26).
export const metadata = seoMetadata({
  title: "Hasil Rekomendasi Laptop",
  description: "Lihat laptop terbaik sesuai budget, jurusan, dan kebutuhanmu dengan penjelasan skor SAW di SPECO.",
  path: "/rekomendasi/hasil",
});

export default function HasilPage() {
  return (
    <Suspense fallback={<FlowHeader />}>
      <ResultsView />
    </Suspense>
  );
}
