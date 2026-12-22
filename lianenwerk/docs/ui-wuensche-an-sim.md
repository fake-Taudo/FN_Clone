# Wünsche der Oberfläche an die Simulation

Teil 4 ändert die Simulation nicht. Diese Liste sammelt, was die Oberfläche genauer oder schöner zeigen könnte, wenn die Simulation es lieferte.

| Nr. | Wunsch | Warum | Heute |
|---|---|---|---|
| 1 | `hud.nochKommend`: Zahl der Ballons, die in dieser Runde noch erscheinen | „Noch 25“ unter dem Rundenband und der Fortschrittsbalken wären exakt | Gerechnet aus Zeitanteil der Runde und Ballons auf dem Feld (`nochUebrig` in `ui/hud.ts`); weicht mitten in der Runde um wenige Ballons ab |
| 2 | `spawn`-Ereignis mit Kennzeichen „aus dem Plan“ oder „Kind eines geplatzten Ballons“ | Dann ließe sich Nr. 1 auch in der Oberfläche genau zählen | `spawn` kommt für beide gleich |
