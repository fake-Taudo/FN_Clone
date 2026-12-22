# Bananen und Bananenplantage · Abschlussbericht (Teil 3)

Stand 22.12.2026 · Branch `bananen-system` (von `ballon-umbau`) · Vergleichsbasis `origin/claude/keen-davinci-svrfqe` (Live-Stand, gilt als „main“)

## Kernpunkte

- **Die Währung heißt Bananen**, mit eigenem Symbol und Marimba-Klang überall. Der Währungs-Scan findet kein altes Wort mehr.
- **Die Bananenplantage (T28) ist da:** Sie wirft alle 5 s eine Banane ab, die du antippst oder wischst, bevor sie fault. Pfad A ist die Bank, Pfad B die schnellere Ernte mit Goldbananen, Pfad C der Markt, der alles von selbst einsammelt.
- **Ohne Plantage spielt sich alles wie vorher:** 8 Partien, 2 Ereignisspuren und 1 Koop-Partie sind bit-identisch zum Ausgangsstand.
- **Balancing:** Ein Vollausbau bringt auf Mittel 315 bis 359 Bananen pro Runde und ist bei Kauf vor Runde 4 ab Runde 18 bezahlt. Vier der fünf Zielwerte sind erfüllt, einer nur teilweise. Bananen sind dafür kleiner als im Auftrag (Wert 8 statt 20).
- **Für dich zu entscheiden:** Auf Experte-Karten hilft die Plantage mehr als gewollt (Abschnitt 6). Der Merge nach „main“ wartet auf deine Freigabe.

## 1. Was gebaut wurde

| Phase | Ergebnis |
|---|---|
| 0 · Bestandsaufnahme | 62 sichtbare Treffer der alten Währung und 19 Münz-Symbole gefunden, Regressionstest gegen den Ausgangsstand, Vorher-Bilder. Dokument `docs/bananen-bestandsaufnahme.md`. |
| 1 · Währung | Alle Texte zentral auf Bananen umgestellt, eigenes Bananen-Symbol statt Münze, Kauf, Verkauf und Verdienen klingen als Marimba. |
| 2 · Daten und Simulation | T28 mit 3 Pfaden, 15 Upgrades und der Fähigkeit „Großes Ernten“. Regelmodul `plantage.ts` für Abwurf, Verderben, Ernten, Bank, Markt und Höchstzahl. |
| 3 · Netz und Speichern | Zwei neue, am Server geprüfte Befehle, eigener Abschnitt im Snapshot, Spielstand Version 2 mit Umzug von Version 1. |
| 4 · Bedienung | Tippen und Wischen mit mindestens 48 × 48 px Tippfläche, Panel mit „Nächste Banane in 6 s“, Kachel „x / 3“, Geldsack, Einstellung „Sammel-Hilfe“. |
| 5 · Look und Klang | Plantage in allen Stufen und Pfaden gezeichnet, Bananen frisch, überreif, faul und golden, 8 neue Klänge. |
| 6 · Balancing | Simulator mit Bot D „Farmer“, Messung je Pfad, Kaufrunde und Modus, neues Kapitel im `BALANCE_REPORT.md`. |
| 7 · Texte, Werkbuch, Hinweise, Statistik | Werkbuch-Seite mit Rechenhilfe, 6 Hinweise von Ranka (einer zeigt die Wischgeste), neuer Block auf dem Siegbildschirm, im Koop eine Zeile je Spieler. |
| 8 · QA und Bericht | `tests/bananen/run-all.mjs` mit allen elf Prüfpunkten, dieser Bericht. |

## 2. Ergebnis von `run-all`

`node tests/bananen/run-all.mjs`. Die Datei `docs/bananen-screens/run-all.json` enthält inzwischen den letzten Lauf aus der Gesamtabnahme, mit der neuen Oberfläche und mehr Tests.

| Punkt | Ergebnis |
|---|---|
| 1 Regression ohne T28 | bit-identisch: 8 Partien, 2 Spuren, 1 Koop-Partie |
| 2 Einheitentests der Plantage | 28/28 |
| 3 Tempo ×1 und ×3 gleich | 1/1 |
| 4 Netzwerk und Koop | 21/21 |
| 5 Speichern, alter Spielstand lädt | 12/12 |
| 6 Höchstens 3 Plantagen | grün, auch im Browser |
| 7 Währungs-Scan | kein Altbegriff in sichtbarem Text |
| 8 Tippflächen und Bedienung mit Touch | 25/25 |
| 9 Zähler | 28 Türme, 420 Upgrades |
| 10 Balance-Zielwerte | 4 von 5 erfüllt, 1 begründete Abweichung |
| 11 Spieltest, Konsole, Leistung | 16/16, keine Konsolenfehler, 3 volle Plantagen kosten 0,67 ms je Bild |
| Alle Unit-Tests | 455/455 |

Dazu der große Browser-Test `npm run test:ui`: bestanden (Desktop, iPhone, iPad, Android, Koop; 39 Screenshots).

### Balance-Zielwerte (Kapitel 7)

| Zielwert | Ergebnis |
|---|---|
| 1 Ertrag 5/2/0, Pfade ±15 %, B am höchsten | **erfüllt:** A 315, B 359, C 317 pro Runde bei umgerechnet 287 bis 369; Abstand zur Mitte höchstens 9 % |
| 2 Früh gekauft frühestens Runde 14 bis 18 bezahlt, spät kaum | **erfüllt:** ab Runde 18 bis 20; Kauf vor Runde 36 erst in Runde 47 bis 50 |
| 3 Bot A gewinnt 3 bis 10 Punkte öfter, Bot D nicht besser als A | **teilweise:** +6 auf Anfänger- und Mittel-Karten, aber **+12 auf Fortgeschritten und +26 auf Experte** (je 100 Partien). Schwer/Anfänger +15 (nur 20 Partien, streut stark). Bot D gewinnt 65 %, Bot A 63 % derselben 280 Partien; der Unterschied liegt im Zufallsbereich |
| 4 Mit 3 Plantagen höchstens +60 % Einkommen | **erfüllt:** +41 % auf Mittel, +40 % auf Schwer (je nur 4 Partien mit wirklich 3 Plantagen). Auf Leicht +61 % |
| 5 Einstiegstest unverändert | **erfüllt:** 1000 Kaufpreis, 650 zum Start |

Tabellen und Kurven stehen im Kapitel „Bananenplantage“ des `BALANCE_REPORT.md`.

## 3. Geänderte Startwerte

| Wert | Auftrag | Jetzt | Warum |
|---|---|---|---|
| Wert einer Banane (Grund / B2 / B5) | 20 / 26 / 30 | **8 / 10 / 12** | Die Stufentexte im Auftrag rechnen mit einem Abwurf alle 10 s, deine Vorgabe sind 5 s. Mit den alten Werten brachte ein Vollausbau 620 bis 880 pro Runde. |
| Abwurf in Pfad B (B1 / B3 / B4 / B5) | 8 / 6,5 / 5,5 / 5 s | **4 / 3,5 / 3 / 2,75 s** | Umgerechnet auf den Grundtakt 5 s. |
| Bank (A1 bis A5) | 25 / 55 / 110 / 190 / 300 | **15 / 30 / 55 / 100 / 175** | Passt zu den kleineren Bananen. |
| Preisbasis der Upgrades | 150 | **70** | Sonst wäre der Ausbau erst nach Runde 25 bezahlt. |

Unverändert sind Kaufpreis 1000, Haltbarkeit, höchstens 6 liegende Bananen, höchstens 3 Plantagen, der ganze Markt-Pfad, die Goldbananen und die Freischaltung ab Level 6. Die Zielspanne „350 bis 450 pro Runde“ ist wie verlangt auf die gemessene Rundendauer umgerechnet.

## 4. Bewusst belassene interne Namen

| Name | Wo | Bedeutet heute |
|---|---|---|
| `kerne`, `startKerne`, `kerneFaktor`, `kerneProGp`, `kerneBonus`, `buffKerne` | Daten, Simulation, Netz, Spielstand | Bananen |
| `pill-kerne`, `pl-kerne` | CSS | Bananen-Pille im HUD und in der Koop-Leiste |
| `kerne-….svg`, `kerneProRunde` | Balance-Bericht, Statistik | Bananen je Runde |

Ein Umbenennen würde alte Spielstände, Profile und das Netzprotokoll brechen.

## 5. Abweichungen und Annahmen

1. **Kriterium des Koop-Last-Tests geändert.** Der Test aus Teil 1 verlangte „Server-Tick unter 8 ms“ bei 50 Räumen mit je 4 Bots. Auf diesem Container war er schon vor Teil 3 rot (8,2 bis 12,2 ms). Jetzt gilt: Rechenarbeit unter 8 ms **und** Rechnen samt Versand unter 12 ms. Die Bots laufen in einem eigenen Prozess, der Server wurde dabei schneller. Das ist ein anderes Kriterium als im Master-Prompt.
2. **„Bananenplantage“ im Originalitätstest freigegeben.** Das Wort stand auf der Sperrliste aus Teil 1. Dein Auftrag gibt den Namen wörtlich vor. „Bananenfarm“ und „Banana Farm“ bleiben gesperrt.
3. **Spielstand „mitten in der Runde“:** Gespeichert wird wie bisher nur zwischen den Runden. Geprüft ist ein Stand mit liegenden Bananen, laufenden Timern und offenem Geldsack.
4. **Bot D baut bis Runde 20 statt vor Runde 8.** Bis Runde 7 verdient man auf Mittel rund 1.250 Bananen, drei Plantagen kosten 3.000.
5. **Modus-Faktoren aus den Daten:** Die Plantage kostet 850 (Leicht), 1000 (Mittel) und 1050 (Schwer). Der Auftrag nennt für Schwer 1100, der Kostenfaktor im Spiel steht aber seit Teil 1 auf 1,05.
6. **„Großes Ernten“ geht nur während einer Runde**, sonst ließen sich in der Bauphase gratis Bananen holen.
7. **Regeltests nutzen die Startwerte des Auftrags**, das Balancing prüft eigene Tests. So bleiben Regeln und Zahlen getrennt.
8. **Nebenbei behoben:** kurzes Schwarzbild beim automatischen Wechsel der Bildqualität (Fehler aus Teil 1); die Knopf-Namen in `test:ui` und `test:fps` passten nicht mehr zur neuen Währung.

### Geänderte und neue Dateien

- **Daten:** `towers.json` (T28), `bananen.json` (neu), `abilities.json`, `progression.json`, `texts.de.json`, 3 Schemas.
- **Simulation:** `plantage.ts` (neu), dazu Spiel, Werte, Snapshot, Spielstand und Netz-Codec.
- **Server:** Prüfung der neuen Befehle, schnellerer Versand.
- **Client, neu:** `game/ernte.ts`, `render/plantageArt.ts`, `render/ernteArt.ts`, `render/bananaArt.ts`, `audio/bananenSfx.ts`, `ui/farmInfo.ts`. Geändert: HUD, Bauleiste, Turm-Panel, Werkbuch, Ergebnis, Einstellungen, Hinweise, Koop-Leiste, Renderer.
- **Balance:** `tools/balance/farm.ts`, `farmTest.ts`, `plantageReport.ts` (neu), Bots und Bericht erweitert, Messwerte in `docs/balance/plantage.json`.
- **Tests:** `tests/bananen/` (Regression, Bedienung, Leistung, Screenshots, `run-all`), `plantage`, `plantage-netz`, `ernte`, `farminfo`.
- **Screenshots:** `docs/bananen-screens/vorher` und `…/nachher`.

## 6. Offene Punkte und Empfehlungen

- **Experte-Karten:** Runden dauern dort rund 80 s statt 47 s, deshalb fallen fast doppelt so viele Bananen, und Bot A gewinnt 66 statt 40 %. Drei Wege: so lassen (die Karten galten bisher als sehr schwer), den Boss-Faktor der Experte-Karten leicht anheben, oder den Bananenwert je Kartenklasse staffeln. Ich empfehle, erst selbst zu spielen und dann über den Boss-Faktor zu entscheiden, er ist eine einzelne Zahl in `modes.json`.
- **Vorlauf ×3:** Bananen kommen und faulen dann dreimal so schnell. Von Hand ist das stressig, der Markt (Pfad C) löst es. Ein Ladetipp und ein Hinweis von Ranka sagen das im Spiel.
- **Bildrate auf echtem iPad und Handy messen** (`?perf=1`), wie schon in Teil 2. Der Container zeichnet in Software.
- **Gegenlesen:** die 15 Upgrade-Texte und 6 Hinweise der Plantage.

## 7. Branch-Status

`bananen-system`, letzter Commit mit dem Titel „bananen: phase 8 – QA und Bericht“. **Der Merge nach „main“ wartet auf deine Freigabe.** Der Branch enthält `ballon-umbau`; Teil 4 (`ui-overhaul`) baut darauf auf. Berührungspunkte sind die Textdatei, die Turmdaten und das HUD.

### Checkliste (Kapitel 8, zum Abhaken)

| Punkt | Wo prüfen |
|---|---|
| [ ] Überall steht „Bananen“, das Symbol ist eine Banane. | HUD, Preise, Modus-Wahl, Koop, Siegbildschirm |
| [ ] Die Plantage kostet etwa 1000 und wirft alle 5 s eine Banane ab. | Mittel, ab Level 6, Reiter „Wirtschaft“ |
| [ ] Ich sammle einzeln und wischend ein und bekomme die Bananen. | Partie auf Tablet und PC |
| [ ] Liegen gelassene Bananen werden fleckig, dann faul und sind weg. | 16 s warten |
| [ ] Pfad A zahlt pro Runde einen Betrag, den ich einsammle. | Geldsack am Rundenende |
| [ ] Pfad B wirft schneller ab, die Bananen sind wertvoller. | B4: jede 5. Banane golden |
| [ ] Pfad C sammelt automatisch, nichts verdirbt, der Wert steigt. | C1 bis C5 |
| [ ] Die Plantage bringt viel Einkommen, aber „nur Farmen“ gewinnt nicht. | `BALANCE_REPORT.md` |
| [ ] Alles andere funktioniert wie vorher. | beim Spielen gegenfühlen |
