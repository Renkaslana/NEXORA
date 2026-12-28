# Catatan keputusan desain & teknis

Keputusan yang berlaku saat ini (Okt 2026), dikelompokkan per bagian. Sumber utama tetap [`PRD.md`](PRD.md); dokumen
ini mencatat hal yang tidak dijawab PRD atau sengaja berbeda darinya, beserta alasannya. Riwayat desain lama
(redesign "Live Spec" R1–R4, varian landing A/B/C) ada di [`archive/`](archive/) dan riwayat Git.

## Brand & visual

- **Nama produk di UI = SPECO** ("Spec for You"). Nama kode **NEXORA** tetap dipakai untuk repo, folder, dan kunci
  penyimpanan (`nexora-profile`, `nexora-compare`, `nexora-saved`) agar data pengguna tidak hilang.
- Aset brand: `public/brand/speco-logo.png` (navy, latar terang), `speco-logo-white.png` (latar gelap/kobalt),
  `app/icon.png`, `app/favicon.ico`. Warna brand: blue #2563FF, teal #14B8A6, dark #0B1F3B, latar #F7F5F0.
- Token desain di `app/globals.css` (`@theme`, Tailwind v4):
  - Landing: `canvas` #F7F5F0, `ink-strong` #111111, `ink-soft` #62625C, `canvas-line` #DCDAD2, `data-blue` #1238F5
    (data/skor/pilihan), `signal` kuning = **aksi utama**.
  - Halaman aplikasi: `primary` = kobalt (`--cobalt-600` #0034EB) dan ramp `blue-*` digeser ke kobalt, jadi semua
    halaman memakai satu biru. Di bidang kobalt aksi kedua memakai varian `inverse` dan focus ring kuning
    (`data-tone="cobalt"`).
- Font: Plus Jakarta Sans (teks) + JetBrains Mono (angka/spek; PRD menang atas aturan skill desain yang melarang
  monospace).
- Ikon: **Phosphor**, diimpor per ikon dari `@phosphor-icons/react/dist/ssr/<Nama>` (aman di Server Component).
  Peta konsep → ikon di `lib/icons.ts`. lucide-react sudah dilepas (PRD §30 masih menyebutnya).
- Motion: paket `motion`, token di CSS (`--motion-*`) dan `lib/motion.ts`. Hanya transform/opacity, sekali saat
  masuk viewport, dan selalu ada jalur `prefers-reduced-motion`.
- Aturan anti-slop (PRD §11): tanpa gradient/glow/glass/blob. **Pengecualian yang disetujui Fahren:** blur kaca +
  scrim tipis di navbar landing, scrim keterbacaan di atas foto (hero, CTA, intro Hasil), aksen radial biru sangat
  tipis di section "Satu budget" dan glow tipis di belakang laptop "SPECO bukan toko".

## Gambar

- **Render katalog** (ilustrasi AI, bukan foto produk): `public/images/laptops/{bentuk}-{warna}-{sudut}.webp`, latar
  diratakan ke `studio` #EEF0F4, 4:3. Mock laptop punya `image: { shape, color }`; manifest, cadangan sudut (warna
  tidak pernah ditukar), dan alt "Ilustrasi … bukan foto produk asli" di `lib/laptop-image.ts`. Render katalog
  selalu berlabel "Ilustrasi".
- **Foto editorial** (aset Fahren, dibuat dengan AI): hero (`public/images/laptops/premium/hero-*.webp`), section
  bukan toko, CTA akhir, intro Hasil. File mentah ada di `img/` dan `img-laptopherosection/` (di-ignore), diolah
  dengan Python + Pillow (perbesar Lanczos + penajaman halus, WebP q86–90).
- Ganti nama file bila isi gambar berubah: optimizer gambar Next dan browser meng-cache per URL.
- `next/image`: pakai `loading="eager"` + `fetchPriority` untuk gambar di atas lipatan (prop `priority` deprecated
  di Next 16). Kualitas yang dipakai harus terdaftar di `images.qualities` (`next.config.ts`).

## Landing `/`

Urutan section: hero → "Satu budget. Banyak kemungkinan." → Cara Kerja → pratinjau 5 pertanyaan → rekomendasi
(ter-pin) → transparansi bobot → "SPECO bukan toko" → CTA akhir. Data landing diambil di server lewat
`getLandingSample()` (`components/landing/sample-data.ts`, `"use cache"`), jadi `/` tetap prerender statis.

- **Navbar** (`landing-nav.tsx`): selebar layar, transparan di atas hero dengan scrim tipis, lalu putih hangat + blur
  + garis bawah setelah scroll 48 px (72 → 64 px). Nada teks mengikuti slide hero lewat `HeroToneProvider`.
- **Hero**: 5 kisaran budget dengan foto meja kerja; 6 detik/slide digerakkan `animationend` garis progres
  (jeda saat hover/fokus/tab tersembunyi), kelima foto ditumpuk agar tanpa kedipan. Semua tier `tone: "dark"`:
  teks putih di atas scrim kiri+bawah di desktop, di atas bidang `paper` gelap di mobile. Wadah foto wajib
  `isolate`; tanpa itu, saat skala scroll = 1 Motion menulis `transform: none` dan foto naik di atas scrim.
- **Satu budget**: slider Rp6–20 jt + chip kebutuhan → 3 kartu pratinjau. Kecocokan dari mock `budgetNeedFit`
  (angka skenario mock bila ada); komponen hanya menyaring harga ≤ budget + 10% lalu mengurutkan, **bukan SAW**.
  Gambar kartu dipaksa tiga bentuk berbeda per halaman (`assignRenders`) sebagai placeholder.
- **Cara Kerja**: 3 kolom dengan garis progres bersegmen, pola tablist (hover dengan jeda niat 140 ms / klik /
  panah), sorotan meluncur (`layoutId`), takik panel detail mengikuti langkah; mobile = timeline vertikal.
- **Rekomendasi ter-pin** hanya di varian `tall` (lg + tinggi ≥ 800 px + tanpa reduced motion). Di layar pendek
  memakai tata letak statis agar kartu tidak keluar section.
- **SPECO bukan toko**: Server Component; gerak di `not-a-store-visuals.tsx`. Prinsip berupa tautan ke bukti di
  halaman (#rekomendasi, #transparansi, #cara-kerja). Fakta = hal yang memang benar di produk (5 pertanyaan,
  jumlah kriteria, 1 tujuan), bukan statistik karangan.
- **CTA akhir** (`#mulai`): satu bidang foto, teks rata tengah di langit, tombol kuning. Laptop menyatu dengan
  foto, jadi paralaks/miring kursor diterapkan ke lapisan foto (`final-cta-scene.tsx`).
- `Reveal` varian clip memberi masker `pb-4 -mb-4` agar ekor huruf judul tidak terpotong. Elemen yang diamati
  `useInView` harus di luar elemen ber-clip-path/scale nol (IntersectionObserver tidak mendeteksinya).
- **Redesign "Bangku Uji" (branch `redesign/cinematic`), 16 Des 2026:** Adegan 2 landing memakai laptop **utuh**
  yang diukur terhadap hari pengguna (RAM lewat layar, baterai, bobot & tebal, port), bukan bongkar komponen.
  Alasan Fahren: versi bongkar terbaca seperti jasa servis, padahal SPECO adalah alat bantu keputusan untuk orang
  awam. Readout selalu "spek → artinya untuk harimu". Spek lengkap di `docs/redesign/PRODUCTION_BLUEPRINT.md` §4.
- **Landing sinematik v3, 18 Des 2026** (menggantikan butir sebelumnya untuk section 02): mengikuti brief
  sinematik Fahren, spek di `docs/redesign/BLUEPRINT_V3.md`. Section 02 = urai vertikal ala film produk (bukan
  bongkar di bangku). Tombol utama oranye `#FF6A1A` + teks grafit `#24272A` (putih di atas oranye gagal AA).
  Palet brief (putih studio `#F1F0EC`, aluminium `#D1D3D2`, grafit, abu baja `#A6ADB0`) + Geist / IBM Plex Mono.
  Gambar storyboard hanya referensi suasana: kaca, glow, dan angka karangan di gambar tidak dipakai.
- **Landing jadi sekuens render Blender, 17 Des 2026** (keputusan Fahren): 3D real-time tidak bisa sefotorealistis
  referensi dan transisinya belum mulus. Visual landing akan menjadi sekuens frame render Blender yang diputar oleh
  scroll (pola halaman produk Apple). Panel, slider, tabel, dan teks tetap HTML di atasnya; putaran instrumen
  anggaran memakai sekuens kecil terpisah yang dipilih dari nilai slider. Frame dimuat bertahap (perkiraan
  10–15 MB per perangkat). Detail adegan dikerjakan di Blender GUI yang dipantau Fahren
  (`scripts/blender/live.py`, muat ulang otomatis). **Lenis** ditambahkan untuk scroll berinersia (disetujui
  Fahren). Adegan three.js tetap ada sampai pemutar sekuens siap.
- **Perbaikan gerak & cahaya, 26 Des 2026** (disetujui Fahren): (1) kunci kamera dikurangi, tiap transisi satu busur; (2) jarak p antar-frame tidak lagi seragam:
  `export-timeline.mjs` mengukur gerak di layar dan merapatkan frame di bagian cepat, petanya di
  `components/studio/sequence/seq-manifest.ts` (dibuat otomatis, harus cocok dengan frame yang dirender);
  (3) pedestal samping masuk/keluar bingkai bersama laptopnya; instrumen anggaran naik dari lantai di belakang
  pedestal, bukan lagi berubah dari cincin pedestal; (4) panel pantulan dan lampu area tidak tampak di lantai
  (dulu jadi kotak putih); dinding dan lis cahaya menerus, logam lebih gelap, oranye tidak lagi pucat; (5) `scrub`
  0,2 saat Lenis aktif; (6) teks panggung lebih pekat (`STAGE_INK`) supaya lolos AA di atas render. Render akhir
  terpasang 27 Des 2026 di `public/studio/seq` (1600×1000 dan 720×1558, WebP kualitas 78, 12,2 MB total); draf dihapus.
- **Pemutar & tata letak landing, 27 Des 2026**: (1) `sequence-player.tsx` menggambar langsung di detak jam (sudah di
  dalam rAF GSAP); versi lama menunda ke rAF berikutnya sehingga hanya tiap dua frame layar tergambar; (2) saat scroll
  diam, campuran dua frame dirapatkan ke satu frame utuh (120 ms + 240 ms) supaya tidak berbayang; (3) indeks section
  tampil mulai 1280 px, angkanya mulai 1400 px; (4) judul 03/04 lebih lebar dan mengikuti tinggi layar supaya teks
  tidak menimpa laptop di 1366×768; tabel 04 berlatar kartu di bawah 1280 px.
- **Landing baru gelap dan bersambung, 27 Des 2026** (disetujui Fahren; draf di `/dev/landing`, `/` belum diganti).
  Alur: pembuka, persona, rekomendasi, bandingkan, anggaran, penutup putih yang menyatu dengan wizard. Tampilan per
  bagian mengikuti referensi (satu layar, satu warna), perpindahannya satu gerak tersambung: layar tiap laptop sejak
  awal berisi bagian berikutnya dan kamera terbang masuk ke sana (cara yang sama untuk semua bagian; menggantikan
  rencana "dua laptop melangkah maju" dan "riak menjadi busur"). Layar penutup memenuhi halaman lalu menjadi pertanyaan
  sungguhan (`Mulai`, ukurannya mengikuti `screen-tanya*.png`); "Lanjut" membuka langkah anggaran wizard. Satu panggung
  `landing-stage.tsx`; urutannya harus sama dengan `ORDER` di `landing_scenes.py`. Bingkai dimuat bertahap: rapat hanya
  di sekitar posisi, sisanya tiap 8 bingkai. Urutan buat ulang: `make_persona_screens.py`, `landing_scenes.py`
  (`--anim --gerbang`, `--loop`, lalu tanpa pilihan), `grade_persona.py --landing` (juga dengan `--seq` dan `--loop`).
Hero (usulan Fahren): laptop tertutup berlogo SPECO di alas
  bundar bergaris oranye solid, dengan cahaya dunia Gamer; laptop itu juga laptop
  Gamer: membuka, alasnya tenggelam ke air, lalu langsung menjadi bagian Gamer **tanpa** zoom masuk ke layar (masukan
  Fahren; versi dengan zoom ditolak). Zoom baru dipakai dari Gamer ke Kreator dan seterusnya.
  Satu scroll turun menyelesaikan bukaan, satu scroll naik dari Gamer langsung kembali ke laptop tertutup; tidak pernah
  berhenti setengah terbuka (permintaan Fahren).
  Gambar diam cadangan harus selalu di bawah kanvas (z 8). Air di bagian selain Pembuka dan Gamer masih dari render
  lama yang riaknya diam; ikut diperbaiki saat render akhir.
  Terang di belakang teks ditekan di gambar
  supaya lolos AA. Titik busur anggaran (`dial-arc.ts`) harus disalin ulang dari `busur.json` bila kameranya berubah.
  Contoh laptop memakai profil Kantor. Optimasi perangkat (video, uji HP) dikerjakan di akhir. Polesan tampilan: layar
  penutup menampilkan pertanyaan anggaran wizard (`screen-tanya.png`), laptop pilihan punya cahaya hangat sendiri, dan
  cincin anggaran tinggal dua; selebihnya riak air.
- **Navbar dan footer landing, 28 Des 2026** (disetujui Fahren; PRD §13): navbar hanya Katalog, Bandingkan, Cara Kerja, ikon
  akun, dan "Mulai Rekomendasi"; di HP logo + menu satu layar. Transparan di adegan gelap, krem polos di bagian anggaran.
  Hilang saat turun, muncul saat naik, selalu hilang di CTA dan footer (`landing-nav.tsx`). Dokumentasi, GitHub, dan
  Tentang ada di footer. Dari landing lama tidak dibawa: Simulasi, Kuis, Mitra Brand. Pencarian cepat
  pindah ke `/katalog` (`catalog-browser.tsx`): merek, seri, CPU, GPU, RAM, SSD; kata cari disimpan di `?cari=`. `/#cara-kerja` menuju bagian isi laptop, `/#tentang` ke footer.
  Alat ukur otomatis (Edge dengan profil baru) kadang macet tepat 1 detik per bingkai di halaman mana pun, termasuk
  `/katalog` yang tanpa kanvas: itu gangguan alat, bukan website. Panel browser aplikasi Claude membatasi semua animasi ke 45 fps, juga bukan website. Abaikan putaran yang macet dan andalkan `?ukur` di HP.
- **Landing baru menggantikan `/`, 28 Des 2026** (keputusan Fahren): `/` memakai `LandingStage` + footer (label "Data
  contoh" PRD §27). Landing studio terang (`studio-landing.tsx`) tidak dihapus dan bisa
  dilihat di `/dev/studio`. `/dev/landing` sama dengan `/`, ditambah alat ukur `?ukur`. Gambarnya
  (`public/studio/film/`, 73 MB) disimpan di git sejak 28 Des 2026 (keputusan Fahren) supaya ikut ter-deploy.
- **Font, gambar tajam, dan tingkat kualitas landing, 27-28 Des 2026:**
  - **Font:** Archivo untuk judul (lebar 112%, tebal 600) dan teks, hanya di `/`, `/dev/landing`, `/dev/alur`, `/dev/persona`.
    Tujuh ukuran di kelas `lp-type` (`persona-stage.css`); jangan menambah ukuran baru di luar itu.
  - **Gambar:** `render_tajam.sh` lalu `grade_film.py --lanjut` menulis `public/studio/film/` (73 MB, disimpan di git; jangan render ulang tanpa perlu karena tiap versi menambah ukuran repo).
    Tingkat `tajam` 1.613 px (HP 900 px); tingkat `ringan` 960 px (HP 540 px) dengan satu gambar tajam saat kamera berhenti.
  - **Perbaikan 28 Des 2026** (Fahren: aura diam sampai ke hero, gerak masih patah): tingkat `ringan` sekarang memutar latar
    tajam yang sama seperti `tajam`; satu gambar diam hanya untuk mode hemat data. Saat bergerak `ringan` memakai separuh
    bingkai, turun tingkat tidak lagi membuang gambar yang sudah ada, dan saat diam kanvas dilukis paling cepat 45 kali
    per detik. Menggantikan kalimat "satu gambar tajam saat kamera berhenti" di atas.
  - **Pemilihan tingkat:** `components/studio/take/film.ts`. Hemat data, 2G/3G, memori atau inti CPU di bawah 4 langsung
    `ringan`; selain itu `tajam` dan turun sendiri bila gerak tersendat atau unduhan lambat. QA: `?kualitas=ringan|tajam`.
  - **Tablet tegak:** bagian bedah ditampilkan setinggi layar dan sisinya dilebur ke hitam, tanpa render tambahan.
  - **Latar anggaran** memakai gambar 1x512 piksel, bukan `linear-gradient`: gradasi CSS menghentikan GPU sekitar 0,22 detik.
  - **Uji HP sungguhan, 28 Des 2026** (satu HP Android milik Fahren, 375x747 @3.25, lewat hotspot): tingkat `tajam` bertahan sampai
    akhir, 58-62 fps di semua bagian yang terukur, 2 bingkai di atas 34 ms, jeda terpanjang 67 ms (Gamer), 27,8 MB terunduh.
    Bagian pembuka tidak terekam. HP kelas bawah, iPhone, dan unduhan lambat lewat internet belum diuji.
  - **Tombol jeda, 28 Des 2026** (permintaan Fahren): di landing tombol jeda gerak latar dibuat samar (ikon 12 px, putih 30%, tanpa
    bulatan hitam) dan jelas saat disorot atau difokus. Tidak dihapus karena WCAG 2.2.2; area sentuh tetap 44 px.
  - **Unduhan aura, 28 Des 2026:** putaran aura diunduh sejak kamera masih terbang, didahulukan dari bingkai gerak, dan
    mulai diputar sebelum lengkap bila sisanya cukup cepat tiba. Gambar landing disimpan browser 7 hari (`next.config.ts`);
    bila dirender ulang, ganti nama foldernya.
  - **Hosting:** tampilan dan `app/api/*` di Vercel (Hobby) dengan domain sendiri, database dan login di Supabase
    (keputusan Fahren, 28 Des 2026). `NEXT_PUBLIC_API_URL` dikosongkan. Kunci service role jangan dipasang sebelum
    `isAuthorized` di `app/api/admin/laptops/route.ts` diperbaiki: sekarang selalu mengizinkan siapa saja.
- **Alur baru dipasang di `/dev/landing`, 27 Des 2026** (disetujui Fahren). Pembuka, empat persona, laptop Kantor dibedah,
  anggaran, CTA. Bagian Rekomendasi, Bandingkan, Anggaran 3D, dan pertanyaan pertama dilepas. `PersonaPlayer` dan
  `TakePlayer` berbagi satu panggung dan serah-terima di bingkai Kantor yang sama (`held`, `end`, `away`). Mulai
  Mahasiswa dipakai sekuens `/studio/persona` karena di sana layar Kantor berisi kalendernya sendiri.
- **Warna dan transisi anggaran ke CTA, 27 Des 2026** (disetujui Fahren). Halaman anggaran krem `#F6EBE1` beralih ke persik
  `#E9B48F`, teks `#1E1410`, kartu `#FFF9F3`, aksen `#FF6A1A` hanya untuk slider dan pilihan aktif. **Pengecualian aturan
  tanpa gradasi**: gradasi ini berfungsi sebagai langit yang menyambung ke CTA. Persik itu lalu menyempit menjadi gerbang
  (`gate.tsx`); titik tepinya diproyeksikan dari Blender dan harus dihitung ulang bila gerbang atau kamera berubah. Satu
  scroll selalu selesai sampai CTA atau kembali ke kartu, tidak berhenti di layar persik kosong.
- **Draf alur sesudah persona, 27 Des 2026** (`/dev/alur`; arah dari Fahren, hasil **belum** disetujui). Hero sampai
  Kantor tetap memakai zoom. Sesudah itu: (1) laptop Kantor yang sama terangkat dan **dibedah** menjadi empat lapisan
  (konsep `LAYERS_V3` landing lama), dengan garis oranye solid ke kebutuhan profil Kantor; (2) **anggaran tanpa 3D**, satu-satunya
  bagian web: slider, pilihan cepat, dan kartu laptop di bawah batas anggaran (`getBudgetPicks`, urutan tampilan, bukan
  SAW). Kartu memakai render sesuai warna laptop karena foto katalog banyak yang tertukar antar-model; (3) rekomendasi
  dan perbandingan **dilepas** dari alur ini (disetujui Fahren), tetap ada di `/bandingkan`; (4) **CTA 3D**: lapisan terpasang lagi di tumpuan SPECO, di depan gerbang dengan langit
  senja. Gambar referensi Fahren hanya konsep; UI dan angkanya tidak ditiru. Revisi
  27 Des (Fahren: "jangan miring", seperti bedah di landing lama, dan isi laptop lebih rinci): laptop berputar sampai
  tepat menghadap depan, lapisan dalam condong ke penonton, dan komponennya dimodelkan ulang di
  `scripts/blender/laptop_parts.py` (hanya dipakai `/dev/alur`; landing lama tetap memakai versi sederhana). Letak
  garis penunjuk ada di `teardown-points.ts` dan harus diperbarui bila kamera berubah. Tablet tegak masih memotong
  bagian bawah tumpukan; perlu render ukuran ketiga di tahap akhir. Ruang Kantor harus selesai dilebur sebelum
  laptop terurai (`FADE` di `grade_take.py`), kalau tidak tampak dua laptop bertumpuk. Versi sebelumnya (satu kamera
  tanpa potongan sampai pertanyaan pertama) ada di commit `54e4432`. Berkas: `landing_take.py`, `grade_take.py`,
  `components/studio/take/`. Gambar drafnya (`public/studio/take/`) resolusi rendah dan tidak masuk git.
- **Contoh "Satu laptop, banyak dunia", 27 Des 2026** (Fahren: "buat contohnya"; **belum** dipakai di `/`, menunggu
  persetujuan arah): `/dev/persona` berisi empat dunia (gamer, kreator, mahasiswa, kantor) dengan laptop dan kamera
  yang sama. (1) Khusus adegan persona, latar gelap dan cahaya berwarna boleh, tetapi hanya sebagai cahaya di dalam
  render; tombol dan kartu tetap tanpa glow. (2) Versi kedua di hari yang sama
  (Fahren: "lebih realistis elegan", seperti referensi): panggung gelap bersama, satu warna cahaya dari belakang
  laptop, kabut, kain cahaya tembus, lantai air beriak atau meja kayu/batu; judul Instrument Serif, Geist untuk UI,
  tombol putih polos. (3) Draf gerak (`persona_scenes.py --anim`, 241 bingkai per
  perangkat): layar laptop sejak awal menampilkan dunia berikutnya, kamera terbang masuk sekali jalan, dan
  bingkai terakhirnya sama dengan bingkai pertama dunia itu. Isi layar tidak pernah berubah di tengah jalan, dan
  geseran antar-isi sudah dicoba lalu ditolak Fahren (kurang natural). Kabur gerak kamera hanya saat terbang. `persona-player.tsx` mengikuti scroll dengan laju sendiri; scroll yang berhenti di tengah
  terbang diselesaikan ke arah geraknya; `HOLD`/`EXIT` di kedua berkas harus sama. Saat scroll berhenti, putaran 48 bingkai per
  dunia (`--loop`, kamera diam di bingkai `REST`) terus berjalan; `REST`/`LOOP` di kedua berkas harus sama, putaran
  dimuat hanya untuk dunia yang dibuka, dan ada tombol jeda (WCAG 2.2.2). Reduced motion: gambar diam, tanpa bingkai
  yang dimuat. (4) Angka kebutuhan ditandai "nilai contoh". Urutan buat ulang:
  `make_persona_screens.py`, `persona_scenes.py` (Blender), `grade_persona.py` (`--seq` untuk sekuens, `--loop` untuk putaran), semuanya di `scripts/blender/`.
  CSS Modules tidak jalan di repo ini karena aturan `*.css` Tailwind di `next.config.ts`; pakai CSS biasa berawalan.
- **Polish visual landing, 17 Des 2026** (keputusan Fahren, mendekati gambar referensi): (1) aksen oranye di objek
  3D berupa garis/cincin oranye **solid tanpa pendar** (tanpa bloom/halo; aturan no-glow tetap); (2) ruang menjadi
  **interior arsitektur** ala referensi (langit-langit melengkung, lengkung, kolom, lantai mengilap), dibuat di
  geometri three.js sungguhan (bukan panorama, supaya paralaks benar) dan disalin persis ke skrip Blender untuk
  render diam (`v3c-*.webp`, tahap 2); kabut atmosfer memudarkan ruang jauh; lis cahaya putih di gerbang dan
  cincin langit-langit adalah lampu arsitektural, bukan glow; (3) layar laptop di hero dan penutup memakai
  **wallpaper abstrak gelap-oranye** orisinal; layar UI SPECO tetap di section 02 dan seterusnya.
- **Studio menggantikan landing `/`, 17 Des 2026** (keputusan Fahren: "studio saja, ganti total"): `/` hanya
  berisi landing sinematik (`components/studio/studio-landing.tsx`) + footer. Landing lama
  `components/landing/stitch-landing.tsx` (login/akun, pencarian ⌘K, riwayat, bookmark, mitra brand) tidak
  dihapus, hanya tidak dipakai di `/`; fiturnya tetap ada di halaman lain. Header landing: logo, Katalog,
  Bandingkan, tombol "Lewati ke anggaran" yang berganti "Mulai Rekomendasi" setelah section 05; header dan indeks
  01–06 disembunyikan saat footer masuk layar. HUD diagnostik hanya di `/dev/studio`.

## Wizard `/rekomendasi/[step]` (PRD §15)

- Route group `app/rekomendasi/(wizard)/` dengan `WizardShell` di layout (tetap terpasang antar langkah).
- Store `skipHydration` + `rehydrateProfile()`; isi langkah dirender `hidden` sampai terhidrasi.
- `answered[]` menentukan status "selesai" di stepper; `?budget=` / `?jurusan=` hanya mengisi langkah yang belum
  dijawab.
- Prioritas: mode `rank` (maks 3, `weight: null`, bobot urusan backend) atau `weights` ("Atur bobot detail",
  9 slider, rebalance proporsional di `lib/weights.ts`).
- Saran software hanya berdasarkan jurusan (`suggestedFor`).

## Profil Kebutuhan `/rekomendasi/profil` (PRD §16)

- Konten di-remount dengan `key` budget+jurusan+percobaan, jadi "Naikkan budget" dan "Coba lagi" memuat ulang.
- Kompromi disimpan di store (`compromises[]`); banner berubah jadi catatan yang bisa dibatalkan.
- Mock tambahan: Desain dengan budget < Rp10 jt mendapat peringatan GPU (saran naik ke Rp15 jt).
- Penjelasan istilah memakai `<details>` agar bisa dibuka dengan keyboard dan sentuhan (PRD menyebut tooltip).
- Alasan spek masih teks statis per persona.

## Analisis `/rekomendasi/analisis` (PRD §14, §25)

- 4 tahap selesai di 0,7/1,3/1,9/2,5 detik; tahap terakhir menunggu `getRecommendations()`, lalu
  `router.replace("/rekomendasi/hasil")` (Back dari Hasil kembali ke Profil).
- Hasil diserahkan lewat `store/results.ts` (memori, dicocokkan dengan `profileKey()`).
- Angka di teks tahap dari katalog mock (12 laptop), bukan "50 laptop" seperti copy PRD.
- `?hold=1` berhenti di tahap 3, `?hold=best` menampilkan Best Match tanpa redirect (untuk review).

## Hasil `/rekomendasi/hasil` (PRD §17, §26, §27)

- Alur: intro (foto + ringkasan jawaban + "Ubah kebutuhan" ke Wizard dengan jawaban tetap) → Best Match (gambar |
  info | skor + `subScores`) → alasan + trade-off → alternatif (pill merek maks 4 + "Lainnya", urutan
  skor/harga/performa/portabilitas) → CTA bandingkan → `CompareBar` menempel mulai 2 laptop dipilih.
- **Tidak ada persona contoh** (switch persona dihapus); halaman memakai jawaban pengguna sendiri.
- Label breakdown mengikuti data: `budgetFit` = "Sesuai budget".
- Badge alternatif = kategori hasil + satu keunggulan relatif (maks/min biasa: paling ringan, paling hemat,
  baterai terbesar, CPU tertinggi), bukan SAW.
- CTA bandingkan tanpa pilihan = Best Match + 2 alternatif teratas.
- `?mock=empty`: saran dari `getNoResultSuggestions()`; tombol "Longgarkan/Naikkan budget" mengubah store.

## Detail `/laptop/[slug]` (PRD §19, §27)

- Laporan rekomendasi personal, bukan halaman toko. Hero ringkas (info | galeri | panel skor) → "Cocok untuk
  kebutuhanmu" + trade-off → "Kebutuhanmu vs laptop ini" (tabel di md+, kartu di mobile) + "Kenapa skornya X%?"
  (breakdown berbobot + penjelasan buka-tutup) → spesifikasi + dialog lengkap → kelebihan/kekurangan →
  alternatif → CTA bandingkan.
- Galeri: 1 gambar + panah (hanya bila ada sebelum/sesudah) + thumbnail + panah keyboard, crossfade, tanpa autoplay.
- Daftar periksa memakai `checks` di Profil Kebutuhan dan `lib/spec-check.ts` (nilai ≥ min). Tanpa ambang =
  "Tidak dicek".
- `generateStaticParams` dari `getLaptopSlugs()`; slug tak dikenal → "Laptop tidak ditemukan".
- Laptop di luar hasil: tanpa skor, daftar periksa tetap tampil. Profil kosong: ajakan isi Wizard.

## Komparasi `/bandingkan?ids=` (PRD §18)

- `lib/compare-rows.ts` menyusun baris (status ✓/✕ dari spec-check + budget; "Unggul" = nilai terbaik per baris
  lewat maks/min biasa, bukan SAW). Desktop tabel dengan header sticky; mobile kartu per kriteria.
- "Pilih laptop ini" disimpan sebagai `decision` di `store/saved.ts`.

## Data & lapisan API

- Semua data lewat `lib/api.ts`; komponen tidak mengimpor `data/*`. Kontrak untuk backend: [`BACKEND.md`](BACKEND.md).
- Fungsi konfigurasi (`getWizardOptions`, `getBudgetInsight`, dll.) sinkron; fungsi data async dengan jeda palsu
  600–2500 ms agar state loading terlihat. `?mock=error|empty` memaksa state error/kosong (PRD §26).
- Skor mock harus konsisten: `matchScore = round(Σ bobot × skor / 100)`, dicek `lib/mock-check.ts` di `/dev/components`.
- Simpan, bandingkan, dan keputusan memakai umpan balik inline/aria-live, tanpa toast.

## Hal teknis yang mudah terlewat

- Next.js 16 dengan `cacheComponents`. Baca `node_modules/next/dist/docs/` sebelum memakai API yang belum familiar.
- Varian Tailwind kustom dengan media query majemuk harus memakai bentuk blok `@custom-variant x { @media … { @slot; } }`;
  bentuk singkat tidak menghasilkan utility.
- Tailwind v4 memakai properti CSS `translate`/`scale` untuk utilitas transform, bukan `transform`.
- Saat menambah komponen shadcn, jawab "tidak" bila diminta menimpa `components/ui/button.tsx` (sudah kustom).

## Arsitektur: Transisi dari Laravel ke Next.js Full-Stack + Supabase Cloud (ADR-001)

- **Keputusan**: Mengonversi backend dari PHP Laravel 12 (DDEV / MariaDB) menjadi arsitektur terpadu Next.js 16 Route Handlers (`app/api/*`) dengan managed database Supabase Cloud PostgreSQL.
- **Rasional**:
  1. Menghilangkan kebutuhan mengelola VPS / dedicated server fisik dengan konfigurasi OS Linux manual (Nginx, PHP-FPM, supervisord, SSL).
  2. Memungkinkan deployment serverless terpadu (Vercel / Cloudflare) dengan biaya $0 dan reliabilitas tinggi tanpa resiko server crash.
  3. Menghilangkan latensi jaringan lintas domain (CORS) antara server frontend dan backend terpisah.
  4. Database 450 laptop terkelola aman pada Supabase Cloud kawasan Asia Tenggara dengan connection pooler PgBouncer dan Row Level Security (RLS).
  5. Fitur audit data null, live image preview, filter kelengkapan, dan batch merge Excel berjalan langsung via serverless endpoint `/api/admin/laptops`.
