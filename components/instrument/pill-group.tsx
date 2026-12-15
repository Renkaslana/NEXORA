"use client"

import * as React from "react"
import { cn } from "cn"

/**
 * Grup pil pilihan tunggal (profil, urutan). Pola ARIA radiogroup: satu tab stop, ←/→ (atau ↑/↓) memindah
 * pilihan, Home/End ke ujung. Pil aktif = hitam; oranye hanya untuk fokus (cincin), sesuai aturan oranye
 * sebagai penunjuk. Target sentuh 44 px.
 */

export interface PillOption<T extends string> {
  id: T
  label: string
}

interface PillGroupProps<T extends string> {
  label: string
  options: PillOption<T>[]
  value: T
  onValueChange: (value: T) => void
  /** Baris geser horizontal di layar sempit (default true). */
  scrollable?: boolean
  className?: string
}

export function PillGroup<T extends string>({
  label,
  options,
  value,
  onValueChange,
  scrollable = true,
  className,
}: PillGroupProps<T>) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])

  function move(index: number) {
    const next = (index + options.length) % options.length
    onValueChange(options[next].id)
    refs.current[next]?.focus()
  }

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault()
        move(index + 1)
        break
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault()
        move(index - 1)
        break
      case "Home":
        event.preventDefault()
        move(0)
        break
      case "End":
        event.preventDefault()
        move(options.length - 1)
        break
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "font-lab flex gap-2",
        scrollable ? "-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" : "flex-wrap",
        className,
      )}
    >
      {options.map((option, index) => {
        const selected = option.id === value
        return (
          <button
            key={option.id}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(option.id)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              "h-11 shrink-0 rounded-full px-5 text-sm font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pointer",
              selected ? "bg-lab-ink text-white" : "bg-plate text-lab-ink hover:bg-white",
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
