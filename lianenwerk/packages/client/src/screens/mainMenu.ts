// Homescreen: das Dorf als 2,5D-Szene (kunst/heim), darum herum die Bedienung nach der Vorlage: oben Bild, Level, Post und
// Affengeld, links drei runde Knöpfe, rechts die Freunde, unten sieben große mit „Spielen“ in der Mitte. Vieles im Dorf ist antippbar.
import type { Content } from "@sim/content";
import { fmtInt, button, h, neuStarten } from "../ui/dom";
import { zeigeBelohnung } from "../ui/belohnung";
import { badge, balken, fenster, levelLeiste } from "../ui/komponenten";
import { geldTafel, kopfBild } from "../ui/kartenteile";
import { erfolgFenster } from "../ui/erfolge";
import { icon } from "../ui/icons";
import { Heim } from "../kunst/heim/szene";
import { HEIMKNOPF, heldKnopfHeim, podest, umschlag, type HeimKnopf } from "../kunst/heim/knoepfe";
import { avatar } from "../kunst/profilbilder";
import { bildAdresse } from "../kunst/stil";
import { profile, settings } from "../store/app";
import { freunde } from "../store/freundeApp";
import { spielart, tagesId } from "@sim/spielarten";
import { masterTitle } from "@sim/progression";
import { KRAEFTE } from "@sim/kraefte";
import { settingsView, toggleFullscreen } from "./settingsView";
import { TEXTS, fill } from "@sim/texts";
import { LineDeck } from "../game/lineDeck";

export interface MainMenuActions {
  play: () => void;
  /** Affen und ihre Upgrades. */
  affen: () => void;
  /** Helden ansehen und auswählen. */
  helden: () => void;
  /** Kartenwahl für einen Boss-Kampf. */
  bosse: () => void;
  coop: () => void;
  freunde: () => void;
  /** Posteingang. */
  post: () => void;
  /** Affenwissen. */
  wissen: () => void;
  /** Geschenkbox mit den sechs besonderen Affen. */
  geschenk: () => void;
  /** Kräfte-Laden. */
  kraefte: () => void;
  profile: () => void;
  info: () => void;
  /** Tutorial neu starten (Einstellungen → Spiel). */
  tutorial: () => void;
}

const T = TEXTS.ui.hauptmenue;
/** Ab diesem Weg (Pixel) ist ein Tippen auf das Dorf ein Ziehen: Die Szene schwenkt mit. */
const ZIEHEN = 8;

/** Ranka hat in dieser Sitzung schon begrüßt (nur beim ersten Hauptmenü von selbst). */
let greeted = false;

/**
 * Ranka im Dorf (17.2): steht mit Tropenhelm und Karte am Brunnen, antippen → ein Spruch aus `menue`
 * (gemischt, nie zweimal hintereinander). Begrüßt einmal pro Sitzung von selbst.
 */
export class MenuRanka {
  readonly el: HTMLElement;
  private face: HTMLButtonElement;
  private bubble: HTMLElement;
  private deck: LineDeck;
  private hideT = 0;
  private greetT = 0;

  constructor(private hops: () => void, lines: readonly string[] = TEXTS.ranka.sprueche.menue, rand: () => number = Math.random) {
    this.deck = new LineDeck(lines, rand);
    this.bubble = h("p", { class: "mmr-bubble", attrs: { role: "status", "aria-live": "polite", hidden: "" } });
    this.face = button("mmr-face", "", () => this.say(), T.ranka);
    this.el = h("div", { class: "mm-ranka" }, this.face, this.bubble);
    if (!greeted) { greeted = true; this.greetT = window.setTimeout(() => this.say(), 1400); }
  }

  say(text = this.deck.next()): void {
    clearTimeout(this.greetT);
    this.bubble.textContent = text;
    this.bubble.hidden = false;
    neuStarten(this.bubble, "show");
    this.hops();
    clearTimeout(this.hideT);
    this.hideT = window.setTimeout(() => { this.bubble.hidden = true; }, Math.min(9000, 2600 + text.length * 55));
  }

  dispose(): void { clearTimeout(this.hideT); clearTimeout(this.greetT); }
}

const img = (src: string) => `<img src="${src}" alt="" draggable="false">`;
/** Knöpfe schon beim Laden zeichnen (Vorspann): Anteil `i` von `n`. */
export function knoepfeVorab(i: number, n: number): void {
  const alle = Object.entries(HEIMKNOPF);
  for (const [k, svg] of alle.slice(Math.floor((alle.length * i) / n), Math.floor((alle.length * (i + 1)) / n))) bildAdresse("heimknopf:" + k, svg);
}

export class MainMenu {
  readonly el: HTMLElement;
  /** Erfüllt, sobald das Dorf fertig gezeichnet ist. */
  readonly bereit: Promise<unknown>;
  private heim: Heim;
  private ranka = new MenuRanka(() => this.heim.hops("ranka"));
  private truheEl: HTMLButtonElement;
  private orte: [Parameters<Heim["taste"]>[0], HTMLElement][];
  private still: boolean;
  private overlay: HTMLElement | null = null;
  private ro: ResizeObserver;
  private unsub: () => void;
  private offFreunde: () => void;
  /** Laufendes Ziehen mit Finger oder Maus. */
  private zug: { id: number; x: number; zieht: boolean } | null = null;
  private onKey = (e: KeyboardEvent) => {
    if (e.key === "F11") { e.preventDefault(); void toggleFullscreen(); }
  };
  private onNeigung = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.beta === null) return;
    const quer = window.innerWidth > window.innerHeight;
    this.heim.zeiger((quer ? e.beta : e.gamma) / 24, ((quer ? Math.abs(e.gamma) : e.beta) - 40) / 30);
  };

  constructor(parent: HTMLElement, private c: Content, private act: MainMenuActions) {
    this.still = settings.value.grafik.bewegungReduzieren;
    this.heim = this.baueHeim();
    this.bereit = this.heim.bereit();
    const held = profile.value.held;
    // ---------- Dorf ----------
    const ort = (cls: string, wort: string, on: () => void, tab = true) => { const b = button("mm-ort " + cls, "", on, wort); if (!tab) b.tabIndex = -1; return b; };
    const nach = (was: "affen" | "boss" | "haus", on: () => void) => () => { this.heim.hops(was); setTimeout(on, this.still ? 0 : 160); };
    this.truheEl = ort("mm-truhe", T.truhe, () => { this.heim.truheAuf(); this.geschenk(); });
    // Diese Orte führen zu Seiten, die auch einen Knopf haben; für die Tastatur reicht der Knopf
    this.orte = [["muehle", ort("mm-muehle", T.muehle, () => this.heim.wirbel(), false)], ["haus", ort("mm-haus", T.haus, nach("haus", () => this.act.coop()), false)], ["brunnen", ort("mm-brunnen", T.brunnen, () => this.heim.spritzen(), false)],
      ["affen", ort("mm-huette", T.huette, nach("affen", () => this.act.coop()), false)], ["ranka", this.ranka.el], ["truhe", this.truheEl], ["boss", ort("mm-bossort", T.bossOrt, nach("boss", () => this.act.bosse()), false)]];
    this.haengeAn();

    // ---------- Bedienung ----------
    const rund = (cls: string, bildchen: string, wort: string, on: () => void, neu = "", aria = wort) => {
      const b = button(cls, `<span class="mm-frucht">${img(bildchen)}</span><span class="mm-wort">${wort}</span>`, on, neu ? `${aria} (${neu})` : aria);
      if (neu) b.firstElementChild!.append(badge());
      return b;
    };
    const gross = (cls: string, k: HeimKnopf, wort: string, on: () => void, neu = "", aria = wort) => rund(cls, bildAdresse("heimknopf:" + k, HEIMKNOPF[k]), wort, on, neu, aria);
    const klein = (cls: string, k: HeimKnopf, wort: string, on: () => void, neu = "") => { const b = button("mm-klein " + cls, `<span class="mm-frucht">${img(bildAdresse("heimknopf:" + k, HEIMKNOPF[k]))}</span><span class="sr-only">${wort}</span>`, on, neu ? `${wort} (${neu})` : wort); if (neu) b.append(badge()); return b; };
    const sockel = () => h("span", { class: "hm-sockel", html: img(bildAdresse("heim:podest", podest)) });
    const play = gross("mm-play", "spielen", T.spielen, () => this.act.play(), profile.freiNeu ? T.neuFrei : "");
    const bosse = gross("mm-kapsel mm-bosse", "bosse", T.bosse, () => this.act.bosse(), "", T.bosseAria), coop = gross("mm-kapsel mm-coop", "zusammen", T.zusammenKurz, () => this.act.coop(), freunde.wartet ? T.freundeWarten : "", T.zusammenAria);
    for (const b of [bosse, play, coop]) b.prepend(sockel());
    const nav = h("nav", { class: "mm-nav", attrs: { "aria-label": "Hauptmenü" } },
      gross("mm-kapsel mm-affen", "affen", T.affen, () => this.act.affen(), c.towers.some((t) => profile.isUnlocked(t.id) && profile.kannAufwerten(t)) ? T.neueStufe : ""),
      rund("mm-kapsel mm-helden", bildAdresse("heimknopf:held:" + held, () => heldKnopfHeim(held)), T.helden, () => this.act.helden(), profile.heldBezahlbar ? T.heldNeu : ""),
      bosse, play, coop,
      gross("mm-kapsel mm-kraefte", "kraefte", T.kraefte, () => this.act.kraefte(), KRAEFTE.some((k) => profile.kraftNeu(k.id)) ? T.kraefteNeu : ""),
      gross("mm-kapsel mm-wissen", "wissen", T.wissen, () => this.act.wissen(), profile.wissenBereit ? T.wissenBereit : "", T.wissenAria),
    );
    const brief = button("hm-brief", img(bildAdresse("heim:umschlag", umschlag)), () => this.act.post(), T.post), neu = profile.postNeu;
    if (neu) { brief.append(badge()); brief.setAttribute("aria-label", `${T.post} (${fill(T.postNeu, { n: neu })})`); }
    this.el = h("div", { class: "main-menu" },
      this.heim.el,
      h("header", { class: "hm-oben" },
        h("div", { class: "hm-ich" },
          button("hm-bild", img(avatar(profile.value.bild)), () => this.act.profile(), T.profil),
          this.levelGruppe(), brief),
        this.geld()),
      h("div", { class: "mm-seite" },
        klein("mm-einst", "zahnrad", T.einstellungen, () => this.openSettings()),
        klein("mm-hilfe", "steuer", T.hilfe, () => this.hilfe()),
        klein("mm-pokal", "pokal", T.erfolge, () => { this.el.append(erfolgFenster(() => this.fokus(".mm-pokal"))); })),
      h("div", { class: "mm-seite hm-rechts" },
        klein("mm-freunde", "freunde", T.freunde, () => this.act.freunde(), freunde.wartet ? T.freundeWarten : ""), this.box()),
      nav);
    this.zeichen();
    parent.append(this.el);
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.el);
    this.layout();
    window.addEventListener("keydown", this.onKey);
    // Tiefe: Maus oder Neigung des Geräts bewegen die Kamera, der Finger zieht das Dorf (abschaltbar)
    this.el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") this.heim.zeiger((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
      if (this.zug?.id !== e.pointerId) return;
      const weg = e.clientX - this.zug.x;
      if (Math.abs(weg) > ZIEHEN) this.zug.zieht = true;
      if (this.zug.zieht) this.heim.ziehen(weg);
    });
    this.el.addEventListener("pointerdown", (e) => { if ((e.target as HTMLElement).closest(".heim")) this.zug = { id: e.pointerId, x: e.clientX, zieht: false }; });
    for (const art of ["pointerup", "pointercancel", "pointerleave"] as const) this.el.addEventListener(art, (e) => { if (this.zug?.id !== e.pointerId) return; const { zieht } = this.zug; this.heim.ziehen(0); setTimeout(() => { this.zug = null; }, 0); if (!zieht) this.zug = null; });
    // Nach dem Ziehen zählt das Loslassen nicht als Tippen
    this.el.addEventListener("click", (e) => { if (this.zug?.zieht) { e.stopPropagation(); e.preventDefault(); } }, true);
    window.addEventListener("deviceorientation", this.onNeigung);
    // Bewegung reduzieren oder Tiefe geändert: Szene sofort neu aufsetzen
    let key = this.sceneKey();
    this.unsub = settings.subscribe(() => {
      const k = this.sceneKey();
      if (k === key) return;
      key = k;
      this.still = settings.value.grafik.bewegungReduzieren;
      const alt = this.heim;
      this.heim = this.baueHeim();
      this.haengeAn(); this.zeichen();
      alt.el.before(this.heim.el);
      alt.dispose();
      this.layout();
    });
    this.offFreunde = freunde.on(() => {
      for (const [sel, wort] of [[".mm-coop", T.zusammenAria], [".mm-freunde", T.freunde]] as const) {
        const b = this.el.querySelector(sel)!, da = b.querySelector(".badge");
        if (!freunde.wartet) da?.remove(); else if (!da) (sel === ".mm-coop" ? b.querySelector(".mm-frucht")! : b).append(badge());
        b.setAttribute("aria-label", freunde.wartet ? `${wort} (${T.freundeWarten})` : wort);
      }
      this.zeichen();
    });
    setTimeout(() => play.focus({ preventScroll: true }), 0);
  }

  /** Geschenkbox: bis Level 30 mit Schloss, danach mit dem Balken des ausgewählten Affen. Sind alle sechs da, verschwindet sie. */
  private box(): HTMLElement | null {
    if (profile.boxAffen.every((id) => profile.isUnlocked(id)) && !profile.boxWartet) return null;
    const B = TEXTS.ui.box, ab = profile.pr.tuerme.box.abLevel, auf = profile.boxOffen, id = profile.value.box.wahl, st = id ? profile.boxStand(id) : null, def = id ? this.c.tower.get(id) : null;
    const wort = !auf ? fill(B.knopfZu, { n: ab }) : def && st ? fill(B.knopf, { name: def.name, n: fmtInt(st.n), ziel: fmtInt(st.ziel) }) : B.knopfWahl;
    const b = button("mm-klein mm-box" + (auf ? "" : " zu"), `<span class="mm-frucht">${img(bildAdresse("heimknopf:geschenk", HEIMKNOPF.geschenk))}</span>`, () => this.act.geschenk(), wort);
    if (!auf) b.append(h("span", { class: "mm-box-zu", html: icon("schloss") + `<b class="mm-wort">${fill(B.levelWort, { n: ab })}</b>` }));
    else if (def && st) b.append(h("span", { class: "mm-box-stand" }, h("img", { attrs: { src: kopfBild(id), alt: "", draggable: "false" } }), balken(st.k, "", "schmal")));
    else b.append(h("b", { class: "mm-wort mm-box-wort", text: B.waehlWort }));
    if (profile.boxWartet) b.append(badge());
    return b;
  }

  // ---------- Dorf ----------

  private haengeAn(): void { for (const [o, el] of this.orte) this.heim.taste(o, el); }
  /** Heutige Koop-Tagesaufgabe noch nicht geschafft? */
  private get tagOffen(): boolean { return profile.tagOffen(spielart(tagesId(Date.now()))!.tag!); }
  /** Gelbe Ausrufezeichen im Dorf und Abzeichen an der Truhe, solange dort etwas wartet. */
  private zeichen(): void {
    this.heim.zeichen("haus", this.tagOffen);
    this.heim.zeichen("affen", !!freunde.wartet);
    const da = profile.geschenkBereit();
    this.heim.schatz(da);
    this.truheEl.classList.toggle("wartet", da);
    this.truheEl.replaceChildren(...(da ? [badge()] : []));
    this.truheEl.setAttribute("aria-label", da ? `${T.truhe} (${T.geschenkDa})` : T.truhe);
  }
  /** Fenster „Tägliche Belohnung“; dahinter steht das Dorf unscharf und ohne Knöpfe. */
  private geschenk(): void {
    if (this.el.classList.contains("belohnt")) return;
    this.el.classList.add("belohnt");
    zeigeBelohnung(this.c, this.el, () => this.still, () => {
      // Nach dem Abholen: Level, Affengeld und Truhe auffrischen
      this.zeichen();
      this.el.querySelector(".mm-profile")?.replaceWith(this.levelGruppe());
      this.el.querySelector(".mm-geld")?.replaceWith(this.geld());
      const box = this.box();
      if (box) this.el.querySelector(".mm-box")?.replaceWith(box);
    }, () => { this.el.classList.remove("belohnt"); this.truheEl.focus({ preventScroll: true }); });
  }

  // ---------- Obere Leiste ----------

  /** Gelber Stern mit Level, Holzleiste mit den XP, darunter der Name. */
  private levelGruppe(): HTMLButtonElement {
    const p = profile.value, st = profile.xpStand, xp = fill(T.xp, { xp: fmtInt(st.xp), ziel: fmtInt(st.ziel) }), title = masterTitle(profile.pr, p.meister);
    const b = button("level-gruppe mm-profile", "", () => this.act.profile(), fill(T.profilAria, { name: p.name, level: p.level, xp }));
    b.append(levelLeiste(p.level, st.k, xp, p.name + (title ? " · " + title : ""), st.meister));
    return b;
  }
  private geld(): HTMLElement { return geldTafel(profile.value.affengeld); }

  // ---------- Fenster ----------

  private fokus(sel: string): void { this.el.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true }); }
  /** Fenster mit großen Zeilen: Bild, Wort, kurze Erklärung. */
  private auswahl(o: { titel: string; von: string; zeilen: [cls: string, bild: string, wort: string, text: string, on: () => void][] }): void {
    const f = fenster({ titel: o.titel, cls: "hm-fenster", zu: () => this.fokus(o.von), tasten: [{ text: T.zu, icon: "haken", art: "primary", on: () => this.fokus(o.von) }],
      inhalt: [h("ul", { class: "hm-wahl" }, ...o.zeilen.map(([cls, b, wort, text, on]) => {
        const z = button("hm-zeile " + cls, `<span class="hm-zbild">${b}</span><span><b>${wort}</b><small>${text}</small></span>${icon("pfeilrechts")}`, () => { f.schliessen(); on(); });
        return h("li", {}, z);
      }))] });
    this.el.append(f.el);
  }
  private hilfe(): void {
    this.auswahl({ titel: T.hilfe, von: ".mm-hilfe", zeilen: [
      ["hm-z-tutorial", img(bildAdresse("heimknopf:steuer", HEIMKNOPF.steuer)), T.hilfeTutorial, T.hilfeTutorialText, () => this.act.tutorial()],
      ["hm-z-info", icon("info"), T.hilfeInfo, T.hilfeInfoText, () => this.act.info()],
    ] });
  }

  private sceneKey(): string { const g = settings.value.grafik; return g.bewegungReduzieren + ":" + g.parallaxe; }
  private baueHeim(): Heim { return new Heim(this.still, settings.value.grafik.parallaxe); }

  private layout(): void {
    const { width: b, height: hoch } = this.el.getBoundingClientRect();
    if (!b) return;
    // Eine Einheit der Vorlage (2200 × 954); auf hohen Bildschirmen darf alles etwas größer sein
    const rand = getComputedStyle(this.el.querySelector(".mm-nav")!), breit = b - (parseFloat(rand.left) || 0) - (parseFloat(rand.right) || 0), steht = b < hoch * 1.12;
    this.el.classList.toggle("mm-hoch", steht);
    this.el.style.setProperty("--u", (steht ? Math.min(breit / 1080, hoch / 1500) : Math.min(breit / 1800, hoch / 930, 1.06)).toFixed(4) + "px");
    this.heim.groesse(b, hoch);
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
    this.ranka.dispose();
    this.unsub();
    this.offFreunde();
    this.ro.disconnect();
    this.heim.dispose();
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("deviceorientation", this.onNeigung);
    this.el.remove();
  }
}
