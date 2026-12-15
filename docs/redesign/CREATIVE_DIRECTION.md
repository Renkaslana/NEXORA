# CREATIVE_DIRECTION — SPECO Sinematik

Status: usulan · 15 Des 2026 · Bahan: `getlayers.ai`, `brandmotion.dev` (template VOLTA dkk.), `docs/COPY-LANDING.md`.

## 1. Apa yang membuat referensi terasa premium (bukan sekadar efeknya)

| Pengamatan di referensi | Kenapa terasa premium | Pelajaran untuk SPECO |
| --- | --- | --- |
| VOLTA: satu papan piring yang bisa diputar jadi aktor hero | Satu objek, satu tindakan yang jelas; pengunjung **memegang** sesuatu | SPECO butuh **satu** objek utama, bukan banyak hiasan |
| Pilihan mengubah seluruh halaman (warna, kata raksasa, bahan yang keluar) | Sebab-akibat terasa; halaman "mendengarkan" | Setiap profil mengubah warna, kata, isi layar, komponen |
| Scroll = bab cerita (pin, panel menumpuk, headline menyala per kata) | Ritme dan jeda, seperti film; bukan daftar section | Landing ditulis sebagai bab, bukan blok fitur |
| "3D" kebanyakan 2.5D berlapis + sedikit WebGL | Ringan, tajam, art-directed; 3D dipakai di titik yang bermakna | 3D real-time hanya untuk laptop; sisanya foto asli berlapis |
| Autoplay sampai pengunjung mengambil alih | Tidak ada layar mati; tetap terasa hidup | Hero & cincin profil bergerak sendiri dulu |
| getlayers memamerkan skor PageSpeed 98–100 | Premium = cepat; efek tidak boleh mengorbankan kecepatan | Anggaran performa jadi bagian desain |
| Tipografi besar, sedikit kata, ruang kosong yang disengaja | Percaya diri; tiap kata punya tempat | Headline pendek (≤ 32 karakter), banyak ruang |

Yang **tidak** diambil: estetika ungu-biru AI, partikel neon, kaca buram di mana-mana, kartu berulang.

## 2. Tiga arah yang dijelajahi

### A. "Ruang Terjemahan" — studio gelap, satu laptop di bawah lampu ✅ dipilih
Panggung gelap hangat seperti studio foto produk. Satu laptop SPECO di bawah key light. Kata-kata kehidupan (serif, manusiawi) melayang dan **diterjemahkan** menjadi angka spek (monospace, mesin) yang masuk ke laptop.
- **Kuat:** langsung mewujudkan nama *Spec for You* dan cerita "Kamu, dalam angka"; satu objek; mudah dijaga konsisten; cocok untuk palet per profil.
- **Lemah:** risiko terasa "gelap = keren" yang klise; perlu kontras hangat dan transisi ke halaman terang agar tidak melelahkan.

### B. "Meja Kerja" — diorama meja di siang hari
Laptop di atas meja kayu; tiap profil mengganti benda di meja (buku, kamera, stik game, berkas kantor).
- **Kuat:** hangat, dekat dengan keseharian, sangat cocok untuk "orang umum".
- **Lemah:** butuh banyak aset 3D/foto benda per profil; mudah jadi ilustrasi lucu yang kurang premium; berat di HP.

### C. "Cetak Biru" — gambar teknik, laptop terurai
Garis-garis teknik, laptop meledak menjadi komponen dengan label ukuran.
- **Kuat:** jelas, edukatif, cocok untuk explainability.
- **Lemah:** dingin dan terasa seperti template "tech" generik; kurang emosi.

**Keputusan:** **A sebagai dunia utama**, dengan **meminjam "laptop terurai" dari C** untuk momen komponen (label tipis + angka mono) dan **kehangatan B** lewat warna dan kalimat keseharian, bukan lewat benda 3D tambahan.

## 3. Konsep inti

> **"Ceritakan harimu. Kami terjemahkan jadi spek."**
> Kata-kata hidupmu (serif) → angka spek (mono) → satu laptop yang cocok, dengan alasannya.

Prinsip turunan:
1. **Satu objek, satu cerita.** Laptop SPECO adalah tokoh utama dari landing sampai wizard.
2. **Dari sinema ke kejernihan.** Halaman cerita (landing, wizard, analisis) gelap dan sinematik; halaman keputusan (hasil, detail, bandingkan, katalog) terang, tenang, mudah dibaca. Transisi gelap → terang adalah momen "jawaban muncul".
3. **Setiap gerak menjelaskan sesuatu.** Animasi hanya untuk menunjukkan sebab-akibat, urutan, atau perhitungan.
4. **Jujur di setiap layar.** Kekurangan (trade-off) selalu terlihat, tidak disembunyikan di balik efek.

## 4. Sistem warna

### Dasar
| Token | Nilai | Peran |
| --- | --- | --- |
| `--stage` | `#121110` arang hangat | Latar halaman cerita (bukan hitam pekat) |
| `--stage-raised` | `#1C1A18` | Permukaan di atas panggung |
| `--paper` | `#F4F1EA` kertas hangat | Latar halaman keputusan |
| `--paper-raised` | `#FFFFFF` | Kartu di halaman keputusan |
| `--ink` | `#1A1917` | Teks di kertas |
| `--chalk` | `#EDEAE3` | Teks di panggung |
| `--muted` | `#8C877E` | Teks sekunder (hanya di latar netral, tidak di atas warna aksen) |
| `--signal` | `#F2A93B` amber | Warna merek SPECO: tombol utama, fokus, angka penting |

Tanpa gradient dekoratif. "Cahaya" di panggung berasal dari **lampu 3D** (key/rim light) dan bayangan kontak, bukan dari glow CSS.

### Aksen per profil (mengganti warna halaman di Bab 2 dan di wizard)
| Profil | Aksen | Alasan |
| --- | --- | --- |
| Pelajar | `#E8C547` kuning kapur | Papan tulis, buku tulis |
| Mahasiswa | `#3FA372` hijau terminal | Kode, laboratorium |
| Pekerja kantor | `#D9733F` oranye bata | Hangat, profesional, bukan biru korporat klise |
| Kreator | `#D8577F` rosé | Warna, karya visual |
| Gamer | `#47B8AE` hijau laut | Dingin tapi tidak neon |
| Keluarga / umum | `#C5915A` terakota | Rumah, nyaman |

Semua aksen diuji kontras: teks di atas aksen memakai `--ink`; aksen sebagai teks hanya di atas `--stage`.

## 5. Tipografi — manusia vs mesin

| Peran | Font (Google Fonts, via `next/font`) | Dipakai untuk |
| --- | --- | --- |
| **Cerita (manusia)** | Instrument Serif (regular + italic) | Headline bab, kalimat cerita, kata raksasa profil |
| **Antarmuka** | Plus Jakarta Sans (sudah ada) | Teks isi, tombol, navigasi, label |
| **Spek (mesin)** | JetBrains Mono (sudah ada) | Angka spek, skor, kode `Ryzen 5 · 16 GB · 512 SSD` |

Kontras serif ↔ mono adalah inti konsep "terjemahan": kalimat serif berubah huruf demi huruf (scramble) menjadi teks mono.
Skala: display 72–120 px (desktop) / 44–56 px (HP); body 16–18 px; mono 13–15 px. Headline maksimal 2 baris.

## 6. Bahasa visual 3D

- **Objek:** satu laptop SPECO, dibangun prosedural di kode (bodi aluminium matte warna grafit, sudut membulat, engsel, keyboard sederhana, layar = tekstur HTML/canvas yang bisa menampilkan UI asli).
- **Material:** logam matte (roughness tinggi), tanpa krom berkilau; layar emisif lembut.
- **Cahaya:** satu key light hangat dari kiri atas, rim light tipis, environment map lembut; bayangan kontak di lantai panggung. Warna rim light mengikuti aksen profil.
- **Kamera:** lensa panjang (sudut pandang sempit, ±30°) supaya terasa seperti foto produk, bukan game. Gerak kamera pelan dan terencana.
- **Komponen terurai:** RAM, SSD, GPU, baterai sebagai bentuk sederhana yang keluar dari bodi dengan garis penunjuk tipis + label mono.
- **Foto produk asli (2.5D):** 450 foto katalog dipakai di katalog, hasil, detail, bandingkan, dan momen analisis, dengan parallax kedalaman ringan.

## 7. Navigasi

- Header tipis melayang (bukan kaca buram): logo, `Cara kerja`, `Katalog`, `Bandingkan`, ikon cari, menu akun, tombol **Mulai ceritamu** (warna `--signal`).
- Di halaman cerita: header transparan di atas panggung, menipis saat scroll.
- Di halaman keputusan: header padat di atas kertas.
- Indikator bab di landing: garis vertikal kecil di kanan dengan nama bab (dapat diklik), hanya di desktop.

## 8. Bahasa transisi

| Transisi | Cara |
| --- | --- |
| Antar bab landing | Pin + crossfade warna; laptop tetap di tempat sebagai benang merah |
| Landing → wizard | Laptop membuka penuh, layar membesar memenuhi viewport, pertanyaan pertama muncul dari dalam layar |
| Wizard → profil | Angka spek "jatuh" dari laptop dan tersusun menjadi kartu Profil Kebutuhan |
| Analisis → hasil | Panggung gelap "terbuka" menjadi kertas terang; Best Match maju dari kerumunan kartu |
| Antar halaman keputusan | View Transitions API: foto laptop yang sama berpindah posisi (morph), sisanya fade cepat |

## 9. Kritik diri dan risiko

- **Gelap terus melelahkan.** Diatasi dengan "dari sinema ke kejernihan": halaman keputusan terang.
- **Laptop prosedural bisa terlihat murahan.** Mitigasi: material dan cahaya yang hati-hati; jalur upgrade ke model `.glb` tanpa mengubah animasi.
- **Serif untuk produk teknologi bisa terasa aneh.** Justru itu pembeda; dibatasi hanya untuk kalimat cerita, bukan UI.
- **Enam aksen bisa membuat identitas terpecah.** Aksen hanya muncul saat profil aktif; identitas tetap dipegang `--signal`, panggung, dan tipografi.
- **Risiko mirip template referensi.** Konsep, objek, dan cerita khas SPECO; yang dipinjam hanya prinsip (satu objek, sebab-akibat, ritme bab).
