// Bananen (Teil 3): Währungssymbol auf der Zeichenfläche (schwebende „+N“, Menü-Szene) und die Bananen der
// Plantage am Boden (ernteArt.ts). Dieselbe Form wie das Icon `banane` (32er-Raster), damit HUD und Spielfeld zusammenpassen.
import { INK, type Ctx } from "./art";

const D_BODY = "M24.5 6C28 15 23.5 26 11 28.6C8 29.2 5.4 28.6 4.4 27.2C12.5 24.6 17.8 17.5 18.4 7.6z";
const D_SHINE = "M21.2 10.5C20.6 16.6 17.2 21.4 11.5 24.6";
const D_STEM = "M18.9 7.6L19.9 3.2L23.6 3.9L23.7 6.6";

let paths: { body: Path2D; shine: Path2D; stem: Path2D } | null = null;
/** Pfade erst beim ersten Zeichnen bauen (Tests ohne Path2D importieren dieses Modul gefahrlos). */
function P(): { body: Path2D; shine: Path2D; stem: Path2D } {
  if (!paths) paths = { body: new Path2D(D_BODY), shine: new Path2D(D_SHINE), stem: new Path2D(D_STEM) };
  return paths;
}

export interface BananaLook {
  /** Schalenfarbe (frisch Gelb, golden, braun-grün). */
  fill?: string;
  /** Glanzlinie (fehlt bei faulen Bananen). */
  shine?: string | null;
  /** Braune Flecken (0 = keine, 1 = viele). */
  spots?: number;
  /** Konturbreite im 32er-Raster. */
  line?: number;
  /** Farbe von Kontur und Stiel (nur für den hellen Saum der Bananen am Boden). */
  ink?: string;
  stem?: string;
}

export const BANANA_YELLOW = "#FFD60A";

/** Zeichnet eine Banane mit Mittelpunkt (x, y) und Kantenlänge `size` (Pixel), gedreht um `rot`. */
export function drawBanana(c: Ctx, x: number, y: number, size: number, rot = 0, look: BananaLook = {}): void {
  const p = P();
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  const s = size / 32;
  c.scale(s, s);
  c.translate(-16, -16);
  c.lineJoin = "round"; c.lineCap = "round";
  c.lineWidth = look.line ?? 2.6;
  c.strokeStyle = look.ink ?? INK;
  c.fillStyle = look.fill ?? BANANA_YELLOW;
  c.fill(p.body);
  const spots = look.spots ?? 0;
  if (spots > 0) {
    c.save();
    c.clip(p.body);
    c.fillStyle = "rgba(110,64,24,0.75)";
    const pts = [[20.5, 12, 1.5], [16.8, 19.5, 1.2], [12, 24.4, 1.4], [22.4, 18, 1.1], [18.5, 14.8, 0.9], [9, 26.6, 1]];
    const n = Math.ceil(spots * pts.length);
    for (let i = 0; i < n; i++) { const [px, py, r] = pts[i]; c.beginPath(); c.ellipse(px, py, r * 1.2, r, 0.6, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  const shine = look.shine === undefined ? "#FFF3A3" : look.shine;
  if (shine) { c.save(); c.lineWidth = 2.2; c.strokeStyle = shine; c.stroke(p.shine); c.restore(); }
  c.stroke(p.body);
  c.fillStyle = look.stem ?? "#8A5A2B";
  c.fill(p.stem);
  c.lineWidth = look.ink ? c.lineWidth : 2.2; c.stroke(p.stem);
  c.fillStyle = look.stem ?? "#6B4320";
  c.beginPath(); c.arc(5, 27.6, 1.5, 0, Math.PI * 2); c.fill();
  c.restore();
}
