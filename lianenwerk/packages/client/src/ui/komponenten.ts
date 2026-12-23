// Bausteine der Oberfläche (Teil 4, 5.3 und 5.4): einmal gebaut, überall genutzt. Aussehen: styles/komponenten.css.
// Alle Zustände zeigt die Seite ?ui-katalog.
import { bildAdresse } from "../kunst/stil";
import { stern } from "../kunst/teile";
import type { PathId } from "@sim/types";
import { PATH_VAR } from "../tokens";
import { button, h } from "./dom";
import { icon } from "./icons";

const K = "var(--c-outline)";
let laufNr = 0;

export type BandFarbe = "gruen" | "gold" | "grau" | "tuerkis";

/** Blattband: Titelband, dessen Enden in Blattspitzen auslaufen; links hängt eine Ranke mit kleinem Zahnrad. Beliebig breit. */
export function blattband(text: string, farbe: BandFarbe = "gruen", tag: "h1" | "h2" | "div" = "h2"): HTMLElement {
  const spitze = `<svg viewBox="0 0 40 60" preserveAspectRatio="none" aria-hidden="true"><path class="bl-f" d="M41 7C26 6 9 14 1 31c9 15 25 22 40 22z"/><path class="bl-k" d="M41 7C26 6 9 14 1 31c9 15 25 22 40 22"/><path class="bl-a" d="M41 31H10M30 31l-8-9M22 31l-6 7"/></svg>`;
  const mitte = `<svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path class="bl-f" d="M0 7Q50 -1 100 7V53Q50 60 0 53Z"/><path class="bl-h" d="M0 12Q50 4 100 12V24Q50 17 0 24Z"/><path class="bl-k" d="M0 7Q50 -1 100 7M0 53Q50 60 100 53"/></svg>`;
  const ranke = `<svg class="bl-ranke" viewBox="0 0 44 54" aria-hidden="true"><path d="M30 2c-14 2-20 10-16 20 3 8 8 9 5 16" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M30 2c-14 2-20 10-16 20 3 8 8 9 5 16" fill="none" stroke="#3FA34D" stroke-width="2.6" stroke-linecap="round"/><path d="M13 17c-7-2-11 1-12 6 6 2 11 0 12-6z" fill="#6EDC84" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="19" cy="44" r="6.5" fill="#FFB800" stroke="${K}" stroke-width="5.6" stroke-dasharray="3.1 3.7"/><circle cx="19" cy="44" r="6" fill="#FFB800" stroke="${K}" stroke-width="2"/><circle cx="19" cy="44" r="2" fill="${K}"/></svg>`;
  return h("div", { class: `blattband bl-${farbe}` },
    h("span", { class: "bl-l", html: spitze }), h("span", { class: "bl-m", html: mitte }, h(tag, { class: "bl-text", text })), h("span", { class: "bl-r", html: spitze }), h("span", { html: ranke, class: "bl-ra" }));
}

/** Level-Blüte: sechs runde Blätter mit der Level-Zahl. `auf` lässt sie sich öffnen (Level-Up). */
export function levelBluete(level: number, cls = ""): HTMLElement {
  const id = "lb" + ++laufNr;
  const blatt = (w: number) => `<ellipse cx="50" cy="25" rx="17" ry="21" fill="url(#${id})" stroke="${K}" stroke-width="5" transform="rotate(${w} 50 50)"/>`;
  return h("span", { class: "bluete " + cls, attrs: { role: "img", "aria-label": `Level ${level}` },
    html: `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC62E"/><stop offset=".55" stop-color="#8FCB3F"/><stop offset="1" stop-color="#2FA84A"/></linearGradient></defs><g class="bluete-blaetter">${[0, 60, 120, 180, 240, 300].map(blatt).join("")}</g><circle cx="50" cy="50" r="21" fill="#1E8E37" stroke="${K}" stroke-width="5"/></svg><b>${level}</b>` });
}

/** Level-Stern mit der Zahl in der blauen Mitte. */
export function levelStern(level: number, cls = ""): HTMLElement {
  return h("span", { class: "stern " + cls, attrs: { role: "img", "aria-label": `Level ${level}` } }, h("img", { attrs: { src: bildAdresse("stern", stern), alt: "", draggable: "false" } }), h("b", { text: String(level) }));
}

export type MedailleArt = "bronze" | "silber" | "gold" | "leer";
const MED: Record<MedailleArt, [string, string]> = { bronze: ["#D98A4E", "#F2B98A"], silber: ["#B9C3CF", "#E9EFF5"], gold: ["#FFB800", "#FFE28A"], leer: ["#D8CBB0", "#E8DEC8"] };

/** Siegel als Zahnrad-Blatt-Medaille: Bronze (Leicht), Silber (Mittel), Gold (Schwer), leer = noch offen. */
export function medaille(art: MedailleArt, titel = ""): HTMLElement {
  const [a, b] = MED[art];
  const zahn = Array.from({ length: 12 }, (_, i) => `<rect x="45" y="3" width="10" height="16" rx="3" transform="rotate(${i * 30} 50 50)"/>`).join("");
  return h("span", { class: `medaille md-${art}`, attrs: titel ? { role: "img", "aria-label": titel, title: titel } : { "aria-hidden": "true" },
    html: `<svg viewBox="0 0 100 100"><g fill="${a}" stroke="${K}" stroke-width="5" stroke-linejoin="round">${zahn}<circle cx="50" cy="50" r="37"/></g><circle cx="50" cy="50" r="27" fill="${b}" stroke="${K}" stroke-width="3.5"/>${art === "leer" ? "" : `<path d="M34 64c1-20 12-31 33-33-1 21-12 33-33 33z" fill="#2FBF4A" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M37 61c8-11 15-18 24-25" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`}</svg>` });
}

/** Balken mit Zahl (XP, Rundenfortschritt). `k` 0 bis 1. */
export function balken(k: number, text = "", cls = ""): HTMLElement {
  const v = Math.max(0, Math.min(1, k));
  return h("div", { class: "balken " + cls, attrs: { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(v * 100)), ...(text ? { "aria-label": text } : {}) } },
    h("i", { style: { transform: `scaleX(${v})` } }), text ? h("span", { text }) : null);
}

/** Fünf Punkte eines Pfads; `naechste` hebt den nächsten hervor, Stufe 5 trägt einen Goldrand. */
export function pips(pfad: PathId, stufe: number, naechste: "offen" | "gesperrt" | "keine" = "offen", titel: (i: number) => string = () => ""): HTMLElement {
  const el = h("div", { class: "tp-chain pips", style: { "--pc": PATH_VAR[pfad] } as Record<string, string>, attrs: { role: "img", "aria-label": `Stufe ${stufe} von 5` } });
  for (let i = 1; i <= 5; i++) {
    const st = i <= stufe ? "got" : i === stufe + 1 && naechste !== "keine" ? (naechste === "offen" ? "next" : "lock") : "later";
    el.append(h("i", { class: `pip ${st}${i === 5 ? " fuenf" : ""}`, title: titel(i) }));
  }
  return el;
}

/** Pfad-Abzeichen: dunkler Buchstabe auf Pfadfarbe, je Pfad eine eigene Form (A rund, B eckig, C Raute). */
export function pfadAbzeichen(p: PathId): HTMLElement {
  return h("span", { class: `pfad-ab pfad-${p} tp-path-id`, style: { "--pc": PATH_VAR[p] } as Record<string, string> }, h("b", { text: p }));
}

/** Kleines Abzeichen an der Ecke („!“ oder eine Zahl). */
export function badge(text = "!"): HTMLElement { return h("span", { class: "badge", text, attrs: { "aria-hidden": "true" } }); }

/** Pfeilwähler ◀ Wert ▶: Tippen auf die Pfeile oder Wischen schaltet weiter. */
export function pfeilwaehler(inhalt: string, vor: (d: 1 | -1) => void, label: string): HTMLElement {
  const m = h("div", { class: "pw-wert", html: inhalt, attrs: { "aria-live": "polite" } });
  const el = h("div", { class: "pfeilwaehler", attrs: { role: "group", "aria-label": label } },
    button("pw-pfeil", icon("pfeillinks"), () => vor(-1), label + ": zurück"), m, button("pw-pfeil", icon("pfeilrechts"), () => vor(1), label + ": weiter"));
  wischen(el, vor);
  return el;
}

/** Waagerechtes Wischen (ab 32 px) auf einem Element. */
export function wischen(el: HTMLElement, vor: (d: 1 | -1) => void): void {
  let x0: number | null = null;
  el.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  el.addEventListener("pointermove", (e) => {
    if (x0 === null || e.buttons === 0) return;
    const d = e.clientX - x0;
    if (Math.abs(d) < 32) return;
    x0 = null;
    el.dataset.gewischt = "1";
    setTimeout(() => { delete el.dataset.gewischt; }, 300);
    vor(d < 0 ? 1 : -1);
  });
  for (const t of ["pointerup", "pointercancel", "pointerleave"] as const) el.addEventListener(t, () => { x0 = null; });
}

/** Gedrückthalten ab 0,35 s (Touch und Stift): öffnet eine Blase statt auszulösen. */
export function gedrueckthalten(el: HTMLElement, auf: () => void, zu: () => void, ms = 350): void {
  let t = 0, offen = false;
  const ende = () => { clearTimeout(t); if (offen) { offen = false; zu(); setTimeout(() => { delete el.dataset.gehalten; }, 60); } };
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    const sx = e.clientX, sy = e.clientY;
    clearTimeout(t);
    t = window.setTimeout(() => { offen = true; el.dataset.gehalten = "1"; auf(); }, ms);
    const weg = (m: PointerEvent) => { if (Math.hypot(m.clientX - sx, m.clientY - sy) > 12 && !offen) { clearTimeout(t); el.removeEventListener("pointermove", weg); } };
    el.addEventListener("pointermove", weg);
  });
  el.addEventListener("click", (e) => { if (el.dataset.gehalten) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  for (const n of ["pointerup", "pointercancel", "pointerleave"] as const) el.addEventListener(n, ende);
}

export type BlasenSeite = "oben" | "unten" | "links" | "rechts";

/** Beschreibungsblase im Moos-Stil mit Spitze zum Auslöser. Bleibt immer im Fenster. */
export class Blase {
  readonly el: HTMLElement;
  private timer = 0;
  constructor(cls = "", eltern: HTMLElement = document.body) {
    this.el = h("div", { class: "blase " + cls, attrs: { role: "tooltip", hidden: "" } });
    eltern.append(this.el);
  }
  get offen(): boolean { return !this.el.hidden; }

  /** `anker`: Rechteck des Auslösers (Fensterkoordinaten). Passt die Wunschseite nicht, wird die gegenüberliegende genommen. */
  zeige(anker: DOMRect, seite: BlasenSeite, inhalt: (HTMLElement | null)[], ms = 0): void {
    const el = this.el;
    el.innerHTML = "";
    for (const x of inhalt) if (x) el.append(x);
    const neu = el.hidden;
    el.hidden = false;
    el.classList.remove("auf");
    const b = el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, luft = 14;
    let s = seite;
    if (s === "links" && anker.left - b.width - luft < 8) s = "rechts";
    else if (s === "rechts" && anker.right + b.width + luft > W - 8) s = "links";
    else if (s === "oben" && anker.top - b.height - luft < 8) s = "unten";
    else if (s === "unten" && anker.bottom + b.height + luft > H - 8) s = "oben";
    let x: number, y: number;
    if (s === "links" || s === "rechts") {
      x = s === "links" ? anker.left - b.width - luft : anker.right + luft;
      y = Math.max(8, Math.min(H - b.height - 8, anker.top + anker.height / 2 - b.height / 2));
      el.style.setProperty("--spitze", Math.max(18, Math.min(b.height - 18, anker.top + anker.height / 2 - y)) + "px");
    } else {
      x = Math.max(8, Math.min(W - b.width - 8, anker.left + anker.width / 2 - b.width / 2));
      y = s === "oben" ? anker.top - b.height - luft : anker.bottom + luft;
      el.style.setProperty("--spitze", Math.max(18, Math.min(b.width - 18, anker.left + anker.width / 2 - x)) + "px");
    }
    el.style.left = Math.max(8, Math.min(W - b.width - 8, x)) + "px";
    el.style.top = Math.max(8, Math.min(H - b.height - 8, y)) + "px";
    el.dataset.seite = s;
    if (neu) { void el.offsetWidth; el.classList.add("auf"); }
    clearTimeout(this.timer);
    if (ms) this.timer = window.setTimeout(() => this.zu(), ms);
  }
  zu(): void { clearTimeout(this.timer); this.el.hidden = true; }
  dispose(): void { clearTimeout(this.timer); this.el.remove(); }
}

/** Inhalt einer Blase: Name fett, ein bis zwei Sätze, Werteänderung „4,2 → 5,2“. */
export function blasenText(name: string, text: string, werte: { label: string; vorher: string; nachher: string }[] = [], kopf = ""): HTMLElement[] {
  const out: HTMLElement[] = [h("div", { class: "bs-name", html: kopf }, h("b", { text: name })), h("p", { class: "bs-text", text })];
  if (werte.length) out.push(h("ul", { class: "bs-werte" }, ...werte.map((w) => h("li", {}, h("span", { text: w.label }), h("em", {}, h("span", { text: w.vorher }), " → ", h("b", { text: w.nachher }))))));
  return out;
}

export interface FensterTaste { text: string; icon?: string; art?: "primary" | "danger" | ""; hinweis?: string; on?: () => void }

/**
 * Fenster mit Blattband, X oben links, Inhalt und Tasten unten. Schließt per X, Esc, Rückgeste und Tipp daneben.
 * Tasten schließen es und lösen dann aus. `zu` läuft nur beim Schließen ohne Taste.
 */
export function fenster(o: { titel: string; farbe?: BandFarbe; inhalt: (HTMLElement | string)[]; tasten: FensterTaste[]; cls?: string; zu?: () => void; ohneX?: boolean }): { el: HTMLElement; schliessen: () => void } {
  const id = "f" + ++laufNr;
  const band = blattband(o.titel, o.farbe);
  band.querySelector(".bl-text")!.id = id;
  let offen = true;
  const schliessen = () => {
    if (!offen) return;
    offen = false;
    window.removeEventListener("keydown", key, true);
    el.remove();
    frei();
  };
  const abbrechen = () => { schliessen(); o.zu?.(); };
  const reihe = h("div", { class: "card-btns" });
  for (const t of o.tasten) {
    const b = button("big-btn " + (t.art || ""), (t.icon ? icon(t.icon) : "") + "<span></span>", () => { schliessen(); t.on?.(); });
    const wort = b.querySelector("span:last-child")!;
    wort.textContent = t.text;
    if (t.hinweis) wort.append(h("small", { text: t.hinweis }));
    reihe.append(b);
  }
  const karte = h("div", { class: "card mit-band pop fenster " + (o.cls || ""), attrs: { role: "dialog", "aria-modal": "true", "aria-labelledby": id } },
    band, o.ohneX ? null : button("round-btn fenster-x", icon("schliessen"), abbrechen, "Schließen"),
    h("div", { class: "fenster-inhalt" }, ...o.inhalt.map((x) => (typeof x === "string" ? h("p", { text: x }) : x))), reihe);
  const el = h("div", { class: "modal" }, karte);
  el.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  el.addEventListener("click", (e) => { if (e.target === el && !o.ohneX) abbrechen(); });
  const key = (e: KeyboardEvent) => { if (e.key !== "Escape" || !el.isConnected) return; e.preventDefault(); e.stopImmediatePropagation(); if (!o.ohneX) abbrechen(); };
  window.addEventListener("keydown", key, true);
  const frei = fokusfalle(karte);
  setTimeout(() => (reihe.querySelector("button") as HTMLElement | null)?.focus({ preventScroll: true }), 0);
  return { el, schliessen };
}

/** Hält den Tastatur-Fokus in einem Fenster und gibt ihn beim Schließen zurück. */
export function fokusfalle(el: HTMLElement): () => void {
  const vorher = document.activeElement as HTMLElement | null;
  const alle = () => [...el.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input:not([disabled]), select, [tabindex]:not([tabindex='-1'])")].filter((x) => x.offsetParent !== null);
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const l = alle();
    if (!l.length) return;
    const i = l.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey ? i <= 0 : i === l.length - 1 || i < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
  };
  el.addEventListener("keydown", key);
  return () => { el.removeEventListener("keydown", key); if (vorher?.isConnected) vorher.focus(); };
}
