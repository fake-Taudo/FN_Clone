// Tutorial (17.1): erste Partie auf M01 (Leicht), von Ranka geführt, überspringbar, in 9 Schritten.
// `TutorialFlow` ist die reine Schrittlogik (testbar), `TutorialView` zeigt Karte und Spotlight.
import type { Phase } from "@sim/game";
import { TEXTS, fill } from "@sim/texts";
import { button, h } from "../ui/dom";
import { rankaSvg } from "../ui/ranka";

/** Was die Partie dem Tutorial meldet. */
export type TutSignal = "weiter" | "place" | "roundStart" | "upgrade" | "target" | "enemyTip" | "ability";

/** Worauf das Spotlight zeigt. */
export type TutTarget = "herz" | "bar" | "go" | "kerne" | "tower" | "paths" | "targets" | "speed" | "abil" | null;

export interface TutCtx {
  phase: Phase;
  /** Eigener Turm ausgewählt (Panel offen)? */
  selected: boolean;
  /** Rostlinge auf dem Feld. */
  enemies: number;
  /** Fähigkeit des eigenen Turms bereit (nach dem Geschenk). */
  abilityReady: boolean;
}

export const STEP_IDS = ["begruessung", "platzieren", "los", "kerne", "upgrade", "ziel", "vorlauf", "rostling", "faehigkeit"] as const;
export type StepId = (typeof STEP_IDS)[number];
/** Nach so vielen Sekunden darf man bei Warte-Schritten trotzdem weiter (nie festhängen). */
const WEITER_NACH: Partial<Record<StepId, number>> = { kerne: 1.2, ziel: 0, vorlauf: 0, rostling: 10 };

export class TutorialFlow {
  /** 0–8: Schritte, 9: Abschluss, 10: beendet. */
  step = 0;
  private enteredAt = 0;
  private now = 0;

  get id(): StepId | "abschluss" | "ende" { return this.step < 9 ? STEP_IDS[this.step] : this.step === 9 ? "abschluss" : "ende"; }
  get active(): boolean { return this.step < 10; }

  tick(now: number): void { this.now = now; }

  /** Zeit im aktuellen Schritt. */
  get elapsed(): number { return this.now - this.enteredAt; }

  /** Darf der Weiter-Knopf erscheinen? */
  canWeiter(): boolean {
    const id = this.id;
    if (id === "begruessung" || id === "abschluss") return true;
    if (id === "ende") return false;
    const t = WEITER_NACH[id];
    return t !== undefined && this.elapsed >= t;
  }

  /** Meldung aus der Partie; true, wenn ein neuer Schritt beginnt. */
  signal(s: TutSignal, ctx?: TutCtx): boolean {
    const id = this.id;
    const done =
      (s === "weiter" && this.canWeiter()) ||
      (id === "platzieren" && s === "place") ||
      (id === "los" && s === "roundStart") ||
      (id === "upgrade" && s === "upgrade") ||
      (id === "ziel" && s === "target") ||
      (id === "rostling" && s === "enemyTip") ||
      (id === "faehigkeit" && s === "ability");
    if (!done) return false;
    this.advance();
    // „Los!“ schon gedrückt (z. B. mit Leertaste vor dem Schritt): gleich weiter
    if (this.id === "los" && ctx && ctx.phase === "kampf") this.advance();
    return true;
  }

  /** Überspringen oder Abschluss bestätigt. */
  end(): void { this.step = 10; }

  private advance(): void {
    this.step = Math.min(10, this.step + 1);
    this.enteredAt = this.now;
  }

  target(ctx: TutCtx): TutTarget {
    switch (this.id) {
      case "begruessung": return "herz";
      case "platzieren": return "bar";
      case "los": return "go";
      case "kerne": return "kerne";
      case "upgrade": return ctx.selected ? "paths" : "tower";
      case "ziel": return ctx.selected ? "targets" : "tower";
      case "vorlauf": return "speed";
      case "rostling": return ctx.phase === "kampf" && ctx.enemies > 0 ? null : "go";
      case "faehigkeit": return ctx.abilityReady ? "abil" : null;
      default: return null;
    }
  }
}

export interface TutorialHost {
  /** Bildschirm-Rechteck (Client-Pixel) eines Ziels oder null. */
  rectOf(t: Exclude<TutTarget, null>): DOMRect | null;
  ctx(): TutCtx;
  /** Schritt 9 beginnt: Fähigkeit des eigenen Turms vorab freischalten. */
  grantAbility(): void;
  /** Abschluss: Belohnung buchen; liefert eine Zeile für die Karte (z. B. „+250 XP · Level 2“). */
  finish(): string;
  skip(): void;
  /** Tutorial fertig (Karte zu). */
  closed(): void;
  /** Bereich, den die Karte nicht verdecken soll (offenes Turm-Panel). */
  avoid(): DOMRect | null;
  touch: boolean;
}

/** Karte mit Ranka, Schrittzähler, Text, Weiter/Überspringen und ein Ring um das Ziel. */
export class TutorialView {
  readonly el: HTMLElement;
  readonly flow = new TutorialFlow();
  private card: HTMLElement;
  private ring: HTMLElement;
  private shown = -1;
  private weiterBtn: HTMLButtonElement | null = null;
  private confirm = false;
  private granted = false;
  private reward = "";
  private gemessen = -1;

  constructor(private host: TutorialHost) {
    this.ring = h("div", { class: "tut-ring", attrs: { hidden: "" } });
    this.card = h("div", { class: "tut-card", attrs: { role: "dialog", "aria-live": "polite" } });
    this.card.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.el = h("div", { class: "tut" }, this.ring, this.card);
  }

  get active(): boolean { return this.flow.active; }

  signal(s: TutSignal): void {
    if (!this.flow.active) return;
    if (this.flow.signal(s, this.host.ctx())) this.shown = -1;
  }

  /** Jeder Frame: Schritt-Inhalt, Weiter-Knopf und Ring nachführen. */
  frame(now: number): void {
    const f = this.flow;
    f.tick(now);
    if (!f.active) { this.el.hidden = true; return; }
    const ctx = this.host.ctx();
    if (f.id === "faehigkeit" && !this.granted) { this.granted = true; this.host.grantAbility(); }
    if (f.id === "abschluss" && !this.reward) this.reward = this.host.finish();
    if (this.shown !== f.step) { this.shown = f.step; this.confirm = false; this.gemessen = -1; this.render(); }
    if (this.weiterBtn) this.weiterBtn.hidden = !f.canWeiter();
    // Messen und Rücken höchstens zehnmal je Sekunde (Kapitel 9: keine Layout-Messungen in jedem Bild)
    if (now - this.gemessen < 0.1 && now >= this.gemessen) return;
    this.gemessen = now;
    const t = f.target(ctx);
    const r = t ? this.host.rectOf(t) : null;
    const box = this.el.getBoundingClientRect();
    if (r && r.width > 0) {
      const pad = 6;
      Object.assign(this.ring.style, { left: `${r.left - box.left - pad}px`, top: `${r.top - box.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
      this.ring.classList.toggle("round", t === "herz" || t === "tower" || t === "go");
      this.ring.hidden = false;
      // Karte auf die andere Hälfte, damit sie das Ziel nicht verdeckt
      this.card.classList.toggle("low", r.top + r.height / 2 - box.top < box.height * 0.5);
    } else {
      this.ring.hidden = true;
      this.card.classList.remove("low");
    }
    // Offenes Turm-Panel: Karte links daneben, schmaler
    const av = this.host.avoid();
    if (av && av.left - box.left > 240) {
      const w = Math.min(512, av.left - box.left - 24);
      Object.assign(this.card.style, { left: `${(av.left - box.left) / 2}px`, width: `${w}px`, marginLeft: "0px" });
    } else if (this.card.style.width) Object.assign(this.card.style, { left: "", width: "", marginLeft: "" });
    // Schmale Karte (Panel offen oder kleines Handy): Knöpfe unter den Text, sonst bleibt ihm nur eine Wortspalte
    this.card.classList.toggle("narrow", this.card.offsetWidth < 480);
  }

  private render(): void {
    const f = this.flow, T = TEXTS.tutorial;
    this.card.innerHTML = "";
    this.weiterBtn = null;
    if (this.confirm) {
      this.card.append(h("div", { class: "tut-face", html: rankaSvg() }), h("div", { class: "tut-body" }, h("p", { text: T.ueberspringenFrage })),
        h("div", { class: "tut-btns" },
          button("tut-skip", "Weiter lernen", () => { this.confirm = false; this.render(); }),
          button("tut-go", T.ueberspringen, () => { f.end(); this.host.skip(); this.host.closed(); this.el.hidden = true; })));
      return;
    }
    if (f.id === "abschluss") {
      this.card.append(h("div", { class: "tut-face", html: rankaSvg() }),
        h("div", { class: "tut-body" }, h("b", { class: "tut-title", text: T.abschluss.titel }), h("p", { text: T.abschluss.text }), this.reward ? h("p", { class: "tut-reward", text: this.reward }) : null),
        h("div", { class: "tut-btns" }, button("tut-go", T.fertig, () => { f.end(); this.host.closed(); this.el.hidden = true; })));
      return;
    }
    const s = T.schritte[f.step] as { id: string; titel: string; text: string; textTouch?: string };
    const text = this.host.touch && s.textTouch ? s.textTouch : s.text;
    this.weiterBtn = button("tut-go", T.weiter, () => this.signal("weiter"));
    this.card.append(
      h("div", { class: "tut-face", html: rankaSvg() }),
      h("div", { class: "tut-body" },
        h("small", { class: "tut-step", text: fill(T.schritt, { n: f.step + 1, gesamt: STEP_IDS.length }) }),
        h("b", { class: "tut-title", text: s.titel }),
        h("p", { text })),
      h("div", { class: "tut-btns" },
        button("tut-skip", T.ueberspringen, () => { this.confirm = true; this.render(); }),
        this.weiterBtn),
    );
    this.card.setAttribute("aria-label", s.titel);
  }
}
