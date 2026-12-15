# Lianenwerk

2D-Tower-Defense im Browser: Die Affen-Techniker der Lianenwerk-Kolonie verteidigen den Herzbaum gegen die Rostlinge des Konzerns Grauwerk. Solo und Koop für bis zu vier Spieler.

Das Projekt ist im Aufbau. Den aktuellen Stand zeigt die Fortschrittsseite: https://lianenwerk.onrender.com/

## Fortschrittsseite

- Quelle: `progress.json` (Phasen, Aufgaben, Inhaltszähler, Tests, Protokoll), dargestellt von `site/index.html`.
- Bauen: `node tools/build-site.mjs` erzeugt `public/`. Render (Static Site, Root Directory `lianenwerk`, Publish Directory `public`) führt genau diesen Befehl bei jedem Push aus.
- Pflegen:

```bash
node tools/progress.mjs log "Was gerade passiert ist"
node tools/progress.mjs task 1 3          # Aufgabe 3 in Phase 1 abhaken
node tools/progress.mjs phase 1 fertig
node tools/progress.mjs zahl tuerme 5
node tools/progress.mjs tests 120 120
node tools/progress.mjs zeigen
```

Lokal ansehen: `node tools/build-site.mjs && python3 -m http.server -d public 8080`, dann `http://localhost:8080/` öffnen.
