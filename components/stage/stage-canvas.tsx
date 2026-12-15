"use client";

import { Canvas, useThree } from "@react-three/fiber";
import type { MotionValue } from "motion/react";
import { useEffect } from "react";
import { PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { type PointerTarget, SpecoLaptop } from "./laptop/speco-laptop";
import type { StageQuality } from "./quality";

/**
 * Panggung 3D hero: satu Canvas, satu laptop, cahaya studio (key hangat, rim amber merek, fill tipis).
 * Lensa panjang (fov 24) supaya terasa seperti foto produk, bukan game. Dimuat dinamis oleh hero.
 */

/** Pantulan lembut untuk logam tanpa memuat file HDR (RoomEnvironment bawaan three). */
function StudioEnvironment() {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [get]);
  return null;
}

interface StageCanvasProps {
  progress: MotionValue<number>;
  pointer: React.RefObject<PointerTarget | null>;
  quality: Exclude<StageQuality, "static">;
  /** Hentikan render saat panggung di luar layar. */
  active: boolean;
  onReady?: () => void;
}

export default function StageCanvas({ progress, pointer, quality, active, onReady }: StageCanvasProps) {
  return (
    <Canvas
      aria-hidden
      frameloop={active ? "always" : "never"}
      dpr={quality === "high" ? [1, 1.75] : 1}
      gl={{ antialias: quality === "high", alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 24, position: [0, 2.6, 9.4], near: 0.1, far: 50 }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 0.55, 0);
        onReady?.();
      }}
    >
      <StudioEnvironment />
      <ambientLight intensity={0.18} />
      {/* Key light hangat dari kiri atas */}
      <directionalLight position={[-4, 6, 4]} intensity={2.4} color="#ffe3c4" />
      {/* Rim light amber (warna merek) dari belakang kanan: memisahkan siluet dari panggung */}
      <directionalLight position={[3.5, 2.2, -4.5]} intensity={2.2} color="#f2a93b" />
      {/* Fill dingin tipis supaya sisi gelap tidak mati */}
      <directionalLight position={[4, 1, 3]} intensity={0.35} color="#c9d4e0" />
      <SpecoLaptop progress={progress} pointer={pointer} idleMotion={quality === "high"} />
    </Canvas>
  );
}
