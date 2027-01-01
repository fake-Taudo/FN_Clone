// Zahlen für das Profil: die Werte nach Gruppen, Medaillen, Top-Helden und Top-Affen – und die kurze Fassung davon, die Freunde sehen.
import type { Content } from "@sim/content";
import type { ProfilKarte } from "@sim/net/freunde";
import { TOP_MAX } from "@sim/net/freunde";
import { MAKELLOS, SPIELARTEN, spielart } from "@sim/spielarten";
import { nextUnlock } from "@sim/progression";
import { TEXTS, fill } from "@sim/texts";
import { fmtDuration, unlockLabel } from "../ui/names";
import { zaehleListen, type Profile, type ProfileStore } from "./profile";

const T = TEXTS.ui.profil;
export type WertGruppe = keyof typeof T.gruppe;
export type WertId = keyof typeof T.werte;
export const GRUPPEN = Object.keys(T.gruppe) as WertGruppe[];
/** Ein Wert mit Text statt Zahl (Lieblingskarte) lässt sich nicht teilen. */
export interface Wert { id: WertId; n?: number; text?: string }

const summe = (x: Record<string, number>, p = (_: string): boolean => true): number => Object.entries(x).reduce((n, [k, v]) => n + (p(k) ? v : 0), 0);
const istHeld = (id: string): boolean => id[0] === "H";
const stufeVon = (p: Profile, elite: boolean): number => Math.max(0, ...Object.entries(p.bossStufen).filter(([k]) => k.endsWith("-elite") === elite).map(([, n]) => n));

/** Alle Zahlen einer Gruppe in der Reihenfolge der Anzeige; ohne `c` nur die, die sich teilen lassen. */
export function werte(s: ProfileStore, c: Content | null, g: WertGruppe): Wert[] {
  return alle(s, c, g).filter((w) => c || w.n !== undefined);
}
function alle(s: ProfileStore, c: Content | null, g: WertGruppe): Wert[] {
  const p = s.value, st = p.stats, z = (k: string): number => s.zaehlerStand(k), affen = (i: number): number => Object.values(st.affen).reduce((n, a) => n + a[i], 0);
  const jeStufe = (stufe: string): number => Object.values(p.siegel).reduce((n, l) => n + l.filter((a) => spielart(a)?.stufe === stufe).length, 0);
  switch (g) {
    case "gesamt": {
      const karte = Object.entries(st.kartenNutzung).sort((a, b) => b[1] - a[1])[0]?.[0];
      return [
        { id: "partien", n: st.partien }, { id: "siege", n: st.siege }, { id: "runde", n: st.besteRunde }, { id: "platzer", n: st.huellen }, { id: "niederlagen", n: st.niederlagen }, { id: "aufgegeben", n: st.aufgegeben },
        { id: "zeit", n: st.spielzeit }, { id: "gebaut", n: summe(st.turmNutzung, (k) => !istHeld(k)) }, { id: "schaden", n: affen(1) }, { id: "bananen", n: affen(2) }, { id: "helden", n: summe(st.turmNutzung, istHeld) }, { id: "kraefte", n: z("kraefte") },
        { id: "karteLieb", text: karte ? c?.map.get(karte)?.name ?? karte : T.nochNichts },
        { id: "erstes", text: p.erstesSpiel ? new Date(p.erstesSpiel).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) : T.nochNichts },
      ];
    }
    case "haupt": return [
      { id: "medaillen", n: z("medaillen") }, { id: "karten", n: z("karten") }, { id: "leicht", n: jeStufe("leicht") }, { id: "mittel", n: jeStufe("mittel") }, { id: "schwer", n: jeStufe("schwer") },
      { id: "schimpansen", n: Object.values(p.siegel).filter((l) => l.includes(MAKELLOS)).length }, { id: "makellos", n: p.makellos.length }, { id: "frei", n: Math.max(0, ...Object.values(p.rekorde)) }, { id: "stufe5", n: z("stufe5") },
    ];
    case "bosse": return [{ id: "bosse", n: st.bosseBesiegt }, { id: "bossarten", n: z("bossarten") }, { id: "bossstufe", n: stufeVon(p, false) }, { id: "bosselite", n: stufeVon(p, true) }];
    case "koop": return [{ id: "koopmed", n: z("koopMedaillen") }, { id: "koopkarten", n: Object.keys(p.koopSiegel).length }, { id: "tage", n: z("tagesaufgaben") }, { id: "verschenkt", n: z("verschenkt") }];
    case "sammlung": {
      const nx = nextUnlock(s.table, p.level), was = nx && unlockLabel(nx);
      return [
        { id: "naechster", text: nx && was ? fill(T.naechsterWert, { name: was[0].toUpperCase() + was.slice(1), n: nx.level }) : T.allesDa },
        { id: "geld", n: p.affengeld }, { id: "affenxp", n: summe(p.turmXp) }, { id: "heldenda", n: Object.keys(s.pr.heldenPreis).filter((id) => s.hatHeld(id)).length }, { id: "erfolge", n: p.erfolge.length }, { id: "pokale", n: s.pokaleGesamt },
        { id: "wissen", n: p.wissen.frei.length }, { id: "bilder", n: p.bilder.length }, { id: "truhen", n: z("truhen") },
      ];
    }
  }
}

/** Zahl als Text; Spielzeit ist in Sekunden gespeichert. */
export const wertText = (id: string, n: number): string => (id === "zeit" ? fmtDuration(n) : n.toLocaleString("de-DE"));
/** Name eines Werts, auch für Kennungen von Freunden mit einer neueren Version (dann leer). */
export const wertName = (id: string): string => (Object.prototype.hasOwnProperty.call(T.werte, id) ? T.werte[id as WertId] : "");

/** Die angehakten Werte in der Reihenfolge der Gruppen. */
export function geteilteWerte(s: ProfileStore): [string, number][] {
  const an = s.value.teilen.werte;
  return GRUPPEN.flatMap((g) => werte(s, null, g)).filter((w) => an.includes(w.id)).map((w) => [w.id, w.n!]);
}

/** Medaillen je Spielart mit Anzahl: „leicht“, „schwarz“ (Schimpansen ohne Unterbrechung), Koop mit „k-“ davor. */
export function medaillenListe(p: Profile): [string, number][] {
  const je = (x: Record<string, string[]>, vor: string): [string, number][] => SPIELARTEN.filter((a) => a.medaille).map((a) => [vor + a.id, Object.values(x).filter((l) => l.includes(a.id)).length]);
  return [...je(p.siegel, ""), ["schwarz", p.makellos.length] as [string, number], ...je(p.koopSiegel, "k-")].filter(([, n]) => n > 0);
}

export const topListe = (p: Profile, held: boolean): [string, number][] => Object.entries(p.stats.turmNutzung).filter(([k, n]) => istHeld(k) === held && n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, TOP_MAX);

/** Was Freunde zu sehen bekommen. */
export const profilKarte = (s: ProfileStore, freunde: number): ProfilKarte => ({ x: s.value.xp, f: freunde, m: medaillenListe(s.value).slice(0, 24), h: topListe(s.value, true), t: topListe(s.value, false), w: geteilteWerte(s) });
export const medaillenZahl = (p: Profile): number => zaehleListen(p.siegel);
