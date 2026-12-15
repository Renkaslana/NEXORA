// Konten cerita landing sinematik "Kamu, dalam angka" (docs/COPY-LANDING.md §2–3).
// Jangan diimpor dari komponen: akses lewat `lib/api.ts`.
// Spek contoh mengikuti pola katalog; angka asli dipasang saat landing disambung ke data.

export interface StoryLine {
  /** Kalimat cerita yang diketik (serif). */
  story: string;
  /** Hasil terjemahan menjadi spek (mono), ditampilkan sebagai chip. */
  specs: string[];
}

export const heroStoryLines: StoryLine[] = [
  { story: "Anak DKV, sering render, budget 12 juta", specs: ["Ryzen 7", "RTX 4050", "100% sRGB"] },
  { story: "Kerja kantor, Excel seharian, sering meeting", specs: ["Core i5", "16 GB", "Baterai 10 jam"] },
  { story: "Anak SMK TKJ, butuh port LAN", specs: ["Core i3", "RJ-45", "8 GB"] },
  { story: "Edit konten, dibawa ke mana-mana", specs: ["Apple M3", "16 GB", "1,24 kg"] },
  { story: "Laptop buat keluarga, yang penting awet", specs: ["Core i3", "SSD 512", "Garansi 2 thn"] },
];

/** Bab 1 "Bising": pertanyaan yang biasa ditanyakan orang sebelum membeli laptop. */
export const noiseQuestions: string[] = [
  "8 GB masih cukup nggak, sih?",
  "Ryzen atau Intel?",
  "Kata temen mending yang ini…",
  "Buat kerja kantor cukup yang mana?",
  "Anak saya butuh laptop sekolah, mulai dari mana?",
  "RTX 3050 atau 4050?",
  "Kok yang di toko beda sama di review?",
  "Harus nunggu promo dulu?",
  "SSD 256 cukup buat kuliah?",
  "Layar 14 atau 15 inci?",
  "Yang tipis pasti lemot, ya?",
  "Laptop gaming bisa buat kerja?",
];

export const noiseResolution = {
  first: "Terlalu banyak suara.",
  second: "Padahal jawabannya ada di kamu.",
};
