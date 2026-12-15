# ANIMATION_BLUEPRINT — Spesifikasi Gerak & Interaksi

Prinsip: **setiap gerak menjelaskan sebab-akibat, urutan, atau perhitungan.** Gerak yang hanya menghias dihapus.

## 0. Token gerak (dipakai di semua halaman)

| Token | Nilai | Untuk |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Masuk elemen, reveal |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Perpindahan kamera, morph |
| `spring-snap` | stiffness 260, damping 28 | Cincin profil berhenti, tombol |
| `dur-micro` | 120–180 ms | Hover, tekan, fokus |
| `dur-ui` | 240–320 ms | Panel, chip, tooltip |
| `dur-reveal` | 600–800 ms, stagger 60–90 ms | Masuk heading → teks → gambar |
| `dur-scene` | 900–1400 ms | Pergantian profil, transisi halaman |
| Scroll | di-scrub (posisi = progres scroll), tanpa durasi | Bab yang di-pin |

**Reduced motion (`prefers-reduced-motion: reduce`):** semua perpindahan diganti fade 200 ms; scroll tidak di-pin; laptop statis (gambar render); scramble teks langsung tampil hasil akhir. Konten tidak pernah hilang.

**Hanya `transform` dan `opacity`** untuk animasi DOM. Tidak menganimasikan `width/height/top/left/filter: blur`.

---

## 1. Landing

### 1.1 Hero
| Momen | Yang terjadi |
| --- | --- |
| **Muat (0–1,4 dtk)** | Panggung gelap. Lampu key menyala pelan (intensitas 0 → 1, 900 ms). Laptop tertutup naik 24 px + fade (800 ms, `--ease-out`). Headline masuk per kata (stagger 70 ms), lalu subjudul dan tombol. |
| **Diam (autoplay)** | Kalimat cerita diketik (40 ms/huruf), jeda 600 ms, lalu **scramble** menjadi angka mono (400 ms). Angka-angka terbang ke laptop dan menghilang ke celah layar. Ganti kalimat setiap 4,5 dtk. Laptop bernapas: rotasi Y ±2° sangat pelan (8 dtk). |
| **Pointer** | Laptop miring mengikuti pointer, maks 6° (X) / 8° (Y), di-*lerp* 0,08 per frame. Tidak ada cursor kustom. |
| **Scroll 0 → 100% hero (di-pin 1,5 viewport)** | Tutup laptop membuka 0° → 105°. Layar menyala (emisif 0 → 1) menampilkan UI wizard mini. Kamera mundur sedikit dan turun (dolly −0,4, tilt −4°). Headline bergeser ke atas dan memudar 30%. |
| **Hover tombol utama** | Tombol magnetik ringan (maks 6 px ke arah pointer, `dur-micro`), panah bergeser 4 px. |
| **HP** | Tanpa pointer tilt. Laptop lebih kecil di atas headline. Scroll tetap membuka laptop tetapi pin dipersingkat (1 viewport). Bila WebGL tidak tersedia / perangkat lemah → gambar render laptop terbuka (WebP/AVIF) dengan scramble teks tetap jalan. |
| **Transisi ke Bab 1** | Laptop tetap di tempat (benang merah), panggung meredup 15%. |

### 1.2 Bab 1 — Bising
| Momen | Yang terjadi |
| --- | --- |
| Masuk | Pertanyaan muncul satu per satu di berbagai kedalaman (skala 0,8–1,1, opacity 0,4–1), jumlahnya bertambah sesuai progres scroll (8 → 24, menggandakan dengan variasi). |
| Puncak (60% scroll) | Semua pertanyaan bergetar 1–2 px (kacau). |
| Hening (70%) | Semua pertanyaan lenyap serentak (opacity → 0, 240 ms). Satu jeda kosong. |
| Akhir | Kalimat "Terlalu banyak suara. / Padahal jawabannya ada di kamu." menyala kata per kata (scrub). |
| HP | Maks 10 pertanyaan; tanpa getar. |

### 1.3 Bab 2 — Kamu siapa? (cincin profil)
| Momen | Yang terjadi |
| --- | --- |
| Masuk | Laptop mengecil dan pindah ke tengah-belakang; cincin 6 kartu profil muncul di depannya (miring ke belakang 18°). |
| Autoplay | Cincin berputar ke profil berikutnya setiap 3,5 dtk sampai pengguna berinteraksi; berhenti total setelah interaksi pertama. |
| **Drag / swipe** | Cincin berputar mengikuti jari dengan momentum (*fling*), lalu `spring-snap` ke profil terdekat. |
| **Panah / tombol / keyboard ←→ / tab** | Putar satu langkah (`dur-scene` 1000 ms). |
| **Profil berganti** | (1) Warna aksen halaman crossfade 600 ms. (2) Kata raksasa di belakang bergulir per huruf (stagger 25 ms, naik dari bawah). (3) Layar laptop crossfade ke software profil. (4) Tiga komponen keluar dari bodi laptop ke posisi masing-masing (jalur melengkung, 700 ms, stagger 90 ms) dengan garis penunjuk yang tergambar (*stroke draw* 400 ms) dan label mono. (5) Kalimat profil masuk per kata. |
| Hover komponen | Komponen naik 4 px, label alasan muncul (`dur-ui`). |
| Mahasiswa | Baris 7 jurusan meluncur dari bawah; ketuk jurusan → isi layar & komponen berganti tanpa memutar cincin. |
| HP | Cincin menjadi carousel horizontal (swipe), laptop di atas lebih kecil, komponen menjadi daftar 3 baris di bawah (masuk berurutan), kata raksasa tetap. |
| Aksesibilitas | Cincin = `tablist`; setiap profil `tab` dengan nama; tombol jeda autoplay. |

### 1.4 Bab 3 — Terjemahan (panel menumpuk)
| Momen | Yang terjadi |
| --- | --- |
| Scroll | Bab di-pin 3 viewport. Panel 01 → 02 → 03 naik dan menutupi panel sebelumnya (translateY 100% → 0, scrub); panel sebelumnya mengecil ke 0,94 dan meredup. |
| Laptop | Berpindah ke sisi kosong tiap panel (lerp posisi); layar berganti: daftar pertanyaan → kartu spek → kartu hasil dengan skor. |
| Contoh di layar | Teks mono di layar di-scramble saat panel aktif. |
| HP | Tanpa pin; panel menjadi 3 blok berurutan, masing-masing reveal biasa; laptop diganti tangkapan layar UI asli. |

### 1.5 Bab 4 — Setiap angka punya alasan
| Momen | Yang terjadi |
| --- | --- |
| Masuk | Baris tabel masuk berurutan (stagger 80 ms). |
| Scroll (scrub) | Batang bobot tumbuh dari 0 (scaleX), angka kontribusi menghitung naik, lalu semua batang "mengalir" ke kanan dan menyatu menjadi skor besar 86 (count-up 1,2 dtk, mono). |
| Interaksi | Mini-slider prioritas (demo): menggeser bobot langsung mengubah batang & skor (perhitungan SAW sederhana di klien untuk contoh statis). |
| HP | Sama, tanpa aliran partikel; count-up tetap. |

### 1.6 Bab 5 — Kami tidak jualan
| Momen | Yang terjadi |
| --- | --- |
| Scroll | Label "DISKON 70%", "BEST SELLER", harga coret melekat di laptop, lalu satu per satu lepas dan jatuh keluar layar (rotasi ringan, gravitasi palsu, scrub). |
| Akhir | Laptop bersih di tengah; headline masuk; tiga fakta count-up (450 · Rupiah · 0). |
| HP | Label lebih sedikit (3), jatuh tanpa rotasi. |

### 1.7 Penutup
| Momen | Yang terjadi |
| --- | --- |
| Scroll | Laptop membuka penuh dan kamera mendekat sampai layar memenuhi 70% viewport. Layar menampilkan "Budget kamu berapa?" + slider. |
| Klik "Mulai ceritamu" | Layar membesar memenuhi viewport (scale ke cover, 900 ms, `--ease-in-out`), lalu navigasi ke `/rekomendasi/budget` dengan View Transition; pertanyaan pertama sudah di posisi yang sama. |
| HP | Fade + slide ke wizard. |

---

## 2. Wizard
| Elemen | Gerak |
| --- | --- |
| Ganti langkah | Pertanyaan lama keluar ke kiri 24 px + fade (240 ms), baru masuk dari kanan (320 ms). Stepper: titik aktif meluncur (`layoutId`). |
| Budget | Laptop berganti kelas: bodi menipis/menebal (scaleY), warna material bergeser halus (400 ms). Insight harga count-up. |
| Kamu siapa? | Pilih profil → aksen halaman crossfade, rim light laptop berganti warna, kata profil kecil berganti per huruf. |
| Aktivitas | Komponen terkait menyala di laptop (outline tipis aksen, 200 ms). |
| Software | Layar laptop crossfade ke tangkapan software. |
| Prioritas | Drag urutan dengan `Reorder`; mode bobot: batang mengikuti slider real-time. |
| "Spek-mu sejauh ini" | Setiap baris baru masuk dengan scramble mono. |
| HP | Laptop 3D diganti strip ringkasan spek; transisi langkah tetap. |

## 3. Profil Kebutuhan
- Masuk: angka spek jatuh dari atas (y −40 → 0, stagger 70 ms), menempel ke kartu; panggung memudar ke kertas (800 ms).
- Hover kartu spek: alasan meluas (`dur-ui`).

## 4. Analisis (momen sinema)
| Fase | Durasi | Gerak |
| --- | --- | --- |
| Sebar | 0–0,8 dtk | 450 kartu foto (instanced, tekstur atlas kecil) muncul dari kedalaman, tersebar dalam awan |
| Saring spek | 0,8–2 dtk | Kartu yang gagal spek minimum jatuh dan memudar; penghitung mono turun 450 → 63 |
| Saring budget | 2–2,8 dtk | Gugur lagi → 12 |
| Urutkan | 2,8–3,4 dtk | Sisa kartu berbaris sesuai skor |
| Pemenang | 3,4–4,2 dtk | Best Match maju ke depan kamera, membesar; panggung membuka ke kertas → navigasi ke hasil (View Transition, foto yang sama) |
- Tombol "Lewati" langsung ke fase pemenang.
- HP / tanpa WebGL: versi 2D — grid foto kecil yang memudar bertahap + penghitung, lalu foto pemenang membesar.

## 5. Hasil, Detail, Bandingkan, Katalog (Kertas — tenang)
| Elemen | Gerak |
| --- | --- |
| Masuk halaman | Reveal standar (heading → teks → gambar), sekali saja. |
| Skor | Count-up 1 dtk + cincin skor tergambar. |
| Foto produk | Parallax kedalaman ringan (maks 12 px) saat scroll; hover naik 4 px. |
| Pindah ke detail | View Transition: foto laptop morph dari kartu ke galeri detail. |
| Bilah bandingkan | Muncul dari bawah (320 ms) saat ada ≥1 laptop dipilih. |
| Baris alternatif | Geser horizontal dengan snap. |
| Bandingkan | Penanda "Unggul" muncul per baris saat terlihat (stagger 40 ms). |

## 6. Micro-interaction umum
- Tombol: tekan `scale 0.97` (120 ms); hover naik warna, bukan bayangan besar.
- Tombol utama `--signal`: magnetik ringan di desktop saja.
- Fokus keyboard: ring 2 px `--signal`, offset 2 px, tanpa animasi.
- Kartu bisa diklik: seluruh kartu, hover naik 2–4 px.
- Tidak memakai cursor kustom (mengganggu pengguna umum dan aksesibilitas).

## 7. Yang sengaja tidak dipakai
Custom cursor, efek glitch, partikel neon, blur latar berat, shader warna-warni, scroll-jacking yang mengunci pengguna, autoplay suara.
