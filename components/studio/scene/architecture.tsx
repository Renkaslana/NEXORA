"use client"

import { MeshReflectorMaterial } from "@react-three/drei"
import { useMemo } from "react"
import { BackSide, CylinderGeometry, ExtrudeGeometry, Shape, TorusGeometry } from "three"
import type { StudioQuality } from "../quality"

/**
 * Interior arsitektur studio (polish 17 Des 2026, DECISIONS "Polish visual landing"): dinding belakang melengkung,
 * dua gerbang lengkung, sirip vertikal di kanan, dan lantai mengilap. Geometri asli (bukan panorama) supaya
 * paralaks benar saat kamera bergerak. Semua permukaan matte putih-hangat; kilap hanya di lantai dan bingkai
 * gerbang satin, supaya ruang terasa dalam tetapi tidak berebut perhatian dengan laptop.
 */

const WALL = "#d3d3d0"
const SATIN = "#c3c6c6"
const FOG = "#e9e8e4"

/** Bingkai lengkung: setengah cincin berkaki yang berdiri di lantai, tebal `depth`. */
function archGeometry(outer: number, inner: number, legs: number, depth: number) {
  const s = new Shape()
  s.moveTo(-outer, 0)
  s.lineTo(-outer, legs)
  s.absarc(0, legs, outer, Math.PI, 0, true)
  s.lineTo(outer, 0)
  s.lineTo(inner, 0)
  s.lineTo(inner, legs)
  s.absarc(0, legs, inner, 0, Math.PI, false)
  s.lineTo(-inner, 0)
  s.closePath()
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 64 })
  g.translate(0, 0, -depth / 2)
  return g
}

/** Isi gerbang: bidang setengah-lingkaran berkaki yang sedikit lebih terang, kesan cahaya dari ruang di baliknya. */
function portalFillGeometry(radius: number, legs: number) {
  const s = new Shape()
  s.moveTo(-radius, 0)
  s.lineTo(-radius, legs)
  s.absarc(0, legs, radius, Math.PI, 0, true)
  s.lineTo(radius, 0)
  s.closePath()
  return new ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false, curveSegments: 64 })
}

function Arch({
  position,
  rotationY = 0,
  outer,
  inner,
  legs,
}: {
  position: [number, number, number]
  rotationY?: number
  outer: number
  inner: number
  legs: number
}) {
  const frame = useMemo(() => archGeometry(outer, inner, legs, 0.42), [outer, inner, legs])
  const fill = useMemo(() => portalFillGeometry(inner, legs), [inner, legs])
  // Lis cahaya putih di tepi dalam bingkai: lampu arsitektural (putih, tanpa bloom), seperti tepi terang di referensi.
  const strip = useMemo(() => archGeometry(inner + 0.022, inner, legs, 0.05), [inner, legs])
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh geometry={frame} castShadow receiveShadow>
        <meshPhysicalMaterial color={SATIN} metalness={0.55} roughness={0.32} envMapIntensity={0.9} />
      </mesh>
      <mesh geometry={strip} position={[0, 0, 0.2]}>
        <meshStandardMaterial color="#ffffff" emissive="#fffaf2" emissiveIntensity={1.1} roughness={0.6} />
      </mesh>
      <mesh geometry={fill} position={[0, 0, -0.6]}>
        <meshStandardMaterial color="#f4f3ef" emissive="#fff7ee" emissiveIntensity={0.55} roughness={0.95} />
      </mesh>
    </group>
  )
}

/**
 * Rusuk melengkung di kanan belakang: seperempat lingkaran yang naik tegak dari lantai lalu membungkuk ke arah
 * tengah, penampang pipih (torus yang dipipihkan). Memberi ritme dan kedalaman seperti kolom lengkung referensi.
 */
function Ribs() {
  const geometry = useMemo(() => new TorusGeometry(3.4, 0.09, 12, 64, Math.PI / 2), [])
  const ribs = [
    { x: 4.4, z: -1.6 },
    { x: 4.0, z: -2.6 },
    { x: 3.6, z: -3.6 },
    { x: 3.2, z: -4.6 },
  ]
  return (
    <group>
      {ribs.map((r, i) => (
        // Torus di bidang XY: seperempat pertama berawal di (R, 0) dan naik ke (0, R). Digeser supaya kaki di lantai.
        <mesh key={i} geometry={geometry} position={[r.x - 3.4, 0, r.z]} scale={[1, 1, 3.2]} castShadow receiveShadow>
          <meshPhysicalMaterial color={SATIN} metalness={0.5} roughness={0.34} envMapIntensity={0.85} />
        </mesh>
      ))}
    </group>
  )
}

/** Cincin langit-langit besar: melintas di tepi atas bingkai, dengan lis cahaya putih di sisi bawahnya. */
function CeilingRing() {
  const ring = useMemo(() => new TorusGeometry(3, 0.14, 16, 160), [])
  const light = useMemo(() => new TorusGeometry(3, 0.03, 8, 160), [])
  return (
    <group position={[0.4, 1.95, -3.7]} rotation-x={Math.PI / 2}>
      <mesh geometry={ring} scale={[1, 1, 1.6]}>
        <meshPhysicalMaterial color={SATIN} metalness={0.55} roughness={0.3} envMapIntensity={0.9} />
      </mesh>
      <mesh geometry={light} position={[0, 0, 0.2]}>
        <meshStandardMaterial color="#ffffff" emissive="#fffaf2" emissiveIntensity={1.2} />
      </mesh>
    </group>
  )
}

/** Dinding belakang: potongan silinder dilihat dari dalam. */
function BackWall() {
  const geometry = useMemo(() => {
    // thetaStart/thetaLength di sekitar −z (belakang), sisi dalam dirender.
    const g = new CylinderGeometry(7.5, 7.5, 7, 96, 1, true, Math.PI * 0.55, Math.PI * 0.9)
    g.translate(0, 3.5, 0.6)
    return g
  }, [])
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color={WALL} roughness={0.92} side={BackSide} />
    </mesh>
  )
}

export function Architecture({ quality }: { quality: Exclude<StudioQuality, "static"> }) {
  return (
    <>
      <BackWall />
      {/* Kabut atmosfer: benda jauh memudar ke warna udara studio, pengganti depth of field yang murah. */}
      <fog attach="fog" args={[FOG, 2.5, 14]} />
      {/* Gerbang utama membingkai laptop (kanan), gerbang kedua jauh di kiri agar area judul tetap tenang. */}
      <Arch position={[0.9, 0, -4.2]} outer={2.3} inner={1.95} legs={0.5} />
      <Arch position={[-5.2, 0, -5.6]} rotationY={0.55} outer={1.8} inner={1.5} legs={0.6} />
      <Ribs />
      <CeilingRing />
      {/* Lantai mengilap: mode high memantulkan buram; mode low cukup satin. Satu bidang, tanpa sambungan. */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[40, 40]} />
        {quality === "high" ? (
          <MeshReflectorMaterial
            color="#e6e5e1"
            roughness={0.75}
            metalness={0.05}
            resolution={1024}
            blur={[260, 70]}
            mixBlur={0.8}
            mixStrength={1.6}
            mixContrast={1.05}
            mirror={0}
            depthScale={0.5}
            minDepthThreshold={0.5}
            maxDepthThreshold={1.4}
          />
        ) : (
          <meshStandardMaterial color="#e6e5e1" roughness={0.6} metalness={0.05} />
        )}
      </mesh>
    </>
  )
}
