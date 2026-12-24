// Effekte der Unterstützung auf dem Spielfeld: Tümpel, Ballonfalle, Reinigungsschaum, Schlacke, Übertakten, Bisse,
// Stampfen, der Sog des Verschrotters und Schrott, der in seinen Trichter fliegt. Alles in Welt-Einheiten.
import { ZK } from "@sim/entities";
import { falle } from "../kunst/figuren/t05";
import { zahn } from "../kunst/figuren/t04";
import type { Schuss } from "../kunst/figuren/schuesse";
import { schussbild } from "../kunst/schussbild";
import { CELL, ellipse, type Ctx } from "./art";

type Ort = readonly [number, number];
interface Biss { x: number; y: number; k: number; t0: number }
interface Zug { turm: number; x: number; y: number; t0: number; dauer: number; art: "sog" | "fetzen"; nr: number }
interface Rutsch { x: number; y: number; r: number; t0: number }
interface Strom { von: number; x: number; y: number; t0: number }

const KONTUR = "#2C1407", KALT = "#1D2140";
const bildVon = (key: string, r: number, k: number, svg: () => string): Schuss => ({ key, svg, r, k });
const FALLE = [bildVon("hfx-falle", 78, 0.5, () => falle(false)), bildVon("hfx-falle5", 78, 0.86, () => falle(true))];
const ZAHN = bildVon("hfx-zahn", 34, 0.5, () => zahn(0, -10, 1.5, 0, "#FFFFFF"));
const FETZEN = ["#E5312B", "#3D8BE0", "#FFC531", "#7DEB3C", "#FF7AC8"];

function male(c: Ctx, s: Schuss, x: number, y: number, dreh = 0, kx = 1, ky = kx): void {
  const b = schussbild(s);
  if (!b) return;
  const h = s.r * s.k;
  c.save(); c.translate(x, y); c.rotate(dreh); c.scale(kx, ky); c.drawImage(b.cv, -h, -h, h * 2, h * 2); c.restore();
}

export class HilfeFx {
  private bisse: Biss[] = [];
  private zuege: Zug[] = [];
  private stampfer: Rutsch[] = [];
  private stroeme: Strom[] = [];
  private schnapp = new Map<string, number>();
  private da = new Map<number, number>();
  private nr = 0;

  onBiss(x: number, y: number, art: number, now: number): void { if (this.bisse.length < 24) this.bisse.push({ x: x * CELL, y: y * CELL, k: 0.5 + (art % 10) * 0.14, t0: now }); }
  onStampfen(x: number, y: number, r: number, now: number): void { this.stampfer.push({ x: x * CELL, y: y * CELL, r: Math.min(9, r) * CELL, t0: now }); }
  onSog(turm: number, x: number, y: number, now: number): void { if (this.zuege.length < 60) this.zuege.push({ turm, x: x * CELL, y: y * CELL - 12, t0: now, dauer: 0.34, art: "sog", nr: this.nr++ }); }
  onFetzen(turm: number, x: number, y: number, now: number): void { if (this.zuege.length < 60) for (let i = 0; i < 2; i++) this.zuege.push({ turm, x: x * CELL + (i * 2 - 1) * 14, y: y * CELL - 34 - i * 8, t0: now + i * 0.06, dauer: 0.5, art: "fetzen", nr: this.nr++ }); }
  onSchnapp(x: number, y: number, now: number): void { if (this.schnapp.size > 20) this.schnapp.clear(); this.schnapp.set(ort(x * CELL, y * CELL), now); }
  onTakt(von: number, x: number, y: number, now: number): void { this.stroeme.push({ von, x: x * CELL, y: y * CELL - 30, t0: now }); }

  // ---------- Zonen ----------

  /** Malt eine Zone der Unterstützung; false: gehört nicht hierher. */
  zone(c: Ctx, kind: number, id: number, x: number, y: number, r: number, rest: number, now: number, ruhig: boolean): boolean {
    if (kind === ZK.tuempel) this.tuempel(c, id, x, y, r, ruhig ? 0 : now);
    else if (kind === ZK.falle) this.falle(c, id, x, y, r, rest, now);
    else if (kind === ZK.schaum) this.schaum(c, id, x, y, r, rest, ruhig ? 0 : now);
    else if (kind === ZK.schlacke) this.schlacke(c, id, x, y, r, rest, ruhig ? 0 : now);
    else return false;
    return true;
  }

  /** Tümpel am Wegrand: Steine ringsum, Schilf und ein Seerosenblatt. */
  private tuempel(c: Ctx, id: number, x: number, y: number, r: number, now: number): void {
    const b = r * 1.25, h = r * 0.72;
    c.save(); c.lineJoin = c.lineCap = "round";
    c.fillStyle = "#6B4A2A"; ellipse(c, x, y + 3, b * 1.12, h * 1.14); c.fill();
    c.fillStyle = "#1C5C8C"; ellipse(c, x, y, b, h); c.fill();
    c.fillStyle = "#3FA9DE"; ellipse(c, x, y + h * 0.1, b * 0.94, h * 0.86); c.fill();
    c.fillStyle = "#6FCBF0"; ellipse(c, x - b * 0.12, y + h * 0.18, b * 0.62, h * 0.52); c.fill();
    c.lineWidth = 2.4;
    for (let i = 0; i < 2; i++) { const q = (now * 0.4 + i * 0.5 + id * 0.3) % 1; c.strokeStyle = `rgba(255,255,255,${0.75 * (1 - q)})`; ellipse(c, x, y + h * 0.1, b * (0.2 + q * 0.66), h * (0.18 + q * 0.6)); c.stroke(); }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + id, sx = x + Math.cos(a) * b * 1.06, sy = y + Math.sin(a) * h * 1.08, s = 6 + ((i * 7 + id) % 4);
      c.fillStyle = i % 2 ? "#A9B0C0" : "#C6CCD9"; c.strokeStyle = KONTUR; c.lineWidth = 2; ellipse(c, sx, sy, s, s * 0.72); c.fill(); c.stroke();
    }
    c.fillStyle = "#4FA63A"; c.strokeStyle = "#255C1E"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + b * 0.5, y + h * 0.36); c.ellipse(x + b * 0.5, y + h * 0.36, 9, 5.4, 0.2, 0.4, 5.9); c.closePath(); c.fill(); c.stroke();
    for (let i = 0; i < 3; i++) {
      const hx = x - b * 0.96 + i * 6, hy = y - h * 0.3 + i * 2, w = Math.sin(now * 1.6 + i) * 3;
      c.strokeStyle = "#2F7A2A"; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(hx, hy - 14, hx + w, hy - 24 + i * 3); c.stroke();
      c.strokeStyle = "#7A4A22"; c.lineWidth = 5; c.beginPath(); c.moveTo(hx + w, hy - 24 + i * 3); c.lineTo(hx + w * 1.1, hy - 32 + i * 3); c.stroke();
    }
    c.restore();
  }

  /** Ballonfalle: fällt auf den Weg, schnappt zu und füllt sich mit bunten Fetzen. `frei`: Anteil, der noch hineinpasst. */
  private falle(c: Ctx, id: number, x: number, y: number, r: number, frei: number, now: number): void {
    let da = this.da.get(id);
    if (da === undefined) { if (this.da.size > 60) this.da.clear(); this.da.set(id, (da = now)); }
    const gross = r > 0.8 * CELL, fall = Math.max(0, 1 - (now - da) / 0.3), sn = (now - (this.schnapp.get(ort(x, y)) ?? -9)) / 0.22, z = sn >= 0 && sn < 1 ? Math.sin(sn * Math.PI) * 0.16 : 0, k = gross ? 1.9 : 1;
    c.fillStyle = "rgba(0,0,0,.24)"; ellipse(c, x, y + 10 * k, 30 * k, 11 * k); c.fill();
    male(c, FALLE[gross ? 1 : 0], x, y - 4 - fall * fall * 90, fall * 0.5, 1 + z, 0.86 - z);
    const voll = Math.max(0, Math.min(1, 1 - frei));
    // Fetzen quellen heraus, je voller, desto höher
    c.lineJoin = "round"; c.lineWidth = 1.8; c.strokeStyle = KONTUR;
    for (let i = 0; i < Math.round(voll * 10); i++) {
      const a = i * 2.4 + id, d = (4 + (i % 4) * 3.4) * k, fx = x + Math.cos(a) * d, fy = y - 4 * k + Math.sin(a) * d * 0.6 - i * 0.7 * k, s = (4.4 + (i % 3)) * (0.7 + k * 0.3);
      c.fillStyle = FETZEN[i % FETZEN.length]; c.beginPath(); c.moveTo(fx - s, fy + s * 0.5); c.quadraticCurveTo(fx - s * 0.4, fy - s, fx + s, fy - s * 0.5); c.quadraticCurveTo(fx + s * 0.2, fy + s * 0.3, fx + s * 0.4, fy + s); c.closePath(); c.fill(); c.stroke();
    }
    // Füllstand
    const w = 38 * k, by = y + 17 * k;
    c.fillStyle = KALT; c.beginPath(); c.roundRect(x - w / 2 - 2, by - 2, w + 4, 9, 4.5); c.fill();
    if (voll > 0.02) { c.fillStyle = voll > 0.8 ? "#7DEB3C" : "#FFC531"; c.beginPath(); c.roundRect(x - w / 2, by, w * voll, 5, 2.5); c.fill(); }
  }

  /** Schaumteppich auf dem Weg: Blasen, die nach und nach platzen. */
  private schaum(c: Ctx, id: number, x: number, y: number, r: number, rest: number, now: number): void {
    const n = 15;
    c.save();
    c.globalAlpha = Math.min(1, rest * 4) * 0.55; c.fillStyle = "#CDEBFA"; ellipse(c, x, y + 2, r, r * 0.62); c.fill();
    c.lineWidth = 2; c.strokeStyle = "#7DB8D6";
    for (let i = 0; i < n; i++) {
      const lebt = Math.min(1, Math.max(0, (rest * (n + 4) - i) / 2));
      if (!lebt) continue;
      const a = i * 2.4 + id, d = r * Math.sqrt((i + 0.4) / n) * 0.86, s = r * (0.19 + ((i * 5 + id) % 4) * 0.035) * lebt * (1 + Math.sin(now * 2.4 + i * 1.7) * 0.07), bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d * 0.62 - s * 0.35;
      c.globalAlpha = 0.95 * lebt; c.fillStyle = "#F7FCFF"; c.beginPath(); c.arc(bx, by, s, 0, 7); c.fill(); c.stroke();
      c.fillStyle = i % 3 ? "#D7F0FC" : "#F3DDFB"; c.beginPath(); c.arc(bx + s * 0.22, by + s * 0.26, s * 0.52, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(bx - s * 0.34, by - s * 0.36, s * 0.2, 0, 7); c.fill();
    }
    c.restore();
  }

  /** Schlacke: zäher, glühender Brei mit dunkler Kruste. */
  private schlacke(c: Ctx, id: number, x: number, y: number, r: number, rest: number, now: number): void {
    const fade = Math.min(1, rest * 5), puls = 0.5 + 0.5 * Math.sin(now * 3 + id), h = r * 0.6;
    c.save(); c.globalAlpha = fade;
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 1.35); g.addColorStop(0, "rgba(255,120,20,.6)"); g.addColorStop(1, "rgba(255,80,10,0)");
    c.fillStyle = g; ellipse(c, x, y, r * 1.35, h * 1.4); c.fill();
    for (const [f, k] of [["#3A1A14", 1], ["#D9380F", 0.88], ["#FF8A1E", 0.64], [puls > 0.5 ? "#FFE27A" : "#FFD23C", 0.32]] as const) {
      c.fillStyle = f; c.beginPath();
      for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, w = 1 + Math.sin(a * 3 + id) * 0.09 + Math.sin(a * 5 + id * 2 + now * 0.8) * 0.05; c.lineTo(x + Math.cos(a) * r * k * w, y + Math.sin(a) * h * k * w); }
      c.closePath(); c.fill();
    }
    c.fillStyle = "#4A221A";
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + id; c.save(); c.translate(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * h * 0.55); c.rotate(a); c.beginPath(); c.roundRect(-7, -4, 14, 8, 3); c.fill(); c.restore(); }
    for (let i = 0; i < 3; i++) { const q = (now * 0.9 + i * 0.37 + id * 0.13) % 1, a = i * 2.3 + id; c.globalAlpha = fade * (1 - q); c.fillStyle = "#FFE27A"; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * h * 0.4 - q * 22, 2 + (1 - q) * 2.4, 0, 7); c.fill(); }
    c.restore();
  }

  // ---------- Darüber ----------

  male(c: Ctx, now: number, mund: (turm: number) => Ort | null): void {
    const lauf = <T extends { t0: number }>(l: T[], dauer: (e: T) => number, f: (e: T, q: number) => void) => {
      for (let i = l.length - 1; i >= 0; i--) { const q = (now - l[i].t0) / dauer(l[i]); if (q >= 1) l.splice(i, 1); else if (q >= 0) f(l[i], q); }
    };
    lauf(this.stampfer, () => 0.7, (s, q) => {
      // Druckwelle am Boden und Risse
      const e = 1 - (1 - q) ** 3;
      c.save(); c.globalAlpha = 1 - q; c.lineCap = "round";
      for (const [f, b, k] of [["#6B4A2A", 16, 1], ["#F4E6C8", 9, 1], ["#FFFFFF", 4, 0.93]] as const) { c.strokeStyle = f; c.lineWidth = b * (1 - q * 0.6); ellipse(c, s.x, s.y, s.r * e * k, s.r * e * k * 0.62); c.stroke(); }
      c.strokeStyle = KONTUR; c.lineWidth = 5 * (1 - q);
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, d = Math.min(s.r, 120) * Math.min(1, q * 4); c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x + Math.cos(a + 0.16) * d * 0.5, s.y + Math.sin(a + 0.16) * d * 0.31); c.lineTo(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.62); c.stroke(); }
      c.restore();
    });
    lauf(this.zuege, (z) => z.dauer, (z, q) => {
      const m = mund(z.turm);
      if (!m) return;
      const e = q * q, x = z.x + (m[0] - z.x) * e, y = z.y + (m[1] - z.y) * e - (z.art === "fetzen" ? Math.sin(q * Math.PI) * 26 : 0);
      if (z.art === "sog") {
        // Windstreifen laufen in den Trichter
        c.save(); c.lineCap = "round"; c.globalAlpha = 0.8 * (1 - q);
        for (let i = -1; i <= 1; i++) { const l = Math.max(0, e - 0.35), x0 = z.x + (m[0] - z.x) * l, y0 = z.y + (m[1] - z.y) * l + i * 13 * (1 - l); for (const [f, b] of [["rgba(29,33,64,.35)", 6], ["#FFFFFF", 3]] as const) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x) / 2, (y0 + y) / 2 + i * 8, x, y + i * 13 * (1 - e)); c.stroke(); } }
        c.restore();
        return;
      }
      c.save(); c.translate(x, y); c.rotate(q * 9 + z.nr); c.scale(1.2 - q * 0.6, 1.2 - q * 0.6); c.lineJoin = "round";
      c.beginPath(); c.moveTo(-10, 5); c.lineTo(-5, -9); c.lineTo(9, -7); c.lineTo(5, 0); c.lineTo(11, 7); c.lineTo(-1, 9); c.closePath(); c.fillStyle = z.nr % 3 ? "#A9B6CC" : FETZEN[z.nr % FETZEN.length]; c.fill(); c.strokeStyle = KALT; c.lineWidth = 2.6; c.stroke();
      c.restore();
    });
    lauf(this.bisse, () => 0.3, (b, q) => {
      // Zwei Zahnreihen schnappen zusammen
      const zu = q < 0.4 ? 1 - (q / 0.4) ** 2 : 0, y = b.y - 16;
      c.save(); c.globalAlpha = q > 0.6 ? (1 - q) / 0.4 : 1;
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const u = (i - 2) / 2, x = b.x + u * 25 * b.k, yy = y + s * (4 + zu * 24 + (1 - u * u) * 5) * b.k; male(c, ZAHN, x, yy, s < 0 ? 0 : Math.PI, b.k * (i === 1 || i === 3 ? 1.1 : 0.84)); }
      if (q > 0.36) { const k = (q - 0.36) / 0.64; c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 5 * (1 - k); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.4; c.moveTo(b.x + Math.cos(a) * (16 + k * 14) * b.k, y + Math.sin(a) * (16 + k * 14) * b.k); c.lineTo(b.x + Math.cos(a) * (24 + k * 26) * b.k, y + Math.sin(a) * (24 + k * 26) * b.k); } c.stroke(); }
      c.restore();
    });
    lauf(this.stroeme, () => 0.45, (s, q) => {
      const m = mund(s.von);
      if (!m) return;
      c.save(); c.lineCap = c.lineJoin = "round"; c.globalAlpha = 1 - q * q;
      for (const [f, b] of [["#2F7FE0", 11], ["#8FE3FF", 6], ["#FFFFFF", 2.6]] as const) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(m[0], m[1]); for (let i = 1; i < 8; i++) { const u = i / 8, z = Math.sin(i * 12.7 + Math.floor(now * 30) * 3.1) * 15; c.lineTo(m[0] + (s.x - m[0]) * u + z * 0.5, m[1] + (s.y - m[1]) * u + z); } c.lineTo(s.x, s.y); c.stroke(); }
      c.restore();
    });
  }
}
const ort = (x: number, y: number): string => Math.round(x / 4) + ":" + Math.round(y / 4);

/** Übertaktet: Blitze zucken um den Turm, unter ihm glüht der Boden blau. */
export function taktschein(c: Ctx, R: number, now: number, seed: number, ruhig: boolean): void {
  const p = 0.55 + (ruhig ? 0 : 0.15 * Math.sin(now * 9 + seed));
  c.save(); c.lineCap = c.lineJoin = "round";
  for (const [f, b] of [["rgba(47,127,224,.85)", 6], ["#BFEFFF", 2.6]] as const) { c.strokeStyle = f; c.lineWidth = b; c.globalAlpha = p; ellipse(c, 0, R * 0.05, R * 1.18, R * 0.46); c.stroke(); }
  c.globalAlpha = 1;
  const takt = ruhig ? 0 : Math.floor(now * 12);
  for (let i = 0; i < 4; i++) {
    const s = Math.sin((takt + i * 7) * 12.9898 + seed) * 43758.5453, z = s - Math.floor(s);
    if (z > 0.62) continue;
    const x = (i % 2 ? 1 : -1) * R * (0.85 + z * 0.5), y = -R * (0.3 + i * 0.52), l = R * 0.42;
    for (const [f, b] of [["#2467C9", 7], ["#8FE3FF", 4], ["#FFFFFF", 1.8]] as const) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(x, y - l * 0.6); c.lineTo(x - l * 0.28, y); c.lineTo(x + l * 0.2, y - l * 0.04); c.lineTo(x - l * 0.08, y + l * 0.62); c.stroke(); }
  }
  c.restore();
}
