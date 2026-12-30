// Homescreen: das Dorf als 2,5D-Szene (kunst/heim), darum herum die Bedienung nach der Vorlage: oben Bild, Level, Brief, Tafel und
// Affengeld, links und rechts je vier runde Knöpfe, unten sieben große mit „Spielen“ in der Mitte. Vieles im Dorf ist antippbar.
import type { Content } from "@sim/content";
import { fmtInt, button, h, neuStarten } from "../ui/dom";
import { zeigeTagesgeschenk } from "../ui/tagesgeschenk";
import { badge, balken, fenster } from "../ui/komponenten";
import { erfolgFenster } from "../ui/erfolge";
import { icon } from "../ui/icons";
import { Heim } from "../kunst/heim/szene";
import { HEIMKNOPF, banknoten, heldKnopfHeim, plus, podest, sternabzeichen, uhrband, umschlag, type HeimKnopf } from "../kunst/heim/knoepfe";
import { affenKopf } from "../kunst/affen";
import { bild, bildAdresse } from "../kunst/stil";
import { mapPreview } from "../render/preview";
import { profile, settings, store } from "../store/app";
import { freunde } from "../store/freundeApp";
import { listSaves, type SaveFile } from "../store/saves";
import { artName, partieModus, spielart, tagesId } from "@sim/spielarten";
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
  /** Koop: „Schnelles Spiel“. */
  schnell: () => void;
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
/** Ab diesem Weg (Pixel) ist ein Tippen auf das Dorf ein Ziehen: Die Szene schwenkt mit. */
const ZIEHEN = 8;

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
/** Runder Knopf als Bild. */
const knopfBild = (n: HeimKnopf) => `<span class="mm-frucht">${img(bildAdresse("heimknopf:" + n, HEIMKNOPF[n]))}</span>`;

/** Knöpfe schon beim Laden zeichnen (Vorspann): Anteil `i` von `n`. */
export function knoepfeVorab(i: number, n: number): void {
  const alle = Object.entries(HEIMKNOPF);
  for (const [k, svg] of alle.slice(Math.floor((alle.length * i) / n), Math.floor((alle.length * (i + 1)) / n))) bildAdresse("heimknopf:" + k, svg);
}

/** Breite des Kartenbilds auf der Tafel. */
const TAFELBILD = 320;
/** Kartenbild der Tafel schon beim Laden malen, sonst ruckelt das Dorf gleich nach dem Erscheinen. */
export function tafelVorab(c: Content): void {
  const map = c.map.get(listSaves(store)[0]?.karte ?? spielart(tagesId(Date.now()))!.karte!);
  if (map) mapPreview(map, TAFELBILD);
}

export class MainMenu {
  readonly el: HTMLElement;
  /** Erfüllt, sobald das Dorf fertig gezeichnet ist. */
  readonly bereit: Promise<unknown>;
  private heim: Heim;
  private ranka = new MenuRanka(() => this.heim.hops("ranka"));
  private truheEl: HTMLButtonElement;
  private orte: [Parameters<Heim["taste"]>[0], HTMLElement][];
  private tipps = new LineDeck(TEXTS.ranka.ladetipps, Math.random);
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
    const klein = (cls: string, k: HeimKnopf, wort: string, on: () => void, neu = "") => { const b = button("mm-klein " + cls, `${knopfBild(k)}<span class="sr-only">${wort}</span>`, on, neu ? `${wort} (${neu})` : wort); if (neu) b.append(badge()); return b; };
    const sockel = () => h("span", { class: "hm-sockel", html: img(bildAdresse("heim:podest", podest)) });
    const last = listSaves(store)[0], geschenk = profile.geschenkBereit();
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
    const laden = klein("mm-laden", "kasse", T.laden, () => this.laden(), geschenk ? T.geschenkDa : "");
    if (geschenk) { laden.querySelector(".badge")!.remove(); laden.append(h("span", { class: "hm-uhr", html: img(bildAdresse("heim:uhr", uhrband)) })); }
    const brief = button("hm-brief", img(bildAdresse("heim:umschlag", umschlag)), () => this.zeigeNeues(), T.neues);
    this.el = h("div", { class: "main-menu" },
      this.heim.el,
      h("header", { class: "hm-oben" },
        h("div", { class: "hm-ich" },
          button("hm-bild", img(bildAdresse("heimkopf:" + held, () => bild("-128 -134 256 256", affenKopf(held)))), () => this.act.profile(), T.profil),
          this.levelGruppe(), brief),
        last ? this.fortsetzen(last) : this.tagesaufgabe(),
        this.geldTaste()),
      h("div", { class: "mm-seite" },
        klein("mm-einst", "zahnrad", T.einstellungen, () => this.openSettings()),
        klein("mm-hilfe", "steuer", T.hilfe, () => this.hilfe()),
        laden,
        klein("mm-profil", "pokal", T.profil, () => this.act.profile())),
      h("div", { class: "mm-seite hm-rechts" },
        klein("mm-freunde", "freunde", T.freunde, () => this.act.freunde(), freunde.wartet ? T.freundeWarten : ""),
        klein("mm-tag", "lorbeer", T.tag, () => this.act.coop(), this.tagOffen ? T.tagOffen : ""),
        klein("mm-erfolge", "totem", T.erfolge, () => { this.el.append(erfolgFenster(() => this.fokus(".mm-erfolge"))); }),
        klein("mm-schnell", "schnell", T.schnellesSpiel, () => this.act.schnell())),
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
    setTimeout(() => { if (!this.neuigkeiten()) play.focus({ preventScroll: true }); }, 0);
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
  private geschenk(): void {
    zeigeTagesgeschenk(this.c, this.el, () => this.still, this.tipps.next(), () => {
      // Nach dem Abholen: Level-Stern, Truhe und Laden auffrischen
      this.zeichen();
      this.el.querySelector(".mm-profile")?.replaceWith(this.levelGruppe());
      this.el.querySelector(".mm-laden .hm-uhr")?.remove();
      this.el.querySelector(".mm-laden")!.setAttribute("aria-label", T.laden);
    });
  }

  // ---------- Obere Leiste ----------

  /** Sternabzeichen mit Level, XP-Balken mit echten Werten, darunter der Name. */
  private levelGruppe(): HTMLButtonElement {
    const p = profile.value, st = profile.xpStand, xp = fill(T.xp, { xp: fmtInt(st.xp), ziel: fmtInt(st.ziel) }), title = masterTitle(profile.pr, p.meister);
    const b = button("level-gruppe mm-profile", "", () => this.act.profile(), fill(T.profilAria, { name: p.name, level: p.level, xp }));
    b.append(h("span", { class: "stern", html: img(bildAdresse("heim:stern", sternabzeichen)) + `<b>${p.level}</b>` }), h("span", { class: "lg-rechts" }, balken(st.k, xp, st.meister ? "gold" : ""), h("b", { class: "lg-name", text: p.name + (title ? " · " + title : "") })));
    return b;
  }

  /** Holztafel mit Affengeld und Plus; öffnet den Laden. */
  private geldTaste(): HTMLButtonElement {
    const n = fmtInt(profile.value.affengeld);
    return button("mm-geld", `<span class="hm-schein">${img(bildAdresse("heim:banknoten", banknoten))}</span><b>${n}</b><span class="hm-plus">${img(bildAdresse("heim:plus", plus))}</span>`, () => this.laden(), fill(T.geld, { n }));
  }

  private tafel(cls: string, kopf: string, karte: string, unten: string, on: () => void, aria: string): HTMLButtonElement {
    const b = button("hm-tafel " + cls, `<b class="hm-kopf">${kopf}</b><span class="mm-bild"><img alt=""></span><span class="hm-zeilen"><b class="hm-name"></b><small class="mm-runde"></small></span><span class="hm-pfeil">${icon("spielen")}</span>`, on, aria);
    const map = this.c.map.get(karte);
    b.querySelector(".hm-name")!.textContent = map?.name ?? karte;
    b.querySelector(".mm-runde")!.textContent = unten;
    if (map) setTimeout(() => { if (b.isConnected) b.querySelector("img")!.src = mapPreview(map, TAFELBILD); }, 60);
    return b;
  }

  /** „Weiterspielen“: Karte, Modus und „Runde 2/40“. Ältere Spielstände fragen kurz nach. */
  private fortsetzen(f: SaveFile): HTMLButtonElement {
    const tage = Math.floor((Date.now() - Date.parse(f.datum)) / 864e5);
    const los = () => this.act.resume(f), modus = partieModus(this.c, f.modus, f.art);
    const runde = fill(f.frei ? T.freispiel : modus?.boss ? TEXTS.ui.karten.bossRunde : T.runde, { n: f.runde, von: modus?.runden ?? "?" });
    const b = this.tafel("mm-resume", T.kampagne, f.karte, fill(T.stand, { modus: artName(this.c, f.modus, f.art), runde }), () => {
      if (!(tage > ALT_TAGE)) { los(); return; }
      this.el.append(fenster({ titel: T.altTitel, inhalt: [fill(T.altText, { tage, stand: saveLabel(this.c, f) })], tasten: [{ text: T.altWeiter, icon: "fortsetzen", art: "primary", on: los }, { text: T.altZurueck, icon: "zurueck" }], zu: () => b.focus() }).el);
    }, `${T.fortsetzen}: ${saveLabel(this.c, f)}`);
    return b;
  }

  /** Ohne Spielstand zeigt die Tafel die Koop-Tagesaufgabe. */
  private tagesaufgabe(): HTMLButtonElement {
    const a = spielart(tagesId(Date.now()))!, karte = this.c.map.get(a.karte!)?.name ?? "";
    return this.tafel("hm-tag", T.tagKurz, a.karte!, a.motto!, () => this.act.coop(), fill(T.tagAria, { motto: a.motto!, karte }));
  }

  // ---------- Fenster ----------

  private fokus(sel: string): void { this.el.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true }); }
  /** Fenster mit großen Zeilen: Bild, Wort, kurze Erklärung. */
  private auswahl(o: { titel: string; von: string; oben?: HTMLElement; unten?: string; zeilen: [cls: string, bild: string, wort: string, text: string, on: () => void, neu?: boolean][] }): void {
    const f = fenster({ titel: o.titel, cls: "hm-fenster", zu: () => this.fokus(o.von), tasten: [{ text: T.zu, icon: "haken", art: "primary", on: () => this.fokus(o.von) }],
      inhalt: [...(o.oben ? [o.oben] : []), h("ul", { class: "hm-wahl" }, ...o.zeilen.map(([cls, b, wort, text, on, neu]) => {
        const z = button("hm-zeile " + cls, `<span class="hm-zbild">${b}</span><span><b>${wort}</b><small>${text}</small></span>${icon("pfeilrechts")}`, () => { f.schliessen(); on(); });
        if (neu) z.append(badge());
        return h("li", {}, z);
      })), ...(o.unten ? [h("p", { class: "hm-klein", text: o.unten })] : [])] });
    this.el.append(f.el);
  }
  private laden(): void {
    const da = profile.geschenkBereit(), helden = this.c.helden, meine = helden.filter((x) => profile.hatHeld(x.id)).length;
    this.auswahl({ titel: T.laden, von: ".mm-laden", unten: T.ladenWoher, oben: h("p", { class: "hm-stand", html: img(bildAdresse("heim:banknoten", banknoten)) + `<b>${fmtInt(profile.value.affengeld)}</b>` }), zeilen: [
      ["hm-z-geschenk", icon("truhe"), T.ladenGeschenk, da ? T.ladenGeschenkDa : T.ladenGeschenkWeg, () => { this.heim.truheAuf(); this.geschenk(); }, da],
      ["hm-z-kraefte", img(bildAdresse("heimknopf:kraefte", HEIMKNOPF.kraefte)), T.ladenKraefte, T.ladenKraefteText, () => this.act.kraefte(), KRAEFTE.some((k) => profile.kraftNeu(k.id))],
      ["hm-z-helden", img(bildAdresse("heimknopf:held:" + profile.value.held, () => heldKnopfHeim(profile.value.held))), T.ladenHelden, fill(T.ladenHeldenText, { da: meine, alle: helden.length }), () => this.act.helden(), profile.heldBezahlbar],
      ["hm-z-wissen", img(bildAdresse("heimknopf:wissen", HEIMKNOPF.wissen)), T.ladenWissen, fill(T.ladenWissenText, { n: profile.punkteFrei }), () => this.act.wissen(), profile.wissenBereit],
    ] });
  }
  private hilfe(): void {
    this.auswahl({ titel: T.hilfe, von: ".mm-hilfe", zeilen: [
      ["hm-z-tutorial", img(bildAdresse("heimknopf:steuer", HEIMKNOPF.steuer)), T.hilfeTutorial, T.hilfeTutorialText, () => this.act.tutorial()],
      ["hm-z-info", icon("info"), T.hilfeInfo, T.hilfeInfoText, () => this.act.info()],
    ] });
  }

  /** „Neu in dieser Version“: einmal nach einem Update von selbst, nie beim allerersten Start; danach über den Brief. */
  private neuigkeiten(): boolean {
    const n = TEXTS.ui.neuigkeiten, p = profile.value;
    if (p.gesehen.neuigkeiten === n.stand) return false;
    const neuling = !p.tutorialErledigt && !p.stats.partien;
    profile.markNeuigkeiten(n.stand, neuling);
    if (neuling || !this.el.isConnected) return false;
    this.zeigeNeues();
    return true;
  }
  private zeigeNeues(): void {
    const n = TEXTS.ui.neuigkeiten;
    const liste = h("ul", { class: "neu-liste" }, ...([["zusammen", n.p1], ["bosse", n.p2], ["schnell", n.p3]] as [HeimKnopf, string][]).map(([k, t]) => h("li", {}, h("span", { html: knopfBild(k) }), h("span", { text: t }))));
    this.el.append(fenster({ titel: n.titel, inhalt: [liste], tasten: [{ text: n.los, icon: "spielen", art: "primary", on: () => this.fokus(".mm-play") }], cls: "neu-karte", zu: () => this.fokus(".hm-brief") }).el);
  }

  private sceneKey(): string { const g = settings.value.grafik; return g.bewegungReduzieren + ":" + g.parallaxe; }
  private baueHeim(): Heim { return new Heim(this.still, settings.value.grafik.parallaxe); }

  private layout(): void {
    // Lange Kartennamen bekommen auf der Tafel zwei kleinere Zeilen, auf sehr kleinen Handys den Platz des Bildes
    const name = this.el.querySelector(".hm-name")!;
    const tafel = name.closest(".hm-tafel")!, zuBreit = () => name.scrollWidth > name.clientWidth + 1;
    name.classList.remove("zwei"); tafel.classList.remove("eng");
    if (zuBreit()) { name.classList.add("zwei"); if (zuBreit() || name.clientHeight > 2.7 * parseFloat(getComputedStyle(name).fontSize)) tafel.classList.add("eng"); }
    const { width: b, height: hoch } = this.el.getBoundingClientRect();
    if (!b) return;
    // Eine Einheit der Vorlage (2200 × 954); auf hohen Bildschirmen darf alles etwas größer sein
    const rand = getComputedStyle(this.el.querySelector(".mm-nav")!), breit = b - (parseFloat(rand.left) || 0) - (parseFloat(rand.right) || 0), steht = b < hoch * 1.12;
    this.el.classList.toggle("mm-hoch", steht);
    this.el.style.setProperty("--u", (steht ? Math.min(breit / 1180, hoch / 1500) : Math.min(breit / 1800, hoch / 930, 1.06)).toFixed(4) + "px");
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
