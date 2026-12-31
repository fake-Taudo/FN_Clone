// Bewegte Turm-Figuren auf dem Spielfeld: Jedes Teil wird je Ausbau einmal in ein eigenes, zugeschnittenes Canvas
// gemalt. Beim Zeichnen dreht und schiebt die Bewegung der Figur nur noch die fertigen Bilder.
import { bild, bildAdresse } from "./stil";
import type { Figur, Lage, Muendung, Stufen, Takt } from "./figuren/bau";
import { figurVon } from "./figuren";
import { affenbild } from "./affen";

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
  const bau = figurVon(id);
  if (typeof Image === "undefined" || !bau) return null;
  if (!laedt.has(key)) {
    laedt.add(key);
    const figur = bau({ A: l.A, B: l.B, C: l.C }), n = figur.teile.length;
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
export const LICHT = new Set(["glut", "aura", "wasser", "rad"]);

/** Ort einer Mündung am Fußpunkt gemessen, in Zeichen-Einheiten (noch nicht gespiegelt). */
export function muendungsort(f: Fertig, m: Muendung, aus: [number, number]): [number, number] {
  const i = f.figur.teile.findIndex((t) => t.id === m.an), o = i * 6, q = f.mat;
  if (i < 0) { aus[0] = m.x - 155; aus[1] = m.y - 326; return aus; }
  aus[0] = q[o] * m.x + q[o + 2] * m.y + q[o + 4] - 155; aus[1] = q[o + 1] * m.x + q[o + 3] * m.y + q[o + 5] - 326;
  return aus;
}

/** Große, scharfe Figur für das Titelbild: `fein` Bildpunkte je Zeichen-Einheit, ohne hellen Saum. Helden (ohne Einzelteile) werden ein Teil. */
export async function grossfigur(id: string, l: Stufen, fein: number): Promise<Fertig> {
  const bau = figurVon(id), figur: Figur = bau ? bau({ A: l.A, B: l.B, C: l.C }) : { teile: [{ id: "ganz", svg: "" }], bewegung: () => ({}) }, n = figur.teile.length;
  const im = new Image(), sp = Math.min(4, n), w = Math.round(B * fein), h = Math.round(H * fein), zeilen = Math.ceil(n / sp);
  // Vier Teile je Reihe: So bleibt das Sammelbild unter den Grenzen, die iPhones für Bilder setzen
  im.src = bau ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(bild(`${X0} ${Y0} ${B * sp} ${H * zeilen}`, figur.teile.map((t, i) => `<g transform="translate(${(i % sp) * B} ${Math.floor(i / sp) * H})">${t.svg}</g>`).join("")).replace("<svg ", `<svg width="${w * sp}" height="${h * zeilen}" `))
    : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(affenbild(id).replace("<svg ", `<svg width="${Math.round(356 * fein)}" height="${Math.round(364 * fein)}" `));
  await im.decode();
  const leer = { hof: LEER(), hx: 0, hy: 0, hb: 0, hh: 0 }, mat = new Float64Array(n * 6), deck = new Float32Array(n), index = new Map(figur.teile.map((t, i) => [t.id, i]));
  const eltern = figur.teile.map((t) => (t.an ? index.get(t.an)! : -1));
  if (!bau) { const cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height; cv.getContext("2d")!.drawImage(im, 0, 0, cv.width, cv.height); return { figur, ebenen: [{ ...leer, bild: cv, x: -12, y: -22, b: 356, h: 364 }], eltern, mat, deck }; }
  const alles = document.createElement("canvas"); alles.width = w * sp; alles.height = h * zeilen; alles.getContext("2d")!.drawImage(im, 0, 0, alles.width, alles.height);
  // Der sichtbare Rahmen jedes Teils wird an einer kleinen Kopie gemessen, das spart das Auslesen der großen
  const v = 8, kw = Math.ceil(w / v), kh = Math.ceil(h / v), klein = document.createElement("canvas"); klein.width = kw * sp; klein.height = kh * zeilen;
  const k = klein.getContext("2d", { willReadFrequently: true })!; k.drawImage(alles, 0, 0, klein.width, klein.height);
  const px = k.getImageData(0, 0, klein.width, klein.height).data;
  const ebenen = figur.teile.map((t, i) => {
    if (!t.svg) return null;
    const x0 = (i % sp) * kw, y0 = Math.floor(i / sp) * kh; let a = kw, r = -1, o = kh, u = -1;
    for (let y = 0; y < kh; y++) for (let x = 0; x < kw; x++) if (px[((y0 + y) * klein.width + x0 + x) * 4 + 3] > 1) { if (x < a) a = x; if (x > r) r = x; if (y < o) o = y; if (y > u) u = y; }
    if (r < 0) return null;
    const l0 = Math.max(0, (a - 1) * v), o0 = Math.max(0, (o - 1) * v), bw = Math.min(w, (r + 2) * v) - l0, bh = Math.min(h, (u + 2) * v) - o0, cv = document.createElement("canvas"); cv.width = bw; cv.height = bh;
    cv.getContext("2d")!.drawImage(alles, (i % sp) * w + l0, Math.floor(i / sp) * h + o0, bw, bh, 0, 0, bw, bh);
    return { ...leer, bild: cv, x: X0 + l0 / fein, y: Y0 + o0 / fein, b: bw / fein, h: bh / fein };
  });
  alles.width = alles.height = 0;
  return { figur, ebenen, eltern, mat, deck };
}
let leerCv: HTMLCanvasElement | null = null;
const LEER = (): HTMLCanvasElement => (leerCv ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }));
