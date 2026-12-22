// Bananenplantage (Teil 3, Kapitel 3): Erdbeet mit Holzzaun statt Sockel, Affen-Farmer mit Strohhut und Latzhose,
// Bananenstauden, Kiste und Schubkarre. Jede Stufe baut sichtbar an: Bank rechts (A), Hain hinten (B), Markt links (C).
// Alle Maße in S-Einheiten: r = 22,5 S, Fußpunkt der Anlage bei (0, 0).
import type { PathId } from "@sim/types";
import { INK, alpha, ellipse, gloss, inkFill, rrect, shade, type Ctx } from "./art";
import { drawBanana } from "./bananaArt";
import { PATH_COLOR } from "../tokens";
import { drawPips, type TowerPose } from "./towerArt";

type Stufen = Record<PathId, number>;
interface Farben { leit: string; zweit: string; fell: string }

const HOLZ = "#B5793F", HOLZ_HELL = "#D49A5B", ERDE = "#7B4E2D", STEIN = "#C9C2B4", GOLD = "#F2C14E";

/** Ganze Anlage am Ursprung. `r` wie bei den anderen Türmen (Fußabdruck × TOWER_VIS). */
export function drawPlantage(c: Ctx, L: { leitfarbe: string; zweitfarbe: string; fell: string }, r: number, pose: TowerPose): void {
  const S = r / 22.5, lv = pose.levels, t = pose.t + (pose.blinkSeed ?? 0), tier = Math.max(lv.A, lv.B, lv.C);
  c.save();
  c.scale(S * (pose.scaleX ?? 1), S * (pose.scaleY ?? 1));
  c.lineJoin = "round"; c.lineCap = "round";
  if (tier >= 5) schein(c, t);
  beet(c);
  zaun(c, tier, false);
  for (const s of stauden(lv.B)) {
    const w = wiegen(s, t, pose.schuettelt ?? 0);
    c.save(); c.translate(s.x, s.y); staude(c, s, w); c.restore();
    if (s.frucht === "gold") glitzern(c, s, w, t);
  }
  vordergrund(c, { leit: L.leitfarbe, zweit: L.zweitfarbe, fell: L.fell }, pose);
  c.restore();
}

/** Alles vor den Stauden: Bank, Markt, Farmer, Ernte-Ecke, vorderer Zaun, Kundschaft, Stufenpunkte. */
function vordergrund(c: Ctx, F: Farben, pose: TowerPose): void {
  const lv = pose.levels, t = pose.t + (pose.blinkSeed ?? 0), tier = Math.max(lv.A, lv.B, lv.C);
  if (lv.A >= 4) bank(c, lv.A, t);
  if (lv.C >= 1) stand(c, lv.C, t, F);
  else schubkarre(c, -17, 0);
  if (lv.A >= 1 && lv.A < 4) sparecke(c, lv.A, t);
  farmer(c, F, lv.A >= 4 ? -3 : 0.5, t, Math.max(pose.winkt ?? 0, pose.happy ?? 0));
  ernteEcke(c, lv.A, lv.B, t);
  zaun(c, tier, true);
  // Vor dem Zaun: Kundschaft links am Stand, Großhandels-Karren rechts
  if (lv.C >= 3) for (const [x, y, fell, m] of [[-29.5, 6.5, "#8C5A3C", "#19D3C5"], [-23, 10.5, "#C98A4B", "#FF5C8A"]] as const) kunde(c, x, y, fell, m, t + x);
  if (lv.C >= 4) karren(c, 26, 11);
  drawPips(c, 25, 15.4, 0, lv);
}

/** Bilder je Sekunde für Farmer, Bank und Markt aus dem Zwischenspeicher: in Ruhe genügt wenig, beim Winken flüssig. */
const RUHIG = 1 / 8, BEWEGT = 1 / 30;
/** Ausschnitt der Figuren und Stände in S-Einheiten um den Fußpunkt. */
const BILD = { x: 40, oben: 50, unten: 22 };
interface Bild { cv: HTMLCanvasElement; stufen: string; seit: number; benutzt: number }

/**
 * Zwischenspeicher der Anlagen: Eine ausgebaute Plantage besteht aus einigen hundert Linien. Beet, Zaun und Stauden werden
 * nur einmal gezeichnet; zum Wiegen wird das fertige Bild der Staude geschert. Farmer, Bank und Markt bekommen je Anlage
 * ein Bild, das in Ruhe selten aufgefrischt wird (höchstens eine Anlage je Bild).
 */
export class PlantagenBilder {
  private figuren = new Map<number, Bild>();
  private fest = new Map<string, HTMLCanvasElement>();
  private k = 1; private S = 0;
  private dran = -1; // Zeitpunkt der letzten ruhigen Auffrischung
  setScale(k: number): void { if (k !== this.k) { this.k = k; this.leeren(); } }
  private leeren(): void { this.figuren.clear(); this.fest.clear(); }

  /** Leinwand für einen Ausschnitt in S-Einheiten, Ursprung `x` von links und `oben` von oben. */
  private flaeche(x: number, oben: number, unten: number, alt?: HTMLCanvasElement): [HTMLCanvasElement, Ctx] {
    const q = this.S * this.k, cv = alt ?? document.createElement("canvas");
    if (!alt) { cv.width = Math.max(1, Math.ceil(2 * x * q)); cv.height = Math.max(1, Math.ceil((oben + unten) * q)); }
    const c = cv.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0); if (alt) c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(q, 0, 0, q, x * q, oben * q); c.lineJoin = "round"; c.lineCap = "round";
    return [cv, c];
  }

  private festes(key: string, x: number, oben: number, unten: number, malen: (c: Ctx) => void): HTMLCanvasElement {
    let cv = this.fest.get(key);
    if (!cv) { const f = this.flaeche(x, oben, unten); malen(f[1]); this.fest.set(key, (cv = f[0])); }
    return cv;
  }

  private bild(c: Ctx, cv: HTMLCanvasElement, x: number, oben: number): void { const q = this.S * this.k; c.drawImage(cv, -x, -oben, cv.width / q, cv.height / q); }

  /** Zeichnet die Anlage `id` am Ursprung, gleich wie `drawPlantage`. */
  draw(c: Ctx, id: number, L: { leitfarbe: string; zweitfarbe: string; fell: string }, r: number, pose: TowerPose): void {
    const S = r / 22.5, lv = pose.levels, tier = Math.max(lv.A, lv.B, lv.C), t = pose.t + (pose.blinkSeed ?? 0), stufen = `${lv.A}${lv.B}${lv.C}`;
    if (S !== this.S) { this.S = S; this.leeren(); }
    c.save();
    c.scale(S * (pose.scaleX ?? 1), S * (pose.scaleY ?? 1));
    if (tier >= 5) schein(c, t);
    this.bild(c, this.festes(`beet${tier}`, 30, 22, 16, (x) => { beet(x); zaun(x, tier, false); }), 30, 22);
    for (const s of stauden(lv.B)) {
      const bx = 20 * s.k + 3, oben = s.h + 18 * s.k, cv = this.festes(`staude${s.h}|${s.k}|${s.frucht}|${s.satt}|${s.x > 5}`, bx, oben, 4, (x) => staude(x, s, 0));
      const w = wiegen(s, t, pose.schuettelt ?? 0);
      c.save();
      c.translate(s.x, s.y); c.transform(1, 0, -w / s.h, 1, 0, 0);
      this.bild(c, cv, bx, oben);
      c.restore();
      if (s.frucht === "gold") glitzern(c, s, w, t);
    }
    this.bild(c, this.figur(id, L, pose, stufen), BILD.x, BILD.oben);
    c.restore();
  }

  private figur(id: number, L: { leitfarbe: string; zweitfarbe: string; fell: string }, pose: TowerPose, stufen: string): HTMLCanvasElement {
    let b = this.figuren.get(id);
    const bewegt = Math.max(pose.winkt ?? 0, pose.happy ?? 0) > 0.02, alter = b ? pose.t - b.seit : 0, neu = !b || b.stufen !== stufen || alter < 0;
    if (neu || (bewegt ? alter >= BEWEGT : alter >= RUHIG && this.dran !== pose.t)) {
      const [cv, x] = this.flaeche(BILD.x, BILD.oben, BILD.unten, b?.cv);
      vordergrund(x, { leit: L.leitfarbe, zweit: L.zweitfarbe, fell: L.fell }, pose);
      if (!b) {
        // Verkaufte Anlagen vergessen
        for (const [k, v] of this.figuren) if (pose.t - v.benutzt > 2) this.figuren.delete(k);
        this.figuren.set(id, (b = { cv, stufen, seit: 0, benutzt: 0 }));
      }
      b.stufen = stufen; b.seit = pose.t;
      if (!neu && !bewegt) this.dran = pose.t;
    }
    b!.benutzt = pose.t;
    return b!.cv;
  }
}

/** Linie mit Kontur. */
function strich(c: Ctx, pts: number[], w: number, col: string): void {
  for (const [lw, st] of [[w + 1.5, INK], [w, col]] as const) {
    c.strokeStyle = st; c.lineWidth = lw;
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    else for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  }
}

// ---------- Beet und Zaun ----------

/** Goldener Schein um die Anlage ab Stufe 5. */
function schein(c: Ctx, t: number): void { c.fillStyle = `rgba(255,214,102,${0.26 + 0.12 * Math.sin(t * 3)})`; ellipse(c, 0, 0, 33, 16.5); c.fill(); }

function beet(c: Ctx): void {
  ellipse(c, 0, 1.6, 26.5, 12.4); inkFill(c, shade(ERDE, -0.3), 1.8);
  ellipse(c, 0, 0, 26.5, 12); inkFill(c, ERDE, 1.6);
  c.save();
  ellipse(c, 0, 0, 25.6, 11.2); c.clip();
  // Furchen
  c.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) {
    c.strokeStyle = shade(ERDE, -0.22); c.beginPath(); c.ellipse(0, i * 3.4 + 7, 30, 6, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.strokeStyle = shade(ERDE, 0.2); c.beginPath(); c.ellipse(0, i * 3.4 + 8.1, 30, 6, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  }
  c.restore();
  // Grasbüschel am Rand
  c.strokeStyle = "#5FA33A"; c.lineWidth = 1.5;
  for (const [x, y] of [[-24, 5], [-10, 11.4], [9, 11.6], [23, 6]]) for (const d of [-1.6, 0, 1.6]) { c.beginPath(); c.moveTo(x + d * 0.5, y); c.lineTo(x + d * 1.4, y - 3.2); c.stroke(); }
}

/** Zaun am Beetrand: hinten vor, vorn nach den Figuren. Ab Stufe 3 weiß gestrichen, ab 5 mit goldenen Knäufen. */
function zaun(c: Ctx, tier: number, vorn: boolean): void {
  const col = tier >= 3 ? "#F3E9D6" : HOLZ_HELL, rx = 26, ry = 11.8, h = vorn ? 5.4 : 6.4;
  const [a0, a1, n] = vorn ? [Math.PI * 0.07, Math.PI * 0.93, 8] : [Math.PI * 1.05, Math.PI * 1.95, 7];
  const pt = (i: number): [number, number] => { const a = a0 + ((a1 - a0) * i) / n; return [Math.cos(a) * rx, Math.sin(a) * ry]; };
  // Vorn eine Lücke in der Mitte: das Tor, durch das der Farmer die Bananen trägt
  const luecke = (i: number) => vorn && i === n / 2;
  for (let i = 0; i < n; i++) {
    if (vorn && (i === n / 2 - 1 || i === n / 2)) continue;
    const [x0, y0] = pt(i), [x1, y1] = pt(i + 1);
    for (const k of [0.38, 0.78]) strich(c, [x0, y0 - h * k, x1, y1 - h * k], 1.2, shade(col, -0.08));
  }
  for (let i = 0; i <= n; i++) {
    if (luecke(i)) continue;
    const [x, y] = pt(i);
    c.beginPath(); c.moveTo(x - 1.3, y); c.lineTo(x - 1.3, y - h); c.lineTo(x, y - h - 1.7); c.lineTo(x + 1.3, y - h); c.lineTo(x + 1.3, y); c.closePath();
    inkFill(c, col, 1.3);
    if (tier >= 5) { ellipse(c, x, y - h - 1.8, 1.4, 1.4); inkFill(c, GOLD, 1); }
  }
}

// ---------- Hain (Pfad B) ----------

interface Staude { x: number; y: number; h: number; k: number; frucht: "gelb" | "gold"; satt: boolean; phase: number }

/** Stauden je Stufe von Pfad B, hintere Reihe zuerst. `k` = Blattgröße, `satt` = gedüngtes Grün. */
function stauden(b: number): Staude[] {
  const satt = b >= 1 ? 1.12 : 1, gold = b >= 4 ? "gold" as const : "gelb" as const, l: Staude[] = [];
  if (b >= 5) l.push({ x: 0, y: -7, h: 45, k: 1.5, frucht: "gold", satt: true, phase: 0 });
  if (b >= 3) {
    if (b < 5) l.push({ x: -1, y: -8, h: 33, k: 1.1, frucht: gold, satt: true, phase: 2 });
    l.push({ x: 21, y: -4, h: 25, k: 0.95, frucht: "gelb", satt: true, phase: 4 }, { x: -22, y: -4, h: 26, k: 0.95, frucht: gold, satt: true, phase: 1 });
  }
  l.push({ x: -13, y: -5, h: 27, k: satt, frucht: "gelb", satt: b >= 1, phase: 0 }, { x: 12, y: -5.5, h: 29, k: satt, frucht: gold, satt: b >= 1, phase: 3 });
  return l;
}

/** Auslenkung der Blattkrone; `ruck` 0..1 beim Abwurf. */
const wiegen = (s: Staude, t: number, ruck: number) => Math.sin((t + s.phase) * 1.3 + s.x) * 1.1 + Math.sin((t + s.phase) * 26) * 2.2 * ruck;
const buschX = (s: Staude) => (s.frucht === "gelb" ? 3.2 : s.x > 5 ? 4.4 : 0.6) * s.k;
function glitzern(c: Ctx, s: Staude, w: number, t: number): void { const x = w + buschX(s); funkel(c, s.x + x + 2, s.y - s.h + 9.4, 2.4, t + s.phase + x); }

/** Bananenstaude mit Fußpunkt am Ursprung: Scheinstamm, große Blätter, hängendes Büschel. `w` = Auslenkung der Krone. */
function staude(c: Ctx, s: Staude, w: number): void {
  const { h, k, frucht } = s, top = -h, gruen = s.satt ? "#4C9A2A" : "#6FAF3A";
  // Stamm aus Blattscheiden
  c.beginPath(); c.moveTo(-2.6 * k, 0); c.quadraticCurveTo(-1.6 * k + w * 0.3, top * 0.55, -1.3 * k + w, top + 4); c.lineTo(1.3 * k + w, top + 4); c.quadraticCurveTo(1.8 * k + w * 0.3, top * 0.55, 2.8 * k, 0); c.closePath();
  inkFill(c, "#9DB04B", 1.7);
  c.strokeStyle = shade("#9DB04B", -0.3); c.lineWidth = 0.9;
  for (const q of [0.25, 0.5, 0.72]) { c.beginPath(); c.moveTo(-2 * k + w * q, top * q); c.lineTo(1.9 * k + w * q, top * q - 1.6); c.stroke(); }
  // Hintere Blätter, Büschel, vordere Blätter
  const blatt = (a: number, l: number, col: string) => {
    c.save();
    c.translate(w, top + 4); c.rotate(a + w * 0.018);
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(l * 0.25, -l * 0.27, l * 0.75, -l * 0.25, l, l * 0.16);
    c.bezierCurveTo(l * 0.68, l * 0.14, l * 0.3, l * 0.15, 0, 0);
    c.closePath(); inkFill(c, col, 1.6);
    c.strokeStyle = shade(col, 0.35); c.lineWidth = 1; c.beginPath(); c.moveTo(l * 0.06, -0.3); c.quadraticCurveTo(l * 0.5, -l * 0.1, l * 0.9, l * 0.08); c.stroke();
    c.restore();
  };
  const l = 15 * k;
  blatt(-2.55, l * 0.95, shade(gruen, -0.16)); blatt(-0.6, l * 0.95, shade(gruen, -0.16));
  blatt(-1.75, l * 0.85, shade(gruen, -0.06));
  if (frucht === "gelb") bueschel(c, w + buschX(s), top + 7, k, frucht);
  blatt(-3.05, l, gruen); blatt(-0.1, l, gruen); blatt(-1.2, l * 0.8, shade(gruen, 0.12));
  if (frucht === "gold") bueschel(c, w + buschX(s), top + 7.4, k * 1.25, frucht);
}

function bueschel(c: Ctx, x: number, y: number, k: number, art: "gelb" | "gold"): void {
  if (art === "gold") { const g = c.createRadialGradient(x, y + 5, 1, x, y + 5, 10 * k); g.addColorStop(0, "rgba(255,230,120,0.95)"); g.addColorStop(1, "rgba(255,230,120,0)"); c.fillStyle = g; ellipse(c, x, y + 5, 10 * k, 10 * k); c.fill(); }
  strich(c, [x - 2, y - 3, x + 0.6, y - 2, x + 0.4, y + 1], 1, "#7A9A3A");
  const f = art === "gold" ? { fill: "#FFA91F", shine: "#FFF8D6", line: 3.4 } : { line: 3.4 };
  drawBanana(c, x - 2, y + 4, 8.6 * k, 0.5, f); drawBanana(c, x + 2.2, y + 4.2, 8.6 * k, -0.25, f); drawBanana(c, x, y + 7, 8.2 * k, 0.15, f);
}

function funkel(c: Ctx, x: number, y: number, r: number, t: number): void {
  const k = Math.max(0, Math.sin(t * 2.6));
  if (k < 0.1) return;
  c.fillStyle = "#FFFDF0"; c.beginPath();
  for (let i = 0; i < 8; i++) { const q = i % 2 ? r * k * 0.3 : r * k, a = (i * Math.PI) / 4 - Math.PI / 2; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}

// ---------- Farmer ----------

function farmer(c: Ctx, F: Farben, x0: number, t: number, winkt: number): void {
  const atem = Math.sin(t * 2.2) * 0.25, hut = Math.sin(t * 1.4) * 0.03;
  c.save();
  c.translate(x0, 3.4);
  c.scale(0.86, 0.86);
  // Schwanz und Füße
  strich(c, [-4, -5, -15, -4, -12, -17], 2, F.fell);
  for (const x of [-3.6, 3.8]) { ellipse(c, x, -1.2, 3.6, 2.4); inkFill(c, "#6B4320", 1.5); }
  // Körper mit Latzhose
  ellipse(c, 0, -9 + atem, 8, 8.6); inkFill(c, F.fell, 1.9);
  c.save();
  ellipse(c, 0, -9 + atem, 8, 8.6); c.clip();
  c.fillStyle = "#FFF1CC"; c.fillRect(-9, -18, 18, 9);
  c.fillStyle = F.leit; c.fillRect(-9, -8.5, 18, 12);
  rrect(c, -4.4, -13.6, 8.8, 7, 1.6); c.fill();
  c.strokeStyle = F.leit; c.lineWidth = 2; c.beginPath(); c.moveTo(-3.6, -12.8); c.lineTo(-6.6, -18); c.moveTo(3.6, -12.8); c.lineTo(6.6, -18); c.stroke();
  c.strokeStyle = shade(F.leit, -0.3); c.lineWidth = 0.9; rrect(c, -2.4, -8.6, 4.8, 3.6, 1); c.stroke();
  c.restore();
  ellipse(c, 0, -9 + atem, 8, 8.6); c.lineWidth = 1.9; c.strokeStyle = INK; c.stroke();
  for (const x of [-3.2, 3.2]) { ellipse(c, x, -12.2 + atem, 1, 1); inkFill(c, F.zweit, 0.8); }
  // Linker Arm auf der Hacke
  strich(c, [-11.5, 1.5, -12.5, -25], 1.5, HOLZ);
  c.beginPath(); c.moveTo(-12.8, -25.5); c.lineTo(-18.5, -24); c.lineTo(-18.8, -21.8); c.lineTo(-12.2, -23); c.closePath(); inkFill(c, "#A9B3C1", 1.4);
  strich(c, [-6, -13, -12, -11.5], 2.6, F.fell);
  // Kopf
  const hy = -22.5 + atem;
  for (const x of [-10.6, 10.6]) { ellipse(c, x, hy + 1, 3.8, 3.8); inkFill(c, F.fell, 1.8); ellipse(c, x, hy + 1, 2, 2); c.fillStyle = "#E8A98F"; c.fill(); }
  ellipse(c, 0, hy, 10.6, 9.8); inkFill(c, F.fell, 2);
  c.beginPath(); c.ellipse(-3.2, hy + 1, 4.7, 4.9, 0, 0, Math.PI * 2); c.ellipse(3.8, hy + 1, 4.7, 4.9, 0, 0, Math.PI * 2); c.fillStyle = "#EED3AE"; c.fill();
  ellipse(c, 0.6, hy + 4.8, 5.8, 3.6); c.fill();
  const zu = t % 4.3 < 0.12;
  for (const x of [-3, 3.8]) {
    if (zu || winkt > 0.15) { c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.arc(x, hy + 1.2, 2, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    ellipse(c, x, hy + 0.4, 2.7, 3.1); inkFill(c, "#fff", 0.9); ellipse(c, x + 0.5, hy + 0.8, 1.4, 1.8); c.fillStyle = INK; c.fill();
    c.fillStyle = "#fff"; ellipse(c, x + 0.1, hy, 0.6, 0.6); c.fill();
  }
  c.fillStyle = shade(F.fell, -0.4); ellipse(c, 0.6, hy + 3.2, 1.1, 0.7); c.fill();
  c.beginPath();
  if (winkt > 0.15) { c.arc(0.6, hy + 4.6, 2.4, 0.1, Math.PI - 0.1); c.closePath(); inkFill(c, "#8A2F3A", 1.2); }
  else { c.moveTo(-1.6, hy + 5); c.quadraticCurveTo(0.6, hy + 6.8, 2.8, hy + 5); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke(); }
  // Strohhut
  c.save();
  c.translate(0, hy - 7.6); c.rotate(-0.06 + hut);
  ellipse(c, 0, 0, 15.6, 4.6); inkFill(c, "#F0CC74", 1.9);
  c.strokeStyle = shade("#F0CC74", -0.22); c.lineWidth = 0.9;
  for (const q of [0.55, 0.8]) { ellipse(c, 0, 0.3, 15.6 * q, 4.6 * q); c.stroke(); }
  c.beginPath(); c.moveTo(-8, 0); c.bezierCurveTo(-8, -9.5, 8, -9.5, 8, 0); c.quadraticCurveTo(0, 2.4, -8, 0); c.closePath(); inkFill(c, "#F6DA8E", 1.9);
  c.beginPath(); c.moveTo(-8, -0.2); c.quadraticCurveTo(0, 2.3, 8, -0.2); c.lineTo(7.7, -2.7); c.quadraticCurveTo(0, -0.4, -7.7, -2.7); c.closePath(); inkFill(c, "#E0563C", 1.2);
  c.restore();
  // Rechter Arm: winkt beim Ernten, sonst in die Seite gestemmt
  if (winkt > 0.02) {
    const a = Math.sin(t * 17) * 0.45 * winkt;
    c.save(); c.translate(7.4, -12.5); c.rotate(-0.28 + a);
    strich(c, [0, 0, 11, -5], 2.7, F.fell); ellipse(c, 12, -5.4, 2.3, 2.3); inkFill(c, "#E8C9A0", 1.4);
    c.restore();
  } else strich(c, [6.4, -13.2, 12, -9.5, 7.6, -5.6], 2.6, F.fell);
  c.restore();
}

// ---------- Ecke mit Kiste, Dünger, Kühlkiste ----------

function kiste(c: Ctx, x: number, y: number, k: number): void {
  c.save(); c.translate(x, y); c.scale(k, k);
  drawBanana(c, -2.4, -7.6, 8.5, 0.3, { line: 3.4 }); drawBanana(c, 2.4, -8, 8.5, -0.2, { line: 3.4 });
  rrect(c, -6.4, -6.4, 12.8, 7.4, 0.8); inkFill(c, HOLZ, 1.6);
  c.strokeStyle = shade(HOLZ, -0.3); c.lineWidth = 1; c.beginPath(); c.moveTo(-5.8, -4); c.lineTo(5.8, -4); c.moveTo(-5.8, -1.4); c.lineTo(5.8, -1.4); c.stroke();
  for (const px of [-5, 5]) { rrect(c, px - 1, -6.4, 2, 7.4, 0.4); inkFill(c, HOLZ_HELL, 1); }
  c.restore();
}

function schubkarre(c: Ctx, x: number, y: number): void {
  c.save(); c.translate(x, y);
  strich(c, [6, -5, 12, -7.5], 1.3, HOLZ); strich(c, [3.6, -2, 4.6, 2.6], 1.3, HOLZ);
  drawBanana(c, -1.4, -8.6, 8.6, 0.2, { line: 3.4 }); drawBanana(c, 2.6, -8.2, 8, -0.4, { line: 3.4 });
  c.beginPath(); c.moveTo(-7, -7.6); c.lineTo(7.4, -7.6); c.lineTo(4.4, -1.2); c.lineTo(-3.4, -1.2); c.closePath(); inkFill(c, "#E0563C", 1.7);
  c.strokeStyle = alpha("#FFFFFF", 0.5); c.lineWidth = 1; c.beginPath(); c.moveTo(-5.4, -6.2); c.lineTo(5.6, -6.2); c.stroke();
  ellipse(c, -5, 0.4, 3, 3); inkFill(c, "#4A4E69", 1.5); ellipse(c, -5, 0.4, 1, 1); inkFill(c, "#C9CED6", 0.8);
  c.restore();
}

/** Vorn rechts: Kiste mit der Ernte, ab B1 ein Düngersack, ab B2 die Kühlkiste. Die Bank (A) rückt sie nach vorn. */
function ernteEcke(c: Ctx, a: number, b: number, t: number): void {
  const x = a >= 4 ? 10.5 : a >= 1 ? 9.5 : 16, y = a >= 1 ? 7 : 4;
  if (b >= 1) {
    // Düngersack mit Blatt
    c.save(); c.translate(-9.5, 7.6);
    c.beginPath(); c.moveTo(-3.6, 0.6); c.quadraticCurveTo(-4.8, -4.6, -3, -7.4); c.lineTo(3, -7.4); c.quadraticCurveTo(4.8, -4.6, 3.6, 0.6); c.closePath(); inkFill(c, "#E9DFC7", 1.5);
    strich(c, [-3, -7.2, 3, -7.2], 1, "#C08A4A");
    c.beginPath(); c.moveTo(0, -0.8); c.quadraticCurveTo(-3.4, -3, 0, -5.8); c.quadraticCurveTo(3.4, -3, 0, -0.8); c.closePath(); inkFill(c, "#5FA33A", 0.9);
    c.restore();
  }
  kiste(c, x, y, b >= 3 ? 1.05 : 0.9);
  if (b >= 2) {
    c.save(); c.translate(a >= 1 ? 1.5 : 8, a >= 1 ? 10.4 : 8.6); c.scale(0.95, 0.95);
    rrect(c, -4.4, -5.6, 8.8, 6.2, 1.2); inkFill(c, "#5EB9E8", 1.5);
    rrect(c, -4.9, -7.6, 9.8, 2.8, 1); inkFill(c, "#F4FBFF", 1.3);
    c.strokeStyle = "#fff"; c.lineWidth = 0.9; for (let i = 0; i < 3; i++) { const q = (i * Math.PI) / 3; c.beginPath(); c.moveTo(-Math.cos(q) * 1.9, -2.5 - Math.sin(q) * 1.9); c.lineTo(Math.cos(q) * 1.9, -2.5 + Math.sin(q) * 1.9); c.stroke(); }
    const n = (t * 0.6) % 1; c.fillStyle = `rgba(255,255,255,${0.6 * (1 - n)})`; ellipse(c, 2 + n * 2, -8.5 - n * 4, 1.5 + n, 1 + n); c.fill();
    c.restore();
  }
}

// ---------- Bank (Pfad A) ----------

/** Stufen 1–3: Sparschwein auf dem Pfosten, Kassenbuch am Pult, Tresor. */
function sparecke(c: Ctx, a: number, t: number): void {
  c.save(); c.translate(19.5, 1.5);
  if (a >= 3) {
    rrect(c, -7, -14, 14, 14, 1.6); inkFill(c, "#7C8AA0", 1.9);
    rrect(c, -5.2, -12.2, 10.4, 10.4, 1.2); inkFill(c, "#A9B6C8", 1.3);
    c.save(); c.translate(0, -7); c.rotate(Math.sin(t * 0.7) * 0.8); ellipse(c, 0, 0, 2.7, 2.7); inkFill(c, GOLD, 1.3); for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); strich(c, [-4, 0, 4, 0], 0.7, GOLD); } c.restore();
    for (const y of [-10.4, -3.6]) { rrect(c, -8, y - 1, 2, 2.4, 0.5); inkFill(c, GOLD, 0.9); }
  } else {
    rrect(c, -4.6, -8, 9.2, 8, 0.8); inkFill(c, HOLZ, 1.6);
    c.strokeStyle = shade(HOLZ, -0.3); c.lineWidth = 0.9; c.beginPath(); c.moveTo(-4, -4); c.lineTo(4, -4); c.stroke();
    rrect(c, -5.6, -9.6, 11.2, 2.4, 0.8); inkFill(c, HOLZ_HELL, 1.3);
  }
  const top = a >= 3 ? -14 : -9.6;
  // Sparschwein
  c.save(); c.translate(a >= 2 ? -1.6 : 0, top - 3.6 + Math.max(0, Math.sin(t * 2.4)) * -0.5); c.scale(0.92, 0.92);
  for (const x of [-2.6, 2.4]) { rrect(c, x - 1, 1.6, 2, 2.6, 0.6); inkFill(c, "#F58FB0", 1); }
  ellipse(c, 0, 0, 5.4, 4.2); inkFill(c, "#FF9FBF", 1.5);
  c.beginPath(); c.moveTo(2.6, -3.6); c.lineTo(5, -5.6); c.lineTo(4.8, -2.4); c.closePath(); inkFill(c, "#F58FB0", 1);
  ellipse(c, 5, 0.4, 1.6, 1.9); inkFill(c, "#F58FB0", 1); c.fillStyle = INK; ellipse(c, 3, -1, 0.6, 0.8); c.fill();
  c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-1.8, -3.8); c.lineTo(1.2, -3.8); c.stroke();
  drawBanana(c, -0.2, -6 - Math.abs(Math.sin(t * 1.6)) * 1.4, 5.4, 0.2, { line: 3.6 });
  c.restore();
  if (a >= 2) {
    // Kassenbuch, aufgeschlagen neben dem Sparschwein
    c.save(); c.translate(6, a >= 3 ? -1 : -11.4); c.rotate(-0.14); c.scale(a >= 3 ? 1.2 : 1, a >= 3 ? 1.2 : 1);
    rrect(c, -3.4, -2.8, 6.8, 5, 0.6); inkFill(c, "#2FBF71", 1.2); rrect(c, -2.8, -2.4, 2.7, 4.1, 0.3); c.fillStyle = "#FFFBEF"; c.fill(); rrect(c, 0.2, -2.4, 2.7, 4.1, 0.3); c.fill();
    c.strokeStyle = "#8D99AE"; c.lineWidth = 0.5; for (const y of [-1.3, -0.2, 0.9]) { c.beginPath(); c.moveTo(-2.4, y); c.lineTo(-0.5, y); c.moveTo(0.6, y); c.lineTo(2.5, y); c.stroke(); }
    c.restore();
  }
  c.restore();
}

/** Stufe 4: steinernes Bankhaus. Stufe 5: Dschungel-Bank mit goldenem Dach, Ranken, Fahne und Bananen-Wappen. */
function bank(c: Ctx, a: number, t: number): void {
  const gross = a >= 5, w = gross ? 25 : 20, h = gross ? 21 : 16;
  c.save(); c.translate(17.5, -0.5);
  // Treppe und Mauer
  rrect(c, -w / 2 - 1.5, -2.6, w + 3, 3.4, 0.8); inkFill(c, shade(STEIN, -0.12), 1.5);
  rrect(c, -w / 2, -h, w, h - 2, 0.8); inkFill(c, STEIN, 1.9);
  gloss(c, -w / 2 + 1.2, -h + 1.2, w - 2.4, 1.8, 0.35);
  // Tür und Säulen
  c.beginPath(); c.moveTo(-3, -2.6); c.lineTo(-3, -8.6); c.arc(0, -8.6, 3, Math.PI, 0); c.lineTo(3, -2.6); c.closePath(); inkFill(c, gross ? "#8A5A2B" : "#6B4B8A", 1.4);
  ellipse(c, 1.6, -5.4, 0.6, 0.6); c.fillStyle = GOLD; c.fill();
  const sx = gross ? [-9.6, -5.8, 5.8, 9.6] : [-7.2, 7.2];
  for (const x of sx) {
    rrect(c, x - 1.3, -h + 2.4, 2.6, h - 5, 0.8); inkFill(c, "#F2EBDD", 1.2);
    rrect(c, x - 2, -h + 1.2, 4, 1.9, 0.5); inkFill(c, gross ? GOLD : "#F2EBDD", 1);
  }
  // Giebel
  const dach = gross ? GOLD : "#D2624A";
  c.beginPath(); c.moveTo(-w / 2 - 2.6, -h); c.lineTo(0, -h - (gross ? 11 : 8)); c.lineTo(w / 2 + 2.6, -h); c.closePath(); inkFill(c, dach, 1.9);
  c.strokeStyle = alpha("#FFFFFF", 0.45); c.lineWidth = 1.1; c.beginPath(); c.moveTo(-w / 2 + 0.6, -h - 1.3); c.lineTo(-1, -h - (gross ? 9.4 : 6.6)); c.stroke();
  ellipse(c, 0, -h - (gross ? 4 : 2.9), gross ? 3.9 : 2.9, gross ? 3.9 : 2.9); inkFill(c, "#FFF6E5", 1.2);
  drawBanana(c, 0, -h - (gross ? 4 : 2.9), gross ? 6 : 4.6, 0, { line: 3.4 });
  if (gross) {
    // Ranken an den Ecken und Fahne
    c.strokeStyle = "#4C9A2A"; c.lineWidth = 1.7;
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 13, -h); c.quadraticCurveTo(s * 14.5, -h * 0.6, s * 12.4, -3); c.stroke();
      for (const q of [0.25, 0.5, 0.75]) { ellipse(c, s * (13.6 - q), -h * q - 1, 1.9, 1.2); inkFill(c, "#6FBF3F", 0.9); }
    }
    strich(c, [0, -h - 10.6, 0, -h - 19], 1, "#8A5A2B");
    const f = Math.sin(t * 4) * 1.1;
    c.beginPath(); c.moveTo(0.4, -h - 19); c.quadraticCurveTo(4, -h - 20.4 + f, 8.4, -h - 17.6 + f * 0.6); c.quadraticCurveTo(4, -h - 15.6 + f, 0.4, -h - 14.2); c.closePath(); inkFill(c, PATH_COLOR.A, 1.3);
    funkel(c, 8, -h - 6, 2.6, t); funkel(c, -9, -h - 3, 2.2, t + 1.5);
  }
  c.restore();
}

// ---------- Markt (Pfad C) ----------

/** Marktstand mit Markise; Preisschild (2), größerer Stand (4), Börsentafel (5). Kundschaft (3) und Karren (4) stehen vor dem Zaun. */
function stand(c: Ctx, n: number, t: number, F: Farben): void {
  const w = n >= 4 ? 21 : 18;
  c.save(); c.translate(-19, 2.5);
  if (n >= 5) {
    // Börsentafel mit steigender Kurve
    strich(c, [-6.6, -20, -6.6, -34], 1.4, HOLZ); strich(c, [6.6, -20, 6.6, -34], 1.4, HOLZ);
    rrect(c, -10.5, -39, 21, 14.6, 1.6); inkFill(c, "#27413A", 1.9);
    c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = 0.6; for (const y of [-35.4, -32, -28.6]) { c.beginPath(); c.moveTo(-9, y); c.lineTo(9, y); c.stroke(); }
    c.strokeStyle = "#FFD60A"; c.lineWidth = 1.7; c.beginPath();
    for (let i = 0; i <= 6; i++) { const x = -8.6 + i * 2.6, y = -27 - i * 1.25 - Math.sin(t * 1.5 + i * 1.7) * 0.9; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
    c.beginPath(); c.moveTo(5.6, -36.6); c.lineTo(9.2, -36.6); c.lineTo(9.2, -33); c.strokeStyle = "#8BE36B"; c.lineWidth = 1.5; c.stroke();
  }
  // Pfosten, Rückwand, Auslage
  for (const x of [-w / 2 + 1, w / 2 - 1]) strich(c, [x, 0, x, -19], 1.6, HOLZ);
  rrect(c, -w / 2 + 1, -14, w - 2, 8, 0.6); c.fillStyle = "rgba(43,45,66,0.35)"; c.fill();
  drawBanana(c, -5, -9.6, 7.6, 0.3, { line: 3.4 }); drawBanana(c, -0.4, -10, 7.6, -0.1, { line: 3.4 }); drawBanana(c, 4.4, -9.6, 7.6, 0.25, { line: 3.4 });
  rrect(c, -w / 2 - 0.6, -7.4, w + 1.2, 7.6, 0.8); inkFill(c, HOLZ, 1.7);
  rrect(c, -w / 2 - 1.4, -8.6, w + 2.8, 2.4, 0.8); inkFill(c, HOLZ_HELL, 1.3);
  c.strokeStyle = shade(HOLZ, -0.3); c.lineWidth = 0.9; for (const x of [-w / 4, 0, w / 4]) { c.beginPath(); c.moveTo(x, -5.6); c.lineTo(x, -0.6); c.stroke(); }
  // Markise mit Bogenkante
  const st = 6, bw = (w + 5) / st, x0 = -(w + 5) / 2;
  for (let i = 0; i < st; i++) {
    const x = x0 + i * bw, tx = -(w - 1) / 2 + (i * (w - 1)) / st, tw = (w - 1) / st;
    c.beginPath(); c.moveTo(tx, -23.4); c.lineTo(tx + tw, -23.4); c.lineTo(x + bw, -16.4); c.arc(x + bw / 2, -16.4, bw / 2, 0, Math.PI); c.closePath();
    inkFill(c, i % 2 ? "#FFF6E5" : n >= 4 ? "#E0563C" : F.leit, 1.3);
  }
  if (n >= 2) {
    // Preisschild am Pfosten
    c.save(); c.translate(-w / 2 - 1.4, -12.6); c.rotate(Math.sin(t * 1.9) * 0.12); c.scale(1.25, 1.25);
    c.beginPath(); c.moveTo(0, -3.4); c.lineTo(3.6, -0.8); c.lineTo(3.6, 5); c.lineTo(-3.6, 5); c.lineTo(-3.6, -0.8); c.closePath(); inkFill(c, "#FFC93C", 1.3);
    drawBanana(c, 0, 2, 5, 0, { line: 4 }); c.restore();
  }
  c.restore();
}

/** Kundschaft: kleiner Affe von hinten, unterwegs zum Stand. */
function kunde(c: Ctx, x: number, y: number, fell: string, mantel: string, t: number): void {
  const h = Math.abs(Math.sin(t * 2.3)) * 0.8;
  c.save(); c.translate(x, y - h);
  ellipse(c, 0, -2.6, 3.4, 3.8); inkFill(c, mantel, 1.3);
  for (const s of [-3.7, 3.7]) { ellipse(c, s, -8.4, 1.5, 1.5); inkFill(c, fell, 1); }
  ellipse(c, 0, -8.8, 3.8, 3.5); inkFill(c, fell, 1.3);
  c.restore();
}

/** Großhandel: Handkarren voller Bananen vor dem Stand. */
function karren(c: Ctx, x: number, y: number): void {
  c.save(); c.translate(x, y);
  for (const [bx, by, r] of [[-3, -8.4, 0.3], [1.6, -9.4, -0.2], [5, -8.2, 0.4], [1, -7, 0]] as const) drawBanana(c, bx, by, 7.4, r, { line: 3.4 });
  rrect(c, -6.4, -6.6, 14, 5, 0.8); inkFill(c, "#3D7BB8", 1.6);
  c.strokeStyle = alpha("#FFFFFF", 0.45); c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -5.2); c.lineTo(6.4, -5.2); c.stroke();
  strich(c, [7.6, -4.6, 12.4, -7.4], 1.2, HOLZ);
  ellipse(c, 0.6, -0.4, 3.3, 3.3); inkFill(c, "#6B4320", 1.4); ellipse(c, 0.6, -0.4, 1.1, 1.1); inkFill(c, GOLD, 0.8);
  c.restore();
}
