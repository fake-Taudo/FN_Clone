// Titelbild am Ende des ersten Ladebildschirms: strahlender Himmel mit ziehenden Wolken, davor auf einem Canvas (titelBuehne.ts) die
// stärksten Affen und alle Helden dicht um den Schriftzug, Luftschiff, Doppeldecker und an jedem Rand Ballons, die man antippen
// kann. Nach dem Sturzflug springt alles aus der Mitte auf (`auftritt`), START lässt es wieder zusammenschrumpfen.
import type { Content } from "@sim/content";
import { TEXTS, fill } from "@sim/texts";
import { APP_VERSION } from "../appInfo";
import { affenKopf } from "../kunst/affen";
import { bild, bildAdresse } from "../kunst/stil";
import { titelHimmel, titelWald, titelWolken } from "../kunst/titel/himmel";
import { TitelBuehne } from "../render/titelBuehne";
import { profile, settings } from "../store/app";
import { button, h } from "../ui/dom";
import { levelStern } from "../ui/komponenten";
import { titelLage } from "./titelLage";
import { sturzflug } from "./vorspann";

const T = TEXTS.ui.start;

export class StartScreen {
  readonly el: HTMLElement;
  private buehne: TitelBuehne;
  private wort = h("p", { class: "sb-wort", text: T.willkommen, attrs: { "aria-hidden": "true" } });
  private unter = h("p", { class: "sb-unter", attrs: { "aria-hidden": "true" } }, h("span", { text: T.unterzeile }), h("span", { text: T.unterzeile2 }));
  private messer = h("i", { class: "sb-messer" });
  private knopf: HTMLButtonElement;
  private ro: ResizeObserver;
  private los = false;
  private mass = [0, 0];
  private sturz: ReturnType<typeof sturzflug>;
  /** Erst wenn das Bild steht, zählen Eingabetaste und Antippen; der Vorspann davor läuft immer ganz durch. */
  private da = false;
  private taste = (e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (this.da) this.start(); };

  /** `weiter(kurz)`: `kurz`, wenn START schon vor dem Ende des Vorspanns ausgelöst wurde. Das können nur die Prüfungen (`startWeiter`), zu sehen ist er da noch nicht. */
  constructor(parent: HTMLElement, content: Content, private weiter: (kurz: boolean) => void) {
    const p = profile.value;
    this.sturz = sturzflug(content);
    this.buehne = new TitelBuehne(content, settings.value.grafik.bewegungReduzieren || matchMedia("(prefers-reduced-motion: reduce)").matches);
    this.knopf = button("start-knopf", `<b>${T.knopf}</b>`, () => this.start(), T.knopf);
    this.knopf.dataset.sfx = "ui_bestaetigen";
    this.el = h("div", { class: "start-screen" }, this.sturz.el,
      h("div", { class: "sb-szene", attrs: { "aria-hidden": "true" } }, this.bild("himmel", titelHimmel, "sb-himmel"), h("i", { class: "sb-strahlen" }),
        this.bild("wolken0", () => titelWolken(0), "sb-himmel sb-wolken"), this.bild("wolken1", () => titelWolken(1), "sb-himmel sb-wolken zwei"),
        this.bild("wald0", () => titelWald(-1), "sb-wald"), this.bild("wald1", () => titelWald(1), "sb-wald rechts"), this.buehne.cv),
      this.wort, this.unter, h("h1", { class: "sr-only", text: `${T.willkommen} Lianenwerk` }), this.knopf,
      h("div", { class: "sb-profil", attrs: { role: "img", "aria-label": fill(T.level, { name: p.name, n: p.level }) } }, this.bild("kopf:" + p.held, () => bild("-128 -128 256 256", affenKopf(p.held)), "sb-gesicht"), levelStern(p.level)),
      h("p", { class: "sb-version", text: fill(T.version, { v: APP_VERSION }) }), this.messer);
    parent.append(this.el);
    // Für die Prüfungen: was wo liegt
    Object.assign(this.el, { kaesten: () => this.buehne.kaesten(), stand: () => this.buehne.stand() });
    this.groesse();
    this.ro = new ResizeObserver(() => this.groesse());
    this.ro.observe(this.el);
    this.el.addEventListener("pointerdown", (e) => { if (this.da && !this.los && !this.knopf.contains(e.target as Node)) { const r = this.el.getBoundingClientRect(); this.buehne.tippe(e.clientX - r.left, e.clientY - r.top); } });
  }

  /** Zeichnet den `i`-ten von `n` Teilen vor: Erst wenn alle fertig sind, verschwindet der Ladebildschirm. */
  async vorab(i: number, n: number): Promise<void> {
    if (!i) await Promise.all([this.sturz.bilder, ...[...this.el.querySelectorAll("img")].map((b) => b.decode().catch(() => undefined))]);
    await this.buehne.vorab(i, n);
  }
  get weg(): boolean { return this.los || !this.el.isConnected; }
  /** Vorspann zu Ende: Sturzflug, dann das Titelbild. `sofort` (Bewegung reduzieren) lässt den Flug weg. */
  async auftritt(sofort: boolean): Promise<void> {
    window.addEventListener("keydown", this.taste);
    if (!sofort) await this.sturz.los();
    if (!this.da) this.zeige();
  }
  private zeige(): void {
    this.da = true;
    this.el.classList.add("da"); this.buehne.zeige();
    setTimeout(() => this.sturz.el.remove(), 700);
  }

  private bild(name: string, svg: () => string, cls: string): HTMLImageElement {
    return h("img", { class: cls, attrs: { src: bildAdresse("titel:" + name, svg), alt: "", draggable: "false" } });
  }

  private groesse(): void {
    const b = this.el.clientWidth, hoch = this.el.clientHeight;
    if (!b || !hoch || this.los || (b === this.mass[0] && hoch === this.mass[1])) return;
    this.mass = [b, hoch];
    // Sichere Ränder (Notch, Home-Balken) aus den CSS-Größen lesen
    const m = getComputedStyle(this.messer), px = (s: string) => parseFloat(s) || 0;
    const l = titelLage(b, hoch, { l: px(m.paddingLeft), t: px(m.paddingTop), r: px(m.paddingRight), b: px(m.paddingBottom) }), k = l.knopf;
    this.buehne.setze(l, Math.min(window.devicePixelRatio || 1, 2));
    Object.assign(this.knopf.style, { left: k.x + "px", top: k.y + "px", width: k.b + "px", height: k.h + "px", fontSize: k.h * 0.6 + "px" });
    Object.assign(this.wort.style, { top: l.wort.y + "px", fontSize: l.wort.px + "px" });
    Object.assign(this.unter.style, { top: l.unter.y + "px", fontSize: l.unter.px + "px" });
  }

  private start(): void {
    if (this.los) return;
    this.los = true;
    const kurz = !this.da;
    this.el.classList.add("los"); this.buehne.zu();
    setTimeout(() => this.weiter(kurz), kurz ? 20 : 430);
  }

  dispose(): void { window.removeEventListener("keydown", this.taste); this.ro.disconnect(); this.buehne.dispose(); this.el.remove(); }
}
