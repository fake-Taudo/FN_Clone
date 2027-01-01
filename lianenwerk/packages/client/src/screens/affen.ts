// Affenmenü: die 27 Türme in vier Gruppen, bis zu sieben Karten in zwei Reihen. Unten wechseln runde Knöpfe die Gruppe, seitlich
// Pfeile (oder Wischen). Eine freie Karte öffnet den Upgrade-Baum, eine gesperrte sagt, wann man sie
// wählen darf oder dass sie in der Geschenkbox steckt.
import type { Content } from "@sim/content";
import { PATHS, type TowerDef } from "@sim/types";
import { TEXTS, fill } from "@sim/texts";
import { audio } from "../audio";
import { geschenkbild } from "../kunst/heim/knoepfe";
import { Heim } from "../kunst/heim/szene";
import { bildAdresse } from "../kunst/stil";
import { profile } from "../store/app";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { affenKarte } from "../ui/affenkarte";
import { GRUPPEN, gruppenBild, gruppenKlasseVon, nachGruppen, type Gruppe } from "../ui/gruppen";
import { icon } from "../ui/icons";
import { Blase, badge, wischen } from "../ui/komponenten";

const T = TEXTS.ui.affen;
/** Zuletzt gezeigte Gruppe: bleibt beim Hin und Her zwischen Hauptmenü und Affen stehen. */
let zuletzt: Gruppe | null = null;

export class AffenScreen {
  readonly el: HTMLElement;
  private gruppe: Gruppe;
  private karten = h("div", { class: "af-karten", attrs: { role: "tabpanel" } });
  private reiter: HTMLElement;
  private hinten: Heim;
  private blase: Blase;
  private ro: ResizeObserver;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape") this.zurueck(); else if (e.key === "ArrowLeft") this.weiter(-1); else if (e.key === "ArrowRight") this.weiter(1); };

  constructor(parent: HTMLElement, private c: Content, private zurueck: () => void, private oeffne: (def: TowerDef) => void, gruppe?: Gruppe) {
    // Zuerst die Gruppe, in der gerade jemand etwas lernen kann
    this.gruppe = gruppe ?? zuletzt ?? GRUPPEN.find((g) => this.von(g).some((t) => this.reif(t))) ?? GRUPPEN[0];
    this.hinten = new Heim(true, false);
    this.reiter = h("nav", { class: "af-gruppen", attrs: { role: "tablist", "aria-label": T.gruppen } });
    this.el = h("div", { class: "affen-screen" },
      h("div", { class: "af-hinten", attrs: { "aria-hidden": "true" } }, this.hinten.el),
      h("h1", { class: "sr-only", text: T.titel }),
      button("bm-zurueck", icon("zurueck"), this.zurueck, T.zurueck),
      h("div", { class: "af-mitte" },
        button("bm-pfeil links", icon("zurueck"), () => this.weiter(-1), T.vorige), this.karten,
        button("bm-pfeil rechts", icon("vor"), () => this.weiter(1), T.naechste)),
      this.reiter);
    parent.append(this.el);
    this.blase = new Blase("af-blase", this.el);
    this.ro = new ResizeObserver(() => { const r = this.el.getBoundingClientRect(); if (r.width) this.hinten.groesse(r.width, r.height); });
    this.ro.observe(this.el);
    wischen(this.karten, (d) => this.weiter(d));
    this.karten.addEventListener("click", (e) => { if (this.karten.dataset.gewischt) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    window.addEventListener("keydown", this.onKey);
    this.zeige(this.gruppe, 0);
  }

  private von(g: Gruppe): TowerDef[] { return nachGruppen(this.c.towers, (id) => profile.rang(id)).filter((t) => t.kategorie === g); }
  private reif(t: TowerDef): boolean { return profile.isUnlocked(t.id) && profile.kannAufwerten(t); }
  private weiter(d: number): void { this.zeige(GRUPPEN[(GRUPPEN.indexOf(this.gruppe) + d + GRUPPEN.length) % GRUPPEN.length], d); }

  /** `d`: Richtung, aus der die Karten hereinkommen (0 = von unten). */
  private zeige(g: Gruppe, d: number): void {
    this.gruppe = zuletzt = g;
    this.blase.zu();
    this.karten.setAttribute("aria-label", g);
    this.karten.style.setProperty("--von", String(d));
    this.karten.replaceChildren(...this.von(g).map((t, i) => this.karte(t, i)));
    neuStarten(this.karten, "kommt");
    const alt = this.reiter.children.length > 0;
    if (!alt) this.reiter.append(...GRUPPEN.map((x) => button("af-gruppe " + gruppenKlasseVon(x), `<span class="af-ring"><img src="${gruppenBild(x)}" alt="" draggable="false"></span><b>${x}</b>`, () => this.zeige(x, Math.sign(GRUPPEN.indexOf(x) - GRUPPEN.indexOf(this.gruppe))), x)));
    [...this.reiter.children].forEach((el, i) => {
      const an = GRUPPEN[i] === g, reif = this.von(GRUPPEN[i]).some((t) => this.reif(t));
      el.classList.toggle("an", an);
      el.setAttribute("role", "tab"); el.setAttribute("aria-selected", String(an));
      el.querySelector(".badge")?.remove();
      if (reif) el.firstElementChild!.append(badge());
    });
  }

  private karte(def: TowerDef, i: number): HTMLElement {
    const frei = profile.isUnlocked(def.id), { art, level } = profile.woher(def.id), box = art === "box", stufen = profile.stufen(def.id), fertig = PATHS.every((p) => stufen[p] >= 5), reif = this.reif(def);
    const b = affenKarte(def, {
      i, zu: !frei,
      fuss: frei ? `<b>${fertig ? T.fertig : fill(T.xp, { n: fmtInt(profile.turmXp(def.id)) })}</b>` : box ? `<img class="af-box" src="${bildAdresse("geschenkbox", geschenkbild)}" alt="" draggable="false"><b>${T.box}</b>` : icon("schloss") + `<b>${fill(T.level, { n: level })}</b>`,
      label: frei ? def.name + (reif ? `, ${T.bereit}` : "") : fill(box ? T.boxAria : T.zuAria, { name: def.name, n: level }),
      tun: (k) => (frei ? this.oeffne(def) : this.gesperrt(k, def, fill(box ? (profile.boxOffen ? T.boxOffen : T.zuBox) : T.zu, { n: level }))),
    });
    if (reif) b.append(badge()); else if (frei && profile.isNew(def.id)) b.append(h("span", { class: "new-badge", text: T.neu }));
    return b;
  }

  private gesperrt(b: HTMLElement, def: TowerDef, wann: string): void {
    audio.play("ui_gesperrt");
    neuStarten(b, "schuettel");
    this.blase.zeige(b.getBoundingClientRect(), "oben", [h("div", { class: "bs-name" }, h("b", { text: def.name })), h("p", { class: "bs-text", text: def.rolle }), h("p", { class: "bs-text", text: wann })], 3800);
  }

  dispose(): void { window.removeEventListener("keydown", this.onKey); this.ro.disconnect(); this.blase.dispose(); this.hinten.dispose(); this.el.remove(); }
}
