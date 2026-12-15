# PROJECT_AUDIT — Kondisi Frontend SPECO Saat Ini

Tanggal audit: 15 Des 2026 · Basis: `main` @ `bf1e4f2` (setelah sinkron dengan fork Nourivex).
Tujuan: memetakan apa yang ada sebelum redesign sinematik, supaya tidak ada fungsi yang rusak.

## 1. Ringkasan arsitektur

| Lapisan | Kondisi sekarang |
| --- | --- |
| Framework | Next.js 16.4 (App Router, `cacheComponents`), React 19.3, TypeScript strict |
| Styling | Tailwind v4 (`@theme` di `app/globals.css`, 412 baris), shadcn/Radix, `tw-animate-css` |
| Ikon | Phosphor, `simple-icons` (logo merek) |
| Animasi | `motion` v14 (+ helper `lib/motion.ts`), CSS keyframes |
| State | Zustand: `store/profile.ts` (sessionStorage), `compare.ts` (sessionStorage), `results.ts` (sessionStorage), `saved.ts` (localStorage) |
| Data | `data/devices-catalog.json` (450 perangkat, 450 gambar), mock lama di `data/laptops.ts` (12), opsi wizard, glosarium |
| Akses data | `lib/api.ts` = pintu tunggal. Urutan: Laravel (`NEXT_PUBLIC_API_URL`) → route Next `/api/recommendation` (SAW native `lib/spk-saw.ts`) → mock |
| Backend di repo | Route Next: `/api/laptops`, `/api/recommendation`, `/api/partner-stores`, `/api/health`, `/api/admin/{laptops,passkey,verify}` |
| Database & auth | Supabase (`lib/supabase.ts`): katalog laptop, email/Google login, cek admin, passkey |
| Font | Plus Jakarta Sans + JetBrains Mono (`next/font`) |
| SEO | `sitemap.ts`, `robots.ts`, `lib/seo.ts`, canonical per laptop, metadata base `speco.nour.web.id` |
| Build | 497 halaman statis (450 detail laptop via `generateStaticParams`) |

## 2. Rute yang dipakai pengguna (masuk cakupan redesign)

| Rute | Tujuan | Komponen utama | Catatan |
| --- | --- | --- | --- |
| `/` | Landing | `landing/stitch-landing.tsx` (1.538 baris, monolit) | Versi Nourivex. Banyak warna hard-code (`#faf8ff`, gradient), gradient text (L467) |
| `/rekomendasi` | Pintu masuk wizard | `app/rekomendasi/page.tsx` | |
| `/rekomendasi/[step]` | Wizard 5 langkah: budget, jurusan, aktivitas, software, prioritas | `wizard/*` (12 file) | Langkah statis via `generateStaticParams`; validasi di `wizard/steps.ts` |
| `/rekomendasi/profil` | Profil Kebutuhan (spek minimum + alasan) | `profile/*` (7 file) | |
| `/rekomendasi/analisis` | Layar proses → otomatis ke Hasil | `results/analysis-view.tsx`, `analysis-catalog.tsx`, `analyzing-steps.tsx` | Kandidat "momen sinema" |
| `/rekomendasi/hasil` | Best Match, alasan, alternatif | `results/*` (13 file) | Hasil redesign Okt 2026 |
| `/laptop/[slug]` | Detail (450 halaman) | `laptop/detail-view.tsx`, `detail-parts.tsx`, `full-specs.tsx` | |
| `/bandingkan` | Komparasi 2–3 laptop | `compare/compare-view.tsx` | Dimodernisasi Nourivex (7 Des) |
| `/katalog` | Daftar 450 perangkat | `app/katalog/page.tsx` | Baru dari fork |
| `/login`, `/daftar` | Auth Supabase (email, Google) | halaman sendiri | Tab Mahasiswa/Admin di login |
| `/dashboard` | Halaman pengguna login (simpanan, dsb.) | `app/dashboard/page.tsx` (1.191 baris) | Membaca localStorage |
| `/riwayat` | Riwayat rekomendasi | `app/riwayat/page.tsx` | |
| `/docs` | Dokumentasi proyek publik | `app/docs/page.tsx` (644 baris) | |

**Di luar cakupan:** `/admin` (2.668 baris, panel staf), `/dev`, `/dev/components` (QA), semua `app/api/*`.

## 3. Komponen: pakai ulang, desain ulang, atau bangun baru

| Kelompok | Keputusan | Alasan |
| --- | --- | --- |
| `lib/api.ts`, `lib/spk-saw.ts`, `lib/catalog-*.ts`, `lib/detail-catalog.ts`, `store/*`, `types/` | **Pakai ulang tanpa diubah** | Kontrak data dan logika bisnis; redesign hanya menyentuh tampilan |
| `wizard/steps.ts` (validasi), `lib/compare-rows.ts`, `lib/spec-check.ts`, `lib/format.ts` | **Pakai ulang** | Logika murni |
| `ui/*` (button, dialog, slider, tooltip, accordion, chip) | **Desain ulang gaya** | Primitif Radix tetap, token visual baru |
| `results/score-*`, `profile/spec-*`, `need-meter` | **Desain ulang** | Inti explainability; tampilan baru, data sama |
| `landing/stitch-landing.tsx` + modal/palette pendukung | **Bangun baru**, pecah per bab | Monolit 1.538 baris, warna hard-code, tidak sesuai arah baru |
| 10 komponen landing lama (`landing-hero`, `how-it-works`, `not-a-store`, dll.) | **Hapus setelah redesign** (setelah bertanya) | Tidak diimpor di mana pun |
| `ui/laptop-render.tsx`, `lib/laptop-image.ts` | **Ganti** dengan foto asli katalog + laptop 3D SPECO | Render ilustrasi tidak dipakai lagi |
| `layout/navbar.tsx`, `flow-header.tsx`, `footer.tsx` | **Desain ulang** | Satu sistem navigasi untuk seluruh situs |
| `search-palette.tsx`, `laptop-quick-modal.tsx`, `bookmarks-drawer.tsx`, `user-profile-menu.tsx` | **Pertahankan fungsi, ubah gaya** | Fitur dari fork yang dipakai pengguna |

## 4. Fungsi yang wajib tetap jalan

1. Alur wizard → profil → analisis → hasil, termasuk persist `sessionStorage` dan mode `?mock=error|empty`.
2. Rantai fallback data di `lib/api.ts` (Laravel → SAW native → mock).
3. Komparasi 2–3 laptop dari mana saja (`store/compare.ts`) dan bilah bandingkan.
4. Simpanan/bookmark (`store/saved.ts`, localStorage), dashboard, riwayat.
5. Login email/Google, deteksi admin (`isAdminUser`), menu profil pengguna di header.
6. 450 halaman detail statis, sitemap, canonical, metadata per laptop.
7. Toko mitra (`/api/partner-stores`) — **lihat konflik §6**.

## 5. Kendala teknis

- **Aturan proyek lama bertentangan:** `CLAUDE.md` melarang 3D/gradient/glow dan menyebut repo "frontend saja, tanpa SAW". Faktanya repo sudah fullstack. Harus diperbarui sebelum implementasi.
- **Dependensi baru butuh izin** (aturan proyek).
- **Lint:** 7 error `no-explicit-any` di kode fork; build tetap lolos.
- **Ukuran halaman:** `admin` 2.668 baris, `dashboard` 1.191, `stitch-landing` 1.538 — pola monolit; redesign memecah komponen per bab.
- **Gambar produk** di-hotlink ke server merek (HP, Dell, Lenovo, ASUS, dll.). Rentan mati; idealnya disalin ke Supabase Storage.
- **Data**: harga, skor, dan klaim di landing harus dari katalog/SAW, bukan angka karangan.
- **Kunci Supabase**: service_role tidak boleh ada di kode (sudah dihapus di repo ini; masih ada di repo fork).

## 6. Konflik produk yang harus diputuskan

| Konflik | Pilihan |
| --- | --- |
| Narasi "Kami tidak jualan / 0 iklan" vs fitur **toko mitra** | (a) hapus toko mitra; (b) ganti klaim menjadi "Urutan rekomendasi tidak dibayar" |
| Wizard langkah 2 masih "jurusan" vs target baru **semua orang** (6 profil) | Butuh perubahan `types`, `steps.ts`, opsi wizard, dan bobot SAW non-mahasiswa (dengan Affif) |
| Landing versi Nourivex vs redesign baru | Redesign menggantikan; koordinasi dengan Nourivex supaya tidak saling timpa |

## 7. Tambahan 15 Des 2026 — status setelah prototipe v1

- Branch `redesign/cinematic` berisi prototipe v1 di `/prototipe` (commit `ebef0aa`): `three` + `@react-three/fiber` 9, laptop prosedural, Instrument Serif, token Panggung/Kertas. **Ditolak Fahren** (tipografi generik, garis dekoratif, 3D kurang meyakinkan, komposisi konvensional, tanpa kontinuitas sinematik).
- Arah baru v2 "Bangku Uji" (lihat `CREATIVE_DIRECTION.md`) akan **menggantikan** kode v1, bukan memolesnya. Yang dipertahankan dari v1: `components/stage/quality.ts` (mode high/low/static + `?kualitas=`), pola pemuatan Canvas dinamis, dependensi `three` + R3F.
- Build `next build` sempat berhenti dengan peringatan keamanan Next.js (rekomendasi upgrade); ulang build lolos. Upgrade belum dijalankan.
