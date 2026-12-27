import { glossary } from "@/data/glossary";
import { budgetNeedFit, budgetNeeds, budgetPreviewRange, criterionHints, demoBudget } from "@/data/landing";
import { laptops } from "@/data/laptops";
import { landingProfiles, type LandingProfile, type LandingProfileId } from "@/data/landing-profiles";
export type { LandingProfile, LandingProfileId } from "@/data/landing-profiles";
import { heroStoryLines, noiseQuestions, noiseResolution } from "@/data/story";
export type { StoryLine } from "@/data/story";
import { catalogLaptops } from "@/lib/catalog-service";
import { allDetailLaptops } from "@/lib/detail-catalog";
import { requirementProfiles } from "@/data/mock-requirements";
import { scenarios } from "@/data/mock-results";
import {
  activities,
  budgetPresets,
  budgetRange,
  criterionLabels,
  hardFilters,
  majors,
  personas,
  priorities,
  software,
} from "@/data/options";
import { checkScenarios } from "@/lib/mock-check";
import { getPartnerStoreByBrand } from "@/lib/partner-stores";
import { PERSONA_WEIGHTS } from "@/lib/spk-saw";
import type {
  BreakdownItem,
  BudgetPreset,
  BudgetPresetId,
  Laptop,
  PersonaId,
  RecommendationResult,
  RequirementProfile,
  Scenario,
  UserProfile,
} from "@/types";

// Lapisan service (PRD §29). Satu-satunya pintu ke data mock di `data/`.
// Nanti isi fungsi async diganti `fetch` ke REST API tanpa mengubah komponen.
// Fungsi async memberi jeda palsu 600–2500 ms agar state loading terlihat.
// Frontend tidak menghitung SAW: skenario dipilih dengan lookup statis per persona.

export type MockMode = "error" | "empty";

export interface ApiOptions {
  /** Paksa state demo (PRD §26: `?mock=error`, `?mock=empty`). */
  mock?: MockMode | null;
}

export class ApiError extends Error {
  constructor(message = "Terjadi kesalahan saat membuat rekomendasi. Jawabanmu tetap tersimpan.") {
    super(message);
    this.name = "ApiError";
  }
}

const MIN_DELAY = 600;
const MAX_DELAY = 2500;

function fakeLatency(): Promise<void> {
  const ms = MIN_DELAY + Math.random() * (MAX_DELAY - MIN_DELAY);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function respond<T>(value: T, options?: ApiOptions): Promise<T> {
  await fakeLatency();
  if (options?.mock === "error") throw new ApiError();
  return structuredClone(value);
}

/** Baca `?mock=error|empty` dari query string (PRD §26). */
export function parseMockMode(value: string | null | undefined): MockMode | null {
  return value === "error" || value === "empty" ? value : null;
}

// ---------------------------------------------------------------- Lookup statis

export function getPersonaForMajor(majorId: string): PersonaId {
  return majors.find((m) => m.id === majorId)?.persona ?? "umum";
}

/** Tier budget dari nilai slider (batas atas inklusif). */
export function getBudgetPreset(budget: number): BudgetPreset {
  return budgetPresets.find((p) => budget < p.max) ?? budgetPresets[budgetPresets.length - 1];
}

function findRequirement(persona: PersonaId, tier: BudgetPresetId): RequirementProfile {
  return (
    requirementProfiles.find((r) => r.persona === persona && r.budgetTier === tier) ??
    requirementProfiles.find((r) => r.persona === persona && !r.budgetTier) ??
    requirementProfiles.find((r) => r.persona === persona && r.budgetTier === "8-10")!
  );
}

function findScenario(persona: PersonaId): Scenario {
  return scenarios.find((s) => s.persona === persona) ?? scenarios[0];
}

// ---------------------------------------------------------------- Data statis (tanpa jeda)

/** Pilihan wizard. Sinkron karena konfigurasi statis, bukan data dari server. */
export function getWizardOptions() {
  return {
    personas,
    majors,
    activities,
    software,
    priorities,
    hardFilters,
    budgetPresets,
    budgetRange,
    criterionLabels,
  };
}

/**
 * Saran saat tidak ada hasil (PRD §26): syarat yang paling membatasi (dari filter keras pengguna,
 * dengan teks alasan mock) dan budget preset berikutnya. Bukan perhitungan; hanya lookup statis.
 */
export function getNoResultSuggestions(profile: UserProfile) {
  const constraints = profile.hardFilters.map((id) => {
    const filter = hardFilters.find((f) => f.id === id)!;
    return { id, label: filter.label, reason: filter.limitingReason };
  });
  const index = budgetPresets.findIndex((p) => p.id === getBudgetPreset(profile.budget.max).id);
  const next = budgetPresets[index + 1];
  return { constraints, suggestedBudget: next && next.value > profile.budget.max ? next.value : null };
}

/** Konten statis landing: budget contoh dan penjelasan singkat tiap kriteria (tooltip transparansi). */
export function getLandingStoryContent() {
  return { demoBudget, criterionHints };
}

/**
 * Pratinjau "Satu budget. Banyak kemungkinan." (landing): kebutuhan, rentang slider, dan angka kecocokan
 * mock per laptop. Statis; penyaringan harga dan pengurutan dilakukan komponen, tanpa SAW.
 */
export function getBudgetPreviewContent() {
  return { needs: budgetNeeds, range: budgetPreviewRange, fit: budgetNeedFit };
}

/** Cerita landing sinematik (docs/COPY-LANDING.md): kalimat hero → spek, dan pertanyaan Bab 1 "Bising". */
export function getCinematicStory() {
  return { heroLines: heroStoryLines, noise: { questions: noiseQuestions, resolution: noiseResolution } };
}

/** Penjelasan awam istilah teknis per komponen (PRD §28). Sinkron: konfigurasi statis. */
export function getGlossary() {
  return glossary;
}

/**
 * Umpan balik langsung di bawah slider budget (PRD §15 step 1, §25).
 * Sinkron agar angka berubah real-time saat slider digeser.
 */
export function getBudgetInsight(budget: number, flexible = false) {
  const preset = getBudgetPreset(budget);
  const limit = flexible ? budget * 1.1 : budget;
  const laptopCount = catalogLaptops.filter((l) => l.numericPrice > 0 && l.numericPrice <= limit).length;
  return { preset, typicalSpec: preset.typicalSpec, laptopCount, catalogSize: catalogLaptops.length };
}

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL;
const API_URL = RAW_API_URL ? RAW_API_URL.replace(/\/+$/, "") : undefined;

// ---------------------------------------------------------------- Data async (dengan jeda)

export async function getRequirements(profile: UserProfile, options?: ApiOptions): Promise<RequirementProfile> {
  if (API_URL && !options?.mock) {
    try {
      const res = await fetch(`${API_URL}/api/v1/requirements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn("Backend /requirements unreachable, falling back to local:", e);
    }
  }

  const persona = getPersonaForMajor(profile.major);
  const tier = getBudgetPreset(profile.budget.max).id;
  return respond(findRequirement(persona, tier), options);
}

export interface RecommendationItem {
  result: RecommendationResult;
  laptop: Laptop;
}

export interface RecommendationSet {
  scenarioId: string;
  persona: PersonaId;
  personaName: string;
  title: string;
  profile: UserProfile;
  /** Indeks 0 = Best Match. Kosong saat tidak ada laptop yang lolos (PRD §26). */
  items: RecommendationItem[];
  isMock?: boolean;
}

function withPartnerStore(laptop: Laptop): Laptop {
  if (laptop.partnerStore) return laptop;
  const partnerStore = getPartnerStoreByBrand(laptop.brand);
  return {
    ...laptop,
    partnerStore,
    isOfficialBrandPartner: partnerStore.isOfficialPartner,
  };
}

interface NativeScoredLaptop {
  id: string;
  scorePercent: number;
  pros?: string;
  cons?: string;
  price?: number;
}

const SAW_PERSONA_BY_UI: Record<PersonaId, string> = {
  teknik: "informatika",
  desain: "desain",
  umum: "umum",
  profesional: "bisnis_data",
};

/** Breakdown dipakai untuk penjelasan skor; bobotnya mengikuti PERSONA_WEIGHTS di engine SAW. */
function nativeBreakdown(laptop: Laptop, scorePercent: number, persona: PersonaId): BreakdownItem[] {
  const weights = (PERSONA_WEIGHTS[SAW_PERSONA_BY_UI[persona]] ?? PERSONA_WEIGHTS.informatika).weights;
  const rows: BreakdownItem[] = [
    { criterion: "performa", weight: Math.round(weights.c1_cpu_gpu * 100), score: laptop.cpu.benchScore },
    { criterion: "ram", weight: Math.round(weights.c2_ram * 100), score: Math.min(100, Math.round((laptop.ram.gb / 32) * 100)) },
    { criterion: "storage", weight: Math.round(weights.c3_storage * 100), score: Math.min(100, Math.round((laptop.storage.gb / 1024) * 100)) },
    { criterion: "layar", weight: Math.round(weights.c4_display * 100), score: laptop.display.panel === "OLED" ? 100 : laptop.display.srgbPercent },
    { criterion: "portabilitas", weight: Math.round(weights.c5_portability * 100), score: Math.min(100, Math.round((2.5 / Math.max(laptop.weightKg, 0.8)) * 100)) },
    { criterion: "budget", weight: Math.round(weights.c6_price * 100), score: Math.min(100, Math.round((10_000_000 / Math.max(laptop.priceIdr, 1)) * 100)) },
  ];
  const weighted = rows.reduce((sum, row) => sum + (row.weight * row.score) / 100, 0);
  const factor = weighted > 0 ? scorePercent / weighted : 1;
  return rows.map((row) => ({ ...row, score: Math.min(100, Math.max(0, Math.round(row.score * factor))) }));
}

/** Ubah payload /api/recommendation menjadi bentuk yang dipakai komponen hasil. */
function toNativeSet(profile: UserProfile, recommendations: NativeScoredLaptop[]): RecommendationSet {
  const persona = getPersonaForMajor(profile.major);
  const budgetMax = profile.budget.max * (profile.budget.flexible ? 1.1 : 1);
  const items = recommendations.flatMap((scored) => {
    const laptop = allDetailLaptops.find((item) => item.id === `cat-${scored.id}`);
    if (!laptop) return [];
    const budgetFit =
      laptop.priceIdr <= budgetMax ? 100 : Math.min(99, Math.round((budgetMax / Math.max(laptop.priceIdr, 1)) * 100));
    const cons = scored.cons
      ? String(scored.cons)
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean)
      : laptop.cons;
    const result: RecommendationResult = {
      laptopId: laptop.id,
      matchScore: scored.scorePercent,
      summary: scored.pros || `${laptop.brand} ${laptop.model} masuk peringkat teratas berdasarkan SAW.`,
      subScores: {
        performance: laptop.cpu.benchScore,
        value: Math.min(100, Math.round((10_000_000 / Math.max(laptop.priceIdr, 1)) * 100)),
        portability: Math.min(100, Math.round((2.5 / Math.max(laptop.weightKg, 0.8)) * 100)),
        budgetFit,
      },
      breakdown: nativeBreakdown(laptop, scored.scorePercent, persona),
      reasons: [{ text: scored.pros || "Spek seimbang untuk kebutuhanmu.", source: "Dataset katalog 450 laptop" }],
      tradeOffs: cons.map((text) => ({ text, source: "Dataset katalog 450 laptop" })),
    };
    return [{ result, laptop: withPartnerStore(laptop) }];
  });

  return {
    scenarioId: `saw-${persona}-${profile.budget.max}`,
    persona,
    personaName: personas.find((item) => item.id === persona)?.label ?? "Mahasiswa",
    title: "Rekomendasi dari 450 laptop",
    profile,
    items,
  };
}

export async function getRecommendations(profile: UserProfile, options?: ApiOptions): Promise<RecommendationSet> {
  if (API_URL && !options?.mock) {
    try {
      const res = await fetch(`${API_URL}/api/v1/recommendations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (res.ok) {
        return await res.json();
      }
      console.warn(`Backend /recommendations returned ${res.status}, falling back to local.`);
    } catch (e) {
      console.warn("Backend /recommendations unreachable, falling back to local:", e);
    }
  }

  if (!options?.mock) {
    try {
      const nativeRes = await fetch("/api/recommendation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget: profile.budget.max,
          budgetMin: profile.budget.min || undefined,
          major: profile.major,
          needs: profile.activities,
          limit: 10,
        }),
      });
      if (nativeRes.ok) {
        const json = await nativeRes.json();
        if (json.success && Array.isArray(json.data?.recommendations)) {
          return toNativeSet(profile, json.data.recommendations as NativeScoredLaptop[]);
        }
      }
      console.warn("Native /api/recommendation returned unusable payload, falling back to local.");
    } catch (e) {
      console.warn("Native /api/recommendation unreachable, falling back to local:", e);
    }
  }

  const scenario = findScenario(getPersonaForMajor(profile.major));
  const items =
    options?.mock === "empty"
      ? []
      : scenario.results.map((result) => ({
          result,
          laptop: withPartnerStore(laptops.find((l) => l.id === result.laptopId)!),
        }));
  return respond(
    {
      scenarioId: scenario.id,
      persona: scenario.persona,
      personaName: scenario.personaName,
      title: scenario.title,
      profile: scenario.profile,
      items,
      isMock: true as const,
    },
    options
  );
}

/**
 * Ringkasan katalog untuk layar Analisis (PRD §14, §25). Sinkron seperti
 * `getBudgetInsight()`: daftar statis untuk visual "katalog tersaring", bukan hasil penilaian.
 */
export function getCatalogPreview() {
  return laptops.map((l) => ({
    id: l.id,
    name: `${l.brand} ${l.model}`,
    priceIdr: l.priceIdr,
    image: l.image,
    imageUrl: l.imageUrl,
    customImageUrl: l.customImageUrl,
  }));
}

/** Semua slug laptop untuk generateStaticParams & validasi rute (sinkron: daftar statis). */
export function getLaptopSlugs(): string[] {
  return allDetailLaptops.map((l) => l.slug);
}

// ---------------------------------------------------------------- Landing "Bangku Uji"
// docs/redesign/PRODUCTION_BLUEPRINT.md §4. Sinkron karena dirender di server tanpa jeda palsu.

/** Enam profil adegan Profil. Nilai kebutuhan masih contoh (`sample: true`), menunggu Affif. */
export function getLandingProfiles(): LandingProfile[] {
  return landingProfiles;
}

export type ShowroomSort = "cocok" | "termurah" | "teringan";

export interface ShowroomPick {
  slug: string;
  name: string;
  priceIdr: number;
  imageUrl: string;
  image: Laptop["image"];
  /** Tiga spek ringkas untuk kartu: CPU, RAM, GPU/layar. */
  specs: [string, string, string];
  weightKg: number;
  screenInch: number;
  /** Berapa dari 4 kebutuhan profil (RAM, GPU, penyimpanan, baterai) yang terpenuhi. Bukan skor SAW. */
  needsMet: number;
  needsTotal: 4;
}

/** Showroom hanya laptop (termasuk 2-in-1); PC rakitan, desktop, dan mini PC ada di katalog tapi bukan isi bangku. */
const laptopOnlyIds = new Set(
  catalogLaptops.filter((c) => String(c.Tipe_Perangkat).startsWith("Laptop")).map((c) => `cat-${c.ID_Perangkat}`),
);

function needsMet(l: Laptop, needs: LandingProfile["needs"]): number {
  return [
    l.ram.gb >= needs.ramGb,
    needs.vramGb === 0 || l.gpu.vramGb >= needs.vramGb,
    l.storage.gb >= needs.storageGb,
    l.batteryWh >= needs.batteryWh,
  ].filter(Boolean).length;
}

/**
 * Laptop untuk bangku showroom: hanya yang relevan dengan aktivitas profil, diurutkan menurut jumlah kebutuhan
 * yang terpenuhi lalu harga (atau sesuai `sort`). Ini urutan tampilan, bukan rekomendasi; rekomendasi tetap
 * lewat wizard + SAW.
 */
export function getShowroomPicks(profileId: LandingProfileId, limit = 8, sort: ShowroomSort = "cocok"): ShowroomPick[] {
  const profile = landingProfiles.find((p) => p.id === profileId) ?? landingProfiles[0];
  const pool = allDetailLaptops
    .filter((l) => laptopOnlyIds.has(l.id) && l.priceIdr > 0 && l.useCases.some((u) => profile.activities.includes(u)))
    .map((l) => ({ l, met: needsMet(l, profile.needs) }));

  const chosen = pool.sort((a, b) => b.met - a.met || a.l.priceIdr - b.l.priceIdr).slice(0, limit);
  if (sort === "termurah") chosen.sort((a, b) => a.l.priceIdr - b.l.priceIdr);
  if (sort === "teringan") chosen.sort((a, b) => a.l.weightKg - b.l.weightKg);

  return chosen.map(({ l, met }) => ({
    slug: l.slug,
    name: `${l.brand} ${l.model}`,
    priceIdr: l.priceIdr,
    imageUrl: l.customImageUrl || l.imageUrl,
    image: l.image,
    specs: [
      l.cpu.name,
      `${l.ram.gb} GB RAM`,
      l.gpu.type === "dedicated" ? l.gpu.name : `${l.display.inch}″ ${l.display.panel}`,
    ],
    weightKg: l.weightKg,
    screenInch: l.display.inch,
    needsMet: met,
    needsTotal: 4,
  }));
}

/**
 * Laptop di bawah batas anggaran untuk kartu landing: paling banyak memenuhi kebutuhan profil, lalu yang harganya paling
 * dekat dengan batas. Urutan tampilan, bukan rekomendasi (rekomendasi lewat wizard + SAW).
 */
export function getBudgetPicks(profileId: LandingProfileId, budget: number, limit = 8): ShowroomPick[] {
  return getShowroomPicks(profileId, Infinity)
    .filter((p) => p.priceIdr <= budget)
    .sort((a, b) => b.needsMet - a.needsMet || b.priceIdr - a.priceIdr)
    .slice(0, limit);
}

export interface CompareLaptop {
  slug: string;
  name: string;
  priceIdr: number;
  cpu: string;
  gpu: string;
  ramGb: number;
  storage: string;
  display: string;
  weightKg: number;
  /** Kelebihan pertama dari katalog (bila ada). */
  pro: string | null;
}

/**
 * Data baris tabel "Bandingkan" di landing (BLUEPRINT_V3 §3, section 04). Sinkron, tanpa jeda palsu: data katalog
 * yang sama dengan `getShowroomPicks`. Baterai sengaja tidak disertakan (sebagian besar nilai katalog perkiraan).
 */
export function getShowroomCompare(slugs: string[]): CompareLaptop[] {
  return slugs
    .map((slug) => allDetailLaptops.find((l) => l.slug === slug))
    .filter((l): l is (typeof allDetailLaptops)[number] => Boolean(l))
    .map((l) => ({
      slug: l.slug,
      name: `${l.brand} ${l.model}`,
      priceIdr: l.priceIdr,
      cpu: l.cpu.name,
      gpu: l.gpu.type === "dedicated" ? `${l.gpu.name} · ${l.gpu.vramGb} GB` : `${l.gpu.name} (terintegrasi)`,
      ramGb: l.ram.gb,
      storage: `${l.storage.gb >= 1000 ? `${l.storage.gb / 1000} TB` : `${l.storage.gb} GB`} ${l.storage.type}`,
      display: `${l.display.inch}″ ${l.display.panel}${l.display.refreshHz > 60 ? ` ${l.display.refreshHz} Hz` : ""}`,
      weightKg: l.weightKg,
      pro: l.pros[0] ?? null,
    }));
}

export interface LaptopVariant {
  slug: string;
  name: string;
  screenInch: number;
  weightKg: number;
  color: Laptop["image"]["color"];
}

/** Ukuran & warna untuk laptop uji parametris di adegan Bandingkan. `null` bila slug tidak ada. */
export function getLaptopVariant(slug: string): LaptopVariant | null {
  const l = allDetailLaptops.find((x) => x.slug === slug);
  if (!l) return null;
  return { slug: l.slug, name: `${l.brand} ${l.model}`, screenInch: l.display.inch, weightKg: l.weightKg, color: l.image.color };
}

/** Mengembalikan `null` bila tidak ditemukan (PRD §26: state 404 di Detail). */
export async function getLaptop(slug: string, options?: ApiOptions): Promise<Laptop | null> {
  if (API_URL && !options?.mock) {
    try {
      const res = await fetch(`${API_URL}/api/v1/laptops/${slug}`);
      if (res.status === 404) return null;
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn(`Backend /laptops/${slug} unreachable, falling back to local:`, e);
    }
  }
  const found = allDetailLaptops.find((l) => l.slug === slug) ?? null;
  return respond(found ? withPartnerStore(found) : null, options);
}

export async function getLaptops(ids: string[], options?: ApiOptions): Promise<Laptop[]> {
  if (API_URL && !options?.mock && ids.length > 0) {
    try {
      const res = await fetch(`${API_URL}/api/v1/laptops?ids=${encodeURIComponent(ids.join(','))}`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn("Backend /laptops unreachable, falling back to local:", e);
    }
  }
  const byId = new Map(allDetailLaptops.map((l) => [l.id, l]));
  return respond(
    ids
      .map((id) => byId.get(id))
      .filter((l): l is Laptop => Boolean(l))
      .map(withPartnerStore),
    options
  );
}

/** Profil contoh per persona untuk mengisi wizard demo dan halaman dev. */
export function getSampleProfile(persona: PersonaId): UserProfile {
  return structuredClone(findScenario(persona).profile);
}

// ---------------------------------------------------------------- Khusus /dev

/** Laporan konsistensi skor mock (PRD §27, §33). */
export function getMockIntegrityReport() {
  return checkScenarios(scenarios, laptops);
}
