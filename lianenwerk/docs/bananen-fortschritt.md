# Bananen und Plantage · Fortschritt (Teil 3)

Branch `bananen-system` (von `ballon-umbau`). Nach jeder Phase: Commit, Screenshots, Notiz hier.

| Phase | Stand | Notiz |
|---|---|---|
| 0 · Bestandsaufnahme | fertig | `docs/bananen-bestandsaufnahme.md`: 62 sichtbare Kerne-Treffer, 19 Münz-Symbole, Architektur der Plantage, Widersprüche im Auftrag entschieden (Grundintervall 5 s nach Pauls Vorgabe). Regressionstest `tests/bananen/regression.ts` bit-identisch zum Ausgangsstand. Vorher-Screenshots `docs/bananen-screens/vorher` (7 Bilder). |
| 1 · Währung umbenennen | fertig | Alle 62 sichtbaren Treffer heißen jetzt Bananen, neue Sätze stehen zentral in `texts.de.json` (`ui.waehrung`, `ui.koop`). Eigenes Bananen-Symbol statt Münze überall, auch in „Verkaufen“ und „Senden“ sowie bei den schwebenden Zahlen; Schichten-Zeilen bekommen ein eigenes Platz-Symbol. Kauf, Verkauf, Verdienen und Senden klingen als Marimba. Begriffe-Scan grün, Regression bit-identisch, 407 Tests grün. |
| 2 · Daten und Simulation | offen | |
| 3 · Netzwerk und Speichern | offen | |
| 4 · Bedienung | offen | |
| 5 · Look und Klang | offen | |
| 6 · Balancing | offen | |
| 7 · Texte, Werkbuch, Hinweise, Statistik | offen | |
| 8 · QA und Bericht | offen | |
