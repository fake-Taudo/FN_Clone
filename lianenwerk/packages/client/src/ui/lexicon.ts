// Werkbuch-Wissen (11.4): Texte zu Statuseffekten, Schadensarten und Gegner-Fähigkeiten, Tipps je Turm.
// Alles wird aus den Spieldaten abgeleitet, damit das Werkbuch nie etwas anderes sagt als die Simulation tut.
import type { Content, UnitDef } from "@sim/content";
import { computeStats } from "@sim/towerStats";
import type { DamageType, PathId, StatusId, TowerDef } from "@sim/types";
import { DMG_NAME } from "./names";

export const STATUS_INFO: Record<StatusId, { name: string; text: string }> = {
  langsam: { name: "Verlangsamt", text: "Das Tempo sinkt. Es gilt der stärkste Wert, höchstens −80 %. Bosse spüren nur die halbe Wirkung." },
  frost: { name: "Eingefroren", text: "Bewegungslos, nimmt aber Schaden. Wucht und Explosion zerbrechen das Eis (+1 Schaden). Danach 2 s nicht wieder einfrierbar." },
  brand: { name: "Brennend", text: "1 Hitzeschaden alle 0,5 s, höchstens 3 s je Treffer." },
  saeure: { name: "Verätzt", text: "Je Stapel +10 % Schaden, bis zu 3 Stapel. Bei 3 Stapeln kommt Rostfraß: Immunitäten gegen Stich, Wucht, Explosion und Energie fallen 4 s weg." },
  wurzel: { name: "Verwurzelt", text: "Lianen halten den Rostling fest. Danach 2 s nicht wieder verwurzelbar." },
  hack: { name: "Gehackt", text: "Tarnung und alle Immunitäten sind aufgehoben, solange der Hack wirkt." },
  mark: { name: "Markiert", text: "Jeder Treffer macht +1 Schaden." },
  klebrig: { name: "Klebrig", text: "Harz bremst, und Wucht- und Stich-Treffer machen +1 Schaden." },
  schwach: { name: "Geschwächt", text: "Nimmt 15 % mehr Schaden, höchstens +1 je Treffer." },
  halt: { name: "Angehalten", text: "Bleibt kurz stehen, als hätte jemand die Bremse gezogen." },
  rueckstoss: { name: "Rückstoß", text: "Wird ein Stück nach hinten gestoßen." },
  zurueck: { name: "Zurückgezogen", text: "Wird entlang des Wegs ein Stück zurückgesetzt." },
  rueckwaerts: { name: "Verwirrt", text: "Rollt kurz den Weg zurück." },
  enthuellen: { name: "Enthüllt", text: "Die Tarnung ist für kurze Zeit weg." },
  aurasperre: { name: "Aura gestört", text: "Die Aura des Rostlings wirkt kurz nicht." },
  sprungsperre: { name: "Sprung gesperrt", text: "Kann eine Weile nicht springen." },
  spore: { name: "In Sporen", text: "Wer lange in der Sporenwolke steckt, verliert Immunitäten und wird angefressen." },
};

export const DMG_INFO: Record<DamageType, string> = {
  stich: "Spitze Geschosse: Kiesel, Dornen, Bolzen, Sägeblätter, Harpunen.",
  wucht: "Schläge und Wellen: Ketten, Trommeln, Brecher. Zerbricht Eis.",
  energie: "Funken, Laser, Blitze und Drohnenstrahlen.",
  hitze: "Flammen und Feuerwerk. Setzt Rostlinge in Brand.",
  frost: "Kälte bremst und friert ein. Frost-Immune bleiben unbeeindruckt.",
  saeure: "Ätzt Hüllen an und stapelt sich bis zum Rostfraß.",
  explosion: "Raketen, Minen, Mörser, Torpedos. Trifft eine ganze Fläche und zerbricht Eis.",
  natur: "Lianen, Sporen und die Kraft des Herzbaums.",
};

export const DMG_TYPES: DamageType[] = ["stich", "wucht", "energie", "hitze", "frost", "saeure", "explosion", "natur"];

const num = (n: number): string => String(Math.round(n * 100) / 100).replace(".", ",");
const pct = (n: number): string => Math.round(n * 100) + " %";
const arts = (xs: unknown): string => joinDe((Array.isArray(xs) ? xs : []).map((a) => DMG_NAME[String(a)] || String(a)));

export function joinDe(xs: string[], last = "und"): string {
  return xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + ` ${last} ` + xs[xs.length - 1];
}

/** Beschreibung einer Fähigkeit oder eines Phaseneffekts (Rostlinge, Wächter, Bosse). */
export function abilityText(c: Content, x: { typ: string; [k: string]: unknown }): string {
  const name = (id: unknown) => c.units.get(String(id))?.name || String(id);
  const v = (k: string) => Number(x[k]);
  switch (x.typ) {
    case "abwurf": return `Wirft alle ${num(v("intervall"))} s ${v("anzahl")} × ${name(x.id)} ab.`;
    case "hitzeAura": return `Hitze-Aura (${num(v("radius"))} Zellen): Türme in der Nähe feuern nur mit ${pct(v("feuerrate"))} Rate.`;
    case "tempo": return `Wird ${num(v("faktor"))}-mal so schnell.`;
    case "netz": return `Fängt alle ${num(v("intervall"))} s die ${v("anzahl")} am weitesten ausgebauten Türme im Umkreis von ${num(v("radius"))} Zellen für ${num(v("dauer"))} s im Netz.`;
    case "kokon": return `Spinnt sich alle ${num(v("intervall"))} s für ${num(v("dauer"))} s in einen Kokon. Dann wirken nur ${arts(x.ausser)}.`;
    case "tarnAura": return `Tarnt Rostlinge im Umkreis von ${num(v("radius"))} Zellen.`;
    case "schwaeche": return `${DMG_NAME[String(x.art)] || x.art}-Schaden wirkt ${num(v("faktor"))}-fach.`;
    case "schmelzspur": return `Zieht eine Glutspur und schmilzt Pfützen, Harz und Minen auf seinem Weg weg.`;
    case "zuendung": return `Betäubt alle ${num(v("intervall"))} s den nächsten Turm im Umkreis von ${num(v("radius"))} Zellen für ${num(v("dauer"))} s.`;
    case "kernschmelze": return `Kernschmelze beim Zerplatzen: Türme im Umkreis von ${num(v("radius"))} Zellen sind ${num(v("dauer"))} s betäubt.`;
    case "rotation": return `Wechselt alle ${num(v("intervall"))} s seine Immunität (${arts(x.arten)}).`;
    case "ruf": return `Ruft alle ${num(v("intervall"))} s ${v("anzahl")} Helfer: ${joinDe((Array.isArray(x.ids) ? x.ids : []).map(name), "oder")}.`;
    case "sperre": return `Sperrt alle ${num(v("intervall"))} s ${v("anzahl")} zufällige Türme für ${num(v("dauer"))} s.`;
    case "schildring": return `Schildring: schluckt ${x.intervall ? `alle ${num(v("intervall"))} s` : `alle ${num(v("fenster"))} s`} ${v("treffer") > 1 ? `die nächsten ${v("treffer")} Treffer` : "den ersten Treffer"}.`;
    case "getarnt": return "Getarnt: nur Türme mit Erkennung können ihn anvisieren.";
    case "sprung": return `Springt alle ${num(v("intervall"))} s ${num(v("weite"))} Zellen weit, über Minen und Pfützen hinweg.`;
    case "reparaturAura": return `Repariert Rostlinge im Umkreis von ${num(v("radius"))} Zellen (${num(v("proSekunde"))} ${v("proSekunde") === 1 ? "Hülle" : "Hüllen"} pro Sekunde).`;
    case "schildAura": return `Hält eine Schildblase (${num(v("radius"))} Zellen), die alle ${num(v("erneuerung"))} s einen Treffer abfängt.`;
    case "wechselImmunitaet": return `Wechselt alle ${num(v("intervall"))} s eine Immunität (${arts(x.arten)}).`;
    case "reparatur": return `Flickt alle ${num(v("intervall"))} s Rostlinge im Umkreis von ${num(v("radius"))} Zellen um ${v("menge")} ${v("menge") === 1 ? "Hülle" : "Hüllen"}.`;
    case "schild": return `Schildblase (${num(v("radius"))} Zellen): Der erste Treffer prallt ab, alle ${num(v("erneuerung"))} s neu.`;
    case "tarnung": return `Tarnt Nachbarn im Umkreis von ${num(v("radius"))} Zellen (wirkt ${num(v("nachwirkung"))} s nach).`;
    case "magnet": return `Magnet (${num(v("radius"))} Zellen): lenkt ${pct(v("anteil"))} der Geschosse auf sich.`;
    case "faecher": return "Seine Kinder schwärmen im Fächer aus.";
    case "kinderElite": return "Seine Kinder sind Elite-Rostlinge.";
    default: return "";
  }
}

/** Alle Fähigkeiten eines Rostlings, Wächters oder Bosses (ohne Phasen) als Text. */
export function unitAbilities(c: Content, u: UnitDef): string[] {
  const out: string[] = [];
  if (u.aura) out.push(abilityText(c, u.aura as unknown as { typ: string }));
  for (const a of u.abilities) out.push(abilityText(c, a));
  return out.filter(Boolean);
}

/** Welche Türme einen Status auslösen (Grundangriff, Fähigkeit oder Upgrade), sortiert nach Freischalt-Level. */
export function statusSources(c: Content, levelOf: (towerId: string) => number): Map<StatusId, { tower: string; where: string; level: number }[]> {
  const out = new Map<StatusId, { tower: string; where: string; level: number }[]>();
  const add = (st: string, tower: string, where: string) => {
    const k = st as StatusId;
    if (!out.has(k)) out.set(k, []);
    const list = out.get(k)!;
    if (!list.some((x) => x.tower === tower)) list.push({ tower, where, level: levelOf(tower) });
  };
  for (const d of c.towers) {
    for (const k of Object.keys(d.angriff.status || {})) add(k, d.id, "Grundangriff");
    for (const k of Object.keys(d.angriff.zoneStatus || {})) add(k, d.id, "Grundangriff");
    for (const k of Object.keys((d.aktiv.wirkung as { status?: object }).status || {})) add(k, d.id, d.aktiv.name);
    for (const p of ["A", "B", "C"] as PathId[]) d.pfade[p].forEach((u, i) => { for (const e of u.effekte) if (e.modus === "status" && e.status) add(e.status, d.id, `${d.pfadNamen[p]} ${i + 1}`); });
  }
  for (const list of out.values()) list.sort((a, b) => a.level - b.level || a.tower.localeCompare(b.tower));
  return out;
}

/** Erstes Upgrade (Pfad, Stufe), ab dem eine Eigenschaft gilt; null = nie, "basis" = von Anfang an. */
function firstWith(def: TowerDef, test: (s: ReturnType<typeof computeStats>) => boolean): "basis" | { path: PathId; stufe: number } | null {
  if (test(computeStats(def, { A: 0, B: 0, C: 0 }))) return "basis";
  for (let stufe = 1; stufe <= 5; stufe++) {
    for (const path of ["A", "B", "C"] as PathId[]) {
      const lv = { A: 0, B: 0, C: 0, [path]: stufe };
      if (test(computeStats(def, lv))) return { path, stufe };
    }
  }
  return null;
}

/** Tipps je Turm: Flieger, Tarnung, wer gegen die Schadensart immun ist. Aus den Daten berechnet. */
export function towerTips(c: Content, def: TowerDef): string[] {
  const tips: string[] = [];
  const isAura = def.angriff.typ === "aura" || def.angriff.typ === "keiner";
  if (!isAura) {
    const air = firstWith(def, (s) => s.trifftLuft);
    if (air === "basis") tips.push("Trifft Flieger von Anfang an.");
    else if (air) tips.push(`Trifft Flieger ab „${def.pfade[air.path][air.stufe - 1].name}“ (${def.pfadNamen[air.path]} ${air.stufe}).`);
    else tips.push("Trifft keine Flieger: Stell ihm einen Turm mit Luftangriff zur Seite.");
    const det = firstWith(def, (s) => s.erkennung);
    if (det === "basis") tips.push("Sieht Getarnte von Anfang an.");
    else if (det) tips.push(`Sieht Getarnte ab „${def.pfade[det.path][det.stufe - 1].name}“ (${def.pfadNamen[det.path]} ${det.stufe}).`);
    else if (def.angriff.typ === "puls" || def.angriff.typ === "minen") tips.push("Flächen ohne Zielwahl treffen auch Getarnte.");
    else tips.push("Sieht keine Getarnten: Ein Radar-Schimpanse in der Nähe hilft.");
    const art = def.angriff.art;
    const immune = c.enemies.filter((e) => e.immun.includes(art)).map((e) => e.name);
    if (immune.length) tips.push(`${DMG_NAME[art]} prallt ab an: ${joinDe(immune)}.`);
    else tips.push(`Gegen ${DMG_NAME[art]} ist kein gewöhnlicher Rostling immun.`);
  } else {
    tips.push("Unterstützt Türme in seinem Kreis. Stell ihn mitten in deine Verteidigung.");
  }
  return tips;
}

/** Icon je Status (vorhandene Symbole) und Farbe des Chips. */
export const STATUS_ICON: Record<StatusId, [icon: string, color: string]> = {
  langsam: ["uhr", "#8ECAE6"], frost: ["frost", "#BDE0FE"], brand: ["hitze", "#FF9F5A"], saeure: ["saeure", "#B5E48C"],
  wurzel: ["natur", "#8BD450"], hack: ["energie", "#4CC9F0"], mark: ["stern", "#FFC93C"], klebrig: ["gedaempft", "#E9C46A"],
  schwach: ["immun", "#FF8FA3"], halt: ["pause", "#CDB4DB"], rueckstoss: ["wucht", "#F4A261"], zurueck: ["zurueck", "#A0C4FF"],
  rueckwaerts: ["neustart", "#BDB2FF"], enthuellen: ["getarnt", "#FFD6A5"], aurasperre: ["schloss", "#D0D1FF"],
  sprungsperre: ["schloss", "#CAFFBF"], spore: ["natur", "#C7F9CC"],
};

export const STATUS_IDS = Object.keys(STATUS_INFO) as StatusId[];

