// Auren und Boss-Effekte (15.3): weiche Aura-Ringe unter Unterstützern, Wächtern und Bossen,
// Warnmarker (3 s) über Türmen vor Netz/Zündung/Systemsperre, Gefahrenring der Kernschmelze.
import type { Content } from "@sim/content";
import { EF, EN_STRIDE, EX, type Snapshot, type TowerView } from "@sim/snapshot";
import { CELL, INK, alpha as rgba, ellipse, type Ctx } from "./art";

/** Farbe je Aura-Art (Reparatur grün, Schild blau, Tarnung grau-violett, Magnet kupfer, Hitze orange). */
export const AURA_COLOR: Record<string, string> = {
  reparatur: "#2FBF71", reparaturAura: "#2FBF71",
  schild: "#8ECAE6", schildAura: "#8ECAE6",
  tarnung: "#ADB5BD", tarnAura: "#ADB5BD",
  magnet: "#E0863C",
  hitzeAura: "#FF7A3D",
};

/** Farbe und Zeichen der Warnmarker je Boss-Fähigkeit. */
const WARN_LOOK: Record<string, string> = { netz: "#E9ECEF", zuendung: "#FF7A3D", sperre: "#9B5DE5" };

interface Ring { r: number; color: string }
interface Warn { tower: number; typ: string; end: number; dur: number }

export class BossFx {
  /** Aura-Ringe je Rostling-Index; Bosse je Phase. */
  private rings: Ring[][] = [];
  private bossRings: Map<number, Ring[][]> = new Map();
  /** Kernschmelze-Radius je Boss-Index und Phase (0 = keine). */
  private melt: Map<number, number[]> = new Map();
  private warns: Warn[] = [];
  /** Spielzeit (läuft mit Tempo, steht in der Pause). */
  private clock = 0;

  constructor(c: Content) {
    for (const u of c.unitList) {
      const list: Ring[] = [];
      if (u.aura && u.aura.radius && AURA_COLOR[u.aura.typ]) list.push({ r: u.aura.radius, color: AURA_COLOR[u.aura.typ] });
      for (const a of u.abilities) {
        const r = Number((a as { radius?: number }).radius);
        if (r > 0 && AURA_COLOR[a.typ]) list.push({ r, color: AURA_COLOR[a.typ] });
      }
      this.rings[u.index] = list;
      if (u.phasen.length) {
        this.bossRings.set(u.index, u.phasen.map((p) => p.effekte.filter((f) => AURA_COLOR[f.typ] && Number(f.radius) > 0).map((f) => ({ r: Number(f.radius), color: AURA_COLOR[f.typ] }))));
        this.melt.set(u.index, u.phasen.map((p) => Number(p.effekte.find((f) => f.typ === "kernschmelze")?.radius ?? 0)));
      }
    }
  }

  /** Boss kündigt eine große Fähigkeit an: diese Türme trifft es in `t` Sekunden Spielzeit. */
  warn(towers: number[], typ: string, t: number): void {
    const dur = Math.max(0.5, t);
    for (const id of towers) {
      const old = this.warns.find((w) => w.tower === id);
      if (old) { old.end = this.clock + dur; old.dur = dur; old.typ = typ; } else this.warns.push({ tower: id, typ, end: this.clock + dur, dur });
    }
  }

  /** Der Betäubungs-Treffer kam an (oder der Turm ist weg): Marker sofort entfernen. */
  resolve(tower: number): void { this.warns = this.warns.filter((w) => w.tower !== tower); }

  clear(): void { this.warns.length = 0; }

  /** dtGame = vergangene Spielzeit (0 in der Pause). */
  update(dtGame: number): void {
    this.clock += dtGame;
    if (this.warns.length) this.warns = this.warns.filter((w) => w.end + 0.2 > this.clock);
  }

  get warnCount(): number { return this.warns.length; }

  /** Weiche, pulsierende Aura-Ringe und der Kernschmelze-Gefahrenring (unter den Figuren). */
  drawLow(c: Ctx, snap: Snapshot, now: number, pos: (i: number) => [number, number]): void {
    const bossId = snap.hud.boss?.id ?? -1, bossPhase = snap.hud.boss?.phase ?? 0;
    for (let i = 0; i < snap.enN; i++) {
      const o = i * EN_STRIDE;
      const u = snap.en[o + 1];
      if (snap.en[o + 9] & EX.portal) continue;
      const boss = this.bossRings.get(u);
      const phase = snap.en[o] === bossId ? bossPhase : 0;
      const rings = boss ? boss[phase] ?? [] : this.rings[u];
      const melt = this.melt.get(u)?.[phase] ?? 0;
      if (!rings?.length && !melt) continue;
      const [x, y] = pos(i);
      const f = snap.en[o + 5];
      const off = (f & (EF.hacked | EF.frozen)) !== 0;
      const id = snap.en[o];
      for (const r of rings ?? []) {
        const R = r.r * CELL;
        const k = (now * 0.7 + id * 0.31) % 1;
        c.fillStyle = rgba(r.color, off ? 0.04 : 0.09);
        ellipse(c, x, y, R, R * 0.62); c.fill();
        c.strokeStyle = rgba(r.color, off ? 0.2 : 0.45); c.lineWidth = 2.5;
        if (off) c.setLineDash([6, 8]);
        c.stroke();
        c.setLineDash([]);
        if (!off) { c.strokeStyle = rgba(r.color, 0.35 * (1 - k)); c.lineWidth = 3; ellipse(c, x, y, R * (0.4 + k * 0.6), R * (0.4 + k * 0.6) * 0.62); c.stroke(); }
      }
      if (melt > 0) {
        // Kernschmelze beim Tod: Gefahrenring mit Warnstreifen
        const R = melt * CELL, p = 0.5 + 0.5 * Math.sin(now * 6);
        c.fillStyle = rgba("#FF4D4F", 0.06 + p * 0.06); ellipse(c, x, y, R, R * 0.62); c.fill();
        c.strokeStyle = rgba("#FF4D4F", 0.55 + p * 0.35); c.lineWidth = 3; c.setLineDash([12, 8]); c.lineDashOffset = -now * 30;
        c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
      }
    }
  }

  /** Warnmarker über den betroffenen Türmen: pulsierender Ring, Ausrufezeichen und ablaufender Countdown. */
  drawHigh(c: Ctx, towers: Map<number, TowerView>, now: number): void {
    for (const w of this.warns) {
      const t = towers.get(w.tower);
      if (!t) continue;
      const left = Math.max(0, w.end - this.clock), k = 1 - left / w.dur;
      const x = t.x * CELL, y = t.y * CELL, R = t.r * CELL * 1.6;
      const col = WARN_LOOK[w.typ] ?? "#FF4D4F";
      const blink = 0.5 + 0.5 * Math.sin(now * (8 + k * 10));
      c.fillStyle = rgba("#FF4D4F", 0.12 + blink * 0.12); ellipse(c, x, y, R, R * 0.62); c.fill();
      c.strokeStyle = rgba("#FF4D4F", 0.7 + blink * 0.3); c.lineWidth = 3.5; c.stroke();
      // Schild mit Ausrufezeichen und Countdown-Bogen
      const by = y - t.r * CELL * 2.6 - 14, br = 19 * (1 + blink * 0.06);
      ellipse(c, x, by, br, br); c.fillStyle = "#FFF6E5"; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
      c.beginPath(); c.arc(x, by, br - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); c.strokeStyle = col === "#E9ECEF" ? "#FF4D4F" : col; c.lineWidth = 5; c.stroke();
      c.fillStyle = "#FF4D4F"; c.fillRect(x - 3, by - 11, 6, 13); ellipse(c, x, by + 7.5, 3.3, 3.3); c.fill();
    }
  }
}
