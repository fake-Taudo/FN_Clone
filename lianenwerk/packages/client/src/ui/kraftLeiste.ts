// Kräfte in der Partie: gelber Blitzknopf neben „Start“. Er tauscht die Affen in der Leiste gegen die gekauften Kräfte.
// Sofort wirkende Kräfte zeigen erst eine kleine Karte mit „Einsetzen“ (sie kosten Affengeld), alle anderen setzt man auf die Karte.
import { TEXTS, fill } from "@sim/texts";
import { KRAEFTE, kraftErlaubt, type KraftDef } from "@sim/kraefte";
import type { ModeDef } from "@sim/types";
import { kraftknopf, sechseck } from "../kunst/wissensbild";
import { bildAdresse } from "../kunst/stil";
import { button, h, neuStarten } from "./dom";
import { icon } from "./icons";

const T = TEXTS.ui.kraefte;
export interface KraftAktionen {
  /** Sofort einsetzen. */
  sofort(k: KraftDef): void;
  /** Platz auf der Karte wählen; null = abbrechen. */
  setzen(k: KraftDef | null): void;
  /** Leiste auf oder zu. */
  offen(an: boolean): void;
  meldung(text: string): void;
}
export interface KraftLage { vorrat: Record<string, number>; kampf: boolean; ernte: boolean }

export class KraftLeiste {
  readonly knopf: HTMLButtonElement;
  readonly liste: HTMLElement;
  readonly karte: HTMLElement;
  offen = false;
  private wahl: KraftDef | null = null;
  private lage: KraftLage = { vorrat: {}, kampf: false, ernte: false };
  private key = "";

  constructor(private mode: ModeDef, private act: KraftAktionen) {
    this.knopf = button("kr-knopf", `<img src="${bildAdresse("kraftknopf", kraftknopf)}" alt="" draggable="false"><b class="kr-n"></b>`, () => this.zeige(!this.offen), T.knopf);
    this.knopf.setAttribute("aria-expanded", "false");
    this.liste = h("div", { class: "bb-list kr-liste", attrs: { "data-scroll": "", hidden: "" } });
    this.karte = h("div", { class: "kr-karte btn-feld", attrs: { hidden: "", role: "dialog" } });
    this.karte.addEventListener("pointerdown", (e) => e.stopPropagation());
  }

  private get frei(): boolean { return !!this.mode.sandkasten; }
  private n(id: string): number { return this.frei ? 99 : this.lage.vorrat[id] ?? 0; }

  update(lage: KraftLage): void {
    this.lage = lage;
    const key = KRAEFTE.map((k) => this.n(k.id)).join() + lage.kampf + lage.ernte + this.offen;
    if (key === this.key) return;
    this.key = key;
    const summe = this.frei ? 0 : KRAEFTE.reduce((s, k) => s + this.n(k.id), 0), b = this.knopf.querySelector(".kr-n")!;
    b.textContent = summe ? String(summe) : ""; (b as HTMLElement).hidden = !summe;
    this.knopf.setAttribute("aria-label", this.frei ? T.knopf : fill(T.knopfAria, { n: summe }));
    if (this.offen) this.zeichne();
    if (this.wahl) { if (!this.n(this.wahl.id)) this.schliesseKarte(); else if (!this.karte.hidden) this.zeigeKarte(this.wahl); }
  }

  zeige(an: boolean): void {
    if (an === this.offen) return;
    this.offen = an;
    this.knopf.classList.toggle("an", an);
    this.knopf.setAttribute("aria-expanded", String(an));
    this.liste.hidden = !an;
    if (!an) { this.schliesseKarte(); this.act.setzen(null); } else this.zeichne();
    this.act.offen(an);
  }

  /** Grund, warum es gerade nicht geht; null = geht. */
  private grund(k: KraftDef): string | null {
    if (!kraftErlaubt(this.mode, k)) return T.hierNicht;
    if (k.nurKampf && !this.lage.kampf) return T.nurRunde;
    if (k.id === "ernte" && this.lage.ernte) return T.ernteLaeuft;
    return null;
  }

  private zeichne(): void {
    const da = KRAEFTE.filter((k) => this.n(k.id) > 0), y = this.liste.scrollTop, x = this.liste.scrollLeft;
    this.liste.replaceChildren(...(da.length ? da.map((k) => {
      const zu = this.grund(k), n = this.n(k.id);
      const b = button("kr-item" + (zu ? " zu" : "") + (this.wahl === k ? " an" : ""), `<img class="kr-sechs" src="${bildAdresse("sechseck:true", () => sechseck(true))}" alt="" draggable="false">${icon(k.icon, "kr-bild")}${this.frei ? "" : `<b class="kl-zahl">${n}</b>`}`, () => this.waehle(k), fill(T.einsetzenAria, { name: k.name, n: this.frei ? "∞" : n }) + (zu ? ". " + zu : ""));
      b.dataset.kraft = k.id;
      return b;
    }) : [h("p", { class: "kr-leer", text: T.leer })]));
    this.liste.scrollTop = y; this.liste.scrollLeft = x;
  }

  private waehle(k: KraftDef): void {
    if (this.wahl === k) { this.schliesseKarte(); this.act.setzen(null); return; }
    this.act.setzen(null);
    this.wahl = k;
    const zu = this.grund(k);
    this.zeichne();
    if (k.ziel === "keins" || zu) this.zeigeKarte(k);
    else { this.karte.hidden = true; this.act.setzen(k); }
  }

  /** Kleine Karte neben der Leiste: Bild, Name, Wirkung und der grüne Knopf. */
  private zeigeKarte(k: KraftDef): void {
    const zu = this.grund(k), kachel = this.liste.querySelector<HTMLElement>(`[data-kraft="${k.id}"]`);
    this.karte.hidden = false;
    this.karte.setAttribute("aria-label", k.name);
    this.karte.replaceChildren(h("span", { class: "kr-gross", html: icon(k.icon) }), h("div", {}, h("b", { text: k.name }), h("p", { text: zu ? `${k.kurz}. ${zu}.` : k.text })),
      zu ? button("kr-tat grau", icon("schliessen") + `<span>${T.zu}</span>`, () => this.schliesseKarte(true), T.zu)
        : button("kr-tat", `<span>${T.einsetzen}</span>`, () => { this.schliesseKarte(); this.act.sofort(k); }, fill(T.einsetzenAria, { name: k.name, n: this.n(k.id) })));
    const r = kachel?.getBoundingClientRect(), oben = r ? r.top + r.height / 2 : 0;
    this.karte.style.setProperty("--y", `${Math.round(oben)}px`);
  }
  private schliesseKarte(zeichnen = false): void { this.wahl = null; this.karte.hidden = true; if (zeichnen || this.offen) this.zeichne(); }
  /** Aufgestellt oder abgebrochen: Kachel wieder abwählen. */
  fertig(): void { if (this.wahl) this.schliesseKarte(); }
  schuetteln(id: string): void { const b = this.liste.querySelector<HTMLElement>(`[data-kraft="${id}"]`); if (b) neuStarten(b, "schuettel"); }
}
