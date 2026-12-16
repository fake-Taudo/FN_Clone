// Kartenwahl (13.1 Nr. 3): alle 20 Karten mit Vorschaubild aus dem Spiel, Name, Schwierigkeit und Thema,
// Level-Sperre (sichtbar, als Silhouette mit Schloss), drei Siegel für Leicht/Mittel/Schwer und „NEU“.
import type { Content } from "@sim/content";
import type { MapDef } from "@sim/types";
import { mapPreview } from "../render/preview";
import { button, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { profile, store } from "../store/app";
import { listSaves } from "../store/saves";

const SEAL_MODES = [["leicht", "Leicht"], ["mittel", "Mittel"], ["schwer", "Schwer"]] as const;

/** Breite der Vorschaubilder (auch von der Modus-Wahl genutzt, damit der Zwischenspeicher trifft). */
export function previewWidth(): number {
  return Math.min(640, Math.round(320 * Math.min(2, window.devicePixelRatio || 1)));
}

const DIFF_CLASS: Record<MapDef["schwierigkeit"], string> = { anfaenger: "d1", mittel: "d2", fortgeschritten: "d3", experte: "d4" };

export class MapSelect {
  readonly el: HTMLElement;
  private timer = 0;
  private disposed = false;
  private note = h("div", { class: "ms-note", attrs: { role: "status", "aria-live": "polite" } });
  private noteT = 0;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && this.onBack) { e.preventDefault(); this.onBack(); } };

  constructor(parent: HTMLElement, private c: Content, onPick: (mapId: string) => void, private onBack: (() => void) | null = null, focusMap: string | null = null) {
    const grid = h("div", { class: "ms-grid", attrs: { role: "list" } });
    const pending: { def: MapDef; img: HTMLImageElement }[] = [];
    const saved = new Set(listSaves(store).map((f) => f.karte));
    const p = profile.value;
    for (const def of c.maps) {
      const img = h("img", { class: "ms-img", attrs: { alt: "", width: "320", height: "180", decoding: "async" } });
      const diff = c.mapDifficulty.get(def.schwierigkeit);
      const open = profile.isUnlocked("karte", def.id);
      const won = p.siegel[def.id] || [];
      const seals = h("span", { class: "ms-seals", attrs: { "aria-hidden": "true" } },
        ...SEAL_MODES.map(([m, name]) => h("i", { class: "ms-seal " + m + (won.includes(m) ? " won" : ""), html: icon("siegel"), title: `${name}: ${won.includes(m) ? "gewonnen" : "noch offen"}` })));
      const sealText = won.length ? `Gewonnen: ${SEAL_MODES.filter(([m]) => won.includes(m)).map(([, n]) => n).join(", ")}` : "noch kein Siegel";
      const label = open ? `${def.name}, ${diff?.name || ""}, ${def.thema}, ${sealText}${saved.has(def.id) ? ", Spielstand vorhanden" : ""}` : `${def.name}, gesperrt, ab Level ${def.level}`;
      const card = h("button", { class: "ms-card" + (open ? "" : " locked"), attrs: { type: "button", role: "listitem", "aria-label": label, ...(open ? {} : { "aria-disabled": "true" }) },
        style: { "--mc": def.palette.boden, "--ma": def.palette.akzent || "#F2C14E" } },
        h("div", { class: "ms-shot" }, img, h("span", { class: "ms-no", text: String(Number(def.id.slice(1))) }),
          open ? null : h("span", { class: "ms-lock" }, h("span", { html: icon("schloss") }), h("b", { text: `Ab Level ${def.level}` })),
          open && profile.isNew("karte", def.id) ? h("span", { class: "new-badge", text: "NEU" }) : null,
          open && saved.has(def.id) ? h("span", { class: "ms-saved", html: icon("fortsetzen"), title: "Spielstand vorhanden" }) : null),
        h("div", { class: "ms-info" },
          h("b", { class: "ms-name", text: def.name }),
          h("div", { class: "ms-tags" },
            h("span", { class: "ms-diff " + DIFF_CLASS[def.schwierigkeit], text: diff?.name || def.schwierigkeit }),
            h("span", { class: "ms-theme" }, h("i", { class: "ms-dot" }), def.thema),
            seals,
          ),
        ),
      );
      card.addEventListener("click", () => {
        if (open) { onPick(def.id); return; }
        card.classList.remove("nope"); void card.offsetWidth; card.classList.add("nope");
        this.say(`${def.name} gibt es ab Level ${def.level}. Du bist Level ${p.level}: Jede Partie bringt XP, auch eine verlorene.`);
      });
      grid.append(card);
      pending.push({ def, img });
    }
    this.el = h("div", { class: "screen map-select" },
      h("header", { class: "ms-head" },
        onBack ? button("round-btn ms-back", icon("zurueck"), () => onBack(), "Zurück zum Hauptmenü") : null,
        h("div", { class: "ms-title" }, h("h1", { text: "Wähle eine Karte" }), h("p", { text: "Jede Karte hat ihre eigene Besonderheit. Vor dem Start erklärt Ranka sie dir." })),
        h("span", { class: "ms-level", html: icon("profil") + `<span>Level <b>${p.level}</b></span>` })),
      grid,
      this.note,
    );
    parent.append(this.el);
    const idx = focusMap ? Math.max(0, c.maps.findIndex((m) => m.id === focusMap)) : 0;
    (grid.children[idx] as HTMLButtonElement | undefined)?.focus({ preventScroll: !focusMap });
    window.addEventListener("keydown", this.onKey);
    // Vorschaubilder nacheinander rendern, damit die Seite sofort bedienbar ist
    const w = previewWidth();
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

  /** Kurzer Hinweis unten (z. B. warum eine Karte gesperrt ist). */
  private say(text: string): void {
    this.note.textContent = text;
    this.note.classList.add("show");
    clearTimeout(this.noteT);
    this.noteT = window.setTimeout(() => this.note.classList.remove("show"), 3600);
  }

  dispose(): void {
    this.disposed = true;
    clearTimeout(this.timer);
    clearTimeout(this.noteT);
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}
