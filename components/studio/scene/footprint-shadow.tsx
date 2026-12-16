"use client"

import { type Ref, useMemo } from "react"
import { CanvasTexture, type Mesh } from "three"

/** Tapak laptop yang dikaburkan, digambar sekali di kanvas 2D. */
function footprintTexture() {
  const c = document.createElement("canvas")
  c.width = 256
  c.height = 192
  const ctx = c.getContext("2d")!
  ctx.filter = "blur(14px)"
  ctx.fillStyle = "#000"
  ctx.beginPath()
  ctx.roundRect(40, 36, 176, 120, 14)
  ctx.fill()
  return new CanvasTexture(c)
}

export const FOOTPRINT_OPACITY = 0.5

/**
 * Bayangan kontak laptop (lighting pass). Logam hampir tidak menampakkan bayangan cahaya langsung, jadi laptop
 * perlu jejak ini agar terlihat menapak di pedestal. Bidang rebah, ukuran tapak laptop 14″ ditambah tepi kabur.
 */
export function FootprintShadow({
  meshRef,
  opacity = FOOTPRINT_OPACITY,
  ...props
}: {
  meshRef?: Ref<Mesh>
  opacity?: number
  position?: [number, number, number]
  scale?: number
}) {
  const map = useMemo(() => footprintTexture(), [])
  return (
    <mesh ref={meshRef} rotation-x={-Math.PI / 2} renderOrder={1} {...props}>
      <planeGeometry args={[0.44, 0.33]} />
      <meshBasicMaterial map={map} color="#000000" transparent depthWrite={false} opacity={opacity} />
    </mesh>
  )
}
