// Dev-Katalog (Teil 4, 5.4): zeigt jeden Baustein in jedem Zustand. Nur über ?ui-katalog erreichbar, nirgends verlinkt.
import type { Content } from "@sim/content";
import { drawTowerIcon } from "../render/towerArt";
import { button, h } from "../ui/dom";
import { icon, ICON_NAMES } from "../ui/icons";
import { Blase, badge, balken, blasenText, blattband, levelBluete, medaille, pfadAbzeichen, pfeilwaehler, pips } from "../ui/komponenten";
import { LayoutWaechter, teileAuf } from "../ui/layout";

function turmbild(c: Content, id: string): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  drawTowerIcon(cv.getContext("2d")!, c.tower.get(id)!, 128);
  return cv;
}

export function showUiKatalog(parent: HTMLElement, c: Content): void {
  const abschnitt = (titel: string, ...inhalt: HTMLElement[]) => h("section", { class: "kat-teil" }, h("h2", { text: titel }), h("div", { class: "kat-reihe" }, ...inhalt));
  const mit = (name: string, el: HTMLElement) => h("figure", { class: "kat-fig" }, el, h("figcaption", { text: name }));
  const taste = (cls: string, text: string, extra = "") => button(`big-btn ${cls} ${extra}`, text, () => {});
  const klasse = h("p", { class: "kat-klasse" });

  const tasten = (cls: string, name: string) => [
    mit(name + " normal", taste(cls, "Weiter")), mit("gedrückt", taste(cls, "Weiter", "kat-druck")), mit("Fokus", taste(cls, "Weiter", "kat-fokus")),
    mit("deaktiviert", (() => { const b = taste(cls, "Weiter"); b.disabled = true; return b; })()),
  ];
  const kachel = (cls: string, name: string, extra?: HTMLElement) => mit(name, h("button", { class: "bb-item " + cls, attrs: { type: "button" } },
    turmbild(c, "T01"), h("span", { class: "bb-price", html: icon("banane") + "<b>200</b>" }), extra ?? null));
  const kauf = (cls: string, name: string, text: string, preis: string, extra = "") => mit(name, h("div", { class: "tp-path kat-pfad" },
    h("button", { class: "btn tp-up " + cls, attrs: { type: "button" }, html: `<span class="tp-up-ic">${icon(cls.includes("locked") ? "schloss" : cls.includes("max") ? "haken" : "tempo")}</span><span class="tp-up-name">${text}</span>${preis ? `<span class="tp-up-price">${preis}</span>` : ""}${extra}` })));

  const blase = new Blase();
  const ausloeser = button("big-btn", icon("info") + "<span>Blase zeigen</span>", () => blase.zeige(ausloeser.getBoundingClientRect(), "rechts",
    blasenText("Weitere Würfe", "Wirft weiter und trifft öfter.", [{ label: "Reichweite", vorher: "4,2", nachher: "5,2" }, { label: "Schaden", vorher: "1", nachher: "2" }])));

  const seite = h("div", { class: "kat", attrs: { "data-scroll": "" } },
    h("h1", { text: "UI-Katalog" }), klasse,
    abschnitt("Blattband", ...(["gruen", "gold", "grau", "tuerkis"] as const).map((f) => mit(f, blattband({ gruen: "Wähle eine Karte", gold: "Geschafft!", grau: "Der Herzbaum ist gefallen", tuerkis: "Zusammen spielen" }[f], f)))),
    abschnitt("Tasten", ...tasten("primary", "primary"), ...tasten("", "secondary"), ...tasten("danger", "danger"), mit("groß", taste("primary gross", "Los geht’s"))),
    abschnitt("Runde Tasten", mit("48", button("round-btn k48", icon("info"), () => {})), mit("56", button("round-btn", icon("menue"), () => {})), mit("mit Abzeichen", (() => { const b = button("round-btn", icon("buch"), () => {}); b.append(badge()); return b; })())),
    abschnitt("Pillen", mit("Leben", h("div", { class: "pill pill-lives", html: `<span>${icon("herz")}</span><b class="num">200</b>` })), mit("Bananen", h("div", { class: "pill pill-kerne", html: `<span>${icon("banane")}</span><b class="num">1.250</b>` })), mit("Warnung", h("div", { class: "pill pill-kerne arm-dauer", html: `<span>${icon("banane")}</span><b class="num">12</b>` }))),
    abschnitt("Turm-Kachel", kachel("", "normal"), kachel("active", "gewählt"), kachel("poor", "zu teuer"), kachel("full", "gesperrt (Regel)"), kachel("", "neu", h("span", { class: "new-badge", text: "Neu" })),
      mit("gesperrt (Level)", h("div", { class: "bb-locked" }, turmbild(c, "T09"), h("span", { class: "bb-lock-ic", html: icon("schloss") }), h("b", { text: "Level 9" })))),
    h("section", { class: "kat-teil moos" }, h("h2", { text: "Upgrade-Taste" }), h("div", { class: "kat-reihe" },
      kauf("", "kaufbar", "Weitere Würfe", `${icon("banane")}<b>120</b>`), kauf("armed", "gewählt", "Weitere Würfe", `${icon("banane")}<b>120</b>`), kauf("poor", "zu teuer", "Weitere Würfe", `${icon("banane")}<b>1.900</b>`),
      kauf("locked", "gesperrt", "Nur ein Pfad über Stufe 2", ""), kauf("max", "maximal", "Max", ""), kauf("fuenf", "Stufe 5", "Großer Wirbel", `${icon("banane")}<b>9.800</b>`), kauf("", "mit Fähigkeit", "Sperrfeuer", `${icon("banane")}<b>2.400</b>`, `<span class="tp-funke">${icon("funke")}</span>`))),
    h("section", { class: "kat-teil moos" }, h("h2", { text: "Pfade und Pips" }), h("div", { class: "kat-reihe" },
      ...(["A", "B", "C"] as const).flatMap((p, i) => [mit("Pfad " + p, pfadAbzeichen(p)), mit(`Stufe ${i * 2 + 1}`, pips(p, i * 2 + 1))]))),
    abschnitt("Zielmodus", mit("Pfeilwähler", pfeilwaehler(icon("erster") + "<b>Erster</b>", () => {}, "Zielmodus"))),
    abschnitt("Balken", mit("XP", balken(0.27, "120 / 446 XP")), mit("Gold", balken(0.8, "Runde 32", "gold")), mit("schmal", balken(0.5, "", "schmal"))),
    abschnitt("Level-Blüte und Medaillen", mit("Level 3", levelBluete(3)), mit("groß", levelBluete(12, "gross")), ...(["bronze", "silber", "gold", "leer"] as const).map((m) => mit(m, medaille(m)))),
    abschnitt("Meldung und Blase", mit("Meldung", h("div", { class: "toast", html: icon("banane") + "<span>Zu wenig Bananen</span>" })), mit("Info", h("div", { class: "toast info", html: icon("schichten") + "<span>Neuer Ballon</span>" })), ausloeser),
    abschnitt("Reiter", ...["alle", "ton"].map((n, i) => h("button", { class: "st-tab" + (i ? "" : " on"), html: icon(n) + `<span>${i ? "Ton" : "Gewählt"}</span>`, attrs: { type: "button" } }))),
    abschnitt("Icons", ...ICON_NAMES.map((n) => mit(n, h("span", { class: "kat-icon", html: icon(n) })))),
  );
  parent.append(seite);
  const zeige = () => {
    const a = teileAuf(innerWidth, innerHeight, waechter.hover);
    klasse.textContent = `Bildschirmklasse ${a.klasse} · Fenster ${innerWidth} × ${innerHeight} · Feld ${Math.round(a.feld.width)} × ${Math.round(a.feld.height)} · ${a.dock ? "Dock" : "Leiste"} ${a.leiste} px`;
  };
  const waechter = new LayoutWaechter(document.documentElement, zeige);
  zeige();
}
