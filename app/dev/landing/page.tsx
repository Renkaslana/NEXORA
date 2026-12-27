import type { Metadata } from "next"
import { archivo } from "@/app/fonts"
import { FilmMeter } from "@/components/studio/landing/film-meter"
import { LandingStage } from "@/components/studio/landing/landing-stage"
import { getLandingProfiles } from "@/lib/api"

// Draf landing baru "Satu laptop, banyak dunia". Semua bagian tersambung dalam satu gerak; `/` belum diganti.
export const metadata: Metadata = {
  title: "Dev: landing baru",
  robots: { index: false, follow: false },
}

export default function LandingDraftPage() {
  return (
    <main className={`${archivo.variable} lp-type bg-[#050506]`}>
      <LandingStage profiles={getLandingProfiles()} />
      <FilmMeter />
    </main>
  )
}
