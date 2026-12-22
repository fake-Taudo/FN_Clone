// Kartenwahl (Teil 4, 7.3): alle 20 Karten mit Vorschaubild aus dem Spiel, Name, Schwierigkeit und Thema,
// Filter nach Schwierigkeit, Level-Sperre mit Fortschritt, drei Medaillen für Leicht/Mittel/Schwer und „NEU“.
import type { Content } from "@sim/content";
import type { MapDef, ModeDef } from "@sim/types";
import { TEXTS, fill } from "@sim/texts";
import { mapPreview } from "../render/preview";
import { button, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { balken, blattband, medaille, type MedailleArt } from "../ui/komponenten";
import { profile, store } from "../store/app";
import { listSaves } from "../store/saves";
import { levelGruppe } from "./mainMenu";

const T = TEXTS.ui.karten;
export const MEDAILLE: Record<ModeDef["id"], MedailleArt> = { leicht: "bronze", mittel: "silber", schwer: "gold" };
export const DIFF_CLASS: Record<MapDef["schwierigkeit"], string> = { anfaenger: "d1", mittel: "d2", fortgeschritten: "d3", experte: "d4" };

/** Breite der Vorschaubilder (auch von der Modus-Wahl genutzt, damit der Zwischenspeicher trifft). */
export function previewWidth(): number {
  return Math.min(640, Math.round(320 * Math.min(2, window.devicePixelRatio || 1)));
}

type Filter = "alle" | MapDef["schwierigkeit"];
/** Der gewählte Filter bleibt für die Sitzung. */
let filter: Filter = "alle";

export class MapSelect {
  readonly el: HTMLElement;
  private timer = 0;
  private disposed = false;
  private note = h("div", { class: "ms-note", attrs: { role: "status", "aria-live": "polite" } });
  private noteT = 0;
  private cards: { def: MapDef; el: HTMLElement }[] = [];
  private chips = h("div", { class: "ms-filter", attrs: { role: "group", "aria-label": T.filter } });
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && this.onBack) { e.preventDefault(); this.onBack(); } };

  constructor(parent: HTMLElement, private c: Content, onPick: (mapId: string) => void, private onBack: (() => void) | null = null, focusMap: string | null = null, onProfile: (() => void) | null = null) {
    const grid = h("div", { class: "ms-grid", attrs: { role: "list" } });
    const pending: { def: MapDef; img: HTMLImageElement }[] = [];
    const saved = new Set(listSaves(store).map((f) => f.karte));
    const p = profile.value;
    for (const def of c.maps) {
      const img = h("img", { class: "ms-img", attrs: { alt: "", width: "320", height: "180", decoding: "async" } });
      const diff = c.mapDifficulty.get(def.schwierigkeit);
      const open = profile.isUnlocked("karte", def.id);
      const won = p.siegel[def.id] || [];
      const seals = h("span", { class: "ms-seals" }, ...c.modes.map((m) => medaille(won.includes(m.id) ? MEDAILLE[m.id] : "leer", `${m.name}: ${won.includes(m.id) ? T.gewonnen : T.leer}`)));
      const sealText = won.length ? `Gewonnen: ${c.modes.filter((m) => won.includes(m.id)).map((m) => m.name).join(", ")}` : "noch kein Siegel";
      const label = open ? `${def.name}, ${diff?.name || ""}, ${def.thema}, ${sealText}${saved.has(def.id) ? ", Spielstand vorhanden" : ""}` : `${def.name}, gesperrt, ab Level ${def.level}`;
      const card = h("button", { class: "ms-card" + (open ? "" : " locked"), attrs: { type: "button", role: "listitem", "aria-label": label, ...(open ? {} : { "aria-disabled": "true" }) },
        style: { "--mc": def.palette.boden, "--ma": def.palette.akzent || "#F2C14E" } },
        h("div", { class: "ms-shot" }, img, h("span", { class: "ms-no", text: String(Number(def.id.slice(1))) }),
          open ? null : h("span", { class: "ms-lock" }, h("span", { html: icon("schloss") }), h("b", { text: fill(T.sperre, { n: def.level }) }),
            balken((p.level - 1) / Math.max(1, def.level - 1), "", "schmal"), h("small", { text: fill(T.nochLevel, { n: def.level - p.level }) })),
          open && profile.isNew("karte", def.id) ? h("span", { class: "new-badge", text: "NEU" }) : null,
          open ? seals : null,
          open && saved.has(def.id) ? h("span", { class: "ms-saved", html: icon("fortsetzen"), title: "Spielstand vorhanden" }) : null),
        h("div", { class: "ms-info" },
          h("b", { class: "ms-name", text: def.name }),
          h("div", { class: "ms-tags" },
            h("span", { class: "ms-diff " + DIFF_CLASS[def.schwierigkeit], text: diff?.name || def.schwierigkeit }),
            h("span", { class: "ms-theme" }, h("i", { class: "ms-dot" }), def.thema),
          ),
        ),
      );
      card.addEventListener("click", () => {
        if (open) { card.classList.add("gewaehlt"); onPick(def.id); return; }
        card.classList.remove("nope"); void card.offsetWidth; card.classList.add("nope");
        this.say(fill(T.sperreHinweis, { karte: def.name, level: def.level, du: p.level }));
      });
      grid.append(card);
      this.cards.push({ def, el: card });
      pending.push({ def, img });
    }
    const start = focusMap ? c.map.get(focusMap) : undefined;
    if (start && filter !== "alle" && start.schwierigkeit !== filter) filter = "alle";
    this.el = h("div", { class: "screen map-select" },
      h("header", { class: "ms-head" },
        onBack ? button("round-btn ms-back", icon("zurueck"), () => onBack(), T.zurueck) : null,
        blattband(T.titel, "gruen", "h1"),
        levelGruppe("klein ms-level", () => (onProfile ?? onBack ?? (() => {}))())),
      this.chips,
      grid,
      this.note,
    );
    parent.append(this.el);
    this.filtern();
    profile.markGezeigt("karte");
    profile.markGezeigt("modus");
    const ziel = this.cards.find((x) => x.def.id === focusMap) ?? this.cards.find((x) => !x.el.hidden) ?? this.cards[0];
    ziel?.el.focus({ preventScroll: !focusMap });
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

  private filtern(): void {
    const da = [...new Set(this.c.maps.map((m) => m.schwierigkeit))];
    const wahl: [Filter, string][] = [["alle", T.alle], ...da.map((d): [Filter, string] => [d, this.c.mapDifficulty.get(d)?.name || d])];
    this.chips.replaceChildren(...wahl.map(([id, name]) => {
      const n = id === "alle" ? this.cards.length : this.cards.filter((x) => x.def.schwierigkeit === id).length;
      const b = button("ms-chip" + (id === filter ? " on" : "") + (id === "alle" ? "" : " " + DIFF_CLASS[id]), `<span>${name}</span><small>${n}</small>`, () => { filter = id; this.filtern(); this.chips.querySelector<HTMLElement>(".on")?.focus(); this.el.scrollTop = 0; });
      b.setAttribute("aria-pressed", String(id === filter));
      return b;
    }));
    for (const x of this.cards) x.el.hidden = filter !== "alle" && x.def.schwierigkeit !== filter;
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
