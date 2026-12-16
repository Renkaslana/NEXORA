"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Suspense, useEffect, useRef } from "react"
import type { Object3D } from "three"
import { onClock, studioClock } from "./clock"
import type { StudioQuality } from "./quality"
import { Bench } from "./scene/bench"
import { StudioEnvironment } from "./scene/environment"
import { TestLaptop } from "./scene/test-laptop"
import { Turntable } from "./scene/turntable"
import { CameraRig } from "./timeline/camera-rig"
import { evalScalar, type Timeline } from "./timeline/tracks"

const DEG = Math.PI / 180

/** frameloop "demand": hanya render saat jam studio bergerak (scroll/snap), bukan 60× per detik terus-menerus. */
function ClockInvalidator() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => onClock(() => invalidate()), [invalidate])
  return null
}

function MainTurntable({ timeline, onReady }: { timeline: Timeline; onReady?: () => void }) {
  const spin = useRef<Object3D>(null)
  useFrame(() => {
    if (spin.current) spin.current.rotation.y = evalScalar(timeline.turntableYaw, studioClock.p) * DEG
  })
  return (
    <Turntable groupRef={spin}>
      <TestLaptop timeline={timeline} onReady={onReady} />
    </Turntable>
  )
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
  /** Frame per detik yang benar-benar dirender; null saat diam. Untuk HUD QA. */
  onFps?: (fps: number | null) => void
}

/** Satu Canvas untuk seluruh landing (TECHNICAL_IMPLEMENTATION §4). Dimuat dinamis tanpa SSR. */
export default function StudioCanvas({ timeline, quality, onReady, onFps }: StudioCanvasProps) {
  return (
    <Canvas
      aria-hidden
      frameloop="demand"
      shadows={quality === "high" ? "soft" : true}
      dpr={quality === "high" ? [1, 1.75] : [1, 1.25]}
      gl={{ antialias: quality === "high", powerPreference: "high-performance" }}
      camera={{ fov: timeline.camera[0].fov, near: 0.02, far: 40, position: [...timeline.camera[0].position] }}
    >
      <ClockInvalidator />
      <CameraRig timeline={timeline} />
      <StudioEnvironment quality={quality} />
      <Bench tables={quality === "high" ? 4 : 2} />
      <Suspense fallback={null}>
        <MainTurntable timeline={timeline} onReady={onReady} />
      </Suspense>
      <FrameProbe onFps={onFps} />
    </Canvas>
  )
}
