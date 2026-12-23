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
import { turmFigur } from "../ui/sprites";
import { profile } from "../store/app";

const T = TEXTS.ui.baum;
const PFADE: PathId[] = ["A", "B", "C"];
/** Stilprobe: fester Beispielstand, bis die Türme wirklich XP sammeln. */
const PROBE = { xp: 640, frei: { A: 3, B: 1, C: 0 } as Record<PathId, number> };

export class BaumScreen {
  readonly el: HTMLElement;
  private i = 0;
  private wahl: { p: PathId; i: number } = { p: "B", i: 1 };
  private stand = { xp: PROBE.xp, frei: { ...PROBE.frei } };
  private tuerme: TowerDef[];
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape") this.zurueck(); else if (e.key === "ArrowLeft") this.weiter(-1); else if (e.key === "ArrowRight") this.weiter(1); };

  constructor(parent: HTMLElement, private c: Content, private zurueck: () => void) {
    this.tuerme = c.towers.filter((t) => hatAffenbild(t.id) && profile.isUnlocked("turm", t.id));
    this.el = h("div", { class: "baum-screen" });
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    this.zeichne();
  }

  /** Preis im Spiel auf „Mittel“; die XP zum Freischalten hängen daran. */
  private preis(p: PathId, i: number): number { return upgradePrice(this.c, this.def, p, i + 1, this.c.mode.get("mittel")!); }
  private xpKosten(p: PathId, i: number): number { return Math.round((this.preis(p, i) * (0.8 + i * 0.3)) / 10) * 10; }
  private get def(): TowerDef { return this.tuerme[this.i]; }
  private weiter(d: number): void { this.i = (this.i + d + this.tuerme.length) % this.tuerme.length; this.zeichne(); }

  /** Zustand eines Upgrades: frei, bezahlbar, zu teuer oder noch nicht an der Reihe. */
  private art(p: PathId, i: number): ScheibenArt {
    const frei = this.stand.frei[p];
    if (i < frei) return "frei";
    if (i === frei) return this.stand.xp >= this.xpKosten(p, i) ? "offen" : "teuer";
    return i === 4 ? "meister" : "zu";
  }

  private zeichne(): void {
    const def = this.def, { p, i } = this.wahl, up = def.pfade[p][i], art = this.art(p, i);
    const kopf = h("header", { class: "bm-kopf" },
      button("bm-pfeil links", icon("zurueck"), () => this.weiter(-1), T.voriger),
      h("div", { class: "bm-schild" }, h("div", { class: "bm-zeile" }, h("h1", { text: def.name }), h("b", { class: "bm-xp", text: fill(T.xp, { n: fmtInt(this.stand.xp) }) })), h("p", { text: def.rolle })),
      button("bm-pfeil rechts", icon("vor"), () => this.weiter(1), T.naechster));
    const xp = this.xpKosten(p, i);
    const tat = art === "frei" ? h("div", { class: "bm-hat", html: icon("haken") + `<span>${T.gekauft}</span>` })
      : art === "zu" || art === "meister" ? h("div", { class: "bm-erst", html: icon("schloss") + `<span>${fill(T.vorher, { name: def.pfade[p][i - 1].name })}</span>` })
        : button("bm-frei" + (art === "teuer" ? " teuer" : ""), `<span>${T.freischalten}</span><b>${fill(T.kosten, { n: fmtInt(xp) })}</b>`, () => this.schalteFrei(p, i, xp), `${up.name}: ${T.freischalten} ${fmtInt(xp)} XP`);
    const karte = h("section", { class: "bm-karte" },
      h("h2", { text: up.name }),
      h("div", { class: "bm-bild" }, turmFigur(def, 256), h("span", { class: "bm-gross", html: icon(up.icon) })),
      h("div", { class: "bm-worte" }, h("p", { class: "bm-text", text: up.text }), tat, h("p", { class: "bm-kosten", html: `<span>${T.spielkosten}</span>${icon("banane")}<b>${fmtInt(this.preis(p, i))}</b>` })));
    const baum = h("div", { class: "bm-baum" });
    for (const q of PFADE) for (let k = 0; k < 5; k++) {
      const u = def.pfade[q][k], a = this.art(q, k), an = q === p && k === i;
      const b = button("bm-knoten " + a + (an ? " an" : ""), `<span class="bm-scheibe"><img src="${bildAdresse(`scheibe:${u.icon}:${a}:${an}`, () => scheibe(u.icon, a, an))}" alt="" draggable="false">${k === 3 ? `<i class="bm-blitz">${icon("blitz")}</i>` : ""}</span><span class="bm-name">${u.name}</span>`, () => { this.wahl = { p: q, i: k }; this.zeichne(); }, u.name);
      b.setAttribute("aria-pressed", String(an));
      if (k) b.classList.add(k < this.stand.frei[q] + 1 ? "weg-frei" : "weg-zu");
      baum.append(b);
    }
    this.el.replaceChildren(button("bm-zurueck", icon("zurueck"), this.zurueck, T.zurueck), kopf, h("div", { class: "bm-inhalt" }, karte, baum));
  }

  private schalteFrei(p: PathId, i: number, xp: number): void {
    if (this.stand.xp < xp) { neuStarten(this.el.querySelector<HTMLElement>(".bm-frei")!, "schuettel"); return; }
    this.stand.xp -= xp;
    this.stand.frei[p] = i + 1;
    this.zeichne();
    neuStarten(this.el.querySelector<HTMLElement>(".bm-knoten.an .bm-scheibe")!, "neu");
  }

  dispose(): void { window.removeEventListener("keydown", this.onKey); this.el.remove(); }
}
