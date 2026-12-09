# Gartenwächter – Fortschritt

Live: https://gartenwaechter.onrender.com · Fortschrittsseite: https://gartenwaechter.onrender.com/fortschritt.html

| # | Phase | Status |
|---|-------|--------|
| 1 | Fundament (Build, Sprite-Caches, Spielschleife) | fertig |
| 2 | Kern-Prototyp (Reihen, Sonne, Karten, Rasenflitzer, Wellen) | fertig |
| 3 | Alle 28 Pflanzen | fertig |
| 4 | Alle 19 Matschlinge | fertig |
| 5 | Almanach | fertig |
| 6 | Welten 2–7 | fertig |
| 7 | Level-Varianten & Bosse | fertig |
| 8 | Bonus-Level & Endlosmodus | fertig |
| 9 | Meta-Progression (Laden, Erfolge, Kosmetik) | fertig |
| 10 | Audio | fertig |
| 11 | Polish | fertig |
| 12 | Balancing (Bot-Simulator) | fertig |
| 13 | QA & Performance | fertig |

## Aufbau
- `src/core/` – Spiellogik ohne DOM (läuft auch in Node: Bot-Simulator)
- `src/app/` – Grafik, Effekte, HUD, Eingabe, Menüs, Audio, Hauptschleife
- `node tools/build.js` → `site/index.html` (eine Datei, alles inline)
- `site/index.html?sim=1&n=50&w=1` – Bot-Simulator im Browser
- `node tools/calibrate.js` – kalibriert alle Level per Bot-Simulator, schreibt `src/core/05_calib.js` und `BALANCING.md`

## Tests (Stand Abschluss)
- **Desktop 1280×720**: alle Bildschirme, alle 28 Pflanzen, 19 Matschlinge und 7 Bosse im Spiel geprüft (Galerie-Screenshots je Welt).
- **Handy quer 844×390 (Touch)**: Tutorial 1-1 komplett per Antippen (Karte → Feld → Sonne einsammeln), Ziehen von Karten aufs Feld, Menüs ohne abgeschnittene Knöpfe.
- **Tastatur**: Karten 1–0, Cursor per Pfeilen/WASD, Pflanzen mit Enter, Schaufel S, Pause P/Esc.
- **Dauerregen 30 Spielminuten** (Bot spielt, Spieltempo erhöht): keine Fehler, JS-Heap 4–8 MB, Frame-Zeit unter 3 ms.
- **Balancing**: siehe `BALANCING.md` – Bosse 28–48 % (Ziel 35–45 %), Welt 1 bewusst leichter.

## Bekannte Abweichungen
- Welt 1: Der Bot gewinnt häufiger als die Zielquote (Multiplikator gedeckelt, damit Einsteiger nicht überfordert werden).
- 4-5 (Bot 53 % statt 70 %) und B4-1 (88 % statt 60 %) liegen außerhalb ±15 Punkte.
- 7-10 Glutzahn: Bot 28 % (Ziel 35–45 %) – als Finale bewusst etwas härter gelassen.
