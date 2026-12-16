# BLUEPRINT v3: Landing sinematik SPECO

Versi 3, 18 Des 2026. Menggabungkan brief "SPECO Cinematic 3D Landing Page" (Fahren, Des 2026) dengan mesin dan
aset Bangku Uji yang sudah jadi (M1A, M1B). **Menggantikan §0, §4–§6 `PRODUCTION_BLUEPRINT.md`** untuk landing.
Bagian lain blueprint v2 (pembagian teknologi §1, satuan §2, material §3.3, mode kualitas §8, anggaran performa §9)
tetap berlaku kecuali disebut di sini.

Keputusan Fahren 18 Des 2026 (dicatat juga di `docs/DECISIONS.md`):

1. Section 02 memakai **urai vertikal ala film produk** (lapisan melayang di udara, tanpa sekrup/bangku teknisi),
   bukan laptop utuh. Label selalu "spek → artinya untuk harimu".
2. Tombol utama **oranye `#FF6A1A` dengan teks grafit `#24272A`** (kontras 5,3:1). Teks putih di atas oranye
   dilarang (2,9:1, gagal AA).
3. Palet & font brief dipakai: putih studio `#F1F0EC`, aluminium `#D1D3D2`, grafit `#24272A`, abu baja `#A6ADB0`,
   oranye `#FF6A1A`. Geist untuk judul & UI, **IBM Plex Mono** untuk label teknis kecil.
4. Copy headline dari brief.

---

## 1. Pemetaan storyboard

Gambar di `C:\Users\Asus TUF\Pictures\referensi konsep\` adalah **referensi suasana, bukan aset**. Diambil:
komposisi, bentuk pedestal logam bertingkat, lengkung arsitektur studio, cincin konsentris instrumen anggaran,
tata letak teks kiri dan objek kanan. **Tidak** diambil (melanggar brief & PRD §11): kartu kaca, cincin oranye
menyala, statistik karangan (100K+, 4.8/5, 94%), produk/harga contoh di gambar, latar gunung, label kapital kecil.

| # | Section | Gambar referensi |
| --- | --- | --- |
| 01 | Hero | `Premium Laptop Discovery Landing Page.png` |
| 02 | Memahami kebutuhan | `SPECO_ Memahami Kebutuhanmu.png` |
| 03 | Rekomendasi | `SPECO_ Rekomendasi Laptop Personal.png` |
| 04 | Bandingkan | **Tidak ada gambar.** Dirancang sendiri: bangku perbandingan dari blueprint v2 |
| 05 | Kalibrasi anggaran | `Kalibrasi Anggaran Futuristik.png` |
| 06 | Final discovery | `Premium Laptop Recommendation Console.png` (di gambarnya tertulis "06 / Final Discovery") |

## 2. Benang merah: satu pedestal, satu cincin

Satu objek mengikat keenam section: **pedestal logam dengan cincin skala derajat** di tepinya.

- 01–02: laptop melayang di atas pedestal.
- 03: pedestal "membelah" menjadi tiga (dua pedestal baru meluncur keluar dari bawahnya, bukan muncul).
- 04: ketiganya merapat ke satu bangku perbandingan.
- 05: cincin skala di tepi pedestal utama terangkat, berdiri tegak, dan membesar menjadi dial instrumen anggaran.
- 06: cincin kembali turun, pedestal naik satu tingkat menjadi pedestal final.

Tidak ada objek yang muncul atau hilang tiba-tiba: semua yang terlihat sudah ada di adegan sebelumnya.

## 3. Section & transisi

Progres global `p` 0–1 (satu ScrollTrigger, scrub 0,8, kontainer 1000 svh, panggung sticky). Label snap di
titik diam setiap section.

### 01 Hero · p 0–0,10 · label 0

| Aspek | Spesifikasi |
| --- | --- |
| Komposisi | Teks di kiri (≤ 44% lebar), laptop di kanan. Laptop terbuka 108°, **melayang 6 cm** di atas pedestal logam (jari-jari 0,26 m, dua tingkat) dengan bayangan lunak di permukaan pedestal |
| Copy | H1 "Temukan laptop yang tepat untukmu." · "Ceritakan kebutuhanmu. SPECO membantu menemukan rekomendasi laptop yang sesuai dengan aktivitas dan anggaranmu." · CTA utama **Mulai Cari Laptop** → `/rekomendasi/budget` · CTA kedua **Jelajahi Katalog** → `/katalog` |
| Gerak masuk | Laptop naik 4 cm sambil memudar masuk (900 ms), tutup 96° → 108° |
| Idle | Melayang naik-turun ±4 mm (periode 6 dtk) dan bergoyang yaw ±2°. **Tidak berputar terus.** Mati di mode low/static dan reduced motion |
| Kamera | (0,30, 0,26, 1,30) → target (−0,18, 0,14, 0), fov 22° |

### Transisi 01 → 02 · p 0,10–0,17: "Mendekat ke layar"

1. Kamera dolly lurus ke arah layar (p 0,10–0,13): layar memenuhi ±60% bingkai, headline hero keluar ke atas.
2. Kamera naik dan sedikit memutar ke kiri (p 0,13–0,17) sehingga laptop terlihat dari atas-depan 24°.
3. Laptop berhenti melayang dan naik ke tengah bingkai. Urai dimulai di p 0,16.

### 02 Memahami kebutuhan · p 0,17–0,36 · label 0,27

| Aspek | Spesifikasi |
| --- | --- |
| Copy | H2 "Setiap aktivitas membutuhkan performa berbeda." · "SPECO memahami bagaimana kamu menggunakan laptop, lalu menerjemahkannya menjadi kebutuhan spesifikasi yang relevan." |
| Urai (p 0,16–0,24) | Empat lapisan naik di sumbu Y lokal, berurutan dari atas: **dek + layar** +0,13 m → **pendingin** +0,085 m → **papan, RAM, SSD** +0,05 m → **baterai** +0,022 m. **Tutup bawah tetap** di posisi. Setiap lapisan memakai ease `power2.out`, jeda 12% antar lapisan. Tidak ada rotasi bebas |
| Label kebutuhan | Empat baris DOM di kanan (RAM, Grafis, Penyimpanan, Baterai), masing-masing dengan titik oranye yang ditarik ke lapisannya. Isi dari `getLandingProfiles()` profil aktif, bahasa harian. **Tanpa persentase** |
| Pilihan aktivitas | Enam pil profil di kiri bawah (`PillGroup`, radiogroup). Ganti profil → baris kebutuhan berganti nilai |
| Rakit (p 0,30–0,36) | Lapisan turun dengan urutan terbalik, laptop utuh lagi sebelum showroom |
| Kamera | (−0,34, 0,62, 1,00) → target (−0,04, 0,16, 0), fov 24° |

### 03 Rekomendasi · p 0,36–0,52 · label 0,45

Pedestal membelah menjadi tiga, kamera mundur. Tengah = laptop uji, kiri-kanan = varian parametris (ukuran layar
asli dari katalog). Kartu DOM berisi foto asli, nama, harga katalog (`getShowroomPicks`), ditandai
"contoh untuk profil <nama>". Copy: "Bukan semua laptop cocok untuk semua orang." Kamera truck pelan lalu fokus ke
tengah.

### 04 Bandingkan · p 0,52–0,68 · label 0,61

Tiga pedestal merapat ke bangku perbandingan dengan rel ukur. Dua laptop berdampingan, kamera naik bertahap
14° → 40°. Tabel DOM berisi performa, spek, harga, keunggulan dari data katalog. Copy: "Kenali perbedaannya
sebelum memilih."

### 05 Kalibrasi anggaran · p 0,68–0,86 · label 0,78

Cincin skala pedestal utama terangkat, berdiri, membesar menjadi instrumen: tiga cincin aluminium konsentris,
jarum oranye, angka anggaran di tengah. Kontrol: `components/ui/slider` (Radix) di DOM, menulis
`useProfileStore.setBudget(max)` dan memutar dial. Teks: "maks. Rp X" (store menyimpan batas atas, bukan rentang).
Copy: "Setiap anggaran punya kemungkinan." CTA **Temukan Laptop** → `/rekomendasi/budget` dengan nilai tersimpan.

### 06 Final discovery · p 0,86–1 · label 1

Cincin turun, pedestal naik satu tingkat. Laptop uji (tanpa merek, bukan rekomendasi) di atasnya, kamera orbit
pelan 20° lalu mundur. Copy: "Siap menemukan laptop idealmu?" CTA **Mulai Rekomendasi**. Panggung berhenti
menempel, footer yang sudah ada muncul di bawah.

## 4. Navigasi & kendali pengguna

- Indeks section 01–06 di kanan (desktop) yang bisa diklik → `scrollToScene`. Di HP menjadi penanda progres di
  bawah header.
- "Lewati ke anggaran" di header.
- Scroll tetap scroll biasa: tidak ada scroll-jacking, semua gerak bisa diputar mundur.

## 5. Aset

| Aset | Sumber | Status |
| --- | --- | --- |
| Laptop uji + internal (28 node) | `scripts/blender/build_speco_laptop.py` → `public/models/speco-laptop.glb` | Ada (M1A). Internal perlu dipercantik (baterai bertekstur sel) |
| Pedestal logam bertingkat + cincin skala | Kode (`LatheGeometry`), aluminium sikat | Dibuat di irisan vertikal |
| Studio: lantai, dinding lengkung, lengkung arsitektur | Kode | Lantai & cove ada. Lengkung arsitektur menyusul |
| Varian laptop showroom | GLB yang sama, diskalakan dari ukuran layar asli | Menyusul (03) |
| Instrumen anggaran (3 cincin, jarum) | Skrip Blender baru | Menyusul (05) |
| Foto produk | Katalog (`lib/api.ts`) | Ada |

## 6. Arsitektur

Tetap `components/studio/*` dari M1B. Perubahan: `clock.ts` (6 section baru), `timeline/keyframes.*`,
`scene/pedestal.tsx` (baru, menggantikan `turntable.tsx`), `scene/test-laptop.tsx` (urai vertikal + melayang).
Teks dan kontrol di `components/landing-v3/*`.

## 7. Performa & HP

- HP memakai tabel keyframe sendiri. Section 02 di HP: urai tetap ada, label menjadi satu kartu bawah yang berganti.
- Idle melayang hanya di mode high, saat p < 0,10, dan tanpa reduced motion. Di luar itu render hanya saat scroll.
- Mode static: gambar diam per section, teks dan kontrol sama.

## 8. Risiko & asumsi

- Gambar section 04 tidak ada. Rancangan 04 belum divalidasi dengan gambar.
- Kualitas visual komponen internal (render M1A) masih sederhana. Urai vertikal membuatnya lebih terlihat.
- Nilai kebutuhan per profil masih contoh (`sample: true`), menunggu Affif.
- Build produksi masih gagal di akhir karena `SecurityFatalError` Next.js 16.4.2 (perlu upgrade, menunggu izin).

## 9. Status irisan vertikal (18 Des 2026)

Halaman uji `/dev/studio` (`?kualitas=high|low|static`).

Sudah:
- Token palet & font v3 (`app/globals.css`, `app/fonts.ts`). Tombol oranye + teks grafit (5,24:1, hover 5,89:1).
- Pedestal logam dua tingkat dengan cincin skala dan satu tik oranye (`components/studio/scene/pedestal.tsx`).
- Laptop melayang 6 cm + idle ±4 mm / ±2° hanya di mode high dan p < 0,10 (`studio-canvas.tsx`).
- Urai vertikal 4 lapisan dengan jeda 12%, papan & pendingin dibalik agar sisi komponen terlihat, lalu dirakit
  kembali sebelum section 03 (`scene/test-laptop.tsx`).
- Copy hero & section 02, pil enam profil, daftar kebutuhan dari `getLandingProfiles()`, indeks 01–06 yang bisa
  diklik, "Lewati ke anggaran".
- Kamera desktop & HP untuk 01 → 02.

- Render diam Blender v3 (`--frames hero3,kebutuhan3`, Cycles 160 sampel; kini digantikan v3b, lihat bawah): `public/studio/v3-{hero,kebutuhan}-
  {desktop,mobile}.webp` (±30 KB), salinan tinjau di `docs/redesign/v3/`. Dipakai sebagai gambar pemuatan
  (sudut kamera = keyframe p 0) dan di mode static. Nama berawalan `v3-` supaya cache gambar Next tidak
  menyajikan render lama. `hero-*.webp` dan `ukur-*.webp` (M1A) tidak dipakai lagi.

Belum:
- Garis penunjuk dari baris kebutuhan ke lapisannya (perlu proyeksi titik 3D ke layar).
- Layar section 02 masih tekstur "Yang jalan bersamaan" tetap (16 GB), belum mengikuti profil.
- Komponen internal masih sederhana; dari dekat papan terlihat polos.
- Semua enam section sudah punya adegan 3D dan teks.

Section 03 (sudah): track `split` (p 0,37–0,45). Dua pedestal samping (skala 0,86, x ±0,6, z −0,18) meluncur
keluar dari dalam pedestal utama; laptop pembanding (layar mati, skala = ukuran layar asli / 14″, dibatasi
0,8–1,25) turun dari atas bingkai lalu mendarat, jadi tidak ada laptop yang menembus logam
(`components/studio/scene/showroom.tsx`). Tiga kartu DOM di bawah, sejajar dengan pedestal: foto, nama,
spek, harga katalog, dan "memenuhi n/4 kebutuhan" dari `getShowroomPicks(profil, 3)`; kartu tengah = paling
banyak memenuhi kebutuhan, ditandai cincin oranye. Label "Contoh untuk profil … · dari katalog, belum dari
jawabanmu". Profil mengikuti pilihan di section 02.

Section 04 (sudah): track `compare` (p 0,52–0,58). Pedestal kiri maju sejajar pedestal utama, pedestal kanan
mundur keluar bingkai, kedua laptop lurus menghadap depan; rel ukur aluminium (tik 1 cm, panjang 10 cm) ditarik
dari kiri di depan keduanya. Kamera naik dari ±14° ke ±37°. Tabel DOM `getShowroomCompare` (baru di
`lib/api.ts`, sinkron): harga, prosesor, grafis, RAM, penyimpanan, layar, bobot, keunggulan; penanda "lebih
murah" / "lebih ringan" dihitung dari data. Baterai tidak ditampilkan (nilai katalog sebagian besar perkiraan).
Di HP tabel ringkas 4 baris (harga, prosesor, RAM, bobot).

Catatan teknis: Canvas `alpha: false`, dan render diam pemuatan dilepas dari DOM 800 ms setelah Canvas siap.
Di panel browser yang tersembunyi transisi CSS bisa tertahan, sehingga tangkapan layar tampak pudar; itu bukan
bug halaman.

Section 05 (sudah): track `dial` (p 0,70–0,76 naik, 0,86–0,91 kembali). Laptop menutup dan turun ke pedestal,
pedestal samping masuk kembali; cincin skala pedestal terangkat, berdiri, dan membesar jadi instrumen
(`scene/budget-dial.tsx`, konstanta di `scene/dial-constants.ts`): cincin luar aluminium, cincin tengah dengan
tiga baut, piringan grafit. Jarum oranye diam di bawah, cincin tik berputar mengikuti anggaran (redaman
eksponensial, `invalidate` selama bergerak). Slider Radix asli menulis `profile.budget.max` di store, jadi nilai
terbawa ke wizard; angka di piringan adalah DOM (tajam, terbaca pembaca layar lewat label slider). Panel:
jumlah laptop di bawah batas (`getBudgetInsight`, data katalog) dan spek umum per rentang; di HP spek umum
disembunyikan. CTA "Temukan Laptop" → `/rekomendasi/budget`.

Section 06 (sudah): track `rise` (p 0,87–0,93). Instrumen kembali rebah jadi cincin skala, laptop membuka dan
naik lagi, alas lebar (`scene/final-riser.tsx`) keluar dari lantai dan mengangkat pedestal, instrumen, dan
laptop setinggi 5 cm: pedestal final dua tingkat. Kamera turun ke laptop, orbit ±20°, lalu mundur; laptop di
kanan, teks di kiri (HP: teks di atas, laptop di bawah). CTA **Mulai Rekomendasi** → `/rekomendasi/budget`,
tautan sekunder Jelajahi Katalog. Panggung berhenti menempel dan `components/layout/footer.tsx` yang sudah ada
menutup halaman (mode live dan static).

Catatan lanjutan: header tetap ("Lewati ke anggaran") dan indeks 01–06 masih terlihat di atas footer; saat
dipindah ke landing asli, header perlu berganti ke navbar biasa setelah panggung selesai.

Lighting pass (sudah, 17 Des 2026): pantulan tidak lagi dari `RoomEnvironment` bawaan three yang rata, tetapi
cubemap studio yang dirender sekali dari softbox `Lightformer` (drei, tanpa file HDR): softbox atas hangat, strip
tegak kiri (sisi key light) dan kanan, strip rendah depan dengan pita gelap tepat di bawahnya, dinding belakang
terang, latar abu-abu sedang. Hasilnya pita terang-gelap tegas di sisi pedestal seperti referensi. Kekasaran
pedestal 0,16–0,24 (dipoles). Hemisphere 0,42, key light 1,9. Bayangan kontak tiap laptop memakai tapak kabur
(`scene/footprint-shadow.tsx`) karena logam hampir tidak menampakkan bayangan cahaya langsung; makin tinggi
laptop melayang, makin tipis bayangannya. Dicoba dan ditolak: lantai `MeshReflectorMaterial` (garis sambungan
dengan lengkung, satu render tambahan per frame) dan `ContactShadows` (menangkap permukaan pedestal sendiri jadi
kotak abu-abu). Garis oranye menyala di referensi tidak dipakai (aturan tanpa glow).

Render diam v3b (17 Des 2026): skrip Blender meniru studio pantulan web (`reflection_studio()`): bola latar abu-abu
dan panel softbox dengan posisi/intensitas sama dengan `Lightformer` web, hanya terlihat oleh sinar pantul;
lengkung studio tidak terlihat oleh sinar pantul (di web cubemap juga tanpa lengkung). Pedestal kasar 0,2, layar
anti-silau. File baru `public/studio/v3b-*.webp` (nama baru supaya cache gambar Next tidak menyajikan versi lama);
`v3-*.webp` lama, juga `hero-*.webp` dan `ukur-*.webp` dari M1A, sudah dihapus (17 Des 2026). Catatan: lapisan mainboard dan baterai di render tampak perak, berbeda dari
web yang hijau gelap; sudah begitu sejak render v3 pertama.

**Polish tahap 2 (17 Des 2026):** cincin langit-langit + lis cahaya, rusuk melengkung, lis cahaya di gerbang;
kamera hero lebih rendah (fov 34) sehingga ruang terlihat; fov menyesuaikan layar yang lebih sempit dari rasio
desain (`designAspect`) agar lebar bingkai tetap; instrumen anggaran mekanis (enam klem berbaut, rumah belakang,
dua cincin oranye solid, jari-jari bubut). Skrip Blender kini membangun ruang yang sama (`build_architecture`),
layar hero memakai wallpaper, render baru `public/studio/v3c-*.webp`. Model laptop tidak diubah: dimensinya
sudah realistis (bodi 17 mm, tutup 6 mm).
