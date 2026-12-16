# TECHNICAL_IMPLEMENTATION — "Bangku Uji" (v2)

Status: usulan, menunggu persetujuan. Belum ada dependensi baru yang dipasang untuk v2.

## 1. Stack sekarang (sudah ada di branch `redesign/cinematic`)

Next.js 16 (App Router, cacheComponents), React 19, Tailwind v4, `motion` v14, Zustand, `three` 0.187 + `@react-three/fiber` 9 (dari prototipe v1).

## 2. Evaluasi teknologi

| Teknologi | Keputusan | Dipakai di | Kenapa | Dampak performa | Alternatif lebih sederhana |
| --- | --- | --- | --- | --- | --- |
| **three + @react-three/fiber 9** | Pertahankan | Landing, wizard, analisis | Satu scene persisten, model GLB, kamera bertimeline | ±240 KB gzip (terukur di v1), dimuat dinamis hanya di rute yang perlu | Video pra-render (tidak interaktif) |
| **@react-three/drei** | **Tambah** | Landing, wizard | `useGLTF` (Draco/Meshopt), `Environment` (HDRI), `AccumulativeShadows` + `RandomizedLight` (bayangan realistis), `PresentationControls` (drag meja putar), `useTexture`, `View`/`Hud` | Impor per modul; ±30–60 KB tambahan | Menulis loader & bayangan sendiri (lama, kualitas lebih rendah) |
| **GSAP + ScrollTrigger** | **Tambah** | Landing (timeline tunggal), analisis | Satu timeline panjang yang menyinkronkan kamera 3D, objek, dan teks DOM, dengan scrub & label adegan; jauh lebih andal daripada banyak `useScroll` terpisah. Gratis untuk penggunaan komersial (lisensi standar GSAP, sejak 2025) | ±45 KB gzip (core + ScrollTrigger) | `motion` `useScroll` (dipakai v1, sulit untuk timeline panjang terkoordinasi) |
| **Lenis** | **Tambah, opsional** | Landing saja | Scroll halus sehingga scrub kamera tidak patah-patah di roda mouse | ±5 KB; mati di HP & reduced motion | Scroll native |
| **motion** | Pertahankan | Semua UI (pil, slider, transisi halaman, micro-interaction) | Sudah ada; cocok untuk komponen | — | — |
| **GLSL kustom** | Minimal | Garis pindai di layar laptop, transisi lantai cove | Efek kecil spesifik | Kecil | Tekstur animasi |
| **Postprocessing** | **Tidak** | — | Bayangan & AO sudah dari drei + model; bloom/glow tidak diinginkan | — | — |

Total baru: `@react-three/drei`, `gsap`. `lenis` tidak lagi diperlukan (scrub 0,8 sudah cukup halus); bisa diuji belakangan. **Butuh persetujuan.**

## 3. Aset 3D

Kebutuhan lengkap ada di **`PRODUCTION_BLUEPRINT.md` §3**: hierarki node laptop, komponen internal (diarsipkan, tidak tampil sejak 16 Des 2026), material, opsi produksi A1/A2/A3, dan target berkas. Ringkasnya:

- **Satu laptop uji** generik tanpa merek, dengan node terpisah: `lid` (pivot engsel), `screen`, `bottom_cover`, `cooling`, `ram_0/1`, `ssd`, `battery`, `mainboard`. Model biasa yang hanya terdiri dari bodi dan tutup **tidak cukup**.
- Komponen internal berupa geometri kode dengan proporsi asli (SO-DIMM 69,6 × 30 mm, M.2 2280) dan tekstur PBR. Hanya bodi luar yang perlu GLB.
- Lingkungan (cove, meja putar, bangku, rel ukur) dibuat di kode. HDRI dari Poly Haven (CC0).
- Katalog **tidak** memakai model 3D per laptop. Produk tampil sebagai foto asli di kartu DOM. Laptop parametris (diskalakan dari ukuran layar asli) hanya untuk perbandingan.

Pipeline: Blender (pemisahan `bottom_cover`, pivot) → glTF → `gltf-transform` (Meshopt, KTX2/WebP, resize) → `public/models/speco-laptop.glb` ≤ 1,8 MB. Lisensi tiap aset dicatat di `docs/DECISIONS.md`.

**Hal yang tidak bisa saya lakukan sendiri:** mengoperasikan Blender. Untuk jalur A1 dibutuhkan sesi singkat oleh Fahren (± 1–2 jam).

## 4. Arsitektur

```
components/studio/
  studio-canvas.tsx          Canvas tunggal (dynamic, ssr:false, frameloop="demand")
  clock.ts                   studioClock { p, scene, local }: objek mutable, bukan state React
  scene/
    cove.tsx                 lantai & dinding studio
    turntable.tsx            meja putar + cincin skala + PresentationControls (desktop)
    test-laptop.tsx          useGLTF + node; props: lidAngle, flip, explode (0–1), variant (ukuran/warna)
    internals.tsx            mainboard, cooling, RAM, SSD, baterai (geometri kode + tekstur)
    bench.tsx                bangku, meja P1…P4, rel ukur (tekstur tick = skala slider)
    photo-plaques.tsx        plakat foto produk (atlas tekstur, opsional M5)
    lighting.tsx             Environment HDRI + key light + bayangan sesuai mode
  timeline/
    keyframes.desktop.ts     keyframe kamera & objek (data murni, tabel §5 blueprint)
    keyframes.mobile.ts      tabel terpisah untuk HP
    camera-rig.tsx           Catmull-Rom posisi/target, lerp fov, up-vector aman di 90°
    use-master-timeline.ts   satu GSAP ScrollTrigger (pin, scrub 0.8, label) → studioClock + tween DOM
    rail-fit.ts              menghitung jarak kamera agar rel 3D = kotak slider DOM
  quality.ts                 (dari v1) high / low / static
components/landing-v2/
  scene-copy.tsx             teks per adegan (DOM, SEO)
  part-readout.tsx           readout komponen (tombol DOM setara untuk keyboard)
  profile-pills.tsx          radiogroup profil
  showroom-track.tsx         kartu produk asli, filter & urutkan (FLIP)
  compare-table.tsx          skala sejajar DOM
  budget-handoff.tsx         form + Slider asli + serah terima dari rel 3D
components/instrument/       Scale, Readout, BigNumber, PillGroup (dipakai juga di halaman lain)
```

Fungsi baru di `lib/api.ts` (data tetap lewat satu pintu): `getLandingProfiles()`, `getShowroomPicks(profileId, limit)`, `getLaptopVariant(id)` (ukuran layar, bobot, warna untuk laptop parametris).

- **Satu sumber kebenaran:** satu timeline GSAP menulis `studioClock` dan menganimasikan DOM. `useFrame` hanya membaca `studioClock`.
- **Serah terima slider:** `budget-handoff.tsx` mengukur kotak slider (`ResizeObserver`), `rail-fit.ts` menghitung keyframe kamera p 0,92 saat resize, sehingga rel 3D selalu tepat di bawah slider DOM.
- Pembagian lengkap R3F / GSAP / React / CSS: `PRODUCTION_BLUEPRINT.md` §1.

## 5. Performa & aksesibilitas

| Target | Nilai |
| --- | --- |
| LCP (HP 4G) | < 2,5 dtk — headline DOM, bukan Canvas |
| CLS | < 0,05 |
| INP | < 200 ms |
| FPS | ≥ 55 desktop, ≥ 40 HP menengah (mode low) |
| JS awal landing | < 200 KB gzip sebelum 3D; bundle 3D dimuat setelah konten pertama |
| Model + HDRI | ≤ 3 MB total, dimuat bertahap (placeholder render statis dulu) |

- **Mode low (HP):** dpr 1, bayangan bake statis (bukan akumulasi live), bangku 4 meja, tanpa Lenis.
- **Mode static:** render diam per adegan (WebP) yang dihasilkan dari scene sendiri; layout dan teks sama.
- Teks semua adegan ada di DOM (SEO, pembaca layar); Canvas `aria-hidden`; pil profil dan slider bisa dioperasikan keyboard; tombol "Lewati cerita" menuju ajakan.

## 6. Risiko

| Risiko | Mitigasi |
| --- | --- |
| Aset laptop kurang bagus | Milestone 1A: pilih & uji aset dulu sebelum menulis timeline |
| Satu scene panjang berat di HP | Mode low/static, lazy-load bangku showroom saat mendekati adegan 4 |
| Sinkronisasi DOM ↔ 3D | Satu timeline GSAP, keyframe sebagai data |
| Lisensi aset | Hanya CC0/royalty-free komersial, dicatat |
| Konflik dengan pekerjaan Nourivex | Branch terpisah, landing baru menggantikan setelah disetujui |
