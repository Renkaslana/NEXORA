"use client"

import { useEffect, useRef, type RefObject } from "react"
import { canvasScale, filmBase, grab, isLight, onTierChange, REST_MS, reportGap, saver, STRIDE, tiered } from "./film"

/**
 * Pemutar draf "satu pengambilan gambar": kamera mengikuti scroll langsung, naik maupun turun, dengan pegas supaya
 * mulai dan berhentinya lunak. Scroll yang berhenti di antara dua bagian diluncurkan ke bagian terdekat searah gerak.
 * SPAN dan LOOP harus sama dengan scripts/blender/landing_take.py.
 */
export const SPAN = 72
const LOOP = 24
const LOOP_FPS = 5
const IDLE_MS = 160
/** Kekakuan pegas (per detik) saat mengikuti scroll dan saat meluncur ke bagian, serta laju tertinggi (bingkai/detik). */
const FOLLOW = 9
const GLIDE = 6.5
const MAX_SPEED = 75
/** Geseran di bawah ini (piksel) belum dianggap niat pindah. */
const NUDGE_PX = 40
/** Teks tampil bila kamera sedekat ini dari bagiannya. */
const TEXT = 12
/** Bingkai yang didekode ke arah gerak dan ke belakangnya; satu bingkai tajam sekitar 7 MB. */
const AHEAD = 14
const BEHIND = 6

export interface TakeState {
  /** Bagian yang teksnya tampil; -1 di perjalanan. */
  text: number
  /** Kamera diam tepat di bagiannya. */
  rest: boolean
  /** Kamera sudah meninggalkan bingkai pertama. */
  away: boolean
}

export function TakePlayer({
  root,
  base,
  stations,
  before: lead = 0,
  after: tail = 0,
  firstLoop = 0,
  settle = true,
  whole = false,
  paused,
  held = false,
  onState,
}: {
  root: RefObject<HTMLDivElement | null>
  /** Folder berisi seq/ dan loop/; "{tier}" di dalamnya diganti tingkat kualitas (film.ts). */
  base: string
  stations: number
  /** Jarak scroll (svh) panggung diam sebelum bingkai pertama dan sesudah bingkai terakhir: saat bagian lain menutupinya. */
  before?: number
  after?: number
  /** Bagian pertama yang punya gambar berputar; sebelumnya cukup gambar diam. */
  firstLoop?: number
  /** false = halaman pemakainya yang menentukan tempat berhenti; pemutar hanya meluncur mengikuti scroll. */
  settle?: boolean
  /** Layar tegak yang lebih lebar dari gambar HP (tablet): di bagian terakhir gambar tampil utuh, tidak terpotong. */
  whole?: boolean
  paused: boolean
  /** Diam di bingkai pertama selama panggung sebelumnya belum sampai di ujungnya. */
  held?: boolean
  onState: (s: TakeState) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  const heldRef = useRef(held)
  const wake = useRef<() => void>(() => {})
  const last = (stations - 1) * SPAN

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
    const abort = new AbortController()
    const { signal } = abort
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const wide = window.matchMedia("(min-width: 768px) and (min-aspect-ratio: 1/1)")
    const files = new Map<string, Blob>()
    const images = new Map<string, ImageBitmap>()
    const busy = new Set<string>()
    let raf = 0
    let before = 0
    /** Kamera diam; kanvas cukup dilukis tiap REST_MS. */
    let calm = false
    let pos = 0
    let speed = 0
    let target = 0
    let gliding = false
    let auto = false
    let dir = 1
    let from = -1
    let touching = false
    let idle: ReturnType<typeof setTimeout> | undefined
    let sent = ""
    let phase = 0
    let mix = 0

    let round = 0

    /** Mode hemat data: satu gambar tajam menggantikan putaran saat berhenti. */
    const single = tiered(base) && saver()
    /** Nama gambar tidak memuat tingkatnya, jadi saat turun tingkat gambar lama tetap dipakai sampai penggantinya datang. */
    const name = (kind: "seq" | "loop" | "diam", i: number) => `${kind}/${wide.matches ? "desktop" : "mobile"}/${String(i).padStart(4, "0")}`
    const seq = (i: number) => name("seq", i)
    const ring = (k: number, j: number) => (single ? name("diam", k * SPAN) : name("loop", k * LOOP + (j % LOOP)))
    const url = (id: string) => `${id.startsWith("seq") || !tiered(base) ? filmBase(base) : filmBase(base, "tajam")}/${id.replace("diam", "seq")}.webp`

    /** Alamat tiap berkas yang sudah diunduh: berbeda berarti tingkatnya sudah berganti. */
    const source = new Map<string, string>()
    const load = async (id: string) => {
      const from = url(id)
      if (source.get(id) === from) return
      const file = await grab(from, signal)
      if (!file) return
      files.set(id, file)
      source.set(id, from)
    }
    const decode = async (id: string) => {
      const file = files.get(id)
      if (!file || images.has(id) || busy.has(id)) return
      busy.add(id)
      const img = await createImageBitmap(file).catch(() => null)
      busy.delete(id)
      if (signal.aborted) return img?.close()
      if (img) images.set(id, img)
      request()
    }

    /** Hanya gambar di sekitar posisi yang didekode; sisanya tetap terkompresi. */
    const pump = (k: number, near: boolean, shown: boolean) => {
      const at = Math.round(pos)
      const want = new Set<string>()
      const way = target >= pos ? 1 : -1
      // Panggung yang jauh dari layar cukup menyimpan satu bingkai.
      const step = isLight(base) ? STRIDE : 1
      const add = (i: number) => {
        if (i % step === 0 || !shown) want.add(seq(Math.min(last, Math.max(0, i))))
      }
      for (let d = 0; d <= (shown ? AHEAD : 0); d++) {
        add(at + d * way)
        if (d <= BEHIND) add(at - d * way)
      }
      if (shown) for (let k0 = 0; k0 < stations; k0++) want.add(seq(k0 * SPAN))
      if (near) for (let d = 0; d < 6; d++) want.add(ring(k, Math.floor(phase) + d))
      images.forEach((img, id) => {
        if (want.has(id)) return
        img.close()
        images.delete(id)
      })
      for (const id of want) {
        if (busy.size >= 6) break
        void decode(id)
      }
    }

    const draw = (img: ImageBitmap, alpha: number) => {
      const cover = Math.max(el.width / img.width, el.height / img.height)
      const s = cover + (el.height / img.height - cover) * fit()
      ctx.globalAlpha = alpha
      ctx.drawImage(img, (el.width - img.width * s) / 2, (el.height - img.height * s) / 2, img.width * s, img.height * s)
    }

    /** 0 = penuhi layar, 1 = setinggi layar. */
    const fit = () => {
      if (!whole || wide.matches) return 0
      const x = pos / last
      return x * x * (3 - 2 * x)
    }

    /** Sisi gambar yang tidak sampai ke tepi layar dilebur ke hitam panggung. */
    const feather = (img: ImageBitmap) => {
      const cover = Math.max(el.width / img.width, el.height / img.height)
      const w = img.width * (cover + (el.height / img.height - cover) * fit())
      const side = (el.width - w) / 2
      if (side < 1) return
      const soft = w * 0.16
      ctx.globalAlpha = 1
      for (const [a, b] of [
        [side - 1, side + soft],
        [el.width - side + 1, el.width - side - soft],
      ]) {
        const g = ctx.createLinearGradient(a, 0, b, 0)
        g.addColorStop(0, "#050506")
        g.addColorStop(1, "rgb(5 5 6 / 0)")
        ctx.fillStyle = g
        ctx.fillRect(Math.min(a, b), 0, Math.abs(b - a), el.height)
      }
      ctx.fillStyle = "#050506"
      ctx.fillRect(0, 0, side, el.height)
      ctx.fillRect(el.width - side, 0, side, el.height)
    }

    const paint = (k: number) => {
      let lo = Math.floor(pos)
      while (lo > pos - STRIDE && lo > 0 && !images.has(seq(lo))) lo--
      let hi = Math.floor(pos) + 1
      while (hi < pos + STRIDE && hi < last && !images.has(seq(hi))) hi++
      let a = images.get(seq(lo))
      const b = a && images.get(seq(Math.min(last, hi)))
      for (let d = 1; !a && d <= last; d++) a = images.get(seq(Math.max(0, lo - d))) ?? images.get(seq(Math.min(last, lo + d)))
      if (!a) return
      const j = Math.floor(phase)
      const from = images.get(ring(k, j))
      // Putaran yang sudah penuh menutupi seluruh gambar: bingkai di bawahnya tidak perlu dilukis.
      if (mix < 1 || !from) {
        draw(a, 1)
        if (b && pos > lo) draw(b, (pos - lo) / (hi - lo))
      }
      const to = images.get(ring(k, j + 1))
      if (mix > 0 && from) {
        draw(from, mix)
        if (to) draw(to, (phase - j) * mix)
      }
      feather(a)
      el.dataset.ready = "true"
    }

    const report = (k: number, rest: boolean) => {
      const text = Math.abs(pos - k * SPAN) <= TEXT ? k : -1
      const away = pos > 0
      const id = `${text}/${rest}/${away}`
      if (id === sent) return
      sent = id
      onState({ text, rest, away })
    }

    const tick = (now: number) => {
      raf = 0
      if (calm && before && now - before < REST_MS - 2) return request()
      const dt = before ? Math.min(0.05, (now - before) / 1000) : 1 / 60
      const gap = before ? now - before : 0
      before = now
      const to = heldRef.current ? 0 : target
      if (reduced) {
        pos = Math.round(to / SPAN) * SPAN
        speed = 0
      } else {
        // pegas teredam kritis: laju berubah halus, tidak pernah melompat
        const w = gliding ? GLIDE : FOLLOW
        speed += (w * w * (to - pos) - 2 * w * speed) * dt
        speed = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, speed))
        pos = Math.max(0, Math.min(last, pos + speed * dt))
      }
      const k = Math.round(pos / SPAN)
      const settled = Math.abs(to - pos) < 0.05 && Math.abs(speed) < 0.3
      if (settled) {
        pos = to
        speed = 0
      } else if (gap && !reduced) reportGap(gap)
      const rest = settled && pos === k * SPAN
      const box = wrap.getBoundingClientRect()
      const live = rest && k >= firstLoop && !reduced && box.top <= 1 && box.bottom > 0
      calm = live
      const spin = !single && !pausedRef.current
      const ready = live && images.has(ring(k, Math.floor(phase)))
      if (live && ready) {
        mix = Math.min(1, mix + dt / 0.6)
        if (spin && images.has(ring(k, Math.floor(phase) + 1)) && images.has(ring(k, Math.floor(phase) + 2))) phase = (phase + dt * LOOP_FPS) % LOOP
      } else if (!live) {
        mix = Math.max(0, mix - dt / 0.25)
        if (mix === 0) phase = 0
      }
      pump(k, live || mix > 0, box.top < window.innerHeight * 2 && box.bottom > -window.innerHeight)
      // Kanvas yang belum terlihat tidak perlu dilukis.
      const seen = box.top < window.innerHeight && box.bottom > 0 && !(heldRef.current && pos === 0 && mix === 0)
      if (seen) paint(k)
      report(k, rest)
      if (!settled || (live && (spin || (ready && mix < 1))) || (mix > 0 && !live)) request()
      else before = 0
    }
    const request = () => {
      if (!raf && !signal.aborted) raf = requestAnimationFrame(tick)
    }

    const length = () => wrap.offsetHeight - window.innerHeight * (1 + (lead + tail) / 100)
    const offset = () => (window.innerHeight * lead) / 100
    /** 0-1 di dalam jatah bingkai; di luar itu panggung sedang ditutupi atau dibuka bagian lain. */
    const progress = () => (-wrap.getBoundingClientRect().top - offset()) / length()
    const goal = () => Math.min(1, Math.max(0, progress())) * last

    const finish = () => {
      if (touching || !settle) return
      const start = from
      from = -1
      const p = progress()
      if (p <= 0 || p >= 1) return
      const k = Math.round(target / SPAN)
      const home = Math.round(start / SPAN)
      let to = k
      // Satu gerakan kecil sudah cukup untuk sampai ke bagian berikutnya, naik maupun turun.
      if (start >= 0 && k === home && Math.abs(target - home * SPAN) * (length() / last) > NUDGE_PX && Math.sign(target - home * SPAN) === dir) to = home + dir
      else if (Math.abs(target - k * SPAN) > 2 && k !== home) to = dir > 0 ? Math.ceil(target / SPAN - 0.1) : Math.floor(target / SPAN + 0.1)
      to = Math.max(0, Math.min(stations - 1, to))
      gliding = true
      auto = true
      target = to * SPAN
      const top = wrap.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top + offset() + (length() * target) / last, behavior: "instant" })
      request()
    }

    const onScroll = () => {
      const g = goal()
      if (auto && Math.abs(g - target) < 0.5) {
        auto = false
        return
      }
      auto = false
      if (from < 0) from = target
      if (g !== target) dir = g > target ? 1 : -1
      if (g === target && g === pos) {
        request() // di luar jatah bingkai: cukup bangunkan putaran bila panggung terlihat lagi
        return
      }
      target = g
      gliding = !settle
      request()
      clearTimeout(idle)
      if (!reduced) idle = setTimeout(finish, IDLE_MS)
    }

    const resize = () => {
      const dpr = canvasScale(el)
      el.width = Math.round(el.clientWidth * dpr)
      el.height = Math.round(el.clientHeight * dpr)
      request()
    }

    /** Bagian yang sedang dilihat dulu, lalu ke luar. */
    const loadAll = async () => {
      const mine = ++round
      const near = [...Array(last + 1).keys()].sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos)).map((i) => seq(i))
      const flight = isLight(base) ? near.filter((id) => Number(id.slice(-4)) % STRIDE === 0) : near
      const rings = reduced
        ? []
        : single
          ? Array.from({ length: stations - firstLoop }, (_, i) => ring(firstLoop + i, 0))
          : Array.from({ length: (stations - firstLoop) * LOOP }, (_, i) => ring(firstLoop + Math.floor(i / LOOP), i))
      const queue = [...Array(stations).keys()].map((k) => seq(k * SPAN)).concat(reduced ? [] : flight, rings).values()
      await Promise.all(
        Array.from({ length: 8 }, async () => {
          for (const id of queue) {
            if (signal.aborted || mine !== round) return
            await load(id)
            request()
          }
        }),
      )
    }

    wake.current = request
    pos = target = goal()
    onState({ text: -1, rest: false, away: pos > 0 })
    resize()
    const size = new ResizeObserver(resize)
    size.observe(el)
    window.addEventListener("scroll", onScroll, { passive: true, signal })
    window.addEventListener("touchstart", () => (touching = true), { passive: true, signal })
    const release = () => {
      touching = false
      clearTimeout(idle)
      if (from >= 0 && !reduced) idle = setTimeout(finish, IDLE_MS)
    }
    window.addEventListener("touchend", release, { passive: true, signal })
    window.addEventListener("touchcancel", release, { passive: true, signal })
    // Berkas baru diunduh saat panggung ini tinggal beberapa layar lagi, supaya tidak berebut dengan pembukaan.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        wide.addEventListener("change", () => void loadAll(), { signal })
        if (tiered(base)) signal.addEventListener("abort", onTierChange(() => (resize(), void loadAll())))
        void loadAll()
      },
      { rootMargin: "300% 0px" },
    )
    near.observe(wrap)
    if (!reduced) idle = setTimeout(finish, IDLE_MS)
    return () => {
      abort.abort()
      near.disconnect()
      size.disconnect()
      clearTimeout(idle)
      cancelAnimationFrame(raf)
      images.forEach((img) => img.close())
    }
  }, [root, base, stations, lead, tail, firstLoop, settle, whole, last, onState])

  return <canvas ref={canvas} aria-hidden="true" className="ps-canvas" />
}
