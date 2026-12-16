"use client"

import { useGLTF, useTexture } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { type Material, type Mesh, MeshStandardMaterial, type Object3D, SRGBColorSpace, type Texture } from "three"
import { studioClock } from "../clock"
import { evalScalar, type Timeline } from "../timeline/tracks"

export const LAPTOP_URL = "/models/speco-laptop.glb"
const SCREEN_RAM_URL = "/studio/screen-ram.webp"
const DEG = Math.PI / 180

/**
 * Laptop uji dari `public/models/speco-laptop.glb` (dibangun `scripts/blender/build_speco_laptop.py`).
 * Node `internals` disembunyikan: adegan 2 memakai laptop utuh (keputusan 16 Des 2026).
 * Sudut tutup dan isi layar dibaca dari timeline setiap frame.
 */
export function TestLaptop({ timeline, onReady }: { timeline: Timeline; onReady?: () => void }) {
  const { scene } = useGLTF(LAPTOP_URL)
  const ramSource = useTexture(SCREEN_RAM_URL)
  const ramTexture = useMemo(() => {
    const t = ramSource.clone()
    t.flipY = false // UV glTF
    t.colorSpace = SRGBColorSpace
    t.needsUpdate = true
    return t
  }, [ramSource])

  const parts = useMemo(() => {
    const lid = scene.getObjectByName("lid") as Object3D
    const screen = scene.getObjectByName("screen") as Mesh
    const internals = scene.getObjectByName("internals")
    if (internals) internals.visible = false
    scene.traverse((o) => {
      const mesh = o as Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    // Idempoten: useMemo bisa dipanggil dua kali (StrictMode), jadi klon material disimpan di node.
    const material = (screen.userData.studioMaterial ??= (screen.material as Material).clone()) as MeshStandardMaterial
    screen.material = material
    return { lid, material, budget: material.emissiveMap as Texture | null }
  }, [scene])

  // useFrame menulis ke objek three lewat ref, bukan lewat nilai hook (aturan React Compiler).
  const live = useRef<{ parts: typeof parts; ram: Texture } | null>(null)
  useLayoutEffect(() => {
    live.current = { parts, ram: ramTexture }
  }, [parts, ramTexture])

  useEffect(() => {
    onReady?.()
  }, [onReady])

  useFrame(() => {
    const cur = live.current
    if (!cur) return
    const p = studioClock.p
    cur.parts.lid.rotation.x = -evalScalar(timeline.lidAngle, p) * DEG
    // M1B: ganti tekstur di titik tengah. Cross-fade 400 ms di shader layar menyusul di M1C.
    const next = evalScalar(timeline.screenMix, p) >= 0.5 ? cur.ram : cur.parts.budget
    if (cur.parts.material.emissiveMap !== next) {
      cur.parts.material.emissiveMap = next
      cur.parts.material.needsUpdate = true
    }
  })

  return <primitive object={scene} />
}

useGLTF.preload(LAPTOP_URL)
