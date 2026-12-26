// Profil (11.5; Aufbau Teil 4, 7.10): Kopf mit Avatar, Level-Blüte und XP-Balken, nächste Freischaltung, Kennzahlen als große
// Kacheln, Siegel als Raster aus Kartenbild und drei Medaillen, Stand des Werkbuchs.
import type { Content } from "@sim/content";
import type { MapDef } from "@sim/types";
import { masterTitle, nextUnlock, type Unlock } from "@sim/progression";
import { BUCH, NAME_MAX, topOf, type BuchTeil } from "../store/profile";
import { profile } from "../store/app";
import { button, fmtInt, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { balken, blattband, levelBluete, medaille } from "../ui/komponenten";
import { mapPreview } from "../render/preview";
import { SPIELARTEN, artName, spielart } from "@sim/spielarten";
import { geldChip, medailleArt, platz } from "../ui/kartenteile";
import { previewWidth } from "./mapSelect";
import { towerIconUrl } from "../ui/sprites";
import { TEXTS, fill } from "@sim/texts";

const T = TEXTS.ui.profil;

export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const hrs = Math.floor(s / 3600), min = Math.floor((s % 3600) / 60);
  if (hrs > 0) return `${hrs} h ${min} min`;
  if (min > 0) return `${min} min`;
  return `${s} s`;
}

/** Text zu einer Freischaltung („Turm Wurzel-Orang-Utan“). */
export const unlockLabel = (c: Content, u: Unlock): string => "Turm " + (c.tower.get(u.id)?.name || u.id);

/** Medaillen, die es insgesamt gibt: je Karte und Spielart eine. */
const MEDAILLEN = SPIELARTEN.filter((a) => a.medaille);

export class ProfileScreen {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private status: HTMLElement;
  private editing = false;
  private unsub: () => void;
  private disposed = false;
  private lauf = 0;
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
      h("div", { class: "card mit-band pf-card pop", attrs: { role: "region", "aria-label": T.titel } },
        blattband(T.titel), button("round-btn mode-back pf-zurueck", icon("zurueck"), () => this.back(), "Zurück zum Hauptmenü"),
        this.body, this.status,
      ),
    );
    parent.append(this.el);
    this.unsub = profile.subscribe(() => this.render());
    this.render();
    window.addEventListener("keydown", this.onKey);
    setTimeout(() => (this.el.querySelector(".mode-back") as HTMLElement | null)?.focus({ preventScroll: true }), 0);
  }

  private render(): void {
    const p = profile.value, pr = profile.pr, xp = profile.xpStand, b = this.body;
    const alt = b.scrollTop;
    b.innerHTML = "";
    if (profile.hinweis) b.append(h("p", { class: "pf-warn", html: icon("info") }, h("span", { text: profile.hinweis })));

    // Kopf: Avatar (antippen: Name ändern), Level-Blüte, XP
    const titel = masterTitle(pr, p.meister);
    const top = topOf(p.stats.turmNutzung);
    const bild = h("img", { attrs: { src: towerIconUrl(this.c.tower.get(top || "T01")!), alt: "", draggable: "false" } });
    const aendern = () => { this.editing = true; this.render(); };
    const avatar = profile.readonly ? h("span", { class: "pf-avatar" }, bild) : button("pf-avatar", "", aendern, T.nameAendern);
    if (!profile.readonly) avatar.append(bild, h("span", { class: "pf-stift", html: icon("stift") }));
    const ziel = xp.meister ? T.bisMeister : fill(T.bisLevel, { n: p.level + 1 });
    const text = fill(T.xpText, { xp: fmtInt(xp.xp), ziel: fmtInt(xp.ziel), rest: fmtInt(xp.ziel - xp.xp), was: ziel });
    const bar = balken(xp.k, "", "pf-balken" + (xp.meister ? " gold" : ""));
    bar.setAttribute("aria-label", text);
    b.append(h("section", { class: "pf-top" }, avatar, levelBluete(p.level, "pf-bluete"),
      h("div", { class: "pf-id" }, this.editing ? this.nameEditor(p.name) : h("h3", { text: p.name }),
        titel ? h("p", { class: "pf-title", text: fill(T.meister, { n: p.meister, titel }) }) : null,
        bar, h("p", { class: "pf-xp", text }), geldChip(p.affengeld, "pf-geld"))));

    // Nächste Freischaltung
    const nx = nextUnlock(profile.table, p.level);
    if (nx) {
      const alle = profile.table.filter((u) => u.level === nx.level);
      const pic = h("img", { attrs: { src: towerIconUrl(this.c.tower.get(nx.id)!), alt: "" } });
      b.append(h("section", { class: "pf-next" }, pic, h("div", {}, h("small", { text: T.naechste }), h("p", {}, h("b", { text: fill(T.aufLevel, { n: nx.level }) + ": " }), alle.map((u) => unlockLabel(this.c, u)).join(", ")))));
    } else b.append(h("section", { class: "pf-next" }, h("p", { text: T.alles })));

    // Statistik
    const st = p.stats, Z = T.zahlen;
    const fav = topOf(st.kartenNutzung);
    const cells: [string, string, string, string?][] = [
      ["spielen", Z.partien, fmtInt(st.partien)],
      ["pokal", Z.siege, fmtInt(st.siege)],
      ["flagge", Z.niederlagen, fmtInt(st.niederlagen), st.aufgegeben ? fill(Z.aufgegeben, { n: fmtInt(st.aufgegeben) }) : ""],
      ["platzer", TEXTS.begriffe.geplatzteSchichten, fmtInt(st.huellen)],
      ["boss", Z.bosse, fmtInt(st.bosseBesiegt)],
      ["runde", Z.runde, st.besteRunde ? fmtInt(st.besteRunde) : "–"],
      ["uhr", Z.zeit, fmtDuration(st.spielzeit)],
      ["zahnrad", Z.turm, top ? this.c.tower.get(top)?.name || top : Z.keinTurm],
      ["karte", Z.karte, fav ? this.c.map.get(fav)?.name || fav : Z.keineKarte],
      ["stern", Z.erstes, p.erstesSpiel ? new Date(p.erstesSpiel).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }) : Z.keinSpiel],
    ];
    b.append(h("h4", { class: "wb-sub", text: T.statistik }));
    b.append(h("div", { class: "pf-stats" }, ...cells.map(([ic, l, v, dazu]) => h("div", { class: "pf-stat" + (/^[\d.–]+$/.test(v) ? "" : " wort") }, h("span", { html: icon(ic) }), h("b", { text: v }), h("small", { text: l + (dazu ? ` (${dazu})` : "") })))));

    // Medaillen: Kartenbild und je Schwierigkeit die Hauptmedaille mit der Zahl der gewonnenen Spielarten
    const zaehle = (x: Record<string, string[]>) => Object.values(x).reduce((n, l) => n + l.length, 0), koop = zaehle(p.koopSiegel);
    const warten: { m: MapDef; img: HTMLImageElement }[] = [];
    b.append(h("h4", { class: "wb-sub", html: icon("siegel") }, h("span", { text: fill(T.siegel, { n: zaehle(p.siegel), max: this.c.maps.length * MEDAILLEN.length }) })));
    b.append(h("div", { class: "pf-seals" }, ...this.c.maps.map((m) => {
      const offen = profile.karteOffen(m.id), won = p.siegel[m.id] || [];
      const label = `${m.name}: ${offen ? (won.length ? "gewonnen: " + won.map((id) => artName(this.c, spielart(id)!.stufe, id)).join(", ") : "noch kein Sieg") : T.karteZu}`;
      const img = h("img", { attrs: { alt: "", width: "160", height: "90", decoding: "async" } });
      warten.push({ m, img });
      return h("div", { class: "pf-seal" + (offen ? "" : " locked"), attrs: { role: "img", "aria-label": label }, title: label, style: { "--mc": m.palette.boden } as Record<string, string> },
        h("span", { class: "pf-seal-bild" }, img, offen ? null : h("span", { class: "pf-seal-lock", html: icon("schloss") })),
        h("span", { class: "pf-seal-map", text: m.name }),
        h("span", { class: "pf-med", attrs: { "aria-hidden": "true" } }, ...this.c.modes.map((x) => {
          const alle = MEDAILLEN.filter((a) => a.stufe === x.id), n = alle.filter((a) => won.includes(a.id)).length;
          return h("span", { class: "pf-orden" }, h("img", { attrs: { src: won.includes(x.id) ? medailleArt(x.id) : platz(), alt: "" } }), h("small", { text: `${n}/${alle.length}` }));
        })));
    })));
    if (koop) b.append(h("p", { class: "pf-koop", text: fill(T.koopSiegel, { n: koop }) }));

    // Werkbuch
    const wb = p.werkbuch, max = (t: BuchTeil) => [...BUCH.values()].filter((x) => x === t).length;
    b.append(h("p", { class: "pf-book", html: icon("buch") + `<span>${fill(T.werkbuch, { ballons: wb.ballons.length, ballonsMax: max("ballons"), luftschiffe: wb.luftschiffe.length, luftschiffeMax: max("luftschiffe"), bosse: wb.bosse.length, bosseMax: max("bosse") })}</span>` }));
    b.scrollTop = alt;
    this.bilder(warten);
  }

  /** Kartenbilder nacheinander, damit das Profil sofort bedienbar ist. */
  private bilder(warten: { m: MapDef; img: HTMLImageElement }[]): void {
    const nr = ++this.lauf, w = previewWidth();
    const next = () => {
      const x = warten.shift();
      if (!x || this.disposed || nr !== this.lauf) return;
      x.img.src = mapPreview(x.m, w);
      x.img.classList.add("ready");
      setTimeout(next, 0);
    };
    setTimeout(next, 60);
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
      button("round-btn pf-ok", icon("haken"), save, "Namen speichern"),
      button("round-btn pf-cancel", icon("schliessen"), () => { this.editing = false; this.render(); }, "Abbrechen"));
    setTimeout(() => { input.focus(); input.select(); }, 0);
    return form;
  }

  private say(t: string): void { this.status.textContent = t; }

  dispose(): void {
    this.disposed = true;
    this.unsub();
    window.removeEventListener("keydown", this.onKey);
    this.el.remove();
  }
}
