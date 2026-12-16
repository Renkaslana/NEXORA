# IMPLEMENTATION_ROADMAP: "Bangku Uji" (v2.1)

Status: arah A disetujui Fahren (15 Des 2026). Blueprint produksi (`PRODUCTION_BLUEPRINT.md`) **menunggu persetujuan kelayakan teknis**. Branch: `redesign/cinematic`. Prototipe v1 (`/prototipe`) diganti, bukan dipoles.

## M0: Keputusan & pondasi (± 1 hari)
Butuh keputusan Fahren:
1. Setujui blueprint produksi.
2. Izin dependensi `@react-three/drei` dan `gsap`.
3. Jalur aset laptop: **A1** (bodi dari model siap pakai + internal di kode + sesi Blender singkat), A2 (beli model berinternal), atau A3 (model khusus).
4. Nilai kebutuhan per profil (Affif). Sampai ada, dipakai nilai contoh yang ditandai.

Pekerjaan:
- Token v2 dan font Geist + Geist Mono menggantikan Instrument Serif.
- Primitif `Scale`, `Readout`, `BigNumber`, `PillGroup`.
- Fungsi `lib/api.ts` baru: `getLandingProfiles`, `getShowroomPicks`, `getLaptopVariant`.
- Kode v1 yang tidak dipakai dihapus (dengan izin).

**Selesai bila:** build & lint lolos, halaman lain tidak berubah.

## M1A: Aset & frame hero (titik keputusan visual · ± 2–3 hari)
- Pilih dan periksa model bodi. Pisahkan `bottom_cover` dan pivot engsel (Blender). Jalankan pipeline `gltf-transform`.
- Komponen internal kode + tekstur. Material §3.3. HDRI.
- Render **frame hero diam** (kamera p 0) dan **frame ukur diam** (p 0,34) dengan kualitas final, di desktop dan HP. Frame bongkar sempat dibuat lalu diganti (16 Des 2026).

**Selesai bila:** Fahren menyetujui kedua frame. Tanpa itu, animasi tidak dibangun.

## M1B: Mesin timeline (± 2 hari)
- `studioClock`, `use-master-timeline` (pin, scrub, label, snap), `camera-rig` (Catmull-Rom, fov, up-vector aman).
- Keyframe desktop dan HP sebagai data. Mode quality high/low/static. Tombol "Lewati ke budget".

**Selesai bila:** kamera berjalan mulus p 0 → 1 dengan placeholder, ≥ 55 fps desktop.

**Status (16 Des 2026):** selesai di `/dev/studio` (`components/studio/*`). Diuji: 6 label snap, "Lewati ke budget" → p 1, mode high/low/static, HP 390 px. 63–72 fps saat bergerak di GPU terintegrasi (Edge headless, ANGLE D3D11), 0 fps saat diam (frameloop demand). Belum: cross-fade layar, putar idle & drag (M1C), bangku/rel final (M2), rail-fit (M6).

## M1C: Adegan 1–3 (± 3 hari)
Hero (drag meja, readout), putar ke meja ukur, empat garis ukur + readout + tombol DOM setara, pil profil + skala (tik kebutuhan di garis ukur 3D, layar `CanvasTexture`).

**Selesai bila:** adegan 1–3 sesuai blueprint, ≥ 40 fps di HP menengah nyata, reduced motion menampilkan semua konten.

## M2: Adegan 4–6 (± 4 hari)
- Bangku + rel + meja (lazy-load p 0,30). Track kartu produk asli dengan filter & urutkan.
- Laptop parametris, transisi elevasi bertahap, tabel skala sejajar.
- **Serah terima rel → `Slider`**: `rail-fit`, posisi nilai store, scroll balik, form tanpa JS.
- Navigasi `/rekomendasi/budget?budget=` memakai store.

**Selesai bila:** satu timeline tanpa reset latar. Nilai slider terbawa ke wizard (diuji: pilih Rp12 jt → wizard menampilkan Rp12 jt). Lighthouse HP ≥ 85 performa / 100 aksesibilitas.

## M2B: Render statis & ganti `/` (± 1 hari)
- Skrip render 7 WebP dari scene (mode static).
- Landing baru menggantikan `/`. Landing lama disimpan di branch sampai disetujui dihapus.

## M3–M7: Sama seperti v2
Wizard & Profil → Analisis → halaman instrumen (Hasil, Detail, Katalog, Bandingkan) → akun & docs → QA. Plakat foto cutout untuk showroom (opsional) masuk M5.

```
M0 ─► M1A (setuju frame) ─► M1B ─► M1C ─► M2 ─► M2B ─► M3 …
```

## Kriteria uji tiap milestone
| Area | Cek |
| --- | --- |
| Fungsi | Wizard → hasil, bandingkan, bookmark, login tetap jalan; nilai budget dari landing terbawa |
| Visual | Screenshot 1440 / 768 / 390, terang & malam, setiap label adegan |
| Gerak | Sesuai blueprint; reduced motion & static menampilkan semua konten |
| Performa | Anggaran §9 blueprint (draw call, segitiga, FPS, LCP/CLS/INP) |
| Kode | Lint tanpa error baru, build lolos |
