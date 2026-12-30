// Startbildschirm: Ranka und die drei Helden vorn, dahinter Affen aus allen vier Gruppen auf einem Blätterhügel, oben ein
// Grauwerk-Luftschiff, an den Rändern Ballons. Nach dem Sturzflug des Doppeldeckers springt alles aus der Mitte auf (`auftritt`),
// START lässt es wieder zusammenschrumpfen und führt ins Hauptmenü. Alle Maße in Einheiten (--e), je Format eine Aufstellung.
import { TEXTS, fill } from "@sim/texts";
import { APP_VERSION } from "../appInfo";
import { affenKopf, affenbild } from "../kunst/affen";
import { ballon, himmel, huegel, luftschiff } from "../kunst/startbild";
import { bild, bildAdresse } from "../kunst/stil";
import { Logo } from "../render/logo";
import { profile } from "../store/app";
import { button, h } from "../ui/dom";
import { levelStern } from "../ui/komponenten";
import { sturzflug } from "./vorspann";

const T = TEXTS.ui.start;
/** Gesichtsmitte x, y, Größe und ob die Figur nach links schaut. */
type Platz = [id: string, x: number, y: number, m: number, links?: 1];
/** Mitte x, Oberkante y, Breite, Höhe. */
type Kasten = [x: number, y: number, b: number, h: number];
interface Aufstellung { breite: number; hoehe: number; hinten: Platz[]; vorn: Platz[]; huegel: Kasten; busch: Kasten; schiff: Kasten; logo: [number, number, number]; wort: number; unter: number; knopf: number }

const QUER: Aufstellung = {
  breite: 1260, hoehe: 872,
  hinten: [["T14", 630, 188, 0.6], ["T23", 478, 198, 0.6, 1], ["T05", 786, 198, 0.6], ["T15", 336, 236, 0.62, 1], ["T16", 930, 236, 0.62], ["T19", 212, 316, 0.62, 1], ["T11", 1052, 316, 0.62], ["T06", 118, 432, 0.62, 1], ["T01", 1144, 432, 0.62]],
  vorn: [["H02", 494, 350, 0.9, 1], ["H03", 766, 350, 0.9], ["ranka", 300, 458, 1.02, 1], ["H01", 960, 458, 1.02]],
  huegel: [630, 252, 1180, 440], busch: [630, 584, 1220, 130], schiff: [630, -132, 340, 266], logo: [630, 518, 660], wort: 66, unter: 706, knopf: 758,
};
/** Handy quer: breiter und flacher, damit START groß genug zum Tippen bleibt. */
const FLACH: Aufstellung = {
  breite: 1420, hoehe: 790,
  hinten: [["T14", 710, 172, 0.58], ["T23", 548, 178, 0.58, 1], ["T05", 874, 178, 0.58], ["T15", 392, 204, 0.6, 1], ["T16", 1034, 204, 0.6], ["T19", 250, 266, 0.6, 1], ["T11", 1174, 266, 0.6], ["T06", 144, 364, 0.6, 1], ["T01", 1278, 364, 0.6]],
  vorn: [["H02", 566, 312, 0.86, 1], ["H03", 854, 312, 0.86], ["ranka", 344, 392, 0.98, 1], ["H01", 1076, 392, 0.98]],
  huegel: [710, 226, 1300, 400], busch: [710, 520, 1360, 120], schiff: [710, -122, 290, 227], logo: [710, 420, 620], wort: 54, unter: 600, knopf: 648,
};
const HOCH: Aufstellung = {
  breite: 900, hoehe: 1230,
  hinten: [["T14", 450, 280, 0.6], ["T23", 306, 298, 0.6, 1], ["T05", 594, 298, 0.6], ["T15", 186, 374, 0.62, 1], ["T16", 716, 374, 0.62], ["T19", 102, 494, 0.62, 1], ["T11", 800, 494, 0.62], ["T06", 78, 640, 0.6, 1], ["T01", 826, 640, 0.6]],
  vorn: [["H02", 322, 470, 0.98, 1], ["H03", 584, 470, 0.98], ["ranka", 214, 662, 1.12, 1], ["H01", 690, 662, 1.12]],
  huegel: [450, 356, 860, 580], busch: [450, 870, 900, 130], schiff: [450, -124, 390, 305], logo: [450, 756, 800], wort: 146, unter: 984, knopf: 1052,
};
/** Ballons am Rand: x und y in % des Bildschirms (negativ = von rechts), Größe in vmin, Farbe, Muster, Unschärfe. */
type Rand = [x: number, y: number, g: number, farbe: string, muster?: "" | "streifen" | "zickzack", u?: number];
const BALLONS: Rand[] = [
  [7, 20, 22, "#8E44D6", "", 5], [3, 48, 30, "#FFC21F", "zickzack", 3], [9, 74, 36, "#1E7BE0", "", 0], [-1, 96, 50, "#4DB52E", "", 7], [19, 99, 33, "#E8322F", "", 2],
  [-6, 14, 24, "#1E7BE0", "", 6], [-2, 42, 34, "#FF8A1F", "streifen", 3], [-10, 68, 36, "#E8322F", "", 0], [-20, 98, 34, "#8E44D6", "", 2], [-1, 94, 52, "#FFC21F", "", 7],
];
const REIHE_HOCH: Rand[] = [
  [3, 10, 22, "#8E44D6", "", 5], [-4, 12, 24, "#1E7BE0", "", 5], [1, 88, 40, "#1E7BE0", "", 0], [-3, 87, 40, "#E8322F", "", 0], [20, 100, 34, "#4DB52E", "", 4], [-20, 100, 34, "#FFC21F", "streifen", 4],
];

export class StartScreen {
  readonly el: HTMLElement;
  /** Erfüllt, sobald alle Bilder gezeichnet sind: Erst dann verschwindet der Ladebildschirm. */
  readonly fertig: Promise<unknown>;
  private buehne = h("div", { class: "sb-buehne" });
  private worte = h("div", { class: "sb-buehne", attrs: { "aria-hidden": "true" } });
  private rand = h("div", { class: "sb-rand" });
  private logoCv = h("canvas", { class: "sb-logo", attrs: { "aria-hidden": "true" } });
  private logo = new Logo(this.logoCv);
  private knopf: HTMLButtonElement;
  private form: Aufstellung | null = null;
  private ro: ResizeObserver;
  private los = false;
  private sturz = sturzflug();
  /** Erst wenn das Bild steht, zählt die Eingabetaste als START; davor kürzt sie den Vorspann ab. */
  private da = false;
  private taste = (e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (this.da) this.start(); else if (this.sturz.el.isConnected) this.zeige(); };

  /** `weiter(kurz)`: `kurz`, wenn START schon vor dem Ende des Vorspanns gedrückt wurde. */
  constructor(parent: HTMLElement, private weiter: (kurz: boolean) => void) {
    const p = profile.value;
    this.knopf = button("start-knopf", `<b>${T.knopf}</b>`, () => this.start(), T.knopf);
    this.knopf.dataset.sfx = "ui_bestaetigen";
    this.el = h("div", { class: "start-screen" }, this.sturz.el,
      h("div", { class: "sb-szene", attrs: { "aria-hidden": "true" } }, this.bild("himmel", himmel, "sb-himmel"), this.buehne, this.rand), this.worte,
      h("h1", { class: "sr-only", text: `${T.willkommen} Lianenwerk` }), this.knopf,
      h("div", { class: "sb-profil", attrs: { role: "img", "aria-label": fill(T.level, { name: p.name, n: p.level }) } }, this.bild("kopf:" + p.held, () => bild("-128 -128 256 256", affenKopf(p.held)), "sb-gesicht"), levelStern(p.level)),
      h("p", { class: "sb-version", text: fill(T.version, { v: APP_VERSION }) }));
    parent.append(this.el);
    this.groesse();
    this.ro = new ResizeObserver(() => this.groesse());
    this.ro.observe(this.el);
    this.fertig = Promise.all([this.sturz.bilder, ...[...this.el.querySelectorAll("img")].map((i) => i.decode().catch(() => undefined))]);
    this.el.addEventListener("pointerdown", () => { if (!this.da) this.zeige(); });
  }

  get weg(): boolean { return this.los || !this.el.isConnected; }
  /** Vorspann zu Ende: Sturzflug, dann das Titelbild. `sofort` (Bewegung reduzieren, angetippt) überspringt den Flug. */
  async auftritt(sofort: boolean): Promise<void> {
    window.addEventListener("keydown", this.taste);
    if (!sofort) await this.sturz.los();
    if (!this.da) this.zeige();
  }
  private zeige(): void {
    this.da = true;
    this.el.classList.add("da");
    setTimeout(() => this.sturz.el.remove(), 700);
  }

  private bild(name: string, svg: () => string, cls: string): HTMLImageElement {
    return h("img", { class: cls, attrs: { src: bildAdresse(name.startsWith("affe:") ? name : "start:" + name, svg), alt: "", draggable: "false" } });
  }

  private groesse(): void {
    const b = this.el.clientWidth, hoch = this.el.clientHeight;
    if (!b || !hoch) return;
    const q = b / hoch, form = q > 1.85 && hoch < 520 ? FLACH : q > 1.05 ? QUER : HOCH;
    // Quer bleibt an den Seiten Platz für die Ballons
    const e = Math.min((b * (form === HOCH ? 1 : 0.9)) / form.breite, hoch / form.hoehe);
    // Je schmaler der Bildschirm, desto weiter rücken die Ballons an den Rand
    const k = form === HOCH ? 1 : Math.max(0.3, Math.min(1, (q - 1.25) / 0.75));
    this.el.style.setProperty("--rand", k.toFixed(3)); this.el.style.setProperty("--ballon", (0.72 + 0.28 * k).toFixed(3));
    this.el.style.setProperty("--e", e.toFixed(4) + "px");
    this.el.style.setProperty("--links", ((b - form.breite * e) / 2).toFixed(1) + "px");
    this.el.style.setProperty("--oben", ((hoch - form.hoehe * e) * (form === HOCH ? 0.42 : 0.5)).toFixed(1) + "px");
    this.el.style.setProperty("--mitte", ((form.breite * e) / 2).toFixed(1));
    this.el.style.setProperty("--tief", ((form.hoehe * e) / 2).toFixed(1));
    this.el.style.setProperty("--knopf-y", String(form.knopf));
    if (form !== this.form) { this.form = form; this.stelleAuf(form); }
    const lb = form.logo[2] * e;
    this.logo.build(lb, lb / 3.3, Math.min(window.devicePixelRatio || 1, 2));
    this.logo.draw(0);
  }

  private stelleAuf(f: Aufstellung): void {
    const px = (n: number) => `calc(${n.toFixed(1)} * var(--e))`;
    const kasten = (el: HTMLElement, [x, y, b, ho]: Kasten) => { Object.assign(el.style, { left: px(x - b / 2), top: px(y), width: px(b), height: px(ho) }); return el; };
    const figur = ([id, x, y, m, links]: Platz, i: number) => {
      const el = this.bild("affe:" + id, () => affenbild(id), "sb-affe" + (links ? " links" : ""));
      // Das Gesicht sitzt in der Zeichnung (356 × 364) bei 150 / 120
      Object.assign(el.style, { left: px(x - (links ? 206 : 150) * m), top: px(y - 120 * m), width: px(356 * m), animationDelay: (-((i * 0.83) % 3.4)).toFixed(2) + "s" });
      return el;
    };
    // Das Bild des Hügels ist um die hängenden Blätter (60 Einheiten) höher
    const blatt = ([x, y, b, ho]: Kasten, farbe: string, n: number) => kasten(this.bild(`huegel${b}x${ho}`, () => huegel(b, ho, farbe, n), "sb-blatt"), [x, y, b, ho + 60]);
    const [lx, ly, lb] = f.logo, zeile = (cls: string, y: number, text: string) => { const el = h("p", { class: cls, text }); el.style.top = px(y); return el; };
    Object.assign(this.logoCv.style, { left: px(lx - lb / 2), top: px(ly), width: px(lb), height: px(lb / 3.3) });
    this.buehne.replaceChildren(
      kasten(this.bild("schiff", luftschiff, "sb-schiff"), f.schiff),
      ...f.hinten.map(figur),
      blatt(f.huegel, "#4C9E2F", 21),
      ...f.vorn.map((p, i) => figur(p, i + 3)),
      blatt(f.busch, "#63B938", 19),
      this.logoCv);
    this.worte.replaceChildren(zeile("sb-wort", f.wort, T.willkommen), zeile("sb-unter", f.unter, T.unterzeile));
    this.rand.replaceChildren(...(f === HOCH ? REIHE_HOCH : BALLONS).map(([x, y, g, farbe, muster = "", u = 0], i) => {
      const el = this.bild(`ballon:${farbe}${muster}${u}`, () => ballon(farbe, muster, u), "sb-ballon");
      Object.assign(el.style, { [x < 0 || Object.is(x, -0) ? "right" : "left"]: `calc(${Math.abs(x)}% * var(--rand) - ${g / 2}vmin * var(--ballon))`, top: `calc(${y}% - ${g * 0.6}vmin * var(--ballon))`, width: `calc(${g}vmin * var(--ballon))`, animationDelay: (-i * 1.3).toFixed(1) + "s", animationDuration: 5 + (i % 4) + "s" });
      return el;
    }));
  }

  private start(): void {
    if (this.los) return;
    this.los = true;
    const kurz = !this.da;
    this.el.classList.add("los");
    setTimeout(() => this.weiter(kurz), kurz ? 20 : 430);
  }

  dispose(): void { window.removeEventListener("keydown", this.taste); this.ro.disconnect(); this.el.remove(); }
}
