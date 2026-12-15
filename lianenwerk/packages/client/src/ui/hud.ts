// HUD in der Partie (13.2): Leben, Kerne, Runde; Pause, Vorlauf, Auto-Start, Info; Los!-Knopf mit Vorschau.
import type { Content } from "@sim/content";
import type { BossHud, Hud as HudData } from "@sim/snapshot";
import type { RoundPreview } from "@sim/waves";
import { FAMILY_NAME } from "@sim/waves";
import { drawEnemy } from "../render/enemyArt";
import { CELL } from "../render/art";
import { Counter, button, h } from "./dom";
import { icon } from "./icons";

export interface HudActions {
  pause(): void;
  speed(): void;
  auto(): void;
  info(): void;
  start(): void;
}

const MOD_NAME: Record<string, string> = { getarnt: "Getarnt", regenerierend: "Regenerierend", gedaempft: "Gedämpft", elite: "Elite" };
const DMG_NAME: Record<string, string> = { stich: "Stich", wucht: "Wucht", energie: "Energie", hitze: "Hitze", frost: "Frost", saeure: "Säure", explosion: "Explosion", natur: "Natur" };

export class HudView {
  readonly el: HTMLElement;
  private livesEl: HTMLElement;
  private livesBox: HTMLElement;
  private kerneEl: HTMLElement;
  private roundEl: HTMLElement;
  private speedBtn: HTMLButtonElement;
  private pauseBtn: HTMLButtonElement;
  private autoBtn: HTMLButtonElement;
  private goBtn: HTMLButtonElement;
  private goLabel: HTMLElement;
  private goRing: HTMLElement;
  private chips: HTMLElement;
  private chipList: HTMLElement;
  private kerne: Counter;
  private shieldEl: HTMLElement;
  private bossEl: HTMLElement;
  private bossName: HTMLElement;
  private bossPhase: HTMLElement;
  private bossFill: HTMLElement;
  private bossLag: HTMLElement;
  private bossMarks: HTMLElement;
  private bossImmun: HTMLElement;
  private bossKey = "";
  private bossLagK = 1;
  private last = { lives: -1, maxLives: -1, shield: -1, round: -1, rounds: -1, phase: "", speed: -1, paused: false, auto: false, previewKey: "", autoT: -1 };
  private iconCache = new Map<string, string>();

  constructor(private c: Content, private act: HudActions) {
    this.livesEl = h("b", { class: "num" });
    this.shieldEl = h("small", { class: "lives-shield", attrs: { hidden: "" } });
    this.livesBox = h("div", { class: "pill pill-lives", title: "Leben des Herzbaums" }, h("span", { html: icon("herz") }), this.livesEl, this.shieldEl);
    this.kerneEl = h("b", { class: "num" });
    this.roundEl = h("b", { class: "num" });
    this.kerne = new Counter(this.kerneEl);
    const tl = h("div", { class: "hud-tl" },
      this.livesBox,
      h("div", { class: "pill pill-kerne", title: "Kerne" }, h("span", { html: icon("kern") }), this.kerneEl),
      h("div", { class: "pill pill-round", title: "Runde" }, h("span", { html: icon("runde") }), this.roundEl),
    );
    this.pauseBtn = button("round-btn", icon("pause"), () => act.pause(), "Pause (P)");
    this.speedBtn = button("round-btn speed", `<span class="spd">×1</span>`, () => act.speed(), "Vorlauf (F)");
    this.autoBtn = button("round-btn auto", icon("auto"), () => act.auto(), "Auto-Start (A)");
    const infoBtn = button("round-btn", icon("info"), () => act.info(), "Karteninfo");
    const tr = h("div", { class: "hud-tr" }, this.pauseBtn, this.speedBtn, this.autoBtn, infoBtn);

    this.goLabel = h("span", { class: "go-label", text: "Los!" });
    this.goRing = h("i", { class: "go-ring" });
    this.goBtn = button("go-btn", "", () => act.start(), "Runde starten (Leertaste)");
    this.goBtn.append(this.goRing, h("span", { class: "go-ic", html: icon("weiter") }), this.goLabel);
    this.chipList = h("div", { class: "chip-list" });
    this.chips = h("button", { class: "chips", attrs: { type: "button", "aria-label": "Rundenvorschau" } });
    this.chips.addEventListener("click", (e) => { e.stopPropagation(); this.chipList.classList.toggle("open"); });
    const bl = h("div", { class: "hud-bl" }, this.goBtn, h("div", { class: "chip-wrap" }, this.chips, this.chipList));
    this.bossName = h("b", { class: "bb-name" });
    this.bossPhase = h("span", { class: "bb-phase" });
    this.bossFill = h("i", { class: "bb-fill" });
    this.bossLag = h("i", { class: "bb-lag" });
    this.bossMarks = h("span", { class: "bb-marks" });
    this.bossImmun = h("span", { class: "bb-immun" });
    this.bossEl = h("div", { class: "boss-bar", attrs: { hidden: "", role: "status", "aria-live": "polite" } },
      h("div", { class: "bb-head" }, h("span", { class: "bb-ic" }), this.bossName, this.bossPhase, this.bossImmun),
      h("div", { class: "bb-track" }, this.bossLag, this.bossFill, this.bossMarks));
    this.el = h("div", { class: "hud" }, tl, tr, bl, this.bossEl);
  }

  private updateBoss(b: BossHud | null): void {
    if (!b) { if (!this.bossEl.hidden) { this.bossEl.hidden = true; this.bossKey = ""; } return; }
    this.bossEl.hidden = false;
    const key = b.id + ":" + b.phase + ":" + b.immun.join(",");
    if (key !== this.bossKey) {
      const fresh = !this.bossKey.startsWith(b.id + ":");
      this.bossKey = key;
      this.bossEl.classList.toggle("is-boss", b.kind === "boss");
      this.bossEl.querySelector(".bb-ic")!.innerHTML = icon(b.kind === "boss" ? "boss" : "waechter");
      this.bossName.textContent = b.name;
      this.bossPhase.textContent = b.phaseName ? `Phase ${b.phase + 1}: ${b.phaseName}` : "";
      this.bossImmun.innerHTML = b.immun.map((a) => `<span title="Immun gegen ${DMG_NAME[a] || a}">${icon(a)}</span>`).join("");
      this.bossMarks.innerHTML = b.marks.map((m) => `<i style="left:${(m * 100).toFixed(1)}%"></i>`).join("");
      if (fresh) this.bossLagK = 1;
      else { this.bossEl.classList.remove("phase-hit"); void this.bossEl.offsetWidth; this.bossEl.classList.add("phase-hit"); }
    }
    const k = Math.max(0, Math.min(1, b.hp / Math.max(1, b.hpMax)));
    this.bossLagK = Math.max(k, this.bossLagK - 0.006);
    this.bossFill.style.transform = `scaleX(${k})`;
    this.bossLag.style.transform = `scaleX(${this.bossLagK})`;
  }

  update(d: HudData, kerne: number, speed: number, paused: boolean, now: number): void {
    const L = this.last;
    if (L.lives !== d.lives || L.maxLives !== d.maxLives) {
      if (L.lives > d.lives) { this.livesBox.classList.remove("hurt"); void this.livesBox.offsetWidth; this.livesBox.classList.add("hurt"); }
      this.livesEl.textContent = String(d.lives);
      this.livesBox.classList.toggle("low", d.lives <= d.maxLives * 0.25);
      this.livesBox.title = `Leben des Herzbaums: ${d.lives} von höchstens ${d.maxLives}`;
      L.lives = d.lives; L.maxLives = d.maxLives;
    }
    if (L.shield !== d.heartShield) {
      L.shield = d.heartShield;
      this.shieldEl.hidden = d.heartShield <= 0;
      this.shieldEl.textContent = "+" + d.heartShield;
      this.shieldEl.title = `Schild: fängt die nächsten ${d.heartShield} Leben ab`;
    }
    this.updateBoss(d.boss);
    if (L.round !== d.round || L.rounds !== d.rounds) { this.roundEl.textContent = `${d.round}/${d.rounds}`; L.round = d.round; L.rounds = d.rounds; }
    this.kerne.set(kerne, now);
    this.kerne.update(now);
    if (L.speed !== speed) { this.speedBtn.querySelector(".spd")!.textContent = "×" + speed; L.speed = speed; this.speedBtn.classList.toggle("on", speed > 1); }
    if (L.paused !== paused) { this.pauseBtn.innerHTML = icon(paused ? "weiter" : "pause"); L.paused = paused; }
    if (L.auto !== d.autoStart) { this.autoBtn.classList.toggle("on", d.autoStart); L.auto = d.autoStart; }
    // Los!-Knopf: in der Bauphase Start, im Kampf Vorlauf-Anzeige
    const phaseKey = d.phase + ":" + speed;
    if (L.phase !== phaseKey) {
      L.phase = phaseKey;
      const fight = d.phase === "kampf";
      this.goBtn.classList.toggle("fight", fight);
      this.goBtn.classList.toggle("done", d.phase === "sieg" || d.phase === "niederlage");
      this.goLabel.textContent = fight ? "×" + speed : "Los!";
      this.goBtn.querySelector(".go-ic")!.innerHTML = icon(fight ? "vorlauf" : "weiter");
      this.goBtn.title = fight ? "Vorlauf wechseln (F)" : "Runde starten (Leertaste)";
    }
    const autoT = d.phase === "bau" && d.autoStart ? d.autoStartT : 0;
    if (Math.abs(L.autoT - autoT) > 0.02) {
      L.autoT = autoT;
      const k = autoT > 0 ? autoT / 4 : 0;
      this.goRing.style.setProperty("--k", String(k));
      this.goRing.classList.toggle("on", autoT > 0);
      if (d.phase === "bau") this.goLabel.textContent = autoT > 0 ? String(Math.ceil(autoT)) : "Los!";
    }
    const pv = d.phase === "kampf" ? d.preview : d.preview;
    const key = pv ? `${d.round}:${d.phase}` : "";
    if (L.previewKey !== key) { L.previewKey = key; this.renderPreview(pv, d.round, d.phase === "kampf"); }
  }

  jumpKerne(v: number): void { this.kerne.jump(v); }

  private enemyIcon(id: string): string {
    let url = this.iconCache.get(id);
    if (url) return url;
    const u = this.c.units.get(id);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 72;
    const cc = cv.getContext("2d")!;
    if (u) {
      const optik = u.kind === "rostling" ? this.c.enemy.get(id)!.optik : u.kind === "waechter" ? this.c.guardians.find((g) => g.id === id)!.optik : this.c.bosses.find((b) => b.id === id)!.optik;
      const size = u.radius * CELL;
      const sc = 72 / (size * 4.2);
      cc.setTransform(sc, 0, 0, sc, 36, 72 * 0.64);
      drawEnemy(cc, { id, form: optik.form, color: optik.farbe, size, flying: u.fliegend, kind: u.kind }, 0);
    }
    url = cv.toDataURL();
    this.iconCache.set(id, url);
    return url;
  }

  private renderPreview(pv: RoundPreview | null, round: number, running: boolean): void {
    this.chips.innerHTML = "";
    this.chipList.innerHTML = "";
    if (!pv) { this.chips.hidden = true; return; }
    this.chips.hidden = false;
    const add = (html: string, title: string, cls = "") => this.chips.append(h("span", { class: "chip " + cls, html, title }));
    const top = pv.typen.slice().sort((a, b) => b.anzahl - a.anzahl).slice(0, 3);
    for (const t of top) add(`<img alt="" src="${this.enemyIcon(t.id)}"><b>${t.anzahl}</b>`, this.c.units.get(t.id)?.name || t.id);
    if (pv.boss) add(icon("boss"), "Boss!", "warn");
    else if (pv.waechter) add(icon("waechter"), "Wächter", "warn");
    if (pv.flieger) add(icon("flieger"), "Flieger");
    if (pv.getarnt) add(icon("getarnt"), "Getarnte");
    if (pv.immun.length) add(icon("immun"), "Immunitäten: " + pv.immun.map((x) => DMG_NAME[x]).join(", "), "warn");
    if (pv.spezial) add(icon("spezial"), "Spezialrunde: " + FAMILY_NAME[pv.spezial]);
    // Aufgeklappte Liste
    this.chipList.append(h("div", { class: "cl-head", text: `${running ? "Diese" : "Nächste"} Runde ${round}: ${pv.count} Rostlinge` }));
    for (const t of pv.typen) {
      this.chipList.append(h("div", { class: "cl-row" }, h("img", { attrs: { src: this.enemyIcon(t.id), alt: "" } }), h("span", { text: this.c.units.get(t.id)?.name || t.id }), h("b", { text: "×" + t.anzahl })));
    }
    const notes: string[] = [];
    if (pv.boss) notes.push("Boss: " + (this.c.units.get(pv.boss)?.name || pv.boss));
    if (pv.waechter) notes.push("Wächter: " + (this.c.units.get(pv.waechter)?.name || pv.waechter));
    if (pv.flieger) notes.push("Flieger dabei");
    if (pv.getarnt) notes.push("Getarnte dabei – Erkennung nötig");
    if (pv.immun.length) notes.push("Immun gegen " + pv.immun.map((x) => DMG_NAME[x]).join(", "));
    if (pv.modifikatoren.length) notes.push("Modifikatoren: " + pv.modifikatoren.map((m) => MOD_NAME[m]).join(", "));
    if (pv.spezial) notes.push("Spezialrunde: " + FAMILY_NAME[pv.spezial]);
    for (const n of notes) this.chipList.append(h("div", { class: "cl-note", text: n }));
  }

  closePreview(): void { this.chipList.classList.remove("open"); }
}
