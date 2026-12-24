// Bewegte Turm-Figuren auf dem Spielfeld: Jedes Teil wird je Ausbau einmal in ein eigenes, zugeschnittenes Canvas
// gemalt. Beim Zeichnen dreht und schiebt die Bewegung der Figur nur noch die fertigen Bilder.
import { bild, bildAdresse } from "./stil";
import type { Figur, Lage, Muendung, Stufen, Takt } from "./figuren/bau";
import { FIGUREN_NEU } from "./figuren";

/** Bildpunkte je Zeichen-Einheit und Rand um den Rahmen (große Formen ragen heraus). */
const FEIN = 0.92, RAND = 70, B = 356 + RAND * 2, H = 364 + RAND * 2, X0 = -12 - RAND, Y0 = -22 - RAND;
/** So viele Figuren bleiben im Speicher (je etwa 0,6 MB). */
const HOECHSTENS = 80;

interface Ebene { bild: HTMLCanvasElement; hof: HTMLCanvasElement; x: number; y: number; b: number; h: number; hx: number; hy: number; hb: number; hh: number }
export interface Fertig { figur: Figur; ebenen: (Ebene | null)[]; eltern: number[]; mat: Float64Array; deck: Float32Array }
const fertig = new Map<string, Fertig>(), laedt = new Set<string>(), zuletzt = new Map<string, Fertig>();

const schluessel = (id: string, l: Stufen) => `figur:${id}:${l.A}${l.B}${l.C}`;

/** Schneidet ein Teil aus dem Sammelbild und malt dazu den hellen Saum, der die Figur von der Wiese abhebt. */
function schneide(quelle: CanvasRenderingContext2D, x0: number, w: number, h: number): Ebene | null {
  const px = quelle.getImageData(x0, 0, w, h).data;
  let l = w, r = -1, o = h, u = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 6) { if (x < l) l = x; if (x > r) r = x; if (y < o) o = y; if (y > u) u = y; }
  if (r < 0) return null;
  const bw = r - l + 1, bh = u - o + 1, cv = document.createElement("canvas");
  cv.width = bw; cv.height = bh;
  cv.getContext("2d")!.drawImage(quelle.canvas, x0 + l, o, bw, bh, 0, 0, bw, bh);
  // Saum in halber Größe: er ist ohnehin weich
  const s = 0.5, p = 5, hof = document.createElement("canvas");
  hof.width = Math.ceil(bw * s) + p * 2; hof.height = Math.ceil(bh * s) + p * 2;
  const c = hof.getContext("2d")!;
  c.shadowColor = "rgba(255,255,255,.95)"; c.shadowBlur = 3.2;
  for (let i = 0; i < 2; i++) c.drawImage(cv, p, p, bw * s, bh * s);
  c.globalCompositeOperation = "source-in"; c.shadowColor = "transparent"; c.fillStyle = "#fff"; c.fillRect(0, 0, hof.width, hof.height);
  return { bild: cv, hof, x: X0 + l / FEIN, y: Y0 + o / FEIN, b: bw / FEIN, h: bh / FEIN, hx: X0 + l / FEIN - p / s / FEIN, hy: Y0 + o / FEIN - p / s / FEIN, hb: hof.width / s / FEIN, hh: hof.height / s / FEIN };
}

/** Figur im gewünschten Ausbau. Solange sie lädt: die zuletzt gezeigte dieses Turms oder null. */
export function feldfigur(id: string, l: Stufen): Fertig | null {
  const key = schluessel(id, l), da = fertig.get(key);
  if (da) return da;
  if (typeof Image === "undefined" || !(id in FIGUREN_NEU)) return null;
  if (!laedt.has(key)) {
    laedt.add(key);
    const figur = FIGUREN_NEU[id]({ A: l.A, B: l.B, C: l.C }), n = figur.teile.length;
    const im = new Image();
    im.onload = () => {
      const w = Math.round(B * FEIN), h = Math.round(H * FEIN), cv = document.createElement("canvas");
      cv.width = w * n; cv.height = h;
      const c = cv.getContext("2d", { willReadFrequently: true })!;
      c.drawImage(im, 0, 0, w * n, h);
      const index = new Map(figur.teile.map((t, i) => [t.id, i]));
      const f: Fertig = { figur, ebenen: figur.teile.map((t, i) => (t.svg ? schneide(c, i * w, w, h) : null)), eltern: figur.teile.map((t) => (t.an ? index.get(t.an)! : -1)), mat: new Float64Array(n * 6), deck: new Float32Array(n) };
      if (fertig.size >= HOECHSTENS) fertig.delete(fertig.keys().next().value!);
      fertig.set(key, f); zuletzt.set(id, f); laedt.delete(key);
    };
    // alle Teile nebeneinander in einem Bild: ein Ladevorgang je Figur
    im.src = bildAdresse(key, () => bild(`${X0} ${Y0} ${B * n} ${H}`, figur.teile.map((t, i) => `<g transform="translate(${i * B} 0)">${t.svg}</g>`).join("")).replace("<svg ", `<svg width="${Math.round(B * n * FEIN)}" height="${Math.round(H * FEIN)}" `));
  }
  return zuletzt.get(id) ?? null;
}

/** Rechnet alle Teil-Matrizen für diesen Augenblick aus (Eltern zuerst; ein Teil darf vor seinem Elternteil stehen). */
export function stelle(f: Fertig, takt: Takt): void {
  const lagen = f.figur.bewegung(takt), { teile } = f.figur, fertigBis = new Uint8Array(teile.length);
  const rechne = (i: number): void => {
    if (fertigBis[i]) return;
    fertigBis[i] = 1;
    const t = teile[i], e = f.eltern[i], q: Lage | undefined = lagen[t.id], m = f.mat, o = i * 6;
    if (e >= 0) rechne(e);
    const [ux, uy] = t.um ?? [155, 326], w = ((q?.r ?? 0) * Math.PI) / 180, co = Math.cos(w), si = Math.sin(w), sx = q?.sx ?? 1, sy = q?.sy ?? 1;
    const a = co * sx, b = si * sx, c = -si * sy, d = co * sy, tx = ux + (q?.x ?? 0) - a * ux - c * uy, ty = uy + (q?.y ?? 0) - b * ux - d * uy;
    f.deck[i] = q?.a ?? 1;
    if (e < 0) { m[o] = a; m[o + 1] = b; m[o + 2] = c; m[o + 3] = d; m[o + 4] = tx; m[o + 5] = ty; return; }
    const p = e * 6;
    m[o] = m[p] * a + m[p + 2] * b; m[o + 1] = m[p + 1] * a + m[p + 3] * b; m[o + 2] = m[p] * c + m[p + 2] * d; m[o + 3] = m[p + 1] * c + m[p + 3] * d;
    m[o + 4] = m[p] * tx + m[p + 2] * ty + m[p + 4]; m[o + 5] = m[p + 1] * tx + m[p + 3] * ty + m[p + 5];
  };
  for (let i = 0; i < teile.length; i++) rechne(i);
}

/** Malt die gestellte Figur; der Ursprung liegt am Fußpunkt, `k` ist die Größe einer Zeichen-Einheit. */
export function maleFigur(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, f: Fertig, k: number, saum: boolean): void {
  c.save();
  c.scale(k, k); c.translate(-155, -326);
  c.imageSmoothingQuality = "high";
  const m = f.mat, grund = c.globalAlpha;
  for (let lauf = saum ? 0 : 1; lauf < 2; lauf++) {
    for (let i = 0; i < f.ebenen.length; i++) {
      const e = f.ebenen[i], a = f.deck[i];
      if (!e || a <= 0.01 || (lauf === 0 && LICHT.has(f.figur.teile[i].id))) continue;
      const o = i * 6;
      c.save();
      c.transform(m[o], m[o + 1], m[o + 2], m[o + 3], m[o + 4], m[o + 5]);
      c.globalAlpha = grund * a;
      if (lauf === 0) c.drawImage(e.hof, e.hx, e.hy, e.hb, e.hh); else c.drawImage(e.bild, e.x, e.y, e.b, e.h);
      c.restore();
    }
  }
  c.restore();
}
/** Teile ohne hellen Saum: Lichtschein und Wasser. */
const LICHT = new Set(["glut", "aura", "wasser", "rad"]);

/** Ort einer Mündung am Fußpunkt gemessen, in Zeichen-Einheiten (noch nicht gespiegelt). */
export function muendungsort(f: Fertig, m: Muendung, aus: [number, number]): [number, number] {
  const i = f.figur.teile.findIndex((t) => t.id === m.an), o = i * 6, q = f.mat;
  if (i < 0) { aus[0] = m.x - 155; aus[1] = m.y - 326; return aus; }
  aus[0] = q[o] * m.x + q[o + 2] * m.y + q[o + 4] - 155; aus[1] = q[o + 1] * m.x + q[o + 3] * m.y + q[o + 5] - 326;
  return aus;
}
