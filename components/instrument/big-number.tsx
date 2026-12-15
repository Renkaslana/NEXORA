"use client"

import * as React from "react"
import { animate, useInView, useReducedMotion } from "motion/react"
import { cn } from "cn"

/**
 * Angka besar (docs/redesign/ANIMATION_BLUEPRINT.md §5): angka adalah elemen grafis utama halaman instrumen.
 * Count-up 900 ms saat pertama terlihat; dengan reduced motion langsung nilai akhir. Teks akhir selalu ada
 * di DOM sejak render server (SEO & pembaca layar), animasi hanya menimpa isi visualnya.
 */

interface BigNumberProps {
  value: number
  label: string
  unit?: string
  format?: (value: number) => string
  tone?: "ink" | "pointer"
  size?: "md" | "lg" | "xl"
  className?: string
}

const sizeClass = {
  md: "text-4xl sm:text-5xl",
  lg: "text-5xl sm:text-7xl",
  xl: "text-6xl sm:text-8xl",
}

export function BigNumber({
  value,
  label,
  unit,
  format = (v) => Math.round(v).toLocaleString("id-ID"),
  tone = "ink",
  size = "lg",
  className,
}: BigNumberProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: "-10% 0px" })
  const reduce = useReducedMotion()
  const formatRef = React.useRef(format)

  React.useEffect(() => {
    formatRef.current = format
  })

  React.useEffect(() => {
    const el = ref.current
    if (!el || !inView || reduce) return
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = formatRef.current(v)
      },
    })
    return () => controls.stop()
  }, [inView, reduce, value])

  return (
    <div className={cn("font-lab", className)}>
      <p className="text-sm text-lab-soft">{label}</p>
      <p className={cn("font-lab-mono font-medium leading-none tracking-tight tabular-nums", sizeClass[size], tone === "pointer" ? "text-pointer-text" : "text-lab-ink")}>
        <span ref={ref}>{format(value)}</span>
        {unit ? <span className="ml-1 text-[0.45em] text-lab-soft">{unit}</span> : null}
      </p>
    </div>
  )
}
