// Rostling-Info (13.2): Blase mit Name, Hüllen (HP und Kinder), Eigenschaften und Immunitäten (rot).
// Am PC beim Darüberfahren, auf Touch nach langem Drücken (ab 0,35 s). Hilft beim Lernen der Gegner.
import type { Content, UnitDef } from "@sim/content";
import { EF } from "@sim/snapshot";
import { h } from "./dom";
import { icon } from "./icons";
import { DMG_NAME } from "./names";

/** hp: Anteil der äußeren Hülle (0–1, wie im Snapshot); hpMax: volle Hülle auf dieser Karte. */
export interface EnemyTipData { unit: UnitDef; hp: number; hpMax: number; flags: number }

const TRAITS: [flag: number, ic: string, label: string][] = [
  [EF.flying, "flieger", "Fliegt: nur Türme mit Luftangriff treffen"],
  [EF.hidden | EF.camo, "getarnt", "Getarnt: nur mit Erkennung anvisierbar"],
  [EF.regen, "regenerierend", "Regeneriert: repariert alle 4 s ein Stück Hülle"],
  [EF.damped, "gedaempft", "Gedämpft: jeder Treffer macht 1 Schaden weniger"],
  [EF.elite, "elite", "Elite: dickere Hüllen, etwas schneller"],
  [EF.shield, "immun", "Schildring: schluckt den nächsten Treffer"],
];

/** Reihenfolge, in der Alternativen vorgeschlagen werden (breit verfügbare Schadensarten zuerst). */
const TRY_ORDER = ["energie", "explosion", "hitze", "stich", "wucht", "frost", "saeure", "natur"] as const;

function joinDe(xs: string[], last = "und"): string {
  return xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + ` ${last} ` + xs[xs.length - 1];
}

export class EnemyTip {
  readonly el: HTMLElement;
  private key = "";

  constructor(private c: Content, private iconOf: (id: string) => string) {
    this.el = h("div", { class: "en-tip", attrs: { role: "tooltip", hidden: "" } });
  }

  get visible(): boolean { return !this.el.hidden; }

  /** Inhalt (nur bei Änderung neu) und Lage: (cx, cy) = Bildschirmpunkt über dem Rostling. */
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
    // Spitze zeigt auf den Rostling, auch wenn die Blase am Rand anstößt
    this.el.style.setProperty("--ax", Math.max(18, Math.min(r.width - 18, cx - left)) + "px");
    this.el.style.top = Math.max(8, Math.min(H - r.height - 8, top)) + "px";
  }

  hide(): void { this.el.hidden = true; this.key = ""; }

  private fill(d: EnemyTipData): void {
    const u = d.unit;
    const name = (id: string) => this.c.units.get(id)?.name || id;
    const text = u.kind === "rostling" ? this.c.enemy.get(u.id)?.text : u.kind === "waechter" ? this.c.guardians.find((g) => g.id === u.id)?.text : "";
    const kids = u.kinder.length ? u.kinder.map((k) => `${k.anzahl}× ${name(k.id)}`).join(", ") : "nichts mehr";
    const traits = TRAITS.filter(([f]) => d.flags & f);
    if (u.aura) traits.push([0, "spezial", "Aura: stärkt Rostlinge in der Nähe"]);
    this.el.innerHTML = "";
    this.el.append(
      h("div", { class: "et-head" },
        h("img", { attrs: { src: this.iconOf(u.id), alt: "" } }),
        h("div", {},
          h("b", { text: u.name }),
          u.kind !== "rostling" ? h("span", { class: "et-kind " + u.kind, text: u.kind === "boss" ? "Boss" : "Wächter" }) : null,
        ),
      ),
      h("div", { class: "et-row" }, h("span", { html: icon("staerkster") }), h("span", { text: "Hüllen" }), h("b", { text: `${Math.max(0, Math.ceil(d.hp * d.hpMax - 1e-6))} / ${d.hpMax}` })),
      h("div", { class: "et-row et-kids" }, h("span", { html: icon("naechster") }), h("span", { text: "Zerfällt in" }), h("b", { text: kids })),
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
}
