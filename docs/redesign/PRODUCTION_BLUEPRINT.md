# PRODUCTION_BLUEPRINT: Landing "Bangku Uji"

> **18 Des 2026:** §0 dan §4–§6 digantikan `BLUEPRINT_V3.md` (brief sinematik). Bagian lain tetap berlaku.

Status: **usulan, menunggu persetujuan kelayakan teknis** · 15 Des 2026
Storyboard visual: https://claude.ai/artifact/5xkyYy23TK7BCuvkQuV1Fh (versi 2)
Turunan dari `CREATIVE_DIRECTION.md` v2. Dokumen ini adalah acuan produksi untuk landing `/`. Halaman lain mengikuti `PAGE_REDESIGN_PLAN.md`.

---

## 0. Ringkasan perubahan dari storyboard v1

| Bagian | v1 | v2 (blueprint ini) |
| --- | --- | --- |
| Hero | Headline di belakang laptop, tertutup sebagian | **Tiga lapis ruang**: dinding = tipografi, meja putar = objek, lantai = data. Tidak ada huruf yang tertutup. |
| Adegan 2 | Komponen "keluar dari bodi" ke kolom kanan | **Laptop tetap utuh dan diukur terhadap harimu** (keputusan 16 Des 2026, lihat §4 Adegan 2). Versi bongkar sempat dirender di M1A, lalu dibatalkan karena terbaca seperti jasa servis, bukan alat bantu keputusan |
| Katalog | Laptop 3D di setiap meja | **Hibrida**: bangku dan meja 3D, produk berupa foto asli di kartu DOM yang menempel di tepi bangku. Hanya satu model 3D (laptop "uji") |
| Bandingkan | Kamera langsung tampak atas 90°, laptop menjadi rata | Elevasi bertahap 14° → 38° → 64°. Dua laptop uji parametris (ukuran layar & bobot asli). Spek dibaca dari tabel DOM |
| Ajakan | Bangku "menipis" jadi slider | **Rel ukur** di tepi bangku sejajar piksel demi piksel dengan slider DOM. Meja putar menyusut menjadi jempol slider di nilai budget aktif, lalu diserahkan ke komponen `Slider` asli yang menulis ke store |

---

## 1. Pembagian teknologi

| Lapisan | Teknologi | Tanggung jawab | Tidak boleh |
| --- | --- | --- | --- |
| Dunia 3D | **React Three Fiber** + drei | Studio, laptop uji, komponen internal, meja putar, bangku, rel ukur, kamera, cahaya | Menampung teks yang harus dibaca. Teks selalu DOM |
| Waktu | **GSAP ScrollTrigger** (satu timeline induk) | Mengubah posisi scroll menjadi `progress` 0–1 dan label adegan. Menganimasikan teks DOM pada timeline yang sama | Memanggil `setState` React per frame |
| Jembatan | `studioClock` (objek mutable, bukan state) | `{ p, scene, local }` ditulis GSAP dan dibaca `useFrame`. Kamera & DOM tidak bisa berselisih | — |
| Antarmuka | **Komponen React** | Teks adegan, pil profil, kartu katalog, tabel perbandingan, slider budget, CTA, navigasi | Mengimpor `@/data/*`. Data hanya lewat `lib/api.ts` |
| Tata letak & gaya | **CSS / Tailwind v4** | Grid, tipografi fluid (`clamp`), responsif, `prefers-reduced-motion`, variabel CSS yang di-tween GSAP (`--fade`, `--lift`) | Animasi layout (width/top); hanya transform & opacity |
| Mikro-interaksi | **motion** (sudah ada) | Hover/tekan tombol & kartu, pil, transisi halaman | Menggerakkan kamera |

Alur data per frame:

```
scroll → ScrollTrigger (scrub 0.8) → studioClock.p
                                   ├─ GSAP timeline → DOM (opacity/transform via CSS var)
                                   └─ useFrame → interpolasi keyframe kamera & objek → render
```

Canvas memakai `frameloop="demand"`. ScrollTrigger `onUpdate` memanggil `invalidate()`, jadi canvas tidak merender saat pengguna diam (kecuali meja putar sedang berputar di hero).

---

## 2. Satuan dunia & tata letak tetap

- 1 unit = 1 meter. Sumbu Y ke atas. Laptop uji 14″: **0,312 × 0,221 × 0,017 m** (tutup 0,006 m).
- Meja putar utama `P0`: pusat (0, 0, 0), jari-jari 0,26 m, tinggi 0,035 m. Permukaan atas di y = 0,035.
- **Bangku** (adegan 4–6): meja panjang 4,8 × 0,6 × 0,04 m dengan permukaan atas di y = 0. P0 tertanam di bangku pada x = 0. Meja lain `P1…P4` di x = ±1,0 dan ±2,0.
- **Rel ukur**: strip aluminium 4,2 × 0,03 m di tepi depan bangku (z = +0,31), berskala tick setiap 0,05 m. Rel ini dipakai sebagai skala di adegan 5 dan berubah menjadi slider di adegan 6.
- **Studio cove**: lantai dan dinding melengkung (radius 1,5 m), dinding di z = −3. Warna `#e9eaec` dengan roughness 0,9.

---

## 3. Kebutuhan aset 3D

### 3.1 Laptop uji (satu model, dipakai ulang di semua adegan)

Model laptop biasa **tidak cukup**. Model harus punya hierarki node berikut, dan setiap node memiliki pivot di titik engsel atau titik lepasnya yang nyata.

| Node | Sumber | Bisa dianimasikan | Detail wajib | Segitiga |
| --- | --- | --- | --- | --- |
| `chassis_top` (palm rest + dek keyboard) | GLB | Tidak (induk) | Bevel tepi, potongan trackpad | 6k |
| `keyboard` | GLB | Tidak | Tuts terpisah secara visual (boleh satu mesh), legenda di tekstur | 8k |
| `trackpad` | GLB | Tidak | Kaca, sedikit lebih rendah | 0,2k |
| `lid` → `display_panel`, `bezel`, `webcam` | GLB | **Ya**, rotasi di engsel (0°–112°) | Pivot tepat di sumbu engsel | 4k |
| `screen` | Kode | Material emissive | UV 16:10 untuk tekstur UI | 2 |
| `hinge_L`, `hinge_R` | GLB | Ikut `lid` | Silinder bevel | 1k |
| `bottom_cover` | GLB/Blender | **Ya**, angkat lalu geser | Kaki karet, ventilasi, sekrup | 3k |
| `ports` | GLB | Tidak | USB-C, USB-A, HDMI, jack | 1k |

> **Status 16 Des 2026:** komponen internal **tidak tampil** di scroll utama (Adegan 2 diganti menjadi "Diukur terhadap harimu"). Node-nya tetap ada di GLB karena murah (±0,2 MB) dan bisa dipakai nanti. Kalau tetap tidak dipakai sampai M7, node ini dibuang dari GLB. Tabel dan aturan di bawah disimpan sebagai arsip.

**Komponen internal** (terlihat setelah tutup bawah diangkat). Semua dibuat sebagai geometri sederhana dengan proporsi asli dan tekstur PBR. Bentuk komponen asli memang pelat dan balok; realismenya datang dari tekstur dan ukuran yang benar, bukan dari jumlah poligon.

| Node | Ukuran nyata | Representasi | Gerak saat dibongkar | Keterangan |
| --- | --- | --- | --- | --- |
| `mainboard` | ±0,28 × 0,12 m | Pelat 1,2 mm + tekstur PCB (jalur, chip SMD di normal map) | **Tidak bergerak**. Menjadi alas tumpukan | Disederhanakan |
| `cooling` (heatpipe + 2 kipas) | ±0,22 × 0,07 m | Pipa tembaga (tube) + kipas (cakram + bilah instanced) | Naik +0,06 m, kipas berputar pelan | Wajib terlihat nyata, karena ini bagian GPU/CPU |
| `cpu_die`, `gpu_die` | 0,02–0,03 m | Kotak tipis + tekstur silikon | Terlihat setelah `cooling` terangkat | Disederhanakan |
| `ram_0`, `ram_1` (SO-DIMM) | 0,0696 × 0,030 m | Pelat + tekstur chip & kontak emas | Ungkit 25° di slot lalu tarik +0,04 m mengikuti arah lepas aslinya | Bisa dianimasikan |
| `ssd` (M.2 2280) | 0,080 × 0,022 m | Pelat + tekstur | Ungkit 20° lalu geser keluar +0,05 m | Bisa dianimasikan |
| `battery` | ±0,26 × 0,08 × 0,006 m | Balok + label + tekstur sel | Naik +0,03 m | Bisa dianimasikan |
| `wifi`, `speaker_L/R` | kecil | Kotak bertekstur | Tidak bergerak | Disederhanakan |

**Aturan exploded view:**
- Setiap komponen hanya bergerak di **sumbu lepas aslinya**: naik dari bodi, atau ungkit lalu tarik untuk komponen yang dipasang di slot. Tidak ada yang berputar bebas atau melayang di samping.
- Jarak maksimum 0,12 m. Hasil akhirnya adalah **tumpukan aksonometrik** yang rapi: tutup bawah di atas, lalu pendingin, RAM/SSD, baterai, dan papan sebagai alas. Ini cara yang lazim dipakai gambar teknik.
- Komponen yang disederhanakan tetap bertekstur. Tidak boleh ada kotak abu polos.

**Jalur produksi (pilih di M0):**

| Opsi | Isi | Biaya/waktu | Risiko |
| --- | --- | --- | --- |
| **A1 (disarankan)** | Bodi luar dari model royalty-free/CC0 berkualitas, diperiksa node-nya. Komponen internal dibuat di kode (proporsi asli) dengan tekstur yang digambar/di-bake. Tutup bawah dipisah di Blender (± 1–2 jam) | Rendah. Satu sesi Blender singkat oleh Fahren | Bodi yang dibeli/diunduh mungkin perlu dirapikan |
| A2 | Model siap pakai yang sudah punya internal (versi "disassembled" di pasar model, ± US$15–60) | Sedang | Jarang ada yang tanpa merek dan berlisensi komersial |
| A3 | Seluruh laptop dimodelkan khusus di Blender | Tinggi (beberapa hari) | Butuh keterampilan modeling |

Target berkas: `public/models/speco-laptop.glb` ≤ 1,8 MB (Meshopt + tekstur KTX2/WebP 2K), komponen internal ≤ 0,4 MB tekstur, HDRI studio 1K ≤ 0,8 MB.

### 3.2 Aset lingkungan

| Aset | Dibuat di | Catatan |
| --- | --- | --- |
| Studio cove | Kode (`LatheGeometry`/extrude) | Satu material, tanpa tekstur |
| Meja putar `P0…P4` | Kode | Cincin skala di tepi atas = tekstur radial (tick setiap 5°). Material putih satin |
| Bangku | Kode | Kotak bevel, aluminium sikat (tekstur anisotropik sederhana) |
| Rel ukur | Kode | Tick berupa tekstur yang dibuat dari kanvas dengan skala sama dengan slider DOM |
| HDRI | Poly Haven (CC0), kategori studio | Untuk pantulan saja. Latar tetap warna cove |

### 3.3 Material

| Material | Parameter |
| --- | --- |
| Aluminium bodi | `MeshPhysicalMaterial` metalness 1, roughness 0,32, warna `#c9ccd1`, sedikit anisotropi |
| Layar | Hitam kaca, clearcoat 1, roughness 0,05. Emissive = tekstur UI |
| Tuts | Plastik matte roughness 0,7, `#1d1e20` |
| PCB | Hijau gelap `#0f2a22` / hitam, roughness 0,5, normal map jalur |
| Tembaga heatpipe | metalness 1, roughness 0,25, `#b87333` |
| Meja putar | Putih satin, roughness 0,45 |

---

## 4. Spesifikasi adegan

Panjang scroll desktop: **1000 svh** (HP 1100 svh). Label `p` menunjukkan progres timeline induk.

### Adegan 1: Hero "Laptop yang kamu ukur." · p 0,00–0,10

**Komposisi: tiga lapis ruang, bukan kiri–kanan.**

```
┌──────────────────────────────────────────────┐
│ LAPIS DINDING  (tipografi)                   │
│  Laptop yang kamu ukur.        ← 1 baris,     │
│                                  6,4vw, Geist 700
│ ─ ruang kosong dinding (±12% tinggi) ─        │
│ LAPIS OBJEK                                  │
│              ╱‾‾‾‾‾‾‾‾╲    laptop ±46% lebar  │
│             ╱  layar   ╲   layar, sedikit di  │
│            ▔▔▔▔▔▔▔▔▔▔▔▔▔   kanan tengah       │
│          (  meja putar  )                    │
│ LAPIS LANTAI  (data & aksi)                  │
│ Ceritakan harimu…  [Mulai ukur]   Layar 14″ 2,8K │ Bobot 1,24 kg
└──────────────────────────────────────────────┘
```

- **Tipografi**: headline di lapis atas dengan latar dinding yang seragam, sehingga kontrasnya pasti AA. Garis dasar headline berada **di atas** puncak tutup laptop dengan jarak minimal 4 vh. Tidak ada huruf yang tertutup. Ukuran 6,4vw (maks 104 px), satu baris di desktop. Hitungannya: 22 karakter × ±0,55 em ≈ 12 em, jadi 6,4vw muat di lebar 1440 dengan margin.
- **Objek**: laptop di x layar ≈ 56% dengan skala ±46% lebar viewport. Kamera sedikit di atas (elevasi 14°), jadi permukaan meja putar terlihat sebagai elips yang memberi kedalaman.
- **Lantai**: kalimat pendukung + tombol di kiri bawah. Dua readout fakta di kanan bawah, menunjuk ke bagian laptop yang benar (tepi layar, bodi).
- **Ruang negatif**: dinding di antara headline dan laptop dibiarkan kosong. Inilah "napas" komposisinya.

| Aspek | Spesifikasi |
| --- | --- |
| Aset | Laptop uji (tutup 104°), P0, cove, HDRI |
| Kamera | posisi (0,42, 0,30, 1,18) → target (0,06, 0,11, 0). fov vertikal 20° (setara ±70 mm) |
| Cahaya | HDRI intensitas 0,6. Key light directional dari kiri atas (−2, 3, 2) 1,4, `#fff6ec`, bayangan 2048 (high) / bake (low). Fill dari kanan 0,25 |
| Gerak p 0–0,10 | Meja putar berputar idle 0,04 rad/dtk. Scroll menghentikannya secara halus (damp) ke yaw −18°. Headline naik 6 vh dan memudar mulai p 0,07 |
| Interaksi | Drag horizontal pada area laptop memutar meja ±40° dengan pegas kembali (`PresentationControls`, hanya desktop). Pointer memiringkan kamera ±1,5° |
| Masuk halaman | Laptop sudah terbuka sejak frame pertama (LCP = headline DOM). Tutup terbuka 96° → 104° dalam 900 ms dan layar menyala 400 ms |
| Ke adegan 2 | Lihat transisi 1→2 |
| HP | Headline 2 baris (13vw) di atas. Laptop di tengah 84% lebar. Kalimat & tombol di zona jempol bawah. Readout disembunyikan, diganti satu baris spek di bawah judul. Kamera (0, 0,36, 1,45), fov 26° |
| Performa | Canvas dimuat setelah konten pertama (`dynamic`, `ssr:false`). Sebelum siap, render statis WebP adegan ini (≤ 60 KB) di posisi yang sama, jadi tidak ada pergeseran |

### Transisi 1 → 2 · p 0,10–0,16: "Diputar ke meja ukur"

Tidak ada potongan dan tidak ada objek baru. Laptop yang sama tetap di meja putar yang sama.

1. Meja putar berputar dari yaw −18° ke +10° (p 0,10–0,16), sehingga sisi kiri (port) dan layar sama-sama menghadap kamera. Tutup tetap 104°.
2. Kamera bergeser ke kiri dan sedikit mendekat, mengikuti jalur Catmull-Rom yang sama dengan seluruh landing.
3. Layar berganti dari langkah budget ke "Yang jalan bersamaan" (cross-fade 400 ms antar dua tekstur di shader layar).
4. DOM: headline hero keluar ke atas, judul adegan 2 masuk dari bawah dengan offset 30%.

### Adegan 2: Diukur terhadap harimu · p 0,16–0,34

Inti adegan: laptop **tidak dibongkar**. Setiap spek dijelaskan dengan bahasa hari pengguna, menempel pada bagian laptop yang benar. Frame acuan: `docs/redesign/m1a/measure-desktop.jpg` dan `measure-mobile.jpg`.

| Aspek | Spesifikasi |
| --- | --- |
| Aset | Laptop uji utuh (tanpa node internal), meja putar, cove. Tekstur layar kedua `screen-ram` (atau `CanvasTexture` dari data profil, lihat Adegan 3) |
| Kamera | Dari (−0,24, 0,34, 1,12) → target (−0,08, 0,10, 0) di p 0,16, bergeser perlahan ke (−0,52, 0,34, 1,00) → target (−0,12, 0,10, 0) di p 0,34. Elevasi ±13°. fov 22° |
| Cahaya | Sama dengan hero. Layar tetap menyala |
| Urutan (p lokal 0–1) | Empat ukuran muncul bergantian. Setiap ukuran = garis ukur tipis 3D (baja `#9a9ea5`, ujung bertik) + titik oranye + readout DOM. 0,00–0,25 **RAM lewat layar**: bilah pemakaian di layar terisi sampai 10,6 / 16 GB · 0,25–0,50 **Baterai**: garis ukur di tepi depan bodi terisi dari 0 ke jam baterai, dengan tik oranye di jam kebutuhan · 0,50–0,75 **Bobot & tebal**: jangka sorong di sisi bodi (17 mm) + angka bobot · 0,75–1,00 **Port**: titik oranye pada setiap port sisi kiri |
| Bahasa readout | Selalu "spek → artinya untuk harimu". Contoh: "16 GB · Zoom + 30 tab + Word sekaligus" · "±9 jam · harimu 7 jam di kampus" · "1,24 kg · 17 mm, muat di tas kuliah" · "USB-C, 2 USB-A · proyektor kelas tanpa adaptor". Angka contoh ditandai sebagai contoh |
| DOM | Judul "Setiap spek diukur terhadap harimu." di kiri atas. Readout aktif penuh, readout sebelumnya meredup ke 40%. Maksimum 3 readout penuh pada satu waktu |
| Interaksi | Ketuk/klik bagian laptop (raycast) atau readout → readout itu ditonjolkan + penjelasan 1 kalimat di panel bawah. Keyboard: daftar ukuran sebagai tombol DOM yang setara |
| HP | Kamera (−0,40, 0,48, 1,74) → target (0, 0,15, 0), fov 30°. Laptop di tengah, readout berupa satu kartu bawah yang berganti per ukuran |
| Performa | Garis ukur = `Line` drei (beberapa ratus verteks). Tidak ada aset tambahan selain satu tekstur layar ≤ 150 KB |

### Adegan 3: Profil · p 0,34–0,44 (dipin, interaktif)

| Aspek | Spesifikasi |
| --- | --- |
| Kamera | Diam di posisi akhir adegan 2 |
| Objek | Laptop utuh. Garis ukur adegan 2 tetap tampil. Ganti profil → tik kebutuhan (oranye) di setiap garis ukur bergeser, dan layar menampilkan aplikasi harian profil itu (`CanvasTexture` digambar dari `getLandingProfiles()`) |
| DOM | 6 pil profil (Pelajar, Mahasiswa, Kantor, Kreator, Gamer, Keluarga) + 4 baris skala (RAM, GPU, Penyimpanan, Baterai). Setiap baris berisi jarum kebutuhan (oranye) dan nilai laptop uji (hitam) |
| Gerak | Ganti profil → jarum pegas 500 ms, tik oranye di garis ukur 3D ikut bergeser dengan pegas yang sama. Tidak ada glow |
| Data | `getLandingProfiles()` (fungsi baru di `lib/api.ts`). Isinya kebutuhan minimum per profil, dengan sumber yang sama dengan Profil Kebutuhan. Bobot profil non-mahasiswa masih menunggu Affif; sementara dipakai nilai contoh yang ditandai |
| Interaksi | Pil = `radiogroup` (←/→). Scroll tetap berjalan, tidak dikunci |
| HP | Pil menjadi baris geser horizontal. Skala ditumpuk di bawah |

### Transisi 3 → 4 · p 0,44–0,52: "Mundur ke bangku"

1. Garis ukur dan readout memudar (p 0,44–0,46). Meja putar kembali ke yaw −18°, layar kembali ke langkah budget (p 0,44–0,49). Tidak ada perakitan, jadi transisi ini lebih pendek dan lebih ringan dari versi bongkar.
2. Kamera mundur dan naik sedikit: (−0,52, 0,34, 1,00) → (1,6, 0,55, 2,9), target ke (0,6, 0, 0) (p 0,46–0,52).
3. Bangku dan meja P1…P4 **sudah ada sejak awal** di luar bingkai (bukan muncul tiba-tiba). Saat kamera mundur, P0 terlihat sebagai bagian dari bangku panjang. Bangku di-*lazy load* pada p 0,30 tanpa mengubah tampilan.

### Adegan 4: Showroom · p 0,52–0,66

**Pendekatan hibrida.** Tidak ada model 3D per laptop. Membuat GLB untuk 450 laptop tidak mungkin, dan memuat 1–3 MB per laptop tidak masuk akal.

| Lapisan | Isi | Teknologi |
| --- | --- | --- |
| Bangku 3D | Bangku, meja putar P0…P4, laptop uji di P0, cahaya | R3F |
| Kartu produk | **Foto asli** (`getLaptopImage`), nama, harga, 3 spek mono, skor kecocokan untuk profil terpilih | React + `next/image` |
| Penjajaran | Kartu berada di satu **track DOM horizontal** yang di-transform dengan progres yang sama dengan kamera. Lebar per kartu dihitung agar setiap kartu berada tepat di bawah satu meja (proyeksi meja dihitung **sekali** saat resize, bukan per frame) | GSAP + CSS transform |

| Aspek | Spesifikasi |
| --- | --- |
| Kamera | Truck sepanjang bangku: posisi x 1,6 → 3,4 dengan target x 0,6 → 2,4. Elevasi 10–14°. fov 24° |
| Isi meja | P0 = laptop uji (simbol "sedang diukur"). P1…P4 berupa **plakat foto**: foto produk cutout di panel tegak tipis di atas meja (tekstur WebP transparan 512 px, opsional M5). Fallback tanpa cutout: meja kosong dengan kartu di bawahnya |
| Data | `getShowroomPicks(profileId, limit = 8)` (baru, `lib/api.ts`) mengembalikan laptop terbaik per profil dari katalog nyata. Kartu menampilkan harga dan spek dari data |
| Filter | Pil profil dari adegan 3 tetap aktif. Mengganti profil membuat kartu yang tidak lolos meluncur turun 12 px dan memudar, lalu kartu baru naik. Meja tidak bergerak |
| Urutkan | Tombol "Urutkan: Cocok / Termurah / Teringan" mengubah urutan kartu (FLIP 300 ms) |
| Interaksi | Hover kartu → meja di atasnya berputar 20°. Klik → `/laptop/[slug]`. Tombol "Buka katalog lengkap" → `/katalog?profil=…` |
| HP | Kartu menjadi carousel scroll-snap horizontal. Kamera truck mengikuti `scrollLeft` carousel, bukan scroll halaman. Bangku 3 meja |
| Performa | Gambar kartu `loading="lazy"`, `sizes` 280 px. Plakat foto memakai satu atlas tekstur. Maks 8 kartu di landing; katalog penuh ada di `/katalog` (halaman instrumen, tanpa 3D) |

### Transisi 4 → 5 · p 0,66–0,74: "Dua meja maju"

1. Pengguna memilih dua laptop (default: dua teratas). Dua laptop uji **parametris** muncul di P1 dan P2: lebar/kedalaman diskalakan dari ukuran layar asli (13–16″), warna bodi dari varian (perak/abu/hitam). Panel foto tetap ada di belakang masing-masing sebagai identitas.
2. P1 dan P2 **meluncur di rel ukur** ke x = −0,55 dan +0,55. Meja lain bergeser keluar bingkai di sepanjang bangku. Tidak ada objek yang hilang mendadak.
3. Kamera naik bertahap: elevasi 14° → 38° (p 0,66–0,70) → 64° (p 0,70–0,74). Posisi (0, 1,9, 1,05) → target (0, 0, 0,05). Dinding cove keluar dari bingkai secara alami karena kamera menunduk. **Latar tidak direset.**
4. Kartu katalog DOM menyusut dan berpindah menjadi header kolom perbandingan (FLIP).

### Adegan 5: Bandingkan · p 0,74–0,86

| Aspek | Spesifikasi |
| --- | --- |
| Kamera | Elevasi 64°, sedikit dolly in. fov 24° |
| 3D | Dua laptop terbuka 104°. Dilihat dari atas-depan, ukuran layar dan bodi terlihat berbeda secara nyata. Rel ukur di depan memberi skala sentimeter |
| DOM (setengah bawah) | Tabel 2 kolom: header foto + nama + harga. Baris: Performa, Layar, Baterai, Bobot, RAM (bisa ditambah?), Harga. Setiap baris = **skala sejajar** dengan dua jarum (laptop A hitam, B abu) + nilai mono. Pemenang per baris ditandai oranye |
| Gerak | Baris tumbuh berurutan (stagger 60 ms). Jarum pegas. Saat hover baris "Bobot", kedua laptop 3D terangkat sedikit sesuai bobotnya (yang lebih berat terangkat lebih rendah). Ini metafora timbangan, bukan hiasan |
| Interaksi | "Tukar laptop" membuka daftar 8 kartu tadi. "Bandingkan lengkap" → `/bandingkan?ids=a,b` |
| HP | Kamera elevasi 70°, dua laptop berdampingan kecil. Tabel di bawah dengan header lengket. Jarum dibaca per baris |
| Performa | Laptop parametris = instance dari GLB yang sama (clone). Tanpa permintaan baru |

### Transisi 5 → 6 · p 0,86–0,95: "Meja menjadi jempol slider"

Ini satu-satunya transisi yang menyerahkan elemen 3D ke komponen UI yang berfungsi.

1. **p 0,86–0,89**: kedua laptop perbandingan menutup dan bergeser keluar di sepanjang bangku. Laptop uji P0 masuk kembali dari kiri di atas rel.
2. **p 0,88–0,92**: kamera naik ke elevasi 90° (tepat di atas rel) dan bergerak sehingga rel memenuhi lebar slider DOM. Jarak kamera **dihitung saat runtime**: `d = (railLen / 2) / tan(hfov / 2) × (viewportW / sliderW)`, lalu diposisikan agar ujung rel tepat di kotak slider DOM (`getBoundingClientRect`). Tick rel (tekstur) dibuat dengan jumlah dan jarak yang sama dengan tick slider (Rp3 jt–Rp30 jt, langkah 0,5 jt, tick besar setiap Rp5 jt).
3. **p 0,90–0,94**: tutup laptop uji menutup. Laptop dan meja putarnya menyusut (dari atas tampak sebagai lingkaran) dan berpindah ke posisi x rel yang sesuai dengan **nilai budget aktif** (`useProfileStore.profile.budget.max`, atau Rp8 jt bila kosong).
4. **p 0,94–0,95**: serah terima. Slider DOM (`opacity 0 → 1`, 120 ms) muncul tepat di atas rel 3D yang identik, lalu rel 3D memudar. Jempol DOM berada di piksel yang sama dengan lingkaran meja putar.

### Adegan 6: Ajakan · p 0,95–1,00

| Aspek | Spesifikasi |
| --- | --- |
| 3D | Diam (frameloop demand tidak merender). Rel 3D tersembunyi di belakang slider |
| DOM | "Budget kamu berapa?" (Geist 700, 64–96 px), nilai Rp besar (Geist Mono, `aria-live="polite"`), **komponen `Slider` asli** (`components/ui/slider`, Radix) dengan rentang `getWizardOptions().budgetRange`, toggle "Boleh lebih ±10%", tombol **Mulai ukur** |
| Fungsi | Perubahan slider langsung memanggil `useProfileStore.getState().setBudget(v)` (dan `setFlexible`). Nilai bertahan di `sessionStorage` seperti biasa. Tombol menavigasi ke `/rekomendasi/budget?budget=v`. Wizard memakai nilai store; `?budget=` menjadi cadangan lewat `applyPrefill` yang sudah ada |
| Tanpa JS | Elemen ini dirender di server sebagai `<form action="/rekomendasi/budget" method="get">` dengan `<input type="range" name="budget">`, jadi tetap berfungsi |
| Scroll balik | Bila pengguna scroll ke atas, slider DOM memudar dan rel 3D tampil kembali, dengan meja putar berada di posisi nilai yang **baru dipilih**. Laptop kembali membesar dan melanjutkan cerita secara mundur |
| HP | Slider selebar layar dikurangi 32 px, jempol 44 px. Tombol lengket di bawah |
| Footer | Setelah adegan 6, footer DOM biasa di atas latar aluminium datar (canvas sudah keluar dari layar) |

---

## 5. Koreografi kamera (ringkasan keyframe)

| p | Posisi kamera | Target | Elevasi | fov | Catatan |
| --- | --- | --- | --- | --- | --- |
| 0,00 | (0,40, 0,32, 1,30) | (−0,03, 0,17, 0) | 7° | 20 | Hero (nilai M1A) |
| 0,10 | (0,38, 0,34, 1,05) | (0,05, 0,10, 0) | 17° | 20 | Hero selesai, dolly kecil |
| 0,16 | (−0,24, 0,34, 1,12) | (−0,08, 0,10, 0) | 12° | 22 | Meja putar di +10° |
| 0,34 | (−0,52, 0,34, 1,00) | (−0,12, 0,10, 0) | 13° | 22 | Empat ukuran lengkap |
| 0,44 | sama | sama | 13° | 22 | Profil (diam) |
| 0,52 | (1,6, 0,55, 2,9) | (0,6, 0, 0) | 11° | 24 | Showroom terbuka |
| 0,66 | (3,4, 0,62, 2,9) | (2,4, 0, 0) | 12° | 24 | Ujung bangku |
| 0,70 | (0, 1,10, 1,6) | (0, 0, 0,05) | 38° | 24 | Naik bertahap |
| 0,74 | (0, 1,90, 1,05) | (0, 0, 0,05) | 64° | 24 | Bandingkan |
| 0,86 | (0, 1,80, 0,95) | (0, 0, 0,1) | 64° | 24 | Akhir bandingkan |
| 0,92 | (0, d, 0,31) | (0, 0, 0,31) | 90° | 24 | Tepat di atas rel (d dihitung) |
| 1,00 | sama | sama | 90° | 24 | Ajakan |

- Interpolasi posisi, target, dan fov memakai **kurva kubik monoton** (Fritsch–Carlson) per sumbu (`components/studio/timeline/spline.ts`, keputusan M1B). Kecepatan kamera kontinu melewati kunci, tidak ada overshoot, dan dua kunci yang sama (adegan diam) benar-benar diam. Catmull-Rom + `sine.inOut` per segmen tidak dipakai karena membuat kamera berhenti di setiap kunci dan bergoyang di antara kunci yang sama.
- Kamera tidak pernah berputar di sumbu pandang (roll = 0). Up vector tetap Y; pada elevasi 90° up vector dialihkan ke −Z agar tidak terjadi gimbal flip.
- Keyframe HP adalah tabel terpisah (`landing-timeline.mobile.ts`), bukan skala dari desktop.

---

## 6. Timeline scroll

```
p    0     .10  .16          .34   .44   .52        .66   .74         .86      .95  1
     │ Hero │1→2│  Ukur       │Profil│3→4 │ Showroom  │4→5 │ Bandingkan │  5→6   │CTA│
DOM  ██judul    ██judul2+readout ██pil+skala ██kartu       ██tabel        ██slider
3D   putar idle  putar, garis ukur diam  mundur         truck  naik     angkat  serah
```

- Satu `ScrollTrigger` dengan `scrub: 0.8` pada kontainer 1000 svh. Panggung di dalamnya `position: sticky` (setara `pin: true`, tanpa pin-spacer yang mengubah DOM React). Label: `hero` 0, `ukur` 0,31, `profil` 0,40, `showroom` 0,59, `bandingkan` 0,80, `ajakan` 1. Label berada di titik diam adegan (teks terlihat penuh), bukan di batas adegan.
- Navigasi "Lewati ke budget" (tautan di header) melompat ke label `ajakan` dengan `scrollTo`. Pengguna tidak dipaksa menonton.
- Snap lembut ke label adegan hanya bila pengguna berhenti > 400 ms (`snap: { snapTo: "labelsDirectional", delay: 0.4, inertia: false }`), dan dimatikan saat reduced motion. `inertia: false` wajib: tanpanya satu sentakan scroll bisa melompati satu adegan penuh (terlihat di uji M1B).

---

## 7. Interaksi desktop vs HP

| Interaksi | Desktop | HP / sentuh |
| --- | --- | --- |
| Putar meja di hero | Drag ±40° + pegas | Tombol "Putar" (90° per ketuk). Drag dinonaktifkan agar tidak bentrok dengan scroll |
| Tilt kamera dari pointer | ±1,5° | Tidak ada |
| Pilih komponen (adegan 2) | Hover + klik raycast | Ketuk tombol DOM daftar komponen |
| Profil | Pil + ←/→ | Pil geser horizontal |
| Showroom | Scroll halaman = truck; hover kartu memutar meja | Carousel swipe = truck; ketuk = detail |
| Bandingkan | Hover baris memengaruhi 3D | Ketuk baris |
| Slider | Drag, ←/→, PageUp/Down, input angka | Drag jempol 44 px, input angka |

---

## 8. Mode kualitas & fallback

| Mode | Dipilih bila | Perbedaan |
| --- | --- | --- |
| high | Desktop, WebGL2, ≥ 8 GB RAM | dpr ≤ 1,75. Bayangan realtime 2048. Bangku 5 meja. Plakat foto |
| low | HP / tablet / perangkat lemah | dpr ≤ 1,25. Bayangan di-bake (tekstur) + 1024 untuk komponen bergerak. Bangku 3 meja. Kipas tanpa bilah instanced |
| static | Reduced motion, Save-Data, tanpa WebGL2 | **Tanpa canvas.** Tujuh render WebP (satu per adegan + serah terima) yang dihasilkan dari scene yang sama lewat skrip. DOM sama persis. Adegan berganti dengan crossfade 200 ms tanpa pin |

`components/stage/quality.ts` dari prototipe v1 dipakai ulang (`?kualitas=` untuk uji).

---

## 9. Anggaran performa

| Item | Anggaran |
| --- | --- |
| JS awal (sebelum 3D) | < 200 KB gzip |
| Bundle 3D (three + R3F + drei per modul + GSAP) | < 330 KB gzip, dimuat dinamis |
| GLB + tekstur + HDRI | ≤ 3 MB. GLB dimuat setelah LCP |
| Draw call per frame | ≤ 120 (high), ≤ 70 (low) |
| Segitiga di layar | ≤ 150k |
| Memori GPU | ≤ 160 MB |
| FPS | ≥ 55 desktop, ≥ 40 HP menengah |
| LCP / CLS / INP | < 2,5 dtk / < 0,05 / < 200 ms |

Teknik: `frameloop="demand"`, pembaruan matrix hanya untuk node yang bergerak, satu material dibagi pakai, atlas untuk plakat foto, `dispose` saat landing ditinggalkan, ScrollTrigger di-`kill` saat unmount.

---

## 10. Yang tidak bisa diputuskan sendiri

1. Jalur aset laptop (A1/A2/A3), dengan sesi Blender singkat oleh Fahren untuk A1.
2. Izin dependensi: `@react-three/drei`, `gsap`; `lenis` opsional (blueprint ini tidak membutuhkannya karena scrub 0,8 sudah cukup halus).
3. Nilai kebutuhan per profil untuk adegan 3 (Affif).
4. Plakat foto cutout (adegan 4): butuh pemrosesan latar foto katalog. Diusulkan sebagai peningkatan di M5, bukan syarat awal.
