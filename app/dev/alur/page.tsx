import type { Metadata } from "next"
import { instrumentSerif, labFonts } from "@/app/fonts"
import { TakeStage } from "@/components/studio/take/take-stage"
import { getLandingProfiles } from "@/lib/api"

// Draf gerak kasar (resolusi rendah): Kantor sampai pertanyaan pertama dalam satu pengambilan gambar.
export const metadata: Metadata = {
  title: "Dev: alur sesudah persona",
  robots: { index: false, follow: false },
}

export default function AlurDraftPage() {
  return (
    <main className={`${labFonts} ${instrumentSerif.variable} font-lab bg-[#050506]`}>
      <TakeStage profiles={getLandingProfiles()} />
    </main>
  )
}
