// Kartenwahl: sechs Karten je Seite in Holzrahmen mit ihren Medaillen, unten die vier Kartenstufen. Seiten wechseln mit den
// gelben Pfeilen, durch Wischen oder mit den Pfeiltasten. Höhere Stufen gehen nach Siegen auf 3, 5 und 10 verschiedenen
// Karten auf; danach schaltet ein Tipp jede Karte einzeln frei.
import type { Content } from "@sim/content";
import { KARTENSTUFEN, MAKELLOS, SPIELARTEN, kartenRahmen, kartenStand, siegeKarten, siegeNoetig, type MedaillenStufe } from "@sim/spielarten";
import { TEXTS, fill } from "@sim/texts";
import type { MapDef } from "@sim/types";
import { audio } from "../audio";
import { TASTENBILD } from "../kunst/modusbilder";
import { bildAdresse } from "../kunst/stil";
import { HEIMKNOPF } from "../kunst/heim/knoepfe";
import { mapPreview } from "../render/preview";
import { profile, store } from "../store/app";
import { listSaves } from "../store/saves";
import { icon } from "../ui/icons";
import { button, h, neuStarten } from "../ui/dom";
import { DorfHinten, ecktaste, img, linksUnten, medailleArt, medailleSchwarz, platz, schloss, stand, stufenBild } from "../ui/kartenteile";
import { badge, wischen } from "../ui/komponenten";

const T = TEXTS.ui.karten;
export const DIFF_CLASS: Record<MapDef["schwierigkeit"], string> = { anfaenger: "d1", mittel: "d2", fortgeschritten: "d3", experte: "d4" };
const JE_SEITE = 6;
/** Die vier Plätze unter dem Kartenbild: groß die Hauptmedaille, darunter klein die übrigen dieser Stufe. */
const PLAETZE: { haupt: string; stufen: MedaillenStufe[] }[] = [
  { haupt: "leicht", stufen: ["bronze"] }, { haupt: "mittel", stufen: ["silber"] }, { haupt: "schwer", stufen: ["gold"] }, { haupt: "unplatzbar", stufen: ["schaedel", "rot"] },
];

/** Breite der Vorschaubilder (auch von der Modus-Wahl genutzt, damit der Zwischenspeicher trifft). */
export function previewWidth(): number {
  return Math.min(640, Math.round(320 * Math.min(2, window.devicePixelRatio || 1)));
}

/** Ohne `held` und `koop` ist es die reine Auswahl für die Koop-Lobby. */
export interface KartenWege { karte: (id: string) => void; zurueck: () => void; held?: () => void; koop?: () => void; /** Auswahl für einen Boss-Kampf. */ boss?: boolean }
interface Seite { stufe: MapDef["schwierigkeit"] | null; karten: MapDef[] }

export class MapSelect {
  readonly el: HTMLElement;
  private seiten: Seite[] = [];
  private nr = 0;
  private suchwort = "";
  private timer = 0;
  private hinten: DorfHinten;
  private gitter = h("div", { class: "kw-gitter", attrs: { role: "list" } });
  private punkte = h("div", { class: "kw-punkte", attrs: { "aria-hidden": "true" } });
  private stufen = h("nav", { class: "kw-stufen", attrs: { "aria-label": T.stufen } });
  private note = h("div", { class: "ms-note", attrs: { role: "status", "aria-live": "polite" } });
  private noteT = 0;
  private suche: HTMLInputElement;
  private onKey = (e: KeyboardEvent) => {
    if (this.el.querySelector(".modal")) return;
    if (e.key === "Escape") { e.preventDefault(); if (this.el.classList.contains("sucht")) this.sucheAuf(false); else this.weg.zurueck(); }
    else if (document.activeElement === this.suche) return;
    else if (e.key === "PageUp") this.blaettern(-1); else if (e.key === "PageDown") this.blaettern(1);
  };

  constructor(parent: HTMLElement, private c: Content, private weg: KartenWege, focusMap: string | null = null) {
    this.suche = h("input", { class: "kw-suchfeld", attrs: { type: "search", placeholder: T.suche, "aria-label": T.suche, maxlength: "24", autocomplete: "off" } });
    this.suche.addEventListener("input", () => { this.suchwort = this.suche.value.trim().toLowerCase(); this.baueSeiten(); this.zeige(0, 0); });
    const { held, koop } = weg;
    this.el = h("div", { class: "karten-screen map-select" + (koop ? "" : " nur-karte") });
    this.hinten = new DorfHinten(this.el);
    const pfeil = (d: 1 | -1) => button("kw-pfeil " + (d < 0 ? "links" : "rechts"), img(bildAdresse("taste:blaettern", TASTENBILD.blaettern)), () => this.blaettern(d), d < 0 ? T.vorige : T.naechste);
    this.el.append(this.hinten.el, h("h1", { class: "sr-only", text: T.titel }),
      ecktaste("zurueck", "oben-links", weg.zurueck, koop ? T.zurueck : TEXTS.ui.lobby.zurLobby), ecktaste("suche", "oben-links zwei", () => this.sucheAuf(!this.el.classList.contains("sucht")), T.suche), this.suche,
      weg.boss ? h("div", { class: "kw-koop kw-boss" }, h("span", { html: img(bildAdresse("heimknopf:bosse", HEIMKNOPF.bosse)) }), h("b", { text: TEXTS.ui.hauptmenue.bossKarte }))
        : koop ? h("div", { class: "kw-koop" }, ecktaste("koop", "", koop, T.koop), h("b", { text: T.koop, attrs: { "aria-hidden": "true" } })) : "",
      h("main", { class: "kw-mitte" }, pfeil(-1), this.gitter, pfeil(1)), this.punkte,
      h("footer", { class: "kw-fuss" }, held ? linksUnten(() => this.el, held) : null, this.stufen),
      this.note);
    parent.append(this.el);
    for (const s of KARTENSTUFEN) {
      const name = c.mapDifficulty.get(s)?.name ?? s;
      const b = button("kw-rund kw-stufe", `<span class="kw-bild">${img(stufenBild(s))}</span><b>${name}</b>`, () => { this.sucheAuf(false); const z = this.seiten.findIndex((x) => x.stufe === s); this.zeige(z, Math.sign(z - this.nr)); });
      b.dataset.stufe = s;
      this.stufen.append(b);
    }
    wischen(this.gitter, (d) => this.blaettern(d));
    this.gitter.addEventListener("click", (e) => { if (this.gitter.dataset.gewischt) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    window.addEventListener("keydown", this.onKey);
    this.baueSeiten();
    this.zeige(Math.max(0, this.seiten.findIndex((s) => s.karten.some((m) => m.id === focusMap))), 0);
    if (focusMap) this.gitter.querySelector<HTMLElement>(`[data-karte="${focusMap}"]`)?.focus({ preventScroll: true });
  }

  private baueSeiten(): void {
    const teile = (stufe: Seite["stufe"], l: MapDef[]): Seite[] => Array.from({ length: Math.ceil(l.length / JE_SEITE) }, (_, i) => ({ stufe, karten: l.slice(i * JE_SEITE, (i + 1) * JE_SEITE) }));
    this.seiten = this.suchwort ? teile(null, this.c.maps.filter((m) => m.name.toLowerCase().includes(this.suchwort))) : KARTENSTUFEN.flatMap((s) => teile(s, this.c.maps.filter((m) => m.schwierigkeit === s)));
    if (!this.seiten.length) this.seiten = [{ stufe: null, karten: [] }];
  }

  private sucheAuf(auf: boolean): void {
    if (auf === this.el.classList.contains("sucht")) return;
    this.el.classList.toggle("sucht", auf);
    if (auf) { this.suche.focus(); return; }
    this.suche.value = this.suchwort = "";
    this.baueSeiten();
    this.zeige(0, 0);
  }

  private blaettern(d: number): void { this.zeige((this.nr + d + this.seiten.length) % this.seiten.length, d); }

  /** `d`: Richtung, aus der die Karten hereinkommen (0 = von unten). */
  private zeige(nr: number, d: number): void {
    this.nr = Math.max(0, nr);
    const s = this.seiten[this.nr], saves = new Set(listSaves(store).map((f) => f.karte)), offen: [MapDef, HTMLImageElement][] = [];
    this.gitter.style.setProperty("--von", String(d));
    this.gitter.replaceChildren(...s.karten.map((m, i) => { const k = this.karte(m, saves.has(m.id)); k.style.setProperty("--i", String(i)); offen.push([m, k.querySelector<HTMLImageElement>(".kk-bild > img")!]); return k; }));
    if (!s.karten.length) this.gitter.append(h("p", { class: "kw-leer", text: T.sucheLeer }));
    neuStarten(this.gitter, "kommt");
    this.punkte.replaceChildren(...this.seiten.map((_, i) => h("i", { class: i === this.nr ? "an" : "" })));
    this.el.classList.toggle("eine-seite", this.seiten.length < 2);
    for (const b of this.stufen.children) { const an = (b as HTMLElement).dataset.stufe === s.stufe; b.classList.toggle("an", an); b.setAttribute("aria-pressed", String(an)); }
    this.passeNamen();
    this.melde();
    // Vorschaubilder nacheinander malen, damit die Seite sofort bedienbar ist
    clearTimeout(this.timer);
    const w = previewWidth(), next = () => { const x = offen.shift(); if (!x) return; x[1].src = mapPreview(x[0], w); x[1].classList.add("da"); this.timer = window.setTimeout(next, 0); };
    this.timer = window.setTimeout(next, 30);
  }

  /** Lange Namen werden schmaler gezogen statt umgebrochen. */
  private passeNamen(): void {
    for (const b of this.gitter.querySelectorAll<HTMLElement>(".kk-name, .kk-tipp")) {
      const platzBreite = (b.parentElement!.clientWidth || 1) * 0.98;
      b.style.setProperty("--eng", String(Math.max(0.74, Math.min(1, platzBreite / (b.scrollWidth || 1)))));
    }
  }

  private karte(m: MapDef, gespeichert: boolean): HTMLElement {
    const p = profile.value, gewonnen = p.siegel[m.id] ?? [], st = profile.unlockAll ? "offen" : kartenStand(m, p.siegel, p.kartenFrei), da = siegeKarten(p.siegel), noch = siegeNoetig(m.schwierigkeit) - da;
    const hinweis = st === "bereit" ? T.tippen : noch === 1 ? T.nochSieg : fill(T.nochSiege, { n: noch });
    const worte = SPIELARTEN.filter((a) => gewonnen.includes(a.id)).map((a) => `${this.c.mode.get(a.stufe)?.name} ${a.name}`).join(", ");
    const b = button(`ms-card kk rahmen-${st === "offen" ? kartenRahmen(gewonnen, p.makellos.includes(m.id)) : "holz"} ${st === "zu" ? "locked" : st}`, "", () => {
      if (st === "offen") { this.weg.karte(m.id); return; }
      if (st === "bereit") { this.freischalten(b, m); return; }
      neuStarten(b, "schuettel");
      this.sag(fill(T.zuHinweis, { n: siegeNoetig(m.schwierigkeit), stufe: this.c.mapDifficulty.get(m.schwierigkeit)?.name ?? "", da }));
    }, st === "offen" ? `${m.name}${worte ? `, gewonnen: ${worte}` : ""}${p.rekorde[m.id] ? `, ${fill(T.rekordAria, { n: p.rekorde[m.id] })}` : ""}` : `${m.name}, ${hinweis}`);
    b.dataset.karte = m.id;
    if (st === "bereit") b.dataset.sfx = "none";
    b.append(h("span", { class: "kk-bild" }, h("img", { attrs: { alt: "", draggable: "false", decoding: "async" } })), h("b", { class: "kk-name", text: m.name }));
    if (st === "offen") {
      b.append(h("span", { class: "kk-medaillen", attrs: { "aria-hidden": "true" } }, ...PLAETZE.map((pl) => {
        const klein = SPIELARTEN.filter((a) => a.medaille && pl.stufen.includes(a.medaille) && a.id !== pl.haupt);
        return h("span", {}, h("img", { class: "gross", attrs: { src: gewonnen.includes(pl.haupt) ? medailleArt(pl.haupt) : platz(), alt: "" } }),
          h("span", { class: "klein" }, ...klein.map((a) => (gewonnen.includes(a.id) ? h("img", { attrs: { src: a.id === MAKELLOS && p.makellos.includes(m.id) ? medailleSchwarz() : medailleArt(a.id), alt: "" } }) : h("i")))));
      })));
      if (p.rekorde[m.id]) b.append(h("span", { class: "kk-rekord", html: icon("stern") + `<span>${fill(T.rekord, { n: p.rekorde[m.id] })}</span>` }));
      if (gespeichert) b.append(h("img", { class: "kk-stand", attrs: { src: stand(), alt: "" } }));
      if (!gewonnen.length && p.kartenFrei.includes(m.id)) b.append(h("span", { class: "kk-neu", text: T.neu }));
    } else b.append(h("span", { class: "kk-zu", html: img(schloss()) }), h("span", { class: "kk-tipp", text: hinweis }));
    return b;
  }

  /** „!“ an den Stufen, in denen Karten aufs Freischalten warten. */
  private melde(): void {
    const p = profile.value;
    for (const b of this.stufen.children) {
      const wartet = !profile.unlockAll && this.c.maps.some((m) => m.schwierigkeit === (b as HTMLElement).dataset.stufe && kartenStand(m, p.siegel, p.kartenFrei) === "bereit");
      const da = b.querySelector(".badge");
      if (wartet && !da) b.append(badge()); else if (!wartet) da?.remove();
    }
  }

  private freischalten(alt: HTMLElement, m: MapDef): void {
    profile.karteFreischalten(m.id);
    audio.play("ui_freischaltung");
    const neu = this.karte(m, false), bild = neu.querySelector<HTMLImageElement>(".kk-bild > img")!;
    bild.src = mapPreview(m, previewWidth());
    bild.classList.add("da");
    alt.replaceWith(neu);
    neuStarten(neu, "springt");
    neu.focus({ preventScroll: true });
    this.passeNamen();
    this.melde();
    this.sag(fill(T.frei, { karte: m.name }));
  }

  /** Kurzer Hinweis unten (z. B. warum eine Karte gesperrt ist). */
  private sag(text: string): void {
    this.note.textContent = text;
    this.note.classList.add("show");
    clearTimeout(this.noteT);
    this.noteT = window.setTimeout(() => this.note.classList.remove("show"), 3600);
  }

  dispose(): void {
    clearTimeout(this.timer);
    clearTimeout(this.noteT);
    window.removeEventListener("keydown", this.onKey);
    this.hinten.dispose();
    this.el.remove();
  }
}
