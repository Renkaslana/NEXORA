import { cn } from "cn"

/**
 * Readout (docs/redesign/PRODUCTION_BLUEPRINT.md §4, adegan 1–2): titik oranye + label + angka. Hanya untuk
 * fakta nyata, maksimal tiga per layar. `dimmed` dipakai untuk readout yang sudah lewat (opacity 40%).
 * Garis penunjuk ke objek 3D digambar oleh scene, bukan oleh komponen ini.
 */

interface ReadoutProps {
  label: string
  value: string
  hint?: string
  dimmed?: boolean
  align?: "start" | "end"
  className?: string
}

export function Readout({ label, value, hint, dimmed = false, align = "start", className }: ReadoutProps) {
  return (
    <div
      className={cn(
        "font-lab flex gap-2.5 text-lab-ink transition-opacity duration-300 motion-reduce:transition-none",
        align === "end" && "flex-row-reverse text-right",
        dimmed && "opacity-40",
        className,
      )}
    >
      <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-pointer" />
      <div className="min-w-0">
        <p className="text-xs text-lab-soft">{label}</p>
        <p className="font-lab-mono text-base tabular-nums leading-tight">{value}</p>
        {hint ? <p className="mt-1 max-w-[28ch] text-sm text-lab-soft">{hint}</p> : null}
      </div>
    </div>
  )
}
