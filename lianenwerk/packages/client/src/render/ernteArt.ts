// Bananen am Boden, Geldsäcke und Träger-Affen der Bananenplantage (Teil 3, Kapitel 4 und 6).
// Bananen kommen aus einem Sprite-Cache: 3 Plantagen mit je 6 Bananen kosten nur ein paar Bildkopien je Frame.
import type { PickupView, SackView, TowerView } from "@sim/snapshot";
import { reife, sackOrt } from "../game/ernte";
import { CELL, INK, alpha, ellipse, inkFill, shade, type Ctx } from "./art";
import { BANANA_YELLOW, drawBanana } from "./bananaArt";

/** Größe einer Banane auf dem Feld (Welt-Pixel); die Tippfläche ist größer (48 × 48 CSS-Pixel). */
const BANANE = 36;
const SPRITE = 56;
const FALL = 0.5;
const HOPS = 0.28;

type Art = "frisch" | "reif" | "faul" | "hof" | "kiste" | "kistereif" | "kistefaul" | "kistehof";
const LOOK: Record<"frisch" | "reif" | "faul", Parameters<typeof drawBanana>[5]> = {
  frisch: { fill: BANANA_YELLOW },
  reif: { fill: "#E9B72A", shine: "#F6DE8E", spots: 1 },
  faul: { fill: "#7A6A34", shine: null, spots: 1 },
};

/** Träger-Affe auf dem Rückweg zum Marktstand. */
interface Rueckweg { x: number; y: number; tx: number; ty: number; t: number; kiste: boolean }

export class ErnteView {
  private cache = new Map<Art, HTMLCanvasElement>();
  private k = 1;
  private rueck: Rueckweg[] = [];
  ruhig = false;

  /** Neue Auflösung: Sprites neu zeichnen. */
  setScale(k: number): void { if (k !== this.k) { this.k = k; this.cache.clear(); } }

  private sprite(a: Art): HTMLCanvasElement {
    let cv = this.cache.get(a);
    if (cv) return cv;
    cv = document.createElement("canvas");
    cv.width = cv.height = Math.max(1, Math.ceil(SPRITE * this.k));
    const c = cv.getContext("2d")!;
    c.scale(this.k, this.k);
    if (a.startsWith("kiste")) kiste(c, SPRITE / 2, SPRITE / 2, a as "kiste");
    else if (a === "hof") {
      // Heller Saum für die pulsierende Kontur
      drawBanana(c, SPRITE / 2, SPRITE / 2, BANANE, 0, { fill: "#FFFBE6", shine: null, line: 9, ink: "#FFFBE6", stem: "#FFFBE6" });
    } else drawBanana(c, SPRITE / 2, SPRITE / 2, BANANE, 0, LOOK[a as "frisch"]);
    this.cache.set(a, cv);
    return cv;
  }

  private put(c: Ctx, a: Art, x: number, y: number, rot: number, sx: number, sy: number, al = 1): void {
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.scale(sx, sy);
    c.globalAlpha = al;
    c.drawImage(this.sprite(a), -SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
    c.restore();
  }

  /** Alle Bananen am Boden, darüber die Träger-Affen. `uhr`: Karten-Uhr, `now`: Echtzeit für die Bewegung. */
  draw(c: Ctx, list: readonly PickupView[], towers: ReadonlyMap<number, TowerView>, weg: ReadonlyMap<number, number> | undefined, uhr: number, now: number, ueberreifAb: number, dt: number): void {
    for (const p of list) {
      if (weg?.has(p.id)) continue;
      const alter = uhr - p.geboren;
      this.banane(c, p, towers.get(p.tower), alter, reife(p, uhr, ueberreifAb), ueberreifAb, now);
    }
    for (const p of list) if (p.holen !== undefined && !weg?.has(p.id)) this.hinweg(c, p, towers.get(p.tower), uhr, now);
    for (let i = this.rueck.length - 1; i >= 0; i--) {
      const r = this.rueck[i];
      r.t += dt / 0.75;
      if (r.t >= 1) { this.rueck.splice(i, 1); continue; }
      traeger(c, r.x + (r.tx - r.x) * r.t, r.y + (r.ty - r.y) * r.t, r.tx < r.x ? -1 : 1, now, r.kiste ? "kiste" : "voll");
    }
  }

  private banane(c: Ctx, p: PickupView, t: TowerView | undefined, alter: number, stufe: 0 | 1 | 2, ueberreifAb: number, now: number): void {
    let x = p.x * CELL, y = p.y * CELL, sx = 1, sy = 1, rot = Math.sin(p.id * 2.4) * (p.kiste ? 0.08 : 0.35);
    const boden = y;
    if (alter < FALL && t) {
      // Abwurf: im Bogen von der Staude auf den Boden
      const k = Math.max(0, alter / FALL);
      const x0 = t.x * CELL, y0 = t.y * CELL - 62;
      x = x0 + (x - x0) * k;
      y = y0 + (y - y0) * k * k - Math.sin(k * Math.PI) * 14;
      rot += (1 - k) * 2.4;
    } else if (alter < FALL + HOPS) {
      // Aufprall: gestaucht, dann ein kleiner Hüpfer
      const k = (alter - FALL) / HOPS;
      y -= Math.sin(k * Math.PI) * 8;
      const q = k < 0.25 ? 1 - k / 0.25 : 0;
      sx = 1 + q * 0.25; sy = 1 - q * 0.3;
    } else if (stufe === 0 && !this.ruhig) {
      rot += Math.sin(now * 2.2 + p.id) * 0.08;
      y -= Math.abs(Math.sin(now * 1.7 + p.id * 0.7)) * 1.5;
    }
    c.fillStyle = "rgba(0,0,0,0.24)";
    const h = Math.min(1, Math.max(0, (boden - y) / 70));
    ellipse(c, x, boden + (p.kiste ? 14 : 9), (p.kiste ? 18 : 13) * (1 - h * 0.45), 4.6 * (1 - h * 0.45)); c.fill();
    if (stufe === 2) { this.faul(c, p, x, y, alter - p.haltbar, now, rot); return; }
    if (stufe === 1) {
      // Warnring: schrumpft bis zum Verderben auf die Banane zusammen, Farbe von Orange nach Rot
      const k = Math.min(1, Math.max(0, (alter / p.haltbar - ueberreifAb) / (1 - ueberreifAb)));
      const r = 31 - 14 * k, col = k > 0.6 ? "#FF4D4F" : "#FF9F1C";
      c.lineWidth = 6; c.strokeStyle = alpha(INK, 0.45); ellipse(c, x, y, r, r); c.stroke();
      c.lineWidth = 3.4; c.strokeStyle = col; ellipse(c, x, y, r, r); c.stroke();
      if (!this.ruhig) rot += Math.sin(now * (9 + k * 14)) * 0.05 * (0.4 + k);
    }
    const puls = this.ruhig ? 0.6 : 0.5 + 0.35 * Math.sin(now * 3.4 + p.id);
    this.put(c, p.kiste ? "kistehof" : "hof", x, y, rot, sx, sy, puls);
    this.put(c, p.kiste ? (stufe ? "kistereif" : "kiste") : stufe ? "reif" : "frisch", x, y, rot, sx, sy);
    if (p.kiste) glitzern(c, x, y, now + p.id, this.ruhig);
  }

  private faul(c: Ctx, p: PickupView, x: number, y: number, seit: number, now: number, rot: number): void {
    const k = Math.min(1, Math.max(0, seit)), weg = k > 0.75 ? (k - 0.75) / 0.25 : 0;
    this.put(c, p.kiste ? "kistefaul" : "faul", x, y + 2, rot, 1 - weg * 0.6, (1 - weg * 0.8) * 0.94, 1 - weg);
    // Fliegen
    for (let i = 0; i < 3; i++) {
      const a = now * (5 + i) + i * 2.1 + p.id;
      const fx = x + Math.cos(a) * (13 + i * 2), fy = y - 9 + Math.sin(a * 1.4) * 8;
      c.fillStyle = "rgba(255,255,255,0.75)"; ellipse(c, fx - 1.8, fy - 1.6, 2, 1.2); c.fill(); ellipse(c, fx + 1.8, fy - 1.6, 2, 1.2); c.fill();
      c.fillStyle = INK; ellipse(c, fx, fy, 1.7, 1.3); c.fill();
    }
  }

  /** Markt: Der Träger-Affe läuft zur Banane und ist genau zur Abholzeit dort. */
  private hinweg(c: Ctx, p: PickupView, t: TowerView | undefined, uhr: number, now: number): void {
    if (!t) return;
    const start = Math.min(p.holen! - 0.3, p.geboren + 0.15), k = Math.max(0, Math.min(1, (uhr - start) / Math.max(0.1, p.holen! - start)));
    const [sx, sy] = standOrt(t);
    traeger(c, sx + (p.x * CELL - sx) * k, sy + (p.y * CELL + 6 - sy) * k, p.x * CELL < sx ? -1 : 1, now, "leer");
  }

  /** Banane abgeholt: zurück zum Stand, mit Banane in der Hand. */
  onMarkt(x: number, y: number, t: TowerView | undefined, kiste: boolean): void {
    if (!t || this.rueck.length > 8) return;
    const [tx, ty] = standOrt(t);
    this.rueck.push({ x: x * CELL, y: y * CELL + 6, tx, ty, t: 0, kiste });
  }

  /** Offene Geldsäcke: pulsieren über der Plantage, mit Betrag als Abzeichen. */
  drawSaecke(c: Ctx, list: readonly SackView[], towers: ReadonlyMap<number, TowerView>, weg: ReadonlyMap<number, number> | undefined, now: number, textScale: number): void {
    for (const s of list) {
      const t = towers.get(s.tower);
      if (!t || weg?.has(s.tower)) continue;
      const [cx, cy] = sackOrt(t);
      const puls = this.ruhig ? 1 : 1 + Math.sin(now * 4 + s.tower) * 0.06, y = cy * CELL + (this.ruhig ? 0 : Math.sin(now * 2 + s.tower) * 3);
      const g = c.createRadialGradient(cx * CELL, y, 4, cx * CELL, y, 40);
      g.addColorStop(0, "rgba(255,224,102,0.7)"); g.addColorStop(1, "rgba(255,224,102,0)");
      c.fillStyle = g; ellipse(c, cx * CELL, y, 40, 40); c.fill();
      c.save();
      c.translate(cx * CELL, y);
      c.scale(puls, puls);
      geldsack(c, 0, 0, 1);
      const txt = "+" + s.n, fs = 15 * Math.min(1.5, textScale);
      c.font = `700 ${fs}px Fredoka, system-ui, sans-serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      const w = c.measureText(txt).width + fs * 0.9, bx = 14, by = 21; // unten, damit Knoten und Banane frei bleiben
      c.beginPath(); c.roundRect(bx - w / 2, by - fs * 0.68, w, fs * 1.36, fs * 0.68);
      inkFill(c, "#2FBF71", 2.4);
      c.fillStyle = "#fff"; c.fillText(txt, bx, by + 1);
      c.restore();
    }
  }
}

/** Platz des Marktstands vor der Plantage: Dort startet und endet der Träger-Affe. */
export function standOrt(t: { x: number; y: number; r: number }): [number, number] { return [t.x * CELL - t.r * CELL * 0.95, t.y * CELL + t.r * CELL * 0.45]; }

/** Holzkiste voller Bananen, Mitte bei (x, y). */
function kiste(c: Ctx, x: number, y: number, art: "kiste" | "kistereif" | "kistefaul" | "kistehof"): void {
  c.save();
  c.translate(x, y);
  c.lineJoin = "round"; c.lineCap = "round";
  if (art === "kistehof") {
    c.beginPath(); c.roundRect(-21, -17, 42, 34, 9); c.fillStyle = c.strokeStyle = "#FFFBE6"; c.lineWidth = 7; c.fill(); c.stroke();
    c.restore();
    return;
  }
  const faul = art === "kistefaul", B = faul ? { fill: "#7A6A34", shine: null, spots: 1, line: 3 } : art === "kistereif" ? { fill: "#E9B72A", spots: 1, line: 3 } : { fill: BANANA_YELLOW, line: 3 };
  drawBanana(c, -9, -8, 25, -0.5, B); drawBanana(c, 9, -8, 25, 0.35, B); drawBanana(c, 0, -10, 26, -0.05, B);
  const holz = faul ? "#8A6B45" : "#C9853F";
  c.beginPath(); c.roundRect(-19, -5, 38, 20, 3); inkFill(c, holz, 3);
  c.fillStyle = shade(holz, 0.2); c.fillRect(-17, -3.4, 34, 3.4);
  c.strokeStyle = shade(holz, -0.38); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-17, 5); c.lineTo(17, 5); c.stroke();
  for (const sx of [-15.4, 11.2]) { c.beginPath(); c.rect(sx, -5, 4.2, 20); inkFill(c, shade(holz, -0.12), 1.8); }
  c.restore();
}

/** Praller Sack mit Banane auf dem Bauch, Mitte bei (x, y). */
export function geldsack(c: Ctx, x: number, y: number, k: number): void {
  c.save();
  c.translate(x, y); c.scale(k, k);
  c.lineJoin = "round"; c.lineCap = "round";
  c.beginPath();
  c.moveTo(-6, -10);
  c.bezierCurveTo(-20, -2, -21, 18, -10, 20);
  c.lineTo(10, 20);
  c.bezierCurveTo(21, 18, 20, -2, 6, -10);
  c.closePath();
  inkFill(c, "#C98A4B", 3);
  c.fillStyle = alpha("#FFE8C2", 0.35); ellipse(c, -8, 3, 3.6, 8); c.fill();
  c.beginPath(); c.moveTo(-6, -11); c.lineTo(-10, -19); c.quadraticCurveTo(-3, -16, 0, -20); c.quadraticCurveTo(3, -16, 10, -19); c.lineTo(6, -11); c.closePath();
  inkFill(c, shade("#C98A4B", 0.12), 2.6);
  c.beginPath(); c.roundRect(-7.5, -13, 15, 4.6, 2.2); inkFill(c, "#FF5C8A", 2);
  drawBanana(c, 1, 6, 21, 0.1, { line: 3 });
  c.restore();
}

function glitzern(c: Ctx, x: number, y: number, t: number, ruhig: boolean): void {
  const pts = [[-9, -8], [11, -3], [3, 9]];
  for (let i = 0; i < pts.length; i++) {
    const k = ruhig ? 0.7 : Math.max(0, Math.sin(t * 3 + i * 2.1));
    if (k <= 0.05) continue;
    const [dx, dy] = pts[i], r = 4.6 * k;
    c.fillStyle = "#FFFDF0";
    c.beginPath();
    for (let j = 0; j < 8; j++) { const rr = j % 2 ? r * 0.32 : r, a = (j * Math.PI) / 4 - Math.PI / 2; c.lineTo(x + dx + Math.cos(a) * rr, y + dy + Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }
}

/** Kleiner Träger-Affe mit Mütze und Korb, läuft in Richtung `dir`. */
export function traeger(c: Ctx, x: number, y: number, dir: number, t: number, last: "leer" | "voll" | "kiste"): void {
  const lauf = t * 16, hops = Math.abs(Math.sin(lauf)) * 3;
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(0,0,0,0.22)"; ellipse(c, 0, 2, 11, 4); c.fill();
  c.translate(0, -hops);
  c.scale(dir, 1);
  c.lineCap = "round"; c.lineJoin = "round";
  // Schwanz und Beine
  const linie = (pts: number[], w: number, col: string) => {
    for (const [lw, st] of [[w + 2.4, INK], [w, col]] as const) {
      c.strokeStyle = st; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0], pts[1]);
      if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else c.lineTo(pts[2], pts[3]);
      c.stroke();
    }
  };
  linie([-5, -8, -15, -8, -13, -19], 2.2, "#B5763F");
  linie([-2, -6, -2 + Math.sin(lauf) * 5, 0], 3, "#B5763F");
  linie([3, -6, 3 - Math.sin(lauf) * 5, 0], 3, "#B5763F");
  // Körper mit Schürze
  ellipse(c, 0, -10, 6.6, 7.2); inkFill(c, "#B5763F", 2.4);
  ellipse(c, 1.5, -9, 4.4, 5.4); c.fillStyle = "#E0863C"; c.fill();
  // Kopf
  for (const ex of [-7.5, 7.5]) { ellipse(c, ex, -21, 3, 3); inkFill(c, "#B5763F", 2); }
  ellipse(c, 0, -21.5, 7.8, 7.2); inkFill(c, "#B5763F", 2.4);
  ellipse(c, 1.6, -20, 5.4, 4.8); c.fillStyle = "#EED3AE"; c.fill();
  c.fillStyle = INK; ellipse(c, 0, -21.5, 1.2, 1.6); c.fill(); ellipse(c, 4.4, -21.5, 1.2, 1.6); c.fill();
  // Schiebermütze
  c.beginPath(); c.ellipse(0, -25.5, 7.6, 4.6, 0, Math.PI, 0); c.lineTo(11, -25); c.lineTo(-7.6, -25); c.closePath(); inkFill(c, "#19D3C5", 2);
  // Arme nach vorn, mit oder ohne Banane
  linie([3, -13, 11, -14], 2.6, "#B5763F");
  if (last === "kiste") { c.save(); c.translate(15, -17); c.scale(0.5, 0.5); kiste(c, 0, 0, "kiste"); c.restore(); } else if (last === "voll") drawBanana(c, 14, -17, 19, -0.3, { line: 3 });
  c.restore();
}
