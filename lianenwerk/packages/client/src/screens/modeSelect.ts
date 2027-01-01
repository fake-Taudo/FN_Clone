// Modus-Wahl: zuerst die Schwierigkeit (drei große Knöpfe), dann die Seite mit den Spielarten dieser Schwierigkeit. Pfeile zeigen
// die Freischalt-Kette: Wer eine Spielart auf der Karte gewinnt, öffnet die nächste. Liegt ein Spielstand da, fragt das Fenster nach.
// Braucht eine Spielart Affen, von denen man noch keinen hat, sagt ihr Schloss, auf welchem Level man sich einen aussuchen darf.
// Der vierte Knopf führt zum Boss-Kampf: ein Boss, normal oder als Elite, fünf Stufen.
import type { Content } from "@sim/content";
import { matchXp } from "@sim/progression";
import { BOSS_RUNDEN, MAKELLOS, SPIELARTEN, affengeldFuer, artName, bossArtId, bossLohn, partieModus, spielart, xpFaktor, type SpielartDef } from "@sim/spielarten";
import { TEXTS, fill } from "@sim/texts";
import type { BossDef, MapDef, ModeDef } from "@sim/types";
import { profile, store } from "../store/app";
import { artVon, listSaves, readSave, type SaveFile } from "../store/saves";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { DorfHinten, ecktaste, geld, geldChip, img, kette, linksUnten, medailleArt, medailleSchwarz, medailleVon, modusBild, schloss, stand, xpBonus } from "../ui/kartenteile";
import { fenster } from "../ui/komponenten";
import { enemyIconUrl } from "../ui/sprites";

const DATE = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
const T = TEXTS.ui.karten;
/** Lage der Knöpfe (Mitte des Rings) und der Pfeile auf einer 2000 breiten Fläche; Pfeile mit Drehung, `zu`: Spielart, auf die er zeigt. */
const PLAN: Record<ModeDef["id"], { arten: [string, number, number][]; pfeile: [string, number, number, number][] }> = {
  leicht: { arten: [["leicht", 665, 455], ["primaer", 1000, 305], ["luftablassen", 1335, 305], ["sandkastenLeicht", 1000, 600]], pfeile: [["primaer", 830, 340, -28], ["sandkastenLeicht", 830, 572, 28], ["luftablassen", 1167, 305, 0]] },
  mittel: { arten: [["mittel", 665, 455], ["militaer", 1000, 305], ["aplatzolypse", 1335, 305], ["rueckwaerts", 1000, 600], ["sandkastenMittel", 1335, 600]], pfeile: [["militaer", 830, 340, -28], ["rueckwaerts", 830, 572, 28], ["aplatzolypse", 1167, 305, 0], ["sandkastenMittel", 1167, 600, 0]] },
  schwer: { arten: [["sandkastenSchwer", 333, 305], ["schwer", 665, 455], ["zauber", 1000, 305], ["doppelhp", 1335, 305], ["halb", 1668, 305], ["alternativ", 1000, 600], ["unplatzbar", 1335, 600], ["schimpansen", 1668, 600]],
    pfeile: [["sandkastenSchwer", 502, 340, 208], ["zauber", 830, 340, -28], ["alternativ", 830, 572, 28], ["doppelhp", 1167, 305, 0], ["halb", 1501, 305, 0], ["unplatzbar", 1167, 600, 0], ["schimpansen", 1501, 600, 0]] },
};

/** Aufgeschlagene Seite: eine Schwierigkeit oder der Boss-Kampf, null = die Auswahl davor. */
export type ModusSeite = ModeDef["id"] | "boss" | null;
export interface ModusWege { spiel: (modus: ModeDef["id"], save: SaveFile | null, art: SpielartDef) => void; zurueck: () => void; held: (seite: ModusSeite) => void; bossWeg?: boolean }
/** Zuletzt gewählt: Bosse als Elite. */
let elite = false;

export class ModeSelect {
  readonly el: HTMLElement;
  private map: MapDef;
  private stufe: ModusSeite = null;
  private hinten: DorfHinten;
  private inhalt = h("div", { class: "md-inhalt" });
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.el.querySelector(".modal")) { e.preventDefault(); this.zurueck(); } };

  constructor(parent: HTMLElement, private c: Content, mapId: string, private weg: ModusWege, stufe: ModusSeite = null) {
    this.map = c.map.get(mapId)!;
    this.el = h("div", { class: "karten-screen mode-screen" });
    this.hinten = new DorfHinten(this.el);
    this.el.append(this.hinten.el, ecktaste("zurueck", "oben-links", () => this.zurueck(), T.modusZurueck), this.inhalt, geldChip(profile.value.affengeld, "md-geld"), linksUnten(() => this.el, () => weg.held(this.stufe)));
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    this.zeige(stufe);
  }

  private get gewonnen(): readonly string[] { return profile.value.siegel[this.map.id] ?? []; }
  private zurueck(): void { if (this.stufe && !(this.weg.bossWeg && this.stufe === "boss")) this.zeige(null); else this.weg.zurueck(); }

  private zeige(stufe: ModusSeite): void {
    const vorher = this.stufe;
    this.stufe = stufe;
    this.inhalt.replaceChildren(...(stufe === "boss" ? this.bosse() : stufe ? this.arten(this.c.mode.get(stufe)!) : this.schwierigkeiten()));
    neuStarten(this.inhalt, "kommt");
    const ziel = stufe ? this.inhalt.querySelector<HTMLElement>(".mode-card") : this.inhalt.querySelector<HTMLElement>(`[data-stufe="${vorher ?? "leicht"}"]`);
    setTimeout(() => ziel?.focus({ preventScroll: true }), 0);
  }

  private tafel(titel: string, unter: string, bild = ""): HTMLElement {
    return h("header", { class: "md-tafel" }, bild ? h("img", { attrs: { src: bild, alt: "" } }) : null, h("h1", { text: titel }), unter ? h("p", { text: unter }) : null);
  }

  /** Erste Seite: Leicht, Mittel oder Schwer. */
  private schwierigkeiten(): HTMLElement[] {
    // Wo ein Spielstand wartet, trägt schon die Schwierigkeit sein Zeichen
    const wartet = new Set(listSaves(store).filter((s) => s.karte === this.map.id).map((s) => spielart(artVon(s))?.regeln?.boss ? "boss" : s.modus as string));
    const zeichen = (b: HTMLElement, id: string): void => { if (!wartet.has(id)) return; b.append(h("img", { class: "md-stand", attrs: { src: stand(), alt: "" } })); b.setAttribute("aria-label", `${b.textContent}, ${T.spielstand}`); };
    const reihe = h("div", { class: "md-stufen", attrs: { role: "list" } });
    for (const m of this.c.modes) {
      const alle = SPIELARTEN.filter((a) => a.stufe === m.id && a.medaille), n = alle.filter((a) => this.gewonnen.includes(a.id)).length;
      const b = button("md-stufe", `<span class="md-ring">${img(modusBild("leer"))}${img(medailleArt(m.id), "md-orden")}</span><b>${m.name}</b><small>${fill(T.medaillen, { n, max: alle.length })}</small>`,
        () => this.zeige(m.id));
      b.dataset.stufe = m.id;
      zeichen(b, m.id);
      reihe.append(b);
    }
    const max = this.c.bosses.length * 2 * BOSS_RUNDEN.length, da = this.c.bosses.reduce((a, b) => a + this.geschafft(b, false) + this.geschafft(b, true), 0);
    const boss = button("md-stufe md-boss", `<span class="md-ring">${img(modusBild("boss"))}</span><b>${T.boss}</b><small>${fill(T.bossStufen, { n: da, max })}</small>`, () => this.zeige("boss"));
    boss.dataset.stufe = "boss";
    zeichen(boss, "boss");
    reihe.append(boss);
    return [this.tafel(this.map.name, this.c.mapDifficulty.get(this.map.schwierigkeit)?.name ?? ""), h("h2", { class: "md-frage", text: T.modusTitel }), reihe];
  }

  /** Zweite Seite: die Spielarten einer Schwierigkeit mit ihrer Freischalt-Kette. */
  private arten(m: ModeDef): HTMLElement[] {
    const plan = PLAN[m.id], flaeche = h("div", { class: `mode-grid md-flaeche md-${m.id}`, attrs: { role: "list" } });
    for (const [zu, x, y, dreh] of plan.pfeile) flaeche.append(h("img", { class: "md-kette", attrs: { src: kette(this.offen(this.art(zu))), alt: "" }, style: { "--x": String(x), "--y": String(y), "--dreh": dreh + "deg" } }));
    for (const [id, x, y] of plan.arten) {
      const el = this.knopf(this.art(id), m);
      el.style.setProperty("--x", String(x));
      el.style.setProperty("--y", String(y));
      flaeche.append(el);
    }
    return [this.tafel(m.name, "", medailleArt(m.id)), h("p", { class: "md-text", text: T.stufeText[m.id] }), flaeche];
  }

  private geschafft(b: BossDef, el: boolean): number { return profile.value.bossStufen[bossArtId(b.id, el)] ?? 0; }

  /** Boss-Kampf: sieben Bosse, oben der Schalter für die Elite. Totenköpfe zeigen, wie viele Stufen schon geschafft sind. */
  private bosse(): HTMLElement[] {
    const wahl = h("div", { class: "md-elite", attrs: { role: "radiogroup", "aria-label": T.bossWahl } }, ...[false, true].map((el) => {
      const b = button(el === elite ? "an" : "", `<span>${el ? T.bossElite : T.bossNormal}</span>`, () => { if (elite !== el) { elite = el; this.zeige("boss"); this.inhalt.querySelector<HTMLElement>(".md-elite .an")?.focus({ preventScroll: true }); } });
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(el === elite));
      return b;
    }));
    const flaeche = h("div", { class: "mode-grid md-bosse" + (elite ? " elite" : ""), attrs: { role: "list" } });
    for (const d of this.c.bosses) {
      const a = spielart(bossArtId(d.id, elite))!, n = this.geschafft(d, elite), save = readSave(store, this.map.id, a.id);
      const b = button("mode-card md-bosskarte", `<span class="md-ring">${img(modusBild("leer"))}${img(enemyIconUrl(this.c, d.id, 220, elite ? ["fortified"] : []), "md-bossbild")}</span><b>${d.name}</b><span class="md-koepfe">${BOSS_RUNDEN.map((_, i) => `<i class="${i < n ? "da" : ""}">${icon("totenkopf")}</i>`).join("")}</span>`,
        () => (save ? this.fragen(a, this.c.mode.get(a.stufe)!, save, b) : this.bossFrage(d, a, b)), `${a.name}, ${fill(T.bossStufen, { n, max: BOSS_RUNDEN.length })}${save ? `, Spielstand in Runde ${save.runde}` : ""}`);
      b.dataset.art = a.id;
      if (save) b.append(h("img", { class: "md-stand", attrs: { src: stand(), alt: "" } }));
      flaeche.append(b);
    }
    return [this.tafel(T.boss, ""), wahl, h("p", { class: "md-text", text: T.bossText }), flaeche];
  }

  /** Vor dem Kampf: was der Boss kann, in welchen Runden er kommt und was jede Stufe einbringt. */
  private bossFrage(d: BossDef, a: SpielartDef, von: HTMLElement): void {
    const n = this.geschafft(d, elite);
    this.el.append(fenster({
      titel: a.name, cls: "mode-ask mode-regel md-bossfrage", zu: () => von.focus(),
      inhalt: [
        h("div", { class: "md-bosskopf" }, h("img", { attrs: { src: enemyIconUrl(this.c, d.id, 220, elite ? ["fortified"] : []), alt: "" } }), h("div", {}, h("div", { class: "md-zeile" }, h("b", { text: d.titel }), ...xpBonus(a.id)), h("p", { text: d.text }))),
        h("ol", { class: "md-bossstufen" }, ...BOSS_RUNDEN.map((r, i) => h("li", { class: i < n ? "da" : "" }, h("small", { text: fill(T.bossRunde, { n: r }) }), h("span", { html: icon("totenkopf") }), h("span", { class: "md-bossgeld", html: img(geld(false)) + `<b>${fmtInt(bossLohn(elite, i + 1))}</b>` })))),
        h("p", { text: a.text }),
      ],
      tasten: [{ text: T.start, icon: "spielen", art: "primary", on: () => this.weg.spiel(a.stufe, null, a) }],
    }).el);
  }

  private art(id: string): SpielartDef { return SPIELARTEN.find((a) => a.id === id)!; }
  private offen(a: SpielartDef): boolean { return profile.artOffen(this.map.id, a); }

  private knopf(a: SpielartDef, m: ModeDef): HTMLElement {
    const frei = this.offen(a), save = frei ? readSave(store, this.map.id, a.id) : null, fehlt = frei && !save ? profile.fehltFuer(this.c.towers, partieModus(this.c, a.stufe, a.id)!) : null, offen = frei && !fehlt, hat = this.gewonnen.includes(a.id);
    const xp = matchXp(profile.pr, { runden: a.runden[1] - a.runden[0] + 1, sieg: true, modus: m.id, kartenSchwierigkeit: this.map.schwierigkeit, spieler: 1, artFaktor: xpFaktor(a.id) }).gesamt, lohn = affengeldFuer(a, this.map.schwierigkeit, hat);
    const label = `${a.name}, ${offen ? (hat ? T.gewonnen : T.leer) : fehlt ? fill(T.gruppeZu, { n: fehlt.level, gruppe: fehlt.gruppe }) : fill(T.artZu, { art: this.art(a.braucht!).name })}${save ? `, Spielstand in Runde ${save.runde}` : ""}`;
    const b = button(`mode-card mode-${a.id}${offen ? "" : " locked"}`, `<span class="md-ring">${img(modusBild(a.bild))}</span><b>${a.name}</b>`, () => (offen ? this.fragen(a, m, save, b) : this.gesperrt(b)), label);
    b.dataset.art = a.id;
    if (!offen) b.append(h("img", { class: "md-schloss", attrs: { src: schloss(), alt: "" } }));
    else if (hat) b.append(h("img", { class: "md-orden", attrs: { src: a.id === MAKELLOS && profile.value.makellos.includes(this.map.id) ? medailleSchwarz() : medailleVon(a), alt: "" } }));
    if (save) b.append(h("img", { class: "md-stand", attrs: { src: stand(), alt: "" } }));
    if (offen && a.medaille) b.append(h("span", { class: "md-lohn" }, h("small", { text: T.belohnungen }), h("span", { html: icon("stern") + `<i>${fmtInt(xp)}</i>` + img(geld(!hat), hat ? "" : "viel") + `<i>${fmtInt(lohn)}</i>` })));
    return b;
  }

  private gesperrt(b: HTMLElement): void { neuStarten(b, "schuettel"); this.sag(b.getAttribute("aria-label")!.split(", ").slice(1).join(", ")); }

  private noteT = 0;
  private sag(text: string): void {
    let n = this.el.querySelector<HTMLElement>(".ms-note");
    if (!n) this.el.append((n = h("div", { class: "ms-note", attrs: { role: "status", "aria-live": "polite" } })));
    n.textContent = text;
    n.classList.add("show");
    clearTimeout(this.noteT);
    this.noteT = window.setTimeout(() => n!.classList.remove("show"), 3600);
  }

  /** Spielstand vorhanden: fortsetzen oder neu. Besondere Spielart: erst die Regel zeigen. Sonst geht es sofort los. */
  private fragen(a: SpielartDef, m: ModeDef, save: SaveFile | null, von: HTMLElement): void {
    if (save) {
      this.el.append(fenster({
        titel: T.weiterTitel, cls: "mode-ask", zu: () => von.focus(),
        inhalt: [fill(save.frei ? T.weiterFrei : T.weiterText, { modus: artName(this.c, m.id, a.id), karte: this.map.name, n: save.runde, leben: save.leben, datum: DATE.format(new Date(save.datum)) })],
        tasten: [
          { text: fill(T.weiter, { n: save.runde }), icon: "fortsetzen", art: "primary", on: () => this.weg.spiel(m.id, save, a) },
          { text: T.neuBeginnen, icon: "neustart", hinweis: T.ueberschreibt, on: () => this.weg.spiel(m.id, null, a) },
        ],
      }).el);
    } else if (a.id === a.stufe) this.weg.spiel(m.id, null, a);
    else this.el.append(fenster({
      titel: a.name, cls: "mode-ask mode-regel", zu: () => von.focus(),
      inhalt: [h("img", { class: "md-regelbild", attrs: { src: modusBild(a.bild), alt: "" } }), a.text, ...(a.medaille ? [h("div", { class: "md-zeile" }, h("p", { class: "md-regelrunden", text: fill(T.artRunden, { von: a.runden[0], bis: a.runden[1] }) }), ...xpBonus(a.id))] : [])],
      tasten: [{ text: T.start, icon: "spielen", art: "primary", on: () => this.weg.spiel(m.id, null, a) }],
    }).el);
  }

  dispose(): void {
    clearTimeout(this.noteT);
    window.removeEventListener("keydown", this.onKey);
    this.hinten.dispose();
    this.el.remove();
  }
}
