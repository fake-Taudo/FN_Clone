// HUD in der Partie (13.2): Leben, Kerne, Runde; Pause, Vorlauf, Auto-Start, Info; Los!-Knopf mit Vorschau.
import type { Content } from "@sim/content";
import { fill, tooltip, TEXTS } from "@sim/texts";
import type { BossHud, Hud as HudData } from "@sim/snapshot";
import type { RoundPreview } from "@sim/waves";
import { FAMILY_NAME } from "@sim/waves";
import { balloonChipUrl, enemyIconUrl } from "./sprites";
import { Counter, button, h } from "./dom";
import { icon } from "./icons";
import { DMG_NAME, MOD_NAME } from "./names";

export interface HudActions {
  pause(): void;
  speed(): void;
  auto(): void;
  info(): void;
  start(): void;
}


export class HudView {
  /** Farbenblind-Modus: Muster der Ballon-Chips kräftiger. */
  colorblind = false;
  readonly el: HTMLElement;
  private livesEl: HTMLElement;
  private livesBox: HTMLElement;
  private kerneEl: HTMLElement;
  private kernePill: HTMLElement;
  /** Letzter Bananen-Stand und Zeit des letzten Aufblitzens (Teil 3). */
  private kerneLast = -1;
  private gainAt = -1;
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
  /** Koop (12.2): Nur der Host startet Runden und bestimmt Vorlauf, Pause, Auto-Start; Gäste melden „Bereit“. */
  private role: "solo" | "host" | "gast" = "solo";
  private ready = false;

  constructor(private c: Content, private act: HudActions) {
    this.livesEl = h("b", { class: "num" });
    this.shieldEl = h("small", { class: "lives-shield", attrs: { hidden: "" } });
    this.livesBox = h("div", { class: "pill pill-lives", title: tooltip("leben") }, h("span", { html: icon("herz") }), this.livesEl, this.shieldEl);
    this.kerneEl = h("b", { class: "num" });
    this.kernePill = h("div", { class: "pill pill-kerne", title: tooltip("kerne") }, h("span", { html: icon("banane") }), this.kerneEl);
    this.roundEl = h("b", { class: "num" });
    this.kerne = new Counter(this.kerneEl);
    const tl = h("div", { class: "hud-tl" },
      this.livesBox,
      this.kernePill,
      h("div", { class: "pill pill-round", title: tooltip("runde") }, h("span", { html: icon("runde") }), this.roundEl),
    );
    this.pauseBtn = button("round-btn", icon("pause"), () => act.pause(), tooltip("pause"));
    this.speedBtn = button("round-btn speed", `<span class="spd">×1</span>`, () => act.speed(), tooltip("vorlauf"));
    this.autoBtn = button("round-btn auto", icon("auto"), () => act.auto(), tooltip("autoStart"));
    const infoBtn = button("round-btn", icon("info"), () => act.info(), tooltip("karteninfo"));
    const tr = h("div", { class: "hud-tr" }, this.pauseBtn, this.speedBtn, this.autoBtn, infoBtn);

    this.goLabel = h("span", { class: "go-label", text: "Los!" });
    this.goRing = h("i", { class: "go-ring" });
    this.goBtn = button("go-btn", "", () => act.start(), tooltip("los"));
    this.goBtn.append(this.goRing, h("span", { class: "go-ic", html: icon("weiter") }), this.goLabel);
    this.chipList = h("div", { class: "chip-list" });
    this.chips = h("button", { class: "chips", attrs: { type: "button", "aria-label": tooltip("vorschau") } });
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
      this.bossImmun.innerHTML = b.immun.map((a) => `<span title="${fill(tooltip("immunGegen"), { art: DMG_NAME[a] || a })}">${icon(a)}</span>`).join("");
      this.bossMarks.innerHTML = b.marks.map((m) => `<i style="left:${(m * 100).toFixed(1)}%"></i>`).join("");
      if (fresh) this.bossLagK = 1;
      else { this.bossEl.classList.remove("phase-hit"); void this.bossEl.offsetWidth; this.bossEl.classList.add("phase-hit"); }
    }
    const k = Math.max(0, Math.min(1, b.hp / Math.max(1, b.hpMax)));
    this.bossLagK = Math.max(k, this.bossLagK - 0.006);
    this.bossFill.style.transform = `scaleX(${k})`;
    this.bossLag.style.transform = `scaleX(${this.bossLagK})`;
  }

  setRole(role: "solo" | "host" | "gast"): void {
    if (this.role === role) return;
    this.role = role;
    const guest = role === "gast";
    for (const b of [this.speedBtn, this.autoBtn]) {
      b.classList.toggle("locked", guest);
      b.setAttribute("aria-disabled", String(guest));
    }
    this.speedBtn.title = tooltip(guest ? "vorlaufHost" : "vorlauf");
    this.autoBtn.title = tooltip(guest ? "autoStartHost" : "autoStart");
    this.pauseBtn.title = tooltip(guest ? "menue" : "pause");
    this.last.phase = "";
    this.last.paused = !this.last.paused;
  }

  setReady(on: boolean): void { if (this.ready !== on) { this.ready = on; this.last.phase = ""; this.last.autoT = -1; } }

  update(d: HudData, kerne: number, speed: number, paused: boolean, now: number): void {
    const L = this.last;
    if (L.lives !== d.lives || L.maxLives !== d.maxLives) {
      if (L.lives > d.lives) { this.livesBox.classList.remove("hurt"); void this.livesBox.offsetWidth; this.livesBox.classList.add("hurt"); }
      this.livesEl.textContent = String(d.lives);
      this.livesBox.classList.toggle("low", d.lives <= d.maxLives * 0.25);
      this.livesBox.title = fill(tooltip("lebenDetail"), { n: d.lives, max: d.maxLives });
      L.lives = d.lives; L.maxLives = d.maxLives;
    }
    if (L.shield !== d.heartShield) {
      L.shield = d.heartShield;
      this.shieldEl.hidden = d.heartShield <= 0;
      this.shieldEl.textContent = "+" + d.heartShield;
      this.shieldEl.title = fill(tooltip("schild"), { n: d.heartShield });
    }
    this.updateBoss(d.boss);
    if (L.round !== d.round || L.rounds !== d.rounds) { this.roundEl.textContent = `${d.round}/${d.rounds}`; L.round = d.round; L.rounds = d.rounds; }
    if (this.kerneLast >= 0 && kerne > this.kerneLast && now - this.gainAt > 0.35) { this.gainAt = now; this.blink("gain"); }
    this.kerneLast = kerne;
    this.kerne.set(kerne, now);
    this.kerne.update(now);
    if (L.speed !== speed) { this.speedBtn.querySelector(".spd")!.textContent = "×" + speed; L.speed = speed; this.speedBtn.classList.toggle("on", speed > 1); }
    if (L.paused !== paused) { this.pauseBtn.innerHTML = icon(this.role === "gast" ? "menue" : paused ? "weiter" : "pause"); L.paused = paused; }
    if (L.auto !== d.autoStart) { this.autoBtn.classList.toggle("on", d.autoStart); L.auto = d.autoStart; }
    // Los!-Knopf: in der Bauphase Start, im Kampf Vorlauf-Anzeige
    const guest = this.role === "gast";
    const phaseKey = d.phase + ":" + speed + ":" + this.role + ":" + this.ready;
    const idle = guest ? (this.ready ? "Bereit ✓" : "Bereit?") : "Los!";
    if (L.phase !== phaseKey) {
      const first = L.phase === "";
      L.phase = phaseKey;
      const fight = d.phase === "kampf";
      // 4.5: Start-Knopf wird zum Vorlauf-Knopf (Morph) und zurück
      if (!first && this.goBtn.classList.contains("fight") !== fight) {
        this.goBtn.classList.remove("morph"); void this.goBtn.offsetWidth; this.goBtn.classList.add("morph");
      }
      this.goBtn.classList.toggle("fight", fight);
      this.goBtn.classList.toggle("done", d.phase === "sieg" || d.phase === "niederlage");
      this.goBtn.classList.toggle("guest", guest);
      this.goBtn.classList.toggle("is-ready", guest && this.ready && !fight);
      this.goLabel.textContent = fight ? "×" + speed : idle;
      this.goBtn.querySelector(".go-ic")!.innerHTML = icon(fight ? "vorlauf" : guest ? "haken" : "weiter");
      this.goBtn.title = guest
        ? tooltip(fight ? "vorlaufHost" : "losGast")
        : tooltip(fight ? "vorlaufWechseln" : "los");
    }
    const autoT = d.phase === "bau" && d.autoStart ? d.autoStartT : 0;
    if (Math.abs(L.autoT - autoT) > 0.02) {
      L.autoT = autoT;
      const k = autoT > 0 ? autoT / 4 : 0;
      this.goRing.style.setProperty("--k", String(k));
      this.goRing.classList.toggle("on", autoT > 0);
      if (d.phase === "bau") this.goLabel.textContent = autoT > 0 && !guest ? String(Math.ceil(autoT)) : idle;
    }
    const pv = d.phase === "kampf" ? d.preview : d.preview;
    const key = pv ? `${d.round}:${d.phase}` : "";
    if (L.previewKey !== key) { L.previewKey = key; this.renderPreview(pv, d.round, d.phase === "kampf"); }
  }

  jumpKerne(v: number): void { this.kerne.jump(v); this.kerneLast = v; }

  /** Bananen-Pille: „gain“ blitzt beim Verdienen golden auf, „arm“ blinkt rot, wenn sie nicht reichen. */
  private blink(cls: "gain" | "arm"): void {
    const c = this.kernePill.classList;
    if (cls === "gain" && c.contains("arm")) return;
    c.remove("gain", "arm"); void this.kernePill.offsetWidth; c.add(cls);
  }
  denied(): void {
    this.blink("arm");
    setTimeout(() => this.kernePill.classList.remove("arm"), 700);
  }

  /** Kleines Bild eines Rostlings (Daten-URL, zwischengespeichert). */
  enemyIcon(id: string): string { return enemyIconUrl(this.c, id); }

  private renderPreview(pv: RoundPreview | null, round: number, running: boolean): void {
    this.chips.innerHTML = "";
    this.chipList.innerHTML = "";
    if (!pv) { this.chips.hidden = true; return; }
    this.chips.hidden = false;
    const add = (html: string, title: string, cls = "") => this.chips.append(h("span", { class: "chip " + cls, html, title }));
    const top = pv.typen.slice().sort((a, b) => b.anzahl - a.anzahl).slice(0, 3);
    // Außenfarbe der Ballons dieser Runde (Teil 2, 5.2 Punkt 5)
    for (const t of top) add(`<img alt="" src="${balloonChipUrl(this.c, t.id, 48, this.colorblind)}"><b>${t.anzahl}</b>`, this.c.units.get(t.id)?.name || t.id);
    if (pv.boss) add(icon("boss"), "Boss!", "warn");
    else if (pv.waechter) add(icon("waechter"), "Wächter", "warn");
    if (pv.flieger) add(icon("flieger"), "Flieger");
    if (pv.getarnt) add(icon("getarnt"), "Getarnte");
    if (pv.immun.length) add(icon("immun"), "Immunitäten: " + pv.immun.map((x) => DMG_NAME[x]).join(", "), "warn");
    if (pv.spezial) add(icon("spezial"), "Spezialrunde: " + FAMILY_NAME[pv.spezial]);
    // Aufgeklappte Liste
    this.chipList.append(h("div", { class: "cl-head", text: fill(running ? TEXTS.ui.hud.vorschauDiese : TEXTS.ui.hud.vorschauNaechste, { runde: round, n: pv.count }) }));
    for (const t of pv.typen) {
      this.chipList.append(h("div", { class: "cl-row" }, h("img", { attrs: { src: balloonChipUrl(this.c, t.id, 48, this.colorblind), alt: "" } }), h("span", { text: this.c.units.get(t.id)?.name || t.id }), h("b", { text: "×" + t.anzahl })));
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
