# IMPLEMENTATION_ROADMAP — Urutan Pengerjaan

Semua dikerjakan di branch `redesign/cinematic`. Tiap milestone: cek di browser (desktop + HP), `npm run lint`, `npm run build`, commit. Push dan merge hanya dengan izin.

## Milestone 0 — Keputusan & pondasi
**Prasyarat (butuh persetujuan Fahren):**
1. Izin dependensi: `three`, `@react-three/fiber`, `@react-three/drei`, (opsional) `lenis`.
2. Perbarui `CLAUDE.md`: izinkan 3D/sinematik sesuai `CREATIVE_DIRECTION.md`; catat arsitektur fullstack yang sebenarnya.
3. Putuskan konflik toko mitra vs "Kami tidak jualan".
4. Sepakati pembagian kerja dengan Nourivex (landing & halaman pengguna di branch ini).

**Pekerjaan:**
- Token baru di `app/globals.css` (panggung, kertas, signal, 6 aksen, gerak) + font Instrument Serif.
- `lib/profiles.ts`, `components/stage/quality.ts`, `use-stage-store.ts`.
- Catat keputusan di `docs/DECISIONS.md`.

**Selesai bila:** build lolos, halaman lama tidak berubah tampilan (token baru belum dipakai).

## Milestone 1 — Prototipe hero (titik keputusan)
- `stage-canvas`, `speco-laptop` prosedural, cahaya, bayangan kontak.
- Hero: headline, scramble kalimat → angka, laptop membuka saat scroll, pointer tilt.
- Mode `static` (gambar render) dan reduced-motion.

**Selesai bila:** 60 fps di laptop, ≥ 40 fps di HP menengah (mode `low`), LCP < 2,5 dtk, Fahren menyetujui kesan visualnya.
**Jika tidak disetujui:** ganti ke model `.glb` (Spline/Blender) sebelum lanjut — timeline animasi tetap.

## Milestone 2 — Landing lengkap
Urutan: Bab 2 (cincin profil) → Bab 1 → Bab 3 → Bab 4 → Bab 5 → Penutup → Header & footer baru.
- Fitur fork dipertahankan: palet pencarian, modal laptop cepat, bookmark, menu profil.
- Ganti `app/page.tsx` ke landing baru; komponen lama dihapus setelah disetujui.

**Selesai bila:** semua bab sesuai `ANIMATION_BLUEPRINT.md` §1, keyboard bisa mengoperasikan cincin, Lighthouse HP ≥ 85 performa / 100 aksesibilitas, tidak ada angka karangan (data dari katalog/SAW).

## Milestone 3 — Wizard & Profil Kebutuhan
- Layout dua kolom + laptop kecil yang berubah; transisi langkah; "spek-mu sejauh ini".
- **Sub-tugas data (terpisah, perlu Affif):** langkah 2 "Kamu siapa?" (6 profil + jurusan) → `types`, `wizard/steps.ts`, `data/options.ts`, bobot SAW profil non-mahasiswa. Sampai disetujui, langkah 2 tetap "Jurusan" dengan visual baru.
- Profil Kebutuhan: angka jatuh → kartu, panggung → kertas.

**Selesai bila:** alur wizard lama tetap lolos (validasi, persist sessionStorage, `?mock=error|empty`), `lib/mock-check.ts` konsisten.

## Milestone 4 — Analisis (momen sinema)
- InstancedMesh 450 kartu + atlas foto (skrip pembuat atlas).
- Fase sebar → saring → urutkan → pemenang; tombol Lewati; versi 2D untuk HP/static.
- View Transition ke hasil.

**Selesai bila:** durasi mengikuti jeda nyata API, tidak menghambat bila API cepat/lambat/error.

## Milestone 5 — Halaman keputusan (Kertas)
Hasil → Detail → Bandingkan → Katalog.
- Komponen kartu/baris produk baru, rincian skor, View Transitions foto.
- Tetap Server Components; tanpa bundle 3D.

**Selesai bila:** 450 halaman detail tetap ter-build, SEO/canonical tidak berubah, bilah bandingkan jalan dari semua halaman.

## Milestone 6 — Akun & dokumentasi
Login, Daftar, Dashboard, Riwayat, Docs dengan gaya baru. Fungsi Supabase tidak diubah.

## Milestone 7 — Pemolesan & QA
- Audit performa (Lighthouse, FPS), aksesibilitas (keyboard, pembaca layar, kontras), responsif (390 / 768 / 1440).
- Uji fallback: tanpa WebGL, reduced-motion, Save-Data, koneksi lambat.
- Hapus kode lama yang tidak terpakai (dengan izin), perbarui `README.md` & `docs/`.

## Dependensi antar milestone

```
M0 ──► M1 (titik keputusan visual) ──► M2 ──► M3 ──► M4
                                   └──► M5 (bisa paralel dengan M3/M4)
M5 ──► M6 ──► M7
Sub-tugas data M3 (Affif) berjalan terpisah, tidak memblokir visual.
```

## Kriteria uji umum (setiap milestone)

| Area | Cek |
| --- | --- |
| Fungsi | Alur wizard → hasil, bandingkan, bookmark, login tetap jalan |
| Visual | Screenshot 1440 / 768 / 390, mode terang & gelap sesuai rute |
| Gerak | Sesuai blueprint; reduced-motion menampilkan semua konten |
| Performa | LCP, CLS, INP, FPS sesuai anggaran |
| Kode | `npm run lint` tanpa error baru, `npm run build` lolos |
