// Profil (11.5, 16.1): Name, Level, XP, Türme, Affengeld, Helden, Affenwissen, Kräfte, Medaillen, Gesamtstatistik.
// Alles bleibt auf dem Gerät. Neuere Schema-Versionen werden nur gelesen, nie überschrieben.
import { addXp, gratisStufen, matchXp, offeneWahlen, stufenXp, turmReihe, woher, xpForLevel, xpPerMaster, type LevelState, type MatchXp, type OffeneWahl, type Unlock, type XpResult } from "@sim/progression";
import type { MapDifficultyDef, ModeDef, PathId, ProgressionFile, TowerDef } from "@sim/types";
import { ALL_MAPS } from "@sim/maps";
import gegner from "@data/enemies.json";
import { MAKELLOS, SPIELARTEN, affengeldFuer, kartenStand, neuOffen, siegeKarten, siegeNoetig, spielart, tagesLohn, turmErlaubt, xpFaktor, KARTENSTUFEN, type SpielartDef } from "@sim/spielarten";
import { ALLE_WISSEN, WISSEN, gebuehrFuer, punkteAusLevel, saubereWissen, wissenStand, wissenZustand, type WissenErfolg, type WissenStand, type WissenZustand } from "@sim/wissen";
import { KRAFT_MAX, kraftDef, kraftPreis, sauberesLager } from "@sim/kraefte";
import type { AffenWerte } from "@sim/stats";
import { AVATARE, BANNER, POST, TEILEN_MAX, bildPreis, istAvatar, istBanner, truheAm, type Ding, type PostDef } from "@sim/belohnungen";
import type { Store } from "./storage";

export const PROFILE_KEY = "profil";
/** 2: Turm-XP und dauerhaft freigeschaltete Upgrade-Stufen. 3: Affengeld, gekaufte Helden, Karten durch Siege. 4: Level bis 170, Affenwissen, Kräfte.
 *  5: Bild und Banner für Pokale, Post, Werte je Affe, Truhe ohne Startbananen. 6: Affen werden beim Aufstieg gewählt, sechs kommen aus der Geschenkbox. */
export const PROFILE_VERSION = 6;
export const NAME_MAX = 12;
export const DEFAULT_NAME = "Affenfreund";

export interface ProfileStats {
  partien: number;
  siege: number;
  niederlagen: number;
  aufgegeben: number;
  /** Zerstörte Hüllen über alle Partien. */
  huellen: number;
  /** Gespielte Zeit in Sekunden. */
  spielzeit: number;
  bosseBesiegt: number;
  /** Höchste erreichte Runde in einer Partie. */
  besteRunde: number;
  /** Gebaute Affen je Typ; bei Helden die Zahl der Partien. */
  turmNutzung: Record<string, number>;
  /** Was jeder Affe geleistet hat (seit Version 5): geplatzte Schichten, Schaden, verdiente Bananen. */
  affen: Record<string, AffenWerte>;
  /** Partien je Karte (für „Lieblingskarte“). */
  kartenNutzung: Record<string, number>;
}

export interface Profile {
  schemaVersion: number;
  name: string;
  level: number;
  /** XP im aktuellen Level (bzw. in der aktuellen Meisterstufe). */
  xp: number;
  /** Meisterstufen nach dem höchsten Level (rein kosmetisch). */
  meister: number;
  /** Datum der ersten Partie (ISO) oder null. */
  erstesSpiel: string | null;
  tutorialErledigt: boolean;
  /** Kontext-Hinweise (17.2), die schon gezeigt wurden – jeder erscheint nur einmal. */
  hinweise: string[];
  /** Gewählte und aus der Geschenkbox geholte Affen, in dieser Reihenfolge. Die Startaffen stehen nicht dabei. */
  tuerme: string[];
  /** Geschenkbox: für wen die geplatzten Ballons gerade zählen, Stand je Affe, fertige Affen vor dem Auspacken. */
  box: { wahl: string; ballons: Record<string, number>; auspacken: string[] };
  /** Türme mit „NEU“-Badge bis zum ersten Gebrauch, z. B. „turm:T05“. */
  neu: string[];
  /** Gewonnene Spielarten je Karte (Medaillen in der Kartenwahl). Die Standard-Spielart heißt wie ihre Schwierigkeit. */
  siegel: Record<string, string[]>;
  /** Karten, auf denen Schimpansen ohne Unterbrechung geschafft ist (schwarze Medaille). */
  makellos: string[];
  /** Im Koop gewonnene Spielarten je Karte (eigene Medaillen). */
  koopSiegel: Record<string, string[]>;
  /** Freies Spiel: höchste erreichte Runde je Karte. Fehlt in älteren Profilen. */
  rekorde: Record<string, number>;
  /** Affengeld: gibt es für Siege, bleibt für immer und kauft Helden. */
  affengeld: number;
  /** Gekaufte Helden (der erste ist immer dabei). */
  helden: string[];
  /** Selbst freigeschaltete Karten (Anfängerkarten sind immer offen). */
  kartenFrei: string[];
  stats: ProfileStats;
  /** Affenwissen: freigeschaltet, davon einzeln ausgeschaltet, schon einmal bezahlt (kostet nach dem Zurücksetzen keine Gebühr mehr), Hauptschalter. */
  wissen: { frei: string[]; aus: string[]; bezahlt: string[]; an: boolean };
  /** Erreichte Erfolge (jeder gibt Wissenspunkte) und die Zähler dazu, soweit sie nicht anderswo stehen. */
  erfolge: string[];
  zaehler: Record<string, number>;
  /** Vorrat an Kräften. */
  kraefte: Record<string, number>;
  /** Ballons, Luftschiffe und Bosse nach der ersten Begegnung (für die Meldung „Neuer Ballon“). Kennungen aus älteren Fassungen gibt es nicht mehr, sie fallen beim Laden weg. */
  werkbuch: Record<BuchTeil, string[]>;
  /** Boss-Kämpfe: höchste besiegte Stufe (1–5) je Kampf („boss-lych“, „boss-lych-elite“). */
  bossStufen: Record<string, number>;
  /** Turm-XP, die noch nicht ausgegeben ist, je Turmart. */
  turmXp: Record<string, number>;
  /** Freigeschaltete Stufen je Turmart (Pfad A, B, C). Fehlt ein Turm, gelten die Gratis-Stufen. */
  turmStufen: Record<string, [number, number, number]>;
  /** Gewählter Held; kommt in jede Partie mit. */
  held: string;
  /** Truhe im Dorf: wie oft schon geöffnet, wann zuletzt (Ortsdatum). */
  geschenk: { nr: number; letztes: string };
  /** Bild und Banner im Profil, dazu die mit Pokalen gekauften. */
  bild: string;
  banner: string;
  bilder: string[];
  /** Post: gelesene und weggeworfene Nachrichten. */
  post: { gelesen: string[]; weg: string[] };
  /** Was Freunde im Profil sehen: überhaupt etwas, und welche Werte (Kennungen aus store/werte.ts). */
  teilen: { an: boolean; werte: string[] };
  /** Koop-Tagesaufgabe: Datum des letzten belohnten Siegs und wie viele Tage es schon waren. */
  tagesaufgabe: { letzte: string; tage: number };
  /** Was der Spieler schon gesehen hat (Abzeichen „!“ im Hauptmenü, Teil 4, 7.1). Fehlt in älteren Profilen. */
  gesehen: { frei: string[]; kraefte: string[] };
}

const PFADE: PathId[] = ["A", "B", "C"];
/** Gruppe, zu der ein Gegner gehört (das Glied der Schlange hat keinen eigenen Eintrag). */
export type BuchTeil = "ballons" | "luftschiffe" | "bosse";
export const BUCH: ReadonlyMap<string, BuchTeil> = new Map([...gegner.ballons.filter((b) => b.id !== "glied").map((b): [string, BuchTeil] => [b.id, b.klasse === "luftschiff" ? "luftschiffe" : "ballons"]), ...gegner.bosse.map((b): [string, BuchTeil] => [b.id, "bosse"])]);
const ARTEN = SPIELARTEN.map((a) => a.id);

export function defaultProfile(rand: () => number = Math.random): Profile {
  // „Affenfreund“ hat 11 Zeichen: eine Ziffer passt noch in die 12 Zeichen des Namens.
  const n = 1 + Math.floor(Math.max(0, Math.min(0.999, rand())) * 9);
  return {
    schemaVersion: PROFILE_VERSION,
    name: DEFAULT_NAME + n,
    level: 1, xp: 0, meister: 0,
    erstesSpiel: null,
    tutorialErledigt: false,
    hinweise: [],
    tuerme: [], box: { wahl: "", ballons: {}, auspacken: [] },
    neu: [],
    siegel: {}, makellos: [], koopSiegel: {}, rekorde: {}, affengeld: 0, helden: [],
    kartenFrei: [],
    stats: { partien: 0, siege: 0, niederlagen: 0, aufgegeben: 0, huellen: 0, spielzeit: 0, bosseBesiegt: 0, besteRunde: 0, turmNutzung: {}, affen: {}, kartenNutzung: {} },
    wissen: { frei: [], aus: [], bezahlt: [], an: true }, erfolge: [], zaehler: {}, kraefte: {},
    werkbuch: { ballons: [], luftschiffe: [], bosse: [] }, bossStufen: {},
    turmXp: {}, turmStufen: {}, held: "H01", geschenk: { nr: 0, letztes: "" }, tagesaufgabe: { letzte: "", tage: 0 },
    bild: AVATARE[0].id, banner: BANNER[0].id, bilder: [], post: { gelesen: [], weg: [] }, teilen: { an: true, werte: ["partien", "siege", "runde", "platzer"] },
    gesehen: { frei: [], kraefte: [] },
  };
}

/** Steuerzeichen, unsichtbare Zeichen und Richtungswechsel (Code-Punkte statt Escapes, damit nichts verrutscht). */
function badChar(c: number): boolean {
  return c < 0x20 || (c >= 0x7f && c <= 0x9f) || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || (c >= 0x2066 && c <= 0x2069) || c === 0xfeff;
}

/** Name säubern: keine Steuerzeichen, Leerraum zusammengefasst, höchstens 12 Zeichen. Leer → null. */
export function sanitizeName(raw: string): string | null {
  const clean = [...String(raw)].filter((ch) => !badChar(ch.codePointAt(0)!)).join("").replace(/\s+/g, " ").trim();
  const s = [...clean].slice(0, NAME_MAX).join("").trim();
  return s ? s : null;
}

const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): number | null =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : null;
const strList = (v: unknown, ok: (s: string) => boolean): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && ok(x)))] : [];
const countMap = (v: unknown, ok: (s: string) => boolean): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === "object") for (const [k, n] of Object.entries(v)) { const i = int(n); if (ok(k) && i !== null && i > 0) out[k] = i; }
  return out;
};

/** Kalendertag am Ort des Spielers, z. B. „2026-12-23“. */
export function ortsdatum(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

/** Übernimmt jeden gültigen Wert; Unbrauchbares bleibt beim Standard. */
function merge(base: Profile, raw: Record<string, unknown>, maxLevel: number): Profile {
  const out = structuredClone(base);
  const name = typeof raw.name === "string" ? sanitizeName(raw.name) : null;
  if (name) out.name = name;
  out.level = int(raw.level, 1, maxLevel) ?? 1;
  out.xp = int(raw.xp) ?? 0;
  out.meister = out.level >= maxLevel ? int(raw.meister) ?? 0 : 0;
  out.erstesSpiel = typeof raw.erstesSpiel === "string" && !Number.isNaN(Date.parse(raw.erstesSpiel)) ? raw.erstesSpiel : null;
  out.tutorialErledigt = raw.tutorialErledigt === true;
  out.hinweise = strList(raw.hinweise, (s) => /^[a-z][A-Za-z0-9_]{1,40}$/.test(s)).slice(0, 200);
  const turm = (s: string) => /^T\d\d$/.test(s), bx = (raw.box && typeof raw.box === "object" ? raw.box : {}) as Record<string, unknown>;
  out.tuerme = strList(raw.tuerme, turm);
  out.box = { wahl: typeof bx.wahl === "string" && turm(bx.wahl) && !out.tuerme.includes(bx.wahl) ? bx.wahl : "", ballons: countMap(bx.ballons, turm), auspacken: strList(bx.auspacken, (s) => out.tuerme.includes(s)) };
  out.neu = strList(raw.neu, (s) => /^turm:T\d\d$/.test(s));
  for (const k of ["siegel", "koopSiegel"] as const) {
    if (!raw[k] || typeof raw[k] !== "object") continue;
    for (const [map, list] of Object.entries(raw[k] as Record<string, unknown>)) {
      const modes = strList(list, (s) => !!spielart(s)?.medaille);
      if (/^M\d\d$/.test(map) && modes.length) out[k][map] = modes;
    }
  }
  out.makellos = strList(raw.makellos, (s) => !!out.siegel[s]?.includes(MAKELLOS));
  out.rekorde = countMap(raw.rekorde, (s) => /^M\d\d$/.test(s));
  out.affengeld = int(raw.affengeld) ?? 0;
  out.helden = strList(raw.helden, (s) => /^H\d\d$/.test(s));
  out.kartenFrei = strList(raw.kartenFrei, (s) => /^M\d\d$/.test(s));
  const st = (raw.stats && typeof raw.stats === "object" ? raw.stats : {}) as Record<string, unknown>;
  for (const k of ["partien", "siege", "niederlagen", "aufgegeben", "huellen", "spielzeit", "bosseBesiegt", "besteRunde"] as const) out.stats[k] = int(st[k]) ?? 0;
  out.stats.turmNutzung = countMap(st.turmNutzung, (s) => /^[TH]\d\d$/.test(s));
  if (st.affen && typeof st.affen === "object") for (const [id, w] of Object.entries(st.affen)) if (/^[TH]\d\d$/.test(id) && Array.isArray(w)) out.stats.affen[id] = [0, 1, 2].map((i) => int(w[i]) ?? 0) as AffenWerte;
  out.stats.kartenNutzung = countMap(st.kartenNutzung, (s) => /^M\d\d$/.test(s));
  const wb = (raw.werkbuch && typeof raw.werkbuch === "object" ? raw.werkbuch : {}) as Record<string, unknown>;
  for (const t of ["ballons", "luftschiffe", "bosse"] as const) out.werkbuch[t] = strList(wb[t], (s) => BUCH.get(s) === t);
  out.bossStufen = countMap(raw.bossStufen, (s) => !!spielart(s)?.regeln?.boss);
  for (const k of Object.keys(out.bossStufen)) out.bossStufen[k] = Math.min(5, out.bossStufen[k]);
  out.turmXp = countMap(raw.turmXp, (s) => /^T\d\d$/.test(s));
  if (raw.turmStufen && typeof raw.turmStufen === "object") {
    for (const [id, v] of Object.entries(raw.turmStufen as Record<string, unknown>)) {
      if (/^T\d\d$/.test(id) && Array.isArray(v) && v.length === 3) out.turmStufen[id] = v.map((n) => int(n, 0, 5) ?? 0) as [number, number, number];
    }
  }
  if (typeof raw.held === "string" && /^H\d\d$/.test(raw.held)) out.held = raw.held;
  const gs = (raw.geschenk && typeof raw.geschenk === "object" ? raw.geschenk : {}) as Record<string, unknown>;
  const ta = (raw.tagesaufgabe && typeof raw.tagesaufgabe === "object" ? raw.tagesaufgabe : {}) as Record<string, unknown>;
  out.tagesaufgabe = { letzte: typeof ta.letzte === "string" && /^\d{4}-\d\d-\d\d$/.test(ta.letzte) ? ta.letzte : "", tage: int(ta.tage) ?? 0 };
  out.geschenk = { nr: int(gs.nr) ?? 0, letztes: typeof gs.letztes === "string" && /^\d{4}-\d\d-\d\d$/.test(gs.letztes) ? gs.letztes : "" };
  out.bilder = strList(raw.bilder, (s) => !!bildPreis(s));
  if (istAvatar(raw.bild) && (!bildPreis(raw.bild) || out.bilder.includes(raw.bild))) out.bild = raw.bild;
  if (istBanner(raw.banner) && (!bildPreis(raw.banner) || out.bilder.includes(raw.banner))) out.banner = raw.banner;
  const po = (raw.post && typeof raw.post === "object" ? raw.post : {}) as Record<string, unknown>, tl = (raw.teilen && typeof raw.teilen === "object" ? raw.teilen : null) as Record<string, unknown> | null;
  out.post = { gelesen: strList(po.gelesen, (s) => POST.some((x) => x.id === s)), weg: strList(po.weg, (s) => POST.some((x) => x.id === s)) };
  if (tl) out.teilen = { an: tl.an !== false, werte: strList(tl.werte, (s) => /^[a-zA-Z0-9]{2,20}$/.test(s)).slice(0, TEILEN_MAX) };
  // Profile von vor Teil 4 haben das Feld nicht: Bekanntes gilt als gesehen, damit nicht alles auf einmal blinkt
  const ge = raw.gesehen && typeof raw.gesehen === "object" ? raw.gesehen as Record<string, unknown> : null;
  const wi = (raw.wissen && typeof raw.wissen === "object" ? raw.wissen : {}) as Record<string, unknown>;
  out.wissen = { frei: saubereWissen(wi.frei), aus: saubereWissen(wi.aus), bezahlt: saubereWissen(wi.bezahlt), an: wi.an !== false };
  out.erfolge = strList(raw.erfolge, (s) => WISSEN.erfolge.some((e) => e.id === s));
  out.zaehler = countMap(raw.zaehler, (s) => WISSEN.erfolge.some((e) => e.zaehler === s));
  out.kraefte = sauberesLager(raw.kraefte);
  out.gesehen.kraefte = strList(ge?.kraefte, (s) => !!kraftDef(s));
  out.gesehen.frei = strList(ge?.frei, (s) => /^turm:T\d\d$/.test(s)).filter((k) => out.neu.includes(k));
  return out;
}

/** Höchstes Level bis Version 3. */
const ALTES_MAX = 50;
/** Bis Version 5 kam jeder Affe fest mit einem Level (nur noch für das Anheben alter Profile). */
const ALTE_LEVEL: Record<string, number> = { T01: 1, T02: 1, T21: 1, T15: 1, T03: 3, T19: 5, T28: 6, T14: 7, T18: 9, T16: 11, T27: 13, T05: 15, T20: 17, T22: 19, T12: 21, T26: 23, T17: 25, T10: 27, T25: 29, T13: 31, T08: 33, T04: 35, T11: 37, T23: 39, T09: 41, T07: 43, T06: 45 };
/** Ältere Versionen schrittweise anheben. Version 1 ist die erste. */
const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => Record<string, unknown>> = {
  // Bestandsschutz: Wer schon gespielt hat, behält alle Upgrades der Türme, die er bis dahin hatte.
  1: (raw) => {
    const stats = raw.stats as Record<string, unknown> | undefined, level = int(raw.level, 1) ?? 1;
    const gespielt = level > 1 || (int(raw.xp) ?? 0) > 0 || (int(stats?.partien) ?? 0) > 0;
    return gespielt ? { ...raw, turmStufen: Object.fromEntries(Object.entries(ALTE_LEVEL).filter(([, l]) => l <= level).map(([id]) => [id, [5, 5, 5]])) } : raw;
  },
  // Bestandsschutz: Helden kamen früher mit Level 8 und 18, Karten mit dem Level. Wer sie hatte, behält sie; Siege von früher zahlen ihr Affengeld nach.
  2: (raw) => {
    const level = int(raw.level, 1) ?? 1, siege = (raw.siegel ?? {}) as Record<string, unknown>, st = raw.stats as Record<string, unknown> | undefined;
    const gewonnen = ALL_MAPS.flatMap((m) => strList(siege[m.id], (s) => !!spielart(s)?.medaille).map((s) => affengeldFuer(spielart(s)!, m.schwierigkeit, false)));
    const gespielt = Object.keys(countMap(st?.kartenNutzung, (s) => /^M\d\d$/.test(s)));
    return {
      ...raw, affengeld: gewonnen.reduce((a, b) => a + b, 0), helden: [...(level >= 8 ? ["H02"] : []), ...(level >= 18 ? ["H03"] : [])],
      kartenFrei: [...strList(raw.kartenFrei, () => true), ...gespielt, ...Object.keys(siege)],
    };
  },
  // Früher war bei Level 50 Schluss, danach zählten Meisterstufen. Sie sind jetzt die Level ab 51.
  3: (raw) => {
    const level = int(raw.level, 1) ?? 1, meister = int(raw.meister) ?? 0;
    return level < ALTES_MAX ? { ...raw, meister: 0 } : { ...raw, level: Math.min(WISSEN.bisLevel, ALTES_MAX + meister), meister: Math.max(0, ALTES_MAX + meister - WISSEN.bisLevel) };
  },
  // Startbananen gibt es nicht mehr: Was noch in der Truhe lag, wird zu Affengeld.
  4: (raw) => ({ ...raw, affengeld: (int(raw.affengeld) ?? 0) + Math.round((int((raw.geschenk as Record<string, unknown> | undefined)?.bananen, 0, 600) ?? 0) / 5) }),
  // Affen werden jetzt gewählt: Level, XP und gekaufte Upgrades bleiben, die Affen sucht man sich passend zum Level neu aus.
  5: (raw) => (Array.isArray(raw.tuerme) ? raw : { ...raw, tuerme: [], neu: [] }),
};

export type ProfileLoad = { profile: Profile; hinweis?: string; schreibgeschuetzt?: boolean };

export function migrateProfile(raw: unknown, base: Profile, maxLevel: number): ProfileLoad {
  if (raw === null || raw === undefined) return { profile: base };
  if (typeof raw !== "object" || Array.isArray(raw)) return { profile: base, hinweis: "Dein Profil war beschädigt. Lianenwerk hat ein neues angelegt." };
  let obj = raw as Record<string, unknown>;
  let ver = typeof obj.schemaVersion === "number" ? obj.schemaVersion : 0;
  if (ver > PROFILE_VERSION) {
    return { profile: merge(base, obj, maxLevel), hinweis: "Dein Profil stammt aus einer neueren Version von Lianenwerk. Es wird gelesen, aber nicht verändert, bis du das Spiel aktualisierst.", schreibgeschuetzt: true };
  }
  while (ver < PROFILE_VERSION) {
    const step = MIGRATIONS[ver];
    if (step) obj = step(obj);
    ver++;
  }
  return { profile: merge(base, obj, maxLevel) };
}

/** Zusammenfassung einer beendeten Partie (aus der Statistik der Simulation). */
export interface MatchSummary {
  mapId: string;
  modus: ModeDef["id"];
  /** Spielart; fehlt = Standard der Schwierigkeit. */
  art?: string;
  /** Ohne Unterbrechung gespielt, also weder fortgesetzt noch eine Runde wiederholt. */
  makellos?: boolean;
  kartenSchwierigkeit: MapDifficultyDef["id"];
  ergebnis: "sieg" | "niederlage" | "aufgegeben";
  /** Vollständig geschaffte Runden, für die es noch keine XP gab. */
  runden: number;
  /** Erreichte Runde (für „beste Runde“). */
  erreicht: number;
  dauer: number;
  huellen: number;
  /** Selbst gebaute Affen je Typ, der Held zählt einmal je Partie. */
  gebaut: Record<string, number>;
  /** Leistung der eigenen Affen in dieser Partie. */
  affen?: Record<string, AffenWerte>;
  bosseBesiegt: string[];
  spieler: number;
  /** Für Erfolge: geplatzte Fortified-Ballons und Luftschiffe, Türme gleichzeitig, verschickte Bananen. */
  zaehe?: number;
  meiste?: number;
  gesendet?: number;
  /** Ganze Partie seit dem Anfang: alle gebauten Türme samt Held (Wiederholungen eingeschlossen). */
  gebautGesamt?: number;
}

export interface MatchReward {
  /** Neu erreichte Erfolge mit Wissenspunkten. */
  erfolge?: WissenErfolg[];
  xp: MatchXp;
  stufen: XpResult;
  /** Medaille neu gewonnen (Karte + Spielart). */
  neuesSiegel: boolean;
  /** Schimpansen ohne Unterbrechung: schwarze Medaille. */
  schwarz?: boolean;
  /** Affengeld für den Sieg. */
  affengeld: number;
  /** Tagesaufgabe: Es war der erste Sieg des Tages. */
  tagesziel?: boolean;
  /** Spielarten, die auf dieser Karte jetzt offen sind. */
  neueArten: SpielartDef[];
  /** Kartenstufe, die mit diesem Sieg aufgeht. */
  neueStufe: MapDifficultyDef["id"] | null;
  /** Geschenkbox: Fortschritt des ausgewählten Affen in dieser Partie. */
  box?: BoxSchritt;
  /** Freies Spiel: Rekord dieser Karte nach der Partie und ob er in dieser Partie gefallen ist. */
  rekord?: { runde: number; neu: boolean };
}

/** So weit kam ein Affe der Geschenkbox durch eine Partie. */
export interface BoxSchritt { id: string; vorher: number; nachher: number; ziel: number; fertig: boolean }

/** Ende eines freien Spiels. */
export interface FreiSummary {
  mapId: string;
  modus: ModeDef["id"];
  /** Spielart; ihre Regeln und ihr XP-Zuschlag gelten im freien Spiel weiter. */
  art?: string;
  kartenSchwierigkeit: MapDifficultyDef["id"];
  spieler: number;
  /** Geschaffte Runden, für die es noch keine XP gab. */
  runden: number;
  erreicht: number;
  dauer: number;
  huellen: number;
  /** In dieser Partie schon ausgezahltes Affengeld und ob der Rekord gefallen ist (für die Anzeige). */
  affengeld: number;
  rekordNeu: boolean;
  zaehe?: number;
  gebaut?: Record<string, number>;
  affen?: Record<string, AffenWerte>;
}

/** Belohnung ohne alles (Freispiel, Sandkasten). */
export const leereBelohnung = (s: LevelState): MatchReward => ({
  xp: { basis: 0, rundenXp: 0, siegXp: 0, modusFaktor: 1, kartenFaktor: 1, koopFaktor: 1, artFaktor: 1, gesamt: 0 },
  stufen: { vorher: s, nachher: s, schritte: [] }, neuesSiegel: false, affengeld: 0, neueArten: [], neueStufe: null,
});

/** Einträge aller Listen zusammen (Medaillen über alle Karten). */
export const zaehleListen = (x: Record<string, string[]>): number => Object.values(x).reduce((n, l) => n + l.length, 0);
/** Im Koop zählen für die Geschenkbox nur die Ballons, die eigene Affen platzen. */
const eigeneBallons = (m: Pick<FreiSummary, "affen">): number => Object.values(m.affen ?? {}).reduce((n, w) => n + w[0], 0);
/** Gebaute Affen und ihre Leistung in die Gesamtstatistik übernehmen. */
function zaehleAffen(st: ProfileStats, m: Pick<FreiSummary, "gebaut" | "affen">): void {
  for (const [id, n] of Object.entries(m.gebaut ?? {})) if (n > 0) st.turmNutzung[id] = (st.turmNutzung[id] || 0) + n;
  for (const [id, w] of Object.entries(m.affen ?? {})) { const alt = st.affen[id] ?? [0, 0, 0], neu = alt.map((x, i) => x + Math.max(0, Math.round(w[i]))) as AffenWerte; if (neu.some((x) => x > 0)) st.affen[id] = neu; }
}

/** Schlüssel eines Affen in `neu` und `gesehen.frei`. */
const neuKey = (id: string): string => "turm:" + id;

export class ProfileStore {
  private p: Profile;
  private readOnly = false;
  private subs = new Set<(p: Profile) => void>();
  /** `?unlockall=1`: alles frei, nur für diese Sitzung (11.6). */
  unlockAll = false;
  hinweis?: string;

  constructor(private store: Store, private base: () => Profile, readonly pr: ProgressionFile, readonly table: Unlock[]) {
    const r = migrateProfile(store.read(PROFILE_KEY), base(), pr.maxLevel);
    this.p = r.profile;
    this.readOnly = !!r.schreibgeschuetzt;
    this.hinweis = r.hinweis;
    // Erfolge, die mit alten Spielständen schon erreicht sind, zählen sofort
    this.pruefeErfolge();
  }

  get value(): Readonly<Profile> { return this.p; }
  get levelState(): LevelState { return { level: this.p.level, xp: this.p.xp, meister: this.p.meister }; }
  get readonly(): boolean { return this.readOnly; }

  subscribe(fn: (p: Profile) => void): () => void { this.subs.add(fn); return () => this.subs.delete(fn); }

  // ---------- Affen ----------

  /** Ist dieser Turm freigeschaltet? */
  isUnlocked(id: string): boolean { return this.unlockAll || this.pr.tuerme.start.includes(id) || this.p.tuerme.includes(id); }
  /** Auf welchem Weg und ab welchem Level ein fehlender Affe zu haben ist. */
  woher(id: string): ReturnType<typeof woher> { return woher(this.pr, id, this.p.tuerme); }
  /** Platz eines Affen in Affenmenü, Leiste und Auswahl. */
  rang(id: string): number { return turmReihe(this.pr).indexOf(id); }
  /** Wahlen, die noch ausstehen, die älteste zuerst. */
  get offeneWahlen(): OffeneWahl[] { return this.unlockAll || this.readOnly ? [] : offeneWahlen(this.pr, this.p.level, this.p.tuerme); }
  /** Was in diesen Gruppen als Nächstes dazukommt: die nächste Wahl mit ihrem Level, sonst die Geschenkbox, sonst nichts. */
  naechsteWahl(gruppen: readonly TowerDef["kategorie"][]): { gruppe: TowerDef["kategorie"]; level: number } | "box" | null {
    for (const w of this.pr.tuerme.wahlen) if (gruppen.includes(w.gruppe)) { const fehlt = w.tuerme.find((t) => !this.p.tuerme.includes(t)); if (fehlt) return { gruppe: w.gruppe, level: this.woher(fehlt).level }; }
    return this.boxAffen.some((id) => !this.p.tuerme.includes(id)) ? "box" : null;
  }
  /** Erlaubt eine Spielart nur Affen, von denen man noch keinen hat? Dann die Wahl, die den ersten bringt. */
  fehltFuer(tuerme: readonly TowerDef[], modus: ModeDef): { gruppe: TowerDef["kategorie"]; level: number } | null {
    const da = tuerme.filter((t) => turmErlaubt(modus, t)), w = da.some((t) => this.isUnlocked(t.id)) ? null : this.naechsteWahl([...new Set(da.map((t) => t.kategorie))]);
    return w === "box" ? null : w;
  }
  /** Affen einer ausstehenden Wahl nehmen. False, wenn er gerade nicht zur Auswahl steht. */
  waehleTurm(id: string): boolean {
    if (!this.offeneWahlen.some((w) => w.affen.includes(id))) return false;
    this.p = { ...this.p, ...this.mitTurm(this.p, id) };
    this.save();
    return true;
  }
  private mitTurm(p: Profile, id: string): Pick<Profile, "tuerme" | "neu"> { return { tuerme: [...p.tuerme, id], neu: [...p.neu.filter((k) => k !== neuKey(id)), neuKey(id)] }; }

  // ---------- Geschenkbox ----------

  get boxOffen(): boolean { return this.unlockAll || this.p.level >= this.pr.tuerme.box.abLevel; }
  get boxAffen(): string[] { return Object.keys(this.pr.tuerme.box.ballons); }
  /** Stand eines Affen: geplatzte und nötige Ballons. */
  boxStand(id: string): { n: number; ziel: number; k: number } {
    const ziel = this.pr.tuerme.box.ballons[id] ?? 1, n = this.p.tuerme.includes(id) ? ziel : Math.min(ziel, this.p.box.ballons[id] ?? 0);
    return { n, ziel, k: n / ziel };
  }
  /** Für diesen Affen zählen ab jetzt alle geplatzten Ballons. Der Stand der anderen bleibt. */
  waehleBox(id: string): boolean {
    if (!this.boxOffen || !(id in this.pr.tuerme.box.ballons) || this.isUnlocked(id)) return false;
    if (this.p.box.wahl !== id) { this.p = { ...this.p, box: { ...this.p.box, wahl: id } }; this.save(); }
    return true;
  }
  /** Affen der Geschenkbox sofort mit Affengeld holen. */
  kaufeBox(id: string): boolean {
    const { preis, ballons } = this.pr.tuerme.box;
    if (!this.boxOffen || this.readOnly || !(id in ballons) || this.isUnlocked(id) || this.p.affengeld < preis) return false;
    const b = this.p.box;
    this.p = { ...this.p, ...this.mitTurm(this.p, id), affengeld: this.p.affengeld - preis, box: { ...b, wahl: b.wahl === id ? "" : b.wahl } };
    this.save();
    return true;
  }
  /** Wartet in der Geschenkbox etwas: ein fertiger Affe oder die Frage, für wen die Ballons zählen sollen? */
  get boxWartet(): boolean { return !this.unlockAll && this.boxOffen && (this.p.box.auspacken.length > 0 || (!this.p.box.wahl && this.boxAffen.some((id) => !this.isUnlocked(id)))); }
  /** Fertiger Affe wurde gezeigt. */
  ausgepackt(id: string): void {
    if (!this.p.box.auspacken.includes(id)) return;
    this.p = { ...this.p, box: { ...this.p.box, auspacken: this.p.box.auspacken.filter((x) => x !== id) } };
    this.save();
  }
  /** Geplatzte Ballons einer Partie dem ausgewählten Affen gutschreiben; ist er voll, gehört er dem Spieler. */
  private fuelleBox(p: Profile, ballons: number): BoxSchritt | undefined {
    const id = p.box.wahl, ziel = this.pr.tuerme.box.ballons[id], n = Math.max(0, Math.floor(ballons));
    if (!ziel || !n || p.tuerme.includes(id)) return undefined;
    const vorher = Math.min(ziel, p.box.ballons[id] ?? 0), nachher = Math.min(ziel, vorher + n), fertig = nachher >= ziel;
    p.box.ballons[id] = nachher;
    if (fertig) { Object.assign(p, this.mitTurm(p, id)); p.box.wahl = ""; p.box.auspacken.push(id); }
    return { id, vorher, nachher, ziel, fertig };
  }

  // ---------- Karten ----------

  /** Ist die Karte offen (Anfängerkarte oder selbst freigeschaltet)? */
  karteOffen(id: string): boolean { const m = ALL_MAPS.find((x) => x.id === id); return !!m && (this.unlockAll || kartenStand(m, this.p.siegel, this.p.kartenFrei) === "offen"); }
  /** Wartet eine Karte darauf, mit einem Tipp freigeschaltet zu werden? */
  get karteWartet(): boolean { return !this.unlockAll && ALL_MAPS.some((m) => kartenStand(m, this.p.siegel, this.p.kartenFrei) === "bereit"); }
  /** Im Koop öffnen auch gemeinsame Siege die nächste Spielart. */
  artOffenKoop(mapId: string, a: SpielartDef): boolean { return this.artOffen(mapId, a) || !!this.p.koopSiegel[mapId]?.includes(a.braucht!); }
  artOffen(mapId: string, a: SpielartDef): boolean { return this.unlockAll || !a.braucht || !!this.p.siegel[mapId]?.includes(a.braucht); }

  /** Schaltet eine Karte mit genug Siegen dauerhaft frei. */
  karteFreischalten(id: string): void {
    if (this.p.kartenFrei.includes(id)) return;
    this.p = { ...this.p, kartenFrei: [...this.p.kartenFrei, id] };
    this.save();
  }

  isNew(id: string): boolean { return this.p.neu.includes(neuKey(id)); }

  heldPreis(id: string): number { return this.pr.heldenPreis[id] ?? 0; }
  hatHeld(id: string): boolean { return id in this.pr.heldenPreis && (this.unlockAll || !this.heldPreis(id) || this.p.helden.includes(id)); }
  /** Reicht das Affengeld für einen Helden, der noch fehlt? */
  get heldBezahlbar(): boolean { return Object.keys(this.pr.heldenPreis).some((id) => !this.hatHeld(id) && this.p.affengeld >= this.heldPreis(id)); }
  /** Held für immer kaufen. False, wenn das Affengeld nicht reicht oder er schon da ist. */
  kaufeHeld(id: string): boolean {
    if (!(id in this.pr.heldenPreis) || this.hatHeld(id) || this.p.affengeld < this.heldPreis(id)) return false;
    this.p = { ...this.p, affengeld: this.p.affengeld - this.heldPreis(id), helden: [...this.p.helden, id].sort() };
    this.save();
    return true;
  }
  /** Entwicklermenü: Affengeld gutschreiben. */
  gibAffengeld(n: number): void { this.p = { ...this.p, affengeld: Math.max(0, this.p.affengeld + Math.round(n)) }; this.save(); }

  /** Held für die nächste Partie. Ein noch gesperrter (z. B. nach einem Import) fällt auf den ersten zurück. */
  get held(): string { return this.hatHeld(this.p.held) ? this.p.held : "H01"; }
  waehleHeld(id: string): boolean {
    if (!this.hatHeld(id)) return false;
    if (this.p.held !== id) { this.p = { ...this.p, held: id }; this.save(); }
    return true;
  }

  /** XP im aktuellen Level (oder in der Meisterstufe): Stand, Ziel und Anteil für den Balken. */
  get xpStand(): { xp: number; ziel: number; k: number; meister: boolean } {
    const meister = this.p.level >= this.pr.maxLevel, ziel = meister ? xpPerMaster(this.pr) : xpForLevel(this.pr, this.p.level);
    return { xp: this.p.xp, ziel, k: Math.max(0, Math.min(1, this.p.xp / ziel)), meister };
  }

  /** Dauerhaft freigeschaltete Stufen eines Turms je Pfad. */
  stufen(id: string): Record<PathId, number> {
    const g = this.unlockAll ? 5 : gratisStufen(this.pr), s = this.p.turmStufen[id];
    return { A: Math.max(g, s?.[0] ?? 0), B: Math.max(g, s?.[1] ?? 0), C: Math.max(g, s?.[2] ?? 0) };
  }
  turmXp(id: string): number { return this.p.turmXp[id] || 0; }
  stufeXp(def: TowerDef, p: PathId, stufe: number): number { return stufenXp(this.pr, def, p, stufe); }

  /** Reicht die Turm-XP für mindestens eine nächste Stufe? */
  kannAufwerten(def: TowerDef): boolean {
    const frei = this.stufen(def.id), xp = this.turmXp(def.id);
    return PFADE.some((p) => frei[p] < 5 && xp >= this.stufeXp(def, p, frei[p] + 1));
  }

  /** So viele Turm-XP kostet es, diesen Pfad bis zu dieser Stufe zu öffnen (0 = schon frei). Mitspieler können einen Turm weiter ausbauen, als man selbst darf. */
  fehltXp(def: TowerDef, p: PathId, bis: number): number {
    let n = 0;
    for (let k = this.stufen(def.id)[p] + 1; k <= bis; k++) n += this.stufeXp(def, p, k);
    return n;
  }

  /** Einen Pfad bis zu dieser Stufe mit Turm-XP freischalten. False, wenn die XP nicht reichen oder die Stufe schon offen ist. */
  schalteStufeFrei(def: TowerDef, p: PathId, bis = this.stufen(def.id)[p] + 1): boolean {
    const frei = this.stufen(def.id), xp = this.turmXp(def.id);
    if (bis > 5 || bis <= frei[p]) return false;
    const n = this.fehltXp(def, p, bis);
    if (xp < n) return false;
    frei[p] = bis;
    this.p = { ...this.p, turmXp: { ...this.p.turmXp, [def.id]: xp - n }, turmStufen: { ...this.p.turmStufen, [def.id]: [frei.A, frei.B, frei.C] } };
    this.save();
    return true;
  }

  /** Turm-XP einer geschafften Runde gutschreiben. Voll ausgebaute Türme brauchen keine mehr. */
  gibTurmXp(plus: Record<string, number>): void {
    const turmXp = { ...this.p.turmXp };
    for (const [id, n] of Object.entries(plus)) {
      const s = this.p.turmStufen[id];
      if (n > 0 && !(s && s.every((k) => k >= 5))) turmXp[id] = (turmXp[id] || 0) + Math.round(n);
    }
    this.p = { ...this.p, turmXp };
    this.save();
  }

  // ---------- Affenwissen ----------

  /** Wissenspunkte aus Leveln und Erfolgen; mit `?unlockall=1` genug für alles. */
  get punkteGesamt(): number { return this.unlockAll ? ALLE_WISSEN.length : punkteAusLevel(this.p.level) + WISSEN.erfolge.reduce((n, e) => n + (this.p.erfolge.includes(e.id) ? e.punkte : 0), 0); }
  /** Noch nicht ausgegebene Wissenspunkte. */
  get punkteFrei(): number { return Math.max(0, this.punkteGesamt - this.p.wissen.frei.length); }
  hatWissen(id: string): boolean { return this.p.wissen.frei.includes(id); }
  wissenAn(id: string): boolean { return this.hatWissen(id) && !this.p.wissen.aus.includes(id); }
  /** Wissen, das in der nächsten Partie wirkt. */
  get aktivesWissen(): string[] { return this.p.wissen.an ? this.p.wissen.frei.filter((id) => !this.p.wissen.aus.includes(id)) : []; }
  get wissenStand(): WissenStand { return wissenStand(this.aktivesWissen); }
  wissenGebuehr(id: string): number { return gebuehrFuer(id, new Set(this.p.wissen.bezahlt)); }
  wissenZustand(id: string): WissenZustand { return wissenZustand(id, new Set(this.p.wissen.frei), this.punkteFrei, this.p.affengeld, new Set(this.p.wissen.bezahlt)); }
  /** Lässt sich gerade etwas freischalten? (rotes „!“ am Knopf WISSEN) */
  get wissenBereit(): boolean { return this.punkteFrei > 0 && ALLE_WISSEN.some((w) => this.wissenZustand(w.id) === "kaufbar"); }
  /** Wissen mit einem Punkt und, falls nötig, der einmaligen Gebühr freischalten. */
  kaufeWissen(id: string, militaer: readonly string[] = []): boolean {
    if (this.wissenZustand(id) !== "kaufbar") return false;
    const n = this.wissenGebuehr(id), w = this.p.wissen, zuerst = !w.bezahlt.includes(id);
    this.p = { ...this.p, affengeld: this.p.affengeld - n, wissen: { ...w, frei: saubereWissen([...w.frei, id]), bezahlt: saubereWissen([...w.bezahlt, id]) } };
    // „Elite Military Training“ schenkt den Militäraffen einmalig XP, auch nach dem Zurücksetzen nur einmal
    if (zuerst && wissenStand([id]).regel("militaerXp")) this.gibTurmXp(Object.fromEntries(militaer.map((t) => [t, 1000])));
    this.save();
    return true;
  }
  /** Ein Wissen kostenlos aus- oder einschalten. */
  schalteWissen(id: string): void {
    if (!this.hatWissen(id)) return;
    const w = this.p.wissen;
    this.p = { ...this.p, wissen: { ...w, aus: w.aus.includes(id) ? w.aus.filter((x) => x !== id) : [...w.aus, id] } };
    this.save();
  }
  schalteWissenGanz(an: boolean): void { this.p = { ...this.p, wissen: { ...this.p.wissen, an } }; this.save(); }
  /** Alle Punkte zurückholen. Kostet Affengeld; schon bezahlte Gebühren bleiben bezahlt. */
  setzeWissenZurueck(): boolean {
    if (!this.p.wissen.frei.length || this.p.affengeld < WISSEN.zuruecksetzen) return false;
    this.p = { ...this.p, affengeld: this.p.affengeld - WISSEN.zuruecksetzen, wissen: { ...this.p.wissen, frei: [], aus: [] } };
    this.save();
    return true;
  }

  // ---------- Erfolge ----------

  zaehlerStand(z: string): number {
    const p = this.p;
    switch (z) {
      case "schimpansen": return new Set([p.siegel, p.koopSiegel].flatMap((s) => Object.keys(s).filter((m) => s[m].includes(MAKELLOS)))).size;
      case "truhen": return p.geschenk.nr;
      case "siege": return p.stats.siege;
      case "medaillen": return zaehleListen(p.siegel);
      case "koopMedaillen": return zaehleListen(p.koopSiegel);
      case "karten": return Object.keys(p.siegel).length;
      case "platzer": return p.stats.huellen;
      case "runde": return p.stats.besteRunde;
      case "bossarten": return new Set(Object.keys(p.bossStufen).map((k) => k.replace(/-elite$/, ""))).size;
      case "stufe5": return Object.values(p.turmStufen).filter((s) => s.includes(5)).length;
      case "tagesaufgaben": return p.tagesaufgabe.tage;
      default: return p.zaehler[z] ?? 0;
    }
  }
  /** Trägt neu erreichte Erfolge ein und liefert sie. */
  private pruefeErfolge(): WissenErfolg[] {
    const neu = WISSEN.erfolge.filter((e) => !this.p.erfolge.includes(e.id) && this.zaehlerStand(e.zaehler) >= e.ziel);
    if (neu.length) this.p = { ...this.p, erfolge: [...this.p.erfolge, ...neu.map((e) => e.id)] };
    return neu;
  }

  // ---------- Kräfte ----------

  kraftVorrat(id: string): number { return this.p.kraefte[id] ?? 0; }
  kraftPreis(id: string): number { const k = kraftDef(id); return k ? kraftPreis(k, this.wissenStand) : 0; }
  kaufeKraft(id: string): boolean {
    const n = this.kraftPreis(id), da = this.kraftVorrat(id);
    if (!n || da >= KRAFT_MAX || this.p.affengeld < n) return false;
    this.p = { ...this.p, affengeld: this.p.affengeld - n, kraefte: { ...this.p.kraefte, [id]: da + 1 } };
    this.save();
    return true;
  }
  /** Eine Kraft ist in der Partie eingesetzt. */
  verbraucheKraft(id: string): void {
    const da = this.kraftVorrat(id);
    if (!da) return;
    const { [id]: _, ...rest } = this.p.kraefte;
    this.p = { ...this.p, kraefte: da > 1 ? { ...rest, [id]: da - 1 } : rest, zaehler: { ...this.p.zaehler, kraefte: (this.p.zaehler.kraefte ?? 0) + 1 } };
    this.save();
  }
  kraftNeu(id: string): boolean { return !this.p.gesehen.kraefte.includes(id); }
  markKraft(id: string): void { if (this.kraftNeu(id)) this.merkeGesehen({ kraefte: [...this.p.gesehen.kraefte, id] }); }

  /** Neuer Turm, den der Spieler noch nicht in der Leiste gesehen hat, oder eine Karte zum Freischalten? */
  get freiNeu(): boolean { return this.karteWartet || this.p.neu.some((k) => !this.p.gesehen.frei.includes(k)); }

  private merkeGesehen(teil: Partial<Profile["gesehen"]>): void {
    this.p = { ...this.p, gesehen: { ...this.p.gesehen, ...teil } };
    this.save();
  }
  /** Neue Türme waren in der Bauleiste zu sehen. „NEU“ bleibt bis zum ersten Gebrauch. */
  markGezeigt(): void {
    const offen = this.p.neu.filter((k) => !this.p.gesehen.frei.includes(k));
    if (offen.length) this.merkeGesehen({ frei: [...this.p.gesehen.frei.filter((k) => this.p.neu.includes(k)), ...offen] });
  }

  /** Erster Gebrauch: „NEU“ verschwindet. */
  markUsed(id: string): void {
    const k = neuKey(id);
    if (!this.p.neu.includes(k)) return;
    this.p = { ...this.p, neu: this.p.neu.filter((x) => x !== k) };
    this.save();
  }

  rename(raw: string): string | null {
    const n = sanitizeName(raw);
    if (!n) return null;
    this.p = { ...this.p, name: n };
    this.save();
    return n;
  }

  /** Schon einmal begegnet? */
  hasSeen(id: string): boolean { const t = BUCH.get(id); return !!t && this.p.werkbuch[t].includes(id); }

  /** Begegnungen der laufenden Partie merken. */
  see(unitIds: Iterable<string>): boolean {
    const wb = structuredClone(this.p.werkbuch);
    let changed = false;
    for (const id of unitIds) {
      const t = BUCH.get(id);
      if (t && !wb[t].includes(id)) { wb[t].push(id); changed = true; }
    }
    if (!changed) return false;
    for (const t of Object.values(wb)) t.sort();
    this.p = { ...this.p, werkbuch: wb };
    this.save();
    return true;
  }

  /** Boss-Kampf, Stufe geschafft: höchste Stufe je Kampf sofort merken (auch wenn die Partie danach verloren geht). */
  bossGeschafft(artId: string, stufe: number): boolean {
    if (stufe <= (this.p.bossStufen[artId] ?? 0)) return false;
    this.p = { ...this.p, bossStufen: { ...this.p.bossStufen, [artId]: stufe } };
    this.save();
    return true;
  }

  /** Partie verbuchen: XP, Level-Ups mit neuen Türmen, Medaille, Affengeld, Gesamtstatistik. Im Koop zählen eigene Medaillen, und es gibt nur den kleinen Teil des Affengelds. */
  recordMatch(m: MatchSummary, now = new Date()): MatchReward {
    const sieg = m.ergebnis === "sieg", koop = m.spieler > 1, art = spielart(m.art ?? m.modus) ?? spielart(m.modus)!;
    const xp = matchXp(this.pr, { runden: m.runden, sieg, modus: m.modus, kartenSchwierigkeit: m.kartenSchwierigkeit, spieler: m.spieler, artFaktor: xpFaktor(art.id) });
    const stufen = addXp(this.pr, this.table, this.levelState, xp.gesamt);
    const p = structuredClone(this.p);
    p.level = stufen.nachher.level; p.xp = stufen.nachher.xp; p.meister = stufen.nachher.meister;
    const box = this.fuelleBox(p, koop ? eigeneBallons(m) : m.huellen);
    let neuesSiegel = false, affengeld = 0, schwarz = false, neueArten: SpielartDef[] = [], neueStufe: MatchReward["neueStufe"] = null;
    if (sieg && art.medaille) {
      const wo = koop ? p.koopSiegel : p.siegel, list = wo[m.mapId] || [], vorher = siegeKarten(p.siegel);
      neuesSiegel = !list.includes(art.id);
      affengeld = affengeldFuer(art, m.kartenSchwierigkeit, koop || !neuesSiegel);
      if (neuesSiegel) wo[m.mapId] = [...list, art.id].sort((a, b) => ARTEN.indexOf(a) - ARTEN.indexOf(b));
      if (!koop) {
        neueArten = neuOffen(art.id, list);
        const nachher = siegeKarten(p.siegel);
        if (nachher > vorher) neueStufe = KARTENSTUFEN.find((s) => siegeNoetig(s) === nachher) ?? null;
        schwarz = art.id === MAKELLOS && !!m.makellos;
        if (schwarz && !p.makellos.includes(m.mapId)) { p.makellos.push(m.mapId); neuesSiegel = true; }
      }
      p.affengeld += affengeld;
    }
    // Tagesaufgabe: volle Belohnung einmal am Tag, danach wie ein wiederholter Koop-Sieg
    let tagesziel: boolean | undefined;
    if (sieg && koop && art.tag) {
      tagesziel = this.tagOffen(art.tag);
      affengeld = tagesziel ? tagesLohn(m.kartenSchwierigkeit) : affengeldFuer(spielart(art.stufe)!, m.kartenSchwierigkeit, true);
      if (tagesziel) p.tagesaufgabe = { letzte: art.tag, tage: p.tagesaufgabe.tage + 1 };
      p.affengeld += affengeld;
    }
    // Mo' Monkey Money: Siege bringen mehr
    if (affengeld > 0) { const mehr = Math.round(affengeld * this.wissenStand.regel("affengeld")); affengeld += mehr; p.affengeld += mehr; }
    const plus = (k: string, n: number | undefined): void => { if (n && n > 0) p.zaehler[k] = (p.zaehler[k] ?? 0) + Math.floor(n); };
    plus("zaehe", m.zaehe); plus("verschenkt", m.gesendet);
    if (sieg && art.id === MAKELLOS && m.gebautGesamt === 2) plus("zweiAffen", 1);
    if (sieg && !koop && m.modus === "schwer" && !art.regeln?.sandkasten && m.meiste === 1) plus("einAffe", 1);
    if (sieg && koop && art.tag && m.dauer < 15 * 60) plus("blitzsieg", 1);
    const st = p.stats;
    st.partien++;
    if (sieg) st.siege++; else if (m.ergebnis === "aufgegeben") st.aufgegeben++; else st.niederlagen++;
    st.huellen += Math.max(0, Math.floor(m.huellen));
    st.spielzeit += Math.max(0, Math.round(m.dauer));
    st.bosseBesiegt += m.bosseBesiegt.length;
    st.besteRunde = Math.max(st.besteRunde, Math.floor(m.erreicht));
    zaehleAffen(st, m);
    st.kartenNutzung[m.mapId] = (st.kartenNutzung[m.mapId] || 0) + 1;
    if (!p.erstesSpiel) p.erstesSpiel = now.toISOString();
    this.p = p;
    const erfolge = this.pruefeErfolge();
    this.save();
    return { xp, stufen, neuesSiegel, schwarz, ...(box ? { box } : {}), ...(erfolge.length ? { erfolge } : {}), affengeld, neueArten, neueStufe, ...(tagesziel === undefined ? {} : { tagesziel }) };
  }

  /** Freies Spiel, Runde geschafft: Rekord und das kleine Affengeld zählen sofort, damit nichts verloren geht. Liefert, ob der Rekord gefallen ist. */
  freiRunde(mapId: string, erreicht: number, affengeld: number): boolean {
    const neu = erreicht > (this.p.rekorde[mapId] ?? 0);
    if (!neu && !affengeld) return false;
    this.p = { ...this.p, affengeld: this.p.affengeld + affengeld, ...(neu ? { rekorde: { ...this.p.rekorde, [mapId]: erreicht } } : {}) };
    this.save();
    return neu;
  }

  /** Ende des freien Spiels: XP für die zusätzlichen Runden, dazu Bestmarke und Gesamtstatistik. Medaille und Sieg gab es schon. */
  recordFreispiel(m: FreiSummary): MatchReward {
    const xp = matchXp(this.pr, { runden: m.runden, sieg: false, modus: m.modus, kartenSchwierigkeit: m.kartenSchwierigkeit, spieler: m.spieler, artFaktor: xpFaktor(m.art) });
    const stufen = this.buche(xp.gesamt), p = structuredClone(this.p), st = p.stats, box = this.fuelleBox(p, m.spieler > 1 ? eigeneBallons(m) : m.huellen);
    st.besteRunde = Math.max(st.besteRunde, Math.floor(m.erreicht));
    st.spielzeit += Math.max(0, Math.round(m.dauer));
    st.huellen += Math.max(0, Math.floor(m.huellen));
    // Wer schon in der ersten freien Runde verliert, hat noch keine geschafft, steht aber trotzdem in der Bestenliste
    const jetzt = m.erreicht > (p.rekorde[m.mapId] ?? 0);
    if (jetzt) p.rekorde[m.mapId] = m.erreicht;
    if (m.zaehe && m.zaehe > 0) p.zaehler.zaehe = (p.zaehler.zaehe ?? 0) + m.zaehe;
    zaehleAffen(st, m);
    this.p = p;
    const erfolge = this.pruefeErfolge();
    this.save();
    return { ...leereBelohnung(this.levelState), xp, stufen, ...(box ? { box } : {}), ...(erfolge.length ? { erfolge } : {}), affengeld: m.affengeld, rekord: { runde: p.rekorde[m.mapId], neu: m.rekordNeu || jetzt } };
  }

  /** Ist die Belohnung dieser Tagesaufgabe (Datum) noch zu holen? Ein älteres Datum zählt nicht mehr. */
  tagOffen(tag: string): boolean { return tag > this.p.tagesaufgabe.letzte; }

  // ---------- Truhe ----------

  /** Der Tag, der als Nächstes dran ist (ab 1, zählt endlos). Verpasste Tage ändern daran nichts. */
  get geschenkTag(): number { return this.p.geschenk.nr + 1; }
  /** Inhalt der Truhe an diesem Tag; die XP wachsen mit dem Level. */
  truhe(tag: number): Ding[] { return truheAm(tag, this.xpStand.ziel); }
  /** Eine Belohnung je Kalendertag. Liegt die letzte weit in der Zukunft (Uhr war verstellt), gilt sie nicht. */
  geschenkBereit(now = new Date()): boolean {
    const l = this.p.geschenk.letztes, heute = ortsdatum(now);
    return !this.readonly && (l < heute || l > ortsdatum(new Date(now.getTime() + 2 * 864e5)));
  }
  /** Abholen: Alles zählt sofort. Null, wenn heute schon geholt. */
  holeGeschenk(now = new Date()): { tag: number; dinge: Ding[]; stufen: XpResult; erfolge: WissenErfolg[] } | null {
    if (!this.geschenkBereit(now)) return null;
    const tag = this.geschenkTag, dinge = this.truhe(tag), stufen = this.buche(dinge.reduce((n, d) => n + (d.art === "xp" ? d.n : 0), 0));
    const kraefte = { ...this.p.kraefte };
    let affengeld = this.p.affengeld;
    for (const d of dinge) if (d.art === "geld") affengeld += d.n; else if (d.art === "kraft") kraefte[d.id] = Math.min(KRAFT_MAX, (kraefte[d.id] ?? 0) + d.n);
    this.p = { ...this.p, affengeld, kraefte, geschenk: { nr: tag, letztes: ortsdatum(now) } };
    const erfolge = this.pruefeErfolge();
    this.save();
    return { tag, dinge, stufen, erfolge };
  }

  // ---------- Post ----------

  /** Nachrichten im Posteingang, die neueste zuerst. */
  get post(): PostDef[] { return POST.filter((x) => !this.p.post.weg.includes(x.id)); }
  postGelesen(id: string): boolean { return this.p.post.gelesen.includes(id); }
  get postNeu(): number { return this.readonly ? 0 : this.post.filter((x) => !this.postGelesen(x.id)).length; }
  /** Nachricht öffnen. Beim ersten Mal gibt es das Geschenk (Affengeld), sonst 0. */
  oeffnePost(id: string): number {
    const x = POST.find((n) => n.id === id);
    if (!x || this.readonly || this.postGelesen(id)) return 0;
    this.p = { ...this.p, affengeld: this.p.affengeld + x.geschenk, post: { ...this.p.post, gelesen: [...this.p.post.gelesen, id] } };
    this.save();
    return x.geschenk;
  }
  /** Papierkorb: alle gelesenen Nachrichten wegwerfen. Liefert, wie viele es waren. */
  leerePost(): number {
    const alt = this.post.filter((x) => this.postGelesen(x.id)).map((x) => x.id);
    if (alt.length) { this.p = { ...this.p, post: { ...this.p.post, weg: [...this.p.post.weg, ...alt] } }; this.save(); }
    return alt.length;
  }

  // ---------- Pokale, Bild und Banner ----------

  /** Pokale aus allen Erfolgen. */
  get pokaleGesamt(): number { return WISSEN.erfolge.reduce((n, e) => n + (this.p.erfolge.includes(e.id) ? e.pokale : 0), 0); }
  /** Noch nicht ausgegebene Pokale. */
  get pokaleFrei(): number { return Math.max(0, this.pokaleGesamt - this.p.bilder.reduce((n, id) => n + (bildPreis(id) ?? 0), 0)); }
  hatBild(id: string): boolean { return bildPreis(id) !== undefined && (this.unlockAll || !bildPreis(id) || this.p.bilder.includes(id)); }
  /** Bild oder Banner mit Pokalen freischalten. */
  kaufeBild(id: string): boolean {
    const n = bildPreis(id);
    if (n === undefined || this.readonly || this.hatBild(id) || this.pokaleFrei < n) return false;
    this.p = { ...this.p, bilder: [...this.p.bilder, id].sort() };
    this.save();
    return true;
  }
  /** Bild und Banner fürs Profil wählen; Gesperrtes bleibt, wie es war. */
  waehleBilder(bild: string, banner: string): void {
    const p = this.p, neu = { bild: istAvatar(bild) && this.hatBild(bild) ? bild : p.bild, banner: istBanner(banner) && this.hatBild(banner) ? banner : p.banner };
    if (neu.bild === p.bild && neu.banner === p.banner) return;
    this.p = { ...p, ...neu };
    this.save();
  }

  /** Einen Wert für Freunde zeigen oder verbergen. False, wenn schon {TEILEN_MAX} gezeigt werden. */
  teileWert(id: string): boolean {
    const t = this.p.teilen, da = t.werte.includes(id);
    if (!da && t.werte.length >= TEILEN_MAX) return false;
    this.p = { ...this.p, teilen: { ...t, werte: da ? t.werte.filter((x) => x !== id) : [...t.werte, id] } };
    this.save();
    return true;
  }
  schalteTeilen(an: boolean): void { this.p = { ...this.p, teilen: { ...this.p.teilen, an } }; this.save(); }

  private buche(xp: number): XpResult {
    const stufen = addXp(this.pr, this.table, this.levelState, xp);
    this.p = { ...this.p, ...stufen.nachher };
    return stufen;
  }

  /** Entwicklermenü (11.6): Level direkt setzen. Nach oben stehen neue Wahlen an, nach unten gehen die zuletzt gewählten Affen wieder weg. */
  setLevel(level: number): void {
    const L = Math.max(1, Math.min(this.pr.maxLevel, Math.floor(level))), { wahlen, box } = this.pr.tuerme;
    const bleibt = new Set([...wahlen.flatMap((w) => this.p.tuerme.filter((t) => w.tuerme.includes(t)).slice(0, w.level.filter((l) => l <= L).length)), ...(L >= box.abLevel ? this.boxAffen : [])]);
    const tuerme = this.p.tuerme.filter((t) => bleibt.has(t));
    this.p = { ...this.p, level: L, xp: 0, meister: L >= this.pr.maxLevel ? this.p.meister : 0, tuerme, neu: this.p.neu.filter((k) => tuerme.some((t) => neuKey(t) === k)) };
    this.save();
  }

  setTutorialDone(): void { if (!this.p.tutorialErledigt) { this.p = { ...this.p, tutorialErledigt: true }; this.save(); } }

  /** Tutorial abgeschlossen (17.1): einmalig so viel XP, dass Level 2 erreicht ist. Null, wenn schon erledigt. */
  finishTutorial(): XpResult | null {
    if (this.p.tutorialErledigt) return null;
    const gain = this.p.level === 1 ? Math.max(0, xpForLevel(this.pr, 1) - this.p.xp) : 0;
    const r = this.buche(gain);
    this.p = { ...this.p, tutorialErledigt: true };
    this.save();
    return r;
  }

  /** Wurde dieser Kontext-Hinweis schon gezeigt? */
  hintSeen(key: string): boolean { return this.p.hinweise.includes(key); }

  /** Kontext-Hinweis als gezeigt merken. */
  markHint(key: string): void {
    if (this.p.hinweise.includes(key) || !/^[a-z][A-Za-z0-9_]{1,40}$/.test(key)) return;
    this.p = { ...this.p, hinweise: [...this.p.hinweise, key] };
    this.save();
  }

  /** Einstellungen → „Hinweise wieder zeigen“. */
  resetHints(): void { if (this.p.hinweise.length) { this.p = { ...this.p, hinweise: [] }; this.save(); } }

  /** Nach Import oder „Alles löschen“. */
  reload(): void {
    const r = migrateProfile(this.store.read(PROFILE_KEY), this.base(), this.pr.maxLevel);
    this.p = r.profile;
    this.readOnly = !!r.schreibgeschuetzt;
    this.hinweis = r.hinweis;
    this.pruefeErfolge();
    for (const fn of this.subs) fn(this.p);
  }

  private save(): void {
    if (!this.readOnly) this.store.write(PROFILE_KEY, this.p);
    for (const fn of this.subs) fn(this.p);
  }
}

/** Meistgenutzter Eintrag einer Zählung (bei Gleichstand die kleinere ID). */
export function topOf(counts: Record<string, number>): string | null {
  let best: string | null = null, n = 0;
  for (const [k, v] of Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))) if (v > n) { best = k; n = v; }
  return best;
}
