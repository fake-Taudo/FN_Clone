// Modus-Wahl (13.1 Nr. 4): drei große Karten mit Runden, Leben, Start-Kernen und Bossen.
// Die Sperre „Schwer ab Level 5“ hängt am Werkbank-Level und kommt mit Phase 6; bis dahin sind alle Modi offen.
import type { Content } from "@sim/content";
import type { ModeDef } from "@sim/types";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { mapPreview } from "../render/preview";
import { previewWidth } from "./mapSelect";

const FLAVOR: Record<ModeDef["id"], string> = {
  leicht: "Viel Startkapital, ein dickes Herzbaum-Polster und günstigere Türme. Ideal zum Kennenlernen.",
  mittel: "Die ausgewogene Werkstatt-Probe: normale Preise, mehr Runden, drei Bosse.",
  schwer: "Teurere Türme, flinkere Rostlinge, nur 100 Leben und vier Bosse bis Runde 80.",
};

export class ModeSelect {
  readonly el: HTMLElement;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); this.back(); } };

  constructor(parent: HTMLElement, c: Content, mapId: string, onPick: (modeId: ModeDef["id"]) => void, private back: () => void) {
    const map = c.map.get(mapId)!;
    const diff = c.mapDifficulty.get(map.schwierigkeit);
    const grid = h("div", { class: "mode-grid", attrs: { role: "list" } });
    for (const m of c.modes) {
      const bosses = m.bosse.length ? "Runde " + m.bosse.join(", ") : "keine";
      const card = h("button", { class: "mode-card mode-" + m.id, attrs: { type: "button", role: "listitem", "aria-label": `${m.name}: ${m.runden} Runden, ${m.leben} Leben, ${m.startKerne} Kerne zu Beginn, Bosse in ${bosses}` } },
        h("span", { class: "mode-head" }, h("b", { text: m.name }), h("span", { class: "mode-stars", html: icon("stern").repeat(m.id === "leicht" ? 1 : m.id === "mittel" ? 2 : 3) })),
        h("span", { class: "mode-stats" },
          stat("runde", "Runden", String(m.runden)),
          stat("herz", "Leben", fmtInt(m.leben)),
          stat("kern", "Start-Kerne", fmtInt(m.startKerne)),
          stat("boss", "Bosse", bosses),
        ),
        h("span", { class: "mode-text", text: FLAVOR[m.id] }),
      );
      card.addEventListener("click", () => onPick(m.id));
      grid.append(card);
    }
    const shot = h("img", { class: "mode-map-img", attrs: { alt: "", src: mapPreview(map, previewWidth()) } });
    this.el = h("div", { class: "screen mode-screen" },
      h("div", { class: "mode-top" },
        button("round-btn mode-back", icon("zurueck"), () => this.back(), "Zurück zur Kartenwahl"),
        h("div", { class: "mode-map" }, shot, h("div", {},
          h("h1", { text: map.name }),
          h("p", {}, h("span", { class: "ms-diff " + ({ anfaenger: "d1", mittel: "d2", fortgeschritten: "d3", experte: "d4" } as const)[map.schwierigkeit], text: diff?.name || "" }), " ", h("span", { class: "ms-theme", text: map.thema })),
        )),
      ),
      h("h2", { class: "mode-title", text: "Wie schwer soll es werden?" }),
      grid,
    );
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    setTimeout(() => (grid.children[1] as HTMLElement | undefined)?.focus({ preventScroll: true }), 0);
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

function stat(ic: string, label: string, value: string): HTMLElement {
  return h("span", { class: "mode-stat" }, h("span", { html: icon(ic) }), h("span", { class: "mode-stat-l", text: label }), h("b", { text: value }));
}
