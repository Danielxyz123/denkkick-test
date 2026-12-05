# Denkkick Games

Knifflige Denkspiele rund um Logik und Technik für Kinder von 6 bis 16. Spaß zuerst – gelernt wird im Spiel selbst (planen, zerlegen, Schleifen, Hypothesen prüfen). Konzept: Doc „Denkkick Games – Konzept“.

Status: **Prototyp**, nur auf test.denkkick.de/games/ (Workflow-Schalter `GAMES=1` nur für Branch `test`). Gemeinsame Kinderprofile, Spielstand und Elternkonto wie Zahlenzauber/Codeknacker; Daten im Profil unter `p.dk`, Denkprofil auch im Elternportal. Zeiten & Labor („Erst lernen, dann Labor“, Pause, Tageslimit) über `DK.sperren` – siehe unten.

## Aufbau

```
games/
  index.html                 Bildschirme (s-profile, s-erstellen, s-karte, s-spiel, s-eltern), lädt Kern + Skripte
  kern/spiel.js              Anbindung an den gemeinsamen Kern: ZZ.spiel-Vertrag, Profil-Feld dk, Speicher
  daten/bereich-labor.js     Bereich labor beim Bereichs-Schema DK.schema: Felder unter p.dk (spiele, faehigkeiten,
                             messtage, gruppe, farbe) mit Zusammenführ-Art, Zeilen in ../kern/feldkatalog.json (ADR 0008)
  kern/start.js              erster Bildschirm (zuletzt aktives Kind oder Spielerwahl)
  bildschirme/spieler.js     Spielerwahl, neuer Spieler
  bildschirme/eltern.js      Elternbereich: Altersgruppe, Klasse, Denkprofil, Elternkonto
  bildschirme/zeiten.js      Zeiten & Labor: Anbindung an DK.sperren/DK.sperrbild (Ruhestellen, „Zum Lernen“)
  css/games.css              Labor-Look (dunkel, Neon), nur Systemschriften
  kern/zufall.js             Zufall mit Startwert (DK.zufall), DK.heute() für das Rätsel des Tages
  kern/rahmen.js             Spiele anmelden (DK.spiel), Altersgruppen, adaptive Stufe, Speicher
  kern/faehigkeiten.js       Messung (DK.messen), Denkprofil, Trainings-Empfehlung – Rechnung in ../kern/denkprofil.js
  kern/menue.js              Spielauswahl (G.karte): Spielkarten, Denkprofil, Training
  kern/erfolg.js             Erfolgs-Dialog für alle Spiele (DK.erfolg), Tagebuch-Zeile fürs Training
  kern/programm.js           Programmier-Baustein (DK.programm): kürzester Weg (Breitensuche / A*), Ausführung,
                             Blöcke ×n, Tipp, „Fehler finden“, Sterne, Grundmessung – ein Spiel liefert nur seine Regeln
  kern/steuerpult.js         gemeinsame Oberfläche der Roboter-Programmierspiele (DK.steuerpult): Programm, Tipp,
                             Ablauf, Fehler, Erfolg, Denkprofil, Stufe – das Spiel liefert nur Logik + Szene
  kern/drei.js               eigene kleine 3D-Grundlage (DK.drei, WebGL 1): Quader/Zylinder/Kugel, Licht, Kamera
  spiele/<spiel>/logik.js    Regeln und Rätsel-Erzeuger, OHNE Oberfläche (voll testbar)
  spiele/<spiel>/ansicht.js  Darstellung und Bedienung, meldet sich mit DK.spiel({...}) an
  spiele/<spiel>/modelle.js  (optional) 3D-Modelle eines Spiels
```

Jedes Spiel ist ein **eigenständiges Modul** (eigener Ordner) und spricht nur über die Kern-Schnittstellen
`DK.spiel`, `DK.programm`, `DK.steuerpult`, `DK.drei`, `DK.erfolg`, `DK.messen` mit dem Rest. Ein Spiel hinzufügen oder
entfernen = Ordner + Skript-Zeilen in `index.html` + Eintrag in `../kern/denkprofil.js`.

Neues Feld unter `p.dk`: in `daten/bereich-labor.js` anmelden (nur ergänzen, nie umdeuten, keine Uhrzeit, kein Freitext)
und die Zeile, die der Test nennt, in `../kern/feldkatalog.json` ergänzen – Regeln: `../doku/architektur/schnittstelle-schema.md`.

Tests: `tests/games.test.js` (läuft mit allen anderen Tests über `tests/index.html` bzw. `npm test`).

## Zeiten & Labor (DK.sperren)

Grundlage: `../doku/architektur/schnittstelle-sperren.md`, Entscheidungen F1–F9/G1–G3. Die Seite lädt dafür aus dem Kern
`kern/klasse.js`, `kern/rahmen.js` + `kern/rahmen.css` (Dialog, Bausteine), `kern/sperren.js` und `kern/sperren-ansicht.js`.

- **„Erst lernen, dann Labor“** gilt auf jedem Gerät, auch ohne Konto (Standard-Regel): offen nach 15 Min. Lernen **oder**
  20 richtigen Aufgaben heute (Kl. 1–2: 10/12) in Zahlenzauber/Codeknacker. Gezählt wird je Kind (Profil-Kennung) nur auf
  diesem Gerät. **Labor-Zeit zählt nicht als Lernen** (F3): Das Labor meldet nie `DK.sperren.richtig()`.
- `bildschirme/zeiten.js` (`ZZ.spiel.zeiten`): `betreten()` an der Spielauswahl (Kind beginnt mit `bereich: 'labor'`,
  `welt: 'labor'`, dann `ruhestelle('ruhe')`), `frei()` vor jedem Rätsel, `verlassen()` in Spielerwahl und Elternbereich.
  Neue Regeln vom Server werden an der Spielauswahl sofort geprüft. **Nie mitten im Rätsel.**
- Neue Rätsel innerhalb eines Spiels („Nächste Aufgabe“, „Nochmal“, „Neue Aufgabe“) laufen über
  `DK.raetselWeiter(los, zurueck)` (`kern/rahmen.js`): gesperrt → zurück zur Spielauswahl, die den Hinweis zeigt.
  Neue Spiele benutzen für jedes neue Rätsel diese Funktion.
- Den Hinweis (Labor zu/aus/geschafft, Pause, Tageslimit, Zeitfenster, Ruhetag) zeigt der Kern (`DK.sperrbild`, Welt
  „labor“, Kl. 1–2 „jung“). Sein einziger Knopf: Labor-Gründe → **„Zum Lernen“** in die Lernwelt zur Klasse
  (Codeknacker ab Kl. 5, sonst Zahlenzauber; ausgeliefert `../zahlenzauber/` bzw. `../codeknacker/`, geprüft per
  HEAD-Abfrage, sonst `../`); sonst „Zum Start“ (Spielerwahl).
- Ankündigung „Noch 5 Minuten“ als Band oben (`[data-dk-ansage]`).
- Tests: `tests/games.test.js` Gruppe „Zeiten & Labor“; andere Labor-Tests stellen mit `TESTHILFE.laborGelernt(w)` „heute gelernt“ her.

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
Programm, Tipp und Ablauf kommen aus `kern/steuerpult.js`, die Spiel-Datei liefert nur die Szene (`html`, `zuruecksetzen`, `schritt`, `sofort`).

## Roboterarm 3D

Industrieroboter in der Mitte eines runden Tischs, Ablageplätze im Halbkreis davor auf ein oder zwei Ringen (nah, fern).
Blöcke: Links, Rechts (Roboter drehen – das Kind steht hinter ihm), Aus, Ein (zum fernen/nahen Ring; nur wenn es zwei Ringe gibt),
Drehen (Handgelenk 90° im Uhrzeigersinn, dreht ein gehaltenes Teil; nur wenn es Teile mit Richtung gibt), Greifer.
Ab Stufe 4 Teile mit Richtung (Kamera, Laser): Der Bauplan legt fest, wohin sie zeigen (relativ zum Roboter).
Fehler: Anschlag, Reichweite, ins Leere greifen, Turm voll (3 Teile).

| Fähigkeit | Messung im Roboterarm 3D | Trainings-Aufgabe |
| --- | --- | --- |
| Räumliches Denken | Erfolg ohne Fehlstart, wenn ein Teil gedreht werden muss | Bauplan verlangt eine andere Richtung |
| Reihenfolge, Planen, Schleifen, Fehler finden | wie in der Greifarm-Werkstatt | wie dort |

Suche: A* mit zulässiger Untergrenze (`regeln.untergrenze`: nötige Greifer-Befehle + Weg zum nächsten offenen Platz) – gleich kurz
wie die Breitensuche, aber viel schneller. Der Erzeuger nutzt dieselbe A*-Suche mit kompakten Zuständen (`loese`, Zahlen statt
Objekte/Zeichenketten; Ergebnis Schritt für Schritt gleich wie `DK.programm.loese`, per Test und Fingerabdruck fester Rätsel geprüft). Der Suchaufwand je Aufgabe ist fest begrenzt (nicht zeitabhängig), damit das Rätsel des
Tages auf jedem Gerät gleich ist.
Darstellung: `modelle.js` (Roboter, Tisch, Teile) + `ansicht.js` mit `DK.drei`; Werkstatt (oben) und Bauplan (volle Breite
darunter, „⤢ groß“ legt ihn über den ganzen Raum) sind zwei Fenster im selben WebGL-Kontext (`d.fenster`) mit synchron
gedrehter Kamera. Beide Kameras werden so eingepasst, dass jeder Platz samt Nummer ganz sichtbar ist (auch nach
Größenänderung oder Drehen des Geräts). Platznummern (von links nach rechts, ferner Ring danach) stehen in
Werkstatt, Bauplan und Ersatzansicht gleich (dezent, damit sie den Arm nicht verdecken). Die Szene ist höchstens so hoch wie
der Bildschirm (auch quer); auf dem Handy ist das Pult kompakt, sodass Szene, Programm und „Start“ ohne Scrollen zu sehen
sind (nichts klebt oben). Der Hilfetext zur Kamera steht unter der Szene. Ohne WebGL zeigt das Spiel eine Ersatzansicht als Liste und bleibt spielbar.

## Neues Spiel anlegen

1. Ordner `spiele/<name>/` mit `logik.js` (reine Funktionen unter `DK.<name>`, Erzeuger nur mit lösbaren Rätseln, `erzeuge(stufe, rng, fokus)` und `messung(...)`) und `ansicht.js` (`DK.spiel({ id, titel, etikett, text, bild, faehigkeiten, starte(el, modus, zurueck, opt) })`, Modi `frei`, `tages`, `training`). Neue Fähigkeiten und den Spielnamen im gemeinsamen Kern `../kern/denkprofil.js` eintragen (`FAEHIGKEITEN`, `SPIELE`). Erfolgs-Dialog: `DK.erfolg(...)`. Roboter-Programmierspiel: Regeln für `DK.programm`, Oberfläche über `DK.steuerpult` (nur Szene schreiben).
2. Beide Skripte in `index.html` vor `kern/menue.js` eintragen; Karte aus der Liste `BALD` in `kern/menue.js` entfernen.
3. Tests in `tests/games.test.js`: viele erzeugte Rätsel je Stufe lösbar, Tagesrätsel gleich, Bedienung im Rahmen.
4. Safari 15: ES2021, kein `color-mix` ohne `@supports`, `-webkit-backdrop-filter` dazuschreiben.
