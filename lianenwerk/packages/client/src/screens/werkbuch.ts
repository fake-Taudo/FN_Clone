// Werkbuch (11.4): Türme, Ballons, Luftschiffe, Bosse, Statuseffekte, Schadensarten.
// Einträge öffnen sich erst nach Freischaltung bzw. Begegnung; Unbekanntes zeigt Silhouette und „???“.
// Im Hauptmenü als eigener Bildschirm, in der Partie als Fenster über der Pause.
import type { Content, UnitDef } from "@sim/content";
import type { ModId } from "@sim/balance";
import { BOSS_RUNDEN } from "@sim/waves";
import { computeStats, type Levels } from "@sim/towerStats";
import { type BossDef, type DamageType, type ModeDef, type StatusId, type TowerDef } from "@sim/types";
import { TEXTS, fill } from "@sim/texts";
import { profile } from "../store/app";
import { BUCH, type BuchTeil } from "../store/profile";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { farmRechenText, farmRechnung, farmVerderbenText } from "../ui/farmInfo";
import { Blase, blattband } from "../ui/komponenten";
import { gruppenBild, gruppenKlasse, gruppenKlasseVon, nachGruppen, type Gruppe } from "../ui/gruppen";
import { DMG_NAME, MOD_NAME } from "../ui/names";
import { enemyIconUrl, towerIconUrl } from "../ui/sprites";
import { DMG_INFO, DMG_TYPES, STATUS_ICON, STATUS_IDS, STATUS_INFO, joinDe, layerChain, statusSources, towerTips } from "../ui/lexicon";
import { ART_COLOR } from "../render/effects";
import { chip, turmKopf, turmSeite } from "./turmseite";

export type BookFocus = { kind: "turm" | "ballon"; id: string };
type Tab = "tuerme" | BuchTeil | "status" | "arten";

interface Entry { id: string; name: string; known: boolean; img?: string; glyph?: string; color?: string; fresh?: boolean; badge?: string; gruppe?: Gruppe }

const W = TEXTS.ui.werkbuch, BG = TEXTS.begriffe;

const TABS: [Tab, string, string][] = [
  ["tuerme", "Türme", "zahnrad"], ["ballons", W.reiterBallons, "ballon"], ["luftschiffe", W.reiterLuftschiffe, "luftschiff"], ["bosse", W.reiterBosse, "boss"],
  ["status", "Status", "spezial"], ["arten", "Schadensarten", "explosion"],
];

const num = (n: number): string => (Math.round(n * 100) / 100).toLocaleString("de-DE");

export class Werkbuch {
  readonly el: HTMLElement;
  private tab: Tab = "tuerme";
  private sel: Partial<Record<Tab, string>> = {};
  private preview: Levels = { A: 0, B: 0, C: 0 };
  private tabsEl: HTMLElement;
  private listEl: HTMLElement;
  private detailEl: HTMLElement;
  private countEl: HTMLElement;
  private sources: ReturnType<typeof statusSources>;
  private mittel: ModeDef;
  /** Beschreibung zu einem Upgrade; hängt im Fenster selbst, damit sie über dem Pause-Fenster liegt. */
  private blase: Blase;

  constructor(private c: Content, private onClose: () => void, private opts: { inGame?: boolean; focus?: BookFocus; backLabel?: string } = {}) {
    this.mittel = c.mode.get("mittel")!;
    this.sources = statusSources(c, (id) => profile.unlockLevel(id));
    this.tabsEl = h("div", { class: "st-tabs wb-tabs", attrs: { role: "tablist", "aria-label": "Bereiche" } });
    this.listEl = h("div", { class: "wb-list", attrs: { role: "listbox", "aria-label": "Einträge" } });
    this.detailEl = h("div", { class: "wb-detail", attrs: { tabindex: "0", "aria-live": "polite" } });
    this.countEl = h("span", { class: "wb-count" });
    const card = h("div", { class: "card mit-band wb-card pop", attrs: { role: "dialog", "aria-modal": "true", "aria-label": W.titel } },
      blattband(W.titel),
      button("round-btn fenster-x mode-back", icon("zurueck"), () => this.onClose(), opts.backLabel || (opts.inGame ? "Zurück zur Pause" : "Zurück zum Hauptmenü")),
      this.countEl,
      this.tabsEl,
      h("div", { class: "wb-main" }, this.listEl, this.detailEl),
    );
    card.addEventListener("keydown", (e) => this.onKey(e));
    this.el = opts.inGame ? h("div", { class: "modal wb-modal" }, card) : card;
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.blase = new Blase("wb-blase", this.el);
    this.detailEl.addEventListener("scroll", () => this.blase.zu(), { passive: true });
    if (opts.focus) {
      this.tab = opts.focus.kind === "turm" ? "tuerme" : BUCH.get(opts.focus.id) ?? "ballons";
      this.sel[this.tab] = opts.focus.id;
    }
    this.render();
    setTimeout(() => (this.listEl.querySelector(".wb-tile.on") as HTMLElement | null)?.focus({ preventScroll: false }), 0);
  }

  // ---------- Einträge je Reiter ----------

  private entries(tab: Tab): Entry[] {
    const wb = profile.value.werkbuch;
    switch (tab) {
      case "tuerme":
        return nachGruppen(this.c.towers, (id) => profile.unlockLevel(id)).map((d) => {
            const known = profile.isUnlocked(d.id);
            return { id: d.id, name: d.name, known, gruppe: d.kategorie, img: towerIconUrl(d), fresh: known && profile.isNew(d.id), badge: known ? undefined : "Level " + profile.unlockLevel(d.id) };
          });
      case "ballons": case "luftschiffe": case "bosse":
        return [...this.c.enemies, ...this.c.bosses].filter((e) => BUCH.get(e.id) === tab)
          .map((e) => ({ id: e.id, name: e.name, known: wb[tab].includes(e.id), img: enemyIconUrl(this.c, e.id, 72) }));
      case "status":
        return STATUS_IDS.filter((id) => this.sources.get(id)?.length).map((id) => ({ id, name: STATUS_INFO[id].name, known: this.statusKnown(id), glyph: STATUS_ICON[id][0], color: STATUS_ICON[id][1] }));
      case "arten":
        return DMG_TYPES.map((a) => ({ id: a, name: DMG_NAME[a], known: true, glyph: a, color: ART_COLOR[a] }));
    }
  }

  private statusKnown(id: StatusId): boolean {
    return (this.sources.get(id) || []).some((s) => profile.isUnlocked(s.tower));
  }

  /** Fortschritt: geöffnete Einträge über alle Reiter (Schadensarten zählen nicht, die sind immer offen). */
  private progress(): { known: number; total: number } {
    let known = 0, total = 0;
    for (const [t] of TABS) {
      if (t === "arten") continue;
      const es = this.entries(t);
      total += es.length;
      known += es.filter((e) => e.known).length;
    }
    return { known, total };
  }

  // ---------- Darstellung ----------

  private render(): void {
    const p = this.progress();
    this.countEl.textContent = fill(W.entdeckt, { n: p.known, max: p.total });
    this.countEl.setAttribute("aria-label", fill(W.entdecktAria, { n: p.known, max: p.total }));
    this.tabsEl.innerHTML = "";
    for (const [id, label, ic] of TABS) {
      const on = id === this.tab;
      const es = id === "arten" ? null : this.entries(id);
      const cnt = es ? ` <small>${es.filter((e) => e.known).length}/${es.length}</small>` : "";
      const b = h("button", { class: "st-tab" + (on ? " on" : ""), html: icon(ic) + `<span>${label}${cnt}</span>`, attrs: { type: "button", role: "tab", "aria-selected": String(on), tabindex: on ? "0" : "-1" } });
      b.addEventListener("click", () => { this.tab = id; this.preview = { A: 0, B: 0, C: 0 }; this.render(); (this.tabsEl.querySelector(".st-tab.on") as HTMLElement | null)?.focus(); });
      this.tabsEl.append(b);
    }
    const es = this.entries(this.tab);
    if (!this.sel[this.tab] || !es.some((e) => e.id === this.sel[this.tab])) this.sel[this.tab] = (es.find((e) => e.known) || es[0]).id;
    this.listEl.innerHTML = "";
    this.listEl.className = "wb-list wb-list-" + this.tab;
    es.forEach((e, i) => {
      if (e.gruppe && e.gruppe !== es[i - 1]?.gruppe) this.listEl.append(h("div", { class: "wb-gruppe " + gruppenKlasseVon(e.gruppe), attrs: { role: "presentation" }, html: `<img src="${gruppenBild(e.gruppe)}" alt="" draggable="false"><b>${e.gruppe}</b>` }));
      this.listEl.append(this.tile(e));
    });
    this.renderDetail();
  }

  private tile(e: Entry): HTMLElement {
    const on = e.id === this.sel[this.tab];
    const label = e.known ? e.name : "???";
    const b = h("button", { class: "wb-tile" + (e.gruppe ? " " + gruppenKlasseVon(e.gruppe) : "") + (on ? " on" : "") + (e.known ? "" : " unknown") + (e.fresh ? " fresh" : ""), attrs: { type: "button", role: "option", "aria-selected": String(on), tabindex: on ? "0" : "-1", "aria-label": e.known ? e.name : (e.badge ? `Gesperrt, ab ${e.badge}` : "Unbekannt") } });
    if (e.img) b.append(h("img", { attrs: { src: e.img, alt: "", draggable: "false" } }));
    else if (e.glyph) b.append(h("span", { class: "wb-glyph", html: icon(e.glyph), style: { "--gc": e.color || "#ddd" } }));
    b.append(h("span", { class: "wb-name", text: this.tab === "tuerme" && !e.known ? e.name : label }));
    if (e.badge) b.append(h("span", { class: "wb-lock", html: icon("schloss") + `<span>${e.badge}</span>` }));
    if (e.fresh) b.append(h("span", { class: "new-badge", text: W.neu }));
    b.addEventListener("click", () => { this.sel[this.tab] = e.id; this.preview = { A: 0, B: 0, C: 0 }; this.render(); (this.listEl.querySelector(".wb-tile.on") as HTMLElement | null)?.focus({ preventScroll: true }); this.detailEl.scrollTop = 0; });
    return b;
  }

  private renderDetail(): void {
    const id = this.sel[this.tab]!;
    const d = this.detailEl;
    d.innerHTML = "";
    d.classList.toggle("wt", this.tab === "tuerme");
    const known = this.entries(this.tab).find((e) => e.id === id)?.known;
    if (this.tab === "tuerme") d.append(...this.towerDetail(this.c.tower.get(id)!, !!known));
    else if (this.tab === "ballons" || this.tab === "luftschiffe" || this.tab === "bosse") d.append(...this.unitDetail(this.c.units.get(id)!, !!known));
    else if (this.tab === "status") d.append(...this.statusDetail(id as StatusId, !!known));
    else d.append(...this.artDetail(id as DamageType));
  }

  // ---------- Türme ----------

  private towerDetail(def: TowerDef, known: boolean): HTMLElement[] {
    const lv = profile.unlockLevel(def.id);
    if (!known) {
      return [
        turmKopf(def.name, (d) => this.blaettern(d), [chip(def.kategorie, "gruppe " + gruppenKlasse(def))]),
        h("div", { class: "wt-bild gesperrt" }, h("img", { class: "wb-pic silhouette", attrs: { src: towerIconUrl(def), alt: "" } })),
        h("p", { class: "wb-locked", html: icon("schloss") + `<span>Wird auf <b>Level ${lv}</b> freigeschaltet.</span>` }),
        h("p", { class: "wb-hint", text: "Werte, Upgrades und Tipps siehst du, sobald er in deiner Werkstatt steht." }),
      ];
    }
    const farm = computeStats(def, this.preview).spezial.has("plantage");
    const neu = profile.isNew(def.id);
    return [
      turmKopf(def.name, (d) => this.blaettern(d), [chip(def.kategorie, "gruppe " + gruppenKlasse(def)), neu ? chip(W.neu, "neu") : chip(lv > 1 ? fill(W.abLevel, { n: lv }) : W.vonAnfang, "level")]),
      ...turmSeite({ c: this.c, def, mittel: this.mittel, vorschau: this.preview, level: lv, neu }, {
        blase: this.blase,
        vorschau: (p, stufe) => {
          this.preview = { A: 0, B: 0, C: 0, [p]: stufe };
          const oben = this.detailEl.scrollTop;
          this.renderDetail();
          this.detailEl.scrollTop = oben;
        },
      }),
      ...(farm ? this.farmDetail(def) : []),
      h("h4", { class: "wb-sub", html: icon("info") + "<span>Tipps</span>" }),
      h("ul", { class: "wb-tips" }, ...towerTips(this.c, def).map((t) => h("li", { text: t }))),
    ];
  }

  /** ◀ ▶ im Kopf und Wischen: nächster Eintrag der Liste, am Ende geht es vorn weiter. */
  private blaettern(d: 1 | -1): void {
    const es = this.entries(this.tab), i = es.findIndex((e) => e.id === this.sel[this.tab]);
    this.sel[this.tab] = es[(i + d + es.length) % es.length].id;
    this.preview = { A: 0, B: 0, C: 0 };
    this.blase.zu();
    this.render();
    this.detailEl.scrollTop = 0;
    (this.listEl.querySelector(".wb-tile.on") as HTMLElement | null)?.scrollIntoView({ block: "nearest", inline: "center" });
    (this.detailEl.querySelector(`.wt-kopf .pw-pfeil:${d < 0 ? "first" : "last"}-child`) as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /** Bananenplantage: wie Bananen verderben und die Rechenhilfe mit den Startwerten (Teil 3, Kapitel 6). */
  private farmDetail(def: TowerDef): HTMLElement[] {
    const T = TEXTS.ui.plantage;
    const stufen = h("div", { class: "wb-reife", attrs: { "aria-hidden": "true" } },
      h("span", { html: icon("banane") }), h("i"), h("span", { class: "reif", html: icon("reifbanane") }), h("i"), h("span", { html: icon("faulbanane") }));
    return [
      h("h4", { class: "wb-sub", html: icon("uhr") + `<span>${T.wbVerderbenKopf}</span>` }), stufen,
      h("ul", { class: "wb-tips" }, ...farmVerderbenText(this.c, def).map((t) => h("li", { text: t }))),
      h("h4", { class: "wb-sub", html: icon("banane") + `<span>${T.wbRechnenKopf}</span>` }),
      h("ul", { class: "wb-tips wb-rechnung" }, ...farmRechenText(farmRechnung(this.c, def, this.mittel)).map((t) => h("li", { text: t }))),
    ];
  }

  // ---------- Ballons, Luftschiffe, Bosse ----------

  private begegnet(id: string): boolean { const teil = BUCH.get(id); return !teil || profile.value.werkbuch[teil].includes(id); }
  private zeige(id: string): void { const teil = BUCH.get(id); if (!teil) return; this.tab = teil; this.sel[teil] = id; this.render(); this.detailEl.scrollTop = 0; }

  /** Schichtenfolge als Kette von außen nach innen (erstes Kind je Stufe, Anzahl je Stufe). */
  private layerChain(u: UnitDef): HTMLElement {
    const row = h("ol", { class: "wb-chain", attrs: { "aria-label": W.schichtenfolge } });
    layerChain(this.c, u).forEach(({ unit: cur, anzahl }, n) => {
      const seen = cur === u || this.begegnet(cur.id);
      const name = seen ? cur.name : "???";
      if (n > 0) row.append(h("li", { class: "wb-arrow", attrs: { "aria-hidden": "true" }, text: "→" }));
      const step = h("li", { class: "wb-link" + (n === 0 ? " now" : "") + (seen ? "" : " unknown"), title: fill(W.folgeSchritt, { anzahl, name, hp: fmtInt(cur.huelleHp) }) },
        anzahl > 1 ? h("i", { class: "wb-n", text: anzahl + "×" }) : null,
        h("img", { attrs: { src: enemyIconUrl(this.c, cur.id, 48), alt: "" } }),
        h("span", { text: name }),
        h("small", { text: fmtInt(cur.huelleHp) }),
      );
      if (n > 0 && seen) {
        step.classList.add("go");
        step.addEventListener("click", () => this.zeige(cur.id));
      }
      row.append(step);
    });
    return row;
  }

  private werte(rows: [string, string, string, boolean?][]): HTMLElement {
    return h("div", { class: "wb-stats" }, ...rows.map(([ic, l, v, bad]) => h("span", { class: "wb-stat" + (bad ? " bad" : "") + (v.length > 18 ? " wide" : "") }, h("span", { html: icon(ic) }), h("span", { text: l }), h("b", { text: v }))));
  }

  /** Karte eines Ballons, Luftschiffs oder Bosses: Beschreibung, Schichten, Leben, Tempo, Schutz, Zusätze, bei Bossen Fähigkeiten und Stufen. */
  private unitDetail(u: UnitDef, known: boolean): HTMLElement[] {
    const kindName = u.kind === "boss" ? W.artBoss : u.kind === "luftschiff" ? W.artLuftschiff : u.sonder ? W.artSonder : W.artBallon;
    if (!known) {
      return [
        head(h("img", { class: "wb-pic silhouette", attrs: { src: enemyIconUrl(this.c, u.id, 128), alt: "" } }), "???", kindName),
        h("p", { class: "wb-locked", html: icon("schloss") + `<span>${u.kind === "boss" ? W.bossGesperrt : W.ungesehen}</span>` }),
      ];
    }
    if (u.boss) return this.bossDetail(u, u.boss, kindName);
    const d = this.c.enemy.get(u.id)!;
    const out: HTMLElement[] = [
      head(h("img", { class: "wb-pic", attrs: { src: enemyIconUrl(this.c, u.id, 128), alt: u.name } }), u.name, kindName),
      h("p", { text: d.text }),
    ];
    if (u.kinder.length) {
      out.push(h("h4", { class: "wb-sub", html: icon("naechster") + `<span>${W.schichtenfolge}</span>` }), this.layerChain(u), h("p", { class: "wb-note", text: W.schichtenfolgeHinweis }));
    }
    const rows: [string, string, string, boolean?][] = [
      ["herz", W.leben, u.fortHp ? fill(W.lebenFort, { n: fmtInt(u.huelleHp), f: fmtInt(u.fortHp) }) : fmtInt(u.huelleHp)],
      ["vorlauf", W.tempo, fill(W.tempoWert, { v: num(u.tempo * this.c.balance.grundTempo) })],
      ["immun", W.immun, u.immun.length ? joinDe(u.immun.map((a) => DMG_NAME[a])) : W.immunNichts, u.immun.length > 0],
    ];
    if (!u.sonder || u.id === "gold") rows.push(["runde", W.ersteRunde, d.abRundeAlt && d.abRundeAlt !== d.abRunde ? fill(W.rundeAlternativ, { r: d.abRunde, a: d.abRundeAlt }) : String(d.abRunde)]);
    out.push(this.werte(rows), h("p", { class: "wb-konter", html: icon("haken") + `<span><b>${W.konterTipp}:</b> ${d.konter}</span>` }));
    // Kinder: beim Luftschiff alle Arten an Bord, die Kette darüber zeigt nur die erste
    if (u.kinder.length > 1 || u.kind === "luftschiff") {
      out.push(h("h4", { class: "wb-sub", text: W.platztIn }), h("div", { class: "wb-kids" }, ...u.kinder.map((k) => {
        const seen = this.begegnet(k.id), b = h("button", { class: "wb-kid" + (seen ? "" : " unknown"), attrs: { type: "button" } },
          h("img", { attrs: { src: enemyIconUrl(this.c, k.id, 48, k.mods ?? []), alt: "" } }),
          h("span", { text: `${k.anzahl} × ${seen ? this.c.units.get(k.id)?.name || k.id : "???"}` }));
        b.addEventListener("click", () => this.zeige(k.id));
        return b;
      })));
    }
    if (!u.sonder) {
      out.push(h("h4", { class: "wb-sub", html: icon("spezial") + `<span>${W.zusaetze}</span>` }));
      out.push(d.varianten.length ? h("div", { class: "wb-zusaetze" }, ...this.c.modifiers.filter((m) => d.varianten.includes(m.id)).map((m) => this.zusatz(u, m.id, m.text))) : h("p", { text: W.keineZusaetze }));
    }
    if (u.super) out.push(h("p", { class: "wb-warn", html: icon("achtung") + `<span><b>${W.superTitel}:</b> ${W.superText}</span>` }));
    else if (u.kind === "luftschiff") out.push(h("p", { class: "wb-note", text: W.staerker }));
    return out;
  }

  /** Eine Karte je Zusatz: der Ballon damit im Bild, Name und Wirkung. */
  private zusatz(u: UnitDef, id: ModId, text: string): HTMLElement {
    return h("section", { class: "wb-zusatz" }, h("img", { attrs: { src: enemyIconUrl(this.c, u.id, 72, [id]), alt: "" } }), h("div", {}, h("h5", { text: MOD_NAME[id] }), h("p", { text })));
  }

  private bossDetail(u: UnitDef, b: BossDef, kindName: string): HTMLElement[] {
    const zeile = (cls: string, ...z: string[]) => h("tr", { class: cls }, h("th", { attrs: { scope: "row" }, text: z[0] }), ...z.slice(1).map((t) => h("td", { text: t })));
    return [
      head(h("img", { class: "wb-pic", attrs: { src: enemyIconUrl(this.c, u.id, 128), alt: u.name } }), u.name, `${kindName} · ${b.titel}`),
      h("p", { text: b.text }),
      h("p", { class: "wb-warn", html: icon("achtung") + `<span><b>${W.warnung}:</b> ${b.warnung}</span>` }),
      this.werte([
        ["totenkopf", W.koepfe, fill(W.koepfeWert, { n: b.totenkoepfe[0], e: b.totenkoepfe[1] })],
        ["vorlauf", W.tempo, fill(W.tempoWert, { v: num(b.tempo[0] * this.c.balance.grundTempo) })],
        ["immun", W.immun, b.immun.length ? joinDe(b.immun.map((a) => DMG_NAME[a])) : W.immunNichts, b.immun.length > 0],
        ...(b.camo ? [["getarnt", MOD_NAME.camo, W.immerCamo, true] as [string, string, string, boolean]] : []),
      ]),
      h("p", { class: "wb-konter", html: icon("haken") + `<span><b>${W.konterTipp}:</b> ${b.konter}</span>` }),
      h("h4", { class: "wb-sub", html: icon("spezial") + `<span>${W.faehigkeiten}</span>` }),
      h("ul", { class: "wb-tips" }, ...b.faehigkeiten.map((t) => h("li", { text: t }))),
      h("h4", { class: "wb-sub", html: icon("boss") + `<span>${W.stufen}</span>` }),
      h("table", { class: "wb-stufen" },
        h("thead", {}, h("tr", {}, h("th", { attrs: { scope: "col" }, text: W.stufe }), h("th", { attrs: { scope: "col" }, text: W.runde }), h("th", { attrs: { scope: "col" }, text: W.stufeNormal }), h("th", { attrs: { scope: "col" }, text: W.stufeElite }))),
        h("tbody", {}, ...BOSS_RUNDEN.map((r, i) => zeile("", String(i + 1), String(r), fmtInt(b.huelle[i]), fmtInt(b.huelleElite[i]))))),
    ];
  }

  // ---------- Status, Schadensarten ----------

  private statusDetail(id: StatusId, known: boolean): HTMLElement[] {
    const [ic, col] = STATUS_ICON[id];
    const glyph = h("span", { class: "wb-glyph big", html: icon(ic), style: { "--gc": col } });
    const src = this.sources.get(id) || [];
    if (!known) {
      const first = src[0];
      return [
        head(glyph, "???", "Statuseffekt"),
        h("p", { class: "wb-locked", html: icon("schloss") + `<span>${first ? `Öffnet sich mit dem ersten Turm, der ihn auslöst (ab Level ${first.level}).` : "Noch unbekannt."}</span>` }),
      ];
    }
    const list = h("div", { class: "wb-kids" }, ...src.map((s) => {
      const d = this.c.tower.get(s.tower)!;
      const open = profile.isUnlocked(s.tower);
      const b = h("button", { class: "wb-kid" + (open ? "" : " unknown"), attrs: { type: "button" } },
        h("img", { attrs: { src: towerIconUrl(d), alt: "" } }),
        h("span", { text: open ? `${d.name} · ${s.where}` : `??? · ab Level ${s.level}` }));
      if (open) b.addEventListener("click", () => { this.tab = "tuerme"; this.sel.tuerme = s.tower; this.preview = { A: 0, B: 0, C: 0 }; this.render(); });
      else b.disabled = true;
      return b;
    }));
    return [
      head(glyph, STATUS_INFO[id].name, "Statuseffekt"),
      h("p", { text: STATUS_INFO[id].text }),
      h("h4", { class: "wb-sub", text: "Ausgelöst von" }),
      list,
    ];
  }

  private artDetail(a: DamageType): HTMLElement[] {
    const glyph = h("span", { class: "wb-glyph big", html: icon(a), style: { "--gc": ART_COLOR[a] } });
    const immune = [...this.c.enemies, ...this.c.bosses].filter((e) => BUCH.has(e.id) && e.immun.includes(a));
    const towers = this.c.towers.filter((t) => t.angriff.art === a && t.angriff.typ !== "aura" && t.angriff.typ !== "keiner" && profile.isUnlocked(t.id));
    const names = (xs: { id: string; name: string }[]) => joinDe(xs.map((e) => (this.begegnet(e.id) ? e.name : "???")));
    const out = [
      head(glyph, DMG_NAME[a], "Schadensart"),
      h("p", { text: DMG_INFO[a] }),
      h("h4", { class: "wb-sub", html: icon("immun") + "<span>Prallt ab an</span>" }),
      h("p", { text: immune.length ? names(immune) : W.keinImmun }),
    ];
    out.push(h("h4", { class: "wb-sub", text: "Deine Türme mit dieser Art" }), h("p", { text: towers.length ? joinDe(towers.map((t) => t.name)) : "Noch keiner freigeschaltet." }));
    out.push(h("p", { class: "wb-hint", text: "Viele Upgrades ändern oder ergänzen die Schadensart." }));
    return out;
  }

  // ---------- Tastatur ----------

  private onKey(e: KeyboardEvent): void {
    const t = e.target as HTMLElement;
    if (e.key === "Escape" && !this.opts.inGame) { e.preventDefault(); this.onClose(); return; }
    const inTabs = t.classList.contains("st-tab"), inList = t.classList.contains("wb-tile");
    if (!inTabs && !inList) return;
    const items = [...(inTabs ? this.tabsEl : this.listEl).querySelectorAll<HTMLElement>(inTabs ? ".st-tab" : ".wb-tile")];
    const i = items.indexOf(t);
    let cols = 1;
    if (inList && items.length > 1) {
      const top = items[0].offsetTop;
      cols = Math.max(1, items.findIndex((x) => x.offsetTop !== top));
      if (cols <= 0) cols = items.length;
    }
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: inTabs ? 0 : cols, ArrowUp: inTabs ? 0 : -cols, Home: -999, End: 999 };
    if (!(e.key in step) || step[e.key] === 0) return;
    // Am Rand der Liste verlässt der Fokus sie (weiter in `ui/pfeiltasten.ts`)
    const quer = inList && ((e.key === "ArrowLeft" && i % cols === 0) || (e.key === "ArrowRight" && i % cols === cols - 1));
    const j = Math.max(0, Math.min(items.length - 1, i + step[e.key]));
    if (e.key.startsWith("Arrow") && (quer || i + step[e.key] < 0 || i + step[e.key] >= items.length)) return;
    e.preventDefault();
    items[j].click();
  }
}

function head(pic: HTMLElement, title: string, sub: string, tag?: string): HTMLElement {
  return h("header", { class: "wb-head" }, pic, h("div", {},
    h("h3", { text: title }),
    h("p", { text: sub }),
    tag ? h("span", { class: "wb-tag" + (tag === "NEU" ? " new-badge" : ""), text: tag }) : null,
  ));
}

/** Werkbuch als eigener Bildschirm (Hauptmenü). */
export class WerkbuchScreen {
  readonly el: HTMLElement;
  private book: Werkbuch;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); this.back(); } };

  constructor(parent: HTMLElement, c: Content, private back: () => void, focus?: BookFocus) {
    this.book = new Werkbuch(c, back, { focus });
    this.el = h("div", { class: "screen wb-screen" }, this.book.el);
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}
