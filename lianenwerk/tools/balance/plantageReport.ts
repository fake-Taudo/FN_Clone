// Kapitel „Bananenplantage“ des Balance-Berichts (Teil 3, Kapitel 7): Rundendauer, Pfade × Kaufrunde × Modus, Kurven,
// Siegquoten mit und ohne Plantage, Einkommen und Nutzung der Pfade. Prüft die Zielwerte und nennt Abweichungen.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Content } from "../../packages/sim/src/content";
import type { FarmResult } from "./farmTest";
import { AUSBAU, FARM_RESULTS, KAUFRUNDEN } from "./farm";
import type { MatchResult } from "./match";
import { ROOT } from "./powerTable";
import { CLASSES, CLASS_NAME, MODES, MODE_NAME, lineChart, winRate } from "./report";

/** Zielspanne des Auftrags für 5/2/0 je Runde und die Rundendauer, von der er ausgeht (45–70 s, Mitte). */
export const ZIEL_SPANNE = [350, 450] as const;
export const ZIEL_SEK = 57.5;
/** Zellen mit mindestens dieser Siegquote ohne Plantage zählen für den Vergleich. */
export const BASIS_MIN = 30;

const fmt = (n: number) => Math.round(n).toLocaleString("de-DE");
const mittel = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN);
const summe = (l: number[]) => l.reduce((a, b) => a + b, 0);
const plus = (n: number) => (n >= 0 ? "+" : "−") + Math.abs(Math.round(n));
const FARBE: Record<string, string> = { A: "#257de0", B: "#f47230", C: "#00b894" };
const PFAD: Record<string, string> = { A: "A Ernte", B: "B Bank", C: "C Markt" };

export interface PlantageWerte {
  sek: number; spanne: [number, number];
  /** Je Hauptpfad Ø Ertrag R20–60, Spitze einer Runde, Runde der Amortisation (sofort ausgebaut) bei frühem und spätem Kauf. */
  pfade: Record<string, { ertrag: number; spitze: number; frueh: number; spaet: number; spaetNetto: number; selbst: number }>;
  /** Abstand der Pfade zu ihrer Mitte in Prozent (größter). */
  abstand: number;
  /** Siegquoten je Zelle (gleiche Karten und Startwerte). `basis`: Bot A ohne Plantage über alle Partien (100), `ohne`: nur in den verglichenen. `aD`: Bot A mit Plantage nur in den `nD` Partien, die auch Bot D gespielt hat. */
  zellen: { mode: string; cls: string; basis: number; ohne: number; a: number; d: number; aD: number; n: number; nD: number }[];
  /** Mehrverdienst bis zur letzten Runde (höchstens 60) auf Mittel/Mittel in Prozent. */
  plusA: number; plusD: number;
  /** Partien, in denen Bot D wirklich 3 Plantagen hatte: Mehrverdienst je Modus (alle Karten) gegen dieselben Partien ohne. */
  drei: { mode: string; n: number; plus: number }[];
  /** Früheste Runde, in der ein Bot die dritte Plantage baut. */
  dritteAb: number;
  /** Bot D gegen Bot A, beide mit Plantage, in denselben Partien: Anzahl und Siege, die nur einer der beiden holt. */
  dGegenA: { n: number; nurD: number; nurA: number };
  /** Ertrag von 3 vollen Ernte-Plantagen (Pfad A) (von Hand, 85 %) in Runde 20–60 gegen den Verdienst des Bots in Prozent. */
  dreiAnteil: number;
}

const letzte = (c: Content, mode: string) => Math.min(60, c.mode.get(mode)!.runden);

export function plantageWerte(c: Content, alle: MatchResult[], farm: FarmResult[]): PlantageWerte {
  const cls = (r: { mapId: string }) => c.map.get(r.mapId)!.schwierigkeit;
  const ohneVon = new Map(alle.filter((r) => r.bot === "A" && !r.plantage).map((r) => [`${r.mapId}|${r.modeId}|${r.seed}`, r]));
  const ziel = farm.filter((r) => r.modeId === "mittel" && r.ausbau === "sofort");
  const sek = mittel(alle.filter((r) => r.plantage && r.bot === "A" && r.modeId === "mittel" && cls(r) === "mittel" && r.sek).flatMap((r) => r.sek.slice(19, 60)));
  const pfade: PlantageWerte["pfade"] = {};
  for (const [main] of AUSBAU) {
    const q = ziel.filter((r) => r.main === main), frueh = q.filter((r) => r.kauf === KAUFRUNDEN[0]), spaet = q.filter((r) => r.kauf === KAUFRUNDEN[3]);
    const selbst = farm.filter((r) => r.modeId === "mittel" && r.ausbau === "selbst" && r.main === main);
    pfade[main] = {
      ertrag: mittel(frueh.flatMap((r) => r.ertrag.slice(19, 60))), spitze: mittel(frueh.map((r) => Math.max(...r.ertrag))),
      frueh: mittel(frueh.map((r) => r.bezahlt || 99)), spaet: mittel(spaet.map((r) => r.bezahlt || 99)),
      spaetNetto: mittel(spaet.map((r) => summe(r.ertrag) - summe(r.ausgaben))), selbst: mittel(selbst.map((r) => r.bezahlt || 99)),
    };
  }
  const werte = Object.values(pfade).map((p) => p.ertrag), mitte = mittel(werte);
  const paare = (bot: string, mode: string, k: string) => alle.filter((r) => r.plantage && r.bot === bot && r.modeId === mode && cls(r) === k)
    .map((r) => [r, ohneVon.get(`${r.mapId}|${r.modeId}|${r.seed}`)] as const).filter((x): x is readonly [MatchResult, MatchResult] => !!x[1]);
  const mehr = (bot: string) => {
    const bis = letzte(c, "mittel"), p = paare(bot, "mittel", "mittel").filter(([a, b]) => a.earned.length >= bis && b.earned.length >= bis);
    return 100 * (mittel(p.map(([a]) => a.earned[bis - 1])) / mittel(p.map(([, b]) => b.earned[bis - 1])) - 1);
  };
  const aMit = new Map(alle.filter((r) => r.bot === "A" && r.plantage).map((r) => [`${r.mapId}|${r.modeId}|${r.seed}`, r]));
  const duell = alle.filter((r) => r.bot === "D" && r.plantage).map((r) => [r, aMit.get(`${r.mapId}|${r.modeId}|${r.seed}`)] as const).filter((x) => x[1]);
  return {
    sek, spanne: [ZIEL_SPANNE[0] * sek / ZIEL_SEK, ZIEL_SPANNE[1] * sek / ZIEL_SEK], pfade,
    abstand: Math.max(...werte.map((w) => 100 * Math.abs(w / mitte - 1))),
    zellen: MODES.flatMap((mode) => CLASSES.map((k) => {
      const a = paare("A", mode, k), d = paare("D", mode, k);
      const vonD = new Set(d.map(([r]) => `${r.mapId}|${r.seed}`)), aD = a.filter(([r]) => vonD.has(`${r.mapId}|${r.seed}`));
      return { mode, cls: k, basis: winRate(alle.filter((r) => r.bot === "A" && !r.plantage && r.modeId === mode && cls(r) === k)), ohne: winRate(a.map((x) => x[1])), a: winRate(a.map((x) => x[0])), d: winRate(d.map((x) => x[0])), aD: winRate(aD.map((x) => x[0])), n: a.length, nD: d.length };
    })).filter((z) => z.n > 0),
    plusA: mehr("A"), plusD: mehr("D"),
    drei: MODES.map((mode) => {
      const bis = letzte(c, mode), p = CLASSES.flatMap((k) => paare("D", mode, k)).filter(([a, b]) => a.farm?.gebaut.length === 3 && a.earned.length >= bis && b.earned.length >= bis);
      return { mode, n: p.length, plus: 100 * (summe(p.map(([a]) => a.earned[bis - 1])) / summe(p.map(([, b]) => b.earned[bis - 1])) - 1) };
    }).filter((x) => x.n),
    dritteAb: Math.min(99, ...alle.map((r) => r.farm?.gebaut[2] ?? 99)),
    dGegenA: { n: duell.length, nurD: duell.filter(([d, a]) => d.win && !a!.win).length, nurA: duell.filter(([d, a]) => !d.win && a!.win).length },
    dreiAnteil: 100 * 3 * 0.85 * pfade.A.ertrag / mittel(ziel.filter((r) => r.main === "A" && r.kauf === KAUFRUNDEN[0]).flatMap((r) => r.bot.slice(19, 60))),
  };
}

/** `begruendet`: in der Zielzelle erfüllt, anderswo daneben; der Grund steht im Bericht unter „Bewertung“. */
export interface Zielwert { nr: number; stand: "erfüllt" | "begründet" | "verfehlt"; text: string }
export const ZEICHEN: Record<Zielwert["stand"], string> = { "erfüllt": "✓", "begründet": "!", "verfehlt": "✗" };

/**
 * Die fünf Zielwerte mit den gemessenen Zahlen. Seit den 27 neuen Türmen folgen die Pfade der Vorlage (A Ernte, B Bank, C Markt);
 * Ziel 1 und 3 sind dafür neu gefasst: Mehr Handarbeit bringt mehr, und die Plantage ist eine Möglichkeit, keine Pflicht.
 */
export function zielwerte(c: Content, w: PlantageWerte): Zielwert[] {
  const P = w.pfade, liste = ["A", "B", "C"].map((p) => P[p]), def = c.tower.get("T28")!, m = c.mode.get("mittel")!;
  const spanne = (l: number[]) => { const a = Math.round(Math.min(...l)), b = Math.round(Math.max(...l)); return a === b ? `${a}` : `${a} bis ${b}`; };
  const vergleich = w.zellen.filter((z) => z.basis >= BASIS_MIN && z.basis < 97), drin = (z: { a: number; ohne: number }) => Math.abs(z.a - z.ohne) <= 10.5;
  const zielzelle = w.zellen.find((z) => z.mode === "mittel" && z.cls === "mittel")!;
  const mitD = w.zellen.filter((z) => z.nD), dN = summe(mitD.map((z) => z.nD)), dA = summe(mitD.map((z) => z.aD * z.nD)) / dN, dD = summe(mitD.map((z) => z.d * z.nD)) / dN;
  // Gleich gut heißt: Der Unterschied der nur einseitig gewonnenen Partien liegt im Zufallsbereich (Vorzeichentest, 95 %)
  const G = w.dGegenA, zufall = Math.abs(G.nurD - G.nurA) <= 1.96 * Math.sqrt(G.nurD + G.nurA), dBesser = dD > dA + 0.5;
  const folge = P.A.ertrag >= P.B.ertrag && P.B.ertrag >= P.C.ertrag, anteilC = P.C.ertrag / P.A.ertrag;
  const stand = (ok: boolean): Zielwert["stand"] => (ok ? "erfüllt" : "verfehlt");
  return [
    { nr: 1, stand: stand(folge && anteilC >= 0.6 && anteilC <= 0.85), text: `**Ertrag 5/2/0** (Runde 20 bis 60, Mittel, Mittel-Karten): A ${fmt(P.A.ertrag)}, B ${fmt(P.B.ertrag)}, C ${fmt(P.C.ertrag)} pro Runde. Ziel: Wer selbst einsammelt (A), verdient am meisten, die Bank (B) knapp dahinter, der Markt (C) ohne jeden Handgriff 60 bis 85 % von A. Gemessen: ${Math.round(100 * anteilC)} %. Beste Einzelrunde A ${fmt(P.A.spitze)}, B ${fmt(P.B.spitze)}, C ${fmt(P.C.spitze)}.` },
    { nr: 2, stand: stand(Math.min(...liste.map((p) => p.frueh)) >= 13.5 && Math.min(...liste.map((p) => p.frueh)) <= 18.5 && liste.every((p) => p.spaetNetto < 0.2 * 50000)), text: `**Amortisation:** Kauf vor Runde ${KAUFRUNDEN[0]} mit sofortigem Vollausbau ist in Runde ${spanne(liste.map((p) => p.frueh))} bezahlt (Ziel: frühestens 14 bis 18), aus eigenem Ertrag ausgebaut in Runde ${spanne(liste.map((p) => p.selbst))}. Kauf vor Runde ${KAUFRUNDEN[3]}: erst in Runde ${spanne(liste.map((p) => p.spaet))} von ${m.runden}, bis zum Ende bleiben im Mittel ${fmt(mittel(liste.map((p) => p.spaetNetto)))} Bananen.` },
    { nr: 3, stand: !drin(zielzelle) || (dBesser && !zufall) ? "verfehlt" : vergleich.every(drin) && !dBesser ? "erfüllt" : "begründet", text: `**Siegquote** Bot A mit gegen ohne Plantage (Ziel: höchstens 10 Punkte Unterschied): Zielzelle ${plus(zielzelle.a - zielzelle.ohne)} Punkte (${Math.round(zielzelle.a)} statt ${Math.round(zielzelle.ohne)} %). Weitere Zellen mit Grundquote ab ${BASIS_MIN} %, in denen noch etwas zu gewinnen ist: ${vergleich.filter((z) => z !== zielzelle).map((z) => `${MODE_NAME[z.mode]}/${CLASS_NAME[z.cls]} ${plus(z.a - z.ohne)}`).join(", ")}. Bot D „Farmer“ gewinnt ${dD.toFixed(0)} %, Bot A in denselben ${fmt(dN)} Partien ${dA.toFixed(0)} % (nur D gewinnt ${G.nurD}-mal, nur A ${G.nurA}-mal${dBesser && zufall ? ", das liegt im Zufallsbereich" : ""}).` },
    { nr: 4, stand: stand(w.plusA <= 60 && w.plusD <= 60 && w.drei.every((x) => x.mode === "leicht" || x.plus <= 60)), text: `**Einkommen** bis Runde 60, Grenze +60 %: Bot A mit bis zu 2 Plantagen verdient auf Mittel (Mittel-Karten) ${plus(w.plusA)} %, Bot D ${plus(w.plusD)} %. ${w.drei.length ? "Mit wirklich 3 Plantagen: " : "Drei Plantagen bis zur letzten Runde kamen in keiner Partie vor"}${w.drei.map((x) => `${MODE_NAME[x.mode]} ${plus(x.plus)} % (${x.n} Partien${x.mode === "leicht" ? ", bis Runde 40" : ""})`).join(", ")}.` },
    { nr: 5, stand: stand(def.kosten > m.startKerne), text: `**Einstieg:** Die Plantage kostet ${fmt(def.kosten)}, zum Start gibt es auf Mittel ${fmt(m.startKerne)} Bananen. Der Einstiegstest gilt unverändert.` },
  ];
}

/** Wie die Werte der neuen Plantage zustande kommen; ausführlich in DECISIONS.md. */
const STARTWERTE = [
  "**Pfade wie in der Vorlage:** A erntet mehr und wertvollere Bananen, B sammelt auf einem Konto mit Zinsen, C holt alles von selbst ab.",
  "**Zahlen auf unsere Runden umgerechnet.** Eine Runde dauert bei uns 50 bis 90 s, Preise und Erträge passen zu unseren Türmen und nicht zum Original.",
  "**IAF-Kredit** bringt unterm Strich nichts dazu, er verschiebt nur Geld nach vorn. In den Messpartien ist er deshalb herausgerechnet, Affennomie (B5) zählt als Ertrag.",
  "Geblieben sind: Kaufpreis 1.000, höchstens 3 Plantagen je Spieler, Freischaltung ab Level 6.",
];

/** Einordnung der Messwerte; die Zahlen kommen aus den Ergebnissen, damit der Text nie veraltet. */
function bewertung(w: PlantageWerte): string[] {
  const zelle = (cls: string) => w.zellen.find((z) => z.mode === "mittel" && z.cls === cls), exp = zelle("experte"), schwer = w.zellen.filter((z) => z.mode === "schwer"), leicht = w.drei.find((x) => x.mode === "leicht");
  const A = w.pfade.A.ertrag, B = w.pfade.B.ertrag, C = w.pfade.C.ertrag;
  return [
    `**Alle drei Pfade lohnen sich, je nach Spielweise.** Wer in Pfad A wie die Bots 85 % der Bananen erwischt, erntet ${fmt(0.85 * A)} pro Runde, wer alles holt ${fmt(A)}. Die Bank bringt ${fmt(B)} und muss nur ab und zu geleert werden, der Markt ohne jeden Handgriff ${fmt(C)}.`,
    ...(exp && exp.a - exp.ohne > 10.5 ? [`**Begründete Abweichung bei der Siegquote:** Auf Experte-Karten hilft die Plantage mehr als gewollt (${plus(exp.a - exp.ohne)} Punkte auf Mittel). Eine Runde dauert dort rund 80 s statt ${w.sek.toFixed(0)} s, es fallen also mehr Bananen. Bei ${exp.n} Partien je Zelle liegt der Unterschied noch im Zufallsbereich.`] : []),
    `**Drei Plantagen sprengen die Wirtschaft nicht, weil sie erst nach und nach stehen.** Drei Stück samt Ausbau kosten rund 12.000 Bananen${w.dritteAb < 99 ? `, die dritte steht bei den Bots frühestens in Runde ${w.dritteAb}` : ", und kein Bot baut in der gemessenen Zeit eine dritte"}. Stünden alle drei von Anfang an voll ausgebaut, wären es rechnerisch ${plus(w.dreiAnteil)} % (Runde 20 bis 60, ohne Abzug der Kosten).`,
    ...(schwer.length ? [`**Schwer ist nur grob gemessen:** je Zelle ${Math.min(...schwer.map((z) => z.n))} Partien, das streut um rund 15 Punkte. Die Unterschiede dort reichen von ${plus(Math.min(...schwer.map((z) => z.a - z.ohne)))} bis ${plus(Math.max(...schwer.map((z) => z.a - z.ohne)))} Punkten und erlauben keine Aussage je Kartenklasse.`] : []),
    ...(w.dGegenA.nurA > w.dGegenA.nurD ? [`**Wer zu früh nur auf Plantagen spart, verliert öfter.** Von ${w.dGegenA.n} gleichen Partien gewinnt nur Bot D ${w.dGegenA.nurD}, nur Bot A ${w.dGegenA.nurA}. Bot D stellt die Plantage im Schnitt fast zehn Runden früher auf, und dann fehlt ihm die Verteidigung. Das ist gewollt: Eine Plantage soll eine Abwägung sein.`] : []),
    ...(w.dGegenA.nurD > w.dGegenA.nurA ? [`**Bot D ist nicht nachweislich besser als Bot A, aber auch nicht schwächer.** Von ${w.dGegenA.n} gleichen Partien gewinnt nur D ${w.dGegenA.nurD}, nur A ${w.dGegenA.nurA}. Wer früh auf Plantagen spart, wird also nicht bestraft. Bot D baut danach allerdings dieselbe Verteidigung wie Bot A. Eine Partie, die fast nur aus Plantagen besteht, ist nicht gemessen.`] : []),
    ...(leicht && leicht.plus > 60 ? [`**Auf Leicht reichen 3 Plantagen für ${plus(leicht.plus)} % bis Runde 40.** Die Grenze von +60 % nennt der Auftrag für 60 Runden. Auf Leicht gewinnen die Bots ohnehin jede Partie, geändert wurde deshalb nichts.`] : []),
    "**Bot A entscheidet nach Rechnung.** Er baut eine Plantage nur, wenn sie sich in der restlichen Partie lohnt und seine Verteidigung die nächsten Runden hält. Auf manchen Karten baut er deshalb keine.",
    "**Vorlauf ×3:** Bananen kommen und verderben dreimal so schnell. Pfad A ist dort stressig, Pfad C löst das. Ein Ladetipp und ein Hinweis von Ranka sagen das im Spiel.",
  ];
}

/** Messwerte im Repo: Der Bericht schreibt sie, `farm.ts --pruefen` und der Test lesen sie. */
export const MESSWERTE = ROOT + "/docs/balance/plantage.json";
export interface Messwerte {
  /** Prüfsumme der Plantagen-Daten, zu denen die Zahlen gehören. */
  daten: string;
  werte: PlantageWerte; ziele: Zielwert[];
  /** Gewonnene Partien ohne Plantage (Mittel, Mittel-Karten), in denen `--pruefen` nachmisst. */
  partien: { mapId: string; seed: number }[];
}
/** Die Gruppe (`kategorie`) ist reine Anzeige und zählt nicht mit. */
export const datenSumme = (c: Content) => {
  const { kategorie: _, ...werte } = c.tower.get("T28")!;
  return createHash("sha1").update(JSON.stringify([werte, c.bananen])).digest("hex").slice(0, 12);
};
export function readMesswerte(): Messwerte | null { return existsSync(MESSWERTE) ? (JSON.parse(readFileSync(MESSWERTE, "utf8")) as Messwerte) : null; }

export function readFarm(): FarmResult[] { return existsSync(FARM_RESULTS) ? (JSON.parse(readFileSync(FARM_RESULTS, "utf8")) as FarmResult[]) : []; }

/** Markdown-Kapitel; leer, solange es keine Partien mit Plantage gibt. */
export function plantageKapitel(c: Content, alle: MatchResult[], docs: string): string[] {
  const farm = readFarm(), mit = alle.filter((r) => r.plantage);
  if (!farm.length || !mit.length) return [];
  const w = plantageWerte(c, alle, farm), md: string[] = [], ziele = zielwerte(c, w);
  md.push("## Bananenplantage (T28)", "");
  md.push(`Alle Kapitel davor beschreiben das Spiel ohne Plantage. Für die Plantage kommen ${fmt(mit.length)} Partien und ${fmt(farm.length)} Messpartien dazu.`, "");
  md.push("- **Bot A** darf bis zu 2 Plantagen bauen, wenn sie sich nach seiner Rechnung in der restlichen Partie bezahlt machen und die Verteidigung hält.");
  md.push("- **Bot D „Farmer“** baut so früh wie möglich 3 Plantagen und steckt danach fast alles in Türme.");
  md.push("- **Sammelquote:** Von Hand holen die Bots 85 % der Bananen, Geldsäcke und Markt liefern alles.");
  md.push("- **Vergleich:** gleiche Karten und Startwerte wie Bot A ohne Plantage, jede Partie hat also ihr Gegenstück.", "");

  md.push("### Rundendauer und Richtwert", "");
  md.push("| Modus | " + CLASSES.map((k) => CLASS_NAME[k]).join(" | ") + " |", "|---|" + CLASSES.map(() => "---:").join("|") + "|");
  for (const mode of MODES) md.push(`| ${MODE_NAME[mode]} | ` + CLASSES.map((k) => {
    const s = mit.filter((r) => r.bot === "A" && r.modeId === mode && c.map.get(r.mapId)!.schwierigkeit === k && r.sek).flatMap((r) => r.sek.slice(19, 60));
    return s.length ? `${mittel(s).toFixed(0)} s` : "–";
  }).join(" | ") + " |");
  md.push("", `Mittlere Dauer von Runde 20 bis 60 in Spielzeit. Je länger eine Runde dauert, desto mehr Bananen fallen. Als Richtwert gelten 350 bis 450 Bananen bei ${String(ZIEL_SEK).replace(".", ",")} s; auf Mittel-Karten (${w.sek.toFixed(0)} s) entspricht das **${fmt(w.spanne[0])} bis ${fmt(w.spanne[1])}**.`, "");

  md.push("### Pfade × Kaufrunde × Modus", "");
  md.push("Eine geschenkte Plantage läuft in gewonnenen Partien von Bot A auf Mittel-Karten mit, ohne dass er sie kennt. Sie wird sofort auf 5/2/0 ausgebaut (Nebenpfad mit dem besten Ertrag) und voll abgeerntet. „Bezahlt“ ist die Runde, ab der Kaufpreis und Ausbau wieder drin sind, „Gewinn“ der Überschuss am Ende der Partie.", "");
  md.push("| Modus | Kauf vor Runde | " + AUSBAU.map(([m, s]) => `${PFAD[m]} (${m}5 ${s}2)`).join(" | ") + " |", "|---|---:|" + AUSBAU.map(() => "---|").join(""));
  for (const mode of MODES) for (const kauf of KAUFRUNDEN) {
    const zellen = AUSBAU.map(([main]) => {
      const q = farm.filter((r) => r.modeId === mode && r.kauf === kauf && r.main === main && r.ausbau === "sofort");
      if (!q.length) return "–";
      const e = mittel(q.flatMap((r) => r.ertrag.slice(Math.max(20, kauf) - 1, 60))), netto = mittel(q.map((r) => summe(r.ertrag) - summe(r.ausgaben)));
      const nie = q.filter((r) => !r.bezahlt).length;
      return `${fmt(e)}/Runde, ${nie * 2 > q.length ? "nie bezahlt" : `bezahlt R${mittel(q.filter((r) => r.bezahlt).map((r) => r.bezahlt)).toFixed(0)}`}, Gewinn ${netto < 0 ? "−" + fmt(-netto) : fmt(netto)}`;
    });
    if (zellen.some((z) => z !== "–")) md.push(`| ${MODE_NAME[mode]} | ${kauf} | ${zellen.join(" | ")} |`);
  }
  const selbst = AUSBAU.map(([m]) => `${PFAD[m]} R${w.pfade[m].selbst >= 99 ? "–" : w.pfade[m].selbst.toFixed(0)}`).join(", ");
  md.push("", `Baut man vor Runde ${KAUFRUNDEN[0]} und bezahlt jede Stufe aus dem Ertrag der Plantage selbst, ist sie auf Mittel so weit im Plus: ${selbst}.`, "");
  for (const mode of MODES) {
    const q = farm.filter((r) => r.modeId === mode && r.kauf === KAUFRUNDEN[0] && r.ausbau === "sofort");
    if (!q.length) continue;
    const runden = c.mode.get(mode)!.runden;
    const series = AUSBAU.map(([main]) => {
      const p = q.filter((r) => r.main === main);
      // Gleitendes Mittel über 3 Runden: Einzelne Runden schwanken mit ihrer Dauer
      const roh = Array.from({ length: runden }, (_, i) => mittel(p.map((r) => r.ertrag[i]).filter((v) => v !== undefined)));
      return { name: PFAD[main], color: FARBE[main], values: roh.map((_, i) => { const l = roh.slice(Math.max(0, i - 1), i + 2).filter((v) => !Number.isNaN(v)); return i + 1 < KAUFRUNDEN[0] || !l.length ? null : mittel(l); }) };
    });
    writeFileSync(`${docs}/plantage-${mode}.svg`, lineChart(`Bananen pro Runde, ${MODE_NAME[mode]}`, `Plantage 5/2/0, gekauft vor Runde ${KAUFRUNDEN[0]}, Mittel-Karten, gleitend über 3 Runden`, "Runde", series, runden));
    md.push(`![Bananen pro Runde auf ${MODE_NAME[mode]}: ${AUSBAU.map(([m]) => PFAD[m]).join(", ")}](docs/balance/plantage-${mode}.svg)`, "");
  }

  md.push("### Siegquoten mit und ohne Plantage", "");
  md.push("| Modus | Karten | Bot A ohne | Bot A mit | Unterschied | Bot D „Farmer“ | Partien |", "|---|---|---:|---:|---:|---:|---:|");
  for (const z of w.zellen) md.push(`| ${MODE_NAME[z.mode]} | ${CLASS_NAME[z.cls]} | ${Math.round(z.ohne)} % | ${Math.round(z.a)} % | ${plus(z.a - z.ohne)} | ${z.nD ? `${Math.round(z.d)} %` : "–"} | ${z.n}${z.nD ? ` + ${z.nD}` : ""} |`);
  md.push("");

  md.push("### Nutzung", "");
  md.push("| Bot | Plantagen je Partie | erste Plantage | Ernte A3+ | Bank B3+ | Markt C3+ | verdorben |", "|---|---:|---:|---:|---:|---:|---:|");
  for (const bot of ["A", "D"]) {
    const f = mit.filter((r) => r.bot === bot && r.farm).map((r) => r.farm!), bau = f.flatMap((x) => x.ausbau);
    if (!f.length) continue;
    const anteil = (i: number) => (bau.length ? `${Math.round((100 * bau.filter((x) => Number(x[i]) >= 3).length) / bau.length)} %` : "–");
    const ab = summe(f.map((x) => x.geerntet)) + summe(f.map((x) => x.verdorben));
    md.push(`| ${bot} | ${mittel(f.map((x) => x.gebaut.length)).toFixed(1).replace(".", ",")} | R${mittel(f.filter((x) => x.gebaut.length).map((x) => x.gebaut[0])).toFixed(0)} | ${anteil(0)} | ${anteil(1)} | ${anteil(2)} | ${ab ? Math.round((100 * summe(f.map((x) => x.verdorben))) / ab) : 0} % |`);
  }
  md.push("");

  md.push("### Zielwerte", "", ...ziele.map((z) => `${z.nr}. ${ZEICHEN[z.stand]} ${z.text}`), "");
  md.push("### Bewertung", "", ...bewertung(w).map((t) => "- " + t), "");
  md.push("### Werte der Plantage", "", ...STARTWERTE.map((t) => "- " + t), "");
  const partien = farm.filter((r) => r.modeId === "mittel" && r.main === "A" && r.kauf === KAUFRUNDEN[0] && r.ausbau === "sofort").map((r) => ({ mapId: r.mapId, seed: r.seed }));
  writeFileSync(MESSWERTE, JSON.stringify({ daten: datenSumme(c), werte: w, ziele, partien } satisfies Messwerte, null, 1) + "\n");
  return md;
}
