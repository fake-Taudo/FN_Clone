// Effekte der Bosse: Wirkkreis am Boden (Lych, Vortex, Phayze, Blastapopoulos), sich ausbreitende Druckwelle bei jeder
// großen Fähigkeit und Warnmarker über Türmen, bevor ein Feuerball einschlägt.
import type { Content } from "@sim/content";
import { EN_STRIDE, EX, type Snapshot, type TowerView } from "@sim/snapshot";
import { CELL, INK, alpha as rgba, ellipse, type Ctx } from "./art";

/** Farbe und Radius (Zellen) des Wirkkreises je Boss. */
export const BOSS_KREIS: Record<string, { r: number; farbe: string }> = {
  lych: { r: 5, farbe: "#6CFFAE" }, vortex: { r: 3.6, farbe: "#BDEBFF" }, phayze: { r: 5, farbe: "#8C5CFF" }, blastapopoulos: { r: 4, farbe: "#FF7A3D" },
};
/** Farbe der Druckwelle je Boss. */
export const BOSS_FARBE: Record<string, string> = { bloonarius: "#A6D92C", lych: "#6CFFAE", vortex: "#BDEBFF", dreadbloon: "#F2C230", phayze: "#8C5CFF", blastapopoulos: "#FF7A3D", diamondback: "#8FE6F5" };

interface Warn { tower: number; typ: string; end: number; dur: number; boss: number }
interface Welle { x: number; y: number; r: number; farbe: string; t0: number }

export class BossFx {
  private kreis: ({ r: number; farbe: string } | undefined)[] = [];
  private warns: Warn[] = [];
  private wellen: Welle[] = [];
  /** Spielzeit (läuft mit Tempo, steht in der Pause). */
  private clock = 0;
  /** Bewegte Zusätze (Qualität Hoch/Mittel, keine reduzierte Bewegung). */
  anim = true;

  constructor(c: Content) { for (const u of c.unitList) if (u.kind === "boss") this.kreis[u.index] = BOSS_KREIS[u.id]; }

  /** Boss kündigt eine große Fähigkeit an: diese Türme trifft es in `t` Sekunden Spielzeit. */
  warn(towers: number[], typ: string, t: number, boss = -1): void {
    const dur = Math.max(0.5, t);
    for (const id of towers) {
      const old = this.warns.find((w) => w.tower === id);
      if (old) { old.end = this.clock + dur; old.dur = dur; old.typ = typ; old.boss = boss; } else this.warns.push({ tower: id, typ, end: this.clock + dur, dur, boss });
    }
  }

  /** Der Treffer kam an (oder der Turm ist weg): Marker sofort entfernen. */
  resolve(tower: number): void { this.warns = this.warns.filter((w) => w.tower !== tower); }

  /** Druckwelle einer Boss-Fähigkeit (Zellen). */
  puls(x: number, y: number, r: number, unit: string): void {
    this.wellen.push({ x: x * CELL, y: y * CELL, r: r * CELL, farbe: BOSS_FARBE[unit] ?? "#FFFFFF", t0: this.clock });
    if (this.wellen.length > 12) this.wellen.shift();
  }

  clear(): void { this.warns.length = 0; this.wellen.length = 0; }

  /** dtGame = vergangene Spielzeit (0 in der Pause). */
  update(dtGame: number): void {
    this.clock += dtGame;
    if (this.warns.length) this.warns = this.warns.filter((w) => w.end + 0.2 > this.clock);
    if (this.wellen.length) this.wellen = this.wellen.filter((w) => this.clock - w.t0 < 0.7);
  }

  get warnCount(): number { return this.warns.length; }

  /** Wirkkreise der Bosse und Druckwellen (unter den Figuren). */
  drawLow(c: Ctx, snap: Snapshot, now: number, pos: (i: number) => [number, number]): void {
    if (this.kreis.length) for (let i = 0; i < snap.enN; i++) {
      const o = i * EN_STRIDE, k = this.kreis[snap.en[o + 1]];
      if (!k || snap.en[o + 9] & (EX.portal | EX.tunnel)) continue;
      const [x, y] = pos(i), R = k.r * CELL;
      ellipse(c, x, y, R, R * 0.8); c.fillStyle = rgba(k.farbe, 0.07); c.fill();
      c.strokeStyle = rgba(k.farbe, 0.5); c.lineWidth = 2.5; c.setLineDash([14, 10]); c.lineDashOffset = this.anim ? -now * 24 : 0; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    }
    for (const w of this.wellen) {
      const k = (this.clock - w.t0) / 0.7, e = 1 - (1 - k) * (1 - k);
      ellipse(c, w.x, w.y, w.r * e, w.r * e * 0.8); c.strokeStyle = rgba(w.farbe, 0.85 * (1 - k)); c.lineWidth = 4 + 10 * (1 - k); c.stroke();
      c.fillStyle = rgba(w.farbe, 0.14 * (1 - k)); c.fill();
    }
  }

  /** Warnmarker über den betroffenen Türmen: pulsierender Ring, Ausrufezeichen und ablaufender Countdown; dazu der Feuerball. */
  drawHigh(c: Ctx, towers: Map<number, TowerView>, now: number, bossAt?: (id: number) => [number, number, number] | null): void {
    for (const w of this.warns) {
      const t = towers.get(w.tower);
      if (!t) continue;
      const left = Math.max(0, w.end - this.clock), k = 1 - left / w.dur;
      const x = t.x * CELL, y = t.y * CELL, R = t.r * CELL * 1.6, blink = 0.5 + 0.5 * Math.sin(now * (8 + k * 10));
      c.fillStyle = rgba("#FF4D4F", 0.12 + blink * 0.12); ellipse(c, x, y, R, R * 0.62); c.fill();
      c.strokeStyle = rgba("#FF4D4F", 0.7 + blink * 0.3); c.lineWidth = 3.5; c.stroke();
      // Schild mit Ausrufezeichen und Countdown-Bogen
      const by = y - t.r * CELL * 2.6 - 14, br = 19 * (1 + blink * 0.06);
      ellipse(c, x, by, br, br); c.fillStyle = "#FFF6E5"; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
      c.beginPath(); c.arc(x, by, br - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); c.strokeStyle = "#FF7A3D"; c.lineWidth = 5; c.stroke();
      c.fillStyle = "#FF4D4F"; c.fillRect(x - 3, by - 11, 6, 13); ellipse(c, x, by + 7.5, 3.3, 3.3); c.fill();
      // Feuerball fliegt im Bogen vom Boss zum Turm
      const from = w.boss >= 0 && bossAt ? bossAt(w.boss) : null;
      if (from) {
        const bogen = Math.min(170, 60 + Math.hypot(x - from[0], y - from[1]) * 0.25);
        for (let i = 5; i >= 0; i--) {
          const q = Math.max(0, k - i * 0.035), fx = from[0] + (x - from[0]) * q, fy = from[1] - from[2] + (y - from[1] + from[2]) * q - Math.sin(q * Math.PI) * bogen, r = 17 - i * 2.2;
          ellipse(c, fx, fy, r, r); c.fillStyle = i ? rgba("#FF7A3D", 0.6 - i * 0.09) : "#C8371F"; c.fill();
          if (!i) { ellipse(c, fx - 2, fy - 2, r * 0.6, r * 0.6); c.fillStyle = "#FFE066"; c.fill(); }
        }
      }
    }
  }
}
