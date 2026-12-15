import { Instrument_Serif } from "next/font/google";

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
