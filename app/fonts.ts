import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";

/**
 * Font cerita (redesign sinematik, docs/redesign/CREATIVE_DIRECTION.md §5): serif untuk kata-kata manusia,
 * dipasangkan dengan JetBrains Mono untuk angka spek. Diekspor terpisah supaya canvas 3D (layar laptop)
 * bisa memakai nama family yang sama lewat `.style.fontFamily`.
 */
export const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

/**
 * Font arah "Bangku Uji" (docs/redesign/CREATIVE_DIRECTION.md §3): Geist untuk semua teks, Geist Mono untuk
 * angka & readout. Tidak dipasang di root layout supaya halaman lama tidak ikut memuatnya; pasang
 * `labFonts` di pembungkus rute yang memakai tampilan baru, lalu pakai kelas `font-lab` / `font-lab-mono`.
 */
export const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const labFonts = `${geist.variable} ${geistMono.variable}`;
