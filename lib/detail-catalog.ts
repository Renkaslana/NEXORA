import { laptops } from "@/data/laptops";
import { catalogLaptopsForDetail } from "@/lib/catalog-laptops";
import type { Laptop } from "@/types";

// Daftar lengkap yang dipakai rute /laptop/[slug] dan sitemap.
// 12 entri kurasi tetap di depan agar alur hasil dan skenario mock tidak berubah.
export const allDetailLaptops: Laptop[] = [...laptops, ...catalogLaptopsForDetail];
