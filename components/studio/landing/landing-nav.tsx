"use client"

import Link from "next/link"
import { Dialog, DropdownMenu } from "radix-ui"
import { useEffect, useRef, useState, type RefObject } from "react"
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowUpRight"
import { ListIcon } from "@phosphor-icons/react/dist/ssr/List"
import { UserIcon } from "@phosphor-icons/react/dist/ssr/User"
import { XIcon } from "@phosphor-icons/react/dist/ssr/X"
import { archivo } from "@/app/fonts"
import { Wordmark } from "@/components/layout/navbar"
import "./landing-nav.css"

const MAIN = [
  { href: "/katalog", label: "Katalog" },
  { href: "/bandingkan", label: "Bandingkan" },
  { href: "/#cara-kerja", label: "Cara Kerja" },
]
const START = "/rekomendasi/budget"
/** Geseran jari sekecil ini (piksel) belum dianggap berpindah arah. */
const SWIPE = 10

type Session = { name: string; admin: boolean }

function localSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem("speco_user_session") ?? "null")
    return s ? { name: s.name || "Pengguna", admin: s.role === "admin" } : null
  } catch {
    return null
  }
}

/** Sesi dibaca saat menu dibuka saja, jadi landing tidak ikut memuat Supabase. */
function useSession(open: boolean) {
  const [session, setSession] = useState<Session | null>(null)
  useEffect(() => {
    if (!open) return
    let live = true
    const read = async () => {
      const local = localSession()
      if (live) setSession(local)
      if (local) return
      const { getCurrentUser } = await import("@/lib/supabase")
      const user = await getCurrentUser()
      if (live && user) setSession({ name: user.user_metadata?.full_name || user.email?.split("@")[0] || "Pengguna", admin: false })
    }
    read().catch(() => {})
    return () => {
      live = false
    }
  }, [open])
  const signOut = async () => {
    localStorage.removeItem("speco_user_session")
    localStorage.removeItem("speco_admin_session")
    setSession(null)
    const { signOutUser } = await import("@/lib/supabase")
    await signOutUser()
  }
  return { session, signOut: () => void signOut().catch(() => {}) }
}

function accountLinks(session: Session | null) {
  return [
    ...(session ? [] : [{ href: "/login", label: "Masuk" }, { href: "/daftar", label: "Daftar" }]),
    { href: "/riwayat", label: "Riwayat" },
    ...(session?.admin ? [{ href: "/admin", label: "Portal admin" }] : []),
  ]
}

function Account() {
  const [open, setOpen] = useState(false)
  const { session, signOut } = useSession(open)
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenu.Trigger className="ln-icon" aria-label="Akun">
        <UserIcon size={20} aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className={`${archivo.variable} lp-type ln-menu`}>
          {session ? <DropdownMenu.Label className="ln-who">{session.name}</DropdownMenu.Label> : null}
          {accountLinks(session).map((l) => (
            <DropdownMenu.Item key={l.href} asChild>
              <Link href={l.href}>{l.label}</Link>
            </DropdownMenu.Item>
          ))}
          {session ? (
            <DropdownMenu.Item asChild onSelect={signOut}>
              <button type="button">Keluar</button>
            </DropdownMenu.Item>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function MobileMenu() {
  const [open, setOpen] = useState(false)
  const { session, signOut } = useSession(open)
  const close = () => setOpen(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="ln-icon" aria-label="Buka menu">
        <ListIcon size={24} aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content aria-describedby={undefined} className={`${archivo.variable} lp-type ln-sheet`}>
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="ln-sheet-top">
            <Wordmark tone="cobalt" />
            <Dialog.Close className="ln-icon" aria-label="Tutup menu">
              <XIcon size={24} aria-hidden />
            </Dialog.Close>
          </div>
          <nav aria-label="Utama" className="ln-big">
            {[...MAIN, { href: "/#tentang", label: "Tentang" }].map((l) => (
              <Link key={l.href} href={l.href} onClick={close}>
                {l.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Akun" className="ln-small">
            {session ? <p>{session.name}</p> : null}
            {accountLinks(session).map((l) => (
              <Link key={l.href} href={l.href} onClick={close}>
                {l.label}
              </Link>
            ))}
            {session ? (
              <button type="button" onClick={signOut}>
                Keluar
              </button>
            ) : null}
          </nav>
          <Link href={START} onClick={close} className="ls-cta">
            Mulai Rekomendasi
          </Link>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/**
 * Navbar landing: tampil di paling atas, hilang saat turun, muncul saat naik. Arahnya dibaca dari gerakan pengguna,
 * bukan posisi scroll, karena pemutar gambar juga menggeser scroll sendiri. Di atas halaman anggaran (`web`) warnanya
 * menjadi gelap dengan latar krem; sesudahnya (gerbang, CTA, footer) selalu hilang.
 */
export function LandingNav({ web }: { web: RefObject<HTMLDivElement | null> }) {
  const bar = useRef<HTMLElement>(null)
  const [ink, setInk] = useState(false)

  useEffect(() => {
    const el = bar.current
    if (!el) return
    const abort = new AbortController()
    const on = { passive: true, signal: abort.signal }
    let up = false
    let from = 0

    const update = () => {
      const box = web.current?.getBoundingClientRect()
      const past = box ? box.bottom < el.offsetHeight : false
      const show = window.scrollY < 8 || (up && !past)
      el.dataset.show = String(show)
      document.documentElement.toggleAttribute("data-landing-nav", show)
      setInk(box ? box.top <= el.offsetHeight / 2 && !past : false)
    }
    const turn = (next: boolean) => {
      up = next
      update()
    }
    window.addEventListener("scroll", update, on)
    window.addEventListener("resize", update, on)
    window.addEventListener("wheel", (e) => Math.abs(e.deltaY) > Math.abs(e.deltaX) && turn(e.deltaY < 0), on)
    // Tautan ke bagian di halaman ini: tampilkan bagiannya tanpa navbar.
    window.addEventListener("click", (e) => e.target instanceof Element && e.target.closest('a[href*="#"]') && turn(false), on)
    window.addEventListener("touchstart", (e) => (from = e.touches[0].clientY), on)
    window.addEventListener(
      "touchmove",
      (e) => {
        const y = e.touches[0].clientY
        if (Math.abs(y - from) < SWIPE) return
        turn(y > from)
        from = y
      },
      on,
    )
    window.addEventListener(
      "keydown",
      (e) => {
        if (["ArrowUp", "PageUp", "Home"].includes(e.key) || (e.key === " " && e.shiftKey)) turn(true)
        else if (["ArrowDown", "PageDown", "End", " "].includes(e.key)) turn(false)
      },
      on,
    )
    update()
    return () => {
      abort.abort()
      document.documentElement.removeAttribute("data-landing-nav")
    }
  }, [web])

  return (
    <header ref={bar} className="ln-bar" data-show="true" data-ink={ink}>
      <Wordmark tone={ink ? "default" : "cobalt"} />
      <nav aria-label="Utama" className="ln-links">
        {MAIN.map((l) => (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="ln-wide">
        <Account />
        <Link href={START} className="ln-start">
          Mulai Rekomendasi
          <ArrowUpRightIcon size={16} aria-hidden />
        </Link>
      </div>
      <div className="ln-narrow">
        <MobileMenu />
      </div>
    </header>
  )
}
