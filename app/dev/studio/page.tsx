import type { Metadata } from "next"
import { labFonts } from "@/app/fonts"
import { StudioLanding } from "@/components/studio/studio-landing"

// QA landing sinematik: landing sebelum 28 Des 2026, dengan HUD diagnostik. Uji mode: ?kualitas=high|low|static
export const metadata: Metadata = {
  title: "Dev: studio",
  robots: { index: false, follow: false },
}

export default function StudioPage() {
  return (
    <main className={`${labFonts} font-lab bg-alu text-lab-ink`}>
      <StudioLanding debug />
    </main>
  )
}
