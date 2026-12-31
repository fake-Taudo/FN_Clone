// Gemeinsame Teile für Freunde: Bildnis, Statuszeile und die Zeile zum Einladen oder Beitreten (Freunde-Seite, Koop-Seite, Lobby).
import { TEXTS, fill } from "@sim/texts";
import { avatar as avatarAdresse } from "../kunst/profilbilder";
import type { Freund } from "../store/freunde";
import { freunde } from "../store/freundeApp";
import { ortsdatum } from "../store/profile";
import { button, h } from "./dom";
import { img, kopfBild, tastenbild } from "./kartenteile";

const T = TEXTS.ui.freunde;

/** Gewähltes Bild, sonst der Held. */
export const bildnis = (held: string, avatar?: string): HTMLElement => h("span", { class: "fr-bild " + (avatar ? "avatar" : held), attrs: { "aria-hidden": "true" }, html: img(avatar ? avatarAdresse(avatar) : kopfBild(held)) });

const DATUM = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", timeZone: "UTC" });
/** „heute“, „gestern“ oder „3. Dezember“. */
export function tagWort(iso: string, jetzt = new Date()): string {
  if (!iso) return "";
  if (iso === ortsdatum(jetzt)) return T.heute;
  return iso === ortsdatum(new Date(jetzt.getTime() - 864e5)) ? T.gestern : DATUM.format(new Date(iso + "T00:00:00Z"));
}

/** Lässt sich diese Person gerade einladen? */
export const erreichbar = (code: string): boolean => ["menue", "spiel", "koop"].includes(freunde.statusVon(code).status);

/** Punkt oder Auge mit Wort: „Im Menü“, „Nicht sichtbar“, „Offline, zuletzt gestern“. */
export function statusZeile(f: Freund): HTMLElement {
  const s = freunde.statusVon(f.code), art = s.raum ? "raum" : s.status;
  const tag = art === "offline" || art === "unbekannt" ? tagWort(f.zuletzt) : "";
  return h("span", { class: "fr-status " + art }, art === "versteckt" ? h("span", { class: "fr-auge", html: tastenbild("augezu") }) : h("i"), h("span", {}, T.status[art], tag ? h("small", { text: fill(T.zuletzt, { tag }) }) : null));
}

/** Freunde, die gerade da sind; wer in einem Raum wartet, steht oben. */
export function anwesend(): Freund[] {
  const rang = (f: Freund): number => { const s = freunde.statusVon(f.code); return s.raum ? 0 : s.status === "menue" ? 1 : 2; };
  return freunde.liste.value.freunde.filter((f) => erreichbar(f.code)).sort((a, b) => rang(a) - rang(b) || a.name.localeCompare(b.name, "de"));
}

export interface FreundWege { beitreten: (raum: string) => void; einladen: (code: string) => void }

/** „Beitreten“, wenn die Person in einem Raum wartet, sonst „Einladen“; wer nicht da ist, bekommt keine Taste. */
export function freundTaste(f: Freund, w: FreundWege, nurEinladen = false): HTMLButtonElement | null {
  const s = freunde.statusVon(f.code);
  if (s.raum && !nurEinladen) return button("fr-tat gruen", `<span>${T.beitreten}</span>`, () => w.beitreten(s.raum!), `${T.beitreten}: ${f.name}`);
  return erreichbar(f.code) ? button("fr-tat", `${tastenbild("einladen")}<span>${T.einladen}</span>`, () => w.einladen(f.code), `${T.einladen}: ${f.name}`) : null;
}

/** Kurze Zeile: Bildnis, Name, Status, Taste. */
export function freundKurz(f: Freund, w: FreundWege, nurEinladen = false): HTMLElement {
  return h("div", { class: "fr-kurz", attrs: { role: "listitem" } }, bildnis(f.bild, f.avatar), h("div", {}, h("b", { text: f.name }), statusZeile(f)), freundTaste(f, w, nurEinladen));
}

/** Teilen-Menü des Geräts, sonst in die Zwischenablage. Ergebnis: „geteilt“, „kopiert“ oder null (ging nicht). */
export async function teile(text: string, url: string): Promise<"geteilt" | "kopiert" | null> {
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
  if (typeof nav.share === "function") {
    try { await nav.share({ title: "Lianenwerk", text, url }); return "geteilt"; }
    catch (e) { if ((e as Error).name === "AbortError") return "geteilt"; }
  }
  return (await kopiere(url)) ? "kopiert" : null;
}

export async function kopiere(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* ältere Browser */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.append(ta); ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
}

/** Feld aus Kästchen hinter einem normalen Textfeld (Raumcode, Freundschaftscode) samt „Einfügen“. */
export class Codefeld {
  readonly el: HTMLElement;
  readonly input: HTMLInputElement;
  private felder: HTMLElement[];
  constructor(private o: { laenge: number; label: string; cls?: string; sauber: (s: string) => string; gueltig: (s: string) => boolean; aendert: (ok: boolean) => void; enter: () => void; einfuegen: string; einfuegenGeht: (ok: boolean) => void; trenner?: number }) {
    this.felder = Array.from({ length: o.laenge }, () => h("span"));
    this.input = h("input", { class: "co-code", attrs: { type: "text", inputmode: "text", autocapitalize: "characters", autocomplete: "off", spellcheck: "false", maxlength: "200", "aria-label": o.label } });
    this.input.addEventListener("input", () => this.pruefe());
    this.input.addEventListener("keydown", (e) => { if (e.key === "Enter") o.enter(); });
    const paste = button("co-paste", `<span>${o.einfuegen}</span>`, () => void this.einfuegen(), o.einfuegen);
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") paste.hidden = true;
    const k = h("div", { class: "co-kaestchen", attrs: { "aria-hidden": "true" }, style: { "--n": String(o.laenge) } as Record<string, string> }, ...this.felder);
    if (o.trenner) this.felder[o.trenner].classList.add("nach");
    this.el = h("div", { class: "co-code-row " + (o.cls ?? "") }, h("div", { class: "co-feld" }, k, this.input), paste);
    this.pruefe();
  }
  get wert(): string { return this.o.sauber(this.input.value); }
  get ok(): boolean { return this.o.gueltig(this.wert); }
  setze(v: string): void { this.input.value = v; this.pruefe(); }
  private pruefe(): void {
    const v = this.wert, n = this.o.laenge;
    if (v !== this.input.value) this.input.value = v;
    this.input.classList.toggle("ok", this.ok);
    this.felder.forEach((f, i) => { f.textContent = v[i] ?? ""; f.classList.toggle("voll", i < v.length); f.classList.toggle("dran", i === Math.min(v.length, n - 1) && v.length < n); });
    this.o.aendert(this.ok);
  }
  private async einfuegen(): Promise<void> {
    try { this.setze(await navigator.clipboard.readText()); this.input.focus(); this.o.einfuegenGeht(true); } catch { this.o.einfuegenGeht(false); }
  }
}
