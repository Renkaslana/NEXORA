import type { Metadata } from "next"
import { labFonts } from "@/app/fonts"
import { StudioDemo } from "./studio-demo"

// QA M1B redesign "Bangku Uji": mesin timeline (jam studio, kamera, scroll) dengan laptop uji dari M1A.
// Bukan halaman final. Uji mode: ?kualitas=high|low|static
export const metadata: Metadata = {
  title: "Dev: studio M1B",
  robots: { index: false, follow: false },
}

export default function StudioPage() {
  return (
    <main className={`${labFonts} font-lab bg-alu text-lab-ink`}>
      <StudioDemo />
    </main>
  )
}
