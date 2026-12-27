// Spielarten (BTD6-Modi) je Karte und Schwierigkeit: Freischalt-Kette, Medaillen, Affengeld und die Freischaltung der Karten.
// Reine Funktionen auf der Liste der gewonnenen Spielarten je Karte; Daten in data/spielarten.json.
import datei from "@data/spielarten.json";
import gegner from "@data/enemies.json";
import { BOSS_RUNDEN } from "./waves";
import type { Content } from "./content";
import type { MapDef, MapDifficultyDef, ModeDef, Spielregeln, TowerDef } from "./types";

export type MedaillenStufe = "bronze" | "silber" | "gold" | "schaedel" | "rot";
export interface SpielartDef {
  id: string;
  /** Schwierigkeit, zu der die Spielart gehört. Die Standard-Spielart trägt dieselbe Id wie sie. */
  stufe: ModeDef["id"];
  name: string;
  bild: string;
  /** Diese Spielart muss auf derselben Karte gewonnen sein. */
  braucht: string | null;
  runden: [number, number];
  /** Fehlt beim Sandkasten. */
  medaille: MedaillenStufe | null;
  text: string;
  /** Zuschlag auf Level-XP und Turm-XP für schwerere Regeln (0.1 = +10 %). */
  xpBonus?: number;
  /** Sonderregeln, dazu abweichende Werte der Schwierigkeit (Startbananen, Leben, Preise …). */
  regeln?: Spielregeln & Partial<Pick<ModeDef, "startKerne" | "leben" | "kostenFaktor" | "tempoFaktor" | "kerneFaktor">>;
  /** Nur Tagesaufgabe: das Datum (JJJJ-MM-TT), die Karte des Tages und der Name der Regel. */
  tag?: string;
  karte?: string;
  motto?: string;
}
type TagesRegel = Pick<SpielartDef, "name" | "stufe" | "runden" | "text"> & { regeln: NonNullable<SpielartDef["regeln"]> };
interface Datei {
  siegeFuerKarten: Record<MapDifficultyDef["id"], number>;
  affengeld: { wiederholung: number } & Record<MedaillenStufe, number[]>;
  /** Freies Spiel: alle so viele Runden nach dem Sieg gibt es etwas Affengeld. */
  freispiel: { affengeldAlle: number; affengeld: number[] };
  /** Boss-Modus: Affengeld für jede besiegte Stufe. */
  bosse: { runden: [number, number]; xpBonusElite: number; text: string; affengeld: { normal: number[]; elite: number[] } };
  /** Schnelles Spiel im Koop: welche Räume zu „Mittellanges Spiel“ und „Langes Spiel“ passen. */
  schnell: Record<"mittel" | "lang", { karten: MapDef["schwierigkeit"][]; stufen: string[]; arten: string[] }>;
  /** Koop-Tagesaufgabe: Karte und Regel ergeben sich aus dem Datum. */
  tagesaufgabe: { affengeld: number[]; karten: string[]; regeln: TagesRegel[] };
  arten: SpielartDef[];
}
const D = datei as unknown as Datei;
export const SPIELARTEN: readonly SpielartDef[] = D.arten;
/** Spielart zur Id, auch die Tagesaufgabe eines Datums („tag-2026-12-25“) und ein Boss-Kampf („boss-lych“, „boss-lych-elite“). */
export const spielart = (id: string): SpielartDef | undefined => D.arten.find((a) => a.id === id) ?? tagesaufgabe(id) ?? BOSS_ARTEN.find((a) => a.id === id);

// ---------- Boss-Modus ----------

/** Alle Boss-Kämpfe: jeder Boss normal und als Elite. */
export const BOSS_ARTEN: readonly SpielartDef[] = (gegner.bosse as { id: string; name: string }[]).flatMap((b) => [false, true].map((elite): SpielartDef => ({
  id: "boss-" + b.id + (elite ? "-elite" : ""), stufe: "mittel", name: b.name + (elite ? " (Elite)" : ""), bild: "boss", braucht: null, runden: D.bosse.runden, medaille: null,
  text: D.bosse.text.replace("{boss}", b.name), regeln: { boss: { id: b.id, elite } }, ...(elite ? { xpBonus: D.bosse.xpBonusElite } : {}),
})));
export const bossArtId = (boss: string, elite: boolean): string => "boss-" + boss + (elite ? "-elite" : "");
/** Affengeld für eine besiegte Stufe (1–5). */
export const bossLohn = (elite: boolean, stufe: number): number => D.bosse.affengeld[elite ? "elite" : "normal"][stufe - 1] ?? 0;
export { BOSS_RUNDEN };

/** Faktor auf alle XP einer Partie: Schwerere Regeln geben mehr. Standard, Tagesaufgabe und normale Bosse bleiben bei 1. */
export const xpFaktor = (id: string | undefined): number => 1 + ((id && spielart(id)?.xpBonus) || 0);

// ---------- Schnelles Spiel (Koop) ----------

export type SchnellWahl = "egal" | "mittel" | "lang";
export const SCHNELL = D.schnell;
/** Passt ein öffentlicher Raum mit dieser Karte und Spielart zum Wunsch? Die Tagesaufgabe sucht man nur über ihre eigene Taste. */
export function passtSchnell(w: SchnellWahl, karte: MapDef["schwierigkeit"], art: string): boolean {
  const a = spielart(art);
  if (!a || a.tag) return false;
  return w === "egal" || (SCHNELL[w].karten.includes(karte) && SCHNELL[w].stufen.includes(a.stufe) && SCHNELL[w].arten.includes(a.id));
}

// ---------- Koop-Tagesaufgabe ----------

const TAG_ID = /^tag-(\d{4})-(\d\d)-(\d\d)$/;
const tage = new Map<string, SpielartDef>();
/** Tage seit 1970 zu einer Tagesaufgaben-Id, null bei einem Datum, das es nicht gibt. */
function tagNr(id: string): number | null {
  const m = TAG_ID.exec(id);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toISOString().slice(0, 10) === id.slice(4) ? d.getTime() / 864e5 : null;
}
/** Aufgabe eines Tages. Alle Geräte und der Server rechnen aus dem Datum dieselbe Karte und dieselbe Regel aus. */
export function tagesaufgabe(id: string): SpielartDef | undefined {
  const alt = tage.get(id);
  if (alt) return alt;
  const n = tagNr(id), T = D.tagesaufgabe;
  if (n === null) return undefined;
  const r = T.regeln[n % T.regeln.length];
  const a: SpielartDef = { id, stufe: r.stufe, name: "Tagesaufgabe", bild: "tag", braucht: null, runden: r.runden, medaille: null, text: r.text, regeln: r.regeln, tag: id.slice(4), karte: T.karten[n % T.karten.length], motto: r.name };
  if (tage.size > 40) tage.clear();
  tage.set(id, a);
  return a;
}
const BERLIN = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "medium" });
/** Heutige Aufgabe nach deutscher Zeit; um Mitternacht wechselt sie für alle gleichzeitig. */
export const tagesId = (ms: number): string => "tag-" + BERLIN.format(ms).slice(0, 10);
/** Sekunden bis zur nächsten Tagesaufgabe. */
export function tagRest(ms: number): number { const [h, m, s] = BERLIN.format(ms).slice(11).split(":").map(Number); return 86400 - h * 3600 - m * 60 - s; }
/** Affengeld für den ersten Sieg des Tages. */
export const tagesLohn = (stufe: MapDifficultyDef["id"]): number => D.tagesaufgabe.affengeld[KARTENSTUFEN.indexOf(stufe)] ?? 0;
/** So viele müssen mindestens mitspielen. */
export const TAG_SPIELER = 2;
export const KARTENSTUFEN: MapDifficultyDef["id"][] = ["anfaenger", "mittel", "fortgeschritten", "experte"];

/** Gewonnene Spielarten je Karte. */
export type Siege = Readonly<Record<string, readonly string[]>>;

/** Ist die Spielart auf einer Karte mit diesen Siegen offen? */
export const artOffen = (a: SpielartDef, gewonnen: readonly string[]): boolean => !a.braucht || gewonnen.includes(a.braucht);

/** Auf so vielen verschiedenen Karten wurde schon gewonnen. */
export const siegeKarten = (s: Siege): number => Object.values(s).filter((l) => l.length > 0).length;
/** Siege auf verschiedenen Karten, ab denen eine Kartenstufe aufgeht. */
export const siegeNoetig = (stufe: MapDifficultyDef["id"]): number => D.siegeFuerKarten[stufe];

/** Spielarten, die dieser Sieg auf der Karte neu öffnet. */
export const neuOffen = (artId: string, vorher: readonly string[]): SpielartDef[] => (vorher.includes(artId) ? [] : D.arten.filter((a) => a.braucht === artId));

export type KartenStand = "offen" | "bereit" | "zu";
/** „bereit“: genug Siege, die Karte wird mit einem Tipp freigeschaltet. */
export function kartenStand(m: MapDef, s: Siege, frei: readonly string[]): KartenStand {
  if (m.schwierigkeit === "anfaenger" || frei.includes(m.id)) return "offen";
  return siegeKarten(s) >= siegeNoetig(m.schwierigkeit) ? "bereit" : "zu";
}

/** Affengeld für einen Sieg; wer die Spielart auf der Karte schon gewonnen hat, bekommt nur noch einen Teil. */
export function affengeldFuer(a: SpielartDef, stufe: MapDifficultyDef["id"], schonGewonnen: boolean): number {
  if (!a.medaille) return 0;
  const voll = D.affengeld[a.medaille][KARTENSTUFEN.indexOf(stufe)] ?? 0;
  return schonGewonnen ? Math.round(voll * D.affengeld.wiederholung) : voll;
}

export type Rahmen = "holz" | "bronze" | "silber" | "gold" | "schwarz";
/** Schimpansen ohne Unterbrechung gewonnen: Dann ist die Medaille schwarz statt rot. */
export const MAKELLOS = "schimpansen";
/** Rahmen des Kartenbilds: alle Medaillen von Leicht, von Leicht und Mittel, alle bis Unplatzbar, wirklich alle (Schimpansen in Schwarz). */
export function kartenRahmen(gewonnen: readonly string[], makellos = false): Rahmen {
  const alle = (...st: MedaillenStufe[]) => D.arten.every((a) => !a.medaille || !st.includes(a.medaille) || gewonnen.includes(a.id));
  if (!alle("bronze")) return "holz";
  if (!alle("silber")) return "bronze";
  if (!alle("gold", "schaedel")) return "silber";
  return alle("rot") && makellos ? "schwarz" : "gold";
}

// ---------- Regeln einer Partie ----------

/** Freispiel nach dem Sieg: Es geht weiter, bis die Leben ausgehen. */
export const FREISPIEL_RUNDEN = 1000;
const modi = new WeakMap<Content, Map<string, ModeDef>>();
/** Werte und Regeln einer Partie: die Schwierigkeit, angepasst an die Spielart. Fehlt sie oder ist es „Standard“, gelten die Werte der Schwierigkeit. */
export function partieModus(c: Content, modeId: string, artId?: string | null): ModeDef {
  const basis = c.mode.get(modeId), a = artId && artId !== modeId ? spielart(artId) : undefined;
  if (!basis || !a || a.stufe !== modeId) return basis!;
  let je = modi.get(c);
  if (!je) modi.set(c, (je = new Map()));
  let m = je.get(a.id);
  if (!m) {
    const [von, bis] = a.runden;
    m = { ...basis, runden: bis, startRunde: von, ...a.regeln, art: a.id };
    je.set(a.id, m);
  }
  return m;
}
/** Dieselbe Partie nach dem Sieg im Freispiel. `freiAb` merkt sich die reguläre letzte Runde. */
export const freispielModus = (m: ModeDef): ModeDef => ({ ...m, runden: FREISPIEL_RUNDEN, freiAb: m.freiAb ?? m.runden });

/** Affengeld für die geschaffte Runde r im freien Spiel (0 = diese Runde zahlt nichts). */
export function freiAffengeld(m: ModeDef, r: number, stufe: MapDifficultyDef["id"]): number {
  const n = m.freiAb === undefined ? 0 : r - m.freiAb;
  return n > 0 && n % D.freispiel.affengeldAlle === 0 ? D.freispiel.affengeld[KARTENSTUFEN.indexOf(stufe)] ?? 0 : 0;
}

/** Gibt es die Spielart zu dieser Schwierigkeit? */
export const artGueltig = (modeId: string, artId: unknown): artId is string => typeof artId === "string" && spielart(artId)?.stufe === modeId;

/** Spielart eines Koop-Raums: gültig zur Schwierigkeit, auch ein Boss-Kampf, aber kein Sandkasten und keine Tagesaufgabe (die legt der Server fest), sonst Standard. */
export const koopArt = (modeId: string, artId: unknown): string => (artGueltig(modeId, artId) && (spielart(artId)!.medaille || spielart(artId)!.regeln?.boss) ? artId : modeId);

/** Name für Anzeigen: „Standard“ heißt wie seine Schwierigkeit. */
export function artName(c: Content, modeId: string, artId?: string | null): string {
  const m = c.mode.get(modeId)?.name ?? modeId, a = artId && artId !== modeId ? spielart(artId) : undefined;
  return !a ? m : a.regeln?.boss ? "Boss: " + a.name : a.medaille ? a.name : `${a.name} (${m})`;
}

/** Darf dieser Turm in der Partie gebaut werden? Helden immer. */
export const turmErlaubt = (m: ModeDef, t: TowerDef): boolean => !!t.held || ((!m.gruppen || m.gruppen.includes(t.kategorie)) && !m.gesperrt?.includes(t.id));

/** Startbananen je Spieler (Luftablassen: im Koop geteilt). `bonus` = Tagesgeschenk. */
export function startBananen(m: ModeDef, spieler = 1, bonus = 0): number {
  const extra = m.keineHilfen ? 0 : Math.floor(Math.max(0, bonus) * Math.min(1, m.extraFaktor ?? 1));
  return Math.floor(m.startKerne / (m.geteilt ? Math.max(1, spieler) : 1)) + extra;
}
/** Bananen und Leben im Sandkasten: so viele, dass sie nie ausgehen. */
export const ENDLOS = 9_999_999;
