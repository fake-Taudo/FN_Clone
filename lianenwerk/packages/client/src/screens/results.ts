// Endbildschirm in zwei Teilen: zuerst die Statistikkarte (Zahlen, Auszeichnung, Star der Partie), nach „Weiter“ das Fenster mit den
// Belohnungen (XP-Balken Level für Level, dazwischen die Level-Up-Bühne) und den Tasten. Eine Niederlage zeigt gleich das Fenster mit einem Tipp.
// Die ausführliche Statistik (16.3) liegt dahinter (statistik.ts). Alle Werte kommen aus dem Partiebericht und dem Profil.
import type { Content } from "@sim/content";
import type { MatchReport } from "@sim/report";
import type { TowerDef } from "@sim/types";
import { masterTitle, nextUnlock, xpForLevel, xpPerMaster, type LevelState } from "@sim/progression";
import type { PlayerShape } from "@sim/net/protocol";
import { BOSS_RUNDEN, spielart } from "@sim/spielarten";
import { TEXTS, fill, type SpruchKey } from "@sim/texts";
import { profile } from "../store/app";
import type { MatchReward } from "../store/profile";
import { shapeSvg } from "../ui/coopBar";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { geld, kalender, medailleSchwarz, medailleVon, quadrat } from "../ui/kartenteile";
import { badge, balken, blattband, levelBluete, type BandFarbe } from "../ui/komponenten";
import { geschenkbild } from "../kunst/heim/knoepfe";
import { bildAdresse } from "../kunst/stil";
import { stern } from "../kunst/teile";
import { LevelUpBuehne, erfolgText, konfetti, pokalBild, punktBild, punkteZwischen, spruch, unlockBild } from "../ui/levelUp";
import { packeAus, waehleAffen } from "../ui/affenwahl";
import { rankaSvg } from "../ui/ranka";
import { enemyIconUrl, towerIconUrl, turmFigur } from "../ui/sprites";
import { auszeichnungen, besserTipp, spielerWerte, starTurm, luftschiffe, type Orden } from "../game/matchFacts";
import { fmtDuration, unlockLabel } from "../ui/names";
import { StatistikView, calm } from "./statistik";
import { BaumScreen } from "./baum";

export type ResultEnd = "sieg" | "niederlage" | "aufgegeben";

export interface ResultsOptions {
  report: MatchReport;
  end: ResultEnd;
  reward: MatchReward;
  /** Boss-Kampf: Eine Stufe ist zum ersten Mal gefallen. */
  bossNeu?: boolean;
  /** In dieser Partie gesammelte Turm-XP je Turmart. */
  turmXp?: Record<string, number>;
  mapName: string;
  modeName: string;
  /** Echte Spielzeit ohne Pausen (Sekunden). */
  playTime: number;
  enemyIcon(id: string): string;
  restart(): void;
  /** Nach dem Sieg ohne letzte Runde weiterspielen. */
  freispiel?(): void;
  /** Nach der Niederlage zurück zum Anfang der verlorenen Runde. */
  wiederholen?(): void;
  /** Zur Kartenwahl. */
  maps(): void;
  home(): void;
  /** Koop (12.1 Nr. 6, 16.3): Beiträge je Spieler; Knöpfe Nochmal (Host), Lobby, Hauptmenü. */
  coop?: { me: string; host: boolean; look(id: string): { name: string; farbe: string; form: PlayerShape } | undefined; lobby(): void } | null;
}

const T = TEXTS.ui.ergebnis;
/** Boss-Kampf dieser Partie, sonst undefined. */
const bossVon = (r: MatchReport) => spielart(r.art)?.regeln?.boss;
/** „17 / 40“; im Freispiel und im Boss-Kampf gibt es keine letzte Runde. */
export const rundeVon = (r: MatchReport, runde: number): string => (r.frei || bossVon(r) ? String(runde) : `${runde} / ${r.runden}`);
const sternbild = (): string => `<svg viewBox="0 0 100 100"><path d="M50 4C54 4 62 27 66 32C71 36 95 36 96 41C97 46 79 58 76 64C74 70 82 92 78 95C73 98 56 83 50 83C44 83 27 98 22 95C18 92 26 70 24 64C21 58 3 46 4 41C5 36 29 36 34 32C38 27 46 4 50 4Z" fill="#fff" stroke="#FFD738" stroke-width="7" stroke-linejoin="round"/></svg>`;
const SIEG_SPRUCH: Record<string, SpruchKey> = { leicht: "siegLeicht", mittel: "siegMittel", schwer: "siegSchwer" };

/** Sterne hinter der Statistikkarte: links, oben (in %), Größe (px), Verzögerung (s). */
const STERNE: [number, number, number, number][] = [[16, 14, 62, 0.25], [27, 24, 22, 0.55], [21, 44, 34, 0.7], [70, 9, 24, 0.5], [82, 17, 60, 0.35], [77, 40, 40, 0.6], [12, 68, 26, 0.85], [86, 66, 30, 0.8]];

export class ResultsView {
  readonly el: HTMLElement;
  private buehne: LevelUpBuehne;
  /** Seite über dem Ergebnis: Statistik oder Upgrade-Seite eines neuen Affen. */
  private stat: { el: HTMLElement; dispose(): void } | null = null;
  private skipBtn: HTMLButtonElement;
  private waitEl: HTMLElement | null = null;
  private bluete: HTMLElement;
  private stand: { el: HTMLElement; i: HTMLElement; text: HTMLElement };
  /** Plätze für die Affen, die man beim Aufstieg wählt; sie füllen sich nach der Wahl. */
  private kacheln: HTMLButtonElement[] = [];
  private schale = h("div", { class: "es-schale" });
  /** Teil 1 (Statistikkarte), solange er offen ist. */
  private teil1: HTMLElement | null = null;
  private fenster: HTMLElement;
  /** Schluss mit Warten: Balken springt ans Ende, übrige Aufstiege kommen zusammen. */
  private eilig = false;
  /** Steht auf der Karte ein Herzbaum? Sonst laufen die Ballons aus dem Bild. */
  private baum = true;
  private fertig = false;
  private disposed = false;
  private raf = 0;
  private zaehler = 0;
  private los: (() => void) | null = null;
  private nachStat: (() => void) | null = null;
  private onKey = (e: KeyboardEvent) => {
    if (this.stat || this.buehne.offen || this.fertig || !this.el.isConnected || this.el.classList.contains("weg")) return;
    if (e.key === "Escape" || (e.key === " " && !(e.target as HTMLElement).closest?.("button"))) { e.preventDefault(); if (this.teil1) this.zumFenster(); else this.ueberspringen(); }
  };

  /** Koop: Der Host ist schon in der Lobby, Gäste kommen nach, sobald sie die Statistik gesehen haben. */
  coopPhase(phase: "lobby" | "spiel" | "ende"): void {
    if (this.waitEl && phase === "lobby") this.waitEl.textContent = T.wartenLobby;
  }

  constructor(private c: Content, private o: ResultsOptions) {
    const r = o.report, sieg = o.end === "sieg", co = o.coop, froh = sieg || !!r.frei;
    this.baum = !!c.map.get(r.mapId)?.herzbaum;
    const runde = sieg ? r.geschafft : r.runde, titel = r.frei ? T.titel.freispiel : T.titel[o.end === "niederlage" && !this.baum ? "niederlageRand" : o.end];
    const vorher = o.reward.stufen.vorher;
    this.bluete = levelBluete(vorher.level, "es-bluete");
    const bar = balken(0, " ", "es-balken");
    this.stand = { el: bar, i: bar.querySelector("i")!, text: bar.querySelector("span")! };
    this.skipBtn = button("rs-skip", icon("vorlauf") + `<span>${T.ueberspringen}</span>`, () => this.ueberspringen());
    this.skipBtn.hidden = true;
    const farbe = froh ? "band" : "grau";
    this.fenster = this.baueFenster(titel, farbe, froh, runde);
    const cv = h("canvas", { class: "lu-konfetti", attrs: { "aria-hidden": "true" } });
    this.el = h("div", { class: `results ${o.end}${froh ? " froh" : ""}`, attrs: { role: "dialog", "aria-modal": "true", "aria-label": T.aria } },
      froh ? h("div", { class: "es-strahlen", attrs: { "aria-hidden": "true" } }, ...STERNE.map(([x, y, g, t]) => h("i", { html: sternbild(), style: { left: x + "%", top: y + "%", width: g + "px", height: g + "px", animationDelay: t + "s" } }))) : null,
      sieg ? cv : null, this.skipBtn, h("p", { class: "rs-status sr-only", attrs: { role: "status" }, text: [
        titel, `${o.mapName}, ${o.modeName}.`, fill(r.frei || bossVon(r) ? T.erreichtFreiAria : T.erreichtAria, { n: runde, max: r.runden }), fill(T.xpAria, { xp: fmtInt(o.reward.xp.gesamt) }), o.reward.affengeld ? fill(T.affengeldAria, { n: fmtInt(o.reward.affengeld) }) : ""].join(" ") }));
    this.male(vorher, vorher.xp);
    this.el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (this.stat || (e.target as HTMLElement).closest("button")) return;
      if (this.teil1) this.zahlenFertig();
      else if (!this.fertig && !this.buehne.offen) this.ueberspringen();
    });
    this.buehne = new LevelUpBuehne(this.el, calm);
    window.addEventListener("keydown", this.onKey);
    // Ohne Sieg gibt es allein nichts vorzuzeigen: gleich zum Fenster. Im Koop sehen alle, was jede Person beigetragen hat.
    if (froh || co) this.zeigeKarten(titel, farbe); else this.zumFenster();
    setTimeout(() => { if (!this.disposed && sieg && !calm()) konfetti(cv); }, 0);
  }

  // ---------- Teil 1: Statistikkarte je Spieler ----------

  private zeigeKarten(titel: string, farbe: BandFarbe): void {
    const r = this.o.report, orden = auszeichnungen(r), k = T.tasten;
    this.teil1 = h("div", { class: "es-teil1" + (r.spieler.length > 1 ? " team" : "") }, blattband(titel, farbe),
      h("div", { class: "stk-reihe" }, ...r.spieler.map((p) => this.karte(p, orden.get(p.id)))),
      h("div", { class: "rs-actions" }, button("big-btn es-stat", icon("runde") + `<span>${k.statistik}</span>`, () => this.statistik()), button("big-btn primary es-weiter", `<span>${k.weiter}</span>`, () => this.zumFenster())));
    this.el.append(this.teil1);
    this.zaehle();
    setTimeout(() => (this.teil1?.querySelector(".es-weiter") as HTMLElement | null)?.focus({ preventScroll: true }), 0);
  }

  private karte(p: MatchReport["spieler"][number], orden?: Orden): HTMLElement {
    const r = this.o.report, co = this.o.coop, w = spielerWerte(r, p.id), star = starTurm(r, p.id), def = star ? this.c.tower.get(star.typ) : undefined, W = T.werte;
    const look = co?.look(p.id), held = !!def?.held;
    const zeilen: [string, number | string][] = [[W.tuerme, w.tuerme], [W.schichten, w.schichten], [W.schaden, w.schaden],
      ...(co ? [] : [[W.luftschiffe, luftschiffe(r)]] as [string, number][]), [W.verdient, w.verdient], [W.ausgegeben, w.ausgegeben], [W.upgrades, w.upgrades],
      ...(co ? [] : [[W.faehigkeiten, r.stats.faehigkeiten], [W.leben, r.leben], [W.dauer, fmtDuration(this.o.playTime)]] as [string, number | string][])];
    const stufen = star ? { A: star.stufen[0], B: star.stufen[1], C: star.stufen[2] } : undefined;
    return h("article", { class: "stk" + (p.id === co?.me ? " ich" : ""), style: look ? { "--pc": look.farbe } as Record<string, string> : {} },
      h("div", { class: "stk-bild" }, def ? turmFigur(def, held ? undefined : stufen) : h("span", { class: "affe", html: icon("profil") }), h("b", { class: "stk-name" }, look ? h("span", { class: "pl-av", html: shapeSvg(look.form, look.farbe) }) : null, h("span", { text: p.name }))),
      orden ? h("div", { class: "stk-orden" }, h("b", { text: T.orden[orden.art] }), h("span", { text: fill(T.ordenZeile[orden.art], { n: fmtInt(orden.n) }) })) : null,
      h("dl", { class: "stk-werte" }, ...zeilen.map(([wort, wert], i) => h("div", { style: { "--i": String(i) } as Record<string, string> }, h("dt", { text: wort }), h("dd", { text: typeof wert === "number" ? fmtInt(wert) : wert, attrs: typeof wert === "number" ? { "data-n": String(wert) } : {} })))),
      def && star ? h("div", { class: "stk-star" }, h("img", { attrs: { src: towerIconUrl(def, held ? undefined : stufen), alt: "" } }), h("span", {}, h("b", { text: T.star }), h("small", { text: `${def.name}${held ? "" : ` ${star.stufen.join("-")}`}` })), h("em", { text: star.schaden ? fill(T.starSchaden, { n: fmtInt(star.schaden) }) : T.starHilfe })) : null);
  }

  /** Zahlen zählen Zeile für Zeile hoch. */
  private zaehle(): void {
    const dd = [...this.teil1!.querySelectorAll<HTMLElement>("dd[data-n]")];
    if (calm()) { this.zahlenFertig(); return; }
    const t0 = performance.now(), zeile = (el: HTMLElement) => Number((el.parentElement as HTMLElement).style.getPropertyValue("--i"));
    const tick = (now: number) => {
      let rest = false;
      for (const el of dd) {
        const k = Math.max(0, Math.min(1, (now - t0 - 650 - zeile(el) * 110) / 520)), n = Number(el.dataset.n);
        el.textContent = fmtInt(Math.round(n * (1 - Math.pow(1 - k, 3))));
        if (k < 1) rest = true;
      }
      this.zaehler = rest && this.teil1 && !this.disposed ? requestAnimationFrame(tick) : 0;
    };
    tick(t0);
  }
  private zahlenFertig(): void {
    if (!this.teil1) return;
    cancelAnimationFrame(this.zaehler);
    this.teil1.classList.add("fertig");
    for (const el of this.teil1.querySelectorAll<HTMLElement>("dd[data-n]")) el.textContent = fmtInt(Number(el.dataset.n));
  }

  // ---------- Teil 2: Fenster mit Belohnungen ----------

  private zumFenster(): void {
    if (this.fenster.isConnected) return;
    cancelAnimationFrame(this.zaehler);
    const alt = this.teil1;
    this.teil1 = null;
    if (alt) { alt.classList.add("raus"); setTimeout(() => alt.remove(), calm() ? 0 : 260); }
    this.el.append(this.fenster);
    this.skipBtn.hidden = false;
    setTimeout(() => { if (!this.disposed) (this.fenster.querySelector(".rs-actions .gruen") as HTMLElement | null)?.focus({ preventScroll: true }); }, 0);
    void this.ablauf(alt ? 700 : 600);
  }

  private baueFenster(titel: string, farbe: BandFarbe, froh: boolean, runde: number): HTMLElement {
    const { report: r, coop, end, mapName, modeName } = this.o, sieg = end === "sieg";
    const boss = bossVon(r), stufen = boss ? fill(TEXTS.ui.karten.bossStufen, { n: r.stats.bossStufe ?? 0, max: BOSS_RUNDEN.length }) : "";
    const text = sieg ? fill(boss ? T.glueckwunschBoss : r.art.startsWith("tag-") ? T.glueckwunschTag : coop ? T.glueckwunschTeam : T.glueckwunsch, { karte: mapName, modus: modeName }) : r.frei ? fill(T.erreichtFrei, { n: runde }) : `${fill(T.ort, { karte: mapName, modus: modeName })} · ${boss ? stufen : fill(T.erreicht, { n: runde, max: r.runden })}`;
    const satz = end === "aufgegeben" ? TEXTS.ranka.aufgegeben : r.frei ? T.freispielText : spruch(sieg ? SIEG_SPRUCH[r.modus] ?? "sieg" : "niederlage", this.baum);
    return h("div", { class: "es-teil2" }, h("section", { class: "es-fenster" },
      h("div", { class: "es-ranka-bild", attrs: { "aria-hidden": "true" }, html: rankaSvg(froh ? "jubel" : "trost") }),
      blattband(titel, farbe),
      h("div", { class: "es-innen" }, h("p", { class: "rs-title es-ort", text }), froh ? h("p", { class: "es-satz", text: satz }) : null, froh ? null : this.tipp(), this.lohn())),
    this.tasten(froh));
  }

  private tipp(): HTMLElement {
    return h("div", { class: "es-tipp" }, h("span", { class: "es-tipp-ic", html: icon("info") }),
      h("div", {}, h("h3", { text: T.tippKopf }), h("p", { text: besserTipp(this.c, this.o.report, (id) => profile.isUnlocked(id)).text })));
  }

  /** Belohnungen: Medaille, Rekord, Affengeld, XP und neue Affen nebeneinander, darunter der XP-Balken. */
  private lohn(): HTMLElement {
    const { reward, end, report: r } = this.o, stufen = reward.stufen, neu = stufen.schritte.flatMap((s) => s.unlocks);
    let nr = 0;
    const ding = (cls: string, bild: HTMLElement, wert: string, wort: string, frisch = false) => h("div", { class: "es-ding " + cls, style: { "--i": String(nr++) } as Record<string, string> }, frisch ? h("span", { class: "neu-schild", text: T.neu }) : null, bild, h("b", { text: wert }), h("small", { text: wort }));
    const bild = (src: string) => h("img", { attrs: { src, alt: "", draggable: "false" } });
    const schale = this.schale;
    const tag = spielart(r.art)?.tag, boss = bossVon(r);
    if (boss) schale.append(ding("es-boss", bild(enemyIconUrl(this.c, boss.id, 220, boss.elite ? ["fortified"] : [])), fill(TEXTS.ui.karten.bossStufen, { n: r.stats.bossStufe ?? 0, max: BOSS_RUNDEN.length }), this.o.bossNeu ? T.rekordNeu : T.bossBesiegt, !!this.o.bossNeu));
    else if (end === "sieg" && tag) schale.append(ding("es-medaille", bild(kalender(tag)), spielart(r.art)!.motto!, reward.tagesziel ? T.tagNeu : T.tagSchon, reward.tagesziel));
    else if (end === "sieg") schale.append(ding("es-medaille", bild(reward.schwarz ? medailleSchwarz() : medailleVon(spielart(r.art) ?? spielart(r.modus)!)), this.o.modeName, reward.schwarz ? T.medailleSchwarz : reward.neuesSiegel ? T.medailleNeu : T.medaille, reward.neuesSiegel));
    if (reward.rekord) schale.append(ding("es-rekord", h("span", { class: "es-ding-ic", html: icon("runde") }), fill(T.rekordRunde, { n: reward.rekord.runde }), reward.rekord.neu ? T.rekordNeu : T.rekord, reward.rekord.neu));
    if (reward.affengeld) schale.append(ding("es-geld", bild(geld(reward.neuesSiegel)), "+" + fmtInt(reward.affengeld), T.geldWort));
    schale.append(ding("es-xp", bild(bildAdresse("stern", stern)), "+" + fmtInt(reward.xp.gesamt), T.xpWort));
    const punkte = punkteZwischen(stufen.vorher.level, stufen.nachher.level) + (reward.erfolge ?? []).reduce((n, e) => n + e.punkte, 0);
    if (punkte) schale.append(ding("es-wissen", bild(punktBild()), "+" + punkte, punkte === 1 ? TEXTS.ui.wissen.punktWort : TEXTS.ui.wissen.punkteWort, !!reward.erfolge));
    const pokale = (reward.erfolge ?? []).reduce((n, e) => n + e.pokale, 0);
    if (pokale) schale.append(ding("es-pokale", bild(pokalBild()), "+" + pokale, TEXTS.ui.wissen.pokaleWort, true));
    for (const u of neu) if (u.kind === "wahl") { const b = button("es-ding es-kachel", "", () => this.zeigeAffen(b)); this.kacheln.push(b); schale.append(b); }
    for (const u of neu) if (u.kind === "box") schale.append(ding("es-box", unlockBild(u), TEXTS.ui.box.titel, T.neuArt.box, true));
    const nx = neu.length ? null : nextUnlock(profile.table, stufen.nachher.level);
    return h("section", { class: "es-lohn" }, h("h3", { text: T.belohnungen }), schale,
      h("div", { class: "es-stand" }, this.bluete, this.stand.el, nx ? h("div", { class: "es-naechste", title: fill(T.naechste, { n: nx.level, was: unlockLabel(nx) }) }, unlockBild(nx), h("span", { text: fill(T.naechste, { n: nx.level, was: unlockLabel(nx) }) })) : null),
      h("div", { class: "es-dazu" }, this.neueKarten(), this.boxZeile(), this.turmXpZeile()), profile.readonly ? h("p", { class: "wb-hint", text: T.schreibgeschuetzt }) : null);
  }

  /** Was dieser Sieg geöffnet hat: Spielarten auf der Karte und eine neue Kartenstufe. */
  private neueKarten(): HTMLElement | null {
    const { neueArten, neueStufe } = this.o.reward;
    const zeilen = [
      neueStufe ? fill(T.neueStufe, { stufe: this.c.mapDifficulty.get(neueStufe)?.name ?? "" }) : "",
      neueArten.length ? fill(T.neueArten, { arten: neueArten.map((a) => a.name).join(", ") }) : "",
      ...(this.o.reward.erfolge ?? []).map(erfolgText),
    ].filter(Boolean);
    return zeilen.length ? h("ul", { class: "es-offen" }, ...zeilen.map((t) => h("li", {}, h("span", { html: icon("haken") }), t))) : null;
  }

  /** Geschenkbox: So weit ist der ausgewählte Affe nach dieser Partie. */
  private boxZeile(): HTMLElement | null {
    const b = this.o.reward.box;
    if (!b) return null;
    const B = TEXTS.ui.box;
    return h("div", { class: "es-geschenk" + (b.fertig ? " voll" : "") }, h("img", { attrs: { src: bildAdresse("geschenkbox", geschenkbild), alt: "", draggable: "false" } }),
      h("span", { text: b.fertig ? B.fertig : fill(B.ergebnis, { name: this.c.tower.get(b.id)!.name }) }), balken(b.nachher / b.ziel, fill(B.stand, { n: fmtInt(b.nachher), ziel: fmtInt(b.ziel) })));
  }

  /** Gewählte Affen in die freien Plätze der Belohnungen setzen. */
  private neueAffen(affen: TowerDef[]): void {
    for (const d of affen) {
      let b = this.kacheln.find((k) => !k.dataset.turm);
      if (!b) { const k = b = button("es-ding es-kachel", "", () => this.zeigeAffen(k)); this.kacheln.push(b); this.schale.append(b); }
      b.dataset.turm = d.id;
      b.setAttribute("aria-label", fill(T.ansehen, { name: d.name }));
      b.replaceChildren(h("span", { class: "neu-schild", text: T.neu }), h("img", { attrs: { src: towerIconUrl(d), alt: "", draggable: "false" } }), h("b", { text: d.name }), h("small", { text: T.neuerTurm }));
      b.classList.add("in");
    }
  }

  /** Welche Affen wie viel gelernt haben (die vier fleißigsten); das Ausrufezeichen heißt: Eine Stufe ist freischaltbar. */
  private turmXpZeile(): HTMLElement | null {
    const top = Object.entries(this.o.turmXp || {}).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (!top.length) return null;
    return h("div", { class: "es-turmxp" }, h("span", { text: T.turmXp }), ...top.map(([id, n]) => {
      const def = this.c.tower.get(id)!, el = h("span", { class: "es-txp", title: def.name }, h("img", { attrs: { src: towerIconUrl(def), alt: def.name } }), h("b", { text: fill(T.turmXpZeile, { n: fmtInt(n) }) }));
      if (profile.kannAufwerten(def)) el.append(badge());
      return el;
    }));
  }

  /** Neuer Affe angetippt: seine Upgrade-Seite, danach zurück zum Ergebnis. */
  private zeigeAffen(b: HTMLElement): void {
    if (this.stat || !b.dataset.turm) return;
    this.stat = new BaumScreen(this.el, this.c, () => { this.statZuEnde(); b.focus({ preventScroll: true }); }, b.dataset.turm);
  }

  private zielXp(st: LevelState): number {
    const pr = profile.pr;
    return st.level >= pr.maxLevel ? xpPerMaster(pr) : xpForLevel(pr, st.level);
  }

  private male(st: LevelState, xp: number): void {
    const ziel = this.zielXp(st), k = Math.max(0, Math.min(1, xp / ziel));
    const zahl = this.bluete.querySelector("b")!;
    if (zahl.textContent !== String(st.level)) { zahl.textContent = String(st.level); this.bluete.setAttribute("aria-label", `Level ${st.level}`); }
    this.stand.i.style.transform = `scaleX(${k.toFixed(4)})`;
    this.stand.text.textContent = fill(T.xpStand, { xp: fmtInt(xp), ziel: fmtInt(ziel) });
    this.stand.el.classList.toggle("gold", st.level >= profile.pr.maxLevel);
    this.stand.el.setAttribute("aria-valuenow", String(Math.round(k * 100)));
    this.stand.el.setAttribute("aria-label", `Level ${st.level}: ${this.stand.text.textContent}`);
  }

  // ---------- Ablauf: Balken füllen, Aufstieg zeigen, weiter füllen ----------

  private async ablauf(warten: number): Promise<void> {
    const { vorher, schritte, nachher } = this.o.reward.stufen;
    const max = profile.pr.maxLevel;
    if (calm()) this.eilig = true;
    else await this.warte(warten);
    let st: LevelState = { ...vorher }, von = vorher.xp;
    let i = 0;
    while (i < schritte.length && !this.disposed) {
      if (!this.eilig) await this.fuelle(st, von, this.zielXp(st));
      if (this.disposed) return;
      const zusammen = this.eilig ? schritte.slice(i) : [schritte[i]];
      const s = zusammen[zusammen.length - 1], unlocks = zusammen.flatMap((x) => x.unlocks);
      const meister = st.level >= max || s.meister > 0 ? s.meister : 0;
      const vonLevel = st.level;
      i += zusammen.length;
      st = { level: s.level, xp: 0, meister: s.meister }; von = 0;
      if (i >= schritte.length && this.eilig) this.male(nachher, nachher.xp); else this.male(st, 0);
      neuStarten(this.bluete, "hop");
      this.skipBtn.hidden = true;
      await this.statZu();
      if (this.disposed) return;
      await this.buehne.zeige({ titel: meister ? fill(T.meister, { n: meister }) : fill(T.level, { n: s.level }), level: s.level, meister, unlocks, punkte: punkteZwischen(vonLevel, s.level) });
      if (this.disposed) return;
      this.neueAffen(await waehleAffen(this.c, this.el, calm, { bis: s.level }));
      if (this.disposed) return;
      this.skipBtn.hidden = i >= schritte.length && this.eilig;
    }
    if (!this.eilig) await this.fuelle(st, von, nachher.xp);
    if (this.disposed) return;
    this.male(nachher, nachher.xp);
    if (this.o.reward.box?.fertig) { await this.statZu(); if (this.disposed) return; await packeAus(this.c, this.el, calm); if (this.disposed) return; this.neueAffen([this.c.tower.get(this.o.reward.box.id)!]); }
    for (const k of this.kacheln) if (!k.dataset.turm) k.remove();
    const titel = masterTitle(profile.pr, nachher.meister);
    if (titel) this.stand.text.textContent += ` · ${titel}`;
    this.fertig = true;
    this.skipBtn.hidden = true;
    this.el.classList.add("fertig");
  }

  /** Solange die Statistik oder eine Upgrade-Seite offen ist, wartet die Level-Up-Bühne (sie läge sonst darüber). */
  private statZu(): Promise<void> {
    return this.stat ? new Promise((ok) => { this.nachStat = ok; }) : Promise.resolve();
  }

  /** Wartezeit, die „Überspringen“ sofort beendet. */
  private warte(ms: number): Promise<void> {
    return new Promise((ok) => {
      const t = setTimeout(() => { this.los = null; ok(); }, ms);
      this.los = () => { clearTimeout(t); this.los = null; ok(); };
    });
  }

  private fuelle(st: LevelState, von: number, bis: number): Promise<void> {
    const dauer = 280 + 950 * Math.min(1, Math.abs(bis - von) / this.zielXp(st));
    return new Promise((ok) => {
      const t0 = performance.now();
      const ende = () => { cancelAnimationFrame(this.raf); this.los = null; ok(); };
      this.los = ende;
      const tick = (now: number) => {
        if (this.disposed) { ende(); return; }
        const k = Math.min(1, (now - t0) / dauer);
        this.male(st, von + (bis - von) * (1 - Math.pow(1 - k, 3)));
        if (k >= 1) ende(); else this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    });
  }

  private ueberspringen(): void {
    if (this.fertig || this.eilig) return;
    this.eilig = true;
    this.skipBtn.hidden = true;
    this.el.classList.add("eilig");
    this.los?.();
  }

  // ---------- Tasten ----------

  private tasten(froh: boolean): HTMLElement {
    const o = this.o, co = o.coop, k = T.tasten, el = h("div", { class: "rs-actions" }), gruen = (an: boolean) => (an ? "gruen" : "");
    el.append(quadrat("haus", k.haupt, "", () => o.home()));
    if (!co) el.append(quadrat("karte", k.andere, gruen(!!froh && !o.freispiel && !o.wiederholen), () => o.maps()));
    el.append(quadrat("suche", k.ansehen, "", () => this.ansehen()));
    if (!froh) el.append(quadrat("zahlen", k.statistik, "es-stat", () => this.statistik()));
    if (co) {
      if (co.host) el.append(quadrat("neustart", k.nochmal, "gruen", () => o.restart(), T.nochmalKoop));
      el.append(quadrat("koop", k.lobby, gruen(!co.host), () => co.lobby()));
      if (!co.host) el.append(this.waitEl = h("p", { class: "rs-wait", attrs: { "aria-live": "polite" }, text: T.wartenHost }));
      return el;
    }
    el.append(quadrat("neustart", k.nochmal, gruen(!froh && !o.wiederholen), () => o.restart()));
    if (o.freispiel) el.append(quadrat("vorlauf", k.frei, "gruen es-weiterspielen", () => o.freispiel!(), k.freiHinweis));
    if (o.wiederholen) el.append(quadrat("wiederholen", k.wiederholen, "gruen es-wieder", () => o.wiederholen!(), T.wiederholenHinweis));
    return el;
  }

  /** „Karte ansehen“: Das Fenster verschwindet, das Feld bleibt stehen; ein Tipp auf „Zurück“ holt es wieder. */
  private ansehen(): void {
    this.el.classList.add("weg");
    const b = button("big-btn primary es-zurueck", icon("zurueck") + `<span>${T.tasten.zurueck}</span>`, () => { b.remove(); this.el.classList.remove("weg"); });
    this.el.append(b);
    b.focus({ preventScroll: true });
  }

  private statistik(): void {
    if (this.stat) return;
    this.stat = new StatistikView(this.c, this.o, () => { this.statZuEnde(); (this.el.querySelector(".es-stat") as HTMLElement | null)?.focus({ preventScroll: true }); });
    this.el.append(this.stat.el);
  }

  /** Seite über dem Ergebnis schließen; eine wartende Level-Up-Bühne kommt danach. */
  private statZuEnde(): void {
    this.stat?.dispose();
    this.stat = null;
    this.nachStat?.();
    this.nachStat = null;
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.zaehler);
    this.los?.();
    this.nachStat?.();
    cancelAnimationFrame(this.raf);
    this.stat?.dispose();
    this.buehne.dispose();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}
