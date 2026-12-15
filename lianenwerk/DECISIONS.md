# Entscheidungen

Jede wichtige Entscheidung mit Datum, Frage, Entscheidung und kurzer Begründung.

## 2026-12-15 · Wo liegt das Projekt?

**Entscheidung:** Lianenwerk entsteht im Ordner `lianenwerk/` dieses Repositorys. Das bestehende Spiel „Ares Outpost“ im Wurzelordner bleibt unverändert.
**Begründung:** Der Master-Prompt sieht ohnehin einen Projektordner `/lianenwerk` vor. So stören sich beide Projekte nicht, und Render baut über `rootDir` nur bei Änderungen in diesem Ordner neu.

## 2026-12-15 · Wie lässt sich der Fortschritt verfolgen?

**Entscheidung:** Eine eigene Render Static Site („lianenwerk“) baut bei jedem Push auf den Entwicklungs-Branch automatisch neu. Sie zeigt die zehn Phasen aus Kapitel 20 mit Aufgaben, Inhaltszähler (Türme, Upgrades, Karten …), Testergebnis, die Ziellinie (Definition of Done) und ein Protokoll. Quelle ist `progress.json`, gepflegt mit `node tools/progress.mjs`.
**Begründung:** Eine Static Site liegt auf dem CDN, schläft nie ein und kostet nichts. Die Seite lädt den Stand jede Minute neu, man muss also nur die Seite offen lassen.

## 2026-12-15 · Was liegt später unter welcher Adresse?

**Entscheidung:** Solange es noch keinen Client-Build gibt, zeigt `/` die Fortschrittsseite. Sobald `packages/client/dist` existiert, liegt dort das Spiel (Solo), und die Fortschrittsseite zieht nach `/fortschritt/` um. Ein Knopf „Aktuellen Stand spielen“ erscheint dann automatisch. Der Koop-Server kommt in Phase 7 als Render Web Service dazu; die genaue Aufteilung wird dort festgehalten.
**Begründung:** Eine Adresse für alles, und das Solo-Spiel bleibt ohne Server spielbar (Kapitel 3.1).

## 2026-12-15 · Schrift

**Entscheidung:** Fredoka (SIL Open Font License) liegt lokal als WOFF2 (Latin-Teilmenge, Schnitte 400–700) bei, Quelle `@fontsource/fredoka` 5.3.1. Lizenztext in `site/fonts/OFL.txt`.
**Begründung:** Kapitel 1.3 verlangt Fredoka lokal statt von einem fremden Server. Die Latin-Teilmenge enthält Umlaute, ß und deutsche Anführungszeichen.

## 2026-12-15 · Projektstruktur und Werkzeuge

**Entscheidung:** TypeScript (strikt), ein gemeinsames `package.json` für `packages/sim`, `packages/client` und `packages/server` (keine npm-Workspaces, Pfad-Aliasse `@sim/*` und `@data/*`). Client mit Vite, Tests mit Vitest, Server später mit tsx/esbuild.
**Begründung:** Eine Abhängigkeitsliste statt drei hält den Render-Build schlicht. Die Simulation bleibt trotzdem streng getrennt: `packages/sim` importiert nichts aus Client oder Server und kein DOM.

## 2026-12-15 · Simulationsmodell

**Entscheidung:** Fester Tick 1/60 s, Akkumulator mit höchstens 6 Ticks pro Schritt, Zufall nur über mulberry32 mit Seeds aus Karte, Modus, Lauf-Seed und Runde (getrennte Generatoren für Wellen und Kampf). Der Client schickt nur Befehle (`place`, `upgrade`, `sell`, …) und bekommt Snapshots als Typed Arrays. Solo läuft die Simulation im Web Worker, im Koop auf dem Server, beide über dieselbe `SimHost`-Klasse.
**Begründung:** Gleicher Code für Solo und Koop (3.1), deterministisch testbar, und der Worker hält das Rendering flüssig.

## 2026-12-15 · Einzelregeln, die das Dokument offenlässt

- **Kinder erben Modifikatoren** (getarnte Rostlinge bleiben getarnt usw.), Kinder von Wächtern und Bossen erben keine. Der GP-Aufschlag der Modifikatoren gilt ohnehin für den Typ inklusive Kinder.
- **Gerade Geschosse treffen alles, womit sie zusammenstoßen**, auch Getarnte. Tarnung verhindert nur das Anvisieren (6.4).
- **Säure-Bonus und Kommazahlen:** Prozentboni (Verätzt) werden pro Rostling als Bruchteil mitgeführt und ab einem vollen Punkt als +1 ausgezahlt, damit Schaden ganzzahlig und deterministisch bleibt.
- **Gruppenanteile** bei nur zwei Gruppen können nicht beide zwischen 10 und 40 % liegen. Jede Gruppe zieht einen Rohanteil zwischen 10 und 40 %, danach wird normiert.
- **Budgettreue:** Jede Gruppe wird am Ende auf ±3 % ihres Budgets nachjustiert (Überzählige entfernen, Lücken mit dem günstigsten Rostling füllen). Der Test prüft ±5 % für alle Runden aller Modi.
- **Spezialrunde 5:** Zu diesem Zeitpunkt gibt es noch keine der fünf Familien. Dann fallen 70 % des Budgets auf den neuesten Rostling-Typ („Schwarm“).

## 2026-12-15 · T01 Feuerrate 1,6 statt 1,4

**Entscheidung:** Der Schleuder-Späher feuert 1,6 statt 1,4 Mal pro Sekunde (Geschosstempo 15 Zellen/s).
**Begründung:** Der Einstiegstest (8.6) verlangt, dass 2 × T01 plus ein erstes Upgrade die Runden 1–5 ohne Lebensverlust schaffen. Mit 1,4 ging in 8 von 40 Seeds Runde 5 schief, mit 1,6 und B1 in keinem. Der Wert liegt in `data/towers.json` und wird in Phase 10 mit dem Simulator weiter kalibriert.

## 2026-12-15 · Renderer und Aufteilung Worker/Hauptthread

**Entscheidung:** Zwei gestapelte Canvas-Ebenen plus DOM-Oberfläche. Die Hintergrund-Ebene (Boden, Wege, Deko, Hindernisse) wird nur neu gezeichnet, wenn sich Größe oder entfernte Hindernisse ändern. Die dynamische Ebene zeichnet Türme, Rostlinge, Bäume und Herzbaum nach y sortiert (damit Figuren hinter Baumkronen verschwinden), danach Geschosse und Effekte. Rostlinge werden pro Maßstab einmal als Sprites vorgerendert (4 Frames plus weißer Treffer-Blitz, gespiegelt je Laufrichtung). Türme werden live gezeichnet, weil Zielwinkel, Atmen und Upgrade-Animationen sich ständig ändern. Die Simulation läuft im Worker; der Hauptthread schickt pro Frame die vergangene Zeit und bekommt einen Snapshot zurück (Ping-Pong). Zwischen Snapshots werden Rostlinge und Geschosse mit Richtung und Tempo fortgeschrieben (höchstens 3 Ticks), damit auch 120-Hz-Bildschirme flüssig laufen. Snapshots tragen dafür das Geschosstempo mit (`PR_STRIDE` 6).
**Begründung:** Kapitel 3.2 empfiehlt mehrere Ebenen und vorgerenderte Sprites. Getrennte Ebenen für Türme und Gegner würden die y-Sortierung brechen; Türme und Gegner teilen sich deshalb eine Ebene. Partikel laufen in einem festen Pool mit 2000 Plätzen (3.4).

## 2026-12-15 · Darstellungsgröße der Figuren

**Entscheidung:** Rostlinge werden 1,45-mal, Türme 1,25-mal so groß gezeichnet wie ihr Kollisions- bzw. Fußabdruck-Radius.
**Begründung:** Mit exakter Größe war ein R01 auf einem 1280-px-Bildschirm nur etwa 10 px groß und kaum lesbar. Regeln und Abstände in der Simulation bleiben unverändert.

## 2026-12-15 · Automatische Qualität (vorläufig)

**Entscheidung:** Startauflösung ist die Pixeldichte des Geräts, höchstens 3. Liegt die Bildrate 3 Sekunden unter 40 FPS, sinkt die Auflösung stufenweise (3 → 2 → 1,5 → 1) und die Partikelmenge um 30 %. Die Einstellung „Grafik“ mit Abschalter kommt in Phase 5.
**Begründung:** Kapitel 3.3/3.4. Die dynamische Ebene wird jedes Frame komplett gezeichnet; auf schwachen Handys ist die Pixelmenge der größte Hebel.

## 2026-12-15 · Turm-Panel: Pfade als Zeilen

**Entscheidung:** Die drei Pfade stehen im Panel als Zeilen untereinander (Pfadfarbe als Rand, 5 Stufen-Punkte, darunter ein großer Kaufknopf mit Name und Preis). Darunter zeigt eine Vorschau die Wertänderung des Upgrades unter dem Zeiger bzw. des ersten kaufbaren.
**Begründung:** 13.2 nennt Spalten. In einem Seitenpanel auf dem Handy (≈ 300 px breit) wären drei Spalten mit Kaufknopf schmaler als die 48-px-Tippfläche. Zeilen erfüllen dieselbe Funktion (Kette aus 5 Stufen pro Pfad, gekauft gefüllt, nächste leuchtend, gesperrt mit Schloss).

## 2026-12-15 · Datenvalidierung mit ajv

**Entscheidung:** JSON-Schemas (Draft 07) liegen in `data/schemas/`, geprüft mit `ajv` (nur Entwicklungsabhängigkeit, nicht im Spiel). `tools/validate-data.ts` prüft zusätzlich eindeutige IDs, Upgrade-Reihenfolge, Kinder-Referenzen und -Zyklen, Boss-Phasen, Modi und nur solche Spezialverhalten, Flags und Fähigkeits-Wirkungen, die die Simulation kennt (`KNOWN_SPEZIAL`, `KNOWN_FLAGS`, `KNOWN_ABILITY_EFFECTS`).
**Begründung:** 19.1 Nr. 3. Ein eigener Schema-Prüfer wäre mehr Code mit mehr Fehlerquellen; ajv ist der Standard.

## 2026-12-15 · Kartenvalidierung und Umbau von M01

**Entscheidung:** `tools/validate-maps.ts` prüft die Regeln aus 10.1/10.4. Gezählt werden Bauplätze bei stehenden Hindernissen (strenger als nötig). M01 wurde dafür umgebaut: statt drei weiter Bahnen schlängelt sich der Weg jetzt in fünf Bahnen mit etwa 5,5 Zellen Abstand (77,9 Zellen Weg, 53 % bebaubar, 51 Bauplätze mit ≥ 12 Zellen Weg in Reichweite 4).
**Begründung:** Mit den alten, 7,5 Zellen breiten Kehren deckte nur ein einziger Platz 12 Zellen Weg ab; verlangt sind 25. Die Hindernisse sitzen jetzt bewusst in den Kehren, wo sich Wegräumen lohnt.

## 2026-12-15 · Schriften im Spiel

**Entscheidung:** Die `@font-face`-Regeln stehen direkt in `packages/client/index.html` und zeigen relativ auf `fonts/` (aus `public/`), damit Vite die Pfade nicht umschreibt und die vorab geladene 600er-Schrift nicht doppelt geladen wird.
