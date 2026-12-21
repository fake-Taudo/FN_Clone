# Ballon-Umbau · Fortschritt (Teil 2)

Branch `ballon-umbau` · Basis 5492c7f (Live-Stand, gilt als „main“)

| Phase | Stand | Notiz |
|---|---|---|
| 0 · Bestandsaufnahme | fertig | `docs/ballon-bestandsaufnahme.md`. Prüfskripte in `tests/ballon/`, Sim-Fingerabdruck und Altstand-Fixtures erzeugt, 16 Vorher-Screenshots. |
| 1 · Begriffe und Texte zentralisieren | fertig | Glossar als `begriffe` in `data/texts.de.json`, dazu `lexikon` (Status, Schadensarten, Fähigkeiten-Vorlagen, Turm-Tipps) und `ui` (alle Bildschirmtexte mit Gegnerwörtern). Client-Code setzt Sätze nur noch aus diesen Schlüsseln zusammen. 176 Datentexte per `tools/ballon/replace-terms.mjs`, 39 Sonderfälle per `tools/ballon/apply-sonderfaelle.mjs` (Roboter-Witze, Altnamen in Tipps, „Rostfraß“ → „Lochfraß“, „Gedämpft“ → „Gepolstert“, Karten M08/M12/M17/M20 nach Kapitel 8). Beide Skripte ändern nur Textwerte, nie Kennungen oder Formatierung. Begriffe-Scan grün (inklusive aller 27 Altnamen), Originalitätstest umgestellt: Ballons erlaubt, aber kein „Bloon“, keine Sondertypen, nicht die Farbreihenfolge des Referenzspiels. |
| 2 · Namen und Daten | fertig | `tools/ballon/apply-katalog.mjs` schreibt Namen, Texte, Konter-Tipps, Look (`optik.form/muster/material/groesse/laenge`) und Klang (`klang.klasse/material`) für 27 Ballons, 4 Modifikatoren, 4 Zeppeline und 4 Luftschiffe samt 16 Phasennamen. Schema erweitert. `verify-unchanged` grün (jetzt auch für Kennungen in allen Dateien), Sim bit-identisch (8 Partien und 2 Ereignisspuren), alter Spielstand und altes Profil laden. Screenshots: `docs/ballon-screens/phase-1-2/` (Grafik noch alt, folgt in Phase 3). |
| 3 · Basiskette und Schichten | offen | |
| 4 · Spezial-Ballons | offen | |
| 5 · Zeppeline und Luftschiffe | offen | |
| 6 · Klang | offen | |
| 7 · Ballonkunde, Tutorial, Karten, Ranka | offen | |
| 8 · QA und Bericht | offen | |
