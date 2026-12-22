// Spezial-Ballons (Teil 2, 4.2 bis 4.5): eigene Materialien je Immunität, Anbauten der Flieger, Unterstützer und
// Schwergewichte, Immunitäts-Abzeichen mit den UI-Icons. Alles prozedural; gezeichnet einmal je Sprite.
// Aufrufe aus balloonArt.ts: inside (im Körper-Clip), outside (nach der Kontur), behind (vor dem Körper),
// front (nach dem Körper, vor dem Auge) und die Anhänger am Knoten (Gondel, Werkzeugtasche, Düse, Ketten).
import { INK, alpha, ellipse, mix, polygon, rrect, shade, type Ctx } from "./art";
import { drawIcon } from "./svgIcon";

/** Maße und Zeichenwerte eines Ballonkörpers (Welt-Pixel, Ursprung Bodenpunkt). */
export interface BodyG {
  x: number; cy: number; rx: number; ry: number;
  /** Grundgröße (Kollisionsradius × Darstellungsfaktor). */
  s: number;
  /** Blickrichtung 1 oder −1. */
  F: number;
  lw: number;
  col: string;
  /** 0–1: Blinklicht an/aus (Köder, Kommando). */
  frame: number;
}

function line(c: Ctx, col: string, w: number): void {
  c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke();
}

/** Zweifarbiger Metallstab: dunkler Rand, heller Kern. */
function bar(c: Ctx, s: number, dark = "#3E4757", light = "#DDE3EE", k = 1): void {
  line(c, dark, s * 0.12 * k);
  line(c, light, s * 0.045 * k);
}

/** Kontur der Birnenform als Näherung (für Anbauten am Rand): Punkt auf dem Umriss bei Winkel a (0 = rechts). */
function rim(g: BodyG, a: number, k = 1): [number, number] {
  const sy = Math.sin(a);
  const w = sy > 0 ? 1 - sy * 0.35 : 1; // unten schmaler
  return [g.x + Math.cos(a) * g.rx * w * k, g.cy - g.ry * 0.1 + sy * g.ry * (sy > 0 ? 1.08 : 0.92) * k];
}

// ---------- Materialien (4.2) ----------

/** Material im Körper-Clip (nach dem Grundmuster, vor Dicke und Rissen). */
export function materialInside(c: Ctx, m: string, g: BodyG): void {
  const { x, cy, rx, ry, s, col } = g;
  switch (m) {
    case "gummi": {
      // matter, dicker Gummi: Verlauf dämpfen, innerer Wulst, gelb-schwarzer Warnkragen am Knoten
      c.fillStyle = alpha(col, 0.38); c.fillRect(x - rx, cy - ry, rx * 2, ry * 2);
      ellipse(c, x, cy - ry * 0.05, rx * 0.86, ry * 0.86);
      c.strokeStyle = alpha(shade(col, -0.35), 0.45); c.lineWidth = s * 0.1; c.stroke();
      const y0 = cy + ry * 0.5;
      c.fillStyle = "#FFC93C"; c.fillRect(x - rx, y0, rx * 2, ry * 0.5);
      c.save();
      c.beginPath(); c.rect(x - rx, y0, rx * 2, ry * 0.5); c.clip();
      c.fillStyle = INK;
      const w = s * 0.13;
      for (let k = -8; k <= 8; k++) polygon(c, [x + k * w * 2, y0, x + k * w * 2 + w, y0, x + k * w * 2 + w - ry * 0.5, y0 + ry * 0.5, x + k * w * 2 - ry * 0.5, y0 + ry * 0.5]), c.fill();
      c.restore();
      c.beginPath(); c.moveTo(x - rx, y0); c.lineTo(x + rx, y0); line(c, INK, Math.max(1.2, s * 0.06));
      break;
    }
    case "kachel": {
      // Silberfolie mit Knitterfalten oben, dunkle Hitzeschutz-Kacheln unten
      for (const [px, py, k] of [[-0.5, -0.55, 1], [0.12, -0.72, -1], [0.45, -0.35, 1], [-0.18, -0.28, -1], [-0.62, -0.08, 1], [0.6, -0.62, -1]]) {
        const bx = x + px * rx, by = cy + py * ry, d = s * 0.12;
        c.beginPath(); c.moveTo(bx - d, by); c.lineTo(bx - d * 0.3, by - d * 0.5 * k); c.lineTo(bx + d * 0.3, by + d * 0.3 * k); c.lineTo(bx + d, by - d * 0.2 * k);
        line(c, "rgba(255,255,255,0.85)", 1.1);
        c.translate(0, 1.2); line(c, alpha(INK, 0.3), 0.9); c.translate(0, -1.2);
      }
      const h = ry * 0.22, w = s * 0.27, gap = Math.max(1, s * 0.05);
      for (let r = 0; r < 4; r++) {
        const y = cy + ry * 0.04 + r * (h + gap);
        for (let px = x - rx - w + (r % 2 ? w / 2 : 0); px < x + rx; px += w + gap) {
          rrect(c, px, y, w, h, Math.max(1, s * 0.05));
          c.fillStyle = r % 2 ? "#3A3F4A" : "#474D5A"; c.fill();
          c.strokeStyle = alpha(INK, 0.6); c.lineWidth = 0.8; c.stroke();
          c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(px + 1.5, y + 1, w - 3, Math.max(0.8, h * 0.18));
        }
      }
      break;
    }
    case "gluehdraht": {
      // warmer Schein, dann orange glühende Heizdrähte spiralförmig um den Körper
      const glow = c.createRadialGradient(x, cy + ry * 0.2, rx * 0.1, x, cy, ry * 1.1);
      glow.addColorStop(0, "rgba(255,150,70,0.45)"); glow.addColorStop(1, "rgba(255,150,70,0)");
      c.fillStyle = glow; c.fillRect(x - rx, cy - ry, rx * 2, ry * 2);
      for (const k of [-0.78, -0.3, 0.18, 0.66]) {
        c.beginPath();
        c.moveTo(x - rx * 1.1, cy + k * ry - ry * 0.32);
        c.quadraticCurveTo(x, cy + k * ry + ry * 0.3, x + rx * 1.1, cy + k * ry - ry * 0.06);
        line(c, "rgba(255,140,46,0.3)", s * 0.34);
        line(c, "#5A1A10", s * 0.13);
        line(c, "#FF8C2E", s * 0.08);
        line(c, "#FFE08A", s * 0.03);
      }
      break;
    }
    case "polster": {
      // gesteppt wie ein Kissen: Rautennähte, Polsterbeulen, Knöpfe an den Kreuzungen
      const st = s * 0.4, R = rx + ry * 1.3, n = Math.ceil(R / st);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const px = x + (i + j + 1) * st / 2, py = cy + (i - j) * st / 2;
        if (Math.abs(px - x) > rx || Math.abs(py - cy) > ry) continue;
        ellipse(c, px, py, st * 0.26, st * 0.22); c.fillStyle = "rgba(255,255,255,0.22)"; c.fill();
      }
      for (const sign of [1, -1]) for (let i = -n; i <= n; i++) {
        const u = i * st;
        c.beginPath(); c.moveTo(x + u - sign * ry * 1.3, cy - ry * 1.3); c.lineTo(x + u + sign * ry * 1.3, cy + ry * 1.3);
        line(c, alpha(shade(col, -0.4), 0.85), Math.max(1.4, s * 0.075));
        c.setLineDash([s * 0.06, s * 0.06]); c.translate(0.9, -0.9); line(c, "rgba(255,255,255,0.75)", 0.9); c.translate(-0.9, 0.9); c.setLineDash([]);
      }
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const px = x + (i + j) * st / 2, py = cy + (i - j) * st / 2;
        if (Math.abs(px - x) > rx || Math.abs(py - cy) > ry) continue;
        ellipse(c, px, py, s * 0.06, s * 0.06); c.fillStyle = shade(col, -0.3); c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke();
      }
      break;
    }
    case "glasur": {
      // durchscheinend: innerer Kern schimmert durch, Glasur sammelt sich unten, ein langer Glasurstreif
      ellipse(c, x + rx * 0.05, cy + ry * 0.08, rx * 0.5, ry * 0.52); c.fillStyle = alpha(shade(col, -0.45), 0.2); c.fill();
      c.fillStyle = alpha(shade(col, -0.25), 0.4); c.fillRect(x - rx, cy + ry * 0.55, rx * 2, ry * 0.5);
      c.beginPath(); c.moveTo(x - rx * 0.7, cy + ry * 0.2); c.quadraticCurveTo(x - rx * 0.72, cy - ry * 0.62, x - rx * 0.05, cy - ry * 0.82);
      line(c, "rgba(255,255,255,0.4)", s * 0.13);
      line(c, "rgba(255,255,255,0.85)", s * 0.035);
      break;
    }
    case "schlacke": {
      // klumpige Kruste aus Platten, dazwischen glimmende Risse
      const plates: number[][] = [
        [-1, -0.9, -0.15, -1, 0.05, -0.45, -0.55, -0.25, -1, -0.4],
        [0.05, -1, 1, -0.85, 1, -0.2, 0.45, -0.1, 0.12, -0.5],
        [-1, -0.3, -0.5, -0.15, -0.3, 0.45, -0.9, 0.7],
        [-0.22, -0.38, 0.38, 0.0, 0.25, 0.55, -0.22, 0.5],
        [0.5, 0.02, 1, -0.12, 1, 0.65, 0.35, 0.62],
        [-0.85, 0.75, -0.25, 0.58, 0.35, 0.7, 0.2, 1.1, -0.6, 1.1],
      ];
      plates.forEach((p, i) => {
        polygon(c, p.map((v, k) => (k % 2 ? cy + v * ry : x + v * rx)));
        c.fillStyle = i % 2 ? shade(col, 0.14) : shade(col, -0.12); c.fill();
        c.strokeStyle = alpha(INK, 0.55); c.lineWidth = 1; c.stroke();
      });
      for (const pts of [[-0.6, -0.27, -0.42, 0.05, -0.28, 0.42], [0.08, -0.5, 0.42, -0.08, 0.3, 0.58], [-0.25, 0.52, 0.0, 0.62, 0.35, 0.66]]) {
        c.beginPath();
        for (let k = 0; k < pts.length; k += 2) { const px = x + pts[k] * rx, py = cy + pts[k + 1] * ry; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
        line(c, "rgba(255,122,61,0.3)", s * 0.24);
        line(c, "#FF7A3D", s * 0.085);
        line(c, "#FFE066", s * 0.03);
      }
      break;
    }
    case "flecht": {
      // in Metallbast geflochten wie ein Korb: dunkle Lücken, waagrechte Bänder, senkrechte Staken drüber und drunter
      c.fillStyle = shade(col, -0.45); c.fillRect(x - rx, cy - ry, rx * 2, ry * 2);
      const h = s * 0.21, cw = s * 0.3, sw = s * 0.12;
      const rows = Math.ceil((ry * 2) / h) + 1;
      for (let r = 0; r < rows; r++) {
        const y = cy - ry + r * h;
        const gr = c.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, mix(col, "#EEF1F4", 0.45)); gr.addColorStop(0.55, col); gr.addColorStop(1, shade(col, -0.25));
        rrect(c, x - rx - 2, y + 0.8, rx * 2 + 4, h - 1.6, h * 0.45);
        c.fillStyle = gr; c.fill();
        c.strokeStyle = alpha(INK, 0.45); c.lineWidth = 0.7; c.stroke();
      }
      const cols = Math.ceil(rx / cw) + 1;
      for (let k = -cols; k <= cols; k++) for (let r = 0; r < rows; r++) {
        if ((r + k + 100) % 2) continue;
        const px = x + k * cw, y = cy - ry + r * h;
        c.fillStyle = shade(col, -0.1); c.fillRect(px - sw / 2, y - 0.5, sw, h + 1);
        c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(px - sw / 2 + 0.6, y, Math.max(0.7, sw * 0.22), h);
        c.strokeStyle = alpha(INK, 0.5); c.lineWidth = 0.7; c.strokeRect(px - sw / 2, y - 0.5, sw, h + 1);
      }
      break;
    }
  }
}

/** Material außerhalb des Clips, nach der Kontur (Käfigstäbe, Tropfnasen, Krustenbeulen, Drahtenden). */
export function materialOutside(c: Ctx, m: string, g: BodyG): void {
  const { x, cy, rx, ry, s, col, lw } = g;
  switch (m) {
    case "kaefig": {
      const bx = rx * 1.1, by = ry * 1.07;
      for (const k of [-1, -0.52, 0, 0.52, 1]) {
        c.beginPath(); c.moveTo(x, cy - by); c.quadraticCurveTo(x + k * bx * 2, cy, x, cy + by);
        bar(c, s);
      }
      // Äquatorring vorne mit Nieten an den Kreuzungen
      const ey = cy + ry * 0.05, er = ry * 0.2;
      c.beginPath(); c.ellipse(x, ey, bx, er, 0, 0, Math.PI); bar(c, s);
      for (const k of [-0.97, -0.52, 0, 0.52, 0.97]) {
        ellipse(c, x + k * bx, ey + er * Math.sqrt(Math.max(0, 1 - k * k)), s * 0.065, s * 0.065);
        c.fillStyle = "#F1F3F5"; c.fill(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
      }
      // Deckel oben mit Öse
      ellipse(c, x, cy - by, s * 0.16, s * 0.07); c.fillStyle = "#8D99AE"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.arc(x, cy - by - s * 0.1, s * 0.07, Math.PI, 0); line(c, INK, Math.max(1, s * 0.05));
      break;
    }
    case "glasur": {
      // grünliche Tropfnasen am unteren Rand
      for (const [f, len] of [[-0.5, 0.3], [0.12, 0.44], [0.56, 0.24]]) {
        const a = Math.acos(f) ; const [px, py] = rim(g, a, 0.96);
        const w = s * 0.12, L = s * len;
        rrect(c, px - w / 2, py - s * 0.08, w, L, w / 2);
        c.fillStyle = alpha(shade(col, -0.1), 0.92); c.fill();
        ellipse(c, px, py + L - s * 0.04, w * 0.72, w * 0.8); c.fill();
        c.lineWidth = 1; c.strokeStyle = alpha(INK, 0.8);
        c.beginPath(); c.moveTo(px - w / 2, py); c.lineTo(px - w / 2, py + L - s * 0.08); c.stroke();
        c.beginPath(); c.moveTo(px + w / 2, py); c.lineTo(px + w / 2, py + L - s * 0.08); c.stroke();
        c.beginPath(); c.ellipse(px, py + L - s * 0.04, w * 0.72, w * 0.8, 0, -0.35, Math.PI + 0.35); c.stroke();
        ellipse(c, px - w * 0.2, py + L - s * 0.08, w * 0.18, w * 0.22); c.fillStyle = "rgba(255,255,255,0.8)"; c.fill();
      }
      break;
    }
    case "schlacke": {
      // Krustenbeulen auf dem Umriss
      for (const a of [-2.5, -1.2, -0.35, 0.5, 2.35, 3.3]) {
        const [px, py] = rim(g, a, 0.97);
        ellipse(c, px, py, s * 0.15, s * 0.12);
        c.fillStyle = shade(col, 0.06); c.fill(); c.lineWidth = lw * 0.7; c.strokeStyle = INK; c.stroke();
      }
      break;
    }
    case "gluehdraht": {
      // ein abstehendes Drahtende mit glühender Spitze
      const [px, py] = rim(g, 2.35, 0.98);
      c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px - s * 0.2, py + s * 0.05, px - s * 0.28, py + s * 0.24);
      line(c, "#5A1A10", s * 0.1); line(c, "#FF8C2E", s * 0.05);
      ellipse(c, px - s * 0.28, py + s * 0.24, s * 0.12, s * 0.12); c.fillStyle = "rgba(255,200,90,0.45)"; c.fill();
      ellipse(c, px - s * 0.28, py + s * 0.24, s * 0.05, s * 0.05); c.fillStyle = "#FFE08A"; c.fill();
      break;
    }
  }
}

/** Kontur-Breite und Glanzfleck je Material. */
export function materialLook(m: string | undefined): { lwK: number; gloss: boolean; fillA: number } {
  switch (m) {
    case "gummi": return { lwK: 1.6, gloss: false, fillA: 1 };
    case "polster": return { lwK: 1.25, gloss: true, fillA: 1 };
    case "schlacke": return { lwK: 1.15, gloss: false, fillA: 1 };
    case "glasur": return { lwK: 1, gloss: false, fillA: 0.72 };
    default: return { lwK: 1, gloss: true, fillA: 1 };
  }
}

// ---------- Immunitäts-Abzeichen ----------

/** Kleine Plaketten mit dem UI-Icon der Schadensart, unten am Körper (hinten, damit das Auge frei bleibt). */
export function immunBadges(c: Ctx, immun: readonly string[], g: BodyG): void {
  const r = Math.max(4.5, g.s * 0.3);
  const n = Math.min(2, immun.length);
  for (let i = 0; i < n; i++) {
    const bx = g.x - g.F * (g.rx * 0.5 - i * r * 1.9), by = g.cy + g.ry * 0.52 - i * r * 0.3;
    ellipse(c, bx, by, r, r);
    c.fillStyle = "#FFF6E5"; c.fill(); c.lineWidth = Math.max(1.2, r * 0.22); c.strokeStyle = INK; c.stroke();
    drawIcon(c, immun[i], bx, by, r * 1.55);
  }
}

// ---------- Formen (4.3 bis 4.5) ----------

/** Kleiner Ballon (Traube, Kinder-Hinweis): matte Fläche, Kontur, Glanzfleck, Knoten. */
function miniBalloon(c: Ctx, x: number, y: number, r: number, col: string, lw: number, knotTo?: [number, number]): void {
  if (knotTo) { c.beginPath(); c.moveTo(x, y + r * 1.05); c.quadraticCurveTo((x + knotTo[0]) / 2, y + r * 1.6, knotTo[0], knotTo[1]); line(c, INK, Math.max(0.8, lw * 0.4)); }
  const rx = r * 0.86;
  c.beginPath();
  c.moveTo(x, y - r);
  c.bezierCurveTo(x + rx * 0.62, y - r, x + rx, y - r * 0.6, x + rx, y - r * 0.1);
  c.bezierCurveTo(x + rx, y + r * 0.42, x + rx * 0.45, y + r * 0.88, x, y + r);
  c.bezierCurveTo(x - rx * 0.45, y + r * 0.88, x - rx, y + r * 0.42, x - rx, y - r * 0.1);
  c.bezierCurveTo(x - rx, y - r * 0.6, x - rx * 0.62, y - r, x, y - r);
  c.closePath();
  const gr = c.createRadialGradient(x - rx * 0.38, y - r * 0.45, rx * 0.08, x, y, r * 1.2);
  gr.addColorStop(0, shade(col, 0.26)); gr.addColorStop(0.5, col); gr.addColorStop(1, shade(col, -0.3));
  c.fillStyle = gr; c.fill(); line(c, INK, lw * 0.75);
  c.save(); c.translate(x - rx * 0.4, y - r * 0.5); c.rotate(-0.6); ellipse(c, 0, 0, rx * 0.18, r * 0.09); c.fillStyle = "rgba(255,255,255,0.55)"; c.fill(); c.restore();
  polygon(c, [x - r * 0.12, y + r * 1.14, x + r * 0.12, y + r * 1.14, x, y + r * 0.94]);
  c.fillStyle = shade(col, -0.2); c.fill(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
}

/** Propellerscheibe in Seitenansicht (Bewegungsunschärfe; dreht im Bild nicht, wirkt aber schnell). */
function propDisc(c: Ctx, x: number, y: number, rx: number, ry: number, s: number): void {
  ellipse(c, x, y, rx, ry); c.fillStyle = "rgba(221,227,238,0.5)"; c.fill(); c.lineWidth = 1; c.strokeStyle = alpha(INK, 0.55); c.stroke();
  c.beginPath(); c.moveTo(x - rx * 0.6, y - ry * 0.75); c.lineTo(x + rx * 0.6, y + ry * 0.75); line(c, alpha(INK, 0.35), Math.max(0.8, s * 0.05));
  ellipse(c, x, y, Math.max(1.2, s * 0.06), Math.max(1.2, s * 0.06)); c.fillStyle = "#5C6378"; c.fill();
}

/** Anbauten hinter dem Körper. */
export function formBehind(c: Ctx, form: string, g: BodyG, kidColor?: string): void {
  const { x, cy, rx, ry, s, F, lw, col } = g;
  const top = cy - ry;
  switch (form) {
    case "hoehen": {
      // vier kleine Auftriebsflügel, nach hinten gepfeilt
      for (const side of [-1, 1]) for (const [h, k] of [[-0.28, 1], [0.38, 0.72]]) {
        const bx = x + side * rx * 0.86, by = cy + h * ry, L = s * 0.55 * k, d = side;
        polygon(c, [bx, by - s * 0.12 * k, bx + d * L, by + s * 0.04 * k, bx + d * L * 0.92, by + s * 0.2 * k, bx, by + s * 0.14 * k]);
        c.fillStyle = "#E9F6FF"; c.fill(); line(c, INK, lw * 0.75);
        c.beginPath(); c.moveTo(bx + d * L * 0.25, by - s * 0.02 * k); c.lineTo(bx + d * L * 0.85, by + s * 0.1 * k); line(c, col, Math.max(1, s * 0.07 * k));
      }
      break;
    }
    case "traube": {
      // Bündel: vier kleine Türkis-Ballons (die Kinder) um den Mittelballon
      const kc = kidColor ?? "#2EC4B6", knot: [number, number] = [x, cy + ry * 1.02];
      for (const [px, py, r] of [[-1.05, -0.62, 0.46], [1.02, -0.68, 0.44], [-1.12, 0.2, 0.42], [1.1, 0.26, 0.42]]) miniBalloon(c, x + px * rx, cy + py * ry, rx * r, kc, lw, knot);
      break;
    }
    case "flick": {
      // zwei kleine Rotoren auf Masten
      for (const side of [-1, 1]) {
        const mx = x + side * rx * 0.55, my = top + ry * 0.25;
        c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + side * s * 0.1, my - s * 0.4); line(c, INK, Math.max(1.2, s * 0.08));
        ellipse(c, mx + side * s * 0.1, my - s * 0.44, s * 0.36, s * 0.07); c.fillStyle = "rgba(221,227,238,0.55)"; c.fill(); c.lineWidth = 1; c.strokeStyle = alpha(INK, 0.55); c.stroke();
        c.beginPath(); c.moveTo(mx + side * s * 0.1 - s * 0.3, my - s * 0.46); c.lineTo(mx + side * s * 0.1 + s * 0.3, my - s * 0.42); line(c, alpha(INK, 0.4), Math.max(0.8, s * 0.04));
        ellipse(c, mx + side * s * 0.1, my - s * 0.44, s * 0.06, s * 0.05); c.fillStyle = "#5C6378"; c.fill();
      }
      break;
    }
    case "nebel": {
      // Düsen an beiden Seiten, violetter Nebel quillt heraus
      for (const side of [-1, 1]) {
        const nx = x + side * rx * 0.9, ny = cy + ry * 0.28;
        for (const [d, r, a] of [[0.45, 0.18, 0.5], [0.75, 0.24, 0.36], [1.05, 0.28, 0.22]]) {
          ellipse(c, nx + side * s * d, ny - s * d * 0.25, s * r, s * r * 0.85); c.fillStyle = alpha("#E0B3FF", a); c.fill();
        }
        rrect(c, nx - (side < 0 ? s * 0.32 : 0), ny - s * 0.09, s * 0.32, s * 0.18, s * 0.05);
        c.fillStyle = "#8D99AE"; c.fill(); line(c, INK, lw * 0.7);
        ellipse(c, nx + side * s * 0.32, ny, s * 0.05, s * 0.11); c.fillStyle = "#4A5068"; c.fill(); line(c, INK, Math.max(0.8, lw * 0.4));
      }
      break;
    }
    case "schirm": {
      // Schirmstock (der Schirm selbst kommt vorne)
      c.save(); c.translate(x + F * rx * 0.42, top - s * 0.32); c.rotate(F * 0.32);
      c.beginPath(); c.moveTo(0, -ry * 0.62); c.lineTo(0, ry * 1.2); line(c, INK, Math.max(1.6, s * 0.11)); line(c, "#C9A66B", Math.max(0.8, s * 0.05));
      c.restore();
      break;
    }
    case "kommando": {
      // Funkmast mit blinkender Spitze
      const mx = x - F * rx * 0.18, my = top + s * 0.12, h = s * 0.95;
      c.beginPath(); c.moveTo(mx, my); c.lineTo(mx, my - h); line(c, INK, Math.max(1.6, s * 0.1)); line(c, "#B8C0CC", Math.max(0.8, s * 0.045));
      for (const k of [0.45, 0.7]) { c.beginPath(); c.moveTo(mx - s * 0.14 * (1 - k * 0.4), my - h * k); c.lineTo(mx + s * 0.14 * (1 - k * 0.4), my - h * k); line(c, INK, Math.max(1, s * 0.06)); }
      const on = g.frame % 2 === 1;
      if (on) { ellipse(c, mx, my - h, s * 0.22, s * 0.22); c.fillStyle = "rgba(255,92,58,0.35)"; c.fill(); }
      ellipse(c, mx, my - h, s * 0.09, s * 0.09); c.fillStyle = on ? "#FF5C3A" : "#8A2A20"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
      break;
    }
  }
}

/** Inneres Zubehör im Körper-Clip (Schimmer, Flicken, Spiegel, Gurt, Schweißnähte). */
export function formInside(c: Ctx, form: string, g: BodyG): void {
  const { x, cy, rx, ry, s, F, col } = g;
  switch (form) {
    case "hoehen": {
      // hellblauer Schimmer in zwei schrägen Bahnen
      for (const [o, w, a] of [[-0.35, 0.22, 0.32], [0.18, 0.1, 0.24]]) {
        polygon(c, [x + (o - w) * rx, cy + ry, x + (o + w) * rx, cy + ry, x + (o + w + 0.5) * rx, cy - ry, x + (o - w + 0.5) * rx, cy - ry]);
        c.fillStyle = alpha("#E6F7FF", a); c.fill();
      }
      break;
    }
    case "flick": {
      // Flicken-Patchwork mit Stichen
      for (const [px, py, w, h, r, pc] of [[-0.45, -0.45, 0.42, 0.3, -0.25, "#F2E3C6"], [0.35, -0.55, 0.36, 0.26, 0.3, "#FFD6A5"], [-0.15, 0.1, 0.46, 0.3, 0.12, "#BDE0FE"], [0.5, 0.22, 0.32, 0.28, -0.4, "#E4C1F9"], [-0.62, 0.32, 0.3, 0.24, 0.5, "#FFF3B0"]] as const) {
        c.save(); c.translate(x + px * rx, cy + py * ry); c.rotate(r);
        rrect(c, -s * w / 2, -s * h / 2, s * w, s * h, s * 0.04);
        c.fillStyle = pc; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
        rrect(c, -s * w / 2 + 1.6, -s * h / 2 + 1.6, s * w - 3.2, s * h - 3.2, s * 0.03);
        c.setLineDash([1.6, 1.6]); c.strokeStyle = alpha(INK, 0.6); c.lineWidth = 0.7; c.stroke(); c.setLineDash([]);
        c.restore();
      }
      break;
    }
    case "koeder": {
      // Spiegelfläche aus Facetten, ein Lichtreflex quer darüber
      const f = s * 0.21;
      for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
        const px = x + i * f + (j % 2 ? f / 2 : 0), py = cy + j * f;
        if (Math.abs(px - x) > rx + f || Math.abs(py - cy) > ry + f) continue;
        const h = ((i * 7 + j * 13 + 100) % 5) / 4;
        c.fillStyle = mix("#8D9BB0", "#F4F7FB", h); c.fillRect(px - f / 2 + 0.5, py - f / 2 + 0.5, f - 1, f - 1);
      }
      polygon(c, [x - rx * 0.9, cy + ry * 0.1, x - rx * 0.6, cy + ry * 0.1, x + rx * 0.2, cy - ry, x - rx * 0.1, cy - ry]);
      c.fillStyle = "rgba(255,255,255,0.5)"; c.fill();
      break;
    }
    case "gondel": {
      // Tragegurt mit Ösen, an dem die Gondelseile hängen
      const y = cy + ry * 0.36, h = ry * 0.16;
      c.fillStyle = shade(col, -0.35); c.fillRect(x - rx, y, rx * 2, h);
      c.strokeStyle = alpha(INK, 0.6); c.lineWidth = 1; c.strokeRect(x - rx - 2, y, rx * 2 + 4, h);
      for (const k of [-0.7, -0.25, 0.25, 0.7]) { ellipse(c, x + k * rx, y + h / 2, s * 0.05, s * 0.05); c.fillStyle = "#DDE3EE"; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke(); }
      break;
    }
    case "titan": {
      // Schweißnähte als Raupen
      for (const k of [-0.42, 0.38]) {
        c.beginPath();
        for (let t = 0; t <= 1.001; t += 0.08) {
          const py = cy - ry + t * ry * 2, px = x + k * rx * Math.sin(Math.PI * t) * 1.15;
          if (t === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        line(c, alpha(shade(col, 0.35), 0.9), s * 0.08);
        c.setLineDash([s * 0.04, s * 0.05]); line(c, alpha(INK, 0.55), s * 0.08); c.setLineDash([]);
      }
      break;
    }
    case "nebel": {
      // helle Nebelschlieren
      for (const [o, a] of [[-0.25, 0.32], [0.3, 0.22]]) {
        c.beginPath(); c.moveTo(x - rx, cy + o * ry); c.bezierCurveTo(x - rx * 0.3, cy + o * ry - ry * 0.35, x + rx * 0.2, cy + o * ry + ry * 0.3, x + rx, cy + o * ry - ry * 0.1);
        line(c, alpha("#F3E1FF", a), s * 0.16);
      }
      break;
    }
    case "kommando": {
      // goldene Zierlitze
      const y = cy + ry * 0.3;
      c.beginPath(); c.moveTo(x - rx, y); c.quadraticCurveTo(x, y + ry * 0.2, x + rx, y);
      line(c, "#FFC93C", s * 0.1); line(c, alpha(INK, 0.4), 0.8);
      void F;
      break;
    }
  }
}

/** Anbauten vor dem Körper (Schirm, Kommandokappe, Blinklampe). */
export function formFront(c: Ctx, form: string, g: BodyG): void {
  const { x, cy, rx, ry, s, F, lw, col } = g;
  const top = cy - ry;
  switch (form) {
    case "schirm": {
      // aufgespannter Schirm, nach vorn geneigt wie ein Schild
      c.save(); c.translate(x + F * rx * 0.42, top - s * 0.32); c.rotate(F * 0.32);
      const W = rx * 1.3, H = ry * 0.66, n = 5, seg = (W * 2) / n;
      const canopy = (): void => {
        c.beginPath(); c.moveTo(-W, 0);
        c.bezierCurveTo(-W, -H * 0.75, -W * 0.45, -H, 0, -H);
        c.bezierCurveTo(W * 0.45, -H, W, -H * 0.75, W, 0);
        for (let i = 0; i < n; i++) c.quadraticCurveTo(W - (i + 0.5) * seg, -H * 0.2, W - (i + 1) * seg, 0);
        c.closePath();
      };
      canopy(); c.fillStyle = col; c.fill();
      c.save(); canopy(); c.clip();
      for (let i = 0; i < n; i += 2) {
        const x0 = -W + i * seg, x1 = x0 + seg;
        polygon(c, [0, -H, x0, 0, x1, 0]); c.fillStyle = mix(col, "#FFFFFF", 0.5); c.fill();
      }
      for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(0, -H); c.lineTo(-W + i * seg, 0); line(c, alpha(INK, 0.45), 1); }
      c.restore();
      canopy(); line(c, INK, lw);
      ellipse(c, 0, -H - s * 0.06, s * 0.07, s * 0.07); c.fillStyle = "#C9A66B"; c.fill(); line(c, INK, 1);
      c.restore();
      break;
    }
    case "kommando": {
      // Kommandokappe mit Schirm nach vorn und Stern
      const cx = x, by = top + ry * 0.2, w = rx * 0.62, h = s * 0.36;
      c.beginPath(); c.moveTo(cx - w, by); c.lineTo(cx - w * 0.85, by - h); c.quadraticCurveTo(cx, by - h * 1.35, cx + w * 0.85, by - h); c.lineTo(cx + w, by); c.closePath();
      c.fillStyle = "#22264A"; c.fill(); line(c, INK, lw * 0.8);
      c.fillStyle = "#FFC93C"; c.fillRect(cx - w * 0.95, by - h * 0.32, w * 1.9, h * 0.22);
      c.beginPath(); c.ellipse(cx + F * w * 0.55, by + s * 0.02, w * 0.62, s * 0.11, F * 0.12, 0, Math.PI); c.fillStyle = INK; c.fill();
      // Stern
      const sx = cx + F * w * 0.1, sy = by - h * 0.65, r = s * 0.12;
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; if (i) c.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); else c.moveTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
      c.closePath(); c.fillStyle = "#FFC93C"; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke();
      break;
    }
    case "koeder": {
      // Blinklicht oben
      const lx = x - F * rx * 0.1, ly = top - s * 0.05, on = g.frame % 2 === 1;
      rrect(c, lx - s * 0.08, ly - s * 0.05, s * 0.16, s * 0.12, s * 0.03); c.fillStyle = "#5C6378"; c.fill(); line(c, INK, 1);
      if (on) { ellipse(c, lx, ly - s * 0.14, s * 0.3, s * 0.3); c.fillStyle = "rgba(255,201,60,0.35)"; c.fill(); }
      c.beginPath(); c.arc(lx, ly - s * 0.05, s * 0.13, Math.PI, 0); c.closePath();
      c.fillStyle = on ? "#FFE066" : "#B08A2E"; c.fill(); line(c, INK, 1.1);
      if (on) { c.beginPath(); c.arc(lx - s * 0.04, ly - s * 0.1, s * 0.04, 0, Math.PI * 2); c.fillStyle = "#FFFFFF"; c.fill(); }
      break;
    }
  }
}

// ---------- Anhänger am Knoten ----------

/** Gondel mit zwei Propellern (Gondelballon). Gibt die Unterkante zurück. */
export function gondola(c: Ctx, g: BodyG, knotY: number): number {
  const { x, cy, rx, ry, s, lw } = g;
  const gy = knotY + s * 0.38, gw = rx * 0.78, gh = s * 0.3;
  // Seile vom Gurt zur Gondel
  for (const side of [-1, 1]) { c.beginPath(); c.moveTo(x + side * rx * 0.72, cy + ry * 0.44); c.lineTo(x + side * gw * 0.88, gy); line(c, INK, Math.max(0.9, s * 0.05)); }
  c.beginPath(); c.moveTo(x, knotY + s * 0.1); c.lineTo(x, gy); line(c, INK, Math.max(0.9, s * 0.05));
  // Rumpf wie ein kleines Boot
  c.beginPath(); c.moveTo(x - gw * 1.08, gy - s * 0.04); c.lineTo(x + gw * 1.08, gy - s * 0.04);
  c.quadraticCurveTo(x + gw * 0.95, gy + gh, x + gw * 0.5, gy + gh); c.lineTo(x - gw * 0.5, gy + gh); c.quadraticCurveTo(x - gw * 0.95, gy + gh, x - gw * 1.08, gy - s * 0.04);
  c.closePath(); c.fillStyle = "#A9714B"; c.fill(); line(c, INK, lw * 0.8);
  c.beginPath(); c.moveTo(x - gw * 0.98, gy + gh * 0.38); c.lineTo(x + gw * 0.98, gy + gh * 0.38); line(c, alpha(INK, 0.45), 0.9);
  for (const k of [-0.5, 0, 0.5]) { ellipse(c, x + k * gw, gy + gh * 0.62, s * 0.05, s * 0.05); c.fillStyle = "#FFE8C2"; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke(); }
  // Propeller an Auslegern
  for (const side of [-1, 1]) {
    const px = x + side * (gw * 1.08 + s * 0.22), py = gy + gh * 0.3;
    c.beginPath(); c.moveTo(x + side * gw * 0.95, py); c.lineTo(px, py); line(c, INK, Math.max(1, s * 0.07));
    propDisc(c, px, py, s * 0.08, s * 0.3, s);
  }
  return gy + gh;
}

/** Werkzeugtasche mit Schraubenschlüssel (Flickballon). */
export function toolBag(c: Ctx, g: BodyG, knotY: number): number {
  const { x, s } = g;
  const ty = knotY + s * 0.3, w = s * 0.46, h = s * 0.32;
  c.beginPath(); c.moveTo(x, knotY + s * 0.12); c.lineTo(x, ty); line(c, INK, Math.max(0.9, s * 0.05));
  // Schlüssel ragt heraus
  c.save(); c.translate(x + w * 0.22, ty); c.rotate(0.5);
  c.fillStyle = "#B8C0CC"; c.fillRect(-s * 0.04, -s * 0.3, s * 0.08, s * 0.32); c.lineWidth = 0.9; c.strokeStyle = INK; c.strokeRect(-s * 0.04, -s * 0.3, s * 0.08, s * 0.32);
  c.beginPath(); c.arc(0, -s * 0.32, s * 0.09, 0.6, Math.PI * 2 - 0.6 + Math.PI); c.fillStyle = "#B8C0CC"; c.fill(); c.stroke();
  c.restore();
  rrect(c, x - w / 2, ty, w, h, s * 0.07); c.fillStyle = "#8A5A3C"; c.fill(); line(c, INK, Math.max(1, s * 0.06));
  c.beginPath(); c.moveTo(x - w / 2, ty + h * 0.38); c.quadraticCurveTo(x, ty + h * 0.6, x + w / 2, ty + h * 0.38); line(c, INK, Math.max(0.8, s * 0.04));
  ellipse(c, x, ty + h * 0.5, s * 0.04, s * 0.04); c.fillStyle = "#FFC93C"; c.fill();
  return ty + h;
}

/** Druckluftdüse unter dem Knoten (Sprungballon). Gibt die Unterkante zurück. */
export function nozzle(c: Ctx, g: BodyG, knotY: number): number {
  const { x, s } = g;
  const y0 = knotY + s * 0.12, y1 = y0 + s * 0.24;
  polygon(c, [x - s * 0.08, y0, x + s * 0.08, y0, x + s * 0.17, y1, x - s * 0.17, y1]);
  c.fillStyle = "#8D99AE"; c.fill(); line(c, INK, Math.max(1, s * 0.06));
  ellipse(c, x, y1, s * 0.17, s * 0.05); c.fillStyle = "#4A5068"; c.fill(); line(c, INK, 0.9);
  return y1;
}

/** Ankerkette aus Gliedern von (x0, y0) nach (x1, y1). */
export function chain(c: Ctx, x0: number, y0: number, x1: number, y1: number, s: number, col = "#8D99AE"): void {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(L / (s * 0.13)));
  const a = Math.atan2(y1 - y0, x1 - x0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t;
    c.save(); c.translate(px, py); c.rotate(a);
    if (i % 2) { c.beginPath(); c.moveTo(-s * 0.08, 0); c.lineTo(s * 0.08, 0); line(c, INK, Math.max(1.4, s * 0.075)); line(c, col, Math.max(0.6, s * 0.03)); }
    else { ellipse(c, 0, 0, s * 0.085, s * 0.055); c.strokeStyle = INK; c.lineWidth = Math.max(1.2, s * 0.06); c.stroke(); c.strokeStyle = col; c.lineWidth = Math.max(0.5, s * 0.025); c.stroke(); }
    c.restore();
  }
}

/** Anker am Ende der Kette. */
export function anchor(c: Ctx, x: number, y: number, s: number, gold = false): void {
  c.beginPath(); c.moveTo(x, y - s * 0.12); c.lineTo(x, y + s * 0.12);
  c.moveTo(x - s * 0.17, y + s * 0.01); c.quadraticCurveTo(x, y + s * 0.26, x + s * 0.17, y + s * 0.01);
  c.moveTo(x - s * 0.09, y - s * 0.05); c.lineTo(x + s * 0.09, y - s * 0.05);
  line(c, INK, Math.max(2, s * 0.13)); line(c, gold ? "#C9A66B" : "#8D99AE", Math.max(0.8, s * 0.05));
  ellipse(c, x, y - s * 0.15, s * 0.05, s * 0.05); c.lineWidth = Math.max(1, s * 0.04); c.strokeStyle = INK; c.stroke();
}

/** Federbein in der Ballastleine (Sprungballon). */
export function spring(c: Ctx, x0: number, y0: number, x1: number, y1: number, s: number): void {
  const n = 6;
  c.beginPath(); c.moveTo(x0, y0);
  for (let i = 1; i < n; i++) {
    const t = i / n, px = x0 + (x1 - x0) * t + (i % 2 ? 1 : -1) * s * 0.1, py = y0 + (y1 - y0) * t;
    c.lineTo(px, py);
  }
  c.lineTo(x1, y1);
  line(c, INK, Math.max(1.6, s * 0.09)); line(c, "#DDE3EE", Math.max(0.6, s * 0.035));
}
