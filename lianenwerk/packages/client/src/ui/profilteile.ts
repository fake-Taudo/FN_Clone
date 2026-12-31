// Bausteine des Profils: Kopf mit Banner, Medaillen, Top-Reihen und die Zeilen der Werte. Eigenes Profil und das von Freunden nutzen dieselben.
import type { Content } from "@sim/content";
import { spielart } from "@sim/spielarten";
import { TEXTS, fill } from "@sim/texts";
import { banner } from "../kunst/profilbilder";
import { stiftbild } from "../kunst/belohnungsbilder";
import { bildAdresse } from "../kunst/stil";
import { button, fmtInt, h } from "./dom";
import { img, medailleSchwarz, medailleVon, tastenbild } from "./kartenteile";
import { levelLeiste } from "./komponenten";
import { towerIconUrl } from "./sprites";

const T = TEXTS.ui.profil;
export type Zahlen = readonly (readonly [string, number])[];
/** `bild` ist eine Bildadresse; ohne `xp` und `freunde` (jemand zeigt sein Profil nicht) steht in der Leiste nur das Level. */
export interface ProfilKopf { name: string; bild: string; banner: string; level: number; xp?: number; ziel: number; meister: boolean; titel?: string; freunde?: number }
const stift = (): string => `<span class="pr-stift">${img(bildAdresse("stift", stiftbild))}</span>`;

/** Kopf: Bild, Name, Stern mit Leiste, Zahl der Freunde, rechts die Tasten. Mit `an` lassen sich Bild, Banner und Name ändern. */
export function profilKopf(p: ProfilKopf, tasten: (HTMLElement | null)[], an?: { bild: () => void; banner: () => void; name: () => void }): HTMLElement {
  const bild = img(p.bild), name = h("b", { class: "pr-name", text: p.name });
  const kopfName = an ? button("pr-namen", "", an.name, `${p.name}: ${T.nameAendern}`) : name;
  if (an) kopfName.textContent = p.name;
  const leiste = levelLeiste(p.level, p.meister ? 1 : (p.xp ?? 0) / p.ziel, p.xp === undefined ? `${TEXTS.ui.freunde.level} ${p.level}` : `${fmtInt(p.xp)}/${fmtInt(p.ziel)}`, "", p.meister);
  leiste.setAttribute("role", "img"); leiste.setAttribute("aria-label", p.xp === undefined ? `${TEXTS.ui.freunde.level} ${p.level}` : fill(T.levelAria, { n: p.level, xp: fmtInt(p.xp), ziel: fmtInt(p.ziel) }));
  return h("header", { class: "pr-kopf", style: { "--banner": `url("${banner(p.banner)}")` } as Record<string, string> },
    an ? button("pr-bild", bild + stift(), an.bild, T.bildAendern) : h("span", { class: "pr-bild", html: bild }),
    h("div", { class: "pr-wer" }, kopfName, leiste, p.titel ? h("small", { class: "pr-titel", text: p.titel }) : null),
    p.freunde === undefined ? h("span") : h("div", { class: "pr-freunde" }, h("small", { text: T.freunde }), h("b", { text: fmtInt(p.freunde) })), h("div", { class: "pr-tasten" }, ...tasten),
    an ? button("pr-banner", stift(), an.banner, T.bannerAendern) : null);
}

const medaille = (id: string): { bild: string; name: string; koop: boolean } | null => {
  if (id === "schwarz") return { bild: medailleSchwarz(), name: T.schwarzMedaille, koop: false };
  const koop = id.startsWith("k-"), a = spielart(koop ? id.slice(2) : id);
  if (!a?.medaille) return null;
  const name = a.name === "Standard" ? `${a.name} (${a.stufe[0].toUpperCase()}${a.stufe.slice(1)})` : a.name;
  return { bild: medailleVon(a), name: koop ? fill(T.koopMedaille, { name }) : name, koop };
};
export function profilMedaillen(l: Zahlen): HTMLElement {
  const da = l.map(([id, n]) => ({ m: medaille(id), n })).filter((x) => x.m);
  return h("section", { class: "pr-block pr-medaillen" }, h("h2", { text: T.medaillen }), h("div", { class: "pr-feld", attrs: { "data-scroll": "" } }, da.length
    ? h("ul", {}, ...da.map(({ m, n }) => h("li", { attrs: { title: m!.name } }, h("span", { attrs: { role: "img", "aria-label": fill(T.medailleAria, { name: m!.name, n: fmtInt(n) }) }, html: img(m!.bild) + (m!.koop ? `<i class="pr-koop">${tastenbild("koop")}</i>` : "") + `<b>${fmtInt(n)}</b>` }))))
    : h("p", { text: T.keineMedaille })));
}

/** „Top-Helden“ und „Top-Affen“: je drei Bilder im gelben Rahmen mit Zahl. */
export function profilTop(c: Content, helden: Zahlen, affen: Zahlen): HTMLElement {
  const reihe = (titel: string, l: Zahlen) => h("div", { class: "pr-reihe" }, h("h2", { class: "pr-band", text: titel }), h("ul", {}, ...[0, 1, 2].map((i) => {
    const d = l[i] && c.tower.get(l[i][0]);
    return d ? h("li", { attrs: { title: d.name } }, h("span", { attrs: { role: "img", "aria-label": fill(T.topAria, { name: d.name, n: fmtInt(l[i][1]) }) }, html: `<i>${img(towerIconUrl(d))}</i><b>${fmtInt(l[i][1])}</b>` })) : h("li", { class: "leer" }, h("span", { attrs: { role: "img", "aria-label": T.leerPlatz } }));
  })));
  return h("section", { class: "pr-block pr-top" }, reihe(T.topHelden, helden), reihe(T.topAffen, affen));
}

/** Zeile „Name … Zahl“, auf Wunsch mit Kästchen zum Anhaken. */
export const wertZeile = (name: string, wert: string, haken: HTMLElement | null = null): HTMLElement => h("li", { class: "pr-wert" }, h("span", { text: name }), h("b", { text: wert }), haken);
/** Zurück-Taste, Seite und rechte Spalte liegen bei beiden Profilen gleich. */
export const profilSeite = (cls: string, label: string): HTMLElement => h("div", { class: "karten-screen profil-screen " + cls, attrs: { role: "region", "aria-label": label } });
