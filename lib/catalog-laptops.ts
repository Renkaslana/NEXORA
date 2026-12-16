import rawCatalog from "@/data/devices-catalog.json";
import { estimateCpuScore } from "@/lib/catalog-service";
import { representativeRender } from "@/lib/laptop-image";
import { getPartnerStoreByBrand } from "@/lib/partner-stores";
import type { ActivityId, Laptop, PersonaId } from "@/types";

// Jembatan dari dataset 450 laptop ke tipe Laptop yang dipakai halaman detail.
// Data mentah memakai field spreadsheet; komponen tidak boleh mengimpor data/* langsung.
// Entri kurasi di data/laptops.ts tetap dipakai alur hasil dan tidak ditimpa di sini.

type RawDevice = {
  ID_Perangkat: string;
  Kategori_Target: string;
  Target_Mahasiswa_Jurusan: string;
  Brand: string;
  Model_Seri: string;
  Tipe_Perangkat: string;
  Processor_CPU: string;
  Kartu_Grafis_GPU: string;
  RAM_GB: string | number;
  Upgradeable_RAM: string;
  Storage_GB_Tipe: string;
  Layar_Ukuran_Panel_ColorGamut: string;
  Bobot_kg: string | number;
  Estimasi_Harga_Pasar_IDR: string | number;
  Platform_Rekomendasi_Beli: string;
  Status_Garansi_Resmi: string;
  Rekomendasi_UseCase_Tag: string;
  Pros_Kelebihan: string;
  Cons_Kekurangan: string;
  Link_Gambar: string;
};

function toNumber(value: string | number | undefined, fallback: number): number {
  const parsed = parseFloat(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function slugify(value: string): string {
  return (
    String(value || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "laptop"
  );
}

function toList(value: string): string[] {
  return String(value || "")
    .split(/[,;|]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 4);
}

function mapPersonas(raw: RawDevice): PersonaId[] {
  const text = `${raw.Kategori_Target} ${raw.Target_Mahasiswa_Jurusan} ${raw.Rekomendasi_UseCase_Tag}`.toLowerCase();
  const found = new Set<PersonaId>();
  if (/informatika|komputer|teknik|coding|programming|sistem informasi/.test(text)) found.add("teknik");
  if (/desain|dkv|kreatif|arsitektur|animasi/.test(text)) found.add("desain");
  if (/bisnis|manajemen|akuntansi|ekonomi|data|riset/.test(text)) found.add("profesional");
  if (found.size === 0 || /dasar|umum|non-teknik|pelajar|administrasi/.test(text)) found.add("umum");
  return [...found];
}

function mapUseCases(raw: RawDevice): ActivityId[] {
  const text = `${raw.Rekomendasi_UseCase_Tag} ${raw.Target_Mahasiswa_Jurusan}`.toLowerCase();
  const rules: [RegExp, ActivityId][] = [
    [/coding|programming|kompilasi/, "programming"],
    [/ui\/ux|uiux/, "uiux"],
    [/desain|grafis|figma|ilustrasi/, "desain-grafis"],
    [/video|editing/, "video"],
    [/3d|cad|blender|render/, "3d"],
    [/data|excel|spss|statistik/, "data"],
    [/gaming|game/, "gaming"],
    [/ai|machine learning/, "ai-ml"],
    [/office|kuliah|browsing|skripsi|dokumen/, "office"],
  ];
  const matched = rules.filter(([pattern]) => pattern.test(text)).map(([, id]) => id);
  return matched.length > 0 ? matched : ["office"];
}

function parseCpu(raw: RawDevice): Laptop["cpu"] {
  const name = String(raw.Processor_CPU || "Prosesor").trim();
  const cores = name.match(/(\d+)\s*(?:core|c)/i);
  const threads = name.match(/(\d+)\s*(?:thread|t)/i);
  return {
    name,
    cores: cores ? Number(cores[1]) : 6,
    threads: threads ? Number(threads[1]) : 12,
    benchScore: estimateCpuScore(name),
  };
}

function parseGpu(raw: RawDevice): Laptop["gpu"] {
  const name = String(raw.Kartu_Grafis_GPU || "Grafis terintegrasi").trim();
  const dedicated = /rtx|gtx|radeon rx|quadro|intel arc/.test(name.toLowerCase());
  const vram = name.match(/(\d+)\s*gb/i);
  return {
    type: dedicated ? "dedicated" : "integrated",
    name,
    vramGb: dedicated ? (vram ? Number(vram[1]) : 4) : 0,
  };
}

function parseRam(raw: RawDevice): Laptop["ram"] {
  const text = String(raw.RAM_GB || "").toLowerCase();
  const gb = Math.max(2, Math.round(toNumber(raw.RAM_GB, 8)));
  const upgradeable = /ya|yes|upgradeable|bisa/.test(String(raw.Upgradeable_RAM || "").toLowerCase());
  const type = text.includes("lpddr5") ? "LPDDR5" : text.includes("ddr5") ? "DDR5" : text.includes("lpddr4") ? "LPDDR4" : "DDR4";
  return { gb, type, upgradeable, maxGb: upgradeable ? Math.min(64, gb * 2) : gb };
}

function parseStorage(raw: RawDevice): Laptop["storage"] {
  const text = String(raw.Storage_GB_Tipe || "");
  const lower = text.toLowerCase();
  const gb = Math.max(64, Math.round(toNumber(text, 512)));
  const type = lower.includes("nvme") ? "NVMe SSD" : lower.includes("ssd") ? "SSD" : lower.includes("hdd") ? "HDD" : "SSD";
  return { gb, type };
}

function parseDisplay(raw: RawDevice): Laptop["display"] {
  const text = String(raw.Layar_Ukuran_Panel_ColorGamut || "");
  const lower = text.toLowerCase();
  const inchMatch = text.match(/(\d+(?:\.\d+)?)\s*"/) || text.match(/(\d+(?:\.\d+)?)\s*inci/);
  const panel: Laptop["display"]["panel"] = lower.includes("oled") ? "OLED" : lower.includes(" tn") ? "TN" : lower.includes(" va") ? "VA" : "IPS";
  const srgbMatch = text.match(/(\d+)\s*%\s*s?rgb/i);
  const hzMatch = text.match(/(\d+)\s*hz/i);
  const resolution = /4k/.test(lower)
    ? "3840x2160"
    : /2\.8k|2880/.test(lower)
      ? "2880x1800"
      : /fhd|1080/.test(lower)
        ? "1920x1080"
        : /1366x768|\bhd\b/.test(lower)
          ? "1366x768"
          : "1920x1080";
  return {
    inch: inchMatch ? Number(inchMatch[1]) : 14,
    resolution,
    panel,
    srgbPercent: srgbMatch ? Math.min(100, Number(srgbMatch[1])) : lower.includes("100%") ? 100 : 60,
    refreshHz: hzMatch ? Number(hzMatch[1]) : 60,
  };
}

function parseBattery(raw: RawDevice): number {
  const match = `${raw.Pros_Kelebihan || ""} ${raw.Cons_Kekurangan || ""}`.match(/(\d+)\s*wh/i);
  return match ? Number(match[1]) : 50;
}

function priceTier(price: number): string {
  if (price < 6_000_000) return "lt-6";
  if (price < 8_000_000) return "6-8";
  if (price < 10_000_000) return "8-10";
  if (price < 15_000_000) return "10-15";
  return "15-plus";
}

function toLaptop(raw: RawDevice): Laptop {
  // Katalog menulis sebagian harga dalam notasi ilmiah ("1.0899E7"); toNumber akan membuang "E" → Rp1.
  const price = Math.round(Number(String(raw.Estimasi_Harga_Pasar_IDR ?? "").replace(/[^0-9.eE+-]/g, "")) || 0);
  const brand = String(raw.Brand || "Laptop").trim();
  const model = String(raw.Model_Seri || raw.ID_Perangkat).trim();
  const id = String(raw.ID_Perangkat || "").trim();
  const partnerStore = getPartnerStoreByBrand(brand);

  return {
    id: `cat-${id}`,
    slug: `${slugify(brand)}-${slugify(model)}-${slugify(id)}`,
    brand,
    model,
    priceIdr: price,
    cpu: parseCpu(raw),
    gpu: parseGpu(raw),
    ram: parseRam(raw),
    storage: parseStorage(raw),
    display: parseDisplay(raw),
    batteryWh: parseBattery(raw),
    weightKg: toNumber(raw.Bobot_kg, 1.5),
    ports: ["USB-C", "USB-A", "HDMI", "Audio"],
    useCases: mapUseCases(raw),
    targetPersonas: mapPersonas(raw),
    pros: toList(raw.Pros_Kelebihan),
    cons: toList(raw.Cons_Kekurangan),
    imageUrl: String(raw.Link_Gambar || "").trim(),
    image: representativeRender(null, priceTier(price)),
    marketplaceUrl: "",
    partnerStore,
    isOfficialBrandPartner: partnerStore.isOfficialPartner,
  };
}

export const catalogLaptopsForDetail: Laptop[] = (rawCatalog as RawDevice[]).map(toLaptop);
