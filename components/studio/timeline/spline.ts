/**
 * Kurva kubik monoton (Fritsch–Carlson) per sumbu, untuk kunci dengan jarak p yang tidak seragam.
 *
 * Dipilih menggantikan Catmull-Rom + sine.inOut per segmen (blueprint §5) karena:
 * - kecepatan kamera kontinu melewati kunci (sine per segmen membuat kamera berhenti di setiap kunci),
 * - tidak ada overshoot: kamera tidak pernah melewati posisi kunci lalu berbalik,
 * - dua kunci yang sama (adegan diam, mis. p 0,34–0,44) otomatis diam total, tanpa "goyangan" Catmull-Rom.
 */
export class MonotoneSpline {
  private readonly xs: number[]
  private readonly ys: number[][]
  private readonly ms: number[][]

  constructor(xs: readonly number[], values: readonly (readonly number[])[]) {
    this.xs = [...xs]
    const dims = values[0].length
    this.ys = Array.from({ length: dims }, (_, d) => values.map((v) => v[d]))
    this.ms = this.ys.map((y) => tangents(this.xs, y))
  }

  /** Nilai di x, ditulis ke `out` (tanpa alokasi per frame). */
  at(x: number, out: number[]): number[] {
    const xs = this.xs
    const n = xs.length
    if (x <= xs[0]) {
      for (let d = 0; d < this.ys.length; d++) out[d] = this.ys[d][0]
      return out
    }
    if (x >= xs[n - 1]) {
      for (let d = 0; d < this.ys.length; d++) out[d] = this.ys[d][n - 1]
      return out
    }
    let i = 0
    while (i < n - 2 && x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i]
    const t = (x - xs[i]) / h
    const t2 = t * t
    const t3 = t2 * t
    const h00 = 2 * t3 - 3 * t2 + 1
    const h10 = t3 - 2 * t2 + t
    const h01 = -2 * t3 + 3 * t2
    const h11 = t3 - t2
    for (let d = 0; d < this.ys.length; d++) {
      const y = this.ys[d]
      const m = this.ms[d]
      out[d] = h00 * y[i] + h10 * h * m[i] + h01 * y[i + 1] + h11 * h * m[i + 1]
    }
    return out
  }
}

function tangents(xs: number[], ys: number[]): number[] {
  const n = xs.length
  const delta: number[] = []
  for (let k = 0; k < n - 1; k++) {
    const h = xs[k + 1] - xs[k]
    delta.push(h > 0 ? (ys[k + 1] - ys[k]) / h : 0)
  }
  const m = new Array<number>(n).fill(0)
  // Ujung awal & akhir mulai dari diam.
  for (let k = 1; k < n - 1; k++) {
    const a = delta[k - 1]
    const b = delta[k]
    m[k] = a * b <= 0 ? 0 : (a + b) / 2
  }
  for (let k = 0; k < n - 1; k++) {
    if (delta[k] === 0) {
      m[k] = 0
      m[k + 1] = 0
      continue
    }
    const a = m[k] / delta[k]
    const b = m[k + 1] / delta[k]
    const s = a * a + b * b
    if (s > 9) {
      const tau = 3 / Math.sqrt(s)
      m[k] = tau * a * delta[k]
      m[k + 1] = tau * b * delta[k]
    }
  }
  return m
}
