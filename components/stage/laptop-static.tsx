/**
 * Laptop SPECO versi statis (mode `static`: tanpa WebGL, reduced motion, Save-Data).
 * Digambar dari proporsi yang sama dengan model 3D supaya tidak terasa seperti versi "kelas dua".
 */
export function LaptopStatic({ open = true }: { open?: boolean }) {
  return (
    <svg viewBox="0 0 640 460" className="h-auto w-full" role="img" aria-label="Laptop SPECO dengan layar menampilkan pertanyaan Budget kamu berapa?">
      <defs>
        <linearGradient id="ls-body" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#4a4c51" />
          <stop offset="1" stopColor="#2e3034" />
        </linearGradient>
        <radialGradient id="ls-shadow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.7" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="320" cy="420" rx="290" ry="30" fill="url(#ls-shadow)" />
      {open ? (
        <g>
          {/* Tutup */}
          <rect x="96" y="40" width="448" height="290" rx="16" fill="url(#ls-body)" />
          <rect x="108" y="52" width="424" height="266" rx="8" fill="#0b0b0c" />
          <rect x="116" y="60" width="408" height="250" rx="4" fill="#151311" />
          <text x="136" y="92" fill="#edeae3" fontSize="12" fontWeight="700" fontFamily="var(--font-jakarta)">SPECO</text>
          <text x="504" y="92" fill="#a39e95" fontSize="10" textAnchor="end" fontFamily="var(--font-jetbrains)">01 / 05</text>
          <text x="136" y="160" fill="#edeae3" fontSize="34" fontFamily="var(--font-instrument)">Budget kamu</text>
          <text x="136" y="198" fill="#f2a93b" fontSize="34" fontStyle="italic" fontFamily="var(--font-instrument)">berapa?</text>
          <text x="136" y="244" fill="#edeae3" fontSize="20" fontFamily="var(--font-jetbrains)">Rp 12.000.000</text>
          <rect x="136" y="262" width="368" height="4" rx="2" fill="#2c2925" />
          <rect x="136" y="262" width="170" height="4" rx="2" fill="#f2a93b" />
          <circle cx="306" cy="264" r="8" fill="#f6bb5e" />
          {/* Bodi bawah (perspektif tipis) */}
          <path d="M70 344 H570 L600 384 Q602 392 592 392 H48 Q38 392 40 384 Z" fill="url(#ls-body)" />
          <rect x="270" y="350" width="100" height="10" rx="4" fill="#45474c" />
        </g>
      ) : (
        <path d="M70 330 H570 L600 384 Q602 392 592 392 H48 Q38 392 40 384 Z" fill="url(#ls-body)" />
      )}
    </svg>
  );
}
