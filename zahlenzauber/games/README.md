# Denkkick Games

Knifflige Denkspiele rund um Logik und Technik für Kinder von 6 bis 16. Spaß zuerst – gelernt wird im Spiel selbst (planen, zerlegen, Schleifen, Hypothesen prüfen). Konzept: Doc „Denkkick Games – Konzept“.

Status: **Prototyp**, nur auf test.denkkick.de/games/ (Workflow-Schalter `GAMES=1` nur für Branch `test`). Speicher bisher nur lokal; Elternkonto, Spielzeiten und Plus-Sperre folgen.

## Aufbau

```
games/
  index.html                 Menü + Spielfläche, lädt alle Skripte
  css/games.css              Labor-Look (dunkel, Neon), nur Systemschriften
  kern/zufall.js             Zufall mit Startwert (DK.zufall), DK.heute() für das Rätsel des Tages
  kern/rahmen.js             Spiele anmelden (DK.spiel), Altersgruppen, adaptive Stufe, Speicher
  kern/menue.js              Altersgruppe wählen, Spielkarten, Spiel starten (zuletzt geladen)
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

## Robo-Labor

Roboter mit Blöcken (Vor, Links, Rechts; ab Stufe 5 Schleifen ×2–×4) programmieren, bis alle Kristalle eingesammelt sind. Ab Stufe 6 begrenzter Programmspeicher (beste Lösung + 2 Blöcke).
Jedes Labor wird per Breitensuche auf Lösbarkeit geprüft; der kürzeste Weg ergibt die Sterne und die Tipps.

## Neues Spiel anlegen

1. Ordner `spiele/<name>/` mit `logik.js` (reine Funktionen unter `DK.<name>`, Erzeuger nur mit lösbaren Rätseln) und `ansicht.js` (`DK.spiel({ id, titel, etikett, text, bild, starte(el, modus, zurueck) })`).
2. Beide Skripte in `index.html` vor `kern/menue.js` eintragen; Karte aus der Liste `BALD` in `kern/menue.js` entfernen.
3. Tests in `tests/games.test.js`: viele erzeugte Rätsel je Stufe lösbar, Tagesrätsel gleich, Bedienung im Rahmen.
4. Safari 15: ES2021, kein `color-mix` ohne `@supports`, `-webkit-backdrop-filter` dazuschreiben.
