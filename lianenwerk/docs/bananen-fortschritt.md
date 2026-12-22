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

## Phase 4 – Bedienung (fertig)

- **Tippen und Wischen** (`packages/client/src/game/ernte.ts`, reine Geometrie, 9 Tests in `tests/ernte.test.ts`): Tippfläche ist mindestens 48 × 48 CSS-Pixel, Wischradius 0,45 Zellen, mit Sammel-Hilfe beides +30 %. Eingesammelt wird schon beim Aufsetzen des Fingers.
- **Vorrang:** Geldsack, dann Banane, dann Turmauswahl. Im Platzieren-Modus und bei der Zielpunkt-Wahl wird nichts eingesammelt. Faule Bananen fängt der Finger nicht ab.
- **Sofort weg:** Geholte Bananen verschwinden beim Tippen und fliegen zur Bananen-Pille; bestätigt der Server sie nicht, sind sie nach 1,5 s wieder da. Im Koop fliegt die Banane zum Eintrag des Besitzers.
- **HUD:** Pille blitzt beim Verdienen golden auf und blinkt rot, wenn Bananen fehlen. Meldung „Bank: +55 Bananen bereit“ (alle Plantagen zusammen).
- **Bauleiste:** Kachel „x / 3“, bei 3 gesperrt mit Grund (Tippen, Taste und Geist-Turm). Kurzinfo zeigt Takt, Wert, Haltbarkeit statt Schaden.
- **Turm-Panel:** Ernte-Zeile statt Zielmodi (Ring „Nächste Banane in 6 s“, Ertrag „ca. 240 pro Runde“, geerntet, verdorben, Bank). Ein offener Geldsack lässt sich auch hier abholen. Die Zahlen laufen ohne Neuaufbau mit, damit kein Tipp auf einen Knopf verloren geht.
- **Einstellung Sammel-Hilfe** unter Steuerung, auf Touch-Geräten von selbst an.
- **Prüfung im Browser:** `tests/bananen/bedienung.mjs` (Handy quer, echte Touch-Ereignisse): 24 Prüfungen grün, keine Konsolenfehler.
