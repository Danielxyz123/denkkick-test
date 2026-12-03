/* =====================================================================
   CODEKNACKER – Lösungswege Klasse 6 (Plus), angemeldet beim fachneutralen Kern kern/loesungswege.js
   Rechenschritte stehen als „x op y = z“ (ganze Zahlen), damit tests/codeknacker.test.js sie nachrechnen kann.
   Dezimalzahlen werden dafür in Hundertsteln gerechnet.
   ===================================================================== */
(function () {
  'use strict';
  const L = ZZ.loesungsweg, komma = ZZ.plot.komma, kurz = ZZ.ckHilfen.kurz;
  const zeichen = op => op === '-' || op === '−' ? '−' : '+';
  const rechne = (a, op, b) => zeichen(op) === '−' ? a - b : a + b;
  /* Abstand zu einer Achse / einem Zentrum und Spiegelbild: 2 Schritte mit ganzen Zahlen */
  function spiegeln(p, a, wort) {
    const d = Math.abs(p - a), e = 2 * a - p;
    return ['Abstand von ' + wort + ': ' + (p < a ? a + ' − ' + p : p + ' − ' + a) + ' = ' + d,
      'Gleich weit auf die andere Seite: ' + (p < a ? a + ' + ' + d : a + ' − ' + d) + ' = ' + e];
  }

  const ARTEN = {
    /* Brüche */
    bruchGleich: w => ['Gleiche Nenner: Nur die Zähler werden gerechnet, der Nenner ' + w.n + ' bleibt.', w.a + ' ' + zeichen(w.op) + ' ' + w.b + ' = ' + rechne(w.a, w.op, w.b),
      'Ergebnis: ' + rechne(w.a, w.op, w.b) + '/' + w.n],
    bruchUngleich: w => {
      const m = w.n2 / w.n1, e = rechne(w.a * m, w.op, w.b);
      return ['Erst auf den gleichen Nenner ' + w.n2 + ' bringen (erweitern).', w.n2 + ' : ' + w.n1 + ' = ' + m, w.a + ' · ' + m + ' = ' + w.a * m + ', also ' + w.a + '/' + w.n1 + ' = ' + w.a * m + '/' + w.n2,
        w.a * m + ' ' + zeichen(w.op) + ' ' + w.b + ' = ' + e, 'Ergebnis: ' + e + '/' + w.n2];
    },
    bruchMal: w => ['Zähler mal Zähler, Nenner mal Nenner.', w.a + ' · ' + w.c + ' = ' + w.a * w.c, w.b + ' · ' + w.d + ' = ' + w.b * w.d, 'Ergebnis: ' + w.a * w.c + '/' + w.b * w.d],
    bruchGeteilt: w => ['Durch einen Bruch teilen = mit dem Kehrbruch malnehmen: ' + w.c + '/' + w.d + ' wird zu ' + w.d + '/' + w.c + '.',
      w.a + ' · ' + w.d + ' = ' + w.a * w.d, w.b + ' · ' + w.c + ' = ' + w.b * w.c, 'Ergebnis: ' + w.a * w.d + '/' + w.b * w.c],
    bruchVergleich: w => {
      const l = w.a * w.d, r = w.c * w.b;
      return ['Bringe beide Brüche auf den gleichen Nenner ' + w.b + ' · ' + w.d + ' = ' + w.b * w.d + '.', w.a + ' · ' + w.d + ' = ' + l, w.c + ' · ' + w.b + ' = ' + r,
        l === r ? 'Gleiche Zähler → beide Brüche sind gleich groß.' : 'Der Bruch mit ' + Math.max(l, r) + ' im Zähler ist größer: ' + (l > r ? w.a + '/' + w.b : w.c + '/' + w.d) + '.'];
    },
    /* Dezimalzahlen und Prozent */
    dezimalStrahl: w => ['Ein Strich bedeutet ' + w.schritt + '.', 'Der Pfeil steht ' + w.n + ' Striche nach ' + w.von + '.', 'Ergebnis: ' + w.e],
    bruchDezimal: w => {
      const m = w.f / w.n;
      return ['Erweitere auf den Nenner ' + w.f + ' (Zehntel, Hundertstel, Tausendstel).', w.f + ' : ' + w.n + ' = ' + m, w.z + ' · ' + m + ' = ' + w.z * m,
        w.z * m + '/' + w.f + ' = ' + komma(w.z / w.n)];
    },
    kommaRechnen: w => {
      const e = rechne(w.a, w.op, w.b);
      return ['Komma unter Komma – oder in Hundertsteln rechnen:', w.a + ' ' + zeichen(w.op) + ' ' + w.b + ' = ' + e + ' Hundertstel', e + ' Hundertstel = ' + komma(e / 100)];
    },
    kommaVerschieben: w => [(w.mal ? 'Mal ' : 'Geteilt durch ') + w.f + ': Das Komma rückt um ' + (String(w.f).length - 1) + ' Stelle' + (w.f > 10 ? 'n' : '') + ' nach ' + (w.mal ? 'rechts.' : 'links.'),
      w.a + (w.mal ? ' · ' : ' : ') + w.f + ' → ' + w.e],
    hundertstel: w => ['Das Feld hat 100 Kästchen. Prozent heißt „von Hundert“.', 'Zähle die gefärbten: volle Zehnerreihen und den Rest.', w.n + ' von 100 = ' + w.n + ' %'],
    bruchProzent: w => { const m = 100 / w.n; return ['Erweitere auf den Nenner 100.', '100 : ' + w.n + ' = ' + m, w.z + ' · ' + m + ' = ' + w.z * m, w.z * m + '/100 = ' + w.z * m + ' %']; },
    prozentVon: w => [w.p + ' % heißt ' + w.p + ' Hundertstel.', w.g + ' · ' + w.p + ' = ' + w.g * w.p, w.g * w.p + ' : 100 = ' + w.g * w.p / 100],
    /* Zuordnungen und Graphen */
    tabelle: w => ['Proportional: Für 1 Stück gibt es ' + w.ein + '.', w.x + ' · ' + w.k + ' = ' + w.x * w.k],
    dreisatz: w => { const k = w.b / w.a; return ['Erst auf 1 zurückrechnen: ' + w.b + ' : ' + w.a + ' = ' + k, 'Dann hochrechnen: ' + k + ' · ' + w.c + ' = ' + k * w.c]; },
    proportional: w => ['Proportional heißt: doppelt so viel x → doppelt so viel y.', w.x1 + ' → ' + w.y1 + ' und ' + w.x2 + ' → ' + w.y2 + '.',
      w.y1 + ' · 2 = ' + 2 * w.y1 + (2 * w.y1 === w.y2 ? ' – passt: proportional.' : ', aber dort steht ' + w.y2 + ' – nicht proportional.')],
    graphAblesen: w => ['Gehe auf der x-Achse bis ' + w.x + ', dann senkrecht nach oben bis zum Graphen.', 'Von dort waagerecht zur y-Achse ablesen.', 'Kontrolle: pro Schritt kommen ' + w.k + ' dazu: ' + w.x + ' · ' + w.k + ' = ' + w.x * w.k],
    graphWahl: w => ['Proportionale Graphen sind Geraden durch den Ursprung (0|0).', 'Aus der Tabelle: Für x = 1 ist y = ' + w.k + '. Suche die Gerade durch (1|' + w.k + ').'],
    stillstand: w => ['Stillstand = der Weg ändert sich nicht → der Graph verläuft waagerecht.', 'Waagerecht von Minute ' + w.von + ' bis ' + w.bis + '.', w.bis + ' − ' + w.von + ' = ' + (w.bis - w.von)],
    wegEnde: w => ['Der Weg steht auf der y-Achse. Lies den höchsten Punkt am Ende ab.', 'Erst ' + w.d1 + ' m, nach der Pause noch ' + (w.d2 - w.d1) + ' m.', w.d1 + ' + ' + (w.d2 - w.d1) + ' = ' + w.d2],
    /* Geometrie */
    achsenSpiegel: w => ['Die Spiegelachse liegt bei ' + w.a + '.'].concat(spiegeln(w.p, w.a, 'der Achse')),
    punktSpiegel: w => ['Bei der Punktspiegelung geht es durch Z hindurch gleich weit weiter (für x und y getrennt).'].concat(spiegeln(w.p, w.z, 'Z')),
    volumen: w => ['Volumen = Länge · Breite · Höhe.', w.a + ' · ' + w.b + ' = ' + w.a * w.b + ' (eine Schicht)', w.a * w.b + ' · ' + w.c + ' = ' + w.a * w.b * w.c + ' ' + w.e],
    oberflaeche: w => {
      const x = w.a * w.b, y = w.a * w.c, z = w.b * w.c;
      return ['Der Quader hat 6 Flächen, je zwei gleich große.', w.a + ' · ' + w.b + ' = ' + x, w.a + ' · ' + w.c + ' = ' + y, w.b + ' · ' + w.c + ' = ' + z, x + ' + ' + y + ' + ' + z + ' = ' + (x + y + z), '2 · ' + (x + y + z) + ' = ' + 2 * (x + y + z)];
    },
    wuerfelnetz: w => ['Ein Würfelnetz hat 6 Quadrate. Stell dir vor, du klappst sie um ein Grundquadrat hoch.',
      'Typische Fehler: zwei Quadrate klappen auf dieselbe Seite, 5 in einer Reihe, oder ein 2×2-Block.', w.ja ? 'Hier liegt keine Fläche doppelt → ja.' : 'Hier liegen Flächen doppelt → nein.'],
    /* Daten und Zufall */
    kreisAnteil: w => ['Der ganze Kreis sind 100 %. Ein halber Kreis = 50 %, ein Viertel = 25 %.', 'Vergleiche das Stück mit diesen Teilen: ' + w.p + ' %.'],
    relativ: w => { const f = 100 / w.n; return ['Relative Häufigkeit = Anzahl : Gesamtzahl = ' + w.k + '/' + w.n + '.', 'Erweitere auf 100: 100 : ' + w.n + ' = ' + f, w.k + ' · ' + f + ' = ' + w.k * f + ', also ' + w.k * f + ' %']; },
    wahrscheinlichkeit: w => ['Wahrscheinlichkeit = günstige Felder : alle Felder (wenn alle gleich groß sind).', 'Günstig: ' + w.k + ', alle: ' + w.n + ' → ' + w.k + '/' + w.n,
      kurz(w.k, w.n) === w.k + '/' + w.n ? 'Kürzen geht nicht.' : 'Gekürzt: ' + kurz(w.k, w.n)]
  };
  Object.keys(ARTEN).forEach(k => L.art(k, ARTEN[k]));
})();
