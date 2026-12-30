// Hauptmenü: gemaltes Dorf mit antippbarem Herzbaum, Truhe und Ranka; oben links Level-Stern mit XP, oben rechts das
// Holzschild „Fortsetzen“ (nur mit Spielstand, 16.2), unten runde Holzring-Knöpfe mit „Spielen“ genau in der Mitte.
import type { Content } from "@sim/content";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { zeigeTagesgeschenk } from "../ui/tagesgeschenk";
import { badge, balken, fenster, levelStern } from "../ui/komponenten";
import { layoutKlasse } from "../ui/layout";
import { icon } from "../ui/icons";
import { Logo } from "../render/logo";
import { Dorf } from "../kunst/dorfszene";
import { KNOPF, type KnopfName } from "../kunst/teile";
import { affenbild } from "../kunst/affen";
import { bildAdresse } from "../kunst/stil";
import { mapPreview } from "../render/preview";
import { profile, settings, store } from "../store/app";
import { freunde } from "../store/freundeApp";
import { listSaves, type SaveFile } from "../store/saves";
import { artName, partieModus } from "@sim/spielarten";
import { geldChip } from "../ui/kartenteile";
import { masterTitle } from "@sim/progression";
import { KRAEFTE } from "@sim/kraefte";
import { settingsView, toggleFullscreen } from "./settingsView";
import { APP_VERSION } from "../appInfo";
import { TEXTS, fill } from "@sim/texts";
import { LineDeck } from "../game/lineDeck";

export interface MainMenuActions {
  play: () => void;
  /** Affen und ihre Upgrades. */
  affen: () => void;
  /** Helden ansehen und auswählen. */
  helden: () => void;
  coop: () => void;
  resume: (save: SaveFile) => void;
  /** Affenwissen. */
  wissen: () => void;
  /** Kräfte-Laden. */
  kraefte: () => void;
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
  const mode = artName(c, f.modus, f.art);
  return `${map} · ${mode} · Runde ${f.runde} · ${DATE.format(new Date(f.datum))}`;
}

/** Ranka hat in dieser Sitzung schon begrüßt (nur beim ersten Hauptmenü von selbst). */
let greeted = false;

/**
 * Ranka in der Menü-Szene (17.2): steht unten rechts am Strand, antippen → ein Spruch aus `menue`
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
    this.face = button("mmr-face", `<img src="${bildAdresse("affe:ranka", () => affenbild("ranka"))}" alt="" draggable="false">`, () => this.say(), T.ranka);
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

/** Holzring-Knopf als Bild. */
const knopfBild = (n: KnopfName) => `<span class="mm-frucht"><img src="${bildAdresse("knopf:" + n, KNOPF[n])}" alt="" draggable="false"></span>`;

/** Level-Stern mit XP-Balken und echten Werten (Hauptmenü groß, Kartenwahl klein). */
export function levelGruppe(cls: string, on: () => void): HTMLButtonElement {
  const p = profile.value, st = profile.xpStand;
  const xp = fill(T.xp, { xp: fmtInt(st.xp), ziel: fmtInt(st.ziel) });
  const title = masterTitle(profile.pr, p.meister);
  const b = button("level-gruppe " + cls, "", on, fill(T.profilAria, { name: p.name, level: p.level, xp }));
  b.append(levelStern(p.level), h("span", { class: "lg-rechts" }, balken(st.k, xp, st.meister ? "gold" : ""), h("b", { class: "lg-name", text: p.name + (title ? " · " + title : "") })));
  return b;
}

export class MainMenu {
  readonly el: HTMLElement;
  private ranka = new MenuRanka();
  private dorf: Dorf;
  private logo: Logo;
  private logoCv: HTMLCanvasElement;
  private baumEl: HTMLButtonElement;
  private truheEl: HTMLButtonElement;
  private tipps = new LineDeck(TEXTS.ranka.ladetipps, Math.random);
  private raf = 0;
  private t0 = performance.now();
  private still: boolean;
  private overlay: HTMLElement | null = null;
  private ro: ResizeObserver;
  private unsub: () => void;
  private offFreunde: () => void;
  private onKey = (e: KeyboardEvent) => {
    if (e.key === "F11") { e.preventDefault(); void toggleFullscreen(); }
  };
  private onNeigung = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.beta === null) return;
    const quer = window.innerWidth > window.innerHeight;
    this.dorf.zeiger((quer ? e.beta : e.gamma) / 24, ((quer ? Math.abs(e.gamma) : e.beta) - 40) / 30);
  };

  constructor(parent: HTMLElement, private c: Content, private act: MainMenuActions) {
    this.still = settings.value.grafik.bewegungReduzieren;
    this.dorf = this.baueDorf();
    this.logoCv = h("canvas", { class: "mm-logo-cv", attrs: { "aria-hidden": "true" } });
    this.baumEl = button("mm-ort mm-baum", "", () => this.dorf.tippBaum(), T.baum);
    this.truheEl = button("mm-ort mm-truhe", "", () => { this.dorf.tippTruhe(); zeigeTagesgeschenk(this.c, this.el, () => this.still, this.tipps.next(), () => this.nachGeschenk()); }, T.truhe);
    this.truheZeichen();
    const last = listSaves(store)[0];
    const rund = (cls: string, bild: KnopfName, wort: string, on: () => void, neu = "", aria = wort) => {
      const b = button(cls, `${knopfBild(bild)}<span class="mm-wort">${wort}</span>`, on, neu ? `${aria} (${neu})` : aria);
      if (neu) b.firstElementChild!.append(badge());
      return b;
    };
    const klein = (cls: string, bild: KnopfName, wort: string, on: () => void) => button("mm-klein " + cls, `${knopfBild(bild)}<span class="sr-only">${wort}</span>`, on, wort);
    const play = rund("mm-play", "spielen", T.spielen, () => this.act.play(), profile.freiNeu ? T.neuFrei : "");
    const nav = h("nav", { class: "mm-nav", attrs: { "aria-label": "Hauptmenü" } },
      rund("mm-kapsel mm-affen", "affen", T.affen, () => this.act.affen(), c.towers.some((t) => profile.isUnlocked(t.id) && profile.kannAufwerten(t)) ? T.neueStufe : ""),
      rund("mm-kapsel mm-helden", "helden", T.helden, () => this.act.helden(), profile.heldBezahlbar ? T.heldNeu : ""),
      rund("mm-kapsel mm-kraefte", "kraefte", T.kraefte, () => this.act.kraefte(), KRAEFTE.some((k) => profile.kraftNeu(k.id)) ? T.kraefteNeu : ""),
      play,
      rund("mm-kapsel mm-coop", "zusammen", T.zusammenKurz, () => this.act.coop(), freunde.wartet ? T.freundeWarten : "", T.zusammenAria),
      rund("mm-kapsel mm-wissen", "wissen", T.wissen, () => this.act.wissen(), profile.wissenBereit ? T.wissenBereit : "", T.wissenAria),
    );
    this.el = h("div", { class: "main-menu" },
      this.dorf.el,
      this.baumEl, this.truheEl,
      h("h1", { class: "mm-logo" }, this.logoCv, h("span", { class: "sr-only", text: "Lianenwerk" })),
      this.ranka.el,
      h("div", { class: "mm-oben" },
        levelGruppe("mm-profile", () => this.act.profile()),
        this.geldTaste(),
        h("div", { class: "mm-seite" },
          klein("mm-einst", "einstellungen", T.einstellungen, () => this.openSettings()),
          klein("mm-profil", "profil", T.profil, () => this.act.profile()),
          klein("mm-info", "info", T.info, () => this.act.info()))),
      last ? this.fortsetzen(last) : null,
      nav,
      h("p", { class: "mm-foot", text: fill(T.fuss, { version: APP_VERSION }) }),
    );
    parent.append(this.el);
    this.logo = new Logo(this.logoCv);
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.el);
    this.layout();
    // Logo neu zeichnen, sobald die Schrift sicher geladen ist
    document.fonts.load("64px 'Lilita One'").then(() => this.layoutLogo(), () => {});
    if (!this.still) this.raf = requestAnimationFrame(this.tick);
    window.addEventListener("keydown", this.onKey);
    // Leichte Parallaxe: Maus oder Neigung des Geräts (abschaltbar)
    this.el.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") this.dorf.zeiger((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1); });
    window.addEventListener("deviceorientation", this.onNeigung);
    // Bewegung reduzieren oder Qualität geändert: Szene sofort neu aufsetzen
    let key = this.sceneKey();
    this.unsub = settings.subscribe(() => {
      const k = this.sceneKey();
      if (k === key) return;
      key = k;
      this.still = settings.value.grafik.bewegungReduzieren;
      const alt = this.dorf;
      this.dorf = this.baueDorf();
      alt.el.before(this.dorf.el);
      alt.dispose();
      this.layout();
      cancelAnimationFrame(this.raf);
      if (!this.still) this.raf = requestAnimationFrame(this.tick);
    });
    this.offFreunde = freunde.on(() => {
      const b = this.el.querySelector(".mm-coop")!, da = b.querySelector(".badge");
      if (!freunde.wartet) da?.remove(); else if (!da) b.firstElementChild!.append(badge());
      b.setAttribute("aria-label", freunde.wartet ? `${T.zusammenAria} (${T.freundeWarten})` : T.zusammenAria);
    });
    setTimeout(() => { if (!this.neuigkeiten()) play.focus({ preventScroll: true }); }, 0);
  }

  /** Affengeld unter dem Level; Antippen führt zu den Helden. */
  private geldTaste(): HTMLButtonElement {
    const n = profile.value.affengeld, b = button("mm-geld", "", () => this.act.helden(), fill(T.geld, { n: fmtInt(n) }));
    b.append(geldChip(n));
    return b;
  }

  /** Abzeichen an der Truhe, solange heute ein Geschenk wartet. */
  private truheZeichen(): void {
    const da = profile.geschenkBereit();
    this.truheEl.classList.toggle("wartet", da);
    this.truheEl.replaceChildren(...(da ? [badge()] : []));
    this.truheEl.setAttribute("aria-label", da ? `${T.truhe} (${T.geschenkDa})` : T.truhe);
  }
  /** Nach dem Abholen: Level-Stern und Truhe auffrischen. */
  private nachGeschenk(): void {
    this.truheZeichen();
    this.el.querySelector(".mm-profile")?.replaceWith(levelGruppe("mm-profile", () => this.act.profile()));
  }

  /** „Fortsetzen“: Holzschild mit Kartenbild und „Runde 2/40“. Ältere Spielstände fragen kurz nach. */
  private fortsetzen(f: SaveFile): HTMLButtonElement {
    const tage = Math.floor((Date.now() - Date.parse(f.datum)) / 864e5);
    const los = () => this.act.resume(f), modus = partieModus(this.c, f.modus, f.art);
    const b = button("mm-resume", `<span class="mm-bild"><img alt=""></span><span class="mm-schild"><b class="mm-wort">${T.fortsetzen}</b><small class="mm-runde">${fill(f.frei ? T.freispiel : modus?.boss ? TEXTS.ui.karten.bossRunde : T.runde, { n: f.runde, von: modus?.runden ?? "?" })}</small></span>`, () => {
      if (!(tage > ALT_TAGE)) { los(); return; }
      this.el.append(fenster({ titel: T.altTitel, inhalt: [fill(T.altText, { tage, stand: saveLabel(this.c, f) })], tasten: [{ text: T.altWeiter, icon: "fortsetzen", art: "primary", on: los }, { text: T.altZurueck, icon: "zurueck" }], zu: () => b.focus() }).el);
    }, `${T.fortsetzen}: ${saveLabel(this.c, f)}`);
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
    const liste = h("ul", { class: "neu-liste" }, ...[[knopfBild("wissen"), n.p1], [icon("k_boost"), n.p2], [icon("stern"), n.p3]].map(([bild, t]) => h("li", {}, h("span", { html: bild }), h("span", { text: t }))));
    this.el.append(fenster({ titel: n.titel, inhalt: [liste], tasten: [{ text: n.los, icon: "spielen", art: "primary" }], cls: "neu-karte" }).el);
    return true;
  }

  private sceneKey(): string {
    const g = settings.value.grafik;
    return g.bewegungReduzieren + ":" + g.parallaxe;
  }

  private baueDorf(): Dorf {
    return new Dorf(this.still, settings.value.grafik.parallaxe);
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
    this.dorf.groesse(r.width, r.height);
    this.layoutLogo();
    // Tippflächen über Herzbaum und Truhe, Ranka steht als Knopf im Dorf
    for (const [el, o] of [[this.baumEl, this.dorf.orte.baum], [this.truheEl, this.dorf.orte.truhe], [this.ranka.el, this.dorf.orte.ranka]] as const) Object.assign(el.style, { left: Math.min(o.x, r.width - o.b) + "px", top: o.y + "px", width: o.b + "px", height: o.h + "px" });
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
    this.offFreunde();
    this.ro.disconnect();
    this.dorf.dispose();
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("deviceorientation", this.onNeigung);
    this.el.remove();
  }
}
