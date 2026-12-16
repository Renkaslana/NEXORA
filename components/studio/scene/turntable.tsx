"use client"

import { useLayoutEffect, useMemo, useRef } from "react"
import { BoxGeometry, type InstancedMesh, Matrix4, Object3D } from "three"

export const PLATE_RADIUS = 0.26
export const PLATE_HEIGHT = 0.035

const TICKS = 72 // satu tik per 5°

/** Meja putar putih satin dengan cincin skala derajat (blueprint §3.2). Isi (laptop) masuk sebagai children. */
export function Turntable({
  position = [0, 0, 0],
  groupRef,
  children,
}: {
  position?: [number, number, number]
  groupRef?: React.Ref<Object3D>
  children?: React.ReactNode
}) {
  const ticks = useRef<InstancedMesh>(null)
  const tickGeometry = useMemo(() => new BoxGeometry(1, 1, 1), [])

  useLayoutEffect(() => {
    const mesh = ticks.current
    if (!mesh) return
    const helper = new Object3D()
    const m = new Matrix4()
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * Math.PI * 2
      const long = i % 6 === 0
      const length = long ? 0.012 : 0.006
      const r = PLATE_RADIUS - 0.012 - length / 2
      helper.position.set(Math.cos(a) * r, PLATE_HEIGHT + 0.0002, Math.sin(a) * r)
      helper.rotation.set(0, -a, 0)
      helper.scale.set(length, 0.0004, 0.0009)
      helper.updateMatrix()
      m.copy(helper.matrix)
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  return (
    <group position={position}>
      <group ref={groupRef}>
        <mesh position={[0, PLATE_HEIGHT / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[PLATE_RADIUS, PLATE_RADIUS, PLATE_HEIGHT, 96]} />
          <meshStandardMaterial color="#fafafa" roughness={0.45} />
        </mesh>
        <instancedMesh ref={ticks} args={[tickGeometry, undefined, TICKS]}>
          <meshStandardMaterial color="#9a9ea5" roughness={0.5} />
        </instancedMesh>
        <group position={[0, PLATE_HEIGHT, 0]}>{children}</group>
      </group>
    </group>
  )
}
