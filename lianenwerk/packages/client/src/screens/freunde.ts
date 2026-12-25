// Freunde: Reiter „Freunde“ und „Anfragen“, darüber „Freund hinzufügen“, die Schalter für Anfragen und Sichtbarkeit und der eigene Code.
// Die Liste liegt auf dem Gerät; der Server vermittelt nur, solange beide da sind.
import { FREUND_LAENGE, freundCode, istFreundCode, zeigeFreundCode } from "@sim/net/freunde";
import { TEXTS, fill } from "@sim/texts";
import type { Content } from "@sim/content";
import type { Freund } from "../store/freunde";
import { freunde } from "../store/freundeApp";
import { button, fmtInt, h } from "../ui/dom";
import { Codefeld, bildnis, freundTaste, statusZeile, tagWort, teile, type FreundWege } from "../ui/freundTeile";
import { DorfHinten, ecktaste, tastenbild, type Taste } from "../ui/kartenteile";
import { Blase, badge, fenster } from "../ui/komponenten";

const T = TEXTS.ui.freunde;
export const freundLink = (code: string): string => `${location.origin}${location.pathname}?freund=${code}`;

export interface FreundeWege extends FreundWege { zurueck: () => void }

export class FreundeScreen {
  readonly el: HTMLElement;
  private hinten: DorfHinten;
  private reiter: HTMLElement;
  private leiste = h("div", { class: "fr-leiste" });
  private lage = h("div", { class: "fr-lage", attrs: { role: "status" } });
  private liste = h("div", { class: "fr-liste", attrs: { role: "tabpanel", tabindex: "0" } });
  private toastEl = h("div", { class: "meldungen", attrs: { role: "status", "aria-live": "polite" } });
  private blase: Blase;
  private off: () => void;
  private stand = "";
  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.el.querySelector(".modal")) { e.preventDefault(); this.w.zurueck(); } };

  constructor(parent: HTMLElement, private c: Content, private w: FreundeWege, private tab: "freunde" | "anfragen" = "freunde", hinzu?: string) {
    this.el = h("div", { class: "karten-screen sozial-screen freunde-screen" });
    this.hinten = new DorfHinten(this.el);
    this.blase = new Blase("fr-blase", this.el);
    this.reiter = h("nav", { class: "sz-reiter", attrs: { role: "tablist", "aria-label": T.titel } });
    this.el.append(this.hinten.el, h("h1", { class: "sr-only", text: T.titel }), ecktaste("zurueck", "oben-links", w.zurueck, T.zurueck), this.reiter,
      h("main", { class: "sz-feld fr-feld" }, this.leiste, this.lage, this.liste), this.toastEl);
    parent.append(this.el);
    window.addEventListener("keydown", this.onKey);
    freunde.oeffnen();
    this.off = freunde.on((e) => { if (e.art === "geladen") { const f = freunde.liste.freund(e.code); if (f) this.toast(fill(e.ok ? T.geladenOk : T.geladenNein, { name: f.name })); } else this.zeichne(); });
    this.zeichne();
    if (hinzu !== undefined) this.hinzu(hinzu);
  }

  private zeichne(): void {
    const a = freunde.liste.value, key = JSON.stringify([a, this.tab, freunde.verbindung, a.freunde.map((f) => freunde.statusVon(f.code))]);
    if (key === this.stand) return;
    this.stand = key;
    // Der Fokus bleibt beim Neuzeichnen auf derselben Taste
    const fokus = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-fokus]")?.dataset.fokus;
    this.zeichneReiter();
    this.zeichneLeiste();
    this.zeichneLage();
    const hoehe = this.liste.scrollTop;
    this.liste.replaceChildren(...(this.tab === "freunde" ? this.freundZeilen() : this.anfrageZeilen()), h("p", { class: "fr-fuss", text: T.fuss }));
    this.liste.scrollTop = hoehe;
    if (fokus && !this.el.querySelector(".modal")) this.el.querySelector<HTMLElement>(`[data-fokus="${fokus}"]`)?.focus({ preventScroll: true });
  }

  private zeichneReiter(): void {
    const n = freunde.liste.value.eingang.length;
    this.reiter.replaceChildren(...(["freunde", "anfragen"] as const).map((k) => {
      const an = k === this.tab, b = button("sz-tab" + (an ? " an" : ""), `<span>${k === "freunde" ? T.reiterFreunde : T.reiterAnfragen}</span>`, () => { this.tab = k; this.liste.scrollTop = 0; this.zeichne(); });
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(an));
      b.dataset.fokus = "tab-" + k;
      if (k === "anfragen" && n) { b.append(badge(String(n))); b.setAttribute("aria-label", `${T.reiterAnfragen} (${fill(T.wartetAria, { n })})`); }
      return b;
    }));
  }

  private taste(art: Taste, cls: string, wort: string, on: (b: HTMLElement) => void, fokus: string): HTMLButtonElement {
    const b = button("fr-taste " + cls, tastenbild(art), () => on(b), wort);
    b.dataset.fokus = fokus;
    return b;
  }
  /** Sprechblase an der Taste: sagt, was der Schalter gerade getan hat. */
  private sage(fokus: string, text: string): void { const b = this.el.querySelector(`[data-fokus="${fokus}"]`); if (b) this.blase.zeige(b.getBoundingClientRect(), "unten", [h("p", { text })], 2200); }

  private zeichneLeiste(): void {
    const a = freunde.liste.value;
    const neu = button("fr-neu", `${tastenbild("freunde")}<b>${T.hinzu}</b>`, () => this.hinzu());
    neu.dataset.fokus = "neu";
    const schalter = (k: "anfragen" | "sichtbar", an: Taste, aus: Taste, ja: string, nein: string): HTMLButtonElement => {
      const b = this.taste(a[k] ? an : aus, a[k] ? "" : "aus", a[k] ? ja : nein, () => { freunde.schalte(k, !a[k]); this.sage(k, !a[k] ? ja : nein); }, k);
      b.setAttribute("aria-pressed", String(a[k]));
      return b;
    };
    const auge = this.taste(a.codeZeigen ? "auge" : "augezu", "", a.codeZeigen ? T.codeVerbergen : T.codeZeigen, () => { freunde.schalte("codeZeigen", !a.codeZeigen); this.sage("auge", !a.codeZeigen ? T.codeDa : T.codeWeg); }, "auge");
    this.leiste.replaceChildren(neu,
      schalter("anfragen", "anfrage", "anfrageaus", T.anfragenAn, T.anfragenAus), schalter("sichtbar", "online", "onlineaus", T.sichtbarAn, T.sichtbarAus),
      h("div", { class: "fr-code" }, auge, h("div", {}, h("small", { text: T.code }), h("b", { class: "fr-code-txt", text: a.codeZeigen ? zeigeFreundCode(freunde.liste.code) : "•••••-•••••" })),
        this.taste("teilen", "", T.teilen, () => void this.teilen(), "teilen")),
      this.taste("neuladen", "fr-neuladen", T.neuladen, (b) => { b.classList.add("dreht"); setTimeout(() => b.classList.remove("dreht"), 700); freunde.neuVerbinden(); this.zeichne(); }, "neuladen"));
  }

  private zeichneLage(): void {
    const v = freunde.verbindung, el = this.lage;
    el.hidden = v === "an";
    if (v === "an") return;
    el.replaceChildren(v === "verbinden" ? h("span", { class: "cl-spin" }) : "", h("p", { text: T[v] }),
      v === "fenster" ? button("fr-tat", `<span>${T.hier}</span>`, () => freunde.neuVerbinden()) : v === "alt" ? button("fr-tat", `<span>${T.altTaste}</span>`, () => location.reload()) : "");
  }

  private leer(text: string): HTMLElement { return h("p", { class: "fr-leer", text }); }

  private freundZeilen(): HTMLElement[] {
    const l = [...freunde.liste.value.freunde];
    if (!l.length) return [this.leer(T.leer)];
    const RANG: Record<string, number> = { menue: 0, koop: 0, spiel: 1, versteckt: 2, offline: 3, unbekannt: 3 };
    const rang = (f: Freund): number => { const s = freunde.statusVon(f.code); return s.raum ? -1 : RANG[s.status]; };
    l.sort((a, b) => rang(a) - rang(b) || b.zuletzt.localeCompare(a.zuletzt) || a.name.localeCompare(b.name, "de"));
    return l.map((f) => {
      const info = this.taste("info", "rund", fill(T.info, { name: f.name }), () => this.info(f), "info-" + f.code);
      const weg = this.taste("minus", "rund rot", fill(T.entfernen, { name: f.name }), () => this.weg(f), "weg-" + f.code);
      return h("div", { class: "fr-zeile", attrs: { role: "group", "aria-label": f.name } }, h("div", { class: "fr-wer" }, bildnis(f.bild), h("b", { text: f.name }), info),
        h("div", { class: "fr-was" }, statusZeile(f), freundTaste(f, this.w), weg));
    });
  }

  private anfrageZeilen(): HTMLElement[] {
    const { eingang, offen } = freunde.liste.value, out: HTMLElement[] = [];
    if (!eingang.length && !offen.length) return [this.leer(T.leerAnfragen)];
    if (eingang.length) out.push(h("h2", { text: T.eingang }));
    for (const x of eingang) {
      const ja = button("fr-tat gruen", `${tastenbild("haken")}<span>${T.annehmen}</span>`, () => freunde.annehmen(x.code), `${T.annehmen}: ${x.name}`);
      const nein = button("fr-tat rot", `<span>${T.ablehnen}</span>`, () => freunde.ablehnen(x.code), `${T.ablehnen}: ${x.name}`);
      out.push(h("div", { class: "fr-zeile anfrage", attrs: { role: "group", "aria-label": x.name } }, h("div", { class: "fr-wer" }, bildnis(x.bild), h("b", { text: x.name }), h("small", { text: `${T.level} ${x.stufe}` })), h("div", { class: "fr-was" }, ja, nein)));
    }
    if (offen.length) out.push(h("h2", { text: T.gesendet }));
    for (const x of offen) out.push(h("div", { class: "fr-zeile anfrage gesendet" }, h("div", { class: "fr-wer" }, h("b", { text: zeigeFreundCode(x.code) }), h("small", { text: T.wartet })), h("div", { class: "fr-was" }, button("fr-tat", `<span>${T.zurueckziehen}</span>`, () => freunde.zurueckziehen(x.code), `${T.zurueckziehen}: ${x.code}`))));
    return out;
  }

  /** Fenster „Freund hinzufügen“; mit Code (aus einem Link) ist das Feld schon ausgefüllt. */
  private hinzu(vorher = ""): void {
    const sag = h("p", { class: "fr-sag", attrs: { role: "status", hidden: "" } });
    const melde = (text: string, gut: boolean) => { sag.hidden = false; sag.textContent = text; sag.className = "fr-sag " + (gut ? "gut" : "fehler"); };
    const senden = button("big-btn primary fr-senden", `<span>${T.senden}</span>`, () => los());
    const feld = new Codefeld({ laenge: FREUND_LAENGE, cls: "lang", label: T.hinzuFeld, sauber: freundCode, gueltig: istFreundCode, trenner: 5, einfuegen: TEXTS.ui.koop.einfuegen,
      aendert: (ok) => { senden.disabled = !ok; }, enter: () => los(), einfuegenGeht: (ok) => { if (!ok) melde(T.ergebnis.code, false); } });
    const los = (): void => {
      const r = freunde.hinzufuegen(feld.wert), gut = r === "gesendet" || r === "angenommen";
      if (gut) { f.schliessen(); this.tab = r === "gesendet" ? "anfragen" : "freunde"; this.stand = ""; this.zeichne(); this.toast(T.ergebnis[r]); } else melde(T.ergebnis[r], false);
    };
    const f = fenster({ titel: T.hinzuTitel, inhalt: [T.hinzuText, feld.el, sag, senden], tasten: [], cls: "co-fenster" });
    this.el.append(f.el);
    if (vorher) feld.setze(vorher);
    setTimeout(() => (feld.ok ? senden : feld.input).focus({ preventScroll: true }), 30);
  }

  private info(f: Freund): void {
    const held = this.c.helden.find((d) => d.id === f.bild), zeile = (k: string, v: string) => h("div", {}, h("dt", { text: k }), h("dd", { text: v }));
    const taste = freundTaste(f, { beitreten: (r) => { w.schliessen(); this.w.beitreten(r); }, einladen: (c) => { w.schliessen(); this.w.einladen(c); } });
    const w = fenster({ titel: f.name, inhalt: [h("div", { class: "fr-karte" }, bildnis(f.bild), h("dl", {}, zeile(T.level, fmtInt(f.stufe)), zeile(T.held, held?.name ?? "–"), zeile(T.medaillen, fmtInt(f.medaillen)), zeile(T.siege, fmtInt(f.siege)), zeile(T.seit, tagWort(f.seit) || "–"), zeile(T.codeWort, zeigeFreundCode(f.code)))), statusZeile(f), ...(taste ? [taste] : [])], tasten: [], cls: "fr-infofenster" });
    this.el.append(w.el);
  }

  private weg(f: Freund): void {
    this.el.append(fenster({ titel: fill(T.weg, { name: f.name }), farbe: "grau", inhalt: [T.wegText], tasten: [{ text: T.abbrechen, icon: "zurueck" }, { text: T.wegTaste, art: "danger", on: () => freunde.entfernen(f.code) }] }).el);
  }

  private async teilen(): Promise<void> {
    const code = freunde.liste.code, r = await teile(fill(T.teilenText, { code: zeigeFreundCode(code) }), freundLink(code));
    if (r !== "geteilt") this.toast(r ? T.kopiert : zeigeFreundCode(code));
  }

  private toast(text: string): void {
    const el = h("div", { class: "toast", text });
    el.addEventListener("click", () => el.remove());
    this.toastEl.replaceChildren(el);
    setTimeout(() => el.classList.add("weg"), 3200);
    setTimeout(() => el.remove(), 3400);
  }

  dispose(): void { this.off(); this.blase.el.remove(); this.hinten.dispose(); window.removeEventListener("keydown", this.onKey); this.el.remove(); }
}
