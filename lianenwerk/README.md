# Lianenwerk

2D-Tower-Defense im Browser: Die Affen-Techniker der Lianenwerk-Kolonie verteidigen den Herzbaum gegen die Ballonflotten des Konzerns Grauwerk. Solo und im Koop für bis zu vier Spieler, auf Deutsch, ohne Konto, ohne Werbung. Grafik, Klänge und Musik entstehen vollständig im Browser.

- **Spielen:** https://lianenwerk.onrender.com/
- **Fortschrittsseite:** https://lianenwerk.onrender.com/fortschritt/

Inhalt: 27 Türme mit je 15 Upgrades (3 Pfade × 5 Stufen, Regel 5/2/0), 12 Ballons und 5 Luftschiffe mit den Zusätzen Camo, Regrow und Fortified, 140 feste Runden (normal und alternativ), Affenwissen mit 145 Verbesserungen in sechs Zweigen, 13 kaufbare Kräfte, Boss-Kampf gegen 7 Bosse in fünf Stufen (normal und Elite), 20 Karten mit eigenen Regeln und eigener Musik, drei Schwierigkeiten (Leicht 40, Mittel 60, Schwer 80 Runden) mit zusammen 17 Spielarten, Medaillen und Affengeld, freies Spiel nach dem Sieg mit Rekord je Karte, Freunde ohne Konto (Code, Anfragen, Einladungen), Schnelles Spiel und täglich eine Koop-Tagesaufgabe, 170 Level, bei 20 Aufstiegen einen Affen zum Aussuchen, Geschenkbox mit sechs weiteren Affen ab Level 30, tägliche Belohnung, Posteingang, 28 Erfolge mit Pokalen für Bilder und Banner, Profil (auch für Freunde), Tutorial mit Ranka.

## Steuerung

| Maus und Tastatur | Touch |
|---|---|
| Turm aus der Bauleiste ziehen oder anklicken und aufs Feld klicken; `Q`–`I` wählen die sichtbaren Türme | Turm aus der Bauleiste ziehen oder antippen und den Bauplatz antippen. Passt er nicht, schwebt er: irgendwo wischen schiebt ihn zurecht, das rote X legt ihn zurück |
| Turm anklicken: Panel mit Upgrades, Zielmodus, Verkaufen, Fähigkeit | Turm antippen; langes Drücken auf einen Ballon zeigt seine Schichten |
| `Leertaste` Runde starten bzw. Vorlauf, `F` Vorlauf ×1/×2/×3, `A` Auto-Start | Start-Taste, Vorlauf und Auto in der Start-Gruppe unten rechts |
| `Z` `X` `C` Upgrade Pfad A/B/C, `Tab` Zielmodus, `V` Fähigkeit, `Entf` verkaufen | Im Turm-Panel |
| `1`–`9` Fähigkeiten-Gruppen, `[` `]` Affengruppe der Bauleiste, `H` Upgrade-Seite, `K` Kräfte | |
| `Esc` oder `P` Pause, `F11` Vollbild | Pause-Knopf |

Im Koop zusätzlich: Bananen senden, Schnell-Chat und Emotes über die Spielerleiste, Alt+Klick (Touch: langes Drücken aufs freie Feld) setzt einen Marker.

Adress-Zusätze für Entwicklung und Prüfung: `?debug=1` Entwicklermenü (Level, Freischaltungen, Bananen, Runde überspringen, Boss), `?unlockall=1` alles frei für diese Sitzung, `?karte=M01&modus=schwer&art=halb` startet direkt eine Spielart, `?startwert=7` fester Zufallswert der Partie (nur mit `?debug=1`), `?perf=1` Leistungsanzeige, auch unter Einstellungen → Grafik (FPS, Frame-Zeit Ø/P95, Tick-Zeit, Entitäten, Speicher), `?server=wss://…/ws` anderer Koop-Server, `?freund=CODE` öffnet „Freund hinzufügen“ mit diesem Code, `?ui-katalog=sieg` (auch `freispiel`, `niederlage`, `koop`, `tag`, `statistik`) zeigt die Endbildschirme.

## Lokal starten

Voraussetzung: Node.js 20 oder neuer (getestet mit 22).

```bash
npm ci
npm run dev            # Spiel mit Vite: http://localhost:5173
npm run dev:server     # Koop-Server: ws://localhost:8787/ws (das Spiel findet ihn auf localhost von selbst)
```

Zu zweit lokal: beide Befehle starten, im Spiel „Zusammen spielen“ → „Raum erstellen“, den Einladungslink in einem privaten Fenster öffnen (eigenes Profil).

Produktions-Build: `npm run build:client` (nach `packages/client/dist`), ansehen mit `npm run preview`.

## Tests

| Befehl | Was er prüft | Dauer |
|---|---|---|
| `npm run check` | Typprüfung, Datenvalidierung (JSON-Schemas, Querverweise), Kartenvalidierung, alle Vitest-Tests | ~1 min |
| `npm test` | Vitest: Sim-Regeln, Runden, Bosse, Daten, Turmwerte gegen den Katalog, Karten, Koop (Mehrclient, Chaos, Last), Speichern, Texte, Audio, Balance-Prüfungen, Originalität, Leistung | ~45 s |
| `npm run test:perf` | 1500 Entitäten unter 8 ms pro Tick; 80 Runden bei ×3 ohne Speicherwachstum über 20 % | ~15 s |
| `npm run test:ui` | Playwright im echten Browser: alle Bildschirme (auch Sieg und Niederlage), Desktop, iPhone, iPad, Android, Ziehen-und-Ablegen, Tippen, Upgrade-Kauf, Fortsetzen, Drehen, Fehlerbildschirme, Koop mit Bananen senden; Tippflächen ≥ 48 px auf jedem Bildschirm, auch auf dem iPhone SE. Referenz-Screenshots in `tests/screenshots` | ~4 min |
| `npm run test:soak` | 30 Minuten Zufallsbedienung im Browser (wiederholbar über `--seed`), keine Konsolenfehler erlaubt | 30 min |
| `npm run test:abnahme` | Abnahme der Oberfläche ohne Mensch (rund 10 min): Messung aller Bildschirme auf 8 Größen, Pfadfarben, unberührte Simulation, Unit-Tests, Funktionsdurchlauf auf 4 Größen, Tastatur, Drehen, Anzeigehilfen, Rechenzeit je Bild; Ergebnis in `docs/ui-screens/check-ui.json` |
| `npm run test:fps` | Bildrate im Browser als Ersatz für ein echtes Mittelklasse-Handy: Pixel 7 quer, CPU 4× gedrosselt, M10 Schwer mit vollem Ausbau und späten Runden; liest das Perf-Overlay. Headless ohne GPU, also nur ein Anhaltspunkt (Ergebnis und Grund in `DECISIONS.md`) | ~2 min |
| `node tests/bananen/run-all.mjs` | Alle Prüfpunkte zu Bananen und Plantage: Regression ohne Plantage, Regeln, Netz, Speichern, Begriffe, Bedienung im Browser, Balance-Zielwerte, Leistung | ~4 min |
| `npm run balance` | Balance-Simulator mit vier Bots, schreibt `BALANCE_REPORT.md` und die Kurven in `docs/balance` | ~40 min auf 4 Prozessorkernen |

`test:ui` und `test:soak` bauen den Client bei Bedarf, starten `vite preview` und den Koop-Server selbst und räumen danach auf. Optionen: `-- --build` (neu bauen), `-- --url http://…` (gegen eine laufende Seite), `test:ui -- --nur desktop|touch|fehler|koop`, `test:soak -- --minuten 5 --seed 7`, `test:fps -- --drossel 6`. Playwright steht in den devDependencies; einmalig `npx playwright install chromium`, falls noch kein Chromium da ist (oder `LW_CHROMIUM=/pfad/zu/chrome` setzen).

Weitere Werkzeuge:

```bash
npm run validate                 # nur Datenvalidierung
npm run validate:maps            # Kartenregeln (Weglänge, Bauplätze, Abdeckung)
npm run audio:pegel              # Pegelausgleich aller Klänge und Unterscheidbarkeit der 27 Turmklänge prüfen (rendert offline im Browser)
npm run audio:pegel -- --write   # Pegel neu messen und packages/client/src/audio/levels.ts schreiben
npm run upgrade-texte            # Upgrade-Beschreibungen aus den Werten neu erzeugen
```

## Balance-Simulator

`tools/balance` spielt komplette Solo-Partien headless mit der echten Simulation. Bot A („Allrounder“) kauft nach Nutzen pro Banane und plant jeden Turm als 5/2-Ausbau. Bot B („Spezialist“) nutzt 3–4 Turmtypen. Bot C („Schwach“) spielt absichtlich ungeschickt. Bot D („Farmer“) baut zuerst Bananenplantagen. Der Bericht vergleicht die Siegquoten von Bot A mit den Zielwerten aus 8.6. Dazu kommen Kurven für Leben und Bananen je Runde, Lebensverlust in Luftschiff-Runden, Einstiegs-, Wirtschafts-, Vollausbau- und Matrix-Test sowie die Ausgaben je Turm.

```bash
npm run balance                              # Bots A, B, C, Läufe wie im Bericht
npm run balance -- --plantage --bots A,D     # dieselben Partien mit Bananenplantage
npx tsx tools/balance/farm.ts --kurz         # Ertrag und Rückzahlung je Pfad messen (ohne --kurz: alle Modi)
npm run balance -- --runs 12 --bots A        # schneller Probelauf
BAL_OVERRIDE='{"hp":{"moab":300}}' npm run balance -- --runs 12 --bots A --modes mittel
```

`BAL_OVERRIDE` ändert Daten nur für den Lauf (Felder `hp`, `balance`, `modes`, `diff`); der Bericht vermerkt das. Die Messtabelle der Türme liegt in `tools/balance/.cache` und wird neu gemessen, sobald sich Turm- oder Balancedaten ändern.

## Aufbau

- `packages/sim` – reine Spiellogik ohne DOM (läuft im Browser-Worker und auf dem Koop-Server)
- `packages/server` – Koop-Server (Node, WebSocket): Räume, Lobby, server-autoritative Partie, binäre Delta-Snapshots
- `packages/client` – Rendering (Canvas), Oberfläche, Eingabe, Audio
- `data` – Türme, Ballons und Bosse (`enemies.json`), feste Runden (`runden.json`), Modi, Balance, Karten, Musik, Texte als JSON; Schemas in `data/schemas`
- `tools` – Validatoren, Kartengenerator, Balance-Simulator (`balance`), Leistungsmessung (`perf`), Browser-Tests (`ui`), Fortschrittsseite
- `tests` – Vitest-Tests; `tests/screenshots` Referenzbilder der UI-Tests
- `DECISIONS.md` – Entscheidungen mit Begründung und Originalitäts-Prüfprotokoll
- `PROGRESS.md` – Fortschrittsprotokoll und Abnahme-Checkliste
- `BALANCE_REPORT.md` – Ergebnis des Balance-Simulators
- `docs/gesamt-abschlussbericht.md` – Abschlussbericht aller vier Teile mit offenen Punkten und Checklisten
- `docs/neue-tuerme-bericht.md` – die 27 neuen Affentürme: Inhalt, Unterschiede zum Original, Schwierigkeit und Prüfungen

## Deploy auf Render

Das Spiel ist eine statische Seite; der Koop-Server ist ein eigener Node-Dienst. Beide kommen direkt aus diesem Repository (Unterordner `lianenwerk`).

### 1. Spiel (Static Site)

Render → **New → Static Site** → Repository verbinden, dann:

| Einstellung | Wert |
|---|---|
| Branch | der Branch, der ausgeliefert werden soll |
| Root Directory | `lianenwerk` |
| Build Command | `node tools/build-site.mjs` |
| Publish Directory | `public` |
| Umgebung | `NODE_VERSION=22` |

`tools/build-site.mjs` installiert die Abhängigkeiten (`npm ci`), baut das Spiel nach `public/` und die Fortschrittsseite nach `public/fortschritt/`. Mit Auto-Deploy baut Render bei jedem Push neu. Unter „Redirects/Rewrites“ ist nichts nötig: Das Spiel hat nur eine Seite, Einladungslinks nutzen `?raum=CODE`.

### 2. Koop-Server (Web Service)

Läuft seit 2026-12-25 als `lianenwerk-koop` (Free, Frankfurt) unter `wss://lianenwerk-koop.onrender.com/ws`, baut vom Branch `claude/keen-davinci-svrfqe`. Diese Adresse ist im Spiel voreingestellt. Jeder Push, der den Ordner `lianenwerk` ändert, startet den Server neu und beendet laufende Partien. So legt man ihn neu an:

Am einfachsten als Blueprint: Render → **New → Blueprint** → dieses Repository, Blueprint-Pfad `lianenwerk/render.yaml`. Von Hand:

| Einstellung | Wert |
|---|---|
| Runtime | Node, Plan Free reicht |
| Root Directory | `lianenwerk` |
| Build Command | `npm ci --include=dev && npm run build:server` |
| Start Command | `node dist-server/server.cjs` |
| Health Check Path | `/health` |
| Umgebung | `NODE_VERSION=22`, `ALLOWED_ORIGINS=https://<deine-static-site>.onrender.com`, optional `MAX_ROOMS=200` |

Danach in `config.json` die Adresse eintragen (`KOOP_SERVER`: `wss://<dein-dienst>.onrender.com/ws`) und pushen. Ein schlafender Free-Dienst braucht beim ersten Aufruf bis zu einer Minute; das Spiel zeigt dann „Server wird geweckt …“ und verbindet sich selbst. Prüfen: `curl https://<dein-dienst>.onrender.com/health`.

Lokal wie auf Render: `npm run build:server && PORT=8787 npm run server`.

### 3. Betreiberangaben

`config.json` im Ordner `lianenwerk` enthält `BETREIBER_NAME`, `BETREIBER_ANSCHRIFT` (Zeilenumbrüche als `\n`) und `BETREIBER_KONTAKT`. Diese Angaben erscheinen im Info-Bildschirm unter Impressum. Leere Felder zeigen sichtbar „Vom Betreiber auszufüllen“. Lianenwerk speichert nur im Browser (localStorage) und setzt keine Cookies; der Koop-Server speichert nichts dauerhaft.

## Fortschrittsseite

Quelle ist `progress.json` (Phasen, Aufgaben, Inhaltszähler, Tests, Protokoll), dargestellt von `site/index.html`.

```bash
node tools/progress.mjs log "Was gerade passiert ist"
node tools/progress.mjs task 10 3 ja     # Aufgabe 3 in Phase 10 abhaken
node tools/progress.mjs phase 10 fertig
node tools/progress.mjs tests 600 600
node tools/progress.mjs ziel 6 ja "Hinweis, der unter dem Punkt erscheint"
node tools/progress.mjs zeigen
```

Lokal ansehen: `node tools/build-site.mjs && python3 -m http.server -d public 8080`, dann `http://localhost:8080/` (Spiel) und `http://localhost:8080/fortschritt/`.
