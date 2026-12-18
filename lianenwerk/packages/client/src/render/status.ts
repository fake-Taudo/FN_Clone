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
