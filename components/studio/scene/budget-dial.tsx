"use client"

import { useFrame } from "@react-three/fiber"
import { type RefObject, useLayoutEffect, useMemo, useRef } from "react"
import { BoxGeometry, type InstancedMesh, Object3D } from "three"
import { studioClock } from "../clock"
import { evalScalar, type Timeline } from "../timeline/tracks"
import { DIAL_SCALE, DIAL_SWEEP, DIAL_Y, DIAL_Z } from "./dial-constants"
import { PEDESTAL_TOP, PEDESTAL_TOP_RADIUS } from "./pedestal"

const TICKS = 72
const CLAMPS = 6
const SPOKES = 36
const ORANGE = "#ff6a1a"
const smooth = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Fungsi modul: React Compiler melarang menulis ke ref milik prop langsung di dalam useFrame. */
function setVisible(o: Object3D | null, visible: boolean) {
  if (o) o.visible = visible
}

/**
 * Instrumen anggaran section 05 (BLUEPRINT_V3 §3). Cincin skala pedestal terangkat, berdiri, dan membesar;
 * cincin luar, cincin tengah, dan piringan grafit tumbuh dari pusat. Slider DOM yang asli memutar cincin tik;
 * jarum oranye (tik oranye pedestal) diam di bawah. Dibangun di bidang XY, lalu direbahkan −90° di sumbu X
 * sehingga saat `dial` = 0 tik-tiknya tepat menimpa cincin skala pedestal.
 */
export function BudgetDial({
  timeline,
  value,
  pedestalTicks,
}: {
  timeline: Timeline
  /** 0–1: posisi anggaran di rentang slider. */
  value: number
  pedestalTicks: RefObject<Object3D | null>
}) {
  const root = useRef<Object3D>(null)
  const parts = useRef<Object3D>(null)
  const tickRing = useRef<Object3D>(null)
  const midRing = useRef<Object3D>(null)
  const ticks = useRef<InstancedMesh>(null)
  const spokes = useRef<InstancedMesh>(null)
  const tickGeometry = useMemo(() => new BoxGeometry(1, 1, 1), [])
  const target = useRef(value)
  const current = useRef(value)
  useLayoutEffect(() => {
    target.current = value
  }, [value])

  useLayoutEffect(() => {
    const mesh = ticks.current
    if (!mesh) return
    const helper = new Object3D()
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * Math.PI * 2
      const long = i % 6 === 0
      const length = long ? 0.012 : 0.006
      const r = PEDESTAL_TOP_RADIUS - 0.01 - length / 2
      helper.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.0002)
      helper.rotation.set(0, 0, a)
      helper.scale.set(length, 0.0009, 0.0004)
      helper.updateMatrix()
      mesh.setMatrixAt(i, helper.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true

    // Jari-jari tipis di bidang terang: kesan permukaan bubut, kontras rendah.
    const sp = spokes.current
    if (sp) {
      for (let i = 0; i < SPOKES; i++) {
        const a = (i / SPOKES) * Math.PI * 2
        helper.position.set(Math.cos(a) * 0.228, Math.sin(a) * 0.228, -0.0035)
        helper.rotation.set(0, 0, a)
        helper.scale.set(0.07, 0.0012, 0.0004)
        helper.updateMatrix()
        sp.setMatrixAt(i, helper.matrix)
      }
      sp.instanceMatrix.needsUpdate = true
    }
  }, [])

  useFrame((state, delta) => {
    const e = evalScalar(timeline.dial, studioClock.p)
    const t = smooth(e)
    const g = root.current
    if (g) {
      g.visible = e > 0.001
      g.position.set(0, lerp(PEDESTAL_TOP + 0.0002, DIAL_Y, t), lerp(0, DIAL_Z, t))
      g.rotation.x = lerp(-Math.PI / 2, 0, t)
      g.scale.setScalar(lerp(1, DIAL_SCALE, t))
    }
    setVisible(pedestalTicks.current, e <= 0.001)
    if (parts.current) {
      const grow = smooth(Math.min(1, Math.max(0, (e - 0.25) / 0.75)))
      parts.current.visible = grow > 0.001
      parts.current.scale.setScalar(Math.max(0.001, grow))
    }
    // Redam menuju nilai slider; minta frame berikutnya selama belum diam (frameloop "demand").
    const diff = target.current - current.current
    current.current += diff * (1 - Math.exp(-delta * 9))
    if (Math.abs(diff) > 1e-4) state.invalidate()
    const angle = current.current * DIAL_SWEEP
    if (tickRing.current) tickRing.current.rotation.z = angle
    if (midRing.current) midRing.current.rotation.z = -angle * 0.5
  })

  return (
    <group ref={root} visible={false}>
      <group ref={tickRing}>
        <instancedMesh ref={ticks} args={[tickGeometry, undefined, TICKS]}>
          <meshStandardMaterial color="#6f767a" roughness={0.5} />
        </instancedMesh>
      </group>
      {/* Jarum: tik oranye pedestal (depan = bawah setelah berdiri). Diam; skalanya yang berputar. */}
      <mesh position={[0, -(PEDESTAL_TOP_RADIUS - 0.02), 0.0012]}>
        <boxGeometry args={[0.0018, 0.02, 0.0012]} />
        <meshStandardMaterial color="#ff6a1a" roughness={0.4} />
      </mesh>
      <group ref={parts}>
        <mesh position={[0, 0, -0.004]} receiveShadow>
          <circleGeometry args={[0.272, 128]} />
          <meshPhysicalMaterial color="#e4e3de" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, -0.002]}>
          <circleGeometry args={[0.175, 96]} />
          <meshStandardMaterial color="#24272a" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, -0.002]} castShadow>
          <torusGeometry args={[0.285, 0.011, 20, 160]} />
          <meshPhysicalMaterial color="#d1d3d2" metalness={1} roughness={0.28} />
        </mesh>
        <instancedMesh ref={spokes} args={[tickGeometry, undefined, SPOKES]}>
          <meshStandardMaterial color="#cfcfca" roughness={0.6} />
        </instancedMesh>
        {/* Rumah belakang: cincin tebal lebih gelap di belakang bingkai, memberi kedalaman mekanis. */}
        <mesh position={[0, 0, -0.03]} castShadow>
          <torusGeometry args={[0.288, 0.022, 20, 160]} />
          <meshPhysicalMaterial color="#9ea4a7" metalness={1} roughness={0.35} />
        </mesh>
        {/* Dua cincin oranye solid (tanpa pendar): tepi piringan grafit dan tepi dalam bingkai. */}
        <mesh position={[0, 0, -0.0015]}>
          <torusGeometry args={[0.178, 0.0028, 12, 160]} />
          <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, -0.001]}>
          <torusGeometry args={[0.27, 0.0022, 12, 192]} />
          <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.65} roughness={0.35} />
        </mesh>
        {/* Klem bingkai: enam blok satin berbaut yang menjepit cincin luar (diam, bukan bagian skala). */}
        {Array.from({ length: CLAMPS }, (_, i) => {
          const a = (i / CLAMPS) * Math.PI * 2 + Math.PI / 6
          return (
            <group key={i} position={[Math.cos(a) * 0.288, Math.sin(a) * 0.288, -0.006]} rotation-z={a}>
              <mesh castShadow>
                <boxGeometry args={[0.05, 0.042, 0.05]} />
                <meshPhysicalMaterial color="#c9cccd" metalness={1} roughness={0.3} />
              </mesh>
              <mesh position={[0.006, 0, 0.026]} rotation-x={Math.PI / 2}>
                <cylinderGeometry args={[0.0065, 0.0065, 0.004, 20]} />
                <meshPhysicalMaterial color="#7d8487" metalness={1} roughness={0.4} />
              </mesh>
            </group>
          )
        })}
        <group ref={midRing}>
          <mesh>
            <torusGeometry args={[0.192, 0.006, 16, 128]} />
            <meshPhysicalMaterial color="#c4c7c8" metalness={1} roughness={0.32} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2 + Math.PI / 2
            return (
              <mesh key={i} position={[Math.cos(a) * 0.192, Math.sin(a) * 0.192, 0.006]}>
                <cylinderGeometry args={[0.006, 0.006, 0.004, 20]} />
                <meshPhysicalMaterial color="#a6adb0" metalness={1} roughness={0.35} />
              </mesh>
            )
          })}
        </group>
      </group>
    </group>
  )
}
