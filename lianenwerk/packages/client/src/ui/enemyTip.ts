// Ballon-Info (13.2): Blase mit Name, Leben, Schichtenleiter (alle Schichten von außen nach innen),
// Camo, Regrow, Fortified und Schadensarten, die abprallen (rot).
// Am PC beim Darüberfahren, auf Touch nach langem Drücken (ab 0,35 s). Hilft beim Lernen der Gegner.
import type { Content, UnitDef } from "@sim/content";
import type { ChildRef } from "@sim/types";
import { kinderVon, kindZusaetze, type ModId } from "@sim/balance";
import { EF } from "@sim/snapshot";
import { fmtInt, h } from "./dom";
import { icon } from "./icons";
import { TEXTS, fill, tooltip } from "@sim/texts";
import { DMG_NAME } from "./names";

const T = TEXTS.ui.gegnerTipp;

/** hp: Anteil der äußeren Schicht (0–1, wie im Snapshot); hpMax: volle Schicht auf dieser Karte. */
export interface EnemyTipData { unit: UnitDef; hp: number; hpMax: number; flags: number; runde: number }

const zusaetze = (f: number): ModId[] => [...(f & (EF.hidden | EF.camo) ? ["camo" as const] : []), ...(f & EF.regen ? ["regrow" as const] : []), ...(f & EF.fort ? ["fortified" as const] : [])];

/** Zusätze eines Ballons aus seinen Kennzeichen: Symbol und Erklärung. */
function merkmale(u: UnitDef, f: number): [ic: string, label: string][] {
  const out: [string, string][] = [];
  if (f & (EF.hidden | EF.camo)) out.push(["getarnt", T.camo]);
  if (f & EF.regen) out.push(["regrow", T.regrow]);
  if (f & EF.fort) out.push(["fortified", u.fortHp && u.fortHp > u.huelleHp * 3 ? T.fortifiedBlei : T.fortified]);
  if (f & EF.zombie) out.push(["totenkopf", T.zombie]);
  if (f & EF.shield) out.push(["schild", T.schild]);
  if (f & EF.invuln) out.push(["schild", T.unverwundbar]);
  return out;
}

/** Reihenfolge, in der Alternativen vorgeschlagen werden (breit verfügbare Schadensarten zuerst). */
const TRY_ORDER = ["energie", "explosion", "hitze", "stich", "wucht", "frost", "saeure", "natur"] as const;

function joinDe(xs: string[], last = "und"): string {
  return xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + ` ${last} ` + xs[xs.length - 1];
}

export class EnemyTip {
  readonly el: HTMLElement;
  private key = "";

  /**
   * iconOf: Bild eines Gegners mit seinen Zusätzen; chipOf: kleiner Ballon; hpOf: volle Hülle in dieser Runde.
   */
  constructor(private c: Content, private iconOf: (id: string, mods?: ModId[]) => string, private chipOf: (id: string, mods?: ModId[]) => string = iconOf, private hpOf: (u: UnitDef, fort: boolean) => number = (u, fort) => (fort && u.fortHp ? u.fortHp : u.huelleHp)) {
    this.el = h("div", { class: "en-tip", attrs: { role: "tooltip", hidden: "" } });
  }

  get visible(): boolean { return !this.el.hidden; }

  /** Inhalt (nur bei Änderung neu) und Lage: (cx, cy) = Bildschirmpunkt über dem Ballon, unten = seine Unterkante, breit = seine halbe Breite. */
  show(d: EnemyTipData, cx: number, cy: number, unten = cy + 36, breit = 20): void {
    const key = d.unit.id + ":" + d.hp + ":" + d.flags;
    if (key !== this.key) { this.key = key; this.fill(d); }
    this.el.hidden = false;
    const r = this.el.getBoundingClientRect();
    const W = window.innerWidth, H = window.innerHeight;
    // Über dem Ballon, sonst darunter; passt beides nicht (Handy quer), daneben, damit er sichtbar bleibt
    let top = cy - r.height - 10;
    const below = top < 8 && unten + 12 + r.height <= H - 8, seite = top < 8 && !below;
    if (below) top = unten + 12;
    else if (seite) top = (cy + unten - r.height) / 2;
    this.el.classList.toggle("below", below); this.el.classList.toggle("seite", seite);
    const rechts = cx + breit + 14 + r.width <= W - 8, mitte = seite ? (rechts ? cx + breit + 14 : cx - breit - 14 - r.width) : cx - r.width / 2;
    const left = Math.max(8, Math.min(W - r.width - 8, mitte));
    this.el.style.left = left + "px";
    // Spitze zeigt auf den Ballon, auch wenn die Blase am Rand anstößt
    this.el.style.setProperty("--ax", Math.max(18, Math.min(r.width - 18, cx - left)) + "px");
    this.el.style.top = Math.max(8, Math.min(H - r.height - 8, top)) + "px";
  }

  hide(): void { this.el.hidden = true; this.key = ""; }

  private fill(d: EnemyTipData): void {
    const u = d.unit;
    const text = this.c.enemy.get(u.id)?.text ?? "", traits = merkmale(u, d.flags), mods = zusaetze(d.flags);
    this.el.innerHTML = "";
    this.el.append(
      h("div", { class: "et-head" },
        h("img", { attrs: { src: this.iconOf(u.id, mods), alt: "" } }),
        h("div", {},
          h("b", { text: u.name }),
          u.kind !== "ballon" || u.sonder ? h("span", { class: "et-kind " + u.kind, text: u.kind === "boss" ? T.boss : u.kind === "luftschiff" ? T.luftschiff : T.sonder }) : null,
        ),
      ),
      h("div", { class: "et-row" }, h("span", { html: icon("staerkster") }), h("span", { text: T.leben }), h("b", { text: `${fmtInt(Math.max(0, Math.ceil(d.hp * d.hpMax - 1e-6)))} / ${fmtInt(d.hpMax)}` })),
      ...(u.kinder.length ? [this.ladder(u, mods, d.runde)] : []),
    );
    if (traits.length) {
      this.el.append(...traits.map(([ic, label]) => h("div", { class: "et-zusatz" }, h("span", { class: "et-trait", html: icon(ic) }), h("span", { text: label }))));
    }
    if (u.immun.length) {
      const name = (a: string) => DMG_NAME[a] || a, sagt = (a: string) => fill(tooltip("immunGegen"), { art: name(a) });
      this.el.append(h("div", { class: "et-icons" }, ...u.immun.map((a) => h("span", { class: "et-immun", html: icon(a), title: sagt(a), attrs: { "aria-label": sagt(a) } }))));
      // Tonfall aus Anhang C: Schutz nennen und gleich eine Alternative vorschlagen
      const alt = TRY_ORDER.filter((a) => !u.immun.includes(a)).slice(0, 2).map(name);
      this.el.append(h("p", { class: "et-warn", text: fill(T.prallt, { arten: joinDe(u.immun.map(name)) }) + (alt.length ? " " + fill(T.probier, { arten: joinDe(alt, "oder") }) : "") }));
    }
    if (text) this.el.append(h("p", { class: "et-text", text }));
  }

  /** Schichtenleiter: diese Schicht und alle darunter (erstes Kind je Stufe), mit Anzahl, Leben und Schutz. */
  private ladder(u: UnitDef, mods: ModId[], runde: number): HTMLElement {
    const row = h("div", { class: "et-ladder", attrs: { role: "list", "aria-label": T.schichtenleiter } });
    let cur: UnitDef | undefined = u, count = 1, n = 0, m = mods;
    while (cur && n < 9) {
      const hp = fmtInt(this.hpOf(cur, m.includes("fortified")));
      const marks: string[] = [];
      if (cur.immun.length) marks.push(icon("immun"));
      row.append(h("div", { class: "et-step" + (n === 0 ? " now" : ""), attrs: { role: "listitem", "aria-label": fill(T.leiterSchritt, { name: cur.name, hp }) }, title: cur.name },
        count > 1 ? h("i", { class: "et-n", text: "×" + count }) : null,
        h("img", { attrs: { src: cur.kind === "ballon" ? this.chipOf(cur.id, m) : this.iconOf(cur.id, m), alt: "" } }),
        hp !== "1" ? h("small", { text: hp }) : null,
        marks.length ? h("span", { class: "et-marks", html: marks.join("") }) : null,
      ));
      const next: ChildRef | undefined = kinderVon(cur, runde)[0], kind: UnitDef | undefined = next && this.c.units.get(next.id);
      if (!next || !kind) break;
      count = next.anzahl;
      m = kindZusaetze(cur, m, kind, next);
      cur = kind;
      n++;
    }
    return h("div", { class: "et-row et-kids" }, h("span", { html: icon("naechster") }), h("span", { text: TEXTS.begriffe.schichten }), row);
  }
}
