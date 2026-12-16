// Ekspor timeline landing (components/studio/timeline) ke JSON per frame untuk Blender.
// Satu sumber gerak: Blender membaca hasil evaluasi kode web yang sama, jadi sekuens render = gerak web.
//
//   node scripts/studio/export-timeline.mjs [frames=241]
//
// Hasil: scripts/blender/out/timeline-{desktop,mobile}.json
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
const { desktopTimeline } = await imp("timeline/keyframes.desktop.ts")
const { mobileTimeline } = await imp("timeline/keyframes.mobile.ts")

const SCALARS = ["yaw", "lidAngle", "screenMix", "hover", "explode", "split", "compare", "dial", "rise"]

function sample(tl) {
  const ps = tl.camera.map((k) => k.p)
  const pos = new MonotoneSpline(ps, tl.camera.map((k) => k.position))
  const tgt = new MonotoneSpline(ps, tl.camera.map((k) => k.target))
  const fov = new MonotoneSpline(ps, tl.camera.map((k) => [k.fov]))
  const frames = []
  for (let i = 0; i < FRAMES; i++) {
    const p = i / (FRAMES - 1)
    const f = { p, position: pos.at(p, [0, 0, 0]), target: tgt.at(p, [0, 0, 0]), fov: fov.at(p, [0])[0] }
    for (const k of SCALARS) f[k] = evalScalar(tl[k], p)
    frames.push(f)
  }
  return { designAspect: tl.designAspect, frames }
}

for (const [name, tl] of [["desktop", desktopTimeline], ["mobile", mobileTimeline]]) {
  const out = join(ROOT, `scripts/blender/out/timeline-${name}.json`)
  writeFileSync(out, JSON.stringify(sample(tl)))
  console.log("tulis", out)
}
rmSync(TMP, { recursive: true, force: true })
