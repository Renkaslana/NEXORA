"use client";

import { type MotionValue, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/**
 * Bab 1 "Bising" (COPY-LANDING §3, ANIMATION_BLUEPRINT §1.2 + BLUEPRINT_REVIEW §2):
 * pertanyaan bermunculan di berbagai kedalaman sesuai scroll, lalu semuanya lenyap serentak — hening —
 * dan kalimat penutup menyala kata per kata. Maks. 12 pertanyaan, tanpa getar.
 */

/** Posisi (persen layar), ukuran, dan kedalaman tiap pertanyaan. Disusun tangan supaya tidak menumpuk. */
const LAYOUT = [
  { left: 8, top: 14, size: "text-2xl", depth: 1 },
  { left: 58, top: 10, size: "text-lg", depth: 0.55 },
  { left: 30, top: 30, size: "text-3xl", depth: 1 },
  { left: 66, top: 34, size: "text-xl", depth: 0.7 },
  { left: 6, top: 48, size: "text-lg", depth: 0.5 },
  { left: 42, top: 52, size: "text-2xl", depth: 0.85 },
  { left: 70, top: 60, size: "text-base", depth: 0.45 },
  { left: 14, top: 70, size: "text-xl", depth: 0.65 },
  { left: 48, top: 76, size: "text-lg", depth: 0.5 },
  { left: 74, top: 82, size: "text-xl", depth: 0.75 },
  { left: 24, top: 88, size: "text-base", depth: 0.4 },
  { left: 56, top: 22, size: "text-base", depth: 0.4 },
] as const;

const APPEAR_END = 0.5;
const SILENCE_START = 0.58;
const SILENCE_END = 0.63;

function Question({
  text,
  index,
  total,
  progress,
}: {
  text: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const spot = LAYOUT[index % LAYOUT.length];
  const appearAt = (index / total) * APPEAR_END;
  const opacity = useTransform(
    progress,
    [appearAt, appearAt + 0.05, SILENCE_START, SILENCE_END],
    [0, spot.depth, spot.depth, 0],
  );
  const y = useTransform(progress, [appearAt, appearAt + 0.08], [18, 0]);
  const scale = useTransform(progress, [0, 1], [0.92 + spot.depth * 0.08, 1 + spot.depth * 0.06]);

  return (
    <motion.p
      aria-hidden
      style={{ left: `${spot.left}%`, top: `${spot.top}%`, opacity, y, scale }}
      className={`absolute max-w-[18rem] font-serif leading-tight text-chalk italic ${spot.size} ${index >= 8 ? "hidden sm:block" : ""}`}
    >
      “{text}”
    </motion.p>
  );
}

function Word({ word, index, total, progress }: { word: string; index: number; total: number; progress: MotionValue<number> }) {
  const start = 0.66 + (index / total) * 0.2;
  const opacity = useTransform(progress, [start, start + 0.05], [0, 1]);
  const y = useTransform(progress, [start, start + 0.05], ["0.25em", "0em"]);
  return (
    <motion.span style={{ opacity, y }} className="mr-[0.24em] inline-block">
      {word}
    </motion.span>
  );
}

export function NoiseChapter({
  questions,
  resolution,
}: {
  questions: string[];
  resolution: { first: string; second: string };
}) {
  const section = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const firstWords = resolution.first.split(" ");
  const secondWords = resolution.second.split(" ");
  const allWords = firstWords.length + secondWords.length;

  if (reduced) {
    return (
      <section id="bab-bising" aria-labelledby="bab-bising-title" className="bg-stage px-6 py-28 text-chalk">
        <div className="mx-auto max-w-4xl">
          <ul className="grid gap-3 font-serif text-xl text-chalk/70 italic sm:grid-cols-2">
            {questions.slice(0, 6).map((q) => (
              <li key={q}>“{q}”</li>
            ))}
          </ul>
          <h2 id="bab-bising-title" className="mt-16 font-serif text-5xl leading-tight sm:text-6xl">
            {resolution.first}
            <span className="block text-signal italic">{resolution.second}</span>
          </h2>
        </div>
      </section>
    );
  }

  return (
    <section id="bab-bising" ref={section} aria-labelledby="bab-bising-title" className="relative h-[240svh] bg-stage text-chalk">
      <div className="sticky top-0 h-svh overflow-hidden">
        <p className="absolute top-8 left-6 z-10 font-mono text-[11px] tracking-[0.25em] text-chalk-muted uppercase lg:left-12">
          01 — Bising
        </p>
        <div className="absolute inset-0 mx-auto max-w-7xl">
          {questions.map((q, i) => (
            <Question key={q} text={q} index={i} total={questions.length} progress={scrollYProgress} />
          ))}
        </div>

        <div className="relative z-10 flex h-full items-center justify-center px-6">
          <h2 id="bab-bising-title" className="max-w-5xl text-center font-serif text-[2.5rem] leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl">
            <span className="block">
              {firstWords.map((w, i) => (
                <Word key={`a-${w}-${i}`} word={w} index={i} total={allWords} progress={scrollYProgress} />
              ))}
            </span>
            <span className="mt-2 block text-signal italic">
              {secondWords.map((w, i) => (
                <Word key={`b-${w}-${i}`} word={w} index={firstWords.length + i} total={allWords} progress={scrollYProgress} />
              ))}
            </span>
          </h2>
        </div>
      </div>
    </section>
  );
}
