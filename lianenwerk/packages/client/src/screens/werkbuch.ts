// Werkbuch (11.4): Türme, Ballons, Wächter-Zeppeline und Luftschiffe, Statuseffekte, Schadensarten.
// Einträge öffnen sich erst nach Freischaltung bzw. Begegnung; Unbekanntes zeigt Silhouette und „???“.
// Im Hauptmenü als eigener Bildschirm, in der Partie als Fenster über der Pause.
import type { Content, UnitDef } from "@sim/content";
import { hullHpOf, towerPrice, upgradePrice } from "@sim/balance";
import { computeStats, type Levels } from "@sim/towerStats";
import { PATHS, type DamageType, type ModeDef, type StatusId, type TowerDef } from "@sim/types";
import { TEXTS, fill } from "@sim/texts";
import { ertragProRunde, farmWerte } from "@sim/plantage";
import { profile } from "../store/app";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { farmRechenText, farmRechnung, farmRows, farmVerderbenText, rundErtrag } from "../ui/farmInfo";
import { DMG_NAME } from "../ui/names";
import { enemyIconUrl, towerIconUrl } from "../ui/sprites";
import { DMG_INFO, DMG_TYPES, STATUS_ICON, STATUS_IDS, STATUS_INFO, abilityText, firstRounds, joinDe, layerChain, statusSources, towerTips, unitAbilities } from "../ui/lexicon";
import { ART_COLOR } from "../render/effects";

export type BookFocus = { kind: "turm" | "rostling"; id: string };
type Tab = "tuerme" | "rostlinge" | "gegner" | "status" | "arten";

interface Entry { id: string; name: string; known: boolean; img?: string; glyph?: string; color?: string; fresh?: boolean; badge?: string }

const W = TEXTS.ui.werkbuch, BG = TEXTS.begriffe;

const TABS: [Tab, string, string][] = [
  ["tuerme", "Türme", "zahnrad"], ["rostlinge", W.reiterBallons, "ballon"], ["gegner", W.reiterZeppeline, "boss"],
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

  constructor(private c: Content, private onClose: () => void, private opts: { inGame?: boolean; focus?: BookFocus; backLabel?: string } = {}) {
    this.mittel = c.mode.get("mittel")!;
    this.sources = statusSources(c, (id) => profile.unlockLevel("turm", id));
    this.tabsEl = h("div", { class: "st-tabs wb-tabs", attrs: { role: "tablist", "aria-label": "Bereiche" } });
    this.listEl = h("div", { class: "wb-list", attrs: { role: "listbox", "aria-label": "Einträge" } });
    this.detailEl = h("div", { class: "wb-detail", attrs: { tabindex: "0", "aria-live": "polite" } });
    this.countEl = h("span", { class: "wb-count" });
    const card = h("div", { class: "card wb-card pop", attrs: { role: "dialog", "aria-modal": "true", "aria-label": "Werkbuch" } },
      h("div", { class: "st-head" },
        button("round-btn mode-back", icon("zurueck"), () => this.onClose(), opts.backLabel || (opts.inGame ? "Zurück zur Pause" : "Zurück zum Hauptmenü")),
        h("h2", { html: icon("buch") + "<span>Werkbuch</span>" }),
        this.countEl,
      ),
      this.tabsEl,
      h("div", { class: "wb-main" }, this.listEl, this.detailEl),
    );
    card.addEventListener("keydown", (e) => this.onKey(e));
    this.el = opts.inGame ? h("div", { class: "modal wb-modal" }, card) : card;
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation());
    if (opts.focus) {
      this.tab = opts.focus.kind === "turm" ? "tuerme" : this.c.units.get(opts.focus.id)?.kind === "rostling" ? "rostlinge" : "gegner";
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
        return this.c.towers.slice()
          .sort((a, b) => profile.unlockLevel("turm", a.id) - profile.unlockLevel("turm", b.id) || a.id.localeCompare(b.id))
          .map((d) => {
            const known = profile.isUnlocked("turm", d.id);
            return { id: d.id, name: d.name, known, img: towerIconUrl(d, 96), fresh: known && profile.isNew("turm", d.id), badge: known ? undefined : "Level " + profile.unlockLevel("turm", d.id) };
          });
      case "rostlinge":
        return this.c.enemies.map((e) => ({ id: e.id, name: e.name, known: wb.rostlinge.includes(e.id), img: enemyIconUrl(this.c, e.id, 72) }));
      case "gegner":
        return [
          ...this.c.guardians.map((g) => ({ id: g.id, name: g.name, known: wb.waechter.includes(g.id), img: enemyIconUrl(this.c, g.id, 72) })),
          ...this.c.bosses.map((b) => ({ id: b.id, name: b.name, known: wb.bosse.includes(b.id), img: enemyIconUrl(this.c, b.id, 72) })),
        ];
      case "status":
        return STATUS_IDS.map((id) => ({ id, name: STATUS_INFO[id].name, known: this.statusKnown(id), glyph: STATUS_ICON[id][0], color: STATUS_ICON[id][1] }));
      case "arten":
        return DMG_TYPES.map((a) => ({ id: a, name: DMG_NAME[a], known: true, glyph: a, color: ART_COLOR[a] }));
    }
  }

  private statusKnown(id: StatusId): boolean {
    return (this.sources.get(id) || []).some((s) => profile.isUnlocked("turm", s.tower));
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
    this.countEl.textContent = `${p.known} / ${p.total} entdeckt`;
    this.countEl.setAttribute("aria-label", `${p.known} von ${p.total} Einträgen entdeckt`);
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
    for (const e of es) this.listEl.append(this.tile(e));
    this.renderDetail();
  }

  private tile(e: Entry): HTMLElement {
    const on = e.id === this.sel[this.tab];
    const label = e.known ? e.name : "???";
    const b = h("button", { class: "wb-tile" + (on ? " on" : "") + (e.known ? "" : " unknown") + (e.fresh ? " fresh" : ""), attrs: { type: "button", role: "option", "aria-selected": String(on), tabindex: on ? "0" : "-1", "aria-label": e.known ? e.name : (e.badge ? `Gesperrt, ab ${e.badge}` : "Unbekannt") } });
    if (e.img) b.append(h("img", { attrs: { src: e.img, alt: "", draggable: "false" } }));
    else if (e.glyph) b.append(h("span", { class: "wb-glyph", html: icon(e.glyph), style: { "--gc": e.color || "#ddd" } }));
    b.append(h("span", { class: "wb-name", text: this.tab === "tuerme" && !e.known ? e.name : label }));
    if (e.badge) b.append(h("span", { class: "wb-lock", html: icon("schloss") + `<span>${e.badge}</span>` }));
    if (e.fresh) b.append(h("span", { class: "new-badge", text: "NEU" }));
    b.addEventListener("click", () => { this.sel[this.tab] = e.id; this.preview = { A: 0, B: 0, C: 0 }; this.render(); (this.listEl.querySelector(".wb-tile.on") as HTMLElement | null)?.focus({ preventScroll: true }); this.detailEl.scrollTop = 0; });
    return b;
  }

  private renderDetail(): void {
    const id = this.sel[this.tab]!;
    const d = this.detailEl;
    d.innerHTML = "";
    const known = this.entries(this.tab).find((e) => e.id === id)?.known;
    if (this.tab === "tuerme") d.append(...this.towerDetail(this.c.tower.get(id)!, !!known));
    else if (this.tab === "rostlinge" || this.tab === "gegner") d.append(...this.unitDetail(this.c.units.get(id)!, !!known));
    else if (this.tab === "status") d.append(...this.statusDetail(id as StatusId, !!known));
    else d.append(...this.artDetail(id as DamageType));
  }

  // ---------- Türme ----------

  private towerDetail(def: TowerDef, known: boolean): HTMLElement[] {
    const lv = profile.unlockLevel("turm", def.id);
    if (!known) {
      return [
        head(h("img", { class: "wb-pic silhouette", attrs: { src: towerIconUrl(def, 128), alt: "" } }), def.name, def.kategorie),
        h("p", { class: "wb-locked", html: icon("schloss") + `<span>Wird auf <b>Level ${lv}</b> freigeschaltet.</span>` }),
        h("p", { class: "wb-hint", text: "Werte, Upgrades und Tipps siehst du, sobald er in deiner Werkstatt steht." }),
      ];
    }
    const pv = this.preview;
    const pvKey = PATHS.find((p) => pv[p] > 0);
    const s = computeStats(def, pv);
    const pic = h("img", { class: "wb-pic", attrs: { src: towerIconUrl(def, 128, pv), alt: def.name } });
    const support = s.typ === "aura" || s.typ === "keiner";
    const farm = s.spezial.has("plantage");
    const rows: [string, string, string][] = [];
    rows.push(["banane", "Preis (Mittel)", fmtInt(towerPrice(def, this.mittel))]);
    if (s.schaden > 0) rows.push([s.art, DMG_NAME[s.art] || s.art, num(s.schaden) + (s.rate > 0 ? ` × ${num(s.rate)}/s` : "")]);
    if (farm) rows.push(...farmRows(farmWerte(s), s.reichweite), ["banane", TEXTS.ui.plantage.wbErtrag, String(rundErtrag(ertragProRunde(farmWerte(s), this.mittel, this.c.bananen.rundenSekunden)))]);
    else rows.push(["reichweite", support ? "Aura" : "Reichweite", num(support && s.auraRadius ? s.auraRadius : s.reichweite)]);
    if (s.durchschlag > 1) rows.push(["stich", "Durchschlag", num(s.durchschlag)]);
    if (s.projektile > 1) rows.push(["verstreut", "Geschosse", num(s.projektile)]);
    if (s.flaeche > 0) rows.push(["explosion", "Fläche", num(s.flaeche)]);
    if (s.sprunge > 0) rows.push(["energie", "Sprünge", num(s.sprunge)]);
    if (s.drohnen > 0) rows.push(["flieger", "Drohnen", num(s.drohnen)]);
    if (!support) {
      rows.push(["flieger", "Flieger", s.trifftLuft ? "trifft" : "trifft nicht"]);
      rows.push(["getarnt", "Getarnte", s.erkennung ? "sieht" : "sieht nicht"]);
    }
    rows.push([def.platzierung, "Platz", (def.platzierung === "wasser" ? "Wasser" : "Land") + " · " + ({ klein: "klein", mittel: "mittel", gross: "groß" } as const)[def.fussabdruck]]);
    const grid = h("div", { class: "wb-stats" }, ...rows.map(([ic, l, v]) => h("span", { class: "wb-stat" }, h("span", { html: icon(ic) }), h("span", { text: l }), h("b", { text: v }))));
    const paths = h("div", { class: "wb-paths" });
    for (const p of PATHS) {
      const col = h("section", { class: "wb-path wb-path-" + p }, h("h4", { text: `${p} · ${def.pfadNamen[p]}` }));
      def.pfade[p].forEach((u, i) => {
        const stufe = i + 1;
        const on = pv[p] === stufe;
        const row = h("button", { class: "wb-up" + (on ? " on" : ""), attrs: { type: "button", "aria-pressed": String(on), "aria-label": fill(TEXTS.ui.waehrung.upgradeAria, { pfad: def.pfadNamen[p], stufe, name: u.name, text: u.text, n: fmtInt(upgradePrice(this.c, def, p, stufe, this.mittel)) }) } },
          h("span", { class: "wb-up-in" },
            h("span", { class: "wb-up-n", text: String(stufe) }),
            h("span", { class: "wb-up-t" }, h("b", { text: u.name }), h("span", { text: u.text })),
            h("span", { class: "wb-up-p", html: icon("banane") + fmtInt(upgradePrice(this.c, def, p, stufe, this.mittel)) })),
        );
        row.addEventListener("click", () => {
          this.preview = on ? { A: 0, B: 0, C: 0 } : { A: 0, B: 0, C: 0, [p]: stufe };
          const top = this.detailEl.scrollTop;
          this.renderDetail();
          this.detailEl.scrollTop = top;
          (this.detailEl.querySelector(`.wb-path-${p} .wb-up:nth-of-type(${stufe})`) as HTMLElement | null)?.focus({ preventScroll: true });
        });
        col.append(row);
      });
      paths.append(col);
    }
    const ab = def.aktiv;
    return [
      head(pic, def.name, `${def.kategorie} · ${def.rolle}`, profile.isNew("turm", def.id) ? "NEU" : lv > 1 ? `ab Level ${lv}` : "von Anfang an"),
      h("p", { text: def.beschreibung }),
      h("h4", { class: "wb-sub", text: pvKey ? `Werte mit „${def.pfade[pvKey][pv[pvKey] - 1].name}“` : "Werte (Grundform)" }),
      grid,
      h("h4", { class: "wb-sub", html: icon("faehigkeit") + `<span>Fähigkeit: ${ab.name}</span>` }),
      h("p", { text: `${ab.text} Abklingzeit ${num(ab.abklingzeit)} s${ab.dauer > 0 ? `, wirkt ${num(ab.dauer)} s` : ""}. Kommt mit Stufe 4 in einem beliebigen Pfad.` }),
      h("h4", { class: "wb-sub", text: "Upgrades (Preise im Modus Mittel)" }),
      h("p", { class: "wb-hint", text: "Ein Pfad bis Stufe 5, ein zweiter bis Stufe 2, der dritte bleibt zu. Antippen zeigt Aussehen und Werte." }),
      paths,
      ...(farm ? this.farmDetail(def) : []),
      h("h4", { class: "wb-sub", html: icon("info") + "<span>Tipps</span>" }),
      h("ul", { class: "wb-tips" }, ...towerTips(this.c, def).map((t) => h("li", { text: t }))),
    ];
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

  // ---------- Ballons, Wächter-Zeppeline, Luftschiffe ----------

  /** Schicht-HP; bei Wächtern und Bossen zusätzlich die Werte der Kartenklassen mit eigenem Faktor. */
  private hullText(u: UnitDef): string {
    if (u.kind === "rostling") return fmtInt(u.huelleHp);
    const extra = [...this.c.mapDifficulty.values()].filter((d) => d.bossHpFaktor !== 1).map((d) => `${d.name} ${fmtInt(hullHpOf(u, d))}`);
    return fmtInt(u.huelleHp) + (extra.length ? ` (${extra.join(", ")})` : "");
  }

  /** Rohdaten eines Gegners (Beschreibung, Konter-Tipp, Farbe, Güteklasse). */
  private unitData(u: UnitDef): { text: string; konter: string; farbe: string; klasse: number; warnung?: string } {
    const d = u.kind === "rostling" ? this.c.enemy.get(u.id)! : u.kind === "waechter" ? this.c.guardians.find((g) => g.id === u.id)! : this.c.bosses.find((b) => b.id === u.id)!;
    return { text: d.text, konter: d.konter, farbe: d.optik.farbe, klasse: d.klang?.klasse ?? 1, warnung: "warnung" in d ? d.warnung : undefined };
  }

  /** Erste Runde: bei Ballons aus den Daten, bei Zeppelinen und Luftschiffen je Modus aus der Wellen-Regel. */
  private firstRound(u: UnitDef): string {
    if (u.kind === "rostling") return String(this.c.enemy.get(u.id)!.abRunde);
    const parts = firstRounds(this.c, u).map(({ runde, modi }) => fill(W.rundeModi, { r: runde, modi: modi.length === this.c.modes.length ? W.alleModi : joinDe(modi) }));
    return parts.join(" · ") || "–";
  }

  /** Schichtenfolge als Kette von außen nach innen (erstes Kind je Stufe, Anzahl je Stufe). */
  private layerChain(u: UnitDef): HTMLElement {
    const row = h("ol", { class: "wb-chain", attrs: { "aria-label": W.schichtenfolge } });
    layerChain(this.c, u).forEach(({ unit: cur, anzahl }, n) => {
      const seen = cur === u || cur.kind !== "rostling" || profile.value.werkbuch.rostlinge.includes(cur.id);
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
        step.addEventListener("click", () => { this.tab = "rostlinge"; this.sel.rostlinge = cur.id; this.render(); });
      }
      row.append(step);
    });
    return row;
  }

  /**
   * Ballonkunde-Karte (Teil 2 Kapitel 9): Name, Güteklassenfarbe, Schichtenfolge, Schicht-HP, Tempo, Boden oder Luft
   * (Ballast), Immunitäten mit Konter-Tipp, erste Runde, Beschreibung, Eigenschaften; bei Luftschiffen alle vier Phasen.
   */
  private unitDetail(u: UnitDef, known: boolean): HTMLElement[] {
    const kindName = u.kind === "rostling" ? W.artBallon : fill(u.kind === "waechter" ? W.artWaechter : W.artBoss, { n: u.nummer });
    if (!known) {
      return [
        head(h("img", { class: "wb-pic silhouette", attrs: { src: enemyIconUrl(this.c, u.id, 128), alt: "" } }), "???", kindName),
        h("p", { class: "wb-locked", html: icon("schloss") + `<span>${u.kind === "boss" ? W.bossGesperrt : W.ungesehen}</span>` }),
      ];
    }
    const d = this.unitData(u);
    const chip = h("span", { class: "wb-klasse", style: { "--kc": d.farbe } },
      h("i", { attrs: { "aria-hidden": "true" } }),
      u.kind === "rostling" ? fill(W.gueteklasse, { n: d.klasse }) : kindName);
    const out: HTMLElement[] = [
      head(h("img", { class: "wb-pic", attrs: { src: enemyIconUrl(this.c, u.id, 128), alt: u.name } }), u.name, u.kind === "rostling" ? kindName : ""),
      chip,
      h("p", { text: d.text }),
    ];
    if (d.warnung) out.push(h("p", { class: "wb-warn", html: icon("achtung") + `<span><b>${W.warnung}:</b> ${d.warnung}</span>` }));

    out.push(h("h4", { class: "wb-sub", html: icon("naechster") + `<span>${W.schichtenfolge}</span>` }));
    out.push(this.layerChain(u));
    out.push(h("p", { class: "wb-note", text: u.kinder.length ? W.schichtenfolgeHinweis : W.innenLeer }));

    const rows: [string, string, string, boolean?][] = [
      ["herz", BG.schichtHp, this.hullText(u)],
      ["vorlauf", W.tempo, fill(W.tempoWert, { v: num(u.tempo) })],
      [u.fliegend ? "flieger" : "land", W.bewegung, u.fliegend ? W.luft : W.boden],
    ];
    if (u.kind === "rostling") {
      rows.push(["immun", W.immun, u.immun.length ? joinDe(u.immun.map((a) => DMG_NAME[a])) : W.immunNichts, u.immun.length > 0]);
      if (u.resistent.length) rows.push(["gedaempft", W.halberSchaden, joinDe(u.resistent.map((a) => DMG_NAME[a]))]);
    }
    rows.push(["runde", W.ersteRunde, this.firstRound(u)]);
    out.push(h("div", { class: "wb-stats" }, ...rows.map(([ic, l, v, bad]) => h("span", { class: "wb-stat" + (bad ? " bad" : "") + (v.length > 18 ? " wide" : "") }, h("span", { html: icon(ic) }), h("span", { text: l }), h("b", { text: v })))));
    out.push(h("p", { class: "wb-ballast " + (u.fliegend ? "luft" : "boden"), html: icon(u.fliegend ? "flieger" : "land") + `<span>${u.fliegend ? W.luftText : W.bodenText}</span>` }));
    out.push(h("p", { class: "wb-konter", html: icon("haken") + `<span><b>${W.konterTipp}:</b> ${d.konter}</span>` }));

    if (u.kinder.length) {
      out.push(h("h4", { class: "wb-sub", text: W.platztIn }));
      out.push(h("div", { class: "wb-kids" }, ...u.kinder.map((k) => {
        const kid = this.c.units.get(k.id);
        const seen = profile.value.werkbuch.rostlinge.includes(k.id);
        const b = h("button", { class: "wb-kid" + (seen ? "" : " unknown"), attrs: { type: "button" } },
          h("img", { attrs: { src: enemyIconUrl(this.c, k.id, 48), alt: "" } }),
          h("span", { text: `${k.anzahl} × ${seen ? kid?.name || k.id : "???"}` }));
        b.addEventListener("click", () => { this.tab = "rostlinge"; this.sel.rostlinge = k.id; this.render(); });
        return b;
      })));
    }
    const abil = unitAbilities(this.c, u);
    if (abil.length) {
      out.push(h("h4", { class: "wb-sub", html: icon(u.aura ? "aura" : "spezial") + `<span>${u.aura ? W.aura : W.eigenschaften}</span>` }));
      out.push(h("ul", { class: "wb-tips" }, ...abil.map((t) => h("li", { text: t }))));
    }
    if (u.kind === "boss") {
      out.push(h("h4", { class: "wb-sub", html: icon("boss") + `<span>${W.phasen}</span>` }));
      u.phasen.forEach((p, i) => {
        const fx = p.effekte.map((x) => abilityText(this.c, x)).filter(Boolean);
        const imm = p.immun.length ? fill(W.phaseImmun, { arten: joinDe(p.immun.map((a) => DMG_NAME[a])) }) : W.phaseOhneImmun;
        const res = p.resistent.length ? " " + fill(W.phaseHalb, { arten: joinDe(p.resistent.map((a) => DMG_NAME[a])) }) : "";
        out.push(h("section", { class: "wb-phase" },
          h("h5", {}, h("span", { class: "wb-phase-n", text: String(i + 1) }), p.name, h("small", { text: i === 0 ? W.phaseVoll : fill(W.phaseUnter, { p: Math.round(p.ab * 100) }) })),
          h("p", { text: imm + res }),
          fx.length ? h("ul", { class: "wb-tips" }, ...fx.map((t) => h("li", { text: t }))) : null,
        ));
      });
    }
    return out;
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
      const open = profile.isUnlocked("turm", s.tower);
      const b = h("button", { class: "wb-kid" + (open ? "" : " unknown"), attrs: { type: "button" } },
        h("img", { attrs: { src: towerIconUrl(d, 48), alt: "" } }),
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
    const wb = profile.value.werkbuch.rostlinge;
    const immune = this.c.enemies.filter((e) => e.immun.includes(a));
    const resist = this.c.enemies.filter((e) => e.resistent.includes(a));
    const towers = this.c.towers.filter((t) => t.angriff.art === a && profile.isUnlocked("turm", t.id));
    const names = (xs: { id: string; name: string }[]) => joinDe(xs.map((e) => (wb.includes(e.id) ? e.name : "???")));
    const out = [
      head(glyph, DMG_NAME[a], "Schadensart"),
      h("p", { text: DMG_INFO[a] }),
      h("h4", { class: "wb-sub", html: icon("immun") + "<span>Prallt ab an</span>" }),
      h("p", { text: immune.length ? names(immune) : W.keinImmun }),
    ];
    if (resist.length) out.push(h("h4", { class: "wb-sub", text: "Halber Schaden bei" }), h("p", { text: names(resist) }));
    out.push(h("h4", { class: "wb-sub", text: "Deine Türme mit dieser Art" }), h("p", { text: towers.length ? joinDe(towers.map((t) => t.name)) : "Noch keiner freigeschaltet." }));
    out.push(h("p", { class: "wb-hint", text: "Viele Upgrades ändern oder ergänzen die Schadensart. Ein Hack hebt jede Immunität kurz auf." }));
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
    e.preventDefault();
    const j = Math.max(0, Math.min(items.length - 1, i + step[e.key]));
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
