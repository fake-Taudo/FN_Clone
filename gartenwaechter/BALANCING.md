# Balancing-Bericht

Erzeugt am 2026-12-09 10:41 UTC mit `node tools/calibrate.js`.

Methode: Für jedes Level sucht eine Bisektion (6 Schritte à 16 Bot-Partien) den Schwierigkeits-Multiplikator, bei dem der Standard-Bot die Ziel-Gewinnquote erreicht. Danach wird mit 32 neuen Partien (andere Zufallszahlen) nachgemessen. Ausreißer werden anschließend mit `--refine` per Rastersuche (7 Werte à 40 Partien) nachgeschärft.
Welt 1 ist bewusst nach oben begrenzt (Multiplikator ≤ 2,4): Der Bot spielt dort klar besser als Einsteiger, deshalb gewinnt er die Lernwelt häufiger als die Zielquote vorsieht. 1-1 bis 1-3 (Tutorial) bleiben fest auf 1.
Der Bot spielt mit typischem Fortschritt (Upgrades und Samenplätze je Welt, siehe botProfile).

Ausreißer (Abweichung > 15 Prozentpunkte): 10

| Level | Variante | Ziel | Bot (Kontrolle) | Multiplikator | Ø Dauer | Ø Rasenflitzer verbraucht |
|---|---|---|---|---|---|---|
| 1-1 | normal | 95 % | 100 % | 1 | 80 s | 0.0 |
| 1-2 | normal | 90 % | 100 % | 1 | 132 s | 0.0 |
| 1-3 | normal | 85 % | 100 % ⚠ | 1 | 126 s | 0.0 |
| 1-4 | normal | 80 % | 100 % ⚠ | 2.383 | 236 s | 0.9 |
| 1-5 | conveyor | 75 % | 100 % ⚠ | 4.957 | 229 s | 0.2 |
| 1-6 | normal | 70 % | 100 % ⚠ | 2.383 | 231 s | 1.4 |
| 1-7 | normal | 65 % | 95 % ⚠ | 2.383 | 253 s | 1.3 |
| 1-8 | preset | 60 % | 90 % ⚠ | 2.383 | 268 s | 1.1 |
| 1-9 | normal | 55 % | 95 % ⚠ | 2.383 | 284 s | 1.0 |
| 1-10 | boss | 40 % | 40 % | 0.752 | 381 s | 2.9 |
| 2-1 | normal | 85 % | 93 % | 1.089 | 263 s | 1.5 |
| 2-2 | normal | 81 % | 88 % | 1.089 | 273 s | 1.7 |
| 2-3 | normal | 78 % | 80 % | 1.124 | 280 s | 1.8 |
| 2-4 | normal | 74 % | 65 % | 0.417 | 295 s | 2.6 |
| 2-5 | preset | 70 % | 76 % | 0.914 | 433 s | 2.1 |
| 2-6 | normal | 66 % | 63 % | 1.055 | 300 s | 2.1 |
| 2-7 | normal | 63 % | 57 % | 1.089 | 313 s | 1.7 |
| 2-8 | conveyor | 59 % | 58 % | 2.503 | 352 s | 1.9 |
| 2-9 | normal | 55 % | 57 % | 0.865 | 332 s | 2.6 |
| 2-10 | boss | 40 % | 40 % | 1.161 | 493 s | 2.4 |
| 3-1 | normal | 85 % | 95 % | 0.709 | 288 s | 0.3 |
| 3-2 | normal | 81 % | 83 % | 0.872 | 236 s | 0.7 |
| 3-3 | normal | 78 % | 83 % | 0.9 | 250 s | 1.2 |
| 3-4 | normal | 74 % | 85 % | 0.886 | 271 s | 1.0 |
| 3-5 | conveyor | 70 % | 57 % | 0.062 | 188 s | 0.8 |
| 3-6 | normal | 66 % | 78 % | 0.9 | 311 s | 0.8 |
| 3-7 | normal | 63 % | 61 % | 1.003 | 271 s | 1.9 |
| 3-8 | survival | 59 % | 68 % | 0.145 | 216 s | 2.3 |
| 3-9 | normal | 55 % | 61 % | 0.987 | 310 s | 2.4 |
| 3-10 | boss | 40 % | 40 % | 0.633 | 342 s | 2.3 |
| 4-1 | normal | 85 % | 80 % | 1.277 | 242 s | 1.6 |
| 4-2 | normal | 81 % | 83 % | 1.277 | 246 s | 1.2 |
| 4-3 | normal | 78 % | 85 % | 1.297 | 248 s | 1.4 |
| 4-4 | normal | 74 % | 63 % | 1.297 | 287 s | 2.2 |
| 4-5 | preset | 70 % | 53 % ⚠ | 1.318 | 271 s | 2.1 |
| 4-6 | normal | 66 % | 57 % | 1.45 | 289 s | 1.9 |
| 4-7 | normal | 63 % | 68 % | 0.111 | 259 s | 1.8 |
| 4-8 | conveyor | 59 % | 45 % | 4.626 | 339 s | 2.0 |
| 4-9 | normal | 55 % | 57 % | 1.318 | 333 s | 2.3 |
| 4-10 | boss | 40 % | 43 % | 0.138 | 385 s | 1.6 |
| 5-1 | normal | 85 % | 90 % | 1.107 | 217 s | 1.1 |
| 5-2 | normal | 81 % | 78 % | 1.089 | 232 s | 2.0 |
| 5-3 | normal | 78 % | 65 % | 1.124 | 245 s | 2.4 |
| 5-4 | normal | 74 % | 78 % | 1.089 | 258 s | 1.6 |
| 5-5 | conveyor | 70 % | 78 % | 3.003 | 342 s | 1.5 |
| 5-6 | normal | 66 % | 53 % | 1.089 | 286 s | 2.5 |
| 5-7 | normal | 63 % | 55 % | 1.382 | 291 s | 2.1 |
| 5-8 | survival | 59 % | 53 % | 0.336 | 226 s | 2.5 |
| 5-9 | normal | 55 % | 60 % | 1.179 | 338 s | 2.2 |
| 5-10 | boss | 40 % | 48 % | 0.516 | 427 s | 2.0 |
| 6-1 | normal | 85 % | 83 % | 1.869 | 218 s | 1.1 |
| 6-2 | normal | 81 % | 70 % | 2.288 | 224 s | 1.3 |
| 6-3 | normal | 78 % | 73 % | 1.899 | 278 s | 1.7 |
| 6-4 | normal | 74 % | 63 % | 1.782 | 252 s | 1.8 |
| 6-5 | preset | 70 % | 68 % | 1.672 | 313 s | 1.4 |
| 6-6 | normal | 66 % | 70 % | 1.899 | 315 s | 1.5 |
| 6-7 | normal | 63 % | 70 % | 2.693 | 322 s | 1.4 |
| 6-8 | conveyor | 59 % | 63 % | 2.661 | 347 s | 2.0 |
| 6-9 | normal | 55 % | 70 % | 2.527 | 381 s | 1.8 |
| 6-10 | boss | 40 % | 47 % | 1.277 | 522 s | 1.8 |
| 7-1 | normal | 85 % | 95 % | 1.055 | 217 s | 0.6 |
| 7-2 | normal | 81 % | 83 % | 1.382 | 245 s | 1.5 |
| 7-3 | normal | 78 % | 73 % | 1.646 | 248 s | 1.5 |
| 7-4 | normal | 74 % | 73 % | 1.646 | 276 s | 2.2 |
| 7-5 | survival | 70 % | 75 % | 0.5 | 227 s | 2.0 |
| 7-6 | normal | 66 % | 55 % | 1.869 | 275 s | 2.1 |
| 7-7 | normal | 63 % | 57 % | 1.782 | 299 s | 2.0 |
| 7-8 | conveyor | 59 % | 55 % | 3.109 | 348 s | 1.9 |
| 7-9 | normal | 55 % | 55 % | 1.62 | 318 s | 1.8 |
| 7-10 | boss | 40 % | 28 % | 0.249 | 393 s | 2.9 |
| B1-1 | normal | 60 % | 95 % ⚠ | 2.383 | 309 s | 0.5 |
| B1-2 | preset | 60 % | 60 % | 2.004 | 343 s | 2.3 |
| B2-1 | conveyor | 60 % | 53 % | 0.398 | 364 s | 2.5 |
| B2-2 | normal | 60 % | 70 % | 0.183 | 277 s | 2.3 |
| B3-1 | normal | 60 % | 55 % | 1.545 | 235 s | 2.0 |
| B3-2 | normal | 60 % | 70 % | 3.472 | 275 s | 2.0 |
| B4-1 | preset | 60 % | 88 % ⚠ | 2.288 | 321 s | 1.2 |
| B4-2 | normal | 60 % | 72 % | 0.524 | 207 s | 0.0 |
| B5-1 | normal | 60 % | 66 % | 0.507 | 238 s | 2.1 |
| B5-2 | conveyor | 60 % | 65 % | 3.163 | 320 s | 1.9 |
| B6-1 | normal | 60 % | 55 % | 2.527 | 300 s | 1.9 |
| B6-2 | normal | 60 % | 70 % | 1.089 | 346 s | 2.4 |
| B7-1 | normal | 60 % | 65 % | 1.179 | 211 s | 1.6 |
| B7-2 | survival | 60 % | 45 % | 0.559 | 258 s | 2.5 |
