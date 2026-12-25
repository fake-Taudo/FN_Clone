// Pausenfenster: Holzbrett mit Schriftband, oben die Runde, darunter vier Schalter und drei Regler neben dem laufenden Stück.
// Unten drei große Tasten; links ein schmales Brett mit Einstellungen, Werkbuch, Kartenwahl und Aufgeben.
import { TEXTS } from "@sim/texts";
import { audio, music } from "../audio";
import { settings } from "../store/app";
import { h } from "../ui/dom";
import { blattband } from "../ui/komponenten";
import { quadrat, tastenbild, type Taste } from "../ui/kartenteile";
import { schalter, schieber } from "./settingsView";

const P = TEXTS.ui.pause;

export interface PauseTaste { art: Taste; wort: string; on: () => void; rot?: boolean }
export interface PauseOpts {
  titel: string;
  zeile: string;
  /** Kleiner Satz unter der Zeile (Koop: ob das Spiel ruht; Tutorial: wird nicht gespeichert). */
  satz?: string;
  /** Auto-Start der laufenden Partie; null: Gast im Koop, der Host bestimmt. */
  auto: { an: boolean; setze: (an: boolean) => void } | null;
  seite: PauseTaste[];
  unten: PauseTaste[];
  weiter: () => void;
}

export function pausenfenster(o: PauseOpts): HTMLElement {
  const zeile = (text: string, an: boolean, setze: (an: boolean) => void, zu = false) => {
    const wort = h("b", { text }), knopf = schalter(an, setze, text);
    knopf.disabled = zu;
    return h("div", { class: "pz-zeile" + (zu ? " zu" : "") }, wort, knopf);
  };
  const s = settings.value;
  const schalterfeld = h("div", { class: "pz-feld pz-schalter" },
    zeile(P.ziehen, s.steuerung.platzieren === "ziehen", (an) => settings.set("steuerung.platzieren", an ? "ziehen" : "tippen")),
    zeile(P.auto, o.auto?.an ?? false, (an) => o.auto?.setze(an), !o.auto),
    zeile(P.tipps, s.spiel.rankaTipps, (an) => settings.set("spiel.rankaTipps", an)),
    zeile(P.zahlen, s.grafik.schadenszahlen, (an) => settings.set("grafik.schadenszahlen", an)));
  const regler = (ic: Taste, wort: string, pfad: "ton.musik" | "ton.oberflaeche" | "ton.effekte", probe?: string) =>
    h("div", { class: "pz-feld pz-regler" }, h("span", { class: "pz-ic", html: tastenbild(ic), title: wort }), schieber(pfad, wort, probe));

  // Laufendes Stück: Name, hüpfende Balken und der Weg durch die 32 Takte
  const titel = h("b", {}), weg = h("i", {}), balken = h("span", { class: "pz-balken", attrs: { "aria-hidden": "true" } }, h("i"), h("i"), h("i"), h("i"), h("i"));
  const stueck = h("div", { class: "pz-feld pz-stueck" }, h("span", { class: "pz-lauf", text: P.laeuftGerade }), h("div", { class: "pz-titel" }, h("span", { html: tastenbild("musik") }), titel), h("div", { class: "pz-weg" }, balken, h("span", { class: "pz-spur" }, weg)));
  const tick = () => {
    const j = music.jetzt;
    titel.textContent = j?.titel ?? P.stumm;
    stueck.classList.toggle("still", !j || !audio.ready || !settings.value.ton.musik || !settings.value.ton.gesamt);
    weg.style.transform = `scaleX(${j?.teil ?? 0})`;
  };
  tick();
  let angehaengt = false;
  const uhr = setInterval(() => { if (!stueck.isConnected && angehaengt) { clearInterval(uhr); return; } angehaengt ||= stueck.isConnected; tick(); }, 400);

  const taste = (t: PauseTaste, cls: string) => quadrat(t.art, t.wort, cls + (t.rot ? " rot" : ""), t.on);
  const brett = h("div", { class: "pz-brett" }, blattband(o.titel),
    h("p", { class: "pz-runde", text: o.zeile }), o.satz ? h("p", { class: "pz-satz", text: o.satz }) : null,
    schalterfeld,
    h("div", { class: "pz-ton" }, h("div", { class: "pz-reglerfeld" }, regler("musik", P.musik, "ton.musik"), regler("laut", P.klaenge, "ton.oberflaeche", "ui_bestaetigen"), regler("treffer", P.effekte, "ton.effekte", "letzte_schicht")), stueck));
  const weiter = quadrat("weiter", P.weiter, "gruen pz-weiter", o.weiter);
  const el = h("div", { class: "modal pause-modal" }, h("div", { class: "pause-card pause-fenster pop", attrs: { role: "dialog", "aria-modal": "true", "aria-label": o.titel } },
    h("nav", { class: "pz-seite", attrs: { "aria-label": P.mehr } }, ...o.seite.map((t) => taste(t, "klein"))), brett,
    h("div", { class: "pz-unten" }, ...o.unten.map((t) => taste(t, "")), weiter)));
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
  setTimeout(() => weiter.focus({ preventScroll: true }), 0);
  return el;
}
