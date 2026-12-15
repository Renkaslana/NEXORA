"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { StoryLine } from "@/lib/api";
import { EASE_OUT } from "@/lib/motion";

/**
 * "Kata → angka" (CREATIVE_DIRECTION §3): kalimat cerita diketik dalam serif, lalu huruf-hurufnya
 * di-scramble menjadi spek mono yang terbang ke arah laptop. Inti konsep "Kamu, dalam angka".
 * Berhenti saat tidak terlihat; dengan `reduced` langsung menampilkan hasil tanpa animasi.
 */

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789·";
const TYPE_MS = 38;
const HOLD_MS = 700;
const SCRAMBLE_MS = 520;
const SHOW_SPECS_MS = 2100;

type Phase = "typing" | "scramble" | "specs";

interface StoryTranslatorProps {
  lines: StoryLine[];
  reduced: boolean;
  /** Jeda putaran (mis. saat hero di luar layar). */
  paused: boolean;
}

export function StoryTranslator({ lines, reduced, paused }: StoryTranslatorProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const [text, setText] = useState("");
  const timer = useRef<number | null>(null);
  const line = lines[index];

  useEffect(() => {
    if (reduced || paused) return;
    const clear = () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };

    if (phase === "typing") {
      let i = 0;
      const step = () => {
        i += 1;
        setText(line.story.slice(0, i));
        if (i < line.story.length) timer.current = window.setTimeout(step, TYPE_MS);
        else timer.current = window.setTimeout(() => setPhase("scramble"), HOLD_MS);
      };
      timer.current = window.setTimeout(step, TYPE_MS);
    } else if (phase === "scramble") {
      const target = line.specs.join(" · ");
      const start = performance.now();
      const tick = () => {
        const t = Math.min((performance.now() - start) / SCRAMBLE_MS, 1);
        const settled = Math.floor(t * target.length);
        let out = "";
        for (let c = 0; c < target.length; c++) {
          if (c < settled || target[c] === " ") out += target[c];
          else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        setText(out);
        if (t < 1) timer.current = window.setTimeout(tick, 32);
        else setPhase("specs");
      };
      timer.current = window.setTimeout(tick, 0);
    } else {
      timer.current = window.setTimeout(() => {
        setText("");
        setPhase("typing");
        setIndex((n) => (n + 1) % lines.length);
      }, SHOW_SPECS_MS);
    }
    return clear;
  }, [phase, line, lines.length, reduced, paused]);

  if (reduced) {
    return (
      <div className="space-y-3">
        <p className="font-serif text-xl text-chalk/80 italic">“{lines[0].story}”</p>
        <SpecChips specs={lines[0].specs} />
      </div>
    );
  }

  return (
    <div className="min-h-[5.5rem]" aria-live="off">
      <p className="sr-only">
        Contoh: “{line.story}” diterjemahkan menjadi {line.specs.join(", ")}.
      </p>
      <div aria-hidden className="flex items-start gap-3">
        <span className="mt-2 font-mono text-[11px] tracking-[0.2em] text-chalk-muted uppercase">
          {phase === "typing" ? "Cerita" : "Spek"}
        </span>
        <div className="min-h-[3rem] flex-1">
          {phase === "specs" ? (
            <AnimatePresence mode="popLayout">
              <SpecChips key={index} specs={line.specs} flyOut />
            </AnimatePresence>
          ) : (
            <p
              className={
                phase === "typing"
                  ? "font-serif text-[1.375rem] leading-snug text-chalk italic sm:text-2xl"
                  : "font-mono text-lg tracking-tight text-signal sm:text-xl"
              }
            >
              {phase === "typing" ? `“${text}` : text}
              {phase === "typing" && <span className="ml-0.5 inline-block h-[1em] w-px translate-y-1 animate-pulse bg-signal" />}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function SpecChips({ specs, flyOut = false }: { specs: string[]; flyOut?: boolean }) {
  return (
    <motion.ul className="flex flex-wrap gap-2" exit={{ opacity: 0 }}>
      {specs.map((spec, i) => (
        <motion.li
          key={spec}
          className="rounded-full border border-chalk/15 bg-stage-raised px-3.5 py-1.5 font-mono text-sm text-chalk"
          initial={flyOut ? { opacity: 0, y: 8 } : false}
          animate={
            flyOut
              ? {
                  opacity: [0, 1, 1, 0],
                  y: [8, 0, 0, -6],
                  x: [0, 0, 0, 120],
                  transition: { duration: SHOW_SPECS_MS / 1000, times: [0, 0.18, 0.7, 1], delay: i * 0.07, ease: EASE_OUT },
                }
              : undefined
          }
        >
          {spec}
        </motion.li>
      ))}
    </motion.ul>
  );
}
