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
npm run dev:server     # Koop-Server lokal (ws://localhost:8787/ws), Spiel findet ihn auf localhost von selbst
```

Einzelne Prüfungen:

```bash
npm run typecheck
npm run validate        # JSON-Schemas und Querverweise in data/
npm run validate:maps   # Kartenregeln (Weglänge, Bauplätze, …); mit -- --progress auch in PROGRESS.md
npm test
```

Ton und Musik (`packages/client/src/audio`): Alles wird im Browser erzeugt, es gibt keine Samples. Nach Änderungen an Klangrezepten oder an `data/music.json` die Pegel neu messen; das braucht Chromium über Playwright:

```bash
npm run audio:pegel             # prüft den Pegelausgleich (rendert alle Klänge offline im Browser)
npm run audio:pegel -- --write  # misst neu und schreibt packages/client/src/audio/levels.ts
```

## Aufbau

- `packages/sim` – reine Spiellogik ohne DOM (läuft im Browser-Worker und später auf dem Koop-Server)
- `packages/server` – Koop-Server (Node, WebSocket): Räume, Lobby, server-autoritative Partie, Delta-Snapshots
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

## Koop-Server

Der Koop-Server ist ein eigener Node-Dienst. Er führt die Partie aus (server-autoritativ), die Browser schicken nur Befehle und bekommen 20-mal pro Sekunde einen binären Delta-Snapshot (etwa 1–3 KB/s pro Spieler).

```bash
npm run build:server   # bündelt packages/server nach dist-server/server.cjs (esbuild)
npm run server         # startet das Bündel; PORT (Standard 8787), ALLOWED_ORIGINS, MAX_ROOMS
curl localhost:8787/health
```

Auf Render als Web Service (Free reicht), siehe `render.yaml`:

| Einstellung | Wert |
|---|---|
| Root Directory | `lianenwerk` |
| Build Command | `npm ci --include=dev && npm run build:server` |
| Start Command | `node dist-server/server.cjs` |
| Health Check Path | `/health` |
| Umgebung | `NODE_VERSION=22`, `ALLOWED_ORIGINS=https://lianenwerk.onrender.com` |

Lokal zu zweit ausprobieren: `npm run dev:server` und `npm run dev` starten, im Spiel „Zusammen spielen“ → „Raum erstellen“, den Einladungslink in einem zweiten Browserfenster (privates Fenster, damit es ein eigenes Profil hat) öffnen.

Koop-Tests: `npx vitest run tests/server.test.ts tests/coopnet.test.ts` (Räume und Rechte, 4 Bots über 20 Runden, Chaos mit Trennungen und doppelten Befehlen, Last mit 50 Räumen).

Das Spiel verbindet sich auf `localhost` mit `ws://localhost:8787/ws`, sonst mit der Adresse aus `config.json` (`KOOP_SERVER`). Zum Ausprobieren eines anderen Servers: `?server=wss://…/ws` an die Spiel-Adresse hängen. Ein schlafender Free-Dienst braucht beim ersten Aufruf bis zu einer Minute; das Spiel zeigt dann „Server wird geweckt …“.
