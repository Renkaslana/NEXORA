import { Suspense } from "react";
import { FlowHeader } from "@/components/layout/flow-header";
import { AnalysisView } from "@/components/results/analysis-view";
import { seoMetadata } from "@/lib/seo";

// /rekomendasi/analisis — layar proses (PRD §8, §14, §25). Mendukung ?mock=error|empty (PRD §26).
export const metadata = seoMetadata({
  title: "Menganalisis Kebutuhan",
  description: "SPECO mengolah 450 data laptop dengan algoritma SAW sesuai profil dan anggaranmu.",
  path: "/rekomendasi/analisis",
});

export default function AnalisisPage() {
  return (
    <Suspense fallback={<FlowHeader />}>
      <AnalysisView />
    </Suspense>
  );
}
