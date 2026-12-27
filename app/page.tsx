import type { Metadata } from "next";
import { archivo } from "@/app/fonts";
import { Footer } from "@/components/layout/footer";
import { LandingStage } from "@/components/studio/landing/landing-stage";
import { getLandingProfiles } from "@/lib/api";

// Landing "Satu laptop, banyak dunia" (docs/DECISIONS.md, 28 Des 2026). Landing sebelumnya masih bisa dilihat di /dev/studio.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <main className={`${archivo.variable} lp-type bg-[#050506]`}>
        <LandingStage profiles={getLandingProfiles()} />
      </main>
      <Footer />
    </>
  );
}
