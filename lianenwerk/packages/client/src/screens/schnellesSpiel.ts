// „Schnelles Spiel“: drei Sorten zur Wahl, darunter, welche Karten, Schwierigkeiten und Spielarten dazugehören. „Los!“ bringt einen in
// einen passenden öffentlichen Raum oder macht einen auf.
import type { Content } from "@sim/content";
import { SCHNELL, spielart, type SchnellWahl } from "@sim/spielarten";
import { TEXTS } from "@sim/texts";
import type { CoopClient } from "../net/coopClient";
import { button, h } from "../ui/dom";
import { DorfHinten, ecktaste, img, modusBild } from "../ui/kartenteile";
import { Verbinder } from "../ui/verbinden";

const S = TEXTS.ui.schnell;
const SORTEN: { id: SchnellWahl; bild: string }[] = [{ id: "egal", bild: "jedes" }, { id: "mittel", bild: "mittellang" }, { id: "lang", bild: "lang" }];
/** Bleibt bis zum Neuladen gewählt. */
let gewaehlt: SchnellWahl = "egal";

export interface SchnellWege { client: CoopClient | null; abbrechen(): void; quick(w: SchnellWahl): void; zurueck(): void }

export class SchnellScreen {
  readonly el: HTMLElement;
  private hinten: DorfHinten;
  private wahl = h("div", { class: "ss-sorten", attrs: { role: "radiogroup", "aria-label": S.titel } });
  private tafel = h("dl", { class: "ss-tafel" });
  private weg: Verbinder;
  private onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); this.zurueck(); }
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) { e.preventDefault(); const i = SORTEN.findIndex((s) => s.id === gewaehlt); this.waehle(SORTEN[(i + d + SORTEN.length) % SORTEN.length].id, true); }
  };

  constructor(parent: HTMLElement, private c: Content, private hub: SchnellWege) {
    this.el = h("div", { class: "karten-screen sozial-screen schnell-screen" });
    this.hinten = new DorfHinten(this.el);
    this.weg = new Verbinder(() => this.el, hub);
    const los = button("lb-gross ss-los gruen", `<span><b>${S.los}</b></span>`, () => this.weg.los(() => hub.quick(gewaehlt)));
    this.el.append(this.hinten.el, ecktaste("zurueck", "oben-links", () => this.zurueck(), TEXTS.ui.freunde.zurueck),
      h("header", { class: "md-tafel" }, h("h1", { text: S.titel })), h("main", { class: "ss-mitte" }, this.wahl, this.tafel), los, this.weg.el);
    parent.append(this.el);
    for (const s of SORTEN) {
      const b = button("ss-sorte", `<span>${img(modusBild(s.bild))}</span><b>${S[s.id]}</b>`, () => this.waehle(s.id));
      b.dataset.wahl = s.id;
      b.setAttribute("role", "radio");
      this.wahl.append(b);
    }
    window.addEventListener("keydown", this.onKey);
    this.waehle(gewaehlt);
    setTimeout(() => los.focus({ preventScroll: true }), 0);
  }

  private zurueck(): void { if (this.weg.busy) this.hub.abbrechen(); this.hub.zurueck(); }

  private waehle(w: SchnellWahl, fokus = false): void {
    if (this.weg.busy) return;
    gewaehlt = w;
    for (const b of this.wahl.children as HTMLCollectionOf<HTMLElement>) { const an = b.dataset.wahl === w; b.classList.toggle("an", an); b.setAttribute("aria-checked", String(an)); b.tabIndex = an ? 0 : -1; if (an && fokus) b.focus({ preventScroll: true }); }
    const k = w === "egal" ? null : SCHNELL[w], namen = (l: (string | undefined)[]) => [...new Set(l)] as string[];
    const zeilen: [string, string[]][] = [
      [S.karten, k ? namen(k.karten.map((s) => this.c.mapDifficulty.get(s)?.name)) : [S.jedeKarte]],
      [S.stufen, k ? namen(k.stufen.map((s) => this.c.mode.get(s)?.name)) : [S.jedeStufe]],
      [S.arten, k ? namen(k.arten.map((a) => spielart(a)?.name)) : [S.jedeArt]],
    ];
    this.tafel.replaceChildren(...zeilen.flatMap(([a, b]) => [h("dt", { text: a + ":" }), h("dd", {}, ...b.map((x, i) => h("span", { text: i < b.length - 1 ? x + " / " : x })))]));
  }

  dispose(): void {
    this.weg.dispose();
    this.hinten.dispose();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}
