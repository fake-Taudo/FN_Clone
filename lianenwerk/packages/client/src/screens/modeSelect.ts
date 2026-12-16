// Modus-Wahl (13.1 Nr. 4): drei große Karten mit Runden, Leben, Start-Kernen und Bossen.
// „Schwer“ erst ab Level 5 (11.3, sonst Schloss). Gibt es einen Spielstand, fragt die Karte: fortsetzen oder neu?
import type { Content } from "@sim/content";
import type { ModeDef } from "@sim/types";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { mapPreview } from "../render/preview";
import { previewWidth } from "./mapSelect";
import { profile, store } from "../store/app";
import { readSave, type SaveFile } from "../store/saves";

const DATE = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

const FLAVOR: Record<ModeDef["id"], string> = {
  leicht: "Viel Startkapital, ein dickes Herzbaum-Polster und günstigere Türme. Ideal zum Kennenlernen.",
  mittel: "Die ausgewogene Werkstatt-Probe: normale Preise, mehr Runden, drei Bosse.",
  schwer: "Teurere Türme, flinkere Rostlinge, nur 100 Leben und vier Bosse bis Runde 80.",
};

export class ModeSelect {
  readonly el: HTMLElement;
  private ask: HTMLElement | null = null;
  private onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    if (this.ask) this.closeAsk(); else this.back();
  };

  constructor(parent: HTMLElement, c: Content, mapId: string, private onPick: (modeId: ModeDef["id"], save: SaveFile | null) => void, private back: () => void) {
    const map = c.map.get(mapId)!;
    const diff = c.mapDifficulty.get(map.schwierigkeit);
    const grid = h("div", { class: "mode-grid", attrs: { role: "list" } });
    for (const m of c.modes) {
      const bosses = m.bosse.length ? "Runde " + m.bosse.join(", ") : "keine";
      const open = profile.isUnlocked("modus", m.id);
      const need = profile.unlockLevel("modus", m.id);
      const save = open ? readSave(store, mapId, m.id) : null;
      const label = open
        ? `${m.name}: ${m.runden} Runden, ${m.leben} Leben, ${m.startKerne} Kerne zu Beginn, Bosse in ${bosses}${save ? `, Spielstand in Runde ${save.runde}` : ""}`
        : `${m.name}: gesperrt, ab Level ${need}`;
      const card = h("button", { class: "mode-card mode-" + m.id + (open ? "" : " locked"), attrs: { type: "button", role: "listitem", "aria-label": label, ...(open ? {} : { "aria-disabled": "true" }) } },
        h("span", { class: "mode-head" }, h("b", { text: m.name }), h("span", { class: "mode-stars", html: icon("stern").repeat(m.id === "leicht" ? 1 : m.id === "mittel" ? 2 : 3) }),
          open && profile.isNew("modus", m.id) ? h("span", { class: "new-badge", text: "NEU" }) : null),
        h("span", { class: "mode-stats" },
          stat("runde", "Runden", String(m.runden)),
          stat("herz", "Leben", fmtInt(m.leben)),
          stat("kern", "Start-Kerne", fmtInt(m.startKerne)),
          stat("boss", "Bosse", bosses),
        ),
        h("span", { class: "mode-text", text: FLAVOR[m.id] }),
        save ? h("span", { class: "mode-save", html: icon("fortsetzen") + `<span>Spielstand: Runde ${save.runde} · ${DATE.format(new Date(save.datum))}</span>` }) : null,
        open ? null : h("span", { class: "mode-lock" }, h("span", { html: icon("schloss") }), h("b", { text: `Ab Level ${need}` }), h("small", { text: `Du bist Level ${profile.value.level}.` })),
      );
      card.addEventListener("click", () => {
        if (!open) { card.classList.remove("nope"); void card.offsetWidth; card.classList.add("nope"); return; }
        if (save) this.askResume(m, save, card); else onPick(m.id, null);
      });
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

  /** Spielstand vorhanden: fortsetzen oder neu beginnen (der alte Stand wird dann überschrieben). */
  private askResume(m: ModeDef, save: SaveFile, from: HTMLElement): void {
    const close = () => { this.closeAsk(); from.focus(); };
    const go = button("big-btn primary", icon("fortsetzen") + `<span>Fortsetzen (Runde ${save.runde})</span>`, () => { this.closeAsk(); this.onPick(m.id, save); });
    const card = h("div", { class: "card modal-card mode-ask pop", attrs: { role: "dialog", "aria-modal": "true", "aria-labelledby": "mode-ask-t" } },
      h("h2", { text: `${m.name}: weiterspielen?`, attrs: { id: "mode-ask-t" } }),
      h("p", { text: `Du hast hier einen Spielstand aus Runde ${save.runde} mit ${save.leben} Leben (${DATE.format(new Date(save.datum))}). Ein Neubeginn überschreibt ihn.` }),
      h("div", { class: "modal-btns" },
        go,
        button("big-btn", icon("neustart") + "<span>Neu beginnen</span>", () => { this.closeAsk(); this.onPick(m.id, null); }),
        button("big-btn", icon("zurueck") + "<span>Zurück</span>", close),
      ),
    );
    this.ask = h("div", { class: "modal mode-ask-wrap" }, card);
    this.ask.addEventListener("click", (e) => { if (e.target === this.ask) close(); });
    this.el.append(this.ask);
    go.focus();
  }

  private closeAsk(): void { this.ask?.remove(); this.ask = null; }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

function stat(ic: string, label: string, value: string): HTMLElement {
  return h("span", { class: "mode-stat" }, h("span", { html: icon(ic) }), h("span", { class: "mode-stat-l", text: label }), h("b", { text: value }));
}
