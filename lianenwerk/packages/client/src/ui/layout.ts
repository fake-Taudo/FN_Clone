// Bildschirmklassen und Aufteilung der Partie (Teil 4, Kapitel 6). Reine Rechnung ohne DOM, damit sie testbar bleibt;
// `LayoutWaechter` beobachtet das Fenster per ResizeObserver und meldet jede Änderung ohne Neuladen.
import { FIELD_H, FIELD_W } from "@sim/map";
import type { MapDef } from "@sim/types";

/** L Querformat · D Desktop · K Handy quer · P Tablet hoch · hoch: Handy hoch (nur Hinweis „Bitte Gerät drehen“). */
export type LayoutKlasse = "L" | "D" | "K" | "P" | "hoch";
/** Einstellung „Layout“: automatisch oder fest als Seitenleiste bzw. Dock. */
export type LayoutWahl = "auto" | "leiste" | "dock";

export interface Rand { t: number; r: number; b: number; l: number }
export interface Rechteck { left: number; top: number; width: number; height: number }

export interface Aufteilung {
  klasse: LayoutKlasse;
  /** Leiste rechts oder Dock unten? */
  dock: boolean;
  /** Fläche des Feldes mit weitergezeichneter Landschaft: alles außer Leiste oder Dock. */
  flaeche: Rechteck;
  /** Das Spielfeld selbst, immer 16:9. Herangeholt ragt es über die Fläche hinaus; der Kern der Karte bleibt immer sichtbar. */
  feld: Rechteck;
  /** Leiste (Breite) bzw. Dock (Höhe) einschließlich Sicherheitsrand. */
  leiste: number;
  /** Breite des Turm-Panels an der Seite. */
  panel: number;
  /** Höchsthöhe des Turm-Panels als Sheet. */
  sheet: number;
}

const FELD = 16 / 9;

/** Ausschnitt des Feldes in Zellen, der immer sichtbar bleibt. */
export interface Kern { x0: number; y0: number; x1: number; y1: number }
export const GANZES_FELD: Kern = { x0: 0, y0: 0, x1: FIELD_W, y1: FIELD_H };
/** So weit darf die Karte herangeholt werden: Der Kern ist mindestens so groß (Zellen). */
const KERN_W = 28.8, KERN_H = 16;

/** Kern einer Karte: alle Wege, der Herzbaum und die Hindernisse; dazu bereits gebaute Türme (alte Spielstände, Mitspieler). */
export function kartenKern(def: Pick<MapDef, "wege" | "herzbaum" | "hindernisse">, tuerme: Iterable<{ x: number; y: number; r: number }> = []): Kern {
  const k = { x0: FIELD_W / 2, y0: FIELD_H / 2, x1: FIELD_W / 2, y1: FIELD_H / 2 };
  const nimm = (x: number, y: number, l: number, o = l, r = l, u = l) => {
    if (x < 0 || y < 0 || x > FIELD_W || y > FIELD_H) return; // Tore liegen außerhalb, der Weg läuft einfach aus dem Bild
    k.x0 = Math.min(k.x0, x - l); k.x1 = Math.max(k.x1, x + r); k.y0 = Math.min(k.y0, y - o); k.y1 = Math.max(k.y1, y + u);
  };
  for (const w of def.wege) w.punkte.forEach(([x, y], i, p) => {
    // Läuft der Weg hier geradewegs zum Rand hinaus, darf dieses Stück beschnitten werden
    const quer = [p[i - 1], p[i + 1]].some((q) => q && Math.abs(q[1] - y) > 0.6 * Math.abs(q[0] - x)), laengs = [p[i - 1], p[i + 1]].some((q) => q && Math.abs(q[0] - x) > 0.6 * Math.abs(q[1] - y));
    nimm(quer ? x : FIELD_W / 2, laengs ? y : FIELD_H / 2, 0.85);
  });
  if (def.herzbaum) nimm(def.herzbaum[0], def.herzbaum[1], 1.4, 2.2, 1.4, 0.8);
  for (const h of def.hindernisse) nimm(h.position[0], h.position[1], h.radius);
  for (const t of tuerme) nimm(t.x, t.y, t.r);
  // Auf die Mindestgröße aufziehen, möglichst mittig, und im Feld halten
  const achse = (a: number, b: number, min: number, max: number): [number, number] => {
    a = Math.max(0, a); b = Math.min(max, b);
    if (b - a >= min) return [a, b];
    const s = Math.max(Math.max(0, b - min), Math.min(Math.min(a, max - min), (max - min) / 2));
    return [s, s + min];
  };
  const [x0, x1] = achse(k.x0, k.x1, KERN_W, FIELD_W), [y0, y1] = achse(k.y0, k.y1, KERN_H, FIELD_H);
  return { x0, y0, x1, y1 };
}
const clamp = (min: number, v: number, max: number) => Math.max(min, Math.min(max, v));

/** Klasse nach 6.1. Fenster zwischen den Klassen (z. B. 700 × 600) bekommen die näher liegende. */
export function layoutKlasse(w: number, h: number, hover: boolean, wahl: LayoutWahl = "auto"): LayoutKlasse {
  if (w < 600 && h > w) return "hoch";
  if (wahl === "dock" && h >= 480) return "P";
  const quer: LayoutKlasse = h < 480 ? "K" : hover && w >= 1200 ? "D" : "L";
  if (wahl === "leiste" || h < 480) return quer;
  return w / h >= 1.15 ? quer : "P";
}

/**
 * Teilt das Fenster auf. Die Karte wird so weit herangeholt, wie ihr Kern noch ganz auf die Fläche passt; ringsum fällt dann
 * höchstens ein schmaler Streifen weg. Bleibt Höhe übrig, liegt das Feld unter der Anzeige und über den Fähigkeiten.
 */
export function teileAuf(w: number, h: number, hover: boolean, wahl: LayoutWahl = "auto", rand: Rand = { t: 0, r: 0, b: 0, l: 0 }, kern: Kern = GANZES_FELD): Aufteilung {
  const klasse = layoutKlasse(w, h, hover, wahl);
  const dock = klasse === "P";
  let leiste: number, flaeche: Rechteck;
  if (dock) {
    // Dock: Rest unter dem Feld, mindestens 260 px, höchstens 40 % der Höhe
    leiste = Math.round(clamp(Math.min(260, h * 0.4), h - w / FELD - rand.t, h * 0.4));
    flaeche = { left: 0, top: 0, width: w, height: h - leiste };
  } else {
    // Leiste und Feld wie 1 zu 5: zwei schmale Spalten
    const netto = w - rand.l - rand.r;
    leiste = Math.round((klasse === "K" ? clamp(126, netto * 0.16, 170) : clamp(168, netto * 0.16, 260)) + rand.r);
    flaeche = { left: 0, top: 0, width: w - leiste, height: h };
  }
  const l = dock ? Math.max(rand.l, rand.r) : rand.l;
  const breit = flaeche.width - l - (dock ? l : 0);
  const kw = kern.x1 - kern.x0, kh = kern.y1 - kern.y0;
  const zelle = Math.min(breit / kw, flaeche.height / kh), fw = zelle * FIELD_W, fh = fw / FELD;
  // Freie Höhe: erst oben für die Anzeige, dann unten für die Fähigkeiten, der Rest mittig. Fehlt Höhe, bleibt der Kern in der Mitte.
  const frei = flaeche.height - fh, oben = rand.t + (klasse === "K" ? 0 : 74), unten = dock ? 0 : rand.b + 84;
  const top = frei < 0 ? clamp(frei, (flaeche.height - kh * zelle) / 2 - kern.y0 * zelle, 0) : frei >= oben + unten ? oben + (frei - oben - unten) / 2 : frei * (oben / Math.max(1, oben + unten));
  const left = breit >= fw ? l + (breit - fw) / 2 : l + clamp(breit - fw, (breit - kw * zelle) / 2 - kern.x0 * zelle, 0);
  return {
    klasse, dock, leiste, flaeche,
    feld: { left, top, width: fw, height: fh },
    panel: Math.round(Math.min(clamp(300, w * 0.3, 380), flaeche.width - 16)),
    sheet: Math.round(h * 0.52),
  };
}

/** Um so viele Pixel muss das Feld nach oben, damit der Punkt `y` (Fuß des Turms) über dem Sheet frei bleibt. */
export function kameraHub(y: number, sheetOben: number, abstand: number, hoechstens: number): number {
  return clamp(0, y + abstand - sheetOben, hoechstens);
}

/** Beobachtet das Element (Fenstergröße) und die Zeiger-Art; ruft `melde` bei jeder Änderung einmal je Bild auf. */
export class LayoutWaechter {
  private ro: ResizeObserver | null = null;
  private raf = 0;
  private hoverMq = typeof matchMedia === "function" ? matchMedia("(hover: hover) and (pointer: fine)") : null;
  private stoss = () => { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.melde()); };

  constructor(el: HTMLElement, private melde: () => void) {
    if (typeof ResizeObserver === "function") { this.ro = new ResizeObserver(this.stoss); this.ro.observe(el); }
    window.addEventListener("resize", this.stoss);
    window.addEventListener("orientationchange", this.stoss);
    this.hoverMq?.addEventListener?.("change", this.stoss);
  }

  get hover(): boolean { return !!this.hoverMq?.matches; }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    window.removeEventListener("resize", this.stoss);
    window.removeEventListener("orientationchange", this.stoss);
    this.hoverMq?.removeEventListener?.("change", this.stoss);
  }
}
