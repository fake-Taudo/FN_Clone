// Liste der Erfolge mit Fortschritt; steht im Affenwissen („Woher kommen die Punkte?“) und hinter dem Pokal im Homescreen.
import { TEXTS, fill } from "@sim/texts";
import { WISSEN } from "@sim/wissen";
import { profile } from "../store/app";
import { fmtInt, h } from "./dom";
import { icon } from "./icons";
import { balken, fenster } from "./komponenten";
import { pokalBild, punktBild } from "./levelUp";

const T = TEXTS.ui.wissen;
const lohn = (cls: string, src: string, n: number, wort: string) => `<span class="ws-epunkte ${cls}" role="img" aria-label="${fill(wort, { n })}"><img src="${src}" alt="" draggable="false"><b>${n}</b></span>`;

/** `nurWissen`: nur Erfolge, die Wissenspunkte bringen. */
export const erfolgListe = (nurWissen = false): HTMLElement => h("ul", { class: "ws-erfolge" }, ...WISSEN.erfolge.filter((x) => !nurWissen || x.punkte).map((x) => {
  const da = profile.value.erfolge.includes(x.id), n = Math.min(x.ziel, profile.zaehlerStand(x.zaehler)), geheim = !!x.versteckt && !da;
  return h("li", { class: da ? "da" : "" }, h("span", { class: "ws-elohn", html: lohn("", pokalBild(), x.pokale, T.pokaleAria) + (x.punkte ? lohn("", punktBild(), x.punkte, T.punkteAriaErfolg) : "") }), h("div", {}, h("b", { text: geheim ? T.geheim : x.name }), h("p", { text: geheim ? T.geheimText : x.text }), da || geheim || x.ziel < 2 ? null : balken(n / x.ziel, `${fmtInt(n)} / ${fmtInt(x.ziel)}`)), da ? h("i", { html: icon("haken") }) : null);
}));

/** Fenster „Erfolge“ im Homescreen. */
export const erfolgFenster = (zu: () => void): HTMLElement => fenster({ titel: TEXTS.ui.hauptmenue.erfolge, cls: "ws-woher", zu,
  inhalt: [h("p", { text: fill(TEXTS.ui.hauptmenue.erfolgeText, { n: profile.value.erfolge.length, alle: WISSEN.erfolge.length }) }), erfolgListe()],
  tasten: [{ text: T.woherZu, icon: "haken", art: "primary", on: zu }] }).el;
