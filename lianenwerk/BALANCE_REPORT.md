# Balance-Bericht

Erzeugt mit `npm run balance` am 2026-12-21 aus 1.680 simulierten Solo-Partien.

## Methode

Der Simulator (`tools/balance`) spielt komplette Partien headless mit der echten Spiel-Simulation (60 Ticks/s, gleiche Wellen, gleiche Regeln).

- **Bot A „Allrounder“** bewertet jeden Kauf nach Nutzen pro Kern. Grundlage ist eine Messtabelle mit dem Schaden je Turm und Ausbaustand in zwei Szenarien: dichter Strom und einzelnes zähes Ziel. Jeder Turm bekommt beim Bau einen Ausbauplan (ein Pfad bis 5, einer bis 2). Den Standort wählt der Bot nach Wegabdeckung. Er reagiert auf Tarnung, Flieger und Immunitäten der nächsten Runden. Sein erster Turm kostet höchstens die Hälfte der Kerne. Vor Wächtern und Bossen schätzt er seine Bereitschaft Phase für Phase und stärkt gezielt den Einzelschaden. Fähigkeiten setzt er bei großen Pulks und Bossen ein.
- **Bot B „Spezialist“** spielt genauso, nutzt pro Partie aber nur 3–4 Turmtypen (mindestens einer gegen Flieger) und holt sich Radar oder ein Erkennungs-Upgrade erst, wenn Tarnung droht.
- **Bot C „Schwach“** baut nur zwischen den Runden. Er setzt zufällige Türme auf mittelmäßige Plätze und kauft Upgrades ohne Plan bis höchstens Stufe 3. Fähigkeiten nutzt er nicht, und er hält immer Kerne zurück.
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

Leben: Mittel über alle Partien, eine verlorene Partie zählt ab der Niederlage mit 0. Kerne: unverbrauchte Kerne am Rundenende, gemittelt über die Partien, die die Runde noch spielen.

### Leicht

![Verbleibende Leben je Runde, Leicht](docs/balance/leben-leicht.svg)

![Kerne im Besitz je Runde, Leicht](docs/balance/kerne-leicht.svg)

| Kartenklasse | R10 Leben / Kerne | R20 Leben / Kerne | R30 Leben / Kerne | R40 Leben / Kerne |
|---|---:|---:|---:|---:|
| Anfänger | 200 / 101 | 198 / 156 | 197 / 156 | 196 / 462 |
| Mittel | 200 / 124 | 186 / 134 | 177 / 196 | 154 / 710 |
| Fortgeschritten | 189 / 61 | 186 / 239 | 173 / 480 | 152 / 1.032 |
| Experte | 179 / 56 | 179 / 459 | 150 / 343 | 128 / 1.186 |

### Mittel

![Verbleibende Leben je Runde, Mittel](docs/balance/leben-mittel.svg)

![Kerne im Besitz je Runde, Mittel](docs/balance/kerne-mittel.svg)

| Kartenklasse | R10 Leben / Kerne | R20 Leben / Kerne | R30 Leben / Kerne | R40 Leben / Kerne | R50 Leben / Kerne | R60 Leben / Kerne |
|---|---:|---:|---:|---:|---:|---:|
| Anfänger | 150 / 105 | 150 / 137 | 136 / 321 | 129 / 210 | 109 / 212 | 98 / 535 |
| Mittel | 149 / 118 | 119 / 143 | 88 / 354 | 59 / 251 | 49 / 255 | 48 / 265 |
| Fortgeschritten | 130 / 85 | 95 / 184 | 71 / 451 | 50 / 1.319 | 48 / 775 | 45 / 2.766 |
| Experte | 107 / 128 | 94 / 344 | 66 / 334 | 37 / 832 | 32 / 1.872 | 31 / 3.456 |

### Schwer

![Verbleibende Leben je Runde, Schwer](docs/balance/leben-schwer.svg)

![Kerne im Besitz je Runde, Schwer](docs/balance/kerne-schwer.svg)

| Kartenklasse | R10 Leben / Kerne | R20 Leben / Kerne | R30 Leben / Kerne | R40 Leben / Kerne | R50 Leben / Kerne | R60 Leben / Kerne | R70 Leben / Kerne | R80 Leben / Kerne |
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

- **Einstiegstest** (650 Kerne, Mittel, zwei Schleuder-Späher für je 220 plus erstes Upgrade, danach kein Kauf): 20/20 Läufe auf den Anfängerkarten überstehen Runde 1–5 ohne Lebensverlust (560 von 650 Kernen ausgegeben). ✓
  Bot A übersteht Runde 1–5 auf Mittel in 83 % der Partien ohne Lebensverlust.
- **Wirtschaftstest** (Ziel bis Runde 60 auf Mittel etwa 40.000–60.000 Kerne): Bot A verdient bis Runde 60 im Median 49.940 Kerne (10–90 %: 46.206–136.631, 256 Partien, Startkerne eingerechnet). ✓
  Theoretisch verdienbar (jede Hülle jeder Runde zerstört, Startkerne eingerechnet): Anfänger (M01) 50.227, Mittel (M05) 50.074, Fortgeschritten (M08) 119.996, Experte (M17) 138.267.
- **Vollausbau 5/2** (Mittel): günstigster T01 250 für 8.800 Kerne, teuerster T13 520 für 43.410 Kerne (Vorgabe etwa 9.665–43.410).
- **Turm-Nutzung:** 27/27 Turmtypen bekommen in mindestens einer Bot-Strategie mindestens 0,5 % der Ausgaben. ✓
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

## Bewertung der Abweichungen

- **10 von 12 Zellen** liegen innerhalb von 15 Prozentpunkten am Ziel. Darüber: Leicht auf Fortgeschritten-Karten 100 % statt 75 %, Leicht auf Experte-Karten 100 % statt 55 %.
- **Leicht ist für einen Spieler, der die normalen Runden hält, kaum zu verlieren:** 200 Leben, und Wächter und Bosse kosten beim Durchbruch höchstens 30 bzw. 60 Leben. Bei 2 Wächtern und 2 Bossen sind das zusammen höchstens 180 Leben, also weniger als der Vorrat. Verlieren kann man Leicht nur, wenn auch gewöhnliche Rostlinge durchkommen. Bot B und C verlieren deshalb Leicht-Partien, Bot A keine einzige. Die Zielwerte für Fortgeschritten und Experte auf Leicht ließen sich nur mit deutlich mehr Budget erreichen. Das machte Leicht zu einem zweiten Mittel, und über ×2,5 hinaus verlängert mehr Budget ohnehin nur die Runden (siehe Budgetfaktoren). Leicht bleibt deshalb bewusst leicht; 8.6 sagt selbst, dass Menschen besser spielen als Bot A.
- **Die Karten einer Klasse sind unterschiedlich schwer** (Tabelle „Siegquote je Karte“). Bot A spielt eine Karte sehr gleichförmig und gewinnt sie fast immer oder fast nie. Größte Spannen: Mittel auf Mittel-Karten M05 0 % bis M06 94 %; Mittel auf Fortgeschritten-Karten M13 0 % bis M16 100 %; Mittel auf Experte-Karten M18 4 % bis M19 88 %; Schwer auf Anfänger-Karten M04 0 % bis M02 96 %; Schwer auf Mittel-Karten M05 0 % bis M06 73 %; Schwer auf Fortgeschritten-Karten M08 0 % bis M16 82 %; Schwer auf Experte-Karten M17 0 % bis M19 68 %. Auf Mittel gewinnt er so gut wie nie auf M05 (2 Wege), M13 (4 Wege), M15 (5 Wege), M18 (4 Wege). Die Klassenmittel treffen das Ziel. Einzelne Karten anzugleichen hieße, ihre Eigenheiten zu glätten; dafür gibt es bewusst kein Datenfeld je Karte. Die Regel-Box sagt vor jeder Partie, worauf es auf der Karte ankommt.
- **Die Bots stehen in 12 von 12 Zellen in der erwarteten Reihenfolge A ≥ B ≥ C.** Planvolles Spiel mit vielen Turmtypen lohnt sich also, und wer schwach spielt, gewinnt höchstens 75 % (Bot C, auf Leicht).
- **Bot-Korrektur vor dem Endlauf:** Bot A kaufte mit 550 Startkernen (Schwer) manchmal einen einzigen teuren Turm, der Runde 1 nicht hält (M17: jede Partie in Runde 3 verloren). Sein erster Turm kostet jetzt höchstens die Hälfte der Kerne, sofern es einen solchen gibt. Das betrifft nur den Bot, nicht das Spiel (Begründung in DECISIONS.md).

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
