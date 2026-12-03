# Codeknacker – Mathe ab Klasse 5

Agenten-Spiel: Das Kind ist Agent in einer geheimen Zentrale und knackt Tresore. Jede richtige Antwort öffnet ein Schloss (6 pro Tresor). Ränge von Rekrut bis Meister-Hacker. Fehler kosten nichts: Es gibt die Lösung und mit Plus den Lösungsweg.

Läuft vorerst nur auf **test.denkkick.de/codeknacker/** (Workflow: `CODEKNACKER=1` nur für Branch `test`). Lokal: `http://localhost:8765/codeknacker/`.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `kern/spiel.js` | Zustand, Profile, Ränge, Sektoren, Plus-Erkennung, Schnittstelle `ZZ.spiel` für den gemeinsamen Kern |
| `kern/start.js` | Start: letzter Agent oder Auswahl |
| `bildschirme/` | `zentrale.js` (Agentenwahl, neuer Agent, Zentrale), `mission.js` (Tresor), `eltern.js` (Elternbereich) |
| `module/` | Aufgaben Klasse 5 (`ck-…`): Zahlen, Größen/Daten, Geometrie; Brüche optional (Eltern schalten ein) |
| `grafik/plot.js` | Visualisierung als SVG: Koordinatensystem, Winkel, Nebenwinkel, Kästchenpapier/Flächen, Säulendiagramm, Zahlenstrahl, Brüche, Stellenwerttafel |
| `daten/loesungswege-k5.js` | Lösungswege (Plus) für den fachneutralen Kern `kern/loesungswege.js` |
| `css/codeknacker.css` | Neon-/Terminal-Design, keine externen Schriften |

## Gemeinsamer Kern (eine Quelle, nicht kopiert)

`index.html` lädt aus `../kern/` und `../daten/server.js`: Engine (Schwierigkeit, Themenwahl), Schema, Sicherung, **Elternkonto** (`konto.js`), Lernprotokoll, Lernstand, **Wiederholen**, **Lösungswege**. Online kopiert der Workflow diese Dateien nach `/kern/` und `/daten/`.

- **Spielstand:** derselbe Browser-Speicher (`zahlenzauber.v1`) wie Zahlenzauber. Ein Kind = ein Profil; Codeknacker zeigt Kinder mit Klasse 5–6. Eigene Daten unter `P.ck` (Schema-Feld). Lernstand je Modul in `P.stand['ck-…']`.
- **Elternkonto:** gleiche Anmeldung und gleicher Abgleich. Erwartete Bildschirm-Kennungen: `s-profile`, `s-karte`, `s-eltern`, `el-konto-*`.
- **Sektoren** fragen nur Themen ihres Bereichs ab: `ZZ.neueAufgabe(P, bereiche, letzte, { nurBereich: true })`.

## Neues Modul

Wie `modules/_vorlage.js`, Kennung mit `ck-`, Klassen `[5]` oder `[5, 6]`, Bilder über `ZZ.plot`. In `index.html` eintragen. `tests/codeknacker.test.js` prüft automatisch alle Module und rechnet jeden Lösungsweg nach.

## Noch offen

Plus-Lernzeiten (Sperre) im Codeknacker, Codeknacker-Module im Elternportal, Offline-App (Service Worker), weitere Themen (Potenzen, negative Zahlen, Körper/Netze, Terme).
