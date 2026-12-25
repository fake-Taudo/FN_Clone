// Hinweisleiste oben: Einladung eines Freundes, neue Anfrage, angenommene Anfrage. In einer Partie nur ein kurzer Satz, damit nichts verdeckt ist.
import { TEXTS, fill } from "@sim/texts";
import type { Content } from "@sim/content";
import { artName, spielart } from "@sim/spielarten";
import { freunde } from "../store/freundeApp";
import { button, h } from "./dom";
import { bildnis } from "./freundTeile";

const T = TEXTS.ui.freunde;

export function installFreundHinweis(c: Content, o: { imSpiel: () => boolean; beitreten: (raum: string) => void; ansehen: () => void }): void {
  const platz = h("div", { class: "fr-hinweise", attrs: { role: "status", "aria-live": "polite" } });
  document.body.append(platz);
  let timer = 0;
  const zu = () => { clearTimeout(timer); platz.replaceChildren(); };
  const zeige = (bild: string, text: string, ms: number, tasten: HTMLElement[] = []) => {
    clearTimeout(timer);
    platz.replaceChildren(h("div", { class: "fr-hinweis" }, bildnis(bild), h("p", { text }), ...tasten));
    timer = window.setTimeout(zu, ms);
  };
  freunde.on((e) => {
    if (e.art === "angenommen") zeige(e.bild, fill(T.hinweisAngenommen, { name: e.name }), 5000);
    else if (e.art === "anfrage" && !document.querySelector(".freunde-screen")) zeige(e.bild, fill(T.hinweisAnfrage, { name: e.name }), 7000, o.imSpiel() ? [] : [button("fr-tat", `<span>${T.ansehen}</span>`, () => { zu(); o.ansehen(); })]);
    else if (e.art === "einladung") {
      const x = e.einladung, art = spielart(x.art);
      if (o.imSpiel()) { zeige(x.bild, fill(T.hinweisLadenSpiel, { name: x.name }), 7000); return; }
      zeige(x.bild, fill(T.hinweisLaden, { name: x.name, karte: c.map.get(x.karte)?.name ?? "", modus: art ? artName(c, art.stufe, art.id) : "" }), 30_000,
        [button("fr-tat gruen", `<span>${T.beitreten}</span>`, () => { zu(); freunde.erledigt(x.von); o.beitreten(x.raum); }), button("fr-tat", `<span>${T.spaeter}</span>`, zu)]);
    }
  });
}
