// Tagesgeschenk: Fenster zur Truhe im Dorf. Fünf Tage als Kacheln, „Abholen“ gibt XP sofort und Startbananen für die
// nächste Solo-Partie. Reicht die XP für ein neues Level, folgt danach die Level-Up-Bühne.
import type { Content } from "@sim/content";
import { TEXTS, fill } from "@sim/texts";
import type { WissenErfolg } from "@sim/wissen";
import { audio } from "../audio";
import { profile } from "../store/app";
import { fmtInt, h } from "./dom";
import { haptik } from "./haptik";
import { icon } from "./icons";
import { fenster } from "./komponenten";
import { LevelUpBuehne, erfolgText, punktBild, punkteZwischen } from "./levelUp";

const T = TEXTS.ui.geschenk;
/** Jeder Tag hat sein eigenes Bild, der fünfte ist die ganze Truhe. */
const BILD = ["banane", "korb", "sparschwein", "goldbanane", "truhe"];

/** Öffnet das Fenster. `fertig` läuft nach dem Abholen (Level und Abzeichen im Menü auffrischen), `tipp` steht unten, wenn heute nichts mehr wartet. */
export function zeigeTagesgeschenk(c: Content, parent: HTMLElement, ruhig: () => boolean, tipp: string, fertig: () => void, erfolge: WissenErfolg[] = []): void {
  const bereit = profile.geschenkBereit(), dran = profile.geschenkTag, tage = profile.pr.tagesgeschenk.tage;
  // Nach dem Abholen zeigt die Reihe die laufende Woche; nach Tag 5 stehen alle fünf auf „Abgeholt“
  const letzte = !bereit && profile.value.geschenk.nr > 0 ? (dran + tage.length - 1) % tage.length : dran - 1;
  const reihe = h("ul", { class: "tg-reihe" }, ...tage.map((t, i) => {
    const art = i <= letzte ? "geholt" : i === dran && bereit ? "heute" : "spaeter", tag = fill(T.tag, { n: i + 1 });
    return h("li", { class: "tg-tag " + art, attrs: { "aria-label": fill(T.aria, { tag, bananen: t.bananen, xp: t.xp }) + (art === "geholt" ? ". " + T.geholt : "") } },
      h("b", { class: "tg-kopf", text: art === "heute" ? T.heute : tag }),
      h("span", { class: "tg-bild", html: icon(BILD[i] ?? "truhe") }),
      h("span", { class: "tg-wert", html: icon("banane") + `<b>${fill(T.bananen, { n: fmtInt(t.bananen) })}</b>` }),
      h("span", { class: "tg-wert xp", html: icon("stern") + `<b>${fill(T.xp, { n: fmtInt(t.xp) })}</b>` }),
      art === "geholt" ? h("span", { class: "tg-haken", html: icon("haken") }) : null);
  }));
  const wartet = profile.startBananen;
  const holen = () => {
    const g = profile.holeGeschenk();
    if (!g) return;
    audio.play("ui_freischaltung");
    haptik("level");
    fertig();
    void (async () => {
      const buehne = new LevelUpBuehne(c, parent, ruhig), E = TEXTS.ui.ergebnis;
      for (const s of g.stufen.schritte) await buehne.zeige({ titel: s.meister ? fill(E.meister, { n: s.meister }) : fill(E.level, { n: s.level }), level: s.level, meister: s.meister, unlocks: s.unlocks, punkte: punkteZwischen(s.level - 1, s.level) });
      buehne.dispose();
      if (parent.isConnected) zeigeTagesgeschenk(c, parent, ruhig, tipp, fertig, g.erfolge);
    })();
  };
  parent.append(fenster({
    titel: T.titel, cls: "tg-karte",
    inhalt: [reihe, ...erfolge.map((e) => h("p", { class: "tg-wartet tg-erfolg", html: `<img src="${punktBild()}" alt="" draggable="false"><span>${erfolgText(e)}</span>` })), h("p", { class: "tg-satz", text: bereit ? T.regel : fill(T.morgen, { n: dran + 1 }) }), ...(wartet ? [h("p", { class: "tg-wartet", html: icon("banane") + `<span>${fill(T.wartet, { n: fmtInt(wartet) })}</span>` })] : []), ...(bereit ? [] : [h("p", { class: "tg-tipp", text: tipp })])],
    tasten: bereit ? [{ text: T.holen, icon: "truhe", art: "primary", on: holen }] : [{ text: T.gut, icon: "haken", art: "primary" }],
  }).el);
}
