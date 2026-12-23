# Gesamtprompt · Zwischenstand (Einsatzart A)

| Teil | Branch | Stand |
|---|---|---|
| 1 · Grundspiel | `claude/keen-davinci-svrfqe` (live, gilt als „main“) | fertig (Phasen 1–10, 397/397 Tests) |
| 2 · Ballon-Umbau | `ballon-umbau` | **fertig** (Phasen 0–8). `run-all` 11/11 grün, 407/407 Tests, Spieltest grün. Bericht `docs/ballon-abschlussbericht.md` |
| 3 · Bananen und T28 | `bananen-system` (von `ballon-umbau`) | **fertig** (Phasen 0–8). `run-all` 13/13 grün, 455/455 Tests, Spieltest grün. Bericht `docs/bananen-abschlussbericht.md` |
| 4 · UI-Überarbeitung | `ui-overhaul` (von `bananen-system`) | **fertig** (Phasen 0–7 und 9; Phase 8 „Tagesbelohnung“ wartet auf Pauls Abnahme). `test:abnahme` 152/152 grün, 520/520 Tests, Spieltest grün. Bericht `docs/ui-abschlussbericht.md` |

Paul hat am 22.12.2026 die Freigabe erteilt. Teil 2 bis 4 sind auf dem Live-Branch und veröffentlicht.

Danach kam ein weiterer Auftrag: neuer Look nach Bildvorlagen, dazu Turm-XP, Helden und Tagesgeschenk. Fertig auf `ui-overhaul`, am 23.12.2026 freigegeben und auf dem Live-Branch. Bericht `docs/neuer-look-bericht.md`.

## Übergaben zwischen den Teilen

| Übergang | Volle Suite | Spieltest | Notiz |
|---|---|---|---|
| Teil 2 → Teil 3 | 407/407 grün, `run-all` 11/11 | 12/12 (`tools/ui/spieltest.mjs`) | Koop-Last-Test streut auf diesem Container um 8 ms, beim Ausgangsstand genauso; im Übergabelauf 7,25 ms |
| Teil 3 → Teil 4 | 455/455 grün, `run-all` 13/13, `test:ui` grün | 16/16 | Koop-Last-Test mit geändertem Kriterium (Rechnen < 8 ms, gesamt < 12 ms), im Übergabelauf 4,6 und 6,2 ms |
| Teil 4 → Gesamtabnahme | 520/520 grün, `test:abnahme` 152/152, `run-all` Teil 3 13/13, `test:ui` grün | 16/16 | Gemeinsamer Schlusslauf auf `c5b49b1`, dazu 10 min Zufallsbedienung und 144 Balance-Partien. Bericht `docs/gesamt-abschlussbericht.md` |
