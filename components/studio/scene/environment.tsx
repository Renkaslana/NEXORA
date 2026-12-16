"use client"

import { useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import { BufferGeometry, Float32BufferAttribute, PMREMGenerator } from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import type { StudioQuality } from "../quality"

/** Pantulan lembut untuk aluminium tanpa memuat file HDR (RoomEnvironment bawaan three). */
function StudioReflections() {
  const get = useThree((s) => s.get)
  useEffect(() => {
    const { gl, scene } = get()
    const pmrem = new PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.7
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [get])
  return null
}

const FLOOR_Y = -0.04 // bangku setebal 4 cm berdiri di lantai, permukaannya di y = 0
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
      <color attach="background" args={["#e9eaec"]} />
      <StudioReflections />
      <hemisphereLight args={["#ffffff", "#d9dade", 0.55]} />
      {/* Key light hangat kiri atas (blueprint Adegan 1) */}
      <directionalLight
        position={[-2, 3, 2]}
        intensity={1.6}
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
        <meshStandardMaterial color="#e9eaec" roughness={0.9} />
      </mesh>
    </>
  )
}
