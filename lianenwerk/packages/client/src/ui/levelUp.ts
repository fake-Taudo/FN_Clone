// Level-Up-Bühne (Teil 4, 7.9): dimmt den Bildschirm, zeigt die große Level-Blüte mit Blattband und jubelnder Ranka,
// danach die Freischaltungen dieses Levels als Kacheln. Mehrere Aufstiege laufen nacheinander, Tippen schließt früher.
// Mitten in der Partie (Tutorial) erscheint die kleine Fassung `levelUpKlein`.
import type { Content } from "@sim/content";
import type { Unlock } from "@sim/progression";
import { TEXTS, fill, type SpruchKey } from "@sim/texts";
import { punkteAusLevel } from "@sim/wissen";
import { audio } from "../audio";
import { bildAdresse } from "../kunst/stil";
import { pokalbild } from "../kunst/belohnungsbilder";
import { buchbild } from "../kunst/wissensbild";
import { button, h } from "./dom";
import { haptik } from "./haptik";
import { icon } from "./icons";
import { blattband, levelBluete } from "./komponenten";
import { rankaSvg } from "./ranka";
import { towerIconUrl } from "./sprites";

const T = TEXTS.ui.ergebnis;
/** Dauer der Blüten-Bühne und der Kacheln (ms). */
export const BUEHNE_MS = 2500;
const KACHEL_MS = 2600;

export interface Aufstieg { titel: string; level: number; meister: number; unlocks: Unlock[]; /** Neue Wissenspunkte dieses Aufstiegs. */ punkte?: number }

/** Wissenspunkte, die zwischen zwei Leveln liegen. */
export const punkteZwischen = (von: number, bis: number): number => punkteAusLevel(bis) - punkteAusLevel(von);
/** „+1 Wissenspunkt“ mit Buch. */
export const punktText = (n: number): string => n === 1 ? TEXTS.ui.wissen.levelPunkt : fill(TEXTS.ui.wissen.levelPunkte, { n });
export const punktBild = (): string => bildAdresse("wissen:buch", buchbild);

/** Kurze Meldung für einen neuen Erfolg (Endbildschirm, Truhe). */
export const erfolgText = (e: { name: string; punkte: number; pokale: number }): string => { const W = TEXTS.ui.wissen; return fill(!e.punkte ? W.erfolgNeuPokale : e.punkte === 1 ? W.erfolgNeuEins : W.erfolgNeu, { name: e.name, n: e.punkte, p: e.pokale }); };
/** Bild dazu: Buch, wenn es Wissenspunkte gibt, sonst der Pokal. */
export const erfolgBild = (e: { punkte: number }): string => (e.punkte ? punktBild() : pokalBild());
export const pokalBild = (): string => bildAdresse("pokal", pokalbild);

/** Zufälliger Ranka-Spruch einer Gruppe. */
export function spruch(group: SpruchKey): string {
  const list = TEXTS.ranka.sprueche[group] as string[];
  return list[Math.floor(Math.random() * list.length)];
}

export function unlockName(c: Content, u: Unlock): string {
  return c.tower.get(u.id)?.name || u.id;
}

/** Bild einer Freischaltung. */
export function unlockBild(c: Content, u: Unlock): HTMLElement {
  return h("img", { attrs: { src: towerIconUrl(c.tower.get(u.id)!), alt: "", draggable: "false" } });
}

/** Rankas Satz zum Aufstieg. */
function rankaSatz(c: Content, a: Aufstieg): string {
  const A = TEXTS.ranka.aufstieg;
  if (a.meister > 0) return fill(A.meister, { n: a.meister });
  return a.unlocks.length ? fill(A.turm, { name: unlockName(c, a.unlocks[0]) }) : spruch("levelUp");
}

export class LevelUpBuehne {
  private el: HTMLElement | null = null;
  private weiter: (() => void) | null = null;
  private timer = 0;
  private readonly key = (e: KeyboardEvent) => {
    if (!this.weiter || !["Escape", "Enter", " "].includes(e.key)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    this.weiter();
  };

  constructor(private c: Content, private parent: HTMLElement, private ruhig: () => boolean) {}

  get offen(): boolean { return !!this.el; }

  /** Zeigt einen Aufstieg und wartet, bis Blüte und Kacheln vorbei sind. */
  async zeige(a: Aufstieg): Promise<void> {
    window.addEventListener("keydown", this.key, true);
    const vorher = document.activeElement as HTMLElement | null;
    const cv = h("canvas", { class: "lu-konfetti", attrs: { "aria-hidden": "true" } });
    const mitte = h("div", { class: "lu-mitte" }, levelBluete(a.level, "lu-bluete" + (this.ruhig() ? "" : " auf")), blattband(a.titel, "gold"),
      a.punkte ? h("p", { class: "lu-punkt", html: `<img src="${punktBild()}" alt="" draggable="false"><span>${punktText(a.punkte)}</span>` }) : null);
    const el = this.el = h("div", { class: "lu-buehne" + (this.ruhig() ? " still" : ""), attrs: { role: "dialog", "aria-modal": "true", "aria-label": a.titel, tabindex: "-1" } },
      cv, mitte,
      h("div", { class: "lu-ranka" }, h("div", { class: "lu-ranka-bild", html: rankaSvg("jubel") }), h("p", { class: "rs-bubble", text: rankaSatz(this.c, a) })),
      button("lu-weiter", `<span>${T.weiter}</span>` + icon("weiter"), () => this.weiter?.()));
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
    el.addEventListener("click", () => this.weiter?.());
    this.parent.append(el);
    el.focus({ preventScroll: true });
    if (!this.ruhig()) konfetti(cv);
    audio.play("ui_levelup");
    haptik("level");
    await this.warte(BUEHNE_MS);
    if (a.unlocks.length && this.el) {
      const titel = a.unlocks.length === 1 ? T.neuTitel[a.unlocks[0].kind] : T.neuTitel.mehrere;
      mitte.classList.add("frei");
      el.classList.toggle("viele", a.unlocks.length > 4);
      mitte.replaceChildren(blattband(titel, "band"), h("div", { class: "lu-kacheln" }, ...a.unlocks.map((u, i) =>
        h("div", { class: "lu-kachel", style: { "--d": `${i * 0.12}s` } as Record<string, string> },
          h("span", { class: "neu-schild", text: T.neu }), unlockBild(this.c, u), h("small", { text: T.neuArt[u.kind] }), h("b", { text: unlockName(this.c, u) })))));
      a.unlocks.forEach((_, i) => { if (i < 4) window.setTimeout(() => { if (this.el === el) audio.play("ui_freischaltung"); }, 120 * i + 80); });
      await this.warte(KACHEL_MS + 350 * (a.unlocks.length - 1));
    }
    this.schliessen();
    if (vorher?.isConnected) vorher.focus({ preventScroll: true });
  }

  private warte(ms: number): Promise<void> {
    return new Promise((ok) => {
      const ende = () => { clearTimeout(this.timer); this.weiter = null; ok(); };
      this.weiter = ende;
      this.timer = window.setTimeout(ende, ms);
    });
  }

  private schliessen(): void {
    window.removeEventListener("keydown", this.key, true);
    this.el?.remove();
    this.el = null;
  }

  dispose(): void { this.schliessen(); this.weiter?.(); }
}

/** Kleine Fassung für die laufende Partie: kein Dimmen, tippdurchlässig, verschwindet von selbst. */
export function levelUpKlein(c: Content, parent: HTMLElement, a: Aufstieg): HTMLElement {
  const namen = a.unlocks.map((u) => unlockName(c, u));
  const el = h("div", { class: "lu-klein", attrs: { role: "status" } }, levelBluete(a.level, "auf"),
    h("div", {}, h("b", { text: a.titel }), h("span", { text: namen.length ? `${a.unlocks.length === 1 ? T.neuArt[a.unlocks[0].kind] : T.neu}: ${namen.join(", ")}` : spruch("levelUp") })));
  parent.append(el);
  audio.play("ui_levelup");
  haptik("level");
  window.setTimeout(() => { el.classList.add("weg"); window.setTimeout(() => el.remove(), 350); }, namen.length ? BUEHNE_MS + 1500 : BUEHNE_MS);
  return el;
}

/** Konfetti (Canvas, etwa 2,5 s). */
export function konfetti(cv: HTMLCanvasElement): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth || window.innerWidth, H = cv.clientHeight || window.innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d");
  if (!g) return;
  g.scale(dpr, dpr);
  const cols = ["#FFC93C", "#2FBF71", "#19D3C5", "#FF5C8A", "#9B5DE5", "#E0863C"];
  // Blätter statt Rechtecke: passt zum Dschungel
  const ps = Array.from({ length: 120 }, (_, i) => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.4,
    vx: (Math.random() - 0.5) * Math.min(14, W / 70), vy: -5 - Math.random() * Math.min(9, H / 80),
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, s: 5 + Math.random() * 5, c: cols[i % cols.length],
  }));
  let vor = performance.now();
  const t0 = vor;
  const step = (now: number) => {
    if (!cv.isConnected) return;
    const t = (now - t0) / 1000, k = Math.min(3, (now - vor) / 16.7);
    vor = now;
    g.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.vy += 0.26 * k; p.vx *= Math.pow(0.99, k); p.x += p.vx * k; p.y += p.vy * k; p.r += p.vr * k;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - Math.max(0, t - 1.8) / 0.8);
      g.fillStyle = p.c; g.beginPath(); g.moveTo(-p.s, 0); g.quadraticCurveTo(0, -p.s * 0.8, p.s, 0); g.quadraticCurveTo(0, p.s * 0.8, -p.s, 0); g.fill(); g.restore();
    }
    if (t < 2.6) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(step);
}
