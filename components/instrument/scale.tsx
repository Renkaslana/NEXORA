import { cn } from "cn"

/**
 * Skala ukur (docs/redesign/CREATIVE_DIRECTION.md §3, "elemen grafis yang diizinkan"): garis tick dengan jarum
 * yang menunjukkan nilai nyata. Bukan hiasan. Selalu ada minimal satu penanda.
 *
 * - `markers`: nilai yang ditunjuk. `pointer` (oranye) = kebutuhan/nilai unggul, `ink` = nilai utama,
 *   `muted` = pembanding.
 * - `range`: rentang wajar yang diarsir (mis. minimum–rekomendasi), opsional.
 * - Teks yang dibaca pembaca layar ada di `<p className="sr-only">`, karena gambar skala hanya visual.
 */

export type ScaleTone = "pointer" | "ink" | "muted"

export interface ScaleMarker {
  value: number
  label: string
  tone?: ScaleTone
}

interface ScaleProps {
  label: string
  min: number
  max: number
  markers: ScaleMarker[]
  range?: [number, number]
  /** Jumlah interval tick (default 20). Tick ke-5 lebih panjang. */
  ticks?: number
  format?: (value: number) => string
  /** Tampilkan nilai di kanan label (default: penanda pertama). */
  showValue?: boolean
  className?: string
}

const toneClass: Record<ScaleTone, string> = {
  pointer: "bg-pointer",
  ink: "bg-lab-ink",
  muted: "bg-lab-soft",
}

function pct(value: number, min: number, max: number) {
  if (max <= min) return 0
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

export function Scale({
  label,
  min,
  max,
  markers,
  range,
  ticks = 20,
  format = (v) => String(v),
  showValue = true,
  className,
}: ScaleProps) {
  const first = markers[0]
  const summary = markers.map((m) => `${m.label}: ${format(m.value)}`).join(", ")

  return (
    <div className={cn("font-lab text-lab-ink", className)}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <span className="text-sm font-medium">{label}</span>
        {showValue && first ? (
          <span className="font-lab-mono text-sm tabular-nums">{format(first.value)}</span>
        ) : null}
      </div>

      <div aria-hidden className="relative h-7">
        {/* rel */}
        <div className="absolute inset-x-0 top-3 h-1 rounded-full bg-alu-deep" />
        {range ? (
          <div
            className="absolute top-3 h-1 rounded-full bg-steel"
            style={{ left: `${pct(range[0], min, max)}%`, width: `${pct(range[1], min, max) - pct(range[0], min, max)}%` }}
          />
        ) : null}
        {/* tick */}
        <div className="absolute inset-x-0 top-5 flex justify-between">
          {Array.from({ length: ticks + 1 }, (_, i) => (
            <span key={i} className={cn("w-px bg-lab-soft/60", i % 5 === 0 ? "h-2" : "h-1")} />
          ))}
        </div>
        {/* jarum */}
        {markers.map((m, i) => (
          <span
            key={`${m.label}-${i}`}
            className={cn(
              "absolute top-0 h-[18px] w-[3px] -translate-x-1/2 rounded-full transition-[left] duration-500 ease-out motion-reduce:transition-none",
              toneClass[m.tone ?? "ink"],
            )}
            style={{ left: `${pct(m.value, min, max)}%` }}
          />
        ))}
      </div>

      {markers.length > 1 ? (
        <ul aria-hidden className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-lab-soft">
          {markers.map((m, i) => (
            <li key={`${m.label}-${i}`} className="flex items-center gap-1.5">
              <span className={cn("inline-block h-2.5 w-[3px] rounded-full", toneClass[m.tone ?? "ink"])} />
              {m.label} <span className="font-lab-mono tabular-nums text-lab-ink">{format(m.value)}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="sr-only">
        {label}. {summary}. Rentang {format(min)} sampai {format(max)}.
      </p>
    </div>
  )
}
