# Denkkick Games

Knifflige Denkspiele rund um Logik und Technik für Kinder von 6 bis 16. Spaß zuerst – gelernt wird im Spiel selbst (planen, zerlegen, Schleifen, Hypothesen prüfen). Konzept: Doc „Denkkick Games – Konzept“.

Status: **Prototyp**, nur auf test.denkkick.de/games/ (Workflow-Schalter `GAMES=1` nur für Branch `test`). Gemeinsame Kinderprofile, Spielstand und Elternkonto wie Zahlenzauber/Codeknacker; Daten im Profil unter `p.dk`, Denkprofil auch im Elternportal. Spielzeiten und Plus-Sperre folgen.

## Aufbau

```
games/
  index.html                 Bildschirme (s-profile, s-erstellen, s-karte, s-spiel, s-eltern), lädt Kern + Skripte
  kern/spiel.js              Anbindung an den gemeinsamen Kern: ZZ.spiel-Vertrag, Profil-Feld dk, Speicher
  kern/start.js              erster Bildschirm (zuletzt aktives Kind oder Spielerwahl)
  bildschirme/spieler.js     Spielerwahl, neuer Spieler
  bildschirme/eltern.js      Elternbereich: Altersgruppe, Klasse, Denkprofil, Elternkonto
  css/games.css              Labor-Look (dunkel, Neon), nur Systemschriften
  kern/zufall.js             Zufall mit Startwert (DK.zufall), DK.heute() für das Rätsel des Tages
  kern/rahmen.js             Spiele anmelden (DK.spiel), Altersgruppen, adaptive Stufe, Speicher
  kern/faehigkeiten.js       Messung (DK.messen), Denkprofil, Trainings-Empfehlung – Rechnung in ../kern/denkprofil.js
  kern/menue.js              Spielauswahl (G.karte): Spielkarten, Denkprofil, Training
  kern/erfolg.js             Erfolgs-Dialog für alle Spiele (DK.erfolg), Tagebuch-Zeile fürs Training
  spiele/<spiel>/logik.js    Regeln und Rätsel-Erzeuger, OHNE Oberfläche (voll testbar)
  spiele/<spiel>/ansicht.js  Darstellung und Bedienung, meldet sich mit DK.spiel({...}) an
```

Tests: `tests/games.test.js` (läuft mit allen anderen Tests über `tests/index.html` bzw. `npm test`).

## Altersgruppen und Stufen

| Gruppe | Alter | Startstufe | Höchststufe | Rätsel des Tages |
| --- | --- | --- | --- | --- |
| Entdecker | 6–8 | 1 | 4 | Stufe 2 |
| Knobler | 9–11 | 3 | 7 | Stufe 5 |
| Strategen | 12–16 | 5 | 10 | Stufe 8 |

Freies Spiel: 2× in Folge gut gelöst (ohne Tipp, mind. 2 Sterne) → Stufe +1; 2× abgebrochen → Stufe −1.

## Fähigkeiten beurteilen und gezielt trainieren

Gleiches Konzept wie Zahlenzauber: Jedes Spiel meldet nach jeder Runde Messwerte 0…1 je Fähigkeit (`DK.messen`). Das **Denkprofil** ist der Mittelwert der letzten 20 Messungen (0–100, ab 3 Runden). Im Menü zeigt jede Spielkarte ihr Profil und bietet **gezieltes Training** je Fähigkeit an; empfohlen wird die schwächste (oder noch nie gemessene).

| Fähigkeit | Messung im Robo-Labor | Trainings-Labor |
| --- | --- | --- |
| Vorausplanen | Befehle ÷ kürzester Weg, Abzug für Fehlstarts | Umwege nötig (mind. 3 Befehle über dem Stufen-Minimum) |
| Muster & Schleifen | Blöcke der besten Lösung ÷ eigene Blöcke | ×-Blöcke an, lange Geraden, Speicher = beste Lösung + 1 |
| Räumliches Denken | Erfolg ohne Fehlstart, wenn der Roboter nicht nach oben schaut | Roboter schaut meist zum Kind, Links und Rechts nötig |
| Fehler finden | Fehlstarts bis zur Reparatur | „Repariere das Programm“: beste Lösung mit genau einem typischen Fehler |

In der Greifarm-Werkstatt werden Vorausplanen, Muster & Schleifen und Fehler finden genauso gemessen. Dazu kommt:

| Fähigkeit | Messung in der Greifarm-Werkstatt | Trainings-Aufgabe |
| --- | --- | --- |
| Reihenfolge & Zwischenschritte | Erfolg ohne Fehlstart, wenn die Lösung ein Teil zwischenparken muss | Bauplan, bei dem ein Teil mehr als einmal angefasst werden muss |

Die Rechnung (Fähigkeiten, Profil, Empfehlung) liegt im gemeinsamen Kern `kern/denkprofil.js` (`ZZ.denkprofil`); das Elternportal zeigt sie über `seiten/portal-denkprofil.js`. Altersgruppe: automatisch aus der Klasse (1–2 Entdecker, 3–5 Knobler, ab 6 Strategen) oder im Elternbereich fest.

Offen: Wiederholen nach 1, 3, 7 Tagen; Gesamtauswertung über alle Lernbereiche.

## Robo-Labor

Roboter mit Blöcken (Vor, Links, Rechts; ab Stufe 5 Schleifen ×2–×4) programmieren, bis alle Kristalle eingesammelt sind. Ab Stufe 6 begrenzter Programmspeicher (beste Lösung + 2 Blöcke).
Jedes Labor wird per Breitensuche auf Lösbarkeit geprüft; der kürzeste Weg ergibt die Sterne und die Tipps.

## Greifarm-Werkstatt

Roboterarm an einer Werkbank mit 3–5 Ablageplätzen. Blöcke: Links, Rechts, Greifer (packt das oberste Teil bzw. legt es oben ab); ab Stufe 5 Schleifen ×2–×4 für Fahrbefehle. Ziel: Die Werkbank sieht genau wie der Bauplan aus, der Greifer ist leer.
Fehler: Schienenende, ins Leere greifen, Turm zu hoch (Stufe 1–5: 3 Teile, ab 6: 4). Bauplan entsteht durch zufällige Umsetz-Züge vom Start, die Breitensuche liefert den kürzesten Weg. Der Tipp rechnet vom aktuellen Stand des Programms aus weiter, also auch nach Umwegen.
Darstellung: SVG, Gelenkwinkel per inverser Kinematik (Ellbogen oben, Greifer senkrecht), Animation über `requestAnimationFrame`; `DK.tempo` beschleunigt (Tests).

## Neues Spiel anlegen

1. Ordner `spiele/<name>/` mit `logik.js` (reine Funktionen unter `DK.<name>`, Erzeuger nur mit lösbaren Rätseln, `erzeuge(stufe, rng, fokus)` und `messung(...)`) und `ansicht.js` (`DK.spiel({ id, titel, etikett, text, bild, faehigkeiten, starte(el, modus, zurueck, opt) })`, Modi `frei`, `tages`, `training`). Neue Fähigkeiten und den Spielnamen im gemeinsamen Kern `../kern/denkprofil.js` eintragen (`FAEHIGKEITEN`, `SPIELE`). Erfolgs-Dialog: `DK.erfolg(...)`.
2. Beide Skripte in `index.html` vor `kern/menue.js` eintragen; Karte aus der Liste `BALD` in `kern/menue.js` entfernen.
3. Tests in `tests/games.test.js`: viele erzeugte Rätsel je Stufe lösbar, Tagesrätsel gleich, Bedienung im Rahmen.
4. Safari 15: ES2021, kein `color-mix` ohne `@supports`, `-webkit-backdrop-filter` dazuschreiben.
