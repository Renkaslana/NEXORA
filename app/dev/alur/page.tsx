import type { Metadata } from "next"
import { archivo } from "@/app/fonts"
import { AlurStage } from "@/components/studio/take/alur-stage"
import { getLandingProfiles } from "@/lib/api"

// Draf gerak kasar (resolusi rendah): laptop Kantor dibedah, anggaran sebagai web biasa, lalu CTA 3D.
export const metadata: Metadata = {
  title: "Dev: alur sesudah persona",
  robots: { index: false, follow: false },
}

export default function AlurDraftPage() {
  return (
    <main className={`${archivo.variable} lp-type bg-[#050506]`}>
      <AlurStage profiles={getLandingProfiles()} />
    </main>
  )
}
