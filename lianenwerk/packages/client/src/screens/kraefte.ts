// Kräfte-Laden: links die Sechsecke (gelb = im Lager, mit Anzahl; blau = noch keine), rechts die gewählte Kraft groß vor einem
// Strahlenkranz mit Beschreibung, Preis und Bestand. Bezahlt wird mit Affengeld, eingesetzt wird in der Partie.
import { TEXTS, fill } from "@sim/texts";
import { KRAEFTE, KRAFT_MAX, type KraftDef } from "@sim/kraefte";
import { hashSeed } from "@sim/rng";
import { audio } from "../audio";
import { kraftgrund, kraftstrahlen, metallecke, sechseck } from "../kunst/wissensbild";
import { bildAdresse } from "../kunst/stil";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { geld, img } from "../ui/kartenteile";
import { fenster } from "../ui/komponenten";
import { profile } from "../store/app";
import { ortsdatum } from "../store/profile";
import { geldSchild } from "./wissen";

const T = TEXTS.ui.kraefte;
type Reiter = "vorgestellt" | "kraefte";
type Filter = "alle" | "sofort" | "aufstellen";
/** Sechseck-Bild einer Kraft; auch in der Partie. */
export const kachelBild = (da: boolean): string => bildAdresse("sechseck:" + da, () => sechseck(da));
/** Drei Kräfte des Tages: jeden Tag andere, für alle gleich. */
export function tagesKraefte(tag = ortsdatum(new Date())): KraftDef[] { return KRAEFTE.map((k) => ({ k, z: hashSeed(tag, k.id) })).sort((a, b) => a.z - b.z).slice(0, 3).map((x) => x.k); }

export class KraefteScreen {
  readonly el: HTMLElement;
  private reiter: Reiter = "kraefte";
  private filter: Filter = "alle";
  private wahl: KraftDef = KRAEFTE[0];
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.el.querySelector(".modal")) this.zurueck(); };

  constructor(parent: HTMLElement, private zurueck: () => void, start?: string) {
    this.wahl = KRAEFTE.find((k) => k.id === start) ?? KRAEFTE[0];
    this.el = h("div", { class: "laden-screen", style: { "--kl-grund": `url("${bildAdresse("kraftgrund", kraftgrund)}")`, "--kl-strahlen": `url("${bildAdresse("kraftstrahlen", kraftstrahlen)}")` } });
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    this.zeichne();
  }

  private get liste(): KraftDef[] {
    if (this.reiter === "vorgestellt") return tagesKraefte();
    return KRAEFTE.filter((k) => this.filter === "alle" || (this.filter === "sofort") === (k.art === "sofort"));
  }

  private zeichne(): void {
    const ecke = img(bildAdresse("metallecke", metallecke));
    const reiter = h("div", { class: "kl-tabs", attrs: { role: "tablist" } }, ...(["vorgestellt", "kraefte"] as const).map((r) => {
      const b = button("kl-tab" + (r === this.reiter ? " an" : ""), T[r], () => { this.reiter = r; if (!this.liste.includes(this.wahl)) this.wahl = this.liste[0]; this.zeichne(); });
      b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(r === this.reiter));
      return b;
    }));
    const filter = this.reiter === "vorgestellt" ? h("p", { class: "kl-tag", text: T.tag }) : h("div", { class: "kl-filterzeile", attrs: { role: "group" } }, ...(["alle", "sofort", "aufstellen"] as const).map((f) => {
      const b = button("kl-filter" + (f === this.filter ? " an" : ""), T[f], () => { this.filter = f; if (!this.liste.includes(this.wahl)) this.wahl = this.liste[0]; this.zeichne(); });
      b.setAttribute("aria-pressed", String(f === this.filter));
      return b;
    }));
    const gitter = h("div", { class: "kl-gitter" + (this.reiter === "vorgestellt" ? " gross" : ""), attrs: { "data-scroll": "" } }, ...this.liste.map((k) => this.kachel(k)));
    const y = this.el.querySelector(".kl-gitter")?.scrollTop ?? 0;
    this.el.replaceChildren(h("i", { class: "ws-ecke links", html: ecke }), h("i", { class: "ws-ecke rechts", html: ecke }), button("bm-zurueck", icon("zurueck"), () => this.zurueck(), T.zurueck),
      h("header", { class: "kl-kopf" }, button("kl-info", icon("info"), () => this.info(), T.info), reiter), h("div", { class: "ws-konto" }, geldSchild()),
      h("h1", { class: "sr-only", text: T.titel }), h("section", { class: "kl-links" }, filter, gitter), h("section", { class: "kl-rechts" }));
    gitter.scrollTop = y;
    this.zeige(this.wahl);
  }

  private kachel(k: KraftDef): HTMLElement {
    const n = profile.kraftVorrat(k.id), b = button("kl-kachel" + (n ? " da" : ""), `${img(kachelBild(n > 0), "kl-sechs")}${icon(k.icon, "kl-bild")}${n ? `<b class="kl-zahl">${n}</b>` : ""}${profile.kraftNeu(k.id) ? `<i class="kl-neu">${T.neu}</i>` : ""}`, () => this.zeige(k), fill(T.kachelAria, { name: k.name, n }));
    b.dataset.kraft = k.id;
    return b;
  }

  private zeige(k: KraftDef): void {
    this.wahl = k;
    profile.markKraft(k.id);
    for (const b of this.el.querySelectorAll<HTMLElement>(".kl-kachel")) { const an = b.dataset.kraft === k.id; b.classList.toggle("an", an); b.setAttribute("aria-pressed", String(an)); if (an) b.querySelector(".kl-neu")?.remove(); }
    const n = profile.kraftVorrat(k.id), preis = profile.kraftPreis(k.id), fehlt = preis - profile.value.affengeld, voll = n >= KRAFT_MAX;
    const kauf = button("kl-kauf" + (fehlt > 0 || voll ? " zu" : ""), `<span>${T.hinzufuegen}</span><span class="kl-preis">${img(geld(false))}<b>${fmtInt(preis)}</b></span>`, () => this.kaufe(), fill(T.kaufenAria, { name: k.name, n: fmtInt(preis) }));
    this.el.querySelector(".kl-rechts")!.replaceChildren(h("div", { class: "kl-buehne", html: icon(k.icon) }), h("article", { class: "kl-tafel" }, h("h2", { text: k.name }), h("p", { text: k.text }),
      h("div", { class: "kl-tat" }, h("p", { class: "kl-kurz", text: fehlt > 0 ? fill(T.geldFehlt, { n: fmtInt(fehlt) }) : voll ? fill(T.voll, { n: KRAFT_MAX }) : k.kurz }), kauf, h("p", { class: "kl-hast", html: `<span>${T.duHast}</span><b>${n}</b>` }))));
  }

  private kaufe(): void {
    const k = this.wahl;
    if (!profile.kaufeKraft(k.id)) { audio.play("ui_gesperrt"); neuStarten(this.el.querySelector<HTMLElement>(".kl-kauf")!, "schuettel"); return; }
    audio.play("ui_kauf");
    this.zeichne();
    neuStarten(this.el.querySelector<HTMLElement>(".kl-kachel.an .kl-zahl")!, "hopp");
    this.el.querySelector<HTMLElement>(".kl-kauf")?.focus({ preventScroll: true });
  }

  private info(): void { this.el.append(fenster({ titel: T.infoTitel, inhalt: [T.infoText], tasten: [{ text: T.infoZu, icon: "haken", art: "primary" }], zu: () => this.el.querySelector<HTMLElement>(".kl-info")?.focus() }).el); }

  dispose(): void { window.removeEventListener("keydown", this.onKey); this.el.remove(); }
}
