"use client"

import { useEffect, useRef, type RefObject } from "react"
import { canvasScale, filmBase, grab, isLight, onTierChange, REST_MS, reportGap, saver, STRIDE, tiered } from "../take/film"

/**
 * Pemutar sekuens persona. Harus cocok dengan HOLD, EXIT, ORDER di scripts/blender/persona_scenes.py:
 * tiap dunia = HOLD bingkai diam bergerak pelan + EXIT bingkai terbang masuk ke layar, yang sejak awal menampilkan
 * dunia berikutnya. Dipakai /dev/persona (empat dunia) dan landing (semua bagian, landing_scenes.py).
 */
export const HOLD = 24
const EXIT = 48
export const SPAN = HOLD + EXIT
/**
 * Putaran saat berhenti (--loop di skrip yang sama): kamera diam di bingkai REST, kain, air, dan uap terus bergerak.
 * Bingkai 0 putaran = bingkai REST sekuens; bingkai terakhir menyambung ke bingkai 0.
 */
const LOOP = 48
const LOOP_FPS = 10
const LOOP_AHEAD = 7
/** Berkas putaran yang gagal diunduh dicoba lagi sebanyak ini, dengan jeda (ms). */
const LOOP_RETRY = 4
const RETRY_MS = 2500
/** Pengunduh bingkai gerak yang tetap jalan selagi putaran diunduh; sisanya mengalah supaya latar cepat bergerak. */
const SEQ_DURING_LOOP = 2

/** Titik henti sebuah dunia, sebagai bagian 0–1 dari seluruh scroll. */
const REST = 5
export const worldFrame = (i: number, last: number) => Math.min(1, (i === 0 ? 0 : i * SPAN + REST) / last)
/** Gambar desktop hanya untuk layar melebar; tablet tegak memakai gambar HP. */
const WIDE = "(min-width: 768px) and (min-aspect-ratio: 1/1)"

export interface PlayerState {
  /** Dunia yang dituju (navigasi). */
  world: number
  /** Dunia yang teksnya tampil; -1 saat kamera terbang. */
  text: number
  /** Kamera sampai di bingkai terakhir: panggung berikutnya boleh mengambil alih. */
  end: boolean
}

const IDLE_MS = 180
/** Laju kejar per detik, dan batas atasnya supaya lompatan navigasi tetap terbaca sebagai terbang. */
const FOLLOW = 9
const MAX_FPS = 60
const OPENING_PACE = 0.6
/** Geseran scroll sekecil ini (bingkai) belum dianggap niat pindah. */
const NUDGE = 2
/** Berkas penuh hanya dimuat sejauh ini dari posisi; di luar itu cukup bingkai cadangan. */
const NEAR = SPAN * 1.5
/**
 * Bingkai kelipatan ini, sejauh satu dunia dari posisi, siap sebagai cadangan; sisanya didekode di sekitar posisi lalu
 * dilepas lagi. Satu bingkai tajam memakan sekitar 7 MB setelah didekode, jadi yang disimpan harus sedikit.
 */
const ANCHOR = 8
const AHEAD = 14
const BEHIND = 4
const KEEP = 16

export function PersonaPlayer({
  root,
  base,
  worlds,
  last: LAST,
  opening = false,
  paused,
  held = false,
  onState,
}: {
  root: RefObject<HTMLDivElement | null>
  /** Folder berisi seq/ dan loop/; "{tier}" di dalamnya diganti tingkat kualitas (film.ts). */
  base: string
  worlds: number
  /** Nomor bingkai terakhir. */
  last: number
  /**
   * Dunia pertama adalah pembukaan (laptop membuka lalu menjadi dunia kedua, tanpa terbang masuk ke layar): diam di
   * bingkai 0, satu scroll membuka atau menutupnya sampai selesai, sedikit lebih pelan supaya terlihat.
   */
  opening?: boolean
  /** Hentikan putaran latar (tombol jeda); transisi karena scroll tetap jalan. */
  paused: boolean
  /** Diam di bingkai terakhir selama panggung berikutnya belum kembali ke awalnya. */
  held?: boolean
  onState: (s: PlayerState) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  const heldRef = useRef(held)
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    pausedRef.current = paused
    heldRef.current = held
    wake.current()
  }, [paused, held])

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext("2d", { alpha: false })
    const wrap = root.current
    if (!el || !ctx || !wrap) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const wide = window.matchMedia(WIDE)
    const url = (kind: "seq" | "loop", device: string, i: number, folder = filmBase(base)) => `${folder}/${kind}/${device}/${String(i).padStart(4, "0")}.webp`
    /** Tingkat ringan melewati sebagian bingkai, kecuali titik henti tiap dunia. */
    const used = (i: number) => !isLight(base) || i % STRIDE === 0 || i === homeOf(worldOf(i))
    const abort = new AbortController()
    const { signal } = abort
    // Berkas disimpan terkompresi; hanya bingkai di sekitar posisi yang didekode (di luar thread utama), supaya
    // memori tidak penuh dan gambar tidak didekode mendadak di tengah gerak.
    let files: (Blob | null)[] = []
    let asked = new Uint8Array(0)
    let frames: (ImageBitmap | null)[] = []
    const decoding = new Set<number>()
    let batch = 0
    let raf = 0
    let last = 0
    /** Kamera diam; kanvas cukup dilukis tiap REST_MS. */
    let calm = false
    let pos = -1
    let target = 0
    let speed = MAX_FPS
    let dir = 1
    let touching = false
    let idle: ReturnType<typeof setTimeout> | undefined
    let sent = ""
    /** Scroll sudah berhenti di sebuah dunia: posisi pulang pelan ke bingkai REST, lalu putaran diputar. */
    let resting = false
    /** Posisi saat satu gerakan scroll dimulai (-1: belum ada), dan penanda scroll yang dibuat pemutar sendiri. */
    let start = -1
    let auto = false
    const loop = { world: -1, files: [] as (Blob | null)[], frames: new Map<number, ImageBitmap>(), busy: new Set<number>(), at: 0, mix: 0, since: 0, flowing: false }

    const worldOf = (i: number) => Math.min(worlds - 1, Math.max(0, Math.floor(i / SPAN)))
    const homeOf = (k: number) => (opening && k === 0 ? 0 : Math.min(LAST, k * SPAN + REST))

    const report = (f: number, goal: number) => {
      // Di tengah terbang, dunia terdekat dari tujuan yang ditandai.
      const world = worldOf(goal + SPAN - HOLD - 10)
      const k = worldOf(f + 4)
      const text = f - k * SPAN <= HOLD - 1 || k === worlds - 1 ? k : -1
      const end = f >= LAST - 0.02
      const key = `${world}/${text}/${end}`
      if (key === sent) return
      sent = key
      onState({ world, text, end })
    }

    const nearest = (i: number) => {
      for (let d = 0; d <= LAST; d++) {
        if (frames[i - d]) return i - d
        if (frames[i + d]) return i + d
      }
      return -1
    }

    const decode = async (i: number) => {
      const file = files[i]
      if (!file || frames[i] || decoding.has(i) || !used(i)) return
      const id = batch
      decoding.add(i)
      const img = await createImageBitmap(file).catch(() => null)
      if (id !== batch || signal.aborted) return img?.close()
      decoding.delete(i)
      frames[i] = img
      if (Math.abs(i - pos) < ANCHOR) request()
      else pump()
    }

    /** Dekode bingkai terdekat ke arah gerak dulu, lepas yang sudah jauh. */
    const pump = () => {
      const at = Math.round(pos)
      const way = target >= pos ? 1 : -1
      for (let i = 0; i <= LAST; i++) {
        if (frames[i] && Math.abs(i - at) > (i % ANCHOR ? KEEP : SPAN)) {
          frames[i]!.close()
          frames[i] = null
        }
      }
      for (let d = 0; d <= AHEAD && decoding.size < 6; d++) {
        void decode(at + d * way)
        if (d <= BEHIND) void decode(at - d * way)
      }
    }

    const clearLoop = () => {
      loop.frames.forEach((f) => f.close())
      loop.frames.clear()
      loop.busy.clear()
      loop.files = []
      loop.world = -1
      loop.at = loop.mix = 0
      loop.flowing = false
    }

    const loopLoading = () => loop.files.includes(null)

    /** Putaran boleh mulai sebelum lengkap, asal sisanya diperkirakan tiba sebelum gilirannya diputar. */
    const flows = () => {
      if (loop.flowing) return true
      const gap = loop.files.indexOf(null)
      const have = gap < 0 ? loop.files.length : gap
      const rest = loop.files.length - have
      const left = (rest * (performance.now() - loop.since)) / Math.max(1, have)
      loop.flowing = rest === 0 || (have > LOOP_AHEAD && left < (have / LOOP_FPS) * 1000)
      return loop.flowing
    }

    /** Muat putaran satu dunia saja: yang sedang dibuka. */
    const openLoop = async (k: number) => {
      if (loop.world === k) return
      clearLoop()
      loop.world = k
      loop.since = performance.now()
      const device = wide.matches ? "desktop" : "mobile"
      const single = tiered(base) && saver()
      const files: (Blob | null)[] = (loop.files = Array(single ? 1 : LOOP).fill(null))
      const src = (j: number) => (single ? url("seq", device, homeOf(k), filmBase(base, "tajam")) : url("loop", device, k * LOOP + j, tiered(base) ? filmBase(base, "tajam") : base))
      for (let n = 0; n < LOOP_RETRY && files.includes(null); n++) {
        if (n) await new Promise((r) => setTimeout(r, RETRY_MS))
        const next = files.keys()
        await Promise.all(
          Array.from({ length: 6 }, async () => {
            for (const j of next) {
              if (signal.aborted || loop.files !== files) return
              if (files[j]) continue
              files[j] = await grab(src(j), signal)
              // Bingkai pertama sama dengan titik hentinya, jadi langsung ditampilkan sambil menunggu sisanya.
              if (j === 0) request()
            }
          }),
        )
        if (signal.aborted || loop.files !== files) return
        request()
      }
    }

    const pumpLoop = () => {
      const files = loop.files
      const at = Math.floor(loop.at)
      const count = files.length
      loop.frames.forEach((f, j) => {
        if (count > 1 && (j - at + LOOP + 1) % LOOP > LOOP_AHEAD + 2) {
          f.close()
          loop.frames.delete(j)
        }
      })
      for (let d = 0; d <= LOOP_AHEAD && d < count; d++) {
        const j = (at + d) % LOOP
        const file = files[j]
        if (!file || loop.frames.has(j) || loop.busy.has(j)) continue
        loop.busy.add(j)
        void createImageBitmap(file)
          .catch(() => null)
          .then((img) => {
            if (loop.files !== files || signal.aborted) return img?.close()
            loop.busy.delete(j)
            if (img) loop.frames.set(j, img)
            if (j === 0) request()
          })
      }
    }

    const draw = (img: ImageBitmap, alpha: number) => {
      const s = Math.max(el.width / img.width, el.height / img.height)
      const w = img.width * s
      const h = img.height * s
      ctx.globalAlpha = alpha
      ctx.drawImage(img, (el.width - w) / 2, (el.height - h) / 2, w, h)
    }

    const paint = () => {
      const j = Math.floor(loop.at)
      const from = loop.frames.get(j)
      // Putaran yang sudah penuh menutupi seluruh kanvas: bingkai di bawahnya tidak perlu dilukis.
      if (loop.mix < 1 || !from) {
        let a = Math.floor(pos)
        while (a > pos - STRIDE && a > 0 && !frames[a]) a--
        let b = Math.floor(pos) + 1
        while (b < pos + STRIDE && b < LAST && !frames[b]) b++
        if (!frames[a]) a = nearest(Math.round(pos))
        if (a < 0) return
        draw(frames[a]!, 1)
        if (a < pos && b > pos && frames[b]) draw(frames[b]!, (pos - a) / (b - a))
      }
      if (loop.mix > 0) {
        const to = loop.frames.get((j + 1) % LOOP)
        if (from) draw(from, loop.mix)
        if (from && to) draw(to, (loop.at - j) * loop.mix)
      }
      el.dataset.ready = "true"
    }

    const tick = (now: number) => {
      raf = 0
      if (calm && last && now - last < REST_MS - 2) return request()
      // last = 0: baru bergerak lagi setelah diam, anggap satu bingkai layar.
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60
      const from = last ? now - last : 0
      last = now
      const to = heldRef.current ? LAST : target
      const k = worldOf(to)
      const home = homeOf(k)
      const aim = resting ? home : to
      const gap = aim - pos
      const step = gap * (1 - Math.exp(-dt * (resting && Math.abs(gap) <= HOLD ? FOLLOW / 3 : FOLLOW)))
      pos += Math.sign(step) * Math.min(Math.abs(step), (opening && pos < SPAN ? speed * OPENING_PACE : speed) * dt)
      // Berhenti tepat di satu bingkai utuh: campuran dua bingkai tampak berbayang saat diam.
      const rest = Math.round(aim)
      if (Math.abs(gap) < 0.6) pos += (rest - pos) * (1 - Math.exp(-dt * 14))
      const done = Math.abs(gap) < 0.6 && Math.abs(rest - pos) < 0.02
      if (done) pos = rest
      else if (from) reportGap(from)

      const box = wrap.getBoundingClientRect()
      const visible = box.bottom > 0 && box.top < window.innerHeight
      const still = done && resting
      // Tujuan sudah pasti: putarannya diunduh sejak kamera masih terbang, setelah putaran lama selesai memudar.
      const bound = to - k * SPAN <= HOLD && loop.mix === 0
      if ((still || bound) && home < LAST) void openLoop(k)
      calm = still
      // Bingkai pertama boleh tampil dulu; berputar hanya bila unduhannya cukup cepat (flows), supaya tidak tersendat di tengah.
      const ready = loop.world === k && Boolean(loop.files[0])
      if (still && ready) pumpLoop()
      const single = loop.files.length === 1
      const spin = !single && !pausedRef.current
      const play = still && ready && loop.frames.has(Math.floor(loop.at))
      if (play || loop.mix > 0) {
        loop.mix = Math.min(1, Math.max(0, loop.mix + (still ? (play ? dt / 0.6 : 0) : -dt / 0.3)))
        const next = loop.at + dt * LOOP_FPS
        // Tunggu bila bingkai berikutnya belum selesai didekode.
        if (still && spin && loop.frames.has(Math.floor(next + 1) % LOOP) && flows()) loop.at = next % LOOP
        if (loop.mix === 0) loop.at = 0
        pumpLoop()
      }
      pump()
      // Dilukis tiap bingkai layar: putaran hanya 10 gambar per detik, peleburan antar-gambar yang membuatnya mulus.
      paint()
      report(pos, to)
      if (!done || (visible && ready && still && (spin || loop.mix < 1)) || (loop.mix > 0 && !still)) request()
      else last = 0
    }
    const request = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const goal = () => {
      const p = -wrap.getBoundingClientRect().top / (wrap.offsetHeight - window.innerHeight)
      return Math.min(1, Math.max(0, p)) * LAST
    }

    /** Scroll berhenti di tengah terbang: selesaikan ke dunia yang sedang dituju, jangan menggantung. */
    const finish = () => {
      if (touching) return
      const k = worldOf(target)
      const f = target - k * SPAN
      const jump = (to: number) => {
        auto = true
        const top = wrap.getBoundingClientRect().top + window.scrollY
        window.scrollTo({ top: top + (wrap.offsetHeight - window.innerHeight) * to, behavior: "instant" })
      }
      const from = start
      const settled = auto || Math.abs(target - homeOf(k)) < 0.6
      start = -1
      auto = false
      if (opening && !settled) {
        // Pembukaan tidak pernah berhenti setengah terbuka: satu scroll naik dari dunia kedua kembali ke laptop
        // tertutup, satu scroll turun membukanya sampai selesai.
        if (dir < 0 && (k === 0 || (k === 1 && worldOf(from) === 1 && from - target > NUDGE))) return jump(0)
        if (dir > 0 && k === 0 && target > NUDGE) return jump(worldFrame(1, LAST))
      }
      if (k >= worlds - 1 || f <= HOLD) {
        resting = true
        request()
        return
      }
      // Usapan pendek di HP pun harus sampai: begitu masuk jatah terbang, arah gerak yang menentukan.
      jump(dir > 0 || f > HOLD + EXIT - 2 ? worldFrame(k + 1, LAST) : (k * SPAN + HOLD - 4) / LAST)
    }

    const onScroll = () => {
      const g = goal()
      if (start < 0 && !auto) start = target
      if (g !== target) dir = g > target ? 1 : -1
      target = g
      if (reduced) {
        const k = worldOf(g + SPAN - HOLD)
        report(k * SPAN, k * SPAN)
        return
      }
      // Lompatan lebih dari satu dunia dipercepat supaya tidak lebih dari kira-kira dua detik.
      resting = false
      speed = Math.max(MAX_FPS, Math.abs(target - pos) / 1.8)
      request()
      clearTimeout(idle)
      idle = setTimeout(finish, IDLE_MS)
    }

    const resize = () => {
      const dpr = canvasScale(el)
      el.width = Math.round(el.clientWidth * dpr)
      el.height = Math.round(el.clientHeight * dpr)
      if (pos >= 0) paint()
    }

    const loadAll = () => {
      const id = ++batch
      clearLoop()
      const device = wide.matches ? "desktop" : "mobile"
      frames.forEach((f) => f?.close())
      decoding.clear()
      files = Array(LAST + 1).fill(null)
      frames = Array(LAST + 1).fill(null)
      asked = new Uint8Array(LAST + 1)
      pos = pos < 0 ? Math.round(goal()) : pos
      /** Berikutnya: bingkai di dekat posisi dulu (jarang lalu rapat), lalu cadangan yang jauh. */
      const pick = () => {
        let best = -1
        let score = Infinity
        for (let i = 0; i <= LAST; i++) {
          if (asked[i] || !used(i)) continue
          const d = Math.abs(i - pos)
          const anchor = i % ANCHOR === 0
          if (!anchor && d > NEAR) continue
          const v = d + (anchor ? 0 : i % 2 ? SPAN : SPAN / 2)
          if (v < score) {
            score = v
            best = i
          }
        }
        return best
      }
      const worker = async (n: number) => {
        while (!signal.aborted && id === batch) {
          const i = n >= SEQ_DURING_LOOP && loopLoading() ? -1 : pick()
          if (i < 0) {
            await new Promise((r) => setTimeout(r, 200))
            continue
          }
          asked[i] = 1
          const file = await grab(url("seq", device, i), signal)
          if (signal.aborted || id !== batch) return
          if (file) files[i] = file
          if (file && (i % ANCHOR === 0 || Math.abs(i - pos) <= AHEAD)) void decode(i)
        }
      }
      for (let n = 0; n < 8; n++) void worker(n)
    }

    /** Turun tingkat: gambar yang ada tetap dipakai sampai penggantinya datang, jadi gerak tidak terputus. */
    const lighter = () => {
      asked = new Uint8Array(LAST + 1)
      resize()
    }

    wake.current = () => {
      if (!reduced) request()
    }
    target = goal()
    pos = Math.round(target)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true, signal })
    if (!reduced) {
      const size = new ResizeObserver(resize)
      size.observe(el)
      signal.addEventListener("abort", () => size.disconnect())
      window.addEventListener("touchstart", () => (touching = true), { passive: true, signal })
      const release = () => {
        touching = false
        clearTimeout(idle)
        idle = setTimeout(finish, IDLE_MS)
      }
      window.addEventListener("touchend", release, { passive: true, signal })
      window.addEventListener("touchcancel", release, { passive: true, signal })
      wide.addEventListener("change", loadAll, { signal })
      if (tiered(base)) signal.addEventListener("abort", onTierChange(lighter))
      loadAll()
    }
    return () => {
      abort.abort()
      clearTimeout(idle)
      cancelAnimationFrame(raf)
      frames.forEach((f) => f?.close())
      clearLoop()
    }
  }, [root, base, worlds, LAST, opening, onState])

  return <canvas ref={canvas} aria-hidden="true" className="ps-canvas" />
}
