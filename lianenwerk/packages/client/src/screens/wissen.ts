// Affenwissen: Übersicht mit sechs Podesten und dahinter je Zweig ein Wissensbaum. Antippen zeigt unten, was das Wissen bewirkt;
// dort lässt es sich freischalten oder kostenlos aus- und einschalten. Linien und Knoten liegen auf dem Raster aus data/wissen.json.
import type { Content } from "@sim/content";
import { TEXTS, fill } from "@sim/texts";
import { ALLE_WISSEN, WISSEN, punkteAusLevel, punkteIm, wissenDef, zweigVon, type WissenDef, type WissenZustand, type WissenZweig } from "@sim/wissen";
import { audio } from "../audio";
import { alterAffe, buchbild, holzmaske, metallecke, ruecksetzbild, wissenScheibe, wissensgrund, zweigbild, type WissenArt } from "../kunst/wissensbild";
import { bildAdresse } from "../kunst/stil";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { icon } from "../ui/icons";
import { geld, img } from "../ui/kartenteile";
import { balken, fenster } from "../ui/komponenten";
import { profile } from "../store/app";

const T = TEXTS.ui.wissen;
export const buch = (): string => bildAdresse("wissensbuch", buchbild);
/** Affengeld als grüne Zahl mit Scheinen auf einem Holzschild. */
export const geldSchild = (n = profile.value.affengeld): HTMLElement => h("span", { class: "ws-pille geld", attrs: { role: "img", "aria-label": fill(TEXTS.ui.karten.geldAria, { n: fmtInt(n) }) }, html: `${img(geld(false))}<b>${fmtInt(n)}</b>` });

const scheibe = (w: WissenDef, art: WissenArt, z: WissenZweig): string => bildAdresse(`wissen:${w.id}:${art}`, () => wissenScheibe(w.icon, art, z.farbe, w.marke, z.wissen.indexOf(w)));
const artVon = (id: string): WissenArt => { const s = profile.wissenZustand(id); return s === "frei" ? (profile.wissenAn(id) && profile.value.wissen.an ? "frei" : "aus") : s === "kaufbar" ? "kaufbar" : "zu"; };

/** Linienzug zwischen zwei Knoten auf dem Raster: rechtwinklig, ohne über einen dritten Knoten zu laufen. */
export function wissenWeg(von: { zeile: number; spalte: number }, zu: { zeile: number; spalte: number }, belegt: (z: number, s: number) => boolean): [number, number][] {
  const [a, b] = [von, zu];
  if (a.spalte === b.spalte || a.zeile === b.zeile) return [[a.spalte, a.zeile], [b.spalte, b.zeile]];
  const zwischen = (x: number, y: number, z: number) => z > Math.min(x, y) + 0.01 && z < Math.max(x, y) - 0.01;
  // Erst zur Seite, dann hinunter – wie in den meisten Zweigen
  const spalten = Array.from({ length: 19 }, (_, i) => i / 2), zeilen = Array.from({ length: 9 }, (_, i) => i);
  const querFrei = (zeile: number, x: number, y: number, mitZiel: boolean) => !spalten.some((s) => (zwischen(x, y, s) || (mitZiel && s === y)) && belegt(zeile, s));
  const runterFrei = (spalte: number, x: number, y: number) => !zeilen.some((z) => zwischen(x, y, z) && belegt(z, spalte));
  if (querFrei(a.zeile, a.spalte, b.spalte, true) && runterFrei(b.spalte, a.zeile, b.zeile)) return [[a.spalte, a.zeile], [b.spalte, a.zeile], [b.spalte, b.zeile]];
  if (querFrei(b.zeile, b.spalte, a.spalte, true) && runterFrei(a.spalte, a.zeile, b.zeile)) return [[a.spalte, a.zeile], [a.spalte, b.zeile], [b.spalte, b.zeile]];
  // Sonst durch die Lücke über der Zielreihe
  const m = b.zeile - 0.5;
  return [[a.spalte, a.zeile], [a.spalte, m], [b.spalte, m], [b.spalte, b.zeile]];
}

export class WissenScreen {
  readonly el: HTMLElement;
  private zweig: WissenZweig | null;
  private wahl: string | null = null;
  private ro: ResizeObserver;
  private onKey = (e: KeyboardEvent) => {
    if (this.el.querySelector(".modal")) return;
    if (e.key === "Escape") { if (this.wahl) this.waehle(null); else if (this.zweig) this.oeffne(null); else this.zurueck(); }
    else if (this.zweig && e.key === "ArrowLeft") this.weiter(-1);
    else if (this.zweig && e.key === "ArrowRight") this.weiter(1);
  };

  constructor(parent: HTMLElement, private c: Content, private zurueck: () => void, start?: string) {
    this.zweig = WISSEN.zweige.find((z) => z.id === start) ?? null;
    this.el = h("div", { class: "wissen-screen", style: { "--ws-grund": `url("${bildAdresse("wissensgrund", wissensgrund)}")` } });
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    this.ro = new ResizeObserver(() => this.ordne());
    this.ro.observe(this.el);
    this.zeichne();
  }

  private oeffne(z: WissenZweig | null): void {
    const vorher = this.zweig;
    this.zweig = z; this.wahl = null;
    this.zeichne();
    this.el.querySelector<HTMLElement>(z ? ".ws-knoten" : `.ws-podest[data-zweig="${vorher?.id ?? ""}"]`)?.focus({ preventScroll: true });
  }
  private weiter(d: 1 | -1): void { const l = WISSEN.zweige; this.oeffne(l[(l.indexOf(this.zweig!) + d + l.length) % l.length]); }

  /** Oben rechts: Affengeld und freie Wissenspunkte. */
  private konto(): HTMLElement {
    const n = profile.punkteFrei, b = button("ws-pille punkte", `${img(buch())}<b>${n}</b>`, () => this.woher(), fill(T.punkteAria, { n }));
    return h("div", { class: "ws-konto" }, geldSchild(), b);
  }

  private zeichne(): void {
    const z = this.zweig;
    this.el.className = "wissen-screen " + (z ? "zweig" : "uebersicht");
    const zurueck = button("bm-zurueck", icon("zurueck"), () => (z ? this.oeffne(null) : this.zurueck()), T.zurueck);
    if (z) this.el.replaceChildren(...this.baueZweig(z), this.kopf(z), zurueck, this.konto(), h("div", { class: "ws-info", attrs: { hidden: "", role: "status" } }));
    else this.el.replaceChildren(h("i", { class: "ws-ecke links", html: img(bildAdresse("metallecke", metallecke)) }), h("i", { class: "ws-ecke rechts", html: img(bildAdresse("metallecke", metallecke)) }), ...this.baueUebersicht(), zurueck, this.konto());
    this.ordne();
    this.waehle(this.wahl);
  }

  private kopf(z: WissenZweig): HTMLElement {
    return h("header", { class: "ws-kopf" }, button("bm-pfeil links", icon("zurueck"), () => this.weiter(-1), T.voriger), h("div", { class: "ws-banner" }, h("h1", { text: z.name })), button("bm-pfeil rechts", icon("fortsetzen"), () => this.weiter(1), T.naechster));
  }

  // ---------- Übersicht ----------

  private baueUebersicht(): HTMLElement[] {
    const frei = new Set(profile.value.wissen.frei), an = profile.value.wissen.an, m = img(bildAdresse("holzmaske", holzmaske), "ws-maske");
    const podeste = WISSEN.zweige.map((z) => {
      const n = punkteIm(z, frei), b = button("ws-podest", `<span class="ws-bildnis">${img(bildAdresse("zweigbild:" + z.id, () => zweigbild(z.id)))}</span><span class="ws-sockel"><b>${z.kurz}</b><span class="ws-stand">${img(buch())}<b>${fill(T.stand, { n, max: z.wissen.length })}</b></span></span>`, () => this.oeffne(z), fill(T.zweigAria, { name: z.kurz, n, max: z.wissen.length }));
      b.dataset.zweig = z.id;
      if (z.wissen.some((w) => profile.wissenZustand(w.id) === "kaufbar")) b.append(h("span", { class: "badge", text: "!", attrs: { "aria-hidden": "true" } }));
      return b;
    });
    const schalter = button("ws-schalter" + (an ? " an" : ""), `<span class="ws-rund">${img(bildAdresse("alteraffe", alterAffe))}</span><span class="ws-wort">${T.aktivieren}</span><i>${icon(an ? "haken" : "schliessen")}</i>`, () => { profile.schalteWissenGanz(!an); this.zeichne(); this.el.querySelector<HTMLElement>(".ws-schalter")!.focus({ preventScroll: true }); });
    schalter.setAttribute("aria-pressed", String(an));
    const reset = button("ws-reset", `<span class="ws-wort">${T.zuruecksetzen}</span><span class="ws-rund">${img(bildAdresse("wissenzurueck", ruecksetzbild))}<span class="ws-preis">${img(geld(false))}<b>${fmtInt(WISSEN.zuruecksetzen)}</b></span></span>`, () => this.setzeZurueck(), fill(T.zuruecksetzenAria, { n: fmtInt(WISSEN.zuruecksetzen) }));
    const hinweis = !an ? T.allesAus : profile.punkteGesamt ? "" : T.abLevel;
    return [
      h("header", { class: "ws-titel", html: `${m}<h1>${T.titel}</h1>${m}` }),
      h("div", { class: "ws-podeste" + (an ? "" : " aus") }, ...podeste),
      h("div", { class: "ws-unten" }, schalter, hinweis ? h("p", { class: "ws-hinweis", text: hinweis }) : null, reset),
    ];
  }

  private setzeZurueck(): void {
    const n = WISSEN.zuruecksetzen, punkte = profile.value.wissen.frei.length, fehlt = n - profile.value.affengeld, von = this.el.querySelector<HTMLElement>(".ws-reset")!;
    if (!punkte || fehlt > 0) { audio.play("ui_gesperrt"); neuStarten(von, "schuettel"); this.melde(punkte ? fill(T.geldFehlt, { n: fmtInt(fehlt) }) : T.nichtsZurueck); return; }
    this.el.append(fenster({ titel: T.fragTitel, inhalt: [fill(T.fragText, { punkte, n: fmtInt(n) })], zu: () => von.focus(),
      tasten: [{ text: T.fragJa, icon: "haken", art: "primary", on: () => { if (profile.setzeWissenZurueck()) { audio.play("ui_kauf"); this.zeichne(); } } }, { text: T.fragNein, icon: "zurueck", on: () => von.focus() }] }).el);
  }
  private melde(text: string): void {
    const alt = this.el.querySelector(".ws-hinweis"), p = h("p", { class: "ws-hinweis neu", text, attrs: { role: "status" } });
    if (alt) alt.replaceWith(p); else this.el.querySelector(".ws-schalter")!.after(p);
  }

  /** Woher die Punkte kommen: Level und Erfolge mit Fortschritt. */
  private woher(): void {
    const e = WISSEN.erfolge.map((x) => {
      const da = profile.value.erfolge.includes(x.id), n = Math.min(x.ziel, profile.zaehlerStand(x.zaehler)), geheim = !!x.versteckt && !da;
      return h("li", { class: da ? "da" : "" }, h("span", { class: "ws-epunkte", html: `${img(buch())}<b>+${x.punkte}</b>` }), h("div", {}, h("b", { text: geheim ? T.geheim : x.name }), h("p", { text: geheim ? T.geheimText : x.text }), da || geheim || x.ziel < 2 ? null : balken(n / x.ziel, `${fmtInt(n)} / ${fmtInt(x.ziel)}`)), da ? h("i", { html: icon("haken") }) : null);
    });
    this.el.append(fenster({ titel: T.woherTitel, cls: "ws-woher", inhalt: [
      h("p", { class: "ws-summe", html: `${img(buch())}<span></span>` }), h("p", { class: "ws-zeile" }, h("span", { text: T.woherLevel }), h("b", { text: String(punkteAusLevel(profile.value.level)) })),
      h("h3", { text: T.woherErfolge }), h("ul", { class: "ws-erfolge" }, ...e), h("p", { class: "ws-klein", text: T.gesperrtIn }),
    ], tasten: [{ text: T.woherZu, icon: "haken", art: "primary" }], zu: () => this.el.querySelector<HTMLElement>(".ws-pille.punkte")?.focus() }).el);
    this.el.querySelector(".ws-summe span")!.textContent = fill(T.woherSumme, { frei: profile.punkteFrei, gesamt: profile.punkteGesamt });
  }

  // ---------- Zweig ----------

  private baueZweig(z: WissenZweig): HTMLElement[] {
    const zeilen = z.zeilen.map((r, i) => r.punkte ? h("div", { class: "ws-reihe" + (r.gebuehr ? " kostet" : "") + (punkteIm(z, new Set(profile.value.wissen.frei)) >= r.punkte ? " offen" : ""), style: { "--z": String(i) } }, h("p", {}, h("span", { text: fill(T.erfordert, { n: r.punkte }).replace(" ", "\n") }), r.gebuehr ? h("b", { html: `${img(geld(false))}${fmtInt(r.gebuehr)}` }) : null)) : null);
    const knoten = z.wissen.map((w) => {
      const art = artVon(w.id), b = button("ws-knoten " + art, img(scheibe(w, art, z)), () => this.waehle(this.wahl === w.id ? null : w.id), `${w.name}, ${art === "kaufbar" ? T.zustandKaufbar : art === "zu" ? T.zustandZu : art === "aus" ? T.aus : T.zustandFrei}`);
      b.dataset.id = w.id;
      b.style.setProperty("--x", String(w.spalte)); b.style.setProperty("--z", String(w.zeile - 1));
      return b;
    });
    const feld = h("div", { class: "ws-feld" }, ...zeilen, h("div", { class: "ws-linien" }), ...knoten);
    const rolle = h("div", { class: "ws-rolle", attrs: { "data-scroll": "" } }, feld);
    rolle.addEventListener("click", (e) => { if (!(e.target as HTMLElement).closest(".ws-knoten")) this.waehle(null); });
    return [rolle];
  }

  /** Maße aus dem Platz berechnen und die Pfeile zeichnen. */
  private ordne(): void {
    const z = this.zweig, feld = this.el.querySelector<HTMLElement>(".ws-feld");
    if (!z || !feld) return;
    const r = this.el.querySelector<HTMLElement>(".ws-rolle")!.getBoundingClientRect(), B = r.width, H = this.el.clientHeight;
    if (!B) return;
    // Rechts oben stehen Affengeld und Punkte, links die Bedingungen: Der Baum bleibt dazwischen und steht in der Mitte
    const eng = B < 620, rand = eng ? 12 : B > 1000 ? 172 : B > 760 ? 128 : 118, n = z.spalten;
    const k = Math.round(Math.max(52, Math.min(104, B * 0.075, H * 0.15))), px = n > 4 ? Math.max(k * 1.13, Math.min(k * 1.42, (B - 2 * rand) / n)) : Math.min(k * 2.7, (B - 24) / n), pz = k * (eng ? 1.75 : 1.47);
    const breit = px * n, x0 = eng ? 8 : (B - breit) / 2, oben = k * 0.62 + 6;
    const X = (s: number) => x0 + (s - 0.5) * px, Z = (i: number) => oben + (i - 1) * pz;
    feld.style.cssText = `--k:${k}px;--px:${px}px;--pz:${pz}px;--x0:${x0}px;--oben:${oben}px;width:${eng ? Math.max(B, x0 + breit + 8) : B}px;height:${Z(z.zeilen.length) + k * 0.7}px`;
    const da = new Set(z.wissen.map((w) => `${w.zeile}:${w.spalte}`)), belegt = (a: number, b: number) => da.has(`${a}:${b}`);
    const wege = z.wissen.flatMap((w) => (w.vor ?? []).map((v) => {
      const a = wissenDef(v)!, p = wissenWeg(a, w, belegt).map(([s, i]) => [X(s), Z(i)] as [number, number]), an = profile.hatWissen(v);
      // Anfang und Ende auf den Rand der Scheiben legen
      const kuerze = (q: [number, number], zu: [number, number], um: number): [number, number] => { const d = Math.hypot(zu[0] - q[0], zu[1] - q[1]) || 1; return [q[0] + ((zu[0] - q[0]) / d) * um, q[1] + ((zu[1] - q[1]) / d) * um]; };
      const e = p.length - 1, start = kuerze(p[0], p[1], k * 0.44), spitze = kuerze(p[e], p[e - 1], k * 0.5), ende = kuerze(p[e], p[e - 1], k * 0.6);
      const w0 = Math.atan2(p[e][1] - p[e - 1][1], p[e][0] - p[e - 1][0]) * 180 / Math.PI, s = k / 92;
      return { an, svg: `<path d="M${[start, ...p.slice(1, -1), ende].map((q) => q.map((c) => c.toFixed(1)).join(" ")).join("L")}" stroke-width="${10 * s}" fill="none" stroke-linejoin="miter"/><path transform="translate(${spitze[0].toFixed(1)} ${spitze[1].toFixed(1)}) rotate(${w0.toFixed(0)}) scale(${s.toFixed(3)})" d="M-3 0L-15-11V11Z" fill="currentColor" stroke-width="6" stroke-linejoin="round"/>` };
    }));
    // Weiße Pfeile über die dunklen
    this.el.querySelector(".ws-linien")!.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${[false, true].map((an) => `<g style="color:${an ? "#fff" : "#2A1A3C"}" stroke="currentColor">${wege.filter((w) => w.an === an).map((w) => w.svg).join("")}</g>`).join("")}</svg>`;
  }

  private waehle(id: string | null): void {
    this.wahl = id;
    const info = this.el.querySelector<HTMLElement>(".ws-info");
    if (!info) return;
    for (const k of this.el.querySelectorAll<HTMLElement>(".ws-knoten")) { const an = k.dataset.id === id; k.classList.toggle("an", an); k.setAttribute("aria-pressed", String(an)); }
    info.hidden = !id;
    this.el.classList.toggle("mit-info", !!id);
    if (!id) return;
    const w = wissenDef(id)!, z = zweigVon(id)!, s = profile.wissenZustand(id), gebuehr = profile.wissenGebuehr(id), an = profile.wissenAn(id);
    info.replaceChildren(h("span", { class: "ws-gross", html: img(scheibe(w, artVon(id), z)) }), h("div", { class: "ws-worte" }, h("h2", { text: w.name }), h("p", { text: w.text }), s === "kaufbar" ? null : h("p", { class: "ws-grund " + s, text: this.grund(w, z, s, gebuehr) })), h("div", { class: "ws-tat" }, s === "frei"
      ? (() => { const b = button("ws-anaus" + (an ? " an" : ""), `<i></i><span>${an ? T.an : T.aus}</span>`, () => { profile.schalteWissen(id); this.frisch(); this.el.querySelector<HTMLElement>(".ws-anaus")?.focus({ preventScroll: true }); }, fill(T.schalterAria, { name: w.name })); b.setAttribute("aria-pressed", String(an)); return b; })()
      : button("ws-kauf" + (s === "kaufbar" ? "" : " zu"), `<span>${T.freischalten}</span><span class="ws-kosten">${img(buch())}<b>1</b>${gebuehr ? `${img(geld(false))}<b class="gruen">${fmtInt(gebuehr)}</b>` : ""}</span>`, () => this.kaufe(id), gebuehr ? fill(T.freischaltenGebuehr, { name: w.name, n: fmtInt(gebuehr) }) : fill(T.freischaltenAria, { name: w.name }))));
    // Der gewählte Knoten soll über der Tafel sichtbar bleiben
    const k = this.el.querySelector<HTMLElement>(".ws-knoten.an")!, rolle = this.el.querySelector<HTMLElement>(".ws-rolle")!, a = k.getBoundingClientRect(), i = info.getBoundingClientRect(), o = rolle.getBoundingClientRect();
    if (a.bottom > i.top - 6) rolle.scrollTop += a.bottom - i.top + 16; else if (a.top < o.top + 4) rolle.scrollTop -= o.top - a.top + 14;
  }

  private grund(w: WissenDef, z: WissenZweig, s: WissenZustand, gebuehr: number): string {
    const p = profile.value.wissen;
    switch (s) {
      case "frei": return !p.an ? T.allesAus : p.aus.includes(w.id) ? T.istAus : T.istAn;
      case "vorher": return fill(T.vorher, { name: (w.vor ?? []).map((v) => wissenDef(v)!).find((v) => !p.frei.includes(v.id))?.name ?? "" });
      case "punkteZweig": return fill(T.punkteZweig, { n: z.zeilen[w.zeile - 1].punkte, da: punkteIm(z, new Set(p.frei)) });
      case "gebuehr": return fill(T.gebuehrFehlt, { n: fmtInt(gebuehr), rest: fmtInt(gebuehr - profile.value.affengeld) });
      default: return `${T.keinPunkt} ${T.abLevel}`;
    }
  }

  private kaufe(id: string): void {
    if (!profile.kaufeWissen(id, this.c.towers.filter((t) => t.kategorie === "Militär").map((t) => t.id))) { audio.play("ui_gesperrt"); neuStarten(this.el.querySelector<HTMLElement>(".ws-kauf")!, "schuettel"); return; }
    audio.play("ui_freischaltung");
    this.frisch();
    const k = this.el.querySelector<HTMLElement>(".ws-knoten.an");
    if (k) neuStarten(k, "neu");
    this.el.querySelector<HTMLElement>(".ws-anaus")?.focus({ preventScroll: true });
  }
  /** Neu zeichnen, ohne dass der Baum springt. */
  private frisch(): void {
    const r = this.el.querySelector<HTMLElement>(".ws-rolle")!, y = r.scrollTop, x = r.scrollLeft;
    this.zeichne();
    const n = this.el.querySelector<HTMLElement>(".ws-rolle")!;
    n.scrollTop = y; n.scrollLeft = x;
  }

  dispose(): void { this.ro.disconnect(); window.removeEventListener("keydown", this.onKey); this.el.remove(); }
}

/** Kurze Meldung für neue Erfolge (Endbildschirm, Truhe). */
export const erfolgText = (e: { name: string; punkte: number }): string => fill(e.punkte === 1 ? T.erfolgNeuEins : T.erfolgNeu, { name: e.name, n: e.punkte });
export { ALLE_WISSEN };
