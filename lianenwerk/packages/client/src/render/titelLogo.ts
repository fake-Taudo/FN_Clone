// Schriftzug des Titelbilds: „LIANEN“ in Blau, „WERK“ groß in Orange, dick und plastisch, mit weißem Rand. Rechts oben steht ein
// goldenes Zahnrad (dreht sich, `rad`), an den Buchstaben wachsen Blätter. Gezeichnet in 1000 Einheiten Breite.
import { blatt } from "../kunst/titel/teile";
import { zahnkranz } from "../kunst/stil";

const SCHRIFT = (n: number) => `400 ${n}px "Lilita One", Fredoka, ui-rounded, system-ui, sans-serif`;
/** Maße in Einheiten: Breite, Höhe und Mitte des Zahnrads. */
export const LOGO = { b: 1000, h: 580, rad: [818, 150, 116] as const };
type C = CanvasRenderingContext2D;
interface Farben { rand: string; tief: [string, string]; flaeche: [string, string, string]; saum: string; fuss: string }
const BLAU: Farben = { rand: "#0A2350", tief: ["#0B57B4", "#0A3F92"], flaeche: ["#2FE6FF", "#12B4FA", "#0A86F0"], saum: "#A6F6FF", fuss: "#0C63D8" };
const ORANGE: Farben = { rand: "#6E0F0A", tief: ["#D8340C", "#A81608"], flaeche: ["#FFF020", "#FFB80C", "#FF7A08"], saum: "#FFF9A0", fuss: "#FF5A0A" };
interface Zeile { wort: string; x: number; breite: number; y: number; hoehe: number; f: Farben; tiefe: number; bogen: number; rand: number; dreh: number[]; heb: number[] }
const ZEILEN: Zeile[] = [
  { wort: "LIANEN", x: 70, breite: 640, y: 222, hoehe: 196, f: BLAU, tiefe: 26, bogen: 0, rand: 11, dreh: [-7, -3, 2, -2, 3, 6], heb: [8, 0, 3, -2, 2, 8] },
  { wort: "WERK", x: 56, breite: 880, y: 492, hoehe: 300, f: ORANGE, tiefe: 38, bogen: 0, rand: 14, dreh: [-4, 2, -2, 5], heb: [0, 4, 0, 6] },
];

/** Buchstaben einer Zeile mit Ort, Drehung und Stauchung, damit das Wort genau in seine Breite passt. */
function setze(c: C, z: Zeile): { zeichen: string; x: number; y: number; r: number; k: number }[] {
  c.font = SCHRIFT(z.hoehe);
  const weit = [...z.wort].map((b) => c.measureText(b).width), luft = z.rand * 0.9, summe = weit.reduce((a, b) => a + b, 0) + luft * (z.wort.length - 1), k = z.breite / summe;
  let x = z.x;
  return [...z.wort].map((zeichen, i) => { const w = weit[i] * k, m = x + w / 2; x += w + luft * k; return { zeichen, x: m, y: z.y + z.heb[i], r: (z.dreh[i] * Math.PI) / 180, k }; });
}

/** Malt den ganzen Schriftzug ohne Zahnrad. `s` = Bildpunkte je Einheit. */
export function malSchriftzug(cv: HTMLCanvasElement, s: number): void {
  cv.width = Math.round(LOGO.b * s); cv.height = Math.round(LOGO.h * s);
  const c = cv.getContext("2d")!;
  const saetze = ZEILEN.map((z) => ({ z, bs: setze(c, z) }));
  const je = (q: C, { z, bs }: (typeof saetze)[number], tue: (b: string) => void, dx = 0, dy = 0) => {
    for (const b of bs) {
      q.save(); q.setTransform(s, 0, 0, s, 0, 0);
      // Die Tiefe läuft leicht zur Mitte zusammen
      q.translate(b.x + dx * ((LOGO.b / 2 - b.x) / 500), b.y + dy); q.rotate(b.r); q.scale(b.k, b.k > 1.15 ? b.k * 0.94 : 1);
      q.font = SCHRIFT(z.hoehe); q.textAlign = "center"; q.textBaseline = "alphabetic"; q.lineJoin = "round"; q.lineCap = "round"; tue(b.zeichen); q.restore();
    }
  };
  const stufen = (z: Zeile, tue: (dx: number, dy: number, i: number) => void) => { for (let i = z.tiefe; i >= 0; i -= 2) tue(i * 0.35, i, i); };
  // Weißer Rand um alles, darunter ein weicher Schatten
  c.save(); c.shadowColor = "rgba(10,40,60,.45)"; c.shadowBlur = 16 * s; c.shadowOffsetY = 10 * s;
  const grund = document.createElement("canvas"); grund.width = cv.width; grund.height = cv.height; const g = grund.getContext("2d")!;
  for (const e of saetze) stufen(e.z, (dx, dy) => je(g, e, (b) => { g.strokeStyle = "#fff"; g.lineWidth = (e.z.rand * 2 + 17) * 2 * 0.86; g.strokeText(b, 0, 0); }, dx, dy));
  c.drawImage(grund, 0, 0); c.restore();
  for (const e of [saetze[1], saetze[0]]) {
    const { z } = e, { f } = z;
    stufen(z, (dx, dy) => je(c, e, (b) => { c.strokeStyle = f.rand; c.lineWidth = z.rand * 2; c.strokeText(b, 0, 0); }, dx, dy));
    // Seitenflächen: unten dunkler
    stufen(z, (dx, dy, i) => { if (i) je(c, e, (b) => { c.fillStyle = i > z.tiefe * 0.55 ? f.tief[1] : f.tief[0]; c.fillText(b, 0, 0); }, dx, dy); });
    // Vorderfläche auf eigener Ebene, damit Saum und Glanz nur auf den Buchstaben liegen
    const t = document.createElement("canvas"); t.width = cv.width; t.height = cv.height; const q = t.getContext("2d")!;
    je(q, e, (b) => { const v = q.createLinearGradient(0, -z.hoehe * 0.72, 0, 0); v.addColorStop(0, f.flaeche[0]); v.addColorStop(0.5, f.flaeche[1]); v.addColorStop(1, f.flaeche[2]); q.fillStyle = v; q.fillText(b, 0, 0); });
    q.globalCompositeOperation = "source-atop";
    je(q, e, (b) => { q.strokeStyle = f.fuss; q.lineWidth = z.rand * 0.9; q.strokeText(b, 0, 0); });
    je(q, e, (b) => { q.strokeStyle = f.saum; q.lineWidth = z.rand * 0.85; q.strokeText(b, 0, z.rand * 0.42); });
    // Glanz: schräger heller Streif in der oberen Hälfte jedes Buchstabens
    je(q, e, () => { const h = z.hoehe * 0.72; q.globalAlpha = 0.5; q.fillStyle = "#fff"; q.beginPath(); q.ellipse(-z.hoehe * 0.12, -h * 0.98, z.hoehe * 0.3, h * 0.2, -0.12, 0, 7); q.fill(); });
    c.drawImage(t, 0, 0);
  }
  // Blätter: am L, zwischen den Zeilen und am K
  for (const [x, y, w, l, farbe] of BLAETTER) { c.save(); c.setTransform(s, 0, 0, s, 0, 0); c.translate(x, y); c.rotate(w); blatt(c, l, farbe); c.restore(); }
}
const BLAETTER: [number, number, number, number, string][] = [
  [108, 78, -2.5, 72, "#4FB52B"], [114, 80, -1.35, 60, "#7ED63A"], [92, 500, 2.5, 74, "#4FB52B"], [96, 512, 1.75, 58, "#7ED63A"], [900, 512, 0.6, 80, "#4FB52B"], [890, 518, 1.45, 56, "#7ED63A"],
];

/** Goldenes Zahnrad mit Ballon-Nabe um den Ursprung, Radius `LOGO.rad[2]`; gemalt in ein eigenes Bild, das die Bühne dreht. */
export function malRad(cv: HTMLCanvasElement, s: number): void {
  const r = LOGO.rad[2], m = r + 26; cv.width = cv.height = Math.round(m * 2 * s);
  const c = cv.getContext("2d")!; c.scale(s, s); c.translate(m, m); c.lineJoin = "round";
  const kranz = new Path2D(zahnkranz(0, 0, r, r * 0.76, 10));
  c.strokeStyle = "#fff"; c.lineWidth = 46; c.stroke(kranz); c.strokeStyle = "#5C2A05"; c.lineWidth = 20; c.stroke(kranz);
  const v = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1); v.addColorStop(0, "#FFF6A8"); v.addColorStop(0.45, "#FFD02E"); v.addColorStop(1, "#E88A08"); c.fillStyle = v; c.fill(kranz);
  c.save(); c.clip(kranz); c.strokeStyle = "rgba(255,255,220,.75)"; c.lineWidth = 7; c.stroke(kranz); c.restore();
  c.beginPath(); c.arc(0, 0, r * 0.56, 0, 7); c.fillStyle = "#F0A012"; c.fill(); c.strokeStyle = "#A65A06"; c.lineWidth = 6; c.stroke();
  c.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; c.moveTo(Math.cos(a) * r * 0.37 + r * 0.12, Math.sin(a) * r * 0.37); c.arc(Math.cos(a) * r * 0.37, Math.sin(a) * r * 0.37, r * 0.12, 0, 7); } c.fillStyle = "#7A3A05"; c.fill();
  c.beginPath(); c.arc(0, 0, r * 0.19, 0, 7); c.fillStyle = "#FFF0A0"; c.fill(); c.strokeStyle = "#5C2A05"; c.lineWidth = 6; c.stroke();
}
