// Hauptmenü (Teil 4, 7.1): lebendige Lichtung mit antippbarem Herzbaum, Truhe und Ranka; oben links Level-Blüte mit XP,
// unten Samenkapseln an einer Ranke, genau in der Mitte die Knospe „Spielen“. „Fortsetzen“ nur mit Spielstand (16.2).
import type { Content } from "@sim/content";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { badge, balken, fenster, levelBluete } from "../ui/komponenten";
import { layoutKlasse } from "../ui/layout";
import { icon } from "../ui/icons";
import { Logo } from "../render/logo";
import { MenuScene } from "../render/menuScene";
import { mapPreview } from "../render/preview";
import { profile, settings, store } from "../store/app";
import { listSaves, type SaveFile } from "../store/saves";
import { masterTitle } from "@sim/progression";
import { settingsView, toggleFullscreen } from "./settingsView";
import { APP_VERSION } from "../appInfo";
import { TEXTS, fill } from "@sim/texts";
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

const T = TEXTS.ui.hauptmenue;
/** Ab diesem Alter fragt „Fortsetzen“ kurz nach (7.1). */
const ALT_TAGE = 7;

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
    this.face = button("mmr-face", rankaSvg(), () => this.say(), T.ranka);
    this.el = h("div", { class: "mm-ranka" }, this.face, this.bubble);
    if (!greeted) { greeted = true; this.greetT = window.setTimeout(() => this.say(), 1400); }
  }

  say(text = this.deck.next()): void {
    clearTimeout(this.greetT);
    this.bubble.textContent = text;
    this.bubble.hidden = false;
    for (const [el, cls] of [[this.bubble, "show"], [this.face, "hop"]] as const) neuStarten(el, cls);
    clearTimeout(this.hideT);
    this.hideT = window.setTimeout(() => { this.bubble.hidden = true; }, Math.min(9000, 2600 + text.length * 55));
  }

  dispose(): void { clearTimeout(this.hideT); clearTimeout(this.greetT); }
}

/** Samenkapsel und Knospe der Navigation: eigene Formen, kein Fremdsymbol. */
const KAPSEL = `<svg class="mm-form" viewBox="0 0 80 96" aria-hidden="true"><path class="f-stiel" d="M40 13C39 7 43 3 49 2"/><path class="f-blatt" d="M47 4c7-4 14-2 17 3-6 4-13 3-17-3z"/><path class="f-koerper" d="M40 11C62 11 76 29 76 53S60 93 40 93 4 77 4 53 18 11 40 11z"/><path class="f-glanz" d="M15 42c3-12 11-20 21-22"/><path class="f-naht" d="M40 86v7M24 82l-3 5M56 82l3 5"/></svg>`;
const KNOSPE = `<svg class="mm-form" viewBox="0 0 150 156" aria-hidden="true"><path class="k-kelch" d="M18 108C2 90 1 62 12 45c14 8 24 25 26 45zM132 108c16-18 17-46 6-63-14 8-24 25-26 45z"/><path class="k-koerper" d="M75 4c26 14 53 42 53 82 0 40-25 66-53 66S22 126 22 86C22 46 49 18 75 4z"/><path class="k-blatt" d="M75 8C57 30 49 58 51 90M75 8c18 22 26 50 24 82"/><path class="k-glanz" d="M36 80c1-21 10-38 24-52"/><path class="k-kelch" d="M22 104c12 4 22 12 27 25 8-9 17-14 26-14s18 5 26 14c5-13 15-21 27-25 1 30-24 50-53 50s-54-20-53-50z"/></svg>`;

/** Level-Blüte mit XP-Balken und echten Werten (Hauptmenü groß, Kartenwahl klein). */
export function levelGruppe(cls: string, on: () => void): HTMLButtonElement {
  const p = profile.value, st = profile.xpStand;
  const xp = fill(T.xp, { xp: fmtInt(st.xp), ziel: fmtInt(st.ziel) });
  const title = masterTitle(profile.pr, p.meister);
  const b = button("level-gruppe " + cls, "", on, fill(T.profilAria, { name: p.name, level: p.level, xp }));
  b.append(levelBluete(p.level), h("span", { class: "lg-rechts" }, balken(st.k, xp, st.meister ? "gold" : ""), h("b", { class: "lg-name", text: p.name + (title ? " · " + title : "") })));
  return b;
}

export class MainMenu {
  readonly el: HTMLElement;
  private ranka = new MenuRanka();
  private scene: MenuScene;
  private logo: Logo;
  private logoCv: HTMLCanvasElement;
  private sceneCv: HTMLCanvasElement;
  private baumEl: HTMLButtonElement;
  private truheEl: HTMLButtonElement;
  private tipps = new LineDeck(TEXTS.ranka.ladetipps, Math.random);
  private raf = 0;
  private t0 = performance.now();
  private still: boolean;
  private overlay: HTMLElement | null = null;
  private ro: ResizeObserver;
  private unsub: () => void;
  private onKey = (e: KeyboardEvent) => {
    if (e.key === "F11") { e.preventDefault(); void toggleFullscreen(); }
  };
  private onNeigung = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.beta === null) return;
    const quer = window.innerWidth > window.innerHeight;
    this.scene.zeiger((quer ? e.beta : e.gamma) / 24, ((quer ? Math.abs(e.gamma) : e.beta) - 40) / 30);
  };

  constructor(parent: HTMLElement, private c: Content, private act: MainMenuActions) {
    this.still = settings.value.grafik.bewegungReduzieren;
    this.sceneCv = h("canvas", { class: "mm-scene", attrs: { "aria-hidden": "true" } });
    this.logoCv = h("canvas", { class: "mm-logo-cv", attrs: { "aria-hidden": "true" } });
    this.baumEl = button("mm-ort mm-baum", "", () => this.scene.tippBaum(), T.baum);
    this.truheEl = button("mm-ort mm-truhe", "", () => { this.scene.tippTruhe(); this.ranka.say(this.tipps.next()); }, T.truhe);
    const last = listSaves(store)[0];
    const kapsel = (cls: string, inhalt: string, wort: string, on: () => void, neu = "", aria = wort) => {
      const b = button("mm-kapsel " + cls, `<span class="mm-frucht">${KAPSEL}${inhalt}</span><span class="mm-wort">${wort}</span>`, on, neu ? `${aria} (${neu})` : aria);
      if (neu) b.firstElementChild!.append(badge());
      return b;
    };
    const play = button("mm-play", `<span class="mm-frucht">${KNOSPE}<svg class="mm-dreieck" viewBox="0 0 48 48" aria-hidden="true"><path d="M13 7.500c0-3 3-4.600 5.500-3.100l22 14.900c2.300 1.500 2.300 4.900 0 6.400l-22 14.900c-2.500 1.500-5.500-.1-5.500-3.100z" transform="translate(-1 1.500)"/></svg></span><span class="mm-wort">${T.spielen}</span>`, () => this.act.play(), profile.freiNeu ? `${T.spielen} (${T.neuFrei})` : T.spielen);
    if (profile.freiNeu) play.firstElementChild!.append(badge());
    const nav = h("nav", { class: "mm-nav", attrs: { "aria-label": "Hauptmenü" } },
      h("span", { class: "mm-ranke", attrs: { "aria-hidden": "true" } }),
      kapsel("mm-buch", icon("buch"), T.buch, () => this.act.book(), profile.buchNeu ? T.neuImBuch : ""),
      kapsel("mm-coop", icon("zusammen"), T.zusammen, () => this.act.coop(), "", T.zusammenAria),
      play,
      last ? this.fortsetzen(last, kapsel) : h("span", { class: "mm-kapsel mm-leer", attrs: { "aria-hidden": "true" } }),
      kapsel("mm-profil", icon("profil"), T.profil, () => this.act.profile()),
    );
    this.el = h("div", { class: "main-menu" },
      this.sceneCv,
      h("div", { class: "mm-shade" }),
      this.baumEl, this.truheEl,
      h("h1", { class: "mm-logo" }, this.logoCv, h("span", { class: "sr-only", text: "Lianenwerk" })),
      h("p", { class: "mm-tag", text: T.slogan }),
      h("div", { class: "mm-oben" },
        levelGruppe("mm-profile", () => this.act.profile()),
        h("div", { class: "mm-seite" },
          button("round-btn mm-rund", icon("zahnrad") + `<span class="sr-only">${T.einstellungen}</span>`, () => this.openSettings(), T.einstellungen),
          button("round-btn mm-rund", icon("info") + `<span class="sr-only">${T.info}</span>`, () => this.act.info(), T.info))),
      nav,
      this.ranka.el,
      h("p", { class: "mm-foot", text: fill(T.fuss, { version: APP_VERSION }) }),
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
    // Leichte Parallaxe: Maus oder Neigung des Geräts (abschaltbar)
    this.el.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") this.scene.zeiger((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1); });
    window.addEventListener("deviceorientation", this.onNeigung);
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
    setTimeout(() => { if (!this.neuigkeiten()) play.focus({ preventScroll: true }); }, 0);
  }

  /** „Fortsetzen“: Kartenbild in der Kapsel, darunter „Runde 2/40“. Ältere Spielstände fragen kurz nach. */
  private fortsetzen(f: SaveFile, kapsel: (cls: string, inhalt: string, wort: string, on: () => void, neu?: string, aria?: string) => HTMLButtonElement): HTMLButtonElement {
    const tage = Math.floor((Date.now() - Date.parse(f.datum)) / 864e5);
    const los = () => this.act.resume(f);
    const b = kapsel("mm-resume", `<span class="mm-bild"><img alt=""></span>${icon("spielen")}`, T.fortsetzen, () => {
      if (!(tage > ALT_TAGE)) { los(); return; }
      this.el.append(fenster({ titel: T.altTitel, inhalt: [fill(T.altText, { tage, stand: saveLabel(this.c, f) })], tasten: [{ text: T.altWeiter, icon: "fortsetzen", art: "primary", on: los }, { text: T.altZurueck, icon: "zurueck" }], zu: () => b.focus() }).el);
    }, "", `${T.fortsetzen}: ${saveLabel(this.c, f)}`);
    b.append(h("small", { class: "mm-runde", text: fill(T.runde, { n: f.runde, von: this.c.mode.get(f.modus)?.runden ?? "?" }) }));
    const map = this.c.map.get(f.karte);
    if (map) setTimeout(() => { if (b.isConnected) b.querySelector("img")!.src = mapPreview(map, 320); }, 60);
    return b;
  }

  /** „Neu in dieser Version“: einmal nach einem Update, nie beim allerersten Start. */
  private neuigkeiten(): boolean {
    const n = TEXTS.ui.neuigkeiten, p = profile.value;
    if (p.gesehen.neuigkeiten === n.stand) return false;
    const neuling = !p.tutorialErledigt && !p.stats.partien;
    profile.markNeuigkeiten(n.stand, neuling);
    if (neuling || !this.el.isConnected) return false;
    const liste = h("ul", { class: "neu-liste" }, ...[["alle", n.p1], ["zumhome", n.p2], ["banane", n.p3]].map(([ic, t]) => h("li", {}, h("span", { html: icon(ic) }), h("span", { text: t }))));
    this.el.append(fenster({ titel: n.titel, inhalt: [liste], tasten: [{ text: n.los, icon: "spielen", art: "primary" }], cls: "neu-karte" }).el);
    return true;
  }

  private sceneKey(): string {
    const g = settings.value.grafik;
    return g.bewegungReduzieren + ":" + g.qualitaet + ":" + g.parallaxe;
  }

  private makeScene(): MenuScene {
    const q = settings.value.grafik.qualitaet;
    return new MenuScene(this.sceneCv, this.c, { still: this.still, dprCap: q === "niedrig" ? 1 : q === "mittel" ? 1.5 : 2, parallaxe: settings.value.grafik.parallaxe });
  }

  private tick = (now: number) => {
    this.logo.draw((now - this.t0) / 1000);
    this.raf = requestAnimationFrame(this.tick);
  };

  private layout(): void {
    const r = this.el.getBoundingClientRect();
    if (!r.width) return;
    const k = layoutKlasse(r.width, r.height, matchMedia("(hover: hover)").matches);
    for (const x of ["L", "D", "K", "P", "hoch"]) this.el.classList.toggle("mm-" + x, x === k);
    this.scene.resize(r.width, r.height);
    this.layoutLogo();
    // Tippflächen über Herzbaum und Truhe; die Truhe weicht der Bedienung aus
    const belegt = [".mm-nav", ".mm-logo", ".mm-tag", ".mm-oben", ".mm-ranka"].map((q) => this.el.querySelector(q)!.getBoundingClientRect()).filter((b) => b.width);
    const orte = this.scene.orte(belegt);
    for (const [el, o] of [[this.baumEl, orte.baum], [this.truheEl, orte.truhe]] as const) {
      el.hidden = !o;
      if (o) { el.style.left = o.x + "px"; el.style.top = o.y + "px"; }
    }
  }

  private layoutLogo(): void {
    const r = this.logoCv.getBoundingClientRect();
    if (!r.width) return;
    this.logo.build(r.width, r.height, Math.min(window.devicePixelRatio || 1, 2));
    this.logo.draw((performance.now() - this.t0) / 1000);
  }

  private openSettings(): void {
    // Der Fokus geht zurück auf die Taste, die das Fenster geöffnet hat
    const von = document.activeElement as HTMLElement | null;
    const close = () => {
      this.overlay?.remove(); this.overlay = null;
      (von && von !== document.body && von.isConnected ? von : this.el.querySelector<HTMLElement>(".mm-play"))?.focus({ preventScroll: true });
    };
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
    window.removeEventListener("deviceorientation", this.onNeigung);
    this.el.remove();
  }
}
