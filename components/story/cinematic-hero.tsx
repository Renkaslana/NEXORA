"use client";

import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { PointerTarget } from "@/components/stage/laptop/speco-laptop";
import { LaptopStatic } from "@/components/stage/laptop-static";
import { useStageQuality } from "@/components/stage/quality";
import type { StoryLine } from "@/lib/api";
import { EASE_OUT } from "@/lib/motion";
import { MagneticLink } from "./magnetic-link";
import { StoryTranslator } from "./story-translator";

// Bundle 3D dimuat setelah teks hero tampil (headline = LCP), hanya di klien.
const StageCanvas = dynamic(() => import("@/components/stage/stage-canvas"), { ssr: false });

/**
 * Hero sinematik "Ceritakan harimu." (COPY-LANDING §2, ANIMATION_BLUEPRINT §1.1).
 * Section setinggi 2,6 layar dengan panggung sticky: scroll membuka tutup laptop dan menyalakan layarnya,
 * teks hero mundur, lalu keterangan layar muncul. Pointer memiringkan laptop sedikit (mouse saja).
 */
export function CinematicHero({ lines }: { lines: StoryLine[] }) {
  const section = useRef<HTMLElement>(null);
  const pointer = useRef<PointerTarget | null>(null);
  const quality = useStageQuality();
  const isStatic = quality === "static";
  const [onScreen, setOnScreen] = useState(true);
  const [stageReady, setStageReady] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setScrolled(v > 0.03));

  const headlineY = useTransform(scrollYProgress, [0.28, 0.8], [0, -90]);
  const headlineOpacity = useTransform(scrollYProgress, [0.28, 0.72], [1, 0.16]);
  const translatorOpacity = useTransform(scrollYProgress, [0.18, 0.4], [1, 0]);
  const captionOpacity = useTransform(scrollYProgress, [0.62, 0.8], [0, 1]);
  const captionY = useTransform(scrollYProgress, [0.62, 0.8], [16, 0]);
  // Transisi ke Bab 1: panggung meredup ke gelap pekat di ujung hero, laptop "mundur ke bayangan".
  const dimOpacity = useTransform(scrollYProgress, [0.86, 1], [0, 1]);

  // Render 3D hanya saat hero terlihat.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Tilt pointer: hanya mouse di mode high.
  useEffect(() => {
    if (quality !== "high") return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    const onLeave = () => {
      pointer.current = null;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [quality]);

  const words = ["Ceritakan", "harimu."];
  const reduced = isStatic;

  return (
    <section
      ref={section}
      aria-labelledby="hero-title"
      className={isStatic ? "relative bg-stage text-chalk" : "relative h-[260svh] bg-stage text-chalk"}
    >
      <div className={isStatic ? "relative" : "sticky top-0 h-svh overflow-hidden"}>
        {/* Panggung: laptop di kanan (desktop) / atas (HP) */}
        <div
          className={
            isStatic
              ? "mx-auto max-w-xl px-6 pt-28"
              : "absolute inset-x-0 top-12 h-[40svh] lg:inset-y-0 lg:top-0 lg:right-0 lg:left-[34%] lg:h-full"
          }
        >
          {quality === null ? null : isStatic ? (
            <LaptopStatic />
          ) : (
            <motion.div
              className="h-full w-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: stageReady ? 1 : 0 }}
              transition={{ duration: 0.9, ease: EASE_OUT }}
            >
              <StageCanvas
                progress={scrollYProgress}
                pointer={pointer}
                quality={quality}
                active={onScreen}
                onReady={() => setStageReady(true)}
              />
            </motion.div>
          )}
        </div>

        {/* Teks hero */}
        <div
          className={
            isStatic
              ? "relative mx-auto max-w-7xl px-6 pt-10 pb-24"
              : "relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-start px-6 pt-[52svh] lg:justify-center lg:pt-0"
          }
        >
          <motion.div style={isStatic ? undefined : { y: headlineY, opacity: headlineOpacity }} className="max-w-xl">
            <motion.p
              className="font-mono text-xs tracking-[0.25em] text-chalk-muted uppercase"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.1 }}
            >
              Spec for You
            </motion.p>

            <h1 id="hero-title" className="mt-3 font-serif text-[2.75rem] leading-[0.95] tracking-tight sm:mt-5 sm:text-7xl lg:text-[5.5rem]">
              <span className="block">
                {words.map((word, i) => (
                  <motion.span
                    key={word}
                    className="mr-[0.22em] inline-block"
                    initial={reduced ? false : { opacity: 0, y: "0.4em" }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.25 + i * 0.09 }}
                  >
                    {word}
                  </motion.span>
                ))}
              </span>
              <motion.span
                className="mt-2 block text-[0.62em] leading-[1.05] text-chalk/90"
                initial={reduced ? false : { opacity: 0, y: "0.4em" }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.5 }}
              >
                <span className="italic">Kami terjemahkan jadi </span>
                <span className="font-mono text-[0.78em] tracking-tight text-signal not-italic">spek.</span>
              </motion.span>
            </h1>

            <motion.p
              className="mt-6 hidden max-w-md text-base leading-relaxed text-chalk/80 sm:block sm:text-lg"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.7 }}
            >
              SPECO membaca apa yang kamu kerjakan setiap hari, lalu menunjukkan laptop yang benar-benar cocok —
              lengkap dengan alasannya.
            </motion.p>

            <motion.div
              className="mt-6 flex flex-wrap items-center gap-2 sm:mt-8 sm:gap-3"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.82 }}
            >
              <MagneticLink
                href="/rekomendasi/budget"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-signal px-6 font-semibold text-ink transition-colors duration-150 hover:bg-signal-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal active:scale-[0.97]"
              >
                Mulai ceritamu
                <span aria-hidden>→</span>
              </MagneticLink>
              <a
                href="#bab-bising"
                className="inline-flex h-12 items-center rounded-full px-5 font-medium text-chalk/85 underline-offset-4 transition-colors hover:text-chalk hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
              >
                Lihat cara kerjanya
              </a>
            </motion.div>
          </motion.div>

          <motion.div
            className="mt-6 max-w-xl border-t border-chalk/10 pt-4 sm:mt-10 sm:pt-5"
            style={isStatic ? undefined : { opacity: translatorOpacity }}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.1 }}
          >
            <StoryTranslator lines={lines} reduced={reduced} paused={!onScreen || scrolled} />
          </motion.div>
        </div>

        {!isStatic && (
          <>
            {/* Keterangan saat layar menyala */}
            <motion.p
              style={{ opacity: captionOpacity, y: captionY }}
              className="pointer-events-none absolute right-6 bottom-10 z-10 max-w-[18rem] text-right font-mono text-xs leading-relaxed text-chalk-muted lg:right-12"
            >
              Layar menyala dengan pertanyaan pertamamu.
              <br />
              <span className="text-chalk">5 pertanyaan · 2 menit</span>
            </motion.p>

            <motion.div aria-hidden style={{ opacity: dimOpacity }} className="pointer-events-none absolute inset-0 z-20 bg-stage" />

            {/* Petunjuk scroll */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 lg:flex"
              animate={{ opacity: scrolled ? 0 : 1 }}
              transition={{ duration: 0.3 }}
            >
              <span className="font-mono text-[11px] tracking-[0.2em] text-chalk-muted uppercase">Gulir untuk membuka</span>
              <span className="relative h-10 w-px overflow-hidden bg-chalk/15">
                <motion.span
                  className="absolute inset-x-0 top-0 h-4 bg-signal"
                  animate={{ y: [-16, 40] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                />
              </span>
            </motion.div>
          </>
        )}
      </div>
    </section>
  );
}
