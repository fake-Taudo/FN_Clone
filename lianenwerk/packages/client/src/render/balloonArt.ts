// Ballons von Grauwerk (Teil 2 Kapitel 5): birnenförmig, matt, ein kleiner Glanzfleck, Sensorauge mit Lid,
// Grauwerk-Etikett am Knoten, Frachtkörbchen, Ballastleine (nur Boden-Ballons). Alles prozedural, keine Bilddateien.
// Ursprung = Bodenpunkt auf dem Weg; der Ballon schwebt darüber (Boden etwa 0,4 Zellen, Flieger etwa 0,7 Zellen).
// Gezeichnet wird einmal je Sprite (Typ, Blickrichtung, Schadensstufe, Modifikatoren); Schweben und Pendeln macht der
// Renderer per Transformation.
import { INK, alpha, ellipse, mix, polygon, rrect, shade, type Ctx } from "./art";
import {
  anchor, chain, formBehind, formFront, formInside, gondola, immunBadges, materialInside, materialLook, materialOutside, nozzle, spring, toolBag,
  type BodyG,
} from "./balloonSpecial";

export interface EnemyLook {
  id: string;
  form: string;
  color: string;
  /** Kollisionsradius × Darstellungsfaktor, in Welt-Pixeln. */
  size: number;
  flying: boolean;
  kind: "rostling" | "waechter" | "boss";
  muster?: string;
  material?: string;
  /** Faktor für die gezeichnete Größe (Teil 2 Tabelle 4.1). */
  groesse?: number;
  /** Länge in Zellen (Zeppeline, Luftschiffe). */
  laenge?: number;
  /** Schicht-HP der äußeren Schicht (bestimmt die sichtbare Dicke, 5.2 Punkt 3). */
  hp?: number;
  /** Immunitäten (Abzeichen mit dem UI-Icon, 4.2). */
  immun?: readonly string[];
  /** Farbe des ersten Kindes (Traubenballon zeigt seine Kinder). */
  kidColor?: string;
}

/** Modifikatoren am Sprite (4.6). */
export const MOD = { elite: 1, regen: 2, damped: 4, camo: 8 } as const;

export interface DrawOpts {
  /** 0–3: Propeller, Blinklicht, Funken. */
  frame?: number;
  /** Lid geschlossen. */
  blink?: boolean;
  /** 0 heil, 1 Risse (≤ 66 %), 2 starke Risse mit Funken (≤ 33 %). */
  dmg?: number;
  /** Bitmaske aus MOD. */
  mods?: number;
  /** Frachtkörbchen und feine Details (nur bei ausreichender Bildschirmgröße). */
  detail?: boolean;
  /** Blickrichtung: 1 rechts, −1 links (das Etikett bleibt lesbar, deshalb kein Spiegeln). */
  face?: number;
  /** Farbenblind-Modus: Muster dicker und kontrastreicher (5.3). */
  cb?: boolean;
  /** Boss-Phase 0–3. */
  phase?: number;
  /** Symbol (HUD, Werkbuch): ohne Ballast und Körbchen, damit der Körper das Bild füllt. */
  icon?: boolean;
}

/** Maße eines Ballons in Welt-Pixeln (Ursprung Bodenpunkt). */
export function balloonGeom(L: EnemyLook): { s: number; rx: number; ry: number; knot: number; cy: number } {
  const s = L.size, g = L.groesse ?? 1;
  const tall = L.form === "hoehen" ? 1.12 : 1;
  const rx = 0.74 * s * g * (L.form === "hoehen" ? 0.82 : 1), ry = 0.88 * s * g * tall;
  // Schwergewichte hängen tief (4.5)
  const knot = L.flying ? -1.75 * s : L.form === "panzer" || L.form === "titan" ? -0.74 * s : -0.92 * s;
  return { s, rx, ry, knot, cy: knot - ry };
}

/** Senkrechter Abstand der Körpermitte über dem Bodenpunkt (für Info-Blase, Treffer, Effekte). */
export function bodyLift(L: EnemyLook): number {
  if (L.kind !== "rostling") return L.flying ? 15 + L.size * 0.4 : L.size * 0.4;
  return -balloonGeom(L).cy;
}

/** Rahmen eines Symbols: Körper, Knoten und Etikett, ohne Leine und Ballast (Ursprung wie beim Sprite). */
export function balloonIconBox(L: EnemyLook): { w: number; h: number; ox: number; oy: number } {
  const b = balloonBox(L), { s, knot } = balloonGeom(L);
  // die Gondel gehört zum Bild des Gondelballons
  const h = Math.ceil(b.oy + knot + s * (L.form === "gondel" ? 0.74 : 0.42));
  return { w: b.w, h, ox: b.ox, oy: b.oy };
}

/** Breitenfaktor je Form (Anbauten ragen seitlich heraus). */
const WIDE: Record<string, number> = { schirm: 1.7, gondel: 1.9, traube: 1.75, titan: 1.7, zwilling: 1.7, hoehen: 1.9, flick: 1.7, koeder: 1.4, nebel: 1.95, panzer: 1.4 };

/** Sprite-Rahmen (Breite, Höhe, Ursprung) groß genug für Körper, Anbauten und Ballast. */
export function balloonBox(L: EnemyLook): { w: number; h: number; ox: number; oy: number } {
  const { s, rx, ry, knot } = balloonGeom(L);
  const wide = WIDE[L.form] ?? 1.25;
  const w = Math.ceil(2 * rx * wide + s * 1.4);
  const top = -knot + 2 * ry + s * (L.form === "schirm" ? 1.0 : L.form === "kommando" ? 1.15 : 0.55);
  const h = Math.ceil(top + s * 0.5);
  return { w, h, ox: w / 2, oy: Math.ceil(top) };
}

const lwOf = (s: number): number => Math.max(1.8, Math.min(4, s * 0.12));

/** Birnenform: oben breit, unten zum Knoten hin schmal. */
export function pear(c: Ctx, x: number, cy: number, rx: number, ry: number): void {
  const top = cy - ry, bot = cy + ry;
  c.beginPath();
  c.moveTo(x, top);
  c.bezierCurveTo(x + rx * 0.62, top, x + rx, cy - ry * 0.6, x + rx, cy - ry * 0.1);
  c.bezierCurveTo(x + rx, cy + ry * 0.42, x + rx * 0.45, bot - ry * 0.12, x, bot);
  c.bezierCurveTo(x - rx * 0.45, bot - ry * 0.12, x - rx, cy + ry * 0.42, x - rx, cy - ry * 0.1);
  c.bezierCurveTo(x - rx, cy - ry * 0.6, x - rx * 0.62, top, x, top);
  c.closePath();
}

/** Matte Seidenfläche: weicher Verlauf von oben links, keine Rundum-Spiegelung. */
function silk(c: Ctx, x: number, cy: number, rx: number, ry: number, col: string): CanvasGradient {
  const g = c.createRadialGradient(x - rx * 0.38, cy - ry * 0.45, rx * 0.08, x, cy, ry * 1.2);
  g.addColorStop(0, shade(col, 0.26));
  g.addColorStop(0.5, col);
  g.addColorStop(1, shade(col, -0.3));
  return g;
}

function stroke(c: Ctx, col: string, w: number): void {
  c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke();
}

/** Ein ganzer Ballonkörper (ohne Leine): Fläche, Muster, Dicke, Schäden, Modifikatoren, Kontur, Glanzfleck. */
function body(c: Ctx, L: EnemyLook, x: number, cy: number, rx: number, ry: number, col: string, o: DrawOpts, lw: number, decorate?: () => void): void {
  const mods = o.mods ?? 0;
  const look = materialLook(L.material);
  const g: BodyG = { x, cy, rx, ry, s: L.size, F: o.face ?? 1, lw, col, frame: o.frame ?? 0 };
  pear(c, x, cy, rx, ry);
  c.fillStyle = silk(c, x, cy, rx, ry, col);
  if (look.fillA < 1) c.globalAlpha = look.fillA;
  c.fill();
  c.globalAlpha = 1;
  c.save();
  pear(c, x, cy, rx, ry);
  c.clip();
  if (L.muster) pattern(c, L.muster, x, cy, rx, ry, col, L.size, !!o.cb, o.face ?? 1);
  if (L.material) materialInside(c, L.material, g);
  formInside(c, L.form, g);
  decorate?.();
  thickness(c, L.hp ?? 1, x, cy, rx, ry, col, L.size, L.form === "titan" ? "#FFC93C" : "#DDE3EE");
  if (mods & MOD.camo) {
    c.strokeStyle = "rgba(220,235,255,0.35)"; c.lineWidth = L.size * 0.18;
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x + k * rx * 0.55 - rx, cy + ry); c.lineTo(x + k * rx * 0.55 + rx, cy - ry); c.stroke(); }
  }
  if (o.dmg) cracks(c, o.dmg, x, cy, rx, ry, L.size);
  c.restore();
  pear(c, x, cy, rx, ry);
  const olw = lw * look.lwK;
  // Elite und Kommandoballon (Elite-Look, 4.4): goldene Kontur
  if (mods & MOD.elite || L.form === "kommando") { stroke(c, "#FFC93C", olw + 3.2); pear(c, x, cy, rx, ry); stroke(c, INK, olw * 0.75); }
  else stroke(c, INK, olw);
  if (L.material) materialOutside(c, L.material, g);
  // ein kleiner weicher Glanzfleck (kein Rundumglanz); matte Materialien ohne
  if (look.gloss) {
    c.save();
    c.translate(x - rx * 0.42, cy - ry * 0.5);
    c.rotate(-0.6);
    c.fillStyle = "rgba(255,255,255,0.55)";
    ellipse(c, 0, 0, rx * 0.17, ry * 0.09);
    c.fill();
    c.restore();
  }
  if (mods & MOD.regen) patches(c, x, cy, rx, ry, L.size, o.frame ?? 0);
}

/** Zweiter Hinweis neben der Farbe: Muster je Güteklasse (Tabelle 4.1). */
function pattern(c: Ctx, m: string, x: number, cy: number, rx: number, ry: number, col: string, s: number, cb: boolean, F: number): void {
  const light = cb ? "#FFFFFF" : mix(col, "#FFFFFF", 0.6);
  const dark = cb ? INK : shade(col, -0.42);
  const w = s * (cb ? 0.16 : 0.11);
  switch (m) {
    case "band": {
      const y0 = cy - ry * 0.2, h = ry * 0.3;
      c.fillStyle = light; c.fillRect(x - rx, y0, rx * 2, h);
      c.strokeStyle = cb ? INK : shade(col, -0.35); c.lineWidth = cb ? 2 : 1.2;
      c.beginPath(); c.moveTo(x - rx, y0); c.lineTo(x + rx, y0); c.moveTo(x - rx, y0 + h); c.lineTo(x + rx, y0 + h); c.stroke();
      break;
    }
    case "punkte": {
      const pts = [[-0.45, -0.5], [0.15, -0.62], [-0.62, 0.02], [0.05, -0.08], [0.6, -0.25], [-0.25, 0.45], [0.42, 0.35]];
      for (const [px, py] of pts) {
        ellipse(c, x + px * rx * F, cy + py * ry, s * 0.11, s * 0.11);
        c.fillStyle = light; c.fill();
        if (cb) { c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke(); }
      }
      break;
    }
    case "streifen": {
      for (const k of [-0.55, 0, 0.55]) {
        c.beginPath(); c.moveTo(x, cy - ry); c.quadraticCurveTo(x + k * rx * 1.7, cy, x, cy + ry);
        stroke(c, dark, w);
      }
      break;
    }
    case "zickzack": {
      const y = cy - ry * 0.05, a = s * 0.15, step = s * 0.24;
      c.beginPath();
      for (let i = 0, px = x - rx; px <= x + rx + step; i++, px += step) { if (i === 0) c.moveTo(px, y + a); else c.lineTo(px, y + (i % 2 ? -a : a)); }
      stroke(c, dark, w * 1.1);
      break;
    }
    case "wellen": {
      for (const yy of [cy - ry * 0.38, cy + ry * 0.18]) {
        c.beginPath();
        for (let px = x - rx; px <= x + rx; px += 2) { const py = yy + Math.sin((px - x) / (s * 0.18)) * s * 0.08; if (px === x - rx) c.moveTo(px, py); else c.lineTo(px, py); }
        stroke(c, light, w);
      }
      break;
    }
    case "sterne": {
      for (const [px, py, r] of [[-0.4, -0.45, 0.17], [0.35, -0.55, 0.13], [0.05, 0.1, 0.15], [-0.5, 0.25, 0.11], [0.55, 0.15, 0.11]]) {
        star(c, x + px * rx * F, cy + py * ry, s * r);
        c.fillStyle = cb ? "#FFFFFF" : "#FFE9A8"; c.fill();
        c.lineWidth = cb ? 1.4 : 0.9; c.strokeStyle = INK; c.stroke();
      }
      break;
    }
    case "blitze": {
      for (const [px, py, k] of [[-0.35, -0.35, 1], [0.35, 0.05, 0.8]]) {
        const bx = x + px * rx * F, by = cy + py * ry, z = s * 0.3 * k;
        polygon(c, [bx - z * 0.1, by - z, bx + z * 0.45, by - z, bx + z * 0.1, by - z * 0.1, bx + z * 0.5, by - z * 0.1, bx - z * 0.25, by + z, bx, by + z * 0.15, bx - z * 0.4, by + z * 0.15]);
        c.fillStyle = cb ? "#FFFFFF" : "#FFE066"; c.fill();
        c.lineWidth = cb ? 1.6 : 1; c.strokeStyle = INK; c.stroke();
      }
      break;
    }
  }
}

/** Sichtbare Dicke der Schicht (5.2 Punkt 3): Naht, doppelte Kontur, Nieten, Panzerplatten. */
function thickness(c: Ctx, hp: number, x: number, cy: number, rx: number, ry: number, col: string, s: number, rivet = "#DDE3EE"): void {
  if (hp <= 1) return;
  const dark = shade(col, -0.45);
  // doppelte Kontur innen
  pear(c, x, cy, rx - s * 0.13, ry - s * 0.13);
  c.strokeStyle = alpha(dark, 0.55); c.lineWidth = 1.3; c.stroke();
  // Naht mit Stichen
  c.setLineDash([s * 0.09, s * 0.07]);
  c.beginPath(); c.moveTo(x - rx * 0.2, cy - ry); c.quadraticCurveTo(x - rx * 0.62, cy, x - rx * 0.18, cy + ry);
  c.strokeStyle = alpha(dark, 0.75); c.lineWidth = 1.2; c.stroke();
  c.setLineDash([]);
  if (hp < 4) return;
  // Plattenstreifen mit Nieten
  const y0 = cy + ry * 0.12, h = ry * 0.24;
  c.fillStyle = alpha(shade(col, -0.25), 0.85); c.fillRect(x - rx, y0, rx * 2, h);
  c.strokeStyle = alpha(INK, 0.6); c.lineWidth = 1.1; c.strokeRect(x - rx - 2, y0, rx * 2 + 4, h);
  for (let i = -3; i <= 3; i++) {
    ellipse(c, x + i * rx * 0.28, y0 + h / 2, s * 0.045, s * 0.045);
    c.fillStyle = rivet; c.fill(); c.lineWidth = 0.7; c.strokeStyle = INK; c.stroke();
  }
  if (hp < 14) return;
  // Panzerplatten (überlappend)
  for (let r = 0; r < 2; r++) for (let i = -2; i <= 2; i++) {
    const px = x + i * rx * 0.42 + (r ? rx * 0.21 : 0), py = cy - ry * (0.55 - r * 0.32);
    rrect(c, px - s * 0.2, py - s * 0.13, s * 0.4, s * 0.26, s * 0.06);
    c.fillStyle = alpha(mix(col, "#AEB6C2", 0.5), 0.9); c.fill(); c.lineWidth = 1.1; c.strokeStyle = alpha(INK, 0.7); c.stroke();
  }
}

/** Schadensstufen: Risse, bei Stufe 2 mehr Risse und ein angeklebter Flicken. */
function cracks(c: Ctx, stage: number, x: number, cy: number, rx: number, ry: number, s: number): void {
  const lines = stage >= 2
    ? [[-0.5, -0.4, 4], [0.45, -0.1, 3], [-0.1, 0.35, 4], [0.2, -0.6, 3], [-0.55, 0.2, 3]]
    : [[-0.45, -0.35, 3], [0.4, 0.05, 3]];
  c.strokeStyle = INK; c.lineWidth = Math.max(1, s * 0.06);
  for (const [px, py, n] of lines) {
    let cx = x + px * rx, yy = cy + py * ry;
    c.beginPath(); c.moveTo(cx, yy);
    for (let i = 0; i < n; i++) { cx += s * (0.1 + (i % 2) * 0.05) * (px < 0 ? 1 : -1); yy += s * (i % 2 ? -0.08 : 0.1); c.lineTo(cx, yy); }
    c.stroke();
  }
  if (stage >= 2) {
    // Flicken über einem Loch
    c.save(); c.translate(x + rx * 0.3, cy + ry * 0.45); c.rotate(0.3);
    rrect(c, -s * 0.17, -s * 0.1, s * 0.34, s * 0.2, s * 0.04);
    c.fillStyle = "#F2E3C6"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.moveTo(-s * 0.12, 0); c.lineTo(s * 0.12, 0); c.setLineDash([2, 2]); c.stroke(); c.setLineDash([]);
    c.restore();
  }
}

/** Selbstflickend (4.6): kleine grüne Flicken, die im Takt aufblitzen. */
function patches(c: Ctx, x: number, cy: number, rx: number, ry: number, s: number, frame: number): void {
  const on = frame % 2 === 0;
  for (const [px, py, r] of [[-0.48, -0.15, 0.3], [0.4, 0.3, -0.4]]) {
    c.save(); c.translate(x + px * rx, cy + py * ry); c.rotate(r);
    rrect(c, -s * 0.16, -s * 0.07, s * 0.32, s * 0.14, s * 0.05);
    c.fillStyle = on ? "#7CF2A0" : "#2FBF71"; c.fill(); c.lineWidth = 1.1; c.strokeStyle = INK; c.stroke();
    c.fillStyle = "#FFFFFF"; c.fillRect(-s * 0.02, -s * 0.06, s * 0.04, s * 0.12); c.fillRect(-s * 0.06, -s * 0.02, s * 0.12, s * 0.04);
    c.restore();
  }
}

/** Gepolstert (4.6): Schaumring um die Taille des Ballons (vordere Hälfte, nach dem Körper gezeichnet). */
function foamRing(c: Ctx, x: number, cy: number, rx: number, ry: number, s: number): void {
  const y = cy + ry * 0.18;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (i / 8);
    const px = x + Math.cos(a) * rx * 1.08, py = y + Math.sin(a) * ry * 0.28;
    ellipse(c, px, py, s * 0.16, s * 0.13);
    c.fillStyle = i % 2 ? "#FFF3C4" : "#FFE9A0"; c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
  }
}

function star(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}

/** Sensorauge (5.1): runde Linse mit Lid, blickt in Laufrichtung; tollpatschig, nicht bedrohlich. */
export function sensorEye(c: Ctx, x: number, y: number, r: number, col: string, F: number, blink: boolean): void {
  ellipse(c, x, y, r * 1.18, r * 1.18);
  c.fillStyle = "#4A5068"; c.fill(); c.lineWidth = Math.max(1.2, r * 0.22); c.strokeStyle = INK; c.stroke();
  ellipse(c, x, y, r, r);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#D7F1EE");
  c.fillStyle = g; c.fill();
  if (blink) {
    ellipse(c, x, y, r, r);
    c.fillStyle = shade(col, -0.12); c.fill();
    c.beginPath(); c.moveTo(x - r * 0.75, y + r * 0.1); c.quadraticCurveTo(x, y + r * 0.45, x + r * 0.75, y + r * 0.1);
    stroke(c, INK, Math.max(1, r * 0.2));
    return;
  }
  const ix = x + F * r * 0.3;
  ellipse(c, ix, y + r * 0.08, r * 0.55, r * 0.55);
  c.fillStyle = "#2EC4B6"; c.fill();
  ellipse(c, ix + F * r * 0.08, y + r * 0.1, r * 0.27, r * 0.27);
  c.fillStyle = "#16213A"; c.fill();
  ellipse(c, ix - r * 0.12, y - r * 0.12, r * 0.14, r * 0.14);
  c.fillStyle = "#FFFFFF"; c.fill();
  // Lid: deckt das obere Drittel, gibt den verschlafen-freundlichen Blick
  c.save();
  ellipse(c, x, y, r, r); c.clip();
  c.beginPath(); c.moveTo(x - r * 1.1, y - r * 1.1); c.lineTo(x + r * 1.1, y - r * 1.1); c.lineTo(x + r * 1.1, y - r * 0.32);
  c.quadraticCurveTo(x, y - r * 0.05, x - r * 1.1, y - r * 0.32); c.closePath();
  c.fillStyle = shade(col, -0.12); c.fill();
  c.restore();
  c.beginPath(); c.moveTo(x - r * 0.98, y - r * 0.3); c.quadraticCurveTo(x, y - r * 0.05, x + r * 0.98, y - r * 0.3);
  stroke(c, INK, Math.max(1, r * 0.18));
}

/** Grauwerk-Etikett: graues Schildchen mit „G“ im Zahnrad (bei Elite zusätzlich ein Stern). */
export function grauwerkTag(c: Ctx, x: number, y: number, s: number, elite: boolean): void {
  const w = s * 0.38, h = s * 0.3;
  rrect(c, x - w / 2, y, w, h, s * 0.06);
  c.fillStyle = "#AEB6C4"; c.fill(); c.lineWidth = Math.max(0.9, s * 0.05); c.strokeStyle = INK; c.stroke();
  const gx = x - (elite ? w * 0.18 : 0), gy = y + h / 2, gr = h * 0.34;
  // Zahnrad
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, rr = i % 2 ? gr : gr * 1.28;
    if (i === 0) c.moveTo(gx + Math.cos(a) * rr, gy + Math.sin(a) * rr); else c.lineTo(gx + Math.cos(a) * rr, gy + Math.sin(a) * rr);
  }
  c.closePath(); c.fillStyle = "#5C6378"; c.fill();
  // „G“ als Strich (Bogen mit Querbalken)
  c.beginPath(); c.arc(gx, gy, gr * 0.55, -0.4, Math.PI * 1.75); c.moveTo(gx + gr * 0.55 * Math.cos(-0.4), gy + gr * 0.55 * Math.sin(-0.4) + gr * 0.4);
  c.lineTo(gx + gr * 0.1, gy + gr * 0.08);
  c.strokeStyle = "#E9ECEF"; c.lineWidth = Math.max(0.6, gr * 0.28); c.lineCap = "round"; c.stroke();
  if (elite) {
    star(c, x + w * 0.24, gy, h * 0.36);
    c.fillStyle = "#FFC93C"; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke();
  }
}

/** Frachtkörbchen mit Banane (nur bei ausreichender Größe). */
function basket(c: Ctx, x: number, top: number, s: number, knotY: number): number {
  const w = s * 0.42, h = s * 0.22;
  c.strokeStyle = INK; c.lineWidth = Math.max(0.8, s * 0.04);
  c.beginPath(); c.moveTo(x, knotY); c.lineTo(x - w * 0.42, top); c.moveTo(x, knotY); c.lineTo(x + w * 0.42, top); c.stroke();
  // Banane schaut heraus
  c.beginPath(); c.moveTo(x - w * 0.3, top + h * 0.2); c.quadraticCurveTo(x - w * 0.05, top - h * 1.1, x + w * 0.32, top - h * 0.5);
  c.quadraticCurveTo(x, top - h * 0.35, x - w * 0.12, top + h * 0.2); c.closePath();
  c.fillStyle = "#FFD60A"; c.fill(); c.lineWidth = Math.max(0.8, s * 0.045); c.stroke();
  polygon(c, [x - w / 2, top, x + w / 2, top, x + w * 0.38, top + h, x - w * 0.38, top + h]);
  c.fillStyle = "#C9A66B"; c.fill(); c.stroke();
  c.strokeStyle = alpha(INK, 0.5); c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(x - w * 0.44, top + h * 0.5); c.lineTo(x + w * 0.44, top + h * 0.5); c.stroke();
  return top + h;
}

/** Ballastleine mit Sandsack, schleift knapp über dem Weg (5.4). */
function ballast(c: Ctx, fromX: number, fromY: number, s: number, F: number, heavy: boolean, form = ""): void {
  if (heavy) {
    // Ankerkette mit Anker (Titanballon: zwei, mit goldenen Ankern)
    const two = form === "titan";
    for (const k of two ? [-0.55, 0.55] : [0]) {
      const ax = fromX - F * s * 0.32 + k * s * 0.5, ay = -s * 0.1;
      chain(c, fromX + k * s * 0.12, fromY, ax, ay - s * 0.15, s);
      anchor(c, ax, ay, s, two);
    }
    return;
  }
  const bx = fromX - F * s * 0.32, by = -s * 0.14;
  if (form === "sprung") {
    // Federbein in der Leine
    const mx = (fromX + bx) / 2, my = (fromY + by) / 2;
    c.beginPath(); c.moveTo(fromX, fromY); c.lineTo(fromX - F * s * 0.06, fromY + (my - fromY) * 0.35);
    stroke(c, "#8A6A44", Math.max(1, s * 0.06));
    spring(c, fromX - F * s * 0.06, fromY + (my - fromY) * 0.35, mx, my + (by - my) * 0.6, s);
    c.beginPath(); c.moveTo(mx, my + (by - my) * 0.6); c.lineTo(bx, by - s * 0.08);
    stroke(c, "#8A6A44", Math.max(1, s * 0.06));
  } else {
    c.beginPath(); c.moveTo(fromX, fromY); c.quadraticCurveTo(fromX - F * s * 0.05, (fromY + by) / 2, bx, by - s * 0.08);
    c.strokeStyle = "#8A6A44"; c.lineWidth = Math.max(1, s * 0.06); c.stroke();
  }
  rrect(c, bx - s * 0.15, by - s * 0.09, s * 0.3, s * 0.21, s * 0.08);
  c.fillStyle = "#B08968"; c.fill(); c.lineWidth = Math.max(0.9, s * 0.05); c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.moveTo(bx - s * 0.06, by - s * 0.09); c.lineTo(bx + s * 0.06, by - s * 0.09); stroke(c, INK, Math.max(0.9, s * 0.05));
}

/** Knoten und hängendes Zubehör (Etikett, Körbchen, Ballast). */
function rigging(c: Ctx, L: EnemyLook, x: number, bot: number, s: number, o: DrawOpts, lw: number, col: string): void {
  const F = o.face ?? 1;
  polygon(c, [x - s * 0.1, bot + s * 0.15, x + s * 0.1, bot + s * 0.15, x, bot - s * 0.03]);
  c.fillStyle = shade(col, -0.2); c.fill(); c.lineWidth = Math.max(1, lw * 0.6); c.strokeStyle = INK; c.stroke();
  let hang = bot + s * 0.15;
  const g: BodyG = { x, cy: bot - balloonGeom(L).ry, rx: balloonGeom(L).rx, ry: balloonGeom(L).ry, s, F, lw, col, frame: o.frame ?? 0 };
  // Anhänger: Gondel (Gondelballon), Werkzeugtasche (Flickballon), Düse (Sprungballon), sonst Frachtkörbchen
  if (L.form === "gondel") hang = gondola(c, g, bot);
  else if (L.form === "flick") { if (!o.icon) hang = toolBag(c, g, bot); }
  else if (L.form === "sprung") hang = nozzle(c, g, bot);
  else if (o.detail !== false && !o.icon) hang = basket(c, x, bot + s * 0.32, s, bot + s * 0.14);
  if (!L.flying && !o.icon) ballast(c, x, hang, s, F, L.form === "panzer" || L.form === "titan", L.form);
  // Etikett an kurzem Faden, hinter dem Ballon (gegen die Laufrichtung)
  const tx = x - F * s * 0.34, ty = bot + s * 0.12;
  c.beginPath(); c.moveTo(x, bot + s * 0.08); c.lineTo(tx, ty + s * 0.02); stroke(c, INK, Math.max(0.7, s * 0.035));
  grauwerkTag(c, tx, ty, s, ((o.mods ?? 0) & MOD.elite) !== 0);
}

/**
 * Zeichnet einen Ballon (Basiskette und alle, deren Form noch keine eigene Zeichnung hat).
 * Spezial-Formen hängen ihre Anbauten über `extras` an.
 */
export function drawBalloon(c: Ctx, L: EnemyLook, o: DrawOpts = {}): void {
  const { s, rx, ry, knot, cy } = balloonGeom(L);
  const F = o.face ?? 1, lw = lwOf(s), col = L.color, mods = o.mods ?? 0;
  c.lineJoin = "round"; c.lineCap = "round";
  formBehind(c, L.form, { x: 0, cy, rx, ry, s, F, lw, col, frame: o.frame ?? 0 }, L.kidColor);
  rigging(c, L, 0, knot, s, o, lw, col);
  if (L.form === "zwilling") {
    // zwei verbundene Ballons an einem Knoten
    const r2x = rx * 0.82, r2y = ry * 0.82;
    c.beginPath(); c.moveTo(-F * rx * 0.55, cy + r2y * 0.9); c.quadraticCurveTo(-F * rx * 0.3, knot - s * 0.1, 0, knot); stroke(c, INK, Math.max(1, lw * 0.5));
    body(c, L, -F * rx * 0.55, cy - ry * 0.12, r2x, r2y, shade(col, -0.1), { ...o, mods: mods & ~MOD.regen, dmg: o.dmg }, lw);
    body(c, L, F * rx * 0.28, cy + ry * 0.04, rx * 0.92, ry * 0.92, col, o, lw);
    if (mods & MOD.damped) foamRing(c, F * rx * 0.28, cy + ry * 0.04, rx * 0.92, ry * 0.92, s);
    sensorEye(c, F * rx * 0.28 + F * rx * 0.3, cy, s * 0.24 * (L.groesse ?? 1), col, F, !!o.blink);
    return;
  }
  if (L.form === "flosse") {
    // Stromlinie mit kleinen Flossen hinten
    for (const sy of [-1, 1]) {
      polygon(c, [-F * rx * 0.55, cy + sy * ry * 0.35, -F * rx * 1.25, cy + sy * ry * 0.62, -F * rx * 1.05, cy + sy * ry * 0.12]);
      c.fillStyle = shade(col, -0.22); c.fill(); stroke(c, INK, lw * 0.8);
    }
    c.save(); c.translate(0, cy); c.rotate(F * 0.16); c.translate(0, -cy);
    body(c, L, 0, cy, rx * 1.04, ry * 0.94, col, o, lw);
    c.restore();
    if (mods & MOD.damped) foamRing(c, 0, cy, rx, ry, s);
    sensorEye(c, F * rx * 0.38, cy - ry * 0.02, s * 0.25 * (L.groesse ?? 1), col, F, !!o.blink);
    return;
  }
  const g: BodyG = { x: 0, cy, rx, ry, s, F, lw, col, frame: o.frame ?? 0 };
  body(c, L, 0, cy, rx, ry, col, o, lw);
  if (mods & MOD.damped) foamRing(c, 0, cy, rx, ry, s);
  formFront(c, L.form, g);
  sensorEye(c, F * rx * 0.32, cy - ry * 0.02, s * 0.26 * (L.groesse ?? 1), col, F, !!o.blink);
  if (L.immun?.length && (!o.icon || o.detail)) immunBadges(c, L.immun, g);
}

/** Größter gemeinsamer Nenner für Farbe und Muster (Rundenvorschau, Schichtenleiter): kleiner Ballon ohne Leine. */
export function drawBalloonChip(c: Ctx, x: number, y: number, r: number, col: string, muster: string | undefined, cb = false): void {
  pear(c, x, y, r * 0.84, r);
  c.fillStyle = silk(c, x, y, r * 0.84, r, col); c.fill();
  if (muster) { c.save(); pear(c, x, y, r * 0.84, r); c.clip(); pattern(c, muster, x, y, r * 0.84, r, col, r * 1.15, cb, 1); c.restore(); }
  pear(c, x, y, r * 0.84, r); stroke(c, INK, Math.max(1.2, r * 0.14));
  polygon(c, [x - r * 0.12, y + r * 1.18, x + r * 0.12, y + r * 1.18, x, y + r * 0.96]);
  c.fillStyle = shade(col, -0.2); c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
}
