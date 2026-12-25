// Endbildschirm (Teil 4, 7.9): Blattband, Ranka mit Spruch, Medaille oder „So klappt es besser“, sechs Kennzahlen,
// Belohnungen mit XP-Balken (füllt sich Level für Level, dazwischen die Level-Up-Bühne) und Freischaltungen.
// Die ausführliche Statistik (16.3) liegt dahinter (statistik.ts). Alle Werte kommen aus dem Partiebericht und dem Profil.
import type { Content } from "@sim/content";
import type { MatchReport } from "@sim/report";
import { masterTitle, nextUnlock, xpForLevel, xpPerMaster, type LevelState, type Unlock } from "@sim/progression";
import type { PlayerShape } from "@sim/net/protocol";
import { spielart } from "@sim/spielarten";
import { TEXTS, fill, type SpruchKey } from "@sim/texts";
import { profile } from "../store/app";
import type { MatchReward } from "../store/profile";
import { shapeSvg } from "../ui/coopBar";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { geld, img, medailleSchwarz, medailleVon } from "../ui/kartenteile";
import { badge, balken, blattband, levelBluete } from "../ui/komponenten";
import { LevelUpBuehne, konfetti, spruch, unlockBild, unlockName } from "../ui/levelUp";
import { rankaSvg } from "../ui/ranka";
import { towerIconUrl } from "../ui/sprites";
import { besserTipp, lieblingsTurm } from "../game/matchFacts";
import { fmtDuration, unlockLabel } from "./profileScreen";
import { StatistikView, calm } from "./statistik";

export type ResultEnd = "sieg" | "niederlage" | "aufgegeben";

export interface ResultsOptions {
  report: MatchReport;
  end: ResultEnd;
  reward: MatchReward;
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
  /** Zur Kartenwahl; mit Ziel erst ins Werkbuch (Turm). */
  maps(ziel?: Unlock): void;
  home(): void;
  /** Koop (12.1 Nr. 6, 16.3): Beiträge je Spieler; Knöpfe Nochmal (Host), Lobby, Hauptmenü. */
  coop?: { me: string; host: boolean; look(id: string): { name: string; farbe: string; form: PlayerShape } | undefined; lobby(): void } | null;
}

const T = TEXTS.ui.ergebnis;
/** „17 / 40“; im Freispiel gibt es keine letzte Runde. */
export const rundeVon = (r: MatchReport, runde: number): string => (r.frei ? String(runde) : `${runde} / ${r.runden}`);
const SIEG_SPRUCH: Record<string, SpruchKey> = { leicht: "siegLeicht", mittel: "siegMittel", schwer: "siegSchwer" };

export class ResultsView {
  readonly el: HTMLElement;
  private buehne: LevelUpBuehne;
  private stat: StatistikView | null = null;
  private skipBtn: HTMLButtonElement;
  private waitEl: HTMLElement | null = null;
  private bluete: HTMLElement;
  private stand: { el: HTMLElement; i: HTMLElement; text: HTMLElement };
  private kacheln = new Map<Unlock, HTMLElement>();
  private ziel: Unlock | null = null;
  /** Schluss mit Warten: Balken springt ans Ende, übrige Aufstiege kommen zusammen. */
  private eilig = false;
  private fertig = false;
  private disposed = false;
  private raf = 0;
  private los: (() => void) | null = null;
  private nachStat: (() => void) | null = null;
  private onKey = (e: KeyboardEvent) => {
    if (this.stat || this.buehne.offen || this.fertig) return;
    if (e.key === "Escape" || (e.key === " " && !(e.target as HTMLElement).closest?.("button"))) { e.preventDefault(); this.ueberspringen(); }
  };

  /** Koop: Der Host ist schon in der Lobby, Gäste kommen nach, sobald sie die Statistik gesehen haben. */
  coopPhase(phase: "lobby" | "spiel" | "ende"): void {
    if (this.waitEl && phase === "lobby") this.waitEl.textContent = T.wartenLobby;
  }

  constructor(private c: Content, private o: ResultsOptions) {
    const r = o.report, sieg = o.end === "sieg", co = o.coop;
    const runde = sieg ? r.runden : r.runde;
    const titel = r.frei ? T.titel.freispiel : T.titel[o.end];
    const vorher = o.reward.stufen.vorher;
    this.bluete = levelBluete(vorher.level, "es-bluete");
    const bar = balken(0, " ", "es-balken");
    this.stand = { el: bar, i: bar.querySelector("i")!, text: bar.querySelector("span")! };
    this.skipBtn = button("rs-skip", icon("vorlauf") + `<span>${T.ueberspringen}</span>`, () => this.ueberspringen());

    const kopf = h("header", { class: "rs-title es-kopf" }, blattband(titel, sieg ? "gold" : "grau"),
      h("p", { class: "es-ort", text: fill(T.ort, { karte: o.mapName, modus: o.modeName }) }),
      sieg ? null : h("p", { class: "es-runde", text: fill(r.frei ? T.erreichtFrei : T.erreicht, { n: runde, max: r.runden }) }));
    const text = o.end === "aufgegeben" ? TEXTS.ranka.aufgegeben : r.frei ? T.freispielText : spruch(sieg ? SIEG_SPRUCH[r.modus] ?? "sieg" : "niederlage");
    const ranka = h("div", { class: "es-ranka" }, h("div", { class: "es-ranka-bild", html: rankaSvg(sieg ? "jubel" : "trost") }), h("p", { class: "rs-bubble", text }));

    const strahlen = h("div", { class: "es-strahlen", attrs: { "aria-hidden": "true" } });
    const cv = h("canvas", { class: "lu-konfetti", attrs: { "aria-hidden": "true" } });
    this.el = h("div", { class: "results " + o.end, attrs: { role: "dialog", "aria-modal": "true", "aria-label": T.aria } },
      sieg ? strahlen : null,
      h("div", { class: "rs-scroll es-scroll" }, h("div", { class: "es" + (co ? " koop" : "") }, kopf, ranka, this.mitte(runde), this.lohn(), co ? this.team() : null)),
      sieg ? cv : null, this.skipBtn, this.tasten(sieg), h("p", { class: "rs-status sr-only", attrs: { role: "status" }, text: [
        titel, `${o.mapName}, ${o.modeName}.`, fill(r.frei ? T.erreichtFreiAria : T.erreichtAria, { n: runde, max: r.runden }), fill(T.xpAria, { xp: fmtInt(o.reward.xp.gesamt) }), o.reward.affengeld ? fill(T.affengeldAria, { n: fmtInt(o.reward.affengeld) }) : ""].join(" ") }));
    this.male(vorher, vorher.xp);
    this.el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (!this.fertig && !this.buehne.offen && !(e.target as HTMLElement).closest("button")) this.ueberspringen();
    });
    this.buehne = new LevelUpBuehne(c, this.el, calm);
    window.addEventListener("keydown", this.onKey);
    setTimeout(() => {
      if (this.disposed) return;
      (this.el.querySelector(".rs-actions .primary") as HTMLElement | null)?.focus({ preventScroll: true });
      if (sieg && !calm()) konfetti(cv);
    }, 0);
    void this.ablauf();
  }

  // ---------- Mitte: Medaille oder Tipp, dazu sechs Kennzahlen ----------

  private mitte(runde: number): HTMLElement {
    const { report: r, coop, end, reward } = this.o, C = T.chips;
    const me = (coop && r.spieler.find((p) => p.id === coop.me)) || r.spieler[0];
    const typ = lieblingsTurm(r), turm = typ ? this.c.tower.get(typ) : undefined;
    const chip = (bild: HTMLElement, wort: string, wert: string, cls = "") => h("li", { class: "es-chip " + cls }, bild, h("small", { text: wort }), h("b", { text: wert }));
    const ic = (n: string) => h("span", { class: "es-chip-ic", html: icon(n) });
    const chips = h("ul", { class: "es-chips" },
      chip(ic("runde"), C.runde, rundeVon(r, runde)),
      chip(ic("herz"), C.leben, `${fmtInt(r.leben)} / ${fmtInt(r.startLeben)}`),
      chip(ic("platzer"), C.schichten, fmtInt(r.stats.huellen)),
      chip(ic("banane"), C.bananen, fmtInt(me?.verdient || 0)),
      chip(turm ? h("img", { class: "es-chip-ic", attrs: { src: towerIconUrl(turm), alt: "" } }) : ic("zahnrad"), C.turm, turm?.name ?? C.keinTurm, "wort"),
      chip(ic("uhr"), C.dauer, fmtDuration(this.o.playTime)));
    const oben = end === "sieg"
      ? h("div", { class: "es-siegel" }, h("span", { class: "es-medaille" }, h("img", { class: "es-orden", attrs: { src: reward.schwarz ? medailleSchwarz() : medailleVon(spielart(r.art) ?? spielart(r.modus)!), alt: fill(T.siegel, { modus: this.o.modeName }) } })),
        h("p", {}, reward.neuesSiegel ? h("b", { text: T.siegelNeu }) : null, h("span", { text: reward.schwarz ? T.siegelSchwarz : fill(T.siegel, { modus: this.o.modeName }) })))
      : h("div", { class: "es-tipp" }, h("span", { class: "es-tipp-ic", html: icon("info") }),
        h("div", {}, h("h3", { text: T.tippKopf }), h("p", { text: besserTipp(this.c, r, (id) => profile.isUnlocked(id)).text })));
    return h("section", { class: "es-mitte" }, oben, chips);
  }

  // ---------- Belohnungen ----------

  private lohn(): HTMLElement {
    const { reward } = this.o, stufen = reward.stufen;
    const frei = stufen.schritte.flatMap((s) => s.unlocks);
    const reihe = h("div", { class: "es-frei" + (frei.length > 2 ? " viele" : "") });
    for (const u of frei) {
      const innen = [h("span", { class: "neu-schild", text: T.neu }), unlockBild(this.c, u), h("span", { class: "es-frei-wort" }, h("small", { text: T.neuArt[u.kind] }), h("b", { text: unlockName(this.c, u) }), this.o.coop ? null : h("i", { text: T.merken }))];
      let el: HTMLElement;
      if (this.o.coop) el = h("div", { class: "es-kachel" }, ...innen);
      else {
        const b = button("es-kachel", "", () => this.merke(u));
        b.setAttribute("aria-pressed", "false");
        b.title = T.oeffnetWerkbuch;
        b.append(...innen);
        el = b;
      }
      this.kacheln.set(u, el);
      reihe.append(el);
    }
    if (!frei.length) {
      const nx = nextUnlock(profile.table, stufen.nachher.level);
      if (nx) reihe.append(h("div", { class: "es-naechste" }, unlockBild(this.c, nx), h("span", { text: fill(T.naechste, { n: nx.level, was: unlockLabel(this.c, nx) }) })));
    }
    return h("section", { class: "es-lohn" },
      h("h3", {}, h("span", { text: T.belohnungen }), h("span", { class: "es-gewinn" }, reward.affengeld ? h("b", { class: "es-geld", html: img(geld(reward.neuesSiegel)) + `<span>${fill(T.affengeld, { n: fmtInt(reward.affengeld) })}</span>` }) : null, h("b", { class: "es-xp", text: fill(T.xp, { xp: fmtInt(reward.xp.gesamt) }) }))),
      h("div", { class: "es-stand" }, this.bluete, this.stand.el),
      reihe.childElementCount ? reihe : null,
      this.neueKarten(),
      this.turmXpZeile(),
      profile.readonly ? h("p", { class: "wb-hint", text: T.schreibgeschuetzt }) : null);
  }

  /** Was dieser Sieg geöffnet hat: Spielarten auf der Karte und eine neue Kartenstufe. */
  private neueKarten(): HTMLElement | null {
    const { neueArten, neueStufe } = this.o.reward;
    const zeilen = [
      neueStufe ? fill(T.neueStufe, { stufe: this.c.mapDifficulty.get(neueStufe)?.name ?? "" }) : "",
      neueArten.length ? fill(T.neueArten, { arten: neueArten.map((a) => a.name).join(", ") }) : "",
    ].filter(Boolean);
    return zeilen.length ? h("ul", { class: "es-offen" }, ...zeilen.map((t) => h("li", {}, h("span", { html: icon("haken") }), t))) : null;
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

  /** Kachel angetippt: „Weiter“ führt danach ins Werkbuch bzw. zur Karte. Nochmal tippen nimmt es zurück. */
  private merke(u: Unlock): void {
    this.ziel = this.ziel === u ? null : u;
    for (const [k, el] of this.kacheln) {
      const an = k === this.ziel;
      el.classList.toggle("gemerkt", an);
      el.setAttribute("aria-pressed", String(an));
      el.querySelector("i")!.textContent = an ? T.gemerkt : T.merken;
    }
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

  private async ablauf(): Promise<void> {
    const { vorher, schritte, nachher } = this.o.reward.stufen;
    const max = profile.pr.maxLevel;
    if (calm()) this.eilig = true;
    else await this.warte(this.o.end === "sieg" ? 1100 : 600);
    let st: LevelState = { ...vorher }, von = vorher.xp;
    let i = 0;
    while (i < schritte.length && !this.disposed) {
      if (!this.eilig) await this.fuelle(st, von, this.zielXp(st));
      if (this.disposed) return;
      const zusammen = this.eilig ? schritte.slice(i) : [schritte[i]];
      const s = zusammen[zusammen.length - 1], unlocks = zusammen.flatMap((x) => x.unlocks);
      const meister = st.level >= max || s.meister > 0 ? s.meister : 0;
      i += zusammen.length;
      st = { level: s.level, xp: 0, meister: s.meister }; von = 0;
      if (i >= schritte.length && this.eilig) this.male(nachher, nachher.xp); else this.male(st, 0);
      neuStarten(this.bluete, "hop");
      this.skipBtn.hidden = true;
      await this.statZu();
      if (this.disposed) return;
      await this.buehne.zeige({ titel: meister ? fill(T.meister, { n: meister }) : fill(T.level, { n: s.level }), level: s.level, meister, unlocks });
      if (this.disposed) return;
      for (const u of unlocks) this.kacheln.get(u)?.classList.add("in");
      this.skipBtn.hidden = i >= schritte.length && this.eilig;
    }
    if (!this.eilig) await this.fuelle(st, von, nachher.xp);
    if (this.disposed) return;
    this.male(nachher, nachher.xp);
    const titel = masterTitle(profile.pr, nachher.meister);
    if (titel) this.stand.text.textContent += ` · ${titel}`;
    this.fertig = true;
    this.skipBtn.hidden = true;
    this.el.classList.add("fertig");
  }

  /** Solange die Statistik offen ist, wartet die Level-Up-Bühne (sie läge sonst darüber). */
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

  // ---------- Koop: Ergebnis je Spieler ----------

  private team(): HTMLElement {
    const r = this.o.report, co = this.o.coop!, xp = fill(T.xp, { xp: fmtInt(this.o.reward.xp.gesamt) });
    return h("section", { class: "es-team" }, h("h3", { text: T.team }),
      h("ul", {}, ...r.spieler.map((p) => {
        const look = co.look(p.id), farbe = look?.farbe || "#B8C0CC";
        const schichten = r.tuerme.reduce((a, t) => a + ((t.owner || t.placer) === p.id ? t.huellen : 0), 0);
        return h("li", { class: "es-spieler" + (p.id === co.me ? " ich" : ""), style: { "--pc": farbe } as Record<string, string> },
          h("span", { class: "pl-av", html: look ? shapeSvg(look.form, look.farbe) : icon("profil") }),
          h("b", { text: p.id === co.me ? fill(T.du, { name: p.name }) : p.name }),
          h("span", { class: "es-wert", html: icon("platzer") + `<span class="sr-only">${T.chips.schichten}: </span>` }, fmtInt(schichten)),
          h("span", { class: "es-wert", html: icon("banane") + `<span class="sr-only">${T.chips.bananen}: </span>` }, fmtInt(p.verdient)),
          h("span", { class: "es-wert xp", text: xp }));
      })));
  }

  // ---------- Tasten ----------

  private tasten(sieg: boolean): HTMLElement {
    const o = this.o, co = o.coop;
    const taste = (cls: string, ic: string, wort: string, on: () => void, hinweis?: string) => button("big-btn " + cls, icon(ic) + `<span>${wort}</span>`, on, hinweis);
    const statistik = () => taste("es-stat", "runde", T.statistik, () => this.statistik());
    const el = h("div", { class: "rs-actions" });
    if (co) {
      if (co.host) el.append(taste("primary", "neustart", T.nochmal, () => o.restart(), T.nochmalKoop));
      el.append(taste(co.host ? "" : "primary", "zusammen", T.lobby, () => co.lobby()), statistik(), taste("", "haus", T.hauptmenue, () => o.home()));
      if (!co.host) el.append(this.waitEl = h("p", { class: "rs-wait", attrs: { "aria-live": "polite" }, text: T.wartenHost }));
    } else if (sieg) {
      el.append(taste("primary", "weiter", T.weiter, () => o.maps(this.ziel ?? undefined)), ...(o.freispiel ? [taste("", "fortsetzen", T.freispiel, () => o.freispiel!(), T.freispielHinweis)] : []), taste("", "neustart", T.nochmal, () => o.restart()), statistik());
      el.prepend(button("round-btn es-haus", icon("haus"), () => o.home(), T.hauptmenue));
    } else {
      if (o.wiederholen) el.append(taste("primary es-wieder", "neustart", T.wiederholen, () => o.wiederholen!(), T.wiederholenHinweis));
      el.append(taste(o.wiederholen ? "" : "primary", "neustart", T.nochmal, () => o.restart()), taste("", "karte", T.karteWechseln, () => o.maps(this.ziel ?? undefined)), statistik(), taste("", "haus", T.hauptmenue, () => o.home()));
    }
    return el;
  }

  private statistik(): void {
    if (this.stat) return;
    this.stat = new StatistikView(this.c, this.o, () => {
      this.stat?.dispose();
      this.stat = null;
      this.nachStat?.();
      this.nachStat = null;
      (this.el.querySelector(".es-stat") as HTMLElement | null)?.focus({ preventScroll: true });
    });
    this.el.append(this.stat.el);
  }

  dispose(): void {
    this.disposed = true;
    this.los?.();
    this.nachStat?.();
    cancelAnimationFrame(this.raf);
    this.stat?.dispose();
    this.buehne.dispose();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}
