"use client";

import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { EASE_OUT } from "@/lib/motion";

/**
 * Header melayang untuk halaman Panggung (CREATIVE_DIRECTION §7): transparan di atas panggung,
 * memadat (latar panggung + garis bawah) setelah mulai scroll. Tanpa kaca buram.
 */
export function StoryHeader() {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setSolid(v > 24));

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.15 }}
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid ? "border-b border-chalk/10 bg-stage/95" : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6">
        <Link href="/prototipe" aria-label="SPECO — beranda" className="flex items-center">
          <Image src="/brand/speco-logo-white.png" alt="SPECO" width={110} height={40} priority className="h-7 w-auto" />
        </Link>
        <nav aria-label="Utama" className="hidden items-center gap-7 text-sm text-chalk/75 md:flex">
          <a href="#bab-bising" className="transition-colors hover:text-chalk">Cara kerja</a>
          <Link href="/katalog" className="transition-colors hover:text-chalk">Katalog</Link>
          <Link href="/bandingkan" className="transition-colors hover:text-chalk">Bandingkan</Link>
        </nav>
        <Link
          href="/rekomendasi/budget"
          className="inline-flex h-10 items-center rounded-full border border-chalk/20 px-4 text-sm font-medium text-chalk transition-colors hover:border-signal hover:text-signal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
        >
          Mulai ceritamu
        </Link>
      </div>
    </motion.header>
  );
}
