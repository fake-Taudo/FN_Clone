// Tägliche Belohnung: Fenster zur Truhe im Dorf. „Heute“ und die vier nächsten Tage in einer Reihe; „Abholen“ enthüllt die Sachen
// nacheinander vor dem Sternenhimmel und schreibt sie sofort gut. Reicht die XP für ein neues Level, folgt die Level-Up-Bühne.
import type { Content } from "@sim/content";
import type { Ding } from "@sim/belohnungen";
import { kraftDef } from "@sim/kraefte";
import { TEXTS, fill } from "@sim/texts";
import type { WissenErfolg } from "@sim/wissen";
import { audio } from "../audio";
import { enthuellband, fackelstrahlen, goldtruhe, hakenbild, kraftkiste, kreuzbild, rotband, sternenhimmel, strahlen, xpBild } from "../kunst/belohnungsbilder";
import { bildAdresse, bilderVorab, mitBildern } from "../kunst/stil";
import { sechseck } from "../kunst/wissensbild";
import { profile } from "../store/app";
import { button, fmtInt, h } from "./dom";
import { haptik } from "./haptik";
import { icon } from "./icons";
import { geld, img } from "./kartenteile";
import { fokusfalle } from "./komponenten";
import { waehleAffen } from "./affenwahl";
import { LevelUpBuehne, erfolgBild, erfolgText, punkteZwischen } from "./levelUp";

const T = TEXTS.ui.belohnung;
/** So viele kommende Tage stehen neben „Heute“. */
const VORSCHAU = 4;
const bild = (k: string, svg: () => string): string => img(bildAdresse("belohnung:" + k, svg));

/** Truhe, Banner und Sternenhimmel schon beim Laden zeichnen (Vorspann), damit das Fenster ohne Ruckeln aufgeht. */
export function belohnungVorab(): Promise<unknown> {
  const tage = document.createElement("div"), tag = profile.geschenkBereit() ? profile.geschenkTag : profile.value.geschenk.nr;
  tage.innerHTML = Array.from({ length: VORSCHAU + 1 }, (_, i) => profile.truhe(tag + i).map(dingBild).join("")).join("");
  const adressen = [...tage.querySelectorAll("img")].map((b) => b.src);
  for (const [k, svg] of Object.entries({ truhe: goldtruhe, rotband, strahlen, xp: xpBild, kiste: kraftkiste, band: enthuellband, fackel: fackelstrahlen, himmel: sternenhimmel, haken: hakenbild, kreuz: kreuzbild })) adressen.push(bildAdresse("belohnung:" + k, svg));
  return bilderVorab([...adressen, bildAdresse("sechseck:true", () => sechseck(true))]);
}

/** Name einer Sache: „Bananenbauer“, „2 × Zeitlupe“, „75 Affengeld“, „250 XP“. */
export function dingName(d: Ding): string {
  if (d.art === "geld") return fill(T.geld, { n: fmtInt(d.n) });
  if (d.art === "xp") return fill(T.xp, { n: fmtInt(d.n) });
  const name = kraftDef(d.id)!.name;
  return d.n > 1 ? fill(T.mal, { n: d.n, name }) : name;
}
const dingBild = (d: Ding): string => d.art === "geld" ? img(geld(false)) : d.art === "xp" ? bild("xp", xpBild) : icon(kraftDef(d.id)!.icon);
const tagName = (l: Ding[]): string => l.length > 1 ? `${T.kiste}: ${l.map(dingName).join(", ")}` : dingName(l[0]);

/** Enthüllung: ein Bildschirm je Sache, Tippen oder Eingabetaste geht weiter. */
export async function enthuelle(parent: HTMLElement, dinge: Ding[]): Promise<void> {
  const vorher = document.activeElement as HTMLElement | null;
  const mitte = h("div", { class: "et-mitte" });
  let weiter = () => {};
  const el = h("div", { class: "et-seite", attrs: { role: "dialog", "aria-modal": "true", tabindex: "-1" }, style: { "--et-grund": `url("${bildAdresse("belohnung:himmel", sternenhimmel)}")` } as Record<string, string> },
    mitte, button("lu-weiter", `<span>${T.weiter}</span>` + icon("weiter"), () => weiter()));
  const key = (e: KeyboardEvent) => { if (!["Escape", "Enter", " "].includes(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); weiter(); };
  el.addEventListener("click", () => weiter());
  window.addEventListener("keydown", key, true);
  parent.append(el);
  el.focus({ preventScroll: true });
  for (const d of dinge) {
    const art = d.art === "geld" ? T.artGeld : d.art === "xp" ? T.artXp : T.artKraft, name = dingName(d);
    el.setAttribute("aria-label", fill(T.enthuellt, { art, name }));
    mitte.replaceChildren(h("div", { class: "et-band", html: bild("band", enthuellband) }, h("b", { text: art })),
      h("div", { class: "et-ding et-" + d.art, html: `<i class="et-strahlen">${bild("fackel", fackelstrahlen)}</i><span class="et-sechs">${d.art === "kraft" ? img(bildAdresse("sechseck:true", () => sechseck(true)), "et-grund") : ""}${dingBild(d)}</span>` }), h("b", { class: "et-name", text: name, attrs: { "aria-live": "polite" } }));
    await mitBildern(mitte);
    audio.play("ui_freischaltung");
    // Ein doppelter Tipp auf „Abholen“ soll nichts überspringen
    await new Promise<void>((ok) => { const ab = performance.now() + 350; weiter = () => { if (performance.now() >= ab) ok(); }; });
  }
  window.removeEventListener("keydown", key, true);
  el.remove();
  if (vorher?.isConnected) vorher.focus({ preventScroll: true });
}

/** Öffnet das Fenster. `fertig` läuft nach dem Abholen (Level und Affengeld im Menü auffrischen), `zu` beim Schließen. */
export function zeigeBelohnung(c: Content, parent: HTMLElement, ruhig: () => boolean, fertig: () => void, zu: () => void, erfolge: WissenErfolg[] = []): void {
  const bereit = profile.geschenkBereit(), heute = bereit ? profile.geschenkTag : profile.value.geschenk.nr, inhalt = profile.truhe(heute);
  const fach = (tag: number): HTMLElement => {
    const da = tag === heute, l = profile.truhe(tag), d = l[0], zahl = l.length > 1 ? "" : d.art === "kraft" ? (d.n > 1 ? "×" + d.n : "") : fmtInt(d.n), wort = da ? T.heute : fill(T.tag, { n: tag });
    return h("li", { class: "tb-tag" + (da ? " heute" : ""), attrs: { "aria-label": fill(T.aria, { tag: wort, name: tagName(l) }) + (da && !bereit ? ", " + T.geholt : "") } },
      h("b", { class: "tb-wort", text: wort }), h("span", { class: "tb-bild", html: (da ? `<i class="tb-strahlen">${bild("strahlen", strahlen)}</i>` : "") + (l.length > 1 ? bild("kiste", kraftkiste) : dingBild(d)) + (zahl ? `<b class="tb-zahl">${zahl}</b>` : "") + (da && !bereit ? `<i class="tb-haken">${bild("haken", hakenbild)}</i>` : "") }));
  };
  // Während Enthüllung und Level-Up davor liegen, gehört Escape ihnen
  let offen = true, davor = false;
  const schliessen = () => { if (!offen) return; offen = false; window.removeEventListener("keydown", key, true); el.remove(); frei(); zu(); };
  const holen = async () => {
    const g = profile.holeGeschenk();
    if (!g) return;
    davor = true;
    haptik("level");
    await enthuelle(parent, g.dinge);
    fertig();
    const buehne = new LevelUpBuehne(parent, ruhig), E = TEXTS.ui.ergebnis;
    for (const s of g.stufen.schritte) { await buehne.zeige({ titel: s.meister ? fill(E.meister, { n: s.meister }) : fill(E.level, { n: s.level }), level: s.level, meister: s.meister, unlocks: s.unlocks, punkte: punkteZwischen(s.level - 1, s.level) }); await waehleAffen(c, parent, ruhig, { bis: s.level }); }
    buehne.dispose();
    if (!parent.isConnected || !offen) return;
    offen = false; window.removeEventListener("keydown", key, true); el.remove(); frei();
    zeigeBelohnung(c, parent, ruhig, fertig, zu, g.erfolge);
  };
  const karte = h("div", { class: "tb-fenster", attrs: { role: "dialog", "aria-modal": "true", "aria-label": T.titel } },
    h("span", { class: "tb-truhe", html: bild("truhe", goldtruhe) }),
    h("div", { class: "tb-band", html: bild("rotband", rotband) }, h("h2", { text: T.titel })),
    button("tb-zu", bild("kreuz", kreuzbild), schliessen, T.zu),
    h("ul", { class: "tb-reihe" }, ...Array.from({ length: VORSCHAU + 1 }, (_, i) => fach(heute + i))),
    h("p", { class: "tb-name", text: tagName(inhalt) }),
    ...erfolge.map((e) => h("p", { class: "tb-erfolg", html: `<img src="${erfolgBild(e)}" alt="" draggable="false"><span>${erfolgText(e)}</span>` })),
    bereit ? button("gruen-taste tb-holen", `<b>${T.abholen}</b>`, () => { taste.disabled = true; void holen(); }) : h("p", { class: "tb-morgen", text: fill(T.morgen, { n: heute + 1 }) }));
  const taste = karte.querySelector<HTMLButtonElement>(".tb-holen")!;
  const el = h("div", { class: "tb-seite", attrs: { tabindex: "-1" } }, karte);
  el.addEventListener("click", (e) => { if (e.target === el) schliessen(); });
  const key = (e: KeyboardEvent) => { if (e.key !== "Escape" || davor || !el.isConnected) return; e.preventDefault(); e.stopImmediatePropagation(); schliessen(); };
  window.addEventListener("keydown", key, true);
  parent.append(el);
  const frei = fokusfalle(karte);
  el.focus({ preventScroll: true });
  void mitBildern(karte).then(() => { if (offen) (taste ?? karte.querySelector<HTMLElement>(".tb-zu"))?.focus({ preventScroll: true }); });
}
