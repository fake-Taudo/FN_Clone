// Affen und Upgrades: Holzschild mit Name, Turm-XP und Beschreibung, links die große Karte des gewählten Upgrades mit „Freischalten“,
// rechts drei Pfade zu fünf runden Scheiben. Blau gehört dir, Rot ist als Nächstes dran, dahinter schlafen graue Affengesichter;
// Stufe 5 ist eine goldene Sonne. Der Blitz zeigt Upgrades mit einer Fähigkeit. Antippen wählt, der Knopf schaltet frei.
import type { Content } from "@sim/content";
import type { PathId, TowerDef } from "@sim/types";
import { upgradePrice } from "@sim/balance";
import { turmFaehigkeit } from "@sim/helden";
import { TEXTS, fill } from "@sim/texts";
import { bildAdresse } from "../kunst/stil";
import { bildkarte, scheibe, type ScheibenArt } from "../kunst/baumbild";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { badge } from "../ui/komponenten";
import { audio } from "../audio";
import { nachGruppen } from "../ui/gruppen";
import { profile } from "../store/app";

const T = TEXTS.ui.baum;
const PFADE: PathId[] = ["A", "B", "C"];

export class BaumScreen {
  readonly el: HTMLElement;
  private i = 0;
  private wahl: { p: PathId; i: number } = { p: "A", i: 0 };
  private tuerme: TowerDef[];
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape") this.zurueck(this.def); else if (e.key === "ArrowLeft") this.weiter(-1); else if (e.key === "ArrowRight") this.weiter(1); };

  constructor(parent: HTMLElement, private c: Content, private zurueck: (def: TowerDef) => void, start?: string) {
    this.tuerme = nachGruppen(c.towers, (id) => profile.rang(id)).filter((t) => profile.isUnlocked(t.id));
    this.el = h("div", { class: "baum-screen" });
    parent.append(this.el);
    this.i = Math.max(0, this.tuerme.findIndex((t) => t.id === start));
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
    return "zu";
  }

  private zeichne(): void {
    const def = this.def, { p, i } = this.wahl, up = def.pfade[p][i], art = this.art(p, i), frei = profile.stufen(def.id), fertig = PFADE.every((q) => frei[q] >= 5), mehrere = this.tuerme.length > 1;
    const kopf = h("header", { class: "bm-kopf" },
      mehrere ? button("bm-pfeil links", icon("zurueck"), () => this.weiter(-1), T.voriger) : null,
      h("div", { class: "bm-schild" }, h("div", { class: "bm-zeile" }, h("h1", { text: def.name }), fertig ? null : h("b", { class: "bm-xp", text: fill(T.xp, { n: fmtInt(profile.turmXp(def.id)) }), title: T.sammeln })), h("p", { text: def.beschreibung })),
      mehrere ? button("bm-pfeil rechts", icon("vor"), () => this.weiter(1), T.naechster) : null);
    const xp = profile.stufeXp(def, p, i + 1);
    const tat = art === "frei" ? h("div", { class: "bm-hat", html: icon("haken") + `<span>${T.gekauft}</span>` })
      : art === "zu" ? h("div", { class: "bm-erst", html: icon("schloss") + `<span>${fill(T.vorher, { name: def.pfade[p][i - 1].name })}</span>` })
        : button("bm-frei" + (art === "teuer" ? " teuer" : ""), `<span>${T.freischalten}</span><b>${fill(T.kosten, { n: fmtInt(xp) })}</b>`, () => this.schalteFrei(p, i), `${up.name}: ${T.freischalten} ${fmtInt(xp)} XP`);
    const karte = h("section", { class: "bm-karte" },
      h("h2", { text: up.name }),
      h("div", { class: "bm-bild" }, h("img", { attrs: { src: bildAdresse(`karte:${up.icon}:${art === "offen" ? "teuer" : art}:${i === 4}`, () => bildkarte(up.icon, art, i === 4)), alt: "", draggable: "false" } })),
      h("div", { class: "bm-worte" }, h("p", { class: "bm-text", text: up.text }), tat, h("p", { class: "bm-kosten", html: `<span>${T.spielkosten}</span>${icon("banane")}<b>${fmtInt(this.preis(p, i))}</b>` })));
    // Dünne Linien: von der Karte zu den drei Reihen und zwischen den Scheiben
    const baum = h("div", { class: "bm-baum" }, h("i", { class: "bm-klammer", attrs: { "aria-hidden": "true" } }));
    for (const q of PFADE) for (let k = 0; k < 5; k++) {
      const u = def.pfade[q][k], a = this.art(q, k), an = q === p && k === i, kann = turmFaehigkeit(def, { A: 0, B: 0, C: 0, [q]: k + 1 });
      const b = button("bm-knoten " + a + (an ? " an" : ""), `<span class="bm-scheibe"><img src="${bildAdresse(`kiesel:${u.icon}:${a}:${an}:${k === 4}`, () => scheibe(u.icon, a, an, k === 4))}" alt="" draggable="false">${kann ? `<i class="bm-blitz">${icon("blitz")}</i>` : ""}${a === "offen" ? badge().outerHTML : ""}</span><span class="bm-name">${u.name}</span>`, () => { this.wahl = { p: q, i: k }; this.zeichne(); }, `${fill(T.status, { name: u.name, stand: T.stand[a] })}${kann ? ". " + fill(T.faehigkeit, { name: kann.name }) : ""}`);
      b.setAttribute("aria-pressed", String(an));
      if (k) b.classList.add("weg");
      baum.append(b);
    }
    this.el.replaceChildren(button("bm-zurueck", icon("zurueck"), () => this.zurueck(this.def), T.zurueck), kopf, h("div", { class: "bm-inhalt" }, karte, baum));
  }

  private schalteFrei(p: PathId, i: number): void {
    if (!profile.schalteStufeFrei(this.def, p, i + 1)) { audio.play("ui_gesperrt"); neuStarten(this.el.querySelector<HTMLElement>(".bm-frei")!, "schuettel"); return; }
    audio.play("ui_freischaltung");
    this.zeichne();
    neuStarten(this.el.querySelector<HTMLElement>(".bm-knoten.an .bm-scheibe")!, "neu");
  }

  dispose(): void { window.removeEventListener("keydown", this.onKey); this.el.remove(); }
}
