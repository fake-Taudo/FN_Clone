// Bauleiste (13.2): rechts, vertikal, Kategorie-Tabs, Turm-Icons mit Preis, ausgegraut bei zu wenig Kernen.
// In der Partie nur freigeschaltete Türme (11.3), am Ende ein „Gesperrt“-Platz mit dem nächsten Level; Neues trägt „NEU“.
import type { Content } from "@sim/content";
import type { ModeDef, TowerDef } from "@sim/types";
import { towerPrice } from "@sim/balance";
import { drawTowerIcon } from "../render/towerArt";
import { fmtInt, h } from "./dom";
import { icon } from "./icons";
import { DMG_NAME } from "./names";
import { TEXTS, fill } from "@sim/texts";

export const CATEGORIES: TowerDef["kategorie"][] = ["Fernkampf", "Technik", "Explosiv", "Elemente", "Natur", "Unterstützung", "Wasser", "Wirtschaft"];
const CAT_ICON: Record<TowerDef["kategorie"], string> = {
  Fernkampf: "stich", Technik: "energie", Explosiv: "explosion", Elemente: "hitze", Natur: "natur", Unterstützung: "stern", Wasser: "wasser", Wirtschaft: "banane",
};

export interface BuildActions {
  /** Pointer auf einem Turm gedrückt: Platzieren beginnt (Ziehen oder Tippen). */
  pick(def: TowerDef, ev: PointerEvent): void;
  /** Gesperrte Kachel gedrückt (Höchstzahl erreicht): Grund anzeigen. */
  blocked?(def: TowerDef): void;
}

/** Freischaltungen aus dem Profil. Ohne Angabe ist alles frei (Tests, Menü-Szene). */
export interface BuildAccess {
  unlocked(id: string): boolean;
  isNew(id: string): boolean;
  /** Nächster gesperrter Turm mit Level, oder null, wenn alles frei ist. */
  next(): { name: string; level: number } | null;
}

const OPEN: BuildAccess = { unlocked: () => true, isNew: () => false, next: () => null };

export class BuildBar {
  readonly el: HTMLElement;
  private tabs: HTMLElement;
  private list: HTMLElement;
  private items: { def: TowerDef; el: HTMLElement; price: number }[] = [];
  private cat: TowerDef["kategorie"];
  private tip: HTMLElement;
  private lastKerne = -1;
  private cats: TowerDef["kategorie"][];
  /** Kompakte Kategorie-Wahl (Touch und kleine Bildschirme): ein großer Knopf plus Auswahl, statt kleiner Reiter. */
  private catBtn: HTMLButtonElement;
  private catMenu: HTMLElement;
  private onDocDown = (e: PointerEvent) => {
    if (this.catMenu.hidden) return;
    const t = e.target as Node;
    if (!this.catMenu.contains(t) && !this.catBtn.contains(t)) this.closeCatMenu();
  };
  active: string | null = null;
  /** Eigene Türme je Art, nur für Türme mit Höchstzahl (Plantage: „2 / 3“). */
  private counts = new Map<string, number>();

  constructor(private c: Content, private mode: ModeDef, private act: BuildActions, private allowed: (def: TowerDef) => boolean = () => true, private access: BuildAccess = OPEN) {
    this.cats = CATEGORIES.filter((k) => c.towers.some((t) => t.kategorie === k && allowed(t) && access.unlocked(t.id)));
    this.cat = this.cats[0] ?? "Fernkampf";
    this.tabs = h("div", { class: "bb-tabs", attrs: { role: "tablist" } });
    this.list = h("div", { class: "bb-list" });
    this.tip = h("div", { class: "bb-tip", attrs: { role: "tooltip" } });
    this.catBtn = h("button", { class: "bb-cat", attrs: { type: "button", "aria-haspopup": "true", "aria-expanded": "false" } });
    this.catBtn.addEventListener("click", () => (this.catMenu.hidden ? this.openCatMenu() : this.closeCatMenu()));
    this.catMenu = h("div", { class: "bb-cat-menu", attrs: { role: "menu", hidden: "" } });
    this.catMenu.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); this.closeCatMenu(); this.catBtn.focus(); } });
    this.el = h("aside", { class: "buildbar", attrs: { "aria-label": "Bauleiste" } }, this.tabs, this.catBtn, this.list, this.catMenu);
    document.body.append(this.tip);
    document.addEventListener("pointerdown", this.onDocDown, true);
    this.renderTabs();
    this.renderList();
  }

  get categories(): TowerDef["kategorie"][] { return this.cats; }
  get visible(): TowerDef[] { return this.items.map((i) => i.def); }

  setCategory(k: TowerDef["kategorie"]): void { if (this.cats.includes(k)) { this.cat = k; this.renderTabs(); this.renderList(); this.list.scrollTop = 0; } }

  private openCatMenu(): void {
    this.catMenu.hidden = false;
    this.catBtn.setAttribute("aria-expanded", "true");
    (this.catMenu.querySelector(".on") as HTMLElement | null)?.focus();
  }

  private closeCatMenu(): void {
    this.catMenu.hidden = true;
    this.catBtn.setAttribute("aria-expanded", "false");
  }
  cycleCategory(d: number): void {
    const i = this.cats.indexOf(this.cat);
    this.setCategory(this.cats[(i + d + this.cats.length) % this.cats.length]);
  }

  private renderTabs(): void {
    this.tabs.innerHTML = "";
    this.tabs.hidden = this.cats.length < 2;
    for (const k of this.cats) {
      const fresh = this.hasNew(k);
      const b = h("button", { class: "bb-tab" + (k === this.cat ? " on" : "") + (fresh ? " fresh" : ""), html: icon(CAT_ICON[k]), title: k, attrs: { type: "button", role: "tab", "aria-selected": String(k === this.cat), "aria-label": k + (fresh ? ", mit neuem Turm" : "") } });
      b.addEventListener("click", () => this.setCategory(k));
      this.tabs.append(b);
    }
    this.catBtn.hidden = this.cats.length < 2;
    const anyNew = this.cats.some((k) => k !== this.cat && this.hasNew(k));
    this.catBtn.classList.toggle("fresh", anyNew);
    this.catBtn.innerHTML = icon(CAT_ICON[this.cat]) + `<span>${this.cat}</span>` + '<i class="bb-cat-arrow" aria-hidden="true"></i>';
    this.catBtn.setAttribute("aria-label", `Kategorie: ${this.cat}. Antippen zum Wechseln`);
    this.catMenu.innerHTML = "";
    for (const k of this.cats) {
      const b = h("button", { class: "bb-cat-opt" + (k === this.cat ? " on" : "") + (this.hasNew(k) ? " fresh" : ""), html: icon(CAT_ICON[k]) + `<span>${k}</span>`, attrs: { type: "button", role: "menuitemradio", "aria-checked": String(k === this.cat) } });
      b.addEventListener("click", () => { this.closeCatMenu(); this.setCategory(k); });
      this.catMenu.append(b);
    }
  }

  private renderList(): void {
    this.list.innerHTML = "";
    this.items = [];
    const keys = ["Q", "W", "E", "R", "T", "Y", "U", "I"];
    this.c.towers.filter((t) => t.kategorie === this.cat && this.allowed(t) && this.access.unlocked(t.id)).forEach((def, i) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 128;
      const cc = cv.getContext("2d")!;
      drawTowerIcon(cc, def, 128);
      const price = towerPrice(def, this.mode);
      const el = h("button", { class: "bb-item", attrs: { type: "button", "aria-label": fill(TEXTS.ui.waehrung.preisAria, { name: def.name, n: price }), "data-turm": def.id } },
        cv,
        h("span", { class: "bb-price", html: icon("banane") + `<b>${fmtInt(price)}</b>` }),
        i < keys.length ? h("kbd", { class: "bb-key", text: keys[i] }) : null,
        def.maxProSpieler ? h("span", { class: "bb-max" }) : null,
        this.access.isNew(def.id) ? h("span", { class: "new-badge", text: "NEU" }) : null,
      );
      el.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0) return;
        ev.preventDefault();
        this.hideTip();
        if (this.isFull(def)) { this.act.blocked?.(def); return; }
        this.act.pick(def, ev);
      });
      el.addEventListener("contextmenu", (e) => e.preventDefault());
      // Kurzinfo: Hover (Maus) oder langes Drücken (Touch, über pick → Sitzung)
      el.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse") this.showTip(def, el); });
      el.addEventListener("pointerleave", () => this.hideTip());
      this.list.append(el);
      this.items.push({ def, el, price });
    });
    this.refreshMax();
    // „Gesperrt“-Platz: nennt den nächsten Turm und sein Level (11.3)
    const nx = this.access.next();
    if (nx) {
      const lock = h("div", { class: "bb-locked", attrs: { role: "note", "aria-label": `Nächster Turm: ${nx.name} ab Level ${nx.level}` }, title: `${nx.name} ab Level ${nx.level}` },
        h("span", { class: "bb-lock-ic", html: icon("schloss") }), h("b", { text: `Level ${nx.level}` }), h("small", { text: nx.name }));
      this.list.append(lock);
    }
    this.lastKerne = -1;
  }

  private hasNew(k: TowerDef["kategorie"]): boolean {
    return this.c.towers.some((t) => t.kategorie === k && this.allowed(t) && this.access.unlocked(t.id) && this.access.isNew(t.id));
  }

  /** „NEU“ nach dem ersten Bau entfernen. */
  refreshBadges(): void {
    for (const it of this.items) {
      const b = it.el.querySelector(".new-badge");
      if (b && !this.access.isNew(it.def.id)) b.remove();
    }
    const scroll = this.list.scrollTop;
    this.renderTabs();
    this.list.scrollTop = scroll;
  }

  /** Höchstzahl erreicht (Plantage: 3 pro Spieler)? */
  isFull(def: TowerDef): boolean { return !!def.maxProSpieler && (this.counts.get(def.id) ?? 0) >= def.maxProSpieler; }

  /** Eigene Türme zählen (nur Arten mit Höchstzahl) und die Kacheln nachführen. */
  setCounts(own: Iterable<{ typ: string }>): void {
    const n = new Map<string, number>();
    for (const t of own) if (this.c.tower.get(t.typ)?.maxProSpieler) n.set(t.typ, (n.get(t.typ) ?? 0) + 1);
    let same = n.size === this.counts.size;
    if (same) for (const [k, v] of n) if (this.counts.get(k) !== v) { same = false; break; }
    if (same) return;
    this.counts = n;
    this.refreshMax();
  }

  private refreshMax(): void {
    for (const it of this.items) {
      const max = it.def.maxProSpieler;
      if (!max) continue;
      const n = this.counts.get(it.def.id) ?? 0, full = n >= max;
      const T = TEXTS.ui.plantage;
      it.el.querySelector(".bb-max")!.innerHTML = (full ? icon("schloss") : "") + `<b>${fill(T.zaehler, { n, max })}</b>`;
      it.el.classList.toggle("full", full);
      it.el.setAttribute("aria-disabled", String(full));
      it.el.setAttribute("aria-label", `${fill(TEXTS.ui.waehrung.preisAria, { name: it.def.name, n: it.price })}, ${fill(T.zaehlerAria, { n, max })}${full ? ". " + TEXTS.platzieren.lang.max : ""}`);
      if (full) it.el.title = TEXTS.platzieren.lang.max; else it.el.removeAttribute("title");
    }
  }

  update(kerne: number): void {
    if (kerne === this.lastKerne) return;
    this.lastKerne = kerne;
    for (const it of this.items) it.el.classList.toggle("poor", kerne < it.price);
  }

  setActive(id: string | null): void {
    this.active = id;
    for (const it of this.items) it.el.classList.toggle("active", it.def.id === id);
  }

  showTip(def: TowerDef, anchor: HTMLElement): void {
    const a = def.angriff;
    const farm = a.spezial?.plantage as { intervall: number; wert: number; haltbar: number } | undefined;
    const de = (n: number) => String(n).replace(".", ",");
    this.tip.innerHTML = "";
    this.tip.append(
      h("div", { class: "tt-name", text: def.name }),
      h("div", { class: "tt-role", text: def.rolle }),
      farm ? h("div", { class: "tt-stats" },
        h("span", { html: icon("banane") + ` ${TEXTS.ui.plantage.infoIntervall} <b>${de(farm.intervall)} s</b>` }),
        h("span", { html: icon("goldbanane") + ` ${TEXTS.ui.plantage.infoWert} <b>${farm.wert}</b>` }),
        h("span", { html: icon("kuehlkiste") + ` ${TEXTS.ui.plantage.infoHaltbar} <b>${de(farm.haltbar)} s</b>` }),
        h("span", { html: icon("land") + ` ${TEXTS.ui.plantage.infoMax} <b>${fill(TEXTS.ui.plantage.infoMaxWert, { n: def.maxProSpieler ?? 1 })}</b>` }),
      ) : h("div", { class: "tt-stats" },
        h("span", { html: icon("reichweite") + ` Reichweite <b>${String(def.reichweite).replace(".", ",")}</b>` }),
        h("span", { html: icon(a.art) + ` ${DMG_NAME[a.art]} <b>${a.schaden}</b> × ${String(a.rate).replace(".", ",")}/s` }),
        h("span", { html: icon(def.platzierung === "wasser" ? "wasser" : "land") + (def.platzierung === "wasser" ? " Nur auf Wasser" : " Nur an Land") }),
        h("span", { html: icon("flieger") + (a.trifft.includes("luft") ? " Trifft Flieger" : " Trifft keine Flieger") }),
        h("span", { html: icon("getarnt") + (a.erkennung ? " Sieht Getarnte" : " Sieht keine Getarnten") }),
      ),
      h("p", { class: "tt-desc", text: def.beschreibung }),
    );
    const r = anchor.getBoundingClientRect();
    this.tip.classList.add("show");
    const tr = this.tip.getBoundingClientRect();
    this.tip.style.left = Math.max(8, r.left - tr.width - 12) + "px";
    this.tip.style.top = Math.max(8, Math.min(innerHeight - tr.height - 8, r.top + r.height / 2 - tr.height / 2)) + "px";
  }
  hideTip(): void { this.tip.classList.remove("show"); }

  dispose(): void { this.tip.remove(); document.removeEventListener("pointerdown", this.onDocDown, true); }
}
