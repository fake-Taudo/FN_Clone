// Affenwissen: 145 dauerhafte Verbesserungen in sechs Zweigen (data/wissen.json). Jeder Spieler bringt seine
// freigeschalteten Wissen mit in die Partie; `WissenStand` übersetzt sie in Turmwerte, Preise, Fähigkeiten und Regeln.
// Ohne Wissen (leere Liste, Schimpansen, Tutorial) ändert sich nichts am Spiel.
import datei from "@data/wissen.json";
import type { Levels } from "./towerStats";
import type { AbilityDef, EffectDef, PathId, TowerDef } from "./types";

/** Änderung einer Zahl: fester Wert, dann Faktor, dann Zuschlag. */
export interface Aenderung { plus?: number; mal?: number; setze?: unknown }
/** Lage auf dem Feld, an der manche Wissen hängen (wird bei jeder Turmänderung neu bestimmt). */
export type Lage = "einziger" | "einmalig" | "einzige5" | "gemeinsam" | "verschieden";
export interface WissenWirkung {
  // ---- Für wen? ----
  turm?: string[]; gruppe?: TowerDef["kategorie"]; held?: boolean; alle?: boolean;
  /** Ab (und bis) welcher Stufe; ohne `pfad` zählt der höchste Pfad. */
  pfad?: PathId; ab?: number; bis?: number;
  wenn?: Lage;
  // ---- Was? ----
  effekte?: EffectDef[];
  /** Faktor auf das Tempo aller Waffen. */
  tempo?: number;
  /** Zuschlag beim Verkauf. */
  verkauf?: number;
  /** Preis des Turms, mit `stufe` der eines Upgrades. `erster`: nur der erste Kauf in jeder Partie. */
  preis?: Aenderung; stufe?: number; erster?: boolean;
  /** Fähigkeiten (true: alle dieses Turms), bei Helden mit `nr` nur eine davon. */
  faehigkeit?: string[] | true; nr?: number; dauer?: Aenderung; abklingzeit?: Aenderung;
  wirkung?: Record<string, Aenderung>; dazu?: EffectDef[];
  /** Der erste Turm dieser Art ist gratis; dieser Turm ist immer erlaubt; zusätzliche Fähigkeit. */
  gratis?: string; frei?: string; aktion?: string;
  /** Regeln, die sich nicht an einem Turm festmachen lassen. */
  regel?: Record<string, number>;
  /** Kraft (Id oder „alle“) mit geänderten Werten; `preis` ist dann ihr Preis in Affengeld. */
  kraft?: string; werte?: Record<string, Aenderung>;
}
export interface WissenDef {
  id: string; name: string; text: string; icon: string;
  /** Zeichen am Icon: billiger, mehr, schneller, XP. */
  marke?: "geld" | "plus" | "uhr" | "xp";
  /** Platz im Zweig: Zeile ab 1, Spalte ab 1 (auch halbe). */
  zeile: number; spalte: number;
  /** Diese Wissen müssen vorher freigeschaltet sein; mit `eins` genügt eines davon. */
  vor?: string[]; eins?: boolean;
  wirkt: WissenWirkung[];
}
export interface WissenZweig {
  id: string; name: string; kurz: string; farbe: string; spalten: number;
  /** Je Zeile: so viele Punkte müssen im Zweig schon stecken, und die einmalige Gebühr in Affengeld. */
  zeilen: { punkte: number; gebuehr: number }[];
  wissen: WissenDef[];
}
export interface WissenErfolg { id: string; /** Wissenspunkte (0 bei den leichteren). */ punkte: number; /** Pokale für Bilder und Banner. */ pokale: number; name: string; text: string; ziel: number; zaehler: string; versteckt?: boolean }
/** Fähigkeit, die ein Wissen allen Türmen einer Art zusammen gibt. */
export interface WissenAktion extends AbilityDef { turm: string; icon: string }
interface Datei {
  zuruecksetzen: number; abLevel: number; bisLevel: number; ohneLevel: number[];
  erfolge: WissenErfolg[]; aktionen: WissenAktion[]; zweige: WissenZweig[];
}
export const WISSEN = datei as unknown as Datei;
export const ALLE_WISSEN: readonly WissenDef[] = WISSEN.zweige.flatMap((z) => z.wissen);
const NACH_ID = new Map(ALLE_WISSEN.map((w) => [w.id, w]));
export const wissenDef = (id: string): WissenDef | undefined => NACH_ID.get(id);
export const zweigVon = (id: string): WissenZweig => WISSEN.zweige.find((z) => z.wissen.some((w) => w.id === id))!;

/** Wendet eine Änderung auf eine Zahl an. */
export const aendere = (x: number, a: Aenderung | undefined): number => (a ? (a.setze !== undefined ? Number(a.setze) : x) * (a.mal ?? 1) + (a.plus ?? 0) : x);

/** Ändert einen Wert in einem (auch verschachtelten) Datensatz, ohne das Original anzufassen. `setze` legt ihn auch neu an. */
export function aenderePfad(o: Record<string, unknown>, pfad: string, a: Aenderung): Record<string, unknown> {
  const [k, ...rest] = pfad.split("."), alt = o[k];
  if (rest.length) {
    if (alt === undefined && a.setze === undefined) return o;
    return { ...o, [k]: aenderePfad((alt as Record<string, unknown>) ?? {}, rest.join("."), a) };
  }
  if (a.setze !== undefined && typeof a.setze !== "number") return { ...o, [k]: a.setze };
  if (typeof alt !== "number" && a.setze === undefined) return o;
  // Kein Rauschen hinter dem Komma
  return { ...o, [k]: Math.round(aendere(Number(alt ?? 0), a) * 1e6) / 1e6 };
}

const passtTurm = (w: WissenWirkung, d: TowerDef): boolean =>
  w.alle ? true : w.held ? !!d.held : w.gruppe ? !d.held && d.kategorie === w.gruppe : !!w.turm?.includes(d.id);
function passtStufe(w: WissenWirkung, l: Levels): boolean {
  const n = w.pfad ? l[w.pfad] : Math.max(l.A, l.B, l.C);
  return n >= (w.ab ?? 0) && n <= (w.bis ?? 99);
}
const NULL: Levels = { A: 0, B: 0, C: 0 };

/** Preis samt der Wissen, die nur beim ersten Kauf gelten und damit verbraucht sind. */
export interface WissenPreis { preis: number; erste: string[] }

/** Alles Wissen eines Spielers in dieser Partie. */
export class WissenStand {
  readonly ids: ReadonlySet<string>;
  readonly leer: boolean;
  private readonly liste: { id: string; w: WissenWirkung }[] = [];
  private readonly regeln = new Map<string, number>();
  private readonly effektCache = new Map<string, readonly EffectDef[]>();
  private readonly tempoCache = new Map<string, number>();
  private readonly aktionen: WissenAktion[] = [];
  private readonly faehigkeitCache = new WeakMap<AbilityDef, Map<string, AbilityDef>>();
  /** Hängt etwas davon ab, welche Türme gerade stehen? */
  readonly lageabhaengig: boolean;

  constructor(ids: readonly string[]) {
    this.ids = new Set(ids.filter((id) => NACH_ID.has(id)));
    this.leer = !this.ids.size;
    // Feste Reihenfolge der Daten, damit alle Rechner gleich rechnen
    for (const d of ALLE_WISSEN) if (this.ids.has(d.id)) for (const w of d.wirkt) {
      this.liste.push({ id: d.id, w });
      for (const [k, v] of Object.entries(w.regel ?? {})) this.regeln.set(k, (this.regeln.get(k) ?? 0) + v);
      const a = w.aktion && WISSEN.aktionen.find((x) => x.id === w.aktion);
      if (a) this.aktionen.push(a);
    }
    this.lageabhaengig = this.liste.some((x) => x.w.wenn) || this.regeln.has("gemeinsam") || this.regeln.has("verschieden");
  }

  has(id: string): boolean { return this.ids.has(id); }
  /** Summe einer Regel, 0 ohne das passende Wissen. */
  regel(name: string): number { return this.regeln.get(name) ?? 0; }

  /** Zusätzliche Wirkungen für einen Turm auf diesen Stufen; sie kommen nach allen Upgrades dran. */
  effekte(def: TowerDef, l: Levels, lage = ""): readonly EffectDef[] {
    if (this.leer) return KEINE;
    const k = def.id + l.A + "." + l.B + "." + l.C + lage;
    let e = this.effektCache.get(k);
    if (!e) this.effektCache.set(k, (e = this.liste.flatMap(({ w }) => (w.effekte && this.gilt(w, def, l, lage) ? w.effekte : []))));
    return e;
  }
  tempo(def: TowerDef, l: Levels, lage = ""): number {
    if (this.leer) return 1;
    const k = def.id + l.A + "." + l.B + "." + l.C + lage;
    let f = this.tempoCache.get(k);
    if (f === undefined) {
      f = 1;
      for (const { w } of this.liste) if (w.tempo && this.gilt(w, def, l, lage)) f *= w.tempo;
      if (lage.includes("gemeinsam")) f *= 1 + this.regel("gemeinsam");
      if (lage.includes("verschieden")) f *= 1 + this.regel("verschieden");
      this.tempoCache.set(k, f);
    }
    return f;
  }
  private gilt(w: WissenWirkung, def: TowerDef, l: Levels, lage: string): boolean {
    return passtTurm(w, def) && passtStufe(w, l) && (!w.wenn || lage.includes(w.wenn));
  }

  /** Preis eines Turms (ohne `stufe`) oder eines Upgrades. `schon`: verbrauchte Erstkäufe dieser Partie. */
  preis(basis: number, def: TowerDef, schon: readonly string[], pfad?: PathId, stufe?: number): WissenPreis {
    const erste: string[] = [];
    let p = basis;
    if (this.leer) return { preis: p, erste };
    let mal = 1, plus = 0;
    for (const { id, w } of this.liste) {
      if (stufe === undefined && w.gratis === def.id && !schon.includes(id)) return { preis: 0, erste: [id] };
      if (!w.preis || w.kraft || !passtTurm(w, def) || w.stufe !== undefined && (w.stufe !== stufe || (w.pfad && w.pfad !== pfad)) || (w.erster && schon.includes(id))) continue;
      // Ohne `stufe` gilt der Preis nur für den Turm selbst; „Militäraffen kosten weniger“ meint das Aufstellen
      if (w.stufe === undefined && stufe !== undefined) continue;
      mal *= w.preis.mal ?? 1; plus += w.preis.plus ?? 0;
      if (w.erster) erste.push(id);
    }
    if (mal !== 1) p = Math.round((p * mal) / 5) * 5;
    return { preis: Math.max(0, p + plus), erste };
  }

  /** Zuschlag beim Verkauf dieses Turms. */
  verkauf(def: TowerDef): number {
    let n = this.regel("verkauf");
    for (const { w } of this.liste) if (w.verkauf && passtTurm(w, def)) n += w.verkauf;
    return n;
  }
  /** Türme, die dieses Wissen auch ohne Freischaltung erlaubt. */
  erlaubt(turm: string): boolean { return this.liste.some(({ w }) => w.frei === turm); }
  /** Fähigkeit, die dieses Wissen den Türmen dieser Art gibt. */
  aktion(turm: string): WissenAktion | null { return this.aktionen.find((a) => a.turm === turm) ?? null; }

  /** Fähigkeit eines Turms mit allem, was das Wissen daran ändert. */
  faehigkeit<F extends AbilityDef>(def: TowerDef, f: F, nr: number, l: Levels): F {
    if (this.leer) return f;
    let je = this.faehigkeitCache.get(f);
    if (!je) this.faehigkeitCache.set(f, (je = new Map()));
    const k = nr + "/" + l.A + "." + l.B + "." + l.C;
    let r = je.get(k) as F | undefined;
    if (!r) {
      r = f;
      for (const { w } of this.liste) {
        if (!w.faehigkeit || !passtTurm(w, def) || (w.ab !== undefined && w.alle && def.held) || !passtStufe(w, l)) continue;
        if (w.faehigkeit !== true && !w.faehigkeit.includes(f.id)) continue;
        if (w.nr !== undefined && w.nr !== nr) continue;
        let wirkung = r.wirkung as Record<string, unknown>;
        for (const [pfad, a] of Object.entries(w.wirkung ?? {})) wirkung = aenderePfad(wirkung, pfad, a);
        if (w.dazu) wirkung = { ...wirkung, effekte: [...((wirkung.effekte as EffectDef[]) ?? []), ...w.dazu] };
        r = { ...r, dauer: rund(aendere(r.dauer, w.dauer)), abklingzeit: rund(Math.max(0, aendere(r.abklingzeit, w.abklingzeit))), wirkung: wirkung as F["wirkung"] };
      }
      je.set(k, r);
    }
    return r;
  }

  /** Werte einer Kraft (kraefte.ts) mit allem Kraftwissen. */
  kraftWerte(id: string, werte: Record<string, number>): Record<string, number> {
    let o: Record<string, unknown> = werte;
    for (const { w } of this.liste) if (w.kraft === id) for (const [k, a] of Object.entries(w.werte ?? {})) o = aenderePfad(o, k, a);
    return o as Record<string, number>;
  }
  kraftPreis(id: string, preis: number): number {
    let mal = 1;
    for (const { w } of this.liste) if (w.kraft === id && w.preis) preis = aendere(preis, w.preis); else if (w.kraft === "alle" && w.preis?.mal) mal *= w.preis.mal;
    return Math.max(1, Math.round(preis * mal));
  }
}
const KEINE: readonly EffectDef[] = [];
const rund = (x: number): number => Math.round(x * 100) / 100;

export const OHNE_WISSEN = new WissenStand([]);
const staende = new Map<string, WissenStand>();
/** Stand zu einer Liste von Wissen (gleiche Liste, gleiches Objekt). */
export function wissenStand(ids: readonly string[] | undefined): WissenStand {
  if (!ids?.length) return OHNE_WISSEN;
  const k = ids.join();
  let s = staende.get(k);
  if (!s) { if (staende.size > 40) staende.clear(); staende.set(k, (s = new WissenStand(ids))); }
  return s;
}
/** Nur bekannte Wissen, jedes höchstens einmal (Prüfung im Koop-Server und beim Laden). */
export const saubereWissen = (v: unknown): string[] => (Array.isArray(v) ? ALLE_WISSEN.filter((w) => v.includes(w.id)).map((w) => w.id) : []);

// ---------- Freischalten (reine Regeln, das Profil speichert nur Listen) ----------

/** Punkte, die in diesem Zweig stecken. */
export const punkteIm = (z: WissenZweig, frei: ReadonlySet<string>): number => z.wissen.reduce((n, w) => n + (frei.has(w.id) ? 1 : 0), 0);
export type WissenZustand = "frei" | "kaufbar" | "vorher" | "punkteZweig" | "keinPunkt" | "gebuehr";
/** Was fehlt noch, um dieses Wissen freizuschalten? `bezahlt`: Gebühren, die schon einmal bezahlt wurden. */
export function wissenZustand(id: string, frei: ReadonlySet<string>, punkte: number, affengeld: number, bezahlt: ReadonlySet<string>): WissenZustand {
  if (frei.has(id)) return "frei";
  const w = NACH_ID.get(id)!, z = zweigVon(id), zeile = z.zeilen[w.zeile - 1];
  if (w.vor && !(w.eins ? w.vor.some((v) => frei.has(v)) : w.vor.every((v) => frei.has(v)))) return "vorher";
  if (punkteIm(z, frei) < zeile.punkte) return "punkteZweig";
  if (punkte < 1) return "keinPunkt";
  return gebuehrFuer(id, bezahlt) > affengeld ? "gebuehr" : "kaufbar";
}
/** Einmalige Gebühr in Affengeld; einmal bezahlt, kostet das Wissen auch nach dem Zurücksetzen nichts mehr. */
export function gebuehrFuer(id: string, bezahlt: ReadonlySet<string>): number {
  const w = NACH_ID.get(id);
  return !w || bezahlt.has(id) ? 0 : zweigVon(id).zeilen[w.zeile - 1].gebuehr;
}
/** Wissenspunkte bis zu diesem Level (ab 30 je Level einer, ohne 33 und 36). */
export function punkteAusLevel(level: number): number {
  let n = 0;
  for (let l = WISSEN.abLevel; l <= Math.min(level, WISSEN.bisLevel); l++) if (!WISSEN.ohneLevel.includes(l)) n++;
  return n;
}
export { NULL as STUFE_NULL };
