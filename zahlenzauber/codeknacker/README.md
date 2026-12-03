# Codeknacker – Mathe ab Klasse 5 (Klasse 5 und 6)

Agenten-Spiel: Das Kind ist Agent in einer geheimen Zentrale und knackt Tresore. Jede richtige Antwort öffnet ein Schloss (6 pro Tresor). Ränge von Rekrut bis Meister-Hacker. Fehler kosten nichts: Es gibt die Lösung und mit Plus den Lösungsweg.

Läuft vorerst nur auf **test.denkkick.de/codeknacker/** (Workflow: `CODEKNACKER=1` nur für Branch `test`). Lokal: `http://localhost:8765/codeknacker/`.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `kern/spiel.js` | Zustand, Profile, Ränge, Sektoren, Plus-Erkennung, Schnittstelle `ZZ.spiel` für den gemeinsamen Kern |
| `kern/start.js` | Start: letzter Agent oder Auswahl |
| `bildschirme/` | `zentrale.js` (Agentenwahl, neuer Agent, Zentrale), `mission.js` (Tresor), `eltern.js` (Elternbereich) |
| `module/_hilfen.js` | gemeinsame Hilfen für Module (`ZZ.ckHilfen`: ggT, kürzen, Bruch-HTML, Wertetabelle, `antwortKomma`) |
| `module/k5-*.js`, `module/k6-*.js` | Aufgaben je Klasse und Sektor (`ck-…`). Brüche (Klasse 6) für Klasse 5 optional |
| `grafik/plot.js` | Visualisierung als SVG (`ZZ.plot`): Koordinatensystem (+ Spiegelachse), Winkel, Nebenwinkel, Kästchenpapier, Säulen- und Kreisdiagramm/Glücksrad, Zahlenstrahl (auch Dezimal), Brüche, Stellentafel, **Graphen von Zuordnungen**, Hunderterfeld, Quader, Würfelnetze |
| `daten/loesungswege-k5.js`, `-k6.js` | Lösungswege (Plus) für den fachneutralen Kern `kern/loesungswege.js` |
| `css/codeknacker.css` | Neon-/Terminal-Design, keine externen Schriften |

## Gemeinsamer Kern (eine Quelle, nicht kopiert)

`index.html` lädt aus `../kern/` und `../daten/server.js`: Engine (Schwierigkeit, Themenwahl), Schema, Sicherung, **Elternkonto** (`konto.js`), Lernprotokoll, Lernstand, **Wiederholen**, **Lösungswege**. Online kopiert der Workflow diese Dateien nach `/kern/` und `/daten/`.

- **Spielstand:** derselbe Browser-Speicher (`zahlenzauber.v1`) wie Zahlenzauber. Ein Kind = ein Profil; Codeknacker zeigt Kinder mit Klasse 5–6. Eigene Daten unter `P.ck` (Schema-Feld). Lernstand je Modul in `P.stand['ck-…']`.
- **Elternkonto:** gleiche Anmeldung und gleicher Abgleich. Erwartete Bildschirm-Kennungen: `s-profile`, `s-karte`, `s-eltern`, `el-konto-*`.
- **Sektoren** fragen nur Themen ihres Bereichs ab: `ZZ.neueAufgabe(P, bereiche, letzte, { nurBereich: true })`.

## Sektoren

Zahlen-Tresor (`zahlen`), Mess-Labor (`groessen`), Geo-Radar (`raum`), Signal-Labor (`muster`: Zuordnungen, Graphen – ab Klasse 6), Daten-Archiv (`daten`). Definiert in `kern/spiel.js` (`SEKTOREN`). Die Zentrale zeigt nur Sektoren mit aktiven Themen für das Kind.

## Neues Modul

1. In die passende Datei `module/k<Klasse>-<Sektor>.js` (oder neue Datei + Eintrag in `index.html`).
2. Aufbau wie `modules/_vorlage.js`, Kennung mit `ck-`, Klassen z. B. `[6]` oder `[5, 6]`, Bilder über `ZZ.plot`, Hilfen über `ZZ.ckHilfen`.
3. Antworten ohne Tausender-Abstand (`antwortKomma`), Anzeige mit `ZZ.plot.fmt`/`komma`.
4. Lösungsweg: `weg: { art, … }` und die Art in `daten/loesungswege-k<Klasse>.js` anmelden. Rechenschritte als „x op y = z“ mit ganzen Zahlen.
5. `tests/codeknacker.test.js` prüft automatisch alle Module (gültige Aufgaben, Auswahl enthält die Antwort, Sektoren je Klasse) und rechnet jeden Lösungsweg nach.

## Noch offen

Plus-Lernzeiten (Sperre) im Codeknacker, Codeknacker-Module im Elternportal, Offline-App (Service Worker), weitere Themen (negative Zahlen, Potenzen, Terme, Kreis, Prozent vertieft), interaktive Grafiken (Punkte selbst setzen), Boss-Tresor.
