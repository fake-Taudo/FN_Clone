// Setzt das Dorf aus Einzelbildern zusammen. Die Browser-Ebenen übernehmen die Bewegung (Wolken, Mühlenflügel, Tiefe),
// es läuft also keine eigene Zeichenschleife. Maße in Dorf-Einheiten; `--e` ist die Größe einer Einheit in Pixeln.
import { h, neuStarten } from "../ui/dom";
import { bildAdresse } from "./stil";
import * as D from "./dorf";

type Format = "quer" | "flach" | "hoch" | "schmal";
type Platz = [x: number, y: number, mass: number];
/** Mittelpunkt, Fußhöhe und Größe je Format. */
const PLAETZE: Record<Format, Record<"huette" | "baum" | "muehle" | "truhe" | "ranka" | "fels", Platz> & { palmen: [number, number, number, number][]; breite: number; heben: number }> = {
  quer: { breite: 1780, heben: 0, huette: [500, 868, 0.94], baum: [1000, 916, 0.82], muehle: [1508, 866, 0.82], truhe: [208, 1000, 0.86], ranka: [1800, 1006, 0.84], fels: [-20, 900, 0.8], palmen: [[258, 850, 1, 0], [1770, 846, 1.06, 1], [2060, 880, 0.94, 0], [-180, 880, 1.04, 1]] },
  // Handy quer: Die Menüknöpfe reichen bis ins Dorf, darum steht die Truhe weiter hinten links
  flach: { breite: 1780, heben: 0, huette: [500, 868, 0.94], baum: [1000, 916, 0.82], muehle: [1508, 866, 0.82], truhe: [-70, 896, 0.98], ranka: [1800, 1006, 0.84], fels: [2300, 900, 0.8], palmen: [[258, 850, 1, 0], [1770, 846, 1.06, 1], [2060, 880, 0.94, 0], [-180, 880, 1.04, 1]] },
  hoch: { breite: 1040, heben: 0, huette: [690, 852, 0.74], baum: [1000, 930, 0.84], muehle: [1326, 850, 0.72], truhe: [590, 1000, 0.7], ranka: [1412, 1010, 0.74], fels: [330, 880, 0.7], palmen: [[520, 836, 0.84, 1], [1490, 836, 0.88, 0], [180, 860, 0.9, 0], [1830, 870, 0.9, 1]] },
  schmal: { breite: 800, heben: 150, huette: [742, 838, 0.56], baum: [1000, 916, 0.74], muehle: [1270, 838, 0.58], truhe: [700, 1000, 0.62], ranka: [1300, 1010, 0.72], fels: [560, 860, 0.5], palmen: [[634, 826, 0.66, 1], [1384, 826, 0.68, 0], [440, 850, 0.8, 0], [1560, 850, 0.8, 1]] },
};
const px = (n: number) => `calc(${n} * var(--e))`;
const bildEl = (name: string, svg: () => string, cls = "") => h("img", { class: "df-b " + cls, attrs: { src: bildAdresse("dorf:" + name, svg), alt: "", draggable: "false", "aria-hidden": "true" } });

export class Dorf {
  readonly el: HTMLElement;
  /** Tippflächen, die das Menü über Baum, Truhe und Ranka legt. */
  readonly orte = { baum: { x: 0, y: 0, b: 0, h: 0 }, truhe: { x: 0, y: 0, b: 0, h: 0 }, ranka: { x: 0, y: 0, b: 0, h: 0 } };
  private ebenen: [HTMLElement, number][] = [];
  private mitte: HTMLElement;
  private format: Format | "" = "";
  private baumEl: HTMLElement | null = null;
  private truheEl: HTMLImageElement | null = null;
  private truheT = 0;

  constructor(private still: boolean, private tiefe: boolean) {
    const wolken = h("div", { class: "df-ebene df-wolken" }, ...[[-420, 120, 0, 0], [180, 250, 1, -30], [820, 90, 0, -64], [1500, 210, 1, -20], [1980, 110, 0, -48]].map(([x, y, n, start]) => {
      const w = bildEl("wolke" + n, () => D.wolke(n), "df-wolke");
      Object.assign(w.style, { left: px(x), top: px(y), width: px(520), animationDelay: start + "s" });
      return w;
    }));
    const ebene = (cls: string, name: string, svg: () => string, y: number) => { const b = bildEl(name, svg); Object.assign(b.style, { left: px(-600), top: px(y), width: px(3200) }); return h("div", { class: "df-ebene " + cls }, b); };
    const fern = ebene("df-fern", "fern", D.fern, 200), hecke = ebene("df-hecke", "hecke", D.hecke, 420), boden = ebene("df-boden", "boden", D.boden, 640);
    this.mitte = h("div", { class: "df-ebene df-mitte" });
    this.ebenen = [[wolken, 4], [fern, 8], [hecke, 14], [boden, 20], [this.mitte, 20]];
    this.el = h("div", { class: "dorf" + (still ? " ruht" : ""), attrs: { "aria-hidden": "true" } }, wolken, fern, hecke, boden, this.mitte);
  }

  /** Ein Gegenstand, dessen Fuß (Anteil `fuss` der Bildhöhe) auf y steht. */
  private setze(el: HTMLElement, [x, y, m]: Platz, b: number, hoehe: number, fuss: number): HTMLElement {
    Object.assign(el.style, { left: px(x - (b * m) / 2), top: px(y - fuss * m), width: px(b * m), height: px(hoehe * m) });
    return el;
  }

  groesse(b: number, hoehe: number): void {
    const format: Format = b > hoehe * 1.9 ? "flach" : b > hoehe * 1.12 ? "quer" : b < 700 ? "schmal" : "hoch", P = PLAETZE[format];
    const e = Math.min(hoehe / 1290, b / P.breite), rest = hoehe - 1290 * e, heben = Math.min(P.heben * e, rest);
    this.el.style.setProperty("--e", e.toFixed(4) + "px");
    this.el.style.setProperty("--oben", (rest - heben).toFixed(1) + "px");
    this.el.style.setProperty("--links", (b / 2 - 1000 * e).toFixed(1) + "px");
    if (format !== this.format) { this.format = format; this.stelleAuf(P); }
    const ort = (o: { x: number; y: number; b: number; h: number }, [x, y, m]: Platz, br: number, ho: number, fuss: number) => Object.assign(o, { x: b / 2 + (x - 1000 - (br * m) / 2) * e, y: rest - heben + (y - fuss * m) * e, b: br * m * e, h: ho * m * e });
    ort(this.orte.baum, P.baum, 400, 660, 690); ort(this.orte.truhe, P.truhe, 240, 230, 214); ort(this.orte.ranka, P.ranka, 340, 360, 340);
  }

  private stelleAuf(P: (typeof PLAETZE)[Format]): void {
    const muehle = this.setze(h("div", { class: "df-ding" }, bildEl("muehle", D.muehle)), P.muehle, 380, 620, 600);
    const fl = bildEl("fluegel", D.fluegel, "df-fluegel"), m = P.muehle[2];
    Object.assign(fl.style, { width: px(480 * m), height: px(480 * m), left: px((190 - 240) * m), top: px((214 - 240) * m) });
    muehle.append(fl);
    const baum = this.setze(h("div", { class: "df-ding df-baum" }, bildEl("herzbaum", D.herzbaum)), P.baum, 640, 760, 720);
    const truhe = bildEl("truhe", () => D.truhe(false)) as HTMLImageElement;
    this.baumEl = baum; this.truheEl = truhe;
    this.mitte.replaceChildren(
      ...P.palmen.map(([x, y, g, n]) => this.setze(h("div", { class: "df-ding" }, bildEl("palme" + n, () => D.palmenbild(n))), [x, y, g], 440, 560, 548)),
      this.setze(h("div", { class: "df-ding" }, bildEl("felsen", D.felsen)), P.fels, 460, 330, 316),
      this.setze(h("div", { class: "df-ding" }, bildEl("werkstatt", D.werkstatt)), P.huette, 520, 550, 524), muehle, baum,
      this.setze(h("div", { class: "df-ding" }, bildEl("podest", D.podest)), [P.ranka[0], P.ranka[1] + 8, P.ranka[2] * 1.1], 260, 90, 52),
      this.setze(h("div", { class: "df-ding" }, bildEl("podest", D.podest)), [P.truhe[0], P.truhe[1] + 4, P.truhe[2] * 1.16], 260, 90, 52),
      this.setze(h("div", { class: "df-ding df-truhe" }, truhe), P.truhe, 240, 230, 214));
  }

  /** Tiefe: Zeiger oder Neigung, je -1 bis 1. */
  zeiger(x: number, y: number): void {
    if (!this.tiefe || this.still) return;
    const g = (n: number) => Math.max(-1, Math.min(1, n));
    for (const [el, w] of this.ebenen) el.style.transform = `translate3d(${(-g(x) * w).toFixed(1)}px, ${(-g(y) * w * 0.25).toFixed(1)}px, 0)`;
  }
  tippBaum(): void { if (this.baumEl && !this.still) neuStarten(this.baumEl, "wippt"); }
  tippTruhe(): void {
    if (!this.truheEl) return;
    const t = this.truheEl;
    t.src = bildAdresse("dorf:truhe-auf", () => D.truhe(true));
    if (!this.still) neuStarten(t.parentElement!, "wippt");
    clearTimeout(this.truheT);
    this.truheT = window.setTimeout(() => { t.src = bildAdresse("dorf:truhe", () => D.truhe(false)); }, 4200);
  }
  dispose(): void { clearTimeout(this.truheT); this.el.remove(); }
}
