"use client";

import { useFrame } from "@react-three/fiber";
import type { MotionValue } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  type Group,
  type InstancedMesh,
  MathUtils,
  type MeshBasicMaterial,
  Object3D,
  SRGBColorSpace,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createScreenTexture } from "./screen-texture";

/**
 * Laptop SPECO prosedural (docs/redesign/CREATIVE_DIRECTION.md §6): bodi grafit matte, tutup ber-pivot
 * di engsel, keyboard instanced, layar = tekstur UI SPECO. Dibangun dari bentuk dasar supaya tanpa aset;
 * pivot bernama sama (`lid`, `screen`) agar bisa diganti model .glb tanpa mengubah animasi.
 */

const W = 3;
const D = 2.05;
const BASE_H = 0.11;
const LID_T = 0.055;
const OPEN_ANGLE = MathUtils.degToRad(108);

const KEY_COLS = 14;
const KEY_ROWS = 5;

export interface PointerTarget {
  x: number;
  y: number;
}

interface SpecoLaptopProps {
  /** Progres scroll hero 0–1: membuka tutup, menyalakan layar, menggerakkan pose. */
  progress: MotionValue<number>;
  /** Posisi pointer ternormalisasi (−1…1); `null` menonaktifkan tilt (HP / reduced). */
  pointer: React.RefObject<PointerTarget | null>;
  /** Napas halus saat diam; dimatikan di mode low. */
  idleMotion: boolean;
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Bayangan kontak lembut: gradasi radial di bidang lantai (tanpa shadow map). */
function useContactShadowTexture() {
  return useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, "rgba(0,0,0,0.75)");
      g.addColorStop(0.55, "rgba(0,0,0,0.28)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, []);
}

/** Wordmark "SPECO" + titik amber, dicetak ke tekstur transparan untuk punggung tutup. */
function createLidMarkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const sans = getComputedStyle(document.documentElement).getPropertyValue("--font-jakarta").trim() || "system-ui";
    const paint = () => {
      ctx.clearRect(0, 0, 512, 144);
      ctx.fillStyle = "rgba(237,234,227,0.55)";
      ctx.font = `800 96px ${sans}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SPECO", 236, 76);
      ctx.beginPath();
      ctx.arc(440, 46, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#f2a93b";
      ctx.fill();
    };
    paint();
    document.fonts?.ready.then(() => {
      paint();
      texture.needsUpdate = true;
    });
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function SpecoLaptop({ progress, pointer, idleMotion }: SpecoLaptopProps) {
  const root = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const keys = useRef<InstancedMesh>(null);
  const screenMaterial = useRef<MeshBasicMaterial>(null);
  const mountedAt = useRef<number | null>(null);
  const tilt = useRef({ x: 0, y: 0 });

  const baseGeometry = useMemo(() => new RoundedBoxGeometry(W, BASE_H, D, 4, 0.05), []);
  const lidGeometry = useMemo(() => new RoundedBoxGeometry(W, LID_T, D, 4, 0.045), []);
  const screenTexture = useMemo(() => createScreenTexture(), []);
  const markTexture = useMemo(() => createLidMarkTexture(), []);
  const shadowTexture = useContactShadowTexture();
  const screenOff = useMemo(() => new Color("#050505"), []);
  const screenOn = useMemo(() => new Color("#ffffff"), []);

  useEffect(() => {
    const mesh = keys.current;
    if (!mesh) return;
    const dummy = new Object3D();
    const wellW = W * 0.84;
    const wellD = D * 0.4;
    const keyW = (wellW / KEY_COLS) * 0.82;
    const keyD = (wellD / KEY_ROWS) * 0.78;
    let i = 0;
    for (let r = 0; r < KEY_ROWS; r++) {
      for (let c = 0; c < KEY_COLS; c++) {
        const x = -wellW / 2 + (c + 0.5) * (wellW / KEY_COLS);
        const z = -D / 2 + 0.22 + (r + 0.5) * (wellD / KEY_ROWS);
        dummy.position.set(x, BASE_H + 0.006, z);
        dummy.scale.set(keyW, 0.012, keyD);
        dummy.updateMatrix();
        mesh.setMatrixAt(i++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(
    () => () => {
      baseGeometry.dispose();
      lidGeometry.dispose();
      screenTexture.dispose();
      shadowTexture.dispose();
      markTexture.dispose();
    },
    [baseGeometry, lidGeometry, screenTexture, shadowTexture, markTexture],
  );

  useFrame((state, delta) => {
    const group = root.current;
    const lidGroup = lid.current;
    if (!group || !lidGroup) return;
    const now = state.clock.elapsedTime;
    if (mountedAt.current === null) mountedAt.current = now;

    // Entrance: naik dari bawah + membesar halus (1,2 dtk, ease-out kubik).
    const intro = MathUtils.clamp((now - mountedAt.current) / 1.2, 0, 1);
    const introEase = 1 - Math.pow(1 - intro, 3);

    const p = progress.get();
    const open = smoothstep(0.06, 0.58, p);
    const glow = smoothstep(0.32, 0.66, p);

    lidGroup.rotation.x = MathUtils.damp(lidGroup.rotation.x, -open * OPEN_ANGLE, 9, delta);
    if (screenMaterial.current) screenMaterial.current.color.lerpColors(screenOff, screenOn, glow);

    // Pose: tiga perempat → hampir frontal saat terbuka; pointer menambah tilt kecil.
    const target = pointer.current;
    tilt.current.x = MathUtils.damp(tilt.current.x, target ? target.y * 0.1 : 0, 5, delta);
    tilt.current.y = MathUtils.damp(tilt.current.y, target ? target.x * 0.14 : 0, 5, delta);
    const breathe = idleMotion ? Math.sin(now * 0.55) * 0.025 : 0;

    group.rotation.y = MathUtils.lerp(-0.62, -0.2, open) + tilt.current.y + breathe;
    group.rotation.x = MathUtils.lerp(0.06, 0.1, open) + tilt.current.x;
    group.position.y = MathUtils.lerp(-0.45, 0, introEase) + MathUtils.lerp(0, -0.55, open);
    const scale = MathUtils.lerp(0.94, 1, introEase);
    group.scale.setScalar(scale);

    // Kamera mundur & turun saat tutup terbuka, supaya layar yang tegak tetap utuh di bingkai.
    // Layar potret (HP): bingkai sudah sempit, jadi kamera mundur lebih sedikit.
    const cam = state.camera;
    const portrait = state.size.width < state.size.height * 1.1;
    const farZ = portrait ? 10.4 : 12.2;
    cam.position.z = MathUtils.damp(cam.position.z, MathUtils.lerp(9.4, farZ, open), 6, delta);
    cam.position.y = MathUtils.damp(cam.position.y, MathUtils.lerp(2.6, 2.1, open), 6, delta);
    cam.lookAt(0, MathUtils.lerp(0.45, 0.6, open), 0);
  });

  return (
    <group ref={root} dispose={null}>
      {/* Bayangan kontak di lantai */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0.1]} scale={[W * 1.55, D * 1.7, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} opacity={0.9} />
      </mesh>

      {/* Bodi bawah */}
      <mesh geometry={baseGeometry} position={[0, BASE_H / 2, 0]}>
        <meshStandardMaterial color="#3b3d41" metalness={0.55} roughness={0.42} />
      </mesh>
      {/* Ceruk keyboard */}
      <mesh rotation-x={-Math.PI / 2} position={[0, BASE_H + 0.001, -D / 2 + 0.22 + D * 0.2]}>
        <planeGeometry args={[W * 0.87, D * 0.44]} />
        <meshStandardMaterial color="#1d1e20" roughness={0.8} metalness={0.2} />
      </mesh>
      <instancedMesh ref={keys} args={[undefined, undefined, KEY_COLS * KEY_ROWS]}>
        <boxGeometry />
        <meshStandardMaterial color="#121314" roughness={0.65} metalness={0.1} />
      </instancedMesh>
      {/* Trackpad */}
      <mesh rotation-x={-Math.PI / 2} position={[0, BASE_H + 0.001, D / 2 - 0.42]}>
        <planeGeometry args={[1, 0.56]} />
        <meshStandardMaterial color="#45474c" roughness={0.3} metalness={0.5} />
      </mesh>

      {/* Tutup: pivot di engsel belakang */}
      <group ref={lid} name="lid" position={[0, BASE_H, -D / 2]}>
        <mesh geometry={lidGeometry} position={[0, LID_T / 2, D / 2]}>
          <meshStandardMaterial color="#3b3d41" metalness={0.55} roughness={0.42} />
        </mesh>
        {/* Tanda SPECO terukir di punggung tutup: identitas objek saat tertutup */}
        <mesh rotation-x={-Math.PI / 2} position={[0, LID_T + 0.0012, D / 2]}>
          <planeGeometry args={[0.9, 0.9 * 0.28]} />
          <meshStandardMaterial map={markTexture} transparent metalness={0.7} roughness={0.25} depthWrite={false} />
        </mesh>
        {/* Bezel + layar menghadap ke bawah saat tertutup, ke depan saat terbuka */}
        <mesh rotation-x={Math.PI / 2} position={[0, -0.0012, D / 2]}>
          <planeGeometry args={[W * 0.96, D * 0.94]} />
          <meshBasicMaterial color="#0b0b0c" />
        </mesh>
        <mesh name="screen" rotation-x={Math.PI / 2} position={[0, -0.0025, D / 2 + 0.015]}>
          <planeGeometry args={[W * 0.9, W * 0.9 * (820 / 1280)]} />
          <meshBasicMaterial ref={screenMaterial} map={screenTexture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
