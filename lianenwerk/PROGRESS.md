# Fortschritt

Live-Ansicht: siehe Fortschrittsseite auf Render (Adresse in `README.md`). Maschinenlesbarer Stand: `progress.json`.

## Phase 1 · Fundament (fertig)

- 2026-12-15: Fortschrittsseite angelegt (`site/`, `tools/build-site.mjs`, `tools/progress.mjs`). Lokal gebaut und auf Desktop (1280 px) und iPhone 13 geprüft, keine Konsolenfehler.
- 2026-12-15: Simulationskern (Weg, Rostlinge, Schaden, Hüllen, Kinder, Wellen-Generator, Wirtschaft, 5/2/0-Regel) mit Tests.
- 2026-12-15: Client: Ladebildschirm, Spielfeld mit Hintergrund-Ebene (Boden, Weg-Rinne, Deko, Hindernisse, Herzbaum) und dynamischer Ebene, vorgerenderte Rostling-Sprites, Partikel und schwebende Kerne, HUD (Leben, Kerne, Runde, Pause, Vorlauf, Auto-Start, Info, Los!-Knopf mit Rundenvorschau), Bauleiste, Platzieren per Ziehen oder Tippen mit Geist-Turm und Kurzgrund, Turm-Panel (Zielmodi, Pfade A/B/C, Vorschau, Verkaufen, Fähigkeit), Hindernisse wegräumen, Fähigkeiten-Leiste, Tastenkürzel aus Anhang B, Pause, Sieg/Niederlage, Hinweis „Bitte Gerät drehen“.
- 2026-12-15: Datenformate mit JSON-Schemas (`data/schemas/`), `npm run validate` und `npm run validate:maps`. M01 für die Bauplatz-Regel umgebaut.
- 2026-12-15: Geprüft mit Playwright: Desktop 1280 × 720 und iPhone 13 quer (Ziehen, Tippen, Panel, Hochformat-Hinweis). Durchspiel über die Oberfläche: 2 × T01 + B1 schaffen Runde 1–6 ohne Lebensverlust, keine Konsolenfehler.
- Tests: 33/33 grün (Sim, Wellen, Balance-Formeln, Daten, Karten).

<!-- karten-validierung:start -->
### Kartenvalidierung (automatisch, 2026-12-15)

Grenzen: Weg 45–110 Zellen · bebaubar ≥ 18 % · ≥ 25 Bauplätze mit ≥ 12 Zellen Weg in Reichweite 4

| Karte | Name | Weg (Zellen) | bebaubar | Bauplätze | Wasserplätze | Ergebnis |
|---|---|---|---|---|---|---|
| M01 | Wurzelpfad | 77.9 | 53.2 % | 51 | 0 | ✓ |
<!-- karten-validierung:ende -->
