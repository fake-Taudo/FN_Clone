// Turm-Panel (13.2): erscheint auf der gegenüberliegenden Bildschirmseite. Zielmodi, drei Pfade mit 5 Stufen,
// Vorschau der Änderung, Fähigkeit, Verkaufen, Turm-Statistik.
import type { UpgradeConfirm } from "../store/settings";
import type { Content } from "@sim/content";
import type { TowerView } from "@sim/snapshot";
import type { PathId, TowerDef } from "@sim/types";
import { TARGET_NAME, type TargetMode } from "@sim/entities";
import { computeStats, statDiff } from "@sim/towerStats";
import { DMG_NAME } from "./names";
import { drawTowerIcon, PATH_COLOR } from "../render/towerArt";
import { button, fmtInt, h } from "./dom";
import { icon } from "./icons";

export interface PanelActions {
  upgrade(id: number, path: PathId): void;
  sell(id: number): void;
  target(id: number, mode: TargetMode): void;
  ability(id: number): void;
  close(): void;
  toast(text: string): void;
  /** Turm im Werkbuch nachschlagen (11.4). */
  book?(typ: string): void;
}

const LOCK_TEXT = "Gesperrt: Dieser Turm hat schon zwei Pfade. Verkaufe und baue neu, wenn du umplanen willst.";
const PATHS: PathId[] = ["A", "B", "C"];

export class TowerPanel {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private view: TowerView | null = null;
  private def: TowerDef | null = null;
  private side: "left" | "right" = "right";
  private key = "";
  private armed: { what: string; until: number } | null = null;
  private preview: HTMLElement;
  private abilBtn: HTMLButtonElement | null = null;
  private kerne = 0;
  /** „i“-Knopf: aktuelle Werte und Beschreibung aufgeklappt. Bleibt für weitere Türme offen. */
  private infoOpen = false;
  /** Upgrade-Bestätigung (13.5): aus, ab Stufe 4 oder immer. Zweiter Druck (oder Doppelklick) kauft. */
  confirmMode: UpgradeConfirm = "ab4";
  lastPointer: string = "mouse";

  constructor(private c: Content, private act: PanelActions) {
    this.body = h("div", { class: "tp-body" });
    this.preview = h("div", { class: "tp-preview" });
    this.el = h("section", { class: "tpanel", attrs: { "aria-label": "Turm" } }, this.body);
    this.el.addEventListener("pointerdown", (e) => { this.lastPointer = e.pointerType; e.stopPropagation(); });
    this.el.hidden = true;
  }

  get open(): boolean { return !this.el.hidden; }
  get towerId(): number | null { return this.view ? this.view.id : null; }

  show(v: TowerView, side: "left" | "right", kerne: number): void {
    const changedTower = !this.view || this.view.id !== v.id;
    this.view = v;
    this.def = this.c.tower.get(v.typ) || null;
    this.kerne = kerne;
    if (changedTower) this.armed = null;
    if (this.side !== side || this.el.hidden) {
      this.side = side;
      this.el.classList.toggle("left", side === "left");
      this.el.classList.toggle("right", side === "right");
    }
    if (this.el.hidden) { this.el.hidden = false; this.el.classList.remove("pop"); void this.el.offsetWidth; this.el.classList.add("pop"); }
    this.render();
  }

  hide(): void { this.el.hidden = true; this.view = null; this.key = ""; this.armed = null; }

  /** Kerne oder Turmwerte haben sich geändert → nur bei Bedarf neu aufbauen. */
  refresh(v: TowerView | undefined, kerne: number): void {
    if (!this.view) return;
    if (!v) { this.act.close(); return; }
    this.view = v;
    this.kerne = kerne;
    this.render();
  }

  /** Abklingkreis der Fähigkeit (jedes Frame). */
  tickAbility(cd: number, active: number): void {
    if (!this.abilBtn || !this.view) return;
    const max = this.view.abilityMax || 1;
    const k = cd > 0 ? cd / max : 0;
    this.abilBtn.style.setProperty("--k", String(k));
    this.abilBtn.classList.toggle("ready", cd <= 0);
    this.abilBtn.classList.toggle("running", active > 0);
    const lab = this.abilBtn.querySelector(".ab-cd");
    if (lab) lab.textContent = cd > 0 ? Math.ceil(cd) + " s" : active > 0 ? "aktiv" : "bereit";
  }

  private render(): void {
    const v = this.view!, def = this.def;
    if (!def) return;
    const armedKey = this.armed && this.armed.until > performance.now() ? this.armed.what : "";
    const key = JSON.stringify([v.id, v.levels, v.target, v.targetModes, v.sell, v.next, v.abilityUnlocked, v.counters, this.kerne >= 0 ? PATHS.map((p) => v.next[p] && this.kerne >= v.next[p]!.price) : 0, armedKey, this.infoOpen]);
    if (key === this.key) return;
    this.key = key;
    const b = this.body;
    b.innerHTML = "";

    // Kopf
    const cv = document.createElement("canvas");
    cv.width = cv.height = 112;
    drawTowerIcon(cv.getContext("2d")!, def, 112, v.levels);
    const close = button("tp-close", icon("schliessen"), () => this.act.close(), "Schließen (Esc)");
    const info = button("tp-close tp-info-btn" + (this.infoOpen ? " on" : ""), icon("info"), () => { this.infoOpen = !this.infoOpen; this.key = ""; this.render(); }, this.infoOpen ? "Werte ausblenden" : "Werte und Beschreibung");
    info.setAttribute("aria-expanded", String(this.infoOpen));
    b.append(h("header", { class: "tp-head" }, cv, h("div", { class: "tp-title" }, h("h2", { text: def.name }), h("p", { text: def.rolle })), info, close));
    if (this.infoOpen) {
      const info = infoBlock(def, v);
      if (this.act.book) info.append(button("tp-book", icon("buch") + "<span>Im Werkbuch</span>", () => this.act.book!(def.id), "Im Werkbuch nachschlagen (H)"));
      b.append(info);
    }

    // Zielmodi
    if (v.targetModes.length) {
      const row = h("div", { class: "tp-targets", attrs: { role: "radiogroup", "aria-label": "Zielmodus" } });
      if (v.targetModes.length > 4) row.classList.add("many");
      for (const m of v.targetModes) {
        const btn = button("tp-tgt" + (v.target === m ? " on" : ""), icon(m) + `<span>${TARGET_NAME[m]}</span>`, () => this.act.target(v.id, m), "Ziel: " + TARGET_NAME[m] + " (Tab)");
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(v.target === m));
        row.append(btn);
      }
      b.append(row);
    }

    // Pfade
    const paths = h("div", { class: "tp-paths" });
    for (const p of PATHS) {
      const lv = v.levels[p];
      const next = v.next[p];
      const ups = def.pfade[p];
      const chain = h("div", { class: "tp-chain" });
      for (let i = 1; i <= 5; i++) {
        const st = i <= lv ? "got" : next && i === lv + 1 ? (next.ok ? "next" : "lock") : "later";
        chain.append(h("i", { class: "pip " + st, title: ups[i - 1]?.name || "" }));
      }
      let actionEl: HTMLElement;
      if (!next) {
        actionEl = h("div", { class: "tp-up max", html: icon("stern") + "<span>Voll ausgebaut</span>" });
      } else if (!next.ok) {
        actionEl = button("tp-up locked", icon("schloss") + "<span>Gesperrt</span>", () => this.act.toast(LOCK_TEXT), LOCK_TEXT);
      } else {
        const up = ups[lv];
        const poor = this.kerne < next.price;
        const armedHere = armedKey === "up" + p;
        const unlocks = lv + 1 === 4 && !v.abilityUnlocked;
        actionEl = button("tp-up" + (poor ? " poor" : "") + (armedHere ? " armed" : ""),
          `${icon(up.icon, "tp-up-ic")}<span class="tp-up-name">${armedHere ? (this.lastPointer === "mouse" ? "Nochmal klicken zum Kaufen" : "Nochmal tippen zum Kaufen") : esc(up.name)}</span><span class="tp-up-price">${icon("kern")}<b>${fmtInt(next.price)}</b></span>`,
          () => this.tryUpgrade(p, lv + 1),
          `${up.name}: ${up.text} (${["Z", "X", "C"][PATHS.indexOf(p)]})`);
        actionEl.addEventListener("pointerenter", () => this.showPreview(p));
        actionEl.addEventListener("focus", () => this.showPreview(p));
        if (unlocks) actionEl.append(h("span", { class: "tp-unlock", html: icon("faehigkeit") + "Schaltet Fähigkeit frei" }));
      }
      paths.append(h("div", { class: "tp-path", attrs: { "data-p": p }, style: { "--pc": PATH_COLOR[p] } as Record<string, string> },
        h("div", { class: "tp-path-head" }, h("b", { class: "tp-path-id", text: p }), h("span", { text: def.pfadNamen[p] }), chain),
        actionEl));
    }
    b.append(paths);
    this.preview.innerHTML = "";
    b.append(this.preview);
    const first = PATHS.find((p) => v.next[p]?.ok);
    if (first) this.showPreview(first);

    // Fähigkeit + Verkaufen
    const foot = h("div", { class: "tp-foot" });
    this.abilBtn = null;
    if (v.abilityUnlocked) {
      this.abilBtn = button("tp-abil", `<i class="ab-ring"></i>${icon(def.aktiv.icon || "faehigkeit")}<span><b>${esc(def.aktiv.name)}</b><small class="ab-cd">bereit</small></span>`, () => this.act.ability(v.id), `${def.aktiv.name}: ${def.aktiv.text} (V)`);
      foot.append(this.abilBtn);
    }
    const maxTier = Math.max(v.levels.A, v.levels.B, v.levels.C);
    const sellArmed = armedKey === "sell";
    const sell = button("tp-sell" + (sellArmed ? " armed" : ""), icon("verkaufen") + `<span>${sellArmed ? "Wirklich?" : "Verkaufen"}</span><b>+${fmtInt(v.sell)}</b>`, () => {
      if (maxTier >= 4 && !sellArmed) { this.arm("sell"); return; }
      this.act.sell(v.id);
    }, "Verkaufen (Entf)");
    foot.append(sell);
    b.append(foot);
    b.append(h("div", { class: "tp-stats" },
      h("span", { html: `Hüllen <b>${fmtInt(v.counters.huellen)}</b>` }),
      h("span", { html: `Schaden <b>${fmtInt(v.counters.schaden)}</b>` }),
      h("span", { html: `${icon("kern")}<b>${fmtInt(v.counters.kerne)}</b>` }),
    ));
  }

  private arm(what: string): void {
    this.armed = { what, until: performance.now() + 3000 };
    this.key = "";
    this.render();
    setTimeout(() => { if (this.armed && this.armed.what === what && this.armed.until <= performance.now() + 5) { this.armed = null; this.key = ""; if (this.view) this.render(); } }, 3050);
  }

  tryUpgrade(p: PathId, stufe: number): void {
    const v = this.view;
    if (!v) return;
    const next = v.next[p];
    if (!next) return;
    if (!next.ok) { this.act.toast(LOCK_TEXT); return; }
    const needConfirm = this.confirmMode === "immer" || (this.confirmMode === "ab4" && stufe >= 4);
    const armedHere = this.armed && this.armed.until > performance.now() && this.armed.what === "up" + p;
    if (needConfirm && !armedHere) { this.arm("up" + p); return; }
    this.armed = null;
    this.act.upgrade(v.id, p);
  }

  /** Taste Entf: verkaufen (mit Bestätigung ab Stufe 4). */
  trySell(): void {
    const v = this.view;
    if (!v) return;
    const maxTier = Math.max(v.levels.A, v.levels.B, v.levels.C);
    const armedHere = this.armed && this.armed.until > performance.now() && this.armed.what === "sell";
    if (maxTier >= 4 && !armedHere) { this.arm("sell"); this.act.toast("Stufe 4 oder höher: Zum Verkaufen nochmal drücken."); return; }
    this.act.sell(v.id);
  }

  private showPreview(p: PathId): void {
    const v = this.view, def = this.def;
    if (!v || !def) return;
    const lv = v.levels[p];
    const up = def.pfade[p][lv];
    if (!up) return;
    const after = { ...v.levels, [p]: lv + 1 };
    const rows = statDiff(def, v.levels, after);
    this.preview.innerHTML = "";
    this.preview.style.setProperty("--pc", PATH_COLOR[p]);
    this.preview.append(
      h("div", { class: "pv-name", html: `${icon(up.icon, "pv-ic")}<b>${p}${lv + 1}</b> ${esc(up.name)}` }),
      h("p", { class: "pv-text", text: up.text }),
    );
    if (rows.length) {
      const ul = h("ul", { class: "pv-diff" });
      for (const r of rows) ul.append(h("li", { html: `${esc(r.label)} <span>${esc(r.vorher)}</span> → <b>${esc(r.nachher)}</b>` }));
      this.preview.append(ul);
    }
  }
}

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
}

const num = (x: number) => (Math.round(x * 100) / 100).toLocaleString("de-DE");

/** Aktuelle Werte mit allen gekauften Upgrades, dazu die Beschreibung. */
function infoBlock(def: TowerDef, v: TowerView): HTMLElement {
  const s = computeStats(def, v.levels);
  const rows: [string, string, string][] = [];
  if (s.schaden > 0) rows.push([s.art, DMG_NAME[s.art] || s.art, num(s.schaden) + (s.rate > 0 ? ` × ${num(s.rate)}/s` : "")]);
  if (v.support) rows.push(["reichweite", "Aura", num(v.aura)]);
  else rows.push(["reichweite", "Reichweite", num(v.range)]);
  if (s.durchschlag > 1) rows.push(["stich", "Durchschlag", num(s.durchschlag)]);
  if (s.projektile > 1) rows.push(["verstreut", "Geschosse", num(s.projektile)]);
  if (s.flaeche > 0) rows.push(["explosion", "Fläche", num(s.flaeche)]);
  if (s.sprunge > 0) rows.push(["energie", "Sprünge", num(s.sprunge)]);
  if (s.drohnen > 0) rows.push(["flieger", "Drohnen", num(s.drohnen)]);
  rows.push(["flieger", "Flieger", s.trifftLuft ? "trifft" : "trifft nicht"]);
  rows.push(["getarnt", "Getarnte", v.detects ? "sieht" : "sieht nicht"]);
  return h("div", { class: "tp-info" },
    h("div", { class: "tp-info-grid" }, ...rows.map(([ic, l, val]) => h("span", { class: "tp-info-row" }, h("span", { html: icon(ic) }), h("span", { text: l }), h("b", { text: val })))),
    h("p", { text: def.beschreibung }),
  );
}
