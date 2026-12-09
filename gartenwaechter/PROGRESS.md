# Gartenwächter – Fortschritt

Live: https://gartenwaechter.onrender.com · Fortschrittsseite: https://gartenwaechter.onrender.com/fortschritt.html

| # | Phase | Status |
|---|-------|--------|
| 1 | Fundament (Build, Sprite-Caches, Spielschleife) | fertig |
| 2 | Kern-Prototyp (Reihen, Sonne, Karten, Rasenflitzer, Wellen) | fertig |
| 3 | Alle 28 Pflanzen | fertig |
| 4 | Alle 19 Matschlinge | fertig |
| 5 | Almanach | in Arbeit |
| 6 | Welten 2–7 | offen |
| 7 | Level-Varianten & Bosse | offen |
| 8 | Bonus-Level & Endlosmodus | offen |
| 9 | Meta-Progression (Laden, Erfolge, Kosmetik) | offen |
| 10 | Audio | offen |
| 11 | Polish | offen |
| 12 | Balancing (Bot-Simulator) | offen |
| 13 | QA & Performance | offen |

## Aufbau
- `src/core/` – Spiellogik ohne DOM (läuft auch in Node: Bot-Simulator)
- `src/app/` – Grafik, Effekte, HUD, Eingabe, Menüs, Audio, Hauptschleife
- `node tools/build.js` → `site/index.html` (eine Datei, alles inline)
- `site/index.html?sim=1&n=50&w=1` – Bot-Simulator im Browser
