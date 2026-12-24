// Räumbare Dinge der grünen und trockenen Karten: Wurzeln, Muschelfelsen, Boote, Säulen, Kakteen, Eis, Felsen.
import type { Ctx } from "../../art";
import { K, bretter, fuell, kasten, kreis, linie, niete, senk, walze, zylinder } from "./bau";
import { gewaechs, type Rinde, type Rohr } from "./holz";
import { blattrose, graesBueschel, stein, GRUEN2 } from "./laub";
import { muschel, seestern } from "./lagune";
import { alpha, bodenSchatten, halm, klecks, oval, rrundeck, rund, shade, zug, type Pkt } from "./malkasten";

type Gras = [string, string, string];
const DG: Gras = ["#1F8A3A", "#46AE3E", "#8FDC55"], MG: Gras = ["#4C8A2C", "#86B53C", "#D2DE6A"];

/** Bogenwurzeln, die sich um eine Mitte schlingen. */
export function wurzeln(c: Ctx, x: number, y: number, r: number, rnd: () => number, f: Rinde, gras: Gras, n = 7): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.34, r * 1.6, r * 1.05, 0.5);
  c.save(); c.translate(x, y); const R: Rohr[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rnd() * 0.5, b = a + 1.5 + rnd() * 1.2, h = r * (0.5 + rnd() * 0.7), X = (q: number) => Math.cos(q) * r * 0.98, Y = (q: number) => Math.sin(q) * r * 0.6 + r * 0.2; R.push({ p: [X(a), Y(a), X(a) * 0.6, Y(a) - h, X(b) * 0.5, Y(b) - h, X(b), Y(b)], b: r * (0.24 + rnd() * 0.1), spitz: r * 0.12 }); }
  R.sort((p, q) => p.p[1] + p.p[7] - q.p[1] - q.p[7]); gewaechs(c, R, null, f, -r, r, rnd, true, 2.4, 3); c.restore();
  for (const [dx, dy, s] of [[-0.5, -0.24, 0.34], [0.42, -0.4, 0.3], [0.1, 0.24, 0.26]] as const) { rund(c, klecks(x + dx * r, y + dy * r, r * s, r * s * 0.5, rnd, 11, 0.5), 2); c.fillStyle = "#4FA437"; c.fill(); rund(c, klecks(x + dx * r - 1, y + dy * r - 2, r * s * 0.8, r * s * 0.32, rnd, 10, 0.5), 2); c.fillStyle = "#94DB55"; c.fill(); }
  graesBueschel(c, x - r * 0.85, y + r * 0.86, r * 0.5, gras, rnd, 7); graesBueschel(c, x + r * 0.6, y + r * 0.95, r * 0.45, gras, rnd, 6);
}
const KNOTEN: Rinde = { grund: "#8A6038", kontur: "#2C1808", licht: "#DDAE72", furche: "#4A2C12" }, FAHL: Rinde = { grund: "#A08662", kontur: "#352616", licht: "#EAD6AE", furche: "#5E4A30" };

function tonne(c: Ctx, x: number, y: number, r: number, f: string, band: string, wasser: boolean): void {
  bodenSchatten(c, x + r * 0.25, y + r * 0.6, r * 1.3, r * 0.7, 0.45);
  zylinder(c, x, y + r * 0.62, r * 0.68, r * 1.26, f, { ringe: [0.2, 0.52, 0.84], ring: band, r2: r * 0.68, oben: shade(f, 0.1) });
  kreis(c, x + r * 0.2, y - r * 0.62, r * 0.13, "#2A1A10"); if (wasser) { c.strokeStyle = alpha("#FFFFFF", 0.7); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + r * 0.72, r * 0.9, r * 0.36, 0, 0.1, 3.04); c.stroke(); }
}

export function maleDing(c: Ctx, typ: string, x: number, y: number, r: number, rnd: () => number): boolean {
  switch (typ) {
    case "wurzelknoten": wurzeln(c, x, y, r, rnd, KNOTEN, DG, 8); return true;
    case "wurzelgeflecht": wurzeln(c, x, y, r * 0.95, rnd, FAHL, MG, 7); return true;
    case "fels": stein(c, x - r * 0.1, y, r * 0.9, "#84917E", rnd, "#6FBF3E"); stein(c, x + r * 0.74, y + r * 0.52, r * 0.36, "#7D8A78", rnd, "#6FBF3E"); graesBueschel(c, x - r * 0.85, y + r * 0.84, r * 0.55, DG, rnd, 8); return true;
    case "stumpf": return false;
    case "muschelfels": stein(c, x - r * 0.1, y, r * 0.9, "#C9B493", rnd); stein(c, x + r * 0.72, y + r * 0.48, r * 0.38, "#BBA583", rnd); for (const [a, b, s] of [[-0.4, -0.3, 0.26], [0.18, -0.5, 0.2], [0.3, 0.06, 0.24], [-0.62, 0.3, 0.2]] as const) muschel(c, x + a * r, y + b * r, r * s, rnd); seestern(c, x - r * 0.02, y - r * 0.02, r * 0.24, "#FF7A5A", rnd); return true;
    case "algenklumpen": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.4, r * 1.4, r * 0.85, 0.42); c.save(); blattrose(c, x, y, r * 1.02, { tief: "#0B4A3A", dunkel: "#14705A", mittel: "#1F9A72", hell: "#46C48A", licht: "#A8F0A8" }, rnd, false, -0.05); c.restore();
      for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * r * 0.6, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.8, q = r * (0.07 + rnd() * 0.07); kreis(c, X, Y, q, "#C8E05A", 1.3, "#2F5A1A"); kreis(c, X - q * 0.3, Y - q * 0.35, q * 0.3, "#FFFFFF"); } return true;
    }
    case "tonne": tonne(c, x, y, r, "#E0563E", "#F4D9A8", false); return true;
    case "boot": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.45, r * 1.6, r * 0.9, 0.48); c.save(); c.translate(x, y); c.rotate(-0.32 + rnd() * 0.2); c.scale(r / 42, r / 42); const f = "#C8553D";
      const u: Pkt[] = [[-56, -10], [-30, -24], [26, -25], [60, -14], [62, -6], [36, 22], [-28, 24], [-52, 8]]; rund(c, u.map(([a, b]) => [a, b + 6] as Pkt), 10); c.fillStyle = K; c.fill(); rund(c, u, 10); c.fillStyle = senk(c, -24, 24, f, 0.2, 0.36); c.fill(); c.strokeStyle = K; c.lineWidth = 2.8; c.stroke();
      const d: Pkt[] = [[-46, -9], [-26, -18], [24, -19], [50, -11], [28, 6], [-24, 7]]; rund(c, d, 8); c.fillStyle = "#6A4226"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); for (const q of [-22, 4, 28]) fuell(c, [[q - 5, -20], [q + 5, -20], [q + 6, 8], [q - 4, 8]], "#D9A468", 1.8); linie(c, [[-46, 11], [38, 13]], "#F6E3BE", 3.4); fuell(c, [[-18, 11], [-4, 9], [0, 19], [-14, 21]], "#2A1810", 1.6);
      linie(c, [[-34, -30], [44, 14]], K, 7); linie(c, [[-34, -30], [44, 14]], "#E2B77A", 4); oval(c, 50, 17, 11, 5, 0.5); c.fillStyle = "#E2B77A"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); c.restore(); graesBueschel(c, x - r, y + r * 0.8, r * 0.5, MG, rnd, 7); graesBueschel(c, x + r * 0.7, y + r * 0.9, r * 0.45, MG, rnd, 6); return true;
    }
    case "netz": case "fischernetz": {
      bodenSchatten(c, x + r * 0.2, y + r * 0.4, r * 1.35, r * 0.85, 0.42); const P = klecks(x, y + r * 0.12, r * 1.02, r * 0.72, rnd, 12, 0.3); rund(c, P.map(([a, b]) => [a, b + 4] as Pkt), 8); c.fillStyle = K; c.fill(); rund(c, P, 8); c.fillStyle = typ === "netz" ? "#B99A62" : "#6E93A8"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); c.save(); rund(c, P, 8); c.clip();
      for (const [f, d] of [["rgba(30,18,8,0.55)", 1.6], [typ === "netz" ? "#F2DDAE" : "#CDE6F0", 0]] as const) { c.strokeStyle = f; c.lineWidth = 1.7; c.beginPath(); for (let i = -7; i <= 7; i++) { c.moveTo(x + i * r * 0.2 + d, y - r); c.quadraticCurveTo(x + i * r * 0.27 + d, y, x + i * r * 0.17 + r * 0.5 + d, y + r); c.moveTo(x + i * r * 0.2 + d, y - r + d); c.quadraticCurveTo(x + i * r * 0.15 + d, y + d, x + i * r * 0.2 - r * 0.5 + d, y + r + d); } c.stroke(); } c.restore();
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, X = x + Math.cos(a) * r * 0.86, Y = y + r * 0.1 + Math.sin(a) * r * 0.6; kreis(c, X, Y + 2, r * 0.17, K); kreis(c, X, Y, r * 0.16, i % 2 ? "#FFF3DC" : "#E8553B", 1.6); kreis(c, X - r * 0.05, Y - r * 0.05, r * 0.045, "#FFFFFF"); } return true;
    }
    default: return maleTrocken(c, typ, x, y, r, rnd);
  }
}
function maleTrocken(c: Ctx, typ: string, x: number, y: number, r: number, rnd: () => number): boolean { void c; void typ; void x; void y; void r; void rnd; return false; }
export { GRUEN2, bretter, halm, kasten, niete, rrundeck, walze, zug };
