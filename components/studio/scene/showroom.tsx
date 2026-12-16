"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  type InstancedMesh,
  type Mesh,
  MeshPhysicalMaterial,
  Object3D,
} from "three";
import { studioClock } from "../clock";
import { evalScalar, type Timeline } from "../timeline/tracks";
import { FOOTPRINT_OPACITY, FootprintShadow } from "./footprint-shadow";
import { Pedestal, PEDESTAL_TOP } from "./pedestal";
import { LAPTOP_URL } from "./test-laptop";

const DEG = Math.PI / 180;
/** Section 03 (BLUEPRINT_V3 §3): dua pedestal samping, sedikit lebih kecil, di belakang garis pedestal utama. */
const SIDE_X = 0.6;
const SIDE_Z = -0.18;
const SIDE_SCALE = 0.86;
const HOVER = 0.06;
/** Laptop samping turun dari atas bingkai, bukan menembus logam pedestal. */
const DROP_FROM = 0.9;

const EXIT_X = 1.3;
const EXIT_Z = 0.5;

/** Rel ukur di depan dua laptop yang dibandingkan: satu skala untuk keduanya, tik tiap 1 cm, panjang tiap 10 cm. */
const RAIL = { from: -0.95, to: 0.35, z: 0.42 };
const RAIL_TICKS = Math.round((RAIL.to - RAIL.from) * 100) + 1;

function MeasuringRail({ railRef }: { railRef: React.Ref<Object3D> }) {
  const ticks = useRef<InstancedMesh>(null);
  const tickGeometry = useMemo(() => new BoxGeometry(1, 1, 1), []);
  const length = RAIL.to - RAIL.from;
  useLayoutEffect(() => {
    const mesh = ticks.current;
    if (!mesh) return;
    const helper = new Object3D();
    for (let i = 0; i < RAIL_TICKS; i++) {
      const long = i % 10 === 0;
      const mid = i % 5 === 0;
      const depth = long ? 0.03 : mid ? 0.018 : 0.01;
      helper.position.set(-length / 2 + i * 0.01, 0.0121, -0.02 + depth / 2);
      helper.scale.set(0.0012, 0.0004, depth);
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [length]);
  return (
    // Pivot di ujung kiri supaya rel "ditarik" dari kiri ke kanan.
    <group ref={railRef} position={[RAIL.from, 0, RAIL.z]} visible={false}>
      <group position={[length / 2, 0, 0]}>
        <mesh position={[0, 0.006, 0]} castShadow receiveShadow>
          <boxGeometry args={[length, 0.012, 0.05]} />
          <meshPhysicalMaterial color="#d1d3d2" metalness={1} roughness={0.3} />
        </mesh>
        <instancedMesh ref={ticks} args={[tickGeometry, undefined, RAIL_TICKS]}>
          <meshStandardMaterial color="#24272a" roughness={0.6} />
        </instancedMesh>
      </group>
    </group>
  );
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Layar mati (kaca gelap) untuk laptop pembanding: yang menyala hanya laptop uji di tengah. */
const offScreen = new MeshPhysicalMaterial({
  color: "#0b0c0d",
  roughness: 0.08,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
});

function SideLaptop({ scale }: { scale: number }) {
  const { scene } = useGLTF(LAPTOP_URL);
  const clone = useMemo(() => {
    const c = scene.clone(true);
    for (const name of ["layer_cooling", "layer_board", "layer_battery"]) {
      const layer = c.getObjectByName(name);
      if (layer) layer.visible = false; // tertutup dek; tidak perlu digambar
    }
    const screen = c.getObjectByName("screen") as Mesh | undefined;
    if (screen) screen.material = offScreen;
    const lid = c.getObjectByName("lid");
    if (lid) lid.rotation.x = -108 * DEG;
    return c;
  }, [scene]);
  return <primitive object={clone} scale={scale} />;
}

interface Side {
  /** Skala dari ukuran layar asli laptop yang diwakili (laptop uji = 14″). */
  scale: number;
}

/**
 * Pedestal membelah jadi tiga. Pedestal samping mulai tersembunyi di dalam pedestal utama (lebih kecil dan lebih
 * rendah), meluncur keluar, lalu laptopnya turun mendarat. Diputar balik saat scroll ke atas.
 */
export function Showroom({
  timeline,
  sides,
}: {
  timeline: Timeline;
  sides: readonly [Side, Side];
}) {
  const refs = useRef<{ pedestal: Object3D | null; laptop: Object3D | null }[]>(
    [
      { pedestal: null, laptop: null },
      { pedestal: null, laptop: null },
    ],
  );
  const group = useRef<Object3D>(null);
  const rail = useRef<Object3D>(null);
  const live = useRef(timeline);
  useLayoutEffect(() => {
    live.current = timeline;
  }, [timeline]);

  useFrame(() => {
    const p = studioClock.p;
    const s = evalScalar(live.current.split, p);
    // Section 04: pedestal kiri maju sejajar pedestal utama, pedestal kanan mundur keluar bingkai.
    const c = evalScalar(live.current.compare, p);
    if (group.current) group.current.visible = s > 0.001;
    refs.current.forEach((r, i) => {
      const dir = i === 0 ? -1 : 1;
      const slide = easeOut(clamp01(s / 0.7));
      const drop = easeOut(clamp01((s - 0.45) / 0.55));
      if (r.pedestal) {
        if (i === 0)
          r.pedestal.position.set(-SIDE_X * slide, 0, SIDE_Z * slide * (1 - c));
        else
          r.pedestal.position.set(
            SIDE_X * slide + c * EXIT_X,
            0,
            SIDE_Z * slide - c * EXIT_Z,
          );
        r.pedestal.visible = i === 0 || c < 0.98;
      }
      if (r.laptop) {
        r.laptop.position.y =
          PEDESTAL_TOP * SIDE_SCALE + HOVER + (1 - drop) * DROP_FROM;
        r.laptop.rotation.y = -dir * 18 * DEG * (1 - c); // menghadap sedikit ke tengah, lurus saat dibandingkan
      }
    });
    if (rail.current) {
      rail.current.visible = c > 0.001;
      rail.current.scale.x = Math.max(0.001, easeOut(c));
    }
  });

  return (
    <>
      <MeasuringRail railRef={rail} />
      <group ref={group} visible={false}>
        {sides.map((side, i) => (
          <group
            key={i}
            ref={(el) => {
              refs.current[i].pedestal = el;
            }}
          >
            <group scale={SIDE_SCALE}>
              <Pedestal pointer={false} />
            </group>
            <FootprintShadow
              position={[0, PEDESTAL_TOP * SIDE_SCALE + 0.0008, 0]}
              scale={side.scale * 1.13}
              opacity={FOOTPRINT_OPACITY * 0.75}
            />
            <group
              ref={(el) => {
                refs.current[i].laptop = el;
              }}
            >
              <SideLaptop scale={side.scale} />
            </group>
          </group>
        ))}
      </group>
    </>
  );
}
