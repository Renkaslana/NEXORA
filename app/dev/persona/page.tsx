import type { Metadata } from "next"
import { instrumentSerif, labFonts } from "@/app/fonts"
import { PersonaStage } from "@/components/studio/persona/persona-stage"
import { getLandingProfiles } from "@/lib/api"

// Contoh arah baru landing "Satu laptop, banyak dunia" (27 Des 2026): gambar diam + tipografi, belum dipakai di `/`.
export const metadata: Metadata = {
  title: "Dev: persona",
  robots: { index: false, follow: false },
}

export default function PersonaPage() {
  return (
    <main className={`${labFonts} ${instrumentSerif.variable} font-lab bg-lab-ink`}>
      <PersonaStage profiles={getLandingProfiles()} />
    </main>
  )
}
