// Statistik am Ende einer Partie (16.3): Karten werden nacheinander eingeblendet (überspringbar),
// danach XP-Balken mit Aufschlüsselung und bei Aufstieg das Level-Up mit Konfetti, Ranka und Geschenken (11.2).
// „Teilen“ zeichnet eine Bildfassung (Canvas → PNG) und teilt oder speichert sie.
import type { Content } from "@sim/content";
import type { MatchReport } from "@sim/report";
import { leaksPerRound, newBananenStat } from "@sim/stats";
import { masterTitle, xpForLevel, xpPerMaster, type LevelState, type Unlock } from "@sim/progression";
import { DAMAGE_TYPES, type DamageType } from "@sim/types";
import { profile } from "../store/app";
import type { MatchReward } from "../store/profile";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { DMG_NAME } from "../ui/names";
import { rankaSvg } from "../ui/ranka";
import { TEXTS, fill, type SpruchKey } from "@sim/texts";
import { towerIconUrl } from "../ui/sprites";
import { drawTowerIcon } from "../render/towerArt";
import { causeText, damageShares, leakCauses, mainCause, mvpTower, rankTowers, topKills } from "../game/matchFacts";
import { fmtDuration, unlockLabel } from "./profileScreen";
import { audio } from "../audio";
import { shapeSvg } from "../ui/coopBar";
import type { PlayerShape } from "@sim/net/protocol";

export type ResultEnd = "sieg" | "niederlage" | "aufgegeben";

export interface ResultsOptions {
  report: MatchReport;
  end: ResultEnd;
  reward: MatchReward;
  mapName: string;
  modeName: string;
  /** Echte Spielzeit ohne Pausen (Sekunden). */
  playTime: number;
  enemyIcon(id: string): string;
  restart(): void;
  maps(): void;
  home(): void;
  /** Koop (12.1 Nr. 6, 16.3): Beiträge je Spieler; Knöpfe Nochmal (Host), Lobby, Hauptmenü. */
  coop?: { me: string; host: boolean; look(id: string): { name: string; farbe: string; form: PlayerShape } | undefined; lobby(): void } | null;
}

/** Farben je Schadensart für den Kreis (geprüft auf Farbsehschwäche, Reihenfolge fest wie DAMAGE_TYPES). */
export const ART_CHART: Record<DamageType, string> = {
  stich: "#257de0", wucht: "#f47230", energie: "#00b894", hitze: "#ec4647",
  frost: "#6a4ce2", saeure: "#f2a600", explosion: "#ee7fac", natur: "#008a17",
};

const SVGNS = "http://www.w3.org/2000/svg";
const BG = TEXTS.begriffe, RS = TEXTS.ui.ergebnis;
function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...kids: (SVGElement | string)[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const k of kids) el.append(k);
  return el;
}

const TITLES: Record<ResultEnd, string> = { sieg: "Geschafft!", niederlage: "Das war knapp!", aufgegeben: "Aufgegeben" };

function calm(): boolean {
  return document.documentElement.classList.contains("ruhig") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Runde Achsenobergrenze (1, 2, 5 × 10^k). */
function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function compact(n: number): string {
  if (n >= 100000) return Math.round(n / 1000).toLocaleString("de-DE") + " Tsd.";
  return fmtInt(n);
}

type TeamCol = { k: string; label: string; ic: Parameters<typeof icon>[0] };

export class ResultsView {
  readonly el: HTMLElement;
  private wrap: HTMLElement;
  private cards: HTMLElement[] = [];
  private timers: ReturnType<typeof setTimeout>[] = [];
  private raf = 0;
  private skipBtn: HTMLButtonElement;
  private status: HTMLElement;
  private bar: { fill: HTMLElement; label: HTMLElement; count: HTMLElement } | null = null;
  private xpDone = false;
  private overlay: HTMLElement | null = null;
  private disposed = false;
  private waitEl: HTMLElement | null = null;
  private onKey = (e: KeyboardEvent) => {
    if (this.overlay) { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); this.closeLevelUp(); } return; }
    if (e.key === "Escape" || e.key === " ") { if (!this.xpDone || this.cards.some((c) => !c.classList.contains("in"))) { e.preventDefault(); this.skip(); } }
  };

  /** Koop: Der Host ist schon in der Lobby, Gäste kommen nach, sobald sie die Statistik gesehen haben. */
  coopPhase(phase: "lobby" | "spiel" | "ende"): void {
    if (this.waitEl && phase === "lobby") this.waitEl.textContent = "Der Host wartet in der Lobby. Komm nach, wenn du fertig bist.";
  }

  constructor(private c: Content, private o: ResultsOptions) {
    const r = o.report;
    this.wrap = h("div", { class: "rs-wrap" });
    this.status = h("p", { class: "rs-status sr-only", attrs: { role: "status" } });
    this.skipBtn = button("rs-skip", icon("vorlauf") + "<span>Überspringen</span>", () => this.skip(), "Alles sofort zeigen");
    const co = o.coop;
    const actions = co
      ? h("div", { class: "rs-actions" },
        button("big-btn", icon("teilen") + "<span>Teilen</span>", () => void this.share()),
        co.host ? button("big-btn primary", icon("neustart") + "<span>Nochmal</span>", () => o.restart(), "Gleiche Karte, gleiche Gruppe") : null,
        button("big-btn" + (co.host ? "" : " primary"), icon("zusammen") + "<span>Lobby</span>", () => co.lobby(), "Zurück in die Lobby"),
        button("big-btn", icon("haus") + "<span>Hauptmenü</span>", () => o.home(), "Raum verlassen"),
        co.host ? null : (this.waitEl = h("p", { class: "rs-wait", attrs: { "aria-live": "polite" }, text: "Der Host entscheidet, ob es mit derselben Gruppe weitergeht." })))
      : h("div", { class: "rs-actions" },
        button("big-btn", icon("teilen") + "<span>Teilen</span>", () => void this.share()),
        button("big-btn primary", icon("neustart") + "<span>Nochmal</span>", () => o.restart()),
        button("big-btn", icon("menue") + "<span>Kartenwahl</span>", () => o.maps()),
        button("big-btn", icon("haus") + "<span>Hauptmenü</span>", () => o.home()),
      );
    this.el = h("div", { class: "results " + o.end, attrs: { role: "dialog", "aria-modal": "true", "aria-label": "Statistik der Partie" } },
      h("div", { class: "rs-scroll" }, this.wrap), this.skipBtn, actions, this.status);
    this.el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      // Tippen ins Leere überspringt die Einblendung (Knöpfe und Diagramme bleiben bedienbar)
      if ((e.target as HTMLElement).closest("button, svg, .rs-tablewrap, a, input")) return;
      if (this.cards.some((c) => !c.classList.contains("in"))) this.skip();
    });

    const sections = [
      this.headCard(), this.xpCard(), this.coreCard(), this.farmCard(), this.teamCard(), this.mvpCard(), this.towerCard(), this.artCard(),
      this.historyCard(), this.leakCard(), this.killCard(), this.bossCard(),
    ].filter((x): x is HTMLElement => !!x);
    for (const sec of sections) { sec.classList.add("rs-card"); this.cards.push(sec); this.wrap.append(sec); }
    window.addEventListener("keydown", this.onKey);
    this.reveal();
    setTimeout(() => (actions.querySelector(".primary") as HTMLElement | null)?.focus({ preventScroll: true }), 0);
    this.status.textContent = `${TITLES[o.end]} ${o.mapName}, ${o.modeName}. Erreicht: Runde ${r.ergebnis === "sieg" ? r.runden : r.runde}. Plus ${fmtInt(o.reward.xp.gesamt)} XP.`;
  }

  // ---------- Ablauf ----------

  private reveal(): void {
    if (calm()) { this.skip(); return; }
    this.cards.forEach((card, i) => {
      this.timers.push(setTimeout(() => {
        card.classList.add("in");
        if (i === 1) this.animateXp();
        if (i === this.cards.length - 1) this.skipBtn.hidden = true;
      }, 250 + i * 420));
    });
  }

  /** Alles sofort zeigen; der XP-Balken springt ans Ende. */
  private skip(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    for (const c of this.cards) c.classList.add("in");
    this.skipBtn.hidden = true;
    if (!this.xpDone) this.finishXp();
  }

  // ---------- Kopf ----------

  private headCard(): HTMLElement {
    const r = this.o.report;
    const reached = r.ergebnis === "sieg" ? r.runden : r.runde;
    const sub = this.o.end === "aufgegeben" ? TEXTS.ranka.aufgegeben : pickLine(this.o.end === "sieg" ? "sieg" : "niederlage");
    return h("section", { class: "rs-top" },
      h("div", { class: "rs-ranka", html: rankaSvg() }),
      h("div", { class: "rs-title" },
        h("h2", { text: TITLES[this.o.end] }),
        h("p", { text: `${this.o.mapName} · ${this.o.modeName}` }),
        h("p", { class: "rs-quip", text: sub }),
      ),
      h("div", { class: "rs-tiles" },
        tile("runde", "Erreichte Runde", `${reached} / ${r.runden}`),
        tile("uhr", "Dauer", fmtDuration(this.o.playTime)),
        tile("herz", "Leben übrig", `${fmtInt(r.leben)} / ${fmtInt(r.startLeben)}`),
        tile("platzer", BG.schichtenGeplatzt, fmtInt(r.stats.huellen)),
      ),
    );
  }

  // ---------- XP ----------

  private xpCard(): HTMLElement {
    const x = this.o.reward.xp;
    const pr = profile.pr;
    const lines: [string, string][] = [];
    lines.push([`${fmtInt(this.o.report.geschafft)} Runden × ${pr.xp.proRunde}`, `${fmtInt(x.rundenXp)} XP`]);
    if (x.siegXp) lines.push(["Sieg", `+${fmtInt(x.siegXp)} XP`]);
    if (x.modusFaktor !== 1) lines.push([`Modus ${this.o.modeName}`, `× ${String(x.modusFaktor).replace(".", ",")}`]);
    if (x.kartenFaktor !== 1) lines.push(["Kartenschwierigkeit", `× ${String(x.kartenFaktor).replace(".", ",")}`]);
    if (x.koopFaktor !== 1) lines.push(["Zusammen gespielt", `× ${String(Math.round(x.koopFaktor * 100) / 100).replace(".", ",")}`]);
    const fill = h("i", {});
    const label = h("b", { class: "xp-lv" });
    const count = h("span", { class: "xp-count" });
    this.bar = { fill, label, count };
    this.paintBar(this.o.reward.stufen.vorher, this.o.reward.stufen.vorher.xp);
    return h("section", { class: "rs-xp" },
      h("h3", { html: icon("stern") + `<span>Erfahrung <b>+${fmtInt(x.gesamt)} XP</b></span>` }),
      h("div", { class: "xp-head" }, label, count),
      h("div", { class: "xp-bar big", attrs: { role: "progressbar", "aria-label": "Fortschritt zum nächsten Level" } }, fill),
      h("dl", { class: "xp-lines" }, ...lines.flatMap(([a, b]) => [h("dt", { text: a }), h("dd", { text: b })]),
        h("dt", { class: "sum", text: "Gesamt" }), h("dd", { class: "sum", text: `${fmtInt(x.gesamt)} XP` })),
      profile.readonly ? h("p", { class: "wb-hint", text: "Das Profil ist schreibgeschützt: Diese XP werden nicht gespeichert." }) : null,
    );
  }

  private need(st: { level: number }): number {
    const pr = profile.pr;
    return st.level >= pr.maxLevel ? xpPerMaster(pr) : xpForLevel(pr, st.level);
  }

  private paintBar(st: LevelState, xp: number): void {
    if (!this.bar) return;
    const need = this.need(st);
    const title = masterTitle(profile.pr, st.meister);
    this.bar.label.textContent = st.level >= profile.pr.maxLevel && st.meister > 0 ? `Level ${st.level} · Meister ${st.meister}${title ? " " + title : ""}` : `Level ${st.level}`;
    this.bar.count.textContent = `${fmtInt(xp)} / ${fmtInt(need)} XP`;
    this.bar.fill.style.width = (Math.max(0, Math.min(1, xp / need)) * 100).toFixed(2) + "%";
    const pb = this.bar.fill.parentElement;
    if (pb) { pb.setAttribute("aria-valuemin", "0"); pb.setAttribute("aria-valuemax", String(need)); pb.setAttribute("aria-valuenow", String(Math.round(xp))); }
  }

  /** Balken läuft durch jedes gewonnene Level; danach Level-Up. */
  private animateXp(): void {
    const { vorher, schritte, nachher } = this.o.reward.stufen;
    const segs: { st: LevelState; from: number; to: number }[] = [];
    let st: LevelState = { ...vorher };
    let from = vorher.xp;
    for (const step of schritte) {
      segs.push({ st: { ...st }, from, to: this.need(st) });
      st = { level: step.level, xp: 0, meister: step.meister };
      from = 0;
    }
    segs.push({ st: { ...st }, from, to: nachher.xp });
    let i = 0, t0 = performance.now();
    const tick = (now: number) => {
      if (this.disposed || this.xpDone) return;
      const seg = segs[i];
      const need = this.need(seg.st);
      const dur = 250 + 900 * Math.min(1, Math.abs(seg.to - seg.from) / need);
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      this.paintBar(seg.st, seg.from + (seg.to - seg.from) * e);
      if (k >= 1) {
        i++;
        if (i >= segs.length) { this.finishXp(); return; }
        this.bar!.label.classList.remove("hop"); void this.bar!.label.offsetWidth; this.bar!.label.classList.add("hop");
        t0 = now;
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private finishXp(): void {
    if (this.xpDone) return;
    this.xpDone = true;
    cancelAnimationFrame(this.raf);
    this.paintBar(this.o.reward.stufen.nachher, this.o.reward.stufen.nachher.xp);
    if (this.o.reward.stufen.schritte.length) this.timers.push(setTimeout(() => this.showLevelUp(), calm() ? 0 : 450));
  }

  // ---------- Kerne & Zähler ----------

  private coreCard(): HTMLElement {
    const r = this.o.report;
    const myId = this.o.coop?.me;
    const me = (myId && r.spieler.find((p) => p.id === myId)) || r.spieler[0];
    const st = r.stats;
    const built = Object.values(st.gebaut).reduce((a, b) => a + b, 0);
    const mine = me ? st.beitrag?.[me.id] : undefined;
    return h("section", { class: "rs-core" },
      h("h3", { html: icon("banane") + `<span>${TEXTS.ui.waehrung.kopfErgebnis}</span>` }),
      h("div", { class: "rs-tiles" },
        tile("banane", "Verdient", fmtInt(me?.verdient || 0)),
        tile("verkaufen", "Ausgegeben", fmtInt(me?.ausgegeben || 0)),
        this.o.coop ? tile("senden", "Verteilt / erhalten", `${fmtInt(mine?.gesendet || 0)} / ${fmtInt(mine?.erhalten || 0)}`) : null,
        tile("zahnrad", "Türme gebaut", fmtInt(built)),
        tile("stern", "Upgrades gekauft", fmtInt(st.upgrades)),
        tile("faehigkeit", "Fähigkeiten genutzt", fmtInt(st.faehigkeiten)),
        tile("verkaufen", "Türme verkauft", fmtInt(st.verkauft)),
        st.hindernisse ? tile("natur", "Hindernisse entfernt", fmtInt(st.hindernisse)) : null,
        st.geheilt ? tile("herz", "Herzbaum geheilt", fmtInt(st.geheilt)) : null,
      ),
    );
  }

  // ---------- Koop: Beiträge je Spieler (16.3) ----------

  private teamCard(): HTMLElement | null {
    const co = this.o.coop, r = this.o.report;
    if (!co || r.spieler.length < 1) return null;
    const rows = r.spieler.map((p) => {
      const mine = r.tuerme.filter((t) => (t.owner || t.placer) === p.id);
      const b = r.stats.beitrag?.[p.id];
      return {
        p, look: co.look(p.id),
        schaden: mine.reduce((a, t) => a + t.schaden, 0),
        huellen: mine.reduce((a, t) => a + t.huellen, 0),
        geholfen: b?.geholfen || 0,
        gesendet: b?.gesendet || 0,
      };
    });
    const cols: TeamCol[] = [
      { k: "schaden", label: "Schaden", ic: "explosion" }, { k: "huellen", label: BG.schichten, ic: "platzer" },
      { k: "geholfen", label: "Geholfene Upgrades", ic: "stern" }, { k: "gesendet", label: TEXTS.ui.waehrung.verteilt, ic: "senden" },
    ];
    const table = this.teamTable("Beiträge je Spieler", cols, rows.map(({ p, look, ...n }) => ({ p, look, n })));
    return h("section", { class: "rs-team" }, h("h3", { html: icon("zusammen") + "<span>Beiträge im Team</span>" }), table);
  }

  /** Tabelle mit einer Zeile je Spieler; der Balken zeigt den Anteil am besten Wert der Spalte. */
  private teamTable(aria: string, cols: TeamCol[], rows: { p: { id: string; name: string }; look: { farbe: string; form: Parameters<typeof shapeSvg>[0] } | undefined; n: Record<string, number> }[]): HTMLElement {
    const me = this.o.coop?.me;
    const table = h("div", { class: "tm-grid", attrs: { role: "table", "aria-label": aria } },
      h("div", { class: "tm-row tm-head", attrs: { role: "row" } }, h("span", { attrs: { role: "columnheader" }, text: "Spieler" }), ...cols.map((c) => h("span", { attrs: { role: "columnheader" }, html: icon(c.ic) + `<small>${c.label}</small>` }))),
      ...rows.map((x) => h("div", { class: "tm-row" + (x.p.id === me ? " me" : ""), attrs: { role: "row" }, style: { "--pc": x.look?.farbe || "#B8C0CC" } as Record<string, string> },
        h("span", { class: "tm-who", attrs: { role: "rowheader" }, html: (x.look ? shapeSvg(x.look.form, x.look.farbe) : "") + "<b></b>" }),
        ...cols.map((c) => h("span", { class: "tm-cell", attrs: { role: "cell", "aria-label": `${c.label}: ${fmtInt(x.n[c.k])}` } },
          h("i", { class: "tm-bar" + (x.n[c.k] ? "" : " leer"), style: { "--k": (x.n[c.k] / Math.max(1, ...rows.map((r) => r.n[c.k]))).toFixed(4) } }), h("b", { text: compact(x.n[c.k]) }))))),
    );
    table.querySelectorAll(".tm-who b").forEach((el, i) => { el.textContent = rows[i].p.name + (rows[i].p.id === me ? " (du)" : ""); });
    return table;
  }

  // ---------- Bananenplantage (Teil 3, Kapitel 6) ----------

  /** Nur, wenn es in der Partie eine Plantage gab. Solo als Kacheln, im Koop eine Zeile je Spieler. */
  private farmCard(): HTMLElement | null {
    const T = TEXTS.ui.plantage, r = this.o.report, co = this.o.coop, all = r.stats.bananen;
    if (!all || !Object.keys(all).length) return null;
    const kopf = h("h3", { html: icon("banane") + `<span>${T.statKopf}</span>` });
    const cols: TeamCol[] = [
      { k: "geerntet", label: T.statGeerntet, ic: "korb" }, { k: "verdorben", label: T.statVerdorben, ic: "faulbanane" },
      { k: "bank", label: T.statBank, ic: "sparschwein" }, { k: "gold", label: T.statGold, ic: "goldbanane" },
    ];
    if (co) {
      const rows = r.spieler.map((p) => ({ p, look: co.look(p.id), n: { ...(all[p.id] ?? newBananenStat()) } as Record<string, number> }));
      return h("section", { class: "rs-farm rs-team" }, kopf, this.teamTable(T.statAria, cols, rows));
    }
    const ich = r.spieler[0], n = (ich && all[ich.id]) ?? newBananenStat(), summe = n.ertrag + n.bank;
    return h("section", { class: "rs-farm" }, kopf,
      h("div", { class: "rs-tiles" }, ...cols.map((c) => tile(c.ic, c.label, fmtInt(n[c.k as keyof typeof n]))), tile("banane", T.statSumme, fmtInt(summe))),
      ich?.verdient ? h("p", { class: "rs-note", text: fill(T.statAnteil, { n: Math.round((100 * summe) / ich.verdient) }) }) : null);
  }

  // ---------- MVP ----------

  private mvpCard(): HTMLElement | null {
    const m = mvpTower(this.o.report);
    if (!m) return null;
    const def = this.c.tower.get(m.typ);
    if (!def) return null;
    const lv = { A: m.stufen[0], B: m.stufen[1], C: m.stufen[2] };
    const lines = def.platzierSprueche;
    const quote = lines[m.id % lines.length] || "";
    return h("section", { class: "rs-mvp" },
      h("h3", { html: icon("pokal") + "<span>Wertvollster Turm</span>" }),
      h("div", { class: "rs-mvp-body" },
        h("img", { class: "rs-mvp-pic", attrs: { src: towerIconUrl(def, 160, lv), alt: "" } }),
        h("div", {},
          h("p", { class: "rs-bubble", text: quote }),
          h("p", { class: "rs-mvp-name" }, h("b", { text: def.name }), ` · Stufen ${lv.A}-${lv.B}-${lv.C}${m.verkauft ? " · verkauft" : ""}`),
          h("p", { class: "rs-mvp-nums", text: fill(RS.mvpZeile, { schaden: fmtInt(m.schaden), schichten: fmtInt(m.huellen) }) }),
        ),
      ),
    );
  }

  // ---------- Schaden nach Turm (Balken, Top 8) ----------

  private towerCard(): HTMLElement | null {
    const top = rankTowers(this.o.report, 8);
    if (!top.length) return null;
    const max = top[0].schaden || 1;
    const same = new Map<string, number>();
    const rows = top.map((t) => {
      const def = this.c.tower.get(t.typ);
      const n = (same.get(t.typ) || 0) + 1;
      same.set(t.typ, n);
      const dup = top.filter((x) => x.typ === t.typ).length > 1;
      const name = (def?.name || t.typ) + (dup ? ` ${n}` : "");
      return { img: def ? towerIconUrl(def, 48, { A: t.stufen[0], B: t.stufen[1], C: t.stufen[2] }) : "", name, sub: `${t.stufen.join("-")}${t.verkauft ? " · verkauft" : ""}`, value: t.schaden, text: fmtInt(t.schaden), k: t.schaden / max };
    });
    return h("section", { class: "rs-towers" },
      h("h3", { html: icon("zahnrad") + "<span>Schaden nach Turm</span>" }),
      hbars(rows, "Schaden"),
    );
  }

  // ---------- Schaden nach Art (Kreis) ----------

  private artCard(): HTMLElement | null {
    const parts = damageShares(this.o.report, DAMAGE_TYPES);
    if (!parts.length) return null;
    const total = parts.reduce((a, p) => a + p.schaden, 0);
    const R = 56, T = 20, C = 70;
    const svg = s("svg", { viewBox: "0 0 140 140", class: "donut", role: "img", "aria-label": "Schaden nach Art: " + parts.map((p) => `${DMG_NAME[p.art]} ${Math.round(p.anteil * 100)} Prozent`).join(", ") });
    const legend = h("ul", { class: "donut-legend" });
    let a0 = -Math.PI / 2;
    const gap = parts.length > 1 ? 2 / R : 0; // 2 px Oberflächen-Lücke zwischen den Stücken
    const segs: SVGElement[] = [];
    parts.forEach((p, i) => {
      const a1 = a0 + p.anteil * Math.PI * 2;
      const seg = parts.length === 1
        ? s("circle", { cx: C, cy: C, r: R - T / 2, fill: "none", stroke: ART_CHART[p.art], "stroke-width": T })
        : s("path", { d: arcPath(C, C, R, R - T, a0 + gap / 2, Math.max(a0 + gap / 2 + 0.001, a1 - gap / 2)), fill: ART_CHART[p.art] });
      seg.classList.add("donut-seg");
      seg.append(s("title", {}, `${DMG_NAME[p.art]}: ${fmtInt(p.schaden)} (${Math.round(p.anteil * 100)} %)`));
      svg.append(seg);
      segs.push(seg);
      const li = h("li", { attrs: { tabindex: "0" } },
        h("i", { class: "sw", style: { background: ART_CHART[p.art] } }),
        h("span", { class: "dl-ic", html: icon(p.art) }),
        h("span", { class: "dl-name", text: DMG_NAME[p.art] }),
        h("b", { text: fmtInt(p.schaden) }),
        h("small", { text: `${Math.round(p.anteil * 100)} %` }));
      const hl = (on: boolean) => { seg.classList.toggle("hl", on); li.classList.toggle("hl", on); svg.classList.toggle("dim", on); };
      for (const el of [seg, li] as Element[]) {
        el.addEventListener("pointerenter", () => hl(true));
        el.addEventListener("pointerleave", () => hl(false));
      }
      li.addEventListener("focus", () => hl(true));
      li.addEventListener("blur", () => hl(false));
      legend.append(li);
      a0 = a1;
      void i;
    });
    svg.append(s("text", { x: C, y: C - 2, "text-anchor": "middle", class: "donut-total" }, compact(total)), s("text", { x: C, y: C + 14, "text-anchor": "middle", class: "donut-sub" }, "Schaden"));
    return h("section", { class: "rs-arts" },
      h("h3", { html: icon("explosion") + "<span>Schaden nach Art</span>" }),
      h("div", { class: "donut-wrap" }, svg, legend),
    );
  }

  // ---------- Hüllen je Rostling (Top 5) ----------

  private killCard(): HTMLElement | null {
    const top = topKills(this.o.report, 5);
    if (!top.length) return null;
    const max = top[0].n;
    return h("section", { class: "rs-kills" },
      h("h3", { html: icon("platzer") + `<span>${BG.geplatzteSchichten} <b>${fmtInt(this.o.report.stats.huellen)}</b></span>` }),
      hbars(top.map((k) => ({ img: this.o.enemyIcon(k.unit), name: this.c.units.get(k.unit)?.name || k.unit, value: k.n, text: fmtInt(k.n), k: k.n / max })), BG.schichten),
    );
  }

  // ---------- Verlauf (zwei Linien, je eigene Achse) ----------

  private historyCard(): HTMLElement | null {
    const st = this.o.report.stats;
    if (st.lebenProRunde.length < 1) return null;
    return h("section", { class: "rs-history" },
      h("h3", { html: icon("runde") + "<span>Verlauf</span>" }),
      h("div", { class: "rs-two" },
        lineChart("Leben nach jeder Runde", st.lebenProRunde, "var(--viz-life)", "Leben"),
        lineChart(TEXTS.ui.waehrung.imBesitz, st.kerneProRunde, "var(--viz-core)", TEXTS.begriffe.waehrung),
      ),
    );
  }

  // ---------- Durchbrüche ----------

  private leakCard(): HTMLElement {
    const r = this.o.report;
    const causes = leakCauses(this.c, r);
    const head = h("h3", { html: icon("herz") + `<span>${fill(RS.landungenKopf, { n: fmtInt(r.stats.durchbrueche) })}</span>` });
    if (!causes.length) return h("section", { class: "rs-leaks clean" }, head, h("p", { class: "rs-none", text: RS.keineLandung }));
    const n = Math.max(r.ergebnis === "sieg" ? r.runden : r.runde, ...causes.map((x) => x.runde));
    const per = leaksPerRound(r.stats, n);
    const chart = columnChart(per, (i) => {
      const c = causes.find((x) => x.runde === i + 1);
      return c ? `${causeText(this.c, c)}` : "";
    }, new Set(causes.filter((x) => x.grund).map((x) => x.runde - 1)));
    const worst = causes.slice().sort((a, b) => b.leben - a.leben || a.runde - b.runde).slice(0, 3);
    const main = mainCause(causes);
    return h("section", { class: "rs-leaks" }, head,
      main ? h("p", { class: "rs-cause" }, h("span", { html: icon("info") }), h("span", { text: `Am teuersten: Runde ${main.runde}. ${causeText(this.c, main)}.` })) : null,
      chart,
      h("ul", { class: "rs-leak-list" }, ...worst.map((x) => h("li", {},
        h("img", { attrs: { src: this.o.enemyIcon(x.unit), alt: "" } }),
        h("span", {}, h("b", { text: `Runde ${x.runde}: −${fmtInt(x.leben)} Leben. ` }), causeText(this.c, x))))),
    );
  }

  // ---------- Bosse & Wächter ----------

  private bossCard(): HTMLElement | null {
    const list = this.o.report.stats.bossZeiten;
    if (!list.length) return null;
    return h("section", { class: "rs-bosses" },
      h("h3", { html: icon("boss") + "<span>Boss-Zeiten</span>" }),
      h("ul", { class: "rs-boss-list" }, ...list.map((b) => h("li", {},
        h("img", { attrs: { src: this.o.enemyIcon(b.unit), alt: "" } }),
        h("span", {}, h("b", { text: this.c.units.get(b.unit)?.name || b.unit }), h("small", { text: `Runde ${b.runde}` })),
        h("b", { class: "rs-boss-t", text: `${fmtInt(b.sek)} s` })))),
    );
  }

  // ---------- Level-Up ----------

  private showLevelUp(): void {
    if (this.disposed || this.overlay) return;
    const st = this.o.reward.stufen;
    const last = st.schritte[st.schritte.length - 1];
    const unlocks: Unlock[] = st.schritte.flatMap((x) => x.unlocks);
    const reachedMaster = last.meister > st.vorher.meister && last.level >= profile.pr.maxLevel && st.vorher.level >= profile.pr.maxLevel;
    const title = reachedMaster ? `Meisterstufe ${last.meister}!` : `Level ${last.level}!`;
    const cv = h("canvas", { class: "lvl-confetti", attrs: { "aria-hidden": "true" } });
    const gifts = h("div", { class: "lvl-gifts" });
    unlocks.forEach((u, i) => {
      const pic = u.kind === "turm" ? h("img", { attrs: { src: towerIconUrl(this.c.tower.get(u.id)!, 96), alt: "" } }) : h("span", { class: "wb-glyph big", html: icon(u.kind === "karte" ? "karte" : "flagge"), style: { "--gc": "#FFE08A" } });
      const g = h("div", { class: "gift", style: { "--d": `${0.35 + i * 0.35}s` } },
        h("span", { class: "gift-box", html: icon("geschenk") }),
        h("span", { class: "gift-in" }, pic, h("b", { text: unlockLabel(this.c, u) }), h("small", { text: "NEU" })));
      gifts.append(g);
    });
    const close = button("big-btn primary", icon("weiter") + "<span>Weiter</span>", () => this.closeLevelUp());
    const card = h("div", { class: "card lvl-card pop", attrs: { role: "dialog", "aria-modal": "true", "aria-label": title } },
      h("p", { class: "lvl-kicker", text: reachedMaster ? masterTitle(profile.pr, last.meister) : "Aufgestiegen" }),
      h("h2", { class: "lvl-title", text: title }),
      h("div", { class: "lvl-ranka" }, h("div", { class: "rs-ranka", html: rankaSvg() }), h("p", { class: "rs-bubble", text: rankaLine(this.c, unlocks, reachedMaster ? last.meister : 0) })),
      unlocks.length ? gifts : null,
      h("div", { class: "card-btns" }, close),
    );
    this.overlay = h("div", { class: "lvl-up" + (calm() ? " still" : "") }, cv, card);
    this.overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.el.append(this.overlay);
    close.focus();
    if (!calm()) confetti(cv);
    // Fanfare, dann für jedes Geschenk ein Glitzern, sobald es aufgeht
    audio.play("ui_levelup");
    unlocks.forEach((_, i) => this.timers.push(setTimeout(() => audio.play("ui_freischaltung"), (0.65 + i * 0.35) * 1000 + 600)));
  }

  private closeLevelUp(): void {
    this.overlay?.remove();
    this.overlay = null;
    (this.el.querySelector(".rs-actions .primary") as HTMLElement | null)?.focus({ preventScroll: true });
  }

  // ---------- Teilen ----------

  private async share(): Promise<void> {
    const cv = await this.shareCanvas();
    const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, "image/png"));
    if (!blob) { this.say("Das Bild konnte nicht erstellt werden."); return; }
    const file = new File([blob], "lianenwerk-statistik.png", { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
      try { await nav.share({ files: [file], title: "Lianenwerk", text: `${TITLES[this.o.end]} ${this.o.mapName} (${this.o.modeName})` }); this.say("Geteilt."); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    const url = URL.createObjectURL(blob);
    const a = h("a", { attrs: { href: url, download: "lianenwerk-statistik.png" } });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    this.say("Bild gespeichert: lianenwerk-statistik.png");
  }

  private say(t: string): void {
    this.status.textContent = t;
    const toast = h("div", { class: "rs-toast", text: t });
    this.el.append(toast);
    setTimeout(() => toast.remove(), 2600);
  }

  /** Bildfassung 1080 × 1350 (4:5): Kopf, vier Kacheln, MVP, Top-5-Schaden, XP. */
  async shareCanvas(): Promise<HTMLCanvasElement> {
    try { await document.fonts?.load("700 40px Fredoka"); } catch { /* Ersatzschrift */ }
    const W = 1080, H = 1350;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d")!;
    const r = this.o.report;
    const ink = "#2B2D42", sub = "#5C5F77";
    const F = (w: number, px: number) => `${w} ${px}px Fredoka, ui-rounded, system-ui, sans-serif`;
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#fffdf6"); grad.addColorStop(1, "#F6E7C8");
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.strokeStyle = ink; g.lineWidth = 10;
    rr(g, 20, 20, W - 40, H - 40, 48); g.stroke();
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.fillStyle = "#1B7F4C"; g.font = F(700, 64); g.fillText("Lianenwerk", W / 2, 120);
    g.fillStyle = this.o.end === "sieg" ? "#137a45" : "#b3261e"; g.font = F(700, 88); g.fillText(TITLES[this.o.end], W / 2, 230);
    g.fillStyle = sub; g.font = F(500, 40); g.fillText(`${this.o.mapName} · ${this.o.modeName}`, W / 2, 292);
    const tiles: [string, string][] = [
      ["Runde", `${r.ergebnis === "sieg" ? r.runden : r.runde} / ${r.runden}`],
      ["Dauer", fmtDuration(this.o.playTime)],
      ["Leben", `${r.leben} / ${r.startLeben}`],
      [BG.schichten, fmtInt(r.stats.huellen)],
    ];
    tiles.forEach(([l, v], i) => {
      const x = 80 + (i % 2) * 470, y = 340 + Math.floor(i / 2) * 170;
      g.fillStyle = "#FFF6E5"; rr(g, x, y, 450, 150, 28); g.fill();
      g.strokeStyle = ink; g.lineWidth = 5; g.stroke();
      g.fillStyle = sub; g.font = F(500, 34); g.textAlign = "left"; g.fillText(l, x + 32, y + 54);
      g.fillStyle = ink; g.font = F(700, 58); g.fillText(v, x + 32, y + 118);
    });
    const mvp = mvpTower(r);
    const def = mvp ? this.c.tower.get(mvp.typ) : undefined;
    if (mvp && def) {
      const y = 700;
      g.save(); g.translate(80, y); drawTowerIcon(g, def, 200, { A: mvp.stufen[0], B: mvp.stufen[1], C: mvp.stufen[2] }); g.restore();
      g.textAlign = "left";
      g.fillStyle = sub; g.font = F(500, 32); g.fillText("Wertvollster Turm", 310, y + 60);
      g.fillStyle = ink; g.font = F(700, 52); g.fillText(def.name, 310, y + 120);
      g.fillStyle = sub; g.font = F(500, 34); g.fillText(fill(RS.mvpZeile, { schaden: fmtInt(mvp.schaden), schichten: fmtInt(mvp.huellen) }), 310, y + 170);
    }
    const top = rankTowers(r, 5);
    const max = top[0]?.schaden || 1;
    if (top.length) { g.textAlign = "left"; g.fillStyle = sub; g.font = F(500, 32); g.fillText("Schaden nach Turm", 80, 945); }
    const seen = new Map<string, number>();
    top.forEach((t, i) => {
      const y = 965 + i * 58;
      const n = (seen.get(t.typ) || 0) + 1;
      seen.set(t.typ, n);
      const name = (this.c.tower.get(t.typ)?.name || t.typ) + (top.filter((x) => x.typ === t.typ).length > 1 ? ` ${n}` : "");
      g.textAlign = "left"; g.fillStyle = ink; g.font = F(500, 30); g.fillText(name, 80, y + 30);
      const bw = 420 * (t.schaden / max);
      g.fillStyle = "#1B7F4C"; rr(g, 470, y + 6, Math.max(8, bw), 28, 6); g.fill();
      g.fillStyle = ink; g.font = F(600, 30); g.fillText(fmtInt(t.schaden), 470 + Math.max(8, bw) + 14, y + 30);
    });
    const p = profile.value;
    g.textAlign = "center"; g.fillStyle = ink; g.font = F(600, 38);
    g.fillText(`${p.name} · Level ${p.level} · +${fmtInt(this.o.reward.xp.gesamt)} XP`, W / 2, H - 70);
    return cv;
  }

  dispose(): void {
    this.disposed = true;
    for (const t of this.timers) clearTimeout(t);
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

// ---------- Bausteine ----------

function tile(ic: string, label: string, value: string): HTMLElement {
  return h("div", { class: "rs-tile" }, h("span", { class: "rs-tile-ic", html: icon(ic) }), h("small", { text: label }), h("b", { text: value }));
}

/** Waagrechte Balken, nach Größe sortiert, ein Farbton; Wert am Balkenende. */
function hbars(rows: { img: string; name: string; sub?: string; value: number; text: string; k: number }[], what: string): HTMLElement {
  return h("ol", { class: "hb", attrs: { "aria-label": what } }, ...rows.map((r) => h("li", { class: "hb-row", attrs: { "aria-label": `${r.name}: ${r.text} ${what}` } },
    h("span", { class: "hb-label" }, r.img ? h("img", { attrs: { src: r.img, alt: "" } }) : null, h("span", {}, h("span", { class: "hb-name", text: r.name }), r.sub ? h("small", { text: r.sub }) : null)),
    h("span", { class: "hb-track" }, h("i", { class: "hb-bar", style: { "--k": r.k.toFixed(4) } }), h("b", { class: "hb-val", text: r.text })),
  )));
}

function arcPath(cx: number, cy: number, ro: number, ri: number, a0: number, a1: number): string {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const p = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  return `M ${p(ro, a0)} A ${ro} ${ro} 0 ${large} 1 ${p(ro, a1)} L ${p(ri, a1)} A ${ri} ${ri} 0 ${large} 0 ${p(ri, a0)} Z`;
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h2: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h2, r);
  g.arcTo(x + w, y + h2, x, y + h2, r);
  g.arcTo(x, y + h2, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Tabellenfassung zu einem Diagramm (umschaltbar). */
function withTable(chart: HTMLElement, caption: string, head: [string, string], rows: [string, string][]): HTMLElement {
  const table = h("div", { class: "rs-tablewrap", attrs: { hidden: "" } },
    h("table", { class: "rs-table" }, h("caption", { class: "sr-only", text: caption }),
      h("thead", {}, h("tr", {}, h("th", { text: head[0], attrs: { scope: "col" } }), h("th", { text: head[1], attrs: { scope: "col" } }))),
      h("tbody", {}, ...rows.map(([a, b]) => h("tr", {}, h("th", { text: a, attrs: { scope: "row" } }), h("td", { text: b }))))));
  const tog = button("rs-tog", icon("menue") + "<span>Tabelle</span>", () => {
    const show = table.hidden;
    table.hidden = !show; chart.hidden = show;
    tog.classList.toggle("on", show);
    tog.setAttribute("aria-pressed", String(show));
    tog.querySelector("span")!.textContent = show ? "Diagramm" : "Tabelle";
  }, "Als Tabelle zeigen");
  tog.setAttribute("aria-pressed", "false");
  return h("div", { class: "rs-chart" }, h("div", { class: "rs-chart-head" }, h("h4", { text: caption }), tog), chart, table);
}

/** Linie mit Fläche, Endpunkt mit Wert, Fadenkreuz und Tooltip (Zeiger und Pfeiltasten). */
function lineChart(caption: string, values: number[], color: string, unit: string): HTMLElement {
  const W = 360, H = 150, L = 40, R = 44, T = 12, B = 24;
  const pw = W - L - R, ph = H - T - B;
  const n = values.length;
  const ymax = niceMax(Math.max(1, ...values));
  const x = (i: number) => L + (n <= 1 ? pw / 2 : (i * pw) / (n - 1));
  const y = (v: number) => T + ph - (v / ymax) * ph;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "lc", role: "img", "aria-label": `${caption}: von ${fmtInt(values[0] ?? 0)} bis ${fmtInt(values[n - 1] ?? 0)} ${unit}, höchstens ${fmtInt(Math.max(...values))}` });
  for (const t of [0, ymax / 2, ymax]) {
    svg.append(s("line", { x1: L, x2: W - R, y1: y(t), y2: y(t), class: "lc-grid" }));
    svg.append(s("text", { x: L - 6, y: y(t) + 4, "text-anchor": "end", class: "lc-tick" }, compact(t)));
  }
  const xt = [...new Set([0, Math.floor((n - 1) / 2), n - 1])].filter((i) => i >= 0);
  for (const i of xt) svg.append(s("text", { x: x(i), y: H - 6, "text-anchor": "middle", class: "lc-tick" }, String(i + 1)));
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  if (n > 1) {
    svg.append(s("path", { d: `M ${x(0)},${T + ph} L ${pts.join(" L ")} L ${x(n - 1)},${T + ph} Z`, class: "lc-area", style: `fill:${color}` }));
    svg.append(s("path", { d: `M ${pts.join(" L ")}`, class: "lc-line", style: `stroke:${color}` }));
  }
  if (n) {
    svg.append(s("circle", { cx: x(n - 1), cy: y(values[n - 1]), r: 4, class: "lc-dot", style: `fill:${color}` }));
    svg.append(s("text", { x: x(n - 1) + 8, y: y(values[n - 1]) + 4, class: "lc-end" }, compact(values[n - 1])));
  }
  const cross = s("line", { y1: T, y2: T + ph, class: "lc-cross", visibility: "hidden" });
  const focus = s("circle", { r: 5, class: "lc-dot", style: `fill:${color}`, visibility: "hidden" });
  const hit = s("rect", { x: L - 8, y: 0, width: pw + 16, height: H, fill: "transparent" });
  svg.append(cross, focus, hit);
  const tip = h("div", { class: "lc-tip", attrs: { hidden: "" } });
  const box = h("div", { class: "lc-box", attrs: { tabindex: "0", "aria-label": `${caption}. Pfeiltasten wählen eine Runde.` } }, svg, tip);
  let cur = -1;
  const show = (i: number) => {
    if (!n) return;
    cur = Math.max(0, Math.min(n - 1, i));
    const cx = x(cur), cy = y(values[cur]);
    cross.setAttribute("x1", String(cx)); cross.setAttribute("x2", String(cx)); cross.setAttribute("visibility", "visible");
    focus.setAttribute("cx", String(cx)); focus.setAttribute("cy", String(cy)); focus.setAttribute("visibility", "visible");
    tip.innerHTML = "";
    tip.append(h("b", { text: `${fmtInt(values[cur])} ${unit}` }), h("span", { text: `Runde ${cur + 1}` }));
    tip.hidden = false;
    tip.style.left = ((cx / W) * 100).toFixed(1) + "%";
    tip.classList.toggle("flip", cx > W * 0.65);
  };
  const hide = () => { cur = -1; cross.setAttribute("visibility", "hidden"); focus.setAttribute("visibility", "hidden"); tip.hidden = true; };
  hit.addEventListener("pointermove", (e) => {
    const rc = svg.getBoundingClientRect();
    const sx = ((e.clientX - rc.left) / rc.width) * W;
    show(n <= 1 ? 0 : Math.round(((sx - L) / pw) * (n - 1)));
  });
  hit.addEventListener("pointerleave", hide);
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); show((cur < 0 ? n - 1 : cur) + (e.key === "ArrowRight" ? 1 : -1)); }
    else if (e.key === "Home") { e.preventDefault(); show(0); }
    else if (e.key === "End") { e.preventDefault(); show(n - 1); }
  });
  box.addEventListener("focus", () => show(n - 1));
  box.addEventListener("blur", hide);
  return withTable(box, caption, ["Runde", unit], values.map((v, i) => [String(i + 1), fmtInt(v)]));
}

/** Säulen je Runde (verlorene Leben); Runden mit Eigenschaft als Ursache bekommen eine Marke. */
function columnChart(values: number[], label: (i: number) => string, marked: Set<number>): HTMLElement {
  const W = 360, H = 140, L = 34, R = 10, T = 18, B = 22;
  const pw = W - L - R, ph = H - T - B;
  const n = values.length;
  const ymax = niceMax(Math.max(1, ...values));
  const step = pw / Math.max(1, n);
  const bw = Math.max(1.5, Math.min(24, step - 2));
  const y = (v: number) => T + ph - (v / ymax) * ph;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "cc", role: "img", "aria-label": "Verlorene Leben je Runde" });
  for (const t of [0, ymax / 2, ymax]) {
    svg.append(s("line", { x1: L, x2: W - R, y1: y(t), y2: y(t), class: "lc-grid" }));
    svg.append(s("text", { x: L - 6, y: y(t) + 4, "text-anchor": "end", class: "lc-tick" }, compact(t)));
  }
  const tip = h("div", { class: "lc-tip", attrs: { hidden: "" } });
  for (const i of [...new Set([0, Math.floor((n - 1) / 2), n - 1])]) svg.append(s("text", { x: L + step * (i + 0.5), y: H - 6, "text-anchor": "middle", class: "lc-tick" }, String(i + 1)));
  values.forEach((v, i) => {
    const cx = L + step * (i + 0.5);
    if (v > 0) {
      const top = y(v), hgt = T + ph - top;
      const rad = Math.min(4, bw / 2, hgt);
      svg.append(s("path", { class: "cc-bar", d: `M ${cx - bw / 2} ${T + ph} L ${cx - bw / 2} ${top + rad} Q ${cx - bw / 2} ${top} ${cx - bw / 2 + rad} ${top} L ${cx + bw / 2 - rad} ${top} Q ${cx + bw / 2} ${top} ${cx + bw / 2} ${top + rad} L ${cx + bw / 2} ${T + ph} Z` }));
      if (marked.has(i)) svg.append(s("path", { class: "cc-mark", d: `M ${cx - 4} ${top - 9} L ${cx + 4} ${top - 9} L ${cx} ${top - 3} Z` }));
      const hit = s("rect", { x: cx - step / 2, y: 0, width: step, height: H, fill: "transparent" });
      hit.addEventListener("pointerenter", () => {
        tip.innerHTML = "";
        tip.append(h("b", { text: `−${fmtInt(v)} Leben` }), h("span", { text: `Runde ${i + 1}` }));
        const why = label(i);
        if (why) tip.append(h("span", { text: why }));
        tip.hidden = false;
        tip.style.left = ((cx / W) * 100).toFixed(1) + "%";
        tip.classList.toggle("flip", cx > W * 0.65);
      });
      hit.addEventListener("pointerleave", () => (tip.hidden = true));
      svg.append(hit);
    }
  });
  const legend = marked.size ? h("p", { class: "cc-legend" }, h("i", { class: "cc-mark-key" }), "Eine Eigenschaft (Tarnung, Flieger, Immunität) war das Problem") : null;
  const box = h("div", { class: "lc-box" }, svg, tip, legend);
  return withTable(box, "Verlorene Leben je Runde", ["Runde", "Leben"], values.map((v, i) => [String(i + 1), v ? `−${fmtInt(v)}${label(i) ? " · " + label(i) : ""}` : "0"] as [string, string]).filter(([, b]) => b !== "0"));
}

/** Rankas Kommentar zum Aufstieg. */
function rankaLine(c: Content, unlocks: Unlock[], meister: number): string {
  const A = TEXTS.ranka.aufstieg;
  if (meister > 0) return fill(A.meister, { n: meister });
  const t = unlocks.find((u) => u.kind === "turm");
  if (t) return fill(A.turm, { name: c.tower.get(t.id)?.name || t.id });
  const m = unlocks.find((u) => u.kind === "karte");
  if (m) return fill(A.karte, { name: c.map.get(m.id)?.name || m.id });
  if (unlocks.some((u) => u.kind === "modus")) return A.modus;
  return pickLine(unlocks.length ? "freischaltung" : "levelUp");
}

/** Zufälliger Ranka-Spruch einer Gruppe. */
function pickLine(group: SpruchKey): string {
  const list = TEXTS.ranka.sprueche[group] as string[];
  return list[Math.floor(Math.random() * list.length)];
}

/** Konfetti über dem Level-Up (Canvas, etwa 2,5 s). */
function confetti(cv: HTMLCanvasElement): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth || window.innerWidth, H = cv.clientHeight || window.innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext("2d");
  if (!g) return;
  g.scale(dpr, dpr);
  const cols = ["#FFC93C", "#2FBF71", "#19D3C5", "#FF5C8A", "#9B5DE5", "#E0863C"];
  const ps = Array.from({ length: 140 }, (_, i) => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.38,
    vx: (Math.random() - 0.5) * 9, vy: -6 - Math.random() * 8,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
    w: 6 + Math.random() * 6, hh: 4 + Math.random() * 4, c: cols[i % cols.length],
  }));
  const t0 = performance.now();
  const step = (now: number) => {
    if (!cv.isConnected) return;
    const t = (now - t0) / 1000;
    g.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.vy += 0.28; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - Math.max(0, t - 1.8) / 0.8);
      g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.hh / 2, p.w, p.hh); g.restore();
    }
    if (t < 2.6) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(step);
}
