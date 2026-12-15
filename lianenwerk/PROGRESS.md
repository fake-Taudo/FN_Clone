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

<!-- karten-validierung:start -->
### Kartenvalidierung (automatisch, 2026-12-15)

Grenzen: Weg 45–110 Zellen · bebaubar ≥ 18 % · ≥ 25 Bauplätze mit ≥ 12 Zellen Weg in Reichweite 4

| Karte | Name | Weg (Zellen) | bebaubar | Bauplätze | Wasserplätze | Ergebnis |
|---|---|---|---|---|---|---|
| M01 | Wurzelpfad | 77.9 | 53.2 % | 51 | 0 | ✓ |
<!-- karten-validierung:ende -->
