// Helden: links die Bildnisse zum Antippen (wer fehlt, zeigt seinen Preis), in der Mitte der Held groß auf seiner Bühne mit
// Name, „Auswählen“ und Preis im Spiel, rechts seine Fähigkeiten. „Alle Stufen“ zieht das Blatt mit den zehn Stufen hoch.
import type { Content } from "@sim/content";
import type { TowerDef } from "@sim/types";
import { towerPrice } from "@sim/balance";
import { TEXTS, fill } from "@sim/texts";
import { bildAdresse } from "../kunst/stil";
import { scheibe } from "../kunst/baumbild";
import { audio } from "../audio";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { geld, geldChip, img } from "../ui/kartenteile";
import { fenster } from "../ui/komponenten";
import { turmFigur, towerIconUrl } from "../ui/sprites";
import { profile } from "../store/app";

const T = TEXTS.ui.helden;
/** Symbol der ersten Stufe: womit der Held von Anfang an angreift. */
const START: Record<string, string> = { H01: "bernstein", H02: "faust", H03: "lampe" };
/** Bindet Zahl und Prozentzeichen mit einem festen Leerzeichen, damit „35 %“ nie umbricht. */
const fest = (t: string): string => t.replace(/(\d) %/g, "$1\u00a0%");

export class HeldenScreen {
  readonly el: HTMLElement;
  private i: number;
  private stufe = 1;
  /** Das Blatt mit Fähigkeiten und Stufen ist hochgezogen. */
  private blatt = false;
  private onKey = (e: KeyboardEvent) => { if (this.el.querySelector(".modal")) return; if (e.key === "Escape") { if (this.blatt) this.zeigeBlatt(false); else this.zurueck(); } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") this.weiter(-1); else if (e.key === "ArrowRight" || e.key === "ArrowDown") this.weiter(1); };

  constructor(parent: HTMLElement, private c: Content, private zurueck: () => void, start?: string) {
    this.el = h("div", { class: "baum-screen helden-screen" });
    parent.append(this.el);
    this.i = Math.max(0, c.helden.findIndex((d) => d.id === (start ?? profile.held)));
    window.addEventListener("keydown", this.onKey);
    this.zeichne();
  }

  private get def(): TowerDef { return this.c.helden[this.i]; }
  private weiter(d: number): void { this.zeige((this.i + d + this.c.helden.length) % this.c.helden.length); }
  private zeige(i: number): void { this.i = i; this.stufe = 1; this.zeichne(); }

  private zeigeBlatt(an: boolean, stufe?: number): void {
    this.blatt = an;
    if (stufe) this.stufe = stufe;
    this.zeichne();
    this.el.querySelector<HTMLElement>(an ? ".hd-zuklappen" : ".hd-auf")?.focus({ preventScroll: true });
  }

  private zeichne(): void {
    const def = this.def, frei = profile.hatHeld(def.id), dabei = profile.held === def.id, da = this.c.helden.filter((d) => profile.hatHeld(d.id)).length;
    // Bildnisse links
    const galerie = h("nav", { class: "hd-galerie", attrs: { "aria-label": T.auswahl } }, h("b", { class: "hd-zahl", text: `${da}/${this.c.helden.length}`, title: fill(T.zahl, { n: da, max: this.c.helden.length }) }), ...this.c.helden.map((d, n) => {
      const offen = profile.hatHeld(d.id), an = n === this.i, preis = fmtInt(profile.heldPreis(d.id));
      const b = button(`hd-bildnis ${d.id}` + (an ? " an" : "") + (offen ? "" : " locked"), `<span class="hd-rahmen" aria-hidden="true"><img src="${towerIconUrl(d)}" alt="" draggable="false"></span>${offen ? "" : `<span class="hd-preis">${img(geld(false))}<b>${preis}</b></span>`}`, () => { this.zeige(n); this.el.querySelector<HTMLElement>(".hd-bildnis.an")?.focus({ preventScroll: true }); }, offen ? d.name : fill(T.kaufenAria, { name: d.name, n: preis }));
      if (an) b.setAttribute("aria-current", "true");
      if (profile.held === d.id) b.append(h("span", { class: "hd-dabei", html: icon("haken") }));
      return b;
    }));
    // Bühne
    const preis = profile.heldPreis(def.id), fehlt = preis - profile.value.affengeld;
    const tat = !frei ? button("bm-frei hd-kauf" + (fehlt > 0 ? " zu" : ""), `<span>${T.kaufen}</span><span class="hd-preis">${img(geld(false))}<b>${fmtInt(preis)}</b></span>`, () => this.kaufen(), fill(T.kaufenAria, { name: def.name, n: fmtInt(preis) }))
      : dabei ? h("p", { class: "hd-gewaehlt", text: T.dabei })
        : button("bm-frei", `<span>${T.waehlen}</span>`, () => this.waehle(), fill(T.waehlenAria, { name: def.name }));
    const buehne = h("section", { class: "hd-buehne" },
      h("header", { class: "hd-banner" }, h("h1", { text: def.name }), h("p", { text: def.held!.titel })),
      h("div", { class: "hd-figur" }, turmFigur(def)),
      h("div", { class: "hd-tat" }, tat, h("p", { class: "bm-kosten", html: `<span>${T.kosten}</span>${icon("banane")}<b>${fmtInt(towerPrice(def, this.c.mode.get("mittel")!))}</b>` })),
      h("div", { class: "hd-text" }, h("p", { text: `${def.rolle} ${def.beschreibung}` }), !frei && fehlt > 0 ? h("p", { class: "hd-fehlt" }, h("b", { text: fill(T.fehlt, { n: fmtInt(fehlt) }) }), " ", T.woher) : null));
    // Rechts: Fähigkeiten als Münzen, darunter „Alle Stufen“
    const rand = h("aside", { class: "hd-rand" }, ...def.held!.faehigkeiten.map((f) => button("hd-muenze", `<span class="hd-kann-ic">${icon(f.icon)}</span><b>${f.name}</b><small>${fill(T.abStufe, { n: f.ab })}</small>`, () => this.zeigeBlatt(true, f.ab), `${f.name}, ${fill(T.abStufe, { n: f.ab })}`)),
      button("hd-auf", `<span>${icon("vor")}</span><b>${T.stufen}</b>`, () => this.zeigeBlatt(true)));
    this.el.className = `baum-screen helden-screen ${def.id}` + (this.blatt ? " offen" : "");
    this.el.replaceChildren(button("bm-zurueck", icon("zurueck"), this.zurueck, T.zurueck), geldChip(profile.value.affengeld, "hd-geld"), galerie, buehne, rand, ...(this.blatt ? [this.stufenblatt(def)] : []));
  }

  /** Hochgezogenes Blatt: beide Fähigkeiten ausführlich, die zehn Stufen und der Satz zur gewählten Stufe. */
  private stufenblatt(def: TowerDef): HTMLElement {
    const koennen = h("div", { class: "hd-koennen" }, ...def.held!.faehigkeiten.map((f) => h("article", { class: "hd-kann" }, h("span", { class: "hd-kann-ic", html: icon(f.icon) }),
      h("div", {}, h("h2", { text: f.name }), h("p", { text: fest(f.text) }), f.verstaerkt ? h("p", { class: "hd-stark", text: fest(fill(T.verstaerkt, { n: f.verstaerkt.ab, text: f.verstaerkt.text })) }) : null), h("b", { class: "hd-ab", text: fill(T.abStufe, { n: f.ab }) }))));
    const stufen = [{ name: T.start, text: def.beschreibung, icon: START[def.id] ?? "stern" }, ...def.pfade.A];
    const leiter = h("div", { class: "hd-stufen", attrs: { role: "group", "aria-label": T.stufen } }, ...stufen.map((s, n) => {
      const an = n + 1 === this.stufe, neu = def.held!.faehigkeiten.some((f) => f.ab === n + 1);
      const b = button("bm-knoten frei" + (an ? " an" : ""), `<span class="bm-scheibe"><img src="${bildAdresse(`kiesel:${s.icon}:frei:${an}:`, () => scheibe(s.icon, "frei", an))}" alt="" draggable="false"><i class="hd-nr">${n + 1}</i>${neu ? `<i class="bm-blitz">${icon("funke")}</i>` : ""}</span><span class="bm-name">${s.name}</span>`,
        () => { this.stufe = n + 1; this.zeichne(); this.el.querySelector<HTMLElement>(".bm-knoten.an")?.focus({ preventScroll: true }); }, `${fill(T.stufe, { n: n + 1 })}: ${s.name}. ${s.text}`);
      b.setAttribute("aria-pressed", String(an));
      return b;
    }));
    const satz = h("p", { class: "hd-satz", attrs: { role: "status" } }, h("b", { text: `${fill(T.stufe, { n: this.stufe })}: ` }), stufen[this.stufe - 1].text);
    return h("section", { class: "hd-blatt", attrs: { "aria-label": T.stufen } }, button("hd-zuklappen", icon("vor"), () => this.zeigeBlatt(false), T.zuklappen), koennen, leiter, satz);
  }

  /** Kaufen fragt einmal nach; reicht das Affengeld nicht, wackelt der Knopf. */
  private kaufen(): void {
    const def = this.def, n = profile.heldPreis(def.id), rest = profile.value.affengeld - n, knopf = this.el.querySelector<HTMLElement>(".hd-kauf")!;
    if (rest < 0) { audio.play("ui_gesperrt"); neuStarten(knopf, "schuettel"); return; }
    this.el.append(fenster({
      titel: fill(T.fragTitel, { name: def.name }), cls: "hd-frage", zu: () => knopf.focus(),
      inhalt: [turmFigur(def), fill(T.fragText, { name: def.name, n: fmtInt(n), rest: fmtInt(rest) })],
      tasten: [{ text: T.kaufen, icon: "haken", art: "primary", on: () => { if (profile.kaufeHeld(def.id)) this.waehle(); } }, { text: T.fragZurueck, icon: "zurueck", on: () => knopf.focus() }],
    }).el);
  }

  private waehle(): void {
    if (!profile.waehleHeld(this.def.id)) { audio.play("ui_gesperrt"); return; }
    audio.play("ui_freischaltung");
    this.zeichne();
    neuStarten(this.el.querySelector<HTMLElement>(".hd-figur")!, "gewaehlt");
  }

  dispose(): void { window.removeEventListener("keydown", this.onKey); this.el.remove(); }
}
