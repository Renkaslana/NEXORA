import type { Metadata } from "next"
import { labFonts } from "@/app/fonts"
import { getLandingProfiles, getShowroomPicks, getWizardOptions, type LandingProfileId, type ShowroomPick } from "@/lib/api"
import { InstrumentDemo } from "./instrument-demo"

// QA M0 redesign "Bangku Uji": token, font Geist, primitif instrumen, dan data showroom. Bukan halaman final.
export const metadata: Metadata = {
  title: "Dev: primitif instrumen",
  robots: { index: false, follow: false },
}

export default function InstrumentPage() {
  const profiles = getLandingProfiles()
  const picks = Object.fromEntries(profiles.map((p) => [p.id, getShowroomPicks(p.id, 8)])) as Record<
    LandingProfileId,
    ShowroomPick[]
  >
  const { budgetRange } = getWizardOptions()

  return (
    <main className={`${labFonts} font-lab min-h-svh bg-alu text-lab-ink`}>
      <InstrumentDemo profiles={profiles} picks={picks} budgetRange={budgetRange} />
    </main>
  )
}
