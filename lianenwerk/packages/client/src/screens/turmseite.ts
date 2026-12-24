// Turmseite im Werkbuch (Teil 4, 7.7): Kopf mit Pfeilen, links Bild, Werte und Fähigkeit, rechts der Upgrade-Baum
// aus drei Reihen mit je fünf Symbolen, unten der Regelkasten 5/2/0.
import type { Content } from "@sim/content";
import { towerPrice, upgradePrice } from "@sim/balance";
import { ertragProRunde, farmWerte } from "@sim/plantage";
import { TEXTS, fill } from "@sim/texts";
import { computeStats, statDiff, upgradeBaseText, type Levels } from "@sim/towerStats";
import { PATHS, type ModeDef, type PathId, type TowerDef } from "@sim/types";
import { button, fmtInt, h } from "../ui/dom";
import { farmRows, rundErtrag } from "../ui/farmInfo";
import { gruppenKlasse } from "../ui/gruppen";
import { icon } from "../ui/icons";
import { type Blase, blasenText, gedrueckthalten, pfadAbzeichen, pips } from "../ui/komponenten";
import { DMG_NAME } from "../ui/names";
import { towerIconUrl } from "../ui/sprites";
import { PATH_VAR } from "../tokens";

const W = TEXTS.ui.werkbuch;
const GROESSE = { klein: W.klein, mittel: W.mittel, gross: W.gross } as const;
const num = (n: number): string => (Math.round(n * 100) / 100).toLocaleString("de-DE");

export interface TurmseiteWerte { c: Content; def: TowerDef; mittel: ModeDef; vorschau: Levels; level: number; neu: boolean }
export interface TurmseiteAktionen {
  /** Vorschau setzen (Bild und Werte zeigen dieses Upgrade) oder mit Stufe 0 wieder aufheben. */
  vorschau(p: PathId, stufe: number): void;
  blase: Blase;
}

/** Kopf mit ◀ Name ▶; auch für gesperrte Türme, damit man weiterblättern kann. */
export function turmKopf(name: string, vor: (d: 1 | -1) => void, chips: HTMLElement[]): HTMLElement {
  return h("header", { class: "wt-kopf" },
    button("pw-pfeil", icon("pfeillinks"), () => vor(-1), W.vorigerTurm),
    h("div", { class: "wt-titel" }, h("h3", { text: name }), h("div", { class: "wt-chips" }, ...chips)),
    button("pw-pfeil", icon("pfeilrechts"), () => vor(1), W.naechsterTurm));
}

export function chip(text: string, cls = ""): HTMLElement { return h("span", { class: "wt-chip " + cls, text }); }

/** Grundwerte (oder Werte der Vorschau) als Chips: Symbol, Bezeichnung, Wert. */
export function turmWerte(c: Content, def: TowerDef, mittel: ModeDef, stufen: Levels): [string, string, string][] {
  const s = computeStats(def, stufen);
  const hilft = s.typ === "aura" || s.typ === "keiner";
  const farm = s.spezial.has("plantage");
  const rows: [string, string, string][] = [["banane", W.preisMittel, fmtInt(towerPrice(def, mittel))]];
  if (s.schaden > 0) rows.push([s.art, DMG_NAME[s.art] || s.art, num(s.schaden) + (s.rate > 0 ? ` × ${num(s.rate)}/s` : "")]);
  if (farm) rows.push(...farmRows(farmWerte(s), s.reichweite), ["banane", TEXTS.ui.plantage.wbErtrag, String(rundErtrag(ertragProRunde(farmWerte(s), mittel, c.bananen.rundenSekunden)))]);
  else rows.push(["reichweite", hilft ? W.aura : W.reichweite, num(hilft && s.auraRadius ? s.auraRadius : s.reichweite)]);
  if (s.durchschlag > 1) rows.push(["stich", W.durchschlag, num(s.durchschlag)]);
  if (s.projektile > 1) rows.push(["verstreut", W.geschosse, num(s.projektile)]);
  if (s.flaeche > 0) rows.push(["explosion", W.flaeche, num(s.flaeche)]);
  if (s.sprunge > 0) rows.push(["energie", W.spruenge, num(s.sprunge)]);
  if (s.drohnen > 0) rows.push(["flieger", W.drohnen, num(s.drohnen)]);
  if (!hilft) rows.push(["flieger", W.flieger, s.trifftLuft ? W.trifft : W.trifftNicht], ["getarnt", W.getarnte, s.erkennung ? W.sieht : W.siehtNicht]);
  rows.push([def.platzierung === "land" ? "land" : "wasser", W.platz, `${def.platzierung === "wasser" ? W.wasser : def.platzierung === "beides" ? W.beides : W.land} · ${GROESSE[def.fussabdruck]}`]);
  return rows;
}

function baum(o: TurmseiteWerte, a: TurmseiteAktionen): HTMLElement {
  const { c, def, mittel, vorschau } = o;
  const el = h("div", { class: "wb-paths wt-baum" });
  for (const p of PATHS) {
    const reihe = h("div", { class: "wt-stufen" });
    def.pfade[p].forEach((u, i) => {
      const stufe = i + 1, an = vorschau[p] === stufe, funke = def.faehigkeiten.find((f) => f.ab === stufe && (!f.pfad || f.pfad === p));
      const preis = fmtInt(upgradePrice(c, def, p, stufe, mittel));
      const taste = h("button", {
        class: `wb-up wt-up${an ? " on" : ""}${stufe === 5 ? " fuenf" : ""}`,
        attrs: { type: "button", "aria-pressed": String(an), "data-stufe": String(stufe), "aria-label": fill(TEXTS.ui.waehrung.upgradeAria, { pfad: def.pfadNamen[p], stufe, name: u.name, text: u.text, n: preis }) },
      },
        h("span", { class: "wt-feld" }, h("span", { html: icon(u.icon) }), h("i", { class: "wt-nr", text: String(stufe), attrs: { "aria-hidden": "true" } }),
          funke ? h("span", { class: "wt-funke", html: icon("funke"), title: fill(W.traegtFaehigkeit, { name: funke.name }) }) : null),
        h("span", { class: "wt-name", text: u.name, attrs: { lang: "de" } }));
      const zeige = (anker: HTMLElement) => {
        const vor: Levels = { A: 0, B: 0, C: 0, [p]: i }, nach: Levels = { A: 0, B: 0, C: 0, [p]: stufe };
        const diff = statDiff(def, vor, nach);
        const inhalt = blasenText(u.name, diff.length ? upgradeBaseText(u.text) : u.text, diff, icon(u.icon));
        inhalt.unshift(h("small", { class: "bs-stufe", text: fill(TEXTS.ui.panel.stufe, { pfad: p, n: stufe }) }));
        if (funke) inhalt.push(h("p", { class: "bs-funke", html: icon("funke") }, h("span", { text: fill(W.traegtFaehigkeit, { name: funke.name }) })));
        inhalt.push(h("p", { class: "bs-preis", html: icon("banane") }, h("b", { text: preis }), h("span", { text: W.imModusMittel })));
        a.blase.zeige(anker.querySelector(".wt-feld")!.getBoundingClientRect(), window.innerHeight > 520 ? "oben" : "links", inhalt);
      };
      taste.addEventListener("click", () => {
        a.vorschau(p, an ? 0 : stufe);
        if (an) { a.blase.zu(); return; }
        const neu = document.querySelector<HTMLElement>(`.wt-baum .wb-path-${p} [data-stufe="${stufe}"]`);
        if (neu) { neu.focus({ preventScroll: true }); zeige(neu); }
      });
      gedrueckthalten(taste, () => zeige(taste), () => a.blase.zu());
      taste.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") zeige(taste); });
      taste.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") a.blase.zu(); });
      taste.addEventListener("blur", () => a.blase.zu());
      if (i > 0) reihe.append(h("span", { class: "wt-pfeil", html: icon("pfeilrechts"), attrs: { "aria-hidden": "true" } }));
      reihe.append(taste);
    });
    el.append(h("section", { class: "wb-path wb-path-" + p, style: { "--pc": PATH_VAR[p] } as Record<string, string> },
      h("h4", {}, pfadAbzeichen(p), h("span", { text: def.pfadNamen[p] })), reihe));
  }
  return el;
}

/** Kleines Diagramm zur 5/2/0-Regel. */
function regelKasten(): HTMLElement {
  const zeile = (p: PathId, n: number) => h("div", { class: "wt-regel-zeile" }, pfadAbzeichen(p), n ? pips(p, n, "keine") : h("span", { class: "wt-zu", html: icon("schloss") + `<span>${W.regelZu}</span>` }));
  return h("section", { class: "wt-regel" },
    h("div", { class: "wt-regel-bild", attrs: { "aria-hidden": "true" } }, zeile("A", 5), zeile("B", 2), zeile("C", 0)),
    h("div", {}, h("h4", { text: W.regelTitel }), h("p", { text: W.regelText })));
}

/** Alles unter dem Kopf: Beschreibungsband, linke Spalte, Baum, Regelkasten. */
export function turmSeite(o: TurmseiteWerte, a: TurmseiteAktionen): HTMLElement[] {
  const { c, def, mittel, vorschau } = o;
  const p = PATHS.find((x) => vorschau[x] > 0);
  const mitPfad = def.faehigkeiten.some((f) => f.pfad);
  const werte = turmWerte(c, def, mittel, vorschau);
  return [
    h("p", { class: "wt-band" }, h("span", { text: def.beschreibung }), h("small", { text: def.rolle })),
    h("div", { class: "wt-spalten" },
      h("section", { class: "wt-links" },
        h("div", { class: "wt-bild " + gruppenKlasse(def) }, h("img", { class: "wb-pic", attrs: { src: towerIconUrl(def, vorschau), alt: def.name, draggable: "false" } })),
        h("h4", { class: "wb-sub wt-werte-kopf", text: p ? fill(W.werteMit, { name: def.pfade[p][vorschau[p] - 1].name }) : W.werteGrund }),
        h("div", { class: "wt-werte" }, ...werte.map(([ic, l, v]) => h("span", { class: "wt-wert" + (v.length > 11 ? " breit" : "") }, h("span", { html: icon(ic) }), h("small", { text: l }), h("b", { text: v })))),
        ...def.faehigkeiten.map((ab) => h("section", { class: "wt-faehigkeit" },
          h("h4", { html: icon("funke") }, h("span", { text: ab.name })),
          h("p", { text: ab.text }),
          h("div", { class: "wt-chips" }, ab.dauer > 0 ? chip(fill(W.wirkt, { s: num(ab.dauer) })) : null, chip(fill(W.abklingzeit, { s: num(ab.abklingzeit) }))),
          h("small", { text: mitPfad ? fill(W.faehigkeitPfad, { pfad: def.pfadNamen[ab.pfad!], n: ab.ab }) : W.faehigkeitAb })))),
      h("section", { class: "wt-rechts" },
        h("h4", { class: "wb-sub", text: W.upgrades }), baum(o, a),
        h("p", { class: "wb-hint", text: W.upgradesHinweis }), regelKasten())),
  ];
}
