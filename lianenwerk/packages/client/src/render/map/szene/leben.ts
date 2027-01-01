// Leben auf den Karten: je Szene zwei bis vier ruhige Bewegungen. Alles hängt nur an der Uhrzeit `t`, nichts wird
// gespeichert. Weiche Flecken und Drehbilder sind vorgemalt, damit ein Bild nur wenige Handgriffe kostet.
import type { MapDef } from "@sim/types";
import { CELL, WORLD_H, WORLD_W, type Ctx } from "../../art";
import { fallblatt } from "./laub";
import { alpha, leinwand, oval, wuerfel, type Flaeche } from "./malkasten";

export interface LebenBild {
  c: Ctx;
  /** Sekunden; bei „weniger Bewegung“ steht die Uhr. */
  t: number;
  def: MapDef;
  /** Sichtbarer Ausschnitt in Welt-Einheiten. */
  A: Flaeche;
  /** Presse (Schrottplatz): Sekunden seit dem letzten Druck, Knopf bereit, Runde läuft. */
  presse?: { t: number; bereit: boolean; an: boolean };
  /** Sekunden, die diese Partie schon läuft (ohne Pausen), für die Stoppuhr an der Laufbahn. */
  uhr?: number;
}

const flecke = new Map<string, CanvasImageSource>();
/** Weicher runder Fleck in einer Farbe, einmal gemalt und danach nur noch gestempelt. */
export function fleck(c: Ctx, farbe: string, x: number, y: number, rx: number, ry: number, a: number): void {
  if (a <= 0.004) return;
  let b = flecke.get(farbe);
  if (!b) {
    const { cv, c: k } = leinwand(96, 96), g = k.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, alpha(farbe, 1)); g.addColorStop(0.4, alpha(farbe, 0.62)); g.addColorStop(0.75, alpha(farbe, 0.16)); g.addColorStop(1, alpha(farbe, 0));
    k.fillStyle = g; k.fillRect(0, 0, 96, 96);
    b = cv as CanvasImageSource; flecke.set(farbe, b);
  }
  const alt = c.globalAlpha;
  c.globalAlpha = alt * a; c.drawImage(b, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = alt;
}

export const mod = (v: number, n: number): number => ((v % n) + n) % n;
/** 0..1..0 mit weichen Enden. */
export const huegel = (q: number, rand = 0.15): number => Math.min(1, q / rand, (1 - q) / rand);

// ---------- Wiese ----------

/** Wolkenschatten ziehen langsam über das Gras. */
export function wolkenschatten(L: LebenBild, farbe = "#1C4A0C", a = 0.17): void {
  for (let i = 0; i < 3; i++) {
    const x = mod(i * 1130 + L.t * (13 + i * 2), 3300) - 850, y = 190 + i * 250 + Math.sin(i * 5) * 60;
    fleck(L.c, farbe, x, y, 330, 170, a); fleck(L.c, farbe, x + 210, y + 50, 260, 130, a * 0.8); fleck(L.c, farbe, x - 190, y + 36, 220, 110, a * 0.7);
  }
}

/** Schmetterlinge flattern in Schleifen über die Blumen. */
export function falter(L: LebenBild, orte: [number, number, string][]): void {
  const c = L.c;
  orte.forEach(([ox, oy, f], i) => {
    const t = L.t * 0.34 + i * 2.3, x = ox + Math.sin(t) * 120 + Math.sin(t * 2.7) * 34, y = oy + Math.sin(t * 1.6 + 1) * 62 + Math.sin(t * 7) * 7;
    const w = 0.25 + 0.75 * Math.abs(Math.sin(L.t * 9 + i)), r = Math.cos(t) >= 0 ? 0.35 : -0.35;
    c.fillStyle = "rgba(20,50,10,0.16)"; oval(c, x + 7, y + 30, 6 * w + 2, 3); c.fill();
    c.save(); c.translate(x, y); c.rotate(r);
    for (const s of [-1, 1]) {
      c.save(); c.scale(s * w, 1); c.lineWidth = 1.5; c.strokeStyle = "#3A1E12"; c.fillStyle = f;
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(4, -13, 16, -14, 14, -4); c.bezierCurveTo(13, 1, 6, 2, 0, 1); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(6, 1, 12, 5, 8, 10); c.bezierCurveTo(5, 12, 1, 7, 0, 3); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "rgba(255,255,255,0.75)"; oval(c, 9.5, -7, 2, 2); c.fill(); c.restore();
    }
    oval(c, 0, 1, 1.5, 6); c.fillStyle = "#2B1810"; c.fill(); c.restore();
  });
}

// ---------- Herbst ----------

/** Blätter segeln in weiten Schwüngen zu Boden und verblassen dort. */
export function laubfall(L: LebenBild, farben: string[], n = 14): void {
  const c = L.c;
  for (let i = 0; i < n; i++) {
    const rnd = wuerfel(i * 31 + 5), dauer = 9 + rnd() * 6, q0 = L.t / dauer + rnd(), runde = Math.floor(q0), q = q0 - runde, r2 = wuerfel(i * 977 + runde * 13);
    const x0 = r2() * (WORLD_W + 300) - 60, y0 = r2() * WORLD_H * 0.9 - 130, hoch = 230 + r2() * 160, s = Math.sin(q * 9 + i);
    const flug = Math.min(1, q / 0.78), x = x0 - flug * 190 + s * 34 * (1 - flug * 0.7), boden = y0 + hoch, y = y0 + hoch * flug + Math.cos(q * 18 + i) * 6 * (1 - flug);
    const a = Math.min(1, q / 0.08, (1 - q) / 0.14);
    if (x < L.A.x0 - 40 || x > L.A.x1 + 40 || y < L.A.y0 - 40 || y > L.A.y1 + 40) continue;
    c.save(); c.globalAlpha = a;
    if (flug < 1) { c.fillStyle = alpha("#1E3006", 0.2 * flug); oval(c, x + 8, boden + 4, 9, 4); c.fill(); }
    c.translate(x, y); c.rotate(i + (flug < 1 ? s * 0.9 : Math.sin(0.78 * 9 + i) * 0.9)); c.scale(1, flug < 1 ? 0.35 + 0.65 * Math.abs(Math.cos(q * 14 + i)) : 0.35 + 0.65 * Math.abs(Math.cos(0.78 * 14 + i)));
    fallblatt(c, 0, 0, 13 + r2() * 5, 0, farben[Math.floor(r2() * farben.length)]);
    c.restore();
  }
}

// ---------- Western ----------

let rolle: { cv: CanvasImageSource } | null = null;
/** Ein Steppenläufer rollt alle halbe Minute durch die Stadt. */
export function steppenlaeufer(L: LebenBild, y0: number): void {
  const dauer = 27, q = mod(L.t, dauer) / 15; if (q >= 1) return;
  if (!rolle) {
    const { cv, c } = leinwand(120, 120), rnd = wuerfel(17); c.translate(60, 60); c.lineCap = "round";
    for (const [n, w, f] of [[60, 4.6, "#5B3A14"], [60, 2.4, "#B8893C"], [34, 1.4, "#E9C878"]] as const) for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = 16 + rnd() * 32; c.beginPath(); c.arc(Math.cos(a) * (50 - r), Math.sin(a) * (50 - r), r, rnd() * 6.28, rnd() * 6.28 + 1.5); c.lineWidth = w; c.strokeStyle = f; c.stroke(); }
    rolle = { cv: cv as CanvasImageSource };
  }
  const c = L.c, x = WORLD_W + 160 - q * (WORLD_W + 320), sprung = Math.abs(Math.sin(q * 26)), y = y0 + Math.sin(q * 5) * 14;
  c.fillStyle = "rgba(90,46,12,0.32)"; oval(c, x + 8, y + 18, 24 - sprung * 7, 7 - sprung * 2); c.fill();
  c.save(); c.translate(x, y - sprung * 24); c.rotate(-q * 34); c.drawImage(rolle.cv, -23, -23, 46, 46); c.restore();
  for (let i = 1; i < 5; i++) fleck(c, "#F1CF92", x + i * 26, y + 14 - i * 3, 13 + i * 5, 8 + i * 3, 0.34 - i * 0.07);
}

/** Ringe auf stillem Wasser. */
export function wasserringe(L: LebenBild, x: number, y: number, rx: number, ry: number, farbe: string, n = 2): void {
  const c = L.c;
  for (let i = 0; i < n; i++) {
    const p = L.t / 4.6 + i / n, r = Math.floor(p), q = p - r, rnd = wuerfel(r * 7 + i * 131 + Math.round(x)), a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.5, X = x + Math.cos(a) * d * rx, Y = y + Math.sin(a) * d * ry;
    c.lineWidth = 2; c.strokeStyle = alpha(farbe, 0.5 * (1 - q)); oval(c, X, Y, 4 + q * rx * 0.36, 2.6 + q * rx * 0.22); c.stroke();
    if (q > 0.16) { const k = q - 0.16; c.strokeStyle = alpha(farbe, 0.34 * (1 - q)); oval(c, X, Y, 2 + k * rx * 0.32, 1.4 + k * rx * 0.2); c.stroke(); }
  }
}

// ---------- Nacht ----------

/** Rauch steigt aus einem Schornstein und verweht. */
export function rauch(L: LebenBild, x: number, y: number, farbe = "#CFE6E2"): void {
  for (let i = 0; i < 8; i++) {
    const q = mod(L.t / 7 + i / 8, 1), w = q * q;
    fleck(L.c, farbe, x + Math.sin(q * 5 + i) * 9 + w * 74, y - q * 150, 13 + q * 34, 11 + q * 26, 0.5 * Math.min(1, q / 0.12) * (1 - q));
  }
}

/** Augenpaare zwischen den Tannen: tauchen auf, blinzeln, verschwinden. */
export function augen(L: LebenBild, orte: [number, number][]): void {
  const c = L.c;
  orte.forEach(([x, y], i) => {
    const q = mod(L.t + i * 5.3, 13 + i * 1.7) / 7; if (q >= 1) return;
    const a = huegel(q, 0.08), blinz = Math.min(1, Math.abs(q - 0.34) * 34, Math.abs(q - 0.74) * 34, Math.abs(q - 0.79) * 34);
    fleck(c, "#FFE66B", x, y, 30, 17, 0.26 * a);
    c.save(); c.globalAlpha = a;
    for (const s of [-1, 1]) { oval(c, x + s * 8, y, 6, 5.4 * blinz + 0.4, s * 0.25); c.fillStyle = "#FFF07A"; c.fill(); if (blinz > 0.4) { oval(c, x + s * 7.4 + Math.sin(L.t * 0.7 + i) * 1.4, y + 0.4, 1.9, 3.9 * blinz); c.fillStyle = "#1A2B12"; c.fill(); } }
    c.restore();
  });
}

/** Glühwürmchen. */
export function gluehwuermchen(L: LebenBild, orte: [number, number][], farbe = "#D8FF7A"): void {
  orte.forEach(([ox, oy], i) => {
    const t = L.t * 0.3 + i * 1.9, x = ox + Math.sin(t) * 46 + Math.sin(t * 2.3) * 16, y = oy + Math.cos(t * 1.3) * 30, p = Math.max(0, Math.sin(L.t * 1.5 + i * 2.2)) ** 2;
    fleck(L.c, farbe, x, y, 17, 17, 0.42 * p); L.c.fillStyle = alpha("#FBFFD8", 0.95 * p); oval(L.c, x, y, 2.4, 2.4); L.c.fill();
  });
}

/** Der Mond glitzert auf dem See. */
export function mondglanz(L: LebenBild, x: number, y: number): void {
  const c = L.c; c.lineCap = "round";
  for (let i = 0; i < 9; i++) { const w = 12 + 26 * Math.abs(Math.sin(i * 1.7)), a = Math.max(0, Math.sin(L.t * 1.3 + i * 1.9)); c.strokeStyle = alpha("#E4FFF8", 0.62 * a); c.lineWidth = 2.4; const Y = y - 32 + i * 9, X = x + Math.sin(L.t * 0.8 + i) * 7; c.beginPath(); c.moveTo(X - w, Y); c.quadraticCurveTo(X, Y - 2.5, X + w, Y); c.stroke(); }
}

/** Dünne Nebelschleier ziehen am Boden entlang. */
export function schleier(L: LebenBild, orte: [number, number][], farbe = "#BFF3E6", a = 0.15): void {
  orte.forEach(([ox, oy], i) => { const x = ox + Math.sin(L.t * 0.07 + i * 2) * 170, y = oy + Math.sin(L.t * 0.11 + i) * 12; for (let k = -1; k <= 1; k++) fleck(L.c, farbe, x + k * 130, y + k * 9 * (i % 2 ? 1 : -1), 190, 40 + (k ? 0 : 10), a); });
}

/** Funken aus dem Motorraum. */
export function funken(L: LebenBild, x: number, y: number): void {
  const q0 = mod(L.t, 7.4); if (q0 > 0.7) return;
  const c = L.c; fleck(c, "#FFE9A0", x, y, 34, 26, 0.6 * (1 - q0 / 0.7));
  for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.4, d = q0 * (70 + i * 9); c.fillStyle = alpha("#FFF1A8", 1 - q0 / 0.7); oval(c, x + Math.cos(a) * d, y + Math.sin(a) * d + q0 * q0 * 120, 2.2, 2.2); c.fill(); }
}

export const dekoOrt = (def: MapDef, typ: string): [number, number] | null => { const d = def.deko.find((q) => q.typ === typ); return d ? [d.position[0] * CELL, d.position[1] * CELL] : null; };
