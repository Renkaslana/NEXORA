"use client"

import { useLayoutEffect, useMemo, useRef } from "react"
import { BoxGeometry, type InstancedMesh, Object3D } from "three"
import { Turntable } from "./turntable"

const BENCH = { length: 4.8, depth: 0.6, thickness: 0.04 }
const RAIL = { length: 4.2, width: 0.03, z: 0.31, tickEvery: 0.05 }

/**
 * Bangku panjang + meja P1…P4 + rel ukur (blueprint §2). M1B: bentuk placeholder untuk menguji jalur kamera;
 * material dan plakat foto menyusul di M2.
 */
export function Bench({ tables }: { tables: number }) {
  const xs = [-1, 1, -2, 2].slice(0, tables)
  return (
    <group>
      <mesh position={[0, -BENCH.thickness / 2, 0]} receiveShadow>
        <boxGeometry args={[BENCH.length, BENCH.thickness, BENCH.depth]} />
        <meshStandardMaterial color="#dfe0e3" metalness={0.6} roughness={0.42} />
      </mesh>
      {xs.map((x) => (
        <Turntable key={x} position={[x, 0, 0]} />
      ))}
      <Rail />
    </group>
  )
}

function Rail() {
  const ticks = useRef<InstancedMesh>(null)
  const count = Math.round(RAIL.length / RAIL.tickEvery) + 1
  const geometry = useMemo(() => new BoxGeometry(1, 1, 1), [])

  useLayoutEffect(() => {
    const mesh = ticks.current
    if (!mesh) return
    const helper = new Object3D()
    for (let i = 0; i < count; i++) {
      const major = i % 10 === 0
      helper.position.set(-RAIL.length / 2 + i * RAIL.tickEvery, 0.0032, RAIL.z - RAIL.width / 2 + (major ? 0.009 : 0.005))
      helper.scale.set(0.0012, 0.0004, major ? 0.018 : 0.01)
      helper.updateMatrix()
      mesh.setMatrixAt(i, helper.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [count])

  return (
    <group>
      <mesh position={[0, 0.0015, RAIL.z]} receiveShadow>
        <boxGeometry args={[RAIL.length, 0.003, RAIL.width]} />
        <meshStandardMaterial color="#c9ccd1" metalness={1} roughness={0.3} />
      </mesh>
      <instancedMesh ref={ticks} args={[geometry, undefined, count]}>
        <meshStandardMaterial color="#121314" roughness={0.6} />
      </instancedMesh>
    </group>
  )
}
