# UI-Bestandsaufnahme (Teil 4, Phase 0)

Stand: Branch `ui-overhaul`, abgezweigt von `bananen-system`. Bilder: `docs/ui-screens/vorher` (acht Bildschirmgrößen,
235 Bilder), Messwerte je Bild: `docs/ui-screens/vorher/messung.json`.
Neu erzeugen: `node tests/ui/screens.mjs --out vorher --messen`.

## Wie die Oberfläche gebaut ist

| Bereich | Technik | Ort |
|---|---|---|
| Spielfeld, Türme, Ballons, Geist-Turm, Effekte | Canvas 2D | `render/renderer.ts` und Nachbarn |
| Leben, Bananen, Runde, Knöpfe, Vorschau, Boss-Balken | DOM über dem Canvas | `ui/hud.ts` |
| Bauleiste | DOM, rechts | `ui/buildBar.ts` |
| Turm-Panel | DOM, links oder rechts | `ui/towerPanel.ts` |
| Meldungen, Banner, Fenster | DOM | `ui/overlays.ts` |
| Menüs, Werkbuch, Profil, Statistik, Koop | DOM, je Datei ein Bildschirm | `screens/*.ts` |
| Hauptmenü-Szene und Logo | Canvas | `render/menuScene.ts`, `render/logo.ts` |
| Aussehen | eine CSS-Datei (1.409 Zeilen) mit 19 Variablen | `style.css` |
| Schrift | Fredoka, lokal gehostet, mit `swap` und `preload` | `public/fonts` |
| Texte | zentral | `data/texts.de.json` |

Kein Framework, keine UI-Bibliothek. Die leeren Flächen des HUD lassen Zeiger schon heute zum Spielfeld durch.
Schriftgrößen stehen in `rem`; `applyFontScale()` setzt die Grundgröße je nach Fenster zwischen 14 und 20 px. Auf dem
iPad und auf Handys sind es 14 px. Alles unter `1rem` liegt dort also unter der Mindestgröße.

## Messwerte vorher

| Bildschirm | Schrift unter 14 px | Tippfläche unter 48 px | Kontrast unter 4,5:1 | Überlauf |
|---|---|---|---|---|
| iPad quer | 457 | 1 | 55 | 21 |
| iPad hoch, Safari | 317 | 1 | 5 | 6 |
| iPad hoch, App | 342 | 1 | 5 | 9 |
| Desktop 1440 | 183 | 55 | 56 | 22 |
| Desktop 1920 | 73 | 54 | 54 | 23 |
| Handy quer 844 | 303 | 1 | 39 | 19 |
| Handy quer 932 | 318 | 1 | 39 | 19 |

Gezählt ist jede Stelle je Bild. Das iPad im Hochformat hat nur deshalb wenige Verstöße, weil dort keine Partie zu sehen ist.

## Befunde B1 bis B18

| Nr. | Ergebnis | Was der Code und das Bild zeigen |
|---|---|---|
| B1 Logo-Kontrast | **bestätigt** | Grüne Schrift auf grüner Lichtung, nur dunkle Kontur |
| B2 Menü ohne Hierarchie | **bestätigt** | Sieben ähnliche Knöpfe im Stapel. Einzige antippbare Figur ist Ranka |
| B3 Profil ohne XP-Balken | **bestätigt** | Chip zeigt Name und Level. Kein Hinweis auf Neues im Menü |
| B4 Spielfeld fast quadratisch | **anders als beschrieben** | Siehe unten |
| B5 Nur eine Kategorie sichtbar | **bestätigt** | Auf Touch und kleinen Bildschirmen ein Kategorie-Knopf, am PC sieben kleine Symbole ohne Text (43 px) |
| B6 Start-Taste und Vorschau ohne Beschriftung | **bestätigt** | Die Zahlen sind die Rundenvorschau: Anzahl der häufigsten Ballonarten. Vor der Runde die nächste, in der Runde die laufende |
| B7 Runde kein eigenes Element | **bestätigt** | Dritte Pille oben links, kein Fortschritt |
| B8 Vier gleiche Tasten, Tempo doppelt | **bestätigt** | Tempo oben rechts und am Start-Knopf |
| B9 Banner und Ranka unten links | **bestätigt** | Beide liegen über dem Feld, Ranka fest unten links |
| B10 Panel: kleine Texte und Punkte | **bestätigt** | Beschreibung 11 bis 13 px, Punkte 11 px. Am PC verdeckt das Panel außerdem die ganze Bauleiste |
| B11 Pfadfarben widersprechen sich | **bestätigt** | Panel und Turmgrafik türkis, orange, violett; Werkbuch grün, blau, orange-rot (`style.css:723`) |
| B12 Kein Zähler im Kopf, Sperre ohne Grund | **bestätigt** | Schichten nur in der Fußzeile. Gesperrte Zeilen zeigen „Gesperrt“, den Grund erst beim Antippen. Er lautet zudem immer „schon zwei Pfade“, auch wenn die Stufe-2-Grenze sperrt |
| B13 Werkbuch ohne Baum | **bestätigt** | 15 Karten in drei Spalten, unten abgeschnitten |
| B14 Profil sehr klein | **bestätigt** | Siegel-Tabelle mit 10 bis 12 px |
| B15 Zwei Lösch-Tasten nebeneinander | **bestätigt** | „Wirklich löschen“ ist von Anfang an sichtbar |
| B16 Web-App | **teilweise** | Die `apple-mobile-web-app`-Angaben gibt es, Manifest und Symbole fehlen |
| B17 Schrift unter 14 px | **bestätigt** | 102 verschiedene Textarten |
| B18 Sieg, Level-Up | **bestätigt** | Beide gibt es, aber ohne Medaille, ohne Belohnungsstreifen und mit sehr viel Statistik auf einmal |

### B4: Hochformat

Seit der ersten Fassung (Commit 13570d8) gilt: Ist das Fenster höher als breit, hält die Partie an und zeigt nur „Bitte Gerät
drehen“. Das Spielfeld ist dann gar nicht zu sehen. Einen fast quadratischen Ausschnitt konnte ich nicht nachstellen. Das Feld ist
immer 16:9 (1600 × 900) und wird nie beschnitten. Leere Streifen entstehen trotzdem: am PC bei 1440 × 900 oben und unten je 75 px,
weil die Bauleiste Breite nimmt.

**Folge für den Umbau:** Das Tablet-Hochformat ist kein Umordnen, sondern ein neues Layout. Bei 810 × 1010 ist ein Feld in voller
Breite 456 px hoch, bei höchstens 40 % Dock (404 px) bleiben 150 px frei. Damit dort kein leerer Streifen liegt, zeichnet der Renderer
die Landschaft der Karte über das Feld hinaus weiter. Darauf liegen dann Pillen und Rundenband, die so auch kein Spielfeld verdecken.

## Weitere Funde

- Der Boss-Balken, die Koop-Spielerleiste und Hinweiskarten sitzen alle oben in der Mitte, wo künftig das Rundenband ist.
- Tests und Werkzeuge suchen Elemente über Klassennamen (`.bb-item`, `.go-btn`, `.pill-kerne`, `.tp-up` …). Diese Namen bleiben.
- Das Tutorial zeigt auf Elemente über dieselben Klassen; die neuen Orte müssen dort mitziehen.
