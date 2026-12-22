# Bananen und Plantage · Fortschritt (Teil 3)

Branch `bananen-system` (von `ballon-umbau`). Nach jeder Phase: Commit, Screenshots, Notiz hier.

| Phase | Stand | Notiz |
|---|---|---|
| 0 · Bestandsaufnahme | fertig | `docs/bananen-bestandsaufnahme.md`: 62 sichtbare Kerne-Treffer, 19 Münz-Symbole, Architektur der Plantage, Widersprüche im Auftrag entschieden (Grundintervall 5 s nach Pauls Vorgabe). Regressionstest `tests/bananen/regression.ts` bit-identisch zum Ausgangsstand. Vorher-Screenshots `docs/bananen-screens/vorher` (7 Bilder). |
| 1 · Währung umbenennen | fertig | Alle 62 sichtbaren Treffer heißen jetzt Bananen, neue Sätze stehen zentral in `texts.de.json` (`ui.waehrung`, `ui.koop`). Eigenes Bananen-Symbol statt Münze überall, auch in „Verkaufen“ und „Senden“ sowie bei den schwebenden Zahlen; Schichten-Zeilen bekommen ein eigenes Platz-Symbol. Kauf, Verkauf, Verdienen und Senden klingen als Marimba. Begriffe-Scan grün, Regression bit-identisch, 407 Tests grün. |
| 2 · Daten und Simulation | fertig | T28 mit 3 Pfaden, 15 Upgrades und „Großes Ernten“ in `towers.json`, gemeinsame Regeln in `bananen.json`. Neues Sim-Modul `plantage.ts`: Abwurf im Erntekreis, Verderben, Ernten, Bank, Markt, Höchstzahl. 21 Einheitentests in `tests/plantage.test.ts` (Zeiten auf den Tick genau). Regression ohne T28 bit-identisch. Zähler überall 28 Türme / 420 Upgrades. |
| 3 · Netzwerk und Speichern | fertig | Befehle `collectPickups` und `collectBankSack`, am Server geprüft; Protokoll 3 mit eigenem Snapshot-Abschnitt für Bananen und Säcke (ohne Plantage kein Byte mehr). Spielstand Version 2, Version 1 zieht um: Ein echter Stand aus dem Live-Spiel lädt und läuft dort bit-gleich weiter. Koop-Test über echte Verbindungen, der Zufallstest mit 4 Spielern baut jetzt auch Plantagen. |
| 4 · Bedienung | offen | |
| 5 · Look und Klang | offen | |
| 6 · Balancing | offen | |
| 7 · Texte, Werkbuch, Hinweise, Statistik | offen | |
| 8 · QA und Bericht | offen | |
