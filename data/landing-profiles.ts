import type { ActivityId } from "@/types"

/**
 * Enam profil adegan "Profil" di landing Bangku Uji (docs/redesign/PRODUCTION_BLUEPRINT.md §4, adegan 3).
 *
 * NILAI CONTOH: kebutuhan minimum di bawah disusun dari spek tipikal per kelas, BUKAN dari bobot SAW.
 * Nilai resmi per profil (terutama non-mahasiswa) menunggu Affif; ganti di sini saja, tampilan ikut.
 * `sample: true` dipakai UI untuk menandai bahwa nilainya contoh.
 * Baterai (Wh) di katalog sebagian besar perkiraan (bawaan 50 Wh bila tidak disebut), jadi kebutuhan baterai
 * di sini sengaja tidak lebih dari 50 Wh agar showroom tidak menyaring laptop karena data yang kosong.
 */

export type LandingProfileId = "pelajar" | "mahasiswa" | "kantor" | "kreator" | "gamer" | "keluarga"

export interface LandingProfile {
  id: LandingProfileId
  label: string
  /** Satu kalimat yang tampil saat profil dipilih. */
  line: string
  /** Contoh software yang tampil di layar laptop uji. */
  software: string
  needs: {
    ramGb: number
    /** 0 = grafis terintegrasi cukup. */
    vramGb: number
    storageGb: number
    batteryWh: number
  }
  /** Aktivitas katalog yang relevan untuk memilih laptop showroom. */
  activities: ActivityId[]
  sample: true
}

export const landingProfiles: LandingProfile[] = [
  {
    id: "pelajar",
    label: "Pelajar",
    line: "Tugas sekolah, ujian online, dan video belajar. Yang penting awet dan ringan.",
    software: "Google Docs",
    needs: { ramGb: 8, vramGb: 0, storageGb: 256, batteryWh: 45 },
    activities: ["office"],
    sample: true,
  },
  {
    id: "mahasiswa",
    label: "Mahasiswa",
    line: "Skripsi, banyak tab, dan sesekali coding. Perlu RAM lega dan baterai seharian.",
    software: "VS Code",
    needs: { ramGb: 16, vramGb: 0, storageGb: 512, batteryWh: 50 },
    activities: ["office", "programming", "data"],
    sample: true,
  },
  {
    id: "kantor",
    label: "Kantor",
    line: "Excel seharian, rapat tanpa jeda. Baterai dan keyboard lebih penting dari GPU.",
    software: "Excel",
    needs: { ramGb: 16, vramGb: 0, storageGb: 512, batteryWh: 50 },
    activities: ["office", "data"],
    sample: true,
  },
  {
    id: "kreator",
    label: "Kreator",
    line: "Edit video dan desain. Layar akurat dan GPU yang ikut bekerja.",
    software: "Premiere Pro",
    needs: { ramGb: 16, vramGb: 4, storageGb: 512, batteryWh: 50 },
    activities: ["video", "desain-grafis", "uiux"],
    sample: true,
  },
  {
    id: "gamer",
    label: "Gamer",
    line: "Game berat di frame rate tinggi. GPU dan pendingin menentukan segalanya.",
    software: "Steam",
    needs: { ramGb: 16, vramGb: 6, storageGb: 512, batteryWh: 50 },
    activities: ["gaming", "3d"],
    sample: true,
  },
  {
    id: "keluarga",
    label: "Keluarga",
    line: "Dipakai bergantian: sekolah anak, belanja online, video call. Tahan lama, mudah dipakai.",
    software: "Zoom",
    needs: { ramGb: 8, vramGb: 0, storageGb: 512, batteryWh: 45 },
    activities: ["office"],
    sample: true,
  },
]
