import type { Metadata } from "next";
import { labFonts } from "@/app/fonts";
import { StudioLanding } from "@/components/studio/studio-landing";

// Landing sinematik v3 (docs/redesign/BLUEPRINT_V3.md). Landing lama `components/landing/stitch-landing.tsx`
// sengaja tidak dihapus (keputusan Fahren, 17 Des 2026): tidak dipakai di `/`.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <main className={`${labFonts} font-lab bg-alu text-lab-ink`}>
      <StudioLanding />
    </main>
  );
}
