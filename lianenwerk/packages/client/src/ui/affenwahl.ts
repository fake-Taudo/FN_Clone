// Auswahl beim Aufstieg: Karten wie im Affenmenü, aus denen man einen neuen Affen nimmt. Antippen macht die Karte groß und zeigt,
// was der Affe kann; „Freischalten“ nimmt ihn, danach kommt er mit Konfetti ins Bild. Das Fenster bleibt, bis gewählt ist.
import type { Content } from "@sim/content";
import { towerPrice } from "@sim/balance";
import type { OffeneWahl } from "@sim/progression";
import { TEXTS, fill } from "@sim/texts";
import { PATHS, type TowerDef } from "@sim/types";
import { audio } from "../audio";
import { scheibe } from "../kunst/baumbild";
import { enthuellband } from "../kunst/belohnungsbilder";
import { bildAdresse, mitBildern } from "../kunst/stil";
import { profile } from "../store/app";
import { affenKarte } from "./affenkarte";
import { button, fmtInt, h } from "./dom";
import { gruppenBild, gruppenKlasse, gruppenKlasseVon, gruppenWort } from "./gruppen";
import { haptik } from "./haptik";
import { icon } from "./icons";
import { img } from "./kartenteile";
import { fenster, fokusfalle } from "./komponenten";
import { konfetti } from "./levelUp";
import { DMG_NAME } from "./names";
import { turmFigur } from "./sprites";

const T = TEXTS.ui.wahl;
/** So lange zählt nach dem Öffnen noch kein Tipp: Ein doppelter Tipp auf die Level-Bühne soll nichts auswählen. */
const SPERRE = 300;
/** Merkt sich, dass die Umstellung auf die freie Wahl schon erklärt ist. */
const ERKLAERT = "affenwahl";

/** Steht gerade eine Auswahl im Bild? */
let offen: HTMLElement | null = null;

class Buehne {
  readonly el = h("div", { class: "wahl-seite", attrs: { role: "dialog", "aria-modal": "true", tabindex: "-1" } });
  private zurueck: (() => void) | null = null;
  private seit = 0;
  private frei: () => void;
  /** Was darunter liegt (Partie, Menü), bekommt keine Tasten; nur Tab und Pfeile wandern weiter durch die Knöpfe. */
  private key = (e: KeyboardEvent) => {
    if (!this.el.isConnected) { window.removeEventListener("keydown", this.key, true); return; }
    if (this.el.querySelector(".modal") || e.key === "Tab" || e.key.startsWith("Arrow")) return;
    e.stopImmediatePropagation();
    if (e.key === "Escape") { e.preventDefault(); this.zurueck?.(); }
  };

  constructor(private c: Content, parent: HTMLElement, private ruhig: () => boolean) {
    offen = this.el;
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.el.addEventListener("click", (e) => { if (performance.now() - this.seit < SPERRE) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    window.addEventListener("keydown", this.key, true);
    parent.append(this.el);
    this.frei = fokusfalle(this.el);
  }

  schliessen(): void {
    window.removeEventListener("keydown", this.key, true);
    this.el.remove();
    this.frei();
    if (offen === this.el) offen = null;
  }

  private zeige(art: string, name: string, gruppe: string, zurueck: (() => void) | null, ...inhalt: (HTMLElement | null)[]): void {
    this.el.className = `wahl-seite ${art} ${gruppe}`;
    this.el.setAttribute("aria-label", name);
    this.el.replaceChildren(h("i", { class: "wa-strahlen", attrs: { "aria-hidden": "true" } }), ...inhalt.filter((x): x is HTMLElement => !!x));
    this.zurueck = zurueck;
    this.seit = performance.now();
  }
  private fokus(sel: string): void { this.el.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true }); }

  /** Nach der Umstellung alter Profile: einmal erklären, warum man neu wählt. */
  erklaere(n: number): Promise<void> {
    return new Promise((ok) => {
      this.zeige("wa-leer", T.umstellungTitel, "gr-primaer", null);
      this.el.append(fenster({ titel: T.umstellungTitel, cls: "wa-erklaerung", ohneX: true, inhalt: [T.umstellungText, fill(T.umstellungBleibt, { n })], tasten: [{ text: T.umstellungLos, icon: "haken", art: "primary", on: ok }] }).el);
    });
  }

  /** Zeigt eine Wahl und wartet auf die Entscheidung. */
  waehle(w: OffeneWahl): Promise<TowerDef[]> {
    const gr = gruppenKlasseVon(w.gruppe), titel = T.titel[gruppenWort(w.gruppe)], affen = w.affen.map((id) => this.c.tower.get(id)!);
    // Stehen so viele Wahlen an, wie noch Affen da sind, darf man sie auch auf einmal nehmen
    const offene = profile.offeneWahlen.filter((x) => x.gruppe === w.gruppe).length, alle = offene > 1 && offene === affen.length;
    return new Promise((ok) => {
      const nimm = (l: TowerDef[]) => { const da = l.filter((d) => profile.waehleTurm(d.id)); if (da.length) ok(da); };
      const karten = (vorher?: string) => {
        this.zeige("wa-auswahl", titel, gr, null,
          h("header", { class: "wa-kopf" }, h("img", { attrs: { src: gruppenBild(w.gruppe), alt: "", draggable: "false" } }),
            h("div", {}, h("h2", { text: titel }), h("p", { text: fill(affen.length === 1 ? T.letzte : T.stand, { level: w.level, nr: w.nr, von: w.von }) }))),
          h("div", { class: "wa-karten af-karten" + (vorher ? "" : " kommt"), attrs: { "data-n": String(affen.length) } }, ...affen.map((d, i) =>
            affenKarte(d, { i, fuss: icon("banane") + `<b>${fmtInt(this.preis(d))}</b>`, label: fill(T.ansehen, { name: d.name, rolle: d.rolle }), tun: (b) => info(d, b) }))),
          h("footer", { class: "wa-fuss" }, h("p", { text: T.tippen }), alle ? button("gruen-taste wa-alle", `<b>${fill(T.alle, { n: affen.length })}</b>`, () => nimm(affen)) : null));
        this.fokus(vorher ? `[data-turm="${vorher}"]` : ".af-karte");
      };
      const info = (d: TowerDef, von: HTMLElement) => {
        const r = von.getBoundingClientRect(), zurueck = () => karten(d.id);
        this.zeige("wa-info", d.name, gr, zurueck,
          h("div", { class: "wa-gross" }, h("span", { class: "af-bild" }, turmFigur(d))),
          this.blatt(d),
          h("footer", { class: "wa-fuss" }, button("big-btn wa-zurueck", icon("zurueck") + `<span>${T.andere}</span>`, zurueck), button("gruen-taste wa-nimm", `<b>${T.freischalten}</b>`, () => nimm([d]), fill(T.freischaltenAria, { name: d.name }))));
        // Die angetippte Karte wächst an ihren neuen Platz
        const gross = this.el.querySelector<HTMLElement>(".wa-gross")!, z = gross.getBoundingClientRect();
        if (!this.ruhig() && z.width) gross.animate([{ transformOrigin: "0 0", transform: `translate(${r.x - z.x}px, ${r.y - z.y}px) scale(${r.width / z.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 280, easing: "cubic-bezier(.2,.9,.25,1)" });
        this.fokus(".wa-nimm");
      };
      karten();
    });
  }

  private preis(d: TowerDef): number { return towerPrice(d, this.c.mode.get("mittel")!); }

  /** Was der Affe kann: Satz, Werte und die drei Richtungen, in die er sich entwickelt. */
  private blatt(d: TowerDef): HTMLElement {
    const wert = (bild: string, wort: string, text: string) => h("li", {}, h("span", { html: bild }), h("small", { text: wort }), h("b", { text }));
    const frei = profile.stufen(d.id), gekauft = PATHS.reduce((n, p) => n + Math.max(0, frei[p] - 1), 0);
    return h("section", { class: "wa-blatt" },
      h("h2", { text: d.name }), h("p", { class: "wa-rolle", text: d.rolle }), h("p", { text: d.beschreibung }),
      h("ul", { class: "wa-werte" }, wert(icon("banane"), T.kosten, fmtInt(this.preis(d))),
        d.angriff && d.angriff.schaden > 0 ? wert(icon(d.angriff.art), T.art, DMG_NAME[d.angriff.art]) : null,
        wert(icon(d.platzierung === "land" ? "land" : "wasser"), T.platz, T.platzWort[d.platzierung])),
      h("h3", { text: T.pfade }),
      h("ul", { class: "wa-pfade" }, ...PATHS.map((p) => {
        const u = d.pfade[p][4];
        return h("li", {}, h("img", { attrs: { src: bildAdresse(`kiesel:${u.icon}:frei:false:true`, () => scheibe(u.icon, "frei", false, true)), alt: "", draggable: "false" } }), h("b", { text: d.pfadNamen[p] }), h("small", { text: u.name }));
      })),
      gekauft ? h("p", { class: "wa-schon", html: icon("haken") + `<span>${fill(T.upgrades, { n: gekauft })}</span>` }) : null);
  }

  /** Der neue Affe springt groß ins Bild, Tippen geht weiter. */
  async enthuelle(affen: TowerDef[]): Promise<void> {
    const cv = h("canvas", { class: "lu-konfetti", attrs: { "aria-hidden": "true" } });
    const ruf = affen.length > 1 ? T.enthuelltAlle : T.enthuellt;
    let weiter = () => {};
    this.zeige("wa-neu", `${ruf} ${affen.map((d) => d.name).join(", ")}`, gruppenKlasse(affen[0]), () => weiter(), cv,
      h("div", { class: "et-band", html: img(bildAdresse("belohnung:band", enthuellband)) }, h("b", { text: ruf })),
      h("div", { class: "wa-figuren" + (affen.length > 1 ? " viele" : "") }, ...affen.map((d, i) => h("figure", { style: { "--i": String(i) } as Record<string, string> }, turmFigur(d), h("figcaption", { text: d.name })))),
      h("p", { class: "wa-bereit", text: T.bereit }),
      button("gruen-taste wa-weiter", `<b>${T.weiter}</b>`, () => weiter()));
    await mitBildern(this.el);
    this.fokus(".wa-weiter");
    audio.play("ui_freischaltung");
    haptik("level");
    if (!this.ruhig()) konfetti(cv);
    await new Promise<void>((ok) => { weiter = ok; });
  }
}

/** Alle ausstehenden Wahlen nacheinander, die älteste zuerst; `bis` begrenzt auf die Wahlen bis zu diesem Level. Liefert die neuen Affen. */
export async function waehleAffen(c: Content, parent: HTMLElement, ruhig: () => boolean, o: { bis?: number; erklaeren?: boolean } = {}): Promise<TowerDef[]> {
  const naechste = () => profile.offeneWahlen.find((w) => w.level <= (o.bis ?? Infinity));
  if (offen?.isConnected || !naechste()) return [];
  const b = new Buehne(c, parent, ruhig), neu: TowerDef[] = [];
  if (o.erklaeren && !profile.hintSeen(ERKLAERT) && profile.offeneWahlen.length > 1) await b.erklaere(profile.offeneWahlen.length);
  for (let w = naechste(); w; w = naechste()) {
    const da = await b.waehle(w);
    profile.markHint(ERKLAERT);
    neu.push(...da);
    await b.enthuelle(da);
  }
  b.schliessen();
  return neu;
}

/** Fertige Affen der Geschenkbox auspacken. */
export async function packeAus(c: Content, parent: HTMLElement, ruhig: () => boolean, ids: readonly string[] = profile.value.box.auspacken): Promise<void> {
  if (offen?.isConnected || !ids.length) return;
  const b = new Buehne(c, parent, ruhig);
  for (const id of [...ids]) { await b.enthuelle([c.tower.get(id)!]); profile.ausgepackt(id); }
  b.schliessen();
}
