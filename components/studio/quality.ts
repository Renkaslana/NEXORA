"use client";

import { useSyncExternalStore } from "react";

/**
 * Mode kualitas studio (docs/redesign/PRODUCTION_BLUEPRINT.md §8). Salinan dari prototipe v1 (components/stage) agar v1 bisa dihapus tanpa merusak studio.
 * - high: WebGL2, perangkat cukup kuat, tanpa reduced motion → semua efek.
 * - low: WebGL ada, tetapi perangkat terbatas (HP, memori kecil) → 3D dengan dpr 1, efek dikurangi.
 * - static: tanpa WebGL, prefers-reduced-motion, atau Save-Data → gambar statis + fade.
 */
export type StudioQuality = "high" | "low" | "static";

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const COARSE_POINTER = "(pointer: coarse)";

let cachedWebGL: boolean | null = null;

function hasWebGL2(): boolean {
  if (cachedWebGL !== null) return cachedWebGL;
  try {
    const canvas = document.createElement("canvas");
    cachedWebGL = Boolean(canvas.getContext("webgl2"));
  } catch {
    cachedWebGL = false;
  }
  return cachedWebGL;
}

const MODES: StudioQuality[] = ["high", "low", "static"];

export function detectQuality(): StudioQuality {
  // Override untuk QA dan pengguna yang ingin versi ringan: ?kualitas=static|low|high
  const forced = new URLSearchParams(window.location.search).get("kualitas");
  if (forced && (MODES as string[]).includes(forced)) return forced as StudioQuality;

  const nav = navigator as NavigatorHints;
  if (window.matchMedia(REDUCED_MOTION).matches) return "static";
  if (nav.connection?.saveData) return "static";
  if (!hasWebGL2()) return "static";

  const lowMemory = typeof nav.deviceMemory === "number" && nav.deviceMemory < 4;
  const fewCores = typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency < 4;
  if (lowMemory && fewCores) return "static";

  const touchFirst = window.matchMedia(COARSE_POINTER).matches;
  if (touchFirst || lowMemory || fewCores) return "low";
  return "high";
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** Kualitas panggung di klien; `null` saat render server (tampilkan versi statis lebih dulu). */
export function useStudioQuality(): StudioQuality | null {
  return useSyncExternalStore(subscribe, detectQuality, () => null);
}
