// Ballon-Info (13.2): Blase mit Name, Schicht-HP, Schichtenleiter (alle Schichten von außen nach innen, Teil 2 5.2),
// Eigenschaften und Immunitäten (rot).
// Am PC beim Darüberfahren, auf Touch nach langem Drücken (ab 0,35 s). Hilft beim Lernen der Gegner.
import type { Content, UnitDef } from "@sim/content";
import { EF } from "@sim/snapshot";
import { h } from "./dom";
import { icon } from "./icons";
import { TEXTS, fill } from "@sim/texts";
import { DMG_NAME } from "./names";

const T = TEXTS.ui.gegnerTipp;

/** hp: Anteil der äußeren Schicht (0–1, wie im Snapshot); hpMax: volle Schicht auf dieser Karte. */
export interface EnemyTipData { unit: UnitDef; hp: number; hpMax: number; flags: number }

const TRAITS: [flag: number, ic: string, label: string][] = [
  [EF.flying, "flieger", T.fliegt],
  [EF.hidden | EF.camo, "getarnt", T.getarnt],
  [EF.regen, "regenerierend", T.selbstflickend],
  [EF.damped, "gedaempft", T.gepolstert],
  [EF.elite, "elite", T.elite],
  [EF.shield, "immun", T.schildring],
];

/** Reihenfolge, in der Alternativen vorgeschlagen werden (breit verfügbare Schadensarten zuerst). */
const TRY_ORDER = ["energie", "explosion", "hitze", "stich", "wucht", "frost", "saeure", "natur"] as const;

function joinDe(xs: string[], last = "und"): string {
  return xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + ` ${last} ` + xs[xs.length - 1];
}

export class EnemyTip {
  readonly el: HTMLElement;
  private key = "";

  /**
   * iconOf: Bild eines Gegners; chipOf: kleiner Ballon in Außenfarbe; hpOf: Schicht-HP auf dieser Karte.
   */
  constructor(private c: Content, private iconOf: (id: string) => string, private chipOf: (id: string) => string = iconOf, private hpOf: (u: UnitDef, elite: boolean) => number = (u) => u.huelleHp) {
    this.el = h("div", { class: "en-tip", attrs: { role: "tooltip", hidden: "" } });
  }

  get visible(): boolean { return !this.el.hidden; }

  /** Inhalt (nur bei Änderung neu) und Lage: (cx, cy) = Bildschirmpunkt über dem Ballon. */
  show(d: EnemyTipData, cx: number, cy: number): void {
    const key = d.unit.id + ":" + d.hp + ":" + d.flags;
    if (key !== this.key) { this.key = key; this.fill(d); }
    this.el.hidden = false;
    const r = this.el.getBoundingClientRect();
    const W = window.innerWidth, H = window.innerHeight;
    let top = cy - r.height - 10;
    let below = false;
    if (top < 8) { top = cy + 46; below = true; }
    this.el.classList.toggle("below", below);
    const left = Math.max(8, Math.min(W - r.width - 8, cx - r.width / 2));
    this.el.style.left = left + "px";
    // Spitze zeigt auf den Ballon, auch wenn die Blase am Rand anstößt
    this.el.style.setProperty("--ax", Math.max(18, Math.min(r.width - 18, cx - left)) + "px");
    this.el.style.top = Math.max(8, Math.min(H - r.height - 8, top)) + "px";
  }

  hide(): void { this.el.hidden = true; this.key = ""; }

  private fill(d: EnemyTipData): void {
    const u = d.unit;
    const name = (id: string) => this.c.units.get(id)?.name || id;
    const text = u.kind === "rostling" ? this.c.enemy.get(u.id)?.text : u.kind === "waechter" ? this.c.guardians.find((g) => g.id === u.id)?.text : "";
    const traits = TRAITS.filter(([f]) => d.flags & f);
    if (u.aura) traits.push([0, "spezial", T.aura]);
    this.el.innerHTML = "";
    this.el.append(
      h("div", { class: "et-head" },
        h("img", { attrs: { src: this.iconOf(u.id), alt: "" } }),
        h("div", {},
          h("b", { text: u.name }),
          u.kind !== "rostling" ? h("span", { class: "et-kind " + u.kind, text: u.kind === "boss" ? T.luftschiff : T.zeppelin }) : null,
        ),
      ),
      h("div", { class: "et-row" }, h("span", { html: icon("staerkster") }), h("span", { text: TEXTS.begriffe.schichtHp }), h("b", { text: `${Math.max(0, Math.ceil(d.hp * d.hpMax - 1e-6))} / ${d.hpMax}` })),
      this.ladder(u, (d.flags & EF.elite) !== 0),
    );
    if (traits.length) {
      this.el.append(h("div", { class: "et-icons", attrs: { "aria-label": "Eigenschaften" } },
        ...traits.map(([, ic, label]) => h("span", { class: "et-trait", html: icon(ic), title: label, attrs: { "aria-label": label } }))));
    }
    if (u.immun.length || u.resistent.length) {
      const box = h("div", { class: "et-icons" });
      for (const a of u.immun) box.append(h("span", { class: "et-immun", html: icon(a), title: `Immun gegen ${DMG_NAME[a] || a}`, attrs: { "aria-label": `Immun gegen ${DMG_NAME[a] || a}` } }));
      for (const a of u.resistent) box.append(h("span", { class: "et-resist", html: icon(a), title: `Hält ${DMG_NAME[a] || a} besser aus`, attrs: { "aria-label": `Resistent gegen ${DMG_NAME[a] || a}` } }));
      this.el.append(box);
      const imm = u.immun.map((a) => DMG_NAME[a] || a);
      if (imm.length) {
        // Tonfall aus Anhang C: Immunität nennen und gleich eine Alternative vorschlagen
        const alt = TRY_ORDER.filter((a) => !u.immun.includes(a) && !u.resistent.includes(a)).slice(0, 2).map((a) => DMG_NAME[a]);
        this.el.append(h("p", { class: "et-warn", text: `Immun gegen ${joinDe(imm)}.` + (alt.length ? ` Probier ${joinDe(alt, "oder")}!` : "") }));
      }
    }
    if (text) this.el.append(h("p", { class: "et-text", text }));
  }

  /** Schichtenleiter: diese Schicht und alle darunter (erstes Kind je Stufe), mit Anzahl, Schicht-HP und Eigenschaften. */
  private ladder(u: UnitDef, elite: boolean): HTMLElement {
    const row = h("div", { class: "et-ladder", attrs: { role: "list", "aria-label": T.schichtenleiter } });
    let cur: UnitDef | undefined = u, count = 1, n = 0;
    while (cur && n < 9) {
      const hp = this.hpOf(cur, elite && cur.kind === "rostling");
      const marks: string[] = [];
      if (cur.fliegend) marks.push(icon("flieger"));
      if (cur.abilities.some((a) => a.typ === "getarnt")) marks.push(icon("getarnt"));
      if (cur.immun.length) marks.push(icon("immun"));
      const step = h("div", { class: "et-step" + (n === 0 ? " now" : ""), attrs: { role: "listitem", "aria-label": fill(T.leiterSchritt, { name: cur.name, hp }) }, title: cur.name },
        count > 1 ? h("i", { class: "et-n", text: count + "×" }) : null,
        h("img", { attrs: { src: cur.kind === "rostling" ? this.chipOf(cur.id) : this.iconOf(cur.id), alt: "" } }),
        h("small", { text: String(hp) }),
        marks.length ? h("span", { class: "et-marks", html: marks.join("") }) : null,
      );
      row.append(step);
      const next = cur.kinder[0];
      if (!next) break;
      count = next.anzahl;
      cur = this.c.units.get(next.id);
      n++;
    }
    return h("div", { class: "et-row et-kids" }, h("span", { html: icon("naechster") }), h("span", { text: TEXTS.begriffe.schichten }), row);
  }
}
