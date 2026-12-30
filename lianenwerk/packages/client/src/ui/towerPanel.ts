// Turm-Panel (Teil 4, 7.6): Seitenpanel gegenüber dem Turm (Querformat) oder Sheet über dem Dock (Hochformat).
// Holztafel: Name, blaue Bildkarte mit Zielmodus, drei Zeilen mit Stufen, letztem Kauf und Kaufschild, Fähigkeit, Verkaufen.
// Beschreibungen stehen als Blase daneben.
import type { UpgradeConfirm } from "../store/settings";
import type { Content } from "@sim/content";
import type { TowerView } from "@sim/snapshot";
import type { ModeDef, PathId, PfadFaehigkeit, TowerDef } from "@sim/types";
import { turmFaehigkeit } from "@sim/helden";
import { EINZAHLEN_AB, ertragProRunde, farmWerte } from "@sim/plantage";
import { farmRows, rundErtrag } from "./farmInfo";
import { TARGET_NAME, type TargetMode } from "@sim/entities";
import { TEXTS, fehler, fill, meldung, tooltip } from "@sim/texts";
import type { PlayerShape } from "@sim/net/protocol";
import { statDiff, upgradeBaseText } from "@sim/towerStats";
import { partieStand, werteVon } from "./stand";
import { Blase, balken, blasenText, levelStern, gedrueckthalten, pfeilwaehler, pips } from "./komponenten";
import { DMG_NAME, MOD_NAME } from "./names";
import { PATH_VAR } from "../tokens";
import { turmFigur } from "./sprites";
import { audio } from "../audio";
import { button, fmtInt, h, neuStarten } from "./dom";
import { gruppenKlasse } from "./gruppen";
import { icon } from "./icons";
import { shapeSvg } from "./coopBar";

export interface PanelActions {
  upgrade(id: number, path: PathId): void;
  /** true: Dieser Kauf fragt mit einem eigenen Fenster nach (Sonnentempel). */
  fragtSelbst?(id: number, path: PathId): boolean;
  sell(id: number): void;
  target(id: number, mode: TargetMode): void;
  /** nr 1: zweite Fähigkeit eines Helden. */
  ability(id: number, nr?: number): void;
  /** Held sofort eine Stufe weiter bringen. */
  heldStufe?(id: number): void;
  close(): void;
  toast(text: string): void;
  /** Affenwissen: Bananen in die eigene Bank einzahlen. */
  einzahlen?(id: number): void;
  /** Koop: „Mitspieler dürfen helfen“ umschalten (12.2). */
  share?(id: number, on: boolean): void;
  /** Koop: herrenlosen Turm übernehmen (nur Host, 3.2). */
  adopt?(id: number): void;
  /** Plantage: offenen Geldsack abholen (Teil 3, 4.4). */
  sack?(id: number): void;
}

/** Turm-XP: welche Stufen eines Turms dauerhaft frei sind und was die nächste kostet. */
export interface PanelXp {
  turmXp(id: string): number;
  /** XP, um einen Pfad bis zu dieser Stufe zu öffnen (0 = schon frei). */
  fehltXp(def: TowerDef, p: PathId, bis: number): number;
  schalteStufeFrei(def: TowerDef, p: PathId, bis: number): boolean;
}

/** Koop-Sicht für das Panel: wer bin ich, bin ich Host, wie sehen die Spieler aus. */
export interface PanelCoop {
  me: string;
  host: boolean;
  look(id: string): { name: string; farbe: string; form: PlayerShape } | undefined;
}

const T = TEXTS.ui.panel;
const PATHS: PathId[] = ["A", "B", "C"];
/** Kaufschild: Sechseck, dessen Spitze auf den letzten Kauf zeigt. */
const SCHILD = (() => { const d = "M8 58Q5 54 8 50L31 13Q34 8 40 8H131Q143 8 143 20V88Q143 100 131 100H40Q34 100 31 95Z"; return `<svg class="tp-form" viewBox="0 0 150 108" preserveAspectRatio="none" aria-hidden="true"><path class="tf-a" d="${d}"/><path class="tf-b" d="${d}"/><path class="tf-c" d="M19 42L35 17Q37 14 42 14H129Q137 14 137 22V42Q80 53 19 42Z"/></svg>`; })();
/** Unter dieser Breite wird das Panel enger gesetzt. */
const SCHMAL = 340;

/** Grund der 5/2/0-Regel für einen gesperrten Pfad: schon zwei andere Pfade begonnen, oder ein anderer über Stufe 2. */
export function sperrGrund(levels: Record<PathId, number>, p: PathId): string {
  const andere = PATHS.filter((q) => q !== p);
  return levels[p] === 0 && andere.every((q) => levels[q] > 0) ? T.sperreZwei : T.sperrePfad;
}

export class TowerPanel {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private view: TowerView | null = null;
  private def: TowerDef | null = null;
  private side: "left" | "right" | "sheet" = "right";
  private key = "";
  private armed: { what: string; until: number } | null = null;
  private blase = new Blase("tp-blase");
  private blasePfad: PathId | null = null;
  /** Breite des Panels in Pixeln (Layout); entscheidet über Segmente oder Pfeilwähler. */
  breite = 380;
  /** Zuletzt gekaufter Pfad: Der neue Punkt springt auf. */
  private gekauft: PathId | null = null;
  private abilBtns: { el: HTMLButtonElement; max: number }[] = [];
  private kerne = 0;
  /** Upgrade-Bestätigung (13.5): aus, ab Stufe 4 oder immer. Zweiter Druck (oder Doppelklick) kauft. */
  confirmMode: UpgradeConfirm = "ab4";
  lastPointer: string = "mouse";
  /** Koop-Rechte (12.2); im Solo null. */
  coop: PanelCoop | null = null;

  /** Plantage: Teile der Ernte-Zeile, die ohne Neuaufbau nachgeführt werden. */
  private farmEl: { ring: HTMLElement; text: HTMLElement; chips: Record<"geerntet" | "verdorben" | "bank", HTMLElement>; summe: HTMLElement; konto?: { text: HTMLElement; balken: HTMLElement; betrag: HTMLElement }; wartet: boolean | null; sek: number } | null = null;

  constructor(private c: Content, private act: PanelActions, private mode: ModeDef, private xp: PanelXp | null = null) {
    this.body = h("div", { class: "tp-body" });
    this.el = h("section", { class: "tpanel", attrs: { "aria-label": T.titel, "data-scroll": "" } }, this.body);
    this.el.addEventListener("pointerdown", (e) => { this.lastPointer = e.pointerType; e.stopPropagation(); });
    this.el.hidden = true;
  }

  get open(): boolean { return !this.el.hidden; }
  get towerId(): number | null { return this.view ? this.view.id : null; }

  /** Rechteck des Panels (für Kamera und Meldungen). */
  rect(): DOMRect { return this.el.getBoundingClientRect(); }

  show(v: TowerView, side: "left" | "right" | "sheet", kerne: number): void {
    const changedTower = !this.view || this.view.id !== v.id;
    this.view = v;
    this.def = this.c.tower.get(v.typ) || null;
    this.kerne = kerne;
    if (changedTower) { this.armed = null; this.gekauft = null; this.blaseZu(); this.body.scrollTop = 0; }
    this.setSide(side);
    if (this.el.hidden) { this.el.hidden = false; neuStarten(this.el, "rein"); }
    this.render();
  }

  /** Seite wechseln (auch beim Drehen des Geräts mit offenem Panel). */
  setSide(side: "left" | "right" | "sheet"): void {
    this.side = side;
    for (const k of ["left", "right", "sheet"]) this.el.classList.toggle(k, k === side);
    this.blaseZu();
    this.key = "";
    if (this.view && !this.el.hidden) this.render();
  }

  hide(): void { this.el.hidden = true; this.view = null; this.key = ""; this.armed = null; this.blaseZu(); }

  dispose(): void { this.blase.dispose(); }

  /** Kerne oder Turmwerte haben sich geändert → nur bei Bedarf neu aufbauen. */
  refresh(v: TowerView | undefined, kerne: number): void {
    if (!this.view) return;
    if (!v) { this.act.close(); return; }
    this.view = v;
    this.kerne = kerne;
    this.render();
  }

  /** Abklingkreis der Fähigkeiten (jedes Frame); `cd2` nur bei Helden. */
  tickAbility(cd: number, active: number, cd2 = 0): void {
    this.abilBtns.forEach(({ el, max }, nr) => {
      const rest = nr ? cd2 : cd, laeuft = !nr && active > 0;
      el.style.setProperty("--k", String(rest > 0 ? rest / max : 0));
      el.classList.toggle("ready", rest <= 0);
      el.classList.toggle("running", laeuft);
      const lab = el.querySelector(".ab-cd"), t = rest > 0 ? fill(T.sekunden, { n: Math.ceil(rest) }) : laeuft ? T.aktiv : T.bereit;
      if (lab && lab.textContent !== t) lab.textContent = t;
    });
  }

  /** Plantage: „Nächste Banane in 6 s“ mit Fortschrittsring (jedes Frame). `uhr` = Karten-Uhr, null außerhalb der Runde. */
  tickFarm(uhr: number | null): void {
    const F = this.farmEl, f = this.view?.farm;
    if (!F || !f) return;
    const T = TEXTS.ui.plantage;
    const rest = uhr === null ? f.intervall : Math.max(0, f.naechste - uhr);
    F.ring.style.setProperty("--k", uhr === null ? "0" : String(1 - Math.min(1, rest / f.intervall)));
    const sek = Math.max(1, Math.ceil(rest)), wartet = uhr === null;
    if (F.wartet === wartet && F.sek === sek) return;
    F.wartet = wartet; F.sek = sek;
    F.text.textContent = wartet ? T.wartet : fill(f.kiste ? T.naechsteKiste : T.naechste, { n: sek });
    F.ring.classList.toggle("wartet", wartet);
  }

  /** Laufende Zähler ohne Neuaufbau, damit Zeigen, Halten und Tippen auf Tasten nie abreißen. */
  private statEl: { k: "huellen" | "schaden" | "kerne"; el: HTMLElement; wert: string }[] = [];
  private zahlen(v: TowerView): void {
    for (const z of this.statEl) { const t = fmtInt(v.counters[z.k]); if (t !== z.wert) { z.wert = t; z.el.textContent = t; } }
  }

  /** Zahlen der Plantage ohne Neuaufbau nachführen, damit ein Tippen auf einen Knopf nie ins Leere geht. */
  private farmNumbers(v: TowerView): void {
    const F = this.farmEl, f = v.farm;
    if (!F || !f) return;
    for (const k of ["geerntet", "verdorben", "bank"] as const) { const t = fmtInt(f[k]); if (F.chips[k].textContent !== t) F.chips[k].textContent = t; }
    const sum = fmtInt(v.counters.kerne);
    if (F.summe.textContent !== sum) F.summe.textContent = sum;
    const K = F.konto;
    if (K) {
      const t = fill(TEXTS.ui.plantage.kontoWert, { n: fmtInt(f.sack), max: fmtInt(f.grenze) });
      if (K.text.textContent !== t) { K.text.textContent = t; K.balken.style.transform = `scaleX(${Math.min(1, f.sack / f.grenze)})`; K.betrag.textContent = "+" + fmtInt(f.sack); }
    }
  }

  /** Zeile statt der Zielmodi: Fortschrittsring, Ertrag, Zähler und bei einer Bank das Konto mit Taste zum Abheben. */
  private farmBlock(v: TowerView, def: TowerDef): { el: HTMLElement; summe: HTMLElement } {
    const T = TEXTS.ui.plantage, B = this.c.bananen, f = v.farm!;
    const w = farmWerte(werteVon(def, v.levels, v.lage, this.mine(v)));
    const ertrag = rundErtrag(ertragProRunde(w, this.mode, B.rundenSekunden));
    const ring = h("span", { class: "tf-ring", html: icon("banane") });
    const text = h("b", { class: "tf-next" });
    const chip = (k: "geerntet" | "verdorben" | "bank", ic: string) => {
      const n = h("b");
      chips[k] = n;
      return h("span", { class: "tf-chip tf-" + k }, h("span", { html: icon(ic) }), h("span", { text: T[k] }), n);
    };
    const chips = {} as Record<"geerntet" | "verdorben" | "bank", HTMLElement>;
    const box = h("div", { class: "tp-farm" },
      h("div", { class: "tf-row" }, ring, text, h("span", { class: "tf-ertrag", html: icon("banane") + `<b>${fill(T.ertrag, { n: fmtInt(ertrag) })}</b>`, title: fill(T.ertragTitel, { sek: B.rundenSekunden }) })),
      h("div", { class: "tf-chips" }, chip("geerntet", "korb"), chip("verdorben", "faulbanane"), chip("bank", "sparschwein")),
    );
    const summe = h("b");
    this.farmEl = { ring, text, chips, summe, wartet: null, sek: -1 };
    if (f.grenze > 0) {
      const kt = h("b", { class: "tf-stand" }), balken = h("i"), betrag = h("b");
      box.append(h("div", { class: "tf-konto" }, h("span", { text: T.konto }), kt, h("span", { class: "tf-balken", attrs: { "aria-hidden": "true" } }, balken)));
      if (this.act.sack) {
        const taste = button("tf-sack", icon("sparschwein") + `<span>${T.sack}</span>`, () => this.act.sack!(v.id), T.sackTitel);
        taste.append(betrag);
        if (f.sack <= 0) taste.setAttribute("aria-disabled", "true");
        const hin = this.act.einzahlen && this.mine(v) && partieStand().regel("einzahlen") && v.levels.B >= EINZAHLEN_AB
          ? button("tf-sack ein" + (this.kerne < 1 || f.sack >= f.grenze ? " leer" : ""), icon("vor") + `<span>${TEXTS.ui.kraefte.einzahlen}</span>`, () => this.act.einzahlen!(v.id), TEXTS.ui.kraefte.einzahlenAria) : null;
        box.append(hin ? h("div", { class: "tf-tasten" }, hin, taste) : taste);
      }
      this.farmEl.konto = { text: kt, balken, betrag };
    }
    return { el: box, summe };
  }

  private render(): void {
    const v = this.view!, def = this.def;
    if (!def) return;
    const armedKey = this.armed && this.armed.until > performance.now() ? this.armed.what : "";
    const co = this.coop;
    const key = JSON.stringify([v.id, v.levels, v.target, v.targetModes, v.sell, v.next, v.abilityUnlocked, v.farm ? [v.farm.sack > 0, v.farm.grenze] : 0, this.kerne >= 0 ? PATHS.map((p) => v.next[p] && this.kerne >= v.next[p]!.price) : 0, armedKey, this.breite < SCHMAL, v.owner, v.shared, co ? [co.me, co.host] : 0, this.xp && !v.held ? [this.xp.turmXp(def.id), PATHS.map((p) => this.fehlt(p))] : 0, v.held ? [v.held, this.kerne >= (v.held.preis ?? 0)] : 0]);
    if (key === this.key) { this.farmNumbers(v); this.zahlen(v); return; }
    this.key = key;
    this.farmEl = null;
    this.statEl = [];
    const b = this.body, scroll = b.scrollTop;
    b.innerHTML = "";

    // Kopf: Name und Zähler; Bildkarte (Tippen zeigt die aktuellen Werte) mit Zielmodus; Schließen in der Ecke
    const zahl = (k: "huellen" | "schaden" | "kerne") => { const wert = fmtInt(v.counters[k]), el = h("b", { text: wert }); this.statEl.push({ k, el, wert }); return el; };
    const zaehler = h("div", { class: "tp-zaehler", title: v.farm ? TEXTS.ui.plantage.summe : T.schichtenTitel, html: icon(v.farm ? "banane" : "schichten") + `<span class="sr-only">${v.farm ? TEXTS.ui.plantage.summe : T.schichten}</span>` });
    // XP nur, solange dieser Turm noch etwas zu lernen hat
    const xpChip = v.held ? h("small", { class: "tp-titel", text: def.held!.titel }) : this.xp && PATHS.some((p) => this.xp!.fehltXp(def, p, 5) > 0) ? h("b", { class: "tp-xp", text: fill(T.xp, { n: fmtInt(this.xp.turmXp(def.id)) }), title: fill(T.xpTitel, { name: def.name }) }) : null;
    b.append(h("header", { class: "tp-head" }, h("h2", { text: def.name }), h("div", { class: "tp-kopfzeile" }, zaehler, xpChip)));
    this.el.classList.toggle("schmal", this.breite < SCHMAL);
    const mine = this.mine(v), tune = this.canTune(v);
    const bild = button("tp-bild", "", () => (this.blase.offen && this.blasePfad === null ? this.blaseZu() : this.zeigeWerte(bild)), T.werte);
    bild.append(turmFigur(def, v.levels), h("span", { class: "tp-bild-i", html: icon("info") }));
    const karte = h("div", { class: "tp-karte " + gruppenKlasse(def) }, bild);
    if (v.targetModes.some((m) => m !== "manuell")) karte.append(this.zielWahl(v, tune));
    b.append(karte, button("tp-close", icon("schliessen"), () => this.act.close(), T.schliessen));
    if (v.targetModes.includes("manuell")) b.append(this.zielTaste(v, tune));
    if (co) b.append(this.ownerLine(v, co));

    const ernte = v.farm ? this.farmBlock(v, def) : null;
    if (ernte) { b.append(ernte.el); zaehler.append(ernte.summe); } else zaehler.append(zahl("huellen"));

    // Drei Pfadzeilen: links fünf Kästchen, Mitte der letzte Kauf, rechts das Kaufschild
    const paths = h("div", { class: "tp-paths" + (v.held ? " tp-held" : "") });
    if (v.held) this.heldTeil(paths, v, def, v.held, mine);
    else for (const p of PATHS) paths.append(this.pfadZeile(v, def, p, tune, armedKey === "up" + p));
    b.append(paths);
    this.gekauft = null;

    // Fähigkeit
    this.abilBtns = [];
    if (v.held) def.held!.faehigkeiten.forEach((f, nr) => paths.append(this.faehigkeit(v, f, nr, v.held!.stufe >= f.ab && mine ? "" : fill(T.heldAb, { n: f.ab }))));
    else if (v.abilityUnlocked && mine) b.append(this.faehigkeit(v, turmFaehigkeit(def, v.levels) ?? def.faehigkeiten[0], 0));

    // Fuß: Verkaufswert und Verkaufen, Koop-Tasten
    const foot = h("div", { class: "tp-foot" });
    if (mine && this.mode.keinVerkauf) foot.append(h("span", { class: "tp-ohne", html: icon("schloss") + `<b>${TEXTS.ui.partie.keinVerkauf}</b>` }));
    else if (mine) {
      const maxTier = Math.max(v.levels.A, v.levels.B, v.levels.C), sellArmed = armedKey === "sell";
      foot.append(h("span", { class: "tp-wert", html: icon("banane") + `<b>${fmtInt(v.sell)}</b>` }), button("tp-sell" + (sellArmed ? " armed" : ""), `<span>${sellArmed ? T.sicher : T.verkaufen}</span>`, () => {
        if (maxTier >= 4 && !(this.armed?.what === "sell" && this.armed.until > performance.now())) { this.arm("sell"); return; }
        this.act.sell(v.id);
      }, `${tooltip("verkaufen")} (+${fmtInt(v.sell)})`));
    }
    if (co && mine && this.act.share) {
      const sh = button("tp-share" + (v.shared ? " on" : ""), `<i class="sw"></i><span>Mitspieler dürfen helfen</span>`, () => this.act.share!(v.id, !v.shared), "Mitspieler dürfen hier Upgrades mit eigenem Geld kaufen und den Zielmodus ändern");
      sh.setAttribute("role", "switch");
      sh.setAttribute("aria-checked", String(v.shared));
      foot.append(sh);
    }
    if (co && !v.owner) {
      if (co.host && this.act.adopt) foot.append(button("tp-adopt", icon("krone") + "<span>Übernehmen</span>", () => this.act.adopt!(v.id), "Herrenlosen Turm übernehmen"));
      else foot.append(h("p", { class: "tp-note", text: "Der Host kann diesen Turm übernehmen." }));
    }
    b.append(foot);
    b.scrollTop = scroll;
    if (ernte) this.farmNumbers(v);
    if (armedKey.startsWith("up")) this.zeigePfad(armedKey.slice(2) as PathId);
  }

  /** Taste einer Fähigkeit; mit `zu` steht dort, ab wann sie kommt, und Tippen erklärt sie. */
  private faehigkeit(v: TowerView, f: { name: string; text: string; icon?: string; abklingzeit: number }, nr: number, zu = ""): HTMLButtonElement {
    const el = button("tp-abil" + (zu ? " locked" : ""), `<i class="ab-ring"></i>${icon(f.icon || "faehigkeit")}<span><small>${T.faehigkeit}</small><b>${esc(f.name)}</b></span><em class="ab-cd">${zu || T.bereit}</em>`,
      () => { if (!zu) this.act.ability(v.id, nr); else if (this.blase.offen) this.blaseZu(); else this.zeigeBlase(el, blasenText(f.name, f.text, [], icon(f.icon || "faehigkeit"))); }, `${f.name}: ${f.text} (${zu || (nr ? "B" : "V")})`);
    if (!zu) this.abilBtns.push({ el, max: (nr ? f.abklingzeit : v.abilityMax) || 1 });
    return el;
  }

  /** Held: Stufenstern mit XP-Balken, darunter die nächste Stufe zum Sofortkauf. */
  private heldTeil(box: HTMLElement, v: TowerView, def: TowerDef, held: NonNullable<TowerView["held"]>, mine: boolean): void {
    const up = def.pfade.A[held.stufe - 1], voll = held.preis === null;
    const text = voll ? T.heldMax : fill(T.heldXp, { n: fmtInt(held.xp), max: fmtInt(held.ziel) });
    box.append(h("div", { class: "th-stand", title: fill(T.heldXpTitel, { name: def.name }) }, levelStern(held.stufe), h("div", {}, h("b", { text: fill(T.heldStufe, { n: held.stufe }) }), balken(voll ? 1 : held.xp / Math.max(1, held.ziel), text, voll ? "gold" : ""))));
    if (!up || voll) return;
    const arm = this.kerne < held.preis!;
    const taste = button("tp-up th-kauf" + (mine ? (arm ? " poor" : "") : " foreign"), `<span class="th-ic">${icon(up.icon)}</span><span class="th-wort"><small>${fill(T.heldStufe, { n: held.stufe + 1 })}</small><b class="tp-up-name">${esc(up.name)}</b></span><span class="tp-up-price">${icon("banane")}<b>${fmtInt(held.preis!)}</b></span>`,
      () => this.tryHeld(), `${fill(T.heldKauf, { name: def.name, n: held.stufe + 1 })} (Z)`);
    box.append(taste, h("p", { class: "th-text", text: up.text }));
  }

  /** Nächste Stufe des Helden sofort kaufen (Taste Z). */
  tryHeld(): void {
    const v = this.view, preis = v?.held?.preis;
    if (!v || preis === null || preis === undefined) return;
    if (!this.mine(v)) { this.act.toast(this.notYours(v)); return; }
    if (this.kerne < preis) { const el = this.body.querySelector<HTMLElement>(".th-kauf"); if (el) neuStarten(el, "schuettel"); }
    this.act.heldStufe?.(v.id);
  }

  /** Rote Taste für ein eigenes Ziel: Mörser, Pfeilschussschütze, Hubschrauber. */
  private zielTaste(v: TowerView, tune: boolean): HTMLElement {
    const el = button("tp-ziel" + (v.target === "manuell" ? " an" : ""), `<i class="zm-kreuz"></i><span>${T.zielFestlegen}</span>`, () => { if (tune) this.act.target(v.id, "manuell"); else this.act.toast(this.notYours(v)); }, T.zielFestlegenTitel);
    return el;
  }

  /** Zielmodi zum Durchschalten; das eigene Ziel hat seine eigene Taste. */
  private zielWahl(v: TowerView, tune: boolean): HTMLElement {
    const setze = (m: TargetMode) => { if (tune) this.act.target(v.id, m); else this.act.toast(this.notYours(v)); };
    const weiter = (d: 1 | -1) => { const l: TargetMode[] = v.targetModes.filter((m) => m !== "manuell"), i = l.indexOf(v.target); setze(i < 0 ? l[d > 0 ? 0 : l.length - 1] : l[(i + d + l.length) % l.length]); };
    const el = pfeilwaehler(`<b>${TARGET_NAME[v.target]}</b>`, weiter, T.ziel);
    el.classList.add("tp-targets", "eng");
    if (!tune) el.classList.add("ro");
    el.title = fill(tooltip("zielModus"), { name: TARGET_NAME[v.target], text: tooltip(`ziel_${v.target}` as keyof typeof TEXTS["tooltips"]) });
    return el;
  }

  private pfadZeile(v: TowerView, def: TowerDef, p: PathId, tune: boolean, armed: boolean): HTMLElement {
    const lv = v.levels[p], next = v.next[p], ups = def.pfade[p], up = ups[lv];
    const punkte = pips(p, lv, !next ? "keine" : next.ok ? "offen" : "gesperrt", (i) => ups[i - 1]?.name || "");
    if (this.gekauft === p && lv > 0) punkte.children[lv - 1]?.classList.add("neu");
    const preis = next ? `<span class="tp-up-price">${icon("banane")}<b>${next.price ? fmtInt(next.price) : TEXTS.ui.waehrung.gratis}</b></span>` : "";
    const name = (t: string) => `${SCHILD}<span class="tp-up-name">${t}</span>`;
    let taste: HTMLElement;
    if (!next) {
      taste = h("div", { class: "tp-up max", html: name(T.max) + icon("haken", "tp-up-ic") });
    } else if (!next.ok) {
      const grund = sperrGrund(v.levels, p);
      taste = button("tp-up locked", name(grund) + icon("schloss", "tp-up-ic"), () => { this.wackeln(p); this.zeigeSperre(p, grund); }, grund);
    } else if (!tune) {
      taste = button("tp-up foreign", name(esc(up.name)) + icon("schloss", "tp-up-ic") + preis, () => this.act.toast(this.notYours(v)), up.name);
    } else if (this.fehlt(p) > 0) {
      const n = this.fehlt(p), reif = this.xp!.turmXp(def.id) >= n;
      taste = button("tp-up lernen" + (reif ? " reif" : ""), `${name(esc(up.name))}${icon(up.icon, "tp-up-ic")}<span class="tp-up-price">${icon("schloss")}<b>${fill(T.xp, { n: fmtInt(n) })}</b></span>`, () => this.lerne(p), fill(T.xpFreischalten, { name: up.name, n: fmtInt(n) }));
      this.zeigeBeiZeigen(taste, p);
    } else {
      const poor = this.kerne < next.price, funke = this.neueFaehigkeit(p);
      taste = button("tp-up" + (poor ? " poor" : "") + (armed ? " armed" : "") + (lv + 1 === 5 ? " fuenf" : ""),
        `${name(armed ? T.kaufen : esc(up.name))}${icon(up.icon, "tp-up-ic")}${preis}${funke ? `<span class="tp-funke" title="${T.schaltetFrei}">${icon("funke")}</span>` : ""}`,
        () => this.tryUpgrade(p, lv + 1));
      taste.setAttribute("aria-label", `${up.name}: ${up.text} (${["Z", "X", "C"][PATHS.indexOf(p)]})${funke ? ". " + T.schaltetFrei : ""}`);
      this.zeigeBeiZeigen(taste, p);
    }
    const letzter = lv ? ups[lv - 1] : null;
    const mitte = letzter
      ? h("div", { class: "tp-hat", html: `<b>${esc(letzter.name)}</b>${icon(letzter.icon, "tp-hat-ic")}<small>${T.gekauft}</small>` })
      : h("div", { class: "tp-hat leer" }, h("span", { text: T.leer }));
    return h("div", { class: "tp-path" + (next && !next.ok ? " zu" : ""), attrs: { "data-p": p }, style: { "--pc": PATH_VAR[p] } as Record<string, string> },
      h("div", { class: "tp-stufen", title: def.pfadNamen[p] }, h("span", { class: "sr-only", text: def.pfadNamen[p] }), punkte), mitte, taste);
  }

  /** Fähigkeit, die mit der nächsten Stufe dieses Pfads dazukommt oder die bisherige ablöst. */
  private neueFaehigkeit(p: PathId): PfadFaehigkeit | null {
    const v = this.view!, def = this.def!, neu = turmFaehigkeit(def, { ...v.levels, [p]: v.levels[p] + 1 });
    return neu && neu !== turmFaehigkeit(def, v.levels) ? neu : null;
  }

  /** Beschreibung beim Zeigen, beim Fokus und beim Gedrückthalten. */
  private zeigeBeiZeigen(taste: HTMLElement, p: PathId): void {
    taste.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") this.zeigePfad(p); });
    taste.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !this.armed) this.blaseZu(); });
    taste.addEventListener("focus", () => { if (taste.matches(":focus-visible")) this.zeigePfad(p); });
    taste.addEventListener("blur", () => { if (!this.armed) this.blaseZu(); });
    gedrueckthalten(taste, () => this.zeigePfad(p), () => this.blaseZu());
  }

  /** Turm-XP, die für die nächste Stufe dieses Pfads noch auszugeben sind (0 = frei oder nichts mehr zu kaufen). */
  private fehlt(p: PathId): number {
    const v = this.view, def = this.def;
    return this.xp && v && def && v.next[p]?.ok ? this.xp.fehltXp(def, p, v.levels[p] + 1) : 0;
  }

  /** Stufe dauerhaft freischalten; reichen die XP nicht, erklärt die Blase, woher sie kommen. */
  private lerne(p: PathId): void {
    const v = this.view!, def = this.def!, stufe = v.levels[p] + 1, name = def.pfade[p][stufe - 1].name;
    if (!this.xp!.schalteStufeFrei(def, p, stufe)) { audio.play("ui_gesperrt"); this.wackeln(p); this.zeigePfad(p); return; }
    audio.play("ui_freischaltung");
    this.blaseZu();
    this.key = "";
    this.render();
    const el = this.tasteVon(p);
    if (el) neuStarten(el, "gelernt");
    this.act.toast(fill(T.xpFertig, { name }));
  }

  private tasteVon(p: PathId): HTMLElement | null { return this.body.querySelector(`.tp-path[data-p="${p}"] .tp-up`); }

  private wackeln(p: PathId): void {
    const el = this.tasteVon(p);
    if (el) { neuStarten(el, "schuettel"); }
  }

  /** Blase neben dem Panel (Querformat) bzw. über dem Sheet (Hochformat). */
  private zeigeBlase(anker: HTMLElement, inhalt: HTMLElement[]): void {
    const a = anker.getBoundingClientRect(), p = this.el.getBoundingClientRect();
    const r = this.side === "sheet" ? new DOMRect(a.left, p.top, a.width, p.height) : new DOMRect(p.left, a.top, p.width, a.height);
    this.blase.zeige(r, this.side === "sheet" ? "oben" : this.side === "left" ? "rechts" : "links", inhalt);
  }
  private blaseZu(): void { this.blase.zu(); this.blasePfad = null; }

  private zeigePfad(p: PathId): void {
    const v = this.view, def = this.def, taste = this.tasteVon(p);
    if (!v || !def || !taste) return;
    const lv = v.levels[p], up = def.pfade[p][lv];
    if (!up) return;
    const rows = statDiff(def, v.levels, { ...v.levels, [p]: lv + 1 });
    // Mit Werteliste ohne die Klammer im Text: Die Liste zeigt die Änderung für genau diesen Turm (alle Pfade eingerechnet).
    const inhalt = blasenText(up.name, rows.length ? upgradeBaseText(up.text) : up.text, rows, icon(up.icon));
    inhalt.unshift(h("small", { class: "bs-stufe", text: `${fill(T.stufe, { pfad: p, n: lv + 1 })} · ${def.pfadNamen[p]}` }));
    const neu = this.neueFaehigkeit(p);
    if (neu) inhalt.push(h("p", { class: "bs-funke", html: icon("funke") + `<span>${T.schaltetFrei}: <b>${esc(neu.name)}</b></span>` }));
    const n = this.fehlt(p);
    if (n > 0) { const da = this.xp!.turmXp(def.id); inhalt.push(h("p", { class: "bs-xp", html: icon("schloss") + `<span>${da >= n ? T.xpReicht : fill(T.xpFehlt, { n: fmtInt(n - da) })}</span>` })); }
    this.zeigeBlase(taste, inhalt);
    this.blasePfad = p;
  }

  private zeigeSperre(p: PathId, grund: string): void {
    audio.play("ui_gesperrt");
    const el = this.tasteVon(p);
    if (!el) return;
    this.zeigeBlase(el, blasenText(grund, T.sperreText, [], icon("schloss")));
    this.blasePfad = p;
    setTimeout(() => { if (this.blasePfad === p && !this.armed) this.blaseZu(); }, 2600);
  }

  private zeigeWerte(anker: HTMLElement): void {
    if (!this.view || !this.def) return;
    this.zeigeBlase(anker, infoBlock(this.def, this.view, this.mine(this.view)));
    this.blasePfad = null;
  }

  /** Eigener Turm (im Solo immer). */
  mine(v: TowerView): boolean { return !this.coop || v.owner === this.coop.me; }
  /** Upgrades und Zielmodus: Besitzer oder Helfer bei „Mitspieler dürfen helfen“ (12.2). */
  canTune(v: TowerView): boolean { return this.mine(v) || (!!v.owner && v.shared); }

  private notYours(v: TowerView): string {
    if (!v.owner) return "Dieser Turm ist herrenlos. Der Host kann ihn übernehmen.";
    const name = this.coop?.look(v.owner)?.name || "jemand anderem";
    return v.shared ? `Das darf nur ${name}.` : `Das ist der Turm von ${name}. Bitte darum, „Mitspieler dürfen helfen“ einzuschalten.`;
  }

  private ownerLine(v: TowerView, co: PanelCoop): HTMLElement {
    const look = v.owner ? co.look(v.owner) : undefined;
    const text = !v.owner ? "Herrenlos" : v.owner === co.me ? (v.shared ? "Dein Turm · Mitspieler helfen mit" : "Dein Turm") : `Gehört ${look?.name || "?"}` + (v.shared ? " · du darfst helfen" : "");
    const dot = h("span", { class: "tp-owner-ic", html: look ? shapeSvg(look.form, look.farbe) : icon("schloss") });
    return h("div", { class: "tp-owner" + (v.owner ? "" : " none") }, dot, h("span", { text }));
  }

  private arm(what: string): void {
    const ms = what === "sell" ? 2000 : 3000;
    this.armed = { what, until: performance.now() + ms };
    this.key = "";
    this.render();
    setTimeout(() => { if (this.armed && this.armed.what === what && this.armed.until <= performance.now() + 5) { this.armed = null; this.key = ""; this.blaseZu(); if (this.view) this.render(); } }, ms + 50);
  }

  tryUpgrade(p: PathId, stufe: number): void {
    const v = this.view;
    if (!v) return;
    if (v.held) { if (p === "A") this.tryHeld(); return; }
    if (!this.canTune(v)) { this.act.toast(this.notYours(v)); return; }
    const next = v.next[p];
    if (!next) return;
    if (!next.ok) { this.wackeln(p); this.zeigeSperre(p, sperrGrund(v.levels, p)); return; }
    if (this.fehlt(p) > 0) { this.lerne(p); return; }
    const needConfirm = this.confirmMode === "immer" || (this.confirmMode === "ab4" && stufe >= 4);
    const armedHere = this.armed && this.armed.until > performance.now() && this.armed.what === "up" + p;
    const fragt = this.act.fragtSelbst?.(v.id, p) ?? false;
    if (needConfirm && !armedHere && !fragt) { this.arm("up" + p); return; }
    this.armed = null;
    if (fragt) this.blaseZu();
    else if (this.kerne < next.price) this.wackeln(p);
    else { this.gekauft = p; this.blaseZu(); }
    this.act.upgrade(v.id, p);
  }

  /** Taste Entf: verkaufen (mit Bestätigung ab Stufe 4). */
  trySell(): void {
    const v = this.view;
    if (!v) return;
    if (!this.mine(v)) { this.act.toast(this.notYours(v)); return; }
    if (this.mode.keinVerkauf) { this.act.toast(fehler("keinVerkauf")); return; }
    const maxTier = Math.max(v.levels.A, v.levels.B, v.levels.C);
    const armedHere = this.armed && this.armed.until > performance.now() && this.armed.what === "sell";
    if (maxTier >= 4 && !armedHere) { this.arm("sell"); this.act.toast(meldung("verkaufBestaetigen")); return; }
    this.act.sell(v.id);
  }
}

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
}

const num = (x: number) => (Math.round(x * 100) / 100).toLocaleString("de-DE");

/** Aktuelle Werte mit allen gekauften Upgrades, dazu die Beschreibung. */
function infoBlock(def: TowerDef, v: TowerView, eigen: boolean): HTMLElement[] {
  const s = werteVon(def, v.levels, v.lage, eigen);
  const rows: [string, string, string][] = [];
  const kopf = (grid: HTMLElement) => [h("div", { class: "bs-name" }, h("b", { text: T.werte })), grid, h("p", { class: "bs-text", text: def.beschreibung })];
  if (v.farm) return kopf(infoGrid(farmRows(farmWerte(s), v.range)));
  if (s.schaden > 0) rows.push([s.art, DMG_NAME[s.art] || s.art, num(s.schaden) + (s.rate > 0 ? ` × ${num(s.rate)}/s` : "")]);
  if (v.support) rows.push(["reichweite", "Aura", num(v.aura)]);
  else rows.push(["reichweite", "Reichweite", num(v.range)]);
  if (s.durchschlag > 1) rows.push(["stich", "Durchschlag", num(s.durchschlag)]);
  if (s.projektile > 1) rows.push(["verstreut", "Geschosse", num(s.projektile)]);
  if (s.flaeche > 0) rows.push(["explosion", "Fläche", num(s.flaeche)]);
  if (s.sprunge > 0) rows.push(["energie", "Sprünge", num(s.sprunge)]);
  rows.push(["getarnt", MOD_NAME.camo, v.detects ? "sieht" : "sieht nicht"]);
  rows.push(["schaden", T.schadenTitel, fmtInt(v.counters.schaden)], ["banane", T.bananenTitel, fmtInt(v.counters.kerne)]);
  return kopf(infoGrid(rows));
}

function infoGrid(rows: [string, string, string][]): HTMLElement {
  return h("div", { class: "tp-info-grid" }, ...rows.map(([ic, l, val]) => h("span", { class: "tp-info-row" }, h("span", { html: icon(ic) }), h("span", { text: l }), h("b", { text: val }))));
}
