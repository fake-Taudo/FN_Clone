// Liste der Erfolge mit Fortschritt; steht im Affenwissen („Woher kommen die Punkte?“) und hinter dem Totem im Homescreen.
import { TEXTS, fill } from "@sim/texts";
import { WISSEN } from "@sim/wissen";
import { bildAdresse } from "../kunst/stil";
import { buchbild } from "../kunst/wissensbild";
import { profile } from "../store/app";
import { fmtInt, h } from "./dom";
import { icon } from "./icons";
import { balken, fenster } from "./komponenten";

const T = TEXTS.ui.wissen;
const buch = () => `<img src="${bildAdresse("wissensbuch", buchbild)}" alt="" draggable="false">`;

export const erfolgListe = (): HTMLElement => h("ul", { class: "ws-erfolge" }, ...WISSEN.erfolge.map((x) => {
  const da = profile.value.erfolge.includes(x.id), n = Math.min(x.ziel, profile.zaehlerStand(x.zaehler)), geheim = !!x.versteckt && !da;
  return h("li", { class: da ? "da" : "" }, h("span", { class: "ws-epunkte", html: `${buch()}<b>+${x.punkte}</b>` }), h("div", {}, h("b", { text: geheim ? T.geheim : x.name }), h("p", { text: geheim ? T.geheimText : x.text }), da || geheim || x.ziel < 2 ? null : balken(n / x.ziel, `${fmtInt(n)} / ${fmtInt(x.ziel)}`)), da ? h("i", { html: icon("haken") }) : null);
}));

/** Fenster „Erfolge“ im Homescreen. */
export const erfolgFenster = (zu: () => void): HTMLElement => fenster({ titel: TEXTS.ui.hauptmenue.erfolge, cls: "ws-woher", zu,
  inhalt: [h("p", { text: fill(TEXTS.ui.hauptmenue.erfolgeText, { n: profile.value.erfolge.length, alle: WISSEN.erfolge.length }) }), erfolgListe()],
  tasten: [{ text: T.woherZu, icon: "haken", art: "primary", on: zu }] }).el;
