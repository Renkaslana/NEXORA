# PAGE_REDESIGN_PLAN — Rencana per Halaman

Acuan: `CREATIVE_DIRECTION.md` (dunia "Ruang Terjemahan"), `docs/COPY-LANDING.md` (teks).
Dua mode visual: **Panggung** (gelap, sinematik) dan **Kertas** (terang, tenang).

| Rute | Mode | Peran dalam cerita |
| --- | --- | --- |
| `/` | Panggung | Memperkenalkan konsep, membangun kepercayaan |
| `/rekomendasi/[step]` | Panggung | Pengguna bercerita, laptop berubah |
| `/rekomendasi/profil` | Panggung → Kertas | "Ini kamu, dalam angka" |
| `/rekomendasi/analisis` | Panggung | Momen sinema: 450 → 1 |
| `/rekomendasi/hasil` | Kertas | Keputusan |
| `/laptop/[slug]` | Kertas | Laporan satu laptop |
| `/bandingkan` | Kertas | Memutuskan di antara 2–3 |
| `/katalog` | Kertas | Menjelajah bebas |
| `/login`, `/daftar` | Panggung ringan | Masuk tanpa gangguan |
| `/dashboard`, `/riwayat` | Kertas | Ruang pribadi |
| `/docs` | Kertas | Dokumentasi |
| `/admin` | **Tidak diubah** | — |

---

## 1. Landing `/` (Panggung)

Struktur mengikuti 7 bagian di copy deck.

| Bagian | Komposisi | Hierarki konten | Interaksi penting |
| --- | --- | --- | --- |
| **Hero** | Laptop 3D di tengah-kanan, headline serif besar di kiri, kalimat cerita mengetik di bawah headline | Headline → subjudul → tombol utama → petunjuk scroll | Kalimat → angka; scroll membuka laptop; pointer memiringkan laptop sedikit |
| **Bab 1 Bising** | Layar penuh, pertanyaan tersebar di berbagai kedalaman | Kalimat penutup bab di tengah | Pertanyaan bertambah saat scroll, lalu lenyap sekaligus |
| **Bab 2 Kamu siapa?** | Cincin 6 profil di depan laptop, kata raksasa di belakang, komponen melayang di sekitar | Nama profil → kalimat profil → 3 komponen beralasan | Drag/swipe/panah/tab memutar cincin; warna halaman berganti; profil Mahasiswa membuka baris jurusan |
| **Bab 3 Terjemahan** | Tiga panel di-pin dan menumpuk; laptop berpindah dari kanan ke kiri | Nomor langkah → judul → isi → contoh di layar laptop | Scroll menukar panel; layar laptop mengikuti langkah |
| **Bab 4 Alasan (SAW)** | Tabel bobot di kiri, skor besar di kanan | Judul → penjelasan → rincian → skor | Batang bobot mengalir; skor menghitung naik; slider prioritas mini bisa digeser (demo) |
| **Bab 5 Tidak jualan** | Laptop sendiri di tengah, label promo berjatuhan | Headline → isi → 3 fakta | Label promo jatuh dan lenyap saat scroll |
| **Penutup** | Laptop terbuka penuh, layar menampilkan pertanyaan pertama | Headline → isi → 2 tombol | Klik "Mulai ceritamu" → transisi masuk ke wizard dari layar laptop |
| **Footer** | Kertas, rata kiri, tipis | Kalimat merek → 3 kolom → baris hukum | — |

Fitur fork yang dipertahankan di landing: palet pencarian (ikon cari di header), modal laptop cepat, drawer bookmark, menu profil pengguna. **Dihapus dari landing:** section katalog-brand dan simulasi budget lama (fungsinya pindah ke `/katalog` dan wizard).

## 2. Wizard `/rekomendasi/[step]` (Panggung)

- **Komposisi:** dua kolom di desktop. Kiri: pertanyaan (serif besar) + pilihan. Kanan: laptop 3D kecil yang berubah mengikuti jawaban, dengan ringkasan "spek-mu sejauh ini" (mono) di bawahnya. HP: laptop menjadi strip kecil di atas, pertanyaan di bawah.
- **Langkah:**
  1. **Budget** — slider besar; laptop berganti "kelas" (tebal/tipis, bahan) secara halus; insight harga di bawah.
  2. **Kamu siapa?** — 6 kartu profil (mengganti "Jurusan"); memilih profil mengganti aksen halaman. Mahasiswa → pilihan 7 jurusan.
  3. **Aktivitas** — chip aktivitas sesuai profil; komponen yang relevan menyala di laptop.
  4. **Software** — ikon software; isi layar laptop berganti ke software terpilih.
  5. **Prioritas** — 4 kriteria; mode urutan (drag) atau bobot (slider 100%). Visual bobot seperti di Bab 4.
- **Stepper:** 5 titik di atas dengan nama langkah; tombol Kembali/Lanjut tetap di bawah (HP: menempel di bawah layar).
- **Perubahan data:** langkah 2 butuh penyesuaian `types`, `wizard/steps.ts`, `data/options.ts`, dan bobot SAW (lihat roadmap).

## 3. Profil Kebutuhan `/rekomendasi/profil` (Panggung → Kertas)

- **Pembuka:** angka-angka dari wizard jatuh dari laptop dan tersusun menjadi kartu spek. Panggung memudar ke kertas.
- **Isi:** judul "Ini kamu, dalam angka."; daftar spek minimum (mono besar + alasan serif kecil); peringatan budget; kompromi.
- **Aksi:** "Cari laptopnya" → analisis; "Ubah jawaban" → wizard.

## 4. Analisis `/rekomendasi/analisis` (Panggung)

- **Komposisi:** ruang 3D dengan foto produk asli sebagai kartu melayang di berbagai kedalaman (2.5D, bukan model 3D).
- **Urutan:** 450 kartu tersebar → kartu yang tidak memenuhi spek minimum gugur (jatuh & memudar) → sisa diurutkan menurut skor → Best Match maju ke depan → panggung membuka menjadi kertas → halaman hasil.
- **Teks:** tahapan di bawah, mono: `450 perangkat · 63 memenuhi spek · 12 sesuai budget · 1 paling cocok`.
- **Durasi:** mengikuti jeda nyata dari `lib/api.ts`, minimal 3,5 dtk agar cerita terbaca; tombol "Lewati" selalu ada.

## 5. Hasil `/rekomendasi/hasil` (Kertas)

- **Atas:** foto Best Match besar (2.5D, parallax halus), nama, skor (mono besar, menghitung naik), satu kalimat alasan utama, tombol Detail/Bandingkan/Simpan.
- **Tengah:** "Kenapa cocok" (3 alasan dengan ikon), "Yang perlu kamu tahu" (trade-off), rincian skor SAW (batang).
- **Bawah:** alternatif berkategori (Termurah, Paling ringan, Paling kencang) sebagai baris horizontal yang bisa digeser, bukan grid kartu sama.
- Bilah bandingkan menempel di bawah.

## 6. Detail `/laptop/[slug]` (Kertas)

- **Hero:** galeri foto asli dengan transisi morph dari halaman sebelumnya; nama, harga, skor (bila datang dari hasil).
- **Bagian:** Kebutuhanmu vs laptop ini (✓/✕), rincian skor, spesifikasi lengkap (accordion), kelebihan/kekurangan, alternatif.
- 450 halaman statis tetap; SEO dan canonical tidak berubah.

## 7. Bandingkan `/bandingkan` (Kertas)

- Kolom berdampingan dengan header foto menempel saat scroll; baris "Kebutuhanmu"; penanda "Unggul" per baris; toggle "Hanya perbedaan".
- HP: geser horizontal antar laptop dengan kolom kebutuhan tetap.

## 8. Katalog `/katalog` (Kertas)

- Filter di kiri (desktop) / lembar bawah (HP): profil, budget, merek, tipe perangkat.
- Daftar sebagai baris lebar berisi foto, nama, spek mono, harga — bukan grid kartu identik.
- Hover: foto naik sedikit dan spek tambahan muncul.

## 9. Login & Daftar (Panggung ringan)

- Satu kolom form di atas panggung gelap, laptop 3D kecil tertutup di samping (desktop saja, statis atau sangat pelan).
- Tab Pengguna/Admin dipertahankan. Fungsi Supabase tidak berubah.

## 10. Dashboard & Riwayat (Kertas)

- Dashboard: "Halo, {nama}", laptop tersimpan, rekomendasi terakhir, tombol mulai ulang.
- Riwayat: linimasa rekomendasi (tanggal, profil, Best Match, skor).
- Logika localStorage/Supabase tidak berubah; hanya tata letak dan gaya.

## 11. Docs `/docs` (Kertas)

- Tata letak dokumentasi biasa: navigasi kiri, isi tengah, tipografi rapi. Tanpa efek 3D.

## 12. Tidak berubah

`/admin`, `/dev`, `/dev/components`, semua `app/api/*`, `lib/api.ts`, `lib/spk-saw.ts`, `store/*`.
