// Bauleiste bzw. Dock (Teil 4, 7.4): Upgrades-Knopf, Namensschild, Turm-Kacheln nach Gruppen, unten die Start-Gruppe.
// Die schmale Leiste rechts zeigt alle Affen untereinander, die Farbe der Kachel verrät die Gruppe; nur das Dock hat Reiter je Gruppe.
// Erst alle freigeschalteten Türme, dahinter jeder fehlende als graue Kachel mit Schloss und dem Level (oder der Geschenkbox), aus der er kommt.
import type { Content } from "@sim/content";
import type { ModeDef, TowerDef } from "@sim/types";
import { towerPrice } from "@sim/balance";
import { turmFigur } from "./sprites";
import { button, fmtInt, h, neuStarten, silben } from "./dom";
import { icon } from "./icons";
import { Blase, type BlasenSeite } from "./komponenten";
import { DMG_NAME } from "./names";
import { TEXTS, fill } from "@sim/texts";
import { geschenkbild } from "../kunst/heim/knoepfe";
import { bildAdresse } from "../kunst/stil";
import { GRUPPEN, gruppenBild, gruppenKlasse, nachGruppen, type Gruppe } from "./gruppen";

const T = TEXTS.ui.partie;

const TASTEN = ["Q", "W", "E", "R", "T", "Y", "U", "I"];

export interface BuildActions {
  /** Pointer auf einem Turm gedrückt: Platzieren beginnt (Ziehen oder Tippen). */
  pick(def: TowerDef, ev: PointerEvent): void;
  /** Gesperrte Kachel gedrückt (Höchstzahl erreicht): Grund anzeigen. */
  blocked?(def: TowerDef): void;
  /** Kachel mit Schloss gedrückt: erklären, wie man den Affen bekommt. */
  gesperrt?(def: TowerDef): void;
  /** „Upgrades“: den Upgrade-Baum öffnen. */
  upgrades?(): void;
  /** Kachel wurde angesehen: „Neu“ darf verschwinden. */
  gesehen?(id: string): void;
}

/** Freischaltungen aus dem Profil. Ohne Angabe ist alles frei (Tests, Menü-Szene). */
export interface BuildAccess {
  unlocked(id: string): boolean;
  isNew(id: string): boolean;
  /** Platz in der Reihenfolge des Affenmenüs. */
  rang(id: string): number;
  /** Auf welchem Weg und ab welchem Level ein fehlender Affe zu haben ist. */
  woher(id: string): { art: "start" | "wahl" | "box"; level: number };
}

const OPEN: BuildAccess = { unlocked: () => true, isNew: () => false, rang: () => 0, woher: () => ({ art: "start", level: 1 }) };

/** Inhalt der Leiste: erst die freien, dann die gesperrten Türme, beide in der Reihenfolge des Affenmenüs. */
export function leistenAnsicht(towers: readonly TowerDef[], kat: Gruppe | null, access: BuildAccess, allowed: (d: TowerDef) => boolean = () => true): { frei: TowerDef[]; zu: TowerDef[] } {
  const hier = nachGruppen(towers.filter((t) => allowed(t) && (kat === null || t.kategorie === kat)), (id) => access.rang(id));
  return { frei: hier.filter((t) => access.unlocked(t.id)), zu: hier.filter((t) => !access.unlocked(t.id)) };
}

export class BuildBar {
  readonly el: HTMLElement;
  /** Fuß der Leiste: Start-Gruppe, im Dock davor die Fähigkeiten. */
  readonly fuss: HTMLElement;
  private schild: HTMLElement;
  private tabs: HTMLElement;
  private list: HTMLElement;
  private abbruch: HTMLElement;
  private items: { def: TowerDef; el: HTMLElement; price: number }[] = [];
  /** Bester Rabatt eines Affendorfs irgendwo auf der Karte; geschenkte Türme einer Affengroßstadt. */
  private rabatt = 0;
  private gratis: { id: string; n: number } = { id: "", n: 0 };
  private cat: Gruppe | null = null;
  private blase = new Blase("bb-tip");
  private lastKerne = -1;
  private cats: Gruppe[];
  private imDock = false;
  /** Dock (Hochformat): Kacheln in zwei Reihen, seitlich scrollend; die Kurzinfo steht dann über der Kachel. */
  get dock(): boolean { return this.imDock; }
  set dock(an: boolean) {
    if (an === this.imDock) return;
    this.imDock = an;
    if (!an && this.cat !== null) this.setCategory(null); // Die Leiste hat keine Reiter, also auch keinen Filter
  }
  active: string | null = null;
  /** Eigene Türme je Art, nur für Türme mit Höchstzahl (Plantage: „2 / 3“). */
  private counts = new Map<string, number>();
  /** Der Held des Spielers steht schon auf dem Feld. */
  private heldDa = false;

  constructor(private c: Content, private mode: ModeDef, private act: BuildActions, private allowed: (def: TowerDef) => boolean = () => true, private access: BuildAccess = OPEN, readonly held: TowerDef | null = null,
    /** Preis mit dem Affenwissen des Spielers. */
    private preisVon: (def: TowerDef) => number = (d) => towerPrice(d, mode)) {
    this.cats = GRUPPEN.filter((k) => c.towers.some((t) => t.kategorie === k && allowed(t)));
    this.schild = h("div", { class: "bb-schild", text: T.leisteLeer, attrs: { "aria-live": "polite" } });
    this.tabs = h("div", { class: "bb-tabs", attrs: { role: "tablist", "aria-label": T.leiste, "data-scroll": "" } });
    this.list = h("div", { class: "bb-list", attrs: { "data-scroll": "" } });
    this.fuss = h("div", { class: "bb-fuss" });
    this.abbruch = h("div", { class: "bb-abbruch", attrs: { hidden: "" } }, h("span", { html: icon("schliessen") }), h("b", { text: T.abbrechen }));
    this.el = h("aside", { class: "buildbar", attrs: { "aria-label": T.leiste } }, h("div", { class: "bb-kopf" }, act.upgrades ? button("bb-upgrades", `<span>${T.upgrades}</span>`, () => act.upgrades!(), T.upgradesAria) : null, this.schild, this.tabs), this.list, this.fuss, this.abbruch);
    // Mausrad scrollt das Dock seitlich
    this.list.addEventListener("wheel", (e) => { if (this.dock && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { this.list.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    this.tabs.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { this.tabs.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    this.renderTabs();
    this.renderList();
  }

  get categories(): Gruppe[] { return this.cats; }
  /** Baubare Türme der aktuellen Ansicht (Tasten Q bis I wählen die ersten acht). */
  get visible(): TowerDef[] { return this.items.filter((i) => !i.def.held).map((i) => i.def); }

  setCategory(k: Gruppe | null): void {
    if (k !== null && !this.cats.includes(k)) return;
    this.cat = k;
    this.zeige(k ?? T.leisteLeer);
    this.renderTabs();
    this.renderList();
    this.list.scrollTop = 0; this.list.scrollLeft = 0;
    // Gewählten Filter ganz ins Bild holen
    const on = this.tabs.querySelector<HTMLElement>(".on"), r = on?.getBoundingClientRect(), t = this.tabs.getBoundingClientRect();
    if (r && (r.left < t.left || r.right > t.right)) this.tabs.scrollLeft += r.left + r.width / 2 - t.left - t.width / 2;
  }

  cycleCategory(d: number): void {
    const alle: (Gruppe | null)[] = [null, ...this.cats];
    this.setCategory(alle[(alle.indexOf(this.cat) + d + alle.length) % alle.length]);
  }

  private renderTabs(): void {
    const scroll = this.tabs.scrollLeft;
    this.tabs.innerHTML = "";
    for (const k of [null, ...this.cats]) {
      const fresh = k !== null && this.hasNew(k), name = k ?? T.alle;
      const b = h("button", { class: "bb-tab" + (k ? " gruppe" : "") + (k === this.cat ? " on" : "") + (fresh ? " fresh" : ""), html: (k ? `<img src="${gruppenBild(k)}" alt="" draggable="false">` : icon("alle")) + `<span>${name}</span>`, title: k ?? T.alleAria, attrs: { type: "button", role: "tab", "aria-selected": String(k === this.cat), "aria-label": (k ?? T.alleAria) + (fresh ? ", " + T.neu : "") } });
      b.addEventListener("click", () => this.setCategory(k));
      this.tabs.append(b);
    }
    this.tabs.scrollLeft = scroll;
  }

  private bild(def: TowerDef): HTMLElement {
    return turmFigur(def);
  }

  private renderList(): void {
    this.list.innerHTML = "";
    this.items = [];
    const a = leistenAnsicht(this.c.towers, this.cat, this.access, this.allowed);
    // Der Held steht immer ganz vorn; seine Taste ist G
    [...(this.held ? [this.held] : []), ...a.frei].forEach((def, n) => {
      const i = this.held ? n - 1 : n;
      const price = this.preisVon(def), neu = this.access.isNew(def.id);
      const el = h("button", { class: "bb-item " + gruppenKlasse(def) + (def.held ? " held" : "") + (def.id === this.active ? " active" : ""), attrs: { type: "button", "aria-label": fill(TEXTS.ui.waehrung.preisAria, { name: def.name, n: price }), "data-turm": def.id } },
        this.bild(def),
        h("span", { class: "bb-price", html: icon("banane") + `<b>${fmtInt(price)}</b>` }),
        i < TASTEN.length ? h("kbd", { class: "bb-key", text: def.held ? "G" : TASTEN[i] }) : null,
        def.maxProSpieler || def.held ? h("span", { class: "bb-max" }) : null,
        neu ? h("span", { class: "new-badge", text: T.neu }) : null,
      );
      el.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0) return;
        if (ev.pointerType === "mouse") ev.preventDefault();
        this.hideTip();
        this.zeige(def.name);
        if (this.isFull(def)) { this.act.blocked?.(def); return; }
        this.act.pick(def, ev);
      });
      // Tastatur (Enter/Leertaste): wie ein kurzer Druck
      el.addEventListener("click", (ev) => { if (ev.detail === 0) this.act.pick(def, new PointerEvent("pointerdown", { pointerId: -1, pointerType: "mouse" })); });
      el.addEventListener("contextmenu", (e) => e.preventDefault());
      // Kurzinfo: Hover (Maus) oder Gedrückthalten (Touch, über pick → Sitzung)
      el.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse") { this.zeige(def.name); this.showTip(def, el); } });
      el.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") { this.hideTip(); this.schildZurueck(); } });
      this.list.append(el);
      this.items.push({ def, el, price });
    });
    for (const def of a.zu) this.list.append(this.gesperrt(def));
    this.refreshMax();
    this.gratisZeigen();
    this.lastKerne = -1;
  }

  /** Graue Kachel mit Schloss: Level der nächsten Wahl oder die Geschenkbox. Gebaut werden kann hier nichts. */
  private gesperrt(def: TowerDef): HTMLElement {
    const { art, level } = this.access.woher(def.id), box = art === "box", A = TEXTS.ui.affen;
    const el = h("button", { class: "bb-locked", attrs: { type: "button", "aria-label": fill(box ? A.boxAria : A.zuAria, { name: def.name, n: level }), "data-zu": def.id } },
      this.bild(def), h("span", { class: "bb-schloss", html: icon("schloss") }),
      h("span", { class: "bb-ab", html: box ? `<img src="${bildAdresse("geschenkbox", geschenkbild)}" alt="" draggable="false"><b>${T.boxBald}</b>` : `<b class="bb-wort">${fill(T.wahlBald, { n: level })}</b><b class="bb-stern">${icon("stern")}${level}</b>` }));
    el.addEventListener("click", () => { this.zeige(def.name); neuStarten(el, "schuettel"); this.act.gesperrt?.(def); });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse") this.zeige(def.name); });
    el.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") this.schildZurueck(); });
    return el;
  }

  /** Affendorf: günstigster Preis fürs Ausgrauen, „Gratis“ für geschenkte Türme. */
  setRabatt(rabatt: number, id: string, n: number): void {
    if (rabatt !== this.rabatt) { this.rabatt = rabatt; this.lastKerne = -1; }
    if (this.gratis.id === id && this.gratis.n === n) return;
    this.gratis = { id, n };
    this.lastKerne = -1;
    this.gratisZeigen();
  }
  private gratisZeigen(): void {
    for (const it of this.items) if (it.def.id === this.gratis.id) {
      const n = this.gratis.n, W = TEXTS.ui.waehrung;
      it.el.classList.toggle("gratis", n > 0);
      it.el.querySelector(".bb-price")!.innerHTML = n ? `<b>${n > 1 ? fill(W.gratisMal, { n }) : W.gratis}</b>` : icon("banane") + `<b>${fmtInt(it.price)}</b>`;
      it.el.setAttribute("aria-label", n ? fill(W.gratisAria, { name: it.def.name, n }) : fill(W.preisAria, { name: it.def.name, n: it.price }));
    }
  }

  private preisKey = "";
  /** Erstkauf-Rabatte aus dem Affenwissen verbraucht (oder gerade geladen): Preise neu schreiben. */
  preise(key: string): void {
    if (key === this.preisKey) return;
    this.preisKey = key;
    for (const it of this.items) {
      const n = this.preisVon(it.def);
      if (n === it.price) continue;
      it.price = n;
      const b = it.el.querySelector(".bb-price b"); if (b) b.textContent = fmtInt(n);
      it.el.setAttribute("aria-label", fill(TEXTS.ui.waehrung.preisAria, { name: it.def.name, n }));
    }
    this.lastKerne = -1;
  }

  /** Kräfte statt Affen in der Leiste zeigen; null = wieder die Affen. */
  zeigeKraefte(liste: HTMLElement | null): void {
    this.hideTip();
    this.el.classList.toggle("kraefte", !!liste);
    this.list.hidden = !!liste;
    if (liste && !liste.isConnected) this.list.after(liste);
    if (liste) this.zeige(TEXTS.ui.kraefte.knopf); else this.zeige((this.active && this.c.tower.get(this.active)?.name) || (this.cat ?? T.leisteLeer));
  }

  private schildZurueck(): void { const n = this.active && this.c.tower.get(this.active)?.name; if (n) this.zeige(n); }
  /** Name auf dem Schild. Lange Wörter („Scharfschützenaffe“) dürfen in der schmalen Leiste an ihrer Fuge umbrechen. */
  private zeige(name: string): void {
    this.schild.classList.toggle("lang", name.length > 11);
    this.schild.textContent = silben(name);
  }

  private hasNew(k: Gruppe): boolean {
    return this.c.towers.some((t) => t.kategorie === k && this.allowed(t) && this.access.unlocked(t.id) && this.access.isNew(t.id));
  }

  /** „Neu“ nach dem ersten Ansehen oder Bauen entfernen; frisch freigeschaltete Türme (Tutorial) ergänzen. */
  refreshBadges(): void {
    const frei = leistenAnsicht(this.c.towers, this.cat, this.access, this.allowed).frei.length;
    if (frei !== this.visible.length) { const t = this.list.scrollTop, l = this.list.scrollLeft; this.renderList(); this.list.scrollTop = t; this.list.scrollLeft = l; }
    for (const it of this.items) {
      const b = it.el.querySelector(".new-badge");
      if (b && !this.access.isNew(it.def.id)) b.remove();
    }
    this.renderTabs();
  }

  /** Höchstzahl erreicht (Plantage: 3 pro Spieler)? */
  isFull(def: TowerDef): boolean { return def.held ? this.heldDa : !!def.maxProSpieler && (this.counts.get(def.id) ?? 0) >= def.maxProSpieler; }

  /** Eigene Türme zählen (nur Arten mit Höchstzahl) und die Kacheln nachführen. */
  setCounts(own: Iterable<{ typ: string }>): void {
    const n = new Map<string, number>();
    for (const t of own) if (this.c.tower.get(t.typ)?.maxProSpieler) n.set(t.typ, (n.get(t.typ) ?? 0) + 1);
    let held = false;
    for (const t of own) if (this.c.tower.get(t.typ)?.held) held = true;
    let same = n.size === this.counts.size && held === this.heldDa;
    if (same) for (const [k, v] of n) if (this.counts.get(k) !== v) { same = false; break; }
    if (same) return;
    this.counts = n;
    this.heldDa = held;
    this.refreshMax();
  }

  private refreshMax(): void {
    for (const it of this.items) {
      if (it.def.held) {
        it.el.querySelector(".bb-max")!.innerHTML = this.heldDa ? icon("haken") : icon("krone");
        it.el.classList.toggle("da", this.heldDa);
        it.el.setAttribute("aria-label", this.heldDa ? fill(T.heldSteht, { name: it.def.name }) : fill(TEXTS.ui.waehrung.preisAria, { name: it.def.name, n: it.price }));
        continue;
      }
      const max = it.def.maxProSpieler;
      if (!max) continue;
      const n = this.counts.get(it.def.id) ?? 0, full = n >= max;
      const P = TEXTS.ui.plantage;
      it.el.querySelector(".bb-max")!.innerHTML = (full ? icon("schloss") : "") + `<b>${fill(P.zaehler, { n, max })}</b>`;
      it.el.classList.toggle("full", full);
      it.el.setAttribute("aria-disabled", String(full));
      it.el.setAttribute("aria-label", `${fill(TEXTS.ui.waehrung.preisAria, { name: it.def.name, n: it.price })}, ${fill(P.zaehlerAria, { n, max })}${full ? ". " + TEXTS.platzieren.lang.max : ""}`);
      if (full) it.el.title = TEXTS.platzieren.lang.max; else it.el.removeAttribute("title");
    }
  }

  update(kerne: number): void {
    if (kerne === this.lastKerne) return;
    this.lastKerne = kerne;
    for (const it of this.items) it.el.classList.toggle("poor", kerne < (it.def.id === this.gratis.id && this.gratis.n ? 0 : it.price * (1 - this.rabatt)) && !(it.def.held && this.heldDa));
  }

  setActive(id: string | null): void {
    this.active = id;
    for (const it of this.items) it.el.classList.toggle("active", it.def.id === id);
    if (id) this.schildZurueck();
  }

  /** Beim Ziehen über der Leiste: „Abbrechen“ einblenden. */
  setAbbruch(on: boolean): void { if (this.abbruch.hidden === on) { this.abbruch.hidden = !on; this.el.classList.toggle("abbrechen", on); } }

  /** Kachel schüttelt (zu teuer oder gesperrt). */
  schuetteln(id: string): void {
    const it = this.items.find((x) => x.def.id === id);
    if (!it) return;
    neuStarten(it.el, "schuettel");
  }

  showTip(def: TowerDef, anchor: HTMLElement): void {
    const seite: BlasenSeite = this.dock ? "oben" : "links";
    this.blase.zeige(anchor.getBoundingClientRect(), seite, turmKurzinfo(def, this.preisVon(def)));
    if (this.access.isNew(def.id)) this.act.gesehen?.(def.id);
  }
  hideTip(): void { this.blase.zu(); }

  dispose(): void { this.blase.dispose(); }
}

/** Kurzinfo eines Turms (Werte ausschließlich aus den Turmdaten). */
export function turmKurzinfo(def: TowerDef, preis: number): HTMLElement[] {
  const a = def.angriff;
  const farm = a.spezial?.plantage as { intervall: number; wert: number; haltbar: number } | undefined;
  const de = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
  // Pulse und Minen treffen alles in Reichweite, Tarnung schützt nur vor gezielten Angriffen; reine Helfer greifen nicht an.
  const flaeche = a.typ === "puls" || a.typ === "minen", greift = a.schaden > 0;
  const zeile = (ic: string, text: string, wert = "", cls = "") => h("span", { class: cls, html: icon(ic) + `<span>${text}</span>` + (wert ? `<b>${wert}</b>` : "") });
  const P = TEXTS.ui.plantage;
  const werte = farm
    ? [zeile("banane", P.infoIntervall, de(farm.intervall) + " s"), zeile("goldbanane", P.infoWert, String(farm.wert)), zeile("kuehlkiste", P.infoHaltbar, de(farm.haltbar) + " s"), zeile("land", P.infoMax, fill(P.infoMaxWert, { n: def.maxProSpieler ?? 1 }))]
    : [
      zeile("reichweite", T.reichweite, de(def.reichweite)),
      a.schaden > 0 ? zeile(a.art, DMG_NAME[a.art] || a.art, `${de(a.schaden)} × ${fill(T.proSekunde, { n: de(a.rate) })}`) : null,
      zeile(def.platzierung === "land" ? "land" : "wasser", def.platzierung === "wasser" ? T.nurWasser : def.platzierung === "beides" ? T.landUndWasser : T.nurLand),
      greift ? zeile("getarnt", flaeche ? T.trifftGetarnte : a.erkennung ? T.siehtGetarnte : T.siehtKeineGetarnten, "", flaeche || a.erkennung ? "ja" : "nein") : null,
    ];
  return [
    h("div", { class: "bs-name" }, h("b", { text: def.name }), h("span", { class: "tt-preis", html: icon("banane") + fmtInt(preis) })),
    h("p", { class: "bs-text", text: def.rolle }),
    h("div", { class: "tt-stats" }, ...werte.filter((x): x is HTMLSpanElement => !!x)),
  ];
}
