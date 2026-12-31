// Einstellungen (13.5), gespeichert als „lianenwerk.einstellungen“ mit schemaVersion (16.1).
import type { Store } from "./storage";

export const SETTINGS_KEY = "einstellungen";
export const SETTINGS_VERSION = 2;

export type Quality = "auto" | "hoch" | "mittel" | "niedrig";
export type Particles = "viel" | "normal" | "wenig";
export type PlaceMode = "ziehen" | "tippen";
export type UpgradeConfirm = "aus" | "ab4" | "immer";
/** UI-Größe (Teil 4, 7.8): früher „Schriftgröße“, gespeicherte Werte gelten weiter. */
export type FontSize = "klein" | "normal" | "gross" | "sehrgross";
export type LayoutWahl = "auto" | "leiste" | "dock";

export interface Settings {
  schemaVersion: number;
  ton: { gesamt: number; musik: number; effekte: number; oberflaeche: number; hintergrundStumm: boolean };
  grafik: { qualitaet: Quality; partikel: Particles; wackeln: boolean; bewegungReduzieren: boolean; schadenszahlen: boolean; parallaxe: boolean; leistungsanzeige: boolean };
  steuerung: { platzieren: PlaceMode; upgradeBestaetigung: UpgradeConfirm; haptik: boolean; kuerzelZeigen: boolean; sammelHilfe: boolean; layout: LayoutWahl; panelNachBau: boolean };
  zugang: { farbenblind: boolean; kontrast: boolean; schrift: FontSize; schichtenPunkte: boolean };
  spiel: { autoStart: boolean; vorlaufZuruecksetzen: boolean; vorlauf: 1 | 2 | 3; rankaTipps: boolean };
}

export function defaultSettings(env: { touch?: boolean } = {}): Settings {
  return {
    schemaVersion: SETTINGS_VERSION,
    ton: { gesamt: 80, musik: 70, effekte: 80, oberflaeche: 70, hintergrundStumm: true },
    grafik: { qualitaet: "auto", partikel: "normal", wackeln: true, bewegungReduzieren: false, schadenszahlen: false, parallaxe: true, leistungsanzeige: false },
    steuerung: { platzieren: "ziehen", upgradeBestaetigung: "ab4", haptik: true, kuerzelZeigen: !env.touch, sammelHilfe: !!env.touch, layout: "auto", panelNachBau: !!env.touch },
    zugang: { farbenblind: false, kontrast: false, schrift: "normal", schichtenPunkte: false },
    spiel: { autoStart: false, vorlaufZuruecksetzen: true, vorlauf: 1, rankaTipps: true },
  };
}

const ENUMS: Record<string, readonly (string | number)[]> = {
  "grafik.qualitaet": ["auto", "hoch", "mittel", "niedrig"],
  "grafik.partikel": ["viel", "normal", "wenig"],
  "steuerung.platzieren": ["ziehen", "tippen"],
  "steuerung.upgradeBestaetigung": ["aus", "ab4", "immer"],
  "steuerung.layout": ["auto", "leiste", "dock"],
  "zugang.schrift": ["klein", "normal", "gross", "sehrgross"],
  "spiel.vorlauf": [1, 2, 3],
};

/** Übernimmt jeden gültigen Wert aus `raw` in eine Kopie von `base`; ungültige Werte bleiben beim Standard. */
function merge(base: Settings, raw: unknown): Settings {
  const out = structuredClone(base);
  if (!raw || typeof raw !== "object") return out;
  const src = raw as Record<string, Record<string, unknown>>;
  for (const group of Object.keys(out) as (keyof Settings)[]) {
    if (group === "schemaVersion") continue;
    const tgt = out[group] as Record<string, unknown>;
    const from = src[group];
    if (!from || typeof from !== "object") continue;
    for (const k of Object.keys(tgt)) {
      const v = from[k], cur = tgt[k], en = ENUMS[`${group}.${k}`];
      if (en) { if (en.includes(v as string | number)) tgt[k] = v; }
      else if (typeof cur === "boolean" && typeof v === "boolean") tgt[k] = v;
      else if (typeof cur === "number" && typeof v === "number" && Number.isFinite(v)) tgt[k] = Math.max(0, Math.min(100, Math.round(v)));
    }
  }
  return out;
}

/** Ältere Versionen schrittweise anheben. */
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 → 2: Früher übernahm das Spiel „Bewegung reduzieren“ vom Gerät und merkte es sich für immer. Jetzt entscheidet nur noch der
  // Schalter im Spiel, darum einmal alles wieder an; wer es ruhig mag, schaltet es dort aus.
  1: (raw) => { const g = raw.grafik as Record<string, unknown> | undefined; return g?.bewegungReduzieren === true ? { ...raw, grafik: { ...g, bewegungReduzieren: false, wackeln: true } } : raw; },
};

export type LoadResult = { settings: Settings; hinweis?: string; schreibgeschuetzt?: boolean };

export function migrateSettings(raw: unknown, base: Settings): LoadResult {
  if (raw === null || raw === undefined) return { settings: base };
  if (typeof raw !== "object") return { settings: base, hinweis: "Die gespeicherten Einstellungen waren beschädigt und wurden zurückgesetzt." };
  let obj = raw as Record<string, unknown>;
  let ver = typeof obj.schemaVersion === "number" ? obj.schemaVersion : 0;
  if (ver > SETTINGS_VERSION) {
    // Neuere Version (z. B. nach Rückkehr zu einer älteren Spielversion): nicht überschreiben, nur lesen, was passt.
    return { settings: merge(base, obj), hinweis: "Deine Einstellungen stammen aus einer neueren Version. Lianenwerk nutzt, was es versteht, und speichert sie nicht um.", schreibgeschuetzt: true };
  }
  while (ver < SETTINGS_VERSION) {
    const step = MIGRATIONS[ver];
    if (step) obj = step(obj);
    ver++;
  }
  return { settings: merge(base, { ...obj, schemaVersion: SETTINGS_VERSION }) };
}

/** Lebende Einstellungen der Sitzung: lesen, ändern, speichern, Beobachter benachrichtigen. */
export class SettingsStore {
  private s: Settings;
  private readOnly = false;
  private subs = new Set<(s: Settings) => void>();
  readonly hinweis?: string;

  constructor(private store: Store, base: Settings) {
    const r = migrateSettings(store.read(SETTINGS_KEY), base);
    this.s = r.settings;
    this.readOnly = !!r.schreibgeschuetzt;
    this.hinweis = r.hinweis;
  }

  get value(): Readonly<Settings> { return this.s; }

  /** Ändert einen Wert per Pfad („grafik.wackeln“) und speichert sofort. */
  set(path: string, v: unknown): void {
    const [g, k] = path.split(".") as [keyof Settings, string];
    this.s = merge(this.s, { ...this.s, [g]: { ...(this.s[g] as object), [k]: v } });
    this.save();
  }

  reset(base: Settings): void { this.s = structuredClone(base); this.readOnly = false; this.save(); }

  /** Nach Import oder „Alles löschen“ neu laden. */
  reload(base: Settings): void {
    const r = migrateSettings(this.store.read(SETTINGS_KEY), base);
    this.s = r.settings;
    this.readOnly = !!r.schreibgeschuetzt;
    for (const fn of this.subs) fn(this.s);
  }

  subscribe(fn: (s: Settings) => void): () => void { this.subs.add(fn); return () => this.subs.delete(fn); }

  private save(): void {
    if (!this.readOnly) this.store.write(SETTINGS_KEY, this.s);
    for (const fn of this.subs) fn(this.s);
  }
}

/** Darstellung der Oberfläche: Schriftgröße, Kontrast, Farbenblind-Modus, Bewegung, Tastenkürzel (als Klassen am <html>). */
export function applyToDocument(s: Settings, root: HTMLElement = document.documentElement): void {
  root.dataset.schrift = s.zugang.schrift;
  root.classList.toggle("kontrast", s.zugang.kontrast);
  root.classList.toggle("farbenblind", s.zugang.farbenblind);
  root.classList.toggle("ruhig", s.grafik.bewegungReduzieren);
  root.classList.toggle("ohne-kuerzel", !s.steuerung.kuerzelZeigen);
}
