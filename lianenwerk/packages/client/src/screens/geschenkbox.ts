// Geschenkbox: sechs besondere Affen als Karten wie im Affenmenü. Ab Level 30 sucht man sich einen aus, dann zählt jeder geplatzte
// Ballon für ihn; der Stand der anderen bleibt. Jeder lässt sich auch sofort mit Affengeld holen.
import type { Content } from "@sim/content";
import { TEXTS, fill } from "@sim/texts";
import type { TowerDef } from "@sim/types";
import { audio } from "../audio";
import { geschenkbild } from "../kunst/heim/knoepfe";
import { bildAdresse } from "../kunst/stil";
import { profile } from "../store/app";
import { affenKarte } from "../ui/affenkarte";
import { packeAus } from "../ui/affenwahl";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { DorfHinten, geld, geldChip, img } from "../ui/kartenteile";
import { balken, fenster } from "../ui/komponenten";
import { turmFigur } from "../ui/sprites";
import { calm } from "./statistik";

const T = TEXTS.ui.box;

export class GeschenkboxScreen {
  readonly el: HTMLElement;
  private hinten: DorfHinten;
  private inhalt = h("div", { class: "gb-inhalt" });
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.el.querySelector(".modal, .wahl-seite")) this.zurueck(); };

  constructor(parent: HTMLElement, private c: Content, private zurueck: () => void) {
    this.el = h("div", { class: "affen-screen box-screen" });
    this.hinten = new DorfHinten(this.el);
    this.el.append(this.hinten.el, button("bm-zurueck", icon("zurueck"), zurueck, T.zurueck), this.inhalt);
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    this.zeichne();
  }

  private zeichne(): void {
    const auf = profile.boxOffen, n = profile.pr.tuerme.box.abLevel;
    this.inhalt.replaceChildren(
      h("header", { class: "gb-kopf" }, h("img", { attrs: { src: bildAdresse("geschenkbox", geschenkbild), alt: "", draggable: "false" } }),
        h("div", {}, h("h1", { text: T.titel }), h("p", { text: auf ? T.erklaerung : fill(T.zu, { n }) })),
        geldChip(profile.value.affengeld)),
      h("ul", { class: "gb-karten af-karten kommt" }, ...profile.boxAffen.map((id, i) => this.fach(this.c.tower.get(id)!, i, auf))));
  }

  /** Karte, Balken und Knöpfe eines Affen. */
  private fach(def: TowerDef, i: number, auf: boolean): HTMLElement {
    const ab = profile.pr.tuerme.box.abLevel, da = profile.isUnlocked(def.id), an = auf && !da && profile.value.box.wahl === def.id, st = profile.boxStand(def.id), preis = profile.pr.tuerme.box.preis;
    const o = { name: def.name, n: fmtInt(st.n), ziel: fmtInt(st.ziel) };
    const karte = affenKarte(def, {
      i, zu: !auf, fuss: !auf ? icon("schloss") + `<b>${fill(T.levelWort, { n: ab })}</b>` : da ? icon("haken") + `<b>${T.da}</b>` : "",
      label: !auf ? fill(T.zuAria, { name: def.name, n: ab }) : da ? fill(T.daAria, { name: def.name }) : fill(an ? T.gewaehltAria : T.waehlenAria, o),
      tun: (k) => { if (auf && !da) this.waehle(def); else if (!auf) { audio.play("ui_gesperrt"); neuStarten(k, "schuettel"); } },
    });
    const li = h("li", { class: "gb-fach" + (an ? " an" : "") + (da ? " da" : "") }, karte);
    if (!auf || da) return li;
    li.append(balken(st.k, fill(T.stand, o), "gold"),
      an ? h("p", { class: "gb-an", html: icon("haken") + `<b>${T.gewaehlt}</b>` }) : button("gruen-taste gb-wahl", `<b>${T.waehlen}</b>`, () => this.waehle(def), fill(T.waehlenAria, o)),
      button("gruen-taste orange gb-kauf", `<small>${T.kaufen}</small><span>${img(geld(false))}<b>${fmtInt(preis)}</b></span>`, () => this.kaufe(def), fill(T.kaufenAria, { name: def.name, n: fmtInt(preis) })));
    li.querySelector(".gb-kauf")!.classList.toggle("knapp", profile.value.affengeld < preis);
    return li;
  }

  private waehle(def: TowerDef): void {
    if (profile.value.box.wahl === def.id || !profile.waehleBox(def.id)) return;
    audio.play("ui_bestaetigen");
    this.zeichne();
    this.inhalt.querySelector(".gb-karten")!.classList.remove("kommt");
    this.fokus(def);
  }
  private fokus(def: TowerDef): void { this.el.querySelector<HTMLElement>(`[data-turm="${def.id}"]`)?.focus({ preventScroll: true }); }

  /** Kaufen fragt einmal nach; reicht das Affengeld nicht, sagt ein Fenster, wie viel fehlt. */
  private kaufe(def: TowerDef): void {
    const preis = profile.pr.tuerme.box.preis, rest = profile.value.affengeld - preis, zu = () => this.fokus(def), knapp = rest < 0;
    if (knapp) audio.play("ui_gesperrt");
    this.el.append(fenster({
      titel: fill(T.fragTitel, { name: def.name }), cls: "hd-frage", zu,
      inhalt: [turmFigur(def), knapp ? fill(T.fehlt, { n: fmtInt(-rest) }) : fill(T.fragText, { name: def.name, n: fmtInt(preis), rest: fmtInt(rest) })],
      tasten: [...(knapp ? [] : [{ text: T.fragJa, icon: "haken", art: "primary" as const, on: () => this.geholt(def) }]), { text: T.fragNein, icon: "zurueck", on: zu }],
    }).el);
  }
  private geholt(def: TowerDef): void {
    if (!profile.kaufeBox(def.id)) { audio.play("ui_gesperrt"); return; }
    audio.play("ui_kauf");
    this.zeichne();
    void packeAus(this.c, this.el, calm, [def.id]).then(() => this.fokus(def));
  }

  dispose(): void { window.removeEventListener("keydown", this.onKey); this.hinten.dispose(); this.el.remove(); }
}
