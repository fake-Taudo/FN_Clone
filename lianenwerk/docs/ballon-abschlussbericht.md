# Ballon-Umbau · Abschlussbericht (Teil 2)

Stand 22.12.2026 · Branch `ballon-umbau` · Basis `origin/claude/keen-davinci-svrfqe` (5492c7f, der Live-Stand, gilt als „main“)

## Kernpunkte

- Aus Rostlingen sind **Ballons, Wächter-Zeppeline und Luftschiffe** geworden: neue Namen, Texte, Grafik, Platz-Animation, Klang, Ballonkunde, Tutorial-Texte, Hinweise und Karten-Deko. Alles prozedural, ohne Bilddateien.
- **Regeln unverändert:** `verify-unchanged` grün (29 Datendateien, alle Zahlen, IDs und Verweise gleich), Laufzeit-Code von Simulation, Netzprotokoll und Server gleich (36 Dateien), Simulation, Koop und Balance-Simulator **bit-identisch** (8 Partien, 2 Ereignisspuren, 1 Koop-Partie mit 4 Spielern), alter Spielstand und altes Profil laden.
- **Gesamtprüfung `tests/ballon/run-all.mjs`:** **11 von 11 Punkten grün** (8 min 15 s), siehe Abschnitt 2.
- **Offen:** Bildrate auf echtem iPad und Handy messen. Der Container zeichnet in Software und kann die absoluten Ziele (60 / 30 Bilder/s) nicht belegen. Gemessen ist: Die Zeichenzeit passt ins Budget, und die Ballons sind im echten Spiel nicht langsamer als die Roboter. Merge nach „main“ erst nach Pauls Freigabe.

## 1. Was gebaut wurde

| Phase | Ergebnis |
|---|---|
| 0 · Bestandsaufnahme | Code gelesen, Branch `ballon-umbau`, Prüfwerkzeuge (`verify-unchanged`, Begriffe-Scan, Sim-Fingerabdruck, Altstand-Fixtures), 16 Vorher-Screenshots. Dokument `docs/ballon-bestandsaufnahme.md`. |
| 1 · Begriffe und Texte | Glossar zentral in `data/texts.de.json` (`begriffe`, `lexikon`, `ui`), Client setzt Sätze nur noch aus Schlüsseln zusammen. 176 Datentexte per Skript, 39 Sonderfälle von Hand. Begriffe-Scan grün. |
| 2 · Namen und Daten | Namen, Beschreibungen, Konter-Tipps, Look (`optik`) und Klang (`klang`) für 27 Ballons, 4 Modifikatoren, 4 Zeppeline und 4 Luftschiffe mit 16 Phasennamen. Schema erweitert, Zahlen unberührt. |
| 3 · Basiskette und Schichten | Birnenförmige, matte Ballons mit Sensorauge, Grauwerk-Etikett, Körbchen und Ballast; Muster der Güteklassen 1–8, Dicke nach Schicht-HP, drei Schadensstufen. Platzen mit Gummifetzen und „Plopp“ des Kindes, Schichtenleiter in der Info-Blase, Katalogseite `?ballon-katalog`. |
| 4 · Spezial-Ballons | Acht Materialien für die Immunitäten (Gummi, Kachel, Glühdraht, Käfig, Polster, Glasur, Schlacke, Flecht) mit Abzeichen aus den UI-Icons, Hochballons mit eigener Ebene, Unterstützer, Schwergewichte, Auren als zwischengespeicherte Bilder, Status-Optik am Ballon. |
| 5 · Zeppeline und Luftschiffe | Starre Zeppeline mit Gondel, Propellern, Lichtern, Radar; vier Wächter-Zeppeline und vier Luftschiffe mit je vier sichtbaren Phasen, Warnmarker je Fähigkeit, Zerfall in Rumpfsegmente, Kinder fliegen aus dem Rumpf. |
| 6 · Klang | Neue Platzer (Anschlag, Körper, Fetzen) auf der D-Moll-Pentatonik nach Güteklasse, Stimmengrenze 6 je 40 ms mit „Knattern“ als Sammelklang, Abprallen nach Material, Zeppelin-Brummen und -Horn, Luftschiff-Klänge, weiche Landung. Klang-Test grün. |
| 7 · Ballonkunde, Tutorial, Karten, Ranka | Werkbuch-Karten mit Güteklasse, Schichtenfolge, Boden/Hochballon, Konter-Tipp, erster Runde je Modus und vier Phasen. Tutorial-Texte (Matroschka-Prinzip), neuer Hinweis „Boden-Ballons“, 77 Ladetipps, 87 Sprüche, Karten-Deko des Schrottfriedhofs ohne Roboterteile, Windneigung im Sturm. |
| 8 · QA und Bericht | `run-all` mit 11 Prüfpunkten, Code-Garantie für Sim/Protokoll/Server, Koop-Spur im Fingerabdruck, Spieltest, Katalog-Prüfung, Siegbildschirm vorher/nachher. Sprite-Cache überarbeitet: Bei gemischten Arten sinkt die Zeichenzeit um 40 %. Dieser Bericht. |

## 2. Ergebnis von `run-all`

`node tests/ballon/run-all.mjs` (alle Punkte, baut den Client) · Ergebnis auch in `docs/ballon-screens/run-all.json`.

| Nr | Prüfung | Ergebnis | Zahlen |
|---|---|---|---|
| 1 | Daten unverändert (`verify-unchanged`) | grün | 29 Datendateien: alle Zahlen, IDs und Verweise gleich wie im Ausgangsstand |
| 2 | Code-Garantie Sim, Protokoll, Server | grün | 36 Dateien, Laufzeit-Code gleich; nur Typen, Kommentare oder Texte in 4 Dateien |
| 3 | Begriffe-Scan | grün | kein Altbegriff in sichtbarem Text (Daten, Textdatei, UI-Code, README, `index.html`) |
| 4 | Sim, Koop und Balance bit-identisch | grün | 8 Partien des Balance-Simulators gleich; Ereignisspuren 17689 Ereignisse #5a01ddfc und 30199 Ereignisse #74f4efd6; Koop mit 4 Spielern 27683 Ereignisse bis Runde 25 #317cd907 |
| 5 | Typen, Daten, Karten, Upgrade-Texte, Pegel | grün | alle fünf grün; 405 Upgrade-Texte mit passender Zahlenänderung |
| 6 | Unit-Tests | grün | 407/407, darin alter Spielstand und altes Profil (2/2), Klang-Test mit 1000 Platzern (1/1), Koop-Last-Test 7,25 ms |
| 7 | Katalogseite | grün | 110 Bilder, keins leer; Graustufentest 9 Paare, kleinster Abstand 9,0 (Ziel ≥ 6); Schalter und beide Szenen ohne Fehler |
| 8 | Klang im Browser | grün | Platzer tonal und steigend je Güteklasse (F3 → A4); Sturm 200 Platzer in 0,5 s: 77 eigene Stimmen, 12× Knattern mit 123 Platzern |
| 9 | Leistung, 400 Ballons | grün | Basiskette 52 Bilder/s (leere Szene 60), Zeichnen Ø 2,2 ms; alle Arten mit Auren 32 Bilder/s (leere Szene 60), Zeichnen Ø 4,2 ms; gedrosselt (4×) 7 Bilder/s (leere Szene 15), Zeichnen Ø 19,4 ms; Zeichenzeit im Budget (≤ 8 / ≤ 33 ms) |
| 10 | Spieltest im echten Spiel | grün | 12 Prüfungen: Menü, Partie, 3 Türme, Panel und Upgrade, Runde 1 ohne Lebensverlust, Werkbuch, Koop-Raum, keine Konsolenfehler |
| 11 | Screenshots „nachher“ | grün | 27 Bilder in `docs/ballon-screens/nachher` |

Keine Konsolenfehler in allen Browser-Prüfungen (7, 8, 9, 10, 11). Der Koop-Last-Test lag in diesem Lauf unter 8 ms; in früheren Läufen auf diesem Container streute er um die Grenze, beim Ausgangsstand genauso (siehe Abweichung 3).

**Leistung im echten Spiel, vorher gegen nachher** (`npm run test:fps`, M10 Schwer, Pixel-7-Profil, dieselbe Maschine):

| Messung | vorher (Roboter) | nachher (Ballons) |
|---|---|---|
| späte Runde ×1, ohne Drossel | 44,7 Bilder/s bei 114 Gegnern | 38,5 Bilder/s bei 158 Ballons |
| späte Runde ×3, ohne Drossel | 32,8 Bilder/s bei 217 Gegnern | 35,9 Bilder/s bei 237 Ballons |
| späte Runde ×1, CPU 4× gedrosselt | 8,1 Bilder/s (108) | 7,9 Bilder/s (72) |
| späte Runde ×3, CPU 4× gedrosselt | 8,0 Bilder/s (137) | 6,4 Bilder/s (170) |

Die Gegnerzahl schwankt, weil die Türme per Mausklick auf zufällige freie Plätze gesetzt werden. Gemessen vor der Sprite-Cache-Überarbeitung aus Phase 8. Mit Drossel stoßen beide Stände an die 100-ms-Grenze der Anzeige; das Software-Raster ist dort der Engpass, nicht der Renderer.

## 3. Bewusst belassene interne Namen

Umbenannt ist alles, was der Spieler sieht. Diese Namen stehen nur in Daten, Code oder Spielständen; ein Umbenennen würde Spielstände, Profile, das Netzwerkprotokoll oder `verify-unchanged` brechen.

| Interner Name | Wo | Bedeutet heute | Warum belassen |
|---|---|---|---|
| `rostlinge` | Schlüssel in `data/enemies.json`, Profil `werkbuch.rostlinge` | Ballons | Datenformat, alte Profile |
| `R01`–`R27`, `W1`–`W4`, `B1`–`B4` | IDs überall | Ballons, Wächter-Zeppeline, Luftschiffe | IDs dürfen sich nicht ändern |
| `kind: "rostling"`, `EnemyDef`, `enemyArt.ts`, `L.kind === "rostling"` | Client und Sim | Ballon-Einträge | Typen und Werkbuch-Fokus |
| `huelleHp`, Statistik `huellen` | Daten, Sim, Statistik | Schicht-HP, geplatzte Schichten | Datenfeld, Spielstand, Fingerabdruck |
| `durchbruch` | Spruch-Kategorie, Statistik, Balance, Werte-Parameter | Landung | Schlüssel in Daten und Texten |
| `waechter`, `bosse` | Schlüssel in `enemies.json`, Profil | Wächter-Zeppeline, Luftschiffe | Datenformat |
| `kerne` | Wirtschaft überall | Kerne (Teil 3 macht daraus Bananen) | Teil 3 |
| `schrottberg`, `motorblock`, `reifen`, `oelfass` | Hindernis-Arten auf M17 | Fetzenhaufen, Propellermotor, Ballastsäcke, Gasfass | Kartendaten, `verify-unchanged` |
| `rostlingkopf` | Deko-Art auf M17 | geplatzter Ballonrest mit Sensorauge | Kartendaten |
| Tutorial-Schritte `kerne`, `rostling` | `texts.de.json` | „Schichten platzen lassen“, Info-Blase | feste Schritt-IDs |
| Grauwerk | Fraktion | die Ballonfabrik | ist schon ein neutraler Name |

## 4. Abweichungen und Annahmen

1. **Vergleichsbasis statt `origin/main`.** Auf dem Remote gibt es kein `main`; der Live-Stand `origin/claude/keen-davinci-svrfqe` gilt als „main“ (DECISIONS 2026-12-21, Gesamtprompt).
2. **Leistungsziele nur relativ belegt.** Im kopflosen Chromium dieses Containers wird in Software gezeichnet. Schon die leere Szene schafft hier mit vierfacher Drossel nur 14–19 Bilder/s. Deshalb prüft `run-all` die JavaScript-Zeichenzeit gegen das Bildbudget (≤ 8 ms für 60 Bilder/s, gedrosselt ≤ 33 ms für 30 Bilder/s) und vergleicht das echte Spiel mit dem Ausgangsstand. Die absoluten 60 / 30 Bilder/s muss ein echtes Gerät bestätigen.
3. **Koop-Last-Test hängt an der Maschine.** Der Server-Tick-Test aus Teil 1 (< 8 ms bei 50 Räumen) misst reine CPU-Zeit. In diesem Container streut er zwischen 7,7 und 9,0 ms, beim neuen wie beim unveränderten Ausgangsstand. Der Test bleibt unverändert. `run-all` misst ihn bei Rot allein und abwechselnd mit dem Ausgangsstand und meldet „gelb“, wenn kein Rückschritt vorliegt. Die Code-Garantie zeigt, dass der Server-Code gleich ist.
4. **Tonbereich der Platzer:** acht Pentatonik-Stufen F3–A4 (174,6–440 Hz) statt genau 180–420 Hz, damit jede Güteklasse um eine Stufe steigt.
5. **Brummen auch für Luftschiffe**, nicht nur für Wächter-Zeppeline (gleiche Propeller).
6. **Hindernisse auf M17 neu gezeichnet und umbenannt** (Kapitel 8 nennt „Texte und Deko“). Schlüssel und Wirkung bleiben.
7. **Fehler- und Chat-Texte in Sim und Protokoll** („Unbekannter Ballon“, Schnell-Chat „Achtung, Landung!“) sind geändert. Die Chat-Nachricht überträgt nur den Index, das Protokoll bleibt gleich.
8. **Einen eigenen Store-Text gibt es nicht.** README-Einleitung und `<meta name="description">` sind angepasst.
9. **Sprite-Cache (Phase 8):** Blinzeln und Treffer-Blitz nutzen das ungeneigte Sprite. Die Neigung beträgt höchstens ±3° und dauert nur Sekundenbruchteile. Der Cache wird nach Speicher begrenzt (96 MB, höchstens 2000 Sprites) statt fest auf 900. Je Bild entstehen höchstens 6 neue Sprites; fehlt die Neigungsvariante, zeigt der Renderer für dieses Bild das ungeneigte Sprite.
10. **Annahme zum Siegbildschirm:** Er war nicht in den Vorher-Screenshots aus Phase 0. Er ist nachträglich auf dem Ausgangsstand erzeugt (gleiches Skript, `--nur sieg`).

## 5. Geänderte und neue Dateien

Gegenüber dem Ausgangsstand, ohne Screenshots:

- **Daten (28):** `data/enemies.json` (nur Namen, Texte, Look, Klang, Konter-Tipps), `data/texts.de.json`, `data/towers.json` und `data/abilities.json` (nur Texte), 18 Karten (nur Beschreibungen und Namen von Hindernissen), `data/music.json` und `data/progression.json` (Texte), 4 Schemas.
- **Client, neu:** `render/balloonArt.ts`, `render/balloonSpecial.ts`, `render/zeppelinArt.ts`, `render/svgIcon.ts` (UI-Icons auf der Zeichenfläche), `audio/ballonSfx.ts`, `screens/ballonKatalog.ts`.
- **Client, geändert:** Renderer, Menü-Szene, Effekte, Status, Boss-Effekte, Karten-Deko und Hindernisse, Werkbuch, Info-Blase, HUD, Lexikon, Turm-Panel, Ergebnis, Koop, Einstellungen, Ranka-Coach, Spielton und Audio-Engine, Leistungsanzeige, `index.html`, `style.css`.
- **Sim und Server:** nur Typen (`types.ts`), Kommentare und zwei Texte (`balance.ts`, `net/snapcodec.ts`, `net/protocol.ts`). Laufzeit-Code gleich (Code-Garantie).
- **Prüfwerkzeuge, neu (`tests/ballon/`):** `run-all.mjs`, `verify-unchanged.ts`, `code-unchanged.ts`, `terms-scan.ts`, `fingerprint.ts` mit `baseline-sim.json` und `kraft-basis.json`, `compat.test.ts` mit `make-fixtures.ts` und `fixtures/`, `katalog-check.mjs`, `klangprobe.ts`, `leistung.mjs`, `screens.mjs`, `phase7-screens.mjs`. Dazu `tools/ui/spieltest.mjs` (Spieltest nach jedem Teil) und `tools/ballon/` (Umbau-Skripte für Texte und Katalog).
- **Tests, geändert:** `audio`, `originality`, `ranka`, `texts`, `werkbuch`.
- **Doku:** `docs/ballon-bestandsaufnahme.md`, `docs/ballon-fortschritt.md`, dieser Bericht, `DECISIONS.md` (je Phase ein Abschnitt), README.
- **Screenshots:** `docs/ballon-screens/vorher` und `…/nachher` (Katalog in Farbe und Graustufen, Partie früh/mittel/spät, Hochballons, Wächter-Runde, vier Luftschiffe, Rundenvorschau, Info-Blase, Werkbuch, Siegbildschirm), dazu je Phase `phase-1-2` bis `phase-7`, `spieltest/`. Die Hörprobe liegt in `phase-6/hoerprobe.wav`.

## 6. Offene Punkte und Empfehlungen

- **Bildrate auf echten Geräten messen** (iPad mit Safari, Mittelklasse-Handy): `?perf=1` in einer späten Runde. Ist das iPad unter 30 Bilder/s, als Nächstes Schatten und Auren-Zusätze in „Mittel“ sparen. Die Qualitätsautomatik senkt die Auflösung schon heute selbst.
- **Checkliste Paul** (Kapitel 10) gemeinsam durchgehen. Besonders: Farben der Basiskette, Klang bei vielen Platzern, ob Hochballons und Boden-Ballons klar wirken.
- **Texte gegenlesen:** 77 Ladetipps und 87 Ranka-Sprüche (`data/texts.de.json`), die Ballonkunde-Texte und Konter-Tipps in `data/enemies.json`.
- **Balancing:** unverändert, wie verlangt. Hinweise aus dem Balance-Bericht von Teil 1 gelten weiter.
- **Koop-Server** braucht weiterhin einen freien Render-Dienstplatz (aus Teil 1).

### Checkliste Paul (Kapitel 10, zum Abhaken)

| Punkt | Wo prüfen |
|---|---|
| [ ] Ich erkenne an der Farbe sofort, was in einem Ballon steckt. | Spiel, Katalog `?ballon-katalog`, Werkbuch → Ballons (Schichtenfolge) |
| [ ] Beim Platzen sehe ich, wie die nächste Schicht erscheint. | Spiel, eine Runde ab Runde 5 |
| [ ] Hochballons sehen anders aus als Boden-Ballons, und ich verstehe warum. | Runde 17+, Hinweis „Boden-Ballons“ beim Bau eines Minen-Leggers |
| [ ] Wächter-Zeppeline und Luftschiffe wirken groß und besonders. | Runde 10, `nachher/09-boss-1…4.jpg` |
| [ ] Die Platz-Geräusche klingen gut, auch bei vielen Ballons. | Spiel mit Ton, `phase-6/hoerprobe.wav` |
| [ ] Nirgends steht noch „Rostling“, „Roboter“ oder „Hülle“. | Begriffe-Scan grün; beim Spielen auf Reste achten |
| [ ] Nichts erinnert an das Referenzspiel (Namen, Farbreihenfolge, Klang, Look). | Originalitätstest grün; eigener Blick |
| [ ] Das Spiel spielt sich genau wie vorher (gleiche Werte). | Sim bit-identisch; beim Spielen gegenfühlen |

## 7. Branch-Status

- Branch **`ballon-umbau`**, letzter Commit „ballon: phase 8 – QA und Bericht“, auf GitHub gepusht.
- Der **Merge nach „main“ (Live-Branch) wartet auf Pauls Freigabe.** Bis dahin bleibt das Live-Spiel unverändert, nur die Fortschrittsseite wächst.
- Teil 3 (`bananen-system`) zweigt von hier ab, Teil 4 (`ui-overhaul`) von Teil 3. Beide nutzen dieselbe Textdatei und dieselben Begriffe (`begriffe`, `lexikon`, `ui`). Teil 3 ersetzt „Kerne“ durch „Bananen“; der Begriffe-Scan bekommt dafür das Set `bananen`.
