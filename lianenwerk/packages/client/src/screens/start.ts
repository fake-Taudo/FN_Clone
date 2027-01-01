// Titelbild am Ende des ersten Ladebildschirms: eine Lichtung in 2,5D (render/titelBuehne.ts) mit den stärksten Affen und allen Helden
// um den Schriftzug und Ballons an jedem Rand, die man antippen kann. Nach dem Sturzflug fährt die Kamera zurück (`auftritt`), START
// fliegt ins Bild hinein. Maus, Finger und Neigung kippen die Szene ein wenig.
import type { Content } from "@sim/content";
import { TEXTS, fill } from "@sim/texts";
import { APP_VERSION } from "../appInfo";
import { affenKopf } from "../kunst/affen";
import { bild, bildAdresse } from "../kunst/stil";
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
  private neigung = (e: DeviceOrientationEvent) => { if (e.gamma === null || e.beta === null) return; const quer = innerWidth > innerHeight; this.buehne.zeiger((quer ? e.beta : e.gamma) / 24, ((quer ? Math.abs(e.gamma) : e.beta) - 40) / 30); };
  private taste = (e: KeyboardEvent) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); if (this.da) this.start(); };

  /** `weiter(kurz)`: `kurz`, wenn START schon vor dem Ende des Vorspanns ausgelöst wurde. Das können nur die Prüfungen (`startWeiter`), zu sehen ist er da noch nicht. */
  constructor(parent: HTMLElement, content: Content, private weiter: (kurz: boolean) => void) {
    const p = profile.value;
    this.sturz = sturzflug(content);
    this.buehne = new TitelBuehne(content, settings.value.grafik.bewegungReduzieren, settings.value.grafik.parallaxe);
    this.knopf = button("start-knopf", `<b>${T.knopf}</b>`, () => this.start(), T.knopf);
    this.knopf.dataset.sfx = "ui_bestaetigen";
    this.el = h("div", { class: "start-screen" }, this.sturz.el,
      h("div", { class: "sb-szene", attrs: { "aria-hidden": "true" } }, this.buehne.el),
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
    // Die Kamera folgt der Maus und dem ziehenden Finger; losgelassen kehrt sie zurück
    this.el.addEventListener("pointermove", (e) => this.buehne.zeiger((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1));
    for (const art of ["pointerup", "pointercancel"] as const) this.el.addEventListener(art, (e) => { if (e.pointerType !== "mouse") this.buehne.zeiger(0, 0); });
    window.addEventListener("deviceorientation", this.neigung);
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
    // Dauernde Bewegungen erst nach dem Auftritt, siehe styles/start.css
    setTimeout(() => this.el.classList.add("lebt"), 1300);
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
    this.unter.classList.toggle("eine", l.unter.zeilen === 1);
    Object.assign(this.unter.style, { top: l.unter.y + "px", fontSize: l.unter.px + "px" });
  }

  private start(): void {
    if (this.los) return;
    this.los = true;
    const kurz = !this.da;
    this.el.classList.add("los"); this.buehne.zu();
    setTimeout(() => this.weiter(kurz), kurz ? 20 : 430);
  }

  dispose(): void { window.removeEventListener("keydown", this.taste); window.removeEventListener("deviceorientation", this.neigung); this.ro.disconnect(); this.buehne.dispose(); this.el.remove(); }
}
