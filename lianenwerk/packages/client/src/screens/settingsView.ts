// Einstellungen (13.5): Ton, Grafik, Steuerung, Barrierefreiheit, Spiel, Daten. Jede Änderung gilt sofort und wird gespeichert.
// Im Reiter „Spiel“ außerdem: Ranka-Tipps, Kontext-Hinweise wieder zeigen und Tutorial wiederholen (17.1/17.2).
import { button, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { deviceDefaults, profile, settings, store } from "../store/app";
import { exportAll, importAll } from "../store/storage";
import { freunde } from "../store/freundeApp";
import type { Settings } from "../store/settings";
import { knownVersion } from "../store/known";
import { audio } from "../audio";
import { TEXTS } from "@sim/texts";
import { adresseVergessen, leistungAn } from "../ui/perfOverlay";
import { blattband, fenster } from "../ui/komponenten";

const E = TEXTS.ui.einstellungen;

type Opt = [value: string | number, label: string];

interface Row { path: string; label: string; hint?: string; opts?: Opt[]; regler?: boolean; probe?: string; an?: (s: Settings) => boolean; vorher?: () => void }

const SECTIONS: { id: string; title: string; icon: string; rows: Row[] }[] = [
  { id: "ton", title: "Ton", icon: "ton", rows: [
    { path: "ton.gesamt", label: "Gesamt", regler: true, probe: "ui_lautstaerke" },
    { path: "ton.musik", label: "Musik", regler: true },
    { path: "ton.effekte", label: "Effekte", hint: TEXTS.ui.einstellungen.effekteHinweis, regler: true, probe: "letzte_schicht" },
    { path: "ton.oberflaeche", label: "Oberfläche", hint: "Knöpfe, Menüs, Kauf und Verkauf.", regler: true, probe: "ui_bestaetigen" },
    { path: "ton.hintergrundStumm", label: "Ton bei App im Hintergrund stumm" },
  ] },
  { id: "grafik", title: "Grafik", icon: "vollbild", rows: [
    { path: "grafik.qualitaet", label: "Qualität", hint: "Auto senkt die Auflösung, wenn es ruckelt.", opts: [["auto", "Auto"], ["hoch", "Hoch"], ["mittel", "Mittel"], ["niedrig", "Niedrig"]] },
    { path: "grafik.partikel", label: "Partikel", opts: [["viel", "Viel"], ["normal", "Normal"], ["wenig", "Wenig"]] },
    { path: "grafik.wackeln", label: "Bildschirmwackeln", hint: "Auch der rote Rand bei Treffern am Herzbaum." },
    { path: "grafik.bewegungReduzieren", label: "Bewegungen reduzieren", hint: "Ruhige Bilder: kein Flug beim Laden, stilles Titelbild und Dorf, weniger Wackeln." },
    { path: "grafik.schadenszahlen", label: "Schadenszahlen anzeigen" },
    { path: "grafik.parallaxe", label: E.parallaxe, hint: E.parallaxeHinweis },
    { path: "grafik.leistungsanzeige", label: E.leistung, hint: E.leistungHinweis, an: leistungAn, vorher: adresseVergessen },
  ] },
  { id: "steuerung", title: "Steuerung", icon: "manuell", rows: [
    { path: "steuerung.layout", label: E.layout, hint: E.layoutHinweis, opts: [["auto", E.layouts.auto], ["leiste", E.layouts.leiste], ["dock", E.layouts.dock]] },
    { path: "steuerung.platzieren", label: "Türme platzieren", hint: "Ziehen: aus der Leiste aufs Feld ziehen oder antippen. Tippen: erst Turm, dann Platz antippen.", opts: [["ziehen", "Ziehen"], ["tippen", "Tippen"]] },
    { path: "steuerung.upgradeBestaetigung", label: "Upgrade-Bestätigung", hint: "Bestätigen heißt: ein zweites Mal drücken (oder doppelt klicken).", opts: [["aus", "Aus"], ["ab4", "Ab Stufe 4"], ["immer", "Immer"]] },
    { path: "steuerung.panelNachBau", label: E.panelNachBau, hint: E.panelNachBauHinweis },
    { path: "steuerung.haptik", label: "Vibration", hint: "Kurz beim Bauen, Upgraden und bei Treffern am Herzbaum." },
    { path: "steuerung.sammelHilfe", label: TEXTS.ui.einstellungen.sammelHilfe, hint: TEXTS.ui.einstellungen.sammelHilfeHinweis },
    { path: "steuerung.kuerzelZeigen", label: "Tastenkürzel anzeigen" },
  ] },
  { id: "zugang", title: "Barrierefreiheit", icon: "auge", rows: [
    { path: "zugang.schrift", label: E.uiGroesse, hint: E.uiGroesseHinweis, opts: [["klein", E.uiGroessen.klein], ["normal", E.uiGroessen.normal], ["gross", E.uiGroessen.gross], ["sehrgross", E.uiGroessen.sehrgross]] },
    { path: "zugang.farbenblind", label: "Farbenblind-Modus", hint: "Zeichen an Reichweitenkreisen und Pfaden A, B, C." },
    { path: "zugang.kontrast", label: "Hoher Kontrast", hint: "Kräftige Reichweitenkreise, deutliche Ränder." },
    { path: "zugang.schichtenPunkte", label: TEXTS.ui.einstellungen.schichtenPunkte, hint: TEXTS.ui.einstellungen.schichtenPunkteHinweis },
  ] },
  { id: "spiel", title: "Spiel", icon: "runde", rows: [
    { path: "spiel.autoStart", label: "Auto-Start eingeschaltet", hint: "Neue Partien starten die nächste Runde nach kurzer Zeit von selbst." },
    { path: "spiel.vorlaufZuruecksetzen", label: "Vorlauf pro Partie zurücksetzen", hint: "Aus: Jede Partie beginnt mit dem zuletzt gewählten Tempo." },
    { path: "spiel.rankaTipps", label: "Ranka-Tipps", hint: "Sprüche, Ansagen und einmalige Hinweise während der Partie." },
  ] },
];

function get(s: Settings, path: string): unknown {
  const [g, k] = path.split(".");
  return (s as unknown as Record<string, Record<string, unknown>>)[g][k];
}

/** Schalter mit grünem Feld; ohne sichtbares Wort trägt er seinen Namen als aria-label. */
export function schalter(an: boolean, setze: (an: boolean) => void, name = ""): HTMLButtonElement {
  const sw = h("button", { class: "st-switch" + (an ? " on" : ""), attrs: { type: "button", role: "switch", "aria-checked": String(an), ...(name ? { "aria-label": name } : {}) } }, h("i"));
  sw.addEventListener("click", () => { an = !an; sw.classList.toggle("on", an); sw.setAttribute("aria-checked", String(an)); setze(an); });
  return sw;
}

/** Lautstärkeregler 0 bis 100 mit Prozentzahl; `probe` ist der Klang beim Loslassen. */
export function schieber(path: string, name: string, probe?: string, id = ""): HTMLElement {
  const val = Number(get(settings.value, path));
  const out = h("output", { class: "st-val", text: `${val} %` });
  const inp = h("input", { class: "st-range", attrs: { type: "range", min: "0", max: "100", step: "5", value: String(val), ...(id ? { "aria-labelledby": id } : { "aria-label": name }), "aria-valuetext": `${val} Prozent` } });
  inp.style.setProperty("--k", String(val / 100));
  inp.addEventListener("input", () => {
    const n = Number(inp.value);
    out.textContent = `${n} %`;
    inp.setAttribute("aria-valuetext", `${n} Prozent`);
    inp.style.setProperty("--k", String(n / 100));
    settings.set(path, n);
  });
  // Probeklang beim Loslassen, damit man die neue Lautstärke hört
  inp.addEventListener("change", () => { if (probe) audio.play(probe); });
  return h("div", { class: "st-range-wrap" }, inp, out);
}

/** Baut den Einstellungs-Dialog. `onClose` schließt ihn. `inGame`: Import ist in der Partie gesperrt. `tab`: Start-Reiter.
 *  `tutorial`: startet das Tutorial neu (nur außerhalb einer Partie). */
export function settingsView(onClose: () => void, opts: { inGame?: boolean; tab?: string; tutorial?: () => void } = {}): HTMLElement {
  const status = h("p", { class: "st-status", attrs: { role: "status", "aria-live": "polite" } });
  const say = (t: string) => { status.textContent = t; };
  const tabs = h("div", { class: "st-tabs", attrs: { role: "tablist" } });
  const body = h("div", { class: "st-body" });
  const all = [...SECTIONS.map((x) => ({ id: x.id, title: x.title, icon: x.icon })), { id: "daten", title: "Daten", icon: "download" }];
  let current = opts.tab && all.some((x) => x.id === opts.tab) ? opts.tab : all[0].id;

  /** Baut den Reiter neu. Nach einer Änderung bleiben Fokus und Rollposition, sonst wären Tastatur und Esc danach tot. */
  const renderBody = (neu = false) => {
    const tasten = () => [...body.querySelectorAll<HTMLElement>("button, input")];
    const i = neu ? -1 : tasten().indexOf(document.activeElement as HTMLElement), oben = neu ? 0 : body.scrollTop;
    body.innerHTML = "";
    const s = settings.value;
    const sec = SECTIONS.find((x) => x.id === current);
    if (sec) {
      for (const r of sec.rows) body.append(rowEl(r, s));
      if (sec.id === "grafik") body.append(...appRows());
      if (sec.id === "spiel") body.append(hintsRow(say), tutorialRow(opts.tutorial ? () => { onClose(); opts.tutorial!(); } : null));
    } else body.append(dataSection(say, () => renderBody(), !!opts.inGame));
    body.scrollTop = oben;
    if (i >= 0) tasten()[i]?.focus({ preventScroll: true });
  };
  const rowEl = (r: Row, s: Settings): HTMLElement => {
    const v = get(s, r.path);
    const id = "st-" + r.path.replace(".", "-");
    const head = h("div", { class: "st-label" }, h("b", { text: r.label, attrs: { id } }), r.hint ? h("span", { text: r.hint }) : null);
    if (r.regler) return h("div", { class: "st-row st-row-range" }, head, schieber(r.path, r.label, r.probe, id));
    if (r.opts) {
      const seg = h("div", { class: "st-seg", attrs: { role: "radiogroup", "aria-labelledby": id } });
      for (const [val, label] of r.opts) {
        const on = v === val;
        const b = h("button", { class: "st-opt" + (on ? " on" : ""), text: label, attrs: { type: "button", role: "radio", "aria-checked": String(on) } });
        b.addEventListener("click", () => { settings.set(r.path, val); renderBody(); });
        seg.append(b);
      }
      return h("div", { class: "st-row" }, head, seg);
    }
    const on = r.an ? r.an(s) : v === true;
    const sw = h("button", { class: "st-switch" + (on ? " on" : ""), attrs: { type: "button", role: "switch", "aria-checked": String(on), "aria-labelledby": id } }, h("i"));
    sw.addEventListener("click", () => { r.vorher?.(); settings.set(r.path, !on); renderBody(); });
    return h("div", { class: "st-row" }, head, sw);
  };
  const renderTabs = () => {
    tabs.innerHTML = "";
    for (const t of all) {
      const b = h("button", { class: "st-tab" + (t.id === current ? " on" : ""), html: icon(t.icon) + `<span>${t.title}</span>`, attrs: { type: "button", role: "tab", "aria-selected": String(t.id === current) } });
      b.addEventListener("click", () => { current = t.id; say(""); renderTabs(); renderBody(true); (tabs.querySelector(".on") as HTMLElement | null)?.focus({ preventScroll: true }); });
      tabs.append(b);
    }
  };
  renderTabs();
  renderBody(true);
  const close = button("round-btn fenster-x st-close", icon("schliessen"), onClose, "Schließen");
  const card = h("div", { class: "card mit-band settings-card pop", attrs: { role: "dialog", "aria-modal": "true", "aria-label": E.titel } },
    blattband(E.titel), close, tabs, body, status,
  );
  if (settings.hinweis) say(settings.hinweis);
  const wrap = h("div", { class: "modal settings-modal" }, card);
  wrap.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (e.target === wrap) onClose(); });
  // Esc gilt am ganzen Fenster, auch wenn gerade nichts den Fokus hat. Liegt „Alles löschen“ darüber, schließt Esc nur das.
  const esc = (e: KeyboardEvent) => {
    if (!wrap.isConnected) { window.removeEventListener("keydown", esc, true); return; }
    if (e.key !== "Escape" || document.querySelector(".loesch-fenster")) return;
    e.stopImmediatePropagation(); e.preventDefault();
    window.removeEventListener("keydown", esc, true);
    onClose();
  };
  window.addEventListener("keydown", esc, true);
  setTimeout(() => (tabs.querySelector("button") as HTMLButtonElement | null)?.focus(), 0);
  return wrap;
}

/** Kontext-Hinweise (17.2) erscheinen je Profil nur einmal – hier lassen sie sich wieder einschalten. */
function hintsRow(say: (t: string) => void): HTMLElement {
  const n = profile.value.hinweise.length;
  const b = button("big-btn st-act", icon("neustart") + "<span>Wieder zeigen</span>", () => {
    profile.resetHints();
    b.disabled = true;
    say("Ranka zeigt ihre Hinweise beim nächsten Auftreten wieder.");
  });
  b.disabled = n === 0;
  return h("div", { class: "st-row" }, h("div", { class: "st-label" }, h("b", { text: "Hinweise wieder zeigen" }), h("span", { text: n ? n === 1 ? "1 Hinweis schon gesehen." : `${n} Hinweise schon gesehen.` : "Noch keine Hinweise gesehen." })), b);
}

function tutorialRow(start: (() => void) | null): HTMLElement {
  const T = TEXTS.tutorial;
  const b = button("big-btn st-act", icon("spielen") + "<span>Starten</span>", () => start?.());
  b.disabled = !start;
  return h("div", { class: "st-row" }, h("div", { class: "st-label" }, h("b", { text: T.wiederholen }), h("span", { text: start ? T.wiederholenText : "Im Hauptmenü verfügbar." })), b);
}

/** Läuft das Spiel als installierte Web-App (ohne Browserleiste)? */
function alsApp(): boolean {
  return matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** Touch-Gerät: drei Schritte zur Installation als App. Mit Maus oder mit Vollbild-Unterstützung: der Vollbild-Schalter. */
function appRows(): HTMLElement[] {
  const touch = matchMedia("(pointer: coarse)").matches;
  const out = !touch || "requestFullscreen" in document.documentElement ? [fullscreenRow()] : [];
  if (!touch) return out;
  const schritte = alsApp() ? h("p", { class: "st-app-da", text: E.appLaeuft }) : h("ol", { class: "st-app" },
    ...([["teilenios", E.appSchritt1], ["zumhome", E.appSchritt2], ["spielen", E.appSchritt3]] as const).map(([ic, t]) => h("li", {}, h("span", { html: icon(ic) }), h("span", { text: t }))));
  out.push(h("div", { class: "st-row st-row-app" }, h("div", { class: "st-label" }, h("b", { text: E.app }), h("span", { text: E.appHinweis })), schritte));
  return out;
}

function fullscreenRow(): HTMLElement {
  const supported = !!document.documentElement.requestFullscreen;
  const on = !!document.fullscreenElement;
  const sw = h("button", { class: "st-switch" + (on ? " on" : ""), attrs: { type: "button", role: "switch", "aria-checked": String(on), "aria-labelledby": "st-vollbild" } }, h("i"));
  sw.disabled = !supported;
  sw.addEventListener("click", async () => {
    await toggleFullscreen();
    const now = !!document.fullscreenElement;
    sw.classList.toggle("on", now);
    sw.setAttribute("aria-checked", String(now));
  });
  return h("div", { class: "st-row" }, h("div", { class: "st-label" }, h("b", { text: TEXTS.ui.einstellungen.vollbild, attrs: { id: "st-vollbild" } }), h("span", { text: supported ? TEXTS.ui.einstellungen.vollbildTaste : TEXTS.ui.einstellungen.vollbildNein })), sw);
}

export async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: "hide" });
  } catch { /* abgelehnt (z. B. ohne Nutzergeste) */ }
}

function dataSection(say: (t: string) => void, rerender: () => void, inGame: boolean): HTMLElement {
  const box = h("div", { class: "st-data" });
  const exp = button("big-btn", icon("download") + `<span>${E.exportieren}</span>`, () => {
    const file = exportAll(store);
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
    const a = h("a", { attrs: { href: URL.createObjectURL(blob), download: `lianenwerk-daten-${file.datum.slice(0, 10)}.json` } });
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    say(Object.keys(file.daten).length ? "Export erstellt. Die Datei liegt in deinen Downloads." : "Es gibt noch nichts zu exportieren.");
  });
  const input = h("input", { attrs: { type: "file", accept: "application/json,.json", hidden: "" } }) as HTMLInputElement;
  input.addEventListener("change", async () => {
    const f = input.files?.[0];
    input.value = "";
    if (!f) return;
    if (f.size > 5_000_000) { say("Die Datei ist zu groß für einen Lianenwerk-Export."); return; }
    const r = importAll(store, await f.text(), knownVersion);
    if (!r.ok) { say(r.text); return; }
    settings.reload(deviceDefaults());
    profile.reload();
    freunde.neuLaden();
    rerender();
    say(`Import fertig: ${r.anzahl} ${r.anzahl === 1 ? "Eintrag" : "Einträge"} übernommen.`);
  });
  const imp = button("big-btn", icon("upload") + `<span>${E.importieren}</span>`, () => input.click());
  if (inGame) { imp.disabled = true; imp.title = "Importieren geht nur im Hauptmenü."; }

  // B15: genau eine rote Taste, der zweite Schritt liegt in einem eigenen Fenster
  const del = button("big-btn danger st-del", icon("muell") + `<span>${E.loeschen}</span>`, () => loeschDialog(del, () => {
    store.clearAll();
    settings.reload(deviceDefaults());
    profile.reload();
    freunde.neuLaden();
    // Wer neu anfängt, braucht kein „Neu in dieser Version“
    profile.markNeuigkeiten(TEXTS.ui.neuigkeiten.stand, true);
    rerender();
    say(E.loeschenFertig);
  }));

  box.append(
    h("div", { class: "st-row" }, h("div", { class: "st-label" }, h("b", { text: E.sichern }), h("span", { text: E.sichernHinweis })), h("div", { class: "st-tasten" }, exp, imp, input)),
    h("div", { class: "st-row" }, h("div", { class: "st-label" }, h("b", { text: E.loeschen }), h("span", { text: E.loeschenHinweis })), del),
  );
  if (!store.available) box.prepend(h("p", { class: "st-warn", text: "Dieser Browser erlaubt kein Speichern (privater Modus?). Änderungen gelten nur bis zum Schließen." }));
  return box;
}

/** Dauer, die „Gedrückt halten zum Löschen“ gehalten werden muss (ms). */
export const HALTEN_MS = 2000;

/** Eigenes Fenster mit „Gedrückt halten zum Löschen“ (2 s, Füllbalken) und „Abbrechen“ (Teil 4, 7.8). */
function loeschDialog(von: HTMLElement, los: () => void): void {
  const balken = h("i", { attrs: { "aria-hidden": "true" } });
  const halten = h("button", { class: "btn big-btn danger st-hold", attrs: { type: "button" } }, balken, h("span", { html: icon("muell") }), h("span", { text: E.loeschenHalten }));
  let t0 = 0, raf = 0;
  const stop = () => { cancelAnimationFrame(raf); t0 = 0; balken.style.transform = "scaleX(0)"; halten.classList.remove("haelt"); };
  const step = () => {
    if (!halten.isConnected) return;
    const k = (performance.now() - t0) / HALTEN_MS;
    balken.style.transform = `scaleX(${Math.min(1, k)})`;
    if (k < 1) { raf = requestAnimationFrame(step); return; }
    stop();
    f.schliessen();
    los();
  };
  const start = (e: Event) => { e.preventDefault(); if (t0) return; t0 = performance.now(); halten.classList.add("haelt"); raf = requestAnimationFrame(step); };
  halten.addEventListener("pointerdown", start);
  halten.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") start(e); });
  for (const ev of ["pointerup", "pointerleave", "pointercancel", "blur"]) halten.addEventListener(ev, stop);
  halten.addEventListener("keyup", stop);
  halten.addEventListener("contextmenu", (e) => e.preventDefault());
  // Der Fokus liegt auf „Abbrechen“: Eine gehaltene Eingabetaste löscht nichts aus Versehen
  const f = fenster({ titel: E.loeschenTitel, farbe: "grau", inhalt: [E.loeschenText, halten], tasten: [{ text: E.loeschenAbbrechen, icon: "zurueck" }], cls: "loesch-fenster", zu: () => {} });
  (von.closest(".settings-modal")?.parentElement ?? document.body).append(f.el);
}
