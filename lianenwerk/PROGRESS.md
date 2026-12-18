# Fortschritt

Live-Ansicht: siehe Fortschrittsseite auf Render (Adresse in `README.md`). Maschinenlesbarer Stand: `progress.json`.

## Phase 1 · Fundament (fertig)

- 2026-12-15: Fortschrittsseite angelegt (`site/`, `tools/build-site.mjs`, `tools/progress.mjs`). Lokal gebaut und auf Desktop (1280 px) und iPhone 13 geprüft, keine Konsolenfehler.
- 2026-12-15: Simulationskern (Weg, Rostlinge, Schaden, Hüllen, Kinder, Wellen-Generator, Wirtschaft, 5/2/0-Regel) mit Tests.
- 2026-12-15: Client: Ladebildschirm, Spielfeld mit Hintergrund-Ebene (Boden, Weg-Rinne, Deko, Hindernisse, Herzbaum) und dynamischer Ebene, vorgerenderte Rostling-Sprites, Partikel und schwebende Kerne, HUD (Leben, Kerne, Runde, Pause, Vorlauf, Auto-Start, Info, Los!-Knopf mit Rundenvorschau), Bauleiste, Platzieren per Ziehen oder Tippen mit Geist-Turm und Kurzgrund, Turm-Panel (Zielmodi, Pfade A/B/C, Vorschau, Verkaufen, Fähigkeit), Hindernisse wegräumen, Fähigkeiten-Leiste, Tastenkürzel aus Anhang B, Pause, Sieg/Niederlage, Hinweis „Bitte Gerät drehen“.
- 2026-12-15: Datenformate mit JSON-Schemas (`data/schemas/`), `npm run validate` und `npm run validate:maps`. M01 für die Bauplatz-Regel umgebaut.
- 2026-12-15: Geprüft mit Playwright: Desktop 1280 × 720 und iPhone 13 quer (Ziehen, Tippen, Panel, Hochformat-Hinweis). Durchspiel über die Oberfläche: 2 × T01 + B1 schaffen Runde 1–6 ohne Lebensverlust, keine Konsolenfehler.
- Tests: 33/33 grün (Sim, Wellen, Balance-Formeln, Daten, Karten).

## Phase 2 · Systeme (fertig)

- 2026-12-15: Simulation in Module aufgeteilt (`combat`, `enemyAI`, `towerAI`, `projectiles`, `abilities`), feste Tick-Reihenfolge.
- 2026-12-15: Alle Statuseffekte aus 6.6:
  - Verlangsamt, Eingefroren (Zerbrechen, Auftausperre), Brennend, Säure (Rostfraß bei 3 Stapeln), Verwurzelt, Gehackt, Markiert, Klebrig, Geschwächt.
  - Rückstoß, Halt, Zurück, Rückwärts, Enthüllen, Aura- und Sprungsperre.
  - Immunitäten, Resistenzen, Dämpfung; Statusfaktoren für Wächter und Bosse.
- 2026-12-15: Tarnung und Erkennung (inkl. Markierte sehen), Flieger, Zielmodi:
  - Erster, Letzter, Stärkster, Nächster, Manuell.
  - Minenmodi: Weit vorn, Nah am Turm, Verstreut.
- 2026-12-15: Angriffsarten: Hitscan mit Kettenblitz, Geradlinig, Verfolgend, Wurf mit Zonen, Prallend, Strahl, Puls, Kegel, Minen, Drohnen, Aura.
- 2026-12-15: Unterstützer-Buffs mit Stapelregeln, Turm-Felder, Ablenker (R22).
- 2026-12-15: Rostling-Fähigkeiten R19–R27: Reparatur, Schild, Tarn-Aura, Magnet, Sprung, Schwarmmutter, Funkstörung, Schaltmeister.
- 2026-12-15: Wächter W1–W4 und Bosse B1–B4 mit Phasen, Unverwundbarkeit beim Phasenwechsel, Kokon, Rotation, Kernschmelze und Turm-Betäubung.
- 2026-12-15: Fähigkeiten-Framework:
  - 10 Wirkungsarten; Freischaltung ab Stufe 4.
  - Hauptpfad B senkt die Abklingzeit, Hauptpfad C verlängert Dauer bzw. Radius.
  - Zielpunkt-Wahl im Client.
- 2026-12-15: Wirtschaft:
  - Beute an den Verursacher oder geteilt; Kerne-Boni, Rabatte, Verkaufsbonus.
  - Herzbaum-Pflege: Schild, Heilung, Maximum.
  - Weichen werden reihum verteilt, Restweg über Mündungen.
- 2026-12-15: Client zeigt die neuen Systeme:
  - Zonen, Minen, Drohnen, Strahlen, Wurfbögen, Kettenblitze, Pulse, Explosionen und Eisscherben.
  - Sprünge, Betäubungssterne, Statussymbole.
  - Boss-Leiste mit Phasenmarken und Immunitäten, Banner für Phasen und Bosse.
  - Zielmodi je Turm, Fadenkreuz für Fähigkeiten mit Zielpunkt und den manuellen Modus.
- 2026-12-15: Geprüft im Browser (Playwright, 1280 × 720): Runde 1–6 auf M01 ohne Konsolenfehler.
- Tests: 93/93 grün. Neu sind 55 Systemtests, 4 Snapshot-Tests und ein Dauerlauf über 60 Runden (etwa 0,02 ms pro Tick).

## Phase 3 · Türme (fertig)

- 2026-12-15: Alle 27 Türme T01–T27 in `data/towers.json`:
  - Grundwerte, 405 Upgrades (Name, Text ≤ 90 Zeichen, Icon, Optik, Sound).
  - Je Turm eine Fähigkeit, eine 1-Satz-Beschreibung, 3 Platzierungs-Sprüche und ein Verkaufs-Spruch.
- 2026-12-15: Spezialverhalten aus Kapitel 9 in der Simulation:
  - Globaler Puls, Durchschuss, Blitznetz, Tesla-Netz, Randsprung, Eisnadeln, Feuerlache, Glühklumpen, Auto-Zonen.
  - Drohnen-Raketen und Mutterschiff, Endlosblatt, Kettenbolzen, Finale, Funken, Zeitzünder, Regenbogen-Schadensart.
  - Treibende und doppelte Zonen, Magnet- und Doppelminen, Pilze, Reaktivstrahl, Gefrierbruch, Flächenbrand, Würgefeige, Fernsteuerung, Sporenfraß und Pilzsturm.
- 2026-12-15: Statusparameter werden pro Feld zusammengeführt. Hack wirkt auch auf Immune. Boss-Obergrenzen für Verlangsamung, Frost und Säure.
- 2026-12-15: Turm-Optik:
  - 27 Kopfschmuck-Arten, 27 Waffen mit Leerlauf- und Schussbewegung, Mündungsblitz, vier Silhouetten, Kanu und Schwimmring für Wasser-Türme.
  - 70 Requisiten als gemeinsame Icon-Sprache. Jedes gekaufte Upgrade hängt seine Requisite an den Turm: A an die Waffe, B an den Rücken, C an den Kopf.
  - Turmeigene Geschosse, Drohnen und Mutterschiff, goldener Aura-Kreis für Unterstützer.
- 2026-12-15: `data/abilities.json` (27 Fähigkeiten mit Zielart, Icon, Sound), erzeugt mit `npm run abilities` und gegen `towers.json` geprüft.
- 2026-12-15: Oberfläche:
  - Upgrade-Icons im Turm-Panel und in der Vorschau, Fähigkeits-Icon am Panel-Knopf.
  - Fähigkeiten-Leiste nach Turmart gruppiert (Taste 1–9).
  - Bauleiste mit Kategorie-Tabs; der Wasser-Tab erscheint nur auf Karten mit Wasser.
- 2026-12-15: Geprüft im Browser (Playwright, 1440 × 810): Galerie aller 27 Türme in vier Ausbaustufen, alle 70 Requisiten. Auf M01 wurden 25 Türme platziert, mit 5/2/0 ausgebaut und alle Fähigkeiten ausgelöst; Runden 1–6 liefen ohne Konsolenfehler.
- Tests: 148/148 grün. Neu sind ein Kampftest für jeden Turm in allen 6 Pfad-Kombinationen mit Fähigkeit, ein Test „jedes Upgrade ändert die Werte“, 22 Spezialtests, Requisiten-Tests und ein Test für den Abgleich von `abilities.json`.

## Phase 4 · Karten (fertig)

- 2026-12-15: Kartenmodell und Kartenregeln in der Simulation (Phase 4a):
  - Wegabschnitte: Brücke, Steg, Förderband, Eis, Treibsand, Strömung, Seilbahn (zählt als fliegend), Lava.
  - Portale (Mündung mit Teleport), Sperrflächen (Lava, Abgrund, Leere, Kluft), Inseln im Wasser, Leucht- und Kristallplatten.
  - 11 Kartenregeln mit eigener Karten-Uhr: Regen, Nebel, Schneesturm, Hitzewelle, Sturmwellen, Lavafluss, Gezeiten, Magnetkran, Leuchtturm, Laternen, Alarm.
  - Warnungen und Zustandswechsel als Ereignis `karte`; in der Bauphase ruhen alle Regeln.
- 2026-12-15: Alle 20 Karten M01–M20 in `data/maps/` (Phase 4b):
  - Wege, Weichen, Wasser, Hindernisse mit Namen und Preis, Paletten, Deko, Musikbeschreibung, Ranka-Satz und Beschreibung nach Kapitel 10.3.
  - Erzeugt mit dem deterministischen Kartengenerator `npm run maps:gen` aus den Beschreibungen in `tools/mapgen/specs*.ts`.
  - `tools/validate-maps` prüft alle Regeln aus 10.1 und 10.4 (Tabelle unten).
- 2026-12-15: Kartendarstellung je Stil (Phase 4c, `packages/client/src/render/map/`):
  - Eigener Boden, eigene Wegoberfläche und Randstimmung für alle 17 Kartenstile.
  - Wasser mit Tiefe und Ufer, im Moor schlammig mit Entengrütze. Sperrflächen: Lava, Abgrund, Himmel zwischen den Kronen, Weltraum.
  - Gezeichnete Wegabschnitte: Brücke, Steg, Eis, Treibsand, Förderband, Strömung, Lavarinne, Seilbahn. Dazu Weichenschilder, Spawn-Tore und Portalrahmen.
  - 82 Deko- und 48 Hindernisarten. Hohe Deko steht als eigene Figur zwischen Türmen und Rostlingen.
  - Höhle und Nachtmarkt sind dunkel mit Lichtlöchern um Laternen, Kristalle und Leuchtpilze. Reichweitenkreise bekommen dort einen dunklen Saum und eine helle durchgehende Linie.
  - Bewegte Ebene:
    - Laufpfeile auf Förderbändern und Strömungen, Lavafluss mit Warnlampen, Flut über den Stegen.
    - Portalwirbel, pulsierende Platten, Laternenschein, Magnetkran mit Bodenring.
    - Leuchtturm-Strahl, Regen, Nebel, Schneesturm, Hitzewelle, Sturmwellen, Alarm-Rand.
  - Rostlinge in der Seilbahn hängen in Gondeln am Seil. Rostlinge im Portal sind unsichtbar.
  - M04: Eine Zier-Seilbahn fährt zwischen den Masten.
- 2026-12-15: Kartenwahl, Regeln und Ansagen (Phase 4d):
  - Kartenwahl mit allen 20 Karten: Vorschaubild aus den Spiel-Zeichenfunktionen, Nummer, Name, Schwierigkeit, Thema. `?karte=M07` startet eine Karte direkt.
  - Ladebildschirm je Karte mit Ranka-Porträt und Ranka-Satz.
  - Danach eine Box mit Beschreibung und Besonderheit; das Spiel ruht, bis „Los geht's“ gedrückt wird.
  - Der Info-Knopf im HUD zeigt die Box erneut (mit Pause) und führt zurück zur Kartenwahl. Pause und Endbildschirm haben ebenfalls „Kartenwahl“.
  - Kartenereignisse werden angesagt: zuerst die Warnung, dann der Beginn. Ereignisse mit kurzem Zyklus (z. B. Leuchtfeuer alle 20 s) nur einmal pro Runde.
- 2026-12-15: Prüfung und Korrekturen (Phase 4e):
  - Mit Playwright geprüft, ohne Konsolenfehler:
    - alle 20 Karten in Ruhe;
    - jede zyklische Regel in Warnung und aktiv;
    - Kämpfe auf M13 (Portale) und M18 (Gondeln);
    - Ablauf Kartenwahl → Laden → Regeln → Info → Kartenwahl.
  - Korrekturen:
    - Wetter und Kran werden in der Bauphase nicht mehr gezeichnet; die Anzeige folgt jetzt der Sim.
    - M03: Der Regeltext versprach schwankende Brücken, die es nicht gibt. Neuer Text: „Über die Brücken führt nur der Weg der Rostlinge.“
    - M04: Die Masten der Zier-Seilbahn standen zu weit oben (Seil außerhalb des Bildes) und stehen jetzt tiefer.
- Tests: 230/230 grün. Neu sind 4 Tests zur Kartengrafik:
  - Jede Deko- und Hindernisart der Karten hat eine eigene Zeichnung.
  - Jeder Stil hat eine eigene Darstellung.
  - Alle Arten zeichnen ohne NaN oder negative Radien.
  - Hintergrund und bewegte Ebene laufen auf allen 20 Karten in jeder Regelphase fehlerfrei.

<!-- karten-validierung:start -->
### Kartenvalidierung (automatisch, 2026-12-15)

Grenzen: Weg 45–110 Zellen · bebaubar ≥ 18 % · ≥ 25 getrennte Bauplätze mit ≥ 12 Zellen Weg in Reichweite 4 · ≥ 6 Wasserplätze (Karten mit Wasser) · ≥ 2 Hindernisse auf starken Bauplätzen

| Karte | Name | Weg (Zellen) | bebaubar | Bauplätze | Wasserplätze | Hindernisse auf starken Plätzen | Ergebnis |
|---|---|---|---|---|---|---|---|
| M01 | Wurzelpfad | 63.4 | 57.0 % | 42 | – | 4 | ✓ |
| M02 | Lichtung der Setzlinge | 78.3 | 50.8 % | 50 | – | 3 | ✓ |
| M03 | Hängebrücken-Schlucht | 64.7 | 56.7 % | 25 | 12 | 2 | ✓ |
| M04 | Lianenwerk-Hof | 58.4 | 50.1 % | 34 | – | 3 | ✓ |
| M05 | Regenwald-Terrassen | 89.8 | 51.0 % | 47 | – | 4 | ✓ |
| M06 | Algen-Lagune | 58.6 | 55.7 % | 33 | 71 | 2 | ✓ |
| M07 | Tempel der Kabel | 80.2 | 43.6 % | 48 | – | 4 | ✓ |
| M08 | Vulkanwerk | 72.1 | 48.6 % | 46 | – | 3 | ✓ |
| M09 | Nebelmoor | 67.4 | 54.9 % | 29 | 21 | 2 | ✓ |
| M10 | Zahnradstadt | 79.0 | 50.3 % | 57 | – | 3 | ✓ |
| M11 | Schneegipfel-Observatorium | 67.2 | 50.1 % | 30 | – | 2 | ✓ |
| M12 | Wüstenrelikt | 70.1 | 53.7 % | 41 | 6 | 4 | ✓ |
| M13 | Orbit-Dock | 85.8 | 49.7 % | 30 | – | 3 | ✓ |
| M14 | Kristallhöhlen | 66.5 | 54.6 % | 43 | – | 3 | ✓ |
| M15 | Mangroven-Delta | 75.9 | 48.3 % | 46 | 31 | 2 | ✓ |
| M16 | Nachtmarkt der Lichter | 91.3 | 43.8 % | 82 | – | 2 | ✓ |
| M17 | Schrottfriedhof | 90.6 | 43.6 % | 60 | – | 5 | ✓ |
| M18 | Kronendach-Netzwerk | 91.3 | 40.8 % | 70 | – | 2 | ✓ |
| M19 | Sturmklippen-Leuchtturm | 91.3 | 45.3 % | 67 | 24 | 2 | ✓ |
| M20 | Das Grauwerk-Hauptwerk | 101.0 | 39.9 % | 67 | – | 3 | ✓ |
<!-- karten-validierung:ende -->

## Phase 5 · Oberfläche (fertig)

- 2026-12-16: Speicher und Einstellungen (Phase 5a):
  - Speicher mit Schema-Version, Migration, Export/Import als Datei und Fehlerweg bei vollem oder gesperrtem Speicher.
  - Einstellungen mit den Reitern Grafik, Steuerung, Barrierefreiheit, Spiel, Daten. Jede Änderung wirkt sofort und wird gespeichert.
  - Barrierefreiheit: Farbenblind-Modus mit Formen und Randzeichen, hoher Kontrast, drei Schriftgrößen, Bewegungen reduzieren, Tastenkürzel ausblendbar.
- 2026-12-16: Bildschirme (Phase 5b):
  - Ladebildschirm mit gezeichnetem Logo und Ranka-Tipp.
  - Hauptmenü mit laufender Kampfszene auf M01, Logo „Lianenwerk“ und den Knöpfen Spielen, Einstellungen, Info.
  - Kartenwahl mit Zurück, Modus-Wahl (Leicht 40 / Mittel 60 / Schwer 80 Runden mit Leben, Kernen und Bossen).
  - Pause-Menü mit Einstellungen, Neustart, Kartenwahl, Hauptmenü und Aufgeben, jeweils mit Rückfrage.
  - Info mit „Über das Spiel“, Datenschutz und Impressum (Angaben aus `config.json`).
  - Fehlerbildschirme: Browser zu alt, Absturz, Speicher voll oder gesperrt.
- 2026-12-16: Bedienung im Spiel (Phase 5c/5d):
  - Rostling-Info mit Hülle, Zerfall, Eigenschaften, Immunitäten und Tipp, welche Schadensarten helfen. Am PC per Maus, am Handy durch längeres Drücken.
  - Turm-Panel mit „i“ für die genauen Werte.
  - Bauleiste: kompakte Kategorie-Wahl mit großen Einträgen auf Touchgeräten; Mausrad scrollt.
  - F11 für Vollbild, Doppelklick bestätigt Upgrades, ESC schließt immer die oberste Ebene.
- 2026-12-16: Prüfung und Korrekturen (Phase 5e):
  - Mit Playwright auf Desktop 1280 × 720 und iPhone 13 quer geprüft, ohne Konsolenfehler:
    - kompletter Ablauf Hauptmenü → Kartenwahl → Modus → Partie → Pause → Einstellungen → zurück → Aufgeben → Endbildschirm → Hauptmenü;
    - Schwer auf M05 startet mit 100 Leben, 550 Kernen, Runde 1/80;
    - Einstellungen bleiben nach dem Neuladen erhalten;
    - Hinweis „Speicher voll“ erscheint bei simuliertem vollem Speicher;
    - auf dem Handy kein sichtbarer Knopf unter 44 px.
  - Korrekturen:
    - Die Kategorie-Reiter der Bauleiste waren auf dem Handy nur etwa 38 px groß. Sie sind dort jetzt eine Kategorie-Wahl mit 52 px hohen Einträgen.
    - Langes Drücken auf Rostlinge ging am Touchgerät nicht, weil die Mausposition veraltet war. Jetzt zählt die Fingerbewegung selbst.
    - Der Pfeil der Rostling-Blase zeigte am Bildschirmrand daneben und zeigt jetzt immer auf den Rostling.
    - Die Reiter der Einstellungen wurden abgeschnitten, der Dialog war auf dem Handy zu hoch. Die Reiter stehen jetzt links, mit kompakten Größen bei wenig Höhe.
    - Vitest meldete beim Gesamtlauf „Timeout calling onTaskUpdate“, weil die Kartentests über 60 s am Stück rechneten. Nach jedem Kartentest gibt der Test jetzt kurz an die Ereignisschleife ab; der Fehler ist weg.
- Tests: 244/244 grün. Neu sind 14 Tests:
  - 8 zu Speicher und Einstellungen: Standardwerte, Migration, Export/Import, Fehlerfälle.
  - 6 zu den Bildschirmen: alle Icons vorhanden, Betreiberfelder, Modi, Plätze der Menü-Szene.

## Phase 6 · Fortschritt (fertig)

- 2026-12-16: Level, XP und Freischaltungen (Phase 6a/6b):
  - `data/progression.json` mit XP-Formel, Faktoren, Freischalt-Leveln und Meistertiteln, geprüft per Schema.
  - Profil auf dem Gerät mit Name, Level, XP, Meisterstufe, NEU-Abzeichen, Siegeln je Karte und Modus, Gesamtstatistik und Werkbuch-Fortschritt; mit Migration.
  - Sperren in Kartenwahl, Modus-Wahl und Bauleiste (Gesperrt-Platz mit nächstem Turm). Hauptmenü mit Profil-Abzeichen.
  - Entwicklermenü mit `?debug=1`: Level setzen, alles freischalten, +1000 Kerne, Runde überspringen, Boss sofort.
- 2026-12-16: Speichern und Fortsetzen (Phase 6c):
  - Autospeichern in der Bauphase, ein Stand je Karte und Modus.
  - „Fortsetzen“ im Hauptmenü und Rückfrage in der Modus-Wahl.
  - Beschädigte Stände werden erkannt und abgelehnt.
- 2026-12-16: Statistik und Level-Up (Phase 6d):
  - Ergebnisbildschirm mit Kennzahlen, XP-Aufschlüsselung, Kernen, wertvollstem Turm, Schaden nach Turm und Art, Hüllen je Rostling, Verlauf, Durchbrüchen mit Ursache und Boss-Zeiten.
  - Level-Up mit Konfetti, Ranka und Geschenken. Teilen als Bild.
- 2026-12-16: Werkbuch und Profil (Phase 6e):
  - Werkbuch mit Türmen (Werte, Fähigkeit, alle 15 Upgrades mit Vorschau, Tipps), Rostlingen, Wächtern und Bossen (mit Phasen), 17 Statuseffekten und 8 Schadensarten.
  - Profil mit Namen ändern, Level, XP, nächster Freischaltung, Statistik und Siegeln.
- 2026-12-16: Prüfung und Korrekturen (Phase 6f):
  - Mit Playwright auf Desktop 1280 × 720 und iPhone 13 quer geprüft, ohne Konsolenfehler:
    - Name ändern;
    - Sperrhinweis bei Karte 7, Schwer auf Level 1 gesperrt;
    - Partie auf M01, Hauptmenü in Runde 3, „Fortsetzen“ lädt Runde 3 mit denselben Türmen;
    - „Im Werkbuch“ aus dem Turm-Panel öffnet den richtigen Turm;
    - Aufgeben führt zur Statistik, Teilen speichert das Bild;
    - Level-Up von 2 auf 3 zeigt den Funken-Ingenieur als Geschenk, danach mit „NEU“ im Werkbuch und in der Bauleiste.
  - Korrekturen:
    - Kacheln im Werkbuch waren abgeschnitten, weil Chrome die Zeilenhöhe einer Raster-Liste in einem Scroll-Bereich zu klein berechnete. Behoben mit `grid-auto-rows: max-content`.
    - Die Tooltip-Blase der Diagramme war trotz `hidden` als kleiner Punkt sichtbar.
    - Die Knöpfe im Entwicklermenü hatten weiße Schrift auf hellem Grund.
    - Die Fähigkeit schaltet mit Stufe 4 in einem beliebigen Pfad frei. Das Werkbuch hatte zuerst „Stufe 3“ geschrieben.
    - Die Testbauplätze im Prüfskript lagen seit Phase 4 auf dem Weg und wurden ersetzt.
- Tests: 267/267 grün. Neu sind 23 Tests:
  - 8 zu Level und XP;
  - 7 zu Spielstand und Partiebericht;
  - 8 zu Werkbuch-Texten und Statistik.

## Phase 7 · Koop (fertig)

- 2026-12-16: Simulation für Koop (Phase 7a):
  - Eigene Kerne je Spieler, Kerne senden, „Mitspieler dürfen helfen“ je Turm.
  - Herrenlose Türme nach 120 s, Übernahme durch den Host.
  - Freischaltungen je Spieler, Beute „Verursacher“ oder „Gleichmäßig geteilt“, Beiträge je Spieler, KoopFaktor und KoopXP.
- 2026-12-16: Netzprotokoll (Phase 7b):
  - Binäre Delta-Snapshots mit Vorhersage, Schlüsselbilder, Ereignisse mit eigenem Schema.
  - JSON-Steuernachrichten für Lobby, Befehle, Chat, Emotes und Marker.
- 2026-12-16: Server (Phase 7c):
  - Räume mit Einladungscode und Link, Lobby mit Host-Rechten (Karte, Modus, Beute, Entfernen, Start).
  - Befehle mit laufender Nummer, Wiederverbinden mit Token, Host-Wechsel, Grenzen für Befehle, ungültige Nachrichten und Räume.
  - Namensfilter mit Blockliste, `/health`, `render.yaml`.
  - Der Render-Dienst konnte noch nicht angelegt werden: Das Konto hat das Limit von 25 Diensten erreicht.
- 2026-12-16: Koop im Spiel (Phase 7d):
  - Einstieg „Zusammen spielen“ mit Raum erstellen und beitreten; Code-Feld mit Einfügen; „Server wird geweckt …“ mit Ranka und Fortschrittsbalken.
  - Lobby mit vier Plätzen (Farbe und Form), Bereit-Haken, Ping, Code kopieren, Link teilen, Einstellungen für den Host.
  - Spielerleiste im HUD mit Kerne-Senden (Schnellwahl, Regler, fliegende Münzen, Protokollzeile) und Schnell-Chat mit 16 Sätzen und 8 Affen-Emotes.
  - Ping-Marker per Radialmenü, Besitzerringe in Spielerfarbe und -form, Wunsch-Geister beim Bauen.
  - Turm-Panel mit Besitzer, Helfen-Schalter und Übernehmen.
  - Gäste sehen „Bereit?“ statt „Los!“, Pause und Vorlauf nur beim Host.
  - Hinweis „Verbindung verloren“ mit Versuchszähler und automatischem Wiederverbinden (1, 2, 4, 8 s).
  - Aufgeben für den Host, Statistik mit „Beiträge im Team“, Nochmal, Lobby, Hauptmenü.
  - Datenschutz-Abschnitt „Zusammen spielen“ auf der Info-Seite.
- 2026-12-16: Prüfung und Tests (Phase 7e):
  - Mit Playwright geprüft (Desktop 1280 × 720, iPhone 13 hoch und quer), mit zwei und drei Spielern, ohne Konsolenfehler:
    - Beitritt per Link, Bereit, Start;
    - Turmbau beider Seiten, Kerne senden, Chat und Emote, Ping-Marker;
    - fremder und geteilter Turm im Panel;
    - Pause durch den Host, Trennen und Wiederverbinden;
    - Aufgeben, zurück in die Lobby, zweite Partie.
  - Korrekturen:
    - Der Startknopf der Lobby lag auf 720 Pixel Höhe unter dem Rand. Das Kartenbild ist jetzt niedriger.
    - Das Schnell-Chat-Fenster war abgeschnitten.
    - In der Spielerleiste wurden Namen durch „(du)“ gekürzt.
    - Auf Handys quer verdeckte die Spielerleiste den Weg; sie ist dort jetzt kompakt.
  - Pflichttests (12.5) in `tests/coopnet.test.ts`:
    - Mehrclient: 4 Bots, zufällige Befehle über 20 Runden. Keine Abstürze, keine negativen Kerne, alle Spiegel Byte für Byte gleich dem Server.
    - Chaos: harte Trennungen mit Wiederverbinden, doppelte, verspätete und alte Befehle. Kein Befehl wird doppelt ausgeführt, alle landen beim gleichen Stand.
    - Last: 50 Räume à 4 Bots, Server-Tick im Mittel etwa 5 ms (Ziel unter 8 ms).
  - Gefunden und behoben:
    - Ein gemeinsamer Zwischenspeicher für die Rundenvorschau rechnete bei vielen Räumen ständig neu (15,8 ms je Tick, jetzt etwa 5 ms).
    - Das Schlüsselbild rundete die Karten-Uhr anders als der Server-Spiegel (jetzt exakt, Protokollversion 2).
    - Die Emote-Icons fielen durch die Icon-Prüfung, weil ihr Name zusammengesetzt wird. Die Prüfung kennt jetzt alle acht.
    - Im Mehrclient-Test konnte ein Bot durch Pech im Zufallsspiel alle Kerne verschenken und danach nie mehr bauen. Jeder Bot bekommt jetzt eine feste Eröffnung. Der Test war unter Last 8 von 8 Mal grün, der Chaos-Test ebenso.
  - Unter voller Parallel-Last des ganzen Testlaufs liegt der Lasttest bei etwa 7 ms je Tick, allein bei etwa 5 ms.
- Tests: 291/291 grün. Neu sind 24 Tests:
  - 9 zu Server, Räumen und Rechten;
  - 3 Koop-Pflichttests;
  - 12 zu Koop-Regeln in der Simulation und zum Netz-Codec.

## Phase 8 · Audio (fertig)

- 2026-12-16: Audio-Engine (Phase 8a):
  - Ein AudioContext, Busse für Musik, Effekte und Oberfläche, Kompressor und Limiter, prozeduraler Hall.
  - Entsperren bei der ersten Geste, einmaliger Stummschalter-Hinweis auf iPhone und iPad, Anhalten im Hintergrund.
  - Höchstens 24 Stimmen mit Prioritäten, höchstens 6 Auslösungen pro Sekunde und Klanggruppe (der Rest wird zusammengefasst), Panorama ±0,6 nach x-Position, Tonhöhe ±4 %.
  - Ducking −6 dB für 1,5 s bei Boss-Intro und Level-Up; fremde Türme im Koop −3 dB.
  - Einstellungen: neuer Reiter „Ton“ mit Reglern für Gesamt, Musik, Effekte und Oberfläche und dem Schalter „Ton bei App im Hintergrund stumm“.
- 2026-12-16: Klangbausteine und Effekte (Phase 8b):
  - Bausteine: Oszillatoren mit ADSR, gefiltertes Rauschen, FM, Karplus-Strong, Bitcrusher, Sättigung.
  - 145 Effekte:
    - Oberfläche: 13 Klänge.
    - Türme: 27 eigene Schussklänge, Fähigkeit Anfang und Ende je Turm, Setzen, Upgrade Stufe 1–5 mit Fanfare, Verkaufen, Betäubt, Schutz, Übernehmen, Kerne senden.
    - Rostlinge: Hüllen in 3 Varianten mit Tonhöhe nach Farbe, Zerstören, Durchbruch, Tarnen, Schild, Heilung, Sprung, Boss-Intro, Phasenwechsel, Boss-Tod, Immun-Ping und Einschlag in 8 Varianten nach Schadensart.
    - Umwelt: 11 Schleifen (Regen, Wind, Sturm, Wasser, Gezeiten, Lava, Dampf, Laterne, Magnetkran, Laser, Drohnen) und Einzelklänge.
    - Meta: Rundenstart-Gong, Rundenende, Boss-Warnung, Countdown, Kartenwarnung.
  - Alle Spielereignisse der Simulation sind Klängen zugeordnet. Die 405 Upgrade-Klang-IDs lösen auf.
- 2026-12-16: Musik (Phase 8c):
  - `data/music.json` mit 20 Kartenstücken und dem Menüstück (88 BPM, C-Dur, Flöte, Marimba, Kalimba), mit Schema und Prüfung gegen die Karten.
  - Generator: 32 Takte (A, A′, B, A″), sechs Ebenen, Motiv alle 8 Takte, Frage und Antwort, Schritte bevorzugt, jeder Durchlauf leicht anders.
  - Intensität aus Rundenfortschritt und lebenden Rostlingen, Ebenen gestaffelt, höchstens 5 laut.
  - Fill beim Wechsel Bau ↔ Kampf.
  - Boss-Variante (+6 BPM, Ostinato, Moll, mehr Schlagwerk) mit Quintfall bei jedem Phasenwechsel.
  - Sieg- und Niederlagen-Stinger.
- 2026-12-16: Mischung, Prüfung und Tests (Phase 8d):
  - Pegelausgleich: Alle Effekte, Schleifen, Stücke und Stinger werden im Browser offline gerendert, gemessen und auf Zielpegel gebracht (`npm run audio:pegel`).
    - Vorher lagen Treffer und Schüsse bis zu 30 dB unter der Musik, und die Stücke wichen um 9 dB voneinander ab.
    - Stresstest mit Boss-Musik und 120 Effekten in 3 s: Spitze −0,4 dBFS, keine ungültigen Werte.
  - Mit Playwright geprüft auf Desktop 1280 × 720 und iPhone 13 quer, ohne Konsolenfehler:
    - vor der ersten Geste kein AudioContext, danach läuft er, Menümusik spielt;
    - Ton-Reiter mit Reglern, Wert wird gespeichert;
    - Partie auf M01: Bauphase-Musik, nach dem Rundenstart Kampf mit steigender Intensität;
    - Pausenmenü, Tab im Hintergrund (angehalten) und zurück (läuft weiter).
  - Gefunden und behoben:
    - Das Melodie-Motiv konnte am Rand der Lage verformt werden und sprang dann über mehr als zwei Oktaven. Es startet jetzt so, dass es ganz in die Lage passt.
    - `unlock()` hätte Fehler beim Musikstart verschluckt.
- Tests: 320/320 grün. Neu sind 29 Tests in `tests/audio.test.ts`:
  - Musiktheorie, Musikdaten und Generator-Regeln;
  - Mischregeln und Klangbausteine;
  - Vollständigkeit des Effektkatalogs und des Pegelausgleichs;
  - Engine, Musik-Spieler und Spielereignisse mit einem Ersatz-AudioContext.

## Phase 9 · Politur (fertig)

- 2026-12-18: Zentrale Texte (Phase 9a):
  - `data/texts.de.json` mit Schema: 70 Ladetipps, 87 Ranka-Sprüche in 18 Gruppen, 9 Tutorial-Schritte, 39 Kontext-Hinweise, 27 Fehler, 27 Tooltips, dazu Karteneffekte, Platzierungsgründe, Meldungen und Werte-Beschriftungen.
  - Prüfung auf Mindestmengen und Abdeckung (Schadensarten, Kartenregeln, Bosse, Wächter, Zielmodi, Hinweis-Icons).
  - Upgrade-Texte enden mit der berechneten Zahlenänderung in Klammern; die Upgrade-Vorschau zeigt auch Status-, Spezial-, Buff- und Bonus-Änderungen.
- 2026-12-18: Ranka in der Partie (Phase 9b):
  - Situative Sprüche mit Abstand, Boss-Vorwarnung eine Runde vorher, Auftritte von Bossen und Wächtern, Spezialrunden, knappe Leben, Stufe 5, Fähigkeiten.
  - Kontext-Hinweise einmalig je Profil, höchstens einer alle 20 s.
  - Einstellungen → Spiel: Ranka-Tipps, Hinweise wieder zeigen, Tutorial wiederholen.
- 2026-12-18: Tutorial (Phase 9c):
  - 9 Schritte auf M01 Leicht mit festem Seed, Spotlight-Ring und Ranka-Karte; weiter erst nach der passenden Handlung.
  - Überspringen mit Rückfrage, wiederholbar, Belohnung einmalig bis Level 2.
  - Speichert nicht und löscht keinen echten Spielstand; eigene Pausentexte.
- 2026-12-18: VFX nach Katalog (Phase 9d):
  - Treffer je Schadensart, Explosionen in drei Größen, Statussymbole (höchstens 3 + „+“, Säure-Stapelpunkte), Auren als pulsierende Ringe, Gefahrenring der Kernschmelze.
  - Boss-Warnmarker mit Countdown über den Zieltürmen (Ziele stehen 3 s vorher fest), Warnton.
  - Boss-Tod mit Zeitlupe (nur Solo) und Konfetti; Partikel-Vorrang für Boss-Effekte; Drossel für Treffer-Effekte.
- 2026-12-18: Animationen und Übergänge (Phase 9e):
  - Boss-Auftritt als Karte (per Tippen überspringbar), Münzbogen beim Verkauf, Morph des Start-Knopfs, weiche Bildschirmwechsel.
  - Ranka im Hauptmenü: grüßt einmal pro Sitzung und erzählt beim Antippen Sprüche.
- 2026-12-18: Prüfung und Abschluss (Phase 9f):
  - `npm run check` grün.
  - Mit Playwright auf dem Produktions-Build geprüft, Desktop 1280 × 720 und iPhone 13 quer, ohne Konsolenfehler: Menü, Einstellungen, Tutorial-Start und Überspringen, Kartenwahl, Partie, Pause, Zurück zur Kartenwahl, Fehlerbildschirm „Speicher voll“.
  - Auf dem Dev-Server: Tutorial komplett in 9 Schritten bis Level 2, Boss-Auftritt, Münzbogen, Morph, Menü-Ranka, Warnmarker in einer echten Bossrunde.
  - Gefunden und behoben:
    - „Neu starten“ und das Ende des Tutorials hätten einen echten Spielstand von M01 Leicht gelöscht.
    - Die Pausentexte im Tutorial versprachen Speichern.
    - „1 Hinweise schon gesehen“.
    - Große Explosionen verdeckten als volle gelbe Scheibe die Türme.
    - Die Morph-Animation des Start-Knopfs lief trotz „Bewegung reduzieren“.
    - Die neue Verkaufs-Münze hätte über einen gleichnamigen CSS-Klassennamen die Münze beim Kerne-Senden im Koop verformt.
    - Im Menü auf dem Handy verdeckte Rankas Blase die Unterzeile.
    - Ranka-Sprüche konnten sich an der Grenze zweier Mischdurchgänge direkt wiederholen.
- Tests: 348/348 grün. Neu sind 28 Tests:
  - 5 zu Texten (Mindestmengen, Platzhalter, Prüfung) und Upgrade-Texten;
  - 10 zu Ranka (Hinweise, Abstände, Boss-Vorwarnung, Spruch-Stapel);
  - 6 zum Tutorial (Schritte, Belohnung, Hinweise im Profil, Geschenk und Speichern);
  - 7 zu VFX-Regeln (Boss-Vorwarnung, Säure-Bits, Zeitlupe, Status-Auswahl, Explosionsgrößen, Vorrang und Drossel).
