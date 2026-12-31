// Gemeinsame Teile von Kartenwahl und Modus-Seiten: Hintergrund, blaue Ecktasten, „Einstellungen“ und „Held wechseln“, Medaillen.
import { spielart, xpFaktor, type MedaillenStufe, type SpielartDef } from "@sim/spielarten";
import { TEXTS, fill } from "@sim/texts";
import { Heim } from "../kunst/heim/szene";
import { banknoten } from "../kunst/heim/knoepfe";
import { affenKopf } from "../kunst/affen";
import { MODUSBILD, STUFENBILD, TASTENBILD, affengeld, kalenderbild, kettenpfeil, medaillenbild, medaillenplatz, schlossbild, spielstandbild, type ModusBild } from "../kunst/modusbilder";
import { bild, bildAdresse } from "../kunst/stil";
import { heldKnopf } from "../kunst/teile";
import { profile } from "../store/app";
import { settingsView } from "../screens/settingsView";
import { button, fmtInt, h } from "./dom";
import { icon } from "./icons";

const T = TEXTS.ui.karten;
export const img = (src: string, cls = ""): string => `<img src="${src}" class="${cls}" alt="" draggable="false">`;
export const modusBild = (b: string): string => bildAdresse("modus:" + b, MODUSBILD[b as ModusBild]);
export const stufenBild = (s: keyof typeof STUFENBILD): string => bildAdresse("stufe:" + s, STUFENBILD[s]);
/** Kalenderblatt mit dem Tag der Koop-Tagesaufgabe („2026-12-25“). */
export const kalender = (tag: string): string => { const n = String(Number(tag.slice(-2)) || ""); return bildAdresse("kalender:" + n, () => kalenderbild(n)); };
/** Kopf eines Helden (Bild einer Person in der Freundesliste). */
export const kopfBild = (id: string): string => bildAdresse("kopf:" + id, () => bild("-128 -124 256 250", affenKopf(id)));
export const schloss = (): string => bildAdresse("schloss", schlossbild);
export const kette = (an: boolean): string => bildAdresse("kette:" + an, () => kettenpfeil(an));
export const geld = (viel: boolean): string => bildAdresse("affengeld:" + viel, () => affengeld(viel));
/** Kontostand an Affengeld. */
export const geldChip = (n: number, cls = ""): HTMLElement => h("span", { class: "geld-chip " + cls, attrs: { role: "img", "aria-label": fill(T.geldAria, { n: fmtInt(n) }) }, html: img(geld(false)) + `<b>${fmtInt(n)}</b>` });
/** Holztafel mit Affengeld, oben rechts auf Homescreen und Belohnung. */
export const geldTafel = (n: number): HTMLElement => h("div", { class: "mm-geld", attrs: { role: "img", "aria-label": fill(TEXTS.ui.hauptmenue.geld, { n: fmtInt(n) }) }, html: `<span class="hm-schein">${img(bildAdresse("heim:banknoten", banknoten))}</span><b>${fmtInt(n)}</b>` });
export const stand = (): string => bildAdresse("spielstand", spielstandbild);
export const platz = (): string => bildAdresse("medaillenplatz", medaillenplatz);

/** Eigene Mitte für die Untermodi, damit man sie auf der Karte auseinanderhält. */
const MITTE: Record<string, [string, string]> = {
  primaer: ["#8BE65A", "#3C9A1C"], luftablassen: ["#FF8A8A", "#D32534"], militaer: ["#8BE65A", "#3C9A1C"], aplatzolypse: ["#7F8AA8", "#262C40"], rueckwaerts: ["#FFD36A", "#E8860C"],
  zauber: ["#FF9ADC", "#C81C92"], doppelhp: ["#7FA8FF", "#2447C8"], halb: ["#FFE98A", "#E09A0C"], alternativ: ["#C98AFF", "#7A12D0"],
};
export const medailleVon = (a: SpielartDef): string => bildAdresse("medaille:" + a.id, () => medaillenbild(a.medaille as MedaillenStufe, MITTE[a.id]));
/** Schimpansen ohne Unterbrechung: schwarze Medaille. */
export const medailleSchwarz = (): string => bildAdresse("medaille:schwarz", () => medaillenbild("schwarz"));
export const medailleArt = (id: string): string => medailleVon(spielart(id)!);

/** Verschwommenes, abgedunkeltes Dorf hinter den Karten. */
export class DorfHinten {
  readonly el: HTMLElement;
  private dorf = new Heim(true, false);
  private ro: ResizeObserver;
  constructor(ziel: HTMLElement) {
    this.el = h("div", { class: "af-hinten", attrs: { "aria-hidden": "true" } }, this.dorf.el);
    this.ro = new ResizeObserver(() => { const r = ziel.getBoundingClientRect(); if (r.width) this.dorf.groesse(r.width, r.height); });
    this.ro.observe(ziel);
  }
  dispose(): void { this.ro.disconnect(); this.dorf.dispose(); }
}

/** Blaue Ecktaste mit weißem Rand. */
export const ecktaste = (art: keyof typeof TASTENBILD, cls: string, on: () => void, label: string): HTMLButtonElement =>
  button("ecktaste " + cls, img(bildAdresse("taste:" + art, TASTENBILD[art])), on, label);

export type Taste = keyof typeof TASTENBILD;
export const tastenbild = (art: Taste): string => img(bildAdresse("taste:" + art, TASTENBILD[art]));

/** Große Bildtaste mit Wort darunter (Endbildschirm, Pause). `cls` „gruen“ hebt die Hauptaktion hervor. */
export const quadrat = (art: Taste, wort: string, cls: string, on: () => void, hinweis = ""): HTMLButtonElement => {
  const b = button("quadrat " + cls, `<span class="qd-feld">${tastenbild(art)}</span><b>${wort}</b>`, on, hinweis || undefined);
  return b;
};

/** Runder Knopf „Held wechseln“ mit dem Gesicht des gewählten Helden. */
export const heldTaste = (zuHeld: () => void): HTMLButtonElement => button("kw-rund kw-held", `<span class="kw-bild">${img(bildAdresse("heldknopf:" + profile.held, () => heldKnopf(profile.held)))}</span><b>${T.held}</b>`, zuHeld);

/** Unten links: das Holzbrett „Einstellungen“ und der runde Knopf „Held wechseln“. */
export function linksUnten(ziel: () => HTMLElement, zuHeld: () => void): HTMLElement {
  const brett = button("kw-brett", icon("zahnradgrau") + `<b>${T.einstellungen}</b>`, () => { const el = settingsView(() => { el.remove(); brett.focus(); }); ziel().append(el); });
  return h("div", { class: "kw-links" }, brett, heldTaste(zuHeld));
}

/** „+30 % XP“ für Spielarten mit schwereren Regeln, sonst leer. */
export const xpBonusText = (id: string | undefined): string => { const n = Math.round((xpFaktor(id) - 1) * 100); return n > 0 ? fill(TEXTS.ui.karten.xpBonus, { n }) : ""; };
/** Dasselbe als Zeile mit Stern für die Fenster vor dem Start. */
export const xpBonus = (id: string): HTMLElement[] => { const t = xpBonusText(id); return t ? [h("p", { class: "md-xpbonus", html: icon("stern") + `<b>${t}</b>` })] : []; };
