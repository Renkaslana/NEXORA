import { Archivo, Geist, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";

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
 * Font landing sinematik (docs/redesign/BLUEPRINT_V3.md): Geist untuk judul & UI, IBM Plex Mono untuk label
 * teknis kecil dan angka. Tidak dipasang di root layout supaya halaman lama tidak ikut memuatnya; pasang
 * `labFonts` di pembungkus rute yang memakai tampilan baru, lalu pakai kelas `font-lab` / `font-lab-mono`.
 */
export const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const labFonts = `${geist.variable} ${plexMono.variable}`;

/**
 * Font landing (dipilih Fahren, 27 Des 2026): satu keluarga untuk judul dan teks. Sumbu lebar dipakai judul (112%)
 * supaya terasa kokoh seperti tulisan di bodi perangkat. Pasang bersama kelas `lp-type` (persona-stage.css).
 */
export const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});
