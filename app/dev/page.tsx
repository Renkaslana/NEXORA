import Link from "next/link";

// Indeks halaman eksplorasi & QA (bukan halaman final).
const pages = [
  { href: "/", title: "Landing", note: "Halaman utama SPECO" },
  { href: "/dev/components", title: "Komponen inti", note: "Katalog komponen + cek konsistensi skor mock · PRD §23, §27" },
  { href: "/dev/landing", title: "Uji landing", note: "Sama dengan halaman utama, ditambah alat ukur kelancaran (?ukur)" },
  { href: "/dev/studio", title: "Landing sebelumnya", note: "Studio terang, dipakai di halaman utama sampai 28 Des 2026" },
  { href: "/dev/alur", title: "Alur sesudah persona", note: "Draf gerak kasar: laptop Kantor dibedah, anggaran, lalu CTA senja" },
  { href: "/dev/persona", title: "Persona", note: "Contoh arah landing: satu laptop, banyak dunia" },
];

export default function DevIndex() {
  return (
    <main className="page-container flex flex-col gap-8 py-16">
      <header className="flex flex-col gap-2">
        <p className="type-small text-text-muted">SPECO · prototype frontend</p>
        <h1 className="type-h1 text-text">Halaman eksplorasi</h1>
        <p className="max-w-xl type-body text-text-muted">
          Halaman untuk review komponen dan pemeriksaan data mock. Bukan bagian dari alur pengguna.
        </p>
      </header>
      <ul className="flex flex-col divide-y divide-border rounded-card border border-border">
        {pages.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="flex min-h-14 flex-col justify-center gap-0.5 px-5 py-4 hover:bg-surface sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="type-body font-semibold text-text">{p.title}</span>
              <span className="type-small font-normal text-text-muted">{p.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
