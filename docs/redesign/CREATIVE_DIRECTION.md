# CREATIVE_DIRECTION — "Bangku Uji" (v2)

Status: **usulan, menunggu persetujuan Fahren** · 15 Des 2026
Menggantikan v1 ("Ruang Terjemahan", panggung gelap + serif). Storyboard visual: https://claude.ai/artifact/5xkyYy23TK7BCuvkQuV1Fh

## 0. Kenapa prototipe v1 ditinggalkan

| Masalah v1 | Akar masalah | Jawaban v2 |
| --- | --- | --- |
| Serif besar + miring + sans biasa terasa generik | Formula "editorial mewah" yang dipakai ribuan template AI | Satu keluarga neo-grotesk (Geist) dengan hierarki dari ukuran, ketebalan, dan posisi |
| Garis tipis, label kapital kecil, pemisah dekoratif | Memberi kesan "rapi" tanpa fungsi | Satu-satunya "garis" adalah **skala ukur yang menunjukkan nilai**; tanpa border dekoratif |
| Laptop 3D terasa murah | Geometri prosedural, cahaya tanpa lingkungan, tanpa pantulan asli | Model GLB detail + HDRI studio + bayangan terakumulasi + material fisik |
| Teks kiri, objek kanan | Komposisi landing standar | Tiga lapis ruang: dinding = tipografi, meja putar = objek, lantai = data & aksi (lihat `PRODUCTION_BLUEPRINT.md` §4) |
| Bagian-bagian terpisah | Tiap bab punya panggung sendiri | **Satu scene 3D persisten** untuk seluruh landing; kamera bergerak terus |
| Panggung gelap + aksen emas | "Premium = gelap + emas" | Studio **terang aluminium**, oranye hanya sebagai penunjuk |

## 1. Tiga arah yang dijelajahi (ringkas; detail & sketsa di storyboard)

| | A · Bangku Uji | B · Hari-Harimu | C · Materi Spek |
| --- | --- | --- | --- |
| Gagasan | Laboratorium kalibrasi: laptop **diukur** terhadap hidupmu | Layar laptop = jendela ke kota miniatur kehidupan; tiap profil satu ruangan | Spek sebagai materi: laptop dibangun dari balok setinggi nilai spek |
| Rasa | Presisi, terang, industrial | Hangat, ramah, bercerita | Swiss, grafis, eksperimental |
| Tipografi | Geist 500/700 + Geist Mono | Hanken Grotesk 800 + Geist Mono | Archivo 800–900 + Geist Mono |
| Warna | Aluminium `#e9eaec`, hitam `#121314`, oranye penunjuk `#ff4f00` | Krem tanah liat, hijau sage, aprikot | Putih, hitam, merah/biru/kuning primer |
| 3D | 1 laptop GLB realistis + studio cove + meja putar | 5–6 diorama + laptop | Balok geometri, kamera ortografis |
| Skor (dari 70) | **58** | 46 | 54 |

**Dipilih: A**, dengan meminjam dari C: angka besar dan skala sejajar untuk halaman Bandingkan & Hasil.

## 2. Filosofi

> **SPECO tidak menjual laptop. SPECO mengukurnya — terhadap harimu.**

1. **Dunia alat ukur.** Seluruh situs adalah satu ruang kalibrasi: bersih, terang, jujur. Setiap elemen visual mengukur, menunjuk, atau membandingkan sesuatu.
2. **Satu objek, satu kamera, satu timeline.** Laptop dan meja putarnya adalah tokoh; scroll adalah tangan yang menggerakkan kamera.
3. **Oranye = kebenaran.** Oranye `#ff4f00` hanya muncul di tempat yang menunjukkan **nilai nyata** (jarum skala, angka yang cocok, tombol utama). Tidak pernah untuk hiasan.
4. **Fungsi lebih dulu dari efek.** Halaman keputusan memakai bahasa visual yang sama (skala, angka, aluminium) tanpa scene 3D berat.

## 3. Identitas visual

### Warna
| Token | Nilai | Peran |
| --- | --- | --- |
| `--alu` | `#e9eaec` | Latar utama (studio aluminium) |
| `--alu-deep` | `#dfe0e3` | Lantai studio, permukaan sekunder |
| `--plate` | `#f6f6f7` | Permukaan meja putar, kartu terangkat |
| `--ink` | `#121314` | Teks dan elemen utama |
| `--ink-soft` | `#5b5e63` | Teks sekunder (kontras AA di `--alu`) |
| `--pointer` | `#ff4f00` | Penunjuk nilai, tombol utama, fokus |
| `--steel` | `#9a9ea5` | Material sekunder, bayangan dingin |
| Malam | `--alu` → `#141517`, `--ink` → `#ececea`, oranye tetap | Mode gelap = studio yang sama dengan lampu dimatikan |

Tanpa gradient dekoratif. Gradasi hanya terjadi secara fisik dari cahaya 3D.

### Tipografi (neo-grotesk, satu keluarga)
| Peran | Font | Ukuran desktop / HP | Catatan |
| --- | --- | --- | --- |
| Display | Geist 700, tracking −2% | 6,4vw (maks 104 px) / 13vw | Kalimat pendek, 1 baris desktop / 2 baris HP; selalu di latar dinding polos, tidak pernah tertutup objek |
| Judul bagian | Geist 600 | 40–56 px / 30–36 px | |
| Isi | Geist 400 | 17–18 px / 16 px | Maks 64 karakter per baris |
| Angka & readout | Geist Mono 500, `tabular-nums` | 13–28 px; angka hero 72–120 px | Angka adalah elemen grafis utama |
| Label | Geist 500, sentence case | 13–14 px | **Tanpa** kapital renggang, tanpa label berulang |

Geist & Geist Mono tersedia di Google Fonts (`next/font`, lisensi OFL). Instrument Serif dari prototipe v1 **dihapus**.

### Elemen grafis yang diizinkan
- **Skala ukur** (garis tick + jarum oranye): hanya bila menunjukkan nilai nyata.
- **Readout**: titik oranye + garis penunjuk pendek ke bagian laptop + label & angka. Maks 2–3 per layar, hanya untuk fakta.
- Bentuk bulat (meja putar, tombol pil). Tanpa border dekoratif, tanpa garis pemisah antar bagian.

## 4. Dunia 3D

- **Lingkungan:** studio tanpa sudut (*infinity cove*) berwarna aluminium; lantai dan dinding menyatu, tanpa horizon keras.
- **Objek:** satu laptop generik (tanpa merek pihak ketiga) dengan detail: engsel nyata, bezel, kamera, port, bevel, keyboard dengan tuts terpisah, trackpad kaca, kaki karet. Material: aluminium anodized (metal 1, roughness 0.35), layar kaca dengan clearcoat, tuts plastik matte.
- **Meja putar kalibrasi:** piringan putih dengan cincin skala halus; berputar pelan, bisa diputar pointer/drag.
- **Cahaya:** HDRI studio (softbox atas & samping) untuk pantulan asli + satu key light directional; **bayangan terakumulasi** (soft, realistis), ambient occlusion dibakar di model.
- **Kamera:** lensa panjang (setara 70–90 mm), gerak lambat, di-scrub scroll; tidak ada guncangan.
- **Layar laptop:** menampilkan UI SPECO asli (render tekstur), menjadi sumber cahaya oranye saat "memindai".

## 5. Narasi landing (satu timeline)

| Adegan | Momen | Kalimat utama |
| --- | --- | --- |
| 1 Hero | Laptop di meja putar, studio terang | **Laptop yang kamu ukur.** |
| 2 Cara kerja | Tutup membuka, layar memindai, komponen terurai & diukur | **Setiap komponen diukur terhadap harimu.** |
| 3 Profil (sub-adegan) | Komponen berganti ukuran saat profil berganti (6 profil) | **Kreator butuh warna. Kantor butuh baterai.** |
| 4 Katalog | Kamera mundur: meja putar ternyata satu dari banyak di bangku showroom | **450 perangkat. Satu meja panjang.** |
| 5 Bandingkan | Dua meja ke tengah, kamera naik ke tampak atas, skala sejajar | **Diukur di skala yang sama.** |
| 6 Ajakan | Kamera tinggi; bangku menipis jadi skala budget = pertanyaan pertama | **Budget kamu berapa?** · tombol *Mulai ukur* |

## 6. Kritik diri & risiko

- **Terang bisa terasa "klinis".** Mitigasi: aluminium hangat (bukan biru-abu), bayangan lembut, kalimat yang manusiawi.
- **Kualitas bergantung pada aset laptop.** Tanpa model yang baik, arah ini gagal → aset dipilih/diuji lebih dulu (Milestone 1A).
- **Readout bisa berubah jadi dekorasi.** Aturan: hanya untuk fakta nyata, maks 3 per layar.
- **Satu scene persisten = kompleksitas teknis.** Dikelola dengan satu timeline GSAP dan "bab" sebagai keyframe kamera (lihat TECHNICAL).
