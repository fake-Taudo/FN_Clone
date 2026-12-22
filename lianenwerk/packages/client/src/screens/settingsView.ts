// Einstellungen (13.5): Ton, Grafik, Steuerung, Barrierefreiheit, Spiel, Daten. Jede Änderung gilt sofort und wird gespeichert.
// Im Reiter „Spiel“ außerdem: Ranka-Tipps, Kontext-Hinweise wieder zeigen und Tutorial wiederholen (17.1/17.2).
import { button, h } from "../ui/dom";
import { icon } from "../ui/icons";
import { deviceDefaults, profile, settings, store } from "../store/app";
import { exportAll, importAll } from "../store/storage";
import type { Settings } from "../store/settings";
import { knownVersion } from "../store/known";
import { audio } from "../audio";
import { TEXTS } from "@sim/texts";

type Opt = [value: string | number, label: string];

interface Row { path: string; label: string; hint?: string; opts?: Opt[]; regler?: boolean; probe?: string }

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
    { path: "grafik.wackeln", label: "Bildschirmwackeln" },
    { path: "grafik.bewegungReduzieren", label: "Bewegungen reduzieren", hint: "Weniger Wackeln, Partikel und Banner-Bewegung." },
    { path: "grafik.schadenszahlen", label: "Schadenszahlen anzeigen" },
  ] },
  { id: "steuerung", title: "Steuerung", icon: "manuell", rows: [
    { path: "steuerung.platzieren", label: "Türme platzieren", hint: "Ziehen: aus der Leiste aufs Feld ziehen oder antippen. Tippen: erst Turm, dann Platz antippen.", opts: [["ziehen", "Ziehen"], ["tippen", "Tippen"]] },
    { path: "steuerung.upgradeBestaetigung", label: "Upgrade-Bestätigung", hint: "Bestätigen heißt: ein zweites Mal drücken (oder doppelt klicken).", opts: [["aus", "Aus"], ["ab4", "Ab Stufe 4"], ["immer", "Immer"]] },
    { path: "steuerung.haptik", label: "Vibration", hint: "Kurz beim Bauen, Upgraden und bei Treffern am Herzbaum." },
    { path: "steuerung.sammelHilfe", label: TEXTS.ui.einstellungen.sammelHilfe, hint: TEXTS.ui.einstellungen.sammelHilfeHinweis },
    { path: "steuerung.kuerzelZeigen", label: "Tastenkürzel anzeigen" },
  ] },
  { id: "zugang", title: "Barrierefreiheit", icon: "info", rows: [
    { path: "zugang.farbenblind", label: "Farbenblind-Modus", hint: "Zeichen an Reichweitenkreisen und Pfaden A, B, C." },
    { path: "zugang.kontrast", label: "Hoher Kontrast", hint: "Kräftige Reichweitenkreise, deutliche Ränder." },
    { path: "zugang.schichtenPunkte", label: TEXTS.ui.einstellungen.schichtenPunkte, hint: TEXTS.ui.einstellungen.schichtenPunkteHinweis },
    { path: "zugang.schrift", label: "Schriftgröße", opts: [["klein", "Klein"], ["normal", "Normal"], ["gross", "Groß"]] },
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

/** Baut den Einstellungs-Dialog. `onClose` schließt ihn. `inGame`: Import ist in der Partie gesperrt. `tab`: Start-Reiter.
 *  `tutorial`: startet das Tutorial neu (nur außerhalb einer Partie). */
export function settingsView(onClose: () => void, opts: { inGame?: boolean; tab?: string; tutorial?: () => void } = {}): HTMLElement {
  const status = h("p", { class: "st-status", attrs: { role: "status", "aria-live": "polite" } });
  const say = (t: string) => { status.textContent = t; };
  const tabs = h("div", { class: "st-tabs", attrs: { role: "tablist" } });
  const body = h("div", { class: "st-body" });
  const all = [...SECTIONS.map((x) => ({ id: x.id, title: x.title, icon: x.icon })), { id: "daten", title: "Daten", icon: "download" }];
  let current = opts.tab && all.some((x) => x.id === opts.tab) ? opts.tab : all[0].id;

  const renderBody = () => {
    body.innerHTML = "";
    const s = settings.value;
    const sec = SECTIONS.find((x) => x.id === current);
    if (sec) {
      for (const r of sec.rows) body.append(rowEl(r, s));
      if (sec.id === "grafik") body.append(...appRows());
      if (sec.id === "spiel") body.append(hintsRow(say), tutorialRow(opts.tutorial ? () => { onClose(); opts.tutorial!(); } : null));
    } else body.append(dataSection(say, renderBody, !!opts.inGame));
  };
  const rowEl = (r: Row, s: Settings): HTMLElement => {
    const v = get(s, r.path);
    const id = "st-" + r.path.replace(".", "-");
    const head = h("div", { class: "st-label" }, h("b", { text: r.label, attrs: { id } }), r.hint ? h("span", { text: r.hint }) : null);
    if (r.regler) {
      const val = Number(v);
      const out = h("output", { class: "st-val", text: `${val} %` });
      const inp = h("input", { class: "st-range", attrs: { type: "range", min: "0", max: "100", step: "5", value: String(val), "aria-labelledby": id, "aria-valuetext": `${val} Prozent` } });
      inp.style.setProperty("--k", String(val / 100));
      inp.addEventListener("input", () => {
        const n = Number(inp.value);
        out.textContent = `${n} %`;
        inp.setAttribute("aria-valuetext", `${n} Prozent`);
        inp.style.setProperty("--k", String(n / 100));
        settings.set(r.path, n);
      });
      // Probeklang beim Loslassen, damit man die neue Lautstärke hört
      inp.addEventListener("change", () => { if (r.probe) audio.play(r.probe); });
      return h("div", { class: "st-row st-row-range" }, head, h("div", { class: "st-range-wrap" }, inp, out));
    }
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
    const on = v === true;
    const sw = h("button", { class: "st-switch" + (on ? " on" : ""), attrs: { type: "button", role: "switch", "aria-checked": String(on), "aria-labelledby": id } }, h("i"));
    sw.addEventListener("click", () => { settings.set(r.path, !on); renderBody(); });
    return h("div", { class: "st-row" }, head, sw);
  };
  const renderTabs = () => {
    tabs.innerHTML = "";
    for (const t of all) {
      const b = h("button", { class: "st-tab" + (t.id === current ? " on" : ""), html: icon(t.icon) + `<span>${t.title}</span>`, attrs: { type: "button", role: "tab", "aria-selected": String(t.id === current) } });
      b.addEventListener("click", () => { current = t.id; say(""); renderTabs(); renderBody(); });
      tabs.append(b);
    }
  };
  renderTabs();
  renderBody();
  const close = button("round-btn st-close", icon("schliessen"), onClose, "Schließen");
  const card = h("div", { class: "card settings-card pop", attrs: { role: "dialog", "aria-modal": "true", "aria-label": "Einstellungen" } },
    h("div", { class: "st-head" }, h("h2", { text: "Einstellungen" }), close),
    tabs, body, status,
  );
  if (settings.hinweis) say(settings.hinweis);
  const wrap = h("div", { class: "modal settings-modal" }, card);
  wrap.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (e.target === wrap) onClose(); });
  wrap.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); onClose(); } });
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
  const E = TEXTS.ui.einstellungen, touch = matchMedia("(pointer: coarse)").matches;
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
  const exp = button("big-btn", icon("download") + "<span>Exportieren</span>", () => {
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
    rerender();
    say(`Import fertig: ${r.anzahl} ${r.anzahl === 1 ? "Eintrag" : "Einträge"} übernommen.`);
  });
  const imp = button("big-btn", icon("upload") + "<span>Importieren</span>", () => input.click());
  if (inGame) { imp.disabled = true; imp.title = "Importieren geht nur im Hauptmenü."; }

  // Zweistufig (13.5): erst tippen, dann „Wirklich löschen“ gedrückt halten
  const del = button("big-btn danger", icon("verkaufen") + "<span>Alles löschen</span>", () => { del.hidden = true; hold.hidden = false; hold.focus(); say("Halte „Wirklich löschen“ gedrückt, bis der Balken voll ist."); });
  const fill = h("i");
  const hold = h("button", { class: "btn big-btn danger st-hold", attrs: { type: "button", hidden: "" } }, fill, h("span", { text: "Wirklich löschen" }));
  let t0 = 0, raf = 0;
  const HOLD = 1.6;
  const stop = () => { cancelAnimationFrame(raf); t0 = 0; fill.style.width = "0"; };
  const step = () => {
    const k = (performance.now() - t0) / 1000 / HOLD;
    fill.style.width = Math.min(100, k * 100) + "%";
    if (k < 1) { raf = requestAnimationFrame(step); return; }
    stop();
    store.clearAll();
    settings.reload(deviceDefaults());
    profile.reload();
    hold.hidden = true; del.hidden = false;
    rerender();
    say("Alle Lianenwerk-Daten auf diesem Gerät sind gelöscht.");
  };
  const start = (e: Event) => { e.preventDefault(); if (t0) return; t0 = performance.now(); raf = requestAnimationFrame(step); };
  hold.addEventListener("pointerdown", start);
  hold.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") start(e); });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) hold.addEventListener(ev, stop);
  hold.addEventListener("keyup", stop);
  hold.addEventListener("contextmenu", (e) => e.preventDefault());

  box.append(
    h("p", { class: "st-note", text: "Lianenwerk speichert nur auf diesem Gerät. Mit dem Export kannst du deine Daten sichern oder auf ein anderes Gerät mitnehmen." }),
    h("div", { class: "card-btns" }, exp, imp, input),
    h("p", { class: "st-note", text: "Löschen entfernt Einstellungen und Fortschritt auf diesem Gerät. Das lässt sich nicht rückgängig machen." }),
    h("div", { class: "card-btns" }, del, hold),
  );
  if (!store.available) box.prepend(h("p", { class: "st-warn", text: "Dieser Browser erlaubt kein Speichern (privater Modus?). Änderungen gelten nur bis zum Schließen." }));
  return box;
}
