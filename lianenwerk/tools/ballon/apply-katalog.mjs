#!/usr/bin/env node
// Teil 2, Phase 2: schreibt Namen, Beschreibungen, Konter-Tipps, Optik und Klangklasse der Ballons,
// Wächter-Zeppeline und Luftschiffe in data/enemies.json. Zahlen, IDs und Verweise bleiben unberührt
// (Prüfung: npx tsx tests/ballon/verify-unchanged.ts). Idempotent.
import { readFileSync, writeFileSync } from "node:fs";
import { indentOf } from "./lib.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const F = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data", "enemies.json");
const e = JSON.parse(readFileSync(F, "utf8"));

// [id, name, farbe, form, muster/material, groesse, klasse, text, konter]
const B = [
  ["R01", "Elfenbein", "#F4EBD0", "ballon", "ohne", 0.8, 1, "Der kleinste Ballon der Flotte, ganz ohne Muster. Ein Treffer, und plopp!", "Jeder Turm schafft ihn."],
  ["R02", "Indigo", "#5B4BDB", "ballon", "band", 0.84, 2, "Dunkelblau mit einem Band quer über den Bauch. Platzt er, schwebt ein Elfenbein weiter.", "Schnelle Türme erwischen ihn samt Kind."],
  ["R03", "Türkis", "#1FD1C4", "ballon", "punkte", 0.88, 3, "Türkis mit Punkten und schon etwas flotter. Darin steckt ein Indigo.", "Türme mit viel Feuerrate halten mit."],
  ["R04", "Smaragd", "#17A34A", "ballon", "streifen", 0.92, 4, "Grün mit Längsstreifen und immer in Eile. Innen wartet ein Türkis.", "Durchschlagende Geschosse platzen gleich mehrere Schichten."],
  ["R05", "Sonnengelb", "#FFD60A", "ballon", "zickzack", 0.96, 5, "Gelb mit Zickzack und richtig flink. Er trägt einen Smaragd in sich.", "Verlangsamen hilft, dann platzt die ganze Kette."],
  ["R06", "Mandarine", "#FF7A00", "ballon", "wellen", 1.0, 6, "Orange mit Wellenlinien. Er saust los und hat einen Sonnengelb im Bauch.", "Lange Wege und Verlangsamung sind deine Freunde."],
  ["R07", "Zwilling", "#D6249F", "zwilling", "sterne", 1.0, 7, "Zwei Ballons an einer Schnur, mit Sternen bedruckt. Platzt er, fliegen zwei Sonnengelbe weiter.", "Flächenschaden erwischt beide Hälften."],
  ["R08", "Karmesin", "#D91E36", "flosse", "blitze", 1.04, 8, "Rot, stromlinienförmig und mit kleinen Flossen. Der schnellste Ballon von Grauwerk, darin steckt eine Mandarine.", "Große Reichweite und Verlangsamung, bevor er vorbei ist."],
  ["R09", "Gummiballon", "#5D6B82", "ballon", "gummi", 1.0, 5, "Dicker, matter Gummi mit Warnstreifen am Knoten. Strom prallt einfach ab. Innen: ein Sonnengelb.", "Immun gegen Energie. Probier Stich oder Hitze!"],
  ["R10", "Kachelballon", "#C9D1D9", "ballon", "kachel", 1.0, 5, "Silberfolie mit Hitzeschutz-Kacheln. Flammen lassen ihn kalt. Innen: ein Sonnengelb.", "Immun gegen Hitze. Stich, Wucht und Frost wirken."],
  ["R11", "Glühballon", "#9C2F2A", "ballon", "gluehdraht", 1.0, 5, "Orange glühende Heizdrähte wickeln ihn ein und tauen jedes Eis sofort. Innen: ein Sonnengelb.", "Immun gegen Frost. Alle anderen Schadensarten wirken."],
  ["R12", "Käfigballon", "#A7B4C2", "ballon", "kaefig", 1.0, 6, "Steckt in einem Käfig aus Stahlstäben mit Nieten. Spitzes prallt ab. Platzt in zwei Sonnengelbe.", "Immun gegen Stich. Wucht und Explosionen knacken den Käfig."],
  ["R13", "Polsterballon", "#F7A1C4", "ballon", "polster", 1.0, 6, "Gesteppt wie ein Kissen, mit dicken Nähten. Schläge federn einfach weg. Platzt in zwei Sonnengelbe.", "Immun gegen Wucht. Stich und Energie wirken."],
  ["R14", "Schlackeballon", "#4A3F45", "ballon", "schlacke", 1.0, 6, "Eine klumpige dunkle Kruste mit glimmenden Rissen. Explosionen kitzeln ihn nur, Wucht dämpft er. Platzt in zwei Mandarinen.", "Immun gegen Explosion, resistent gegen Wucht. Stich, Energie oder Säure."],
  ["R15", "Glasurballon", "#B5E48C", "ballon", "glasur", 1.0, 6, "Glänzend glasiert, mit grünlichen Tropfnasen. Säure perlt einfach ab. Platzt in zwei Sonnengelbe.", "Immun gegen Säure. Alles andere wirkt."],
  ["R16", "Flechtballon", "#C9A66B", "ballon", "flecht", 1.0, 6, "In Metallbast geflochten wie ein Korb. Ranken finden keinen Halt. Platzt in zwei Sonnengelbe.", "Immun gegen Natur. Alles andere wirkt."],
  ["R17", "Höhenballon", "#4CC9F0", "hoehen", "ohne", 1.0, 5, "Schlank, mit vier kleinen Auftriebsflügeln und ohne Ballast. Er fliegt hoch über Minen und Pfützen. Innen: ein Sonnengelb.", "Fliegt: Nur Türme, die Flieger treffen, erreichen ihn."],
  ["R18", "Gondelballon", "#277DA1", "gondel", "ohne", 1.15, 7, "Ein großer Ballon mit Gondel und zwei Propellern. In der Gondel sitzen zwei Höhenballons.", "Fliegt. Halte starke Flieger-Abwehr bereit."],
  ["R19", "Flickballon", "#90BE6D", "flick", "ohne", 1.05, 5, "Ein Patchwork-Ballon mit Werkzeugtasche. Er fliegt umher und klebt Flicken auf verletzte Ballons. Innen: ein Smaragd.", "Fliegt und heilt: Lass ihn zuerst platzen."],
  ["R20", "Schirmballon", "#00B4D8", "schirm", "ohne", 1.05, 6, "Spannt eine Schirmkuppel auf: Der erste Treffer auf Ballons darunter prallt ab. Platzt in zwei Sonnengelbe.", "Schnelle Türme knacken den Schirm, dann wirkt alles wieder."],
  ["R21", "Nebelballon", "#C77DFF", "nebel", "ohne", 1.05, 6, "Stößt violetten Nebel aus Düsen und tarnt alle Ballons im Nebelring. Innen: eine Mandarine.", "Erkennung hilft. Oder lass den Nebelballon zuerst platzen."],
  ["R22", "Köderballon", "#B8C4D6", "koeder", "ohne", 1.05, 6, "Ein Lockvogel mit Spiegelfläche und Blinklicht. Er zieht Geschosse auf sich. Innen: eine Mandarine.", "Strahlen, Blitze und Flächenschaden lassen sich nicht ködern."],
  ["R23", "Sprungballon", "#F9844A", "sprung", "ohne", 1.0, 6, "Unten eine Druckluftdüse, am Ballast ein Federbein. Alle 5 Sekunden hüpft er zwei Zellen weit. Innen: eine Mandarine.", "Setz auf Reichweite statt auf Fallen."],
  ["R24", "Traubenballon", "#7E57C2", "traube", "ohne", 1.1, 7, "Ein Bündel kleiner Ballons um einen großen. Platzt er, schwärmen vier Türkise im Fächer aus.", "Flächenschaden erwischt die ganze Traube."],
  ["R25", "Panzerballon", "#6C757D", "panzer", "ohne", 1.0, 8, "Überlappende Stahlplatten und eine Ankerkette. Langsam, aber zäh: Stich prallt ab, Wucht wirkt nur halb. Platzt in zwei Käfigballons.", "Energie, Hitze und Explosionen."],
  ["R26", "Titanballon", "#495057", "titan", "ohne", 1.45, 8, "Doppelt so groß wie der Panzerballon, mit goldenen Nieten und zwei Ankerketten. Stich und Explosionen prallen ab. Platzt in zwei Panzerballons.", "Hitze, Frost, Säure und Wucht. Energie wirkt schwächer."],
  ["R27", "Kommandoballon", "#3D348B", "kommando", "ohne", 1.05, 7, "Funkmast und Kommandokappe: Er gibt die Befehle. Platzt in einen Schirm- und einen Nebelballon, beide Elite.", "Lass ihn platzen, solange er weit vom Herzbaum weg ist."],
];
const MATERIAL = { R09: "gummi", R10: "kachel", R11: "gluehdraht", R12: "kaefig", R13: "polster", R14: "schlacke", R15: "glasur", R16: "flecht", R25: "panzer", R26: "panzer" };
for (const [id, name, farbe, form, muster, groesse, klasse, text, konter] of B) {
  const r = e.rostlinge.find((x) => x.id === id);
  if (!r) throw new Error(id);
  const mat = MATERIAL[id];
  r.name = name; r.text = text; r.konter = konter;
  r.optik = { form, farbe, ...(mat && mat !== "panzer" ? { material: mat } : { muster }), groesse };
  r.klang = { klasse, ...(mat ? { material: mat } : {}) };
}

const MOD = {
  getarnt: ["Getarnt", "Nur mit Erkennung anvisierbar. Schimmert wie Tarnfolie."],
  regenerierend: ["Selbstflickend", "Klebt alle 4 s einen Flicken auf die äußere Schicht."],
  gedaempft: ["Gepolstert", "Ein Schaumring dämpft jeden Treffer um 1 Schaden."],
  elite: ["Elite", "Dickere Schichten, etwas schneller. Goldene Kontur und ein Stern am Etikett."],
};
for (const m of e.modifikatoren) { const [n, t] = MOD[m.id]; m.name = n; m.text = t; }

const W = {
  W1: ["Torwächter-Zeppelin", "#B08968", "zeppelin-tor", 1.6, "Ein kleiner Zeppelin mit Ringantenne um die Gondel. Sein Schildring schluckt alle 6 Sekunden den ersten Treffer. Im Rumpf: sechs Mandarinen.", "Schnelle Türme knacken den Schildring."],
  W2: ["Seilwächter-Zeppelin", "#7F5539", "zeppelin-seil", 1.8, "Mit Tarnfolie bespannt und mit Seilwinden behängt. Er ist getarnt und springt alle 6 Sekunden per Düsenstoß zwei Zellen weit. Im Rumpf: acht Käfigballons.", "Erkennung ist Pflicht. Danach Wucht und Explosionen für die Käfige."],
  W3: ["Bauwächter-Zeppelin", "#F4A261", "zeppelin-werft", 2.0, "Ein Werft-Zeppelin mit Kran und Reparaturarm. Er flickt Ballons in der Nähe und spannt eine Schirmkuppel auf. Im Rumpf: acht Panzerballons.", "Viel Schaden auf einen Punkt, dazu Energie und Hitze für die Panzerballons."],
  W4: ["Schaltwächter-Zeppelin", "#2F5D62", "zeppelin-schalt", 2.2, "Funk- und Radarmast, dazu eine Anzeige für die aktuelle Immunität. Er tarnt, schützt, flickt und wechselt alle 15 Sekunden eine Immunität. Im Rumpf: zehn Panzerballons.", "Misch die Schadensarten und bring Erkennung mit."],
};
for (const w of e.waechter) {
  const [name, farbe, form, groesse, text, konter] = W[w.id];
  w.name = name; w.text = text; w.konter = konter; w.optik = { form, farbe, laenge: groesse }; w.klang = { klasse: 3 };
}

const BOSS = {
  B1: {
    name: "Der Eisenwal", farbe: "#5A6E85", form: "eisenwal", groesse: 3.2,
    text: "Ein gepanzerter Walfisch-Rumpf mit Ankerketten, das Flaggschiff der Bodenflotte. Er wirft Ballast ab, heizt seine Brenner an und wird zum Schluss richtig wild.",
    konter: "Anfangs Energie und Explosionen, später Frost meiden und auf Stich wechseln.",
    warnung: "Der Eisenwal schwebt an! Panzerung gegen Stich und Wucht. Setz auf Energie und Explosionen!",
    phasen: ["Panzerung", "Ballastabwurf", "Brenner-Hitze", "Rückstoß-Raserei"],
  },
  B2: {
    name: "Der Netzweber", farbe: "#5E548E", form: "netzweber", groesse: 3.0,
    text: "Ein Luftschiff mit Netzwerfern und Spinnennetz-Muster. Es fängt Türme im Netz, setzt Höhenballons aus und hüllt sich in einen Netzkokon.",
    konter: "Flieger-Abwehr verteilen. Energie und Natur durchdringen den Netzkokon.",
    warnung: "Der Netzweber schwebt heran! Er fängt Türme im Netz. Energie und Natur helfen gegen seinen Netzkokon.",
    phasen: ["Netzschuss", "Ballonbrut", "Netzkokon", "Spinnfaden"],
  },
  B3: {
    name: "Der Schmelzer", farbe: "#E85D04", form: "schmelzer", groesse: 3.4,
    text: "Ein Rumpf mit Schornstein und glühendem Bauch. Hitze kann ihm nichts, Frost trifft ihn doppelt. Hinter ihm glüht der Weg.",
    konter: "Frost-Türme an den Weg, Hitze-Türme woanders hin.",
    warnung: "Der Schmelzer glüht heran! Hitze kann ihm nichts, Frost trifft doppelt.",
    phasen: ["Glut", "Glutschleppe", "Zündung", "Kernschmelze"],
  },
  B4: {
    name: "Der Aufseher", farbe: "#46506A", form: "aufseher", groesse: 3.8,
    text: "Das glatte Flaggschiff von Grauwerk, mit Funkmast und Firmenzeichen. Es wechselt ständig seine Panzerung, ruft Verstärkung und legt Türme lahm.",
    konter: "Viele Schadensarten mischen. Schutz für die Türme hilft gegen die Systemsperre.",
    warnung: "Der Aufseher von Grauwerk persönlich! Er wechselt ständig seine Panzerung. Misch deine Türme gut.",
    phasen: ["Wechselpanzerung", "Auftrag", "Systemsperre", "Notprotokoll"],
  },
};
for (const b of e.bosse) {
  const d = BOSS[b.id];
  b.name = d.name; b.text = d.text; b.konter = d.konter; b.warnung = d.warnung;
  b.optik = { form: d.form, farbe: d.farbe, laenge: d.groesse };
  b.klang = { klasse: 1 };
  b.phasen.forEach((p, i) => { p.name = d.phasen[i]; });
}
// Schlüsselreihenfolge lesbar halten: text/konter/klang ans Ende
const order = (o) => { const { text, konter, klang, ...rest } = o; return { ...rest, ...(klang ? { klang } : {}), text, ...(konter ? { konter } : {}) }; };
e.rostlinge = e.rostlinge.map(order);
e.waechter = e.waechter.map(order);
e.bosse = e.bosse.map(order);
writeFileSync(F, JSON.stringify(e, null, indentOf(readFileSync(F, "utf8"))) + "\n");
console.log("enemies.json: Katalog geschrieben.");
