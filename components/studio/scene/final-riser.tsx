"use client"

import { useFrame } from "@react-three/fiber"
import { type ReactNode, useMemo, useRef } from "react"
import { LatheGeometry, type Object3D, Vector2 } from "three"
import { studioClock } from "../clock"
import { evalScalar, type Timeline } from "../timeline/tracks"
import { PEDESTAL_RADIUS } from "./pedestal"

/** Tinggi satu tingkat alas final (BLUEPRINT_V3 §3, 06). */
export const RISE_HEIGHT = 0.05
const PLINTH_RADIUS = PEDESTAL_RADIUS + 0.07

const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * Section 06: pedestal "naik satu tingkat". Alas lebar keluar dari lantai dan mengangkat pedestal, instrumen,
 * dan laptop (children) setinggi RISE_HEIGHT. Saat `rise` = 0 alas ada di bawah lantai dan disembunyikan.
 */
export function FinalRiser({ timeline, children }: { timeline: Timeline; children: ReactNode }) {
  const lift = useRef<Object3D>(null)
  const plinth = useRef<Object3D>(null)
  const geometry = useMemo(() => {
    const r = PLINTH_RADIUS
    // Profil grafit-aluminium bertingkat: tepi atas dibulatkan kecil, alur tipis 1 cm di bawah tepi.
    const pts = [
      [0, 0],
      [r, 0],
      [r, RISE_HEIGHT - 0.012],
      [r - 0.003, RISE_HEIGHT - 0.01],
      [r, RISE_HEIGHT - 0.008],
      [r, RISE_HEIGHT - 0.002],
      [r - 0.002, RISE_HEIGHT],
      [0, RISE_HEIGHT],
    ].map(([x, y]) => new Vector2(x, y))
    return new LatheGeometry(pts, 128)
  }, [])

  useFrame(() => {
    const t = smooth(evalScalar(timeline.rise, studioClock.p))
    const y = RISE_HEIGHT * t
    if (lift.current) lift.current.position.y = y
    const p = plinth.current
    if (p) {
      p.visible = t > 0.001
      p.position.y = y - RISE_HEIGHT
    }
  })

  return (
    <>
      <mesh ref={plinth} geometry={geometry} visible={false} castShadow receiveShadow>
        <meshPhysicalMaterial color="#c9cccc" metalness={1} roughness={0.34} envMapIntensity={1.1} />
      </mesh>
      <group ref={lift}>{children}</group>
    </>
  )
}
