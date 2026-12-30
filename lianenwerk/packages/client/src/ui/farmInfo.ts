// Zahlen der Bananenplantage (T28) für das Turm-Panel.
// Ohne DOM: Alles kommt aus denselben Formeln wie in der Simulation, die Texte passen also immer zu den Daten.
import type { FarmWerte } from "@sim/plantage";
import { TEXTS } from "@sim/texts";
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
