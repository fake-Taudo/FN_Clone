// Ranka-Sprechblase und Hinweis-Karte (17.2): kleiner Ranka-Kopf, 1–2 Sätze, Icon, „Verstanden“.
import { button, h } from "./dom";
import { icon } from "./icons";
import { rankaSvg } from "./ranka";

/** Sprechblase links über dem Spielfeld; verschwindet von selbst oder beim Antippen. */
export class RankaBubble {
  readonly el: HTMLElement;
  private text: HTMLElement;
  private timer = 0;

  constructor() {
    this.text = h("p");
    this.el = h("div", { class: "ranka-say", attrs: { role: "status", "aria-live": "polite", hidden: "" } },
      h("div", { class: "rs-face", html: rankaSvg() }), h("div", { class: "rs-bubble" }, this.text));
    this.el.addEventListener("pointerdown", (e) => { e.stopPropagation(); this.hide(); });
  }

  get visible(): boolean { return !this.el.hidden; }

  /** Lesezeit: 2,6 s plus etwa 55 ms je Zeichen, höchstens 8 s. */
  show(text: string): void {
    this.text.textContent = text;
    this.el.hidden = false;
    this.el.classList.remove("in");
    void this.el.offsetWidth;
    this.el.classList.add("in");
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.hide(), Math.min(8000, 2600 + text.length * 55));
  }

  hide(): void {
    clearTimeout(this.timer);
    if (this.el.hidden) return;
    this.el.classList.remove("in");
    this.el.hidden = true;
  }
}

export interface HintData { titel: string; text: string; icon: string; art?: string; geste?: string }

/** Geste „Wischen“: ein Finger zieht über drei Bananen, die nacheinander verschwinden (reduzierte Bewegung: Standbild mit Pfeil). */
function wischGeste(): HTMLElement {
  return h("div", { class: "hc-geste", attrs: { "aria-hidden": "true" } },
    ...[0, 1, 2].map((i) => h("span", { class: "hg-b", style: { "--i": String(i) } as Record<string, string>, html: icon("banane") })),
    h("span", { class: "hg-spur" }), h("span", { class: "hg-finger", html: icon("hand") }));
}

/** Hinweis-Karte oben in der Mitte. Blockiert das Spielfeld nicht. */
export class HintCard {
  readonly el: HTMLElement;
  private onOk: (() => void) | null = null;

  constructor() {
    this.el = h("div", { class: "hint-card", attrs: { role: "dialog", "aria-live": "polite", hidden: "" } });
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
  }

  get visible(): boolean { return !this.el.hidden; }

  show(d: HintData, onOk: () => void, okLabel = "Verstanden"): void {
    this.onOk = onOk;
    const ok = button("btn small hc-ok", okLabel, () => this.close());
    this.el.innerHTML = "";
    this.el.setAttribute("aria-label", d.titel);
    this.el.append(
      h("div", { class: "hc-face", html: rankaSvg() }),
      h("div", { class: "hc-body" },
        h("div", { class: "hc-title" }, h("span", { class: "hc-ic", html: icon(d.icon) }), d.art ? h("span", { class: "hc-ic", html: icon(d.art) }) : null, h("b", { text: d.titel })),
        h("p", { text: d.text }), d.geste === "wischen" ? wischGeste() : null),
      ok,
    );
    this.el.classList.remove("unten");
    this.el.hidden = false;
    this.el.classList.remove("in");
    void this.el.offsetWidth;
    this.el.classList.add("in");
  }

  /** Karte nach unten setzen, wenn sie oben einen der Punkte (Fensterkoordinaten) mit Rand `r` verdeckt und unten weniger. */
  ausweichen(punkte: readonly (readonly [number, number])[], r: number): void {
    const verdeckt = () => { const b = this.el.getBoundingClientRect(); return punkte.filter(([x, y]) => x > b.left - r && x < b.right + r && y > b.top - r && y < b.bottom + r).length; };
    this.el.classList.remove("in"); // ohne Einblendung messen, sonst zählt die noch kleine Karte
    const oben = verdeckt();
    if (oben) {
      this.el.classList.add("unten");
      if (verdeckt() >= oben) this.el.classList.remove("unten");
    }
    this.el.classList.add("in");
  }

  /** „Verstanden“ (auch per Eingabetaste, solange die Karte offen ist). */
  close(): void {
    if (this.el.hidden) return;
    this.el.hidden = true;
    const fn = this.onOk;
    this.onOk = null;
    fn?.();
  }
}
