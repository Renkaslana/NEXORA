"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Suspense, useEffect, useRef } from "react"
import type { Mesh, MeshBasicMaterial, Object3D } from "three"
import { onClock, studioClock } from "./clock"
import type { StudioQuality } from "./quality"
import { BudgetDial } from "./scene/budget-dial"
import { StudioEnvironment } from "./scene/environment"
import { Pedestal, PEDESTAL_TOP } from "./scene/pedestal"
import { FinalRiser } from "./scene/final-riser"
import { FOOTPRINT_OPACITY, FootprintShadow } from "./scene/footprint-shadow"
import { Showroom } from "./scene/showroom"
import { TestLaptop } from "./scene/test-laptop"
import { CameraRig } from "./timeline/camera-rig"
import { evalScalar, type Timeline } from "./timeline/tracks"

const DEG = Math.PI / 180

/** frameloop "demand": hanya render saat jam studio bergerak (scroll/snap), bukan 60× per detik terus-menerus. */
function ClockInvalidator() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => onClock(() => invalidate()), [invalidate])
  return null
}

/** Melayang idle di hero (BLUEPRINT_V3 §3, 01): ±4 mm per 6 dtk dan yaw ±2°. Mati di luar hero. */
const BOB_AMPLITUDE = 0.004
const BOB_PERIOD = 6000
const SWAY = 2

function idleActive(idle: boolean) {
  return idle && studioClock.p < 0.1
}


function FloatingLaptop({ timeline, idle, onReady }: { timeline: Timeline; idle: boolean; onReady?: () => void }) {
  const float = useRef<Object3D>(null)
  const shadow = useRef<Mesh>(null)
  useFrame(() => {
    const g = float.current
    if (!g) return
    const p = studioClock.p
    let bob = 0
    let sway = 0
    if (idleActive(idle)) {
      const phase = (performance.now() / BOB_PERIOD) * Math.PI * 2
      // Pudar ke nol menjelang akhir hero supaya tidak ada lompatan saat idle berhenti.
      const fade = Math.min(1, (0.1 - p) / 0.04)
      bob = Math.sin(phase) * BOB_AMPLITUDE * fade
      sway = Math.sin(phase * 0.5) * SWAY * fade
    }
    const hover = evalScalar(timeline.hover, p) + bob
    g.position.y = PEDESTAL_TOP + hover
    g.rotation.y = (evalScalar(timeline.yaw, p) + sway) * DEG
    const s = shadow.current
    if (s) {
      // Tetap di permukaan pedestal; makin tinggi laptop melayang, makin tipis dan lebar bayangannya.
      s.position.y = -hover + 0.0008
      const spread = 1 + hover * 2.2
      s.scale.set(spread, spread, 1)
      ;(s.material as MeshBasicMaterial).opacity = FOOTPRINT_OPACITY * Math.max(0.35, 1 - hover * 7)
    }
  })
  return (
    <group ref={float}>
      <FootprintShadow meshRef={shadow} />
      <TestLaptop timeline={timeline} onReady={onReady} />
    </group>
  )
}

/** frameloop "demand" tetap dipakai; selama idle aktif, loop ini meminta frame (≈60/dtk) hanya di hero. */
function IdleDriver({ idle }: { idle: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    if (!idle) return
    let id = 0
    const tick = () => {
      if (idleActive(idle) && document.visibilityState === "visible") invalidate()
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [idle, invalidate])
  return null
}

/** Hitung frame yang benar-benar dirender (bukan rAF), ditulis langsung ke elemen HUD. */
function FrameProbe({ onFps }: { onFps?: (fps: number | null) => void }) {
  const state = useRef({ frames: 0, since: 0, last: 0 })
  useFrame(() => {
    const s = state.current
    const now = performance.now()
    if (s.since === 0) s.since = now
    s.frames++
    s.last = now
    if (now - s.since >= 500) {
      onFps?.(Math.round((s.frames * 1000) / (now - s.since)))
      s.frames = 0
      s.since = now
    }
  })
  useEffect(() => {
    const id = setInterval(() => {
      // Tanpa render selama 1 dtk = diam (frameloop demand).
      if (performance.now() - state.current.last > 1000) onFps?.(null)
    }, 1000)
    return () => clearInterval(id)
  }, [onFps])
  return null
}

export interface StudioCanvasProps {
  timeline: Timeline
  quality: Exclude<StudioQuality, "static">
  onReady?: () => void
  /** Skala laptop samping section 03 (ukuran layar asli / 14″), kiri lalu kanan. */
  sides?: readonly [number, number]
  /** Section 05: posisi anggaran di rentang slider, 0–1. */
  budget?: number
  /** Frame per detik yang benar-benar dirender; null saat diam. Untuk HUD QA. */
  onFps?: (fps: number | null) => void
}

/** Satu Canvas untuk seluruh landing (TECHNICAL_IMPLEMENTATION §4). Dimuat dinamis tanpa SSR. */
export default function StudioCanvas({ timeline, quality, sides = [1, 1], budget = 0.3, onReady, onFps }: StudioCanvasProps) {
  // Mode static tidak sampai ke sini (tanpa Canvas), jadi reduced motion sudah tersaring di detectQuality.
  const idle = quality === "high"
  const pedestalTicks = useRef<Object3D>(null)
  return (
    <Canvas
      aria-hidden
      frameloop="demand"
      shadows={quality === "high" ? "soft" : true}
      dpr={quality === "high" ? [1, 1.75] : [1, 1.25]}
      // alpha: false = kanvas buram; tanpa ini render diam di bawahnya ikut tembus.
      gl={{ alpha: false, antialias: quality === "high", powerPreference: "high-performance" }}
      camera={{ fov: timeline.camera[0].fov, near: 0.02, far: 40, position: [...timeline.camera[0].position] }}
    >
      <ClockInvalidator />
      <CameraRig timeline={timeline} />
      <StudioEnvironment quality={quality} />
      <IdleDriver idle={idle} />
      <FinalRiser timeline={timeline}>
        <Pedestal ticksRef={pedestalTicks} />
        <BudgetDial timeline={timeline} value={budget} pedestalTicks={pedestalTicks} />
        <Suspense fallback={null}>
          <FloatingLaptop timeline={timeline} idle={idle} onReady={onReady} />
        </Suspense>
      </FinalRiser>
      <Suspense fallback={null}>
        <Showroom timeline={timeline} sides={[{ scale: sides[0] }, { scale: sides[1] }]} />
      </Suspense>
      <FrameProbe onFps={onFps} />
    </Canvas>
  )
}
