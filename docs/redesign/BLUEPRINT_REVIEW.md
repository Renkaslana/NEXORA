# BLUEPRINT_REVIEW — Tinjauan Kritis sebelum Prototipe

Tanggal: 15 Des 2026. Meninjau keenam dokumen di folder ini; perubahan di bawah **menggantikan** isi dokumen terkait bila bertentangan.

## 1. Ketidakkonsistenan yang diperbaiki

| Temuan | Di dokumen | Perbaikan |
| --- | --- | --- |
| Satu `<Canvas>` fixed untuk seluruh landing + bab `sticky` saling bergantung lewat store → rumit dan rawan bug sinkron scroll | TECHNICAL §4 | **Satu Canvas per bab yang butuh 3D**, di dalam kontainer `sticky` bab itu sendiri; Canvas di-unmount/di-pause saat bab keluar layar. Laptop hero ↔ Bab 2 tidak "berpindah objek", tetapi kamera/pose diatur agar terasa sambung |
| Instrument Serif "untuk kalimat cerita" sekaligus "kata raksasa profil" — kata raksasa bergulir per huruf lebih terbaca dengan sans tebal | CREATIVE §5 | Kata raksasa memakai **Plus Jakarta Sans 800**; serif tetap untuk headline & kalimat cerita |
| Penanda `--muted` di atas panggung gelap tidak disebut kontrasnya | CREATIVE §4 | `--muted-on-stage: #A39E95` (kontras ≥ 4.5:1 di `#121110`) |

## 2. Ide yang tidak realistis / terlalu mahal

| Ide | Masalah | Revisi |
| --- | --- | --- |
| Analisis: 450 kartu instanced + atlas 450 foto | Atlas besar, kerja skrip build, untung visual kecil (kartu jauh terlalu kecil untuk dikenali) | **~60 kartu** (foto dari kandidat yang benar-benar dinilai), penghitung mono membawa angka 450 |
| Bab 1: pertanyaan "menggandakan sampai 24" + getar | Banyak DOM bergerak, getar terasa gimmick | Maks **12** pertanyaan, tanpa getar; hening tetap |
| Bab 5: label promo jatuh dengan "gravitasi palsu" | Fisika = dependensi/kode tambahan | Jatuh dengan kurva easing biasa (transform), tanpa fisika |
| Layar laptop = render-target UI langsung (`Html`/RT) | Mahal, butuh drei | **`CanvasTexture`** digambar sekali per keadaan (2D canvas), diperbarui hanya saat konten berubah |
| View Transitions antar halaman | Dukungan Next.js masih bergantung versi/flag | Ditunda ke Milestone 5; prototipe tidak memakainya |

## 3. Kompleksitas yang dipangkas (dependensi)

| Sebelumnya | Sekarang | Alasan |
| --- | --- | --- |
| `three` + `@react-three/fiber` + `@react-three/drei` + `lenis` | **`three` + `@react-three/fiber@9` saja** (+ `@types/three` dev) | `RoundedBoxGeometry` tersedia di `three/examples`; bayangan kontak = bidang dengan tekstur radial; scroll native + `motion` `useScroll` cukup. Lenis ditambah hanya bila uji nyata menunjukkan perlu |

## 4. Risiko performa yang dipertegas

- Canvas `frameloop="demand"`; `invalidate()` dipanggil hanya saat progres scroll, pointer, atau autoplay berubah.
- `dpr` maks 1,75 (high) / 1 (low).
- Geometri keyboard: satu `InstancedMesh` (±80 tombol).
- Canvas dimuat via `next/dynamic` setelah headline tampil (headline = LCP).
- Mode `static`: gambar SVG/AVIF laptop — prototipe memakai komposisi SVG ringan yang digambar dari bentuk yang sama.

## 5. Cakupan prototipe (Milestone 1)

- Rute **`/prototipe`** (landing lama di `/` tidak disentuh sampai disetujui).
- Hero: entrance, laptop prosedural, scramble kalimat → spek, scroll membuka laptop, pointer tilt, tombol magnetik.
- Transisi ke **Bab 1 "Bising"** (pertanyaan muncul → hening → kalimat penutup).
- Mode high / low / static + reduced-motion.
