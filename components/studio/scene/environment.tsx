"use client"

import { Environment, Lightformer } from "@react-three/drei"
import { useMemo } from "react"
import { BackSide, BufferGeometry, Float32BufferAttribute } from "three"
import type { StudioQuality } from "../quality"

/**
 * Studio pantulan (lighting pass, BLUEPRINT_V3 §7): cubemap dirender sekali dari softbox buatan, bukan file HDR.
 * Latar abu-abu sedang memberi sisi gelap pada aluminium; softbox atas, strip tegak kiri/kanan, dan strip rendah
 * di depan memberi pita terang yang tegas di sisi pedestal dan tepi laptop, seperti foto produk studio.
 */
function StudioReflections() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.85}>
      <mesh scale={30}>
        <sphereGeometry args={[1, 32, 16]} />
        <meshBasicMaterial color="#868a8c" side={BackSide} />
      </mesh>
      {/* Softbox utama di atas, sedikit hangat */}
      <Lightformer form="rect" intensity={2.6} color="#fff4e8" position={[0, 6, 0.5]} rotation-x={Math.PI / 2} scale={[9, 5]} />
      {/* Strip tegak kiri (sisi key light) dan kanan (isian) */}
      <Lightformer form="rect" intensity={3.2} color="#fff6ee" position={[-5, 1.6, 1.5]} rotation-y={Math.PI / 2} scale={[1.4, 6]} />
      <Lightformer form="rect" intensity={1.6} position={[5, 1.4, 0.5]} rotation-y={-Math.PI / 2} scale={[1, 6]} />
      {/* Strip rendah di depan: pita horizontal di sisi pedestal */}
      <Lightformer form="rect" intensity={2.4} position={[0, 0.9, 6]} rotation-y={Math.PI} scale={[12, 0.5]} />
      {/* Pita gelap tepat di bawahnya: kontras terang-gelap di sisi logam (bukan glow, hanya pantulan) */}
      <Lightformer form="rect" intensity={1} color="#2a2d30" position={[0, 0.05, 5.9]} rotation-y={Math.PI} scale={[12, 1.1]} />
      {/* Dinding belakang terang: permukaan datar (atas pedestal, dek laptop) yang dilihat miring memantulkannya */}
      <Lightformer form="rect" intensity={1.7} color="#f6f4ef" position={[0, 2.2, -6]} scale={[16, 3.2]} />
      {/* Lantai studio terang di pantulan bawah */}
      <Lightformer form="rect" intensity={0.9} color="#f1f0ec" position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[20, 20]} />
    </Environment>
  )
}

const FLOOR_Y = 0 // pedestal berdiri langsung di lantai studio
const COVE_RADIUS = 1.5
const WALL_Z = -3

/** Lantai → lengkung → dinding, satu permukaan tanpa sambungan (blueprint §2). */
function coveGeometry() {
  const profile: [number, number][] = [] // [z, y]
  for (const z of [8, 3, 0, WALL_Z + COVE_RADIUS]) profile.push([z, FLOOR_Y])
  for (let i = 1; i <= 20; i++) {
    const a = (Math.PI / 2) * (i / 20)
    profile.push([WALL_Z + COVE_RADIUS - Math.sin(a) * COVE_RADIUS, FLOOR_Y + COVE_RADIUS - Math.cos(a) * COVE_RADIUS])
  }
  for (const y of [3, 6]) profile.push([WALL_Z, y])

  const positions: number[] = []
  const index: number[] = []
  profile.forEach(([z, y]) => positions.push(-12, y, z, 12, y, z))
  for (let i = 0; i < profile.length - 1; i++) {
    const a = i * 2
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export function StudioEnvironment({ quality }: { quality: Exclude<StudioQuality, "static"> }) {
  const cove = useMemo(() => coveGeometry(), [])
  const shadowSize = quality === "high" ? 2048 : 1024
  return (
    <>
      <color attach="background" args={["#f1f0ec"]} />
      <StudioReflections />
      <hemisphereLight args={["#ffffff", "#dedcd6", 0.42]} />
      {/* Key light hangat kiri atas (blueprint Adegan 1) */}
      <directionalLight
        position={[-2, 3, 2]}
        intensity={1.9}
        color="#fff6ec"
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.01}
        shadow-camera-left={-1.2}
        shadow-camera-right={1.2}
        shadow-camera-top={1.2}
        shadow-camera-bottom={-1.2}
        shadow-camera-near={0.5}
        shadow-camera-far={8}
      />
      <directionalLight position={[3, 1.2, 2]} intensity={0.3} />
      <mesh geometry={cove} receiveShadow>
        <meshStandardMaterial color="#f1f0ec" roughness={0.9} />
      </mesh>
    </>
  )
}
