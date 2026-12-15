# Lianenwerk

2D-Tower-Defense im Browser: Die Affen-Techniker der Lianenwerk-Kolonie verteidigen den Herzbaum gegen die Rostlinge des Konzerns Grauwerk. Solo und Koop für bis zu vier Spieler.

Das Projekt ist im Aufbau.

- Spiel (aktueller Stand): https://lianenwerk.onrender.com/
- Fortschrittsseite: https://lianenwerk.onrender.com/fortschritt/

## Entwickeln

Voraussetzung: Node.js 20 oder neuer.

```bash
npm ci
npm run dev            # Spiel lokal mit Vite (http://localhost:5173)
npm run check          # Typprüfung, Datenvalidierung, Kartenvalidierung, Tests
npm run build:client   # Spiel nach packages/client/dist bauen
```

Einzelne Prüfungen:

```bash
npm run typecheck
npm run validate        # JSON-Schemas und Querverweise in data/
npm run validate:maps   # Kartenregeln (Weglänge, Bauplätze, …); mit -- --progress auch in PROGRESS.md
npm test
```

## Aufbau

- `packages/sim` – reine Spiellogik ohne DOM (läuft im Browser-Worker und später auf dem Koop-Server)
- `packages/client` – Rendering (Canvas), Oberfläche, Eingabe
- `data` – Türme, Rostlinge, Modi, Balance, Karten, Texte als JSON; Schemas in `data/schemas`
- `tools` – Validatoren, Platzwahl für Tests, Fortschrittsseite
- `tests` – Vitest-Tests
- `DECISIONS.md` – Entscheidungen mit Begründung, `PROGRESS.md` – Fortschrittsprotokoll

## Fortschrittsseite und Deploy

- Quelle: `progress.json` (Phasen, Aufgaben, Inhaltszähler, Tests, Protokoll), dargestellt von `site/index.html`.
- Render (Static Site, Root Directory `lianenwerk`, Publish Directory `public`) führt bei jedem Push `node tools/build-site.mjs` aus. Das Skript baut das Spiel nach `public/` und die Fortschrittsseite nach `public/fortschritt/`.
- Pflegen:

```bash
node tools/progress.mjs log "Was gerade passiert ist"
node tools/progress.mjs task 1 3          # Aufgabe 3 in Phase 1 abhaken
node tools/progress.mjs phase 1 fertig
node tools/progress.mjs zahl tuerme 5
node tools/progress.mjs tests 120 120
node tools/progress.mjs zeigen
```

Lokal ansehen: `node tools/build-site.mjs && python3 -m http.server -d public 8080`, dann `http://localhost:8080/` (Spiel) und `http://localhost:8080/fortschritt/` öffnen.
