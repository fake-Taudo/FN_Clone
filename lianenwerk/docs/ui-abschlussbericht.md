# UI-Überarbeitung · Abschlussbericht (Teil 4)

Stand 22.12.2026 · Branch `ui-overhaul` (von `bananen-system`) · Vergleichsstand für „nichts an der Simulation geändert“: `181aef3`, der letzte Commit von Teil 3

## Kernpunkte

- **Die ganze Oberfläche ist neu geordnet:** Hauptmenü, Kartenwahl, HUD, Bauleiste, Turm-Panel, Werkbuch, Pause, Einstellungen, Koop, Sieg, Niederlage und Level-Up.
- **Das iPad im Hochformat ist spielbar.** Vorher hielt die Partie dort an und bat darum, das Gerät zu drehen.
- **Messung auf 8 Bildschirmgrößen:** 291 Bildschirme ohne Überlauf, ohne zu kleine Tippflächen, ohne zu kleine Schrift und ohne schwachen Kontrast. Die ganze Abnahme: 152 Prüfungen grün, 0 rot.
- **Simulation, Spieldaten und Server sind unverändert.** Eine Regression gegen den alten Stand ist bit-identisch.
- **Offen für dich:** Bildrate auf deinem iPad messen, die Checkliste unten durchgehen, über Tagesbelohnung und Merge entscheiden.

## 1. Was gebaut wurde

| Phase | Ergebnis |
|---|---|
| 0 · Bestandsaufnahme | B1 bis B18 am Code und an 228 Vorher-Bildern geprüft, Messskript geschrieben. `docs/ui-bestandsaufnahme.md` |
| 1 · Fundament | Farben, Abstände und Schriftgrößen an einer Stelle, wiederverwendbare Bausteine, vier Layout-Klassen (quer, Desktop, Handy, Hochformat). Ansicht aller Bausteine unter `?ui-katalog` |
| 2 · HUD und Bauleiste | Rundenband mit Fortschritt und „Nächste Runde: 42 Ballons“, alle Türme ohne Kategorie-Wechsel erreichbar, Start-Gruppe mit Los, Vorlauf und Auto, Dock im Hochformat |
| 3 · Turm-Panel | Seitenpanel oder Blatt von unten, je Pfad eine große Zeile mit Punkten, Preis und Grund der Sperre. Verkaufen fragt „Sicher?“ |
| 4 · Hauptmenü und Karten | Lesbares Logo, „Spielen“ in der Mitte, Fortsetzen mit Kartenbild, Level mit XP-Anzeige, Kartenwahl mit Filtern und Medaillen, als Web-App installierbar |
| 5 · Endbildschirme und Profil | Medaille, sechs Kennzahlen, XP-Balken und Level-Up-Bühne, nach einer Niederlage „So klappt es besser“. Die ausführliche Statistik liegt hinter einer eigenen Taste |
| 6 · Werkbuch, Pause, Einstellungen, Koop | Upgrade-Baum 3 × 5 mit Regel-Erklärung, „Alles löschen“ in einem eigenen Fenster mit Halten, Koop-Einstieg mit sechs Code-Feldern |
| 7 · Feinschliff | Vibration und Töne, Pfeiltasten in allen Menüs, „Bewegungen reduzieren“ überall, UI-Größe „Sehr groß“, weniger Rechenzeit je Bild |
| 8 · Tagesbelohnung | **Nicht gebaut**, siehe Abschnitt 8 |
| 9 · QA | Automatische Abnahme mit einem Befehl: `npm run test:abnahme` |

## 2. Befunde B1 bis B18

**16 bestätigt und behoben:** B1 bis B3, B5 bis B15, B17, B18.

- **B4 (Feld fast quadratisch) war anders als beschrieben.** Das Feld ist immer 16:9. Im Hochformat war gar kein Feld zu sehen, nur die Bitte zum Drehen. Statt eines anderen Ausschnitts gibt es dort jetzt ein eigenes Layout. Freie Fläche zeigt die weitergezeichnete Landschaft statt leerer Streifen.
- **B16 (Web-App) stimmte teilweise.** Die Angaben für Apple-Geräte gab es schon, Manifest und Symbole fehlten. Beides ist da.

Verworfen wurde kein Befund.

## 3. Annahmen und Abweichungen

1. **Das Spielfeld bleibt 16:9 und wird nie beschnitten.** Ein anderes Format hätte die Karten und damit die Simulation geändert.
2. **„Noch 25“ ist berechnet, nicht gezählt.** Die Simulation liefert keinen genauen Zähler. Mitten in der Runde kann die Zahl um wenige Ballons abweichen.
3. **Nach einem Sieg gibt es weiter einen Weg ins Hauptmenü,** als kleine Haus-Taste. Der Auftrag nennt dort nur Weiter, Nochmal und Statistik.
4. **Der Upgrade-Baum hat auf dem Handy im Hochformat drei Spalten statt fünf.** Fünf passen dort nicht mit 48 px Tippfläche.
5. **Alle 15 Upgrades sind im Werkbuch sichtbar.** Eine Entdeckungslogik für einzelne Upgrades gab es nie. Gesperrte Türme bleiben Silhouetten.
6. **„Schriftgröße“ heißt jetzt „UI-Größe“** und hat eine Stufe mehr. Alte Einstellungen gelten weiter.
7. **Drei App-Symbole sind PNG-Dateien.** iOS nimmt für den Home-Bildschirm kein SVG. Sie sind aus dem eigenen Logo gezeichnet und die einzigen Bilddateien im Spiel. Der Originalitätstest lässt genau diese drei zu.
8. **Der rote Bildrand bei Treffern hängt an „Bildschirmwackeln“** und lässt sich dort abschalten.
9. **Das Schema der Textdatei kennt drei neue Spruchlisten** (Sieg je Medaille). Sonst ist unter `data/` nur die Textdatei geändert.

### Nebenbei gefundene Fehler, alle behoben

- Der Ordner mit den Schriftdateien war nie im Repo. Die Live-Seite lieferte sie nur als Rest des ersten Deploys aus.
- Auf dem iPhone SE ließ sich „Weiter“ im Tutorial nicht antippen.
- Auf dem Handy fingen Vorschau, Sprechblase und Meldungen den Tipp auf Bananen ab.
- In den Einstellungen ging nach jeder Änderung der Tastatur-Fokus verloren, Esc reagierte nicht mehr.
- Turmbilder waren an Hut und Werkzeug abgeschnitten.
- Im Koop schnitt die Spieler-Pille auf dem iPad im Hochformat eine dreistellige Latenz ab.

## 4. Geänderte und neue Dateien

- **Texte:** `data/texts.de.json` und sein Schema.
- **Stile, neu:** `styles/tokens.css`, `komponenten.css`, `partie.css`, `menue.css`, `ende.css`, `fenster.css`, `buch.css`, `koop.css`. `style.css` ist entsprechend kürzer.
- **Client, neu:** `tokens.ts`, `ui/komponenten.ts`, `layout.ts`, `levelUp.ts`, `haptik.ts`, `pfeiltasten.ts`, `screens/turmseite.ts`, `statistik.ts`, `uiKatalog.ts`, `endKatalog.ts`, `render/map/rand.ts`.
- **Client, geändert:** alle Bildschirme unter `screens/`, HUD, Bauleiste, Turm-Panel, Koop-Leiste, Ranka, `game/session.ts`, Klangkatalog.
- **Web-App, neu:** `public/manifest.webmanifest`, drei Symbole, dazu die Schriftdateien.
- **Tests, neu:** alles unter `tests/ui/` (Abnahme, Funktionsdurchlauf, Messung, Eingabe, Leistung, 65 Unit-Tests).
- **Tests, angepasst:** Browser-Tests an das neue Layout, `originality.test.ts` (App-Symbole), `texts.test.ts`.

## 5. Screenshots

- Vorher: `docs/ui-screens/vorher` (228 Bilder)
- Nachher: `docs/ui-screens/nachher` (291 Bilder auf 8 Größen)

## 6. Testergebnis

`npm run test:abnahme` · Einzelheiten in `docs/ui-screens/check-ui.json`

**152 Prüfungen grün, 0 rot** (rund 10 Minuten, ohne Mensch).

| Prüfung aus Kapitel 12 | Ergebnis |
|---|---|
| 1 Kein Überlauf, nichts abgeschnitten | 0 Funde auf 291 Bildschirmen |
| 2 Tippflächen mindestens 48 × 48 px | 0 Funde |
| 3 Schrift mindestens 14 px | 0 Funde |
| 4 Kontrast mindestens 4,5 : 1 | 0 Funde |
| 5 Keine Konsolenfehler, keine fehlenden Bilder | 0 Funde |
| 6 Pfadfarben in Panel, Werkbuch und Katalog gleich | grün, überall aus derselben CSS-Variablen |
| 7 Simulation, Daten, Server, Protokoll unverändert | grün, außer den Texten keine Änderung seit dem Ende von Teil 3 |
| 8 Vorhandene Tests | 520 von 520 grün, Simulation bit-identisch |
| Funktionsdurchlauf (Anhang A) | 93 Schritte grün auf iPad quer, iPad hoch, Desktop und Handy quer |
| Tastatur, Drehen, Ziehen, Anzeigehilfen | 38 Prüfungen grün |

Punkt 7 vergleicht mit dem Ende von Teil 3 statt mit „main“. Gegen „main“ stünden dort auch die gewollten Änderungen aus Teil 2 und 3. Zwei ältere Unit-Tests sind angepasst: `originality.test.ts` (erlaubt die drei App-Symbole) und `texts.test.ts` (Mindestzahl der Sprüche jetzt 110 statt 80).

Zum Vergleich der Stand davor, allein auf dem iPad quer: 457 zu kleine Texte, 55 zu schwache Kontraste und 21 Überläufe. Die Überläufe sind damals etwas strenger gezählt, auch Zierrat am Rand zählte mit. Alle Größen stehen in `docs/ui-bestandsaufnahme.md`.

**Leistung** mit offenem Turm-Panel und rund 200 Ballons:

| Gerät | Rechenzeit je Bild | Budget |
|---|---|---|
| iPad quer, CPU 4× gedrosselt | 10 bis 19 ms (mehrere Läufe) | 33,3 ms |
| Desktop 1440, ohne Drossel | 2,5 bis 3,3 ms | 16,7 ms |

Gemessen ist die Rechenzeit für Skript, Stile und Layout. **Die geforderten 30 und 60 Bilder/s sind damit nicht belegt:** Dieser Rechner zeichnet ohne Grafikkarte und erreicht deshalb nur 15 bis 24 (iPad) und 41 bis 55 (Desktop) Bilder/s.

## 7. Wünsche an die Simulation

1. **Zahl der Ballons, die in dieser Runde noch kommen.** Damit wäre „Noch 25“ exakt.
2. **Kennzeichen am Erscheinen eines Ballons:** aus dem Rundenplan oder Kind eines geplatzten Ballons.

Ausführlich in `docs/ui-wuensche-an-sim.md`.

## 8. Offene Punkte und Empfehlungen

- **Bildrate auf echten Geräten:** Öffne das Spiel auf dem iPad mit `?perf=1` und spiele eine Runde ab 30. Die Anzeige sollte über 30 Bilder/s bleiben.
- **Tagesbelohnung:** Der Auftrag erlaubt sie erst nach deiner Abnahme von Phase 1 bis 7. Bis dahin zeigt die Truhe im Hauptmenü einen Tipp. Sag Bescheid, wenn ich sie bauen soll.
- **Vibration:** iPhones und iPads unterstützen sie im Browser nicht. Auf Android ist sie nur im Code geprüft, nicht auf einem Gerät.
- **Web-App auf dem Home-Bildschirm** und die Safari-Leisten sind nur nachgestellt, nicht auf einem iPad geprüft.

## 9. Branch-Status

`ui-overhaul`, letzter Commit mit dem Titel „ui: phase 9 – QA und Bericht“. Der Branch enthält `ballon-umbau` und `bananen-system`. **Der Merge nach „main“ (Live-Branch `claude/keen-davinci-svrfqe`) wartet auf deine Freigabe.** Eine Vorschau-Adresse gibt es nicht, weil Render nur den Live-Branch veröffentlicht. Lokal: `npm install`, dann `npm run dev`.

### Checkliste für dich

- [ ] Im Hochformat auf dem iPad gibt es keine ungenutzten Streifen, das Dock ist gut bedienbar.
- [ ] Alle Türme sind ohne Kategorie-Wechsel erreichbar, auch die Bananenplantage mit „x / 3“.
- [ ] Die Währung heißt überall Bananen und hat das Bananen-Symbol.
- [ ] Ich sehe immer, welche Runde läuft und wie viele Ballons kommen.
- [ ] Das Turm-Panel ist groß und klar. Ich erkenne sofort, was ich kaufen kann und warum etwas gesperrt ist.
- [ ] Das Hauptmenü fühlt sich wie ein Zentrum an, das Logo ist gut lesbar.
- [ ] Sieg, Niederlage und Level-Up fühlen sich belohnend an.
- [ ] Nichts erinnert in Grafik, Form oder Text an das Referenzspiel, nur der Aufbau ist vergleichbar.
