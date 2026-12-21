// Statuseffekte auf Rostlingen (15.2): sichtbar, klein, eindeutig. Höchstens 3 gleichzeitig, der Rest als „+“.
// Eigenschaften des Rostlings selbst (Regeneration, Dämpfung, Schild, Kokon, Enttarnung) zählen nicht dazu und bleiben immer sichtbar.
import { EF, EX_ACID_SHIFT } from "@sim/snapshot";
import { INK, alpha as rgba, ellipse, rrect, type Ctx } from "./art";

/** Statuseffekte in der Reihenfolge ihrer Wichtigkeit (was den Rostling am stärksten verändert, zuerst). */
export const STATUS_ORDER = [
  ["frozen", EF.frozen], ["halt", EF.halt], ["rooted", EF.rooted], ["hacked", EF.hacked], ["burning", EF.burning],
  ["acid", EF.acid], ["sticky", EF.sticky], ["slowed", EF.slowed], ["weak", EF.weak], ["marked", EF.marked],
  ["reverse", EF.reverse], ["rust", EF.rust],
] as const;
export type StatusKey = (typeof STATUS_ORDER)[number][0];
export const MAX_STATUS = 3;

const STATUS_MASK = STATUS_ORDER.reduce((m, [, b]) => m | b, 0);
const TRAIT_MASK = EF.kokon | EF.revealed | EF.shield | EF.regen | EF.damped;
/** Lohnt sich der Aufruf von {@link drawStatus} überhaupt? */
export const ANY_STATUS = STATUS_MASK | TRAIT_MASK;

/** Welche Statuseffekte gezeigt werden (höchstens 3) und wie viele dahinter als „+“ zusammengefasst sind. */
export function visibleStatuses(flags: number): { shown: StatusKey[]; more: number } {
  const shown: StatusKey[] = [];
  let more = 0;
  for (const [k, bit] of STATUS_ORDER) {
    if (!(flags & bit)) continue;
    // Eingefroren schließt Verlangsamt ein: nicht doppelt zählen
    if (k === "slowed" && flags & EF.frozen) continue;
    if (shown.length < MAX_STATUS) shown.push(k); else more++;
  }
  return { shown, more };
}

/** Säure-Stapel 0–3 aus dem Kartenfeld des Snapshots. */
export function acidStacks(ex: number): number { return (ex >> EX_ACID_SHIFT) & 3; }

/**
 * Zeichnet Eigenschaften und Statuseffekte eines Rostlings. x/y = Körpermitte (Welt-Pixel), s = Körpergröße,
 * dir = Laufrichtung (für Bremsspuren), ex = Kartenfeld (Säure-Stapel).
 */
export function drawStatus(c: Ctx, f: number, ex: number, x: number, y: number, s: number, now: number, id: number, dir: number): void {
  // Eigenschaften (immer sichtbar)
  if (f & EF.kokon) {
    c.strokeStyle = rgba("#E9ECEF", 0.9); c.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const yy = y - s * (1.1 - i * 0.45); c.beginPath(); c.ellipse(x, yy, s * 1.05, s * 0.28, Math.sin(i + now) * 0.2, 0, Math.PI * 2); c.stroke(); }
  }
  if (f & EF.revealed) { c.strokeStyle = rgba("#FFE066", 0.8); c.lineWidth = 2; c.setLineDash([4, 4]); ellipse(c, x, y - s * 0.3, s * 1.2, s * 1.2); c.stroke(); c.setLineDash([]); }
  if (f & EF.shield) {
    c.strokeStyle = rgba("#8ECAE6", 0.9); c.lineWidth = 2.5; c.fillStyle = rgba("#8ECAE6", 0.18);
    ellipse(c, x, y - s * 0.3, s * 1.3, s * 1.25); c.fill(); c.stroke();
    // Glanzbogen, der langsam um den Schild wandert
    c.strokeStyle = rgba("#FFFFFF", 0.7); c.lineWidth = 2;
    c.beginPath(); c.ellipse(x, y - s * 0.3, s * 1.18, s * 1.13, 0, now * 1.5 + id, now * 1.5 + id + 0.9); c.stroke();
  }
  if (f & EF.regen) {
    const a = 0.5 + 0.5 * Math.sin(now * 5 + id);
    c.fillStyle = rgba("#2FBF71", 0.6 + a * 0.4);
    c.fillRect(x - s * 1.05 - 2, y - s * 1.2 - 6, 4, 12); c.fillRect(x - s * 1.05 - 6, y - s * 1.2 - 2, 12, 4);
  }
  if (f & EF.damped) { rrect(c, x - s * 0.7, y - s * 0.05, s * 1.4, 5, 2); c.fillStyle = "#6C757D"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); }

  if (!(f & STATUS_MASK)) return;
  const { shown, more } = visibleStatuses(f);
  for (const k of shown) DRAW[k](c, x, y, s, now, id, dir, ex);
  if (more > 0) {
    // „+“-Plakette oben rechts: weitere Effekte wirken, sind aber ausgeblendet
    const bx = x + s * 1.15, by = y - s * 1.45;
    ellipse(c, bx, by, 7, 7); c.fillStyle = "#FFFFFF"; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(bx - 3.5, by); c.lineTo(bx + 3.5, by); c.moveTo(bx, by - 3.5); c.lineTo(bx, by + 3.5); c.stroke();
  }
}

type Draw = (c: Ctx, x: number, y: number, s: number, now: number, id: number, dir: number, ex: number) => void;

const DRAW: Record<StatusKey, Draw> = {
  // Eisblock mit Glanz
  frozen: (c, x, y, s, now, id) => {
    rrect(c, x - s, y - s * 1.3, s * 2, s * 1.6, 6); c.fillStyle = rgba("#BDE8FF", 0.55); c.fill(); c.strokeStyle = "#8ECAE6"; c.lineWidth = 2; c.stroke();
    c.save();
    rrect(c, x - s, y - s * 1.3, s * 2, s * 1.6, 6); c.clip();
    const k = (now * 0.6 + id * 0.37) % 1.6 - 0.3; // Glanzstreifen wandert diagonal
    c.fillStyle = rgba("#FFFFFF", 0.55);
    c.beginPath(); c.moveTo(x - s + k * s * 2.4, y - s * 1.3); c.lineTo(x - s + k * s * 2.4 + 7, y - s * 1.3); c.lineTo(x - s + k * s * 2.4 - s * 0.8 + 7, y + s * 0.3); c.lineTo(x - s + k * s * 2.4 - s * 0.8, y + s * 0.3); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = rgba("#FFFFFF", 0.8); c.fillRect(x - s * 0.8, y - s * 1.15, s * 0.5, 3);
  },
  // Stillstand: goldener Bremsring am Boden
  halt: (c, x, y, s) => { c.strokeStyle = "#FFC93C"; c.lineWidth = 3; ellipse(c, x, y + s * 0.45, s * 1.1, s * 0.35); c.stroke(); },
  // Ranken um die Räder
  rooted: (c, x, y, s, now) => {
    c.strokeStyle = "#1B7F4C"; c.lineWidth = 3;
    for (const dx of [-0.6, 0, 0.6]) { c.beginPath(); c.moveTo(x + dx * s, y + s * 0.6); c.quadraticCurveTo(x + dx * s + 6, y, x + dx * s - 2, y - s * 0.3); c.stroke(); }
    ellipse(c, x + s * 0.55, y - s * 0.35 + Math.sin(now * 3) * 1, 3, 2); c.fillStyle = "#8BD450"; c.fill();
  },
  // Glitch-Streifen und Binärzahlen
  hacked: (c, x, y, s, now, id) => {
    c.fillStyle = rgba("#19D3C5", 0.8);
    for (let i = 0; i < 3; i++) c.fillRect(x - s + ((now * 90 + i * 17 + id * 7) % (s * 2)), y - s * (0.2 + i * 0.4), 5, 2);
    c.font = `600 ${Math.max(8, s * 0.55)}px ui-monospace, monospace`; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i < 2; i++) {
      const k = (now * 0.9 + i * 0.5 + id * 0.13) % 1;
      c.fillStyle = rgba("#19D3C5", 1 - k);
      c.fillText(((Math.floor(now * 6 + i + id) & 3) >> 0).toString(2).padStart(2, "0"), x + (i ? s * 0.75 : -s * 0.75), y - s * (0.6 + k * 0.9));
    }
  },
  // Kleine Flammen
  burning: (c, x, y, s, now, id) => {
    for (let i = 0; i < 2; i++) {
      const fx = x + (i ? s * 0.4 : -s * 0.35), fy = y - s * (1 + 0.15 * Math.sin(now * 14 + i * 2 + id));
      c.beginPath(); c.moveTo(fx - 4, fy + 6); c.quadraticCurveTo(fx, fy - 10, fx + 4, fy + 6); c.closePath(); c.fillStyle = "#FF7A3D"; c.fill();
      c.beginPath(); c.moveTo(fx - 2, fy + 5); c.quadraticCurveTo(fx, fy - 3, fx + 2, fy + 5); c.closePath(); c.fillStyle = "#FFE066"; c.fill();
    }
  },
  // Grüne Blasen und Stapelpunkte 1–3 über dem Kopf
  acid: (c, x, y, s, now, id, _dir, ex) => {
    for (let i = 0; i < 2; i++) {
      const k = (now * 1.4 + i * 0.5 + id * 0.21) % 1;
      const r = 2.2 + k * 1.2;
      ellipse(c, x + (i - 0.5) * s * 0.8, y - s * 0.2 - k * s * 0.9, r, r);
      c.fillStyle = rgba("#B5E61D", 0.35 * (1 - k)); c.fill(); c.strokeStyle = rgba("#8BD450", 1 - k); c.lineWidth = 1.3; c.stroke();
    }
    const n = Math.max(1, acidStacks(ex));
    const by = y - s * 1.75;
    for (let i = 0; i < n; i++) {
      const bx = x + (i - (n - 1) / 2) * 8;
      ellipse(c, bx, by, 3.2, 3.2); c.fillStyle = "#8BD450"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
    }
  },
  // Honigpfütze, Tropfen und Fäden
  sticky: (c, x, y, s, now, id) => {
    ellipse(c, x - s * 0.2, y + s * 0.4, s * 0.7, s * 0.3); c.fillStyle = rgba("#F2C14E", 0.75); c.fill();
    c.strokeStyle = rgba("#F2C14E", 0.9); c.lineWidth = 1.5;
    for (const dx of [-0.5, 0.25]) {
      const sway = Math.sin(now * 2 + dx * 4 + id) * 2;
      c.beginPath(); c.moveTo(x + dx * s, y - s * 0.1); c.quadraticCurveTo(x + dx * s + sway, y + s * 0.15, x + dx * s - s * 0.1, y + s * 0.4); c.stroke();
    }
    const k = (now * 1.1 + id * 0.3) % 1;
    ellipse(c, x + s * 0.5, y - s * 0.1 + k * s * 0.5, 2.2, 3); c.fillStyle = rgba("#F2C14E", 1 - k * 0.5); c.fill();
  },
  // Bremsspuren hinter dem Rostling und blaue Tropfen
  slowed: (c, x, y, s, now, id, dir) => {
    const bx = -Math.cos(dir), by = -Math.sin(dir);
    c.strokeStyle = rgba("#8ECAE6", 0.85); c.lineWidth = 2.5;
    for (const side of [-1, 1]) {
      const ox = -by * side * s * 0.35, oy = bx * side * s * 0.2;
      c.beginPath(); c.moveTo(x + ox + bx * s * 0.6, y + s * 0.5 + oy + by * s * 0.3); c.lineTo(x + ox + bx * s * 1.4, y + s * 0.5 + oy + by * s * 0.7); c.stroke();
    }
    const k = (now * 1.6 + id * 0.17) % 1;
    ellipse(c, x - s * 0.7, y - s * 0.5 + k * s * 0.8, 2, 2.8); c.fillStyle = rgba("#4CC9F0", 1 - k); c.fill();
  },
  // Kleine Risse im Blech
  weak: (c, x, y, s) => {
    c.strokeStyle = INK; c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x - s * 0.5, y - s * 0.9); c.lineTo(x - s * 0.3, y - s * 0.6); c.lineTo(x - s * 0.45, y - s * 0.4); c.lineTo(x - s * 0.25, y - s * 0.15);
    c.moveTo(x + s * 0.35, y - s * 0.75); c.lineTo(x + s * 0.5, y - s * 0.55); c.lineTo(x + s * 0.38, y - s * 0.35);
    c.stroke();
    c.strokeStyle = rgba("#9B5DE5", 0.9); c.lineWidth = 1;
    c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.6); c.lineTo(x - s * 0.12, y - s * 0.66); c.stroke();
  },
  // Fadenkreuz
  marked: (c, x, y, s, now) => {
    c.save(); c.translate(x, y - s * 0.3); c.rotate(now * 2);
    c.strokeStyle = "#FF4D4F"; c.lineWidth = 2.5;
    const r = s * 1.15;
    ellipse(c, 0, 0, r, r); c.stroke();
    c.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; c.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); c.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3); } c.stroke();
    c.restore();
  },
  // Rückwärts: violetter Pfeilbogen über dem Kopf
  reverse: (c, x, y, s) => {
    c.strokeStyle = "#9B5DE5"; c.lineWidth = 3;
    c.beginPath(); c.arc(x, y - s * 1.6, s * 0.45, 0.3, Math.PI * 1.7); c.stroke();
    const ax = x + Math.cos(0.3) * s * 0.45, ay = y - s * 1.6 + Math.sin(0.3) * s * 0.45;
    c.beginPath(); c.moveTo(ax + 4, ay - 4); c.lineTo(ax, ay); c.lineTo(ax - 5, ay - 2); c.stroke();
  },
  // Rostfraß: bröselnde Rostkrümel
  rust: (c, x, y, s, now, id) => {
    for (let i = 0; i < 3; i++) { const k = (now * 1.3 + i / 3 + id) % 1; c.fillStyle = rgba("#C1693C", 1 - k); c.fillRect(x + (i - 1) * s * 0.6, y - s * 0.6 + k * s * 1.2, 3.5, 3.5); }
  },
};

// ---------- Ballons (Teil 2, 5.6): dieselben Effekte, an Körper, Knoten, Auge und Ballast ausgerichtet ----------

/** Maße des Ballons relativ zum Sprite-Ursprung (Bodenpunkt), wie balloonGeom sie liefert. */
export interface BalloonG { s: number; rx: number; ry: number; knot: number; cy: number }

type BDraw = (c: Ctx, x: number, y: number, G: BalloonG, F: number, fly: boolean, now: number, id: number, ex: number) => void;

/** Zeichnet Eigenschaften und Statuseffekte eines Ballons. (x, y) = Sprite-Ursprung inkl. Schweben, F = Blickrichtung. */
export function drawBalloonStatus(c: Ctx, f: number, ex: number, x: number, y: number, G: BalloonG, F: number, fly: boolean, now: number, id: number): void {
  const { rx, ry, cy, s } = G, by = y + cy;
  // Eigenschaften (Selbstflickend und Gepolstert zeigt das Sprite selbst)
  if (f & EF.kokon) {
    c.strokeStyle = rgba("#E9ECEF", 0.9); c.lineWidth = 3;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x, by - ry * 0.9 + i * ry * 0.6, rx * 1.15, s * 0.26, Math.sin(i + now) * 0.2, 0, Math.PI * 2); c.stroke(); }
  }
  if (f & EF.revealed) { c.strokeStyle = rgba("#FFE066", 0.8); c.lineWidth = 2; c.setLineDash([4, 4]); ellipse(c, x, by, rx * 1.3, ry * 1.25); c.stroke(); c.setLineDash([]); }
  if (f & EF.shield) {
    c.strokeStyle = rgba("#8ECAE6", 0.9); c.lineWidth = 2.5; c.fillStyle = rgba("#8ECAE6", 0.18);
    ellipse(c, x, by, rx * 1.4, ry * 1.32); c.fill(); c.stroke();
    c.strokeStyle = rgba("#FFFFFF", 0.7); c.lineWidth = 2;
    c.beginPath(); c.ellipse(x, by, rx * 1.28, ry * 1.2, 0, now * 1.5 + id, now * 1.5 + id + 0.9); c.stroke();
  }
  if (!(f & STATUS_MASK)) return;
  const { shown, more } = visibleStatuses(f);
  for (const k of shown) BDRAW[k](c, x, y, G, F, fly, now, id, ex);
  if (more > 0) {
    const bx = x + rx + 6, bty = by - ry * 0.8;
    ellipse(c, bx, bty, 7, 7); c.fillStyle = "#FFFFFF"; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(bx - 3.5, bty); c.lineTo(bx + 3.5, bty); c.moveTo(bx, bty - 3.5); c.lineTo(bx, bty + 3.5); c.stroke();
  }
}

/** Kleine Flamme (Spitze nach oben). */
function flame(c: Ctx, fx: number, fy: number, h: number): void {
  c.beginPath(); c.moveTo(fx - h * 0.35, fy); c.quadraticCurveTo(fx - h * 0.1, fy - h * 0.7, fx, fy - h); c.quadraticCurveTo(fx + h * 0.1, fy - h * 0.7, fx + h * 0.35, fy); c.closePath();
  c.fillStyle = "#FF7A3D"; c.fill();
  c.beginPath(); c.moveTo(fx - h * 0.17, fy); c.quadraticCurveTo(fx, fy - h * 0.6, fx + h * 0.17, fy); c.closePath();
  c.fillStyle = "#FFE066"; c.fill();
}

const BDRAW: Record<StatusKey, BDraw> = {
  // Eisblock um den Ballon, Raureif auf der Schicht, wandernder Glanz
  frozen: (c, x, y, G, _F, _fly, now, id) => {
    const { rx, ry, cy, knot, s } = G, top = y + cy - ry - s * 0.18, h = knot - cy + ry + s * 0.5, w = rx * 2.3;
    rrect(c, x - w / 2, top, w, h, 6); c.fillStyle = rgba("#BDE8FF", 0.5); c.fill(); c.strokeStyle = "#8ECAE6"; c.lineWidth = 2; c.stroke();
    c.save(); rrect(c, x - w / 2, top, w, h, 6); c.clip();
    const k = (now * 0.6 + id * 0.37) % 1.6 - 0.3, sx = x - w / 2 + k * w * 1.2;
    c.fillStyle = rgba("#FFFFFF", 0.5);
    c.beginPath(); c.moveTo(sx, top); c.lineTo(sx + 7, top); c.lineTo(sx + 7 - h * 0.5, top + h); c.lineTo(sx - h * 0.5, top + h); c.closePath(); c.fill();
    c.restore();
    // Raureif: kleine weiße Eiszacken auf der oberen Rundung
    c.strokeStyle = "#FFFFFF"; c.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const a = -2.75 + i * 0.42, px = x + Math.cos(a) * rx * 0.9, py = y + cy + Math.sin(a) * ry * 0.88, r = s * 0.09;
      c.beginPath(); c.moveTo(px - r, py); c.lineTo(px + r, py); c.moveTo(px, py - r); c.lineTo(px, py + r); c.moveTo(px - r * 0.7, py - r * 0.7); c.lineTo(px + r * 0.7, py + r * 0.7); c.stroke();
    }
  },
  // Stillstand: goldener Bremsring am Boden unter dem Ballast
  halt: (c, x, y, G) => { c.strokeStyle = "#FFC93C"; c.lineWidth = 3; ellipse(c, x, y, G.s * 1.1, G.s * 0.35); c.stroke(); },
  // Ranken um die Ballastleine (Flieger: um den Knoten)
  rooted: (c, x, y, G, F, fly, now) => {
    const { s, knot } = G;
    const x0 = fly ? x : x - F * s * 0.32, y0 = fly ? y + knot + s * 0.4 : y - s * 0.08, x1 = x, y1 = y + knot + s * 0.25;
    c.strokeStyle = "#1B7F4C"; c.lineWidth = 2.6; c.lineCap = "round";
    for (const ph of [0, Math.PI]) {
      c.beginPath();
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, px = x0 + (x1 - x0) * t + Math.sin(t * Math.PI * 4 + ph) * s * 0.13, py = y0 + (y1 - y0) * t;
        if (i) c.lineTo(px, py); else c.moveTo(px, py);
      }
      c.stroke();
    }
    for (const t of [0.3, 0.7]) {
      const px = x0 + (x1 - x0) * t + s * 0.15, py = y0 + (y1 - y0) * t + Math.sin(now * 3 + t * 5);
      c.beginPath(); c.ellipse(px, py, s * 0.12, s * 0.06, -0.5, 0, Math.PI * 2); c.fillStyle = "#8BD450"; c.fill();
    }
  },
  // Glitch-Streifen und Binärzahlen am Sensorauge
  hacked: (c, x, y, G, F, _fly, now, id) => {
    const { rx, ry, cy, s } = G, ex = x + F * rx * 0.32, ey = y + cy - ry * 0.02, r = s * 0.3;
    c.fillStyle = rgba("#19D3C5", 0.85);
    for (let i = 0; i < 3; i++) c.fillRect(ex - r + ((now * 70 + i * 13 + id * 7) % (r * 2)), ey - r * 0.7 + i * r * 0.6, r * 0.7, 2);
    c.font = `600 ${Math.max(8, s * 0.5)}px ui-monospace, monospace`; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i < 2; i++) {
      const k = (now * 0.9 + i * 0.5 + id * 0.13) % 1;
      c.fillStyle = rgba("#19D3C5", 1 - k);
      c.fillText((Math.floor(now * 6 + i + id) & 3).toString(2).padStart(2, "0"), ex + F * r * (1.1 + i * 0.4), ey - r * (0.4 + k * 1.6));
    }
  },
  // Flämmchen am Knoten, Schicht wirkt schrumpelig
  burning: (c, x, y, G, _F, _fly, now, id) => {
    const { rx, ry, cy, knot, s } = G;
    for (let i = 0; i < 2; i++) flame(c, x + (i ? s * 0.18 : -s * 0.16), y + knot + s * 0.08, s * (0.45 + 0.1 * Math.sin(now * 14 + i * 2 + id)));
    c.strokeStyle = rgba(INK, 0.45); c.lineWidth = 1.2;
    for (const [px, py] of [[-0.35, 0.35], [0.1, 0.55], [0.4, 0.2]]) {
      const wx = x + px * rx, wy = y + cy + py * ry;
      c.beginPath(); c.moveTo(wx - s * 0.12, wy); c.quadraticCurveTo(wx - s * 0.06, wy - s * 0.06, wx, wy); c.quadraticCurveTo(wx + s * 0.06, wy + s * 0.06, wx + s * 0.12, wy); c.stroke();
    }
  },
  // Grüne Blasen, Stapelpunkte 1–3 über dem Ballon
  acid: (c, x, y, G, _F, _fly, now, id, ex) => {
    const { rx, ry, cy, s } = G;
    for (let i = 0; i < 2; i++) {
      const k = (now * 1.4 + i * 0.5 + id * 0.21) % 1, r = 2.2 + k * 1.2;
      ellipse(c, x + (i - 0.5) * rx, y + cy + ry * 0.3 - k * ry * 1.2, r, r);
      c.fillStyle = rgba("#B5E61D", 0.35 * (1 - k)); c.fill(); c.strokeStyle = rgba("#8BD450", 1 - k); c.lineWidth = 1.3; c.stroke();
    }
    const n = Math.max(1, acidStacks(ex)), sy = y + cy - ry - 15;
    for (let i = 0; i < n; i++) {
      ellipse(c, x + (i - (n - 1) / 2) * 8, sy, 3.2, 3.2); c.fillStyle = "#8BD450"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
    }
    void s;
  },
  // Honig am Ballast: Klecks, Tropfen, Fäden zum Boden
  sticky: (c, x, y, G, F, fly, now, id) => {
    const { s, knot } = G;
    const hx = fly ? x : x - F * s * 0.32, hy = fly ? y + knot + s * 0.2 : y - s * 0.14;
    ellipse(c, hx, hy - s * 0.05, s * 0.22, s * 0.14); c.fillStyle = rgba("#F2C14E", 0.9); c.fill();
    if (!fly) { ellipse(c, hx, y + s * 0.08, s * 0.45, s * 0.14); c.fillStyle = rgba("#F2C14E", 0.55); c.fill(); }
    c.strokeStyle = rgba("#F2C14E", 0.9); c.lineWidth = 1.4;
    const sway = Math.sin(now * 2 + id) * 1.5;
    c.beginPath(); c.moveTo(hx - s * 0.1, hy); c.quadraticCurveTo(hx - s * 0.1 + sway, hy + s * 0.12, hx - s * 0.14, hy + s * 0.22); c.stroke();
    const k = (now * 1.1 + id * 0.3) % 1;
    ellipse(c, hx + s * 0.1, hy + k * s * 0.3, 2, 2.8); c.fillStyle = rgba("#F2C14E", 1 - k * 0.5); c.fill();
  },
  // Kleiner Bremsfallschirm hinter dem Knoten und blaue Tropfen
  slowed: (c, x, y, G, F, _fly, now, id) => {
    const { rx, ry, cy, knot, s } = G;
    const kx = x, ky = y + knot, R = s * 0.46;
    const px = x - F * (rx + s * 0.75), py = ky - s * 0.3 + Math.sin(now * 3 + id) * 1.5;
    // Fangleinen vom Knoten zu den Schirmecken
    const ax = px + F * R * 0.05, ay0 = py - R, ay1 = py + R;
    c.strokeStyle = rgba(INK, 0.75); c.lineWidth = 1;
    c.beginPath(); c.moveTo(kx, ky); c.lineTo(ax, ay0); c.moveTo(kx, ky); c.lineTo(ax, ay1); c.stroke();
    // Kappe: Wölbung nach hinten, abwechselnd blaue und weiße Bahnen
    c.save(); c.translate(px, py); c.rotate(F > 0 ? -Math.PI / 2 : Math.PI / 2);
    const cap = (): void => {
      c.beginPath(); c.ellipse(0, 0, R, R * 0.75, 0, Math.PI, Math.PI * 2);
      for (let i = 0; i < 4; i++) c.quadraticCurveTo(R - (i + 0.5) * R * 0.5, R * 0.12, R - (i + 1) * R * 0.5, 0);
      c.closePath();
    };
    cap(); c.fillStyle = "#8ECAE6"; c.fill();
    c.save(); cap(); c.clip();
    c.fillStyle = "#FFFFFF";
    for (const k of [-0.5, 0.5]) { c.beginPath(); c.moveTo(0, -R * 0.75); c.lineTo(k * R - R * 0.25, 0); c.lineTo(k * R + R * 0.25, 0); c.closePath(); c.fill(); }
    c.restore();
    cap(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
    c.restore();
    const k = (now * 1.6 + id * 0.17) % 1;
    ellipse(c, x + F * rx * 0.5, y + cy + ry * 0.4 + k * s * 0.8, 2, 2.8); c.fillStyle = rgba("#4CC9F0", 1 - k); c.fill();
  },
  // Kleine violette Risse in der Schicht
  weak: (c, x, y, G) => {
    const { rx, ry, cy, s } = G, by = y + cy;
    c.strokeStyle = INK; c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x - rx * 0.5, by - ry * 0.5); c.lineTo(x - rx * 0.3, by - ry * 0.25); c.lineTo(x - rx * 0.45, by - ry * 0.05); c.lineTo(x - rx * 0.25, by + ry * 0.2);
    c.moveTo(x + rx * 0.35, by + ry * 0.05); c.lineTo(x + rx * 0.5, by + ry * 0.25); c.lineTo(x + rx * 0.38, by + ry * 0.45);
    c.stroke();
    c.strokeStyle = rgba("#9B5DE5", 0.9); c.lineWidth = 1;
    c.beginPath(); c.moveTo(x - rx * 0.3, by - ry * 0.25); c.lineTo(x - rx * 0.1, by - ry * 0.3); c.stroke();
    void s;
  },
  // Fadenkreuz auf dem Ballon
  marked: (c, x, y, G, _F, _fly, now) => {
    const { rx, ry, cy } = G;
    c.save(); c.translate(x, y + cy); c.rotate(now * 2);
    c.strokeStyle = "#FF4D4F"; c.lineWidth = 2.5;
    const r = Math.max(rx, ry) * 1.15;
    ellipse(c, 0, 0, r, r); c.stroke();
    c.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; c.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); c.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3); } c.stroke();
    c.restore();
  },
  // Rückwärts: violetter Pfeilbogen über dem Ballon
  reverse: (c, x, y, G) => {
    const { ry, cy, s } = G, ay0 = y + cy - ry - s * 0.55;
    c.strokeStyle = "#9B5DE5"; c.lineWidth = 3;
    c.beginPath(); c.arc(x, ay0, s * 0.45, 0.3, Math.PI * 1.7); c.stroke();
    const ax = x + Math.cos(0.3) * s * 0.45, ay = ay0 + Math.sin(0.3) * s * 0.45;
    c.beginPath(); c.moveTo(ax + 4, ay - 4); c.lineTo(ax, ay); c.lineTo(ax - 5, ay - 2); c.stroke();
  },
  // Rostfraß: Krümel bröseln von der Schicht
  rust: (c, x, y, G, _F, _fly, now, id) => {
    const { rx, ry, cy } = G;
    for (let i = 0; i < 3; i++) { const k = (now * 1.3 + i / 3 + id) % 1; c.fillStyle = rgba("#C1693C", 1 - k); c.fillRect(x + (i - 1) * rx * 0.7, y + cy + ry * 0.2 + k * ry * 1.2, 3.5, 3.5); }
  },
};
