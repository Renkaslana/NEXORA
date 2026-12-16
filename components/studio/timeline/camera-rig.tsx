"use client"

import { useFrame } from "@react-three/fiber"
import { useMemo } from "react"
import { PerspectiveCamera, Vector3 } from "three"
import { studioClock } from "../clock"
import { MonotoneSpline } from "./spline"
import type { Timeline } from "./tracks"

const WORLD_UP = new Vector3(0, 1, 0)
// Pada elevasi ~90° arah pandang sejajar Y, jadi up vector dialihkan ke −Z (atas layar = belakang bangku).
const OVERHEAD_UP = new Vector3(0, 0, -1)

/**
 * Kamera tunggal studio (PRODUCTION_BLUEPRINT §5): posisi, target, dan fov dari kurva monoton,
 * roll selalu 0. Membaca `studioClock.p` di setiap frame; tidak ada state React.
 */
export function CameraRig({ timeline }: { timeline: Timeline }) {

  const rig = useMemo(() => {
    const ps = timeline.camera.map((k) => k.p)
    return {
      position: new MonotoneSpline(
        ps,
        timeline.camera.map((k) => k.position),
      ),
      target: new MonotoneSpline(
        ps,
        timeline.camera.map((k) => k.target),
      ),
      fov: new MonotoneSpline(
        ps,
        timeline.camera.map((k) => [k.fov]),
      ),
      buf: [0, 0, 0],
      fovBuf: [0],
      pos: new Vector3(),
      tgt: new Vector3(),
      dir: new Vector3(),
      up: new Vector3(),
    }
  }, [timeline])

  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera
    const p = studioClock.p
    rig.position.at(p, rig.buf)
    rig.pos.set(rig.buf[0], rig.buf[1], rig.buf[2])
    rig.target.at(p, rig.buf)
    rig.tgt.set(rig.buf[0], rig.buf[1], rig.buf[2])

    // Elevasi = sudut arah pandang di bawah horizon. 70° → 88°: up vector berpindah halus dari Y ke −Z.
    rig.dir.subVectors(rig.tgt, rig.pos).normalize()
    const elevation = Math.asin(Math.min(1, Math.max(-1, -rig.dir.y))) * (180 / Math.PI)
    const blend = Math.min(1, Math.max(0, (elevation - 70) / 18))
    rig.up.copy(WORLD_UP).lerp(OVERHEAD_UP, blend).normalize()

    camera.position.copy(rig.pos)
    camera.up.copy(rig.up)
    camera.lookAt(rig.tgt)

    rig.fov.at(p, rig.fovBuf)
    let fov = rig.fovBuf[0]
    if (camera.aspect < timeline.designAspect) {
      // Pertahankan fov horizontal keyframe: tan(h/2) = tan(v/2) × aspek.
      const t = (Math.tan((fov * Math.PI) / 360) * timeline.designAspect) / camera.aspect
      fov = (Math.atan(t) * 360) / Math.PI
    }
    if (Math.abs(camera.fov - fov) > 1e-4) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  })

  return null
}
