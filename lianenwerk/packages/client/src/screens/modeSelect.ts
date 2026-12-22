// Modus-Wahl (Teil 4, 7.3): drei große Karten mit Runden, Leben, Start-Bananen und Bossen als Chips und der Medaille des Modus.
// „Schwer“ erst ab Level 5 (11.3, sonst Schloss). Gibt es einen Spielstand, fragt die Karte: fortsetzen oder neu?
import type { Content } from "@sim/content";
import type { ModeDef } from "@sim/types";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { blattband, fenster, medaille } from "../ui/komponenten";
import { mapPreview } from "../render/preview";
import { DIFF_CLASS, MEDAILLE, previewWidth } from "./mapSelect";
import { profile, store } from "../store/app";
import { readSave, type SaveFile } from "../store/saves";
import { TEXTS, fill } from "@sim/texts";

const DATE = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

const FLAVOR: Record<ModeDef["id"], string> = TEXTS.ui.modi;
const T = TEXTS.ui.karten;

export class ModeSelect {
  readonly el: HTMLElement;
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); this.back(); } };

  constructor(parent: HTMLElement, c: Content, mapId: string, private onPick: (modeId: ModeDef["id"], save: SaveFile | null) => void, private back: () => void) {
    const map = c.map.get(mapId)!;
    const diff = c.mapDifficulty.get(map.schwierigkeit);
    const won = profile.value.siegel[mapId] || [];
    const grid = h("div", { class: "mode-grid", attrs: { role: "list" } });
    for (const m of c.modes) {
      const bosses = m.bosse.length ? "Runde " + m.bosse.join(", ") : "keine";
      const open = profile.isUnlocked("modus", m.id);
      const need = profile.unlockLevel("modus", m.id);
      const save = open ? readSave(store, mapId, m.id) : null;
      const siegel = won.includes(m.id);
      const label = open
        ? fill(TEXTS.ui.waehrung.modusAria, { modus: m.name, runden: m.runden, leben: m.leben, n: m.startKerne, bosse: bosses }) + (siegel ? `, ${T.gewonnen}` : "") + (save ? `, Spielstand in Runde ${save.runde}` : "")
        : `${m.name}: gesperrt, ab Level ${need}`;
      const card = h("button", { class: "mode-card mode-" + m.id + (open ? "" : " locked"), attrs: { type: "button", role: "listitem", "aria-label": label, ...(open ? {} : { "aria-disabled": "true" }) } },
        h("span", { class: "mode-head" }, h("b", { text: m.name }), medaille(siegel ? MEDAILLE[m.id] : "leer", `${m.name}: ${siegel ? T.gewonnen : T.leer}`),
          open && profile.isNew("modus", m.id) ? h("span", { class: "new-badge", text: "NEU" }) : null),
        h("span", { class: "mode-stats" },
          chip("runde", fmtInt(m.runden), T.runden),
          chip("herz", fmtInt(m.leben), T.leben),
          chip("banane", fmtInt(m.startKerne), TEXTS.begriffe.startWaehrung, "breit"),
          chip("boss", m.bosse.length ? fill(T.bossRunden, { liste: m.bosse.join(", ") }) : T.keineBosse, "", "breit"),
        ),
        h("span", { class: "mode-text", text: FLAVOR[m.id] }),
        save ? h("span", { class: "mode-save", html: icon("fortsetzen") + `<span>${fill(T.standZeile, { n: save.runde, datum: DATE.format(new Date(save.datum)) })}</span>` }) : null,
        open ? null : h("span", { class: "mode-lock" }, h("span", { html: icon("schloss") }), h("b", { text: fill(T.sperre, { n: need }) }), h("small", { text: fill(T.duBist, { n: profile.value.level }) })),
      );
      card.addEventListener("click", () => {
        if (!open) { card.classList.remove("nope"); void card.offsetWidth; card.classList.add("nope"); return; }
        if (save) this.askResume(m, save, map.name, card); else onPick(m.id, null);
      });
      grid.append(card);
    }
    const shot = h("img", { class: "mode-map-img", attrs: { alt: "", src: mapPreview(map, previewWidth()) } });
    this.el = h("div", { class: "screen mode-screen" },
      h("div", { class: "mode-top" },
        button("round-btn mode-back", icon("zurueck"), () => this.back(), T.modusZurueck),
        blattband(T.modusTitel, "gruen", "h1"),
        h("div", { class: "mode-map" }, shot, h("div", {},
          h("h2", { text: map.name }),
          h("p", {}, h("span", { class: "ms-diff " + DIFF_CLASS[map.schwierigkeit], text: diff?.name || "" }), " ", h("span", { class: "ms-theme", text: map.thema })),
        )),
      ),
      grid,
    );
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    setTimeout(() => (grid.children[1] as HTMLElement | undefined)?.focus({ preventScroll: true }), 0);
  }

  /** Spielstand vorhanden: fortsetzen oder neu beginnen (der alte Stand wird dann überschrieben). */
  private askResume(m: ModeDef, save: SaveFile, karte: string, from: HTMLElement): void {
    this.el.append(fenster({
      titel: T.weiterTitel, cls: "mode-ask", zu: () => from.focus(),
      inhalt: [fill(T.weiterText, { modus: m.name, karte, n: save.runde, leben: save.leben, datum: DATE.format(new Date(save.datum)) })],
      tasten: [
        { text: fill(T.weiter, { n: save.runde }), icon: "fortsetzen", art: "primary", on: () => this.onPick(m.id, save) },
        { text: T.neuBeginnen, icon: "neustart", hinweis: T.ueberschreibt, on: () => this.onPick(m.id, null) },
      ],
    }).el);
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}

/** Stat-Chip: Icon, Zahl und kurzes Wort. */
function chip(ic: string, wert: string, wort: string, cls = ""): HTMLElement {
  return h("span", { class: "stat-chip " + cls }, h("span", { html: icon(ic) }), h("b", { text: wert }), wort ? h("small", { text: wort }) : null);
}
