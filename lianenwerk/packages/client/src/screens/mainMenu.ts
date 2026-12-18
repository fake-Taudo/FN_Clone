// Hauptmenü (13.1 Nr. 2): prozedurales Logo, lebendige Szene im Hintergrund, große Knöpfe.
// „Fortsetzen“ nur mit Spielstand (16.2). „Zusammen spielen“ führt in den Koop (12.1).
import type { Content } from "@sim/content";
import { button, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { Logo } from "../render/logo";
import { MenuScene } from "../render/menuScene";
import { profile, settings, store } from "../store/app";
import { listSaves, type SaveFile } from "../store/saves";
import { masterTitle } from "@sim/progression";
import { settingsView, toggleFullscreen } from "./settingsView";
import { APP_VERSION } from "../appInfo";
import { TEXTS } from "@sim/texts";
import { rankaSvg } from "../ui/ranka";
import { LineDeck } from "../game/lineDeck";

export interface MainMenuActions {
  play: () => void;
  coop: () => void;
  resume: (save: SaveFile) => void;
  book: () => void;
  profile: () => void;
  info: () => void;
  /** Tutorial neu starten (Einstellungen → Spiel). */
  tutorial: () => void;
}

const DATE = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

/** „Regenwald-Terrassen · Schwer · Runde 12 · 16.12., 14:30“ */
export function saveLabel(c: Content, f: SaveFile): string {
  const map = c.map.get(f.karte)?.name || f.karte;
  const mode = c.mode.get(f.modus)?.name || f.modus;
  return `${map} · ${mode} · Runde ${f.runde} · ${DATE.format(new Date(f.datum))}`;
}

/** Ranka hat in dieser Sitzung schon begrüßt (nur beim ersten Hauptmenü von selbst). */
let greeted = false;

/**
 * Ranka in der Menü-Szene (17.2): sitzt unten links, antippen → ein Spruch aus `menue`
 * (gemischt, nie zweimal hintereinander). Begrüßt einmal pro Sitzung von selbst.
 */
export class MenuRanka {
  readonly el: HTMLElement;
  private face: HTMLButtonElement;
  private bubble: HTMLElement;
  private deck: LineDeck;
  private hideT = 0;
  private greetT = 0;

  constructor(lines: readonly string[] = TEXTS.ranka.sprueche.menue, rand: () => number = Math.random) {
    this.deck = new LineDeck(lines, rand);
    this.bubble = h("p", { class: "mmr-bubble", attrs: { role: "status", "aria-live": "polite", hidden: "" } });
    this.face = button("mmr-face", rankaSvg(), () => this.say(), "Ranka antippen");
    this.el = h("div", { class: "mm-ranka" }, this.face, this.bubble);
    if (!greeted) { greeted = true; this.greetT = window.setTimeout(() => this.say(), 1400); }
  }

  say(): void {
    clearTimeout(this.greetT);
    const text = this.deck.next();
    this.bubble.textContent = text;
    this.bubble.hidden = false;
    for (const [el, cls] of [[this.bubble, "show"], [this.face, "hop"]] as const) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
    clearTimeout(this.hideT);
    this.hideT = window.setTimeout(() => { this.bubble.hidden = true; }, Math.min(9000, 2600 + text.length * 55));
  }

  dispose(): void { clearTimeout(this.hideT); clearTimeout(this.greetT); }
}

export class MainMenu {
  readonly el: HTMLElement;
  private ranka = new MenuRanka();
  private scene: MenuScene;
  private logo: Logo;
  private logoCv: HTMLCanvasElement;
  private sceneCv: HTMLCanvasElement;
  private raf = 0;
  private t0 = performance.now();
  private still: boolean;
  private overlay: HTMLElement | null = null;
  private ro: ResizeObserver;
  private unsub: () => void;
  private onKey = (e: KeyboardEvent) => {
    if (e.key === "F11") { e.preventDefault(); void toggleFullscreen(); }
  };

  constructor(parent: HTMLElement, private c: Content, private act: MainMenuActions) {
    const st = settings.value.grafik;
    this.still = st.bewegungReduzieren;
    this.sceneCv = h("canvas", { class: "mm-scene", attrs: { "aria-hidden": "true" } });
    this.logoCv = h("canvas", { class: "mm-logo-cv", attrs: { "aria-hidden": "true" } });
    const play = button("big-btn primary mm-play", icon("spielen") + "<span>Spielen</span>", () => this.act.play());
    const last = listSaves(store)[0];
    const resume = last ? button("big-btn mm-resume", icon("fortsetzen") + `<span><b>Fortsetzen</b><small>${esc(saveLabel(c, last))}</small></span>`, () => this.act.resume(last)) : null;
    if (resume) resume.setAttribute("aria-label", "Fortsetzen: " + saveLabel(c, last));
    const p = profile.value;
    const title = masterTitle(profile.pr, p.meister);
    const badge = button("mm-profile", icon("profil") + `<span><b>${esc(p.name)}</b><small>Level ${p.level}${title ? " · " + esc(title) : ""}</small></span>`, () => this.act.profile(), `Profil: ${p.name}, Level ${p.level}`);
    const coop = button("big-btn mm-coop", icon("zusammen") + "<span>Zusammen spielen</span>", () => this.act.coop(), "Zusammen spielen: Koop für bis zu 4 Spieler");
    const nav = h("nav", { class: "mm-nav", attrs: { "aria-label": "Hauptmenü" } },
      play,
      resume,
      coop,
      h("div", { class: "mm-row" },
        button("big-btn", icon("buch") + "<span>Werkbuch</span>", () => this.act.book()),
        button("big-btn", icon("profil") + "<span>Profil</span>", () => this.act.profile()),
        button("big-btn", icon("zahnrad") + "<span>Einstellungen</span>", () => this.openSettings()),
        button("big-btn", icon("info") + "<span>Info</span>", () => this.act.info()),
      ),
    );
    this.el = h("div", { class: "main-menu" },
      this.sceneCv,
      h("div", { class: "mm-shade" }),
      badge,
      h("div", { class: "mm-inner" },
        h("h1", { class: "mm-logo" }, this.logoCv, h("span", { class: "sr-only", text: "Lianenwerk" })),
        h("p", { class: "mm-tag", text: "Affen-Techniker verteidigen den Herzbaum gegen die Rostlinge" }),
        nav,
      ),
      this.ranka.el,
      h("p", { class: "mm-foot", text: `Version ${APP_VERSION} · ohne Konto · speichert nur auf diesem Gerät` }),
    );
    parent.append(this.el);
    this.scene = this.makeScene();
    this.logo = new Logo(this.logoCv);
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.el);
    this.layout();
    this.scene.start();
    // Logo neu zeichnen, sobald die Schrift sicher geladen ist
    document.fonts.load("700 64px Fredoka").then(() => this.layoutLogo(), () => {});
    if (!this.still) this.raf = requestAnimationFrame(this.tick);
    window.addEventListener("keydown", this.onKey);
    // Bewegung reduzieren oder Qualität geändert: Szene sofort neu aufsetzen
    let key = this.sceneKey();
    this.unsub = settings.subscribe(() => {
      const k = this.sceneKey();
      if (k === key) return;
      key = k;
      this.still = settings.value.grafik.bewegungReduzieren;
      this.scene.dispose();
      this.scene = this.makeScene();
      this.layout();
      this.scene.start();
      cancelAnimationFrame(this.raf);
      if (!this.still) this.raf = requestAnimationFrame(this.tick);
    });
    setTimeout(() => play.focus({ preventScroll: true }), 0);
  }

  private sceneKey(): string {
    const g = settings.value.grafik;
    return g.bewegungReduzieren + ":" + g.qualitaet;
  }

  private makeScene(): MenuScene {
    const q = settings.value.grafik.qualitaet;
    return new MenuScene(this.sceneCv, this.c, { still: this.still, dprCap: q === "niedrig" ? 1 : q === "mittel" ? 1.5 : 2 });
  }

  private tick = (now: number) => {
    this.logo.draw((now - this.t0) / 1000);
    this.raf = requestAnimationFrame(this.tick);
  };

  private layout(): void {
    const r = this.el.getBoundingClientRect();
    if (!r.width) return;
    this.scene.resize(r.width, r.height);
    this.layoutLogo();
  }

  private layoutLogo(): void {
    const r = this.logoCv.getBoundingClientRect();
    if (!r.width) return;
    this.logo.build(r.width, r.height, Math.min(window.devicePixelRatio || 1, 2));
    this.logo.draw((performance.now() - this.t0) / 1000);
  }

  private openSettings(): void {
    const close = () => { this.overlay?.remove(); this.overlay = null; (this.el.querySelector(".mm-play") as HTMLElement | null)?.focus(); };
    this.overlay = settingsView(close, { tutorial: this.act.tutorial });
    this.el.append(this.overlay);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.ranka.dispose();
    this.unsub();
    this.ro.disconnect();
    this.scene.dispose();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
}
