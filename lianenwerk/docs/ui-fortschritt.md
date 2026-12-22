# Teil 4 · UI-Überarbeitung: Fortschritt

Branch `ui-overhaul` (von `bananen-system`). Auftrag: Gesamtprompt, Teil 4.

| Phase | Stand | Notiz |
|---|---|---|
| 0 · Bestandsaufnahme | fertig | `docs/ui-bestandsaufnahme.md`: 16 Befunde bestätigt, B4 anders als beschrieben, B16 teilweise. 228 Vorher-Bilder, Messskript `tests/ui/regeln.mjs` |
| 1 · Fundament | fertig | Tokens (`styles/tokens.css`, `tokens.ts`), Bausteine (`ui/komponenten.ts`, `styles/komponenten.css`), 11 neue Icons, `?ui-katalog`, Bildschirmklassen L/D/K/P (`ui/layout.ts`), Pfadfarben überall gleich (B11), Mindestgrößen (B17). 26 Tests in `tests/ui/fundament.test.ts` |
| 2 · HUD und Bauleiste | fertig | Rundenband mit Fortschritt und Krone, beschriftete Vorschau, eine Menü- und eine Info-Taste, Leiste/Dock mit „Alle“, Level-Vorschau und „+N weitere“, Start-Gruppe mit Vorlauf und Auto, Fähigkeiten mit Turmbild, Meldungen gestapelt, Ranka unter der Vorschau, Hochformat spielbar (B4), Schraffur und roter Geist beim Platzieren |
| 3 · Turm-Panel | fertig | Moos-Panel, Seitenpanel oder Sheet mit Kamera-Hub, Pfadzeilen mit Abzeichen, Punkten und Status, hellgrüne Upgrade-Tasten in allen Zuständen, Beschreibung als Blase daneben, Verkaufen mit „Sicher?“, Auswahlmarker, größerer Effekt bei Stufe 5 |
| 4 · Hauptmenü und Karten | offen | |
| 5 · Endbildschirme und Profil | offen | |
| 6 · Werkbuch, Pause, Einstellungen, Koop | offen | |
| 7 · Feinschliff | offen | |
| 8 · Tagesbelohnung (optional) | offen | |
| 9 · QA und Bericht | offen | |

## Notizen je Phase

**Phase 1 bis 3** (gemeinsam gebaut, weil HUD, Leiste und Panel dieselbe Aufteilung teilen)

- Das Feld bleibt immer 16:9 und unbeschnitten. Freie Fläche zeigt die weitergezeichnete Landschaft; dort liegen oben Pillen, Band und Vorschau, unten die Fähigkeiten. Bei Handys quer schweben Pillen und Band über dem Feld.
- „Noch N“ ist aus Zeitfortschritt und Ballons auf dem Feld gerechnet, weil die Simulation keinen genauen Zähler liefert (Wunsch 1 in `docs/ui-wuensche-an-sim.md`).
- Ohne offenes Seitenpanel steht das Band in der Mitte; mit Panel rückt es in den freien Teil, damit Runde, Menü und Vorschau sichtbar bleiben. Auf dem Handy quer macht die Vorschau dem Panel so lange Platz.
- Gefunden und behoben: Eine Meldung über dem Feld fing den Tipp zum Setzen ab. Meldungen ohne Aktion sind jetzt tippdurchlässig.
- Die Start-Taste „atmet“ über einen Lichtschein statt über ihre Größe, damit die Tippfläche ruhig bleibt.
- Messregel „Überlauf“ zählt Zierrat (Abzeichen, Ranken, Schein), der absichtlich über den Rand steht, nicht mehr mit. Die Vorher-Zahlen in der Bestandsaufnahme sind mit der alten, strengeren Regel gemessen.
