// Der Homescreen als 2,5D-Szene. Jedes Bild steht an seinem Platz in Szenen-Einheiten; eine kleine Kamera verschiebt es je nach
// Abstand: Fußpunkt y → (y − 290) / 400, der Horizont bei 290 steht still. Der Boden wird um den Horizont geschert, das ergibt
// für eine liegende Fläche genau dieselbe Verschiebung; dadurch bleiben alle Füße auf dem Boden stehen.
import { h, neuStarten } from "../../ui/dom";
import { bildAdresse } from "../stil";
import * as F from "./ferne";
import * as B from "./bauten";
import * as D from "./dinge";
import * as L from "./leute";
import { boden, schaum } from "./boden";

const HORIZONT = 290, TIEFE = 400;
/** Größter Kameraweg in Einheiten: Ruhependeln, Zeiger/Neigung, Ziehen mit dem Finger. */
const PENDEL = 15, ZEIGER = 44, ZUG = 78;
export type Ort = "haus" | "truhe" | "ranka" | "affen" | "muehle" | "brunnen" | "boss";
interface Stueck { name: string; svg: () => string; /** Fußpunkt (bestimmt die Tiefe) oder fester Tiefenwert. */ fuss: number | { t: number }; /** Lage, wenn das Bild nicht in Szenen-Einheiten gezeichnet ist: x, y, Maßstab. */ an?: [number, number, number]; cls?: string; /** Weitere Bilder in derselben Ebene. */ mit?: Omit<Stueck, "fuss" | "mit">[] }
const NABE = B.NABE;

/** Von hinten nach vorn. */
const SZENE: Stueck[] = [
  { name: "stadt", svg: F.stadt, fuss: { t: 0.05 } },
  { name: "dunst", svg: F.dunst, fuss: { t: 0.1 } },
  { name: "dschungel", svg: F.dschungel, fuss: { t: 0.19 } },
  { name: "boden", svg: boden, fuss: { t: -1 }, mit: [{ name: "schaum", svg: schaum, cls: "hs-schaum" }] },
  { name: "felsLinks", svg: D.felsLinks, fuss: 560 },
  { name: "felsRechts", svg: D.felsRechts, fuss: 550 },
  { name: "zaunLinks", svg: D.zaunLinks, fuss: 446 },
  { name: "palmeHinten", svg: D.palmeHinten, fuss: 408, cls: "hs-palme2" },
  { name: "zaunRechts", svg: D.zaunRechts, fuss: 436 },
  { name: "muehle", svg: B.muehle, fuss: 436 },
  { name: "fluegel", svg: B.fluegel, fuss: 466, an: [NABE[0] - 200, NABE[1] - 200, 1], cls: "hs-fluegel" },
  { name: "haus", svg: B.uhrenhaus, fuss: 424 },
  { name: "vorbau", svg: B.uhrenvorbau, fuss: 456 },
  { name: "ausrufHaus", svg: L.ausruf, fuss: 462, an: [908, 314, 0.95], cls: "hs-ausruf" },
  { name: "palmeLinks", svg: D.palmeLinksStamm, fuss: 540, mit: [{ name: "kroneLinks", svg: D.palmeLinksKrone, cls: "hs-palme" }] },
  { name: "palmeRechts", svg: D.palmeRechtsStamm, fuss: 530, mit: [{ name: "kroneRechts", svg: D.palmeRechtsKrone, cls: "hs-palme hs-spaet" }] },
  { name: "huetteLinks", svg: B.huetteLinks, fuss: 526 },
  { name: "huetteRechts", svg: B.huetteRechts, fuss: 526 },
  { name: "ausrufHuette", svg: L.ausruf, fuss: 548, an: [1503, 322, 0.95], cls: "hs-ausruf hs-spaet" },
  { name: "beckenHinten", svg: B.beckenHinten, fuss: 548, mit: [{ name: "gischt", svg: B.gischt, cls: "hs-gischt" }] },
  { name: "statue", svg: B.statue, fuss: 566 },
  { name: "strahlen", svg: B.strahlen, fuss: 574, cls: "hs-strahlen" },
  { name: "beckenVorn", svg: B.beckenVorn, fuss: 632 },
  { name: "tafelaffen", svg: () => L.tafelaffen(), fuss: 610, an: [1380, 390, 0.2465], cls: "hs-atmet hs-spaet", mit: [{ name: "tafelaffenZu", svg: () => L.tafelaffen(true), an: [1380, 390, 0.2465], cls: "hs-atmet hs-spaet hs-blinzelt" }] },
  { name: "schild", svg: D.schild, fuss: 588 },
  { name: "forscher", svg: () => L.forscher(), fuss: 632, an: [850, 444, 0.2], cls: "hs-atmet", mit: [{ name: "forscherZu", svg: () => L.forscher(true), an: [850, 444, 0.2], cls: "hs-atmet hs-blinzelt hs-kurz" }] },
  { name: "truhe", svg: () => D.truhe(), fuss: 640, cls: "hs-truhe" },
  { name: "schale", svg: D.schale, fuss: 650, mit: [{ name: "feuer", svg: D.feuer, cls: "hs-feuer" }] },
  { name: "schwertHelm", svg: D.schwertHelm, fuss: 694 },
];
/** Tippflächen: an welcher Ebene sie hängen und wo sie liegen. */
const ORTE: Record<Ort, { an: string; x: number; y: number; b: number; h: number }> = {
  muehle: { an: "fluegel", x: 1190, y: 100, b: 250, h: 210 }, haus: { an: "vorbau", x: 800, y: 150, b: 200, h: 290 }, brunnen: { an: "beckenVorn", x: 1026, y: 262, b: 208, h: 376 },
  affen: { an: "tafelaffen", x: 1376, y: 400, b: 240, h: 234 }, ranka: { an: "forscher", x: 862, y: 452, b: 172, h: 186 }, truhe: { an: "truhe", x: 640, y: 468, b: 180, h: 182 }, boss: { an: "schwertHelm", x: 1694, y: 440, b: 182, h: 262 },
};
/** Sichtbare Breite in Einheiten je Seitenverhältnis (Breite : Höhe). */
const BREITEN: [number, number][] = [[0.4, 860], [0.5, 960], [0.75, 1330], [1, 1480], [1.34, 1840], [1.6, 1990], [2, 2130], [2.35, 2200]];
const px = (n: number) => `calc(${n} * var(--e))`;
const kasten = (svg: string) => svg.match(/viewBox="([^"]+)"/)![1].split(" ").map(Number);
/** Bilder der Szene schon beim Laden zeichnen (Vorspann): Anteil `i` von `n`. */
export function heimVorab(i: number, n: number): void {
  const alle = SZENE.flatMap((s) => [s, ...(s.mit ?? [])]);
  for (const s of alle.slice(Math.floor((alle.length * i) / n), Math.floor((alle.length * (i + 1)) / n))) bildAdresse("heim:" + s.name, s.svg);
}
const klemme = (n: number, g = 1) => Math.max(-g, Math.min(g, n));

export class Heim {
  readonly el: HTMLElement;
  private stuecke = new Map<string, { el: HTMLElement; tiefe: number }>();
  private bilder = new Map<string, HTMLImageElement>();
  private boden!: HTMLElement;
  private e = 1;
  private raf = 0;
  private uhr = 0;
  /** Wunsch und Stand der Kamera: seitlich in Einheiten, Höhe als kleiner Anteil. */
  private ziel = { x: 0, y: 0 }; private zug = 0; private cam = { x: 0, y: 0 };
  private letzte = { x: 1e9, y: 0 };
  private truheT = 0;
  private voll = false;

  /** `still`: nichts bewegt sich. `tiefe`: Kamera folgt Zeiger, Neigung und Finger. */
  constructor(private still: boolean, tiefe: boolean) {
    const wolken = h("div", { class: "hs-ebene" }, ...([[-120, 20, 0, 0], [300, -120, 1, -30], [760, -10, 0, -64], [1000, 60, 1, -20], [1080, 116, 0, -48], [1500, -190, 1, -12]] as const).map(([x, y, n, start]) => {
      const b = this.bild({ name: "wolke" + n, svg: () => F.wolken(n), an: [x, y, 1], cls: "hs-wolke" });
      b.style.animationDelay = start + "s";
      return b;
    }));
    this.stuecke.set("wolken", { el: wolken, tiefe: 0.02 });
    for (const s of SZENE) {
      const el = h("div", { class: "hs-ebene" }, this.bild(s), ...(s.mit ?? []).map((m) => this.bild(m)));
      this.stuecke.set(s.name, { el, tiefe: typeof s.fuss === "number" ? (s.fuss - HORIZONT) / TIEFE : s.fuss.t });
      if (s.name === "boden") this.boden = el;
    }
    this.el = h("div", { class: "heim" + (still ? " ruht" : "") }, h("div", { class: "hs-buehne" }, ...[...this.stuecke.values()].map((s) => s.el)));
    this.zeichen("haus", false); this.zeichen("affen", false);
    if (!still && tiefe) this.raf = requestAnimationFrame(this.schritt);
  }

  private bild(s: Omit<Stueck, "fuss" | "mit">): HTMLImageElement {
    const svg = s.svg(), [x, y, b, hoehe] = kasten(svg), [ax, ay, k] = s.an ?? [x, y, 1];
    const el = h("img", { class: "hs-b " + (s.cls ?? ""), attrs: { src: bildAdresse("heim:" + s.name, () => svg), alt: "", draggable: "false", "aria-hidden": "true" } });
    Object.assign(el.style, { left: px(ax), top: px(ay), width: px(b * k), height: px(hoehe * k) });
    this.bilder.set(s.name, el);
    return el;
  }

  /** Hängt eine Taste an einen Ort; sie bewegt sich mit dem Gegenstand. */
  taste(ort: Ort, el: HTMLElement): void {
    const o = ORTE[ort];
    el.classList.add("hs-ort");
    Object.assign(el.style, { left: px(o.x), top: px(o.y), width: px(o.b), height: px(o.h) });
    this.stuecke.get(o.an)!.el.append(el);
  }

  groesse(b: number, hoehe: number): void {
    const r = b / hoehe; let W = BREITEN[BREITEN.length - 1][1];
    for (let i = 1; i < BREITEN.length; i++) if (r < BREITEN[i][0]) { const [ra, wa] = BREITEN[i - 1], [rb, wb] = BREITEN[i]; W = wa + ((wb - wa) * Math.max(0, r - ra)) / (rb - ra); break; }
    const e = b / W, H = hoehe / e, rest = H - 960;
    this.e = e;
    // Mehr Höhe als im Querformat kommt zu einem Drittel dem Himmel zugute; bei sehr breiten Fenstern bleibt der Strand sichtbar
    const oben = rest > 0 ? -rest * 0.36 : -rest * 0.35;
    this.el.style.setProperty("--e", e.toFixed(4) + "px");
    this.el.style.setProperty("--links", (b / 2 - 1100 * e).toFixed(1) + "px");
    this.el.style.setProperty("--oben", (-oben * e).toFixed(1) + "px");
    this.letzte.x = 1e9; this.stelle();
  }

  /** Zeiger oder Neigung, je −1 bis 1. */
  zeiger(x: number, y: number): void { this.ziel.x = klemme(x) * ZEIGER; this.ziel.y = klemme(y); }
  /** Mit dem Finger ziehen: Weg in Pixeln seit dem Aufsetzen, 0 = losgelassen. */
  ziehen(weg: number): void { this.zug = -klemme(weg / this.e / 340) * ZUG; }

  private schritt = (jetzt: number) => {
    this.raf = requestAnimationFrame(this.schritt);
    const dt = Math.min(0.05, (jetzt - this.uhr) / 1000 || 0.016); this.uhr = jetzt;
    const t = jetzt / 1000, k = 1 - Math.exp(-dt * 5);
    this.cam.x += (klemme(this.ziel.x + this.zug + Math.sin(t * 0.52) * PENDEL, ZUG) - this.cam.x) * k;
    this.cam.y += (this.ziel.y + Math.sin(t * 0.37) * 0.25 - this.cam.y) * k;
    this.stelle();
  };
  private stelle(): void {
    const { x, y } = this.cam, e = this.e;
    if (Math.abs(x - this.letzte.x) < 0.02 && Math.abs(y - this.letzte.y) < 0.002) return;
    this.letzte = { x, y };
    const hoch = y * -0.022;
    for (const s of this.stuecke.values()) if (s.el !== this.boden) s.el.style.transform = `translate3d(${(-x * s.tiefe * e).toFixed(2)}px,${(hoch * s.tiefe * TIEFE * e).toFixed(2)}px,0)`;
    this.boden.style.transform = `matrix(1,0,${(-x / TIEFE).toFixed(5)},${(1 + hoch).toFixed(5)},0,0)`;
  }

  /** Gelbes Ausrufezeichen über Uhrenhaus oder Hütte. */
  zeichen(ort: "haus" | "affen", an: boolean): void { this.bilder.get(ort === "haus" ? "ausrufHaus" : "ausrufHuette")!.hidden = !an; }
  /** Kleiner Hüpfer beim Antippen. */
  hops(ort: "truhe" | "affen" | "ranka" | "boss" | "haus"): void {
    if (this.still) return;
    for (const n of { truhe: ["truhe"], affen: ["tafelaffen", "tafelaffenZu"], ranka: ["forscher", "forscherZu"], boss: ["schwertHelm", "schild"], haus: ["vorbau", "haus"] }[ort]) neuStarten(this.bilder.get(n)!, "hopst");
  }
  /** Truhe voll Gold, solange ein Geschenk wartet. */
  schatz(voll: boolean): void { this.voll = voll; clearTimeout(this.truheT); this.truhenbild(voll); }
  private truhenbild(voll: boolean): void { this.bilder.get("truhe")!.src = voll ? bildAdresse("heim:truheVoll", () => D.truhe({ voll: true })) : bildAdresse("heim:truhe", () => D.truhe()); }
  /** Beim Antippen blitzt das Gold auch dann kurz auf, wenn heute nichts mehr wartet. */
  truheAuf(): void {
    this.truhenbild(true); this.hops("truhe");
    clearTimeout(this.truheT);
    this.truheT = window.setTimeout(() => this.truhenbild(this.voll), 4200);
  }
  spritzen(): void { if (!this.still) for (const n of ["strahlen", "gischt"]) neuStarten(this.bilder.get(n)!, "spritzt"); }
  /** Die Mühle dreht kurz schneller. */
  wirbel(): void {
    const a = this.bilder.get("fluegel")!.getAnimations?.()[0];
    if (!a || this.still) return;
    a.playbackRate = 9;
    const aus = () => { a.playbackRate = Math.max(1, a.playbackRate * 0.93); if (a.playbackRate > 1.02) setTimeout(aus, 60); else a.playbackRate = 1; };
    setTimeout(aus, 900);
  }
  /** Alle Bilder fertig entschlüsselt (für den Vorspann). */
  bereit(): Promise<unknown> { return Promise.all([...this.bilder.values()].filter((b) => !b.hidden).map((b) => b.decode().catch(() => {}))); }
  dispose(): void { cancelAnimationFrame(this.raf); clearTimeout(this.truheT); this.el.remove(); }
}
