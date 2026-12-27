import type { Metadata } from "next"
import { instrumentSerif, labFonts } from "@/app/fonts"
import { Anggaran, Bandingkan, Pembuka, Penutup, Rekomendasi } from "@/components/studio/landing/landing-sections"
import { PersonaStage } from "@/components/studio/persona/persona-stage"
import { getLandingProfiles } from "@/lib/api"

// Draf landing baru "Satu laptop, banyak dunia". Selain persona, tiap bagian masih gambar diam (belum tersambung gerak).
export const metadata: Metadata = {
  title: "Dev: landing baru",
  robots: { index: false, follow: false },
}

export default function LandingDraftPage() {
  return (
    <main className={`${labFonts} ${instrumentSerif.variable} font-lab bg-[#050506]`}>
      <Pembuka />
      <PersonaStage profiles={getLandingProfiles()} />
      <Rekomendasi />
      <Bandingkan />
      <Anggaran />
      <Penutup />
    </main>
  )
}
