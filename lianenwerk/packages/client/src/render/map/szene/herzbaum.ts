// Der Herzbaum: knorriger Stamm mit Wurzeln, Herzhöhle, dichte Blattkrone mit rosa Blüten. Stamm und Krone sind
// vorgemalt (je Auflösung einmal), nur Herz, Lichtschein und das leise Wiegen der Krone bewegen sich.
import type { Ctx } from "../../art";
import { alpha, baustein, bodenSchatten, leinwand, mix, neuerMaler, oval, rund, schein, shade, wuerfel, klecks, type Bild, type Maler, type Pkt } from "./malkasten";
import { BRAUN, gewaechs, type Rohr } from "./holz";
import { blattrose, gaensebluemchen, graesBueschel, stein, type Laubton } from "./laub";

const KRONE: Laubton = { tief: "#0E4A2C", dunkel: "#1B7A3E", mittel: "#2FA94F", hell: "#5CCB57", licht: "#A8EC6B" };
const S = 72;
const speicher = new Map<number, Maler>();

function malerFuer(k: number): Maler {
  const key = Math.round(k * 50) / 50 || 0.02;
  let m = speicher.get(key);
  if (m) return m;
  // höchstens drei Auflösungen aufheben (Spiel, Vorschau, Drehen des Geräts)
  if (speicher.size > 2) speicher.delete(speicher.keys().next().value!);
  m = neuerMaler(leinwand(1, 1).c, key, { x0: -1e6, y0: -1e6, x1: 1e6, y1: 1e6 });
  speicher.set(key, m);
  return m;
}

function herzweg(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  c.moveTo(x, y + r * 0.95);
  c.bezierCurveTo(x - r * 1.55, y - r * 0.1, x - r * 0.95, y - r * 1.25, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.95, y - r * 1.25, x + r * 1.55, y - r * 0.1, x, y + r * 0.95);
  c.closePath();
}

function stamm(c: Ctx, fein: boolean): void {
  const s = S, rnd = wuerfel(77);
  bodenSchatten(c, 8, s * 0.16, s * 1.7, s * 0.62, 0.55, "#10210A");
  const R = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, b: number): Rohr => ({ p: [x0 * s, y0 * s, x1 * s, y1 * s, x2 * s, y2 * s, x3 * s, y3 * s], b: b * s });
  const wurzeln: Rohr[] = [
    R(-0.2, -0.7, -0.42, -0.1, -0.86, -0.12, -1.42, 0.1, 0.42), R(0.22, -0.7, 0.44, -0.1, 0.9, -0.14, 1.46, 0.06, 0.42),
    R(-0.24, -0.6, -0.4, 0.1, -0.7, 0.12, -1.08, 0.42, 0.42), R(0.26, -0.6, 0.42, 0.1, 0.76, 0.1, 1.12, 0.38, 0.42),
    R(-0.08, -0.5, -0.16, 0.14, -0.34, 0.26, -0.5, 0.56, 0.4), R(0.12, -0.5, 0.2, 0.14, 0.34, 0.24, 0.46, 0.54, 0.4),
  ];
  const form = () => {
    c.beginPath(); c.moveTo(-s * 0.5, -s * 0.02);
    c.bezierCurveTo(-s * 0.42, -s * 0.2, -s * 0.44, -s * 0.5, -s * 0.42, -s * 0.8); c.bezierCurveTo(-s * 0.42, -s * 1.05, -s * 0.62, -s * 1.25, -s * 0.86, -s * 1.5);
    c.lineTo(-s * 0.56, -s * 1.62); c.quadraticCurveTo(-s * 0.3, -s * 1.3, -s * 0.12, -s * 1.22); c.lineTo(-s * 0.08, -s * 1.7); c.lineTo(s * 0.2, -s * 1.7); c.lineTo(s * 0.16, -s * 1.2);
    c.quadraticCurveTo(s * 0.4, -s * 1.32, s * 0.6, -s * 1.62); c.lineTo(s * 0.88, -s * 1.48); c.bezierCurveTo(s * 0.62, -s * 1.2, s * 0.46, -s * 1.0, s * 0.45, -s * 0.76);
    c.bezierCurveTo(s * 0.44, -s * 0.5, s * 0.44, -s * 0.2, s * 0.52, -s * 0.02); c.quadraticCurveTo(0, s * 0.3, -s * 0.5, -s * 0.02); c.closePath();
  };
  gewaechs(c, wurzeln, form, BRAUN, -s * 0.75, s * 0.8, rnd, fein, 3.2, 6);
  c.save(); form(); c.clip();
  // Rindenfurchen: dunkle Rille, daneben ein Lichtgrat
  if (fein) for (let i = 0; i < 26; i++) {
    const q = (i + rnd() * 0.8) / 26 - 0.5, y0 = -s * (0.55 + rnd() * 1.0), l = s * (0.3 + rnd() * 0.45), x = q * s * 0.92, bg = (rnd() - 0.5) * 9;
    c.beginPath(); c.moveTo(x, y0); c.bezierCurveTo(x + bg, y0 + l * 0.3, x - bg, y0 + l * 0.7, x * 1.08, y0 + l); c.lineWidth = 1.6 + rnd() * 1.8; c.strokeStyle = alpha(BRAUN.furche, 0.7); c.stroke();
    c.beginPath(); c.moveTo(x - 2.2, y0 + 2); c.bezierCurveTo(x + bg - 2.2, y0 + l * 0.3, x - bg - 2.2, y0 + l * 0.7, x * 1.08 - 2.2, y0 + l); c.lineWidth = 1.1; c.strokeStyle = alpha(BRAUN.licht, q < 0.12 ? 0.5 : 0.22); c.stroke();
  }
  // Schatten der Krone
  const k = c.createLinearGradient(0, -s * 1.6, 0, -s * 0.7); k.addColorStop(0, "rgba(16,30,8,0.75)"); k.addColorStop(1, "rgba(16,30,8,0)"); c.fillStyle = k; c.fillRect(-s, -s * 1.8, s * 2, s * 1.2);
  c.restore();
  // Moos auf den Wurzeln und an der Seite
  c.save();
  for (const [mx, my, a, b] of [[-0.78, -0.02, 0.2, 0.07], [-0.35, -0.86, 0.07, 0.2], [0.72, 0.0, 0.17, 0.06], [-0.34, 0.26, 0.09, 0.06]] as const) { rund(c, klecks(mx * s, my * s, a * s, b * s, rnd, 12, 0.5), 4); c.fillStyle = alpha("#6FB336", 0.85); c.fill(); for (let i = 0; i < 14; i++) { oval(c, (mx + (rnd() - 0.5) * a * 1.7) * s, (my + (rnd() - 0.5) * b * 1.7) * s, 1.8, 1.4); c.fillStyle = alpha(rnd() > 0.5 ? "#B5E25C" : "#3F7F1E", 0.8); c.fill(); } }
  c.restore();
  // Herzhöhle mit wulstigem Rand
  herzweg(c, 0, -s * 0.52, s * 0.33); c.fillStyle = "#B87C48"; c.fill(); c.strokeStyle = "#3A1E0D"; c.lineWidth = 2.6; c.stroke();
  herzweg(c, 1, -s * 0.5, s * 0.27); c.fillStyle = "#2A0D12"; c.fill(); c.strokeStyle = alpha("#5A2F16", 0.9); c.lineWidth = 3; c.stroke();
  // Beiwerk am Fuß
  stein(c, -s * 1.12, s * 0.44, 9, "#A9A898", rnd); stein(c, s * 1.16, s * 0.36, 11, "#A4A79B", rnd);
  for (const [x, y] of [[-0.62, 0.5], [0.08, 0.62], [0.72, 0.5], [-1.34, 0.26], [1.4, 0.2]]) graesBueschel(c, x * s, y * s, 16, ["#5DA51C", "#86C92A", "#B4E445"], rnd, 7);
  gaensebluemchen(c, -s * 0.34, s * 0.62, 5.6, rnd); gaensebluemchen(c, s * 0.42, s * 0.64, 5, rnd, "#FFB3D1"); gaensebluemchen(c, -s * 0.86, s * 0.6, 4.6, rnd, "#FFB3D1");
}

function krone(c: Ctx): void {
  const s = S, rnd = wuerfel(123);
  // hinten dunkel, vorn und oben hell
  const b: [number, number, number, number][] = [
    [-0.95, -1.38, 0.56, -0.24], [0.95, -1.4, 0.56, -0.28], [0, -1.3, 0.5, -0.3], [-0.62, -1.92, 0.58, -0.1], [0.66, -1.94, 0.56, -0.14],
    [-1.12, -1.7, 0.48, -0.06], [1.14, -1.72, 0.46, -0.16], [0.02, -2.2, 0.6, 0.04], [-0.42, -1.6, 0.5, 0.02], [0.46, -1.6, 0.48, -0.04], [0, -1.86, 0.54, 0.12],
  ];
  c.fillStyle = "#0B3A22"; for (const [x, y, r] of b) { oval(c, x * s, y * s + 2, r * s * 1.02, r * s * 0.98); c.fill(); }
  for (const [x, y, r, h] of b) blattrose(c, x * s, y * s, r * s, KRONE, rnd, true, h);
  // Blüten
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, q = Math.sqrt((i + 0.6) / 17), x = Math.cos(a) * q * s * 1.3, y = -s * 1.76 + Math.sin(a) * q * s * 0.66;
    gaensebluemchen(c, x, y, 6.4 + rnd() * 2.6, rnd, rnd() > 0.4 ? "#FF86B0" : "#FFC2D8", "#FFE36B");
  }
}

/** Zeichnet den Herzbaum. `hit` = Treffer-Zucken 0..1, `leben` = Anteil der Leben (das Herz wird matter). */
export function maleHerzbaum(c: Ctx, x: number, y: number, t: number, hit: number, leben: number): void {
  const T = (c as CanvasRenderingContext2D).getTransform?.() as DOMMatrix | undefined, k = Math.max(0.1, Math.abs(T && Number.isFinite(T.a) ? T.a : 1)), m = malerFuer(k), s = S;
  const st: Bild = baustein(m, "stamm", s * 4.2, s * 3, s * 2.1, s * 2, (cc) => stamm(cc, m.fein)), kr: Bild = baustein(m, "krone", s * 3.8, s * 2.7, s * 1.9, s * 3, krone);
  const zuck = hit > 0 ? Math.sin(t * 60) * hit * 4 : 0, schlag = 1 + Math.max(0, Math.sin(t * 4.2)) * 0.13 * (0.4 + leben * 0.6);
  c.save();
  c.translate(x + zuck, y);
  c.drawImage(st.cv, -st.ox, -st.oy, st.w, st.h);
  // Herz: pocht, leuchtet in den Stamm
  const hy = -s * 0.5, rot = mix("#7A3045", "#FF4F86", leben);
  schein(c, 0, hy, s * 0.9, "#FF4F86", (0.08 + 0.26 * leben) * (0.8 + (schlag - 1) * 2));
  herzweg(c, 1, hy, s * 0.21 * schlag);
  const g = c.createRadialGradient(-s * 0.07, hy - s * 0.1, 1, 0, hy, s * 0.26); g.addColorStop(0, mix(rot, "#FFFFFF", 0.62)); g.addColorStop(0.45, rot); g.addColorStop(1, shade(rot, -0.3));
  c.fillStyle = g; c.fill();
  c.fillStyle = "rgba(255,255,255,0.75)"; oval(c, -s * 0.075, hy - s * 0.1, s * 0.045, s * 0.03, -0.6); c.fill();
  // Krone wiegt sich um ihren Ansatz
  c.translate(0, -s * 1.1); c.rotate(Math.sin(t * 0.9) * 0.014 + (hit > 0 ? Math.sin(t * 46) * hit * 0.02 : 0)); c.translate(0, s * 1.1);
  c.drawImage(kr.cv, -kr.ox, -kr.oy, kr.w, kr.h);
  c.restore();
}

export type { Pkt };
