import type { Metadata } from "next"
import { instrumentSerif, labFonts } from "@/app/fonts"
import { AlurStage } from "@/components/studio/take/alur-stage"
import { getLandingProfiles } from "@/lib/api"

// Draf gerak kasar (resolusi rendah): laptop Kantor dibedah, anggaran dan pilihan sebagai web biasa, lalu CTA 3D.
export const metadata: Metadata = {
  title: "Dev: alur sesudah persona",
  robots: { index: false, follow: false },
}

export default function AlurDraftPage() {
  return (
    <main className={`${labFonts} ${instrumentSerif.variable} font-lab bg-[#050506]`}>
      <AlurStage profiles={getLandingProfiles()} />
    </main>
  )
}
