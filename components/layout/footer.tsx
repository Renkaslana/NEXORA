import Link from "next/link"
import { Wordmark } from "@/components/layout/navbar"

// Footer landing: tautan yang tidak ada di navbar. PRD §27: label "Data contoh (demo)" tampil selama memakai mock data.
const COLUMNS = [
  {
    title: "Jelajahi",
    links: [
      { href: "/katalog", label: "Katalog 450 laptop" },
      { href: "/bandingkan", label: "Bandingkan" },
      { href: "/rekomendasi/budget", label: "Mulai Rekomendasi" },
    ],
  },
  {
    title: "Akun",
    links: [
      { href: "/login", label: "Masuk" },
      { href: "/daftar", label: "Daftar" },
      { href: "/riwayat", label: "Riwayat" },
    ],
  },
  {
    title: "Proyek",
    links: [
      { href: "/docs", label: "Dokumentasi" },
      { href: "https://github.com/Nourivex/Speco", label: "GitHub" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="mt-auto bg-canvas">
      <div className="page-container py-12">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between">
          <section id="tentang" aria-label="Tentang SPECO" className="max-w-md">
            <Wordmark />
            <p className="mt-3 type-body text-ink-soft">
              SPECO (Spec for You) membantu mahasiswa memilih laptop sesuai kebutuhan dan anggaran. SPECO tidak menjual
              laptop, tidak memasang iklan, dan selalu menjelaskan trade-off.
            </p>
            <p className="mt-3 type-small font-normal text-ink-soft">
              Proyek Rekayasa Perangkat Lunak, Kelompok 7A, Universitas Harkat Negeri.
            </p>
          </section>
          <div className="grid grid-cols-2 gap-x-10 gap-y-8 sm:grid-cols-3">
            {COLUMNS.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <p className="type-small font-semibold text-text">{c.title}</p>
                <ul className="mt-1">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="inline-flex min-h-11 items-center type-small font-normal text-ink-soft hover:text-text hover:underline"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <p className="mt-10 border-t border-canvas-line pt-5 type-small font-normal text-ink-soft">
          Data contoh (demo): harga, skor, dan bobot bukan data aktual. Gambar laptop adalah ilustrasi AI, bukan foto
          produk asli.
        </p>
      </div>
    </footer>
  )
}
