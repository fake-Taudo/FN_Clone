// HUD in der Partie (Teil 4, 7.4): Leben und Bananen links, Runde, Menü, Info und Vorschau rechts; Mitteilungen in der Mitte.
// Alles steht ohne Tafel direkt auf dem Feld, damit möglichst viel Karte frei bleibt.
// Die Start-Gruppe (Los!/Vorlauf und Auto) gehört ebenfalls hierher, sitzt aber unten in der Leiste (`startGruppe`).
import type { Content } from "@sim/content";
import { fill, tooltip, TEXTS } from "@sim/texts";
import type { BossHud, Hud as HudData } from "@sim/snapshot";
import type { RoundPreview } from "@sim/waves";
import type { ModId } from "@sim/balance";
import { balloonChipUrl, enemyIconUrl } from "./sprites";
import { Counter, button, fmtInt, h, neuStarten } from "./dom";
import { icon } from "./icons";
import { DMG_NAME, MOD_NAME, joinDe } from "./names";

const T = TEXTS.ui.partie;

export interface HudActions {
  /** Menü-Taste: pausiert und öffnet das Pause-Menü. */
  pause(): void;
  auto(): void;
  info(anker: HTMLElement): void;
  /** Rotes X beim Platzieren: den Turm zurück in die Leiste legen. */
  abbruch?(): void;
  start(): void;
}

/** So viele Ballons kommen noch: die auf dem Feld plus die noch nicht erschienenen (Anteil nach Rundenzeit). */
export function nochUebrig(count: number, progress: number, aufDemFeld: number): number {
  return Math.max(0, aufDemFeld) + Math.round(Math.max(0, count) * (1 - Math.max(0, Math.min(1, progress))));
}

/** Zusätze in der Vorschau: Symbol und Erklärung. */
const ZUSATZ_ICON: Record<ModId, string> = { camo: "getarnt", regrow: "regrow", fortified: "fortified" };
const ZUSATZ_TEXT: Record<ModId, string> = { camo: T.getarnt, regrow: T.regrow, fortified: T.fortified };

export class HudView {
  /** Farbenblind-Modus: Muster der Ballon-Chips kräftiger. */
  colorblind = false;
  readonly el: HTMLElement;
  /** Los!/Vorlauf und Auto-Schalter; hängt in der Bauleiste. */
  readonly startGruppe: HTMLElement;
  /** Linke Spalte unter den Pillen (Koop-Spielerleiste). */
  readonly links: HTMLElement;
  /** Rechte Spalte: Runde, Menü, Info und darunter die Vorschau. */
  readonly rechts: HTMLElement;
  /** Mittlere Spalte unter der Anzeige: Boss-Leiste, Ranka-Hinweise und Meldungen. */
  readonly mitte: HTMLElement;
  private livesEl: HTMLElement;
  private livesBox: HTMLElement;
  private kerneEl: HTMLElement;
  private kernePill: HTMLElement;
  /** Letzter Bananen-Stand und Zeit des letzten Aufblitzens (Teil 3). */
  private kerneLast = -1;
  private gainAt = -1;
  private band: HTMLElement;
  private roundEl: HTMLElement;
  private roundsEl: HTMLElement;
  private bandIcon: HTMLElement;
  private bandFill: HTMLElement;
  private pauseBtn: HTMLButtonElement;
  private infoBtn: HTMLButtonElement;
  private abbruchBtn: HTMLButtonElement;
  private autoBtn: HTMLButtonElement;
  private goBtn: HTMLButtonElement;
  private goLabel: HTMLElement;
  private goRing: HTMLElement;
  private chips: HTMLElement;
  private chipText: HTMLElement;
  private chipList: HTMLElement;
  private kerne: Counter;
  private lives: Counter;
  private bossEl: HTMLElement;
  private bossName: HTMLElement;
  private bossStufe: HTMLElement;
  private bossFrist: HTMLElement;
  private bossLage: HTMLElement;
  private bossSchild: HTMLElement;
  private bossHitze: HTMLElement;
  private bossFill: HTMLElement;
  private bossLag: HTMLElement;
  private bossMarks: HTMLElement;
  private bossImmun: HTMLElement;
  private bossKey = "";
  private bossLagK = 1;
  private zahlenAt = -1;
  private last = { lives: -1, maxLives: -1, round: -1, rounds: -1, phase: "", paused: false, auto: null as boolean | null, previewKey: "", autoT: -1, noch: -1, fort: -1, art: "" };
  /** Koop (12.2): Nur der Host startet Runden und bestimmt Vorlauf, Pause, Auto-Start; Gäste melden „Bereit“. */
  private role: "solo" | "host" | "gast" = "solo";
  private ready = false;
  private kreditEl: HTMLElement;
  private schulden = 0;

  constructor(private c: Content, act: HudActions) {
    this.livesEl = h("b", { class: "num" });
    this.livesBox = h("div", { class: "pill pill-lives", title: tooltip("leben") }, h("span", { html: icon("herz") }), this.livesEl);
    this.kerneEl = h("b", { class: "num" });
    this.kreditEl = h("small", { class: "kredit", attrs: { hidden: "" } });
    this.kernePill = h("div", { class: "pill pill-kerne", title: tooltip("kerne") }, h("span", { html: icon("banane") }), this.kerneEl, this.kreditEl);
    this.kerne = new Counter(this.kerneEl);
    this.lives = new Counter(this.livesEl);
    this.links = h("div", { class: "hud-tl" }, h("div", { class: "hud-pillen" }, this.livesBox, this.kernePill));

    this.roundEl = h("b", { class: "num" });
    this.roundsEl = h("span", { class: "rb-von" });
    this.bandIcon = h("span", { class: "rb-ic", html: icon("krone") });
    this.bandFill = h("i");
    this.band = h("div", { class: "rundenband pill-round", title: tooltip("runde"), attrs: { role: "status" } },
      h("span", { class: "rb-wort" }, this.bandIcon, T.runde), h("span", { class: "rb-text" }, this.roundEl, this.roundsEl),
      h("span", { class: "rb-balken", attrs: { "aria-hidden": "true" } }, this.bandFill));
    this.pauseBtn = button("round-btn menue-btn", icon("zahnradgrau"), () => act.pause(), tooltip("pause"));
    this.infoBtn = button("round-btn info-btn", icon("info"), () => act.info(this.infoBtn), tooltip("karteninfo"));
    this.abbruchBtn = button("round-btn abbruch-btn", icon("schliessen"), () => act.abbruch?.(), T.abbrechen);

    this.chipText = h("b", { class: "vs-text" });
    this.chips = h("button", { class: "chips", attrs: { type: "button", "aria-label": tooltip("vorschau"), "aria-expanded": "false" } });
    this.chips.addEventListener("click", (e) => { e.stopPropagation(); this.togglePreview(); });
    this.chipList = h("div", { class: "chip-list", attrs: { "data-scroll": "" } });

    this.bossName = h("b", { class: "boss-name" });
    this.bossStufe = h("span", { class: "boss-stufe" });
    this.bossFrist = h("span", { class: "boss-frist" });
    this.bossLage = h("div", { class: "boss-lage" });
    this.bossSchild = h("i", { class: "boss-extra schild", title: T.bossSchild });
    this.bossHitze = h("i", { class: "boss-extra hitze", title: T.bossHitze });
    this.bossFill = h("i", { class: "boss-fill" });
    this.bossLag = h("i", { class: "boss-lag" });
    this.bossMarks = h("span", { class: "boss-marks" });
    this.bossImmun = h("span", { class: "boss-immun" });
    this.bossEl = h("div", { class: "boss-bar", attrs: { hidden: "", role: "status", "aria-live": "polite" } },
      h("div", { class: "boss-head" }, h("span", { class: "boss-ic" }), this.bossName, this.bossStufe, this.bossImmun, this.bossFrist),
      h("div", { class: "boss-balken" }, h("div", { class: "boss-track" }, this.bossLag, this.bossFill), this.bossMarks),
      this.bossSchild, this.bossHitze, this.bossLage);
    this.rechts = h("div", { class: "hud-tr" },
      h("div", { class: "hud-band" }, this.band, this.pauseBtn, this.infoBtn, this.abbruchBtn),
      h("div", { class: "chip-wrap" }, this.chips, this.chipList));
    this.mitte = h("div", { class: "hud-mitte" }, this.bossEl);
    this.el = h("div", { class: "hud" }, this.links, this.rechts, this.mitte);

    this.goLabel = h("span", { class: "go-label", text: T.los });
    this.goRing = h("i", { class: "go-ring" });
    this.goBtn = button("go-btn", "", () => act.start(), tooltip("los"));
    this.goBtn.append(this.goRing, h("span", { class: "go-ic", html: icon("weiter") }), this.goLabel);
    this.autoBtn = button("auto-btn", `<i class="auto-sw" aria-hidden="true"></i><span>${T.auto}</span>`, () => act.auto(), tooltip("autoStart"));
    this.autoBtn.setAttribute("role", "switch");
    this.startGruppe = h("div", { class: "start-gruppe" }, this.goBtn, this.autoBtn);
    this.links.append(this.wirkungen);
  }

  /** Gelber Blitzknopf neben „Start“; ohne Kräfte (Schimpansen, Tutorial) füllt „Start“ die Zeile. */
  setKraefte(knopf: HTMLElement | null): void { this.startGruppe.classList.toggle("mit-kraft", !!knopf); if (knopf) this.startGruppe.prepend(knopf); }

  private wirkungen = h("div", { class: "kr-wirkt", attrs: { hidden: "" } });
  private wirkKey = "";
  /** Laufende Kräfte, Reiche Ernte und Manaschild als kleine Plaketten unter Leben und Bananen. */
  setWirkungen(w: { icon: string; text: string; n: number }[], ernte: boolean, schild: [number, number] | null): void {
    const key = w.map((x) => x.icon + x.n).join() + ernte + (schild ?? "");
    if (key === this.wirkKey) return;
    this.wirkKey = key;
    const K = TEXTS.ui.kraefte, eine = (ic: string, text: string, wert: string, cls = "") => h("span", { class: "kr-plakette " + cls, title: text, attrs: { role: "img", "aria-label": text }, html: icon(ic) + (wert ? `<b>${wert}</b>` : "") });
    this.wirkungen.replaceChildren(...(schild ? [eine("schildzeichen", fill(K.schild, { n: schild[0], max: schild[1] }), String(schild[0]), "schild" + (schild[0] ? "" : " leer"))] : []), ...(ernte ? [eine("k_ernte", K.ernteLaeuft, "")] : []), ...w.map((x) => eine(x.icon, x.text, x.n + " s")));
    this.wirkungen.hidden = !this.wirkungen.children.length;
  }
  schildTreffer(): void { const e = this.wirkungen.querySelector<HTMLElement>(".schild"); if (e) neuStarten(e, "hopp"); }

  private updateBoss(b: BossHud | null, runde: number): void {
    if (!b) { if (!this.bossEl.hidden) { this.bossEl.hidden = true; this.bossKey = ""; } return; }
    this.bossEl.hidden = false;
    const rest = b.frist ? b.frist - runde : -1, boss = b.kind === "boss";
    const key = [b.id, b.phase, b.immun.join(","), rest, b.klasse, b.unverwundbar, b.offen > 0].join(":");
    if (key !== this.bossKey) {
      const fresh = !this.bossKey.startsWith(b.id + ":"), kopf = !fresh && !this.bossKey.startsWith(`${b.id}:${b.phase}:`);
      this.bossKey = key;
      this.bossEl.classList.toggle("is-boss", boss);
      this.bossEl.classList.toggle("sicher", b.unverwundbar);
      this.bossEl.querySelector(".boss-ic")!.innerHTML = icon(boss ? "boss" : "luftschiff");
      this.bossName.textContent = b.name;
      this.bossStufe.textContent = b.stufe ? fill(b.elite ? T.bossElite : T.bossStufe, { n: b.stufe }) : "";
      this.bossFrist.textContent = rest < 0 ? "" : rest === 0 ? T.bossFristLetzte : fill(T.bossFrist, { n: rest });
      this.bossFrist.title = rest > 0 ? fill(T.bossFristAria, { n: rest }) : "";
      this.bossFrist.classList.toggle("knapp", rest >= 0 && rest <= 3);
      const lage = b.unverwundbar ? T.bossSicher : b.offen > 0 ? T.bossOffen : b.klasse ? fill(T.bossKlasse, { gruppe: b.klasse }) : "";
      this.bossLage.textContent = lage;
      this.bossLage.hidden = !lage;
      this.bossLage.classList.toggle("gut", !b.unverwundbar && b.offen > 0);
      this.bossImmun.innerHTML = b.immun.map((a) => `<span title="${fill(tooltip("immunGegen"), { art: DMG_NAME[a] || a })}">${icon(a)}</span>`).join("");
      this.bossMarks.innerHTML = b.marks.map((m, i) => `<i class="${i < b.phase ? "weg" : ""}" style="left:${(m * 100).toFixed(1)}%">${icon("totenkopf")}</i>`).join("");
      if (fresh) this.bossLagK = 1;
      else if (kopf) { neuStarten(this.bossEl, "phase-hit"); }
    }
    const k = Math.max(0, Math.min(1, b.hp / Math.max(1, b.hpMax)));
    this.bossLagK = Math.max(k, this.bossLagK - 0.006);
    this.bossFill.style.transform = `scaleX(${k})`;
    this.bossLag.style.transform = `scaleX(${this.bossLagK})`;
    for (const [el, v] of [[this.bossSchild, b.schild], [this.bossHitze, b.hitze]] as const) {
      el.hidden = v < 0;
      if (v >= 0) el.style.setProperty("--k", String(v));
    }
  }

  setRole(role: "solo" | "host" | "gast"): void {
    if (this.role === role) return;
    this.role = role;
    const guest = role === "gast";
    this.autoBtn.classList.toggle("locked", guest);
    this.autoBtn.setAttribute("aria-disabled", String(guest));
    this.autoBtn.title = tooltip(guest ? "autoStartHost" : "autoStart");
    const t = tooltip(guest ? "menue" : "pause");
    this.pauseBtn.title = t;
    this.pauseBtn.setAttribute("aria-label", t);
    this.last.phase = "";
  }

  setReady(on: boolean): void { if (this.ready !== on) { this.ready = on; this.last.phase = ""; this.last.autoT = -1; } }

  /** Offener Kredit neben den Bananen. */
  setSchulden(n: number): void {
    if (n === this.schulden) return;
    this.schulden = n;
    this.kreditEl.hidden = n <= 0;
    this.kreditEl.textContent = "−" + fmtInt(n);
    this.kreditEl.title = fill(tooltip("kredit"), { n: fmtInt(n) });
  }

  update(d: HudData, kerne: number, speed: number, paused: boolean, now: number): void {
    const L = this.last;
    this.kerne.update(now);
    this.lives.update(now);
    this.updateBoss(d.boss, d.round);
    // Zahlen höchstens zehnmal je Sekunde aus dem Spielzustand lesen (5.6); Bewegungen laufen unabhängig weiter
    if (now - this.zahlenAt < 0.1 && now >= this.zahlenAt && L.phase !== "") return;
    this.zahlenAt = now;
    if (L.lives !== d.lives || L.maxLives !== d.maxLives) {
      if (L.lives > d.lives) { neuStarten(this.livesBox, "hurt"); }
      if (L.lives < 0) this.lives.jump(d.lives); else this.lives.set(d.lives, now);
      this.livesBox.classList.toggle("low", d.lives <= d.maxLives * 0.25);
      this.livesBox.title = fill(tooltip("lebenDetail"), { n: d.lives, max: d.maxLives });
      L.lives = d.lives; L.maxLives = d.maxLives;
    }
    if (L.round !== d.round || L.rounds !== d.rounds) {
      this.roundEl.textContent = String(d.round);
      // Freispiel und Sandkasten haben keine letzte Runde
      this.roundsEl.textContent = d.rounds ? "/" + d.rounds : "";
      this.band.setAttribute("aria-label", fill(d.rounds ? T.rundeAria : T.rundeFreiAria, { n: d.round, max: d.rounds }));
      L.round = d.round; L.rounds = d.rounds;
    }
    if (this.kerneLast >= 0 && kerne > this.kerneLast && now - this.gainAt > 0.35) { this.gainAt = now; this.blink("gain"); }
    this.kerneLast = kerne;
    this.kerne.set(kerne, now);
    if (L.auto !== d.autoStart) { L.auto = d.autoStart; this.autoBtn.classList.toggle("on", d.autoStart); this.autoBtn.setAttribute("aria-checked", String(d.autoStart)); }
    this.updateStart(d, speed, paused);

    const pv = d.preview, fight = d.phase === "kampf";
    const key = pv ? `${d.round}:${d.phase}` : "";
    if (L.previewKey !== key) { L.previewKey = key; L.noch = -1; this.renderPreview(pv, d.round, fight); }
    // Rundenband: Balken = erschienener Anteil der Runde; Boss rot, Luftschiff gold, beide mit Zeichen
    const fort = fight ? Math.max(0, Math.min(1, d.roundProgress)) : 0;
    if (Math.abs(fort - L.fort) > 0.004) { L.fort = fort; this.bandFill.style.transform = `scaleX(${fort})`; }
    const art = pv?.boss ? "boss" : pv?.luftschiff ? "luftschiff" : "";
    if (L.art !== art) {
      L.art = art;
      this.band.classList.toggle("ist-boss", art === "boss");
      this.band.classList.toggle("ist-luftschiff", art === "luftschiff");
      if (art) this.bandIcon.innerHTML = icon(art);
      this.band.title = art === "boss" ? T.boss : art === "luftschiff" ? T.luftschiff : tooltip("runde");
    }
    if (pv && fight) {
      const n = nochUebrig(pv.count, d.roundProgress, d.enemies);
      if (n !== L.noch) { L.noch = n; this.chipText.textContent = fill(T.noch, { n }); this.chips.setAttribute("aria-label", fill(T.nochAria, { n })); }
    }
  }

  /** Start-Taste: Bauphase „Los!“, im Kampf Vorlauf ×1/×2/×3, bei Auto-Start Countdown-Ring, in der Pause ausgegraut. */
  private updateStart(d: HudData, speed: number, paused: boolean): void {
    const L = this.last, guest = this.role === "gast";
    const phaseKey = [d.phase, speed, this.role, this.ready, paused].join(":");
    const idle = guest ? (this.ready ? T.bereitJa : T.bereit) : T.los;
    if (L.phase !== phaseKey) {
      const first = L.phase === "";
      L.phase = phaseKey;
      const fight = d.phase === "kampf", b = this.goBtn, k = b.classList;
      if (!first && k.contains("fight") !== fight) neuStarten(b, "morph");
      k.toggle("fight", fight);
      k.toggle("done", d.phase === "sieg" || d.phase === "niederlage");
      k.toggle("guest", guest);
      k.toggle("is-ready", guest && this.ready && !fight);
      k.toggle("pausiert", paused && fight);
      k.toggle("ruht", !fight);
      this.goLabel.textContent = fight ? "×" + speed : idle;
      b.querySelector(".go-ic")!.innerHTML = icon(fight ? "vorlauf" : guest ? "haken" : "weiter");
      const t = guest ? tooltip(fight ? "vorlaufHost" : "losGast") : tooltip(fight ? "vorlaufWechseln" : "los");
      b.title = t;
      b.setAttribute("aria-label", fight ? `${t}: ×${speed}` : t);
      L.autoT = -1;
    }
    const autoT = d.phase === "bau" && d.autoStart ? d.autoStartT : 0;
    if (Math.abs(L.autoT - autoT) > 0.02) {
      L.autoT = autoT;
      this.goRing.style.setProperty("--k", String(autoT > 0 ? autoT / 4 : 0));
      this.goRing.classList.toggle("on", autoT > 0);
      if (d.phase === "bau") {
        const zaehlt = autoT > 0 && !guest;
        this.goBtn.classList.toggle("zaehlt", zaehlt);
        this.goLabel.textContent = zaehlt ? String(Math.ceil(autoT)) : idle;
      }
    }
  }

  jumpKerne(v: number): void { this.kerne.jump(v); this.kerneLast = v; }

  /** Bananen-Pille: „gain“ blitzt beim Verdienen golden auf, „arm“ blinkt rot, wenn sie nicht reichen. */
  private blink(cls: "gain" | "arm"): void {
    const c = this.kernePill.classList;
    if (cls === "gain" && c.contains("arm")) return;
    neuStarten(this.kernePill, cls, cls === "gain" ? "arm" : "gain");
  }
  /** Liegt der Punkt auf dem roten X? */
  aufAbbruch(x: number, y: number): boolean { const r = this.abbruchBtn.getBoundingClientRect(); return r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }

  denied(): void {
    this.blink("arm");
    setTimeout(() => this.kernePill.classList.remove("arm"), 700);
  }

  /** Kleines Bild eines Gegners (Daten-URL, zwischengespeichert). */
  enemyIcon(id: string, mods: ModId[] = []): string { return enemyIconUrl(this.c, id, 72, mods); }

  private renderPreview(pv: RoundPreview | null, round: number, running: boolean): void {
    this.chips.innerHTML = "";
    this.chipList.innerHTML = "";
    if (!pv) { this.chips.hidden = true; this.closePreview(); return; }
    this.chips.hidden = false;
    this.chipText.innerHTML = running ? "" : fill(T.naechsteKurz, { n: `${fmtInt(pv.count)}<span class="vs-wort">` }) + "</span>";
    this.band.classList.toggle("laeuft", running);
    if (!running) this.chips.setAttribute("aria-label", fill(T.naechste, { n: pv.count }));
    // Außenfarbe des häufigsten Ballons (Teil 2, 5.2 Punkt 5), dann der beschriftete Text, dann die Eigenschaften
    const top = pv.typen.slice().sort((a, b) => b.anzahl - a.anzahl)[0];
    if (top) this.chips.append(h("img", { class: "vs-ballon", attrs: { alt: "", src: balloonChipUrl(this.c, top.id, 48, this.colorblind, top.mods) } }));
    this.chips.append(this.chipText);
    const add = (ic: string, title: string, cls = "") => this.chips.append(h("span", { class: "chip " + cls, html: icon(ic), title }));
    const arten = pv.immun.map((x) => DMG_NAME[x]).join(", ");
    if (pv.boss) add("boss", T.boss, "warn"); else if (pv.luftschiff) add("luftschiff", T.luftschiff, "warn");
    for (const m of pv.modifikatoren) add(ZUSATZ_ICON[m], ZUSATZ_TEXT[m]);
    if (pv.immun.length) add("immun", fill(T.immun, { arten }));
    this.chips.append(h("i", { class: "vs-pfeil", attrs: { "aria-hidden": "true" } }));
    this.chipList.append(h("div", { class: "cl-head", text: `${T.runde} ${round}` }));
    for (const t of pv.typen) {
      const name = this.c.units.get(t.id)?.name || t.id;
      this.chipList.append(h("div", { class: "cl-row" }, h("img", { attrs: { src: balloonChipUrl(this.c, t.id, 48, this.colorblind, t.mods), alt: "" } }),
        h("span", { text: t.mods.length ? fill(T.mitZusatz, { name, zusatz: joinDe(t.mods.map((m) => MOD_NAME[m])) }) : name }), h("b", { text: fmtInt(t.anzahl) + " ×" })));
    }
    const notes: [string, string][] = [];
    if (pv.boss) notes.push(["boss", fill(T.bossZeile, { name: this.c.units.get(pv.boss.id)?.name || pv.boss.id, n: pv.boss.stufe })]);
    if (pv.luftschiff) notes.push(["luftschiff", fill(T.luftschiffZeile, { name: this.c.units.get(pv.luftschiff)?.name || pv.luftschiff })]);
    for (const m of pv.modifikatoren) notes.push([ZUSATZ_ICON[m], ZUSATZ_TEXT[m]]);
    if (pv.immun.length) notes.push(["immun", fill(T.immun, { arten })]);
    for (const [ic, n] of notes) this.chipList.append(h("div", { class: "cl-note" }, h("span", { html: icon(ic) }), h("span", { text: n })));
  }

  private togglePreview(): void {
    const on = this.chipList.classList.toggle("open");
    this.chips.setAttribute("aria-expanded", String(on));
  }
  closePreview(): void { this.chipList.classList.remove("open"); this.chips.setAttribute("aria-expanded", "false"); }
}
