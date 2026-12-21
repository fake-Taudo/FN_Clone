#!/usr/bin/env node
// Teil 2, Phase 1: Sonderfälle, die keine einfache Wortersetzung erlauben (Kapitel 3, 7 und 8).
// Ersetzt genaue Textstücke in allen Datendateien. Idempotent: alte Stücke kommen danach nicht mehr vor.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isIdent, rewriteStrings } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
/** [alt, neu] – zuerst die ganzen Sätze, dann einzelne Wörter. */
const PAIRS = [
  // Ranka: Ladetipps und Sprüche
  ["Ich hab mal einen Ballon repariert. Er hat sich bedankt und ist weitergerollt.", "Ich hab mal einen Ballon geflickt. Er hat sich bedankt und ist weitergeschwebt."],
  ["Stahlkäfer lachen über Stich.", "Käfigballons lachen über Stich."],
  ["Auf Förderbändern rollen Ballons schneller.", "Auf Förderbändern treiben Ballons schneller."],
  ["Ballons fahren dort länger an deinen Türmen vorbei.", "Ballons schweben dort länger an deinen Türmen vorbei."],
  ["Ballons im Anmarsch. Ich hör schon die Zahnräder knirschen.", "Ballons im Anflug. Ich hör schon das Gummi quietschen."],
  ["Und wieder rollen sie. Grauwerk gibt wirklich nie auf.", "Und wieder schweben sie heran. Grauwerk gibt wirklich nie auf."],
  ["Achtung, Achtung: Blech auf dem Weg!", "Achtung, Achtung: Gummi auf dem Weg!"],
  ["Der Boss ist Schrott! Der ganze Dschungel jubelt.", "Das Luftschiff ist abgestürzt! Der ganze Dschungel jubelt."],
  ["Der letzte Ballon ist Schrott. Ich bin richtig stolz.", "Der letzte Ballon ist geplatzt. Ich bin richtig stolz."],
  ["Spezialrunde: Schwergewichte rollen an.", "Spezialrunde: Schwergewichte schweben heran."],
  ["Nächste Runde rollt der Eisenwal an. Panzer gegen Stich und Wucht: Setz auf Energie!", "Nächste Runde kommt der Eisenwal. Gepanzert gegen Stich und Wucht: Setz auf Energie!"],
  ["Der Eisenwal rollt an! Panzer gegen Stich und Wucht. Zeit für Funken und Feuer.", "Der Eisenwal ist da! Gepanzert gegen Stich und Wucht. Zeit für Funken und Feuer."],
  ["Der Torwächter! Sein Schildring", "Der Torwächter-Zeppelin! Sein Schildring"],
  ["Der Seilwächter ist getarnt und springt.", "Der Seilwächter-Zeppelin ist getarnt und springt."],
  ["Der Bauwächter repariert andere. Hol ihn runter, bevor er alles flickt.", "Der Bauwächter-Zeppelin flickt andere. Hol ihn vom Himmel, bevor er alles heil macht."],
  ["Der Schaltwächter kann alles ein bisschen.", "Der Schaltwächter-Zeppelin kann alles ein bisschen."],
  ["Reparatur-Drohnen flicken andere Ballons. Hol sie zuerst runter!", "Flickballons kleben Pflaster auf andere Ballons. Hol sie zuerst runter!"],
  ["Eine Schwarmmutter steckt voller Kupferspulen. Wenn sie platzt, wird es voll.", "Ein Traubenballon steckt voller Türkis-Ballons. Wenn er platzt, wird es voll."],
  ["Isolatoren schlucken Energie.", "Gummiballons schlucken Energie."],
  ["Aegis-Bots spannen Schilde auf. Ein schneller Turm knackt sie am besten.", "Schirmballons spannen Schirmkuppeln auf. Ein schneller Turm knackt sie am besten."],
  ["Ablenker ziehen Geschosse auf sich. Flächenschaden hilft dagegen.", "Köderballons locken Geschosse mit ihrem Blinklicht an. Flächenschaden hilft dagegen."],
  ["Der Ablenker zieht Geschosse auf sich.", "Der Köderballon lockt Geschosse auf sich."],
  ["Hüpfbots springen über Minen und Pfützen.", "Sprungballons hüpfen per Düse über Minen und Pfützen."],
  // Turmwerte und Upgrades: Altnamen von Gegnern und Modifikatoren
  ["Ablenker", "Köder"],
  ["Gedämpfte", "Gepolsterte"],
  ["Dämpfung", "Polsterung"],
  ["Maschinen-Schleuder", "Kurbel-Schleuder"],
  ["Eine Kurbelmaschine: 10 Schuss", "Eine Kurbel-Schleuder: 10 Schuss"],
  ["Mehrfachziel-Maschine", "Mehrfachziel-Anlage"],
  ["Rost trifft Säure. Rost verliert.", "Gummi trifft Säure. Gummi verliert."],
  ["Rostharz", "Ätzharz"],
  ["Rostlähmer", "Porenbrecher"],
  ["Rostbändiger", "Ballonbändiger"],
  // Karten (Kapitel 8): Ballonwerften, Füllhallen, Gasleitungen, Ankermasten, Landeplätze
  ["Ein Grauwerk-Werk im Krater eines Vulkans: Lava, Stahlstege und Rauch.", "Eine Grauwerk-Füllstation im Krater eines Vulkans: Lava, Stahlstege und heiße Gasleitungen."],
  ["Alte Grauwerk-Anlagen versinken im Sand, dazwischen liegen Oasen.", "Alte Ankermasten von Grauwerk versinken im Sand, dazwischen liegen Oasen."],
  ["Ein Berg aus ausrangierten Ballons und Maschinenteilen. Viel Metall, wenig Platz, und mittendrin ein alter Magnetkran.", "Hier landen abgestürzte Ballons: Fetzen, Gondeln und verbogene Ankermasten. Viel Gerümpel, wenig Platz, und mittendrin ein alter Magnetkran."],
  ["Die Zentrale von Grauwerk: Förderbänder, Dampf, Portale und rote Warnlichter. Drei Wege führen ins Herz der Fabrik.", "Die Ballonwerft von Grauwerk: Füllhallen, Gasleitungen, Ankermasten und rote Warnlichter. Hier startet die größte Flotte."],
  ["Maschinenblock", "Gasbehälter"],
  ["maschinell, fröhlich", "ratternd, fröhlich"],
];

const files = readdirSync(join(ROOT, "data")).filter((f) => f.endsWith(".json") && f !== "blocklist.json").map((f) => "data/" + f);
files.push(...readdirSync(join(ROOT, "data", "maps")).filter((f) => f.endsWith(".json")).map((f) => "data/maps/" + f));
const used = new Map(PAIRS.map(([a]) => [a, 0]));
const fix = (v) => { if (isIdent(v)) return v; let s = v; for (const [a, b] of PAIRS) if (s.includes(a)) { s = s.split(a).join(b); used.set(a, used.get(a) + 1); } return s; };
for (const f of files) {
  const raw = readFileSync(join(ROOT, f), "utf8");
  const out = rewriteStrings(raw, fix);
  if (out !== raw) writeFileSync(join(ROOT, f), out);
}
const n = [...used.values()].reduce((a, b) => a + b, 0);
console.log(`${n} Ersetzungen (${[...used].filter(([, c]) => c).length} von ${PAIRS.length} Regeln griffen; beim zweiten Lauf 0).`);
