# TECHNICAL_IMPLEMENTATION — Arsitektur & Strategi Teknis

Prinsip: **tambah dependensi sesedikit mungkin, 3D hanya di tempat yang bermakna, halaman keputusan tetap ringan.**
Versi pasti tiap library dicek saat instalasi (lewat dokumentasi resminya), bukan diasumsikan.

## 1. Evaluasi stack sekarang

| Sudah ada | Dipakai untuk redesign? |
| --- | --- |
| Next.js 16 App Router, React 19 | Ya. Server Components untuk halaman keputusan; Client Components hanya untuk scene dan interaksi |
| Tailwind v4 `@theme` | Ya. Token baru (`--stage`, `--paper`, `--signal`, aksen profil, gerak) |
| `motion` v14 | Ya, **motor animasi utama** UI: reveal, layout, gesture, `useScroll`/`useTransform` untuk scrub |
| Radix/shadcn | Ya, primitif aksesibel (dialog, tooltip, slider, tabs) |
| Zustand | Ya, + satu store kecil untuk state scene (profil aktif, progres bab) |
| Phosphor | Ya |

## 2. Kandidat teknologi baru

| Teknologi | Perlu? | Halaman/section | Kenapa | Dampak performa | Alternatif lebih sederhana |
| --- | --- | --- | --- | --- | --- |
| **three** + **@react-three/fiber** | **Ya** | Hero, Bab 2–5, penutup, wizard, analisis | Laptop 3D real-time yang membuka, berubah, dan bereaksi pada pointer; kartu analisis instanced | ±150–200 KB gzip; dimuat **hanya** di rute Panggung via `next/dynamic` (`ssr: false`) | Image sequence (lebih berat aset) atau 2.5D (kurang interaktif) |
| **@react-three/drei** | **Ya** (impor per modul) | Sama | `RoundedBox`, `ContactShadows`, `Environment`, `useTexture`, `Html`/render-target untuk layar | Tree-shakable; hanya bagian yang diimpor | Menulis sendiri (lebih lama) |
| **lenis** | **Opsional, disarankan** | Landing saja | Scroll halus yang sinkron dengan scrub 3D | ±5 KB; nonaktif saat reduced-motion & di HP bila terasa berat | Scroll native + `motion` `useScroll` |
| **GSAP + ScrollTrigger** | **Tidak untuk sekarang** | — | `motion` sudah cukup untuk pin/scrub yang dirancang | Menghindari dua mesin animasi | Pakai bila nanti butuh timeline kompleks yang sulit di `motion` |
| **GLSL shader kustom** | **Minimal** | Lantai panggung (gradasi cahaya lembut), opsional | Cahaya panggung realistis tanpa gradient CSS | Satu shader kecil | `ContactShadows` + environment map |
| **View Transitions API** | **Ya** | Antar halaman keputusan, landing → wizard, analisis → hasil | Morph foto laptop antar halaman | Native browser; degradasi otomatis | Fade biasa |
| **CSS animation** | Ya | Micro-interaction, scramble ringan | Paling murah | — | — |

Total dependensi baru: **3 wajib** (`three`, `@react-three/fiber`, `@react-three/drei`) + **1 opsional** (`lenis`). Butuh persetujuan sesuai aturan proyek.

## 3. Arsitektur folder baru

```
components/
  stage/                    ← dunia Panggung (client-only)
    stage-canvas.tsx        Canvas R3F tunggal per halaman, dimuat dinamis
    laptop/
      speco-laptop.tsx      Laptop prosedural: base, lid (pivot engsel), keyboard, layar
      laptop-screen.tsx     Tekstur layar dari canvas/render-target (UI mini)
      components-burst.tsx  RAM/SSD/GPU/baterai yang keluar + garis penunjuk
    lights.tsx              Key, rim (warna aksen), environment
    use-stage-store.ts      Profil aktif, progres bab, kualitas (high/low/static)
    quality.ts              Deteksi WebGL, GPU tier kasar, reduced-motion, hemat data
    fallback-image.tsx      Render statis saat 3D tidak dipakai
  story/                    ← bab landing (DOM)
    hero.tsx, noise.tsx, profile-ring.tsx, translation.tsx, saw-reason.tsx,
    not-selling.tsx, finale.tsx
  motion/
    scramble-text.tsx       Serif → mono, huruf demi huruf
    reveal.tsx, count-up.tsx, magnetic.tsx, pin-section.tsx
  paper/                    ← primitif mode Kertas (kartu produk, baris alternatif)
lib/
  profiles.ts               6 profil: id, aksen, kata raksasa, software, komponen
```

Komponen lama (`components/landing/stitch-landing.tsx`, 10 komponen landing tidak terpakai, `ui/laptop-render.tsx`) dihapus **setelah** pengganti selesai dan disetujui.

## 4. Strategi 3D

- **Satu `<Canvas>` per halaman**, fixed di belakang konten (`position: fixed`, `pointer-events` hanya di area interaktif). Bab-bab DOM menggerakkan scene lewat store (progres scroll → nilai yang di-lerp di `useFrame`).
- **Laptop prosedural (opsi A):** `RoundedBox` untuk base & lid, lid di grup ber-pivot di engsel; keyboard = instanced mesh tombol; layar = `CanvasTexture` dari UI mini yang digambar ulang hanya saat berubah. Material `meshStandardMaterial` matte; tanpa post-processing berat.
- **Jalur upgrade ke `.glb`:** komponen `SpecoLaptop` punya prop `variant="procedural" | "gltf"`; animasi memakai pivot bernama sama (`lid`, `screen`), jadi model Blender/Spline bisa menggantikan tanpa mengubah timeline. Format: glTF binary, kompresi Draco/Meshopt, tekstur KTX2, target < 1,5 MB.
- **Analisis:** 450 kartu = `InstancedMesh` satu geometri bidang + satu **atlas tekstur** foto kecil (mis. 64 px per foto, satu file WebP), bukan 450 tekstur terpisah.
- **Render on demand:** `frameloop="demand"` saat tidak ada gerak; `dpr` dibatasi `[1, 1.75]`; Canvas di-pause saat tab tersembunyi atau section di luar layar.

## 5. Strategi animasi DOM

- `motion` untuk semua reveal, layout (`layoutId` stepper), gesture (drag cincin), dan scrub (`useScroll` + `useTransform`).
- Bab yang di-pin memakai `position: sticky` + tinggi kontainer = n × viewport (tanpa scroll-jacking).
- Scramble teks: komponen ringan berbasis `requestAnimationFrame`, berhenti saat tidak terlihat.
- Semua token durasi/easing dari `lib/motion.ts` (diperluas), tidak ada angka acak di komponen.

## 6. Mode kualitas (wajib)

| Mode | Kapan | Isi |
| --- | --- | --- |
| `high` | Desktop/laptop dengan WebGL2, tidak reduced-motion | Semua scene 3D, pointer tilt, Lenis |
| `low` | HP modern / GPU lemah | 3D dengan dpr 1, tanpa bayangan dinamis, komponen lebih sedikit, tanpa Lenis |
| `static` | Tanpa WebGL, `prefers-reduced-motion`, `Save-Data`, HP sangat lemah | Gambar render laptop (AVIF/WebP) per keadaan (tertutup/terbuka/per profil), animasi fade saja |

Deteksi sekali di klien (`quality.ts`), disimpan di store; pengguna bisa mengganti lewat tombol kecil "Mode ringan" di footer.

## 7. Aset yang dibutuhkan

| Aset | Sumber | Ukuran target |
| --- | --- | --- |
| Laptop 3D | Prosedural di kode (tahap awal) | 0 KB aset |
| Render statis laptop (fallback): tertutup, terbuka, 6 profil | Dirender dari scene sendiri (screenshot Canvas) | ≤ 80 KB/gambar AVIF |
| Tangkapan layar software (VS Code, Excel, Premiere, dll.) untuk layar laptop | Ilustrasi UI buatan sendiri (bukan screenshot berlisensi) | ≤ 30 KB/gambar |
| Atlas foto 450 laptop (analisis) | Dari `devices-catalog.json`, diproses skrip build | ≤ 600 KB total |
| Font | Instrument Serif (baru), Plus Jakarta Sans & JetBrains Mono (ada) | subset Latin |

Foto produk masih di-hotlink ke server merek → disarankan disalin ke Supabase Storage/`public` lewat skrip (di luar cakupan desain, tetapi memengaruhi keandalan).

## 8. Performa, SEO, aksesibilitas

- **Anggaran:** LCP < 2,5 dtk (HP 4G), CLS < 0,05, INP < 200 ms; JS rute Panggung awal < 250 KB gzip (3D dimuat setelah konten pertama tampil).
- **LCP = teks headline**, bukan Canvas; Canvas muncul setelahnya.
- Halaman keputusan tetap **Server Components** tanpa bundle 3D.
- Semua teks cerita ada di DOM (SEO & pembaca layar), Canvas `aria-hidden`.
- Kontras AA di kedua mode; fokus keyboard terlihat; cincin profil bisa dioperasikan keyboard; tombol jeda untuk semua autoplay.
- Uji: Lighthouse (HP), Chrome DevTools performance (FPS saat scroll), perangkat Android menengah nyata.

## 9. Risiko & mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Laptop prosedural terlihat kurang premium | Kesan murahan | Prototipe hero dulu (Milestone 1) sebagai titik keputusan; jalur `.glb` |
| FPS turun di HP | UX buruk | Mode `low/static`, render on demand, uji di HP nyata tiap milestone |
| Scroll terasa terkunci | Pengguna bingung | `sticky` bukan scroll-jacking, pin ≤ 3 viewport, tombol lewati bab di indikator |
| Bentrok dengan kerja Nourivex | Konflik merge | Branch `redesign/cinematic`, sepakati pembagian file |
| Perubahan "Kamu siapa?" menyentuh data & SAW | Hasil rekomendasi salah | Dikerjakan terpisah, butuh persetujuan Affif, diuji dengan `lib/mock-check.ts` |
| Bundle membengkak | LCP buruk | `next/dynamic` per rute, impor drei per modul, cek `next build` output tiap milestone |
