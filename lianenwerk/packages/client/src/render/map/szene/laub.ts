// Pflanzen: Blattbüsche aus einzelnen Blättern, Tannen aus Nadelkränzen, Grasbüschel, Blumen, Pilze, Steine, Laub.
import { alpha, baustein, bodenSchatten, halm, klecks, mix, oval, rund, setze, shade, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import type { Ctx } from "../../art";

/** Fünf Töne von ganz unten im Schatten bis zur Spitze im Licht. */
export interface Laubton { tief: string; dunkel: string; mittel: string; hell: string; licht: string; rippe?: string }

export const GRUEN: Laubton = { tief: "#0F4A26", dunkel: "#1C6B2E", mittel: "#2F9237", hell: "#52B53F", licht: "#8AD857" };
export const GRUEN2: Laubton = { tief: "#124F1F", dunkel: "#2A7A25", mittel: "#46A12B", hell: "#74C23A", licht: "#A9E155" };
export const ORANGE: Laubton = { tief: "#8A3A0A", dunkel: "#C25A0E", mittel: "#EC8516", hell: "#FBAA2A", licht: "#FFD35A", rippe: "#A84B0C" };
export const GELB: Laubton = { tief: "#9A6206", dunkel: "#CB8E0B", mittel: "#EDBD18", hell: "#FBDD35", licht: "#FFF27C", rippe: "#B07A08" };
export const ROST: Laubton = { tief: "#6E2409", dunkel: "#A33B0E", mittel: "#D25A16", hell: "#EE7F25", licht: "#FFB04E", rippe: "#8A300C" };
export const TANNE: Laubton = { tief: "#0B3B22", dunkel: "#14572B", mittel: "#1F7A34", hell: "#37A03F", licht: "#79CF52" };
export const NACHTTANNE: Laubton = { tief: "#04201F", dunkel: "#07302C", mittel: "#0B4439", hell: "#12604A", licht: "#1E8660" };

const tonVon = (t: Laubton, h: number): string =>
  h < 0.33 ? mix(t.dunkel, t.mittel, h / 0.33) : h < 0.7 ? mix(t.mittel, t.hell, (h - 0.33) / 0.37) : mix(t.hell, t.licht, Math.min(1, (h - 0.7) / 0.3));

/** Ein breites Blatt mit gelapptem Rand, Mittelrippe, heller Spitze und einer Schattenhälfte. */
export function blatt(c: Ctx, x: number, y: number, w: number, L: number, B: number, t: Laubton, h: number, lappen = true): void {
  c.save();
  c.translate(x, y);
  c.rotate(w);
  const seite = (s: number) => {
    if (lappen) {
      c.quadraticCurveTo(L * 0.1, s * B * 0.95, L * 0.36, s * B * 0.98);
      c.lineTo(L * 0.42, s * B * 0.78);
      c.quadraticCurveTo(L * 0.56, s * B * 0.92, L * 0.7, s * B * 0.68);
      c.lineTo(L * 0.73, s * B * 0.5);
      c.quadraticCurveTo(L * 0.88, s * B * 0.36, L, 0);
    } else {
      c.bezierCurveTo(L * 0.18, s * B * 1.15, L * 0.66, s * B * 1.05, L, 0);
    }
  };
  const g = c.createLinearGradient(0, 0, L, 0);
  g.addColorStop(0, tonVon(t, Math.max(0, h - 0.42))); g.addColorStop(0.5, tonVon(t, h)); g.addColorStop(1, tonVon(t, Math.min(1, h + 0.26)));
  c.beginPath(); c.moveTo(0, 0); seite(-1); c.lineTo(L, 0); 
  // zurück über die andere Seite: eigener Teilpfad, damit beide Hälften gleich gebaut sind
  c.moveTo(0, 0); seite(1);
  c.fillStyle = g; c.fill();
  c.strokeStyle = alpha(t.tief, 0.72); c.lineWidth = Math.max(1, L * 0.035); c.stroke();
  // Welche Hälfte zeigt nach oben links (zum Licht)?
  const ob = Math.cos(w) * -1 * 0.85 - Math.sin(w) * -1 * 0.5 < 0 ? -1 : 1;
  c.beginPath(); c.moveTo(0, 0); seite(ob); c.closePath(); c.fillStyle = "rgba(255,255,220,0.13)"; c.fill();
  c.beginPath(); c.moveTo(0, 0); seite(-ob); c.closePath(); c.fillStyle = alpha(t.tief, 0.2); c.fill();
  c.strokeStyle = t.rippe ? alpha(t.rippe, 0.6) : alpha(t.licht, 0.45); c.lineWidth = Math.max(0.8, L * 0.03);
  c.beginPath(); c.moveTo(L * 0.1, 0); c.lineTo(L * 0.9, 0); c.stroke();
  if (L > 24) {
    c.lineWidth *= 0.6;
    c.beginPath();
    for (const q of [0.3, 0.5, 0.68]) { c.moveTo(L * q, 0); c.lineTo(L * (q + 0.13), -B * 0.5); c.moveTo(L * q, 0); c.lineTo(L * (q + 0.13), B * 0.5); }
    c.stroke();
  }
  c.restore();
}

export const BUSCH_R = 82;

/** Blattbusch von schräg oben: vier Lagen Blätter, außen dunkel, in der Mitte hell. */
export function buschBild(m: Maler, name: string, t: Laubton, v: number, lappen = true): Bild {
  const R = BUSCH_R;
  return baustein(m, `busch-${name}-${v}`, R * 2.7, R * 2.7, R * 1.35, R * 1.35, (c) => blattrose(c, 0, 0, R, t, wuerfel(v * 131 + 17), lappen), 1.1);
}

/** Vier Lagen Blätter um eine Mitte. `dreh` hellt oder dunkelt den ganzen Busch (für Kronen aus mehreren Büscheln). */
export function blattrose(c: Ctx, x: number, y: number, R: number, t: Laubton, rnd: () => number, lappen = true, licht = 0): void {
  const lagen: [number, number, number, number][] = [
    // Blätter, Abstand der Ansatzpunkte, Länge, Helligkeit
    [13, 0.6, 0.56, 0.1], [11, 0.42, 0.56, 0.32], [9, 0.24, 0.52, 0.55], [6, 0.08, 0.44, 0.8],
  ];
  // Kern, damit nichts durchscheint
  c.fillStyle = t.tief; oval(c, x, y, R * 0.78, R * 0.74); c.fill();
  lagen.forEach(([n, ab, len, h], li) => {
    const a0 = rnd() * 6.28, L0: { a: number; q: number; s: number }[] = [];
    for (let i = 0; i < n; i++) L0.push({ a: a0 + ((i + (rnd() - 0.5) * 0.5) / n) * 6.2832, q: rnd(), s: 0.86 + rnd() * 0.3 });
    // obere Blätter zuerst, untere liegen darüber
    L0.sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    // weicher Schatten der Lage auf die darunter
    if (li) { c.fillStyle = alpha(t.tief, 0.34); oval(c, x, y + R * 0.05, R * (ab + len * 0.86), R * (ab + len * 0.8)); c.fill(); }
    for (const b of L0) {
      const L = R * len * b.s, B = L * (lappen ? 0.36 : 0.33), hoch = -Math.sin(b.a) * 0.12 - Math.cos(b.a) * 0.05;
      blatt(c, x + Math.cos(b.a) * R * ab, y + Math.sin(b.a) * R * ab * 0.94 - li * R * 0.03, b.a + (b.q - 0.5) * 0.35, L, B, t, Math.max(0, Math.min(1, h + hoch + licht + (b.q - 0.5) * 0.12)), lappen);
    }
  });
}

export const TANNE_R = 86;

/** Tanne von schräg oben: gestaffelte Nadelkränze, die Spitze im Licht. */
export function tanneBild(m: Maler, name: string, t: Laubton, v: number): Bild {
  const R = TANNE_R;
  return baustein(m, `tanne-${name}-${v}`, R * 2.5, R * 3.3, R * 1.25, R * 2.05, (c) => {
    const rnd = wuerfel(v * 57 + 5);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), r = R * (1.04 - q * 0.82), cy = -i * R * 0.29, zacken = Math.round(17 - q * 8), h = q * 0.8;
      if (i) { c.fillStyle = alpha(t.tief, 0.5); oval(c, 0, cy + R * 0.16, r * 0.98, r * 0.66); c.fill(); }
      const a0 = rnd() * 6.28;
      const arme: { a: number; l: number }[] = [];
      for (let k = 0; k < zacken; k++) arme.push({ a: a0 + (k / zacken) * 6.2832 + (rnd() - 0.5) * 0.12, l: r * (0.9 + rnd() * 0.2) });
      arme.sort((p, q2) => Math.sin(p.a) - Math.sin(q2.a));
      c.fillStyle = tonVon(t, Math.max(0, h - 0.12)); oval(c, 0, cy, r * 0.66, r * 0.46); c.fill();
      for (const z of arme) wedel(c, 0, cy - r * 0.12, z.a, z.l, r * 0.24, t, Math.max(0, Math.min(1, h - Math.sin(z.a) * 0.13 - Math.cos(z.a) * 0.06)));
    }
    // Spitze
    c.fillStyle = tonVon(t, 0.95);
    const sy = -n * R * 0.29 + R * 0.12;
    zug(c, [[-R * 0.1, sy + R * 0.16], [0, sy - R * 0.14], [R * 0.1, sy + R * 0.16], [0, sy + R * 0.22]]); c.fill();
  }, 1.05);
}

/** Ein Tannenwedel: gezackter Ast, der zur Spitze hin abfällt. */
function wedel(c: Ctx, x: number, y: number, a: number, L: number, B: number, t: Laubton, h: number): void {
  const flach = 0.74, dx = Math.cos(a), dy = Math.sin(a) * flach, fall = L * 0.2;
  const ex = x + dx * L, ey = y + dy * L + fall, nx = -dy, ny = dx, nl = Math.hypot(nx, ny) || 1;
  const N = 4, li: Pkt[] = [], re: Pkt[] = [];
  for (let i = 0; i <= N; i++) {
    const q = i / N, px = x + dx * L * q, py = y + dy * L * q + fall * q * q, b = B * (0.35 + Math.sin(Math.min(1, q * 1.25) * 2.3) * 0.72) * (1 - q * 0.35);
    const vor = 0.16 * L;
    li.push([px + (nx / nl) * b * 0.6, py + (ny / nl) * b * 0.6], [px + (nx / nl) * b + dx * vor, py + (ny / nl) * b + dy * vor + 2]);
    re.push([px - (nx / nl) * b * 0.6, py - (ny / nl) * b * 0.6], [px - (nx / nl) * b + dx * vor, py - (ny / nl) * b + dy * vor + 2]);
  }
  const g = c.createLinearGradient(x, y, ex, ey);
  g.addColorStop(0, tonVon(t, Math.max(0, h - 0.3))); g.addColorStop(0.65, tonVon(t, h)); g.addColorStop(1, tonVon(t, Math.min(1, h + 0.24)));
  c.beginPath();
  c.moveTo(x, y);
  for (const p of li) c.lineTo(p[0], p[1]);
  c.lineTo(ex + dx * 3, ey + dy * 3 + 2);
  for (let i = re.length - 1; i >= 0; i--) c.lineTo(re[i][0], re[i][1]);
  c.closePath();
  c.fillStyle = g; c.fill();
  c.strokeStyle = alpha(t.tief, 0.5); c.lineWidth = 1.1; c.stroke();
  // Lichtnadeln auf der Oberseite
  c.strokeStyle = alpha(t.licht, 0.18 + h * 0.3); c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(x + dx * L * 0.3, y + dy * L * 0.3 + fall * 0.09); c.quadraticCurveTo(x + dx * L * 0.7, y + dy * L * 0.7 + fall * 0.42, ex, ey); c.stroke();
}

// ---------- Gras ----------

/** Grasbüschel: gebogene Halme, vorn heller. */
export function graesBueschel(c: Ctx, x: number, y: number, g: number, farben: [string, string, string], rnd: () => number, n = 7): void {
  for (let i = 0; i < n; i++) {
    const q = i / (n - 1) - 0.5, l = g * (0.7 + rnd() * 0.5) * (1 - Math.abs(q) * 0.5), dx = q * g * 1.1 + (rnd() - 0.5) * 3;
    halm(c, x + q * g * 0.5, y, x + q * g * 0.55, y - l * 0.6, x + dx * 1.15, y - l, Math.max(1.3, g * 0.13));
    c.fillStyle = farben[i % 3]; c.fill();
  }
}

// ---------- Blumen ----------

export function gaensebluemchen(c: Ctx, x: number, y: number, r: number, rnd: () => number, blatt = "#FFFFFF", mitte = "#F6B51E"): void {
  c.fillStyle = "rgba(30,60,10,0.28)"; oval(c, x + 1, y + r * 0.55, r * 1.02, r * 0.75); c.fill();
  const a0 = rnd() * 6.28;
  for (let i = 0; i < 5; i++) {
    const a = a0 + (i / 5) * 6.2832, px = x + Math.cos(a) * r * 0.56, py = y + Math.sin(a) * r * 0.52;
    c.fillStyle = Math.sin(a) > 0.3 ? shade(blatt, -0.12) : blatt; oval(c, px, py, r * 0.52, r * 0.36, a); c.fill();
  }
  c.fillStyle = shade(mitte, -0.2); oval(c, x, y + 0.5, r * 0.27, r * 0.26); c.fill();
  c.fillStyle = mitte; oval(c, x, y - 0.3, r * 0.23, r * 0.21); c.fill();
}

export function klee(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  c.fillStyle = "rgba(20,50,5,0.25)"; oval(c, x + 1, y + r * 0.5, r * 1.1, r * 0.7); c.fill();
  const a0 = rnd() * 6.28;
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i / 3) * 6.2832;
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = "#3E9A24"; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * 0.2, -r * 0.8, r * 1.2, -r * 0.7, r * 0.92, 0); c.bezierCurveTo(r * 1.2, r * 0.7, r * 0.2, r * 0.8, 0, 0); c.fill();
    c.strokeStyle = "#7CCB3B"; c.lineWidth = r * 0.13; c.beginPath(); c.moveTo(r * 0.1, 0); c.lineTo(r * 0.8, 0); c.stroke();
    c.restore();
  }
}

export function fallblatt(c: Ctx, x: number, y: number, L: number, a: number, farbe: string): void {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = "rgba(40,40,0,0.22)"; oval(c, L * 0.5 + 1, 2.5, L * 0.5, L * 0.2); c.fill();
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * 0.2, -L * 0.34, L * 0.7, -L * 0.28, L, 0); c.bezierCurveTo(L * 0.7, L * 0.28, L * 0.2, L * 0.34, 0, 0); c.closePath();
  c.fillStyle = farbe; c.fill();
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * 0.2, L * 0.34, L * 0.7, L * 0.28, L, 0); c.closePath(); c.fillStyle = "rgba(90,20,0,0.22)"; c.fill();
  c.strokeStyle = shade(farbe, -0.35); c.lineWidth = Math.max(0.8, L * 0.06); c.beginPath(); c.moveTo(-L * 0.18, 0); c.lineTo(L * 0.85, 0); c.stroke();
  c.restore();
}

/** Pilz mit Stiel, Hut, Lamellenrand und Punkten. */
export function pilz(c: Ctx, x: number, y: number, r: number, hut: string, punkte: string, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.12, r * 1.25, r * 0.5, 0.42);
  // Stiel
  c.beginPath(); c.moveTo(x - r * 0.28, y); c.quadraticCurveTo(x - r * 0.18, y - r * 0.5, x - r * 0.24, y - r * 0.85); c.lineTo(x + r * 0.24, y - r * 0.85); c.quadraticCurveTo(x + r * 0.18, y - r * 0.5, x + r * 0.3, y); c.quadraticCurveTo(x, y + r * 0.16, x - r * 0.28, y); c.closePath();
  const s = c.createLinearGradient(x - r * 0.3, 0, x + r * 0.3, 0); s.addColorStop(0, "#FFF6DE"); s.addColorStop(0.6, "#EBD9B4"); s.addColorStop(1, "#B99E74");
  c.fillStyle = s; c.fill(); c.strokeStyle = "rgba(90,60,30,0.65)"; c.lineWidth = Math.max(1, r * 0.07); c.stroke();
  // Hut
  const hy = y - r * 0.92;
  c.beginPath(); c.moveTo(x - r, hy + r * 0.12); c.bezierCurveTo(x - r * 0.98, hy - r * 0.95, x + r * 0.98, hy - r * 0.95, x + r, hy + r * 0.12); c.bezierCurveTo(x + r * 0.7, hy + r * 0.42, x - r * 0.7, hy + r * 0.42, x - r, hy + r * 0.12); c.closePath();
  const g = c.createRadialGradient(x - r * 0.35, hy - r * 0.5, r * 0.08, x, hy, r * 1.15); g.addColorStop(0, shade(hut, 0.42)); g.addColorStop(0.5, hut); g.addColorStop(1, shade(hut, -0.36));
  c.fillStyle = g; c.fill(); c.strokeStyle = shade(hut, -0.6); c.lineWidth = Math.max(1.2, r * 0.09); c.stroke();
  c.save(); c.clip();
  c.fillStyle = punkte;
  for (const [px, py, q] of [[-0.45, -0.28, 0.15], [0.05, -0.5, 0.17], [0.5, -0.2, 0.14], [0.02, -0.06, 0.12], [-0.78, 0.02, 0.1], [0.82, 0.05, 0.09]]) { oval(c, x + px * r + (rnd() - 0.5) * r * 0.1, hy + py * r, r * q * 1.15, r * q * 0.85); c.fill(); }
  c.restore();
}

// ---------- Steine ----------

/** Kantiger Stein mit heller Oberseite, dunkler Flanke, Riss und Gras am Fuß. */
export function stein(c: Ctx, x: number, y: number, r: number, farbe: string, rnd: () => number, moos?: string): void {
  bodenSchatten(c, x + r * 0.16, y + r * 0.4, r * 1.3, r * 0.75, 0.4);
  const n = 7, a0 = rnd() * 6.28, p: Pkt[] = [];
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.2832, q = 0.84 + rnd() * 0.26; p.push([x + Math.cos(a) * r * q, y + Math.sin(a) * r * 0.76 * q]); }
  const tiefe = r * 0.42;
  // Flanke
  c.save();
  rund(c, p.map(([a, b]) => [a, b + tiefe * 0.55] as Pkt), r * 0.18); c.fillStyle = shade(farbe, -0.48); c.fill(); c.strokeStyle = shade(farbe, -0.66); c.lineWidth = Math.max(1.2, r * 0.07); c.stroke();
  const f = c.createLinearGradient(x - r, 0, x + r, 0); f.addColorStop(0, shade(farbe, -0.22)); f.addColorStop(1, shade(farbe, -0.46));
  rund(c, p.map(([a, b]) => [a, b + tiefe * 0.35] as Pkt), r * 0.18); c.fillStyle = f; c.fill();
  // Oberseite
  const o = p.map(([a, b]) => [x + (a - x) * 0.93, y + (b - y) * 0.88 - tiefe * 0.4] as Pkt);
  rund(c, o, r * 0.2);
  const g = c.createLinearGradient(x - r * 0.5, y - r, x + r * 0.5, y + r * 0.5); g.addColorStop(0, shade(farbe, 0.32)); g.addColorStop(0.55, farbe); g.addColorStop(1, shade(farbe, -0.12));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.strokeStyle = alpha("#FFFFFF", 0.4); c.lineWidth = r * 0.12; rund(c, o.map(([a, b]) => [a + r * 0.03, b + r * 0.05] as Pkt), r * 0.2); c.stroke();
  // Facette, Riss, Körnung
  c.fillStyle = alpha(shade(farbe, -0.5), 0.2); zug(c, [[x + r * 0.1, y - r], [x + r * 0.35, y - r * 0.2], [x + r * 0.05, y + r], [x + r * 1.2, y + r], [x + r * 1.2, y - r]]); c.fill();
  c.strokeStyle = alpha(shade(farbe, -0.6), 0.55); c.lineWidth = Math.max(0.9, r * 0.04);
  c.beginPath(); c.moveTo(x - r * 0.35, y - r * 0.65); c.lineTo(x - r * 0.18, y - r * 0.4); c.lineTo(x - r * 0.28, y - r * 0.18); c.stroke();
  for (let i = 0; i < 7; i++) { c.fillStyle = alpha(shade(farbe, -0.5), 0.3); oval(c, x + (rnd() - 0.5) * r * 1.4, y - r * 0.2 + (rnd() - 0.5) * r * 0.8, r * 0.035, r * 0.03); c.fill(); }
  if (moos) {
    c.fillStyle = alpha(moos, 0.92);
    const k = klecks(x - r * 0.35, y - r * 0.52, r * 0.62, r * 0.3, rnd, 11, 0.5); rund(c, k, r * 0.12); c.fill();
    c.fillStyle = alpha(shade(moos, 0.3), 0.7); for (let i = 0; i < 12; i++) { oval(c, x - r * 0.35 + (rnd() - 0.5) * r * 0.95, y - r * 0.56 + (rnd() - 0.5) * r * 0.36, r * 0.05, r * 0.04); c.fill(); }
  }
  c.restore();
  c.restore();
}

export { setze };
