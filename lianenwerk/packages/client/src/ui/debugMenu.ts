// Entwicklermenü (11.6): nur mit ?debug=1. Level setzen, alles freischalten, Kerne, Runde überspringen, Boss sofort.
// Unauffällig unten links; nie in der normalen Oberfläche.
import type { Content } from "@sim/content";
import type { GameSession } from "../game/session";
import { profile } from "../store/app";
import { button, h } from "./dom";
import { icon } from "./icons";
import { TEXTS } from "@sim/texts";

export class DebugMenu {
  readonly el: HTMLElement;
  private panel: HTMLElement;

  constructor(private c: Content, private session: () => GameSession | null, private refresh: () => void) {
    this.panel = h("div", { class: "dbg-panel", attrs: { hidden: "", role: "dialog", "aria-label": "Entwicklermenü" } });
    const toggle = button("dbg-toggle", icon("zahnrad") + "<span>Debug</span>", () => this.toggle(), "Entwicklermenü");
    this.el = h("div", { class: "dbg" }, toggle, this.panel);
    document.body.append(this.el);
    // Für die Screenshot-Tour: wo steht gerade ein Ballon? (nur mit ?debug=1)
    (window as unknown as { __lwEnemyPoint: () => [number, number] | null }).__lwEnemyPoint = () => this.session()?.debugEnemyPoint() ?? null;
    // Für die Prüfungen der Bananenplantage: Bildschirmpunkte der Bananen und Geldsäcke
    (window as unknown as { __lwErnte: () => unknown }).__lwErnte = () => this.session()?.debugErnte() ?? null;
    // Für die Bilder der Türme: Befehl direkt an die Simulation, z. B. einen Turm genau an eine Stelle setzen
    (window as unknown as { __lwBefehl: (b: unknown) => unknown }).__lwBefehl = (b) => this.session()?.debugBefehl(b as never) ?? null;
    (window as unknown as { __lwPlatz: () => unknown }).__lwPlatz = () => this.session()?.debugPlatz() ?? null;
    (window as unknown as { __lwFrames: () => number[] }).__lwFrames = () => this.session()?.debugFrames() ?? [];
  }

  private toggle(): void {
    this.panel.hidden = !this.panel.hidden;
    if (!this.panel.hidden) this.render();
  }

  private render(): void {
    const s = this.session();
    const lvl = h("input", { attrs: { type: "number", min: "1", max: String(profile.pr.maxLevel), value: String(profile.value.level), "aria-label": "Level" } }) as HTMLInputElement;
    const boss = h("select", { attrs: { "aria-label": "Boss" } }, ...this.c.bosses.map((b, i) => h("option", { attrs: { value: String(i + 1) }, text: b.name }))) as HTMLSelectElement;
    const note = h("p", { class: "dbg-note", attrs: { role: "status" } });
    const say = (t: string) => { note.textContent = t; };
    this.panel.innerHTML = "";
    const parts: (HTMLElement | null)[] = [
      h("b", { text: "Entwicklermenü" }),
      h("div", { class: "dbg-row" }, lvl, button("dbg-btn", "Level setzen", () => { profile.setLevel(Number(lvl.value)); say(`Level ${profile.value.level}`); if (!s) this.refresh(); })),
      h("div", { class: "dbg-row" }, button("dbg-btn", profile.unlockAll ? "Freischaltung normal" : "Alles freischalten", () => { profile.unlockAll = !profile.unlockAll; this.render(); if (!s) this.refresh(); }),
        button("dbg-btn", "+500 " + TEXTS.ui.profil.affengeld, () => { profile.gibAffengeld(500); say(`${profile.value.affengeld} ${TEXTS.ui.profil.affengeld}`); if (!s) this.refresh(); })),
      s ? h("div", { class: "dbg-row" },
        button("dbg-btn", TEXTS.ui.waehrung.debugPlus, () => void s.debug("kerne", 1000).then(say)),
        button("dbg-btn", "Runde überspringen", () => void s.debug("runde").then(say))) : null,
      s ? h("div", { class: "dbg-row" }, boss, button("dbg-btn", "Boss sofort", () => void s.debug("boss", Number(boss.value)).then(say))) : null,
      note,
    ];
    this.panel.append(...parts.filter((x): x is HTMLElement => x !== null));
  }
}
