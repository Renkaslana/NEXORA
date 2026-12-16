"use client"

import { useGLTF, useTexture } from "@react-three/drei"
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import {
  Box3,
  Group,
  type Material,
  type Mesh,
  MeshStandardMaterial,
  type Object3D,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from "three"
import { studioClock } from "../clock"
import { evalScalar, type Timeline } from "../timeline/tracks"

export const LAPTOP_URL = "/models/speco-laptop.glb"
const SCREEN_RAM_URL = "/studio/screen-ram.webp"
/** Wallpaper abstrak gelap-oranye untuk hero dan penutup (DECISIONS "Polish visual landing"). */
const SCREEN_WALLPAPER_URL = "/studio/screen-wallpaper.webp"
const DEG = Math.PI / 180

/**
 * Urai vertikal section 02 (BLUEPRINT_V3 §3). Urutan dari atas; tutup bawah tetap di tempat.
 * Lapisan atas juga mundur (z negatif) supaya dari kamera atas-depan setiap lapisan di bawahnya tetap
 * terlihat, seperti film produk. `flip`: komponen di GLB menghadap tutup bawah (seperti laptop asli),
 * jadi papan dan pendingin dibalik agar sisi komponennya menghadap kamera.
 */
const LAYERS = [
  {
    id: "deck",
    nodes: ["chassis_top", "keyboard_plate", "keyboard", "trackpad", "ports", "hinge_L", "hinge_R", "lid"],
    lift: [0, 0.2, -0.13],
    flip: false,
  },
  { id: "cooling", nodes: ["cooling", "fan_L_blades", "fan_R_blades"], lift: [0, 0.135, -0.075], flip: true },
  { id: "board", nodes: ["mainboard", "cpu_die", "gpu_die", "ram_0", "ram_1", "ssd", "wifi"], lift: [0, 0.075, -0.03], flip: true },
  { id: "battery", nodes: ["battery", "speaker_L", "speaker_R"], lift: [0, 0.03, 0.01], flip: false },
] as const

const STAGGER = 0.12
/** Fungsi modul, bukan penugasan di dalam useFrame: aturan React Compiler melarang menulis ke nilai hook. */
function setVisible(objects: readonly Object3D[], visible: boolean) {
  for (const o of objects) o.visible = visible
}
const easeOut = (t: number) => 1 - (1 - t) * (1 - t)

interface Layer {
  group: Group
  base: Vector3
  lift: readonly [number, number, number]
  delay: number
}

function buildLayers(scene: Object3D): Layer[] {
  if (scene.userData.studioLayers) return scene.userData.studioLayers as Layer[] // idempoten (StrictMode)
  const laptop = scene.getObjectByName("laptop") ?? scene
  laptop.updateMatrixWorld(true)
  const layers = LAYERS.map((spec, index) => {
    const nodes = spec.nodes.map((n) => laptop.getObjectByName(n)).filter((o): o is Object3D => Boolean(o))
    const box = new Box3()
    for (const n of nodes) box.expandByObject(n)
    const center = box.getCenter(new Vector3())
    const inverse = laptop.matrixWorld.clone().invert()
    center.applyMatrix4(inverse)

    // layer (posisi pusat, digeser saat urai) → flipper (rotasi) → offset (−pusat) → node asli
    const group = new Group()
    group.name = `layer_${spec.id}`
    group.position.copy(center)
    const flipper = new Group()
    if (spec.flip) flipper.rotation.z = Math.PI // balik di sumbu depan-belakang: kiri-kanan tertukar, depan tetap
    const offset = new Group()
    offset.position.copy(center).negate()
    group.add(flipper)
    flipper.add(offset)
    for (const n of nodes) offset.attach(n) // attach menjaga transformasi dunia
    laptop.add(group)
    return { group, base: center.clone(), lift: spec.lift, delay: index * STAGGER }
  })
  scene.userData.studioLayers = layers
  return layers
}

/**
 * Laptop uji dari `public/models/speco-laptop.glb` (dibangun `scripts/blender/build_speco_laptop.py`).
 * Sudut tutup, isi layar, dan urai dibaca dari timeline setiap frame.
 */
export function TestLaptop({ timeline, onReady }: { timeline: Timeline; onReady?: () => void }) {
  const { scene } = useGLTF(LAPTOP_URL)
  const [ramSource, wallpaperSource] = useTexture([SCREEN_RAM_URL, SCREEN_WALLPAPER_URL])
  const wallpaperTexture = useMemo(() => {
    const t = wallpaperSource.clone()
    t.flipY = false // UV glTF
    t.colorSpace = SRGBColorSpace
    t.needsUpdate = true
    return t
  }, [wallpaperSource])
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
    scene.traverse((o) => {
      const mesh = o as Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    const layers = buildLayers(scene)
    // Internal hanya terlihat saat lapisan terpisah; saat utuh tertutup dek dan tidak perlu digambar.
    const inner = layers.filter((l) => l.group.name !== "layer_deck").map((l) => l.group)
    if (internals) internals.visible = true
    // Idempoten: useMemo bisa dipanggil dua kali (StrictMode), jadi klon material disimpan di node.
    const material = (screen.userData.studioMaterial ??= (screen.material as Material).clone()) as MeshStandardMaterial
    screen.material = material
    // Lighting pass: softbox studio terpantul di kaca layar dan memudarkan isi UI. Layar matte-anti-silau.
    material.envMapIntensity = 0.15
    material.roughness = Math.max(material.roughness, 0.45)
    return { lid, material, layers, inner }
  }, [scene])

  // useFrame menulis ke objek three lewat ref, bukan lewat nilai hook (aturan React Compiler).
  const live = useRef<{ parts: typeof parts; ram: Texture; wallpaper: Texture } | null>(null)
  useLayoutEffect(() => {
    live.current = { parts, ram: ramTexture, wallpaper: wallpaperTexture }
  }, [parts, ramTexture, wallpaperTexture])

  // frameloop "demand": minta satu frame begitu laptop terpasang, kalau tidak ia baru muncul saat scroll pertama.
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    invalidate()
    onReady?.()
  }, [invalidate, onReady])

  useFrame(() => {
    const cur = live.current
    if (!cur) return
    const p = studioClock.p
    cur.parts.lid.rotation.x = -evalScalar(timeline.lidAngle, p) * DEG

    const e = evalScalar(timeline.explode, p)
    const span = 1 - STAGGER * (cur.parts.layers.length - 1)
    for (const layer of cur.parts.layers) {
      const t = easeOut(Math.min(1, Math.max(0, (e - layer.delay) / span)))
      layer.group.position.set(
        layer.base.x + layer.lift[0] * t,
        layer.base.y + layer.lift[1] * t,
        layer.base.z + layer.lift[2] * t,
      )
    }
    setVisible(cur.parts.inner, e > 0.001)

    const next = evalScalar(timeline.screenMix, p) >= 0.5 ? cur.ram : cur.wallpaper
    if (cur.parts.material.emissiveMap !== next) {
      cur.parts.material.emissiveMap = next
      cur.parts.material.needsUpdate = true
    }
  })

  return <primitive object={scene} />
}

useGLTF.preload(LAPTOP_URL)
