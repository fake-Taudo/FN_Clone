// Posteingang: eine Nachricht je Update, die neueste oben. Beim ersten Öffnen gibt es ein Geschenk, der Papierkorb räumt Gelesenes weg.
import type { PostDef } from "@sim/belohnungen";
import { TEXTS, fill } from "@sim/texts";
import { audio } from "../audio";
import { korbbild, postbild, postschild } from "../kunst/belohnungsbilder";
import { bildAdresse } from "../kunst/stil";
import { profile } from "../store/app";
import { button, fmtInt, h } from "../ui/dom";
import { haptik } from "../ui/haptik";
import { DorfHinten, ecktaste, geld, img } from "../ui/kartenteile";
import { badge, fenster } from "../ui/komponenten";

const T = TEXTS.ui.post;
const MONAT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
/** „2026-12-31“ → „31 Dez 2026“. */
export const postDatum = (d: string): string => { const [j, m, t] = d.split("-").map(Number); return `${t} ${MONAT[m - 1]} ${j}`; };
const portrait = () => img(bildAdresse("post:bild", postbild));

export class PostScreen {
  readonly el: HTMLElement;
  private hinten: DorfHinten;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.el.querySelector(".modal")) this.zurueck(); };

  constructor(parent: HTMLElement, private zurueck: () => void) {
    this.el = h("div", { class: "post-screen" });
    this.hinten = new DorfHinten(this.el);
    this.el.append(this.hinten.el, ecktaste("zurueck", "oben-links", zurueck, T.zurueck),
      h("header", { class: "po-schild", html: img(bildAdresse("post:schild", postschild)) }, h("h1", { text: T.titel })), h("main", { class: "po-tafel" }));
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    this.zeichne();
  }

  private zeichne(): void {
    const l = profile.post, alt = this.el.querySelector(".po-liste")?.scrollTop ?? 0;
    const liste = h("div", { class: "po-liste", attrs: { "data-scroll": "" } }, l.length ? h("ul", {}, ...l.map((p) => this.zeile(p))) : h("p", { class: "po-leer", text: T.leer }));
    this.el.querySelector(".po-tafel")!.replaceChildren(h("div", { class: "po-feld" }, liste), button("po-korb", img(bildAdresse("post:korb", korbbild)), () => this.korb(), T.korb));
    liste.scrollTop = alt;
  }

  private zeile(p: PostDef): HTMLElement {
    const neu = !profile.postGelesen(p.id), datum = postDatum(p.datum);
    const b = button("gruen-taste po-oeffnen", `<b>${T.oeffnen}</b>`, () => this.oeffne(p), fill(T.oeffnenAria, { titel: p.titel, datum }) + (neu ? ` (${T.neu})` : ""));
    b.dataset.post = p.id;
    if (neu) b.append(badge());
    return h("li", { class: "po-zeile" }, h("small", { text: datum }), h("span", { class: "po-bild", html: portrait() }), h("b", { class: "po-titel", text: p.titel }), b);
  }

  private oeffne(p: PostDef): void {
    const n = profile.oeffnePost(p.id), zu = () => this.fokus(p.id);
    if (n) { audio.play("ui_freischaltung"); haptik("level"); }
    this.zeichne();
    this.el.append(fenster({ titel: p.titel, cls: "po-brief", zu, tasten: [{ text: T.gut, icon: "haken", art: "primary", on: zu }], inhalt: [
      h("p", { class: "po-kopf", html: `<span class="po-bild">${portrait()}</span><small>${postDatum(p.datum)}</small>` }),
      n ? h("p", { class: "po-geschenk", attrs: { role: "status" }, html: `${img(geld(false))}<span><b>${fill(T.geschenk, { n: fmtInt(n) })}</b><small>${T.geschenkSatz}</small></span>` }) : null,
      h("ul", { class: "po-text" }, ...p.text.map((t) => h("li", { text: t }))),
      n ? null : h("p", { class: "po-schon", text: T.schonDa }),
    ].filter((x) => x !== null) }).el);
  }

  private korb(): void {
    const n = profile.post.filter((x) => profile.postGelesen(x.id)).length, zu = () => this.el.querySelector<HTMLElement>(".po-korb")?.focus({ preventScroll: true });
    this.el.append((n ? fenster({ titel: T.korbTitel, zu, inhalt: [n === 1 ? T.korbEine : fill(T.korbText, { n })], tasten: [{ text: T.korbNein, icon: "zurueck", on: zu }, { text: T.korbJa, icon: "muell", art: "danger", on: () => { profile.leerePost(); this.zeichne(); zu(); } }] })
      : fenster({ titel: T.titel, zu, inhalt: [T.korbNichts], tasten: [{ text: T.gut, icon: "haken", art: "primary", on: zu }] })).el);
  }
  private fokus(id: string): void { this.el.querySelector<HTMLElement>(`[data-post="${id}"]`)?.focus({ preventScroll: true }); }

  dispose(): void { window.removeEventListener("keydown", this.onKey); this.hinten.dispose(); this.el.remove(); }
}
