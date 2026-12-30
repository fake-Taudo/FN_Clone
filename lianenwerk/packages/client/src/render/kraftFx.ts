// Kräfte auf dem Spielfeld: Fallen auf dem Weg, aufgestellte Dinge (Floß, See, Bauer, Roboter), der Geist beim Aufstellen und die
// großen Wirkungen (Superaffen, Zeitstopp, Geldkiste). Alles in Welt-Einheiten.
import { ZK } from "@sim/entities";
import type { KraftDef } from "@sim/kraefte";
import type { ObjektView } from "@sim/snapshot";

import { schussbild } from "../kunst/schussbild";
import { becken, floss, KRAFT_SYMBOLE } from "../kunst/symboleKraefte";
import type { Schuss } from "../kunst/figuren/schuesse";
import { CELL, WORLD_H, WORLD_W, ellipse, type Ctx } from "./art";

const zeichen = (id: string, svg: () => string, k = 1): Schuss => ({ key: "kraft-" + id, r: 56, k, svg: () => `<g transform="translate(-50 -50)">${svg()}</g>` });
const S: Record<string, Schuss> = {
  naegel: zeichen("naegel", KRAFT_SYMBOLE.k_naegel, 0.5), kleber: zeichen("kleber", KRAFT_SYMBOLE.k_kleber, 0.62), mine: zeichen("mine", KRAFT_SYMBOLE.k_mine, 0.54), tarnfalle: zeichen("tarnfalle", KRAFT_SYMBOLE.k_tarnfalle, 0.56),
  bauer: zeichen("bauer", KRAFT_SYMBOLE.k_bauer, 0.78), roboter: zeichen("roboter", KRAFT_SYMBOLE.k_roboter, 0.66), ponton: zeichen("ponton", floss, 1.6), see: zeichen("see", () => becken(false), 1.6),
  sturm: zeichen("sturm", KRAFT_SYMBOLE.k_sturm, 1.5), geld: zeichen("geld", KRAFT_SYMBOLE.k_geld, 1.1), zeit: zeichen("zeit", KRAFT_SYMBOLE.k_zeit, 1.7),
};
const FALLEN: Record<number, string> = { [ZK.strassennaegel]: "naegel", [ZK.klebefalle]: "kleber", [ZK.tarnfalle]: "tarnfalle", [ZK.moabmine]: "mine" };

function male(c: Ctx, id: string, x: number, y: number, kx = 1, ky = kx, dreh = 0): void {
  const s = S[id], b = s && schussbild(s);
  if (!b) return;
  const h = s.r * s.k;
  c.save(); c.translate(x, y); if (dreh) c.rotate(dreh); c.scale(kx, ky); c.drawImage(b.cv, -h, -h, h * 2, h * 2); c.restore();
}

/** Dinge, die flach liegen und unter den Türmen gemalt werden. */
export const liegt = (art: string): boolean => art === "ponton" || art === "see";

export class KraftFx {
  ruhig = false;
  private seit = new Map<number, number>();
  private sturmAb = -99;
  private geldAb: { x: number; y: number; t0: number }[] = [];
  private zeitBis = -99;
  private zeitAb = -99;
  private boostBis = -99;

  onKraft(id: string, x: number, y: number, dauer: number, now: number, takt = 1): void {
    if (id === "sturm") this.sturmAb = now;
    else if (id === "geld") this.geldAb.push({ x: 16 * CELL + (Math.random() - 0.5) * 200, y: 8.2 * CELL, t0: now });
    else if (id === "zeit") { this.zeitAb = now; this.zeitBis = now + dauer / takt; }
    else if (id === "boost") this.boostBis = now + dauer / takt;
    void x; void y;
  }
  /** Runde vorbei: Dauerwirkungen enden sofort. */
  schluss(): void { this.zeitBis = this.boostBis = -99; }
  get boost(): number { return this.boostBis; }

  // ---------- Fallen und Pfützen ----------

  zone(c: Ctx, kind: number, id: number, x: number, y: number, r: number, rest: number, now: number): boolean {
    const f = FALLEN[kind];
    if (f) {
      const da = this.auf(id, now), h = 1 - (1 - da) * (1 - da);
      c.fillStyle = "rgba(0,0,0,.28)"; ellipse(c, x, y + 6, 24, 11); c.fill();
      male(c, f, x, y - 6 - (1 - h) * 60, 0.7 + 0.3 * h);
      if (f === "mine" && Math.sin(now * 5 + id) > 0.3) { c.globalCompositeOperation = "lighter"; c.fillStyle = "rgba(255,70,50,.45)"; ellipse(c, x, y - 7, 13, 13); c.fill(); c.globalCompositeOperation = "source-over"; }
      return true;
    }
    if (kind !== ZK.plasma) return false;
    const a = Math.min(1, rest * 2.5), t = this.ruhig ? 0 : now;
    c.save(); c.globalAlpha = a;
    c.fillStyle = "#5B1FA8"; ellipse(c, x, y, r, r * 0.66); c.fill();
    c.fillStyle = "#B04BFF"; ellipse(c, x, y, r * 0.8, r * 0.5); c.fill();
    c.fillStyle = "#FFB3FF"; ellipse(c, x, y, r * (0.42 + 0.06 * Math.sin(t * 9 + id)), r * 0.27); c.fill();
    c.strokeStyle = "#FF8BFF"; c.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const w = t * 2 + i * 1.57 + id; c.beginPath(); c.moveTo(x + Math.cos(w) * r * 0.3, y + Math.sin(w) * r * 0.2); c.lineTo(x + Math.cos(w + 0.35) * r * 0.66, y + Math.sin(w + 0.35) * r * 0.42 - 6); c.lineTo(x + Math.cos(w + 0.1) * r * 0.94, y + Math.sin(w + 0.1) * r * 0.6); c.stroke(); }
    c.restore();
    return true;
  }

  /** 0…1, während etwas Neues auf der Karte landet. */
  private auf(id: number, now: number): number {
    let t = this.seit.get(id);
    if (t === undefined) { if (this.seit.size > 400) this.seit.clear(); this.seit.set(id, (t = now)); }
    return Math.min(1, (now - t) / 0.32);
  }

  // ---------- Aufgestellte Dinge ----------

  objekt(c: Ctx, o: ObjektView, now: number): void {
    const x = o.x * CELL, y = o.y * CELL, da = this.auf(-1000 - o.id, now), h = 1 - (1 - da) * (1 - da);
    if (liegt(o.art)) {
      const w = this.ruhig ? 0 : Math.sin(now * 1.4 + o.id) * 0.012;
      male(c, o.art, x, y - (o.art === "see" ? 8 : 4), h * (1 + w) * (o.r / 1.5), h * (1 - w) * (o.r / 1.5));
      return;
    }
    c.fillStyle = "rgba(0,0,0,.26)"; ellipse(c, x + 2, y + 5, 25, 11); c.fill();
    const w = this.ruhig ? 0 : Math.sin(now * 3 + o.id) * 0.03;
    male(c, o.art, x, y - 22, h * (1 - w), h * (1 + w));
  }

  /** Vorschau beim Aufstellen: rot, wenn es dort nicht geht. */
  geist(c: Ctx, k: KraftDef, x: number, y: number, ok: boolean, radius: number, now: number): void {
    const px = x * CELL, py = y * CELL, r = (k.radius ?? 0.5) * CELL, farbe = ok ? "47,191,113" : "255,77,79";
    if (radius > 0) { c.fillStyle = `rgba(${farbe},.14)`; c.strokeStyle = `rgba(${farbe},.8)`; c.lineWidth = 3; c.beginPath(); c.arc(px, py, radius * CELL, 0, 7); c.fill(); c.stroke(); }
    c.fillStyle = `rgba(${farbe},.4)`; c.strokeStyle = `rgb(${farbe})`; c.lineWidth = 3; ellipse(c, px, py, r * 1.05, r * (liegt(k.id) ? 0.98 : 0.74)); c.fill(); c.stroke();
    c.save(); c.globalAlpha = ok ? 0.86 : 0.55;
    male(c, k.id, px, py - (liegt(k.id) ? 6 : 14), (liegt(k.id) ? (k.radius ?? 1.5) / 1.5 : 1) * (1 + (this.ruhig ? 0 : Math.sin(now * 5) * 0.02)));
    c.restore();
  }

  // ---------- Große Wirkungen ----------

  /** Über allem: Geschwader mit Laserstrahlen, blauer Schleier beim Zeitstopp, Kiste am Fallschirm. */
  oben(c: Ctx, now: number): void {
    const z = this.zeitBis - now;
    if (z > 0 && now >= this.zeitAb) {
      const a = Math.min(1, z * 2, (now - this.zeitAb) * 4);
      c.save(); c.globalAlpha = 0.2 * a; c.fillStyle = "#3AA0FF"; c.fillRect(-800, -600, WORLD_W + 1600, WORLD_H + 1200);
      const k = Math.min(1, (now - this.zeitAb) / 0.9);
      if (k < 1) { c.globalAlpha = 1 - k * k; male(c, "zeit", WORLD_W / 2, WORLD_H * 0.42, 0.7 + k * 0.9); }
      c.restore();
    }
    const s = now - this.sturmAb;
    if (s >= 0 && s < 2.7) {
      c.save(); c.lineCap = "round";
      for (let i = 0; i < 5; i++) {
        const q = (s - i * 0.12) / 1.7, x = -260 + q * (WORLD_W + 520), y = WORLD_H * (0.14 + 0.18 * ((i * 2) % 5)) + Math.sin(q * 5 + i) * 26;
        if (q < 0 || q > 1) continue;
        c.globalCompositeOperation = "lighter";
        for (let j = 0; j < 3; j++) {
          const w = 0.35 + j * 0.5 + Math.sin(now * 23 + i * 3 + j) * 0.25, l = 320 + ((i * 37 + j * 53) % 120);
          c.strokeStyle = "rgba(255,60,60,.5)"; c.lineWidth = 15; c.beginPath(); c.moveTo(x + 30, y); c.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l); c.stroke();
          c.strokeStyle = "rgba(255,240,200,.95)"; c.lineWidth = 5; c.stroke();
        }
        c.globalCompositeOperation = "source-over";
        male(c, "sturm", x, y, 0.92, 0.92, 0.06);
      }
      c.restore();
    }
    for (let i = this.geldAb.length - 1; i >= 0; i--) {
      const g = this.geldAb[i], t = now - g.t0;
      if (t > 2.2) { this.geldAb.splice(i, 1); continue; }
      const q = Math.min(1, t / 1.5), a = t > 1.8 ? 1 - (t - 1.8) / 0.4 : 1;
      c.save(); c.globalAlpha = a; male(c, "geld", g.x + Math.sin(t * 3) * 14, -90 + (g.y + 90) * (1 - (1 - q) * (1 - q)), 1, 1, Math.sin(t * 3) * 0.08); c.restore();
    }
  }
}
