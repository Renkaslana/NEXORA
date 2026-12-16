"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  DataTexture,
  type InstancedMesh,
  LatheGeometry,
  Matrix4,
  Object3D,
  RepeatWrapping,
  Vector2,
} from "three";

/** Pedestal logam dua tingkat (BLUEPRINT_V3 §2): benang merah seluruh landing. */
export const PEDESTAL_RADIUS = 0.3;
export const PEDESTAL_TOP_RADIUS = 0.26;
export const PEDESTAL_TOP = 0.044;

const TICKS = 72; // satu tik per 5°

/** Profil [jari-jari, tinggi] dari pusat bawah ke pusat atas, dengan tepi miring 4 mm dan satu alur. */
const PROFILE: [number, number][] = [
  [0, 0],
  [0.296, 0],
  [0.3, 0.004],
  [0.3, 0.01],
  [0.297, 0.0108],
  [0.297, 0.0122],
  [0.3, 0.013],
  [0.3, 0.018],
  [0.296, 0.022],
  [0.26, 0.022],
  [0.26, 0.04],
  [0.256, 0.044],
  [0, 0.044],
];

/**
 * Tekstur kasar 1×256 berupa garis acak. Pada LatheGeometry, v berjalan di sepanjang profil, jadi garis
 * horizontal menjadi cincin konsentris di permukaan atas: kesan aluminium sikat melingkar tanpa file gambar.
 */
function brushedRoughness() {
  const h = 256;
  const data = new Uint8Array(4 * h);
  let v = 0.5;
  for (let i = 0; i < h; i++) {
    v = Math.min(1, Math.max(0, v * 0.6 + Math.random() * 0.4));
    const g = Math.round(40 + v * 22); // kasar 0,16–0,24: dipoles, serat tetap terlihat (lighting pass)
    data.set([g, g, g, 255], i * 4);
  }
  const t = new DataTexture(data, 1, h);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(1, 24);
  t.needsUpdate = true;
  return t;
}

export function Pedestal({
  children,
  groupRef,
  ticksRef,
  pointer = true,
}: {
  children?: React.ReactNode;
  groupRef?: React.Ref<Object3D>;
  /** Grup cincin skala + tik oranye; section 05 menyembunyikannya saat cincin "terangkat" jadi instrumen. */
  ticksRef?: React.Ref<Object3D>;
  /** Tik oranye hanya di pedestal utama. */
  pointer?: boolean;
}) {
  const ticks = useRef<InstancedMesh>(null);
  const geometry = useMemo(
    () =>
      new LatheGeometry(
        PROFILE.map(([r, y]) => new Vector2(r, y)),
        128,
      ),
    [],
  );
  const roughness = useMemo(() => brushedRoughness(), []);
  const tickGeometry = useMemo(() => new BoxGeometry(1, 1, 1), []);

  useLayoutEffect(() => {
    const mesh = ticks.current;
    if (!mesh) return;
    const helper = new Object3D();
    const m = new Matrix4();
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * Math.PI * 2;
      const long = i % 6 === 0;
      const length = long ? 0.012 : 0.006;
      const r = PEDESTAL_TOP_RADIUS - 0.01 - length / 2;
      helper.position.set(
        Math.cos(a) * r,
        PEDESTAL_TOP + 0.0002,
        Math.sin(a) * r,
      );
      helper.rotation.set(0, -a, 0);
      helper.scale.set(length, 0.0004, 0.0009);
      helper.updateMatrix();
      m.copy(helper.matrix);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group ref={groupRef}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#d1d3d2"
          metalness={1}
          roughness={1}
          roughnessMap={roughness}
          envMapIntensity={1.25}
        />
      </mesh>
      {/* Cincin oranye solid di alur samping (DECISIONS "Polish visual landing"): sedikit memancar agar terbaca
          seperti garis lampu, tanpa bloom atau halo (aturan no-glow). Hanya pedestal utama. */}
      {pointer ? (
        <mesh position={[0, 0.0115, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.2982, 0.0021, 10, 192]} />
          <meshStandardMaterial color="#ff6a1a" emissive="#ff6a1a" emissiveIntensity={0.65} roughness={0.35} />
        </mesh>
      ) : null}
      <group ref={ticksRef}>
        <instancedMesh ref={ticks} args={[tickGeometry, undefined, TICKS]}>
          <meshStandardMaterial color="#6f767a" roughness={0.5} />
        </instancedMesh>
        {/* Satu tik oranye menghadap depan: penunjuk yang nanti menjadi jarum instrumen anggaran (section 05). */}
        {pointer ? (
          <mesh
            position={[0, PEDESTAL_TOP + 0.0003, PEDESTAL_TOP_RADIUS - 0.02]}
          >
            <boxGeometry args={[0.0018, 0.0006, 0.02]} />
            <meshStandardMaterial color="#ff6a1a" roughness={0.4} />
          </mesh>
        ) : null}
      </group>
      {children}
    </group>
  );
}
