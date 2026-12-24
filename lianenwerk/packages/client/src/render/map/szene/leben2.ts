// Weitere ruhige Bewegungen: Bachlauf, Glitzern, Fische, Möwen, Libellen, Lampen, Schnee, Zahnräder, Lava, Dampf, Sterne.
import { MapRuntime } from "@sim/map";
import type { MapDef } from "@sim/types";
import { CELL, WORLD_H, WORLD_W, type Ctx } from "../../art";
import { fallblatt } from "./laub";
import { fleck, huegel, mod, type LebenBild } from "./leben";
import { alpha, leinwand, oval, wuerfel } from "./malkasten";
import { gewaesserVon, mittellinie } from "./wasser";
import { wegAbstand } from "./wege";

interface Lauf { x: number; y: number; b: number; a: number; frei: number }
const laeufe = new Map<string, { p: Lauf[]; l: number }[]>();
/** Mittellinien aller Bäche einer Karte, gleichmäßig unterteilt; `frei` = 0 unter Brücken. */
function laufVon(def: MapDef): { p: Lauf[]; l: number }[] {
  let r = laeufe.get(def.id); if (r) return r;
  const rt = new MapRuntime(def);
  r = gewaesserVon(def).map((g) => {
    const m = mittellinie(g, 1), p: Lauf[] = []; let l = 0;
    for (let i = 0; i < m.length - 1; i++) { const [x, y, b] = m[i], [u, v, w] = m[i + 1], d = Math.hypot(u - x, v - y), n = Math.max(1, Math.round(d / 10)); if (x < -400 || x > 2000 || y < -350 || y > 1250) continue; for (let k = 0; k < n; k++) { const q = k / n, X = x + (u - x) * q, Y = y + (v - y) * q; p.push({ x: X, y: Y, b: b + (w - b) * q, a: Math.atan2(v - y, u - x), frei: Math.max(0, Math.min(1, (wegAbstand(rt, X, Y) - 52) / 16)) }); l += d / n; } }
    return { p, l };
  });
  laeufe.set(def.id, r); return r;
}
/** Lichtstreifen und treibende Blätter wandern mit dem Bach und verschwinden unter den Brücken. */
export function bachfluss(L: LebenBild, schaum: string, blaetter: string[], n = 16, tempo = 34, nur?: number): void {
  const c = L.c; c.lineCap = "round";
  laufVon(L.def).forEach(({ p, l }, j) => {
    if (!p.length || (nur !== undefined && j !== nur)) return;
    const an = (s: number) => p[Math.min(p.length - 1, Math.floor((mod(s, l) / l) * p.length))];
    c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < n; i++) { const r = wuerfel(i * 17 + j * 5), o = (r() - 0.5) * 1.5, s = r() * l + L.t * tempo * (0.8 + r() * 0.5), k = an(s), e = an(s + 16 + r() * 14); if (k.frei < 0.6 || e.frei < 0.6 || Math.hypot(k.x - e.x, k.y - e.y) > 60) continue; c.moveTo(k.x - Math.sin(k.a) * o * k.b * 0.8, k.y + Math.cos(k.a) * o * k.b * 0.8); c.lineTo(e.x - Math.sin(e.a) * o * e.b * 0.8, e.y + Math.cos(e.a) * o * e.b * 0.8); }
    c.strokeStyle = alpha(schaum, 0.5); c.stroke();
    if (blaetter.length) for (let i = 0; i < 7; i++) { const r = wuerfel(i * 41 + j * 9 + 3), o = (r() - 0.5) * 1.1, k = an(r() * l + L.t * tempo * 0.62), rand = 1; if (k.frei <= 0.02) continue; c.globalAlpha = k.frei * rand; fallblatt(c, k.x - Math.sin(k.a) * o * k.b, k.y + Math.cos(k.a) * o * k.b, 15, i * 2 + L.t * 0.25, blaetter[i % blaetter.length]); c.globalAlpha = 1; }
  });
}

/** Lichtpunkte blitzen auf dem Wasser auf. */
export function glitzer(L: LebenBild, orte: [number, number][], farbe = "#FFFFFF"): void {
  const c = L.c; c.lineCap = "round"; c.lineWidth = 2.2;
  orte.forEach(([x, y], i) => { const a = Math.max(0, Math.sin(L.t * 1.1 + i * 2.4)) ** 3; if (a < 0.03) return; const w = 10 + (i % 4) * 5, X = x + Math.sin(L.t * 0.4 + i) * 6; c.strokeStyle = alpha(farbe, 0.85 * a); c.beginPath(); c.moveTo(X - w, y); c.quadraticCurveTo(X, y - 4, X + w, y); c.moveTo(X - w * 0.5, y + 7); c.quadraticCurveTo(X, y + 4.5, X + w * 0.5, y + 7); c.stroke(); });
}

/** Fischschatten ziehen Runden unter der Oberfläche. */
export function fische(L: LebenBild, orte: [number, number, number, number, string?][]): void {
  const c = L.c;
  orte.forEach(([ox, oy, rx, ry, f = "#0B5C74"], i) => {
    for (let k = 0; k < 3; k++) { const t = L.t * 0.22 + i * 2 - k * 0.16, d = i % 2 ? -1 : 1, x = ox + Math.cos(t * d) * (rx - k * 9), y = oy + Math.sin(t * d) * (ry - k * 6), a = Math.atan2(Math.cos(t * d) * d * ry, -Math.sin(t * d) * d * rx), s = Math.sin(L.t * 7 + k) * 0.3; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = alpha(f, 0.5); oval(c, 0, 0, 12 - k * 1.6, 4.4 - k * 0.5); c.fill(); c.beginPath(); c.moveTo(-10, 0); c.lineTo(-18, -5 + s * 6); c.lineTo(-16, s * 5); c.lineTo(-18, 5 + s * 6); c.closePath(); c.fill(); c.restore(); }
  });
}

/** Möwen segeln in großen Kreisen, ihr Schatten läuft mit. */
export function moewen(L: LebenBild, n = 3, weiss = "#FFFFFF", spitze = "#4A5568"): void {
  const c = L.c;
  for (let i = 0; i < n; i++) {
    const t = L.t * (0.13 + i * 0.02) + i * 2.4, x = 800 + Math.cos(t) * (620 + i * 90), y = 330 + i * 150 + Math.sin(t * 1.4) * 190, d = -Math.sin(t) >= 0 ? 1 : -1, f = Math.sin(L.t * 5 + i * 2) * (Math.sin(L.t * 0.6 + i) > 0.2 ? 0.9 : 0.12);
    c.fillStyle = "rgba(20,40,60,0.18)"; oval(c, x + 26, y + 74, 20, 5); c.fill();
    c.save(); c.translate(x, y); c.scale(d, 1); c.lineJoin = "round"; c.strokeStyle = "#33435A"; c.lineWidth = 1.8;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(3, 0); c.quadraticCurveTo(-2 + s * 6, -12 * (1 + f) - 2, -8 + s * 22, -9 * f - 5 * s * 0.2 - 4); c.quadraticCurveTo(-6 + s * 10, -4 - f * 5, -5, 3); c.closePath(); c.fillStyle = s < 0 ? "#D9E3EE" : weiss; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-8 + s * 22, -9 * f - s - 4); c.lineTo(-7 + s * 17, -9 * f * 0.8 - 6); c.lineWidth = 3.4; c.strokeStyle = spitze; c.stroke(); c.lineWidth = 1.8; c.strokeStyle = "#33435A"; }
    oval(c, 0, 1, 10, 3.8); c.fillStyle = weiss; c.fill(); c.stroke(); oval(c, 10, -1, 3.6, 3.2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(13, -1.6); c.lineTo(18, 0); c.lineTo(13, 1.2); c.closePath(); c.fillStyle = "#F5A623"; c.fill(); c.restore();
  }
}

/** Libellen stehen über dem Wasser und schießen dann ein Stück weiter. */
export function libellen(L: LebenBild, orte: [number, number, string][]): void {
  const c = L.c;
  orte.forEach(([ox, oy, f], i) => {
    const z = L.t / 2.6 + i * 1.7, r = Math.floor(z), q = Math.min(1, (z - r) * 4), P = (n: number): [number, number] => { const w = wuerfel(n * 13 + i * 101); return [ox + (w() - 0.5) * 210, oy + (w() - 0.5) * 120]; }, [ax, ay] = P(r - 1), [bx, by] = P(r), s = q * q * (3 - 2 * q), x = ax + (bx - ax) * s, y = ay + (by - ay) * s + Math.sin(L.t * 3 + i) * 3, a = Math.atan2(by - ay, bx - ax);
    c.fillStyle = "rgba(10,40,40,0.2)"; oval(c, x + 6, y + 28, 10, 3); c.fill();
    c.save(); c.translate(x, y); c.rotate(a); const w = 0.55 + 0.45 * Math.abs(Math.sin(L.t * 24 + i)); c.fillStyle = "rgba(235,255,255,0.6)"; for (const u of [-1, 1]) for (const k of [2, -4]) { oval(c, k, u * 9 * w, 3.4, 9 * w, u * 0.25 * (k > 0 ? 1 : -1)); c.fill(); }
    c.lineCap = "round"; c.strokeStyle = "#12303A"; c.lineWidth = 5; c.beginPath(); c.moveTo(7, 0); c.lineTo(-17, 0); c.stroke(); c.strokeStyle = f; c.lineWidth = 3; c.stroke(); oval(c, 8, 0, 3.4, 3.6); c.fillStyle = f; c.fill(); c.restore();
  });
}

/** Lampen, die in ihrem eigenen Takt aufleuchten. */
export function blinken(L: LebenBild, orte: [number, number, string, number?][], takt = 1.6): void {
  orte.forEach(([x, y, f, r = 26], i) => { const a = Math.max(0, Math.sin((L.t / takt) * 3.14 + i * 1.9)) ** 2; fleck(L.c, f, x, y, r, r, 0.75 * a); fleck(L.c, "#FFFFFF", x, y, r * 0.24, r * 0.24, 0.9 * a); });
}

/** Weicher, atmender Lichtschein (Laternen, Lava, Kristalle). */
export function atem(L: LebenBild, orte: [number, number, number, string][], a = 0.28, tempo = 1): void {
  const c = L.c; c.save(); c.globalCompositeOperation = "lighter"; orte.forEach(([x, y, r, f], i) => fleck(c, f, x, y, r, r * 0.8, a * (0.62 + 0.38 * Math.sin(L.t * tempo + i * 1.7)))); c.restore();
}

/** Schnee rieselt; Flocken nah und fern. */
export function schneefall(L: LebenBild, n = 46): void {
  const B = L.A.x1 - L.A.x0, H = L.A.y1 - L.A.y0;
  for (let i = 0; i < n; i++) { const r = wuerfel(i * 7 + 2), s = 0.5 + r() * 0.9, x = L.A.x0 + mod(r() * B + L.t * 16 * s + Math.sin(L.t * 0.7 + i) * 24, B), y = L.A.y0 + mod(r() * H + L.t * 38 * s, H); fleck(L.c, "#FFFFFF", x, y, 5.6 * s, 5.6 * s, 0.95); }
}

/** Vorgemaltes Bild, das sich dreht (Zahnräder, Lüfter). `mal` zeichnet um den Nullpunkt. */
const raeder = new Map<string, CanvasImageSource>();
export function dreher(c: Ctx, key: string, x: number, y: number, r: number, dreh: number, mal: (c: Ctx, r: number) => void, flach = 1): void {
  let b = raeder.get(key);
  if (!b) { const k = 2, l = leinwand(r * 2.3 * k, r * 2.3 * k); l.c.setTransform(k, 0, 0, k, r * 1.15 * k, r * 1.15 * k); l.c.lineJoin = l.c.lineCap = "round"; mal(l.c, r); b = l.cv as CanvasImageSource; raeder.set(key, b); }
  c.save(); c.translate(x, y); c.scale(1, flach); c.rotate(dreh); c.drawImage(b, -r * 1.15, -r * 1.15, r * 2.3, r * 2.3); c.restore();
}

/** Dampf- oder Rauchwolke, die aufsteigt; `takt` > 0 = stoßweise. */
export function dampf(L: LebenBild, x: number, y: number, farbe = "#FFFFFF", gr = 1, takt = 0, wind = 60): void {
  const an = takt ? Math.max(0, Math.sin((L.t / takt) * 6.28 + x)) : 1; if (an < 0.02) return;
  for (let i = 0; i < 6; i++) { const q = mod(L.t / 3.6 + i / 6, 1), w = q * q; fleck(L.c, farbe, x + Math.sin(q * 5 + i) * 6 * gr + w * wind * gr, y - q * 92 * gr, (9 + q * 26) * gr, (8 + q * 21) * gr, 0.5 * an * Math.min(1, q / 0.12) * (1 - q)); }
}

/** Glutpunkte steigen auf und verglimmen. */
export function funkenflug(L: LebenBild, n = 22, farben = ["#FFD25A", "#FF8A2E", "#FF5A2A"]): void {
  for (let i = 0; i < n; i++) { const r = wuerfel(i * 19 + 4), d = 6 + r() * 6, z = L.t / d + r(), k = Math.floor(z), q = z - k, w = wuerfel(i * 311 + k * 7), x = w() * (WORLD_W + 200) - 100 + Math.sin(q * 6 + i) * 24, y = w() * (WORLD_H + 200) - q * 230, a = huegel(q, 0.18), f = farben[i % farben.length]; fleck(L.c, f, x, y, 11, 11, 0.6 * a); L.c.fillStyle = alpha("#FFF3C0", 0.95 * a); oval(L.c, x, y, 1.9, 1.9); L.c.fill(); }
}

/** Blasen steigen in Lava oder Moor auf und platzen. */
export function blasen(L: LebenBild, orte: [number, number, number, number][], hell: string, dunkel: string): void {
  const c = L.c;
  orte.forEach(([x, y, rx, ry], j) => { for (let i = 0; i < 4; i++) { const z = L.t / 2.8 + i / 4 + j * 0.37, k = Math.floor(z), q = z - k, w = wuerfel(k * 11 + i * 71 + j * 401), a = w() * 6.28, d = Math.sqrt(w()) * 0.72, X = x + Math.cos(a) * d * rx, Y = y + Math.sin(a) * d * ry, r = 5 + w() * 6; if (q < 0.74) { const s = q / 0.74; oval(c, X, Y - r * s * 0.4, r * s, r * s * 0.86); c.fillStyle = alpha(dunkel, 0.9); c.fill(); oval(c, X - r * s * 0.15, Y - r * s * 0.6, r * s * 0.72, r * s * 0.6); c.fillStyle = hell; c.fill(); } else { const s = (q - 0.74) / 0.26; c.strokeStyle = alpha(hell, 1 - s); c.lineWidth = 2.4; oval(c, X, Y, r * (1 + s), r * (0.7 + s * 0.7)); c.stroke(); } } });
}
export { CELL, fleck, huegel, mod };
