# Balance-Bericht

Erzeugt mit `npm run balance` am 2026-12-22 aus 1.680 simulierten Solo-Partien.

## Methode

Der Simulator (`tools/balance`) spielt komplette Partien headless mit der echten Spiel-Simulation (60 Ticks/s, gleiche Wellen, gleiche Regeln).

- **Bot A „Allrounder“** bewertet jeden Kauf nach Nutzen pro Banane. Grundlage ist eine Messtabelle mit dem Schaden je Turm und Ausbaustand in zwei Szenarien: dichter Strom und einzelnes zähes Ziel. Jeder Turm bekommt beim Bau einen Ausbauplan (ein Pfad bis 5, einer bis 2). Den Standort wählt der Bot nach Wegabdeckung. Er reagiert auf Tarnung, Flieger und Immunitäten der nächsten Runden. Sein erster Turm kostet höchstens die Hälfte der Bananen. Vor Wächtern und Bossen schätzt er seine Bereitschaft Phase für Phase und stärkt gezielt den Einzelschaden. Fähigkeiten setzt er bei großen Pulks und Bossen ein.
- **Bot B „Spezialist“** spielt genauso, nutzt pro Partie aber nur 3–4 Turmtypen (mindestens einer gegen Flieger) und holt sich Radar oder ein Erkennungs-Upgrade erst, wenn Tarnung droht.
- **Bot C „Schwach“** baut nur zwischen den Runden. Er setzt zufällige Türme auf mittelmäßige Plätze und kauft Upgrades ohne Plan bis höchstens Stufe 3. Fähigkeiten nutzt er nicht, und er hält immer Bananen zurück.
- **Werkbank-Level der Bots:** Level der Karte (mindestens das Modus-Level) plus 4. Ein Bot hat also die Türme, die ein Spieler auf dieser Karte freigeschaltet hätte.
- **Läufe:** je Zelle (Modus × Kartenklasse) reihum über alle Karten der Klasse, jeweils mit eigenem Seed. Bot A: 100 Läufe je Zelle.

## Siegquoten Bot A („Allrounder“)

Ziel in Klammern. ⚠ markiert eine Abweichung über 15 Prozentpunkte.

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 100 % (90) | 100 % (85) | 100 % (75) ⚠ | 100 % (55) ⚠ |
| Mittel | 82 % (75) | 53 % (65) | 50 % (50) | 40 % (30) |
| Schwer | 46 % (45) | 25 % (35) | 22 % (25) | 17 % (10) |

Ø erreichte Runde: Leicht R40, Mittel R54, Schwer R54.

## Siegquoten Bot B („Spezialist“)

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 95 % | 85 % | 85 % | 85 % |
| Mittel | 45 % | 10 % | 5 % | 10 % |
| Schwer | 10 % | 0 % | 0 % | 0 % |

Ø erreichte Runde: Leicht R38, Mittel R42, Schwer R34.

## Siegquoten Bot C („Schwach“)

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 75 % | 15 % | 30 % | 5 % |
| Mittel | 0 % | 0 % | 0 % | 0 % |
| Schwer | 0 % | 0 % | 0 % | 0 % |

Ø erreichte Runde: Leicht R22, Mittel R12, Schwer R5.

## Siegquote je Karte (Bot A)

Bot A entscheidet nach seiner Messtabelle und spielt eine Karte deshalb sehr gleichförmig: Viele Karten gewinnt er fast immer oder fast nie. Die Quote einer Kartenklasse ist das Mittel ihrer Karten. In Klammern: Läufe und Ø erreichte Runde.

| Karte | Klasse | Wege | Leicht | Mittel | Schwer |
|---|---|---:|---:|---:|---:|
| M01 Wurzelpfad | Anfänger | 1 | 100 % (25, R40) | 100 % (25, R60) | 76 % (25, R75) |
| M02 Lichtung der Setzlinge | Anfänger | 1 | 100 % (25, R40) | 100 % (25, R60) | 96 % (25, R80) |
| M03 Hängebrücken-Schlucht | Anfänger | 1 | 100 % (25, R40) | 72 % (25, R57) | 12 % (25, R72) |
| M04 Lianenwerk-Hof | Anfänger | 2 | 100 % (25, R40) | 56 % (25, R58) | 0 % (25, R67) |
| M05 Regenwald-Terrassen | Mittel | 2 | 100 % (34, R40) | 0 % (34, R48) | 0 % (34, R35) |
| M06 Algen-Lagune | Mittel | 2 | 100 % (33, R40) | 94 % (33, R59) | 73 % (33, R77) |
| M07 Tempel der Kabel | Mittel | 3 | 100 % (33, R40) | 67 % (33, R54) | 3 % (33, R45) |
| M08 Vulkanwerk | Fortgeschritten | 3 | 100 % (12, R40) | 50 % (12, R50) | 0 % (12, R38) |
| M09 Nebelmoor | Fortgeschritten | 2 | 100 % (11, R40) | 64 % (11, R55) | 36 % (11, R56) |
| M10 Zahnradstadt | Fortgeschritten | 3 | 100 % (11, R40) | 82 % (11, R60) | 45 % (11, R78) |
| M11 Schneegipfel-Observatorium | Fortgeschritten | 2 | 100 % (11, R40) | 36 % (11, R52) | 18 % (11, R57) |
| M12 Wüstenrelikt | Fortgeschritten | 3 | 100 % (11, R40) | 100 % (11, R60) | 18 % (11, R80) |
| M13 Orbit-Dock | Fortgeschritten | 4 | 100 % (11, R40) | 0 % (11, R41) | 0 % (11, R31) |
| M14 Kristallhöhlen | Fortgeschritten | 4 | 100 % (11, R40) | 18 % (11, R45) | 0 % (11, R36) |
| M15 Mangroven-Delta | Fortgeschritten | 5 | 100 % (11, R40) | 0 % (11, R41) | 0 % (11, R29) |
| M16 Nachtmarkt der Lichter | Fortgeschritten | 3 | 100 % (11, R40) | 100 % (11, R60) | 82 % (11, R79) |
| M17 Schrottfriedhof | Experte | 3 | 100 % (25, R40) | 44 % (25, R50) | 0 % (25, R15) |
| M18 Kronendach-Netzwerk | Experte | 4 | 100 % (25, R40) | 4 % (25, R44) | 0 % (25, R15) |
| M19 Sturmklippen-Leuchtturm | Experte | 3 | 100 % (25, R40) | 88 % (25, R60) | 68 % (25, R77) |
| M20 Das Grauwerk-Hauptwerk | Experte | 6 | 100 % (25, R40) | 24 % (25, R52) | 0 % (25, R36) |

## Verlauf (Bot A)

Leben: Mittel über alle Partien, eine verlorene Partie zählt ab der Niederlage mit 0. Bananen: unverbrauchte Bananen am Rundenende, gemittelt über die Partien, die die Runde noch spielen.

### Leicht

![Verbleibende Leben je Runde, Leicht](docs/balance/leben-leicht.svg)

![Bananen im Besitz je Runde, Leicht](docs/balance/kerne-leicht.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen |
|---|---:|---:|---:|---:|
| Anfänger | 200 / 101 | 198 / 156 | 197 / 156 | 196 / 462 |
| Mittel | 200 / 124 | 186 / 134 | 177 / 196 | 154 / 710 |
| Fortgeschritten | 189 / 61 | 186 / 239 | 173 / 480 | 152 / 1.032 |
| Experte | 179 / 56 | 179 / 459 | 150 / 343 | 128 / 1.186 |

### Mittel

![Verbleibende Leben je Runde, Mittel](docs/balance/leben-mittel.svg)

![Bananen im Besitz je Runde, Mittel](docs/balance/kerne-mittel.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen | R50 Leben / Bananen | R60 Leben / Bananen |
|---|---:|---:|---:|---:|---:|---:|
| Anfänger | 150 / 105 | 150 / 137 | 136 / 321 | 129 / 210 | 109 / 212 | 98 / 535 |
| Mittel | 149 / 118 | 119 / 143 | 88 / 354 | 59 / 251 | 49 / 255 | 48 / 265 |
| Fortgeschritten | 130 / 85 | 95 / 184 | 71 / 451 | 50 / 1.319 | 48 / 775 | 45 / 2.766 |
| Experte | 107 / 128 | 94 / 344 | 66 / 334 | 37 / 832 | 32 / 1.872 | 31 / 3.456 |

### Schwer

![Verbleibende Leben je Runde, Schwer](docs/balance/leben-schwer.svg)

![Bananen im Besitz je Runde, Schwer](docs/balance/kerne-schwer.svg)

| Kartenklasse | R10 Leben / Bananen | R20 Leben / Bananen | R30 Leben / Bananen | R40 Leben / Bananen | R50 Leben / Bananen | R60 Leben / Bananen | R70 Leben / Bananen | R80 Leben / Bananen |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Anfänger | 100 / 183 | 98 / 157 | 83 / 246 | 76 / 141 | 62 / 220 | 62 / 246 | 39 / 311 | 27 / 419 |
| Mittel | 94 / 86 | 60 / 162 | 33 / 292 | 25 / 216 | 23 / 253 | 23 / 276 | 13 / 272 | 11 / 279 |
| Fortgeschritten | 75 / 70 | 46 / 179 | 34 / 413 | 30 / 823 | 29 / 1.473 | 26 / 2.782 | 18 / 1.981 | 9 / 1.045 |
| Experte | 39 / 245 | 30 / 324 | 19 / 308 | 14 / 906 | 16 / 2.478 | 18 / 3.985 | 15 / 1.279 | 15 / 1.229 |

## Wo die Leben verloren gehen (Bot A)

Durchschnittlicher Lebensverlust je Partie in Wächter- und Bossrunden und in allen übrigen Runden zusammen.

- **Leicht:** R10 Wächter 8, R20 Boss 4, R30 Wächter 13, R40 Boss 18; übrige Runden zusammen 0.
- **Mittel:** R10 Wächter 13, R20 Boss 19, R30 Wächter 24, R40 Boss 23, R50 Wächter 10, R60 Boss 5; übrige Runden zusammen 4.
- **Schwer:** R10 Wächter 13, R20 Boss 18, R30 Wächter 17, R40 Boss 7, R50 Wächter 4, R60 Boss 1, R70 Wächter 12, R80 Boss 6; übrige Runden zusammen 11.

## Sanity-Tests

- **Einstiegstest** (650 Bananen, Mittel, zwei Schleuder-Späher für je 220 plus erstes Upgrade, danach kein Kauf): 20/20 Läufe auf den Anfängerkarten überstehen Runde 1–5 ohne Lebensverlust (560 von 650 Bananen ausgegeben). ✓
  Bot A übersteht Runde 1–5 auf Mittel in 83 % der Partien ohne Lebensverlust.
- **Wirtschaftstest** (Ziel bis Runde 60 auf Mittel etwa 40.000–60.000 Bananen): Bot A verdient bis Runde 60 im Median 49.940 Bananen (10–90 %: 46.206–136.631, 256 Partien, Startbananen eingerechnet). ✓
  Theoretisch verdienbar (jede Hülle jeder Runde zerstört, Startbananen eingerechnet): Anfänger (M01) 50.227, Mittel (M05) 50.074, Fortgeschritten (M08) 119.996, Experte (M17) 138.267.
- **Vollausbau 5/2** (Mittel): günstigster T01 250 für 8.800 Bananen, teuerster T13 520 für 43.410 Bananen (Vorgabe etwa 9.665–43.410).
- **Turm-Nutzung:** 27/28 Turmtypen bekommen in mindestens einer Bot-Strategie mindestens 0,5 % der Ausgaben (kaum genutzt: T28). ✗
- **Matrix-Test** (je mindestens 3 Turmtypen): energie 20, explosion 20, frost 23, hitze 22, natur 22, saeure 23, stich 17, wucht 21, Tarnung 13, Flieger 18. ✓

### Ausgabenanteil je Turmtyp

| Turm | Freigeschaltet ab Level | Bot A | Bot B | Bot C |
|---|---:|---:|---:|---:|
| T01 Schleuder-Späher | 1 | 27.5 % | 10.3 % | 11.8 % |
| T02 Dornenwerfer | 1 | 4.5 % | 5.5 % | 11.3 % |
| T03 Kettenpeitscher | 7 | 11.1 % | 2.9 % | 5.9 % |
| T04 Trommel-Brecher | 35 | 0.0 % | 0.2 % | 0.7 % |
| T05 Funken-Ingenieur | 3 | 1.0 % | 4.5 % | 11.0 % |
| T06 Laser-Gibbon | 45 | 0.1 % | 1.2 % | 0.2 % |
| T07 Tesla-Orang | 27 | 0.2 % | 1.5 % | 0.9 % |
| T08 Drohnen-Schwarmmeister | 13 | 0.5 % | 3.0 % | 2.5 % |
| T09 Hacker-Makake | 41 | 0.0 % | 0.0 % | 1.1 % |
| T10 Radar-Schimpanse | 17 | 4.5 % | 5.0 % | 2.6 % |
| T11 Raketen-Pavian | 1 | 1.2 % | 5.6 % | 8.1 % |
| T12 Minen-Legger | 21 | 0.2 % | 0.8 % | 1.6 % |
| T13 Mörser-Mandrill | 43 | 0.1 % | 0.7 % | 0.2 % |
| T14 Feuerwerks-Kapuziner | 25 | 0.5 % | 2.8 % | 1.7 % |
| T15 Frost-Kühler | 1 | 11.3 % | 20.4 % | 11.7 % |
| T16 Flammen-Schmied | 15 | 2.3 % | 11.1 % | 2.8 % |
| T17 Säure-Chemiker | 29 | 2.0 % | 3.1 % | 0.5 % |
| T18 Harz-Sammler | 9 | 1.4 % | 2.5 % | 5.4 % |
| T19 Scharfschützen-Uakari | 31 | 4.1 % | 1.7 % | 0.5 % |
| T20 Armbrust-Veteran | 5 | 3.9 % | 10.9 % | 12.0 % |
| T21 Sägeblatt-Werfer | 23 | 0.0 % | 2.2 % | 1.9 % |
| T22 Lianen-Druide | 19 | 0.0 % | 0.1 % | 2.3 % |
| T23 Sporen-Gärtner | 37 | 3.5 % | 2.8 % | 1.1 % |
| T24 Herzbaum-Pfleger | 48 | 4.1 % | 0.0 % | 0.2 % |
| T25 Signalfeuer-Häuptling | 39 | 13.1 % | 0.0 % | 0.8 % |
| T26 Kanu-Harpunier | 11 | 2.9 % | 0.7 % | 1.2 % |
| T27 Torpedo-Taucher | 33 | 0.1 % | 0.7 % | 0.1 % |
| T28 Bananenplantage | 6 | 0.0 % | 0.0 % | 0.0 % |

## Bewertung der Abweichungen

- **10 von 12 Zellen** liegen innerhalb von 15 Prozentpunkten am Ziel. Darüber: Leicht auf Fortgeschritten-Karten 100 % statt 75 %, Leicht auf Experte-Karten 100 % statt 55 %.
- **Leicht ist für einen Spieler, der die normalen Runden hält, kaum zu verlieren:** 200 Leben, und Wächter und Bosse kosten beim Durchbruch höchstens 30 bzw. 60 Leben. Bei 2 Wächtern und 2 Bossen sind das zusammen höchstens 180 Leben, also weniger als der Vorrat. Verlieren kann man Leicht nur, wenn auch gewöhnliche Rostlinge durchkommen. Bot B und C verlieren deshalb Leicht-Partien, Bot A keine einzige. Die Zielwerte für Fortgeschritten und Experte auf Leicht ließen sich nur mit deutlich mehr Budget erreichen. Das machte Leicht zu einem zweiten Mittel, und über ×2,5 hinaus verlängert mehr Budget ohnehin nur die Runden (siehe Budgetfaktoren). Leicht bleibt deshalb bewusst leicht; 8.6 sagt selbst, dass Menschen besser spielen als Bot A.
- **Die Karten einer Klasse sind unterschiedlich schwer** (Tabelle „Siegquote je Karte“). Bot A spielt eine Karte sehr gleichförmig und gewinnt sie fast immer oder fast nie. Größte Spannen: Mittel auf Mittel-Karten M05 0 % bis M06 94 %; Mittel auf Fortgeschritten-Karten M13 0 % bis M16 100 %; Mittel auf Experte-Karten M18 4 % bis M19 88 %; Schwer auf Anfänger-Karten M04 0 % bis M02 96 %; Schwer auf Mittel-Karten M05 0 % bis M06 73 %; Schwer auf Fortgeschritten-Karten M08 0 % bis M16 82 %; Schwer auf Experte-Karten M17 0 % bis M19 68 %. Auf Mittel gewinnt er so gut wie nie auf M05 (2 Wege), M13 (4 Wege), M15 (5 Wege), M18 (4 Wege). Die Klassenmittel treffen das Ziel. Einzelne Karten anzugleichen hieße, ihre Eigenheiten zu glätten; dafür gibt es bewusst kein Datenfeld je Karte. Die Regel-Box sagt vor jeder Partie, worauf es auf der Karte ankommt.
- **Die Bots stehen in 12 von 12 Zellen in der erwarteten Reihenfolge A ≥ B ≥ C.** Planvolles Spiel mit vielen Turmtypen lohnt sich also, und wer schwach spielt, gewinnt höchstens 75 % (Bot C, auf Leicht).
- **Bot-Korrektur vor dem Endlauf:** Bot A kaufte mit 550 Startbananen (Schwer) manchmal einen einzigen teuren Turm, der Runde 1 nicht hält (M17: jede Partie in Runde 3 verloren). Sein erster Turm kostet jetzt höchstens die Hälfte der Bananen, sofern es einen solchen gibt. Das betrifft nur den Bot, nicht das Spiel (Begründung in DECISIONS.md).

## Bananenplantage (T28)

Alle Kapitel davor beschreiben das Spiel ohne Plantage. Es hat sich durch Teil 3 nicht geändert (Regressionstest bit-identisch). Für die Plantage kommen 800 Partien und 135 Messpartien dazu.

- **Bot A** darf bis zu 2 Plantagen bauen, wenn sie sich nach seiner Rechnung in der restlichen Partie bezahlt machen und die Verteidigung hält.
- **Bot D „Farmer“** baut so früh wie möglich 3 Plantagen und steckt danach fast alles in Türme.
- **Sammelquote:** Von Hand holen die Bots 85 % der Bananen, Geldsäcke und Markt liefern alles.
- **Vergleich:** gleiche Karten und Startwerte wie Bot A ohne Plantage, jede Partie hat also ihr Gegenstück.

### Rundendauer und Zielspanne

| Modus | Anfänger | Mittel | Fortgeschritten | Experte |
|---|---:|---:|---:|---:|
| Leicht | 46 s | 44 s | 65 s | 75 s |
| Mittel | 53 s | 47 s | 76 s | 83 s |
| Schwer | 52 s | 47 s | 80 s | 87 s |

Mittlere Dauer von Runde 20 bis 60 in Spielzeit. Der Auftrag rechnet mit 45 bis 70 s (Mitte 57,5 s) und 350 bis 450 Bananen pro Runde. In der Zielzelle (Mittel, Mittel-Karten) dauert eine Runde 47 s, die Spanne wird damit zu **287 bis 369**.

### Pfade × Kaufrunde × Modus

Eine geschenkte Plantage läuft in gewonnenen Partien von Bot A auf Mittel-Karten mit, ohne dass er sie kennt. Sie wird sofort auf 5/2/0 ausgebaut (Nebenpfad mit dem besten Ertrag) und voll abgeerntet. „Bezahlt“ ist die Runde, ab der Kaufpreis und Ausbau wieder drin sind, „Gewinn“ der Überschuss am Ende der Partie.

| Modus | Kauf vor Runde | A Bank (A5 B2) | B Ernte (B5 A2) | C Markt (C5 B2) |
|---|---:|---|---|---|
| Leicht | 4 | 331/Runde, bezahlt R14, Gewinn 8.706 | 362/Runde, bezahlt R14, Gewinn 9.605 | 323/Runde, bezahlt R16, Gewinn 7.890 |
| Leicht | 10 | 331/Runde, bezahlt R20, Gewinn 6.895 | 363/Runde, bezahlt R19, Gewinn 7.739 | 320/Runde, bezahlt R21, Gewinn 6.175 |
| Leicht | 20 | 331/Runde, bezahlt R29, Gewinn 3.526 | 361/Runde, bezahlt R29, Gewinn 4.161 | 322/Runde, bezahlt R31, Gewinn 3.106 |
| Leicht | 36 | 299/Runde, nie bezahlt, Gewinn −1.926 | 394/Runde, nie bezahlt, Gewinn −1.449 | 360/Runde, nie bezahlt, Gewinn −1.862 |
| Mittel | 4 | 315/Runde, bezahlt R18, Gewinn 13.463 | 359/Runde, bezahlt R18, Gewinn 15.327 | 317/Runde, bezahlt R20, Gewinn 10.630 |
| Mittel | 10 | 317/Runde, bezahlt R22, Gewinn 11.903 | 362/Runde, bezahlt R23, Gewinn 13.767 | 318/Runde, bezahlt R25, Gewinn 11.312 |
| Mittel | 20 | 317/Runde, bezahlt R32, Gewinn 8.952 | 362/Runde, bezahlt R32, Gewinn 10.831 | 327/Runde, bezahlt R35, Gewinn 9.089 |
| Mittel | 36 | 321/Runde, bezahlt R48, Gewinn 3.992 | 388/Runde, bezahlt R47, Gewinn 5.671 | 351/Runde, bezahlt R50, Gewinn 4.458 |
| Schwer | 4 | 314/Runde, bezahlt R19, Gewinn 20.597 | 340/Runde, bezahlt R19, Gewinn 24.655 | 310/Runde, bezahlt R22, Gewinn 22.386 |
| Schwer | 10 | 314/Runde, bezahlt R23, Gewinn 19.031 | 338/Runde, bezahlt R24, Gewinn 23.133 | 310/Runde, bezahlt R26, Gewinn 20.978 |
| Schwer | 20 | 314/Runde, bezahlt R33, Gewinn 16.147 | 339/Runde, bezahlt R33, Gewinn 20.346 | 311/Runde, bezahlt R37, Gewinn 18.419 |
| Schwer | 36 | 325/Runde, bezahlt R50, Gewinn 11.384 | 362/Runde, bezahlt R50, Gewinn 15.553 | 334/Runde, bezahlt R51, Gewinn 13.879 |

Baut man vor Runde 4 und bezahlt jede Stufe aus dem Ertrag der Plantage selbst, ist sie auf Mittel so weit im Plus: A Bank R26, B Ernte R25, C Markt R32.

![Bananen pro Runde auf Leicht: A Bank, B Ernte, C Markt](docs/balance/plantage-leicht.svg)

![Bananen pro Runde auf Mittel: A Bank, B Ernte, C Markt](docs/balance/plantage-mittel.svg)

![Bananen pro Runde auf Schwer: A Bank, B Ernte, C Markt](docs/balance/plantage-schwer.svg)

### Siegquoten mit und ohne Plantage

| Modus | Karten | Bot A ohne | Bot A mit | Unterschied | Bot D „Farmer“ | Partien |
|---|---|---:|---:|---:|---:|---:|
| Leicht | Anfänger | 100 % | 100 % | +0 | 100 % | 10 + 10 |
| Leicht | Mittel | 100 % | 100 % | +0 | 100 % | 10 + 10 |
| Leicht | Fortgeschritten | 100 % | 100 % | +0 | 100 % | 10 + 10 |
| Leicht | Experte | 100 % | 100 % | +0 | 100 % | 10 + 10 |
| Mittel | Anfänger | 82 % | 88 % | +6 | 90 % | 100 + 40 |
| Mittel | Mittel | 53 % | 59 % | +6 | 55 % | 100 + 40 |
| Mittel | Fortgeschritten | 50 % | 62 % | +12 | 73 % | 100 + 40 |
| Mittel | Experte | 40 % | 66 % | +26 | 65 % | 100 + 40 |
| Schwer | Anfänger | 45 % | 60 % | +15 | 65 % | 20 + 20 |
| Schwer | Mittel | 35 % | 25 % | −10 | 5 % | 20 + 20 |
| Schwer | Fortgeschritten | 20 % | 35 % | +15 | 50 % | 20 + 20 |
| Schwer | Experte | 25 % | 30 % | +5 | 25 % | 20 + 20 |

### Nutzung

| Bot | Plantagen je Partie | erste Plantage | Bank A3+ | Ernte B3+ | Markt C3+ | verdorben |
|---|---:|---:|---:|---:|---:|---:|
| A | 0,9 | R16 | 13 % | 55 % | 30 % | 3 % |
| D | 1,5 | R14 | 11 % | 61 % | 26 % | 3 % |

### Zielwerte

1. ✓ **Ertrag 5/2/0** (Runde 20 bis 60, Mittel, Mittel-Karten): A 315, B 359, C 317 pro Runde, umgerechnetes Ziel 287 bis 369 (±5 %). Größter Abstand zur Mitte 9 % (erlaubt 15 %). B bringt am meisten, beste Einzelrunde A 667, B 870, C 859.
2. ✓ **Amortisation:** Kauf vor Runde 4 mit sofortigem Vollausbau ist in Runde 18 bis 20 bezahlt (Ziel: frühestens 14 bis 18), aus eigenem Ertrag ausgebaut in Runde 25 bis 32. Kauf vor Runde 36: erst in Runde 47 bis 50 von 60, bis zum Ende bleiben im Mittel 4.707 Bananen.
3. ! **Siegquote** Bot A mit gegen ohne Plantage (Ziel +3 bis +10): Zielzelle +6 Punkte (59 statt 53 %). Weitere Zellen mit Grundquote ab 30 %, in denen noch etwas zu gewinnen ist: Mittel/Anfänger +6, Mittel/Fortgeschritten +12, Mittel/Experte +26, Schwer/Anfänger +15. Bot D „Farmer“ gewinnt 65 %, Bot A in denselben 280 Partien 63 % (nur D gewinnt 32-mal, nur A 27-mal, das liegt im Zufallsbereich).
4. ✓ **Einkommen** bis Runde 60, Grenze +60 %: Bot A mit bis zu 2 Plantagen verdient auf Mittel (Mittel-Karten) +9 %, Bot D +17 %. Mit wirklich 3 Plantagen: Leicht +61 % (18 Partien, bis Runde 40), Mittel +41 % (4 Partien), Schwer +40 % (4 Partien).
5. ✓ **Einstieg:** Die Plantage kostet 1.000, zum Start gibt es auf Mittel 650 Bananen. Der Einstiegstest gilt unverändert.

### Bewertung

- **Bank, Ernte und Markt sind gleichwertig, fühlen sich aber verschieden an.** Wer in Pfad B wie die Bots 85 % erwischt, erntet 306 pro Runde, der Markt bringt ohne jeden Handgriff 317. Wer wirklich alles einsammelt, hat mit B am meisten (359).
- **Begründete Abweichung bei der Siegquote:** Auf Fortgeschritten- und Experte-Karten hilft die Plantage mehr als gewollt (+12 und +26 Punkte auf Mittel). Eine Runde dauert dort rund 80 s statt 47 s, bei einem Abwurf alle 5 s fallen also fast doppelt so viele Bananen. Mit Daten allein lässt sich das nicht trennen: Kleinere Werte schwächen auch die Zielzelle. Ein Faktor je Kartenklasse würde es lösen, wäre aber eine neue Regel, und auf jeder Karte stünde ein anderer Bananenwert. Sollen Experte-Karten so schwer bleiben wie vorher, ist der Boss-Faktor je Kartenklasse (`modes.json`) der einfachste Hebel.
- **Drei Plantagen bleiben unter der Grenze, weil sie erst nach und nach stehen.** Drei Stück samt Ausbau kosten rund 12.000 Bananen, die dritte steht bei den Bots frühestens in Runde 15. Stünden alle drei von Anfang an voll ausgebaut, wären es rechnerisch +83 % (Runde 20 bis 60, ohne Abzug der Kosten).
- **Schwer ist nur grob gemessen:** je Zelle 20 Partien, das streut um rund 15 Punkte. Die Unterschiede dort reichen von −10 bis +15 Punkten und erlauben keine Aussage je Kartenklasse.
- **Bot D „Farmer“ kann nicht drei Plantagen vor Runde 8 haben.** Bis Runde 7 verdient man auf Mittel rund 1.250 Bananen, drei Plantagen kosten 3.000. Er spart deshalb bis Runde 20 und baut sie, sobald das Geld reicht.
- **Bot D ist nicht nachweislich besser als Bot A, aber auch nicht schwächer.** Von 280 gleichen Partien gewinnt nur D 32, nur A 27. Wer früh auf Plantagen spart, wird also nicht bestraft. Bot D baut danach allerdings dieselbe Verteidigung wie Bot A. Eine Partie, die fast nur aus Plantagen besteht, ist nicht gemessen.
- **Auf Leicht reichen 3 Plantagen für +61 % bis Runde 40.** Die Grenze von +60 % nennt der Auftrag für 60 Runden. Auf Leicht gewinnen die Bots ohnehin jede Partie, geändert wurde deshalb nichts.
- **Bot A entscheidet nach Rechnung.** Er baut eine Plantage nur, wenn sie sich in der restlichen Partie lohnt und seine Verteidigung die nächsten Runden hält. Auf manchen Karten baut er deshalb keine.
- **Vorlauf ×3:** Bananen kommen und verderben dreimal so schnell. Pfad B ist dort stressig, Pfad C löst das. Ein Ladetipp und ein Hinweis von Ranka sagen das im Spiel.

### Geänderte Startwerte der Plantage

- **Wert einer Banane** 20 → 8, B2 26 → 10, B5 30 → 12. Pauls Vorgabe ist ein Abwurf alle 5 s. Die Stufentexte des Auftrags (B1 „10 s → 8 s“) rechnen dagegen mit 10 s, der doppelte Takt verlangt also etwa den halben Wert. Mit den Startwerten brachte ein Vollausbau je nach Pfad 620 bis 880 pro Runde. Mit Wert 10 lag Bot A auf Fortgeschritten- und Experte-Karten noch 24 bis 32 Punkte über Bot A ohne Plantage, weil Runden dort fast doppelt so lange dauern.
- **Abwurf-Intervalle Pfad B** 8 / 6,5 / 5,5 / 5 s → 4 / 3,5 / 3 / 2,75 s. Dieselbe Umrechnung auf das Grundintervall 5 statt 10 s, die oberen Stufen etwas ruhiger.
- **Bank** 25 / 55 / 110 / 190 / 300 → 15 / 30 / 55 / 100 / 175, passend zu den kleineren Bananen. Die letzte Stufe ist steiler, damit Pfad A mit B und C mithält.
- **Preisbasis der Upgrades** 150 → 70. Sonst wäre der Ausbau bei halbem Ertrag erst nach Runde 25 bezahlt. Der Kaufpreis bleibt bei 1000.
- Unverändert: Kaufpreis, Haltbarkeit, höchstens 6 liegende Bananen, höchstens 3 Plantagen, der ganze Markt-Pfad C, Pfadfaktoren, Goldbananen, Freischaltung ab Level 6.

## Datenanpassungen in Phase 10

- **Wächter- und Boss-Hüllen** (`enemies.json`): W1 120 → 38, W2 700 → 170, W3 3.200 → 1.700, W4 11.000 → 4.500, B1 900 → 100, B2 3.000 → 600, B3 9.000 → 3.400, B4 25.000 → 9.000. Das sind die Werte auf Anfänger- und Mittelkarten; mit den Prompt-Werten verlor Bot A dort fast jede Partie am ersten Boss.
- **Boss-Faktor je Kartenschwierigkeit** (neu, `modes.json` → `bossHpFaktor`): Anfänger ×1, Mittel ×0,9, Fortgeschritten ×3,6, Experte ×4,75. Auf den schweren Karten liegen Wächter und Bosse damit wieder in der Größenordnung des Prompts (B3 auf Fortgeschritten 12.240, auf Experte 16.150; B4 32.400 bzw. 42.750).
- **Pflege des Herzbaum-Pflegers stapelt nicht mehr** (Regelkorrektur): Leben und Schild am Rundenende kommen vom stärksten T24, wie es für alle Buffs gleichen Turmtyps schon galt. Vorher heilten mehrere voll ausgebaute Pfleger jeden Boss-Durchbruch sofort weg, und Bot A gewann zwei der vier Expertenkarten mit jedem Boss-Faktor (auch ×16).
- **B1 „Der Walzenkönig“:** die zweite Phase beginnt bei 85 % statt 70 % der Hülle. Die erste Phase ist gegen Stich und Wucht immun, und genau das sind die Schadensarten der ersten Türme.
- **Budgetfaktor der Kartenschwierigkeit:** Anfänger 0,90 → 0,80, Mittel 1,00 → 0,80, Fortgeschritten 1,10 → 2,20, Experte 1,25 → 2,60.
- **Anlauf der Kartenschwierigkeit** (neu, `balance.json` → `budget.schwierigkeitAnlauf` = 20): der Kartenfaktor steigt von ×1 in Runde 0 linear bis Runde 20 auf seinen vollen Wert. Sonst stirbt ein Expertenspieler mit 550 Startkernen in Runde 2.
- **Modi:** Leicht Budget ×0,80 → ×1,00 (bleibt durch 200 Leben, ×0,85 Turmkosten und ×1,1 Kerne klar leichter); Schwer Turmkosten ×1,10 → ×1,05 und Kerne ×0,90 → ×0,95 (Budget ×1,15 bleibt).
- **Bewegungssperre** (neu, `balance.json` → `bewegungsSperre`): nach einem Rückstoß ist ein Rostling 0,25 s gesperrt (Wächter/Bosse 1 s), ein neuer Rückwärtslauf frühestens 2 s (3 s) nach dem letzten. Vorher hielt ein schneller Kettenpeitscher mit Schwungrad (T03 A4) jeden Boss dauerhaft fest.
- Unverändert: Kerne je GP (0,55), TierFaktoren und Preise, alle Turmwerte.

Begründungen stehen in DECISIONS.md. Neu erzeugen: `npm run balance` (alle Zellen) oder `npm run balance -- --report-only`.
