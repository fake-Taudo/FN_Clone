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
### Kartenvalidierung (automatisch, 2026-12-24)

Grenzen: Weg 45–110 Zellen · bebaubar ≥ 18 % · ≥ 25 getrennte Bauplätze mit ≥ 12 Zellen Weg in Reichweite 4 · ≥ 6 Wasserplätze (Karten mit Wasser) · ≥ 2 Hindernisse auf starken Bauplätzen

| Karte | Name | Weg (Zellen) | bebaubar | Bauplätze | Wasserplätze | Hindernisse auf starken Plätzen | Ergebnis |
|---|---|---|---|---|---|---|---|
| M01 | Steinweg-Wiese | 91.2 | 48.9 % | 62 | – | 2 | ✓ |
| M02 | Riesenstumpf | 90.2 | 40.5 % | 48 | – | 3 | ✓ |
| M03 | Bachlauf | 104.6 | 39.4 % | 79 | 17 | 3 | ✓ |
| M04 | Kaktusstadt | 96.9 | 31.7 % | 47 | 1 | 3 | ✓ |
| M05 | Regenwald-Terrassen | 89.8 | 42.8 % | 42 | – | 4 | ✓ |
| M06 | Algen-Lagune | 58.6 | 40.8 % | 28 | 64 | 2 | ✓ |
| M07 | Tempel der Kabel | 81.1 | 42.2 % | 45 | – | 3 | ✓ |
| M08 | Vulkanwerk | 72.1 | 47.0 % | 45 | – | 3 | ✓ |
| M09 | Mondsee | 80.0 | 32.9 % | 54 | 17 | 2 | ✓ |
| M10 | Zahnradstadt | 79.0 | 46.5 % | 53 | – | 3 | ✓ |
| M11 | Schneegipfel-Observatorium | 67.2 | 50.1 % | 31 | – | 2 | ✓ |
| M12 | Wüstenstraße | 69.9 | 49.0 % | 47 | 8 | 4 | ✓ |
| M13 | Orbit-Dock | 85.8 | 49.4 % | 29 | – | 3 | ✓ |
| M14 | Kristallhöhlen | 66.5 | 50.2 % | 43 | – | 3 | ✓ |
| M15 | Mangroven-Delta | 75.9 | 35.5 % | 38 | 26 | 3 | ✓ |
| M16 | Nachtmarkt der Lichter | 91.3 | 40.1 % | 68 | – | 2 | ✓ |
| M17 | Schrottfriedhof | 90.6 | 41.9 % | 59 | – | 5 | ✓ |
| M18 | Kronendach-Netzwerk | 91.3 | 36.9 % | 70 | – | 3 | ✓ |
| M19 | Sturmklippen-Leuchtturm | 91.3 | 39.7 % | 58 | 22 | 2 | ✓ |
| M20 | Das Grauwerk-Hauptwerk | 101.0 | 36.2 % | 54 | – | 3 | ✓ |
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
  - Der Render-Dienst konnte noch nicht angelegt werden: Das Konto hat das Limit von 25 Diensten erreicht. (Nachgeholt am 2026-12-25: `lianenwerk-koop` läuft.)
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

## Phase 10 · Balance & Abnahme (fertig)

- 2026-12-21: Balance-Simulator (Phase 10a):
  - `npm run balance` spielt Solo-Partien headless mit der echten Simulation, verteilt auf alle Prozessorkerne. Bots A (gut), B (durchschnittlich) und C (schwach) nach 8.6.
  - Bot A misst jeden Turm in jedem Ausbaustand (1.728 Stände) und kauft gezielt Einzelschaden, wenn ein Wächter oder Boss naht.
  - Bericht `BALANCE_REPORT.md` mit Siegquoten je Bot, Kurven Leben und Kerne pro Runde (`docs/balance/*.svg`), Verlustursachen, Sanity-Prüfungen, Ausgabenanteilen und allen Datenanpassungen.
- 2026-12-21: Simulator-Läufe und Daten-Feinschliff (Phase 10b):
  - Acht Abstimmungsserien mit kleinen Laufzahlen, danach Endläufe mit 100 Läufen je Zelle für Bot A und je 20 für B und C. Zwischen den Endläufen kamen zwei Korrekturen: der Pflege-Fehler (mit neuem Raster für den Boss-Faktor: Fortgeschritten ×3,5 / ×3,6 / ×3,75, Experte ×4 / ×4,75 / ×5 / ×6, Mittel ×0,9) und die Eröffnungsregel des Bots (erster Turm höchstens die Hälfte der Kerne; vorher auf M17 Schwer jede Partie in Runde 3 verloren). Der Bericht beruht auf 1.680 Partien mit dem Endstand von Daten und Bots.
  - Abgestimmt wurde über Daten: Wächter- und Boss-Hüllen, Boss-Faktor und Budget je Kartenklasse, Anlauf der Kartenschwierigkeit, Modusfaktoren, B1-Phasengrenze, Bewegungssperre. Neue Datenfelder haben Schema, Typ und Test. Im Code wurden nur Fehler behoben, die die Läufe aufgedeckt haben (siehe unten). Einzelheiten und Gründe in `DECISIONS.md`.
  - Endstand Bot A (Siegquote in %, Ziel in Klammern): Anfänger / Mittel / Fortgeschritten / Experte: Leicht 100 (90) · 100 (85) · 100 (75) · 100 (55); Mittel 82 (75) · 53 (65) · 50 (50) · 40 (30); Schwer 46 (45) · 25 (35) · 22 (25) · 17 (10). 10 von 12 Zellen liegen innerhalb von 15 Punkten. Abweichend sind nur Leicht auf Fortgeschrittenen- und Expertenkarten: 200 Leben gegen höchstens 180 aus Wächter- und Boss-Durchbrüchen, Bot A lässt sonst nichts durch (Bewertung in `BALANCE_REPORT.md`). Die Bots liegen in allen 12 Zellen in der Reihenfolge A ≥ B ≥ C.
  - Sanity-Prüfungen aus 8.6 bestehen und laufen mit `npm test`: Einstieg auf Anfängerkarten; Wirtschaft R60 Mittel 40–60k Kerne (Bot A im Median 49.940); Vollausbau 8.800 (T01) bis 43.410 (T13) Kerne; Matrix mit mindestens 3 brauchbaren Turmtypen je Gegnerart.
- 2026-12-21: Performance (Phase 10c):
  - Leistungsanzeige mit `?perf=1`: FPS, Frame-Zeit (Mittel, P95), Sim-Tick, Entitäten, Partikel, Auflösungsstufe, Qualität.
  - `npm run test:perf` (auch Teil von `npm test`): 1.559 Entitäten, Sim-Tick im Mittel 1,0 ms, P95 1,9 ms (Grenze 8 ms). Dauerlauf 80 Runden Schwer bei ×3 mit Snapshots bis zum Sieg: Heap +11,8 % (Grenze 20 %), kein Leck.
  - `npm run test:fps` (Pixel-7-Emulation ohne GPU, M10 Schwer): ohne Drossel 60 FPS in der Bauphase und 39–44 FPS in späten Runden, mit CPU-Drossel ×4 nur 8–11 FPS. Die Qualitätsautomatik senkt dabei die Auflösung bis 1×. Laut Zeitleiste geht die Zeit vor allem ins Software-Compositing (3,8 von 5 s „Commit“). Simulation, Style und Layout sind klein, das Zeichnen kostet etwa 4–5 ms pro Bild. Auf einem echten Handy ist noch nicht gemessen.
- 2026-12-21: Browser-Tests (Phase 10d):
  - `npm run test:ui`: alle Bildschirme aus 13.1 auf Desktop, iPhone 13, iPad, Pixel 7 und iPhone SE; Maus, Tippen und Ziehen-und-Ablegen; Upgrade-Kauf; Zurück-Taste; Fortsetzen nach Browser-Neustart; Drehen; Fehlerbildschirme; Koop mit zwei Browsern und Kerne senden. Bestanden: 20 Schritte, 56 Prüfungen, 39 Screenshots, 174 s.
  - `npm run test:soak`: Bestanden auf dem Endbuild: 6.729 Zufallsaktionen in 30 Minuten (Seed 1) auf 12 Bildschirmen, darunter Partie, Dialoge, Koop und Lobby, Werkbuch und Einstellungen. Kein Konsolenfehler, größter Heap 38 MB.
- 2026-12-21: Gefunden und behoben:
  - Dauer-Rückstoß: Der Kettenpeitscher mit Schwungrad hielt jeden Boss beliebig lange fest. Neu: Bewegungssperre aus `balance.json`.
  - Absturz in langen Partien: Die Abprall-Aura griff auf einen schon wiederverwendeten Rostling zu.
  - Die Pflege mehrerer Herzbaum-Pfleger stapelte unbegrenzt, entgegen der Regel „Buffs gleichen Turmtyps stapeln nicht“. Mit drei Pflegern war jeder Boss-Durchbruch sofort weggeheilt. Jetzt zählt der stärkste.
  - Rostling-Tooltip zeigte „1 / 9“ statt der echten Hülle.
  - Die Zurück-Taste unter Android schloss das Spiel. Jetzt wirkt sie wie Esc; nur im Hauptmenü verlässt ein zweites „Zurück“ die Seite.
  - Tippflächen unter 48 px auf kleinen Handys (13.3): Reiter im Werkbuch, „Schließen“ in den Einstellungen, „Namen ändern“, „Verstanden“ in Hinweisen, „Werkbuch“ im Turm-Panel, Knöpfe der Statistik, der Lobby, beim Kerne-Senden, im Chat und im Tutorial. Der UI-Test prüft das jetzt auf jedem Bildschirm.
  - Der Dauerlauf-Test (80 Runden ×3) verlor mit den stärkeren Bossen in Runde 70. Seine Abwehr ist jetzt voll ausgebaut, er misst Speicher, nicht Balance.
  - Der Betrag-Schieberegler beim Kerne-Senden war auf Touch-Geräten nur 38 px hoch. Jetzt 48 px; der UI-Test prüft das Sende-Fenster auf dem Handy.
  - Das FPS-Messskript öffnete mit zufälligen Klicks Werkbuch und Pause und gab einmal sogar die Partie auf. Es schließt solche Fenster jetzt sofort und beendet bei Fehlern den Vorschau-Server.
  - Qualitätsautomatik: Die erste Stufe senkte nur die Obergrenze von 3 auf 2 und änderte auf Geräten mit Pixeldichte 2 oder weniger nichts an der Auflösung. Sie geht jetzt von der tatsächlich genutzten Auflösung aus (`game/quality.ts`, mit Tests).
- 2026-12-21: Fortschrittsseite: Punkte der Ziellinie können einen Hinweis tragen (`progress.mjs ziel <nr> ja|nein "Hinweis"`). So stehen offene Punkte und Einschränkungen sichtbar daneben statt still abgehakt.
- 2026-12-21: README mit Spielanleitung, Steuerung, Entwicklung, allen Tests, Balance-Werkzeugen, Deploy auf Render (statische Seite und Koop-Server) und Betreiberangaben.
- 2026-12-21: Originalitätsprüfung mit Protokoll in `DECISIONS.md` und automatischem Test `tests/originality.test.ts`.
- Tests: 397/397 grün in 30 Testdateien, 49 mehr als nach Phase 9. Darunter:
  - 29 Katalogtests (Turmwerte gegen Kapitel 9);
  - 4 Sanity-Prüfungen aus 8.6 und 3 Originalitätstests;
  - 2 Leistungstests (1.500 Entitäten, Dauerlauf);
  - 4 zur Qualitätsautomatik;
  - je einer zur Pflege mehrerer Herzbaum-Pfleger und zum Boss-Faktor;
  - 3 zur Bewegungssperre.

### Abnahme-Checkliste (19.2)

Belege: „Test“ = automatischer Test in `tests/`, „UI“ = `npm run test:ui` (Screenshots in `tests/screenshots`), „Soak“ = `npm run test:soak`, „Sim“ = Balance-Simulator, „Hand“ = von Hand im Browser geprüft (Phase in Klammern).

**Menüs & Navigation**
- [x] Alle 14 Bildschirme aus 13.1 vorhanden und ohne Fehler erreichbar. UI: Laden, Hauptmenü, Kartenwahl, Modus, Partie, Pause, Statistik nach Aufgeben und nach Sieg, Level-Up, Werkbuch, Profil, Einstellungen, Koop-Lobby und Beitreten, Info, Dreh-Hinweis, Fehler (Verbindung, Speicher voll, Browser).
- [x] Zurück-Navigation überall sinnvoll; die Android-Zurück-Taste beendet nie versehentlich das Spiel. UI prüft Esc auf jedem Bildschirm und die Zurück-Taste im Menü.
- [x] Rotieren, Größenänderung, Notch und Homebar: UI (Dreh-Hinweis, zurück ins Querformat), Soak (5 Fenstergrößen im Wechsel), Safe-Area-Ränder im CSS; Screenshots iPhone 13 quer mit Notch.

**Solo-Kern**
- [x] Platzieren per Ziehen, Tippen und Maus, gültig und ungültig mit Grund: UI (alle drei Wege), Test (Weg, Rand, Hindernis, Überlappung, Abstand zum Weg), Gründe als Texte in `texts.de.json`.
- [x] Zielmodi wirken richtig: Test (Erster, Letzter, Stärkster, Nächster); Umschalter im Turm-Panel (Screenshots).
- [x] Upgrade-Regel 5/2/0 überall erzwungen, Schloss-Hinweis: Test (Sim; der Koop-Server nutzt dieselbe Sim), Schloss im Turm-Panel (Phase 5).
- [x] Verkaufserlös je Modus: Test.
- [x] Hindernisse entfernbar, Kosten korrekt: Test, Hand (Phase 4).
- [x] Vorlauf ×1/×2/×3, Pause, Auto-Start, auch zusammen: UI (Runde bei ×3), Soak (Zufallskombinationen über 30 Minuten), Test.
- [x] Leben, Durchbruch, Boss-Obergrenze, Sieg und Niederlage: Test, Sim (1.680 Partien).
- [x] Autospeichern und Fortsetzen mit identischem Rundenstart-Zustand: Test (Zustand vor und nach dem Laden gleich), UI (Fortsetzen nach Browser-Neustart).

**Türme (alle 27)**
- [x] Werte stimmen mit dem Katalog: Test `tests/catalog.test.ts` vergleicht Kosten, Reichweite, Pfadfaktoren und Grundangriff aller 27 Türme mit Kapitel 9. Einzige Abweichung: T01 Rate 1,6 statt 1,4, begründet in `DECISIONS.md`.
- [x] 15 Upgrades je Turm kaufbar, mit Text, Icon, Klang und sichtbarer Veränderung: Datenvalidierung (kein Upgrade ohne Text, Icon, Klang), Sim (Bot A kauft alle Ausbaustände), Hand (Phase 3).
- [x] Aktive Fähigkeiten (Effekt, Abklingzeit, Anzeige): Test, Hand (Phase 3 und 5).
- [x] Platzierungsregeln Land/Wasser und Fußabdruck: Test.
- [x] Erkennung, Tarnung, Flieger und Boden wie dokumentiert: Test.
- [x] Optik und Animation (Ruhe, Schuss, Upgrade, Verkauf): Hand (Phase 3 und 9).

**Gegner**
- [x] Alle 27 Rostlinge, Modifikatoren, 4 Wächter und 4 Bosse spawnen mit Optik und Mechanik: Test (Wellen, Mechanik je Typ), Sim.
- [x] Immunitäten zeigen „IMMUN“ als Text, Wölkchen und Klang: Code-Pfad `immun`-Ereignis, Hand (Phase 2 und 8).
- [x] Auren (Heilung, Schild, Tarnung, Magnet) wirken und sind als Ringe sichtbar: Test, Hand (Phase 9).
- [x] Alle Boss-Phasen lösen aus, Ranka warnt eine Runde vorher: Test.

**Karten (alle 20)**
- [x] Weg, Weichen, Wasser, Hindernisse, Bauplatz-Abdeckung: `npm run validate:maps` (Tabelle unter Phase 4).
- [x] Kartenregel wirkt, wird erklärt, hat Optik und Ton: Test (Regeln), Regel-Box, Umweltklänge (Phase 8).
- [x] Musik vorhanden und eigenständig: 20 Stücke in `music.json` mit eigener Tonart, eigenem Tempo und Motiv, Test der Generator-Regeln.
- [x] Ein vollständiger Bot-Lauf je Karte bis zum Ende ohne Fehler: Sim (Bot A spielt jede der 20 Karten auf Leicht 11- bis 34-mal bis Runde 40 und gewinnt jede Partie; auf Mittel und Schwer laufen alle Karten ohne Fehler bis Sieg oder Niederlage).

**Koop**
- [x] Code erzeugen, teilen, beitreten (Code und Link): Test, UI.
- [x] 4 Spieler gleichzeitig, eigene Kerne, Senden, Beute-Regel, Zusammenarbeit am Turm: Test (Mehrclient mit 4 Spielern), UI (2 Browser).
- [x] Wiederverbinden, Host-Wechsel, Hinweis „Server wird geweckt“: Test (Chaos), UI.
- [x] Schnell-Chat, Emotes, Ping: Test, Hand (Phase 7).
- Einschränkung: Online auf Render läuft der Koop-Server noch nicht, weil das Konto keinen freien Dienstplatz hat (siehe README, Deploy). Geprüft wurde mit dem lokalen Server.

**Audio**
- [x] Entsperren per Geste, Lautstärke-Regler, keine Übersteuerung: UI (Phase 8), `npm run audio:pegel` (Stresstest: Spitze −0,43 dBFS).
- [x] 27 Turmklänge unterscheidbar: `npm run audio:pegel` misst Spektrum und Hüllkurve, jeder Klang liegt trotz ±4 % Tonhöhe und Zufall näher an sich selbst als an jedem anderen Turm (knappste Paare: Radar ↔ Herzbaum 1,12, Tesla ↔ Rakete 1,17). Boss-Musik und hörbarer Ebenen-Aufbau: Test, Hand (Phase 8). Eine Hörprobe durch Menschen ersetzt die Messung nicht.

**UI und Barrierefreiheit**
- [x] Mindest-Tippgrößen und Lesbarkeit auf kleinem Handy: UI misst auf iPhone SE (568 × 320) jeden Bildschirm, dazu Partie und Turm-Panel auf iPhone 13, iPad und Pixel 7 und die Koop-Bildschirme: alle Bedienelemente mindestens 48 px. Grundschrift nie unter 14 px.
- [x] Farbenblind-Modus, Kontrast, Schriftgröße, Bewegung reduzieren: Test (Einstellungen), Hand (Phase 5).

**Performance**
- [ ] 60 FPS (×1) auf einem Mittelklasse-Handy, mindestens 45 FPS (×3), keine Ruckler beim Boss. Nur emuliert (ohne GPU): 39–44 FPS in späten Runden ohne Drossel, 8–11 FPS mit Drossel ×4, die Zeit geht ins Software-Compositing. Auf einem echten Mittelklasse-Handy noch nicht gemessen, deshalb offen.
- [x] Qualitätsautomatik greift (3 s unter 40 FPS senken Auflösung und Partikel) und lässt sich in den Einstellungen abschalten: Test (Stufen, Zurücksetzen, Abschalten, Geräte mit kleiner Pixeldichte).

**Originalität und Rechtliches**
- [x] Keine Namen, Figuren, Grafiken, Töne, Layouts oder Texte aus bestehenden Spielen: Protokoll in `DECISIONS.md`, Test `tests/originality.test.ts`.
- [x] Keine Ballons, keine nachempfundenen Affen-Figuren: Protokoll in `DECISIONS.md`. Seit dem 26.12.2026 überholt: Ballons, Luftschiffe und Bosse tragen auf Wunsch des Auftraggebers die Namen der Vorlage.
- [x] Platz für Impressum und Datenschutz, Betreiber-Variablen wirken: Test (Betreiberfelder), UI (Info-Bildschirm).

## Neuer Karten-Look (alle 20 Karten, veröffentlicht)

- 2026-12-24: Vier Beispielkarten im neuen, gemalten Stil: M01 Steinweg-Wiese, M02 Riesenstumpf, M04 Kaktusstadt, M09 Mondsee. Dazu neuer Herzbaum und Pfeile an Eingang und Ziel auf allen Karten.
- 2026-12-24: Nach der Zusage „genauso“ auch die übrigen 16 Karten. Umbenannt sind M03 Bachlauf (vorher Hängebrücken-Schlucht) und M12 Wüstenstraße (vorher Wüstenrelikt). Alle anderen behalten ihr Thema.
- Jede Karte hat eine eigene Szene in `packages/client/src/render/map/szene/` mit großem Blickfang, eigenen Hindernissen und zwei bis vier ruhigen Bewegungen.
- Der alte Kartenlook ist entfernt: Boden-, Weg-, Deko- und Hinderniszeichner und die alten Kartenbeschreibungen in `tools/mapgen`.
- Namen, Strecken und Darstellung weiter oben (Phase 4) sind damit überholt.
- Geprüft am 2026-12-24: 617 Unit-Tests, Abnahme der Oberfläche 293 von 293 und Leistung 5 von 5, Bedienung 27 von 27, Spieltest 16 von 16. Alle 20 Karten bestehen `validate:maps`. Mit den alten Kartendateien ist die Simulation bitgleich.
- Leistung im Testbrowser mit vierfach gebremstem Prozessor: 3 bis 6 ms Skript je Bild auf M05, M07, M15 und M18 in der Bauphase. Das Malen einer Karte beim Laden blockiert dort 1,6 bis 5,3 s. Auf echtem iPad und iPhone ist das noch nicht gemessen.
- 2026-12-24: Freigegeben und auf Render veröffentlicht (Stand `1d9e438`). Auf der echten Seite sind alle 20 Karten geöffnet und eine Runde auf iPad- und iPhone-Größe gestartet, ohne Konsolenfehler.

## Freunde, freies Spiel und neue Seiten (veröffentlicht am 25.12.2026)

- 2026-12-25: Spielfeld größer: Leiste nur noch ein Sechstel der Breite, Karte bis zu ein Fünftel näher.
- Sieg in zwei Teilen (Zahlen, dann Belohnungen), neues Pausenfenster, neue Heldenseite.
- Freies Spiel nach dem Sieg mit eigener Formel, Hinweisfenster, XP, kleinem Affengeld und Rekord je Karte.
- Seite „Zusammen spielen“ neu: Schnelles Spiel, Raum erstellen, Raum beitreten, Koop-Tagesaufgabe (13 Regeln).
- Freunde ohne Konto: Code, Anfragen, Online-Status, Einladung in den eigenen Raum.
- Datenschutztext im Spiel erklärt, was die Freundesfunktion überträgt.

## Neue Ballons, feste Runden und Boss-Kampf (veröffentlicht am 2026-12-26)

- 2026-12-26: Alle alten Ballons, Wächter und Bosse ersetzt: 12 Ballons, 5 Luftschiffe, Camo, Regrow und Fortified, goldener Ballon, 7 Bosse. Werte aus der Datei des Auftraggebers.
- 140 feste Runden (normal und alternativ) statt gewürfelter Wellen, ab Runde 81 mit Super-Keramik und zäheren Luftschiffen.
- Boss-Kampf als eigener Modus: fünf Stufen in den Runden 40 bis 120, normal und Elite, allein und im Koop.
- Alle Ballons, Luftschiffe und Bosse neu gezeichnet, neue Klänge, Werkbuch, Rundenvorschau, Tutorial und Rankas Hinweise umgeschrieben.
- Regrow-Ballons vermehrten sich in späten Runden endlos (über 700.000 Ballons in Runde 76). Alle Nachkommen eines Ballons wachsen jetzt zusammen höchstens das Dreifache nach.
- Info-Blase über Ballons repariert: Sie hatte seit dem Oberflächenumbau keinen sichtbaren Kasten mehr. Zusätze stehen jetzt mit Erklärung darin, auf dem Handy weicht sie zur Seite aus.
- Boss-Symbole passen ganz ins Bild, die Schwierigkeitswahl hat im Hochformat genug Platz.
- Balance neu gemessen: 336 Partien, dazu Spielarten, freies Spiel und Tagesaufgabe (BALANCE_REPORT.md). Auf schweren Karten gewinnt der Bot öfter als mit der alten Rundenformel.
- XP-Zuschlag für schwerere Modi: +10 % (Nur Primär, Nur Militär, Nur Zauberer, Rückwärts) bis +75 % (Schimpansen), Bosse als Elite +50 %. Gilt für Level-XP und Turm-XP und steht im Fenster vor dem Start, in der Koop-Lobby und in der Statistik.

## Koop-Lobby, Baubereiche und Schnelles Spiel (veröffentlicht am 2026-12-27)

- 2026-12-27: Lobby neu nach neun Bildern des Auftraggebers: Band für Standard oder Boss-Kampf, Karte mit Vorschau, Aufklapplisten, Code, Belohnungen und vier Plätze.
- Feste Baubereiche: längs, quer, schräg oder Viertel, mit eigenen Dritteln und Vierteln. „Geteilte Karte“ bleibt wie bisher.
- Alle drücken „Bereit!“, danach kurzer Countdown. Räume lassen sich öffentlich oder privat stellen, Plätze schließen.
- Eigene Seite „Schnelles Spiel“ mit drei Sorten (egal, mittellang, lang).
- Netzprotokoll 8.

## Affenwissen, Kräfte und neue Upgrade-Seite (veröffentlicht am 2026-12-30)

- 2026-12-30: Affenwissen mit sechs Zweigen und 145 Verbesserungen, Seiten nach den Bildern des Auftraggebers, Knopf „Wissen“ im Hauptmenü.
- Level bis 170, Wissenspunkte ab Level 30 und aus zehn Erfolgen.
- Kräfte-Laden mit 13 Kräften für Affengeld, gelber Blitzknopf in der Partie, allein und im Koop.
- Upgrade-Seite und Turm-Panel neu nach dem Video.
- Werkbuch aus Hauptmenü, Kartenwahl und Pause entfernt.
- Netzprotokoll 9.

## Homescreen, Lade-Vorspann und Ritzel (veröffentlicht am 2026-12-31)

- 2026-12-30: Homescreen neu nach dem Bild des Auftraggebers: Dorf in 2,5D, das sich mit dem Finger schwenken lässt, neue Knöpfe links, rechts und unten.
- Neu im Hauptmenü: Bosse, Laden, Erfolge, Freunde und Schnelles Spiel mit einem Tipp.
- Lade-Vorspann mit Doppeldecker, zehn echten Ladeschritten, Ballons und Sturzflug; Antippen kürzt ihn ab.
- Das goldene Ritzel dreht sich wie im Video.
- 2026-12-31: Ruckler nach dem Erscheinen des Dorfs beseitigt, Hochformat und iPhone SE angepasst.

## Titelbild mit START (veröffentlicht am 2026-12-31)

- 2026-12-31: Titelbild neu nach dem Bild des Auftraggebers: rund 20 voll ausgebaute Affen und Helden um einen neuen plastischen Schriftzug, neue Ballons an allen Rändern, Luftschiff, Flugzeug und Hubschrauber.
- Affen zielen und schießen auf aufsteigende Ballons, große Ballons platzen beim Antippen.
- START und die Zeile darüber sind auf jedem Gerät frei: für 21 Bildschirmgrößen nachgerechnet.
- Auch der Vorspann zeigt jetzt die neuen Ballons.

## Lade-Vorspann läuft immer durch (veröffentlicht am 2026-12-31)

- 2026-12-31: Die Animation beim Öffnen lässt sich nicht mehr wegtippen und erscheint auch über Einladungs- und Freundschaftslinks.

## Animationen laufen auf jedem Gerät (veröffentlicht am 2026-12-31)

- 2026-12-31: „Bewegung reduzieren“ am iPhone oder iPad hielt alle Animationen im Spiel an. Jetzt entscheidet nur noch der Schalter in den Spieleinstellungen, und Animationen sind von Anfang an eingeschaltet.

## Upgrade-Seite in der Partie reagiert wieder (veröffentlicht am 2026-12-31)

- 2026-12-31: „Upgrades“ in der Partie öffnete eine Seite, die keinen Tipp annahm und sich ohne Tastatur nicht schließen ließ. Alle Knöpfe reagieren jetzt.
- Nach einem Sieg liegt die Upgrade-Seite eines neuen Affen nicht mehr unter dem Ergebnis-Fenster.

## Namens-Vorspann (veröffentlicht am 2026-12-31)

- 2026-12-31: Beim Öffnen steht zuerst „Claude Master 123“ auf Schwarz (bis zum Abend „created by Claude Profi 123“, auf Wunsch geändert). Danach springt das Claude-Logo mit „Claude Opus 5.5 ; 5.6“ herein, dann kommt der Flieger.
- Er läuft bei jedem Öffnen ganz durch, auch über Einladungs- und Freundschaftslinks.

## Aufgeräumter Homescreen, Profil, Posteingang und tägliche Belohnung (veröffentlicht am 2026-12-31)

- 2026-12-31: Homescreen nach den Bildern des Auftraggebers: Feld „Weiterspielen“, Laden-Knopf, Plus-Knopf, Lorbeerkranz, Totem und Polizei-Affe sind weg. Das Level steht als goldener Stern an einer Holzleiste mit XP.
- Tägliche Belohnung in der Truhe: jeden Tag Kräfte, Affengeld oder XP, am siebten Tag drei Kräfte. Die Tage zählen endlos weiter. Mit Enthüllung vor dem Sternenhimmel.
- Posteingang am Briefumschlag: sieben Updates mit Geschenk und Papierkorb.
- Pokale: 28 Erfolge (18 neue) bringen Pokale. Damit schaltet man 24 Bilder und 8 Banner frei, 12 Bilder und 4 Banner gibt es von Anfang an.
- Profil: Bild, Banner, Medaillen, Top-Helden, Top-Affen, Werte in fünf Gruppen und für jeden Affen einzeln. Bis zu sieben Werte lassen sich für Freunde anhaken.
- Freunde sehen das Profil, wenn man in der Freundesliste auf das Bild tippt. Ein Schalter im Profil stellt das ab.
- Spielstände: Die Kartenwahl öffnet bei der Karte mit dem neuesten Stand. Karte, Schwierigkeit und Spielart tragen dort ein Zeichen.

## Titelbild in 2,5D, ruhig und flüssig (veröffentlicht am 2027-01-01)

- 2027-01-01: Das Titelbild mit START ist jetzt ein Raum mit 28 bis 29 Tiefen: Himmel, Tafelberge, Wald, Wiese, Affen, Schriftzug, Ballons und unscharfe Ranken ganz vorn. Die Kamera pendelt langsam, Maus, Finger und Neigen des Geräts kippen sie leicht.
- Die Mitte ist groß, nach außen und hinten werden die Figuren kleiner. Der Schriftzug ist größer und dicker. START bleibt auf jedem Bildschirm frei.
- Weniger Bewegung: Die Affen atmen nur noch leicht, Ballons schweben langsam. Antippen lässt Ballons weiter platzen und Affen hüpfen.
- Fehler behoben: Der Propeller aus dem Vorspann drehte sich unsichtbar weiter und weckte den Prozessor während des ganzen Spiels.
- Gemessen ohne Grafikkarte, vorher → nachher: iPad quer in Chromium mit vierfach gebremstem Prozessor 2,7 → 19,7 Bilder je Sekunde, Handy quer 7,3 → 31, Safari-Technik 10,8 → 47,3. In Chromium hielt dabei die Sparstufe auf dem iPad die Bewegung an, auf dem Handy bewegte sich nur die Kamera. Auf echten Geräten nicht gemessen.

## Affen selbst aussuchen und Geschenkbox (veröffentlicht am 2027-01-01)

- 2027-01-01: Man startet nur mit dem Wurfpfeilaffen. Bei 20 Aufstiegen zwischen Level 2 und 26 erscheint sofort eine Auswahl mit Karten wie im Affenmenü: erst fünf Primär-Affen, dann sechs Militär, fünf Zauberer und vier Unterstützung. Antippen zeigt die Infos, „Freischalten“ bestätigt, danach kommt eine kurze Enthüllung mit Konfetti.
- Ab Level 30 steht auf dem Homescreen die Geschenkbox: sechs besondere Affen für 300.000 oder 350.000 geplatzte Ballons oder 2.000 Affengeld. Gezählt wird nur für den gewählten Affen, Wechseln ist jederzeit frei.
- Alte Spielstände behalten Level, XP, Affengeld und Upgrades und wählen ihre Affen einmal neu. Ein Fenster und eine Nachricht im Posteingang erklären es.
- Bauleiste, Affenmenü, Upgrade-Seite, Endbild, Einführung, Koop und Spielarten kennen die neue Freischaltung. „Nur Militär“ und „Nur Magie“ bleiben zu, bis man einen passenden Affen hat.
- Ambras Feuerbälle schmelzen ab ihrer Stufe 5 auch Blei, sonst wäre Leicht mit nur einem Affen nicht zu schaffen gewesen. Gemessen: 18 von 18 Partien auf Leicht gewonnen, schon auf Level 1. Auf Mittel gewinnen die drei Bots auf Level 2 bis 5 in 46 von 54 Partien.
- Geprüft: 872 Regeltests, 732 Bildschirme auf sieben Geräten ohne Befund, Bedienung mit Maus, Touch, Tastatur und im Koop, Leistung mit über 500 Ballons auf dem Feld.
- Schwierigkeit mit 1.680 Partien nachgemessen (`BALANCE_REPORT.md`) und mit dem Stand davor verglichen, je 80 Partien. Leicht bleibt gleich: schwacher Testspieler 57 → 56 Siege, mittlerer 67 → 67. Mittel ist schwerer, weil man früh weniger Affen hat: schwacher Testspieler 22 → 6 Siege, mittlerer 65 → 54. Nichts nachgestellt.
- Nebenbei behoben: Pfeiltasten erreichen in langen Listen wieder jede Zeile, das Schild „0/3“ an der Bananenplantage ist auf dem iPhone wieder klein.

## Zwölf neue Karten nach Vorlage (veröffentlicht am 2027-01-01)

- 2027-01-01: Fundament: Wege dürfen am Bildrand enden (kein Herzbaum, rote Pfeile zeigen hinaus, wer dort durchkommt, kostet Leben). Kartenschema, Generator und Prüfung kennen Karten ohne Herzbaum; Texte und Ranka-Sprüche sind dort neutral.
- 2027-01-01: Laufende Pfeile auf allen Karten in jeder Pause: grün hinein und verblassend, blass-orange bis rot hinaus, in gleitenden Gruppen; bei „Bewegung reduzieren“ stehen sie.
- 2027-01-01: Drei Beispielkarten ab Level 1: M22 Mühlenbucht (drehende Windmühle, Brandung), M26 Bonbontal (Zuckerstraße, Kekshaus, Zuckerwattebäume), M31 Heiße Quellen (sechs Becken, Basaltsäulen, Dampf), je mit eigener Musik.
- 2027-01-01: Nach der Rückmeldung die übrigen neun Karten: M21 Herbstschleifen, M23 Schrottplatz, M24 Strandbad, M25 Tannenhof, M27 Lotusinsel, M28 Schlittschuhsee, M29 Winterpark, M30 Kürbisnacht, M32 Kubismus. Jede mit eigener gemalter Landschaft, eigenem Musikstück und Platz für Boote, wo Wasser ist.
- 2027-01-01: Presse auf dem Schrottplatz: roter Knopf, einmal je Runde, zerquetscht alle Ballons darunter (Ereignis, Klang, Animation, Koop). Tannenhof: 24 Tannen mit Rundenschild, jede fällt in ihrer Runde von selbst, danach ist der Platz frei.
- 2027-01-01: Posteingang „Update 9!“ mit 100 Affengeld. Der Erfolg „Weltenbummler“ zählt jetzt 20 verschiedene Karten (es gibt 32).
- 2027-01-01: Geprüft: 965 Unit-Tests, alle 32 Karten gültig, Oberflächen-Prüfung auf allen Geräten, alte Karten und Regeln bit-identisch zum veröffentlichten Stand. Der Bot gewinnt alle zwölf neuen Karten auf Leicht und Mittel (72 von 72 Partien).
- 2027-01-01: Kubismus nach Rückmeldung: Linien 0,4 statt 1 Zelle breit, auch in der Bauregel (`wegBreite`), Randsteine schließen direkt an, Dreieck-Becken etwas größer. Rund 20 % mehr Bauplatz an Land. 967 Unit-Tests grün, alle anderen Karten unverändert, Bot gewinnt Leicht und Mittel ohne Verlust.

## Drei weitere Karten nach Vorlage (veröffentlicht am 2027-01-01)

- 2027-01-01: M33 Laufbahn: rote Tartanbahn mit vier weißen Kreisen, zwei halbrunde Becken für Boote, Hürden, Ballnetze und eine große Uhr, die mitläuft.
- 2027-01-01: M34 Hohle Stämme: Lehmwege zwischen Moosbeeten im Regen, türkises Becken, sechs bemooste Baumstämme. Darin sind die Ballons versteckt und lassen sich nicht treffen (neue Regel mit eigenem Hinweis beim ersten Mal).
- 2027-01-01: M35 Straßenende: rissige Landstraße durch die Wüste. Die Ballons wenden am Ende und kommen auf der anderen Spur zurück. Wasserloch für Boote, Kakteen, Staub und ein rollender Steppenläufer.
- 2027-01-01: Je ein eigenes Musikstück, Posteingang „Update 10!“ mit 100 Affengeld.
- 2027-01-01: Geprüft: 994 Unit-Tests, alle 35 Karten gültig, alte Karten und Regeln bit-identisch zum veröffentlichten Stand. Der Bot gewinnt alle drei Karten auf Leicht und Mittel (18 von 18 Partien). Ballons und Zeppelin tauchen sauber in die Stämme ab und wieder auf.

## Vier Karten für den Einstieg nach Vorlage (veröffentlicht am 2027-01-02)

- 2027-01-02: M36 Sesselbahn: vereiste Spur den Hang hinab und unter dem fahrenden Sessellift wieder hinauf, dazu Tannen, Schneekanonen und Skiständer.
- 2027-01-02: M37 Saftfabrik: dicke Rohre mit fließendem Orangensaft, großer Saftkessel für Boote, fliegende Helfer, hinter dem Warnstreifen ein Graspfad mit hohem Gras.
- 2027-01-02: M38 Goldgräberlager: Rundweg um das Goldfeld (linker Bogen doppelt), Flussbett mit drei Becken und Bretterbrücken, Zelt, Lagerfeuer, funkelnde Kristalle.
- 2027-01-02: M39 Heckengarten: gleichmäßiger Treppenweg, drei Hecken im Steintrog und ein Affe aus Stein in der Mitte.
- 2027-01-02: Je ein eigenes Musikstück, Posteingang „Update 11!“ mit 100 Affengeld.
- 2027-01-02: Geprüft: 1022 Unit-Tests, alle 39 Karten gültig, Oberfläche auf allen Geräten ohne roten Punkt, Bedientests am PC und mit Touch bestanden. Alte Karten und Regeln bit-identisch zum veröffentlichten Stand. Der Bot gewinnt alle vier Karten auf Leicht und Mittel (16 von 16 Partien). Koop zu zweit auf allen vier Karten: gleiche Affen und gleiche Ballonzahl auf beiden Geräten. Boote schwimmen im Saftkessel und im Becken des Goldgräberlagers.

## Straßenende ohne Hindernisse (veröffentlicht am 2027-01-02)

- 2027-01-02: Die acht Hindernisse (sechs Kakteen, zwei Reifenstapel) auf M35 Straßenende sind weg, der Platz ist von Anfang an frei.

## Affenleiste mit allen Affen (veröffentlicht am 2027-01-02)

- 2027-01-02: Jeder Affe steht in der Leiste. Noch nicht freigeschaltete sind grau, haben ein Schloss und nennen ihr Level oder die Geschenkbox.

## Freies Platzieren ohne Raster (veröffentlicht am 2027-01-02)

- 2027-01-02: Türme stehen auf den Punkt genau dort, wo man sie hinschiebt. Die roten Kästchenflächen und das unsichtbare Viertelfeld-Raster sind weg.
- 2027-01-02: Losgelassen auf einer verbotenen Stelle bleibt der Turm rot schweben. Ein Wisch irgendwo auf dem Bild schiebt ihn um genau denselben Weg weiter, ein Tipp setzt ihn auf die getippte Stelle.
- 2027-01-02: Grauer Kreis und weißer Umriss, wenn es geht, alles rot, wenn nicht. Oben rechts steht beim Platzieren nur ein rotes X zum Abbrechen.
- 2027-01-02: Geprüft: 1026 Unit-Tests, echter Fingertest auf zwei Handys und zwei iPads, dazu Maus am PC, Koop (gleiche Stelle auf beiden Geräten, geteilte Karte). Ballons und Türme rechnen bit-identisch zum veröffentlichten Stand.

## Feineres Zurechtschieben (veröffentlicht am 2027-01-02)

- 2027-01-02: Ein schwebender Turm wandert nur noch halb so weit wie der Finger. Man wischt also weiter und trifft die Stelle genauer. Ein kurzer Tipp setzt ihn wie bisher direkt auf die Stelle.
