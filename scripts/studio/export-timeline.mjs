// Ekspor timeline landing (components/studio/timeline) ke JSON per frame untuk Blender.
// Satu sumber gerak: Blender membaca hasil evaluasi kode web yang sama, jadi sekuens render = gerak web.
//
//   node scripts/studio/export-timeline.mjs [frames=241]
//
// Frame TIDAK berjarak p seragam: bagian yang bergerak cepat di layar dapat lebih banyak frame, jadi perubahan
// antar-frame merata. Peta p → frame ditulis ke components/studio/sequence/seq-manifest.ts untuk pemutar.
//
// Hasil: scripts/blender/out/timeline-{desktop,mobile}.json + seq-manifest.ts
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const FRAMES = Number(process.argv[2] ?? 241)
const TMP = join(ROOT, "scripts/blender/out/.timeline-src")
const FILES = [
  "timeline/spline.ts",
  "timeline/tracks.ts",
  "timeline/keyframes.desktop.ts",
  "timeline/keyframes.mobile.ts",
  "scene/dial-constants.ts",
]

// Node menjalankan TypeScript (type stripping) tetapi ESM butuh ekstensi di import relatif.
rmSync(TMP, { recursive: true, force: true })
for (const f of FILES) {
  const src = readFileSync(join(ROOT, "components/studio", f), "utf8").replace(
    /from "(\.{1,2}\/[^"]+)"/g,
    (_, p) => `from "${p}.ts"`,
  )
  mkdirSync(dirname(join(TMP, f)), { recursive: true })
  writeFileSync(join(TMP, f), src)
}
const imp = (f) => import(pathToFileURL(join(TMP, f)).href)
const { MonotoneSpline } = await imp("timeline/spline.ts")
const { evalScalar } = await imp("timeline/tracks.ts")
const D = await imp("scene/dial-constants.ts")
const { desktopTimeline } = await imp("timeline/keyframes.desktop.ts")
const { mobileTimeline } = await imp("timeline/keyframes.mobile.ts")

const SCALARS = ["yaw", "lidAngle", "screenMix", "hover", "explode", "split", "compare", "dial", "rise"]

/** Titik adegan (koordinat three) yang mewakili objek bergerak + ruang, untuk mengukur gerak di layar. */
function points(f) {
  const out = []
  const a = (f.yaw * Math.PI) / 180
  const lid = (f.lidAngle * Math.PI) / 180
  for (const x of [-0.156, 0, 0.156]) {
    const edge = [
      [x, 0.05 + f.hover, 0.11],
      [x, 0.06 + f.hover + f.explode * 0.3, -0.11],
      [x, 0.06 + f.hover + f.explode * 0.3 + Math.sin(lid) * 0.21, -0.11 + Math.cos(lid) * 0.21],
    ]
    for (const [px, y, z] of edge) out.push([px * Math.cos(a) + z * Math.sin(a), y, -px * Math.sin(a) + z * Math.cos(a)])
  }
  for (const s of [-1, 1]) {
    const x = s * (0.6 + (1 - f.split) * 1.5) + (s > 0 ? f.compare * 1.3 : 0)
    out.push([x, 0.05, -0.18], [x, 0.3, -0.18])
  }
  for (const dy of [-0.35, 0, 0.35]) out.push([0, D.DIAL_HIDDEN_Y + (D.DIAL_Y - D.DIAL_HIDDEN_Y) * f.dial + dy, D.DIAL_Z])
  for (const x of [-0.9, 0, 0.9]) out.push([x, 0, 0.3], [x, 0.9, -2.5], [x, 0.4, -4])
  return out
}

function project(f, aspect) {
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]]
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
  const norm = (u) => u.map((c) => c / Math.hypot(...u))
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const fw = norm(sub(f.target, f.position))
  const rt = norm(cross(fw, [0, 1, 0]))
  const up = cross(rt, fw)
  const k = 1 / Math.tan((f.fov * Math.PI) / 360)
  return points(f).map((q) => {
    const d = sub(q, f.position)
    const z = Math.max(0.2, dot(d, fw))
    // Dibatasi sedikit di luar bingkai: gerak yang tidak terlihat tidak perlu frame.
    const cx = Math.max(-1.2, Math.min(1.2, (k * dot(d, rt)) / z / aspect))
    const cy = Math.max(-1.2, Math.min(1.2, (k * dot(d, up)) / z))
    return [cx * aspect, cy]
  })
}

/** FRAMES nilai p dengan gerak layar sama di antaranya; lantai 35% rata-rata supaya bagian tenang tetap terisi. */
function adaptivePs(at, aspect) {
  const N = 2400
  const proj = Array.from({ length: N + 1 }, (_, i) => project(at(i / N), aspect))
  const raw = proj.slice(1).map((b, i) => {
    let m = 0
    b.forEach(([x, y], j) => (m += Math.hypot(x - proj[i][j][0], y - proj[i][j][1])))
    return m / b.length
  })
  const R = 24
  const speed = raw.map((_, i) => {
    const w = raw.slice(Math.max(0, i - R), i + R + 1)
    return w.reduce((s, v) => s + v, 0) / w.length
  })
  const floor = (speed.reduce((s, v) => s + v, 0) / N) * 0.35
  const cum = [0]
  for (const v of speed) cum.push(cum[cum.length - 1] + v + floor)
  const ps = []
  let j = 0
  for (let i = 0; i < FRAMES; i++) {
    const want = (cum[N] * i) / (FRAMES - 1)
    while (j < N - 1 && cum[j + 1] < want) j++
    ps.push(Math.min(1, (j + (want - cum[j]) / (cum[j + 1] - cum[j])) / N))
  }
  ps[0] = 0
  ps[FRAMES - 1] = 1
  return ps
}

function sample(tl) {
  const ps = tl.camera.map((k) => k.p)
  const pos = new MonotoneSpline(ps, tl.camera.map((k) => k.position))
  const tgt = new MonotoneSpline(ps, tl.camera.map((k) => k.target))
  const fov = new MonotoneSpline(ps, tl.camera.map((k) => [k.fov]))
  const at = (p) => {
    const f = { p, position: pos.at(p, [0, 0, 0]), target: tgt.at(p, [0, 0, 0]), fov: fov.at(p, [0])[0] }
    for (const k of SCALARS) f[k] = evalScalar(tl[k], p)
    return f
  }
  return { designAspect: tl.designAspect, frames: adaptivePs(at, tl.designAspect).map(at) }
}

const manifest = {}
for (const [name, tl] of [["desktop", desktopTimeline], ["mobile", mobileTimeline]]) {
  const out = join(ROOT, `scripts/blender/out/timeline-${name}.json`)
  const data = sample(tl)
  manifest[name] = data.frames.map((f) => Number(f.p.toFixed(5)))
  writeFileSync(out, JSON.stringify(data))
  console.log("tulis", out)
}
writeFileSync(
  join(ROOT, "components/studio/sequence/seq-manifest.ts"),
  `// Dibuat oleh scripts/studio/export-timeline.mjs. Jangan diedit manual.\n/** Nilai p tiap frame render (tidak seragam: rapat di bagian yang bergerak cepat). */\nexport const SEQ_P: Record<"desktop" | "mobile", readonly number[]> = ${JSON.stringify(manifest)}\n`,
)
rmSync(TMP, { recursive: true, force: true })
