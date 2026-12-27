"use client"

import { useEffect, useRef, type RefObject } from "react"

/**
 * Tepi dalam gerbang di bingkai CTA pertama, piksel gambar penuh (desktop 1920 x 1200, HP 900 x 1948). Diproyeksikan
 * dari adegan cta() di scripts/blender/landing_take.py; hitung ulang bila gerbang atau kameranya berubah.
 */
const ARCH = {
  desktop: {
    size: [1920, 1200],
    points: [[833,755],[830,502],[833,441],[843,381],[859,322],[882,265],[912,210],[948,158],[990,110],[1037,67],[1090,29],[1146,-4],[1207,-29],[1270,-48],[1336,-60],[1402,-64],[1469,-61],[1535,-50],[1599,-31],[1661,-5],[1719,28],[1773,67],[1821,112],[1863,163],[1899,218],[1928,276],[1950,338],[1964,401],[1970,465],[1969,529],[1947,797]], // prettier-ignore
  },
  mobile: {
    size: [900, 1948],
    points: [[-58,1242],[-65,964],[-63,900],[-53,838],[-37,776],[-14,717],[16,660],[52,607],[94,558],[142,514],[195,476],[252,444],[313,419],[376,400],[442,389],[508,385],[575,389],[641,401],[705,420],[767,446],[826,479],[880,518],[929,564],[973,614],[1011,669],[1042,727],[1066,789],[1083,853],[1092,917],[1094,982],[1085,1268]], // prettier-ignore
  },
} as const

const IDLE_MS = 160
/** Kekakuan pegas (per detik), sama rasanya dengan luncuran pemutar gambar. */
const GLIDE = 5

/** Halaman anggaran yang tersisa sesedikit ini (bagian layar) tinggal warna langit: jangan berhenti di sana. */
const EMPTY = 0.5
/** Saat naik, berhenti dengan kartu laptop terlihat lagi (bagian layar sebelum halaman habis). */
const BACK = 0.92

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/**
 * Halaman anggaran yang berwarna langit senja menyempit menjadi lubang gerbang, sambil memudar ke langit yang asli.
 * Satu gerakan scroll selalu selesai: turun sampai CTA, naik sampai kembali ke halaman anggaran.
 */
export function Gate({ root, gateSvh }: { root: RefObject<HTMLDivElement | null>; gateSvh: number }) {
  const veil = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = veil.current
    const wrap = root.current
    if (!el || !wrap) return
    const abort = new AbortController()
    const { signal } = abort
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const wide = window.matchMedia("(min-width: 768px) and (min-aspect-ratio: 1/1)")
    let shape: [number, number][] = []
    let cx = 0
    let cy = 0
    let open = 1
    let pos = -1
    let speed = 0
    let raf = 0
    let before = 0
    let dir = 1
    let lastY = window.scrollY
    let touching = false
    let leaving = false
    let returning = false
    let under = false // sedang di footer, di bawah CTA
    let idle: ReturnType<typeof setTimeout> | undefined

    /** Scroll sejak halaman anggaran seluruhnya lewat, dalam piksel, dan panjang total sampai CTA. */
    const passed = () => -wrap.getBoundingClientRect().top - window.innerHeight
    const total = () => wrap.offsetHeight - 2 * window.innerHeight
    const goal = () => Math.min(1, Math.max(0, passed() / ((window.innerHeight * gateSvh) / 100)))

    /** Titik tepi gerbang pada skala s. Kakinya selalu sampai ke bawah layar, jadi tidak ada tepi melayang di atas lantai. */
    const at = (i: number, s: number): [number, number] => {
      const [x, y] = shape[i]
      const foot = i === 0 || i === shape.length - 1
      return [cx + (x - cx) * s, foot ? el.offsetHeight + 40 : cy + (y - cy) * s]
    }
    const inside = (x: number, y: number, s: number) => {
      let hit = false
      for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
        const [ax, ay] = at(i, s)
        const [bx, by] = at(j, s)
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
      }
      return hit
    }

    const paint = () => {
      el.style.visibility = pos >= 0.999 ? "hidden" : "visible"
      el.style.opacity = String(1 - smooth((pos - 0.35) / 0.6))
      if (reduced || pos <= 0.001) {
        el.style.clipPath = "none"
        return
      }
      const s = open * (1 / open) ** smooth(pos * 1.15)
      el.style.clipPath = `polygon(${shape.map((_, i) => at(i, s).map((v) => `${v.toFixed(1)}px`).join(" ")).join(",")})`
    }

    /** Lubang gerbang di layar ini, dan skala terkecil yang masih menutup keempat sudutnya. */
    const measure = () => {
      const { size, points } = ARCH[wide.matches ? "desktop" : "mobile"]
      const w = el.offsetWidth
      const h = el.offsetHeight
      const k = Math.max(w / size[0], h / size[1])
      shape = points.map(([x, y]) => [(x - size[0] / 2) * k + w / 2, (y - size[1] / 2) * k + h / 2])
      cx = (shape[1][0] + shape[shape.length - 2][0]) / 2
      cy = shape[1][1]
      open = 1
      while (open < 12 && ![[0, 0], [w, 0], [0, h], [w, h]].every(([x, y]) => inside(x, y, open))) open += 0.05
      paint()
    }

    const tick = (now: number) => {
      raf = 0
      const dt = before ? Math.min(0.05, (now - before) / 1000) : 1 / 60
      before = now
      const to = goal()
      speed += (GLIDE * GLIDE * (to - pos) - 2 * GLIDE * speed) * dt
      pos += speed * dt
      if (reduced || (Math.abs(to - pos) < 0.0005 && Math.abs(speed) < 0.002)) {
        pos = to
        speed = 0
        before = 0
        if (returning && pos < 0.01) {
          returning = false
          window.scrollBy({ top: -BACK * window.innerHeight, behavior: "smooth" })
        }
      } else raf = requestAnimationFrame(tick)
      paint()
    }

    const finish = () => {
      const now = passed()
      const end = total()
      if (touching || reduced) return
      if (now >= end - 1) {
        under = now > end + 1
        return
      }
      // Naik dari footer berhenti dulu di CTA; gerakan berikutnya baru kembali ke halaman anggaran.
      if (under) {
        under = false
        window.scrollTo({ top: window.scrollY + end - now, behavior: "smooth" })
        return
      }
      if (now > 1) {
        leaving = false
        returning = dir < 0
        window.scrollTo({ top: window.scrollY + (dir > 0 ? end : 0) - now, behavior: "instant" })
      } else if (dir > 0 && now > -EMPTY * window.innerHeight) {
        leaving = true // sisa halaman digulirkan dulu, lalu langsung diteruskan ke gerbang
        window.scrollTo({ top: window.scrollY + 8 - now, behavior: "smooth" })
      }
    }
    const wait = () => {
      clearTimeout(idle)
      idle = setTimeout(finish, IDLE_MS)
    }
    const onScroll = () => {
      if (window.scrollY !== lastY) dir = window.scrollY > lastY ? 1 : -1
      lastY = window.scrollY
      if (leaving && (dir < 0 || passed() > 1)) {
        leaving = false
        if (dir > 0) return finish()
      }
      if (!raf && pos !== goal()) raf = requestAnimationFrame(tick)
      wait()
    }
    const release = () => {
      touching = false
      wait()
    }

    pos = goal()
    measure()
    const size = new ResizeObserver(measure)
    size.observe(el)
    window.addEventListener("scroll", onScroll, { passive: true, signal })
    const take = () => (returning = leaving = false) // gerakan pengguna selalu menang
    window.addEventListener("wheel", take, { passive: true, signal })
    window.addEventListener("touchstart", () => ((touching = true), take()), { passive: true, signal })
    window.addEventListener("touchend", release, { passive: true, signal })
    window.addEventListener("touchcancel", release, { passive: true, signal })
    return () => {
      abort.abort()
      size.disconnect()
      clearTimeout(idle)
      cancelAnimationFrame(raf)
    }
  }, [root, gateSvh])

  return <div ref={veil} aria-hidden className="al-gate" />
}
