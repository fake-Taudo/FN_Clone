// Auren und Boss-Effekte (15.3, Teil 2 5.5): Schirmkuppel, Nebelring, Pflaster-Ring und Magnet-Ring unter den
// Unterstützungs-Ballons, weiche Ringe unter Wächtern und Bossen, Warnmarker (3 s) über Türmen vor
// Netz/Zündung/Systemsperre, Gefahrenring der Kernschmelze.
// Leistung (5.8): das Grundbild jeder Aura wird einmal je Art und Radius gerendert und als Bild wiederverwendet;
// animiert wird nur ein kleiner Zusatz, und nur in den Qualitätsstufen Hoch/Mittel und für höchstens
// MAX_ANIM Auren je Frame. In „Niedrig“ bleibt das statische Grundbild.
import type { Content } from "@sim/content";
import { EF, EN_STRIDE, EX, type Snapshot, type TowerView } from "@sim/snapshot";
import { CELL, INK, WORLD_H, WORLD_W, alpha as rgba, ellipse, type Ctx } from "./art";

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

interface Ring { r: number; color: string; typ: string }
interface AuraSprite { cv: HTMLCanvasElement; w: number; h: number; ox: number; oy: number }

/** Höchstens so viele Auren werden je Frame animiert (der Rest zeigt das Grundbild). */
const MAX_ANIM = 24;
/** Höchstens so viele volle Grundbilder je Frame; weitere Auren (Massenszenen) nur als dünner Ring. */
export const MAX_FULL = Number(new URLSearchParams(globalThis.location?.search ?? "").get("auren") ?? 16);
/** Grundbild-Art je Aura-Typ. */
const AURA_KIND: Record<string, string> = { schild: "kuppel", schildAura: "kuppel", tarnung: "nebel", tarnAura: "nebel", reparatur: "pflaster", reparaturAura: "pflaster", magnet: "magnet" };
interface Warn { tower: number; typ: string; end: number; dur: number; boss: number }

export class BossFx {
  /** Aura-Ringe je Rostling-Index; Bosse je Phase. */
  private rings: Ring[][] = [];
  private bossRings: Map<number, Ring[][]> = new Map();
  /** Kernschmelze-Radius je Boss-Index und Phase (0 = keine). */
  private melt: Map<number, number[]> = new Map();
  private warns: Warn[] = [];
  /** Spielzeit (läuft mit Tempo, steht in der Pause). */
  private clock = 0;
  /** Auren animieren (Qualität Hoch/Mittel, keine reduzierte Bewegung). */
  anim = true;
  /** Gerätepixel je Welt-Pixel (Auflösung der Grundbilder). */
  private scale = 1;
  private auraSprites = new Map<string, AuraSprite>();

  constructor(c: Content) {
    for (const u of c.unitList) {
      const list: Ring[] = [];
      if (u.aura && u.aura.radius && AURA_COLOR[u.aura.typ]) list.push({ r: u.aura.radius, color: AURA_COLOR[u.aura.typ], typ: u.aura.typ });
      for (const a of u.abilities) {
        const r = Number((a as { radius?: number }).radius);
        if (r > 0 && AURA_COLOR[a.typ]) list.push({ r, color: AURA_COLOR[a.typ], typ: a.typ });
      }
      this.rings[u.index] = list;
      if (u.phasen.length) {
        this.bossRings.set(u.index, u.phasen.map((p) => p.effekte.filter((f) => AURA_COLOR[f.typ] && Number(f.radius) > 0).map((f) => ({ r: Number(f.radius), color: AURA_COLOR[f.typ], typ: f.typ }))));
        this.melt.set(u.index, u.phasen.map((p) => Number(p.effekte.find((f) => f.typ === "kernschmelze")?.radius ?? 0)));
      }
    }
  }

  /** Neue Auflösung (Fenstergröße, Zoom): Grundbilder neu rendern. */
  setScale(k: number): void {
    if (Math.abs(k - this.scale) < 1e-3) return;
    this.scale = k;
    this.auraSprites.clear();
  }

  /** Boss kündigt eine große Fähigkeit an: diese Türme trifft es in `t` Sekunden Spielzeit. */
  warn(towers: number[], typ: string, t: number, boss = -1): void {
    const dur = Math.max(0.5, t);
    for (const id of towers) {
      const old = this.warns.find((w) => w.tower === id);
      if (old) { old.end = this.clock + dur; old.dur = dur; old.typ = typ; old.boss = boss; } else this.warns.push({ tower: id, typ, end: this.clock + dur, dur, boss });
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
    let animLeft = MAX_ANIM, fullLeft = MAX_FULL;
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
        if (x < -R || y < -R || x > WORLD_W + R || y > WORLD_H + R) continue; // nur Auren im Bild
        if (fullLeft <= 0) {
          c.strokeStyle = rgba(r.color, off ? 0.2 : 0.4); c.lineWidth = 1.5; ellipse(c, x, y, R, R * 0.62); c.stroke();
          continue;
        }
        fullLeft--;
        const sp = this.auraSprite(AURA_KIND[r.typ] ?? "ring", R, r.color);
        if (off) c.globalAlpha = 0.4;
        c.drawImage(sp.cv, x - sp.ox, y - sp.oy, sp.w, sp.h);
        c.globalAlpha = 1;
        if (!off && this.anim && animLeft > 0) { animLeft--; this.auraAnim(c, AURA_KIND[r.typ] ?? "ring", x, y, R, r.color, now, id); }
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

  /** Grundbild einer Aura (einmal je Art, Radius, Farbe und Auflösung gerendert). */
  private auraSprite(kind: string, R: number, color: string): AuraSprite {
    const key = `${kind}:${Math.round(R)}:${color}:${this.scale}`;
    let sp = this.auraSprites.get(key);
    if (sp) return sp;
    const dome = kind === "kuppel" ? R * 0.8 : 0;
    // Rand nur so groß wie nötig (Nebelbäusche ragen über den Ring), damit wenig leere Fläche gefüllt wird
    const pad = kind === "nebel" ? R * 0.2 + 3 : kind === "pflaster" ? 8 : 4;
    const w = R * 2 + pad * 2, h = R * 0.62 * 2 + dome + pad * 2, ox = w / 2, oy = pad + dome + R * 0.62;
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.ceil(w * this.scale)); cv.height = Math.max(1, Math.ceil(h * this.scale));
    const c = cv.getContext("2d")!;
    c.setTransform(this.scale, 0, 0, this.scale, ox * this.scale, oy * this.scale);
    c.lineCap = "round"; c.lineJoin = "round";
    switch (kind) {
      case "kuppel": {
        // Schirmkuppel: durchscheinende Halbkugel über dem Boden-Ring, Rippen wie ein Schirm
        c.fillStyle = rgba(color, 0.07); ellipse(c, 0, 0, R, R * 0.62); c.fill();
        c.beginPath(); c.ellipse(0, 0, R, dome, 0, Math.PI, Math.PI * 2); c.ellipse(0, 0, R, R * 0.62, 0, 0, Math.PI); c.closePath();
        const g = c.createLinearGradient(0, -dome, 0, R * 0.62);
        g.addColorStop(0, rgba("#BDE8FF", 0.26)); g.addColorStop(0.6, rgba(color, 0.1)); g.addColorStop(1, rgba(color, 0.04));
        c.fillStyle = g; c.fill();
        c.strokeStyle = rgba("#FFFFFF", 0.22); c.lineWidth = 1.5;
        for (const k of [0.38, 0.76]) { c.beginPath(); c.ellipse(0, 0, R * k, dome, 0, Math.PI, Math.PI * 2); c.stroke(); }
        c.beginPath(); c.ellipse(0, 0, R, dome, 0, Math.PI, Math.PI * 2); c.strokeStyle = rgba(color, 0.55); c.lineWidth = 2; c.stroke();
        // Schirmkante: gewellter Rand am Boden
        c.beginPath();
        for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rr = 1 + (i % 2 ? 0.025 : -0.025); const px = Math.cos(a) * R * rr, py = Math.sin(a) * R * 0.62 * rr; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
        c.strokeStyle = rgba(color, 0.6); c.lineWidth = 2.5; c.stroke();
        break;
      }
      case "nebel": {
        // Nebelring: violetter Dunst innen, Nebelbäusche auf dem Rand
        c.fillStyle = rgba(color, 0.06); ellipse(c, 0, 0, R, R * 0.62); c.fill();
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2, r = R * (0.15 + (i % 3) * 0.03);
          c.fillStyle = rgba("#C77DFF", 0.13); ellipse(c, Math.cos(a) * R, Math.sin(a) * R * 0.62, r, r * 0.75); c.fill();
        }
        c.strokeStyle = rgba("#C77DFF", 0.35); c.lineWidth = 1.5; ellipse(c, 0, 0, R, R * 0.62); c.stroke();
        break;
      }
      case "pflaster": {
        // Pflaster-Ring: gestrichelter grüner Ring mit kleinen Pluszeichen
        c.fillStyle = rgba(color, 0.05); ellipse(c, 0, 0, R, R * 0.62); c.fill();
        c.setLineDash([10, 8]); c.strokeStyle = rgba(color, 0.5); c.lineWidth = 2.2; ellipse(c, 0, 0, R, R * 0.62); c.stroke(); c.setLineDash([]);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; plus(c, Math.cos(a) * R, Math.sin(a) * R * 0.62, 5, rgba(color, 0.7)); }
        break;
      }
      case "magnet": {
        // Magnet-Ring: dünner Kupferring, Pfeilspitzen zeigen nach innen
        c.fillStyle = rgba(color, 0.04); ellipse(c, 0, 0, R, R * 0.62); c.fill();
        c.strokeStyle = rgba(color, 0.5); c.lineWidth = 1.8; ellipse(c, 0, 0, R, R * 0.62); c.stroke();
        for (let i = 0; i < 8; i++) chevron(c, (i / 8) * Math.PI * 2, R * 0.9, 6, rgba(color, 0.6));
        break;
      }
      default: {
        c.fillStyle = rgba(color, 0.09); ellipse(c, 0, 0, R, R * 0.62); c.fill();
        c.strokeStyle = rgba(color, 0.45); c.lineWidth = 2.5; c.stroke();
      }
    }
    sp = { cv, w, h, ox, oy };
    this.auraSprites.set(key, sp);
    return sp;
  }

  /** Kleiner animierter Zusatz über dem Grundbild (wandernder Glanz, ziehender Nebel, Pflaster, einwärts laufende Pfeile). */
  private auraAnim(c: Ctx, kind: string, x: number, y: number, R: number, color: string, now: number, id: number): void {
    const t = now + id * 0.37;
    switch (kind) {
      case "kuppel": {
        const a0 = Math.PI + ((t * 0.5) % 1) * (Math.PI - 0.7);
        c.beginPath(); c.ellipse(x, y, R * 0.94, R * 0.75, 0, a0, a0 + 0.7);
        c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 3; c.lineCap = "round"; c.stroke();
        break;
      }
      case "nebel": {
        for (let i = 0; i < 4; i++) {
          const a = t * 0.35 + (i / 4) * Math.PI * 2, r = R * 0.2;
          c.fillStyle = rgba("#E0B3FF", 0.16); ellipse(c, x + Math.cos(a) * R, y + Math.sin(a) * R * 0.62, r, r * 0.75); c.fill();
        }
        break;
      }
      case "pflaster": {
        for (let i = 0; i < 3; i++) { const a = t * 0.6 + (i / 3) * Math.PI * 2; plus(c, x + Math.cos(a) * R * 0.97, y + Math.sin(a) * R * 0.6, 4.5, color); }
        break;
      }
      case "magnet": {
        c.save(); c.translate(x, y);
        for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1; chevron(c, (i / 4) * Math.PI * 2 + 0.4, R * (0.95 - k * 0.55), 5, rgba(color, 0.7 * (1 - k))); }
        c.restore();
        break;
      }
      default: {
        const k = (now * 0.7 + id * 0.31) % 1;
        c.strokeStyle = rgba(color, 0.35 * (1 - k)); c.lineWidth = 3; ellipse(c, x, y, R * (0.4 + k * 0.6), R * (0.4 + k * 0.6) * 0.62); c.stroke();
      }
    }
  }

  /** Warnmarker über den betroffenen Türmen: pulsierender Ring, Ausrufezeichen und ablaufender Countdown. */
  drawHigh(c: Ctx, towers: Map<number, TowerView>, now: number, bossAt?: (id: number) => [number, number, number] | null): void {
    for (const w of this.warns) {
      const t = towers.get(w.tower);
      if (!t) continue;
      const left = Math.max(0, w.end - this.clock), k = 1 - left / w.dur;
      const x = t.x * CELL, y = t.y * CELL, R = t.r * CELL * 1.6;
      const col = WARN_LOOK[w.typ] ?? "#FF4D4F";
      const blink = 0.5 + 0.5 * Math.sin(now * (8 + k * 10));
      // Vom Luftschiff zum Ziel (5.7): Netzkegel, Brennerstrahl oder Sperr-Blitz, wird bis zum Auslösen kräftiger
      const from = w.boss >= 0 && bossAt ? bossAt(w.boss) : null;
      if (from) aim(c, w.typ, from[0], from[1] - from[2], x, y - t.r * CELL * 0.6, R, k, now);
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

/** Zielanzeige einer großen Fähigkeit vom Luftschiff (x0, y0) zum Turm (x1, y1). */
function aim(c: Ctx, typ: string, x0: number, y0: number, x1: number, y1: number, R: number, k: number, now: number): void {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  c.save();
  c.lineCap = "round"; c.lineJoin = "round";
  if (typ === "netz") {
    // Netzkegel: von der Spitze am Rumpf zur Breite des Zielrings, mit Fäden und Querbögen
    const wEnd = R * (0.55 + 0.45 * k);
    const ax = x1 + nx * wEnd, ay = y1 + ny * wEnd, bx = x1 - nx * wEnd, by = y1 - ny * wEnd;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(ax, ay); c.lineTo(bx, by); c.closePath();
    c.fillStyle = rgba("#E9ECEF", 0.12 + k * 0.14); c.fill();
    c.strokeStyle = rgba("#E9ECEF", 0.55 + k * 0.35); c.lineWidth = 1.6;
    for (let i = 0; i <= 4; i++) { const q = i / 4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(ax + (bx - ax) * q, ay + (by - ay) * q); c.stroke(); }
    for (let j = 1; j <= 4; j++) {
      const q = j / 4.4, cx = x0 + dx * q, cy = y0 + dy * q, hw = wEnd * q;
      c.beginPath(); c.moveTo(cx + nx * hw, cy + ny * hw); c.quadraticCurveTo(cx + dx / d * hw * 0.25, cy + dy / d * hw * 0.25, cx - nx * hw, cy - ny * hw); c.stroke();
    }
    c.setLineDash([6, 6]); c.lineDashOffset = -now * 30; c.strokeStyle = rgba(INK, 0.6); c.lineWidth = 2;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(ax, ay); c.moveTo(x0, y0); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
  } else if (typ === "zuendung") {
    // Brennerstrahl: heißer, flackernder Strahl, der breiter wird
    const w = 4 + k * 12 + Math.sin(now * 30) * 1.5;
    c.strokeStyle = rgba("#FF7A3D", 0.25 + k * 0.25); c.lineWidth = w * 2.2;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.setLineDash([14, 10]); c.lineDashOffset = -now * 120;
    c.strokeStyle = rgba("#FF7A3D", 0.75); c.lineWidth = w; c.stroke();
    c.strokeStyle = rgba("#FFE066", 0.9); c.lineWidth = Math.max(1.5, w * 0.35); c.stroke();
    c.setLineDash([]);
  } else if (typ === "sperre") {
    // Sperr-Blitz: violetter Zickzack, springt im Takt
    const n = Math.max(4, Math.round(d / 26)), seed = Math.floor(now * 12);
    c.beginPath(); c.moveTo(x0, y0);
    for (let i = 1; i < n; i++) { const q = i / n, off = ((((seed + i) * 2654435761) >>> 0) / 4294967296 - 0.5) * 22; c.lineTo(x0 + dx * q + nx * off, y0 + dy * q + ny * off); }
    c.lineTo(x1, y1);
    c.strokeStyle = rgba("#9B5DE5", 0.4 + k * 0.3); c.lineWidth = 7; c.stroke();
    c.strokeStyle = rgba("#E9D8FD", 0.9); c.lineWidth = 2; c.stroke();
  } else {
    c.setLineDash([8, 8]); c.lineDashOffset = -now * 40;
    c.strokeStyle = rgba("#FF4D4F", 0.6); c.lineWidth = 3;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
  }
  c.restore();
}

/** Grünes Pluszeichen (Pflaster-Ring). */
function plus(c: Ctx, x: number, y: number, r: number, col: string): void {
  c.fillStyle = col; c.fillRect(x - r * 0.3, y - r, r * 0.6, r * 2); c.fillRect(x - r, y - r * 0.3, r * 2, r * 0.6);
}

/** Pfeilspitze auf dem Aura-Ring, zeigt zur Mitte (Ursprung = Aura-Mitte). */
function chevron(c: Ctx, a: number, r: number, size: number, col: string): void {
  const px = Math.cos(a) * r, py = Math.sin(a) * r * 0.62, ia = Math.atan2(-py, -px);
  c.beginPath();
  c.moveTo(px + Math.cos(ia + 2.5) * size, py + Math.sin(ia + 2.5) * size);
  c.lineTo(px, py);
  c.lineTo(px + Math.cos(ia - 2.5) * size, py + Math.sin(ia - 2.5) * size);
  c.strokeStyle = col; c.lineWidth = 2; c.lineCap = "round"; c.stroke();
}
