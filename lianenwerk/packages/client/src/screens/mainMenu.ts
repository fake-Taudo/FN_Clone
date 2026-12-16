// Hauptmenü (13.1 Nr. 2): prozedurales Logo, lebendige Szene im Hintergrund, große Knöpfe.
// Weitere Knöpfe (Zusammen spielen, Fortsetzen, Werkbuch, Profil) erscheinen, sobald es ihre Bildschirme gibt.
import type { Content } from "@sim/content";
import { button, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { Logo } from "../render/logo";
import { MenuScene } from "../render/menuScene";
import { settings } from "../store/app";
import { settingsView, toggleFullscreen } from "./settingsView";
import { APP_VERSION } from "../appInfo";

export interface MainMenuActions {
  play: () => void;
  info: () => void;
}

export class MainMenu {
  readonly el: HTMLElement;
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
    const nav = h("nav", { class: "mm-nav", attrs: { "aria-label": "Hauptmenü" } },
      play,
      h("div", { class: "mm-row" },
        button("big-btn", icon("zahnrad") + "<span>Einstellungen</span>", () => this.openSettings()),
        button("big-btn", icon("info") + "<span>Info</span>", () => this.act.info()),
      ),
    );
    this.el = h("div", { class: "main-menu" },
      this.sceneCv,
      h("div", { class: "mm-shade" }),
      h("div", { class: "mm-inner" },
        h("h1", { class: "mm-logo" }, this.logoCv, h("span", { class: "sr-only", text: "Lianenwerk" })),
        h("p", { class: "mm-tag", text: "Affen-Techniker verteidigen den Herzbaum gegen die Rostlinge" }),
        nav,
      ),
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
    this.overlay = settingsView(close);
    this.el.append(this.overlay);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.unsub();
    this.ro.disconnect();
    this.scene.dispose();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}
