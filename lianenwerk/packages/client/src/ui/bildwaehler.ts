// Bild und Banner wählen: Fenster über dem Profil mit zwei Reitern. Gesperrte Bilder kosten Pokale; erst „Bestätigen“ übernimmt die Wahl.
import { AVATARE, BANNER, bildPreis, type BildDef } from "@sim/belohnungen";
import { TEXTS, fill } from "@sim/texts";
import { audio } from "../audio";
import { hakenbild } from "../kunst/belohnungsbilder";
import { avatar, banner } from "../kunst/profilbilder";
import { bildAdresse } from "../kunst/stil";
import { profile } from "../store/app";
import { button, fmtInt, h } from "./dom";
import { erfolgFenster } from "./erfolge";
import { haptik } from "./haptik";
import { img } from "./kartenteile";
import { fenster, fokusfalle } from "./komponenten";
import { pokalBild } from "./levelUp";

const T = TEXTS.ui.bilder;
type Reiter = "avatare" | "banner";

export class Bildwaehler {
  readonly el: HTMLElement;
  private wahl = { avatare: profile.value.bild, banner: profile.value.banner };
  private gitter = h("div", { class: "bw-gitter", attrs: { "data-scroll": "", role: "tabpanel" } });
  private kasse = h("div", { class: "bw-kasse" });
  private reiter: HTMLButtonElement[];
  private frei: () => void;
  private onKey = (e: KeyboardEvent) => { if (e.key !== "Escape" || this.el.querySelector(".modal")) return; e.preventDefault(); e.stopImmediatePropagation(); this.schliesse(); };

  constructor(parent: HTMLElement, private tab: Reiter, private fertig: () => void) {
    this.reiter = (["avatare", "banner"] as const).map((k) => { const b = button("bw-tab", `<span>${T[k]}</span>`, () => { this.tab = k; this.gitter.scrollTop = 0; this.zeichne(); }); b.setAttribute("role", "tab"); return b; });
    const karte = h("div", { class: "bw-karte", attrs: { role: "dialog", "aria-modal": "true", "aria-label": T.titel } },
      h("div", { class: "bw-reiter", attrs: { role: "tablist", "aria-label": T.titel } }, ...this.reiter), this.kasse, h("div", { class: "bw-tafel" }, h("div", { class: "bw-feld" }, this.gitter),
        h("div", { class: "bw-tasten" }, button("gruen-taste orange", `<b>${T.abbrechen}</b>`, () => this.schliesse()), button("gruen-taste bw-ja", `<b>${T.bestaetigen}</b>`, () => { profile.waehleBilder(this.wahl.avatare, this.wahl.banner); this.schliesse(); }))));
    this.el = h("div", { class: "bw-seite" }, karte);
    this.el.addEventListener("click", (e) => { if (e.target === this.el) this.schliesse(); });
    window.addEventListener("keydown", this.onKey, true);
    parent.append(this.el);
    this.zeichne();
    this.frei = fokusfalle(karte);
    setTimeout(() => { const an = this.el.querySelector<HTMLElement>(".bw-ding.an"); an?.scrollIntoView({ block: "center" }); an?.focus({ preventScroll: true }); }, 0);
  }

  private zeichne(): void {
    const av = this.tab === "avatare";
    this.reiter.forEach((b, i) => { const an = (i === 0) === av; b.classList.toggle("an", an); b.setAttribute("aria-selected", String(an)); });
    this.kasse.innerHTML = img(pokalBild()) + `<b>${fmtInt(profile.pokaleFrei)}</b>`;
    this.kasse.setAttribute("role", "img"); this.kasse.setAttribute("aria-label", fill(T.pokale, { n: fmtInt(profile.pokaleFrei) }));
    this.gitter.className = "bw-gitter bw-" + this.tab;
    this.gitter.replaceChildren(...(av ? AVATARE : BANNER).map((d) => {
      const da = profile.hatBild(d.id), an = this.wahl[this.tab] === d.id, n = bildPreis(d.id)!;
      const b = button("bw-ding" + (an ? " an" : "") + (da ? "" : " zu"), img(av ? avatar(d.id) : banner(d.id)) + (an ? `<span class="bw-haken">${img(bildAdresse("haken", hakenbild))}</span>` : "") + (da ? "" : `<span class="bw-preis">${img(pokalBild())}<b>${n}</b></span>`),
        () => (da ? this.nimm(d.id) : this.kaufe(d)), fill(an ? T.gewaehlt : da ? T.frei : T.zu, { name: d.name, n }));
      b.dataset.bild = d.id; b.title = d.name;
      if (da) b.setAttribute("aria-pressed", String(an));
      return b;
    }));
  }
  private nimm(id: string): void { this.wahl[this.tab] = id; this.zeichne(); this.zu(id); }
  private zu(id: string): void { this.el.querySelector<HTMLElement>(`[data-bild="${id}"]`)?.focus({ preventScroll: true }); }

  private kaufe(d: BildDef): void {
    const n = bildPreis(d.id)!, da = profile.pokaleFrei, zu = () => this.zu(d.id), av = this.tab === "avatare";
    const bild = h("p", { class: "bw-schau bw-" + this.tab, html: img(av ? avatar(d.id) : banner(d.id)) });
    const f = da >= n
      ? fenster({ titel: fill(T.kaufTitel, { name: d.name }), zu, cls: "bw-kauf", inhalt: [bild, fill(T.kaufText, { n, da: fmtInt(da) })], tasten: [{ text: T.kaufNein, icon: "zurueck", on: zu }, { text: T.kaufJa, icon: "pokal", art: "primary", on: () => { if (profile.kaufeBild(d.id)) { audio.play("ui_freischaltung"); haptik("level"); this.nimm(d.id); } } }] })
      : fenster({ titel: T.fehltTitel, farbe: "grau", zu, cls: "bw-kauf", inhalt: [bild, `${fill(n - da === 1 ? T.fehltText1 : T.fehltText, { name: d.name, n, rest: n - da })} ${T.woher}`], tasten: [{ text: T.kaufNein, icon: "zurueck", on: zu }, { text: T.erfolge, icon: "pokal", art: "primary", on: () => this.el.append(erfolgFenster(zu)) }] });
    this.el.append(f.el);
  }

  private schliesse(): void { if (!this.el.isConnected) return; window.removeEventListener("keydown", this.onKey, true); this.el.remove(); this.frei(); this.fertig(); }
  dispose(): void { window.removeEventListener("keydown", this.onKey, true); this.el.remove(); }
}
