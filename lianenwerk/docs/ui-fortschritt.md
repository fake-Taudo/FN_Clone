# Teil 4 · UI-Überarbeitung: Fortschritt

Branch `ui-overhaul` (von `bananen-system`). Auftrag: Gesamtprompt, Teil 4.

| Phase | Stand | Notiz |
|---|---|---|
| 0 · Bestandsaufnahme | fertig | `docs/ui-bestandsaufnahme.md`: 16 Befunde bestätigt, B4 anders als beschrieben, B16 teilweise. 228 Vorher-Bilder, Messskript `tests/ui/regeln.mjs` |
| 1 · Fundament | fertig | Tokens (`styles/tokens.css`, `tokens.ts`), Bausteine (`ui/komponenten.ts`, `styles/komponenten.css`), 11 neue Icons, `?ui-katalog`, Bildschirmklassen L/D/K/P (`ui/layout.ts`), Pfadfarben überall gleich (B11), Mindestgrößen (B17). 26 Tests in `tests/ui/fundament.test.ts` |
| 2 · HUD und Bauleiste | fertig | Rundenband mit Fortschritt und Krone, beschriftete Vorschau, eine Menü- und eine Info-Taste, Leiste/Dock mit „Alle“, Level-Vorschau und „+N weitere“, Start-Gruppe mit Vorlauf und Auto, Fähigkeiten mit Turmbild, Meldungen gestapelt, Ranka unter der Vorschau, Hochformat spielbar (B4), Schraffur und roter Geist beim Platzieren |
| 3 · Turm-Panel | fertig | Moos-Panel, Seitenpanel oder Sheet mit Kamera-Hub, Pfadzeilen mit Abzeichen, Punkten und Status, hellgrüne Upgrade-Tasten in allen Zuständen, Beschreibung als Blase daneben, Verkaufen mit „Sicher?“, Auswahlmarker, größerer Effekt bei Stufe 5 |
| 4 · Hauptmenü und Karten | fertig | Level-Blüte, Fußleiste an der Liane mit grüner Knospe „Spielen“ in der Mitte, Fortsetzen mit Kartenbild, Abzeichen „Neu“, einmaliges Fenster „Neu in dieser Version“, Kartenwahl mit Filtern und Medaillen, Moduswahl, Web-App (Manifest, Icons, Anleitung). 13 Tests in `tests/ui/menue.test.ts` |
| 5 · Endbildschirme und Profil | fertig | Sieg, Niederlage und Aufgeben mit Blattband, Ranka in drei Stimmungen, Medaille, sechs Kennzahlen, „So klappt es besser“, XP-Balken Level für Level, Level-Up-Bühne mit Warteschlange, tippbare Freischaltungen, Ergebnisreihe im Koop, Statistik hinter eigener Taste; Profil mit großen Kacheln und Siegel-Raster aus Kartenbildern. 7 Tests in `tests/ui/ende.test.ts` |
| 6 · Werkbuch, Pause, Einstellungen, Koop | fertig | Turmseite mit Pfeilen, großem Bild, Werte-Chips und Upgrade-Baum 3 × 5 samt Blase und 5/2/0-Diagramm (B13), Karussell im Hochformat, Pause nach 7.8, Einstellungen mit UI-Größe, Layout, „Nach Platzieren Panel öffnen“ und „Bewegtes Hauptmenü“, „Alles löschen“ in einem eigenen Fenster mit 2 s Halten (B15), Koop-Einstieg mit zwei Karten und sechs Code-Feldern, Lobby mit Blattband, Spielerplätzen und fester Taste „Los geht’s“. 9 Tests in `tests/ui/buch.test.ts`, zwei neue Schritte im Browsertest |
| 7 · Feinschliff | fertig | Haptik und Töne nach Kapitel 8 (`ui/haptik.ts`, „Tock“ und Glockenton neu), Pfeiltasten in allen Menüs (`ui/pfeiltasten.ts`), Fokusfalle, „Bewegungen reduzieren“ für alle Übergänge, „Sehr groß“ mit hohem Kontrast ohne Überlauf, Canvas höchstens 2×, keine erzwungenen Layouts mehr, ganze Turmbilder in Leiste und Panel. Prüfungen: `tests/ui/zugang.mjs`, `leistung.mjs`, `feinschliff.test.ts` |
| 8 · Tagesbelohnung (optional) | nicht gebaut | Der Auftrag erlaubt sie erst, wenn Phase 1 bis 7 abgenommen sind. Die Abnahme liegt bei Paul. Bis dahin zeigt die Truhe im Hauptmenü einen Tipp, wie es 7.1 für diesen Fall vorsieht |
| 9 · QA und Bericht | fertig | `tests/ui/check-ui.mjs` (`npm run test:abnahme`), Funktionsdurchlauf `tests/ui/ablauf.mjs` auf vier Größen, Bericht `docs/ui-abschlussbericht.md` |

## Notizen je Phase

**Phase 1 bis 3** (gemeinsam gebaut, weil HUD, Leiste und Panel dieselbe Aufteilung teilen)

- Das Feld bleibt immer 16:9 und unbeschnitten. Freie Fläche zeigt die weitergezeichnete Landschaft; dort liegen oben Pillen, Band und Vorschau, unten die Fähigkeiten. Bei Handys quer schweben Pillen und Band über dem Feld.
- „Noch N“ ist aus Zeitfortschritt und Ballons auf dem Feld gerechnet, weil die Simulation keinen genauen Zähler liefert (Wunsch 1 in `docs/ui-wuensche-an-sim.md`).
- Ohne offenes Seitenpanel steht das Band in der Mitte; mit Panel rückt es in den freien Teil, damit Runde, Menü und Vorschau sichtbar bleiben. Auf dem Handy quer macht die Vorschau dem Panel so lange Platz.
- Gefunden und behoben: Eine Meldung über dem Feld fing den Tipp zum Setzen ab. Meldungen ohne Aktion sind jetzt tippdurchlässig.
- Die Start-Taste „atmet“ über einen Lichtschein statt über ihre Größe, damit die Tippfläche ruhig bleibt.
- Messregel „Überlauf“ zählt Zierrat (Abzeichen, Ranken, Schein), der absichtlich über den Rand steht, nicht mehr mit. Die Vorher-Zahlen in der Bestandsaufnahme sind mit der alten, strengeren Regel gemessen.

**Phase 4**

- Gefunden und behoben (aus Phase 1): Die Bausteine wurden nach `style.css` geladen und überschrieben dort Breite und Abstände von Einstellungen, Info, Profil und Werkbuch; die Grundregel der Reiter fehlte. Reihenfolge jetzt Tokens → Bausteine → Bildschirme, ein Test hält sie fest.
- Gefunden und behoben (älter): Dialoge konnten auf Handys höher als der Bildschirm werden.
- Fortsetzen fragt nur bei Spielständen nach, die älter als 7 Tage sind.
- Die drei App-Symbole sind die einzigen Bilddateien im Projekt. `tools/ui/app-icons.mjs` zeichnet sie aus dem eigenen Logo, der Originalitätstest lässt genau diese drei zu.
- Gefunden und behoben: Auf dem iPhone SE lag die Tutorial-Karte unter Pillen und Vorschau, „Weiter“ war nicht antippbar. Die Karte liegt jetzt über dem HUD, hat auf schmalen Geräten die Knöpfe unter dem Text, macht beim Setzen Platz und rückt auf Tablets aus dem Feld. Der Leuchtring liegt über der Bauleiste statt darunter.
- Neue Spieler lösen beim ersten Start kein Speichern mehr aus. Sonst käme bei vollem Speicher die Fehlermeldung, bevor sie etwas getan haben.
- Gefunden und behoben (aus Teil 1): `packages/client/public/` mit den Schriftdateien stand unter der Ignorier-Regel `public/` und war nie im Repo. Live lieferte der Server die Schrift nur noch als Rest des ersten Deploys aus. Der Ordner ist jetzt eingecheckt, ein Test prüft es.

**Phase 5**

- Die ausführliche Statistik ist vollständig erhalten, liegt jetzt aber hinter „Statistik“ (`screens/statistik.ts`). Dort stehen auch die Rechnung zu den XP und „Teilen“.
- „So klappt es besser“ rechnet nur mit dem Partiebericht (`besserTipp` in `game/matchFacts.ts`): zuerst die Eigenschaft, die am meisten Leben gekostet hat (Tarnung, Flieger, Immunität, Zeppelin), sonst Zahl der Türme, Upgrades oder liegen gebliebene Bananen. Vorgeschlagen werden nur freigeschaltete Türme, Pfad und Stufe kommen aus den Turmdaten.
- Ist die Statistik offen, wartet die Level-Up-Bühne, bis sie wieder zu ist.
- Freischaltungen vor dem Endbildschirm (Tutorial) zeigen die kleine Fassung am unteren Rand des Felds, ohne Dimmen und tippdurchlässig.
- Gefunden und behoben: Turmbilder in Werkbuch, Profil und Endbildschirm waren oben abgeschnitten (Hüte, Antennen). `towerIconUrl` misst jetzt den Umriss und passt die ganze Figur ein.
- Dev-Ansichten ohne lange Partie: `?ui-katalog=sieg`, `sieg-schwer`, `sieg-klein`, `niederlage`, `aufgegeben`, `koop`, `statistik`.
- Messung (7 Bildschirmgrößen, 49 Bilder): Schrift, Tippflächen, Kontrast und Überlauf ohne Befund. Die gedrehten Lichtstrahlen hinter „Geschafft!“ zählen als Zierrat.

**Phase 6**

- Die Turmseite steht in `screens/turmseite.ts`, die Regeln dazu in `styles/buch.css`. Einstellungen, Info und Pause teilen sich `styles/fenster.css`, Koop-Einstieg und Lobby `styles/koop.css`. `style.css` ist dadurch rund 250 Zeilen kürzer.
- Antippen eines Upgrades zeigt die Blase und stellt Bild und Werte auf dieses Upgrade um (die Vorschau gab es schon). Gedrückthalten und Überfahren mit der Maus zeigen nur die Blase.
- Auf dem Handy im Hochformat ist der Baum gestürzt: drei Spalten (A, B, C) mit fünf Zeilen. Fünf Spalten zu 88 px passen dort nicht.
- Gefunden und behoben: Nach jeder Änderung in den Einstellungen war der Tastatur-Fokus weg, und Esc reagierte nicht mehr. Fokus und Rollposition bleiben jetzt, Esc gilt am ganzen Fenster.
- Gefunden und behoben: Nach „Alles löschen“ erschien im Menü „Neu in dieser Version“.
- Gefunden und behoben (Phase 5): Der Knopf des Entwicklermenüs (`?debug=1`) lag auf der Level-Up-Bühne über „Weiter“.
- „Los geht’s“ und „Bereit“ bleiben am unteren Rand stehen, auch wenn die Lobby höher ist als der Bildschirm.
- Messung (8 Bildschirmgrößen, 193 Bilder): Schrift, Tippflächen und Kontrast ohne Befund. Überlauf: 2 px im Hauptmenü auf dem Handy hoch, kommt in Phase 7.

**Phase 7**

- Pfeiltasten springen räumlich zum nächsten Ziel in der gedrückten Richtung. In Textfeldern verlässt der Pfeil das Feld erst am Anfang oder Ende des Texts. Der Test läuft mit echten Tastendrücken durch sechs Bildschirme und verlangt, dass jede Taste erreichbar ist.
- Der rote Bildrand bei Treffern hängt an „Bildschirmwackeln“. Dort steht jetzt ein Hinweis dazu.
- Gefunden und behoben: Drei Bewegungen (Hinweiskarte, gesperrte Karte, Ranka in der Koop-Lobby) waren seit Phase 2 ohne Definition und liefen nicht. Ein Test vergleicht jetzt benutzte und definierte Bewegungen.
- Gefunden und behoben: Turmbilder in Bauleiste, Panel und Fähigkeiten-Leiste waren an Hut und Werkzeug abgeschnitten (`turmBild` passt die ganze Figur ein). Das Runden-Banner lag bei offenem Panel halb auf dem Panel.
- Gefunden und behoben: Unter „Bewegungen reduzieren“ hüpfte die Bananenzahl weiter, und Karten schoben sich beim Überfahren.
- Gefunden und behoben (seit Phase 2): Auf dem Handy lagen Rundenvorschau, Sprechblase und Meldungen über Bananen und Geldsack und fingen den Tipp ab; eine Meldung öffnete dabei sogar das Werkbuch. Der Tipp sammelt jetzt zuerst (`sammelVorrang` in `session.ts`). `tests/bananen/bedienung.mjs` lief danach sechsmal hintereinander grün.
- Der Überlauf von 2 px im Hauptmenü (Handy hoch, offen aus Phase 6) kam vom Lichtschein hinter dem Logo und ist weg.
- Messung (8 Bildschirmgrößen, 291 Bilder): Überlauf, Tippflächen, Schrift und Kontrast ohne Befund. Neu in der Messregel: Ein leerer Hintergrund ohne Inhalt (Lichtstrahlen am Endbildschirm) darf beschnitten sein.
- Hilfen (UI-Größe „Sehr groß“, hoher Kontrast, Farbenblind-Modus, reduzierte Bewegung zusammen): 23 Bildschirme auf 6 Größen ohne Befund.

Leistung mit offenem Panel und rund 200 Ballons (M01 Leicht, Runde 30, `?startwert=7`):

| Gerät | CPU | Rechenzeit je Bild | Budget | Bilder/s im Container |
|---|---|---|---|---|
| iPad quer | 4× gedrosselt | 18,9 ms | 33,3 ms (30 Bilder/s) | 15 |
| Desktop 1440 | ohne Drossel | 2,9 ms | 16,7 ms (60 Bilder/s) | 49 |

Rechenzeit heißt Skript, Stile und Layout. Der Container zeichnet ohne Grafikkarte, deshalb liegt seine Bildrate unter dem Ziel. **Die 60 und 30 Bilder/s sind damit nicht auf echten Geräten belegt**; das bleibt ein offener Punkt für das iPad.

**Phase 9**

- Gefunden und behoben: Auf dem iPad im Hochformat schnitt die Spieler-Pille im Koop die Latenz ab, sobald sie dreistellig war. Die Pille ist jetzt breiter, Rankas Sprechblase rückt daneben. Geprüft mit fünfstelligen Bananen und 288 ms auf iPad hoch und quer.
- Der Leistungstest zählt die Ballons jetzt jede Sekunde und nennt Mittel, kleinsten und größten Wert. Vorher zählte er nur am Anfang und am Ende und schlug fehl, wenn gerade ein paar Ballons geplatzt waren.
