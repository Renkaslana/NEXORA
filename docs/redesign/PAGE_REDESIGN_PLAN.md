# PAGE_REDESIGN_PLAN — "Bangku Uji" (v2)

Status: usulan, menunggu persetujuan · Acuan: `CREATIVE_DIRECTION.md` v2, storyboard https://claude.ai/artifact/5xkyYy23TK7BCuvkQuV1Fh

Dua tingkat pengalaman, satu bahasa visual:
- **Studio (3D penuh):** landing — satu scene persisten.
- **Instrumen (2D presisi):** semua halaman fungsional — aluminium, Geist, skala, angka; 3D hanya sebagai objek kecil bila bermakna.

| Rute | Tingkat | Peran |
| --- | --- | --- |
| `/` | Studio | Cerita, penjelasan, konversi |
| `/rekomendasi/[step]` | Instrumen + laptop 3D kecil | Pengguna "mengatur alat ukur" |
| `/rekomendasi/profil` | Instrumen | Hasil ukur kebutuhan |
| `/rekomendasi/analisis` | Studio ringan | Pengukuran berlangsung |
| `/rekomendasi/hasil` | Instrumen | Laporan ukur |
| `/laptop/[slug]` | Instrumen + putar 360° foto/3D | Lembar spesifikasi |
| `/katalog` | Instrumen | Bangku showroom versi fungsional |
| `/bandingkan` | Instrumen | Skala sejajar |
| `/login`, `/daftar` | Instrumen | Masuk ke "lab" |
| `/dashboard`, `/riwayat` | Instrumen | Arsip pengukuranmu |
| `/docs` | Instrumen | Dokumentasi |
| `/admin` | **Tidak diubah** | — |

---

## 1. Landing `/` — satu studio, enam adegan

Seluruh landing berbagi **satu Canvas fixed** di belakang teks; teks DOM tersusun per adegan dan di-scrub oleh timeline yang sama dengan kamera.

| Adegan | Komposisi | Isi | Interaksi |
| --- | --- | --- | --- |
| 1 Hero | Tiga lapis ruang: headline Geist satu baris di lapis dinding atas, laptop di meja putar di tengah-kanan, data & tombol di lapis lantai. Kamera elevasi 14° | "Laptop yang kamu ukur." + satu kalimat + tombol *Mulai ukur* | Drag/pointer memutar meja ±15°; 2 readout fakta (layar, bobot) |
| 2 Cara kerja | Kamera dolly masuk; laptop di kiri, komponen terurai berbaris di kanan dengan skala | "Setiap komponen diukur terhadap harimu." | Ketuk komponen → penjelasan singkat |
| 3 Profil | Komposisi sama, skala berubah | 6 profil sebagai tombol pil di bawah: Pelajar, Mahasiswa, Kantor, Kreator, Gamer, Keluarga | Pilih profil → komponen membesar/mengecil, jarum bergerak, layar laptop berganti software |
| 4 Katalog | Kamera mundur & truck ke samping; bangku panjang 5–7 meja | "450 perangkat. Satu meja panjang." Readout harga & spek per meja | Scroll menggeser bangku; hover memutar laptop; tombol *Buka katalog* |
| 5 Bandingkan | Kamera naik ke tampak atas; 2 meja di tengah; skala sejajar di bawah | "Diukur di skala yang sama." | Pilih 2 laptop contoh; jarum bergerak |
| 6 Ajakan | Kamera tinggi; bangku menipis jadi satu skala = slider budget | "Budget kamu berapa?" + slider aktif + *Mulai ukur* | Slider berfungsi; nilai dibawa ke wizard |
| Footer | Aluminium datar, isi rata kiri | Tautan produk, tentang, dokumentasi | — |

Konten foto produk di adegan 4–5 memakai **foto katalog asli** sebagai tekstur layar/kartu.

## 2. Wizard `/rekomendasi/[step]`

- Kiri: pertanyaan (Geist 600, besar) + kontrol. Kanan: **laptop 3D kecil di meja putar** (Canvas sendiri, ringan) yang berubah: budget → kelas bodi; profil → layar; aktivitas → komponen menyala; prioritas → skala bobot.
- Kontrol sebagai instrumen: slider budget dengan skala tick asli, pilihan profil sebagai pil, prioritas sebagai skala bobot yang bisa digeser (total 100%).
- HP: laptop menjadi strip 3D kecil di atas (atau gambar statis di mode static).

## 3. Profil Kebutuhan

"Hasil ukur kebutuhanmu": daftar spek minimum sebagai baris skala (nilai minimum = penanda oranye, rentang wajar = area abu), alasan di bawah tiap baris dalam kalimat biasa.

## 4. Analisis

Studio ringan: meja putar di tengah, ~60 foto laptop kandidat melintas di bangku, yang tidak lolos turun ke lantai, pemenang naik ke meja. Penghitung Geist Mono: `450 → 63 → 12 → 1`. Tombol Lewati. HP/static: versi 2D.

## 5. Hasil

- Atas: foto Best Match besar, skor kecocokan sebagai **angka raksasa** Geist Mono, satu kalimat alasan.
- Tengah: "Kenapa cocok" (3 alasan) dan "Yang dikorbankan" (trade-off), rincian skor SAW sebagai skala berbobot.
- Bawah: alternatif sebagai baris horizontal yang bisa digeser (Termurah, Paling ringan, Paling kencang).

## 6. Detail `/laptop/[slug]`

Lembar spesifikasi: foto besar + putar (foto asli; 3D hanya bila nanti ada model), angka utama besar, "Kebutuhanmu vs laptop ini" sebagai skala, spesifikasi lengkap dalam tabel rapi tanpa border dekoratif (zebra tipis aluminium).

## 7. Katalog `/katalog`

Bangku showroom versi fungsional: daftar baris lebar (foto, nama, spek mono, harga), filter di kiri (desktop) / lembar bawah (HP). Filter = tombol pil; hasil yang tidak cocok tidak hilang mendadak tetapi turun (animasi singkat) lalu tersaring.

## 8. Bandingkan `/bandingkan`

Kolom 2–3 laptop dengan foto di header yang menempel; setiap kriteria = **skala sejajar** dengan jarum per laptop dan nilai Geist Mono; pemenang per baris ditandai oranye; toggle "Hanya perbedaan". HP: geser antar laptop, kolom kebutuhan tetap.

## 9. Login & Daftar

Satu kolom form di atas aluminium, meja putar kosong kecil di samping (desktop) — "laptopmu belum diukur". Fungsi Supabase, tab Pengguna/Admin tetap.

## 10. Dashboard & Riwayat

"Arsip pengukuranmu": daftar hasil sebelumnya (tanggal, profil, Best Match, skor), laptop tersimpan. Logika tetap.

## 11. Docs

Dokumentasi biasa dengan tipografi Geist yang rapi; tanpa 3D.

## 12. Tidak berubah

`/admin`, `/dev/*`, `app/api/*`, `lib/api.ts` (kecuali fungsi konten baru), `lib/spk-saw.ts`, `store/*`.
