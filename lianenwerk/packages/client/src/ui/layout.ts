// Bildschirmklassen und Aufteilung der Partie (Teil 4, Kapitel 6). Reine Rechnung ohne DOM, damit sie testbar bleibt;
// `LayoutWaechter` beobachtet das Fenster per ResizeObserver und meldet jede Änderung ohne Neuladen.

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
  /** Das Spielfeld selbst, immer 16:9 und nie beschnitten. */
  feld: Rechteck;
  /** Leiste (Breite) bzw. Dock (Höhe) einschließlich Sicherheitsrand. */
  leiste: number;
  /** Breite des Turm-Panels an der Seite. */
  panel: number;
  /** Höchsthöhe des Turm-Panels als Sheet. */
  sheet: number;
}

const FELD = 16 / 9;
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
 * Teilt das Fenster auf. Reicht der Platz, liegt das Feld unter Pillen und Rundenband und über den Fähigkeiten,
 * sodass nichts das Feld verdeckt; sonst schwebt die Anzeige über dem Feld.
 */
export function teileAuf(w: number, h: number, hover: boolean, wahl: LayoutWahl = "auto", rand: Rand = { t: 0, r: 0, b: 0, l: 0 }): Aufteilung {
  const klasse = layoutKlasse(w, h, hover, wahl);
  const dock = klasse === "P";
  let leiste: number, flaeche: Rechteck;
  if (dock) {
    // Dock: Rest unter dem Feld, mindestens 260 px, höchstens 40 % der Höhe
    leiste = Math.round(clamp(Math.min(260, h * 0.4), h - w / FELD - rand.t, h * 0.4));
    flaeche = { left: 0, top: 0, width: w, height: h - leiste };
  } else {
    leiste = Math.round((klasse === "K" ? clamp(180, w * 0.22, 220) : clamp(220, w * 0.22, 320)) + rand.r);
    flaeche = { left: 0, top: 0, width: w - leiste, height: h };
  }
  const l = dock ? Math.max(rand.l, rand.r) : rand.l;
  const breit = flaeche.width - l - (dock ? l : 0);
  const fw = Math.min(breit, flaeche.height * FELD), fh = fw / FELD;
  // Freie Höhe: erst oben für Pillen, Rundenband und Vorschau, dann unten für die Fähigkeiten, der Rest mittig
  const frei = flaeche.height - fh, oben = rand.t + (klasse === "K" ? 0 : 116), unten = dock ? 0 : rand.b + 84;
  const top = frei >= oben + unten ? oben + (frei - oben - unten) / 2 : frei * (oben / Math.max(1, oben + unten));
  return {
    klasse, dock, leiste, flaeche,
    feld: { left: l + (breit - fw) / 2, top, width: fw, height: fh },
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
