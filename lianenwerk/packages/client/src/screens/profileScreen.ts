// Profil (11.5): Name ändern, Level und XP, Meisterstufe, Gesamtstatistik, Siegel je Karte, nächste Freischaltung.
import type { Content } from "@sim/content";
import { masterTitle, nextUnlock, xpForLevel, xpPerMaster, type Unlock } from "@sim/progression";
import { NAME_MAX, topOf } from "../store/profile";
import { profile } from "../store/app";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { medaille } from "../ui/komponenten";
import { MEDAILLE } from "./mapSelect";
import { towerIconUrl } from "../ui/sprites";
import { TEXTS, fill } from "@sim/texts";

const MODES = [["leicht", "Leicht"], ["mittel", "Mittel"], ["schwer", "Schwer"]] as const;

export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const hrs = Math.floor(s / 3600), min = Math.floor((s % 3600) / 60);
  if (hrs > 0) return `${hrs} h ${min} min`;
  if (min > 0) return `${min} min`;
  return `${s} s`;
}

/** Text zu einer Freischaltung („Turm Wurzel-Orang-Utan“). */
export function unlockLabel(c: Content, u: Unlock): string {
  if (u.kind === "turm") return "Turm " + (c.tower.get(u.id)?.name || u.id);
  if (u.kind === "karte") return "Karte " + (c.map.get(u.id)?.name || u.id);
  return "Modus " + (c.mode.get(u.id)?.name || u.id);
}

export class ProfileScreen {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private status: HTMLElement;
  private editing = false;
  private unsub: () => void;
  private onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    e.preventDefault();
    if (this.editing) { this.editing = false; this.render(); return; }
    this.back();
  };

  constructor(parent: HTMLElement, private c: Content, private back: () => void) {
    this.body = h("div", { class: "pf-body" });
    this.status = h("p", { class: "pf-status", attrs: { role: "status" } });
    this.el = h("div", { class: "screen pf-screen" },
      h("div", { class: "card pf-card pop", attrs: { role: "region", "aria-label": "Profil" } },
        h("div", { class: "st-head" }, button("round-btn mode-back", icon("zurueck"), () => this.back(), "Zurück zum Hauptmenü"), h("h2", { html: icon("profil") + "<span>Profil</span>" })),
        this.body,
        this.status,
      ),
    );
    parent.append(this.el);
    this.unsub = profile.subscribe(() => this.render());
    this.render();
    window.addEventListener("keydown", this.onKey);
    setTimeout(() => (this.el.querySelector(".mode-back") as HTMLElement | null)?.focus({ preventScroll: true }), 0);
  }

  private render(): void {
    const p = profile.value;
    const pr = profile.pr;
    const b = this.body;
    b.innerHTML = "";
    if (profile.hinweis) b.append(h("p", { class: "pf-warn", html: icon("info") + `<span>${profile.hinweis}</span>` }));

    // Name, Level, XP
    const atMax = p.level >= pr.maxLevel;
    const need = atMax ? xpPerMaster(pr) : xpForLevel(pr, p.level);
    const k = Math.max(0, Math.min(1, p.xp / need));
    const title = masterTitle(pr, p.meister);
    const top = topOf(p.stats.turmNutzung);
    const avatar = this.c.tower.get(top || "T01")!;
    const nameRow = this.editing ? this.nameEditor(p.name) : h("div", { class: "pf-name" },
      h("h3", { text: p.name }),
      profile.readonly ? null : button("round-btn pf-edit", icon("stift"), () => { this.editing = true; this.render(); }, "Namen ändern"),
    );
    b.append(h("section", { class: "pf-top" },
      h("img", { class: "pf-avatar", attrs: { src: towerIconUrl(avatar, 128), alt: "" } }),
      h("div", { class: "pf-id" },
        nameRow,
        h("p", { class: "pf-level" }, h("b", { text: `Level ${p.level}` }), atMax ? ` von ${pr.maxLevel}` : "", title ? h("span", { class: "pf-title", html: icon("stern") + `<span>Meisterstufe ${p.meister}: ${title}</span>` }) : null),
        h("div", { class: "xp-bar", attrs: { role: "progressbar", "aria-label": atMax ? "Fortschritt zur nächsten Meisterstufe" : `Fortschritt zu Level ${p.level + 1}`, "aria-valuemin": "0", "aria-valuemax": String(need), "aria-valuenow": String(p.xp) } },
          h("i", { style: { width: (k * 100).toFixed(1) + "%" } })),
        h("p", { class: "pf-xp", text: `${fmtInt(p.xp)} / ${fmtInt(need)} XP · noch ${fmtInt(need - p.xp)} bis ${atMax ? "zur nächsten Meisterstufe" : "Level " + (p.level + 1)}` }),
      ),
    ));

    // Nächste Freischaltung
    const nx = nextUnlock(profile.table, p.level);
    if (nx) {
      const pic = nx.kind === "turm" ? h("img", { attrs: { src: towerIconUrl(this.c.tower.get(nx.id)!, 64), alt: "" } }) : h("span", { class: "wb-glyph", html: icon(nx.kind === "karte" ? "karte" : "flagge"), style: { "--gc": "#FFE08A" } });
      const all = profile.table.filter((u) => u.level === nx.level);
      b.append(h("section", { class: "pf-next" }, pic, h("p", {}, h("b", { text: `Auf Level ${nx.level}: ` }), all.map((u) => unlockLabel(this.c, u)).join(", "))));
    } else if (!atMax) {
      b.append(h("section", { class: "pf-next" }, h("p", { text: "Alles freigeschaltet." })));
    }

    // Statistik
    const st = p.stats;
    const fav = topOf(st.kartenNutzung);
    const towerName = top ? this.c.tower.get(top)?.name || top : "noch keiner";
    const cells: [string, string, string][] = [
      ["spielen", "Partien", fmtInt(st.partien)],
      ["pokal", "Siege", fmtInt(st.siege)],
      ["flagge", "Niederlagen", fmtInt(st.niederlagen) + (st.aufgegeben ? ` (+${fmtInt(st.aufgegeben)} aufgegeben)` : "")],
      ["platzer", TEXTS.begriffe.geplatzteSchichten, fmtInt(st.huellen)],
      ["zahnrad", "Meistgenutzter Turm", towerName],
      ["karte", "Lieblingskarte", fav ? this.c.map.get(fav)?.name || fav : "noch keine"],
      ["runde", "Beste Runde", st.besteRunde ? fmtInt(st.besteRunde) : "–"],
      ["boss", "Bosse besiegt", fmtInt(st.bosseBesiegt)],
      ["uhr", "Spielzeit", fmtDuration(st.spielzeit)],
      ["stern", "Erstes Spiel", p.erstesSpiel ? new Date(p.erstesSpiel).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) : "noch nicht"],
    ];
    b.append(h("h4", { class: "wb-sub", text: "Statistik" }));
    b.append(h("div", { class: "pf-stats" }, ...cells.map(([ic, l, v]) => h("div", { class: "pf-stat" }, h("span", { html: icon(ic) }), h("small", { text: l }), h("b", { text: v })))));

    // Siegel
    const sealCount = Object.values(p.siegel).reduce((n, l) => n + l.length, 0);
    b.append(h("h4", { class: "wb-sub", html: icon("siegel") + `<span>Siegel ${sealCount} / ${this.c.maps.length * 3}</span>` }));
    b.append(h("div", { class: "pf-seals" }, ...this.c.maps.map((m) => {
      const open = profile.isUnlocked("karte", m.id);
      const won = p.siegel[m.id] || [];
      const label = `${m.name}: ${open ? (won.length ? "gewonnen auf " + won.map((x) => MODES.find(([id]) => id === x)![1]).join(", ") : "noch kein Sieg") : "ab Level " + m.level}`;
      return h("div", { class: "pf-seal-row" + (open ? "" : " locked"), attrs: { role: "img", "aria-label": label }, title: label },
        h("span", { class: "pf-seal-map", text: open ? m.name : "Ab Level " + m.level }),
        h("span", { class: "pf-med", attrs: { "aria-hidden": "true" } }, ...MODES.map(([id]) => medaille(won.includes(id) ? MEDAILLE[id] : "leer"))),
      );
    })));

    // Werkbuch
    const wb = p.werkbuch;
    b.append(h("p", { class: "pf-book", html: icon("buch") + `<span>${fill(TEXTS.ui.profil.werkbuch, { ballons: wb.rostlinge.length, ballonsMax: this.c.enemies.length, waechter: wb.waechter.length, waechterMax: this.c.guardians.length, bosse: wb.bosse.length, bosseMax: this.c.bosses.length })}</span>` }));
  }

  private nameEditor(current: string): HTMLElement {
    const input = h("input", { class: "pf-input", attrs: { type: "text", maxlength: String(NAME_MAX), value: current, "aria-label": `Neuer Name, höchstens ${NAME_MAX} Zeichen`, autocomplete: "off", spellcheck: "false", enterkeyhint: "done" } });
    const save = () => {
      const n = profile.rename(input.value);
      if (!n) { this.say(`Der Name darf nicht leer sein (höchstens ${NAME_MAX} Zeichen).`); input.focus(); return; }
      this.editing = false;
      this.render();
      this.say(`Name geändert: ${n}`);
    };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); save(); } });
    const form = h("div", { class: "pf-name pf-name-edit" }, input,
      button("round-btn pf-ok", icon("weiter"), save, "Namen speichern"),
      button("round-btn pf-cancel", icon("schliessen"), () => { this.editing = false; this.render(); }, "Abbrechen"));
    setTimeout(() => { input.focus(); input.select(); }, 0);
    return form;
  }

  private say(t: string): void { this.status.textContent = t; }

  dispose(): void {
    this.unsub();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}
