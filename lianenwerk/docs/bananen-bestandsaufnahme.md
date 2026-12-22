# Bananen und Plantage · Bestandsaufnahme (Teil 3, Phase 0)

Stand 22.12.2026 · Branch `bananen-system`, abgezweigt von `ballon-umbau` (4ad209c) · Vergleichsbasis „main“ = `origin/claude/keen-davinci-svrfqe`

## 1. Wo die Währung heute steckt

| Bereich | Fundstellen | Umgang in Teil 3 |
|---|---|---|
| **Daten** | `modes.json`: `startKerne`, `kerneFaktor`; `balance.json`: `kerneProGp`, `waechterPraemie`, `bossPraemie`; Turm-Werte `kerneBonus` | Schlüssel bleiben (Speicher- und Datenformat), nur sichtbare Texte ändern sich |
| **Simulation** | `PlayerState.kerne/verdient/ausgegeben`, `Game.pay()`, Turmzähler `counters.kerne`, Statistik `kerneProRunde`, Buff `buffKerne`, Ereignisse `pop.kerne`, `sell.kerne`, Befehl `transfer`, Debug `kerne` | bleiben als interne Namen |
| **Netz** | `Hud.players[].kerne`, Befehl `transfer`, Schnell-Chat-Texte in `net/protocol.ts` (2 sichtbare Texte) | Felder bleiben, Texte werden Bananen |
| **Speichern** | `SaveState.players[].kerne`, `SaveTower.kerne` (Version 1) | Felder bleiben; Version 2 kommt für die Plantage dazu |
| **Texte** | `data/texts.de.json` 25 Treffer, `data/towers.json` 9 Treffer (T24-Upgrades, „Kerne-Bonus“) | umbenennen |
| **Client-Texte** | `coopBar.ts` 6, `coop.ts` 5, `results.ts` 4, `modeSelect.ts` 2, `info.ts`, `werkbuch.ts`, `buildBar.ts`, `debugMenu.ts` je 1 | umbenennen, möglichst über die Textdatei |
| **README** | 5 Treffer | umbenennen |
| **Symbol** | Icon `kern` (Münze mit Keim) in `ui/icons.ts`, 19 Aufrufe: HUD-Pille, Preise in Bauleiste, Panel, Werkbuch, Wegräumen-Knopf, Koop-Leiste und Senden-Dialog, Ergebnis, Modus-Wahl. Drei Aufrufe benutzen die Münze **nicht** für Geld (Werkbuch-Reiter „Ballons“, Ergebnis „Schichten geplatzt“, Profil) | Münze verschwindet ganz: neues Icon `banane`, die drei Fremdnutzungen bekommen ein Ballon-Icon |
| **Canvas** | `effects.ts` `PK.Coin` (schwebende „+N“ mit Münzoptik), `overlays.ts` `coinArc` (Verkauf: Münzbogen ins HUD), Koop-Münzflug | Banane vor der Zahl, Bananen fliegen |
| **Klang** | `sfx.ts`: „Münzklimpern“ (Kauf) und „Münzfluss rückwärts“ (Verkauf), Verdienst-Ton | Marimba: Kauf aufsteigend, Verkauf absteigend, Verdienst kleiner Marimba-Ton mit Serien-Anstieg |

Begriffe-Scan (Set `bananen`, aus Teil 2 vorbereitet): **62 Treffer** in sichtbarem Text, Stand Phase 0.

## 2. Architektur für die Plantage

**Daten.** T28 kommt **ans Ende von `data/towers.json`** (erlaubt laut Regel 0.2; eine eigene Datei hätte zehn Lader und Prüfwerkzeuge berührt). Alle Zahlen der Plantage stehen in Datenfeldern: Grundwerte als `angriff.spezial.plantage`, Upgrades als `modus: "spezial"` mit Parametern (wie bei allen Türmen, die Werkbuch-Vergleiche funktionieren damit von selbst). Neu am Turm: `maxProSpieler`, `upgradeKostenBasis`, Kategorie `Wirtschaft`. Gemeinsame Konstanten (Ringradien, Wischradius, Warnschwelle, Sammelhilfe) in der neuen Datei `data/bananen.json`.

**Simulation.** Neues Modul `packages/sim/src/plantage.ts`:
- Einheit `Pickup {id, besitzerId, plantageId, x, y, wert, golden, alter, zustand}`, alle Zeiten in Ticks.
- Je Plantage ein eigener Zufallsstrom (Seed aus Spiel-Seed und Turm-ID), Abwurf-Timer, Zähler für Gold- und Börsen-Rhythmus, offener Bank-Sack.
- `stepPlantagen()` läuft nur im Kampf. Ohne Plantage wird nichts berechnet und kein Zufall gezogen. Deshalb bleiben Läufe ohne T28 bit-identisch.
- Erträge gehen am Beute-Weg (`pay`) vorbei direkt an den Besitzer: keine Auren-Boni, keine geteilte Beute. Es gilt nur der Modus-Faktor `kerneFaktor`.

**Befehle.** `collectPickups {ids[]}` und `collectBankSack {plantageId}`. Ungültige werden ohne Fehler ignoriert. „Großes Ernten“ nutzt den vorhandenen Fähigkeiten-Befehl.

**Snapshots.** Bananen und Säcke stehen als eigene Listen im Snapshot. Im Koop schickt der Codec einen eigenen Abschnitt, aber nur bei Änderungen (neu, Zustand, weg). Ohne Plantage ist jedes Byte wie bisher.

**Speichern.** Gespeichert wird weiterhin nur in der Bauphase (Teil 1, 16.2). Version 2 enthält dazu die liegenden Bananen samt Alter, Timer und Zufallsstand je Plantage und offene Säcke. Eine Migration hebt Version 1 an, alte Spielstände laden unverändert.

**Statistik.** Optionaler Block `bananen` je Spieler (geerntet, verdorben, Bank, Gold). Er entsteht erst mit der ersten Plantage, deshalb bleibt die Statistik ohne T28 Byte für Byte gleich.

**Client.** Einsammeln per Tippen und Wischen im Spielfeld mit Vorrang vor der Turmauswahl. Im Platzieren-Modus wird nicht eingesammelt. Das Ausblenden ist optimistisch. Bananen kommen aus einem Sprite-Cache. Dazu Panel ohne Zielmodus, Bauleisten-Kategorie „Wirtschaft“ mit „x / 3“, Geldsack und Sammel-Hilfe.

**Balance-Simulator.** Bot A darf bis zu 2 Plantagen bauen, neuer Bot D „Farmer“, Sammelquote je Pfad. Der Regressionstest lässt die Bots ohne T28 spielen.

## 3. Regressionstest (Regel 0.3)

`npx tsx tests/bananen/regression.ts` nutzt den Sim-Fingerabdruck aus Teil 2 mit der Basis vom Ausgangsstand: 8 Partien des Balance-Simulators, 2 Ereignisspuren Tick für Tick und 1 Koop-Partie mit 4 Spielern. Stand Phase 0: **bit-identisch** (Spuren 17689 #5a01ddfc und 30199 #74f4efd6, Koop 27683 #317cd907). Die Bots bekommen dafür T28 nicht in die Turmliste (`OHNE_PLANTAGE`, `plantage: false`).

## 4. Widersprüche im Auftrag und Entscheidungen

| Punkt | Entscheidung |
|---|---|
| **Abwurf-Intervall:** Tabelle und Pauls Vorgabe sagen **5 s**, Pfad B nennt 8 / 6,5 / 5,5 / 5 s, Anhang B „10 s → 8 s“. Mit 5 s Grundwert würde B1 langsamer machen. | Pauls Vorgabe (und seine Checkliste „alle 5 Sekunden“) gilt: **Grundwert 5 s**. Pfad B behält die Verhältnisse des Auftrags (×0,8 / ×0,65 / ×0,55 / ×0,5) und wird damit **4 / 3,25 / 2,75 / 2,5 s**. Werte und Preise stellt Phase 6 nach den Zielwerten ein. |
| Modus-Faktoren laut Auftrag Leicht ×1,10 / Schwer ×0,90 und Kosten Schwer 1100 | Die Daten haben `kerneFaktor` 1,10 / 1,00 / 0,95 und `kostenFaktor` 0,85 / 1,00 / 1,05. Es gelten die Daten: Plantage Leicht 850, Mittel 1000, Schwer 1050. |
| „Spielstand mitten in der Runde“ (Test 8.5) | Spielstände gibt es nur zwischen den Runden (Teil 1). Geprüft wird ein Spielstand mitten in der Partie mit liegenden Bananen, Timern und offenem Sack. |
| Herrenlose Plantage im Koop (Besitzer länger als 120 s weg) | Antippen schreibt dem Sammler gut. Bank und Markt verteilen wie herrenlose Beute auf die verbundenen Spieler. |

## 5. Vorher-Screenshots

`docs/bananen-screens/vorher/`: HUD mit Kerne-Pille, Bauleiste, Turm-Panel, Werkbuch-Turm, Modus-Wahl (Start-Kerne), Siegbildschirm. Erzeugt mit `node tests/bananen/screens.mjs --out vorher`.
