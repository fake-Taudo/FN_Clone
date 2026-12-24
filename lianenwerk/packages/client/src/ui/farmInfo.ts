// Zahlen der Bananenplantage (T28) für Turm-Panel und Werkbuch: Werte-Zeilen und die Rechenhilfe „Wann lohnt sich die Plantage?“.
// Ohne DOM: Alles kommt aus denselben Formeln wie in der Simulation, die Texte passen also immer zu den Daten.
import { towerPrice, upgradePrice } from "@sim/balance";
import type { Content } from "@sim/content";
import { ertragProRunde, farmWerte, type FarmWerte } from "@sim/plantage";
import { TEXTS, fill } from "@sim/texts";
import { computeStats, type Levels } from "@sim/towerStats";
import { PATHS, type ModeDef, type TowerDef } from "@sim/types";
import { fmtInt } from "./dom";

const num = (n: number): string => (Math.round(n * 100) / 100).toLocaleString("de-DE");

/** Aktuelle Werte der Plantage statt Schaden und Reichweite: [Icon, Bezeichnung, Wert]. */
export function farmRows(w: FarmWerte, kreis: number): [string, string, string][] {
  const T = TEXTS.ui.plantage;
  const rows: [string, string, string][] = [
    ["banane", T.infoIntervall, `${num(w.intervall)} s`], [w.kiste ? "t28a4" : "goldbanane", w.kiste ? T.infoKiste : T.infoWert, num(w.wert)],
    ["kuehlkiste", T.infoHaltbar, w.markt || w.bank ? "∞" : `${num(w.haltbar)} s`], ["reichweite", T.infoKreis, num(kreis * (w.sammlung?.radius ?? 1))],
    ["korb", T.infoLiegend, num(w.maxLiegend)],
  ];
  if (w.sammlung && !w.bank && !w.markt) rows.push(["korb", T.infoRest, `${num(w.sammlung.rest * 100)} %`]);
  if (w.bank) rows.push(["sparschwein", T.infoZins, `${num(w.bank.zins * 100)} %`], ["t28b3", T.infoBank, num(w.bank.grund)], ["t28b5", T.infoGrenze, fmtInt(w.bank.grenze)]);
  if (w.markt) rows.push(["marktstand", T.infoMarkt, `×${num(w.markt.faktor)}`]);
  return rows;
}

/** Ehrlich gerundeter Ertrag je Runde: auf 5 genau, ab 200 auf 10. */
export function rundErtrag(n: number): number {
  const s = n < 200 ? 5 : 10;
  return Math.max(s, Math.round(n / s) * s);
}

export interface FarmRechnung {
  sek: number; stueck: number; wert: number; ertrag: number; preis: number; runden: number;
  /** Preis aller Stufen 5/2/0 (günstigster Pfad bis teuerster), Ertrag des schwächsten und stärksten Vollausbaus. */
  kosten: number; von: number; bis: number; rundenVoll: number;
}

/** Rechnet mit den Startwerten vor, wann sich Kauf und Vollausbau bezahlt machen (volle Ernte, Modus wie angegeben). */
export function farmRechnung(c: Content, def: TowerDef, mode: ModeDef): FarmRechnung {
  const sek = c.bananen.rundenSekunden;
  const ertrag = (lv: Levels) => ertragProRunde(farmWerte(computeStats(def, lv)), mode, sek);
  const w = farmWerte(computeStats(def, { A: 0, B: 0, C: 0 })), basis = ertrag({ A: 0, B: 0, C: 0 }), preis = towerPrice(def, mode);
  // Je Hauptpfad der beste Nebenpfad
  const voll = PATHS.map((main) => PATHS.filter((p) => p !== main).map((neben) => {
    const lv = { A: 0, B: 0, C: 0, [main]: 5, [neben]: 2 } as Levels;
    let kosten = 0;
    for (const p of PATHS) for (let k = 1; k <= lv[p]; k++) kosten += upgradePrice(c, def, p, k, mode);
    return { ertrag: ertrag(lv), kosten };
  }).sort((a, b) => b.ertrag - a.ertrag)[0]);
  const kosten = voll.reduce((a, v) => a + v.kosten, 0) / voll.length;
  const mitte = voll.reduce((a, v) => a + v.ertrag, 0) / voll.length;
  return {
    sek, stueck: Math.round(sek / w.intervall), wert: w.wert, ertrag: rundErtrag(basis), preis, runden: Math.ceil(preis / basis),
    kosten: Math.round(kosten / 100) * 100, von: rundErtrag(Math.min(...voll.map((v) => v.ertrag))), bis: rundErtrag(Math.max(...voll.map((v) => v.ertrag))),
    rundenVoll: Math.ceil(kosten / mitte),
  };
}

/** Die Sätze der Rechenhilfe mit eingesetzten Zahlen. */
export function farmRechenText(r: FarmRechnung): string[] {
  const z: Record<string, string | number> = { ...r, ertrag: fmtInt(r.ertrag), preis: fmtInt(r.preis), kosten: fmtInt(r.kosten), von: fmtInt(r.von), bis: fmtInt(r.bis) };
  return Object.values(TEXTS.ui.plantage.wbRechnen).map((s) => fill(s, z));
}

/** Verderben in Sätzen mit den Zeiten der Grundform. */
export function farmVerderbenText(c: Content, def: TowerDef): string[] {
  const w = farmWerte(computeStats(def, { A: 0, B: 0, C: 0 }));
  return Object.values(TEXTS.ui.plantage.wbVerderben).map((s) => fill(s, { frisch: num(w.haltbar * c.bananen.ueberreifAb), haltbar: num(w.haltbar), markt: def.pfade.C[2].name }));
}
