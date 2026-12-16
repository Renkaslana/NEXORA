# ANIMATION_BLUEPRINT — "Bangku Uji" (v2)

Status: usulan, menunggu persetujuan. Prinsip: **scroll adalah kamera.** Tidak ada fade-in sebagai transisi utama; perpindahan terjadi lewat kamera, objek, cahaya, dan tipografi yang bergerak dalam satu timeline.

## 0. Sistem gerak

| Token | Nilai | Untuk |
| --- | --- | --- |
| Kamera | interpolasi posisi + target dengan *ease in-out sine*, di-scrub scroll (`scrub: 1` ≈ 1 dtk lag halus) | Semua adegan landing |
| `ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Teks masuk, UI |
| `spring-plate` | stiffness 120, damping 18 | Meja putar saat dilepas setelah drag |
| `dur-micro` | 140 ms | Hover, tekan |
| `dur-ui` | 260 ms | Pil, slider, tooltip |
| Teks adegan | per baris, naik 24 px + opacity, di-scrub (bukan dipicu sekali) | Judul adegan |

**Reduced motion / static:** tidak ada pin; kamera berganti antar keyframe dengan potongan crossfade 200 ms per adegan; meja putar diam; semua teks tampil. Konten identik.

---

## 1. Landing: timeline tunggal

Spesifikasi lengkap per adegan, yaitu aset, posisi objek, keyframe kamera, cahaya, progres scroll, urutan animasi, transisi, interaksi, alternatif HP, dan performa, ada di **`PRODUCTION_BLUEPRINT.md`** (§4–§9). Bagian ini hanya ringkasan.

| p | Adegan | Inti gerak |
| --- | --- | --- |
| 0,00–0,10 | Hero | Meja putar idle, drag ±40°, headline di lapis dinding |
| 0,10–0,16 | Transisi | Meja putar berputar ke +10°, layar berganti ke "Yang jalan bersamaan", kamera bergeser ke kiri |
| 0,16–0,34 | Ukur | Laptop utuh. Empat garis ukur (RAM lewat layar, baterai, bobot & tebal, port) dengan readout berbahasa harian |
| 0,34–0,44 | Profil | Pil profil menggerakkan jarum skala DOM; scroll tidak dikunci |
| 0,44–0,52 | Transisi | Garis ukur memudar, kamera mundur, ternyata satu meja di bangku panjang |
| 0,52–0,66 | Showroom | Truck sepanjang bangku; kartu produk DOM asli sejajar meja |
| 0,66–0,74 | Transisi | Dua meja meluncur di rel, kamera naik 14° → 38° → 64° |
| 0,74–0,86 | Bandingkan | Dua laptop parametris + tabel skala sejajar DOM |
| 0,86–0,95 | Transisi | Kamera 90° di atas rel; meja putar menyusut ke posisi nilai budget |
| 0,95–1,00 | Ajakan | Serah terima ke komponen `Slider` asli yang terhubung ke store |

## 2. Wizard
| Elemen | Gerak |
| --- | --- |
| Ganti langkah | Pertanyaan keluar ke kiri 24 px (220 ms), baru masuk dari kanan (300 ms) |
| Budget | Laptop kecil berganti "kelas" (ketebalan, bahan) dengan morph 400 ms; jarum slider dengan inersia |
| Profil | Layar laptop berganti software (crossfade 300 ms), meja putar berputar 90° |
| Aktivitas | Komponen terkait menyala oranye 200 ms |
| Prioritas | Bobot = skala yang digeser; total 100% terlihat sebagai satu batang terbagi |

## 3. Profil Kebutuhan
Baris skala tumbuh berurutan (stagger 70 ms), penanda minimum bergerak dari 0 ke nilainya (spring).

## 4. Analisis
Fase 0–0.8 dtk kandidat masuk di bangku · 0.8–2 dtk yang gagal turun ke lantai · 2–3 dtk diurutkan · 3–3.8 dtk pemenang naik ke meja putar dan berputar satu kali · lalu navigasi ke hasil (foto pemenang tetap di posisi yang sama, View Transition bila tersedia).

## 5. Halaman instrumen (Hasil, Detail, Katalog, Bandingkan, akun)
- Masuk halaman: angka besar count-up (900 ms), skala tumbuh (600 ms, stagger 60 ms). Tidak ada fade-in blok besar.
- Hover baris/kartu: naik 2 px + bayangan lembut (bayangan fisik, bukan glow).
- Tombol: tekan `scale 0.97`; tombol utama oranye.
- Fokus: ring 2 px oranye.

## 6. Yang tidak dipakai
Fade-in sebagai transisi utama, parallax vertikal sederhana, cursor kustom, partikel, glow, glitch, scroll-jacking yang mengunci, garis dekoratif.
