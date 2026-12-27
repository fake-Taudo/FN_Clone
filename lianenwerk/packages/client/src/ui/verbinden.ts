// Weg in einen Raum: verbindet, zeigt unten, wie weit es ist, und meldet Fehler (Koop-Seite und „Schnelles Spiel“).
import { FAIL_TEXT } from "@sim/net/protocol";
import { TEXTS } from "@sim/texts";
import type { CoopClient, CoopStatus } from "../net/coopClient";
import { button, h } from "./dom";
import { icon } from "./icons";
import { rankaSvg } from "./ranka";

const T = TEXTS.ui.koop;

export class Verbinder {
  readonly el = h("div", { class: "co-status", attrs: { role: "status", "aria-live": "polite", hidden: "" } });
  busy = false;
  private off: (() => void)[] = [];

  /** `seite` bekommt die Klasse „wartet“; `falsch` öffnet nach einem Fehler das Fenster mit diesem Code wieder. */
  constructor(private seite: () => HTMLElement, private hub: { client: CoopClient | null; abbrechen(): void }, private falsch: (code: string, text: string) => void = () => {}) {}

  los(weg: () => void, code?: string): void {
    if (this.busy) return;
    this.setBusy(true);
    weg();
    for (const f of this.off) f();
    const cc = this.hub.client;
    if (!cc) return;
    this.off = [
      cc.onStatus((s) => this.onStatus(s)),
      cc.on((m) => { if (m.t !== "fail") return; this.setBusy(false); const text = m.text || FAIL_TEXT[m.grund]; if (code && m.grund !== "version") { this.el.hidden = true; this.falsch(code, text); } else this.sag("error", text); }),
    ];
    this.onStatus(cc.status);
  }

  private setBusy(on: boolean): void { this.busy = on; this.seite().classList.toggle("wartet", on); }

  private onStatus(s: CoopStatus): void {
    if (s.state === "wecken") this.sag("wake", s.text, s.progress);
    else if (s.state === "verbinden" || s.state === "getrennt") this.sag("info", s.text);
    else if (s.state === "beendet") { this.setBusy(false); this.sag("error", s.text); }
    else if (s.state === "offen" && this.busy) this.sag("info", T.verbunden);
  }

  private sag(kind: "info" | "wake" | "error", text: string, progress?: number): void {
    const el = this.el, da = el.classList.contains("wake") && !el.hidden ? el.querySelector<HTMLElement>(".boot-bar i") : null;
    el.hidden = false;
    el.className = "co-status " + kind;
    if (kind === "wake") {
      const balken = da ?? h("i");
      if (!da) el.replaceChildren(h("div", { class: "co-ranka", html: rankaSvg() }), h("div", { class: "co-wake" }, h("p", { text }), h("div", { class: "boot-bar" }, balken)),
        button("fr-tat co-abbrechen", `<span>${T.abbrechen}</span>`, () => { this.hub.abbrechen(); this.setBusy(false); el.hidden = true; }));
      balken.style.width = Math.round((progress ?? 0) * 100) + "%";
      return;
    }
    el.replaceChildren(h("span", { html: icon(kind === "error" ? "achtung" : "signal") }), h("p", { text }), ...(kind === "error" ? [button("fr-tat", `<span>${T.okay}</span>`, () => { el.hidden = true; })] : []));
  }

  dispose(): void { for (const f of this.off) f(); }
}
