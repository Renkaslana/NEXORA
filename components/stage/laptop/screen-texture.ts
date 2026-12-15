import { CanvasTexture, SRGBColorSpace } from "three";

/**
 * Tekstur layar laptop SPECO: pertanyaan pertama wizard ("Budget kamu berapa?") digambar di canvas 2D,
 * supaya layar 3D menampilkan UI asli SPECO tanpa render-target mahal (BLUEPRINT_REVIEW §2).
 * Digambar ulang hanya saat font selesai dimuat.
 */

const W = 1280;
const H = 820;

function cssFont(variable: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || fallback;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function draw(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const serif = cssFont("--font-instrument", "Georgia, serif");
  const mono = cssFont("--font-jetbrains", "ui-monospace, monospace");
  const sans = cssFont("--font-jakarta", "system-ui, sans-serif");

  ctx.fillStyle = "#151311";
  ctx.fillRect(0, 0, W, H);

  // Bilah atas: merek + langkah
  ctx.fillStyle = "#edeae3";
  ctx.font = `700 30px ${sans}`;
  ctx.fillText("SPECO", 72, 96);
  ctx.fillStyle = "#a39e95";
  ctx.font = `500 24px ${mono}`;
  ctx.textAlign = "right";
  ctx.fillText("01 / 05", W - 72, 96);
  ctx.textAlign = "left";

  // Titik langkah
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i === 0 ? "#f2a93b" : "#3a3631";
    roundRect(ctx, 72 + i * 58, 132, 46, 6, 3);
    ctx.fill();
  }

  // Pertanyaan (serif = kata manusia)
  ctx.fillStyle = "#edeae3";
  ctx.font = `400 88px ${serif}`;
  ctx.fillText("Budget kamu", 72, 300);
  ctx.font = `italic 400 88px ${serif}`;
  ctx.fillStyle = "#f2a93b";
  ctx.fillText("berapa?", 72, 392);

  // Nilai (mono = angka mesin)
  ctx.fillStyle = "#edeae3";
  ctx.font = `500 54px ${mono}`;
  ctx.fillText("Rp 12.000.000", 72, 520);

  // Slider
  const trackX = 72;
  const trackY = 580;
  const trackW = W - 144;
  ctx.fillStyle = "#2c2925";
  roundRect(ctx, trackX, trackY, trackW, 10, 5);
  ctx.fill();
  const fill = trackW * 0.46;
  ctx.fillStyle = "#f2a93b";
  roundRect(ctx, trackX, trackY, fill, 10, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(trackX + fill, trackY + 5, 22, 0, Math.PI * 2);
  ctx.fillStyle = "#f6bb5e";
  ctx.fill();

  ctx.fillStyle = "#a39e95";
  ctx.font = `500 22px ${mono}`;
  ctx.fillText("Rp 3 jt", trackX, trackY + 56);
  ctx.textAlign = "right";
  ctx.fillText("Rp 30 jt+", trackX + trackW, trackY + 56);
  ctx.textAlign = "left";

  // Spek yang mulai terbentuk
  const chips = ["Ryzen 7", "16 GB", "RTX 4050"];
  let cx = 72;
  ctx.font = `500 24px ${mono}`;
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 44;
    ctx.strokeStyle = "#3a3631";
    ctx.lineWidth = 2;
    roundRect(ctx, cx, 690, w, 52, 26);
    ctx.stroke();
    ctx.fillStyle = "#edeae3";
    ctx.fillText(chip, cx + 22, 725);
    cx += w + 16;
  }
}

export function createScreenTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  draw(canvas);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  // Gambar ulang setelah font web siap, supaya layar memakai serif & mono yang benar.
  document.fonts?.ready.then(() => {
    draw(canvas);
    texture.needsUpdate = true;
  });
  return texture;
}

/** Rasio layar canvas (lebar / tinggi) untuk mencocokkan bidang layar 3D. */
export const SCREEN_ASPECT = W / H;
