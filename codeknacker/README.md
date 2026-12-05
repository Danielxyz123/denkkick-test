# Codeknacker – Mathe ab Klasse 5 (Klasse 5 und 6)

Agenten-Spiel: Das Kind ist Agent in einer geheimen Zentrale und knackt Tresore. Jede richtige Antwort öffnet ein Schloss (6 pro Tresor). Ränge von Rekrut bis Meister-Hacker. Fehler kosten nichts: Es gibt die Lösung und mit Plus den Lösungsweg.

Live auf **www.denkkick.de/codeknacker/** (seit 2026-12-03), Testversion auf test.denkkick.de/codeknacker/ (Workflow-Variable `CODEKNACKER=1`). Lokal: `http://localhost:8765/codeknacker/`.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `kern/spiel.js` | Zustand, Profile, Ränge, Sektoren, Plus-Erkennung, Schnittstelle `ZZ.spiel` für den gemeinsamen Kern |
| `kern/start.js` | Start: letzter Agent oder Auswahl |
| `bildschirme/` | `zentrale.js` (Agentenwahl, neuer Agent, Zentrale), `mission.js` (Tresor), `eltern.js` (Elternbereich) |
| `module/_hilfen.js` | gemeinsame Hilfen für Module (`ZZ.ckHilfen`: ggT, kürzen, Bruch-HTML, **`formelAufgabe`/`feld`/`zahl`/`op`** für Formeln mit echtem Feld, Wertetabelle, **`tabellenAufgabe`** (Lücke der Wertetabelle als echtes Feld), `antwortKomma`) |
| `module/k5-*.js`, `module/k6-*.js` | Aufgaben je Klasse und Sektor (`ck-…`). „Brüche erkennen“ (Klasse 6) ist für Klasse 5 im Elternbereich zuschaltbar (`optional: true`, Hinweis „für Klasse 5 freiwillig einschaltbar“) |
| `grafik/plot.js` | Visualisierung als SVG (`ZZ.plot`): Koordinatensystem (+ Spiegelachse), Winkel, Nebenwinkel, Kästchenpapier, Säulen- und Kreisdiagramm/Glücksrad, Zahlenstrahl (auch Dezimal), Brüche, Stellentafel, **Graphen von Zuordnungen**, Hunderterfeld, Quader, Würfelnetze, Strecke/Strahl/Gerade, Winkelmesser, Kreis mit Radius |
| `daten/sektor-texte.js` | Texte der Missionsgebiete je Klasse (`ZZ.ckSektorText`), z. B. Kl. 6 Zahlen-Tresor: Brüche, Dezimalzahlen … |
| `daten/lehrplan.js` | **Quartale:** ab welchem Quartal ein Thema je Klasse dran ist (gleiches Format wie Zahlenzauber, ausgewertet von `kern/engine.js`) |
| `daten/loesungswege-k5.js`, `-k6.js` | Lösungswege (Plus) für den fachneutralen Kern `kern/loesungswege.js` |
| `daten/bereich-ck.js` | Bereich `ck` beim Bereichs-Schema `DK.schema` (Felder unter `P.ck` + Lernstand, Zeilen in `kern/feldkatalog.json`, ADR 0008); neues Feld → hier und im Katalog ergänzen |
| `css/codeknacker.css` | Neon-/Terminal-Design, keine externen Schriften |

## Gemeinsamer Kern (eine Quelle, nicht kopiert)

`index.html` lädt aus `../kern/` (auch `server.js` + `verbindung.js`): Engine (Schwierigkeit, Themenwahl), Schema, Sicherung, **Elternkonto** (`konto.js`), Lernprotokoll, Lernstand, **Wiederholen**, **Lösungswege**. Online kopiert der Workflow diese Dateien nach `/kern/`. Plus-Regeln liest `kern/spiel.js` über `ZZ.spielzeiten.gemerkteRegel`.

**Sperren, Zeiten & Labor** (Welle 3, Kern `DK.sperren`/`DK.sperrbild`, Welt „agenten“): `index.html` lädt `../kern/sperren.js`, `rahmen.js`, `sperren-ansicht.js`, `rahmen.css` und die gemeinsame Anbindung `../kern/sperren-anbindung.js` (eine Quelle mit Zahlenzauber, Kern-Baustein). `bildschirme/zentrale.js` ruft `ZZ.sperrenAnbinden({ welt: 'agenten', wurzel: '../', labor: '../games/', tuerNach: '#sektoren' })`. Ruhestellen: Zentrale, Missionsstart (`kampfVorher`), zwischen zwei Aufgaben (`aufgabeVorher`, erst nach dem Nachlauf von höchstens 10 Min.; die Mission endet, Hinweis „Zur Zentrale“). Agentenwahl und Elternbereich zählen nicht (`profilwahl`, `eltern`). Ansage unter dem Kopf, Labor-Tür unter den Missionsgebieten (nur wenn das Labor veröffentlicht ist). Details: README der Wurzel, „Sperren, Zeiten & Labor“.

- **Spielstand:** derselbe Browser-Speicher (`zahlenzauber.v1`) wie Zahlenzauber. Ein Kind = ein Profil; Codeknacker zeigt Kinder mit Klasse 5–6. Eigene Daten unter `P.ck` (Schema-Feld). Lernstand je Modul in `P.stand['ck-…']`.
- **Elternkonto:** gleiche Anmeldung und gleicher Abgleich. Erwartete Bildschirm-Kennungen: `s-profile`, `s-karte`, `s-eltern`, `el-konto-*`.
- **Sektoren** fragen nur Themen ihres Bereichs ab: `ZZ.neueAufgabe(P, bereiche, letzte, { nurBereich: true })`.

## Sektoren

Zahlen-Tresor (`zahlen`), Mess-Labor (`groessen`), Geo-Radar (`raum`), Signal-Labor (`muster`: Zuordnungen, Graphen – ab Klasse 6), Daten-Archiv (`daten`). Definiert in `kern/spiel.js` (`SEKTOREN`). Die Zentrale zeigt nur Sektoren mit aktiven Themen für das Kind.

## Themen und Quartale

Quartal automatisch nach Datum (Aug–Okt 1., Nov–Jan 2., Feb–Apr 3., Mai–Jul 4.) oder fest (Agent bearbeiten / Elternbereich). Neue Themen der eigenen Klasse starten auf Stufe 1, die höchste Stufe wächst mit der Zeit seit dem Start
(3 Stufen: ab Startquartal 1, ein Quartal später 2, zwei Quartale später 3). Darum steht „Mit Brüchen rechnen“ ab Q1 im
Lehrplan: Q1 gleichnamig, Q2 ungleichnamig, Q3 mal und geteilt. „Brüche erkennen“: Q1 ablesen, Q2 erweitern und kürzen
(Vorgänger von ungleichnamig), Q3 Anteile von Größen.

| Quartal | Klasse 5 | Klasse 6 |
|---|---|---|
| 1. | große Zahlen, Runden, römische Zahlen/Zweiersystem, Strichlisten, Diagramme, Strecke/Gerade/parallel/senkrecht, Koordinaten | große Zahlen, ggT/kgV/Primfaktoren, Brüche erkennen und vergleichen, gleichnamige Brüche plus/minus, Größen, Diagramme, Symmetrie |
| 2. | Kopfrechnen, Rechengesetze, Potenzen, schriftlich rechnen, Größen, Achsensymmetrie | Brüche erweitern und kürzen, ungleichnamige Brüche plus/minus, Dezimalzahlen, Kreis und Winkel messen |
| 3. | Terme und Gleichungen, Vierecke, Sachrechnen, Fläche und Umfang, Teilbarkeit | Brüche mal/geteilt, Anteile von Größen, Dezimalzahlen mal/geteilt, Zuordnungen, negative Zahlen, Quader und Würfel, Sachrechnen |
| 4. | Winkel, Quader und Würfelnetze | Prozent, Graphen, Mittelwert und Median, Wahrscheinlichkeit |

## Bedienung und Barrierefreiheit

- Jeder Knopf hat einen verständlichen Namen (Text oder `aria-label`): Agentenkarten, „Neuen Agenten anlegen“,
  Missionsgebiete („Missionsgebiet …: … Sicherheitsstufe …“), Farben, Themen-Schalter im Elternbereich; der Tresor meldet
  „x von 6 Schlössern geknackt“.
- Tastatur: sichtbarer Fokusrahmen (gelb), nach jeder neuen Aufgabe liegt der Fokus in der Aufgabe (erste Antwort bzw.
  Aufgabenfeld); Enter auf einem Knopf löst nur diesen aus (nicht zusätzlich das Seiten-Kürzel) – außer auf einer Taste des Tastenfelds: dort knackt Enter (Maus und Tastatur gemischt).
- **Lücken als echtes Feld (DK.formel 1.0.0):** Aufgaben mit Lücke liefern `formel` (eine Zeile oder mehrere, z. B.
  `x + 5 = 12` und darunter `x = ☐`) mit genau einem Feld `antwort`. Brüche stehen als Zähler über Nenner, die Lücke
  sitzt an ihrer Stelle (Zähler, Hochzahl, Basis …). Tastenfeld und Tastatur schreiben ins Feld, Tippen ins Feld geht
  auch (Punkt → Komma, nur erlaubte Zeichen); Enter prüft, Tab geht weiter. Auf Touch-Geräten bleibt die
  Bildschirmtastatur zu (`inputmode=none`), weil das Tastenfeld schon da ist. Vorlesen: `DK.formel.sprich`
  („3 Viertel gleich Lücke Achtel“) bzw. `sprich` der Aufgabe. `frage` bleibt Klartext („3/4 = ☐/8“) für
  Lernprotokoll und Elternbereich. **Wertetabellen** („Ergänze die Tabelle“) liefern über `tabellenAufgabe` `ansicht`
  (Tabelle mit demselben Feld `antwort` in der Lücken-Zelle, Name z. B. „€ bei 5 Chips“), `sprich` („Chips: 1, 2, 3. €: 4,
  Lücke, 12.“) und `frage` (Tabelle mit ☐ fürs Lernprotokoll); Bedienung wie bei Formeln.
- **Konto:** Die Mission meldet sich über `G.konto.beschaeftigt` als beschäftigt (`G.missionLaeuft`: Tresor läuft oder
  sein Bildschirm ist offen) – das „Verbunden“-Fenster kommt erst danach.
- Bilder in `.bild` brechen um (zwei Bruchstreifen untereinander unter ~640 px) und werden nie breiter als die Aufgabe.
- **Lösungsbild:** Liefert eine Aufgabe `loesungBild` (SVG), ersetzt es nach einem Fehler oder „Zu schwer“ das Aufgabenbild –
  z. B. „Große Zahlen lesen“: Aufgabe mit leerer Stellenwerttafel, Lösung mit gefüllter Tafel und markierter Spalte.
- **Tageszeile der Zentrale** zählt nur richtige Aufgaben („Heute: 10 Aufgaben richtig gelöst.“) – dieselbe Einheit wie
  die Labor-Tür („Noch 14 Aufgaben“ = richtige Aufgaben bis zum Labor, Kern `DK.sperren`). Kein „x von y“, das wie ein Ziel wirkt.

## Neues Modul

1. In die passende Datei `module/k<Klasse>-<Sektor>.js` (oder neue Datei + Eintrag in `index.html`).
2. Aufbau wie `modules/_vorlage.js`, Kennung mit `ck-`, Klassen z. B. `[6]` oder `[5, 6]`, Bilder über `ZZ.plot`, Hilfen über `ZZ.ckHilfen`; optional `loesungBild` (s. o.).
3. Lücke in einer Rechnung: `...formelAufgabe('Kürze:', F.reihe(F.bruch(6, 8), F.gleich, F.bruch(feld(3), 4)))` (F = `DK.formel`),
   Lücke in einer Wertetabelle: `Object.assign(tabellenAufgabe('Ergänze die Tabelle:', ['x', 'y'], xs, ys, f), { antwort: ys[f], … })`;
   nie „☐“ als Text – `tests/codeknacker.test.js` prüft das für alle Module.
4. Antworten ohne Tausender-Abstand (`antwortKomma`), Anzeige mit `ZZ.plot.fmt`/`komma`.
5. Lösungsweg: `weg: { art, … }` (nur Zahlen und Texte – Listen als Text „4 7 9“) und die Art in `daten/loesungswege-k<Klasse>.js` anmelden. Rechenschritte als „x op y = z“ mit ganzen Zahlen.
6. Startquartal in `daten/lehrplan.js` eintragen (fehlt der Eintrag: ab 1. Quartal).
7. `tests/codeknacker.test.js` prüft automatisch alle Module (gültige Aufgaben, Auswahl enthält die Antwort, Sektoren je Klasse) und rechnet jeden Lösungsweg nach.

## Noch offen

Codeknacker-Module im Elternportal, Offline-App (Service Worker), interaktive Grafiken (Punkte selbst setzen), Boss-Tresor.
