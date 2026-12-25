// Sandkasten-Leiste: Ballons auf Knopfdruck, Menge, Eigenschaften, Runde wählen und Feld leeren.
// Angeboten werden nur Ballons, die im Profil schon einmal vorkamen.
import type { Content, UnitDef } from "@sim/content";
import type { ModId } from "@sim/balance";
import { TEXTS, fill } from "@sim/texts";
import { button, h } from "./dom";
import { icon } from "./icons";
import { img, modusBild } from "./kartenteile";
import { balloonChipUrl } from "./sprites";

const T = TEXTS.ui.sandkasten;
const MENGEN = [1, 5, 10, 25, 100];
/** Mehr als zwei Eigenschaften trägt kein Ballon. */
const MODS_MAX = 2;

export interface SandkastenActions {
  ballon(unit: string, n: number, mods: ModId[]): void;
  runde(n: number): void;
  leeren(): void;
}

export class SandkastenLeiste {
  readonly el: HTMLElement;
  private feld: HTMLElement;
  private taste: HTMLButtonElement;
  private menge = 5;
  private mods: ModId[] = [];
  private runde = 1;
  private bau = true;
  private rundeEl = h("b", { class: "sk-zahl", attrs: { "aria-live": "polite" } });
  private rundeTasten: HTMLButtonElement[] = [];

  constructor(private c: Content, gesehen: (id: string) => boolean, private max: number, farbenblind: boolean, private act: SandkastenActions) {
    this.taste = button("sk-auf", img(modusBild("sandkasten")) + `<span>${T.titel}</span>`, () => this.zeige(!!this.feld.hidden), T.oeffnen);
    const einheiten = c.unitList.filter((u) => gesehen(u.id));
    const mengen = h("div", { class: "sk-reihe", attrs: { role: "radiogroup", "aria-label": T.menge } }, ...MENGEN.map((n) => this.wahl(String(n), n === this.menge, () => { this.menge = n; })));
    const mods = h("div", { class: "sk-reihe", attrs: { role: "group", "aria-label": T.mods } }, ...c.modifiers.map((m) => {
      const b = button("sk-wahl", `<span>${m.name}</span>`, () => {
        const an = !this.mods.includes(m.id as ModId);
        this.mods = an ? [...this.mods, m.id as ModId].slice(-MODS_MAX) : this.mods.filter((x) => x !== m.id);
        mods.querySelectorAll("button").forEach((x, i) => { const ist = this.mods.includes(c.modifiers[i].id as ModId); x.classList.toggle("an", ist); x.setAttribute("aria-pressed", String(ist)); });
      }, m.name);
      b.setAttribute("aria-pressed", "false");
      return b;
    }));
    const ballons = h("div", { class: "sk-ballons" }, ...einheiten.map((u) => this.ballon(u, farbenblind)));
    this.rundeTasten = [-10, -1, 1, 10].map((d) => button("sk-wahl", `<span>${d > 0 ? "+" : "−"}${Math.abs(d)}</span>`, () => this.act.runde(Math.max(1, Math.min(this.max, this.runde + d))), `${d > 0 ? T.plus : T.minus}: ${Math.abs(d)}`));
    this.feld = h("div", { class: "sk-feld", attrs: { role: "group", "aria-label": T.titel } },
      h("h3", { text: T.ballon }), einheiten.length ? ballons : h("p", { text: T.leer }),
      h("h3", { text: T.menge }), mengen,
      h("h3", { text: T.mods }), mods,
      h("h3", { text: T.runde }), h("div", { class: "sk-reihe sk-runde" }, this.rundeTasten[0], this.rundeTasten[1], this.rundeEl, this.rundeTasten[2], this.rundeTasten[3]),
      button("sk-leeren", icon("muell") + `<span>${T.leeren}</span>`, () => this.act.leeren(), T.leeren));
    this.feld.hidden = true;
    this.el = h("div", { class: "sandkasten" }, this.taste, this.feld);
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.el.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });
  }

  get offen(): boolean { return !this.feld.hidden; }

  zeige(auf: boolean): void {
    this.feld.hidden = !auf;
    this.taste.classList.toggle("an", auf);
    this.taste.setAttribute("aria-expanded", String(auf));
    this.taste.setAttribute("aria-label", auf ? T.zu : T.oeffnen);
  }

  /** Runde aus dem Spiel; gewählt werden kann sie nur zwischen den Runden. */
  update(runde: number, bau: boolean): void {
    if (runde === this.runde && bau === this.bau && this.rundeEl.textContent) return;
    this.runde = runde;
    this.bau = bau;
    this.rundeEl.textContent = String(runde);
    this.rundeEl.title = bau ? "" : T.laeuft;
    for (const b of this.rundeTasten) b.disabled = !bau;
  }

  private wahl(text: string, an: boolean, tu: () => void): HTMLButtonElement {
    const b = button("sk-wahl" + (an ? " an" : ""), `<span>${text}</span>`, () => {
      tu();
      for (const x of b.parentElement!.children) { x.classList.toggle("an", x === b); x.setAttribute("aria-checked", String(x === b)); }
    }, text);
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(an));
    return b;
  }

  private ballon(u: UnitDef, farbenblind: boolean): HTMLButtonElement {
    return button("sk-ballon", `<img src="${balloonChipUrl(this.c, u.id, 48, farbenblind)}" alt="" draggable="false">`, () => this.act.ballon(u.id, this.menge, this.mods), fill(T.aria, { name: u.name, n: this.menge }));
  }
}
