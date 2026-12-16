"use client"

import { useGLTF } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import { type Mesh, MeshPhysicalMaterial, type Object3D } from "three"
import { studioClock } from "../clock"
import { evalScalar, type Timeline } from "../timeline/tracks"
import { Pedestal, PEDESTAL_TOP } from "./pedestal"
import { LAPTOP_URL } from "./test-laptop"

const DEG = Math.PI / 180
/** Section 03 (BLUEPRINT_V3 §3): dua pedestal samping, sedikit lebih kecil, di belakang garis pedestal utama. */
const SIDE_X = 0.6
const SIDE_Z = -0.18
const SIDE_SCALE = 0.86
const HOVER = 0.06
/** Laptop samping turun dari atas bingkai, bukan menembus logam pedestal. */
const DROP_FROM = 0.9

const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const easeOut = (t: number) => 1 - (1 - t) ** 3

/** Layar mati (kaca gelap) untuk laptop pembanding: yang menyala hanya laptop uji di tengah. */
const offScreen = new MeshPhysicalMaterial({ color: "#0b0c0d", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 })

function SideLaptop({ scale }: { scale: number }) {
  const { scene } = useGLTF(LAPTOP_URL)
  const clone = useMemo(() => {
    const c = scene.clone(true)
    for (const name of ["layer_cooling", "layer_board", "layer_battery"]) {
      const layer = c.getObjectByName(name)
      if (layer) layer.visible = false // tertutup dek; tidak perlu digambar
    }
    const screen = c.getObjectByName("screen") as Mesh | undefined
    if (screen) screen.material = offScreen
    const lid = c.getObjectByName("lid")
    if (lid) lid.rotation.x = -108 * DEG
    return c
  }, [scene])
  return <primitive object={clone} scale={scale} />
}

interface Side {
  /** Skala dari ukuran layar asli laptop yang diwakili (laptop uji = 14″). */
  scale: number
}

/**
 * Pedestal membelah jadi tiga. Pedestal samping mulai tersembunyi di dalam pedestal utama (lebih kecil dan lebih
 * rendah), meluncur keluar, lalu laptopnya turun mendarat. Diputar balik saat scroll ke atas.
 */
export function Showroom({ timeline, sides }: { timeline: Timeline; sides: readonly [Side, Side] }) {
  const refs = useRef<{ pedestal: Object3D | null; laptop: Object3D | null }[]>([
    { pedestal: null, laptop: null },
    { pedestal: null, laptop: null },
  ])
  const group = useRef<Object3D>(null)
  const live = useRef(timeline)
  useLayoutEffect(() => {
    live.current = timeline
  }, [timeline])

  useFrame(() => {
    const s = evalScalar(live.current.split, studioClock.p)
    if (group.current) group.current.visible = s > 0.001
    refs.current.forEach((r, i) => {
      const dir = i === 0 ? -1 : 1
      const slide = easeOut(clamp01(s / 0.7))
      const drop = easeOut(clamp01((s - 0.45) / 0.55))
      if (r.pedestal) {
        r.pedestal.position.set(dir * SIDE_X * slide, 0, SIDE_Z * slide)
      }
      if (r.laptop) {
        r.laptop.position.y = PEDESTAL_TOP * SIDE_SCALE + HOVER + (1 - drop) * DROP_FROM
        r.laptop.rotation.y = -dir * 18 * DEG // menghadap sedikit ke tengah
      }
    })
  })

  return (
    <group ref={group} visible={false}>
      {sides.map((side, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i].pedestal = el
          }}
        >
          <group scale={SIDE_SCALE}>
            <Pedestal pointer={false} />
          </group>
          <group
            ref={(el) => {
              refs.current[i].laptop = el
            }}
          >
            <SideLaptop scale={side.scale} />
          </group>
        </group>
      ))}
    </group>
  )
}
