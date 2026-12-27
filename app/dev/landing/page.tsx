import type { Metadata } from "next"
import { archivo } from "@/app/fonts"
import { Footer } from "@/components/layout/footer"
import { FilmMeter } from "@/components/studio/landing/film-meter"
import { LandingStage } from "@/components/studio/landing/landing-stage"
import { getLandingProfiles } from "@/lib/api"

// QA landing: isinya sama dengan `/`, ditambah alat ukur kelancaran (?ukur).
export const metadata: Metadata = {
  title: "Dev: uji landing",
  robots: { index: false, follow: false },
}

export default function LandingTestPage() {
  return (
    <>
      <main className={`${archivo.variable} lp-type bg-[#050506]`}>
        <LandingStage profiles={getLandingProfiles()} />
        <FilmMeter />
      </main>
      <Footer />
    </>
  )
}
