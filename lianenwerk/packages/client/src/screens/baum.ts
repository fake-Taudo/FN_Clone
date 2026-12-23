// Affen und Upgrades: Holzschild mit Name und Turm-XP, links die Bildkarte des gewählten Upgrades mit „Freischalten“,
// rechts der Baum aus drei Pfaden zu fünf Stufen. Antippen wählt, der Knopf schaltet frei.
import type { Content } from "@sim/content";
import type { PathId, TowerDef } from "@sim/types";
import { upgradePrice } from "@sim/balance";
import { TEXTS, fill } from "@sim/texts";
import { bildAdresse } from "../kunst/stil";
import { scheibe, type ScheibenArt } from "../kunst/symbole";
import { hatAffenbild } from "../kunst/affen";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { audio } from "../audio";
import { badge } from "../ui/komponenten";
import { towerIconUrl, turmFigur } from "../ui/sprites";
import { profile } from "../store/app";

const T = TEXTS.ui.baum;
const PFADE: PathId[] = ["A", "B", "C"];

export class BaumScreen {
  readonly el: HTMLElement;
  private i = 0;
  private wahl: { p: PathId; i: number } = { p: "A", i: 0 };
  private leiste = h("nav", { class: "bm-leiste", attrs: { "aria-label": T.auswahl, "data-scroll": "" } });
  private tuerme: TowerDef[];
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape") this.zurueck(); else if (e.key === "ArrowLeft") this.weiter(-1); else if (e.key === "ArrowRight") this.weiter(1); };

  constructor(parent: HTMLElement, private c: Content, private zurueck: () => void) {
    this.tuerme = c.towers.filter((t) => hatAffenbild(t.id) && profile.isUnlocked("turm", t.id));
    this.el = h("div", { class: "baum-screen" });
    parent.append(this.el);
    // Zuerst der Affe, der gerade etwas lernen kann
    this.i = Math.max(0, this.tuerme.findIndex((t) => profile.kannAufwerten(t)));
    this.waehleNaechste();
    window.addEventListener("keydown", this.onKey);
    this.zeichne();
  }

  /** Preis im Spiel auf „Mittel“; die XP zum Freischalten hängen daran. */
  private preis(p: PathId, i: number): number { return upgradePrice(this.c, this.def, p, i + 1, this.c.mode.get("mittel")!); }
  private get def(): TowerDef { return this.tuerme[this.i]; }
  private weiter(d: number): void { this.zeige((this.i + d + this.tuerme.length) % this.tuerme.length); }
  private zeige(i: number): void { this.i = i; this.waehleNaechste(); this.zeichne(); }

  /** Vorauswahl: die günstigste Stufe, die als Nächstes dran ist; ist alles frei, die erste. */
  private waehleNaechste(): void {
    const frei = profile.stufen(this.def.id);
    const offen = PFADE.filter((p) => frei[p] < 5).sort((a, b) => profile.stufeXp(this.def, a, frei[a] + 1) - profile.stufeXp(this.def, b, frei[b] + 1))[0];
    this.wahl = offen ? { p: offen, i: frei[offen] } : { p: "A", i: 0 };
  }

  /** Zustand eines Upgrades: frei, bezahlbar, zu teuer oder noch nicht an der Reihe. */
  private art(p: PathId, i: number): ScheibenArt {
    const frei = profile.stufen(this.def.id)[p];
    if (i < frei) return "frei";
    if (i === frei) return profile.turmXp(this.def.id) >= profile.stufeXp(this.def, p, i + 1) ? "offen" : "teuer";
    return i === 4 ? "meister" : "zu";
  }

  private zeichne(): void {
    const def = this.def, { p, i } = this.wahl, up = def.pfade[p][i], art = this.art(p, i), frei = profile.stufen(def.id), fertig = PFADE.every((q) => frei[q] >= 5);
    const kopf = h("header", { class: "bm-kopf" },
      button("bm-pfeil links", icon("zurueck"), () => this.weiter(-1), T.voriger),
      h("div", { class: "bm-schild" }, h("div", { class: "bm-zeile" }, h("h1", { text: def.name }), fertig ? null : h("b", { class: "bm-xp", text: fill(T.xp, { n: fmtInt(profile.turmXp(def.id)) }), title: T.sammeln })), h("p", { text: def.rolle })),
      button("bm-pfeil rechts", icon("vor"), () => this.weiter(1), T.naechster));
    const xp = profile.stufeXp(def, p, i + 1);
    const tat = art === "frei" ? h("div", { class: "bm-hat", html: icon("haken") + `<span>${T.gekauft}</span>` })
      : art === "zu" || art === "meister" ? h("div", { class: "bm-erst", html: icon("schloss") + `<span>${fill(T.vorher, { name: def.pfade[p][i - 1].name })}</span>` })
        : button("bm-frei" + (art === "teuer" ? " teuer" : ""), `<span>${T.freischalten}</span><b>${fill(T.kosten, { n: fmtInt(xp) })}</b>`, () => this.schalteFrei(p, i), `${up.name}: ${T.freischalten} ${fmtInt(xp)} XP`);
    const karte = h("section", { class: "bm-karte" },
      h("h2", { text: up.name }),
      h("div", { class: "bm-bild" }, turmFigur(def), h("span", { class: "bm-gross", html: icon(up.icon) })),
      h("div", { class: "bm-worte" }, h("p", { class: "bm-text", text: up.text }), tat, h("p", { class: "bm-kosten", html: `<span>${T.spielkosten}</span>${icon("banane")}<b>${fmtInt(this.preis(p, i))}</b>` })));
    const baum = h("div", { class: "bm-baum" });
    for (const q of PFADE) for (let k = 0; k < 5; k++) {
      const u = def.pfade[q][k], a = this.art(q, k), an = q === p && k === i;
      const b = button("bm-knoten " + a + (an ? " an" : ""), `<span class="bm-scheibe"><img src="${bildAdresse(`scheibe:${u.icon}:${a}:${an}`, () => scheibe(u.icon, a, an))}" alt="" draggable="false">${k === 3 ? `<i class="bm-blitz">${icon("blitz")}</i>` : ""}</span><span class="bm-name">${u.name}</span>`, () => { this.wahl = { p: q, i: k }; this.zeichne(); }, u.name);
      b.setAttribute("aria-pressed", String(an));
      if (k) b.classList.add(k < frei[q] + 1 ? "weg-frei" : "weg-zu");
      baum.append(b);
    }
    this.el.replaceChildren(button("bm-zurueck", icon("zurueck"), this.zurueck, T.zurueck), kopf, h("div", { class: "bm-inhalt" }, karte, baum), this.leiste);
    this.fuelleLeiste();
  }

  /** Alle Affen zum direkten Springen; das Ausrufezeichen zeigt, wer eine Stufe freischalten kann. */
  private fuelleLeiste(): void {
    const x = this.leiste.scrollLeft;
    this.leiste.replaceChildren(...this.tuerme.map((t, n) => {
      const an = n === this.i, reif = profile.kannAufwerten(t);
      const b = button("bm-kopfbild" + (an ? " an" : ""), `<img src="${towerIconUrl(t)}" alt="" draggable="false">`, () => this.zeige(n), reif ? `${t.name} (${T.bereit})` : t.name);
      if (an) b.setAttribute("aria-current", "true");
      if (reif) b.append(badge());
      return b;
    }));
    this.leiste.scrollLeft = x;
    const an = this.leiste.children[this.i] as HTMLElement | undefined;
    if (an && (an.offsetLeft < this.leiste.scrollLeft || an.offsetLeft + an.offsetWidth > this.leiste.scrollLeft + this.leiste.clientWidth)) this.leiste.scrollLeft = an.offsetLeft - this.leiste.clientWidth / 2 + an.offsetWidth / 2;
  }

  private schalteFrei(p: PathId, i: number): void {
    if (!profile.schalteStufeFrei(this.def, p, i + 1)) { audio.play("ui_gesperrt"); neuStarten(this.el.querySelector<HTMLElement>(".bm-frei")!, "schuettel"); return; }
    audio.play("ui_freischaltung");
    this.zeichne();
    neuStarten(this.el.querySelector<HTMLElement>(".bm-knoten.an .bm-scheibe")!, "neu");
  }

  dispose(): void { window.removeEventListener("keydown", this.onKey); this.el.remove(); }
}
