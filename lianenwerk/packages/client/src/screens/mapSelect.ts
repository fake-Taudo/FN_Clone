// Kartenwahl (13.1 Nr. 3): alle 20 Karten mit Vorschaubild aus dem Spiel, Name, Schwierigkeit und Thema.
// Level-Sperren und Siegel je Modus kommen mit dem Fortschritt (Phase 6) dazu.
import type { Content } from "@sim/content";
import type { MapDef } from "@sim/types";
import { mapPreview } from "../render/preview";
import { h } from "../ui/dom";

const DIFF_CLASS: Record<MapDef["schwierigkeit"], string> = { anfaenger: "d1", mittel: "d2", fortgeschritten: "d3", experte: "d4" };

export class MapSelect {
  readonly el: HTMLElement;
  private timer = 0;
  private disposed = false;

  constructor(parent: HTMLElement, private c: Content, onPick: (mapId: string) => void) {
    const grid = h("div", { class: "ms-grid", attrs: { role: "list" } });
    const pending: { def: MapDef; img: HTMLImageElement }[] = [];
    for (const def of c.maps) {
      const img = h("img", { class: "ms-img", attrs: { alt: "", width: "320", height: "180", decoding: "async" } });
      const diff = c.mapDifficulty.get(def.schwierigkeit);
      const card = h("button", { class: "ms-card", attrs: { type: "button", role: "listitem", "aria-label": `${def.name}, ${diff?.name || ""}, ${def.thema}` },
        style: { "--mc": def.palette.boden, "--ma": def.palette.akzent || "#F2C14E" } },
        h("div", { class: "ms-shot" }, img, h("span", { class: "ms-no", text: String(Number(def.id.slice(1))) })),
        h("div", { class: "ms-info" },
          h("b", { class: "ms-name", text: def.name }),
          h("div", { class: "ms-tags" },
            h("span", { class: "ms-diff " + DIFF_CLASS[def.schwierigkeit], text: diff?.name || def.schwierigkeit }),
            h("span", { class: "ms-theme" }, h("i", { class: "ms-dot" }), def.thema),
          ),
        ),
      );
      card.addEventListener("click", () => onPick(def.id));
      grid.append(card);
      pending.push({ def, img });
    }
    this.el = h("div", { class: "screen map-select" },
      h("header", { class: "ms-head" }, h("h1", { text: "Wähle eine Karte" }), h("p", { text: "Jede Karte hat ihre eigene Besonderheit. Vor dem Start erklärt Ranka sie dir." })),
      grid,
    );
    parent.append(this.el);
    (grid.querySelector("button") as HTMLButtonElement | null)?.focus({ preventScroll: true });
    // Vorschaubilder nacheinander rendern, damit die Seite sofort bedienbar ist
    const w = Math.min(640, Math.round(320 * Math.min(2, window.devicePixelRatio || 1)));
    const next = () => {
      if (this.disposed) return;
      const p = pending.shift();
      if (!p) return;
      p.img.src = mapPreview(p.def, w);
      p.img.classList.add("ready");
      this.timer = window.setTimeout(next, 0);
    };
    this.timer = window.setTimeout(next, 30);
  }

  dispose(): void {
    this.disposed = true;
    clearTimeout(this.timer);
    this.el.remove();
  }
}
