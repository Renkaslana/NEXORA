# Copy Deck Landing SPECO — "Kamu, dalam angka"

Status: draf 1 (15 Des 2026) · Penulis: Fahren · Untuk: redesign landing sinematik.
Arah cerita: **Arah 1 versi semua orang** — hidupmu diterjemahkan menjadi spek, dan setiap angka punya alasan.

## 0. Pegangan suara (berlaku di semua halaman)

| Aturan | Contoh benar | Hindari |
| --- | --- | --- |
| Sapa dengan "kamu" | "Ceritakan harimu." | "Silakan Anda mengisi…" |
| Kalimat pendek, berirama | "Kami tidak jualan. Kami jelaskan." | Kalimat panjang berkoma-koma |
| Angka selalu dengan alasan | "16 GB · karena Premiere + Chrome makan 11 GB" | "RAM besar" |
| Spek ditulis dengan titik tengah | `Ryzen 5 · 16 GB · 512 SSD` | "Ryzen 5, RAM 16GB, SSD 512" |
| Jujur soal kekurangan | "Baterainya cuma 5 jam. Ini harganya." | "Sempurna untuk semua kebutuhan" |
| Tanpa jargon promo | "Paling cocok untukmu" | "Terbaik!", "Termurah!", "Diskon" |

Kata kunci identitas: **terjemahkan · alasan · cocok · jujur · spek-mu**.

---

## 1. Header (melekat di atas)

- Logo: **SPECO**
- Menu: `Cara kerja` · `Katalog` · `Bandingkan` · `Tentang SPECO`
- Tombol utama: **Mulai ceritamu**
- Ikon cari (aria-label): "Cari laptop, prosesor, atau budget"

---

## 2. Hero — "Ceritakan harimu"

**Visual:** laptop 3D tertutup di tengah, layar gelap. Teks contoh mengetik sendiri di dekat laptop, lalu pecah menjadi angka spek yang melayang ke laptop.

- Label kecil: `Spec for You`
- **Headline:** Ceritakan harimu.
  **Baris kedua (warna aksen):** Kami terjemahkan jadi spek.
- Subjudul: SPECO membaca apa yang kamu kerjakan setiap hari, lalu menunjukkan laptop yang benar-benar cocok — lengkap dengan alasannya.
- Tombol utama: **Mulai ceritamu** (`→ /rekomendasi/budget`)
- Tombol kedua: **Lihat cara kerjanya** (scroll ke Bab 3)
- Petunjuk scroll: "Gulir untuk membuka laptopnya"

**Kalimat yang diketik otomatis (bergantian, lalu pecah jadi angka):**

| Kalimat cerita | Diterjemahkan jadi |
| --- | --- |
| "Anak DKV, sering render, budget 12 juta" | `Ryzen 7 · RTX 4050 · 100% sRGB` |
| "Kerja kantor, Excel seharian, sering meeting" | `Core i5 · 16 GB · baterai 10 jam` |
| "Anak SMK TKJ, butuh port LAN" | `Core i3 · RJ-45 · 8 GB` |
| "Edit konten TikTok, dibawa ke mana-mana" | `M3 · 16 GB · 1,24 kg` |
| "Laptop buat keluarga, yang penting awet" | `Core i3 · SSD 512 · garansi 2 tahun` |

---

## 3. Bab 1 — "Bising"

**Visual:** pertanyaan-pertanyaan bermunculan di seluruh layar, makin banyak, makin kacau. Saat scroll mencapai tengah, semuanya lenyap sekaligus. Hening.

**Pertanyaan yang bertebaran:**
- "8 GB masih cukup nggak, sih?"
- "Ryzen atau Intel?"
- "Kata temen mending yang ini…"
- "Buat kerja kantor cukup yang mana?"
- "Anak saya butuh laptop sekolah, mulai dari mana?"
- "RTX 3050 atau 4050?"
- "Kok yang di toko beda sama di review?"
- "Harus nunggu promo dulu?"

**Kalimat setelah hening (besar, di tengah):**
> Terlalu banyak suara.
> Padahal jawabannya ada di kamu.

---

## 4. Bab 2 — "Kamu siapa?" (cincin 6 profil)

**Visual:** cincin profil yang bisa diputar (drag, panah, atau tab). Setiap profil yang sampai di depan mengganti warna halaman, kata raksasa di belakang, isi layar laptop, dan komponen yang melayang keluar beserta spek minimumnya. Berputar sendiri sampai pengunjung mengambil alih.

- Judul bab: **Setiap orang butuh laptop yang berbeda.**
- Instruksi kecil: "Putar untuk melihat kebutuhanmu"

| Profil | Kata raksasa | Kalimat profil | Isi layar | Komponen yang melayang |
| --- | --- | --- | --- | --- |
| Pelajar | BELAJAR | Tugas, presentasi, kelas online. Yang penting awet dan ringan dibawa. | Google Classroom · Canva | `8 GB` "cukup untuk 20 tab materi" · `SSD` "nyala dalam 10 detik" · `1,4 kg` "muat di tas sekolah" |
| Mahasiswa | KULIAH | Jurusanmu menentukan spekmu. Kami kenal 7 di antaranya. | VS Code / AutoCAD / SPSS (berganti) | `16 GB` "Docker + Android Studio" · `GPU` "render tugas akhir" · `16:10` "lebih banyak baris kode" |
| Pekerja kantor | KERJA | Excel seharian, meeting tanpa jeda, baterai yang tahan sampai pulang. | Excel · Teams · Zoom | `Baterai 10 jam` "dari pagi sampai sore" · `Numpad` "untuk laporan angka" · `RJ-45` "kabel kantor tetap jalan" |
| Kreator | BERKARYA | Warna yang akurat, render yang tidak bikin menunggu. | Premiere · Photoshop · Blender | `100% sRGB` "warna sama seperti hasil cetak" · `RTX` "render 2× lebih cepat" · `32 GB` "timeline 4K lancar" |
| Gamer | MAIN | Frame tinggi, suhu terjaga, kipas yang tidak berisik. | Steam · game AAA | `RTX 4060` "1080p ultra" · `144 Hz` "gerakan halus" · `Pendingin ganda` "tetap dingin 3 jam" |
| Keluarga / umum | SEHARI-HARI | Browsing, YouTube, WhatsApp Web. Sederhana, tapi jangan cepat lemot. | YouTube · browser | `SSD 512` "tidak cepat penuh" · `Garansi 2 tahun` "tenang dipakai bersama" · `Harga ramah` "di bawah 6 juta" |

**Khusus Mahasiswa** — muncul baris kecil jurusan yang bisa diketuk:
`Informatika` · `DKV & Animasi` · `Teknik Sipil & Arsitektur` · `Teknik Mesin & Elektro` · `Kedokteran & Kesehatan` · `Ekonomi & Bisnis` · `Sosial & Hukum`

- Penutup bab: **Belum ada profil yang pas? Ceritakan saja — SPECO menyesuaikan.**

---

## 5. Bab 3 — "Terjemahan" (cara kerja, panel menumpuk)

**Visual:** tiga panel yang di-pin dan menumpuk saat scroll. Laptop ikut berpindah antar panel, layarnya berganti sesuai langkah.

- Judul bab: **Tiga langkah dari cerita ke laptop.**

**Panel 01 — Ceritakan**
- Judul: Jawab 5 pertanyaan.
- Isi: Budget, siapa kamu, apa yang kamu kerjakan, software yang kamu pakai, dan apa yang paling penting. Dua menit, tanpa istilah teknis.
- Label kecil: `Budget · Profil · Aktivitas · Software · Prioritas`

**Panel 02 — Terjemahkan**
- Judul: Lihat spek-mu, sebelum melihat laptop.
- Isi: SPECO menerjemahkan jawabanmu jadi spek minimum. Setiap angka disertai alasan, supaya kamu tahu kenapa butuh itu.
- Contoh di layar: `RAM 16 GB` — "karena kamu menjalankan Docker dan browser bersamaan"

**Panel 03 — Pilih**
- Judul: Satu yang paling cocok, plus alternatifnya.
- Isi: Skor kecocokan, alasan, dan trade-off yang jujur. Bandingkan 2–3 laptop berdampingan sebelum memutuskan.
- Contoh di layar: `Skor 92 · Cocok untuk Premiere · Baterai lebih pendek`

---

## 6. Bab 4 — "Setiap angka punya alasan" (transparansi SAW)

**Visual:** bobot prioritas berbentuk batang/partikel mengalir dari kiri, bertemu nilai laptop, lalu menjumlah menjadi satu skor besar yang menghitung naik.

- Judul bab: **Setiap angka punya alasan.**
- Isi: Skor SPECO dihitung dengan metode Simple Additive Weighting (SAW). Prioritasmu menjadi bobot, spek laptop menjadi nilai, dan hasilnya bisa kamu telusuri satu per satu.
- Rincian di layar (contoh):

  | Kriteria | Bobot | Nilai | Kontribusi |
  | --- | --- | --- | --- |
  | Performa | 35% | 90 | 31,5 |
  | Layar | 25% | 95 | 23,8 |
  | Baterai | 20% | 70 | 14,0 |
  | Portabilitas | 20% | 85 | 17,0 |
  | **Skor kecocokan** | | | **86** |

- Catatan kecil: "Bobot mengikuti jawabanmu. Ubah prioritas, skor ikut berubah."

---

## 7. Bab 5 — "Kami tidak jualan"

**Visual:** label harga coret, banner "DISKON 70%", dan stiker "BEST SELLER" berjatuhan dan menghilang. Tersisa satu laptop dan kalimat alasannya.

- **Headline:** Kami tidak jualan. Kami jelaskan.
- Isi: SPECO tidak punya toko, tidak dibayar merek, dan tidak memakai link afiliasi. Yang kami tampilkan hanya laptop yang cocok untukmu — beserta kekurangannya.
- Tiga fakta:
  - **450 perangkat** — laptop, PC rakitan, dan mini PC dari 17 merek, termasuk merek lokal.
  - **Harga rupiah** — estimasi harga pasar Indonesia, bukan harga luar negeri.
  - **0 iklan** — tidak ada produk berbayar di urutan teratas.

---

## 8. Penutup — "Spek-mu sedang menunggu"

**Visual:** laptop membuka penuh, layar menyala menampilkan pertanyaan pertama wizard: "Budget kamu berapa?" dengan slider.

- **Headline:** Spek-mu sedang menunggu.
- Isi: Dua menit, lima pertanyaan, satu jawaban yang bisa kamu pertanggungjawabkan.
- Tombol utama: **Mulai ceritamu**
- Tombol kedua: **Jelajahi 450 perangkat** (`→ /katalog`)

---

## 9. Footer

- Kalimat penutup: SPECO — *Spec for You.* Sistem pendukung keputusan pemilihan laptop.
- Kolom: `Produk` (Mulai rekomendasi · Katalog · Bandingkan) · `Tentang` (Cara kerja · Metode SAW · Tim) · `Lainnya` (Dokumentasi · Kontak)
- Baris bawah: Dibuat oleh Tim SPECO, Kelompok 7A RPL. Harga adalah estimasi dan dapat berubah.

---

## 10. Microcopy & state

| Situasi | Teks |
| --- | --- |
| Memuat scene 3D | "Menyiapkan laptopmu…" |
| Perangkat lemah / tanpa WebGL | (tanpa pesan; tampilkan gambar statis) |
| `prefers-reduced-motion` | (animasi diganti fade; tidak ada pesan) |
| Cincin profil, tombol | "Profil sebelumnya" / "Profil berikutnya" (aria-label) |
| Tombol jeda autoplay | "Hentikan putaran" / "Putar lagi" |
| Error memuat data | "Ada yang tidak termuat. Coba muat ulang halaman." |
| Tooltip skor | "Skor 0–100. Makin tinggi, makin sesuai dengan jawabanmu." |

## 11. Yang perlu dicek sebelum dipakai

- Angka contoh (harga, berat, skor, kontribusi SAW) harus diganti dengan data asli dari katalog dan perhitungan backend.
- Daftar 6 profil dan 7 jurusan perlu disetujui tim; bobot SAW profil non-mahasiswa perlu dibahas dengan Affif.
- Klaim "0 iklan" dan "tidak memakai link afiliasi" harus benar di produk akhir (saat ini ada fitur toko mitra di kode — perlu diputuskan apakah tetap ada).
